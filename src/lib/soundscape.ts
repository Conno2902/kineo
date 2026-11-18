// Kineo-Klangszene 3D – räumlicher Raumklang für Begrüßung und Bereichswechsel (v4, 18.11.2026).
// Prinzip (wie eine Spiel-Engine, nicht wie eine abgespielte Stereodatei):
// • Jede Klangquelle ist eine eigene, trockene Mono-Spur (tools/sound/scene3d.py: physikalisch modelliert, lizenzfrei).
// • Sie steht an einem festen Ort im virtuellen Raum (Meter; Hörer im Ursprung, Blick nach −Z, +X rechts, +Y oben)
//   und wird live über HRTF (kopfbezogene Übertragungsfunktion) räumlich gemacht – mit Kopfhörern echtes 3D: vorn,
//   hinten, oben, Entfernung. Auf Lautsprechern wahlweise klassisches Stereo.
// • Der Raum (Nachhall) entsteht live aus einer berechneten Raumimpulsantwort mit frequenzabhängiger Nachhallzeit:
//   Büro ≈ 0,45 s (Parkett, Glas, Akustikdecke), Studio ≈ 1,2 s (große Halle, Gummiboden, Beton).
// • Ereignisse (Autos vor dem Fenster, Schritte im Flur, Tür, Hantelscheiben) kommen zufällig, aus wechselnden
//   Richtungen und mit leicht variierter Tonhöhe – nie zweimal gleich, keine hörbare Schleife.
// • Begrüßung: Büro links, Studio rechts, beide leise; beim Darüberfahren „betritt“ man den Raum (er legt sich rund um
//   den Kopf), der andere rückt nach hinten weg. Neigt man das Handy, dreht sich der Kopf leicht mit.
import luftB from "@/assets/sound/scene/buero-luft.m4a";
import stadtB from "@/assets/sound/scene/buero-stadt.m4a";
import stimmenB from "@/assets/sound/scene/buero-stimmen.m4a";
import auto1 from "@/assets/sound/scene/buero-auto1.m4a";
import auto2 from "@/assets/sound/scene/buero-auto2.m4a";
import auto3 from "@/assets/sound/scene/buero-auto3.m4a";
import auto4 from "@/assets/sound/scene/buero-auto4.m4a";
import auto5 from "@/assets/sound/scene/buero-auto5.m4a";
import schritte1 from "@/assets/sound/scene/buero-schritte1.m4a";
import schritte2 from "@/assets/sound/scene/buero-schritte2.m4a";
import schritte3 from "@/assets/sound/scene/buero-schritte3.m4a";
import tuer from "@/assets/sound/scene/buero-tuer.m4a";
import luftS from "@/assets/sound/scene/studio-luft.m4a";
import laufband from "@/assets/sound/scene/studio-laufband.m4a";
import rudern from "@/assets/sound/scene/studio-rudern.m4a";
import scheibe1 from "@/assets/sound/scene/studio-scheibe1.m4a";
import scheibe2 from "@/assets/sound/scene/studio-scheibe2.m4a";
import scheibe3 from "@/assets/sound/scene/studio-scheibe3.m4a";
import scheibe4 from "@/assets/sound/scene/studio-scheibe4.m4a";
import scheibe5 from "@/assets/sound/scene/studio-scheibe5.m4a";
import goBuero from "@/assets/sound/scene/go-buero.m4a";
import goStudio from "@/assets/sound/scene/go-studio.m4a";

export type Side = "buero" | "studio";
type V3 = [number, number, number];
/** Dauerquelle: Schleife (Länge L ohne Vor-/Nachlauf), an einem oder mehreren Orten (mehrere = breite, diffuse Quelle). */
interface Bed { url: string; L: number; at: V3[]; db: number; send: number }
/** Ereignis: zufällige Variante, zufälliger Abstand, Weg von→nach (oder fester Ort). */
interface Ev { urls: string[]; every: [number, number]; first: [number, number]; db: [number, number]; send: number; rate: [number, number]; path: (r: () => number) => [V3, V3] }
interface Room { rt: [number, number][]; len: number; pre: number; er: [number, number][]; wet: number }
interface SceneDef { beds: Bed[]; events: Ev[]; room: Room; go: { url: string; at: V3; db: number; send: number }; db: number }

const PRE = 0.5; // Vor-/Nachlauf der Schleifen-Dateien (robust gegen AAC-Priming)
const lerp = (a: number, b: number, x: number) => a + (b - a) * x;
const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length) % a.length];

