// Trainingsanalyse: Verlauf je Übung, Bestleistungen, Trend/Plateau, Wochenvolumen je Muskel, CSV-Export.
// Grundlagen: e1RM nach Epley nur aus Sätzen ≤ 10 Wdh. (Genauigkeit sinkt darüber, ACSM); Volumen-Zielbereich 10–20 harte Sätze
// je Muskel und Woche (Schoenfeld 2017, Baz-Valle 2022); Plateau/Rückgang als Anlass für Deload oder Variation (Helms/Zourdos, RIR-Steuerung).
import { gById, type GymEx, type Muscle } from "@/data/gym";
import { e1rm, type GymSession, type GymSet } from "@/lib/gym-gen";
import { t } from "@/i18n";

export type Metric = "e1rm" | "kg" | "reps" | "volume";
export interface ExPoint { at: string; e1rm: number | null; topKg: number; topReps: number; volume: number; sets: number; avgRir: number | null; best: GymSet | null }
const work = (sets: GymSet[]) => sets.filter((s) => s.done && !s.warm && s.reps != null && s.reps > 0);
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Hauptkennzahl einer Übung: Kraft (e1RM) bei Gewichtsübungen, sonst Wiederholungen bzw. Sekunden/Meter. */
export const mainMetric = (ex?: GymEx): Metric => (ex?.unit === "kg" ? "e1rm" : "reps");

export function exHistory(exId: string, sessions: GymSession[]): ExPoint[] {
  return sessions.flatMap((s) => s.items.filter((x) => x.exId === exId).map((it): ExPoint | null => {
    const ws = work(it.sets);
    if (!ws.length) return null;
    const est = ws.filter((q) => (q.kg ?? 0) > 0 && (q.reps ?? 0) <= 10).map((q) => e1rm(q.kg!, q.reps!));
    const topKg = Math.max(...ws.map((q) => q.kg ?? 0));
    const best = [...ws].sort((a, b) => (b.kg ?? 0) - (a.kg ?? 0) || (b.reps ?? 0) - (a.reps ?? 0))[0];
    const rirs = ws.filter((q) => q.rir != null).map((q) => q.rir!);
    return { at: s.at, e1rm: est.length ? r1(Math.max(...est)) : null, topKg, topReps: Math.max(...ws.map((q) => q.reps ?? 0)),
      volume: Math.round(ws.reduce((a, q) => a + (q.kg ?? 0) * (q.reps ?? 0), 0)), sets: ws.length, avgRir: rirs.length ? r1(rirs.reduce((a, b) => a + b, 0) / rirs.length) : null, best };
  }).filter((p): p is ExPoint => !!p));
}

export const metricOf = (p: ExPoint, m: Metric) => (m === "e1rm" ? p.e1rm ?? 0 : m === "kg" ? p.topKg : m === "reps" ? p.topReps : p.volume);

export interface Prs { e1rm?: { v: number; at: string }; heaviest?: { kg: number; reps: number; at: string }; reps?: { reps: number; kg: number; at: string }; volume?: { v: number; at: string } }
export function exPrs(pts: ExPoint[]): Prs {
  const out: Prs = {};
  pts.forEach((p) => {
    if (p.e1rm && (!out.e1rm || p.e1rm > out.e1rm.v)) out.e1rm = { v: p.e1rm, at: p.at };
    if (p.best && (p.best.kg ?? 0) > 0 && (!out.heaviest || (p.best.kg ?? 0) > out.heaviest.kg)) out.heaviest = { kg: p.best.kg ?? 0, reps: p.best.reps ?? 0, at: p.at };
    if (!out.reps || p.topReps > out.reps.reps) out.reps = { reps: p.topReps, kg: p.topKg, at: p.at };
    if (p.volume > 0 && (!out.volume || p.volume > out.volume.v)) out.volume = { v: p.volume, at: p.at };
  });
  return out;
}

