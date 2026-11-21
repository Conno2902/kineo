// Kineo-Klangwelt v5 – die Partitur (rein, ohne Ton). Erzeugt die Noten für Begrüßung, Bereichswechsel und „Anhören“.
// Idee („Musik statt Kulisse“): Statt nachgebauter Raumgeräusche (klangen wie Rauschen oder Geschirr) ein kurzes,
// lebendiges Musikstück aus drei echten, physikalisch exakt beschreibbaren Instrumenten (tools/sound/klangwelt.py):
//   • Handpan in der Mitte – das Kineo-Motiv A–D–E und die Melodie,
//   • Kalimba links = Büro (hell, luftig, Nachschläge),
//   • Rahmentrommel rechts = Studio (ein ruhiger Herzschlag; zeigt man aufs Studio, steigt der Puls).
// D-Dur-pentatonisch, 88 Schläge/min, Akkordfolge D – Hm – A(sus) – D(add9). Jede Begrüßung klingt etwas anders
// (Zufallsmelodie innerhalb der Akkordtöne, leicht menschliches Timing), endet aber immer nach gut 30 s von selbst.
export type Side = "buero" | "studio";
export type Focus = Side | null;
export type Layer = "mitte" | "buero" | "studio";
export const HP = ["d3", "a3", "b3", "d4", "e4", "fs4", "a4", "b4", "d5"] as const;
export const KA = ["a4", "d5", "e5", "fs5", "a5", "b5", "d6"] as const;
type Hp = (typeof HP)[number];
type Ka = (typeof KA)[number];
export type SampleKey = `hp-${Hp}` | `ka-${Ka}` | "dr-dum" | "dr-tek";
export const SAMPLE_KEYS: SampleKey[] = [...HP.map((n) => `hp-${n}` as SampleKey), ...KA.map((n) => `ka-${n}` as SampleKey), "dr-dum", "dr-tek"];
/** Eine Note: Zeit (s, relativ), Klang, Stärke 0–1, Ebene (bestimmt Ort und Lautstärke im Raum). */
export interface Note { t: number; s: SampleKey; v: number; layer: Layer }

export const BPM = 88;
export const BEAT = 60 / BPM;
export const BAR = 4 * BEAT;
const S16 = BEAT / 4;
/** Auftakt (Motiv) dauert einen Takt; danach BARS Takte, dann Ausklang. ≈ 2,7 + 11 × 2,7 + 4 s Nachklang ≈ 37 s. */
export const BARS = 11;
export const TAIL = 4;

/** Kleiner, reproduzierbarer Zufall (für Tests und die Vorschau mit festem Startwert). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

interface Chord { bass: Hp; hp: Hp[]; ka: Ka[] }
const CHORDS: Chord[] = [
  { bass: "d3", hp: ["a3", "d4", "fs4", "a4", "d5"], ka: ["fs5", "a5", "d6", "a5"] },  // D
  { bass: "b3", hp: ["d4", "fs4", "a4", "b4", "d5"], ka: ["fs5", "b5", "d6", "b5"] },  // Hm7
  { bass: "a3", hp: ["d4", "e4", "a4", "b4", "d5"], ka: ["e5", "a5", "b5", "a5"] },    // A(sus4)
  { bass: "d3", hp: ["a3", "e4", "fs4", "a4", "d5"], ka: ["a5", "fs5", "e5", "d5"] },  // D(add9) – Kalimba löst abwärts auf
];
type Step = [pos16: number, kind: "B" | "T", v: number];
const HP_CALM: Step[] = [[0, "B", 0.72], [6, "T", 0.48], [10, "T", 0.42], [12, "T", 0.5]];
const HP_MID: Step[] = [[0, "B", 0.74], [4, "T", 0.46], [6, "T", 0.42], [10, "T", 0.5], [12, "T", 0.42], [14, "T", 0.36]];
const HP_DRIVE: Step[] = [[0, "B", 0.8], [3, "T", 0.46], [6, "T", 0.5], [8, "B", 0.6], [10, "T", 0.46], [11, "T", 0.36], [14, "T", 0.5]];
const KA_PAT: Record<"none" | Side, [number, number, number][]> = {
  none: [[2, 0, 0.42], [6, 1, 0.38], [10, 2, 0.42], [14, 3, 0.34]],
  buero: [[2, 0, 0.5], [4, 1, 0.34], [6, 2, 0.46], [10, 3, 0.5], [12, 1, 0.34], [14, 0, 0.42]],
  studio: [[2, 0, 0.3], [10, 2, 0.3]],
};
const DR_PAT: Record<"none" | Side, [number, "dum" | "tek", number][]> = {
  none: [[0, "dum", 0.62], [2, "dum", 0.36]],                                                   // ein Herzschlag je Takt (ruhig)
  buero: [[0, "dum", 0.45], [2, "dum", 0.25]],
  studio: [[0, "dum", 0.85], [2, "dum", 0.52], [8, "dum", 0.72], [10, "dum", 0.45], [14, "tek", 0.32]], // Puls verdoppelt
};

/** Melodie-Gedächtnis zwischen den Takten (wo die Handpan-Melodie gerade steht). */
export interface ScoreState { mi: number }
export const newState = (): ScoreState => ({ mi: 2 });
const human = (r: () => number, pos: number) => (pos === 0 ? 0 : (r() - 0.5) * 0.014);
const vel = (r: () => number, v: number) => Math.min(1, v * (0.92 + r() * 0.16));

