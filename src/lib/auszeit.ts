// Auszeit (Welle 7 „Inhalt“): Urlaub, krank oder bewusst Pause. Die Serie bleibt erhalten (Auszeit-Tage zählen wie Wochenenden),
// Kineo erinnert in der Zeit nicht und begrüßt danach mit einem sanften Wiedereinstieg. Vorbild: Ruhetage ohne Serienverlust
// (Gentler Streak, Oura Rest Mode, Apple Fitness „Ringe pausieren“); Serienbruch wirkt besonders demotivierend (Silverman & Barasch 2023).
import { useEffect, useState } from "react";

export type AuszeitWhy = "urlaub" | "krank" | "pause";
/** Zeitraum in lokalen Kalendertagen (JJJJ-MM-TT), Ende einschließlich. */
export interface Auszeit { from: string; to: string; why: AuszeitWhy }

const KEY = "kineo:auszeit";
const EVT = "kineo:auszeit";

export const dayIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function readAuszeiten(): Auszeit[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]") as unknown;
    return Array.isArray(v) ? v.filter((x): x is Auszeit => !!x && typeof x.from === "string" && typeof x.to === "string") : [];
  } catch { return []; }
}
function write(list: Auszeit[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(-20))); } catch { /* egal */ }
  try { window.dispatchEvent(new Event(EVT)); } catch { /* kein Fenster */ }
}

/** Liegt der Tag in einer Auszeit? */
export function isOffDay(d: Date, list: Auszeit[] = readAuszeiten()) {
  const k = dayIso(d);
  return list.some((a) => a.from <= k && k <= a.to);
}

/** Laufende Auszeit (heute eingeschlossen) oder null. */
export function activeAuszeit(now = new Date(), list: Auszeit[] = readAuszeiten()): Auszeit | null {
  const k = dayIso(now);
  return list.find((a) => a.from <= k && k <= a.to) ?? null;
}

/** Gerade zurück? Eine Auszeit endete in den letzten 3 Tagen – dann gilt ein sanfterer Einstieg. */
export function justBack(now = new Date(), list: Auszeit[] = readAuszeiten()): Auszeit | null {
  if (activeAuszeit(now, list)) return null;
  const y = new Date(now); y.setDate(y.getDate() - 3);
  const lo = dayIso(y), hi = dayIso(now);
  return [...list].reverse().find((a) => a.to >= lo && a.to < hi) ?? null;
}

/** Auszeit ab heute bis einschließlich `until` (lokales Datum). Überschneidungen werden zusammengeführt. */
export function startAuszeit(why: AuszeitWhy, until: Date, now = new Date()) {
  const from = dayIso(now), to = dayIso(until < now ? now : until);
  const rest = readAuszeiten().filter((a) => a.to < from || a.from > to);
  write([...rest, { from, to, why }].sort((a, b) => a.from.localeCompare(b.from)));
}

/** Auszeit jetzt beenden: endet gestern (heute ist wieder ein normaler Tag). */
export function endAuszeit(now = new Date()) {
  const k = dayIso(now);
  const y = new Date(now); y.setDate(y.getDate() - 1);
  const yk = dayIso(y);
  write(readAuszeiten().flatMap((a) => (a.from <= k && k <= a.to ? (a.from <= yk ? [{ ...a, to: yk }] : []) : [a])));
}

/** Datum nach n Arbeitstagen (Mo–Fr) ab heute, heute eingeschlossen. */
export function afterWorkdays(n: number, now = new Date()) {
  const d = new Date(now); d.setHours(12, 0, 0, 0);
  let left = Math.max(1, n);
  for (;;) {
    const wd = d.getDay() >= 1 && d.getDay() <= 5;
    if (wd) left--;
    if (left <= 0) return d;
    d.setDate(d.getDate() + 1);
  }
}

/** Für die Oberfläche: laufende Auszeit, bleibt über Tabs und Fenster synchron. */
export function useAuszeit() {
  const [list, setList] = useState(readAuszeiten);
  useEffect(() => {
    const on = () => setList(readAuszeiten());
    const st = (e: StorageEvent) => { if (e.key === KEY) on(); };
    window.addEventListener(EVT, on); window.addEventListener("storage", st);
    return () => { window.removeEventListener(EVT, on); window.removeEventListener("storage", st); };
  }, []);
  const now = new Date();
  return { list, active: activeAuszeit(now, list), back: justBack(now, list) };
}
