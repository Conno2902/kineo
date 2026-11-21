// Kineo-Klangwelt v5 – spielt die Partitur (klangwelt-score.ts) live im Browser:
// • Einzelklänge (One-Shots) aus src/assets/sound/kw, einmal geladen, dann sample-genau geplant (Vorlauf 0,5 s).
// • Drei Ebenen im Raum: Handpan Mitte, Kalimba links (Büro), Trommel rechts (Studio). 3D = HRTF (Kopfhörer),
//   Stereo = klassisches Panorama (Lautsprecher). Zeigt man auf einen Bereich, rückt seine Ebene nach vorn.
// • Gemeinsamer, warmer Raumhall (berechnete Impulsantwort). Leise Anschläge sind dunkler, jede Note minimal anders.
import { BAR, BARS, INST_GAIN, LAYOUT, SEND, TAIL, bar, brightness, cadence, grooveRep, instOf, intro, newState, outro, rng, type Focus, type Layer, type Note, type SampleKey, type ScoreState, type Side } from "@/lib/klangwelt-score";
import hpD3 from "@/assets/sound/kw/hp-d3.m4a";
import hpA3 from "@/assets/sound/kw/hp-a3.m4a";
import hpB3 from "@/assets/sound/kw/hp-b3.m4a";
import hpD4 from "@/assets/sound/kw/hp-d4.m4a";
import hpE4 from "@/assets/sound/kw/hp-e4.m4a";
import hpFs4 from "@/assets/sound/kw/hp-fs4.m4a";
import hpA4 from "@/assets/sound/kw/hp-a4.m4a";
import hpB4 from "@/assets/sound/kw/hp-b4.m4a";
import hpD5 from "@/assets/sound/kw/hp-d5.m4a";
import kaA4 from "@/assets/sound/kw/ka-a4.m4a";
import kaD5 from "@/assets/sound/kw/ka-d5.m4a";
import kaE5 from "@/assets/sound/kw/ka-e5.m4a";
import kaFs5 from "@/assets/sound/kw/ka-fs5.m4a";
import kaA5 from "@/assets/sound/kw/ka-a5.m4a";
import kaB5 from "@/assets/sound/kw/ka-b5.m4a";
import kaD6 from "@/assets/sound/kw/ka-d6.m4a";
import drDum from "@/assets/sound/kw/dr-dum.m4a";
import drTek from "@/assets/sound/kw/dr-tek.m4a";
import irRaum from "@/assets/sound/kw/ir-raum.m4a";
import { detectDevice } from "@/lib/device";

export type SpaceMode = "3d" | "stereo";
const URLS: Record<SampleKey, string> = {
  "hp-d3": hpD3, "hp-a3": hpA3, "hp-b3": hpB3, "hp-d4": hpD4, "hp-e4": hpE4, "hp-fs4": hpFs4, "hp-a4": hpA4, "hp-b4": hpB4, "hp-d5": hpD5,
  "ka-a4": kaA4, "ka-d5": kaD5, "ka-e5": kaE5, "ka-fs5": kaFs5, "ka-a5": kaA5, "ka-b5": kaB5, "ka-d6": kaD6,
  "dr-dum": drDum, "dr-tek": drTek,
};
const LAYERS: Layer[] = ["mitte", "buero", "studio"];

/* ───────── Laden ───────── */
const bufs = new Map<string, AudioBuffer>();
let loading: Promise<boolean> | null = null;
function decode(c: BaseAudioContext, url: string): Promise<AudioBuffer | null> {
  return fetch(url).then((r) => r.arrayBuffer())
    .then((a) => new Promise<AudioBuffer>((ok, bad) => { const p = c.decodeAudioData(a, ok, bad); if (p && typeof p.then === "function") p.then(ok, bad); }))
    .catch(() => null);
}
/** Alle Klänge laden (ohne Ton). true = mindestens Handpan und Hall sind da. */
export function kwPreload(c: BaseAudioContext): Promise<boolean> {
  if (!loading) {
    const all: [string, string][] = [...Object.entries(URLS), ["ir", irRaum]];
    loading = Promise.all(all.map(([k, u]) => decode(c, u).then((b) => { if (b) bufs.set(k, b); })))
      .then(() => bufs.has("hp-d3") && bufs.has("ir"));
  }
  return loading;
}
export const kwReady = () => bufs.has("hp-d3");

/* ───────── Mitlesen: jede gespielte Note für Bild-Effekte (Licht, Funken, Puls) ───────── */
export type NoteListener = (layer: Layer, velocity: number, inst: ReturnType<typeof instOf>, inSeconds: number) => void;
const listeners = new Set<NoteListener>();
/** Benachrichtigt bei jeder geplanten Note (mit Vorlauf in Sekunden). Rückgabe: Abmelden. */
export function kwOnNote(fn: NoteListener): () => void { listeners.add(fn); return () => { listeners.delete(fn); }; }

