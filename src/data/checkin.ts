// Befinden (Welle 11 „Spürbarer Fortschritt“): einmal pro Woche in etwa 10 Sekunden – Nacken, Rücken, Hände, Augen
// und Energie auf einer Skala von 1 bis 5 (höher = besser). Eigene Einschätzung, kein Messwert. Daraus entstehen der
// Verlauf (Fortschritt › Woche), die Karte neben dem laufenden Programm und das Vorher/Nachher im Programm-Abschluss.
import { useEffect, useState } from "react";
import { weekStart } from "@/lib/achievements";

export type Dim = "nacken" | "ruecken" | "haende" | "augen" | "energie";
export const DIMS: Dim[] = ["nacken", "ruecken", "haende", "augen", "energie"];
export const DIM_LABEL: Record<Dim, string> = { nacken: "Nacken & Schultern", ruecken: "Rücken", haende: "Hände & Arme", augen: "Augen", energie: "Energie" };
/** Kurzform für die Achsen des Befindens-Radars */
export const DIM_SHORT: Record<Dim, string> = { nacken: "Nacken", ruecken: "Rücken", haende: "Hände", augen: "Augen", energie: "Energie" };
/** Stufen 1–5 (Index 0–4): Körperbereiche von „stark belastet“ bis „frei“, Energie von „leer“ bis „voller Energie“ */
export const SCALE_BODY = ["stark belastet", "belastet", "geht so", "gut", "frei"] as const;
export const SCALE_ENERGY = ["leer", "müde", "geht so", "wach", "voller Energie"] as const;
export const scaleOf = (d: Dim): readonly string[] => (d === "energie" ? SCALE_ENERGY : SCALE_BODY);

export type Vals = Record<Dim, number>;
export interface CheckIn { at: string; v: Vals; prog?: string }

/** Welches Programm passt, wenn ein Bereich hakt – und welche Bereiche ein Programm vor allem anspricht */
export const DIM_PROGRAM: Record<Dim, string> = { nacken: "nacken-kraft", ruecken: "ruecken-mobil", haende: "haende-tippen", augen: "augen-atem", energie: "snacks" };
export const PROGRAM_DIMS: Record<string, Dim[]> = {
  "nacken-kraft": ["nacken"], "kraft-buero": ["nacken", "ruecken", "energie"], "ruecken-mobil": ["ruecken"], snacks: ["energie"],
  "sitzen-ausgleich": ["ruecken", "energie"], "haende-tippen": ["haende"], "augen-atem": ["augen", "energie"],
};

const KEY = "kineo:befinden";
const DAY = 864e5;
const valid = (v: unknown): v is Vals => !!v && typeof v === "object" && DIMS.every((d) => { const x = (v as Record<string, unknown>)[d]; return typeof x === "number" && x >= 1 && x <= 5; });

export function loadCheckins(): CheckIn[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]") as unknown;
    if (!Array.isArray(raw)) return [];
    return raw.filter((c): c is CheckIn => !!c && typeof c === "object" && typeof (c as CheckIn).at === "string" && !Number.isNaN(Date.parse((c as CheckIn).at)) && valid((c as CheckIn).v))
      .map((c) => ({ at: c.at, v: { ...c.v }, ...(typeof c.prog === "string" ? { prog: c.prog } : {}) }))
      .sort((a, b) => a.at.localeCompare(b.at));
  } catch { return []; }
}

const wk = (ms: number) => weekStart(new Date(ms)).getTime();

/** Speichern: höchstens ein Eintrag pro Kalenderwoche – ein neuer ersetzt den dieser Woche. */
export function saveCheckin(v: Vals, opts: { prog?: string; now?: Date } = {}): CheckIn {
  const now = opts.now ?? new Date();
  const entry: CheckIn = { at: now.toISOString(), v: { ...v }, ...(opts.prog ? { prog: opts.prog } : {}) };
  const list = loadCheckins().filter((c) => wk(Date.parse(c.at)) !== wk(now.getTime()));
  list.push(entry);
  list.sort((a, b) => a.at.localeCompare(b.at));
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(-104))); } catch { /* Speicher voll – nur nicht merken */ }
  try { window.dispatchEvent(new CustomEvent("kineo:befinden")); } catch { /* ohne Fenster (Tests) */ }
  return entry;
}

export function thisWeek(list: CheckIn[], now = new Date()): CheckIn | undefined {
  const w = wk(now.getTime());
  return [...list].reverse().find((c) => wk(Date.parse(c.at)) === w);
}
export const isDue = (list: CheckIn[], now = new Date()) => !thisWeek(list, now);
export const latest = (list: CheckIn[]) => list[list.length - 1];
/** Eintrag vor diesem (für „seit letzter Woche“) */
export const previous = (list: CheckIn[], c: CheckIn) => [...list].reverse().find((x) => x.at < c.at);

export function delta(a: Vals, b: Vals): Vals {
  return { nacken: b.nacken - a.nacken, ruecken: b.ruecken - a.ruecken, haende: b.haende - a.haende, augen: b.augen - a.augen, energie: b.energie - a.energie };
}
export const mean = (v: Vals) => DIMS.reduce((s, d) => s + v[d], 0) / DIMS.length;
/** Größte Verbesserung (nur positive Änderungen; bei Gleichstand gewinnen die Programm-Bereiche) */
export function topGain(a: Vals, b: Vals, prefer: Dim[] = []): { dim: Dim; d: number } | null {
  const dd = delta(a, b);
  let best: { dim: Dim; d: number } | null = null;
  for (const d of DIMS) {
    if (dd[d] <= 0) continue;
    if (!best || dd[d] > best.d || (dd[d] === best.d && prefer.includes(d) && !prefer.includes(best.dim))) best = { dim: d, d: dd[d] };
  }
  return best;
}
/** Schwächster Bereich (niedrigster Wert, bei Gleichstand in fester Reihenfolge) */
export function weakest(v: Vals): Dim { return DIMS.reduce((w, d) => (v[d] < v[w] ? d : w), DIMS[0]); }

/** Vorher/Nachher zu einem Programm: Ausgangswert nahe am Start (2 Wochen davor bis 6 Tage danach), Nachher = letzter Eintrag ab Woche 2. */
export function pairFor(list: CheckIn[], start: string, end?: string, now = Date.now()): { before?: CheckIn; after?: CheckIn } {
  const s = Date.parse(start), e = end ? Date.parse(end) : now;
  const before = list.filter((c) => { const t = Date.parse(c.at); return t >= s - 14 * DAY && t <= s + 6 * DAY; })
    .sort((a, b) => Math.abs(Date.parse(a.at) - s) - Math.abs(Date.parse(b.at) - s))[0];
  const after = [...list].reverse().find((c) => { const t = Date.parse(c.at); return c !== before && t >= s + 6 * DAY && t <= e + 3 * DAY; });
  return { before, after };
}

/** Immer aktuelle Einträge (auch wenn ein anderes Fenster speichert) */
export function useCheckins(): CheckIn[] {
  const [list, setList] = useState<CheckIn[]>(loadCheckins);
  useEffect(() => {
    const on = () => setList(loadCheckins());
    window.addEventListener("kineo:befinden", on);
    window.addEventListener("storage", on);
    return () => { window.removeEventListener("kineo:befinden", on); window.removeEventListener("storage", on); };
  }, []);
  return list;
}
