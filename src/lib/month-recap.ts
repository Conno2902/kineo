// Monatsrückblick (Welle 9): ein Monat Bewegung als Story – Büro-Pausen und Studio-Workouts zusammen.
// Rein aus den lokalen Daten berechnet; nichts verlässt das Gerät.
import { EXERCISES, type Region } from "@/data/movelet";
import { gById, type Muscle } from "@/data/gym";
import type { GymSession } from "@/lib/gym-gen";
import { isOffDay, readAuszeiten, type Auszeit } from "@/lib/auszeit";
import { sigBueroIds, sigStudio, type SigInput } from "@/lib/signature";
import { locale, t, tn } from "@/i18n";

export interface RecapEntry { at: string; minutes: number; ids: string[]; completed: boolean }
export type Daypart = "frueh" | "vormittag" | "mittag" | "nachmittag" | "abend";
export interface DayTile { d: number; date: Date; minutes: number; n: number; sig?: SigInput; world?: "buero" | "studio" }
export interface MonthPr { exId: string; kg: number; reps: number; gain: number }
export interface MonthRecap {
  y: number; m: number; label: string; monthName: string; partial: boolean;
  activeDays: number; totalMinutes: number; total: number;
  buero: { count: number; minutes: number; workdaysActive: number; workdays: number; regions: { r: Region; secs: number }[]; top?: { id: string; n: number } };
  studio: { count: number; minutes: number; sets: number; volume: number; kcal: number; prs: MonthPr[]; muscles: { m: Muscle; sets: number }[]; topEx?: { exId: string; sets: number } };
  hours: number[]; weekdays: number[]; daypart: Daypart | null; bestWeekday: number | null;
  bestDay: DayTile | null; streak: number; newEx: number;
  prev: { total: number; minutes: number; monthName: string } | null;
  tiles: DayTile[];
}

const e1 = (kg: number, reps: number) => kg * (1 + Math.min(reps, 15) / 30);
const inMonth = (iso: string, y: number, m: number) => { const d = new Date(iso); return d.getFullYear() === y && d.getMonth() === m; };
const dayNo = (iso: string) => new Date(iso).getDate();
const workSets = (s: GymSession) => s.items.reduce((a, x) => a + x.sets.filter((q) => q.done && !q.warm).length, 0);
const exById = (id: string) => EXERCISES.find((e) => e.id === id);

export function daypartOf(h: number): Daypart { return h < 9 ? "frueh" : h < 12 ? "vormittag" : h < 14 ? "mittag" : h < 17 ? "nachmittag" : "abend"; }
export function daypartType(p: Daypart): string {
  switch (p) {
    case "frueh": return t("Frühstarter");
    case "vormittag": return t("Vormittags-Beweger");
    case "mittag": return t("Mittagspausen-Profi");
    case "nachmittag": return t("Nachmittags-Aktivierer");
    case "abend": return t("Feierabend-Sportler");
  }
}
export function weekdayName(i: number): string {
  /* i: 0 = Montag … 6 = Sonntag */
  const d = new Date(2026, 10, 23 + i);
  return d.toLocaleDateString(locale(), { weekday: "long" });
}

/** Monate mit Aktivität (neueste zuerst) als [Jahr, Monat]. */
export function activeMonths(history: RecapEntry[], sessions: GymSession[]): [number, number][] {
  const keys = new Set<string>();
  for (const h of history) if (h.completed) { const d = new Date(h.at); if (!Number.isNaN(d.getTime())) keys.add(`${d.getFullYear()}-${d.getMonth()}`); }
  for (const s of sessions) { const d = new Date(s.at); if (!Number.isNaN(d.getTime())) keys.add(`${d.getFullYear()}-${d.getMonth()}`); }
  return [...keys].map((k) => k.split("-").map(Number) as [number, number]).sort((a, b) => (b[0] - a[0]) || (b[1] - a[1]));
}

/** Welcher Monat passt gerade? In den ersten 7 Tagen der abgeschlossene Vormonat (falls aktiv), sonst der laufende. */
export function defaultMonth(history: RecapEntry[], sessions: GymSession[], now = new Date()): [number, number] {
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const hasPrev = activeMonths(history, sessions).some(([y, m]) => y === prev.getFullYear() && m === prev.getMonth());
  return now.getDate() <= 7 && hasPrev ? [prev.getFullYear(), prev.getMonth()] : [now.getFullYear(), now.getMonth()];
}