const SCENES: Record<Side, SceneDef> = {
  // Helles Büro, Schreibtisch; Fenster (gekippt) links, Tür zum Flur hinten rechts, Lüftungsauslass an der Decke.
  buero: {
    db: -9, // Pegel abgestimmt mit tools/sound/preview3d.py --calib: Büro im Fokus ≈ −27 LUFS, Studio ≈ −26 LUFS (Lautstärke „Mittel“)
    room: { rt: [[125, 0.55], [500, 0.45], [2000, 0.4], [8000, 0.3]], len: 1.0, pre: 0.004, wet: 0.55,
      er: [[0.0045, 0.5], [0.0072, 0.38], [0.011, 0.3], [0.0165, 0.24], [0.023, 0.18], [0.031, 0.12]] },
    beds: [
      { url: luftB, L: 24, at: [[-0.8, 1.7, -1.2], [1.3, 1.6, 0.9]], db: -3, send: 0.35 },
      { url: stadtB, L: 48, at: [[-2.4, 0.4, -1.7], [-2.5, 0.5, 0.7]], db: -2, send: 0.45 },
      { url: stimmenB, L: 44, at: [[2.3, 0, 2.7]], db: -13, send: 0.55 },
    ],
    events: [
      { urls: [auto1, auto2, auto3, auto4, auto5], every: [7, 19], first: [1.5, 5], db: [-6, -2], send: 0.45, rate: [0.97, 1.03],
        path: (r) => { const z0 = -3.6, z1 = 3.2; return r() < 0.5 ? [[-2.6, 0.5, z0], [-2.6, 0.5, z1]] : [[-2.6, 0.5, z1], [-2.6, 0.5, z0]]; } },
      { urls: [schritte1, schritte2, schritte3], every: [22, 45], first: [8, 16], db: [-12, -9], send: 0.5, rate: [0.97, 1.03],
        path: (r) => (r() < 0.5 ? [[4.6, -0.2, 3.3], [-2.2, -0.2, 3.7]] : [[-2.2, -0.2, 3.7], [4.6, -0.2, 3.3]]) },
      { urls: [tuer], every: [40, 80], first: [18, 30], db: [-13, -9], send: 0.6, rate: [0.94, 1.04],
        path: (r) => { const p: V3 = [lerp(2.5, 5, r()), 0, lerp(4, 6, r())]; return [p, p]; } },
    ],
    go: { url: goBuero, at: [0.75, -0.45, -0.55], db: 4, send: 0.25 },
  },
  // Dunkles, großes Studio: Laufband hinten links, Luft-Rudergerät rechts, Lüftung unter der hohen Decke.
  studio: {
    db: -5,
    room: { rt: [[125, 1.5], [500, 1.15], [2000, 0.95], [8000, 0.55]], len: 2.2, pre: 0.012, wet: 0.75,
      er: [[0.012, 0.42], [0.021, 0.34], [0.033, 0.28], [0.047, 0.22], [0.061, 0.16], [0.078, 0.11]] },
    beds: [
      { url: luftS, L: 24, at: [[-3, 3.4, -4], [3.2, 3.6, 1.2]], db: -6, send: 0.5 },
      { url: laufband, L: 20, at: [[-4.6, 0.1, -6.4]], db: -8, send: 0.6 },
      { url: rudern, L: 24, at: [[3.9, 0, -2.6]], db: -11, send: 0.5 },
    ],
    events: [
      { urls: [scheibe1, scheibe2, scheibe3, scheibe4, scheibe5], every: [6, 16], first: [2, 6], db: [-6, -1], send: 0.65, rate: [0.94, 1.06],
        path: (r) => { const p: V3 = [lerp(-6.5, 6.5, r()), -0.3, lerp(-9.5, -2.5, r())]; return [p, p]; } },
    ],
    go: { url: goStudio, at: [0.7, -1.2, -1.3], db: 2, send: 0.45 },
  },
};

