// Kineo-Klangwelt – eine zentrale Stelle für ALLE erzeugten Klänge (Begrüßung, Pausen-Hinweis, Timer-Signale, Karten).
// Gestaltungsregeln (Sonic Branding wie bei professionellen Apps):
// • Ein Motiv: aufsteigende Quarte + Sekunde (A–D–E) – erkennbar, offen, ruhig. Alle Klänge sind Varianten davon.
// • Warm statt grell: Filzklavier und weiche Marimba im Bereich 220–700 Hz; Höhen über 3,5 kHz gedämpft,
//   keine Sinus-Pieptöne im empfindlichen 1–3-kHz-Bereich, weiche Einschwingzeiten, kurzer natürlicher Raum.
// • Leise und kurz: Begrüßung ≈ 2 s, Hinweise < 1 s, Timer-Signale < 0,4 s. Kein Klang beim bloßen Darüberfahren.
// • Ein Hauptschalter: „Klänge aus“ (auch oben rechts im Begrüßungsbildschirm) bringt die ganze App zum Schweigen.
// • Zwei Klangstile für Begrüßung und Bereichswechsel: „Atmosphäre“ (Klangszene 3D) oder „Motiv“.
//   Klangszene 3D (v4, src/lib/soundscape.ts + tools/sound/scene3d.py): jede Quelle einzeln, physikalisch modelliert,
//   live räumlich (HRTF) in einem berechneten Raum. Büro = Lüftung, Straße hinter dem gekippten Fenster links, Stimmen
//   hinter der Tür, Schritte im Flur, Tür in der Ferne; Studio = große Halle, Laufband hinten links, Luft-Rudergerät
//   rechts, Gummi-Hantelscheiben auf Gummiboden. Keine Tastatur-/Tassen-/Metallklänge (klangen wie Geschirr).
// Browser spielen Ton erst nach einer Berührung/Taste.
import { preloadScene, sceneFocus, sceneGo, sceneRunning, sceneStart, sceneStop, type SpaceMode } from "@/lib/soundscape";
import cardFlipUrl from "@/assets/sound/card-flip.m4a";
import cardShuffleUrl from "@/assets/sound/card-shuffle.m4a";

export type SoundCat = "welcome" | "nudge" | "signals";
export type SoundStyle = "real" | "motif";
export interface SoundPrefs { on: boolean; vol: 1 | 2 | 3; welcome: boolean; nudge: boolean; signals: boolean; style: SoundStyle; space: SpaceMode }
const KEY = "kineo:sound";
const OLD = "kineo:splashSound";
export function soundPrefs(): SoundPrefs {
  const d: SoundPrefs = { on: true, vol: 2, welcome: true, nudge: true, signals: true, style: "real", space: "3d" };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...d, ...JSON.parse(raw) };
    if (localStorage.getItem(OLD) === "0") return { ...d, welcome: false };
  } catch { /* privat */ }
  return d;
}
export function setSoundPrefs(p: Partial<SoundPrefs>) {
  const before = soundPrefs();
  const n = { ...before, ...p };
  try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* voll */ }
  window.dispatchEvent(new Event("kineo-sound"));
  if (bus) { bus.master.gain.value = VOL[n.vol]; bus.rec.gain.value = VOL[n.vol]; }
  if (!n.on || !n.welcome || n.style !== "real" || n.space !== before.space) stopAmbience(0.25);
  return n;
}
const allowed = (cat: SoundCat) => { const p = soundPrefs(); return p.on && p[cat]; };
/* Kompatibel zu älteren Aufrufen: der Lautsprecher im Begrüßungsbildschirm ist der Hauptschalter */
export const splashSoundOn = () => soundPrefs().on;
export const setSplashSound = (v: boolean) => { setSoundPrefs({ on: v }); };

type Ctx = AudioContext;
let ctx: Ctx | null = null;
const VOL = { 1: 0.45, 2: 0.75, 3: 1 } as const;
let bus: { master: GainNode; room: GainNode; rec: GainNode } | null = null;
const cache = new Map<string, AudioBuffer>();

function get(): Ctx | null {
  if (!ctx) {
    try {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!C) return null;
      try { const n = navigator as unknown as { audioSession?: { type: string } }; if (n.audioSession) n.audioSession.type = "ambient"; } catch { /* nicht unterstützt */ }
      ctx = new C();
    } catch { return null; }
    warm(ctx);
  }
  return ctx;
}
export const soundRunning = () => !!ctx && ctx.state === "running";
/** In einem Klick/Tipp aufrufen: schaltet den Ton für diese Sitzung frei. */
export function unlockSound(): Promise<boolean> {
  const c = get(); if (!c) return Promise.resolve(false);
  if (c.state === "running") return Promise.resolve(true);
  return c.resume().then(() => c.state === "running").catch(() => false);
}
/** Prüft beim Öffnen, ob Ton ohne Berührung erlaubt ist. */
export function trySoundNow(): boolean {
  const c = get(); if (!c) return false;
  if (c.state !== "running") void c.resume().catch(() => undefined);
  return c.state === "running";
}

