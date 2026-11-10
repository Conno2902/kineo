// Klänge für den Begrüßungsbildschirm – komplett im Browser erzeugt (Web Audio), keine Audiodateien.
// Klangbild „Körper & Raum“ statt Kino: echte, physikalisch modellierte Geräusche aus dem Kontext der App.
// • Büro: Atem, Filzklavier, gezupfte Saite, Holz-Klick – ruhig, warm, nah.
// • Studio: Herzschlag, Hantelscheibe (Metall-Modalsynthese), Gummiboden, Magnesia-Klatschen – trocken, kräftig.
// Alles wird einmal als Klangprobe berechnet (Karplus-Strong, Modalsynthese, gefiltertes Rauschen) und dann abgespielt.
// Browser spielen Ton erst nach einer Berührung, einem Klick oder einer Taste ab; vorher bleibt es still.
const KEY = "kineo:splashSound";
export const splashSoundOn = () => { try { return localStorage.getItem(KEY) !== "0"; } catch { return true; } };
export const setSplashSound = (v: boolean) => { try { localStorage.setItem(KEY, v ? "1" : "0"); } catch { /* voll */ } };

type Ctx = AudioContext;
let ctx: Ctx | null = null;
let bus: { out: GainNode; room: GainNode } | null = null;
const cache = new Map<string, AudioBuffer>();

function get(force = false): Ctx | null {
  if (!force && !splashSoundOn()) return null;
  if (!ctx) {
    try {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    } catch { return null; }
    warmOnce(ctx);
  }
  return ctx;
}
/** Läuft der Ton schon (ohne vorherige Berührung blockieren Browser ihn)? */
export const soundRunning = () => !!ctx && ctx.state === "running";
/** Alle Klangproben vorab berechnen (in Leerlaufzeit), damit der erste Klang pünktlich kommt. */
let jobs: (() => AudioBuffer)[] = [];
function warm(c: Ctx) {
  jobs = [() => breath(c, "in", 1.1), () => heart(c), () => felt(c, D3), () => felt(c, A3), () => felt(c, E4), () => felt(c, Fs4), () => felt(c, A4), () => pluck(c, Cs5, 0.45), () => pluck(c, E5, 0.45), () => breath(c, "out", 1.4),
    () => wood(c, E5), () => plate(c, 290, true), () => breath(c, "out", 1.2), () => felt(c, D4), () => felt(c, Cs5), () => felt(c, E5), () => pluck(c, A5, 0.4), () => clap(c), () => plate(c, 300), () => plate(c, 337)];
  const idle = (window as unknown as { requestIdleCallback?: (f: () => void) => void }).requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 30));
  const next = () => { const j = jobs.shift(); if (!j) return; j(); idle(next); };
  idle(next);
}
let warmed = false;
const warmOnce = (c: Ctx) => { if (warmed) return; warmed = true; warm(c); };
/** In einem Klick/Tipp aufrufen: schaltet den Ton frei. */
export function unlockSound(force = false): Promise<boolean> {
  const c = get(force); if (!c) return Promise.resolve(false);
  if (c.state === "running") return Promise.resolve(true);
  return c.resume().then(() => c.state === "running").catch(() => false);
}
/** Prüft beim Öffnen, ob Ton ohne Berührung erlaubt ist – ohne einen Kontext dauerhaft zu blockieren. */
export function trySoundNow(): boolean {
  const c = get(); if (!c) return false;
  if (c.state !== "running") void c.resume().catch(() => undefined);
  return c.state === "running";
}

