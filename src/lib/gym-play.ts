// Gemeinsame Bausteine für „Spiele & Workouts auf Zeit“: Aufgabenliste, Spieler-Zustand, Protokoll fürs Studio-Tagebuch.
// Genutzt vom Kartenspiel (lib/gym-deck) und den Workouts auf Zeit (lib/gym-bench).
import { gById } from "@/data/gym";
import { t } from "@/i18n";
import type { GGoal, GymSession, GymSet, LoggedEx } from "@/lib/gym-gen";
import type { Card } from "@/lib/gym-deck";

export type TaskUnit = "Wdh." | "s" | "m";
/** Mitspielen: „abwechselnd“ = reihum je Karte eine Person (die anderen erholen sich), „gemeinsam“ = alle machen jede Karte. */
export type PartyMode = "abwechselnd" | "gemeinsam";
/** Mitspieler: Name und Umfang relativ zu dir (1 = gleich viel). Index 0 bist immer du. */
export interface Player { name: string; f: number }
export interface Party { mode: PartyMode; players: Player[] }
/** Menge für eine Person: Wiederholungen bzw. Sekunden mit ihrem Faktor (Sekunden in 5er-Schritten). */
export const amtFor = (amount: number, unit: TaskUnit, f = 1) => (f === 1 ? amount : unit === "s" ? Math.max(10, Math.round((amount * f) / 5) * 5) : Math.max(1, Math.round(amount * f)));
/** Farbpunkte der Mitspieler (nur Zierde – der Name steht immer daneben). */
export const PLAYER_COLORS = ["var(--primary)", "#38bdf8", "#a78bfa", "#34d399"];
/** Anzeigename: Index 0 bist du, sonst der eingetragene Name (oder „Person 2“ …). */
export const playerName = (party: Party, i: number) => (i === 0 ? t("Du") : party.players[i]?.name?.trim() || t("Person {n}", { n: i + 1 }));
/** „Du bist dran“ bzw. „Lisa ist dran“. */
export const turnText = (party: Party, i: number) => (i === 0 ? t("Du bist dran") : t("{name} ist dran", { name: playerName(party, i) }));
/** Wer macht diese Aufgabe? −1 = alle, sonst Spieler-Index (nur „abwechselnd“). */
export const whoOf = (spec: PlaySpec, k: number) => (spec.party?.mode === "abwechselnd" ? spec.tasks[k]?.who ?? -1 : -1);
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
  /** Mitspielen „abwechselnd“: wer ist dran (Spieler-Index; −1 = alle, z. B. Joker). */
  who?: number;
  /** Würfel-Workout: Augen der beiden Würfel (Übung, Menge). */
  dice?: [number, number];
  /** Glücksrad: getroffenes Feld. */
  seg?: number;
  /** Würfel-Workout: Pasch (beide Würfel gleich). */
  pasch?: boolean;
}
/** Spielarten im gemeinsamen Spieler: Kartenspiel, Workouts auf Zeit, Würfel-Workout, Glücksrad. */
export type PlayKind = "deck" | "bench" | "wuerfel" | "rad";
/** Feld des Glücksrads (Beschriftung als Übersetzungsschlüssel bzw. Übung). */
export interface WheelSeg { exId?: string; amount?: number; unit?: TaskUnit; kind: "work" | "pause" | "wahl" }
export interface PlaySpec {
  kind: PlayKind;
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
  /** Mitspieler (ab zwei Personen). */
  party?: Party;
  /** Glücksrad: die Felder in Reihenfolge. */
  segments?: WheelSeg[];
  /** Kartenspiel: Zusatzregel „Höher oder tiefer?“. */
  hilo?: boolean;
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
  /** „Höher oder tiefer?“: Mengen-Faktor je Aufgabe (0,5 richtig getippt · 1,5 daneben). */
  adj?: Record<number, number>;
  /** Beim Ende automatisch gespeichert: Zeitstempel des Eintrags (verhindert doppeltes Speichern nach Neuladen). */
  savedAt?: string;
}
/** Menge mit Faktor (Sekunden in 5er-Schritten). */
export const scaled = (amount: number, unit: TaskUnit, f = 1) => (f === 1 ? amount : unit === "s" ? Math.max(5, Math.round((amount * f) / 5) * 5) : Math.max(1, Math.round(amount * f)));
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

/** Summen je Übung über die erledigten Aufgaben – beim Mitspielen nur der Anteil von `player` (0 = du), mit seinem Faktor. */
export function totals(spec: PlaySpec, done: Record<number, number>, picks?: Record<number, PlayTask>, player = 0) {
  const out = new Map<string, { exId: string; amount: number; unit: TaskUnit; kg: number | null; n: number }>();
  const f = spec.party?.players[player]?.f ?? 1;
  for (const [k, raw] of Object.entries(done)) {
    const task = picks?.[Number(k)] ?? spec.tasks[Number(k)];
    if (!task?.exId || raw <= 0) continue;
    const who = whoOf(spec, Number(k));
    if (who >= 0 && who !== player) continue;
    const amt = spec.party ? amtFor(raw, task.unit, f) : raw;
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
  return { at: new Date().toISOString(), title: spec.title, goal: spec.goal, focus: "ganz", minutes: Math.max(1, Math.round(sec / 60)), items, rpe, variant: spec.kind === "deck" ? "karten" : spec.kind === "bench" ? "bench" : "spiel", kcal,
    game: { kind: spec.kind, id: spec.id, sec, tasks: Object.keys(done).length, scale: spec.scale, complete: Object.keys(done).length >= spec.tasks.length, ...(spec.party ? { players: spec.party.players.length } : {}) } };
}

/** Punktestand beim Mitspielen: je Person erledigte Karten, Wiederholungen und Sekunden (mit eigenem Faktor). */
export function scoreboard(spec: PlaySpec, done: Record<number, number>, picks?: Record<number, PlayTask>) {
  const party = spec.party;
  if (!party) return [];
  return party.players.map((p, i) => {
    let cards = 0, reps = 0, secs = 0;
    for (const [k, raw] of Object.entries(done)) {
      const task = picks?.[Number(k)] ?? spec.tasks[Number(k)];
      const who = whoOf(spec, Number(k));
      if (!task || (who >= 0 && who !== i)) continue;
      if (who === i || party.mode === "gemeinsam") cards++;
      if (!task.exId || raw <= 0) continue;
      const a = amtFor(raw, task.unit, p.f);
      if (task.unit === "Wdh.") reps += a; else if (task.unit === "s") secs += a;
    }
    return { name: playerName(party, i), i, cards, reps, secs };
  });
}
/** Energie-Anteil beim Abwechseln: Wer gerade nicht dran ist, erholt sich (≈ 40 % des Verbrauchs der Arbeitsphase). */
export const partyKcalFactor = (spec: PlaySpec) => { const n = spec.party?.players.length ?? 1; return spec.party?.mode === "abwechselnd" && n > 1 ? (1 + (n - 1) * 0.4) / n : 1; };
