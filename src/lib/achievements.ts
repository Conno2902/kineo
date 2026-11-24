// Serien und Meilensteine – motivierend, ohne Druck: Wochenenden unterbrechen keine Serie, keine Ranglisten.
import { AREA_GROUPS, EXERCISES } from "@/data/movelet";
import { isOffDay, readAuszeiten } from "@/lib/auszeit";

const byId = (id: string) => EXERCISES.find((e) => e.id === id);

export interface HistEntry { at: string; minutes: number; ids: string[]; completed: boolean }

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const isWorkday = (d: Date) => d.getDay() >= 1 && d.getDay() <= 5;
export function weekStart(d: Date) { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }

/** Serie in Arbeitstagen mit mindestens einer abgeschlossenen Pause. Heute ohne Pause zählt noch nicht als Bruch. */
export function workdayStreak(h: HistEntry[], now = new Date()) {
  const days = new Set(h.filter((e) => e.completed).map((e) => dayKey(new Date(e.at))));
  const off = readAuszeiten();
  const d = new Date(now); d.setHours(12, 0, 0, 0);
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  for (let guard = 0; guard < 800; guard++) {
    /* Wochenenden und Auszeit-Tage (Urlaub, krank, Pause) unterbrechen keine Serie – außer man hat sich trotzdem bewegt */
    if (!isWorkday(d) || (isOffDay(d, off) && !days.has(dayKey(d)))) { d.setDate(d.getDate() - 1); continue; }
    if (!days.has(dayKey(d))) break;
    n++; d.setDate(d.getDate() - 1);
  }
  return n;
}

/** Abgeschlossene Pausen je Woche (Montag-Start), neueste zuerst. */
function weeksCounts(h: HistEntry[], weeks: number, now = new Date()) {
  const start = weekStart(now).getTime();
  const out = new Array(weeks).fill(0) as number[];
  for (const e of h) if (e.completed) {
    const idx = Math.floor((start - weekStart(new Date(e.at)).getTime()) / (7 * 864e5) + 0.01);
    if (idx >= 0 && idx < weeks) out[idx]++;
  }
  return out;
}

/** Wochen in Folge mit erreichtem Wochenziel. Die laufende Woche zählt nur, wenn das Ziel schon erreicht ist. */
export function goalWeekStreak(h: HistEntry[], goal: number, now = new Date()) {
  const c = weeksCounts(h, 104, now);
  let n = 0, i = c[0] >= goal ? 0 : 1;
  for (; i < c.length && c[i] >= goal; i++) n++;
  return n;
}

/** Aktivität der letzten `weeks` Wochen: Matrix [Woche][Mo..So] mit Anzahl Pausen, älteste Woche zuerst. */
export function activityGrid(h: HistEntry[], weeks = 12, now = new Date()) {
  const start = weekStart(now); start.setDate(start.getDate() - (weeks - 1) * 7);
  const grid = Array.from({ length: weeks }, () => new Array(7).fill(0) as number[]);
  for (const e of h) if (e.completed) {
    const d = new Date(e.at); const diff = Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())) / 864e5);
    if (diff >= 0 && diff < weeks * 7) grid[Math.floor(diff / 7)][diff % 7]++;
  }
  return { grid, start };
}

export interface Milestone { id: string; title: string; desc: string; done: boolean; progress: number; target: number }

export function milestones(h: HistEntry[], goal: number, now = new Date()): Milestone[] {
  const done = h.filter((e) => e.completed);
  const count = done.length;
  const minutes = done.reduce((a, e) => a + e.minutes, 0);
  const streak = workdayStreak(h, now);
  // bester Streak bisher (über die gesamte Historie)
  let best = streak;
  const days = [...new Set(done.map((e) => { const d = new Date(e.at); d.setHours(12, 0, 0, 0); return d.getTime(); }))].sort((a, b) => a - b);
  let run = 0, prev: Date | null = null;
  const off = readAuszeiten();
  const trained = new Set(days.map((t) => dayKey(new Date(t))));
  for (const t of days) {
    const d = new Date(t);
    if (!isWorkday(d)) continue;
    if (prev) { const gap = new Date(prev); gap.setDate(gap.getDate() + 1); while (!isWorkday(gap) || (isOffDay(gap, off) && !trained.has(dayKey(gap)))) gap.setDate(gap.getDate() + 1); run = dayKey(gap) === dayKey(d) ? run + 1 : 1; } else run = 1;
    prev = d; best = Math.max(best, run);
  }
  // alle Körperbereiche in einer Kalenderwoche
  const byWeek = new Map<number, Set<string>>();
  for (const e of done) {
    const k = weekStart(new Date(e.at)).getTime();
    const set = byWeek.get(k) ?? new Set<string>();
    for (const id of e.ids) for (const r of byId(id)?.regions ?? []) for (const g of AREA_GROUPS) if (g.regions.includes(r)) set.add(g.label);
    byWeek.set(k, set);
  }
  const maxAreas = Math.max(0, ...[...byWeek.values()].map((s) => s.size));
  const gw = goalWeekStreak(h, goal, now);
  const m = (id: string, title: string, desc: string, progress: number, target: number): Milestone => ({ id, title, desc, progress: Math.min(progress, target), target, done: progress >= target });
  return [
    m("first", "Der erste Schritt", "Erste Pause abgeschlossen", count, 1),
    m("p10", "Dranbleiber", "10 Pausen abgeschlossen", count, 10),
    m("p25", "Gewohnheit", "25 Pausen abgeschlossen", count, 25),
    m("p50", "Routine", "50 Pausen abgeschlossen", count, 50),
    m("p100", "Hundert", "100 Pausen abgeschlossen", count, 100),
    m("m60", "Eine Stunde", "60 Minuten Bewegung gesamt", minutes, 60),
    m("m300", "Fünf Stunden", "300 Minuten Bewegung gesamt", minutes, 300),
    m("s5", "Ganze Woche", "5 Arbeitstage in Folge", best, 5),
    m("s20", "Ein Monat", "20 Arbeitstage in Folge", best, 20),
    m("areas", "Rundum bewegt", `Alle ${AREA_GROUPS.length} Körperbereiche in einer Woche`, maxAreas, AREA_GROUPS.length),
    m("goal4", "Zielsicher", "Wochenziel 4 Wochen in Folge erreicht", gw, 4),
  ];
}