export type TrendKind = "neu" | "steigend" | "stabil" | "plateau" | "rueckgang";
export interface Trend { kind: TrendKind; pct: number | null; text: string; advice?: string }
/** Trend der letzten 3 Einheiten gegen die Bestleistung davor. */
export function exTrend(pts: ExPoint[], m: Metric): Trend {
  const vals = pts.map((p) => ({ v: metricOf(p, m), at: new Date(p.at).getTime() })).filter((x) => x.v > 0);
  if (vals.length < 3) return { kind: "neu", pct: null, text: t("Noch zu wenig Daten – ab 3 Einheiten erkennt der Coach einen Trend.") };
  const recent = vals.slice(-3), before = vals.slice(0, -3);
  const recentBest = Math.max(...recent.map((x) => x.v));
  const first = vals[Math.max(0, vals.length - 8)].v;
  const pct = Math.round(((vals[vals.length - 1].v - first) / first) * 1000) / 10;
  if (!before.length) return recentBest > recent[0].v * 1.01 ? { kind: "steigend", pct, text: t("Es geht aufwärts – weiter so.") } : { kind: "stabil", pct, text: t("Stabil – der Coach steigert, sobald du oben im Bereich bist.") };
  const prevBest = Math.max(...before.map((x) => x.v));
  const span = (recent[2].at - recent[0].at) / 864e5;
  if (recentBest > prevBest * 1.01) return { kind: "steigend", pct, text: t("Neue Bestleistung in den letzten Einheiten – der Reiz passt.") };
  if (recentBest < prevBest * 0.95) return { kind: "rueckgang", pct, text: t("Rund {p} % unter deiner Bestleistung.", { p: Math.round((1 - recentBest / prevBest) * 100) }),
    advice: t("Häufig steckt Ermüdung dahinter: Schlaf, Stress und Pausen prüfen. Eine lockere Woche (etwa 40 % weniger Sätze) bringt die Leistung meist zurück.") };
  if (span >= 14) return { kind: "plateau", pct, text: t("Seit {d} Tagen keine neue Bestleistung.", { d: Math.round(span) }),
    advice: t("Plateau: Probiere eine lockere Woche, wechsle den Wiederholungsbereich (z. B. von 8–12 auf 5–8 oder umgekehrt) oder tausche für 4–6 Wochen die Variante.") };
  return { kind: "stabil", pct, text: t("Stabil auf hohem Niveau – noch kein Plateau.") };
}

/** Übungen mit Gewichts-/Wdh.-Daten, nach Häufigkeit. */
export function trackedExercises(sessions: GymSession[]) {
  const m = new Map<string, number>();
  sessions.forEach((s) => s.items.forEach((x) => { if (work(x.sets).length) m.set(x.exId, (m.get(x.exId) ?? 0) + 1); }));
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ id, n }));
}

/** Auffällige Übungen (Plateau oder Rückgang) für den Überblick. */
export function flagged(sessions: GymSession[]) {
  return trackedExercises(sessions).flatMap(({ id }) => {
    const ex = gById(id); const tr = exTrend(exHistory(id, sessions), mainMetric(ex));
    return tr.kind === "plateau" || tr.kind === "rueckgang" ? [{ id, trend: tr }] : [];
  });
}

const MUSCLES: Muscle[] = ["brust", "ruecken", "schultern", "bizeps", "trizeps", "quadrizeps", "beinbeuger", "gesaess", "waden", "rumpf"];
export const weekStart = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };

