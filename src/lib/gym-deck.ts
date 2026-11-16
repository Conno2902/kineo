// Kartenspiel-Workout („Deck of Cards“): Jede Farbe steht für eine Übung, der Kartenwert für die Wiederholungen
// (bzw. Sekunden). Gemischt, verdeckt, eine Karte nach der anderen – bis der Stapel leer ist.
// Fachlich ist das ein Zirkeltraining mit zufälliger Reihenfolge und selbstgewählten Pausen. Kineo rechnet vorab
// Umfang und Dauer durch und passt die Wiederholungen pro Kartenpunkt so an, dass die Zielzeit realistisch ist.
import { CORE_FN, GYM, gById, type CoreFn, type GEquip, type GymEx, type Pattern } from "@/data/gym";
import type { Tag } from "@/data/movelet";
import { lastPerf, type GymSession } from "@/lib/gym-gen";
import { amtFor, type Party, type PlaySpec, type PlayTask } from "@/lib/gym-play";
import { getLang, t } from "@/i18n";

export type Suit = "pik" | "herz" | "karo" | "kreuz";
export const SUITS: Suit[] = ["pik", "herz", "karo", "kreuz"];
export const SUIT_SYMBOL: Record<Suit, string> = { pik: "♠", herz: "♥", karo: "♦", kreuz: "♣" };
export const SUIT_NAME: Record<Suit, [string, string]> = { pik: ["Pik", "Spades"], herz: ["Herz", "Hearts"], karo: ["Karo", "Diamonds"], kreuz: ["Kreuz", "Clubs"] };
export const SUIT_RED: Record<Suit, boolean> = { pik: false, herz: true, karo: true, kreuz: false };
export const suitName = (s: Suit) => SUIT_NAME[s][getLang() === "en" ? 1 : 0];

export const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14] as const;
export type Rank = (typeof RANKS)[number];
/** Kurzzeichen: Bube/Dame/König/Ass (deutsch B, D, K, A) bzw. J, Q, K, A. */
export const rankLabel = (r: Rank | 0) => (r === 0 ? "★" : r <= 10 ? String(r) : getLang() === "en" ? ({ 11: "J", 12: "Q", 13: "K", 14: "A" } as Record<number, string>)[r] : ({ 11: "B", 12: "D", 13: "K", 14: "A" } as Record<number, string>)[r]);
export const rankName = (r: Rank | 0) => (r === 0 ? t("Joker") : r <= 10 ? String(r) : t(({ 11: "Bube", 12: "Dame", 13: "König", 14: "Ass" } as Record<number, string>)[r]));

export interface Card { suit: Suit | "joker"; rank: Rank | 0; id: string }
export const cardName = (c: Card) => (c.suit === "joker" ? t("Joker") : `${suitName(c.suit)} ${rankName(c.rank)}`);

export type DeckLevel = 1 | 2 | 3;
export type DeckFocus = "ganz" | "ober" | "unter" | "core" | "cardio";
/** Bildkarten: zählen 10 · zählen 11/12/13 · Spezialübung. Ass: 11 · 1 · Spezialübung. */
export type FaceRule = "zehn" | "aufsteigend" | "spezial";
export type AceRule = "elf" | "eins" | "spezial";
/** Joker: 60 s Pause · Bonus-Aufgabe · freie Wahl einer Farbe. */
export type JokerRule = "pause" | "bonus" | "wahl";
/** Übung je Farbe: `per` = Wiederholungen (bzw. Sekunden) pro Kartenpunkt vor dem Gesamt-Faktor. */
export interface SuitPlan { exId: string; per: number; kg?: number | null }
/** Spielweise: „farbe“ = Farbe bestimmt die Übung, Wert die Menge (Deck of Death). „wert“ = jede Zahl/jedes Bild hat eine eigene Übung mit fester Menge. */
export type DeckMode = "farbe" | "wert";
export interface RankPlan { exId: string; amount: number; kg?: number | null }
export interface DeckConfig {
  v: 1;
  minutes: number; level: DeckLevel; useTools: boolean; tools: GEquip[]; focus: DeckFocus;
  suits: Suit[]; ranks: Rank[]; count: number; jokers: 0 | 1 | 2;
  jokerRule: JokerRule; faceRule: FaceRule; aceRule: AceRule;
  /** Faire Mischung: höchstens zwei Karten derselben Farbe hintereinander. */
  fair: boolean;
  /** Zeitlimit = Zielzeit: Was bis dahin nicht aufgedeckt ist, bleibt liegen. */
  cap: boolean;
  plan: Record<Suit, SuitPlan>;
  special?: SuitPlan; bonus?: SuitPlan;
  /** Gesamt-Faktor (Wdh. pro Punkt × Faktor); `auto` = passend zur Zielzeit berechnen. */
  mult: number; auto: boolean;
  /** Kartenzahl automatisch passend zur Zielzeit (Standard) oder fest gewählt. */
  countAuto?: boolean;
  /** Mitspieler (zu zweit, zu dritt, zu viert); fehlt oder 1 Person = allein. */
  party?: Party;
  /** Spielweise (Standard „farbe“). */
  mode?: DeckMode;
  /** Spielweise „wert“: Übung und feste Menge je Kartenwert (2 … Ass). */
  rankPlan?: Partial<Record<number, RankPlan>>;
  /** Zusatzregel „Höher oder tiefer?“: vor jeder Karte tippen – richtig = halbe Menge, falsch = 1,5-fache Menge. */
  hilo?: boolean;
}
/** Aktive Mitspieler-Einstellung (erst ab zwei Personen). */
export const partyOf = (cfg: Pick<DeckConfig, "party">): Party | undefined => (cfg.party && cfg.party.players.length > 1 ? cfg.party : undefined);
export const PARTY_TITLE: Record<number, string> = { 2: "Kartenspiel zu zweit · {n} Karten", 3: "Kartenspiel zu dritt · {n} Karten", 4: "Kartenspiel zu viert · {n} Karten" };
/** Übergabe beim Abwechseln: Die nächste Person steht schon bereit und hat sich erholt. */
export const HANDOVER = 6;

