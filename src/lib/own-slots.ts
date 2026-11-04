// Selbst gewählte Pausen in Kalenderlücken, Pausenlänge und die Auswahl, welche Pausen gelten (lokal gespeichert).
import type { Slot } from "./slots";

export type SlotMode = "auto" | "eigene" | "beides";
export interface OwnSlot { start: number; len: number }
const OWN = "movelet:ownSlots", MODE = "movelet:slotMode", LEN = "movelet:slotLen";
export const dayKey = (d: Date | number) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };

/** Liest eigene Pausen; ältere Einträge (nur Startzeit) gelten als 5 Minuten. */
export function readOwn(): Record<string, OwnSlot[]> {
  try {
    const raw = JSON.parse(localStorage.getItem(OWN) ?? "{}") as Record<string, (number | OwnSlot)[]>;
    return Object.fromEntries(Object.entries(raw).map(([k, arr]) => [k, arr.map((x) => (typeof x === "number" ? { start: x, len: 5 } : x))]));
  } catch { return {}; }
}
export function writeOwn(v: Record<string, OwnSlot[]>) {
  const cutoff = dayKey(Date.now() - 864e5);
  localStorage.setItem(OWN, JSON.stringify(Object.fromEntries(Object.entries(v).filter(([k, arr]) => k >= cutoff && arr.length))));
}
export function readMode(): SlotMode { const m = localStorage.getItem(MODE); return m === "eigene" || m === "beides" ? m : "auto"; }
export function writeMode(m: SlotMode) { localStorage.setItem(MODE, m); }
export function readLen(): number { const n = Number(localStorage.getItem(LEN)); return [2, 3, 5, 10, 15].includes(n) ? n : 5; }
export function writeLen(n: number) { localStorage.setItem(LEN, String(n)); }

export type ShownSlot = Slot & { own?: boolean; len: number };
/** Welche Pausen gelten: automatische Vorschläge, eigene Auswahl oder beides (Vorschläge nahe an eigenen Pausen entfallen). */
export function effectiveSlots(auto: Slot[], own: OwnSlot[], mode: SlotMode): ShownSlot[] {
  const mine: ShownSlot[] = own.map((o) => ({ start: o.start, end: o.start + o.len * 60_000, afterMeetingMin: 0, gapMin: 0, own: true, len: o.len }));
  const au: ShownSlot[] = auto.map((a) => ({ ...a, len: Math.round((a.end - a.start) / 60_000) }));
  if (mode === "eigene") return mine.sort((a, b) => a.start - b.start);
  if (mode === "auto") return au;
  return [...mine, ...au.filter((a) => !own.some((o) => Math.abs(o.start - a.start) < 45 * 60_000))].sort((a, b) => a.start - b.start);
}
