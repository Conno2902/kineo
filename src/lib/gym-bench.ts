// Workouts auf Zeit („Benchmarks“) im Stil bekannter HIIT-Apps: feste Aufgabenfolge, Stoppuhr, Bestzeit.
// Formate: Leiter (50-40-30-20-10), Countdown (21-15-9), Chipper, Pyramide, Runden auf Zeit.
// Eigene Namen (Sternbilder) – Struktur und Umfang sind frei wählbare Trainingsformate.
import { gById, type GEquip, type GymEx } from "@/data/gym";
import type { Tag } from "@/data/movelet";
import type { PlaySpec, PlayTask, TaskUnit } from "@/lib/gym-play";
import type { GymSession } from "@/lib/gym-gen";
import { getLang, t } from "@/i18n";

/** Aufgabe: Übung (mit Ersatz, falls ein Gerät fehlt), Menge und Einheit. */
interface BTask { ex: string[]; n: number; unit?: TaskUnit }
export interface Benchmark {
  id: string; name: string;
  /** Format in Kurzform, z. B. „Leiter 50-40-30-20-10“. */
  style: string;
  desc: string;
  level: 1 | 2 | 3;
  /** Zeitlimit (Min) bei 100 %. */
  cap: number;
  /** Richtwerte bei 100 %: unter `stark` Min = stark, unter `gut` Min = gut. */
  stark: number; gut: number;
  /** Abschnitte (Runden/Stufen) mit Aufgaben – Beschriftung als Übersetzungsschlüssel + Werte. */
  parts: { label: string; vars?: Record<string, number>; tasks: BTask[] }[];
  tags: ("ohne" | "kh" | "kb" | "trx" | "band" | "studio" | "core")[];
}
const R = (label: string, vars: Record<string, number> | undefined, ...tasks: BTask[]) => ({ label, vars, tasks });
const T = (ex: string | string[], n: number, unit: TaskUnit = "Wdh.") => ({ ex: Array.isArray(ex) ? ex : [ex], n, unit });
const ladder = (steps: number[], f: (n: number) => BTask[], lab = "Stufe {n}") => steps.map((n) => R(lab, { n }, ...f(n)));
const rounds = (k: number, tasks: BTask[]) => Array.from({ length: k }, (_, i) => R("Runde {a}/{b}", { a: i + 1, b: k }, ...tasks));
/** Abschnitts-Beschriftung in der aktuellen Sprache. */
export const partLabel = (p: { label: string; vars?: Record<string, number> }) => t(p.label, p.vars);

