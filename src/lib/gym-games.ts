// Weitere Spiele fürs Studio – allein oder zu mehreren:
// Würfel-Workout (Würfel 1 = Übung, Würfel 2 = Menge, Pasch-Regel), Glücksrad (6 Übungen + Pause + Joker) und „Death by …“ (jede Minute +1).
// Würfel und Glücksrad laufen im gemeinsamen Spieler (lib/gym-play), „Death by …“ hat einen eigenen Minuten-Spieler.
import { GYM, gById, type GEquip, type GymEx, type Pattern } from "@/data/gym";
import { deckOk, kgHint, partyOf, perDefault, taskSeconds, type DeckConfig, type DeckCtx, type DeckFocus, type DeckLevel, type Science } from "@/lib/gym-deck";
import { type Party, type PlaySpec, type PlayTask, type WheelSeg } from "@/lib/gym-play";
import { t } from "@/i18n";

export type GameKind = "wuerfel" | "rad";
export interface GameSlot { exId: string; per: number; kg?: number | null }
export interface GameConfig {
  v: 1; kind: GameKind; minutes: number; level: DeckLevel; useTools: boolean; tools: GEquip[]; focus: DeckFocus;
  /** Würfel: Wdh. bzw. Sekunden je Auge · Glücksrad: feste Menge je Feld. */
  slots: GameSlot[];
  /** Würfel: was ein Pasch bedeutet. */
  pasch: "doppelt" | "alle" | "pause";
  party?: Party;
}
export const GAME_SLOTS = 6;
const rng = (seed: number) => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); };
/** Sechs verschiedene Bewegungsmuster je Schwerpunkt – Muskelgruppen wechseln sich ab. */
const SLOT_PATTERNS: Record<DeckFocus, Pattern[]> = {
  ganz: ["knie", "druck_h", "zug_h", "core", "ausfall", "kondition"], ober: ["druck_h", "zug_h", "druck_v", "zug_v", "schulter", "core"],
  unter: ["knie", "huefte", "ausfall", "wade", "kondition", "core"], core: ["core", "core", "core", "core", "core", "core"],
  cardio: ["kondition", "kondition", "knie", "kondition", "ausfall", "kondition"],
};
const asDeck = (c: GameConfig): DeckConfig => ({ v: 1, minutes: c.minutes, level: c.level, useTools: c.useTools, tools: c.tools, focus: c.focus, suits: [], ranks: [], count: 0, jokers: 0,
  jokerRule: "pause", faceRule: "zehn", aceRule: "elf", fair: false, cap: false, plan: {} as DeckConfig["plan"], mult: 1, auto: false, party: c.party });

/** Vorschlag: sechs Übungen, Menge je Auge (Würfel) bzw. je Feld (Glücksrad). */
export function suggestSlots(c: GameConfig, ctx: DeckCtx): GameSlot[] {
  const r = rng((ctx.seed ?? 5) + (c.kind === "rad" ? 77 : 0));
  const d = asDeck(c);
  const pool = GYM.filter((g) => deckOk(g, d, ctx));
  const used = new Set<string>(); const out: GameSlot[] = [];
  for (const pat of SLOT_PATTERNS[c.focus]) {
    const score = (g: GymEx) => (g.compound ? 0.4 : 0) + (g.lvl === c.level ? 0.6 : 0) + (ctx.photo?.(g) ? 0.5 : 0) + (c.useTools && g.equip.some((q) => q !== "koerper") ? 0.35 : 0) + r() * 0.6;
    const ex = pool.filter((g) => !used.has(g.id) && g.pattern === pat).sort((a, b) => score(b) - score(a))[0] ?? pool.find((g) => !used.has(g.id));
    if (!ex) continue;
    used.add(ex.id);
    out.push({ exId: ex.id, per: c.kind === "wuerfel" ? diePer(ex, c.level) : wheelAmount(ex, c.level), kg: kgHint(ex, ctx.sessions) });
  }
  return out;
}
/** Würfel: Menge je Auge (Sekunden bei Halteübungen). */
export const diePer = (ex: GymEx, level: DeckLevel) => { const p = perDefault(ex) * (level === 1 ? 2 : level === 3 ? 3.5 : 3); return ex.unit === "sek" ? Math.max(5, Math.round(p / 5) * 5) : Math.max(1, Math.round(p)); };
/** Glücksrad: feste Menge je Feld. */
export const wheelAmount = (ex: GymEx, level: DeckLevel) => { const f = level === 1 ? 0.7 : level === 3 ? 1.3 : 1; return ex.unit === "sek" ? Math.max(15, Math.round((30 * f) / 5) * 5) : Math.max(3, Math.round(perDefault(ex) * 10 * f)); };

