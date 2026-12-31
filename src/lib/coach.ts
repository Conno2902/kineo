import { getLang } from "@/i18n";

// Sprachansagen (Web Speech API) und Signaltöne (über die zentrale Klangwelt) für den Player. Alles lokal im Browser.

import { playSignal, signalFor } from "@/lib/splash-sound";
import { speechBegin, speechCaption, speechEnd } from "@/lib/duck";
import { synthesizeNeural, neuralActive, refreshNeuralReady } from "@/lib/voice-engine";
import { ensureAudioSession, releaseAudioSession } from "@/lib/native";

/** Signalton im Player – jetzt aus der zentralen Kineo-Klangwelt (warm, leise, Hauptschalter gilt). */
export function beep(freq = 880, ms = 140, _vol = 0.08) { void _vol; playSignal(signalFor(freq, ms)); }

export const speechSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;
/** Kann Kineo hier sprechen – Gerätestimme ODER neuronale Stimme im Gerät? */
const canSpeak = () => speechSupported() || neuralActive();
/** Für die Oberfläche: Sprechen möglich (Gerätestimme da oder neuronale Stimme geladen)? */
export const canSpeakNow = () => canSpeak();

/* ── Stimme ──────────────────────────────────────────────────────────────
   Die Web-Speech-Stimmen kommen vom Gerät. Wie natürlich es klingt, hängt fast nur davon ab,
   welche Stimme gewählt wird: „Premium“/„Erweitert“ (iPhone), „Natural“/„Neural“ (Edge, Windows),
   „Google Deutsch“ (Chrome). Kineo wählt die beste vorhandene automatisch, man kann sie aber festlegen. */
const VOICE_KEY = "kineo:voice";
const RATE_KEY = "kineo:voiceRate";
const NOVELTY = /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|deranged|hysterical|pipe organ)\b/i;
const GOOD_NAMES = /\b(anna|helena|petra|markus|yannick|katja|conrad|amala|florian|seraphina|killian|ingrid|vicki)\b/i;
export interface VoiceOpt { uri: string; name: string; lang: string; score: number; quality: "top" | "gut" | "basis" }
function scoreVoice(v: SpeechSynthesisVoice, lang: "de" | "en") {
  const main = lang === "de" ? "de-DE" : "en-GB";
  const n = v.name;
  let s = 0;
  const vl = v.lang.replace("_", "-");
  if (vl === main) s += 5; else if (vl.toLowerCase().startsWith(lang)) s += 3; else return -99;
  if (/premium/i.test(n)) s += 9;
  if (/enhanced|erweitert|verbessert/i.test(n)) s += 7;
  if (/natural|neural/i.test(n)) s += 8;
  if (/online/i.test(n)) s += 3;
  if (/google/i.test(n)) s += 4;
  if (/siri/i.test(n)) s += 6;
  if (GOOD_NAMES.test(n)) s += 2;
  if (/compact|espeak|robot/i.test(n)) s -= 6;
  if (NOVELTY.test(n)) s -= 30;
  if (/\b(eddy|flo|reed|rocko|sandy|shelley|grandma|grandpa)\b/i.test(n)) s -= 3;
  return s;
}
export function listVoices(lang: "de" | "en" = getLang()): VoiceOpt[] {
  if (!speechSupported()) return [];
  return window.speechSynthesis.getVoices()
    .map((v) => ({ v, score: scoreVoice(v, lang) }))
    .filter((x) => x.score > -20)
    .sort((a, b) => b.score - a.score)
    .map(({ v, score }): VoiceOpt => ({ uri: v.voiceURI, name: v.name.replace(/\s*\((German|Deutsch|Germany|Deutschland)[^)]*\)/i, "").trim() || v.name, lang: v.lang, score, quality: score >= 13 ? "top" : score >= 8 ? "gut" : "basis" }));
}
/** Feuert, sobald das Gerät seine Stimmen geladen hat (Chrome lädt sie nachträglich). */
export function onVoicesReady(fn: () => void) {
  if (!speechSupported()) return () => undefined;
  const s = window.speechSynthesis;
  s.addEventListener?.("voiceschanged", fn);
  const id = window.setTimeout(fn, 400);
  return () => { s.removeEventListener?.("voiceschanged", fn); window.clearTimeout(id); };
}
export const getVoicePref = () => { try { return localStorage.getItem(VOICE_KEY) ?? ""; } catch { return ""; } };
export const setVoicePref = (uri: string) => { try { if (uri) localStorage.setItem(VOICE_KEY, uri); else localStorage.removeItem(VOICE_KEY); } catch { /* voll */ } };
export const getRatePref = () => { try { const r = Number(localStorage.getItem(RATE_KEY)); return r >= 0.8 && r <= 1.35 ? r : 1; } catch { return 1; } };
export const setRatePref = (r: number) => { try { localStorage.setItem(RATE_KEY, String(r)); } catch { /* voll */ } };
function voiceFor(lang: "de" | "en") {
  const vs = window.speechSynthesis.getVoices();
  const want = getVoicePref();
  const chosen = want ? vs.find((v) => v.voiceURI === want && v.lang.startsWith(lang)) : undefined;
  if (chosen) return chosen;
  const best = listVoices(lang)[0];
  return best ? vs.find((v) => v.voiceURI === best.uri) ?? null : null;
}