/* ───────── Raumimpulsantwort (Stereo, frequenzabhängiger Nachhall, frühe Reflexionen) ───────── */
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function biquad(x: Float32Array, type: "lp" | "hp", f: number, sr: number) {
  const w = 2 * Math.PI * f / sr, cw = Math.cos(w), al = Math.sin(w) / (2 * Math.SQRT1_2);
  const b0 = type === "lp" ? (1 - cw) / 2 : (1 + cw) / 2, b1 = type === "lp" ? 1 - cw : -(1 + cw), a0 = 1 + al, a1 = -2 * cw, a2 = 1 - al;
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
function roomIR(c: BaseAudioContext, room: Room, seed: number): AudioBuffer {
  const sr = c.sampleRate, n = Math.floor(room.len * sr);
  const buf = c.createBuffer(2, n, sr);
  const r = rng(seed);
  const edges = room.rt.map((b, i, a) => (i < a.length - 1 ? Math.sqrt(b[0] * a[i + 1][0]) : 0));
  for (let ch = 0; ch < 2; ch++) {
    const white = new Float32Array(n); for (let i = 0; i < n; i++) white[i] = r() * 2 - 1;
    const out = buf.getChannelData(ch);
    // Bänder: <e0, e0–e1, e1–e2, >e2 (je zweimal gefiltert ≈ 4. Ordnung)
    room.rt.forEach(([, T], k) => {
      let b = white;
      if (k > 0) b = biquad(biquad(b, "hp", edges[k - 1], sr), "hp", edges[k - 1], sr);
      if (k < room.rt.length - 1) b = biquad(biquad(b, "lp", edges[k], sr), "lp", edges[k], sr);
      const dk = Math.exp(-6.91 / (T * sr)); let e = 1;
      for (let i = 0; i < n; i++) { out[i] += b[i] * e; e *= dk; }
    });
    const p0 = Math.floor(room.pre * sr), on = Math.floor(0.02 * sr);
    for (let i = 0; i < n; i++) { const x = (i - p0) / on; out[i] *= i < p0 ? 0 : x < 1 ? x * x : 1; }
    for (const [dt, g] of room.er) { const j = Math.floor((dt * (1 + (r() - 0.5) * 0.12)) * sr); if (j < n) out[j] += g * (r() < 0.4 ? -1 : 1) * 0.6; }
  }
  let e = 0; for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < n; i++) e += d[i] * d[i]; }
  const k = 1 / Math.sqrt(e / 2 || 1);
  for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < n; i++) d[i] *= k; }
  return buf;
}

/* ───────── Laden ───────── */
const files = new Map<string, Promise<AudioBuffer | null>>();
function load(c: BaseAudioContext, url: string): Promise<AudioBuffer | null> {
  let p = files.get(url);
  if (!p) {
    p = fetch(url).then((r) => r.arrayBuffer())
      .then((a) => new Promise<AudioBuffer>((ok, bad) => { const r = c.decodeAudioData(a, ok, bad); if (r && typeof r.then === "function") r.then(ok, bad); }))
      .catch(() => null);
    files.set(url, p);
  }
  return p;
}
const urlsOf = (s: Side) => { const d = SCENES[s]; return [...d.beds.map((b) => b.url), ...d.events.flatMap((e) => e.urls), d.go.url]; };
export function preloadScene(c: BaseAudioContext, sides: Side[] = ["buero", "studio"]) { for (const s of sides) for (const u of urlsOf(s)) void load(c, u); }

/* ───────── Raumlage je Zustand: Leerlauf (Raum zur Seite gerafft), Fokus (rundum), Hintergrund (weit weg) ───────── */
interface Pose { center: number; squash: number; dist: number; gain: number }
const POSE: Record<"idle" | "focus" | "back", (s: Side) => Pose> = {
  idle: (s) => ({ center: s === "buero" ? -1.1 : 1.1, squash: 0.36, dist: 1.5, gain: 0.5 }),
  focus: () => ({ center: 0, squash: 1, dist: 1, gain: 1 }),
  back: (s) => ({ center: s === "buero" ? -2.0 : 2.0, squash: 0.3, dist: 2.6, gain: 0.08 }),
};
function place(p: V3, q: Pose): V3 {
  const [x, y, z] = p;
  const h = Math.hypot(x, z), r = Math.hypot(h, y) || 0.001;
  const az = Math.atan2(x, -z) * q.squash + q.center, el = Math.atan2(y, h);
  const R = r * q.dist;
  return [R * Math.cos(el) * Math.sin(az), R * Math.sin(el), -R * Math.cos(el) * Math.cos(az)];
}

/* ───────── Laufzeit ───────── */
export type SpaceMode = "3d" | "stereo";
interface Voice { src: AudioBufferSourceNode; pan: PannerNode; base: V3 }
interface Live { side: Side; out: GainNode; dry: GainNode; conv: ConvolverNode; beds: Voice[]; timers: number[]; pose: Pose; alive: boolean }
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let live: Partial<Record<Side, Live>> = {};
let mode: SpaceMode = "3d";
const irCache = new Map<Side, AudioBuffer>();
const db = (v: number) => Math.pow(10, v / 20);