export const DECK_LEVEL_LABEL: Record<DeckLevel, string> = { 1: "Einsteiger", 2: "Fortgeschritten", 3: "Profi" };
export const DECK_FOCUS_LABEL: Record<DeckFocus, string> = { ganz: "Ganzkörper", ober: "Oberkörper", unter: "Beine & Po", core: "Bauch & Core", cardio: "Cardio" };
/** Geräte, die fürs Kartenspiel taugen (schnell zu greifen, am Platz nutzbar – keine Maschinen und Ergometer). */
export const DECK_TOOLS: GEquip[] = ["kurzhantel", "kettlebell", "schlinge", "band", "miniband", "medizinball", "box", "klimmzug", "springseil", "sandsack", "pezziball", "bank"];

/* ───────── Übungsauswahl je Farbe ───────── */
/** Farbe → gewünschte Bewegungsmuster (Reihenfolge = Priorität). So arbeiten vier verschiedene Muskelgruppen im Wechsel. */
const FOCUS_SLOTS: Record<DeckFocus, Record<Suit, (Pattern | CoreFn)[]>> = {
  ganz: { pik: ["knie", "ausfall"], herz: ["druck_h", "druck_v"], karo: ["flex", "hip", "ext"], kreuz: ["zug_h", "zug_v", "kondition"] },
  ober: { pik: ["druck_h"], herz: ["zug_h", "zug_v", "druck_v"], karo: ["druck_v", "schulter", "arm_tri"], kreuz: ["arm_bi", "ext", "flex"] },
  unter: { pik: ["knie"], herz: ["huefte"], karo: ["ausfall"], kreuz: ["kondition", "wade"] },
  core: { pik: ["flex"], herz: ["hip"], karo: ["rot"], kreuz: ["ext"] },
  cardio: { pik: ["kondition"], herz: ["kondition"], karo: ["kondition"], kreuz: ["kondition"] },
};
const CORE_FNS = new Set<string>(["flex", "hip", "rot", "ext", "lat"]);
/** Sehr anstrengende Übungen (½ Wdh. pro Punkt) bzw. sehr schnelle/leichte (2 Wdh. pro Punkt). */
const SLOW = new Set(["G-63", "G-59", "G-113", "G-246", "G-248", "G-29", "G-79", "G-163", "G-180", "G-232", "G-242", "G-191", "G-233", "G-152", "G-243", "G-110"]);
const FAST = new Set(["G-107", "G-230", "G-236", "G-252", "G-255", "G-147", "G-117", "G-141", "G-269", "G-221", "G-222", "G-212", "G-105"]);
const SEC_PER_REP: Record<string, number> = { "G-63": 4.5, "G-59": 4.5, "G-113": 4.5, "G-246": 6, "G-248": 8, "G-152": 12, "G-241": 2.5, "G-29": 3.5, "G-79": 3.5, "G-163": 5 };
const secPerRep = (ex: GymEx) => SEC_PER_REP[ex.id] ?? (ex.pattern === "kondition" ? 2.4 : ex.pattern === "core" ? 2.4 : ex.unit === "kg" ? 3 : ex.pattern === "zug_v" ? 3.5 : 2.7);
export const perDefault = (ex: GymEx) => (ex.unit === "sek" ? 5 : SLOW.has(ex.id) ? 0.5 : FAST.has(ex.id) ? 2 : 1);

export interface DeckCtx { exclusions: Tag[]; sessions: GymSession[]; skip?: string[]; photo?: (ex: GymEx) => boolean; seed?: number }
const rng = (seed: number) => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); };

/** Darf diese Übung ins Kartenspiel? Kein Laufweg, keine Maschine, kein Mobility-Halten, Geräte vorhanden, Stufe passend. */
export function deckOk(ex: GymEx, cfg: Pick<DeckConfig, "useTools" | "tools" | "level">, ctx: Pick<DeckCtx, "exclusions" | "skip">) {
  if (ex.unit === "m" || ex.pattern === "mobil" || ex.pattern === "tragen") return false;
  if (ex.lvl > cfg.level) return false;
  if (ex.contra.some((c) => ctx.exclusions.includes(c)) || ctx.skip?.includes(ex.id)) return false;
  return ex.equip.every((q) => q === "koerper" || (cfg.useTools && cfg.tools.includes(q) && DECK_TOOLS.includes(q)));
}
const matches = (ex: GymEx, slot: Pattern | CoreFn) => (CORE_FNS.has(slot) ? CORE_FN[ex.id] === slot : ex.pattern === slot);