/* ───────── Ausgang: kleiner, heller Raum (frühe Reflexionen + kurze Fahne), leichter Begrenzer ───────── */
function chain(c: Ctx) {
  if (bus) return bus;
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -10; comp.knee.value = 6; comp.ratio.value = 3; comp.attack.value = 0.003; comp.release.value = 0.2;
  comp.connect(c.destination);
  const out = c.createGain(); out.gain.value = 0.9; out.connect(comp);
  const sr = c.sampleRate; const len = Math.floor(sr * 1.25);
  const ir = c.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    // frühe Reflexionen (Wände, Decke), je Kanal leicht versetzt
    for (let k = 0; k < 9; k++) { const at = Math.floor(sr * (0.006 + k * 0.0071 + (ch ? 0.0023 : 0) + ((k * 37) % 7) * 0.0009)); if (at < len) d[at] += (k % 2 ? -1 : 1) * 0.55 * Math.pow(0.8, k); }
    // diffuse Fahne, Höhen klingen schneller ab (einfacher Tiefpass im Rauschen)
    let lp = 0;
    for (let i = Math.floor(sr * 0.02); i < len; i++) { const x = i / len; lp += (Math.random() * 2 - 1 - lp) * (0.55 - 0.4 * x); d[i] += lp * 0.5 * Math.pow(1 - x, 3.2); }
  }
  const conv = c.createConvolver(); conv.buffer = ir;
  const room = c.createGain(); room.gain.value = 1;
  const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 180;
  room.connect(hp); hp.connect(conv); conv.connect(out);
  bus = { out, room };
  return bus;
}
function pan(c: Ctx, v: number): AudioNode {
  if (typeof c.createStereoPanner !== "function") return c.createGain();
  const p = c.createStereoPanner(); p.pan.value = v; return p;
}
interface PlayOpts { gain?: number; p?: number; room?: number; rate?: number; lp?: number }
/** Klangprobe zum Zeitpunkt t0 abspielen. Die Probe wird erst kurz vorher berechnet (falls noch nicht vorhanden),
 *  damit nichts den Start des Begrüßungsbildschirms blockiert. */
function play(c: Ctx, make: () => AudioBuffer, t0: number, o: PlayOpts = {}) {
  const lead = (t0 - c.currentTime - 0.12) * 1000;
  if (lead <= 0) { start(c, make(), Math.max(t0, c.currentTime + 0.004), o); return; }
  window.setTimeout(() => start(c, make(), Math.max(t0, c.currentTime + 0.004), o), lead);
}
function start(c: Ctx, buf: AudioBuffer, t0: number, { gain = 0.5, p = 0, room = 0.25, rate = 1, lp = 0 }: PlayOpts) {
  const { out, room: r } = chain(c);
  const s = c.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate;
  const g = c.createGain(); g.gain.value = gain;
  let node: AudioNode = s;
  if (lp) { const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = lp; node.connect(f); node = f; }
  const pn = pan(c, p); node.connect(g); g.connect(pn); pn.connect(out);
  const send = c.createGain(); send.gain.value = room; pn.connect(send); send.connect(r);
  s.start(t0);
}
/** Einmal berechnen, dann aus dem Speicher. */
function sample(c: Ctx, key: string, secs: number, fill: (d: Float32Array, sr: number) => void): AudioBuffer {
  const k = `${key}@${c.sampleRate}`; const hit = cache.get(k); if (hit) return hit;
  const b = c.createBuffer(1, Math.floor(c.sampleRate * secs), c.sampleRate);
  const d = b.getChannelData(0); fill(d, c.sampleRate);
  let peak = 0; for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
  if (peak > 0) for (let i = 0; i < d.length; i++) d[i] /= peak; // normalisieren
  cache.set(k, b); return b;
}
const rnd = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647) * 2 - 1; };

/* ───────── Klangquellen ───────── */

/** Gedämpfter Sinus (Rekursion statt sin/exp je Abtastwert – schnell genug fürs Handy). */
function addMode(d: Float32Array, sr: number, f: number, amp: number, tau: number, ph = 0, from = 0, attack = 0) {
  const w = 2 * Math.PI * f / sr, k = Math.exp(-1 / (tau * sr)), cw = Math.cos(w), sw = Math.sin(w);
  let re = Math.cos(ph) * amp, im = Math.sin(ph) * amp; const end = Math.min(d.length, from + Math.ceil(tau * sr * 7)); const at = attack * sr;
  for (let i = from; i < end; i++) {
    const j = i - from; d[i] += at && j < at ? im * (j / at) : im;
    const r2 = (re * cw - im * sw) * k; im = (re * sw + im * cw) * k; re = r2;
  }
}