/* ───────── Handy-Lautsprecher: Trommel hörbar machen, Kalimba weicher ─────────
   Kleine Lautsprecher geben unter ~250 Hz kaum etwas wieder – der 84-Hz-Herzschlag verschwindet.
   Ein Obertonzweig (sanfte Sättigung, Bandpass um 250 Hz) lässt das Ohr den Grundton „mithören“
   (Residualton). Die hohe Kalimba wird oberhalb von 3,6 kHz leicht gedämpft, damit sie am Handy nicht spitz klingt. */
const PHONE = typeof window !== "undefined" && detectDevice() === "phone";
function exciterCurve(): Float32Array<ArrayBuffer> {
  const n = 1024, k = 3.2, a = new Float32Array(new ArrayBuffer(n * 4));
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; a[i] = Math.tanh(k * x) / Math.tanh(k); }
  return a;
}
function phoneShape(c: AudioContext, k: Layer, g: GainNode, p: AudioNode) {
  if (k === "buero") {
    const soft = c.createBiquadFilter(); soft.type = "highshelf"; soft.frequency.value = 3600; soft.gain.value = -5;
    g.disconnect(); g.connect(soft); soft.connect(p);
  } else if (k === "studio") {
    const sh = c.createWaveShaper(); sh.curve = exciterCurve(); sh.oversample = "2x";
    const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 250; bp.Q.value = 0.8;
    const mix = c.createGain(); mix.gain.value = 0.35; // gemessen: über Handy-Lautsprecher (Hochpass 350 Hz) +9 dB, voller Frequenzgang nur +3,6 dB
    const drive = c.createGain(); drive.gain.value = 2.0;
    g.connect(drive); drive.connect(sh); sh.connect(bp); bp.connect(mix); mix.connect(p);
  }
}

/* ───────── Raum: drei Ebenen, Hall, Ausgang ───────── */
interface Rig { c: AudioContext; out: GainNode; layers: Record<Layer, { g: GainNode; p: AudioNode }>; mode: SpaceMode; alive: boolean }
function panner(c: AudioContext, mode: SpaceMode): AudioNode {
  if (mode === "3d" && typeof c.createPanner === "function") {
    const p = c.createPanner();
    p.panningModel = "HRTF"; p.distanceModel = "inverse"; p.refDistance = 1; p.rolloffFactor = 0.55; p.maxDistance = 20;
    return p;
  }
  if (typeof c.createStereoPanner === "function") return c.createStereoPanner();
  return c.createGain();
}
function place(rig: Rig, focus: Focus, at: number, glide: number) {
  const L = LAYOUT[focus ?? "none"];
  for (const k of LAYERS) {
    const { az, d, g } = L[k]; const node = rig.layers[k];
    const rad = (az * Math.PI) / 180;
    const gain = rig.mode === "3d" ? g : g / Math.sqrt(Math.max(1, d));
    node.g.gain.setTargetAtTime(gain, at, glide);
    const p = node.p as PannerNode & StereoPannerNode;
    if (rig.mode === "3d" && "panningModel" in p) {
      const v = [Math.sin(rad) * d, 0, -Math.cos(rad) * d];
      if (p.positionX) { p.positionX.setTargetAtTime(v[0], at, glide); p.positionY.setTargetAtTime(v[1], at, glide); p.positionZ.setTargetAtTime(v[2], at, glide); }
      else (p as unknown as { setPosition: (x: number, y: number, z: number) => void }).setPosition(v[0], v[1], v[2]);
    } else if ("pan" in p && p.pan) p.pan.setTargetAtTime(Math.max(-0.9, Math.min(0.9, Math.sin(rad) * 0.85)), at, glide);
  }
}
function rigUp(c: AudioContext, dest: AudioNode, mode: SpaceMode, focus: Focus): Rig {
  const out = c.createGain(); out.gain.value = 1; out.connect(dest);
  const conv = c.createConvolver(); const ir = bufs.get("ir"); if (ir) conv.buffer = ir;
  const wet = c.createGain(); wet.gain.value = ir ? 0.55 : 0; conv.connect(wet); wet.connect(out);
  const layers = {} as Rig["layers"];
  for (const k of LAYERS) {
    const g = c.createGain(); const p = panner(c, mode); const send = c.createGain(); send.gain.value = SEND[k];
    g.connect(p); p.connect(out); p.connect(send); send.connect(conv);
    if (PHONE) phoneShape(c, k, g, p);
    layers[k] = { g, p };
  }
  const rig: Rig = { c, out, layers, mode, alive: true };
  place(rig, focus, c.currentTime, 0.01);
  return rig;
}
function rigDown(rig: Rig, at: number, fade: number) {
  if (!rig.alive) return;
  rig.alive = false;
  const now = rig.c.currentTime; const t = Math.max(now, at);
  rig.out.gain.cancelScheduledValues(now);
  rig.out.gain.setValueAtTime(rig.out.gain.value, now);
  rig.out.gain.setValueAtTime(rig.out.gain.value, t);
  rig.out.gain.linearRampToValueAtTime(0.0001, t + Math.max(0.05, fade));
  window.setTimeout(() => { try { rig.out.disconnect(); } catch { /* schon getrennt */ } }, (t - now + fade + 0.3) * 1000);
}