/* ───────── Ausgang: sanfter Begrenzer, Höhen gezähmt, kurzer heller Raum ───────── */
function chain(c: Ctx) {
  if (bus) return bus;
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -18; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.2;
  comp.connect(c.destination);
  const shelf = c.createBiquadFilter(); shelf.type = "highshelf"; shelf.frequency.value = 3500; shelf.gain.value = -6;
  const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 7000; lp.Q.value = 0.5;
  const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 70;
  shelf.connect(lp); lp.connect(hp); hp.connect(comp);
  const master = c.createGain(); master.gain.value = VOL[soundPrefs().vol]; master.connect(shelf);
  const sr = c.sampleRate, len = Math.floor(sr * 0.9);
  const ir = c.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch); let lpv = 0;
    for (let i = Math.floor(sr * 0.012); i < len; i++) { const x = i / len; lpv += (Math.random() * 2 - 1 - lpv) * (0.4 - 0.3 * x); d[i] = lpv * Math.pow(1 - x, 3.5) * 0.6; }
  }
  const conv = c.createConvolver(); conv.buffer = ir;
  const room = c.createGain(); room.gain.value = 1;
  room.connect(conv); conv.connect(master);
  // Aufnahmen (Raumklänge) sind schon fertig gemischt: nur Lautstärke und Begrenzer, kein Filter, kein Hall
  const rec = c.createGain(); rec.gain.value = VOL[soundPrefs().vol]; rec.connect(comp);
  bus = { master, room, rec };
  return bus;
}
function pan(c: Ctx, v: number): AudioNode {
  if (typeof c.createStereoPanner !== "function") return c.createGain();
  const p = c.createStereoPanner(); p.pan.value = v; return p;
}
function play(c: Ctx, buf: AudioBuffer, t0: number, { gain = 0.5, p = 0, room = 0.2 } = {}) {
  const { master, room: r } = chain(c);
  const s = c.createBufferSource(); s.buffer = buf;
  const g = c.createGain(); g.gain.value = gain;
  const pn = pan(c, p); s.connect(g); g.connect(pn); pn.connect(master);
  const send = c.createGain(); send.gain.value = room; pn.connect(send); send.connect(r);
  s.start(Math.max(t0, c.currentTime));
}
function sample(c: Ctx, key: string, secs: number, fill: (d: Float32Array, sr: number) => void): AudioBuffer {
  const k = `${key}@${c.sampleRate}`; const hit = cache.get(k); if (hit) return hit;
  const b = c.createBuffer(1, Math.floor(c.sampleRate * secs), c.sampleRate);
  const d = b.getChannelData(0); fill(d, c.sampleRate);
  let peak = 0; for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
  if (peak > 0) for (let i = 0; i < d.length; i++) d[i] /= peak;
  cache.set(k, b); return b;
}
/** Gedämpfter Sinus per Rekursion (schnell, auch auf dem Handy). */
function addMode(d: Float32Array, sr: number, f: number, amp: number, tau: number, attack = 0.003) {
  const w = 2 * Math.PI * f / sr, k = Math.exp(-1 / (tau * sr)), cw = Math.cos(w), sw = Math.sin(w);
  let re = 0, im = amp; const end = Math.min(d.length, Math.ceil(tau * sr * 7)); const at = attack * sr;
  for (let i = 0; i < end; i++) { d[i] += i < at ? im * (i / at) : im; const r2 = (re * cw - im * sw) * k; im = (re * sw + im * cw) * k; re = r2; }
}
/** Filzklavier: weicher Anschlag, wenige leicht unharmonische Teiltöne, Höhen klingen schnell ab. */
const felt = (c: Ctx, f: number, len = 1.6) => sample(c, `felt${f.toFixed(1)}-${len}`, len, (d, sr) => {
  const B = 0.0003;
  for (let h = 1; h <= 6; h++) { const fh = f * h * Math.sqrt(1 + B * h * h); if (fh > 4000) break; addMode(d, sr, fh, Math.pow(h, -1.7), (len * 0.55) / (1 + 0.9 * (h - 1)), 0.006); }
});
/** Weiche Marimba (Holz, Grundton + 4. Teilton), kurz. */
const mallet = (c: Ctx, f: number) => sample(c, `mallet${f.toFixed(1)}`, 0.6, (d, sr) => { addMode(d, sr, f, 1, 0.16, 0.004); addMode(d, sr, f * 3.98, 0.18, 0.03, 0.002); });
/** Weicher, tiefer Impuls (für Studio): kurzer Tonhöhenfall 110 → 48 Hz, ohne Klick. */
const thump = (c: Ctx) => sample(c, "thump", 0.45, (d, sr) => {
  let ph = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; ph += 2 * Math.PI * (48 + 62 * Math.exp(-t / 0.04)) / sr; d[i] = Math.sin(ph) * Math.exp(-t / 0.11) * Math.min(1, t / 0.004); }
});
/** Luft: sehr leises, gefiltertes Rauschen als „Atem“ des Raums. */
const air = (c: Ctx) => sample(c, "air", 0.9, (d, sr) => {
  let y1 = 0, y2 = 0; const r = 0.97, th = 2 * Math.PI * 900 / sr;
  for (let i = 0; i < d.length; i++) { const x = i / d.length; const w = Math.random() * 2 - 1; const y = w * (1 - r) + 2 * r * Math.cos(th) * y1 - r * r * y2; y2 = y1; y1 = y; d[i] = y * Math.sin(Math.PI * x) ** 2; }
});