/** Auftakt: Grundton (Ding) und das Kineo-Motiv A–D–E, dann melden sich links das Büro und rechts das Studio. */
export function intro(): Note[] {
  return [
    { t: 0, s: "hp-d3", v: 0.62, layer: "mitte" },
    { t: 0.34, s: "hp-a3", v: 0.5, layer: "mitte" },
    { t: 0.6, s: "hp-d4", v: 0.55, layer: "mitte" },
    { t: 0.9, s: "hp-e4", v: 0.6, layer: "mitte" },
    { t: 1.45, s: "ka-a5", v: 0.36, layer: "buero" },
    { t: 1.45, s: "dr-dum", v: 0.5, layer: "studio" },
    { t: 1.45 + 2 * S16, s: "dr-dum", v: 0.3, layer: "studio" },
  ];
}

/** Takt i (0-basiert) je nach Blickrichtung: neutral = ruhig im Wechsel, Büro = hell und luftig, Studio = treibend. */
export function bar(i: number, focus: Focus, r: () => number, st: ScoreState): Note[] {
  const ch = CHORDS[i % CHORDS.length];
  const key = focus ?? "none";
  const out: Note[] = [];
  const hpPat = focus === "studio" ? HP_DRIVE : focus === "buero" ? HP_CALM : i % 2 ? HP_MID : HP_CALM;
  const lift = focus === "buero" ? 1 : 0; // Büro: Melodie eher oben
  for (const [p, k, v] of hpPat) {
    let s: SampleKey;
    if (k === "B") s = `hp-${p === 0 ? ch.bass : ch.bass === "d3" ? "d4" : ch.bass}`;
    else {
      const step = r() < 0.2 ? (r() < 0.5 ? -2 : 2) : r() < 0.5 ? -1 : 1;
      st.mi = Math.max(lift, Math.min(ch.hp.length - 1, st.mi + step));
      s = `hp-${ch.hp[st.mi]}`;
      if (out.some((n) => n.s === s && Math.abs(n.t - p * S16) < BEAT)) { st.mi = Math.max(0, st.mi - 1); s = `hp-${ch.hp[st.mi]}`; }
    }
    out.push({ t: p * S16 + human(r, p), s, v: vel(r, v), layer: "mitte" });
  }
  for (const [p, idx, v] of KA_PAT[key]) out.push({ t: p * S16 + human(r, p), s: `ka-${ch.ka[idx % ch.ka.length]}`, v: vel(r, v), layer: "buero" });
  if (focus === "buero" && i % 4 === 3) { // kleine Verzierung am Ende jeder Viertaktgruppe
    out.push({ t: 15 * S16, s: "ka-b5", v: 0.3, layer: "buero" }, { t: 15.5 * S16, s: "ka-d6", v: 0.34, layer: "buero" });
  }
  for (const [p, k, v] of DR_PAT[key]) out.push({ t: p * S16 + human(r, p), s: `dr-${k}`, v: vel(r, v), layer: "studio" });
  if (focus === "studio" && i % 2 === 1) out.push({ t: 6 * S16 + human(r, 6), s: "dr-tek", v: vel(r, 0.28), layer: "studio" });
  return out.sort((a, b) => a.t - b.t);
}

/** Ausklang nach dem letzten Takt: Grundton, Quinte darüber, ein letzter Kalimba-Ton, ein leiser Herzschlag. */
export function outro(): Note[] {
  return [
    { t: 0, s: "hp-d3", v: 0.55, layer: "mitte" },
    { t: 0.02, s: "hp-a4", v: 0.3, layer: "mitte" },
    { t: 0, s: "dr-dum", v: 0.4, layer: "studio" },
    { t: 0.5, s: "ka-d6", v: 0.28, layer: "buero" },
  ];
}