/** Filzklavier: leicht unharmonische Teiltöne (Saitensteifigkeit), Hammer-Filz, Höhen verklingen schneller. */
function felt(c: Ctx, f: number) {
  return sample(c, `felt${f.toFixed(2)}`, 2.6, (d, sr) => {
    const B = 0.00035, n = rnd(7);
    for (let h = 1; h <= 10; h++) {
      const fh = f * h * Math.sqrt(1 + B * h * h); if (fh > sr / 2.4) break;
      const amp = Math.pow(h, -1.45) * (h === 1 ? 1 : 0.8);
      const tau = 1.6 / (1 + 0.55 * (h - 1)) * (220 / Math.max(110, f)) ** 0.35;
      addMode(d, sr, fh, amp, tau, Math.random() * Math.PI * 2, 0, 0.004);
    }
    let lp = 0; // Filz-Anschlag
    for (let i = 0; i < sr * 0.03; i++) { lp += (n() - lp) * 0.08; d[i] += lp * 0.5 * Math.exp(-i / (sr * 0.006)); }
  });
}
/** Gezupfte Saite (Karplus-Strong) – warm wie eine Nylonsaite, für Glanzpunkte. */
function pluck(c: Ctx, f: number, bright = 0.5) {
  return sample(c, `pluck${f.toFixed(2)}-${bright}`, 2.4, (d, sr) => {
    const N = Math.max(2, Math.round(sr / f)); const line = new Float32Array(N); const n = rnd(11);
    let prev = 0; for (let i = 0; i < N; i++) { prev = prev + (n() - prev) * bright; line[i] = prev; }
    let idx = 0; const damp = 0.996;
    for (let i = 0; i < d.length; i++) {
      const a = line[idx], b = line[(idx + 1) % N];
      const v = damp * (0.5 * (a + b)); d[i] = a; line[idx] = v; idx = (idx + 1) % N;
    }
  });
}
/** Holz-Klick (Marimba-artig, kurz): Grundton + vierfacher Oberton, sehr kurzes Ausklingen. */
function wood(c: Ctx, f: number) {
  return sample(c, `wood${f}`, 0.5, (d, sr) => {
    const n = rnd(3);
    addMode(d, sr, f, 1, 0.09); addMode(d, sr, f * 3.93, 0.35, 0.025);
    for (let i = 0; i < sr * 0.002; i++) d[i] += n() * 0.4;
  });
}
/** Atem: gefiltertes Rauschen mit Mund-/Rachen-Resonanz; ein = Filter öffnet sich, aus = schließt sich. */
function breath(c: Ctx, dir: "in" | "out", secs: number) {
  return sample(c, `breath${dir}${secs}`, secs, (d, sr) => {
    const n = rnd(dir === "in" ? 21 : 23);
    let b1 = 0, b2 = 0, lp = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < d.length; i++) {
      const x = i / d.length;
      // rosa-ähnliches Rauschen
      const w = n(); b1 = 0.99 * b1 + w * 0.05; b2 = 0.9 * b2 + w * 0.15; const pink = b1 + b2 + w * 0.1;
      // Resonanz (zweipoliger Bandpass) wandert mit der Atemrichtung
      const fc = dir === "in" ? 700 + 900 * x : 1500 - 800 * x; const r = 0.985;
      const th = 2 * Math.PI * fc / sr; const y = pink * (1 - r) + 2 * r * Math.cos(th) * y1 - r * r * y2; y2 = y1; y1 = y;
      lp += (pink - lp) * 0.12;
      const env = dir === "in" ? Math.sin(Math.PI * Math.min(1, x * 1.15) / 2) ** 1.6 * (1 - Math.max(0, (x - 0.85) / 0.15)) : Math.min(1, x / 0.08) * (1 - x) ** 1.4;
      d[i] = (y * 6 + lp * 0.6) * env;
    }
  });
}
/** Herzschlag „Lub-Dub“: zwei tiefe, gedämpfte Schläge mit Tonhöhenabfall. */
function heart(c: Ctx) {
  return sample(c, "heart", 0.75, (d, sr) => {
    const beat = (at: number, amp: number, f0: number) => {
      let ph = 0; const n = rnd(5); let lp = 0;
      for (let i = Math.floor(at * sr); i < d.length; i++) {
        const t = i / sr - at; if (t > 0.3) break;
        const f = 38 + (f0 - 38) * Math.exp(-t / 0.035); ph += 2 * Math.PI * f / sr;
        lp += (n() - lp) * 0.03;
        d[i] += amp * (Math.sin(ph) + lp * 0.6) * Math.exp(-t / 0.075) * Math.min(1, t / 0.006);
      }
    };
    beat(0, 1, 78); beat(0.27, 0.62, 92);
  });
}
/** Hantelscheibe aus Gusseisen: Modalsynthese (unharmonische Plattenmoden) + Anschlag + Gummiboden-Dumpf. */
function plate(c: Ctx, f = 310, muted = false) {
  return sample(c, `plate${f}${muted}`, muted ? 0.45 : 1.3, (d, sr) => {
    const modes: [number, number, number][] = [[1, 1, 0.42], [1.594, 0.7, 0.33], [2.136, 0.55, 0.28], [2.296, 0.5, 0.22], [2.653, 0.38, 0.18], [3.156, 0.3, 0.14], [3.6, 0.22, 0.1], [4.06, 0.16, 0.08], [5.21, 0.1, 0.05]];
    const k = muted ? 0.18 : 1; const n = rnd(9);
    for (const [r, a, tau] of modes) {
      addMode(d, sr, f * r * (1 + (Math.random() - 0.5) * 0.004), a, tau * k, Math.random() * 6.28);
    }
    let lp = 0; // metallischer Anschlag
    for (let i = 0; i < sr * 0.012; i++) { d[i] += n() * 0.9 * Math.exp(-i / (sr * 0.0025)); }
    let ph = 0; // Gummiboden
    for (let i = 0; i < sr * 0.25 && i < d.length; i++) { const t = i / sr; ph += 2 * Math.PI * (55 + 70 * Math.exp(-t / 0.02)) / sr; lp += (n() - lp) * 0.05; d[i] += (Math.sin(ph) * 1.6 + lp) * Math.exp(-t / 0.06); }
  });
}
/** Magnesia-Klatschen: mehrere Mikro-Anschläge der Hände + feiner Staub. */
function clap(c: Ctx) {
  return sample(c, "clap", 0.6, (d, sr) => {
    const n = rnd(13); let y1 = 0, y2 = 0; const fc = 1150, r = 0.93, th = 2 * Math.PI * fc / sr;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      const burst = [0, 0.009, 0.017].reduce((a, at, j) => a + (t >= at ? Math.exp(-(t - at) / (j === 2 ? 0.05 : 0.006)) : 0), 0);
      const w = n() * burst; const y = w * (1 - r) * 4 + 2 * r * Math.cos(th) * y1 - r * r * y2; y2 = y1; y1 = y;
      d[i] = y + n() * 0.05 * Math.exp(-t / 0.18);
    }
  });
}