export function monthRecap(history: RecapEntry[], sessions: GymSession[], y: number, m: number, now = new Date(), off: Auszeit[] = readAuszeiten()): MonthRecap {
  const first = new Date(y, m, 1);
  const lastDay = new Date(y, m + 1, 0).getDate();
  const partial = now.getFullYear() === y && now.getMonth() === m;
  const upto = partial ? now.getDate() : lastDay;
  const label = first.toLocaleDateString(locale(), { month: "long", year: "numeric" });
  const monthName = first.toLocaleDateString(locale(), { month: "long" });
  const hb = history.filter((h) => h.completed && inMonth(h.at, y, m));
  const gs = sessions.filter((s) => inMonth(s.at, y, m)).sort((a, b) => a.at.localeCompare(b.at));

  /* Büro */
  const regSecs: Partial<Record<Region, number>> = {};
  const exCount: Record<string, number> = {};
  for (const h of hb) for (const id of h.ids) {
    exCount[id] = (exCount[id] ?? 0) + 1;
    const ex = exById(id); if (!ex) continue;
    ex.regions.forEach((r, k) => { regSecs[r] = (regSecs[r] ?? 0) + ex.secs * (k === 0 ? 1 : 0.5); });
  }
  const topId = Object.entries(exCount).sort((a, b) => b[1] - a[1])[0];
  let workdays = 0, workdaysActive = 0;
  const bDays = new Set(hb.map((h) => dayNo(h.at)));
  for (let d = 1; d <= upto; d++) {
    const dd = new Date(y, m, d, 12); const wd = dd.getDay();
    if (wd === 0 || wd === 6 || isOffDay(dd, off)) continue;
    workdays++; if (bDays.has(d)) workdaysActive++;
  }

  /* Studio */
  const mSets: Partial<Record<Muscle, number>> = {};
  const exSets: Record<string, number> = {};
  let sets = 0, volume = 0, kcal = 0;
  for (const s of gs) {
    kcal += s.kcal ?? 0;
    for (const it of s.items) {
      const ex = gById(it.exId); const done = it.sets.filter((q) => q.done && !q.warm);
      if (!done.length) continue;
      sets += done.length; exSets[it.exId] = (exSets[it.exId] ?? 0) + done.length;
      for (const q of done) volume += (q.kg ?? 0) > 0 && q.reps ? (q.kg as number) * q.reps : 0;
      ex?.muscles.forEach((mu, k) => { if (mu !== "ausdauer") mSets[mu] = (mSets[mu] ?? 0) + done.length * (k === 0 ? 1 : 0.5); });
    }
  }
  /* Bestleistungen: geschätztes Maximum über allem davor (nur Übungen mit Gewicht und vorheriger Leistung) */
  const before = sessions.filter((s) => new Date(s.at).getTime() < first.getTime());
  const best: Record<string, number> = {};
  for (const s of before) for (const it of s.items) for (const q of it.sets) if (q.done && !q.warm && (q.kg ?? 0) > 0 && q.reps) best[it.exId] = Math.max(best[it.exId] ?? 0, e1(q.kg as number, q.reps));
  const prBy: Record<string, MonthPr> = {};
  for (const s of gs) for (const it of s.items) {
    if (gById(it.exId)?.unit !== "kg") continue;
    for (const q of it.sets) {
      if (!q.done || q.warm || !(q.kg && q.kg > 0) || !q.reps) continue;
      const v = e1(q.kg, q.reps), b = best[it.exId] ?? 0;
      if (b > 0 && v > b + 0.05) { const gain = v / b - 1; if (!prBy[it.exId] || prBy[it.exId].gain < gain) prBy[it.exId] = { exId: it.exId, kg: q.kg, reps: q.reps, gain }; }
      best[it.exId] = Math.max(b, v);
    }
  }
  const prs = Object.values(prBy).sort((a, b) => b.gain - a.gain);

  /* Rhythmus: Uhrzeit und Wochentag (beide Welten) */
  const hours = new Array(24).fill(0) as number[];
  const weekdays = new Array(7).fill(0) as number[];
  for (const a of [...hb.map((h) => h.at), ...gs.map((s) => s.at)]) {
    const d = new Date(a); hours[d.getHours()]++; weekdays[(d.getDay() + 6) % 7]++;
  }
  const parts: Record<Daypart, number> = { frueh: 0, vormittag: 0, mittag: 0, nachmittag: 0, abend: 0 };
  hours.forEach((n, h) => { if (n) parts[daypartOf(h)] += n; });
  const totalN = hb.length + gs.length;
  const dp = (Object.entries(parts) as [Daypart, number][]).sort((a, b) => b[1] - a[1])[0];
  const bw = weekdays.indexOf(Math.max(...weekdays));

  /* Tage: Minuten, Anzahl, Bild des Tages (Studio-Einheit vor Büro-Pausen) */
  const tiles: DayTile[] = [];
  for (let d = 1; d <= lastDay; d++) {
    const date = new Date(y, m, d, 12);
    const bh = hb.filter((h) => dayNo(h.at) === d);
    const gd = gs.filter((s) => dayNo(s.at) === d);
    const minutes = bh.reduce((a, h) => a + (h.minutes ?? 0), 0) + gd.reduce((a, s) => a + (s.minutes ?? 0), 0);
    const tile: DayTile = { d, date, minutes, n: bh.length + gd.length };
    const big = [...gd].sort((a, b) => workSets(b) - workSets(a) || b.minutes - a.minutes)[0];
    if (big) {
      const items = big.items.map((x) => ({ muscles: gById(x.exId)?.muscles ?? [], sets: x.sets.filter((q) => !q.warm && q.done).length })).filter((x) => x.sets > 0 && x.muscles.length);
      tile.sig = items.length ? sigStudio(items, big.at, big.minutes).input : sigStudio([{ muscles: ["ausdauer" as Muscle], sets: 1 }], big.at, big.minutes).input;
      tile.world = "studio";
    } else if (bh.length) {
      tile.sig = sigBueroIds(bh.flatMap((h) => h.ids), bh[0].at, Math.max(1, bh.reduce((a, h) => a + (h.minutes ?? 0), 0))).input;
      tile.world = "buero";
    }
    tiles.push(tile);
  }
  const activeTiles = tiles.filter((x) => x.n > 0);
  const bestDay = activeTiles.length ? [...activeTiles].sort((a, b) => b.minutes - a.minutes || b.n - a.n)[0] : null;

  /* Längste Serie: Arbeitstage in Folge mit Bewegung (Wochenenden und Auszeit unterbrechen nicht) */
  const active = new Set(activeTiles.map((x) => x.d));
  let streak = 0, run = 0;
  for (let d = 1; d <= upto; d++) {
    const dd = new Date(y, m, d, 12); const wd = dd.getDay();
    if (active.has(d)) { run++; streak = Math.max(streak, run); continue; }
    if (wd === 0 || wd === 6 || isOffDay(dd, off)) continue;
    run = 0;
  }

  /* Neu ausprobiert: Übungen, die es vor diesem Monat nie gab */
  const seenBefore = new Set<string>();
  for (const h of history) if (h.completed && new Date(h.at).getTime() < first.getTime()) h.ids.forEach((id) => seenBefore.add(id));
  for (const s of before) s.items.forEach((it) => { if (it.sets.some((q) => q.done)) seenBefore.add(it.exId); });
  const now_ = new Set<string>();
  hb.forEach((h) => h.ids.forEach((id) => now_.add(id)));
  gs.forEach((s) => s.items.forEach((it) => { if (it.sets.some((q) => q.done)) now_.add(it.exId); }));
  const newEx = [...now_].filter((id) => !seenBefore.has(id)).length;

  /* Vormonat zum Vergleich */
  const pd = new Date(y, m - 1, 1);
  const ph = history.filter((h) => h.completed && inMonth(h.at, pd.getFullYear(), pd.getMonth()));
  const pg = sessions.filter((s) => inMonth(s.at, pd.getFullYear(), pd.getMonth()));
  const prevTotal = ph.length + pg.length;
  const prev = prevTotal ? { total: prevTotal, minutes: ph.reduce((a, h) => a + (h.minutes ?? 0), 0) + pg.reduce((a, s) => a + (s.minutes ?? 0), 0), monthName: pd.toLocaleDateString(locale(), { month: "long" }) } : null;

  const bMin = hb.reduce((a, h) => a + (h.minutes ?? 0), 0), gMin = gs.reduce((a, s) => a + (s.minutes ?? 0), 0);
  return {
    y, m, label, monthName, partial,
    activeDays: activeTiles.length, totalMinutes: bMin + gMin, total: totalN,
    buero: { count: hb.length, minutes: bMin, workdaysActive, workdays, regions: (Object.entries(regSecs) as [Region, number][]).sort((a, b) => b[1] - a[1]).map(([r, secs]) => ({ r, secs: Math.round(secs) })), top: topId ? { id: topId[0], n: topId[1] } : undefined },
    studio: { count: gs.length, minutes: gMin, sets, volume: Math.round(volume), kcal: Math.round(kcal), prs,
      muscles: (Object.entries(mSets) as [Muscle, number][]).sort((a, b) => b[1] - a[1]).map(([mu, n]) => ({ m: mu, sets: Math.round(n) })),
      topEx: Object.entries(exSets).sort((a, b) => b[1] - a[1]).map(([exId, n]) => ({ exId, sets: n }))[0] },
    hours, weekdays, daypart: totalN ? dp[0] : null, bestWeekday: totalN ? bw : null,
    bestDay, streak, newEx, prev, tiles,
  };
}

