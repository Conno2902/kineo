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

/** Ausgang: großer Raumhall (selbst erzeugte Stereo-Impulsantwort), sanfte Sättigung und Begrenzer – klingt nach Kino, nicht nach Piepser. */
function chain(c: Ctx) {
  if (bus) return bus;
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.25;
  comp.connect(c.destination);
  const out = c.createGain(); out.gain.value = 0.95; out.connect(comp);
  const conv = c.createConvolver();
  const len = Math.floor(c.sampleRate * 3.2);
  const ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) { const x = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - x, 2.6) * (i < c.sampleRate * 0.012 ? i / (c.sampleRate * 0.012) : 1); }
  }
  conv.buffer = ir;
  const verb = c.createGain(); verb.gain.value = 0.42;
  const verbLp = c.createBiquadFilter(); verbLp.type = "lowpass"; verbLp.frequency.value = 5200;
  verb.connect(conv); conv.connect(verbLp); verbLp.connect(out);
  bus = { out, verb };
  return bus;
}
function noiseBuf(c: Ctx, secs: number) {
  const b = c.createBuffer(1, Math.floor(c.sampleRate * secs), c.sampleRate);
  const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
function pan(c: Ctx, v: number): AudioNode {
  if (typeof c.createStereoPanner !== "function") return c.createGain();
  const p = c.createStereoPanner(); p.pan.value = v; return p;
}
/** Ein Ton mit Hüllkurve; mehrere leicht verstimmte Oszillatoren für Breite und Wärme. */
function tone(c: Ctx, f: number, t0: number, { dur = 1.6, peak = 0.05, type = "sine" as OscillatorType, detune = 5, cut = 3600, send = 0.6, attack = 0.015, p = 0 } = {}) {
  const { out, verb } = chain(c);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = cut;
  const pn = pan(c, p);
  g.connect(lp); lp.connect(pn); pn.connect(out);
  const s = c.createGain(); s.gain.value = send; pn.connect(s); s.connect(verb);
  for (const dt of [-detune, detune]) {
    const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = dt;
    o.connect(g); o.start(t0); o.stop(t0 + dur + 0.05);
  }
}
/** Glocke/Glanzlicht: Grundton plus unharmonische Obertöne, langer Hall. */
function bell(c: Ctx, f: number, t0: number, { peak = 0.02, dur = 2.2, p = 0, send = 1 } = {}) {
  tone(c, f, t0, { dur, peak, attack: 0.003, send, p, detune: 2, cut: 9000 });
  tone(c, f * 2.76, t0, { dur: dur * 0.45, peak: peak * 0.35, attack: 0.002, send, p: -p, detune: 1, cut: 12000 });
  tone(c, f * 5.4, t0, { dur: dur * 0.2, peak: peak * 0.15, attack: 0.002, send, p, detune: 1, cut: 14000 });
}
function whoosh(c: Ctx, t0: number, { dur = 1.1, from = 300, to = 2600, peak = 0.05, q = 1.4, swell = 0.6 } = {}) {
  const { out, verb } = chain(c);
  const n = c.createBufferSource(); n.buffer = noiseBuf(c, dur + 0.1);
  const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = q;
  bp.frequency.setValueAtTime(from, t0); bp.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + dur * swell); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  n.connect(bp); bp.connect(g); g.connect(out); g.connect(verb);
  n.start(t0); n.stop(t0 + dur + 0.1);
}
/** Einschlag: tiefer Puls mit Tonhöhenabfall, Oberton für Handy-Lautsprecher, Anschlagsrauschen und Hallfahne. */
function impact(c: Ctx, t0: number, { peak = 0.3, from = 140, to = 38, dur = 1.4, body = 0.06, air = 0.05 } = {}) {
  const { out, verb } = chain(c);
  const o = c.createOscillator(); o.type = "sine";
  o.frequency.setValueAtTime(from, t0); o.frequency.exponentialRampToValueAtTime(to, t0 + dur * 0.5);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + dur + 0.05);
  // Oberton (auf kleinen Lautsprechern hörbar)
  const o2 = c.createOscillator(); o2.type = "triangle";
  o2.frequency.setValueAtTime(from * 2, t0); o2.frequency.exponentialRampToValueAtTime(to * 2.5, t0 + dur * 0.4);
  const g2 = c.createGain(); g2.gain.setValueAtTime(0.0001, t0);
  g2.gain.exponentialRampToValueAtTime(body, t0 + 0.006); g2.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.55);
  o2.connect(g2); g2.connect(out); g2.connect(verb); o2.start(t0); o2.stop(t0 + dur);
  // Anschlag + Raum
  const n = c.createBufferSource(); n.buffer = noiseBuf(c, 1.2);
  const lp = c.createBiquadFilter(); lp.type = "lowpass";
  lp.frequency.setValueAtTime(5200, t0); lp.frequency.exponentialRampToValueAtTime(260, t0 + 0.9);
  const ng = c.createGain(); ng.gain.setValueAtTime(air, t0); ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.1);
  n.connect(lp); lp.connect(ng); ng.connect(out); ng.connect(verb); n.start(t0); n.stop(t0 + 1.2);
}
/** „Braam“: breite, verstimmte Sägezahn-Fläche, deren Filter sich öffnet und wieder schließt – der Kino-Akkord. */
function braam(c: Ctx, freqs: number[], t0: number, { dur = 2.6, peak = 0.07, open = 2400, closed = 260, rise = 0.18 } = {}) {
  const { out, verb } = chain(c);
  const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 3.5;
  lp.frequency.setValueAtTime(closed, t0); lp.frequency.exponentialRampToValueAtTime(open, t0 + rise); lp.frequency.exponentialRampToValueAtTime(closed * 1.6, t0 + dur);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + 0.04); g.gain.setTargetAtTime(peak * 0.55, t0 + 0.3, 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  const s = c.createGain(); s.gain.value = 0.55;
  lp.connect(g); g.connect(out); g.connect(s); s.connect(verb);
  freqs.forEach((f, i) => {
    for (const dt of [-11, 0, 11]) {
      const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; o.detune.value = dt + (i % 2 ? 3 : -3);
      const pn = pan(c, dt / 16); o.connect(pn); pn.connect(lp); o.start(t0); o.stop(t0 + dur + 0.05);
    }
  });
}
/** Aufbauender Sog vor dem Einschlag: Rauschen + steigende Fläche. */
function riser(c: Ctx, t0: number, len: number, { peak = 0.04, f = 146.83 } = {}) {
  whoosh(c, t0, { dur: len, from: 180, to: 5200, peak, q: 0.9, swell: 0.97 });
  const { out, verb } = chain(c);
  const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 5;
  lp.frequency.setValueAtTime(200, t0); lp.frequency.exponentialRampToValueAtTime(3200, t0 + len);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak * 0.6, t0 + len * 0.96); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len + 0.04);
  lp.connect(g); g.connect(out); g.connect(verb);
  for (const dt of [-14, 14]) {
    const o = c.createOscillator(); o.type = "sawtooth"; o.detune.value = dt;
    o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(f * 2, t0 + len);
    o.connect(lp); o.start(t0); o.stop(t0 + len + 0.06);
  }
}