/** Vorschlag: je Farbe eine passende Übung (verschiedene Muskelgruppen, Stufe passend, mit Foto bevorzugt). */
export function suggestPlan(cfg: DeckConfig, ctx: DeckCtx): Record<Suit, SuitPlan> {
  const r = rng(ctx.seed ?? 7);
  const used = new Set<string>();
  const out = {} as Record<Suit, SuitPlan>;
  const pool = GYM.filter((g) => deckOk(g, cfg, ctx));
  for (const s of SUITS) {
    const slots = FOCUS_SLOTS[cfg.focus][s];
    let best: GymEx | undefined;
    for (const slot of slots) {
      const cands = pool.filter((g) => !used.has(g.id) && matches(g, slot) && !(cfg.focus !== "core" && g.unit === "sek" && slot !== "ext"));
      const score = (g: GymEx) => (g.compound ? 0.5 : 0) + (g.lvl === cfg.level ? 0.6 : g.lvl === cfg.level - 1 ? 0.25 : 0) + (ctx.photo?.(g) ? 0.5 : 0)
        + (cfg.useTools && g.equip.some((q) => q !== "koerper") ? 0.35 : 0) + (cfg.focus === "cardio" && SLOW.has(g.id) && s !== "herz" ? -0.6 : 0) + r() * 0.5;
      best = cands.sort((a, b) => score(b) - score(a))[0];
      if (best) break;
    }
    best = best ?? pool.find((g) => !used.has(g.id));
    if (!best) best = gById("G-309")!;
    used.add(best.id);
    out[s] = { exId: best.id, per: perDefault(best), kg: kgHint(best, ctx.sessions) };
  }
  return out;
}
/** Spezialübung (Bildkarten/Ass) und Bonus-Aufgabe (Joker): fordernde Ganzkörperübung, möglichst noch nicht im Spiel. */
export function suggestExtra(cfg: DeckConfig, ctx: DeckCtx, avoid: string[]): SuitPlan | undefined {
  const pref = ["G-63", "G-110", "G-228", "G-241", "G-11", "G-246", "G-109", "G-233", "G-251", "G-104", "G-150", "G-236"];
  const ex = pref.map((x) => gById(x)).find((g) => !!g && deckOk(g, cfg, ctx) && !avoid.includes(g.id)) ?? GYM.find((g) => g.pattern === "kondition" && deckOk(g, cfg, ctx) && !avoid.includes(g.id));
  return ex ? { exId: ex.id, per: perDefault(ex), kg: kgHint(ex, ctx.sessions) } : undefined;
}
/** Spielweise „Wert = Übung“: 13 Bewegungsmuster je Schwerpunkt – leichtere Übungen auf niedrige Werte, die härtesten auf Bilder und Ass. */
const RANK_SLOTS: Record<DeckFocus, (Pattern | CoreFn)[]> = {
  ganz: ["knie", "druck_h", "zug_h", "flex", "ausfall", "druck_v", "hip", "huefte", "rot", "zug_v", "ext", "kondition", "kondition"],
  ober: ["druck_h", "zug_h", "druck_v", "zug_v", "schulter", "arm_bi", "arm_tri", "ext", "druck_h", "zug_h", "rot", "druck_v", "kondition"],
  unter: ["knie", "huefte", "ausfall", "wade", "hip", "knie", "huefte", "ausfall", "ext", "knie", "huefte", "kondition", "kondition"],
  core: ["flex", "hip", "rot", "ext", "lat", "flex", "hip", "rot", "ext", "lat", "flex", "kondition", "hip"],
  cardio: ["kondition", "kondition", "knie", "kondition", "ausfall", "kondition", "hip", "kondition", "druck_h", "kondition", "kondition", "kondition", "kondition"],
};
/** Feste Menge je Übung: schwere Übungen wenige, schnelle viele Wiederholungen, Halteübungen in Sekunden; je höher der Wert, desto etwas mehr. */
export function rankAmount(ex: GymEx, level: DeckLevel, idx: number): number {
  const lf = level === 1 ? 0.7 : level === 3 ? 1.35 : 1;
  const rf = 0.85 + idx * 0.025;
  if (ex.unit === "sek") return Math.max(15, Math.round((30 * lf * rf) / 5) * 5);
  const base = SLOW.has(ex.id) ? 6 : FAST.has(ex.id) ? 20 : ex.unit === "kg" ? 10 : 12;
  return Math.max(3, Math.round(base * lf * rf));
}
export function suggestRankPlan(cfg: DeckConfig, ctx: DeckCtx): Record<number, RankPlan> {
  const r = rng((ctx.seed ?? 7) + 101);
  const pool = GYM.filter((g) => deckOk(g, cfg, ctx));
  const used = new Set<string>();
  const picked: GymEx[] = [];
  for (const slot of RANK_SLOTS[cfg.focus]) {
    const cands = pool.filter((g) => !used.has(g.id) && matches(g, slot));
    const score = (g: GymEx) => (g.compound ? 0.4 : 0) + (g.lvl === cfg.level ? 0.6 : g.lvl === cfg.level - 1 ? 0.25 : 0) + (ctx.photo?.(g) ? 0.5 : 0)
      + (cfg.useTools && g.equip.some((q) => q !== "koerper") ? 0.35 : 0) + r() * 0.5;
    // Kein Treffer (z. B. Ziehen ohne Geräte): erst ein anderes Muster dieses Schwerpunkts, dann irgendeine passende Übung
    const near = pool.filter((g) => !used.has(g.id) && RANK_SLOTS[cfg.focus].some((sl) => matches(g, sl))).sort((a, b) => score(b) - score(a))[0];
    const best = cands.sort((a, b) => score(b) - score(a))[0] ?? near ?? pool.find((g) => !used.has(g.id));
    if (best) { used.add(best.id); picked.push(best); }
  }
  // Härte: Stufe, schwere Übung, Grundübung – aufsteigend auf 2 … Ass verteilen
  const hard = (g: GymEx) => g.lvl + (SLOW.has(g.id) ? 1.2 : 0) + (g.compound ? 0.4 : 0) + (g.pattern === "kondition" ? 0.6 : 0);
  picked.sort((a, b) => hard(a) - hard(b));
  const out: Record<number, RankPlan> = {};
  RANKS.forEach((rk, i) => { const ex = picked[i % Math.max(1, picked.length)] ?? gById("G-309")!; out[rk] = { exId: ex.id, amount: rankAmount(ex, cfg.level, i), kg: kgHint(ex, ctx.sessions) }; });
  return out;
}
/** Gewichtsvorschlag: etwa 75 % des letzten Arbeitsgewichts (viele Wiederholungen über das ganze Spiel). */
export function kgHint(ex: GymEx, sessions: GymSession[]): number | null {
  if (ex.unit !== "kg") return null;
  const last = lastPerf(ex.id, sessions);
  if (!last) return null;
  const top = Math.max(...last.sets.map((s) => s.kg ?? 0));
  const step = ex.step || 2;
  return top > 0 ? Math.max(step, Math.round((top * 0.75) / step) * step) : null;
}