/** Klangproben in Leerlaufzeit vorbereiten, damit der erste Klang pünktlich und ohne Ruckeln kommt. */
function warm(c: Ctx) {
  const jobs = [() => felt(c, D3, 2.4), () => felt(c, A3), () => felt(c, D4), () => felt(c, E4, 2.2), () => mallet(c, A4 * 2), () => air(c), () => felt(c, A4), () => thump(c), () => mallet(c, D4), () => mallet(c, A4), () => felt(c, A3, 2), () => felt(c, E4)];
  const idle = (window as unknown as { requestIdleCallback?: (f: () => void) => void }).requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 40));
  const next = () => { const j = jobs.shift(); if (!j) return; j(); idle(next); };
  idle(next);
}

// Motiv in D-Dur: A3 – D4 – E4 (+ Oktaven als Glanz)
const D3 = 146.83, A3 = 220, D4 = 293.66, E4 = 329.63, Fs4 = 369.99, A4 = 440, D5 = 587.33;
const ready = (cat: SoundCat) => { if (!allowed(cat)) return null; const c = get(); return c && c.state === "running" ? c : null; };

/** Begrüßung (~2 s): das Kineo-Motiv auf Filzklavier, getragen von einem leisen Grundton. */
export function playWelcome(style: SoundStyle = soundStyle()) {
  if (style === "real") { startAmbience(); return; }
  const c = ready("welcome"); if (!c) return;
  const t = c.currentTime + 0.05;
  play(c, felt(c, D3, 2.4), t, { gain: 0.16, room: 0.25 });
  play(c, felt(c, A3), t + 0.0, { gain: 0.22, p: -0.2, room: 0.25 });
  play(c, felt(c, D4), t + 0.16, { gain: 0.24, p: 0, room: 0.25 });
  play(c, felt(c, E4, 2.2), t + 0.32, { gain: 0.24, p: 0.2, room: 0.3 });
  play(c, mallet(c, A4 * 2), t + 0.62, { gain: 0.04, p: 0.3, room: 0.45 });
  play(c, air(c), t, { gain: 0.03, room: 0.1 });
}
/* ───────── Atmosphäre: realistische Raumklänge aus kleinen Audiodateien ───────── */
const files = new Map<string, Promise<AudioBuffer | null>>();
function load(c: Ctx, url: string): Promise<AudioBuffer | null> {
  let p = files.get(url);
  if (!p) {
    p = fetch(url).then((r) => r.arrayBuffer())
      .then((a) => new Promise<AudioBuffer>((ok, bad) => { const r = c.decodeAudioData(a, ok, bad); if (r && typeof r.then === "function") r.then(ok, bad); }))
      .catch(() => null);
    files.set(url, p);
  }
  return p;
}
export const soundStyle = (): SoundStyle => soundPrefs().style;
/** Klangszene schon vorladen (ohne Ton), damit sie beim ersten Tipp sofort da ist. */
export function preloadAmbience() {
  if (!allowed("welcome") || soundStyle() !== "real") return;
  const c = get(); if (!c) return;
  preloadScene(c);
}
type Side = "buero" | "studio";
/** Begrüßung „Atmosphäre“: Klangszene 3D – Büro links, Studio rechts, beide leise, sanft eingeblendet. */
export function startAmbience(): boolean {
  const c = ready("welcome"); if (!c || soundStyle() !== "real") return false;
  return sceneStart(c, chain(c).rec, soundPrefs().space);
}
/** Beim Darüberfahren „betritt“ man den Raum (rundum), der andere rückt weg. */
export function focusAmbience(side: Side | null) { if (sceneRunning()) sceneFocus(side); }
export function stopAmbience(fade = 0.9) { sceneStop(fade); }
/** „Anhören“ in den Einstellungen: erst Büro, dann Studio, je mit Wechselklang – danach wieder still. */
let demoT: number[] = [];
export function previewWelcome() {
  demoT.forEach((x) => window.clearTimeout(x)); demoT = [];
  if (soundStyle() !== "real") { playWelcome("motif"); return; }
  stopAmbience(0.1);
  demoT.push(window.setTimeout(() => { startAmbience(); window.setTimeout(() => focusAmbience("buero"), 1500); }, 200));
  demoT.push(window.setTimeout(() => { focusAmbience("studio"); playSwitch("studio"); }, 9500));
  demoT.push(window.setTimeout(() => stopAmbience(2), 17500));
}
/** Bereichswechsel: ein echtes Geräusch des Ortes, nah und im Raum
 *  (Büro: Bürostuhl rollt heran · Studio: Kettlebell wird auf dem Gummiboden abgesetzt). */