// Tonart D: Grundton D, Quinte A – offen, kraftvoll, weder fröhlich-verspielt noch düster.
const D1 = 36.71, D2 = 73.42, A2 = 110, D3 = 146.83, A3 = 220, D4 = 293.66, Fs4 = 369.99, A4 = 440, D5 = 587.33, A5 = 880, D6 = 1174.66, E6 = 1318.51, A6 = 1760;

/** Begrüßung (~3,5 s): Sog → Einschlag genau zum fertigen Schriftzug → breiter Akkord → Glanzlichter im Hall. */
export function playWelcome() {
  const c = get(); if (!c || c.state !== "running") return;
  const t = c.currentTime + 0.05;
  const hit = t + 0.78;
  riser(c, t, 0.78, { peak: 0.035, f: D3 });
  impact(c, hit, { peak: 0.34, from: 120, to: D1, dur: 1.9, body: 0.07, air: 0.055 });
  braam(c, [D2, A2, D3], hit, { dur: 3.0, peak: 0.06, open: 2200, closed: 240 });
  // warme Fläche darüber, langsam aufblühend
  [A3, D4, Fs4, A4].forEach((f, i) => tone(c, f, hit + 0.05 + i * 0.07, { dur: 3.0 - i * 0.15, peak: 0.022, type: "triangle", cut: 2400, attack: 0.35, send: 0.8, p: (i - 1.5) * 0.4 }));
  // Glanzlichter
  bell(c, D5, hit + 0.42, { peak: 0.018, p: -0.45 });
  bell(c, A5, hit + 0.6, { peak: 0.015, p: 0.45 });
  bell(c, D6, hit + 0.82, { peak: 0.012, p: -0.2, dur: 2.6 });
  whoosh(c, hit + 0.02, { dur: 1.6, from: 4200, to: 400, peak: 0.022, swell: 0.08 });
}
let lastHover = 0;
/** Darüberfahren/Wechsel: Büro = gläserner Schimmer, Studio = tiefer, gedämpfter Trommelschlag mit Metallglanz. */
export function playHover(side: "buero" | "studio") {
  const c = get(); if (!c || c.state !== "running") return;
  const now = performance.now(); if (now - lastHover < 160) return; lastHover = now;
  const t = c.currentTime + 0.01;
  if (side === "buero") {
    whoosh(c, t, { dur: 0.45, from: 2400, to: 7000, peak: 0.016, q: 2.2, swell: 0.4 });
    bell(c, E6, t + 0.02, { peak: 0.014, p: -0.3, dur: 1.4 });
    bell(c, A6, t + 0.08, { peak: 0.009, p: 0.3, dur: 1.2 });
  } else {
    impact(c, t, { peak: 0.2, from: 110, to: 42, dur: 0.7, body: 0.045, air: 0.02 });
    tone(c, D2, t, { dur: 0.6, peak: 0.03, type: "sawtooth", cut: 420, send: 0.35, attack: 0.006 });
    bell(c, 523.25, t + 0.01, { peak: 0.006, dur: 0.6, send: 0.6 });
  }
}
/** Auswahl: Büro hell, weit und aufsteigend; Studio als Kino-Einschlag mit „Braam“. */
export function playPick(side: "buero" | "studio") {
  const c = get(); if (!c || c.state !== "running") return;
  const t = c.currentTime + 0.02;
  if (side === "buero") {
    whoosh(c, t, { dur: 0.9, from: 500, to: 6000, peak: 0.04, swell: 0.5 });
    impact(c, t, { peak: 0.12, from: 160, to: 70, dur: 0.6, body: 0.03, air: 0.025 });
    [D4, A4, D5, Fs4 * 2, A5].forEach((f, i) => tone(c, f, t + i * 0.055, { dur: 2.2 - i * 0.12, peak: 0.024, type: "triangle", send: 0.9, attack: 0.008, cut: 5200, p: (i - 2) * 0.3 }));
    tone(c, D3, t + 0.05, { dur: 2.4, peak: 0.03, cut: 1400, attack: 0.25, send: 0.7 });
    bell(c, D6, t + 0.3, { peak: 0.013, dur: 2.4, p: 0.2 });
  } else {
    impact(c, t, { peak: 0.38, from: 150, to: D1, dur: 1.6, body: 0.08, air: 0.06 });
    braam(c, [D2, A2, D3, A3], t + 0.01, { dur: 2.2, peak: 0.075, open: 2800, closed: 220, rise: 0.12 });
    whoosh(c, t + 0.03, { dur: 0.9, from: 3200, to: 260, peak: 0.03, swell: 0.1 });
    bell(c, D5, t + 0.25, { peak: 0.01, dur: 1.8, p: 0.35, send: 1 });
  }
}