// Tonart D-Dur mit None/Sexte – modern, offen, nicht verspielt.
const D3 = 146.83, A3 = 220, D4 = 293.66, E4 = 329.63, Fs4 = 369.99, A4 = 440, B4 = 493.88, Cs5 = 554.37, E5 = 659.25, A5 = 880;

/** Begrüßung (~3 s): Einatmen → Herzschlag, wenn der Schriftzug steht → warmer Filzklavier-Akkord → gezupfter Glanzpunkt. */
export function playWelcome() {
  const c = get(); if (!c || c.state !== "running") return;
  const t = c.currentTime + 0.05;
  play(c, () => breath(c, "in", 1.1), t, { gain: 0.16, room: 0.15 });
  play(c, () => heart(c), t + 0.62, { gain: 0.95, room: 0.08, lp: 900 });
  const chord = t + 1.05;
  [D3, A3, E4, Fs4, A4].forEach((f, i) => play(c, () => felt(c, f), chord + i * 0.045, { gain: 0.19 - i * 0.012, p: (i - 2) * 0.22, room: 0.32 }));
  play(c, () => pluck(c, Cs5, 0.45), chord + 0.42, { gain: 0.16, p: 0.35, room: 0.45 });
  play(c, () => pluck(c, E5, 0.45), chord + 0.62, { gain: 0.12, p: -0.3, room: 0.5 });
  play(c, () => breath(c, "out", 1.4), chord + 0.1, { gain: 0.07, room: 0.2 });
}
let lastHover = 0;
/** Darüberfahren/Wechsel: Büro = leiser Holz-Klick mit Luft; Studio = gedämpfte Hantelscheibe auf Gummi. */
export function playHover(side: "buero" | "studio") {
  const c = get(); if (!c || c.state !== "running") return;
  const now = performance.now(); if (now - lastHover < 160) return; lastHover = now;
  const t = c.currentTime + 0.01;
  if (side === "buero") {
    play(c, () => wood(c, E5), t, { gain: 0.22, p: -0.25, room: 0.3 });
    play(c, () => felt(c, A4), t + 0.015, { gain: 0.06, p: -0.25, room: 0.3 });
  } else {
    play(c, () => plate(c, 290, true), t, { gain: 0.32, p: 0.25, room: 0.12 });
  }
}
/** Auswahl: Büro = Ausatmen + aufsteigendes Filzklavier; Studio = Hantel abgelegt + Herzschlag + Magnesia. */
export function playPick(side: "buero" | "studio") {
  const c = get(); if (!c || c.state !== "running") return;
  const t = c.currentTime + 0.02;
  if (side === "buero") {
    play(c, () => breath(c, "out", 1.2), t, { gain: 0.13, room: 0.18 });
    [D4, Fs4, A4, Cs5, E5].forEach((f, i) => play(c, () => felt(c, f), t + 0.05 + i * 0.075, { gain: 0.17 - i * 0.015, p: (i - 2) * 0.2, room: 0.38 }));
    play(c, () => pluck(c, A5, 0.4), t + 0.5, { gain: 0.1, p: 0.3, room: 0.5 });
  } else {
    play(c, () => clap(c), t, { gain: 0.32, p: -0.15, room: 0.22 });
    play(c, () => plate(c, 300), t + 0.16, { gain: 0.42, p: 0.18, room: 0.16 });
    play(c, () => plate(c, 337), t + 0.205, { gain: 0.25, p: 0.3, room: 0.16 });
    play(c, () => heart(c), t + 0.42, { gain: 0.9, room: 0.06, lp: 900 });
    play(c, () => felt(c, D3), t + 0.44, { gain: 0.12, room: 0.2 });
  }
}
/** Wechsel Frau/Mann: kurzer gezupfter Doppelton (höher für Frau). */
export function playFigure(v: "w" | "m") {
  const c = get(); if (!c || c.state !== "running") return;
  const t = c.currentTime + 0.01;
  play(c, () => wood(c, v === "w" ? B4 * 2 : E5), t, { gain: 0.12, room: 0.2 });
  play(c, () => pluck(c, v === "w" ? Cs5 : A4, 0.5), t + 0.05, { gain: 0.12, room: 0.35 });
}

/** Pausen-Hinweis im Arbeitsalltag: zwei weiche Klaviertöne und ein heller Saitenton – hörbar, aber nicht aufdringlich.
 *  Unabhängig vom Begrüßungsklang (eigene Einstellung); klappt nur, wenn der Ton in dieser Sitzung schon freigeschaltet wurde. */
export function playNudge(): boolean {
  const c = get(true); if (!c || c.state !== "running") return false;
  const t = c.currentTime + 0.03;
  play(c, () => felt(c, A4), t, { gain: 0.2, p: -0.15, room: 0.35 });
  play(c, () => felt(c, E5), t + 0.16, { gain: 0.18, p: 0.15, room: 0.35 });
  play(c, () => pluck(c, A5, 0.4), t + 0.42, { gain: 0.1, room: 0.5 });
  return true;
}