export function defaultDeck(over: Partial<DeckConfig> = {}): DeckConfig {
  return { v: 1, minutes: 30, level: 2, useTools: false, tools: ["kurzhantel"], focus: "ganz", suits: [...SUITS], ranks: [...RANKS], count: 52, jokers: 0, jokerRule: "pause",
    faceRule: "zehn", aceRule: "elf", fair: true, cap: false, plan: { pik: { exId: "G-309", per: 1 }, herz: { exId: "G-22", per: 1 }, karo: { exId: "G-229", per: 1 }, kreuz: { exId: "G-63", per: 0.5 } }, mult: 1, auto: true, ...over };
}

/* ───────── Karten, Werte, Aufgaben ───────── */
export const fullSet = (cfg: Pick<DeckConfig, "suits" | "ranks">) => cfg.suits.length * cfg.ranks.length;
/** Punkte einer Karte (Bildkarten/Ass je nach Regel; „spezial“ → eigene Übung mit 10 Punkten). */
export function points(rank: Rank, cfg: Pick<DeckConfig, "faceRule" | "aceRule">): { pts: number; special: boolean } {
  if (rank <= 10) return { pts: rank, special: false };
  if (rank === 14) return cfg.aceRule === "spezial" ? { pts: 10, special: true } : { pts: cfg.aceRule === "eins" ? 1 : 11, special: false };
  return cfg.faceRule === "spezial" ? { pts: 10, special: true } : { pts: cfg.faceRule === "aufsteigend" ? rank : 10, special: false };
}
const amountFor = (ex: GymEx, pts: number, per: number, mult: number) => {
  if (ex.unit === "sek") return Math.max(10, Math.round((pts * per * mult) / 5) * 5);
  return Math.max(1, Math.round(pts * per * mult));
};
export function taskFor(card: Card, cfg: DeckConfig): PlayTask {
  if (card.suit === "joker") {
    if (cfg.jokerRule === "pause") return { kind: "pause", amount: 60, unit: "s", card };
    if (cfg.jokerRule === "wahl") return { kind: "wahl", amount: 0, unit: "Wdh.", card };
    const b = cfg.bonus; const ex = b ? gById(b.exId) : undefined;
    if (!b || !ex) return { kind: "pause", amount: 60, unit: "s", card };
    return { exId: ex.id, amount: amountFor(ex, 15, b.per, cfg.mult), unit: ex.unit === "sek" ? "s" : "Wdh.", kg: b.kg ?? null, card, bonus: true };
  }
  if (cfg.mode === "wert") {
    const rp = cfg.rankPlan?.[card.rank]; const ex = gById(rp?.exId ?? "") ?? gById("G-309")!;
    const amt = rp?.amount ?? 10;
    return { exId: ex.id, amount: ex.unit === "sek" ? Math.max(10, Math.round(amt / 5) * 5) : Math.max(1, Math.round(amt)), unit: ex.unit === "sek" ? "s" : "Wdh.", kg: rp?.kg ?? null, card, kind: "work" };
  }
  const { pts, special } = points(card.rank as Rank, cfg);
  const plan = special && cfg.special ? cfg.special : cfg.plan[card.suit];
  const ex = gById(plan.exId) ?? gById("G-309")!;
  return { exId: ex.id, amount: amountFor(ex, pts, plan.per, cfg.mult), unit: ex.unit === "sek" ? "s" : "Wdh.", kg: plan.kg ?? null, card, kind: "work" };
}
/** Freie Wahl (Joker): je Farbe eine Aufgabe mit dem Durchschnittswert einer Karte (7 Punkte). */
export function choicesFor(cfg: DeckConfig): PlayTask[] {
  if (cfg.mode === "wert") {
    const seen = new Set<string>();
    return cfg.ranks.map((rk) => taskFor({ suit: SUITS[rk % 4], rank: rk, id: `wahl-${rk}` }, cfg)).filter((x) => x.exId && !seen.has(x.exId) && seen.add(x.exId)).slice(0, 4);
  }
  return cfg.suits.map((s) => { const ex = gById(cfg.plan[s].exId)!; return { exId: ex.id, amount: amountFor(ex, 7, cfg.plan[s].per, cfg.mult), unit: ex.unit === "sek" ? "s" : "Wdh.", kg: cfg.plan[s].kg ?? null, card: { suit: s, rank: 7, id: `wahl-${s}` }, kind: "work" } as PlayTask; });
}