const unitOf = (ex: GymEx) => (ex.unit === "sek" ? "s" : "Wdh.") as PlayTask["unit"];
/** Würfelwurf → Aufgabe (Augen a = Übung, b = Menge). */
export function diceTask(c: GameConfig, a: number, b: number): PlayTask {
  const slot = c.slots[(a - 1) % Math.max(1, c.slots.length)]; const ex = gById(slot?.exId ?? "") ?? gById("G-309")!;
  const pasch = a === b;
  if (pasch && c.pasch === "pause") return { kind: "pause", amount: 30, unit: "s", dice: [a, b], pasch };
  // Obergrenze je Aufgabe, damit ein Sechser-Pasch bei schweren Übungen machbar bleibt
  const cap = ex.unit === "sek" ? 90 : perDefault(ex) <= 0.5 ? 16 : perDefault(ex) >= 2 ? 60 : 30;
  const amount = Math.min(cap, b * (slot?.per ?? 1) * (pasch && c.pasch === "doppelt" ? 2 : 1));
  return { exId: ex.id, amount, unit: unitOf(ex), kg: slot?.kg ?? null, dice: [a, b], pasch, kind: "work", bonus: pasch && c.pasch === "doppelt" };
}
export function wheelSegments(c: GameConfig): WheelSeg[] {
  const ex = c.slots.slice(0, GAME_SLOTS).map((s) => { const g = gById(s.exId); return { exId: s.exId, amount: s.per, unit: g ? unitOf(g) : "Wdh.", kind: "work" as const }; });
  // Felder: 3 Übungen · Pause · 3 Übungen · Joker – Sonderfelder gegenüber
  return [...ex.slice(0, 3), { kind: "pause" }, ...ex.slice(3, 6), { kind: "wahl" }];
}
function segTask(segs: WheelSeg[], k: number): PlayTask {
  const s = segs[k];
  if (s.kind === "pause") return { kind: "pause", amount: 30, unit: "s", seg: k };
  if (s.kind === "wahl") return { kind: "wahl", amount: 0, unit: "Wdh.", seg: k };
  return { exId: s.exId, amount: s.amount ?? 10, unit: s.unit ?? "Wdh.", seg: k, kind: "work" };
}
/** Zeitmodell wie beim Kartenspiel (Übergang je Stufe, beim Abwechseln kurze Übergabe). */
const secOf = (c: GameConfig, task: PlayTask) => (task.kind === "pause" ? 30 : taskSeconds(task, asDeck(c)));
export function estimateGame(c: GameConfig): { perRound: number; rounds: number } {
  let tot = 0, n = 0;
  if (c.kind === "wuerfel") { for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) { tot += secOf(c, diceTask(c, a, b)); n++; } }
  else { const segs = wheelSegments(c); segs.forEach((_, k) => { const tk = segTask(segs, k); tot += tk.kind === "wahl" ? secOf(c, segTask(segs, 0)) : secOf(c, tk); n++; }); }
  const perRound = tot / Math.max(1, n);
  return { perRound, rounds: Math.max(6, Math.round((c.minutes * 60) / Math.max(10, perRound))) };
}
export const gameSig = (c: GameConfig) => [c.kind, c.pasch, ...c.slots.map((s) => `${s.exId}x${s.per}`), partyOf(asDeck(c)) ? `${c.party!.mode}${c.party!.players.length}` : ""].join("|");
export function gameSpec(c: GameConfig, seed = Math.floor(Math.random() * 1e9)): PlaySpec {
  const r = rng(seed); const { rounds } = estimateGame(c);
  const party = partyOf(asDeck(c));
  const segs = c.kind === "rad" ? wheelSegments(c) : undefined;
  let turn = 0;
  const tasks = Array.from({ length: rounds }, () => {
    const task = c.kind === "wuerfel" ? diceTask(c, 1 + Math.floor(r() * 6), 1 + Math.floor(r() * 6)) : segTask(segs!, Math.floor(r() * segs!.length));
    if (party?.mode !== "abwechselnd") return task;
    const all = task.kind !== "work" || (c.kind === "wuerfel" && task.pasch && c.pasch === "alle");
    return { ...task, who: all ? -1 : turn++ % party.players.length };
  });
  const choices = c.slots.map((s) => { const g = gById(s.exId); return g ? { exId: g.id, amount: c.kind === "rad" ? s.per : Math.round(3.5 * s.per), unit: unitOf(g), kind: "work" as const } : null; }).filter((x): x is NonNullable<typeof x> => !!x);
  const n = party?.players.length;
  const title = c.kind === "wuerfel" ? (n ? t("Würfel-Workout zu {n} · {r} Würfe", { n, r: rounds }) : t("Würfel-Workout · {r} Würfe", { r: rounds })) : (n ? t("Glücksrad zu {n} · {r} Drehungen", { n, r: rounds }) : t("Glücksrad · {r} Drehungen", { r: rounds }));
  return { kind: c.kind, id: gameSig(c), title, tasks, goal: c.focus === "cardio" ? "hiit" : "fitness", choices,
    segments: segs ?? c.slots.map((sl) => { const g = gById(sl.exId); return { exId: sl.exId, amount: sl.per, unit: g ? unitOf(g) : "Wdh.", kind: "work" as const }; }), ...(party ? { party: { mode: party.mode, players: party.players.map((p) => ({ ...p })) } } : {}) };
}
export function gameScience(c: GameConfig): Science {
  const { rounds, perRound } = estimateGame(c);
  const min = Math.round((rounds * perRound) / 60);
  const facts = [c.kind === "wuerfel" ? t("{r} Würfe in etwa {m} Minuten – im Schnitt 3,5 Augen pro Wurf.", { r: rounds, m: min }) : t("{r} Drehungen in etwa {m} Minuten – jedes Feld kommt im Schnitt gleich oft.", { r: rounds, m: min })];
  const principles: Science["principles"] = [
    { title: t("Zufall hält dich wach"), text: t("Wechselnde Übungen steigern die Motivation, ohne den Trainingseffekt zu schmälern – du weißt nie, was als Nächstes kommt."), src: "Baz-Valle et al. 2019, PLoS One 14:e0226989" },
    { title: t("Zirkel-Prinzip"), text: t("Sechs Übungen für verschiedene Muskelgruppen: Während eine arbeitet, erholen sich die anderen – Kraft- und Ausdauerreiz in einem."), src: "Klika & Jordan 2013, ACSM Health Fit J 17(3):8–13" },
  ];
  if (c.kind === "wuerfel") principles.push({ title: t("Pasch"), text: c.pasch === "doppelt" ? t("Pasch = doppelte Menge – kleine Spitzen wie Sprints im Intervalltraining.") : c.pasch === "alle" ? t("Pasch = alle machen mit – gemeinsame Spitzen halten die Gruppe zusammen.") : t("Pasch = 30 s Pause – planbare Erholung mitten im Zufall.") });
  else principles.push({ title: t("Sonderfelder"), text: t("Pause-Feld = 30 s Erholung, Joker-Feld = du wählst die Übung. So bleibt das Spiel fordernd und trotzdem machbar.") });
  if (c.party) principles.push({ title: t("Zusammen hält man länger durch"), text: t("Mit Trainingspartner bleiben Menschen länger dran: In einer randomisierten Studie hielten Teilnehmende Unterarmstütz-Übungen mit einem etwas stärkeren Partner deutlich länger durch als allein – selbst wenn der Partner nur auf dem Bildschirm zu sehen war (Köhler-Effekt)."), src: "Feltz, Kerr & Irwin 2011, J Sport Exerc Psychol 33(4):506–526" });
  return { headline: c.kind === "wuerfel" ? t("Würfel-Workout: {r} Würfe in etwa {m} Minuten", { r: rounds, m: min }) : t("Glücksrad: {r} Drehungen in etwa {m} Minuten", { r: rounds, m: min }), facts, principles,
    honest: t("Ehrlich: Würfel- und Glücksrad-Workouts wurden nicht als eigene Programme untersucht. Die Wirkung kommt aus Umfang, Dichte und Intensität – Kineo rechnet die Zahl der Runden auf deine Zeit hoch."), rpe: t("Ziel-Anstrengung 7–8 von 10: fordernd, aber mit sauberer Technik bis zum Schluss.") };
}

/* ───────── „Death by …“: jede Minute eine Wiederholung mehr ───────── */
export interface DeathByConfig { exId: string; step: number; start: number; players: string[]; kg?: number | null }
/** Übungen, die sich dafür eignen (schnell, sicher unter Ermüdung). */
export const DEATH_BY_IDS = ["G-63", "G-309", "G-22", "G-11", "G-229", "G-228", "G-61", "G-64", "G-108", "G-29", "G-219", "G-237"];
export const deathByOk = (ex: GymEx) => ex.unit !== "sek" && ex.unit !== "m" && ex.pattern !== "mobil" && !ex.equip.some((q) => q === "langhantel" || q === "maschine" || q === "kabel" || q === "bank");
export const repsAt = (c: Pick<DeathByConfig, "step" | "start">, minute: number) => c.start + (minute - 1) * c.step;
export const repsUntil = (c: Pick<DeathByConfig, "step" | "start">, minute: number) => Array.from({ length: Math.max(0, minute) }, (_, k) => repsAt(c, k + 1)).reduce((a, b) => a + b, 0);
export const deathSig = (c: Pick<DeathByConfig, "exId" | "step" | "start">) => `${c.exId}|${c.step}|${c.start}`;