function setPos(p: PannerNode, v: V3, at: number, ramp = 0) {
  if (p.positionX) {
    const prm = [p.positionX, p.positionY, p.positionZ];
    prm.forEach((a, i) => { a.cancelScheduledValues(at); if (ramp > 0) { a.setValueAtTime(a.value, at); a.linearRampToValueAtTime(v[i], at + ramp); } else a.setValueAtTime(v[i], at); });
  } else (p as unknown as { setPosition: (x: number, y: number, z: number) => void }).setPosition(v[0], v[1], v[2]);
}
function panner(c: AudioContext, ref: number): PannerNode {
  const p = c.createPanner();
  p.panningModel = mode === "3d" ? "HRTF" : "equalpower";
  p.distanceModel = "inverse"; p.refDistance = Math.max(0.6, ref); p.rolloffFactor = 1; p.maxDistance = 200;
  return p;
}
const len = (v: V3) => Math.hypot(v[0], v[1], v[2]);
function rampGain(g: GainNode, v: number, s: number) {
  const now = g.context.currentTime; g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(g.gain.value, now); g.gain.linearRampToValueAtTime(v, now + s);
}

function build(c: AudioContext, side: Side, pose: Pose): Live {
  const d = SCENES[side];
  const out = c.createGain(); out.gain.value = 0; out.connect(master!);
  const dry = c.createGain(); dry.gain.value = 1; dry.connect(out);
  const conv = c.createConvolver(); conv.normalize = false;
  let ir = irCache.get(side); if (!ir) { ir = roomIR(c, d.room, side === "buero" ? 17 : 29); irCache.set(side, ir); }
  conv.buffer = ir;
  const wet = c.createGain(); wet.gain.value = d.room.wet; conv.connect(wet); wet.connect(out);
  return { side, out, dry, conv, beds: [], timers: [], pose, alive: true };
}
function voice(c: AudioContext, L: Live, buf: AudioBuffer, at: V3, gain: number, send: number, rate = 1): Voice {
  const src = c.createBufferSource(); src.buffer = buf; src.playbackRate.value = rate;
  const g = c.createGain(); g.gain.value = gain;
  const pan = panner(c, len(at));
  setPos(pan, place(at, L.pose), c.currentTime);
  src.connect(g); g.connect(pan); pan.connect(L.dry);
  const s = c.createGain(); s.gain.value = send; g.connect(s); s.connect(L.conv);
  src.onended = () => { try { g.disconnect(); pan.disconnect(); s.disconnect(); } catch { /* schon getrennt */ } };
  return { src, pan, base: at };
}
function startBeds(c: AudioContext, L: Live) {
  const d = SCENES[L.side];
  void Promise.all(d.beds.map((b) => load(c, b.url))).then((bufs) => {
    if (!L.alive) return;
    d.beds.forEach((b, i) => {
      const buf = bufs[i]; if (!buf) return;
      const fits = buf.duration >= PRE + b.L - 0.01;
      b.at.forEach((at, k) => {
        const v = voice(c, L, buf, at, db(b.db + d.db) / Math.sqrt(b.at.length), b.send);
        v.src.loop = true;
        if (fits) { v.src.loopStart = PRE; v.src.loopEnd = PRE + b.L; }
        // jede Stelle an anderer Position der Schleife → breite, unkorrelierte Quelle; Start je Raum versetzt
        const off = ((0.21 + 0.47 * k + (L.side === "studio" ? 0.33 : 0)) % 1) * b.L;
        v.src.start(c.currentTime + 0.02, fits ? PRE + off : off % buf.duration);
        L.beds.push(v);
      });
    });
  });
}
function schedule(c: AudioContext, L: Live, ev: Ev, first: boolean) {
  const r = Math.random;
  const wait = first ? lerp(ev.first[0], ev.first[1], r()) : lerp(ev.every[0], ev.every[1], r());
  const id = window.setTimeout(() => {
    if (!L.alive || !ctx || ctx.state !== "running") { if (L.alive) schedule(c, L, ev, false); return; }
    void load(c, pick(r, ev.urls)).then((buf) => {
      if (!buf || !L.alive) return;
      const rate = lerp(ev.rate[0], ev.rate[1], r());
      const [a, b] = ev.path(r);
      const v = voice(c, L, buf, a, db(lerp(ev.db[0], ev.db[1], r()) + SCENES[L.side].db), ev.send, rate);
      const t0 = c.currentTime + 0.03, dur = buf.duration / rate;
      if (a !== b) { setPos(v.pan, place(a, L.pose), t0); setPos(v.pan, place(b, L.pose), t0 + 0.001, dur); }
      v.src.start(t0);
    });
    schedule(c, L, ev, false);
  }, wait * 1000);
  L.timers.push(id);
}
function applyPose(L: Live, q: Pose, s: number) {
  L.pose = q;
  const c = L.out.context; const now = c.currentTime;
  for (const v of L.beds) setPos(v.pan, place(v.base, q), now, s);
  rampGain(L.out, q.gain, s);
}