/** Ausgewählte Karten (bei weniger Karten als Kombinationen: gleichmäßig über die Farben gezogen) plus Joker. */
export function pickCards(cfg: DeckConfig, seed: number): Card[] {
  const r = rng(seed);
  const all: Card[][] = cfg.suits.map((s) => cfg.ranks.map((k) => ({ suit: s, rank: k, id: `${s}-${k}` })));
  const total = fullSet(cfg);
  const n = Math.max(1, Math.min(total, cfg.count));
  let cards: Card[];
  if (n >= total) cards = all.flat();
  else {
    // Je Farbe mischen, dann reihum ziehen – so bleiben die Farben ausgewogen
    const stacks = all.map((st) => shuffle(st, r));
    cards = [];
    for (let k = 0; cards.length < n; k++) { const st = stacks[k % stacks.length]; const c = st.shift(); if (c) cards.push(c); if (stacks.every((x) => !x.length)) break; }
  }
  for (let j = 0; j < cfg.jokers; j++) cards.push({ suit: "joker", rank: 0, id: `joker-${j + 1}` });
  return cards;
}
function shuffle<T>(a: T[], r: () => number): T[] {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; }
  return x;
}
/** Mischen (Fisher-Yates). Faire Mischung: Serien von mehr als zwei gleichen Farben werden aufgelöst, Joker nicht direkt hintereinander. */
export function shuffleDeck(cards: Card[], fair: boolean, seed: number): Card[] {
  const r = rng(seed);
  const x = shuffle(cards, r);
  if (!fair) return x;
  for (let pass = 0; pass < 8; pass++) {
    let changed = false;
    for (let i = 2; i < x.length; i++) {
      const s = x[i].suit;
      const run = s !== "joker" && x[i - 1].suit === s && x[i - 2].suit === s;
      const jj = s === "joker" && x[i - 1].suit === "joker";
      if (!run && !jj) continue;
      const j = x.findIndex((c, k) => k > i && c.suit !== s && (k + 1 >= x.length || x[k + 1].suit !== s) && x[k - 1].suit !== c.suit);
      const j2 = j >= 0 ? j : x.findIndex((c, k) => k < i - 2 && c.suit !== s && (k === 0 || x[k - 1].suit !== s) && x[k + 1].suit !== s);
      if (j2 >= 0) { [x[i], x[j2]] = [x[j2], x[i]]; changed = true; }
    }
    if (!changed) break;
  }
  return x;
}

/* ───────── Zeitmodell & Vorschlag ───────── */
/** Übergang je Karte (aufdecken, umstellen, kurz durchatmen) nach Stufe. */
export const TRANSITION: Record<DeckLevel, number> = { 1: 24, 2: 16, 3: 11 };
/** Zeit je Karte in Arbeit und Übergang. Mitspielen: Abwechselnd zählt die Arbeit der Person, die dran ist (ohne Zuordnung: Mittelwert),
 *  plus kurze Übergabe; gemeinsam bestimmt die Person mit dem größten Umfang das Tempo. Joker und Bonus machen alle zusammen. */
