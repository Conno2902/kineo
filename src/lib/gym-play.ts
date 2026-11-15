// Gemeinsame Bausteine für „Spiele & Workouts auf Zeit“: Aufgabenliste, Spieler-Zustand, Protokoll fürs Studio-Tagebuch.
// Genutzt vom Kartenspiel (lib/gym-deck) und den Workouts auf Zeit (lib/gym-bench).
import { gById } from "@/data/gym";
import type { GGoal, GymSession, GymSet, LoggedEx } from "@/lib/gym-gen";
import type { Card } from "@/lib/gym-deck";

export type TaskUnit = "Wdh." | "s" | "m";
export interface PlayTask {
  /** Übung (fehlt bei Joker-Pause bzw. freier Wahl). */
  exId?: string;
  amount: number;
  unit: TaskUnit;
  kg?: number | null;
  /** Kartenspiel: die aufgedeckte Karte. */
  card?: Card;
  /** Workouts auf Zeit: Abschnitt, z. B. „Runde 2/5“ oder „Stufe 40“. */
  round?: string;
  /** Sonderkarten: Pause (Joker) oder freie Wahl einer Farbe. */
  kind?: "work" | "pause" | "wahl";
  /** Bonus-Aufgabe (Joker „Bonus“) – wird im Player hervorgehoben. */
  bonus?: boolean;
}
export interface PlaySpec {
  kind: "deck" | "bench";
  /** Kennung: Deck-Signatur bzw. Benchmark-ID (für Bestzeiten). */
  id: string;
  title: string;
  tasks: PlayTask[];
  /** Zeitlimit in Sekunden (optional). */
  capSec?: number;
  /** Benchmark-Skalierung (0,5 · 0,75 · 1). */
  scale?: number;
  goal: GGoal;
  /** Für die freie Wahl (Joker): je Farbe eine Aufgabe. */
  choices?: PlayTask[];
}
export interface PlayState {
  spec: PlaySpec;
  /** Index der aktuellen Aufgabe. */
  idx: number;
  /** Kartenspiel: aktuelle Karte schon aufgedeckt? (Workouts auf Zeit: immer true) */
  revealed: boolean;
  /** Freie Wahl: gewählte Aufgabe für den aktuellen Joker. */
  pick?: PlayTask;
  startedAt: number;
  /** Laufende Pause seit (ms) – Uhr steht. */
  pausedAt?: number;
  pausedMs: number;
  /** Erledigte Menge je Aufgabe (Index → Menge; „Leichter“ halbiert). */
  done: Record<number, number>;
  /** Ende-Zeitpunkt eines laufenden Zeit-Timers (ms) für Halte- oder Pausenaufgaben. */
  timerEnd?: number;
}
export const PLAY_KEY = "kineo:play";
export function readPlay(): PlayState | null {
  try { const v = JSON.parse(localStorage.getItem(PLAY_KEY) ?? "null"); return v && v.spec && Array.isArray(v.spec.tasks) ? v : null; } catch { return null; }
}
export function writePlay(p: PlayState | null) {
  try { if (p) localStorage.setItem(PLAY_KEY, JSON.stringify(p)); else localStorage.removeItem(PLAY_KEY); } catch { /* voll */ }
}
/** Verstrichene Trainingszeit in Sekunden (ohne Pausen). */
export const elapsedSec = (p: PlayState, now = Date.now()) => Math.max(0, Math.round(((p.pausedAt ?? now) - p.startedAt - p.pausedMs) / 1000));

/** Effektive Aufgabe (Joker „freie Wahl“ wird durch die gewählte Farbe ersetzt). */
export const effTask = (p: PlayState, k = p.idx): PlayTask | undefined => (k === p.idx && p.pick ? p.pick : p.spec.tasks[k]);

/** Summen je Übung über die erledigten Aufgaben. */
export function totals(spec: PlaySpec, done: Record<number, number>, picks?: Record<number, PlayTask>) {
  const out = new Map<string, { exId: string; amount: number; unit: TaskUnit; kg: number | null; n: number }>();
  for (const [k, amt] of Object.entries(done)) {
    const task = picks?.[Number(k)] ?? spec.tasks[Number(k)];
    if (!task?.exId || amt <= 0) continue;
    const key = `${task.exId}|${task.unit}`;
    const cur = out.get(key) ?? { exId: task.exId, amount: 0, unit: task.unit, kg: task.kg ?? null, n: 0 };
    cur.amount += amt; cur.n += 1; if (task.kg != null) cur.kg = Math.max(cur.kg ?? 0, task.kg);
    out.set(key, cur);
  }
  return [...out.values()];
}

/** Protokoll für das Studio-Tagebuch: je Übung „Ersatz-Sätze“ (≈ 15 Wdh. bzw. 45 s), damit der Wochenzähler fair bleibt –
 *  viele kleine Karten-Sätze sind keine harten Sätze nah am Muskelversagen. */
export function sessionFor(spec: PlaySpec, sec: number, done: Record<number, number>, picks: Record<number, PlayTask> | undefined, rpe: number, kcal: number): GymSession {
  const items: LoggedEx[] = totals(spec, done, picks).map((x) => {
    const ex = gById(x.exId);
    const per = x.unit === "s" ? 45 : x.unit === "m" ? 250 : 15;
    const n = Math.max(1, Math.min(x.n, Math.round(x.amount / per)));
    const each = Math.max(1, Math.round(x.amount / n));
    const sets: GymSet[] = Array.from({ length: n }, () => ({ kg: ex?.unit === "kg" ? x.kg : null, reps: x.unit === "Wdh." ? each : null, rir: null, done: true }));
    return { exId: x.exId, sets };
  });
  return { at: new Date().toISOString(), title: spec.title, goal: spec.goal, focus: "ganz", minutes: Math.max(1, Math.round(sec / 60)), items, rpe, variant: spec.kind === "deck" ? "karten" : "bench", kcal,
    game: { kind: spec.kind, id: spec.id, sec, tasks: Object.keys(done).length, scale: spec.scale, complete: Object.keys(done).length >= spec.tasks.length } };
}