/** Ersatz bei fehlendem Gerät: erste verfügbare Übung der Liste. */
export const BENCHMARKS: Benchmark[] = [
  { id: "orion", name: "Orion", style: "Leiter 50-40-30-20-10", desc: "Der Klassiker unter den Leitern: Burpees, Kniebeugen und Sit-ups in fallender Zahl.", level: 2, cap: 40, stark: 20, gut: 30, tags: ["ohne"],
    parts: ladder([50, 40, 30, 20, 10], (n) => [T("G-63", n), T("G-309", n), T("G-229", n)]) },
  { id: "vega", name: "Vega", style: "4 Runden auf Zeit", desc: "Liegestütze, Ausfallschritte, Bergsteiger und Sit-ups – Kraftausdauer für den ganzen Körper.", level: 1, cap: 25, stark: 12, gut: 18, tags: ["ohne"],
    parts: rounds(4, [T(["G-22", "G-240"], 12), T("G-310", 20), T("G-150", 30), T("G-229", 15)]) },
  { id: "atlas", name: "Atlas", style: "Chipper 100-80-60-40-20", desc: "Einmal durch, keine Runde zurück: Jede Station wird abgearbeitet, bevor die nächste kommt.", level: 2, cap: 35, stark: 18, gut: 26, tags: ["ohne"],
    parts: [R("Station {a}/{b}", { a: 1, b: 5 }, T("G-309", 100)), R("Station {a}/{b}", { a: 2, b: 5 }, T("G-229", 80)), R("Station {a}/{b}", { a: 3, b: 5 }, T(["G-22", "G-240"], 60)), R("Station {a}/{b}", { a: 4, b: 5 }, T("G-310", 40)), R("Station {a}/{b}", { a: 5, b: 5 }, T("G-63", 20))] },
  { id: "nova", name: "Nova", style: "Pyramide 1–10–1", desc: "Liegestütze und Kniebeugen: 1, 2, 3 … bis 10 und wieder zurück – 100 von jedem.", level: 2, cap: 30, stark: 14, gut: 20, tags: ["ohne"],
    parts: ladder([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1], (n) => [T(["G-22", "G-240"], n), T("G-309", n)]) },
  { id: "sirius", name: "Sirius", style: "5 Runden auf Zeit", desc: "Explosiv: Sprungkniebeugen, Diamant-Liegestütze, Sprung-Ausfallschritte und Hocksprünge.", level: 3, cap: 25, stark: 12, gut: 17, tags: ["ohne"],
    parts: rounds(5, [T(["G-228", "G-309"], 10), T(["G-239", "G-22"], 10), T(["G-231", "G-310"], 10), T(["G-233", "G-228"], 10)]) },
  { id: "draco", name: "Draco", style: "Bauch-Leiter 30-20-10", desc: "Sit-ups, Beinheben und Russian Twists, zum Schluss eine Minute Hollow Hold.", level: 2, cap: 20, stark: 10, gut: 14, tags: ["ohne", "core"],
    parts: [...ladder([30, 20, 10], (n) => [T("G-229", n), T(["G-270", "G-116"], n), T("G-269", n * 2)]), R("Finale", undefined, T(["G-95", "G-44"], 60, "s"))] },
  { id: "lyra", name: "Lyra", style: "Countdown 21-15-9", desc: "Thruster und Klimmzüge – kurz, schwer, schnell. Ohne Stange mit TRX- oder Band-Rudern.", level: 3, cap: 15, stark: 7, gut: 11, tags: ["kh"],
    parts: ladder([21, 15, 9], (n) => [T(["G-109", "G-219", "G-64"], n), T(["G-29", "G-220", "G-83", "G-207"], n)], "{n} Wiederholungen") },
  { id: "polaris", name: "Polaris", style: "10 Runden auf Zeit", desc: "Kettlebell-Swings, Frontkniebeugen und Liegestütze – Hüftkraft und Puls.", level: 2, cap: 25, stark: 13, gut: 18, tags: ["kb"],
    parts: rounds(10, [T(["G-11", "G-205"], 10), T(["G-71", "G-03", "G-309"], 10), T(["G-22", "G-240"], 10)]) },
  { id: "hydra", name: "Hydra", style: "5 Runden auf Zeit", desc: "Kurzhantel-Snatch, Thruster und Renegade Rows – Kraft, Explosivität und Rumpf.", level: 3, cap: 25, stark: 14, gut: 19, tags: ["kh"],
    parts: rounds(5, [T(["G-247", "G-11"], 10), T(["G-109", "G-219"], 10), T(["G-165", "G-33"], 10)]) },
  { id: "pegasus", name: "Pegasus", style: "5 Runden auf Zeit", desc: "Rudern, Wall Balls und Burpees – der Motor für Hyrox & Co.", level: 2, cap: 30, stark: 16, gut: 21, tags: ["studio"],
    parts: rounds(5, [T(["G-53", "G-54", "G-173"], 250, "m"), T(["G-61", "G-103", "G-109"], 15), T("G-63", 10)]) },
  { id: "kassiopeia", name: "Kassiopeia", style: "4 Runden auf Zeit", desc: "Alles am TRX: Rudern, Kniebeugen, Liegestütze und Knieheben im Stütz.", level: 2, cap: 25, stark: 12, gut: 17, tags: ["trx"],
    parts: rounds(4, [T("G-83", 15), T("G-179", 15), T(["G-76", "G-200"], 10), T(["G-192", "G-150"], 10)]) },
  { id: "andromeda", name: "Andromeda", style: "5 Runden auf Zeit", desc: "Nur ein Band und ein Mini-Band: Rudern, Thruster, Monster Walk und Pallof Press.", level: 1, cap: 25, stark: 13, gut: 18, tags: ["band"],
    parts: rounds(5, [T("G-207", 20), T("G-219", 15), T(["G-221", "G-222"], 20), T("G-216", 20)]) },
];
export const benchById = (id: string) => BENCHMARKS.find((b) => b.id === id);
export const BENCH_TAG_LABEL: Record<Benchmark["tags"][number], string> = { ohne: "Ohne Geräte", kh: "Kurzhanteln", kb: "Kettlebell", trx: "TRX", band: "Bänder", studio: "Studio", core: "Bauch" };