export function taskTime(task: PlayTask, cfg: DeckConfig): { work: number; trans: number } {
  if (task.kind === "pause") return { work: 0, trans: 60 };
  if (task.kind === "wahl") { const c = choicesFor(cfg).map((x) => taskTime({ ...x, who: -1 }, cfg)); const k = Math.max(1, c.length); return { work: c.reduce((a, x) => a + x.work, 0) / k, trans: c.reduce((a, x) => a + x.trans, 0) / k }; }
  const ex = gById(task.exId ?? ""); if (!ex) return { work: 20, trans: 10 };
  const party = partyOf(cfg);
  const fs = party ? party.players.map((p) => p.f) : [1];
  const together = !party || party.mode === "gemeinsam" || task.bonus || task.who === -1;
  const f = together ? Math.max(...fs) : task.who != null ? fs[task.who] ?? 1 : fs.reduce((a, b) => a + b, 0) / fs.length;
  const amt = amtFor(task.amount, task.unit, f);
  const work = task.unit === "s" ? amt : amt * secPerRep(ex);
  const trans = (together ? TRANSITION[cfg.level] + (party ? 3 : 0) : HANDOVER) + (ex.unit === "kg" ? 5 : 0);
  return { work, trans };
}
export function taskSeconds(task: PlayTask, cfg: DeckConfig): number { const x = taskTime(task, cfg); return x.work + x.trans; }
export interface DeckEstimate { sec: number; cards: number; perEx: { exId: string; amount: number; unit: string; suit?: Suit; kg?: number | null }[]; avgPerCard: number; workSec: number }
/** Erwartete Dauer und Umfang – deterministisch über alle Karten (Reihenfolge egal). */
export function estimate(cfg: DeckConfig): DeckEstimate {
  const cards = pickCards({ ...cfg, count: Math.min(cfg.count, fullSet(cfg)) }, 1);
  let sec = 0, work = 0, n = 0, sumAmt = 0;
  const per = new Map<string, { exId: string; amount: number; unit: string; suit?: Suit; kg?: number | null }>();
  for (const c of cards) {
    const task = taskFor(c, cfg);
    const tt = taskTime(task, cfg);
    sec += tt.work + tt.trans; work += tt.work;
    if (task.exId) {
      const key = `${task.exId}|${task.unit}`;
      const cur = per.get(key) ?? { exId: task.exId, amount: 0, unit: task.unit, suit: c.suit === "joker" ? undefined : c.suit, kg: task.kg };
      cur.amount += task.amount; per.set(key, cur);
      if (task.unit === "Wdh.") { sumAmt += task.amount; n++; }
    }
  }
  return { sec: Math.round(sec), cards: cards.length, perEx: [...per.values()], avgPerCard: n ? sumAmt / n : 0, workSec: Math.round(Math.max(0, work)) };
}
/** Gesamt-Faktor so wählen, dass die Zielzeit passt (in 0,25er-Schritten, 0,5 … 4). */
export function fitMult(cfg: DeckConfig): number {
  const target = cfg.minutes * 60;
  let lo = 0.25, hi = 4;
  for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (estimate({ ...cfg, mult: m }).sec > target) hi = m; else lo = m; }
  return Math.max(0.5, Math.min(4, Math.round(((lo + hi) / 2) * 4) / 4));
}
/** Vorschlag: Kartenzahl und Faktor so, dass die Werte „natürlich“ bleiben (Faktor ≈ 1) und die Zeit passt. */
export function proposeDeck(cfg: DeckConfig): Pick<DeckConfig, "count" | "mult"> {
  const max = fullSet(cfg);
  const perCard = estimate({ ...cfg, count: max, mult: 1 }).sec / Math.max(1, max + cfg.jokers);
  let count = Math.round((cfg.minutes * 60) / Math.max(10, perCard)) - cfg.jokers;
  count = Math.max(Math.min(max, 12), Math.min(max, count));
  // Halbe/ganze Stapel bevorzugen, wenn es fast passt
  for (const nice of [max, Math.round(max / 2)]) if (Math.abs(nice - count) <= Math.max(3, max * 0.12)) count = nice;
  const mult = cfg.mode === "wert" ? 1 : fitMult({ ...cfg, count });
  return { count, mult };
}
/** Spielweise „wert“: alle Mengen mit Faktor f skalieren (Sekunden in 5er-Schritten, Wiederholungen ganzzahlig). */
export function scaleRankPlan(plan: Partial<Record<number, RankPlan>>, f: number): Partial<Record<number, RankPlan>> {
  const out: Partial<Record<number, RankPlan>> = {};
  for (const [k, rp] of Object.entries(plan)) {
    if (!rp) continue;
    const ex = gById(rp.exId);
    out[Number(k)] = { ...rp, amount: ex?.unit === "sek" ? Math.max(10, Math.min(120, Math.round((rp.amount * f) / 5) * 5)) : Math.max(2, Math.min(60, Math.round(rp.amount * f))) };
  }
  return out;
}
/** Spielweise „wert“: Mengen so anpassen, dass die gewählten Karten (bzw. der ganze Stapel) etwa in die Zielzeit passen. */
export function fitRankPlan(cfg: DeckConfig, count = fullSet(cfg)): Partial<Record<number, RankPlan>> {
  const plan = cfg.rankPlan ?? {};
  const target = cfg.minutes * 60;
  const at = (f: number) => estimate({ ...cfg, mode: "wert", count, rankPlan: scaleRankPlan(plan, f) }).sec;
  let lo = 0.3, hi = 3;
  if (at(hi) < target) return scaleRankPlan(plan, hi);
  for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (at(m) > target) hi = m; else lo = m; }
  return scaleRankPlan(plan, (lo + hi) / 2);
}
/** Stabile Kennung einer Deck-Konfiguration (für Bestzeiten). */
export const deckSig = (cfg: DeckConfig) => [cfg.suits.join(""), cfg.ranks.join("."), cfg.count, cfg.jokers, cfg.jokerRule, cfg.faceRule, cfg.aceRule, cfg.mult,
  ...(partyOf(cfg) ? [`${partyOf(cfg)!.mode}${partyOf(cfg)!.players.length}`] : []),
  ...(cfg.mode === "wert" ? ["wert", ...cfg.ranks.map((rk) => `${rk}:${cfg.rankPlan?.[rk]?.exId}x${cfg.rankPlan?.[rk]?.amount}`)] : []), ...(cfg.hilo ? ["hilo"] : []),
  ...SUITS.map((s) => `${cfg.plan[s].exId}x${cfg.plan[s].per}`), cfg.special?.exId ?? "", cfg.bonus?.exId ?? ""].join("|");