/* ───────── Noten spielen ───────── */
interface Voice { src: AudioBufferSourceNode; at: number }
function voice(rig: Rig, n: Note, at: number, gain = 1): Voice | null {
  const b = bufs.get(n.s); if (!b || !rig.alive) return null;
  const c = rig.c;
  const src = c.createBufferSource(); src.buffer = b;
  if (src.detune) src.detune.value = (Math.random() - 0.5) * 5; // ± 2,5 Cent: nie zweimal exakt gleich
  const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = brightness(n.v); lp.Q.value = 0.5;
  const g = c.createGain(); g.gain.value = n.v * INST_GAIN[instOf(n.s)] * gain;
  src.connect(lp); lp.connect(g); g.connect(rig.layers[n.layer].g);
  src.onended = () => { try { g.disconnect(); } catch { /* schon getrennt */ } };
  src.start(Math.max(at, c.currentTime));
  if (listeners.size) { const inS = Math.max(0, at - c.currentTime), inst = instOf(n.s); for (const fn of listeners) { try { fn(n.layer, n.v, inst, inS); } catch { /* Anzeige darf den Klang nie stören */ } } }
  return { src, at };
}

/* ───────── Begrüßung: Auftakt, Takte im Vorlauf planen, Ausklang ───────── */
interface Session { rig: Rig; next: number; i: number; focus: Focus; r: () => number; st: ScoreState; timer: number; full: boolean; ended: boolean; voices: Voice[]; picked: number }
let ses: Session | null = null;
let want = 0;
let pendingFocus: Focus = null; // Zeigen, bevor die Klänge geladen sind
const LOOKAHEAD = 0.5;

function schedule(s: Session, notes: Note[], t0: number) {
  for (const n of notes) { const v = voice(s.rig, n, t0 + n.t); if (v) s.voices.push(v); }
  const now = s.rig.c.currentTime; s.voices = s.voices.filter((v) => v.at > now - 0.1);
}
function pump() {
  const s = ses; if (!s || s.ended) return;
  const c = s.rig.c;
  while (s.next < c.currentTime + LOOKAHEAD) {
    if (!s.full || s.i >= BARS) {
      if (s.full) schedule(s, outro(), s.next);
      s.ended = true; window.clearInterval(s.timer);
      const endAt = s.next + (s.full ? TAIL : 1.5);
      rigDown(s.rig, endAt - 1.2, 1.2);
      const me = s; window.setTimeout(() => { if (ses === me) ses = null; }, (endAt - c.currentTime + 0.5) * 1000);
      return;
    }
    schedule(s, bar(s.i, s.focus, s.r, s.st), s.next);
    s.i += 1; s.next += BAR;
  }
}
function begin(c: AudioContext, dest: AudioNode, mode: SpaceMode, full: boolean) {
  const t0 = c.currentTime + 0.06;
  const s: Session = { rig: rigUp(c, dest, mode, pendingFocus), next: t0 + BAR, i: 0, focus: pendingFocus, r: rng((Math.random() * 1e9) | 0), st: newState(), timer: 0, full, ended: false, voices: [], picked: 0 };
  ses = s;
  schedule(s, intro(), t0);
  s.timer = window.setInterval(pump, 90);
  pump();
}
/** Begrüßung starten. full = ganzes Stück (≈ 35 s), sonst nur der Auftakt (Motiv). */
export function kwStart(c: AudioContext, dest: AudioNode, opt: { mode: SpaceMode; full: boolean }): boolean {
  if (ses && !ses.ended) return true;
  const ticket = ++want;
  if (kwReady()) { begin(c, dest, opt.mode, opt.full); return true; }
  void kwPreload(c).then((ok) => { if (ok && ticket === want && c.state === "running") begin(c, dest, opt.mode, opt.full); });
  return true;
}
export const kwRunning = () => !!ses && !ses.ended;
/** Zeigen auf Büro/Studio (oder null = beide): Ebenen wandern, Muster wechselt ab dem nächsten Takt. */
export function kwFocus(side: Focus) {
  pendingFocus = side;
  const s = ses; if (!s || s.ended) return;
  s.focus = side; place(s.rig, side, s.rig.c.currentTime, 0.28);
}
/** Bereich gewählt: noch geplante Noten absagen, Schluss des Bereichs spielen, ausklingen lassen. */
export function kwPick(c: AudioContext, dest: AudioNode, side: Side, mode: SpaceMode): void {
  const s = ses;
  if (s && s.rig.alive && !s.picked) {
    const now = c.currentTime;
    for (const v of s.voices) if (v.at > now + 0.02) { try { v.src.stop(); } catch { /* schon vorbei */ } }
    s.ended = true; s.picked = now; window.clearInterval(s.timer);
    place(s.rig, side, now, 0.12);
    schedule(s, cadence(side), now + 0.03);
    rigDown(s.rig, now + 3.2, 1.6);
    window.setTimeout(() => { if (ses === s) ses = null; }, 5200);
    return;
  }
  want += 1; // ein noch ladender Start soll nach der Wahl nicht mehr beginnen
  kwCadence(c, dest, side, mode, 1);
}
/** Kurzer Schluss allein (Bereichswechsel in der App oder Stil „Kurz“). */
export function kwCadence(c: AudioContext, dest: AudioNode, side: Side, mode: SpaceMode, gain = 0.75) {
  const go = () => {
    const rig = rigUp(c, dest, mode, side);
    const t0 = c.currentTime + 0.03;
    for (const n of cadence(side)) voice(rig, n, t0 + n.t, gain);
    rigDown(rig, t0 + 3, 1.5);
  };
  if (kwReady()) go(); else void kwPreload(c).then((ok) => { if (ok && c.state === "running") go(); });
}
/** Beenden (Bildschirm verlassen, Ton aus). Ein gerade gewählter Schluss darf ausklingen. */
export function kwStop(fade = 0.9) {
  want += 1; pendingFocus = null;
  const s = ses; if (!s) return;
  if (s.picked && s.rig.c.currentTime - s.picked < 3) return;
  s.ended = true; window.clearInterval(s.timer);
  rigDown(s.rig, s.rig.c.currentTime, fade);
  ses = null;
}
// Im Hintergrund drosseln Browser die Zeitgeber – dann lieber leise aufhören als stolpern.
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.hidden) kwStop(0.4); });