/** Wahl bzw. Wechsel des Bereichs: Büro = aufsteigender, heller Schluss; Studio = kräftiger Schluss mit Herzschlag. */
export function cadence(side: Side): Note[] {
  return side === "buero"
    ? [
        { t: 0, s: "hp-d4", v: 0.52, layer: "mitte" },
        { t: 0.07, s: "hp-fs4", v: 0.46, layer: "mitte" },
        { t: 0.14, s: "hp-a4", v: 0.46, layer: "mitte" },
        { t: 0.3, s: "ka-a5", v: 0.48, layer: "buero" },
        { t: 0.47, s: "ka-d6", v: 0.46, layer: "buero" },
      ]
    : [
        { t: 0, s: "dr-dum", v: 0.85, layer: "studio" },
        { t: 0.01, s: "hp-d3", v: 0.72, layer: "mitte" },
        { t: 0.06, s: "hp-a3", v: 0.5, layer: "mitte" },
        { t: 2 * S16, s: "dr-dum", v: 0.55, layer: "studio" },
        { t: 0.3, s: "hp-d4", v: 0.5, layer: "mitte" },
      ];
}

/** Ort im Raum je Blickrichtung: Winkel (Grad, 0 = vorn, + = rechts), Abstand (m), Lautstärke. */
export const LAYOUT: Record<"none" | Side, Record<Layer, { az: number; d: number; g: number }>> = {
  none: { mitte: { az: 0, d: 1.2, g: 0.9 }, buero: { az: -55, d: 1.6, g: 0.75 }, studio: { az: 55, d: 1.7, g: 0.7 } },
  buero: { mitte: { az: 12, d: 1.4, g: 0.8 }, buero: { az: -22, d: 1.0, g: 0.85 }, studio: { az: 110, d: 3.2, g: 0.2 } },
  studio: { mitte: { az: -12, d: 1.4, g: 0.85 }, buero: { az: -115, d: 3.2, g: 0.2 }, studio: { az: 22, d: 1.0, g: 0.9 } },
};
/** Anteil Raumhall je Ebene (Kalimba etwas weiter weg im Raum, Trommel trockener). */
export const SEND: Record<Layer, number> = { mitte: 0.34, buero: 0.46, studio: 0.26 };
/** Grundlautstärke je Instrument (gemessen in LUFS mit qa/klangwelt-check.ts --dump + Mischung). */
export const INST_GAIN = { hp: 0.34, ka: 0.45, dr: 0.72 } as const; // ≈ −22 LUFS bei „Mittel“: Handpan führt, Kalimba −4 dB, Trommel −6 dB
export const instOf = (s: SampleKey) => s.slice(0, 2) as keyof typeof INST_GAIN;
/** Velocity → Klangfarbe: leise Anschläge sind dunkler (wie bei echten Instrumenten). */
export const brightness = (v: number) => 1600 + 7400 * Math.pow(v, 1.5);

/* ───────── Takt-Musik im Player: ein Takt je Wiederholung ─────────
   Akkordfolge D – Hm – A – D(add9), je Wiederholung ein Akkord. Auf der „Eins“ (Wiederholung beginnt) Trommel + Handpan-Grundton,
   in der Mitte (Umkehrpunkt der Bewegung) ein Kalimba-Ton, dazwischen zwei sehr leise Fingerschläge. Ruhig, nie aufdringlich. */
const GROOVE: { root: SampleKey; mid: SampleKey[]; ka: SampleKey[] }[] = [
  { root: "hp-d3", mid: ["hp-a3", "hp-d4", "hp-fs4"], ka: ["ka-d5", "ka-fs5", "ka-a5"] },
  { root: "hp-b3", mid: ["hp-d4", "hp-fs4", "hp-b4"], ka: ["ka-d5", "ka-fs5", "ka-b5"] },
  { root: "hp-a3", mid: ["hp-e4", "hp-a4", "hp-d4"], ka: ["ka-e5", "ka-a5", "ka-a4"] },
  { root: "hp-d4", mid: ["hp-e4", "hp-a4", "hp-fs4"], ka: ["ka-d6", "ka-e5", "ka-a5"] },
];
/** Noten für eine Wiederholung der Länge `period` (s). `i` = laufende Wiederholung, `lively` = Studio (etwas mehr Puls). */
export function grooveRep(i: number, period: number, r: () => number, lively = false): Note[] {
  const ch = GROOVE[((i % 4) + 4) % 4];
  const p = Math.max(0.8, Math.min(6, period));
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length) % a.length];
  const notes: Note[] = [
    { t: 0, s: "dr-dum", v: lively ? 0.5 : 0.36, layer: "studio" },
    { t: 0.012, s: ch.root, v: 0.42, layer: "mitte" },
    { t: p / 2, s: pick(ch.ka), v: 0.3 + r() * 0.08, layer: "buero" },
    { t: p / 4, s: "dr-tek", v: lively ? 0.22 : 0.14, layer: "studio" },
    { t: (3 * p) / 4, s: "dr-tek", v: lively ? 0.2 : 0.12, layer: "studio" },
  ];
  if (i % 2 === 1) notes.push({ t: p / 2 + 0.02, s: pick(ch.mid), v: 0.26, layer: "mitte" });
  if (lively && p > 1.6) notes.push({ t: p / 2, s: "dr-dum", v: 0.3, layer: "studio" });
  return notes;
}