/** Spiel für den Player: Karten ziehen, mischen, Aufgaben bilden. */
export function deckSpec(cfg: DeckConfig, seed = Math.floor(Math.random() * 1e9)): PlaySpec {
  const cards = shuffleDeck(pickCards(cfg, seed), cfg.fair, seed + 17);
  const party = partyOf(cfg);
  const name = t(party ? PARTY_TITLE[party.players.length] ?? PARTY_TITLE[4] : "Kartenspiel · {n} Karten", { n: cards.length });
  // Abwechselnd: reihum je Karte eine Person; Joker gelten für alle und überspringen niemanden.
  let turn = 0;
  const tasks = cards.map((c) => {
    const task = taskFor(c, cfg);
    if (party?.mode !== "abwechselnd") return task;
    if (c.suit === "joker") return { ...task, who: -1 };
    return { ...task, who: turn++ % party.players.length };
  });
  return { kind: "deck", id: deckSig(cfg), title: name, tasks, capSec: cfg.cap ? cfg.minutes * 60 : undefined,
    goal: cfg.focus === "cardio" ? "hiit" : "fitness", choices: choicesFor(cfg), ...(cfg.hilo ? { hilo: true } : {}), ...(party ? { party: { mode: party.mode, players: party.players.map((p) => ({ ...p })) } } : {}) };
}
/** „Höher oder tiefer?“: Faktor nach dem Tipp (gleich hoch zählt als falsch). */
export const hiloFactor = (prev: Rank | 0, next: Rank | 0, guess: "hoch" | "tief") => (!prev || !next ? 1 : (guess === "hoch" ? next > prev : next < prev) ? 0.5 : 1.5);