/* ── Sprechen ohne Abbrechen und ohne Hakeln (Sprach-Engine v2) ─────────────────────────────
   Erkenntnisse aus dem Praxistest („Stimme bricht ab oder hakt, vor allem am Pausenende“):
   1. Früher wurden alle Teilsätze auf einmal an den Browser übergeben und bei jeder neuen Ansage mit cancel()
      mitten im Wort abgeschnitten. Jetzt führt Kineo eine EIGENE Warteschlange und gibt immer nur EINEN kurzen
      Satz an den Browser. Eine wichtige neue Ansage (z. B. „Los!“) lässt den laufenden Satz zu Ende sprechen,
      wenn er gleich fertig ist, und verwirft nur, was noch wartet. Plaudereien (Tipps) weichen sofort.
   2. Jede Ansage hat ein Haltbarkeitsdatum: „Noch zehn Sekunden“ wird nicht mehr verspätet gesprochen.
   3. Tipps werden vorher gemessen: Passt ein Text nicht mehr in die verbleibende Pause, wird er auf die ersten
      Sätze gekürzt oder weggelassen – statt am Pausenende abgeschnitten zu werden.
   4. Kein künstliches pause()/resume() mehr (das erzeugte hörbare Aussetzer). Stattdessen kurze Sätze
      (< ~150 Zeichen, damit greift auch die 15-Sekunden-Grenze von Chrome nicht).
   5. Wächter: Startet ein Satz nicht (bekannter Chrome-/iOS-Fehler nach cancel), wird er einmal neu
      angestoßen; hängt die Ausgabe, geht es mit dem nächsten Satz weiter statt zu verstummen. */
