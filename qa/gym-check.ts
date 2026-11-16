// Plausibilitäts-Check der Studio-Generatoren: alle Ziele × Formate × Ausrüstung, Kartenspiel (Zeitschätzung ±30 %, faire Mischung) und Workouts auf Zeit.
// Aufruf: bun qa/gym-check.ts
import { GEQUIP_LABEL, GYM, gById, type GEquip } from "../src/data/gym";
import { generateWorkout, STRENGTH_FORMATS, HIIT_FORMATS, CORE_FORMATS, MOB_FORMATS, HYROX_MODES, estItem, type GymInput, type GGoal } from "../src/lib/gym-gen";
import { defaultDeck, suggestPlan, proposeDeck, estimate, deckSpec, deckScience, shuffleDeck, pickCards, type DeckConfig, SUITS } from "../src/lib/gym-deck";
import { BENCHMARKS, benchTasks, benchMissing, benchTotals, benchSpec } from "../src/lib/gym-bench";
import { scoreboard, sessionFor, totals, type Party } from "../src/lib/gym-play";
import { setLang } from "../src/i18n";

const ALL = Object.keys(GEQUIP_LABEL) as GEquip[];
const BW: GEquip[] = ["koerper" as GEquip].filter((q) => ALL.includes(q));
let errors = 0;
const fail = (m: string) => { errors++; if (errors < 40) console.log("FAIL", m); };
const base = (o: Partial<GymInput>): GymInput => ({ goal: "kraft", focus: "ganz", minutes: 45, intensity: "normal", level: 2, equipment: ALL, exclusions: [], sessions: [], seed: 1, hyroxDiv: "open_m", ...o });
const variants: Record<string, readonly string[]> = { kraft: STRENGTH_FORMATS, aufbau: STRENGTH_FORMATS, fitness: STRENGTH_FORMATS, hiit: HIIT_FORMATS, core: CORE_FORMATS, mobil: MOB_FORMATS, hyrox: HYROX_MODES };
let n = 0;
for (const lang of ["de", "en"] as const) {
  setLang(lang);
  for (const [goal, vs] of Object.entries(variants)) for (const v of [...vs, "auto"]) for (const eq of [ALL, BW, ["kurzhantel", "matte"] as GEquip[], ["schlinge", "band", "matte"] as GEquip[]]) for (const level of [1, 2, 3] as const) for (const minutes of [20, 45]) for (const seed of [1, 7, 42]) {
    try {
      const w = generateWorkout(base({ goal: goal as GGoal, variant: v, equipment: eq, level, minutes, seed }));
      n++;
      if (!w.items.length) fail(`${goal}/${v} lvl${level} eq${eq.length} ${minutes}min: no items`);
      for (const it of w.items) {
        const ids = it.kind === "sets" ? [it.exId] : it.kind === "timed" ? it.exIds : [it.exId];
        for (const id of ids) if (!gById(id)) fail(`${goal}/${v}: unknown ex ${id}`);
        const s = estItem(it); if (!Number.isFinite(s) || s <= 0) fail(`${goal}/${v}: bad est ${s}`);
      }
      const tot = w.items.reduce((a, it) => a + estItem(it), 0) / 60;
      if (eq === ALL && (tot > minutes * 1.6 || tot < minutes * 0.4)) fail(`${goal}/${v} lvl${level} ${minutes}min: est ${tot.toFixed(1)} min`);
      const txt = JSON.stringify(w);
      if (/\{[a-z]{1,4}\}/.test(txt)) fail(`${goal}/${v}: unresolved placeholder in ${txt.match(/.{30}\{[a-z]{1,4}\}.{10}/)?.[0]}`);
    } catch (e) { fail(`${goal}/${v} lvl${level} eq${eq.length}: THROW ${(e as Error).message}`); }
  }
}
console.log("workouts generated:", n);
// Deck
setLang("de");
let d = 0; const devs: number[] = [];
for (const useTools of [false, true]) for (const tools of [["kurzhantel"], ["kettlebell", "schlinge"], ["band", "miniband"], ALL.filter((q) => q !== "koerper")] as GEquip[][]) for (const level of [1, 2, 3] as const) for (const focus of ["ganz", "ober", "unter", "core", "cardio"] as const) for (const minutes of [10, 20, 30, 45, 60]) for (const faceRule of ["zehn", "aufsteigend", "spezial"] as const) for (const jokers of [0, 2] as const) {
  if (!useTools && tools.length > 1) continue;
  try {
    let cfg: DeckConfig = defaultDeck({ useTools, tools, level, focus, minutes, faceRule, jokers, jokerRule: jokers ? (["pause", "bonus", "wahl"] as const)[minutes % 3] : "pause", countAuto: true, auto: true });
    cfg = { ...cfg, plan: suggestPlan(cfg, { exclusions: [], sessions: [], seed: minutes }) };
    for (const s of SUITS) if (!gById(cfg.plan[s].exId)) fail(`deck plan unknown ${cfg.plan[s].exId}`);
    if (faceRule === "spezial" && !cfg.special) { /* special optional? */ }
    cfg = { ...cfg, ...proposeDeck(cfg) };
    const est = estimate(cfg);
    devs.push(est.sec / 60 / minutes);
    if (Math.abs(est.sec / 60 - minutes) / minutes > 0.3) fail(`deck est ${(est.sec / 60).toFixed(1)} vs ${minutes} (lvl${level} ${focus} tools=${useTools} cards=${est.cards} mult=${cfg.mult} face=${faceRule})`);
    const spec = deckSpec(cfg, 123);
    if (spec.tasks.length !== cfg.count + cfg.jokers) fail(`deck tasks ${spec.tasks.length} != ${cfg.count}+${cfg.jokers}`);
    for (const tk of spec.tasks) { if (tk.exId && !gById(tk.exId)) fail(`deck task ex ${tk.exId}`); if (tk.amount !== undefined && (!Number.isFinite(tk.amount) || tk.amount < 0)) fail(`deck amount ${tk.amount}`); }
    const sci = deckScience(cfg, est);
    if (/\{[a-z]{1,2}\}/.test(JSON.stringify(sci))) fail("deck science placeholder");
    d++;
  } catch (e) { fail(`deck THROW lvl${level} ${focus} ${minutes} tools=${useTools}: ${(e as Error).message}\n${(e as Error).stack?.split("\n").slice(0, 3).join("\n")}`); }
}
devs.sort((a, b) => a - b);
console.log("decks:", d, "est/target ratio min/median/max:", devs[0]?.toFixed(2), devs[devs.length >> 1]?.toFixed(2), devs[devs.length - 1]?.toFixed(2));
// fairness
{
  const cfg = defaultDeck();
  let maxRun = 0;
  for (let seed = 1; seed < 300; seed++) {
    const cards = shuffleDeck(pickCards(cfg, seed), true, seed);
    let run = 1; for (let i = 1; i < cards.length; i++) { run = cards[i].suit === cards[i - 1].suit ? run + 1 : 1; maxRun = Math.max(maxRun, run); }
    if (cards.length !== 52) fail("shuffle lost cards");
    if (new Set(cards.map((c) => c.id)).size !== cards.length) fail("shuffle duplicates");
  }
  console.log("fair shuffle max run:", maxRun);
  const sub = pickCards({ ...cfg, count: 20 }, 5); const bySuit: Record<string, number> = {}; for (const c of sub) bySuit[c.suit] = (bySuit[c.suit] ?? 0) + 1; console.log("subset 20 by suit:", bySuit);
}