/* ───────── Takt-Musik im Player (leise, im Tempo der Wiederholungen) ─────────
   Wird pro Wiederholung angestoßen: Dauer der Wiederholung = gemessener Abstand der letzten Anstöße (geglättet).
   Läuft über denselben Ausgang wie alle Kineo-Klänge – wird also während Ansagen automatisch leiser. */
interface Groove { rig: Rig; i: number; period: number; last: number; r: () => number; voices: Voice[]; lively: boolean }
let groove: Groove | null = null;
export const kwGrooveRunning = () => !!groove && groove.rig.alive;
export function kwGrooveStart(c: AudioContext, dest: AudioNode, opt: { mode: SpaceMode; lively?: boolean; gain?: number }) {
  if (groove && groove.rig.alive) { groove.lively = !!opt.lively; return; }
  const go = () => {
    if (groove && groove.rig.alive) return;
    const rig = rigUp(c, dest, opt.mode, null);
    const now = c.currentTime; const target = opt.gain ?? 0.55;
    rig.out.gain.setValueAtTime(0.0001, now); rig.out.gain.linearRampToValueAtTime(target, now + 0.8);
    groove = { rig, i: 0, period: 2.4, last: 0, r: rng((Math.random() * 1e9) | 0), voices: [], lively: !!opt.lively };
  };
  if (kwReady()) go(); else void kwPreload(c).then((ok) => { if (ok && c.state === "running") go(); });
}
/** Eine Wiederholung beginnt jetzt. `period` (s) erzwingt die Dauer, sonst gemessen. */
export function kwGrooveRep(period?: number) {
  const g = groove; if (!g || !g.rig.alive) return;
  const c = g.rig.c; const now = c.currentTime;
  if (period) g.period = period;
  else if (g.last) { const d = now - g.last; if (d > 0.7 && d < 7) g.period = g.period * 0.4 + d * 0.6; }
  g.last = now;
  for (const v of g.voices) if (v.at > now + 0.02) { try { v.src.stop(); } catch { /* vorbei */ } }
  g.voices = [];
  for (const n of grooveRep(g.i, g.period, g.r, g.lively)) { const v = voice(g.rig, n, now + 0.03 + n.t); if (v) g.voices.push(v); }
  g.i += 1;
}
export function kwGrooveStop(fade = 0.6) {
  const g = groove; if (!g) return;
  groove = null;
  const now = g.rig.c.currentTime;
  for (const v of g.voices) if (v.at > now + 0.02) { try { v.src.stop(); } catch { /* vorbei */ } }
  rigDown(g.rig, now, fade);
}
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.hidden) kwGrooveStop(0.3); });