export interface WeekStat { start: Date; sessions: number; sets: number; volume: number; rpe: number | null; muscles: Record<Muscle, number> }
/** Kalenderwochen (Mo–So), neueste zuletzt. Hauptmuskel zählt 1 Satz, Nebenmuskel 0,5. */
export function weeks(sessions: GymSession[], n = 8, now = new Date()): WeekStat[] {
  const cur = weekStart(now);
  const out: WeekStat[] = Array.from({ length: n }, (_, k) => { const st = new Date(cur); st.setDate(st.getDate() - 7 * (n - 1 - k)); return { start: st, sessions: 0, sets: 0, volume: 0, rpe: null, muscles: Object.fromEntries(MUSCLES.map((m) => [m, 0])) as Record<Muscle, number> }; });
  const rpes: number[][] = out.map(() => []);
  sessions.forEach((s) => {
    const ws = weekStart(new Date(s.at)).getTime();
    const k = out.findIndex((w) => w.start.getTime() === ws); if (k < 0) return;
    const w = out[k]; w.sessions++; if (s.rpe) rpes[k].push(s.rpe);
    s.items.forEach((it) => {
      const ex = gById(it.exId); const ws2 = work(it.sets);
      w.sets += ws2.length; w.volume += ws2.reduce((a, q) => a + (q.kg ?? 0) * (q.reps ?? 0), 0);
      ex?.muscles.forEach((m, j) => { if (m in w.muscles) w.muscles[m] += j === 0 ? ws2.length : ws2.length * 0.5; });
    });
  });
  out.forEach((w, k) => { w.volume = Math.round(w.volume); w.rpe = rpes[k].length ? r1(rpes[k].reduce((a, b) => a + b, 0) / rpes[k].length) : null; });
  return out;
}
export { MUSCLES as ANALYSIS_MUSCLES };

/** Bewertung des Wochenvolumens je Muskel (Durchschnitt der letzten 4 Wochen). */
export const volumeZone = (sets: number) => (sets < 0.5 ? "keine" : sets < 10 ? "niedrig" : sets <= 20 ? "ziel" : "hoch");

/** CSV (Semikolon, Excel-tauglich) aller Arbeits- und Aufwärmsätze. */
export function toCsv(sessions: GymSession[]) {
  const esc = (v: string | number | null | undefined) => { const s = v == null ? "" : String(v); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const rows = [["Datum", "Einheit", "Ziel", "Übung", "Satz", "Aufwärmen", "Gewicht kg", "Wdh./s/m", "RIR", "e1RM", "RPE Einheit"].join(";")];
  sessions.forEach((s) => s.items.forEach((it) => {
    const ex = gById(it.exId);
    it.sets.filter((q) => q.done).forEach((q, k) => rows.push([s.at.slice(0, 10), s.title, s.goal, ex?.de ?? it.exId, k + 1, q.warm ? "ja" : "", q.kg ?? "", q.reps ?? "", q.rir ?? "",
      q.kg && q.reps && q.reps <= 10 && !q.warm ? r1(e1rm(q.kg, q.reps)) : "", s.rpe ?? ""].map(esc).join(";")));
  }));
  return "\uFEFF" + rows.join("\r\n");
}

export interface StrengthRow { id: string; n: number; now: number; ref: number | null; pct: number | null; trend: TrendKind; at: string }
/**
 * Kraft-Überblick über alle Gewichtsübungen: aktuelle geschätzte Maximalkraft (Epley, Sätze ≤ 10 Wdh.)
 * gegen den Stand von vor rund 4 Wochen (sonst die erste Messung). Sortiert nach Häufigkeit.
 */
export function strengthOverview(sessions: GymSession[], weeksBack = 4, now = Date.now()): StrengthRow[] {
  const cut = now - weeksBack * 7 * 864e5;
  return trackedExercises(sessions).flatMap(({ id, n }) => {
    const pts = exHistory(id, sessions).filter((p) => p.e1rm);
    if (!pts.length) return [];
    const last = pts[pts.length - 1];
    const older = pts.filter((p) => new Date(p.at).getTime() <= cut);
    const refP = older.length ? older[older.length - 1] : pts.length > 1 ? pts[0] : null;
    const ref = refP?.e1rm ?? null;
    const pct = ref ? Math.round(((last.e1rm! - ref) / ref) * 1000) / 10 : null;
    return [{ id, n, now: last.e1rm!, ref, pct, trend: exTrend(pts, "e1rm").kind, at: last.at }];
  });
}