export type SpeakMode = "interrupt" | "queue" | "ifIdle";
/** 2 = Takt-Ansage (Los, Seitenwechsel, Pause), 1 = Information (Als Nächstes …), 0 = Plauderei (Tipps, Motivation) */
export type SpeakPrio = 0 | 1 | 2;
export interface SpeakOpts { mode?: SpeakMode; prio?: SpeakPrio; /** höchstens so viele Sekunden sprechen – sonst kürzen/weglassen */ maxSec?: number; /** verfällt nach … ms, wenn noch nicht begonnen */ ttl?: number }
interface QItem { text: string; prio: SpeakPrio; expires: number; group: number }
interface Cur { u: SpeechSynthesisUtterance; prio: SpeakPrio; queuedAt: number; startedAt: number; est: number; token: number; retried: boolean; text: string }
const queue: QItem[] = [];
let cur: Cur | null = null;
let token = 0;
let group = 0;
let pumpTimer: number | null = null;
let watch: number | null = null;
let quietUntil = 0;
/** Gruppe (= eine Ansage), deren erster Satz schon läuft: ihre Folgesätze verfallen nicht. */
let liveGroup = -1;
const MAX_CHUNK = 150;
/** Teilt in Sätze (ohne Lookbehind – ältere iPhones kennen das nicht). */
function splitAfter(text: string, re: RegExp) {
  const out: string[] = []; let from = 0; let m: RegExpExecArray | null;
  re.lastIndex = 0;
  while ((m = re.exec(text))) { out.push(text.slice(from, m.index + 1)); from = m.index + m[0].length; }
  out.push(text.slice(from));
  return out.map((x) => x.trim()).filter(Boolean);
}
const clean = (text: string) => text.replace(/\s+/g, " ").replace(/\s[–—]\s/g, ", ").replace(/…/g, ".").trim();
const sentences = (text: string) => splitAfter(clean(text), /[.!?]\s+(?=[A-ZÄÖÜ0-9„"])/g);
/* Kurze Sätze zusammenfassen (flüssiger), lange an Kommas teilen (sicher gegen Abbrüche). */
function chunks(text: string) {
  const sents = sentences(text).flatMap((x) => (x.length > MAX_CHUNK ? splitAfter(x, /[,;:]\s+/g) : [x]));
  const out: string[] = [];
  for (const x of sents) { if (out.length && out[out.length - 1].length + x.length < 90) out[out.length - 1] += " " + x; else out.push(x); }
  return out;
}
/** Geschätzte Sprechdauer in Sekunden (deutsche Gerätestimmen: ~13–14 Zeichen pro Sekunde). */
export function estimateSpeech(text: string, rate = getRatePref()) {
  const parts = sentences(text);
  return parts.reduce((a, p) => a + (p.length * 0.074) / rate + 0.35, 0);
}
/** Kürzt einen Text auf die ersten Sätze, die in maxSec passen ("" = passt gar nicht). */
export function fitSpeech(text: string, maxSec: number) {
  if (maxSec <= 0.8) return "";
  if (estimateSpeech(text) <= maxSec) return text;
  const out: string[] = [];
  for (const s of sentences(text)) { if (estimateSpeech([...out, s].join(" ")) > maxSec) break; out.push(s); }
  return out.join(" ");
}
/** Spricht gerade etwas (oder wartet noch etwas)? */
export const isSpeaking = () => speechSupported() && (cur != null || queue.length > 0);
const now = () => Date.now();
function clearWatch() { if (watch != null) { window.clearTimeout(watch); watch = null; } }
function hardCancel() {
  const s = window.speechSynthesis;
  token++; cur = null; clearWatch();
  stopNeural(true);
  try { s.cancel(); } catch { /* egal */ }
  // iOS/Chrome verschlucken eine Äußerung, die direkt nach cancel() kommt – kurz Luft lassen
  quietUntil = now() + 90;
}

/* ── Neuronale Stimme im Gerät ────────────────────────────────────────────
   Bevorzugt, wenn gewählt und die Stimme heruntergeladen ist. Die Synthese dauert
   0,3–4 s; damit die Ansage pünktlich kommt, wird der nächste Satz schon während des
   laufenden vorgerechnet (kleiner Zwischenspeicher). Alles bleibt im Gerät. */
let neuralAudio: HTMLAudioElement | null = null;

let neuralAbort: AbortController | null = null;
const neuralCache = new Map<string, Blob>();
const NEURAL_CACHE_MAX = 6;

function stopNeural(clearQueue: boolean) {
  if (clearQueue) neuralCache.clear();
  neuralAbort?.abort(); neuralAbort = null;
  if (neuralAudio) { try { neuralAudio.pause(); } catch { /* egal */ } neuralAudio.src = ""; neuralAudio = null; }
}

/** Spielt einen Satz mit der neuronalen Stimme. Liefert false, wenn es nicht geht (dann: Gerätestimme). */
function startNeural(text: string, prio: SpeakPrio, onDone: () => void, onStart: () => void, onError: () => void) {
  const my = ++token;
  const ac = new AbortController(); neuralAbort = ac;
  const cached = neuralCache.get(text);
  const job = cached ? Promise.resolve(cached) : synthesizeNeural(text);
  job.then((blob) => {
    if (ac.signal.aborted || my !== token) return;
    if (neuralCache.size >= NEURAL_CACHE_MAX) neuralCache.clear();
    neuralCache.set(text, blob);
    const a = new Audio(URL.createObjectURL(blob));
    a.preload = "auto";
    neuralAudio = a;
    a.onplaying = () => { if (my === token) onStart(); };
    a.onended = () => { if (my === token) { onDone(); } };
    a.onerror = () => { if (my === token) { onError(); } };
    void a.play().catch(() => { if (my === token) { onError(); } });
    // Der nächste Satz wird schon vorgerechnet, während dieser läuft
    const next = queue[0];
    if (next && !neuralCache.has(next.text)) void synthesizeNeural(next.text).then((b) => { if (neuralCache.size < NEURAL_CACHE_MAX) neuralCache.set(next.text, b); }).catch(() => undefined);
  }).catch(() => { if (my === token) { onError(); } });
  void prio;
  return true;
}

function schedule(ms = 0) {
  if (pumpTimer != null) return;
  pumpTimer = window.setTimeout(() => { pumpTimer = null; pump(); }, Math.max(ms, quietUntil - now(), 0));
}
let waiting = false;
function pump() {
  if (!canSpeak() || cur || waiting) return;
  if (now() < quietUntil) { schedule(); return; }
  const s = window.speechSynthesis;
  let q: QItem | undefined;
  while ((q = queue.shift())) { if (q.group === liveGroup || q.expires >= now()) break; }
  if (!q) { speechEnd(); speechCaption(null); return; }
  if (s.paused) { try { s.resume(); } catch { /* egal */ } }
  const fresh = q.group !== liveGroup;
  liveGroup = q.group;
  // Neue Ansage: Musik/Klänge absenken (und ggf. Hinweiston) – erst danach sprechen
  const wait = fresh ? speechBegin(q.prio) : 0;
  const item = q;
  if (wait > 0) { waiting = true; const tk = token; window.setTimeout(() => { waiting = false; if (tk !== token) { schedule(); return; } if (!cur) start(item.text, item.prio, false); else { queue.unshift(item); schedule(); } }, wait); return; }
  start(q.text, q.prio, false);
}
function start(text: string, prio: SpeakPrio, retried: boolean) {
  if (neuralActive()) {
    const my = ++token;
    const est = estimateSpeech(text);
    cur = { u: new SpeechSynthesisUtterance(text), prio, queuedAt: now(), startedAt: 0, est, token: my, retried, text };
    const finish = () => { if (!cur || cur.token !== my) return; cur = null; clearWatch(); if (!queue.length) { speechEnd(); speechCaption(null); } schedule(40); };
    startNeural(text, prio, finish, () => {
      if (!cur || cur.token !== my) return;
      cur.startedAt = now(); clearWatch(); speechCaption(text);
    }, () => {
      // Neuronale Stimme gescheitert: auf die Gerätestimme zurückfallen, einmal
      if (!cur || cur.token !== my) return;
      cur = null;
      if (!retried) startDevice(text, prio, true); else finish();
    });
    return;
  }
  startDevice(text, prio, retried);
}

/** Gerätestimme (Web Speech) – schneller Weg und Rückfall. */
function startDevice(text: string, prio: SpeakPrio, retried: boolean) {
  const s = window.speechSynthesis;
  const lang = getLang();
  const v = voiceFor(lang);
  const rate = getRatePref();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = v?.lang ?? (lang === "de" ? "de-DE" : "en-GB");
  if (v) u.voice = v;
  // Tonhöhe bleibt neutral: künstliche Variation klingt bei Gerätestimmen schnell blechern
  u.rate = rate; u.pitch = 1; u.volume = 1;
  const my = ++token;
  const est = estimateSpeech(text, rate);
  cur = { u, prio, queuedAt: now(), startedAt: 0, est, token: my, retried, text };
  const finish = () => { if (!cur || cur.token !== my) return; cur = null; clearWatch(); if (!queue.length) { speechEnd(); speechCaption(null); } schedule(40); };
  u.onstart = () => {
    if (!cur || cur.token !== my) return;
    cur.startedAt = now(); clearWatch(); speechCaption(text);
    // Hängt die Ausgabe (onend kommt nie), geht es nach großzügiger Zeit weiter
    watch = window.setTimeout(() => { if (cur?.token === my) { hardCancel(); schedule(); } }, est * 2200 + 4000);
  };
  u.onend = finish;
  u.onerror = (e) => { if ((e as SpeechSynthesisErrorEvent).error === "interrupted" || (e as SpeechSynthesisErrorEvent).error === "canceled") { if (cur?.token === my) finish(); return; } finish(); };
  try { s.speak(u); } catch { cur = null; return; }
  // Startet der Satz nicht (bekannter Fehler nach cancel/Hintergrund), einmal neu anstoßen.
  // Online-Stimmen (Edge „Natural“) brauchen manchmal 1–3 s bis zum Start: solange der Browser die Äußerung
  // noch als „wartend“ meldet, geduldig bleiben.
  const t0 = now();
  const check = () => {
    if (!cur || cur.token !== my || cur.startedAt) return;
    if (s.speaking && !s.pending) { // manche Browser senden kein onstart
      cur.startedAt = now();
      watch = window.setTimeout(() => { if (cur?.token === my) { hardCancel(); schedule(); } }, est * 2200 + 4000);
      return;
    }
    if ((s.pending || s.speaking) && now() - t0 < 6500) { watch = window.setTimeout(check, 700); return; }
    hardCancel();
    if (!retried) window.setTimeout(() => { if (!cur) start(text, prio, true); }, 120); else schedule();
  };
  watch = window.setTimeout(check, 2200);
}
/** Ansage. mode: interrupt = wichtig und sofort, queue = hinten anstellen, ifIdle = nur wenn gerade Ruhe ist.
 *  Optional maxSec: Text wird auf die Sätze gekürzt, die in diese Zeit passen (oder entfällt). */
export function speak(text: string, modeOrOpts: SpeakMode | SpeakOpts = "interrupt") {
  if (!canSpeak() || !text.trim()) return;
  const o: SpeakOpts = typeof modeOrOpts === "string" ? { mode: modeOrOpts } : modeOrOpts;
  const mode = o.mode ?? "interrupt";
  const prio: SpeakPrio = o.prio ?? (mode === "interrupt" ? 2 : mode === "queue" ? 1 : 0);
  if (mode === "ifIdle" && isSpeaking()) return;
  let body = text;
  if (o.maxSec != null) { body = fitSpeech(text, o.maxSec); if (!body) return; }
  // Native Hülle: Audio-Session anfordern, damit die Ansage bei gesperrtem Bildschirm
  // weiterläuft. Idempotent und im Browser ein No-op; läuft parallel zum Einreihen.
  void ensureAudioSession();
  const ttl = o.ttl ?? (prio === 2 ? 5000 : prio === 1 ? 15000 : 3000);
  const g = ++group;
  if (mode === "interrupt") {
    // Alles Wartende ist überholt
    queue.length = 0;
    if (cur) {
      const left = cur.startedAt ? cur.est - (now() - cur.startedAt) / 1000 : cur.est;
      // Plauderei sofort beenden; einen wichtigen Satz zu Ende sprechen lassen, wenn er gleich fertig ist
      if (cur.prio === 0 || left > (prio === 2 ? 2.2 : 3.5)) hardCancel();
    }
  }
  const exp = now() + ttl + (mode === "queue" && cur ? Math.max(0, cur.est * 1000) : 0);
  chunks(body).forEach((p, k) => queue.push({ text: p, prio, expires: exp + k * 12000, group: g }));
  schedule();
}
/* ── Freischalten ───────────────────────────────────────────────────────
   iOS und manche Android-Browser sprechen nur, wenn die allererste Äußerung aus einem Tippen heraus kommt.
   Ansagen im Training kommen aber aus Timern. Deshalb beim ersten Tippen (und nach jeder Rückkehr aus dem
   Hintergrund) eine stumme Mini-Äußerung abschicken – danach klappen auch die Ansagen aus Timern zuverlässig. */
let unlocked = false;
export function unlockSpeech() {
  if (!speechSupported()) return;
  const s = window.speechSynthesis;
  if (s.paused) s.resume();
  if (unlocked || s.speaking || s.pending || cur || queue.length) return;
  try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; u.rate = 1.5; u.lang = getLang() === "de" ? "de-DE" : "en-GB"; s.speak(u); unlocked = true; } catch { /* egal */ }
}
if (typeof document !== "undefined" && speechSupported()) {
  document.addEventListener("click", unlockSpeech, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { unlocked = false; if (window.speechSynthesis.paused) window.speechSynthesis.resume(); } });
}
/** Startet die Prüfung, ob die neuronale Stimme startklar ist (nach Start/Boot aufrufen). */
export function warmVoiceEngine(): void { void refreshNeuralReady(); }

export function stopSpeaking() { if (!canSpeak()) return; queue.length = 0; if (pumpTimer != null) { window.clearTimeout(pumpTimer); pumpTimer = null; } hardCancel(); speechEnd(); speechCaption(null); void releaseAudioSession(); }