export interface BenchCtx { equipment: GEquip[]; exclusions: Tag[]; skip?: string[] }
/** Erste nutzbare Übung (Gerät vorhanden, keine Ausschlüsse). */
export function resolveEx(ids: string[], ctx: BenchCtx): GymEx | undefined {
  const ok = (g: GymEx) => g.equip.every((q) => q === "koerper" || ctx.equipment.includes(q)) && !g.contra.some((c) => ctx.exclusions.includes(c)) && !ctx.skip?.includes(g.id);
  return ids.map((x) => gById(x)).find((g): g is GymEx => !!g && ok(g));
}
/** Ist das Workout mit deinen Geräten/Ausschlüssen machbar? Fehlende Aufgaben werden genannt. */
export function benchMissing(b: Benchmark, ctx: BenchCtx): string[] {
  const out = new Set<string>();
  for (const p of b.parts) for (const tk of p.tasks) if (!resolveEx(tk.ex, ctx)) { const g = gById(tk.ex[0]); if (g) out.add(getLang() === "en" ? g.en : g.de); }
  return [...out];
}
/** Menge skalieren und sinnvoll runden (Meter auf 50 m, Sekunden auf 5 s, Wiederholungen ganzzahlig, mindestens 1). */
const scaleN = (n: number, unit: TaskUnit, s: number) => (unit === "m" ? Math.max(50, Math.round((n * s) / 50) * 50) : unit === "s" ? Math.max(10, Math.round((n * s) / 5) * 5) : Math.max(1, Math.round(n * s)));

export function benchTasks(b: Benchmark, scale: number, ctx: BenchCtx): PlayTask[] {
  const out: PlayTask[] = [];
  for (const p of b.parts) for (const tk of p.tasks) {
    const ex = resolveEx(tk.ex, ctx); if (!ex) continue;
    out.push({ exId: ex.id, amount: scaleN(tk.n, tk.unit ?? "Wdh.", scale), unit: tk.unit ?? "Wdh.", round: partLabel(p), kind: "work" });
  }
  return out;
}
export const benchTotals = (b: Benchmark, scale: number, ctx: BenchCtx) => {
  const m = new Map<string, { exId: string; amount: number; unit: TaskUnit }>();
  for (const tk of benchTasks(b, scale, ctx)) { const k = `${tk.exId}|${tk.unit}`; const c = m.get(k) ?? { exId: tk.exId!, amount: 0, unit: tk.unit }; c.amount += tk.amount; m.set(k, c); }
  return [...m.values()];
};
export function benchSpec(b: Benchmark, scale: number, ctx: BenchCtx): PlaySpec {
  const pct = Math.round(scale * 100);
  return { kind: "bench", id: b.id, title: `${b.name} · ${t(b.style)}${pct !== 100 ? ` · ${pct} %` : ""}`, tasks: benchTasks(b, scale, ctx), capSec: Math.round(b.cap * (0.5 + scale * 0.5) * 60), scale, goal: b.tags.includes("core") ? "core" : "hiit" };
}
/** Bestzeit für dieses Workout und diese Skalierung (aus dem Studio-Tagebuch). */
export function benchBest(id: string, scale: number, sessions: GymSession[]): { sec: number; at: string } | null {
  const runs = sessions.filter((s) => s.game?.kind === "bench" && s.game.id === id && (s.game.scale ?? 1) === scale && s.game.complete !== false);
  if (!runs.length) return null;
  const best = runs.reduce((a, s) => (s.game!.sec < a.game!.sec ? s : a));
  return { sec: best.game!.sec, at: best.at };
}
/** Einordnung der Zeit (skaliert): stark / gut / geschafft. */
export function benchGrade(b: Benchmark, scale: number, sec: number): "stark" | "gut" | "geschafft" {
  const f = 0.5 + scale * 0.5;
  return sec <= b.stark * 60 * f ? "stark" : sec <= b.gut * 60 * f ? "gut" : "geschafft";
}