/** Vergleich mit dem Vormonat in einem Satz (ohne Druck). */
export function prevLine(r: MonthRecap): string | null {
  if (!r.prev || r.partial) return null;
  const diff = Math.round((r.totalMinutes / Math.max(1, r.prev.minutes) - 1) * 100);
  if (diff >= 10) return t("{p} % mehr Bewegungszeit als im {m}.", { p: diff, m: r.prev.monthName });
  if (diff <= -10) return t("Etwas ruhiger als im {m} – auch das gehört dazu.", { m: r.prev.monthName });
  return t("So konstant wie im {m} – stark.", { m: r.prev.monthName });
}

/** Kurzer Text für Teilen/Zwischenablage. */
export function recapText(r: MonthRecap): string {
  const lines = [t("Mein {m} mit Kineo", { m: r.label }), tn(r.activeDays, "{n} aktiver Tag · {min} Minuten Bewegung", "{n} aktive Tage · {min} Minuten Bewegung", { min: r.totalMinutes })];
  if (r.buero.count) lines.push(tn(r.buero.count, "{n} Bewegungspause im Büro", "{n} Bewegungspausen im Büro"));
  if (r.studio.count) lines.push(tn(r.studio.count, "{n} Workout · {s} Sätze", "{n} Workouts · {s} Sätze", { s: r.studio.sets }));
  if (r.studio.prs.length) lines.push(tn(r.studio.prs.length, "{n} neue Bestleistung", "{n} neue Bestleistungen"));
  if (r.streak >= 2) lines.push(t("Längste Serie: {n} Arbeitstage", { n: r.streak }));
  return lines.join("\n");
}