export function playSwitch(to: Side) {
  if (!allowed("welcome")) return;
  const c = get(); if (!c) return;
  if (c.state !== "running") void c.resume().catch(() => undefined);
  if (soundStyle() !== "real") { if (c.state === "running") motifPick(c, to); return; }
  sceneGo(c, chain(c).rec, to, soundPrefs().space);
}
/** Kartenspiel-Workout: Karte aufdecken bzw. Stapel mischen – echte Kartengeräusche, gehören zu den Timer-Signalen. */
export function playCard(kind: "flip" | "shuffle") {
  if (!allowed("signals")) return;
  const c = get(); if (!c) return;
  if (c.state !== "running") void c.resume().catch(() => undefined);
  void load(c, kind === "flip" ? cardFlipUrl : cardShuffleUrl).then((buf) => {
    if (!buf || c.state !== "running" || !allowed("signals")) return;
    const { rec } = chain(c);
    const src = c.createBufferSource(); src.buffer = buf; const g = c.createGain(); g.gain.value = kind === "flip" ? 0.9 : 0.8;
    if (kind === "flip") src.playbackRate.value = 0.94 + Math.random() * 0.12;
    src.connect(g); g.connect(rec); src.start(c.currentTime + 0.005);
  });
}
/** Kartengeräusche vorladen (ohne Ton), damit das erste Aufdecken ohne Verzögerung klingt. */
export function preloadCards() { const c = get(); if (!c) return; void load(c, cardFlipUrl); void load(c, cardShuffleUrl); }
/** Kein Klang beim Darüberfahren (professioneller Standard) – nur noch für Tastatur-Wechsel ein leiser Holzklick. */
export function playHover(_side: "buero" | "studio") { void _side; }
/** Bereich gewählt: Büro = Motiv-Schluss leicht und luftig; Studio = gleicher Schluss mit tiefem, weichem Impuls. */
export function playPick(side: "buero" | "studio") {
  const c = ready("welcome"); if (!c) return;
  if (soundStyle() === "real") { focusAmbience(side); playSwitch(side); return; }
  motifPick(c, side);
}
function motifPick(c: Ctx, side: Side) {
  const t = c.currentTime + 0.02;
  if (side === "buero") {
    play(c, felt(c, D4), t, { gain: 0.22, p: -0.1, room: 0.3 });
    play(c, felt(c, A4), t + 0.12, { gain: 0.2, p: 0.1, room: 0.3 });
    play(c, air(c), t, { gain: 0.035, room: 0.15 });
  } else {
    play(c, thump(c), t, { gain: 0.5, room: 0.05 });
    play(c, felt(c, D3), t + 0.01, { gain: 0.2, room: 0.15 });
    play(c, felt(c, A3), t + 0.01, { gain: 0.18, room: 0.15 });
    play(c, mallet(c, D4), t + 0.1, { gain: 0.1, room: 0.2 });
  }
}
/** Wechsel Frau/Mann: ein leiser Holzklick. */
export function playFigure(v: "w" | "m") {
  const c = ready("welcome"); if (!c) return;
  play(c, mallet(c, v === "w" ? E4 : D4), c.currentTime + 0.01, { gain: 0.12, room: 0.2 });
}
/** Pausen-Hinweis: sanftes „Ding-Dong“ abwärts (E4 → A3) – freundlich, nicht alarmierend. */
export function playNudge(force = false): boolean {
  const c = force ? (soundPrefs().on ? get() : null) : ready("nudge");
  if (!c || c.state !== "running") return false;
  const t = c.currentTime + 0.03;
  play(c, felt(c, E4), t, { gain: 0.26, p: -0.1, room: 0.3 });
  play(c, felt(c, A3, 2), t + 0.34, { gain: 0.28, p: 0.1, room: 0.3 });
  return true;
}
export type SignalKind = "tick" | "go" | "switch" | "done" | "stop";
/** Timer-Signale in Büro- und Studio-Player: kurz, warm, gut unterscheidbar – keine Pieptöne. */
export function playSignal(kind: SignalKind) {
  if (!allowed("signals")) return;
  const c = get(); if (!c) return;
  if (c.state !== "running") void c.resume().catch(() => undefined);
  const t = c.currentTime + 0.01;
  if (kind === "tick") play(c, mallet(c, A4), t, { gain: 0.16, room: 0.08 });
  else if (kind === "go") { play(c, felt(c, D4, 1), t, { gain: 0.24, room: 0.15 }); play(c, felt(c, A4, 1), t, { gain: 0.18, room: 0.15 }); }
  else if (kind === "switch") { play(c, mallet(c, D4), t, { gain: 0.15, room: 0.1 }); play(c, mallet(c, A4), t + 0.11, { gain: 0.15, room: 0.1 }); }
  else if (kind === "stop") play(c, felt(c, A3, 1), t, { gain: 0.24, room: 0.15 });
  else { play(c, felt(c, D4), t, { gain: 0.22, room: 0.25 }); play(c, felt(c, Fs4), t + 0.09, { gain: 0.2, room: 0.25 }); play(c, felt(c, A4), t + 0.18, { gain: 0.2, room: 0.25 }); play(c, felt(c, D5), t + 0.27, { gain: 0.14, room: 0.3 }); }
}