// Mitspielen: Zeitschätzung, faire Reihenfolge, Anteile je Person
{
  let pc = 0; const pdev: number[] = [];
  const parties: Party[] = [
    { mode: "abwechselnd", players: [{ name: "", f: 1 }, { name: "Lisa", f: 0.75 }] },
    { mode: "abwechselnd", players: [{ name: "", f: 1 }, { name: "A", f: 1 }, { name: "B", f: 1.25 }] },
    { mode: "abwechselnd", players: [{ name: "", f: 1 }, { name: "A", f: 0.5 }, { name: "B", f: 1 }, { name: "C", f: 1.5 }] },
    { mode: "gemeinsam", players: [{ name: "", f: 1 }, { name: "Max", f: 1.5 }] },
    { mode: "gemeinsam", players: [{ name: "", f: 1 }, { name: "A", f: 0.5 }, { name: "B", f: 0.75 }, { name: "C", f: 1 }] },
  ];
  for (const party of parties) for (const minutes of [15, 30, 45]) for (const jokers of [0, 2] as const) for (const jokerRule of ["pause", "bonus", "wahl"] as const) for (const level of [1, 2, 3] as const) {
    try {
      let cfg: DeckConfig = defaultDeck({ minutes, jokers, jokerRule, level, party, countAuto: true, auto: true });
      cfg = { ...cfg, plan: suggestPlan(cfg, { exclusions: [], sessions: [], seed: minutes }) };
      cfg = { ...cfg, ...proposeDeck(cfg) };
      const est = estimate(cfg);
      pdev.push(est.sec / 60 / minutes);
      if (Math.abs(est.sec / 60 - minutes) / minutes > 0.3) fail(`party est ${(est.sec / 60).toFixed(1)} vs ${minutes} (${party.mode}${party.players.length} cards=${est.cards} mult=${cfg.mult})`);
      const spec = deckSpec(cfg, 99);
      if (!spec.party || !spec.title.includes(String(spec.tasks.length))) fail("party spec meta");
      if (party.mode === "abwechselnd") {
        const per = party.players.map((_, i) => spec.tasks.filter((x) => x.who === i).length);
        if (Math.max(...per) - Math.min(...per) > 1) fail(`turns unbalanced ${per}`);
        if (spec.tasks.some((x) => x.card?.suit === "joker" && x.who !== -1)) fail("joker not for all");
      } else if (spec.tasks.some((x) => x.who !== undefined)) fail("gemeinsam has who");
      const done: Record<number, number> = {}; spec.tasks.forEach((x, k) => { if (k % 3 !== 2) done[k] = x.amount; });
      const board = scoreboard(spec, done);
      board.forEach((b) => { const reps = totals(spec, done, undefined, b.i).filter((x) => x.unit === "Wdh.").reduce((a, x) => a + x.amount, 0); if (reps !== b.reps) fail(`board reps ${b.reps} != totals ${reps}`); });
      const own = sessionFor(spec, 600, done, undefined, 7, 100).items.reduce((a, it) => a + it.sets.reduce((q, st) => q + (st.reps ?? 0), 0), 0);
      if (party.mode === "abwechselnd" && own > board[0].reps * 1.2 + 20) fail(`session logs more than own share ${own} > ${board[0].reps}`);
      pc++;
    } catch (e) { fail(`party THROW ${party.mode}${party.players.length}: ${(e as Error).message}`); }
  }
  pdev.sort((a, b) => a - b);
  console.log("party decks:", pc, "est/target min/median/max:", pdev[0]?.toFixed(2), pdev[pdev.length >> 1]?.toFixed(2), pdev[pdev.length - 1]?.toFixed(2));
}
// Bench
let b = 0;
for (const eq of [ALL, BW, ["kurzhantel"] as GEquip[]]) for (const bm of BENCHMARKS) for (const scale of [50, 75, 100]) {
  try {
    const ctx = { equipment: eq, exclusions: [], skip: [] };
    const tasks = benchTasks(bm, scale, ctx); const miss = benchMissing(bm, ctx); const tot = benchTotals(bm, scale, ctx); benchSpec(bm, scale, ctx);
    if (!tasks.length && !miss.length) fail(`bench ${bm.id} empty without missing`);
    for (const tk of tasks) { if (tk.exId && !gById(tk.exId)) fail(`bench ex ${tk.exId}`); if (!(tk.amount! > 0)) fail(`bench amount ${bm.id} ${tk.amount}`); }
    if (eq === ALL && miss.length) fail(`bench ${bm.id} missing with ALL equipment: ${miss}`);
    void tot; b++;
  } catch (e) { fail(`bench ${bm.id}: THROW ${(e as Error).message}`); }
}
console.log("bench combos:", b, "| GYM size", GYM.length, "| errors:", errors);
if (errors) process.exit(1);