/* ───────── Wissenschaftliche Einordnung ───────── */
export interface Science { headline: string; facts: string[]; principles: { title: string; text: string; src?: string }[]; honest: string; rpe: string }
export function deckScience(cfg: DeckConfig, est: DeckEstimate): Science {
  const min = Math.round(est.sec / 60);
  const avg = Math.round(est.avgPerCard * 10) / 10;
  const facts: string[] = [];
  facts.push(t("{c} Karten · etwa {m} Minuten · im Schnitt {a} Wiederholungen pro Karte.", { c: est.cards, m: min, a: avg.toLocaleString(getLang() === "en" ? "en-GB" : "de-DE") }));
  const workShare = est.sec ? Math.round((est.workSec / est.sec) * 100) : 0;
  const party = partyOf(cfg);
  const n = party?.players.length ?? 1;
  if (party?.mode === "abwechselnd") {
    const own = Math.round(workShare / n);
    facts.push(t("Pro Person etwa {c} Karten und {w} % Arbeitszeit – Arbeit zu Pause etwa 1 : {r}.", { c: Math.round(est.cards / n), w: own, r: own ? Math.max(1, Math.round((100 - own) / own)) : n }));
  } else facts.push(t("Reine Arbeitszeit ≈ {w} % – der Rest sind kurze Übergänge, in denen der Puls oben bleibt.", { w: workShare }));
  const hard = cfg.level === 3 ? "8–9" : cfg.level === 2 ? "7–8" : "6–7";
  const principles: Science["principles"] = [
    cfg.mode === "wert"
      ? { title: t("Abwechslung mit System"), text: t("Jeder Kartenwert hat seine eigene Übung mit fester Menge. Leichtere Übungen liegen auf den niedrigen Werten, die härtesten auf Bildern und Ass – Spitzen im Spiel wie Sprints im Intervalltraining, und die Muskelgruppen wechseln ständig."), src: "Klika & Jordan 2013, ACSM Health Fit J 17(3):8–13" }
      : { title: t("Zirkeltraining mit Zufall"), text: t("Vier Farben = vier Bewegungsmuster. Während eine Muskelgruppe arbeitet, erholen sich die anderen – so bleibt die Technik sauber und der Puls trotzdem hoch. Kraft- und Ausdauerreiz in einem."), src: "Klika & Jordan 2013, ACSM Health Fit J 17(3):8–13" },
    { title: t("Wirksam wie Intervalltraining"), text: t("Kurze, intensive Ganzkörper-Belastungen mit dem eigenen Körpergewicht verbessern die Ausdauer ähnlich wie klassisches Ausdauertraining – und zusätzlich die Kraftausdauer, in viel weniger Zeit."), src: "McRae et al. 2012, Appl Physiol Nutr Metab 37:1124–1131" },
    { title: t("Abwechslung hält dich dran"), text: t("Variation bei den Übungen steigert die Motivation, ohne den Trainingseffekt zu schmälern. Das Unvorhersehbare macht aus Pflicht ein Spiel."), src: "Baz-Valle et al. 2019, PLoS One 14:e0226989" },
    { title: t("Pausen nach Gefühl"), text: t("Du deckst die nächste Karte auf, wenn du bereit bist. Ziel-Anstrengung {r} von 10 – kurz vor Schluss sollte noch saubere Technik möglich sein.", { r: hard }) },
  ];
  if (party) {
    principles.push({ title: t("Zusammen hält man länger durch"), text: t("Mit Trainingspartner bleiben Menschen länger dran: In einer randomisierten Studie hielten Teilnehmende Unterarmstütz-Übungen mit einem etwas stärkeren Partner deutlich länger durch als allein – selbst wenn der Partner nur auf dem Bildschirm zu sehen war (Köhler-Effekt)."), src: "Feltz, Kerr & Irwin 2011, J Sport Exerc Psychol 33(4):506–526" });
    if (party.mode === "abwechselnd") principles.push({ title: t("Eingebaute Pause"), text: n === 2 ? t("Während dein Partner seine Karte macht, erholst du dich – Arbeit und Pause wechseln etwa 1 : 1, ein klassisches Intervall-Verhältnis.") : t("Während die anderen ihre Karten machen, erholst du dich. Ab drei Personen wird die Pause lang – für mehr Dichte lieber „Alle gleichzeitig“ spielen.") });
    else principles.push({ title: t("Jede Person auf ihrem Niveau"), text: t("Gleiche Karte, eigener Umfang: Über den Prozentwert macht jede Person so viele Wiederholungen, wie zu ihrem Niveau passt – so bleibt es für alle fordernd.") });
  }
  if (cfg.fair) principles.push({ title: t("Faire Mischung"), text: t("Nie mehr als zwei Karten derselben Farbe hintereinander: Das verhindert, dass ein Muskel so stark ermüdet, dass die Technik leidet.") });
  if (cfg.mode !== "wert" && (cfg.faceRule === "spezial" || cfg.aceRule === "spezial")) principles.push({ title: t("Spezialkarten"), text: t("Bildkarten bzw. Asse lösen eine Spezialübung aus – Spitzen im Spiel, wie Sprints im Intervalltraining.") });
  if (cfg.hilo) principles.push({ title: t("Höher oder tiefer?"), text: t("Vor jeder Karte tippst du, ob sie höher oder tiefer ist. Richtig = halbe Menge, falsch = 1,5-fache Menge. Das kleine Risiko sorgt für Spannung – und weil man meist öfter richtig liegt, bleibt der Umfang im Rahmen.") });
  if (cfg.jokers) principles.push({ title: t("Joker"), text: cfg.jokerRule === "pause" ? t("Joker = 60 s Pause. Planbare Erholung mitten im Zufall.") : cfg.jokerRule === "bonus" ? t("Joker = Bonus-Aufgabe: eine harte Extra-Runde.") : t("Joker = freie Wahl: Du entscheidest, welche Farbe du nochmal spielst.") });
  const vol = est.perEx.filter((x) => x.unit === "Wdh.").map((x) => ({ x, ex: gById(x.exId) })).filter((y) => !!y.ex);
  if (vol.length) {
    const big = vol.sort((a, b) => b.x.amount - a.x.amount)[0];
    const share = party?.mode === "abwechselnd" ? 1 / n : 1;
    const amt = Math.round(big.x.amount * share);
    facts.push(t(party ? "Größter Umfang für dich: {n} {e} – das entspricht etwa {s} Sätzen à 15." : "Größter Umfang: {n} {e} – das entspricht etwa {s} Sätzen à 15.", { n: amt, e: getLang() === "en" ? big.ex!.en : big.ex!.de, s: Math.max(1, Math.round(amt / 15)) }));
  }
  const honest = t("Ehrlich: Das Kartenspiel selbst wurde nie als eigenes Programm untersucht. Die Wirkung kommt aus den bekannten Bausteinen – Umfang, Dichte und Intensität. Deshalb rechnet Kineo beides vorab durch und passt die Wiederholungen an deine Zeit an.");
  const rpe = cfg.mode === "wert" ? t("Zu leicht? Mengen erhöhen oder mehr Karten spielen. Zu schwer? Mengen senken oder nur 2–10 spielen.") : t("Zu leicht? Faktor erhöhen oder Bildkarten aufsteigend zählen. Zu schwer? Faktor senken oder nur 2–10 spielen.");
  const headline = t("Vorschlag: {c} Karten in etwa {m} Minuten", { c: est.cards, m: min });
  return { headline, facts, principles, honest, rpe };
}