/* ───────── Kopf mitdrehen (Neigung des Handys) ───────── */
let yaw = 0, pitch = 0, head: (() => void) | null = null;
function orient() {
  if (!ctx) return;
  const l = ctx.listener, now = ctx.currentTime;
  const f: V3 = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
  if (l.forwardX) {
    l.forwardX.setTargetAtTime(f[0], now, 0.12); l.forwardY.setTargetAtTime(f[1], now, 0.12); l.forwardZ.setTargetAtTime(f[2], now, 0.12);
    l.upX.setValueAtTime(0, now); l.upY.setValueAtTime(1, now); l.upZ.setValueAtTime(0, now);
  } else (l as unknown as { setOrientation: (...a: number[]) => void }).setOrientation(f[0], f[1], f[2], 0, 1, 0);
}
function followHead(on: boolean) {
  if (head) { head(); head = null; }
  if (!on) { yaw = 0; pitch = 0; orient(); return; }
  const tilt = (e: DeviceOrientationEvent) => {
    if (e.gamma == null) return;
    yaw = Math.max(-0.6, Math.min(0.6, (e.gamma / 45) * 0.5)); orient();
  };
  window.addEventListener("deviceorientation", tilt, { passive: true });
  head = () => { window.removeEventListener("deviceorientation", tilt); };
}

/* ───────── Öffentliche Steuerung ───────── */
/** Startet beide Räume leise (Büro links, Studio rechts). out = Ausgangsbus (Lautstärke, Ducking, Begrenzer). */
export function sceneStart(c: AudioContext, out: AudioNode, m: SpaceMode): boolean {
  if (live.buero || live.studio) return true;
  ctx = c; mode = m;
  if (!master) { master = c.createGain(); master.gain.value = 1; }
  try { master.disconnect(); } catch { /* neu */ }
  master.connect(out);
  for (const s of ["buero", "studio"] as Side[]) {
    const L = build(c, s, POSE.idle(s));
    live[s] = L;
    startBeds(c, L);
    for (const ev of SCENES[s].events) schedule(c, L, ev, true);
    rampGain(L.out, L.pose.gain, 2.2);
  }
  followHead(true);
  return true;
}
/** Hover/Wahl: ein Raum legt sich rund um den Kopf, der andere rückt weg. null = beide wieder seitlich. */
export function sceneFocus(side: Side | null) {
  for (const s of ["buero", "studio"] as Side[]) {
    const L = live[s]; if (!L) continue;
    const q = side == null ? POSE.idle(s) : side === s ? POSE.focus(s) : POSE.back(s);
    applyPose(L, q, side ? 0.9 : 1.2);
  }
}
export function sceneStop(fade = 0.9) {
  const all = Object.values(live).filter(Boolean) as Live[];
  live = {};
  followHead(false);
  for (const L of all) {
    L.alive = false; L.timers.forEach((t) => window.clearTimeout(t));
    rampGain(L.out, 0, fade);
    window.setTimeout(() => { for (const v of L.beds) { try { v.src.stop(); } catch { /* aus */ } } try { L.out.disconnect(); } catch { /* aus */ } }, fade * 1000 + 120);
  }
}
export const sceneRunning = () => !!(live.buero || live.studio);
/** Bereichswechsel: ein typisches Geräusch ganz nah, mit dem Hall des Raums (auch ohne laufende Szene). */
export function sceneGo(c: AudioContext, out: AudioNode, side: Side, m: SpaceMode) {
  ctx = c; mode = m;
  const d = SCENES[side];
  void load(c, d.go.url).then((buf) => {
    if (!buf || c.state !== "running") return;
    let L = live[side];
    let temp = false;
    if (!L) {
      if (!master) { master = c.createGain(); master.gain.value = 1; master.connect(out); }
      L = build(c, side, POSE.focus(side)); L.out.gain.value = 1; temp = true;
    }
    const v = voice(c, L, buf, d.go.at, db(d.go.db + d.db) / Math.max(0.3, L.pose.gain), d.go.send, 0.97 + Math.random() * 0.06);
    v.src.start(c.currentTime + 0.01);
    if (temp) { const tmp = L; window.setTimeout(() => { tmp.alive = false; try { tmp.out.disconnect(); } catch { /* aus */ } }, (buf.duration + d.room.len + 0.5) * 1000); }
  });
}