/* ───────── Öffnen und Hinweis zum Monatsende ───────── */
export const MONTH_EVENT = "kineo:monatsrueckblick";
/** Öffnet den Rückblick (optional einen bestimmten Monat) – die Startseite hört darauf. */
export function openMonthStory(ym?: [number, number]): void {
  window.dispatchEvent(new CustomEvent(MONTH_EVENT, { detail: ym ?? null }));
}
const SEEN = "kineo:monat:gesehen";
const keyOf = (y: number, m: number) => `${y}-${String(m + 1).padStart(2, "0")}`;
export function markMonthSeen(y: number, m: number): void {
  try { const cur = localStorage.getItem(SEEN) ?? ""; if (cur < keyOf(y, m)) localStorage.setItem(SEEN, keyOf(y, m)); } catch { /* egal */ }
}
/** In den ersten 7 Tagen eines Monats: der Vormonat, wenn er mindestens 3 Aktivitäten hatte und noch nicht angesehen wurde. */
export function teaserMonth(history: RecapEntry[], sessions: GymSession[], now = new Date()): [number, number] | null {
  if (now.getDate() > 7) return null;
  const p = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const y = p.getFullYear(), m = p.getMonth();
  try { if ((localStorage.getItem(SEEN) ?? "") >= keyOf(y, m)) return null; } catch { return null; }
  const n = history.filter((h) => h.completed && inMonth(h.at, y, m)).length + sessions.filter((s) => inMonth(s.at, y, m)).length;
  return n >= 3 ? [y, m] : null;
}