/* ───────── Ansagen hervorheben („Ducking“) ─────────
   Während Kineo spricht: eigene Klänge leiser; auf iPhone/iPad (Safari ≥ 16.4) meldet sich Kineo kurz als
   „transient“ beim System an – dann senkt iOS fremde Musik (Spotify, Apple Music …) selbst ab. Damit die Absenkung
   über die ganze Ansage hält, läuft solange ein unhörbarer Träger (−75 dB). Danach wieder „ambient“ (mischt nur mit). */
let carrier: { src: AudioBufferSourceNode; g: GainNode } | null = null;
type AS = { type: string };
const audioSession = (): AS | null => { try { return (navigator as unknown as { audioSession?: AS }).audioSession ?? null; } catch { return null; } };
export const canSystemDuck = () => !!audioSession();
export function duckOwn(on: boolean) {
  if (!bus) return;
  const c = bus.master.context; const now = c.currentTime; const v = VOL[soundPrefs().vol] * (on ? 0.3 : 1);
  for (const g of [bus.master, bus.rec]) { g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(g.gain.value, now); g.gain.linearRampToValueAtTime(v, now + (on ? 0.12 : 0.6)); }
}
export function systemDuck(on: boolean) {
  const as = audioSession(); if (!as) return;
  const c = get();
  try { as.type = on ? "transient" : "ambient"; } catch { /* nicht unterstützt */ }
  if (!c) return;
  if (on && !carrier && c.state === "running") {
    const b = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.00018;
    const src = c.createBufferSource(); src.buffer = b; src.loop = true; const g = c.createGain(); g.gain.value = 1;
    src.connect(g); g.connect(c.destination); src.start(); carrier = { src, g };
  } else if (!on && carrier) { try { carrier.src.stop(); } catch { /* aus */ } carrier.g.disconnect(); carrier = null; }
}
/** Kurzer, freundlicher Hinweiston vor wichtigen Ansagen (hebt die Stimme aus der Musik heraus). */
export function playCue() {
  const c = get(); if (!c || c.state !== "running" || !soundPrefs().on) return;
  const t = c.currentTime + 0.01;
  play(c, mallet(c, D5), t, { gain: 0.22, room: 0.08 }); play(c, mallet(c, A4 * 2), t + 0.09, { gain: 0.16, room: 0.1 });
}
/** Alte Pieptöne (Frequenz/Länge) auf die neuen Signale abbilden. */
export function signalFor(freq: number, ms: number): SignalKind {
  if (ms >= 400) return "done";
  if (freq <= 650) return "stop";
  if (freq >= 950 && ms >= 180) return "go";
  if (freq >= 1100) return "switch";
  return "tick";
}
