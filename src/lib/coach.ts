import { getLang } from "@/i18n";

// Sprachansagen (Web Speech API) und Signaltöne (Web Audio) für den Player. Alles lokal im Browser.

let ctx: AudioContext | null = null;
/** Signaltöne mischen sich mit laufender Musik (z. B. Spotify), statt sie anzuhalten – wo der Browser das unterstützt (Safari ab iOS 17). */
function mixWithMusic() {
  try { const n = navigator as unknown as { audioSession?: { type: string } }; if (n.audioSession && n.audioSession.type !== "ambient") n.audioSession.type = "ambient"; } catch { /* nicht unterstützt */ }
}
/** Signalton mit Charakter: Grundton + Oktave + leiser Glockenoberton; „Los“-Töne (hoch, lang) bekommen eine Quinte dazu. */
export function beep(freq = 880, ms = 140, vol = 0.08) {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    if (!ctx) mixWithMusic();
    ctx ??= new AC();
    if (ctx.state === "suspended") void ctx.resume();
    const c = ctx, t = c.currentTime, end = t + ms / 1000;
    const big = freq >= 950 && ms >= 200;
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 6000;
    lp.connect(c.destination);
    const part = (f: number, v: number, type: OscillatorType, len: number) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g).connect(lp);
      o.start(t); o.stop(t + len + 0.02);
    };
    const tail = Math.max(ms / 1000, big ? 0.55 : 0.18);
    part(freq, vol, "sine", tail);
    part(freq * 2, vol * 0.28, "triangle", Math.min(tail, end - t + 0.06));
    part(freq * 2.76, vol * 0.08, "sine", 0.09);
    if (big) { part(freq * 1.5, vol * 0.45, "sine", tail * 0.9); part(freq / 2, vol * 0.5, "triangle", tail * 0.7); }
  } catch { /* Audio nicht verfügbar */ }
}

export const speechSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;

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

/* ── Sprechen ohne Hakeln ─────────────────────────────────────────────────
   - Text wird in kurze Sätze geteilt: lange Ansagen brechen in Chrome nach ~15 s sonst ab.
   - Eine Warteschlange statt „alles abbrechen“: Ansagen schneiden sich nicht mehr gegenseitig ab.
   - Nach cancel() kurz warten: iOS verschluckt sonst die nächste Ansage.
   - Laufende Äußerungen bleiben referenziert (sonst räumt der Browser sie weg und sie verstummen). */
export type SpeakMode = "interrupt" | "queue" | "ifIdle";
const live: SpeechSynthesisUtterance[] = [];
let busyUntil = 0;
let keepAlive: number | null = null;
const isDesktopChrome = () => typeof navigator !== "undefined" && /Chrome\//.test(navigator.userAgent) && !/Android|Mobile|Edg\//.test(navigator.userAgent);
/** Teilt in Sätze (ohne Lookbehind – ältere iPhones kennen das nicht). */
function splitAfter(text: string, re: RegExp) {
  const out: string[] = []; let from = 0; let m: RegExpExecArray | null;
  re.lastIndex = 0;
  while ((m = re.exec(text))) { out.push(text.slice(from, m.index + 1)); from = m.index + m[0].length; }
  out.push(text.slice(from));
  return out.map((x) => x.trim()).filter(Boolean);
}
/* Sätze zu Blöcken bis ~220 Zeichen zusammenfassen: weniger Pausen zwischen Äußerungen = flüssiger, natürlicher Klang.
   Gedankenstriche werden zu Kommas (manche Stimmen lesen sie sonst als „Strich“ oder machen harte Pausen). */
function chunks(text: string) {
  const clean = text.replace(/\s+/g, " ").replace(/\s[–—]\s/g, ", ").trim();
  const sents = splitAfter(clean, /[.!?…]\s+(?=[A-ZÄÖÜ0-9„"])/g).flatMap((x) => (x.length > 220 ? splitAfter(x, /[,;:]\s+/g) : [x]));
  const out: string[] = [];
  for (const x of sents) { if (out.length && out[out.length - 1].length + x.length < 220) out[out.length - 1] += " " + x; else out.push(x); }
  return out;
}
/** Spricht gerade etwas (oder ist noch etwas in der Warteschlange)? */
export const isSpeaking = () => speechSupported() && (window.speechSynthesis.speaking || window.speechSynthesis.pending || (live.length > 0 && Date.now() < busyUntil));
export function speak(text: string, mode: SpeakMode = "interrupt") {
  if (!speechSupported() || !text.trim()) return;
  const s = window.speechSynthesis;
  /* Hängt die Sprachausgabe (iOS/Android verlieren manchmal das Ende einer Äußerung)? Dann zurücksetzen statt zu schweigen. */
  if ((s.speaking || s.pending) && busyUntil && Date.now() > busyUntil + 5000) { s.cancel(); live.length = 0; busyUntil = 0; }
  if (mode === "ifIdle" && isSpeaking()) return;
  const wasBusy = s.speaking || s.pending;
  if (mode === "interrupt" && wasBusy) { s.cancel(); live.length = 0; }
  const lang = getLang();
  const v = voiceFor(lang);
  const rate = getRatePref();
  const parts = chunks(text);
  const run = () => {
    if (s.paused) s.resume();
    parts.forEach((p, k) => {
      const u = new SpeechSynthesisUtterance(p);
      u.lang = v?.lang ?? (lang === "de" ? "de-DE" : "en-GB");
      if (v) u.voice = v;
      // Tonhöhe bleibt neutral: künstliche Variation klingt bei Gerätestimmen schnell blechern
      u.rate = rate; u.pitch = 1; u.volume = 1;
      const done = () => { const i = live.indexOf(u); if (i >= 0) live.splice(i, 1); if (!live.length) { stopKeepAlive(); busyUntil = 0; } };
      u.onend = done; u.onerror = done;
      live.push(u);
      s.speak(u);
      busyUntil = Math.max(busyUntil, Date.now()) + (p.length * 65) / rate + (k ? 120 : 0);
    });
    if (isDesktopChrome() && keepAlive == null) keepAlive = window.setInterval(() => { if (!s.speaking) { stopKeepAlive(); return; } s.pause(); s.resume(); }, 9000);
  };
  if (mode === "interrupt" && wasBusy) { busyUntil = 0; window.setTimeout(run, 70); } else run();
}
function stopKeepAlive() { if (keepAlive != null) { window.clearInterval(keepAlive); keepAlive = null; } }
/* ── Freischalten ───────────────────────────────────────────────────────
   iOS und manche Android-Browser sprechen nur, wenn die allererste Äußerung aus einem Tippen heraus kommt.
   Ansagen im Training kommen aber aus Timern. Deshalb beim ersten Tippen (und nach jeder Rückkehr aus dem
   Hintergrund) eine stumme Mini-Äußerung abschicken – danach klappen auch die Ansagen aus Timern zuverlässig. */
let unlocked = false;
export function unlockSpeech() {
  if (!speechSupported()) return;
  const s = window.speechSynthesis;
  if (s.paused) s.resume();
  if (unlocked || s.speaking || s.pending) return;
  try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; u.rate = 1.5; u.lang = getLang() === "de" ? "de-DE" : "en-GB"; s.speak(u); unlocked = true; } catch { /* egal */ }
}
if (typeof document !== "undefined" && speechSupported()) {
  document.addEventListener("click", unlockSpeech, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { unlocked = false; if (window.speechSynthesis.paused) window.speechSynthesis.resume(); } });
}

export function stopSpeaking() { if (!speechSupported()) return; window.speechSynthesis.cancel(); live.length = 0; busyUntil = 0; stopKeepAlive(); }
