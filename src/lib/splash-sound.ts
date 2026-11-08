// Klänge für den Begrüßungsbildschirm – komplett im Browser erzeugt (Web Audio), keine Audiodateien.
// Browser spielen Ton erst nach einer Berührung, einem Klick oder einer Taste ab; vorher bleibt es still.
const KEY = "kineo:splashSound";
export const splashSoundOn = () => { try { return localStorage.getItem(KEY) !== "0"; } catch { return true; } };
export const setSplashSound = (v: boolean) => { try { localStorage.setItem(KEY, v ? "1" : "0"); } catch { /* voll */ } };

type Ctx = AudioContext;
let ctx: Ctx | null = null;
let bus: { out: GainNode; verb: GainNode } | null = null;

function get(): Ctx | null {
  if (!splashSoundOn()) return null;
  if (!ctx) {
    try {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    } catch { return null; }
  }
  return ctx;
}
/** Läuft der Ton schon (ohne vorherige Berührung blockieren Browser ihn)? */
export const soundRunning = () => !!ctx && ctx.state === "running";
/** In einem Klick/Tipp aufrufen: schaltet den Ton frei. */
export function unlockSound(): Promise<boolean> {
  const c = get(); if (!c) return Promise.resolve(false);
  if (c.state === "running") return Promise.resolve(true);
  return c.resume().then(() => c.state === "running").catch(() => false);
}
/** Prüft beim Öffnen, ob Ton ohne Berührung erlaubt ist – ohne einen Kontext dauerhaft zu blockieren. */
export function trySoundNow(): boolean {
  const c = get(); if (!c) return false;
  if (c.state !== "running") void c.resume().catch(() => undefined);
  return c.state === "running";
}

/** Ausgang mit sanftem Raumhall (selbst erzeugte Impulsantwort) und Begrenzer. */
function chain(c: Ctx) {
  if (bus) return bus;
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -16; comp.ratio.value = 4;
  comp.connect(c.destination);
  const out = c.createGain(); out.gain.value = 0.9; out.connect(comp);
  const conv = c.createConvolver();
  const len = Math.floor(c.sampleRate * 1.8);
  const ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
  conv.buffer = ir;
  const verb = c.createGain(); verb.gain.value = 0.35;
  verb.connect(conv); conv.connect(out);
  bus = { out, verb };
  return bus;
}
function noiseBuf(c: Ctx, secs: number) {
  const b = c.createBuffer(1, Math.floor(c.sampleRate * secs), c.sampleRate);
  const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
/** Ein weicher Ton mit Hüllkurve; zwei leicht verstimmte Oszillatoren für Wärme. */
function tone(c: Ctx, f: number, t0: number, { dur = 1.6, peak = 0.05, type = "sine" as OscillatorType, detune = 5, cut = 3600, send = 0.6, attack = 0.015 } = {}) {
  const { out, verb } = chain(c);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = cut;
  g.connect(lp); lp.connect(out);
  const s = c.createGain(); s.gain.value = send; lp.connect(s); s.connect(verb);
  for (const dt of [-detune, detune]) {
    const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = dt;
    o.connect(g); o.start(t0); o.stop(t0 + dur + 0.05);
  }
}
function whoosh(c: Ctx, t0: number, { dur = 1.1, from = 300, to = 2600, peak = 0.05 } = {}) {
  const { out, verb } = chain(c);
  const n = c.createBufferSource(); n.buffer = noiseBuf(c, dur + 0.1);
  const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 1.4;
  bp.frequency.setValueAtTime(from, t0); bp.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  n.connect(bp); bp.connect(g); g.connect(out); g.connect(verb);
  n.start(t0); n.stop(t0 + dur + 0.1);
}
function thump(c: Ctx, t0: number, { peak = 0.22, from = 150, to = 45, dur = 0.32 } = {}) {
  const { out } = chain(c);
  const o = c.createOscillator(); o.type = "sine";
  o.frequency.setValueAtTime(from, t0); o.frequency.exponentialRampToValueAtTime(to, t0 + dur * 0.6);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + dur + 0.05);
  const n = c.createBufferSource(); n.buffer = noiseBuf(c, 0.05);
  const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 2400;
  const ng = c.createGain(); ng.gain.setValueAtTime(0.04, t0); ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.04);
  n.connect(hp); hp.connect(ng); ng.connect(out); n.start(t0); n.stop(t0 + 0.06);
}

/** Begrüßung: warmer, aufsteigender Akkord mit Luftzug und zwei Glanzlichtern – das „Kineo“-Signet. */
export function playWelcome() {
  const c = get(); if (!c || c.state !== "running") return;
  const t = c.currentTime + 0.05;
  whoosh(c, t, { dur: 1.3, from: 220, to: 2200, peak: 0.035 });
  [146.83, 220, 293.66, 369.99, 440, 587.33].forEach((f, i) => tone(c, f, t + 0.12 + i * 0.085, { dur: 2.6 - i * 0.12, peak: i < 2 ? 0.05 : 0.032, type: i < 2 ? "sine" : "triangle", cut: 2600 }));
  tone(c, 1174.66, t + 0.7, { dur: 1.2, peak: 0.014, send: 0.9 });
  tone(c, 1760, t + 0.82, { dur: 1.0, peak: 0.01, send: 1 });
}
let lastHover = 0;
/** Darüberfahren/Wechsel: Büro = heller Glas-Klang, Studio = tiefer, gedämpfter Schlag. */
export function playHover(side: "buero" | "studio") {
  const c = get(); if (!c || c.state !== "running") return;
  const now = performance.now(); if (now - lastHover < 140) return; lastHover = now;
  const t = c.currentTime + 0.01;
  if (side === "buero") { tone(c, 1318.5, t, { dur: 0.7, peak: 0.022, send: 0.9, attack: 0.004 }); tone(c, 1975.5, t + 0.04, { dur: 0.55, peak: 0.012, send: 1, attack: 0.004 }); }
  else { thump(c, t, { peak: 0.16 }); tone(c, 110, t, { dur: 0.45, peak: 0.03, type: "sawtooth", cut: 520, send: 0.3, attack: 0.008 }); }
}
/** Auswahl: Büro hell und aufsteigend, Studio kraftvoll mit Schlag und Filterfahrt. */
export function playPick(side: "buero" | "studio") {
  const c = get(); if (!c || c.state !== "running") return;
  const t = c.currentTime + 0.02;
  if (side === "buero") {
    whoosh(c, t, { dur: 0.7, from: 600, to: 4200, peak: 0.04 });
    [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => tone(c, f, t + i * 0.06, { dur: 1.4, peak: 0.028, type: "triangle", send: 0.8, attack: 0.006 }));
  } else {
    thump(c, t, { peak: 0.3, from: 180, to: 40, dur: 0.45 });
    const { out, verb } = chain(c);
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 6;
    lp.frequency.setValueAtTime(320, t); lp.frequency.exponentialRampToValueAtTime(2600, t + 0.35); lp.frequency.exponentialRampToValueAtTime(500, t + 1.1);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    lp.connect(g); g.connect(out); g.connect(verb);
    [73.42, 110, 146.83].forEach((f) => { const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; o.connect(lp); o.start(t); o.stop(t + 1.25); });
    whoosh(c, t + 0.05, { dur: 0.6, from: 1800, to: 300, peak: 0.03 });
  }
}
