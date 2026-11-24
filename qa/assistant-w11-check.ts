// Welle 11: „Frag Kineo“ 2.0 – neue Anliegen (Befinden eintragen/abfragen, Programm-Wirkung, Quiz, Augen-Pause),
// Vorschläge beim Tippen und alle Sätze des geführten Wegs werden sicher verstanden (Deutsch und Englisch).
// Aufruf: bun qa/assistant-w11-check.ts
const mem = new Map<string, string>();
const G = globalThis as unknown as Record<string, unknown>;
G.localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, String(v)), removeItem: (k: string) => void mem.delete(k) };
G.window = { dispatchEvent: () => true, addEventListener: () => {} };
const { BRAIN_START, think } = await import("../src/lib/assistant-brain");
const { GYM_DEFAULT } = await import("../src/lib/gym-store");
const { setLang, t } = await import("../src/i18n");
const { SUGGEST_BUERO, SUGGEST_STUDIO } = await import("../src/lib/assistant-suggest");
type Ctx = import("../src/lib/assistant").AssistantContext;

const base = (mode: "buero" | "studio"): Ctx => ({ mode, seed: 7, now: new Date(2026, 10, 24, 10, 15), profile: { posMode: "gemischt", equipment: ["tisch", "wand"], chairStable: false, experience: 1, exclusions: [], floorOk: false }, blocked: [], intensity: 1, regionCap: {}, weeklyGoal: 10, history: [], gym: { ...GYM_DEFAULT, sessions: [] } });
let n = 0, fails = 0;
const ok = (c: boolean, m: string) => { n++; if (!c) { fails++; console.log("FEHLER:", m); } };
const panel = (r: ReturnType<typeof think>["reply"]) => [r.auto, ...(r.actions ?? [])].filter(Boolean).map((a) => (a!.payload as { panel?: string })?.panel).filter(Boolean);

/* 1) Neue Anliegen – Deutsch und Englisch */
const CASES: [string, string, boolean?][] = [
  ["Befinden eintragen", "checkin"], ["Mach den Check-in", "checkin"], ["Trag mein Befinden ein", "checkin"], ["Wochencheck", "checkin"],
  ["Wie geht es mir?", "checkin"], ["Wie gehts mir", "checkin"], ["Mein Befinden", "checkin"], ["Zeig meinen Befindensverlauf", "checkin"],
  ["Wirkt mein Programm?", "progeffect"], ["Was hat das Programm gebracht?", "progeffect"], ["Hilft mir das Programm?", "progeffect"], ["Vorher nachher", "progeffect"],
  ["Quiz", "quiz"], ["Starte das Quiz", "quiz"], ["Stimmt das?", "quiz"], ["Teste mein Wissen", "quiz"], ["Frag mich ab", "quiz"],
  ["Meine Augen sind müde", "eyes"], ["Augenpause", "eyes"], ["Plane 3 Minuten für die Augen", "eyes"], ["Augenpause 2 Minuten diskret", "eyes"], ["Trockene Augen", "eyes"],
  ["Log my wellbeing", "checkin", true], ["How am I doing?", "checkin", true], ["Is my program working?", "progeffect", true], ["Start the quiz", "quiz", true], ["Test my knowledge", "quiz", true],
  ["My eyes are tired", "eyes", true], ["Eye break 2 minutes", "eyes", true],
];
const kindOf = (r: ReturnType<typeof think>["reply"]) => (r.kind === "plan" && r.details?.type === "plan" && /Augen|Eye/.test(r.details.title) ? "eyes" : r.kind);
for (const [q, want, en] of CASES) {
  setLang(en ? "en" : "de");
  const { reply } = think(q, BRAIN_START, base("buero"));
  ok(kindOf(reply) === want, `„${q}“ → ${want} (bekam ${reply.kind}: ${reply.text.slice(0, 60)})`);
  if (want === "quiz") ok(panel(reply).includes("quiz"), `„${q}“ öffnet das Quiz`);
  if (want === "checkin" && /eintragen|check-in|wochencheck|log my|trag/i.test(q)) ok(panel(reply).includes("befinden"), `„${q}“ öffnet den Eintrag`);
  if (want === "eyes") ok(!!reply.actions?.some((a) => a.run === "startPlan"), `„${q}“ hat einen Start-Knopf`);
}
/* 2) Abgrenzung: bisherige Anliegen bleiben, wie sie waren */
setLang("de");
for (const [q, want] of [["Wie geht es dir?", "smalltalk"], ["Ich fühle mich müde", "mood"], ["Welches Programm hilft gegen Stress?", "knowledge"], ["Was hilft bei müden Augen?", "knowledge"], ["Welche Programme gibt es?", "knowledge"], ["Wie war meine Woche?", "review"], ["Plane 5 Minuten Nacken", "plan"]] as const) {
  const { reply } = think(q, BRAIN_START, base("buero"));
  ok(reply.kind === want || (want === "review" && reply.kind === "stats"), `Abgrenzung „${q}“ → ${want} (bekam ${reply.kind})`);
}
ok(think("Plane 3 Minuten Hände diskret", BRAIN_START, base("buero")).reply.details?.type === "plan" && /Handgelenke/.test((think("Plane 3 Minuten Hände diskret", BRAIN_START, base("buero")).reply.details as { title: string }).title), "„Hände“ plant für die Handgelenke");

/* 3) Mit Daten: Befinden und Programm-Wirkung */
mem.set("kineo:befinden", JSON.stringify([
  { at: "2026-10-27T09:00:00.000Z", v: { nacken: 2, ruecken: 3, haende: 3, augen: 2, energie: 3 } },
  { at: "2026-11-18T09:00:00.000Z", v: { nacken: 4, ruecken: 4, haende: 4, augen: 3, energie: 4 } },
]));
const withProg: Ctx = { ...base("buero"), activeProgram: { id: "nacken-kraft", start: "2026-10-27T08:00:00.000Z", sessions: [] } };
let r = think("Wirkt mein Programm?", BRAIN_START, withProg).reply;
ok(r.source === "daten" && /Nacken/.test(r.text) && /\+2/.test(r.text) && (r.answer?.bullets.length ?? 0) === 5, `Programm-Wirkung aus den Daten: ${r.text}`);
ok(/kein Messwert/.test(r.answer?.note ?? ""), "Programm-Wirkung ordnet ehrlich ein");
r = think("Wie geht es mir?", BRAIN_START, withProg).reply;
ok(r.source === "daten" && /18\.11\./.test(r.text) && /Augen/.test(r.text), `Befinden aus den Daten: ${r.text}`);
ok(r.actions?.some((a) => (a.payload as { panel?: string })?.panel === "befinden") ?? false, "fehlender Wochen-Eintrag → Knopf „Befinden eintragen“");
r = think("Wirkt mein Programm?", BRAIN_START, { ...base("buero"), programRuns: [{ id: "ruecken-mobil", start: "2026-10-27T08:00:00.000Z", end: "2026-11-20T08:00:00.000Z", sessions: [] }] }).reply;
ok(panel(r).includes("programmstory"), "abgeschlossenes Programm → Knopf zur Story");
mem.delete("kineo:befinden");

/* 4) Vorschläge beim Tippen werden verstanden */
let sug = 0;
for (const [list, mode] of [[SUGGEST_BUERO, "buero"], [SUGGEST_STUDIO, "studio"]] as const) for (const l of ["de", "en"] as const) {
  setLang(l);
  for (const s of list) {
    const q = t(s); const { reply } = think(q, BRAIN_START, base(mode)); sug++;
    ok(reply.kind !== "unknown" && reply.kind !== "clarify" && reply.confidence >= 0.5, `Vorschlag (${l}, ${mode}) „${q}“ → ${reply.kind} ${reply.confidence.toFixed(2)}`);
  }
}

/* 5) Geführter Weg: jede Kombination ergibt einen passenden Plan */
const composeB = (m: number, need: string, disc: boolean) => {
  const d = disc ? ` ${t("diskret")}` : "";
  if (need === "augen") return t("Augenpause {m} Minuten", { m }) + d;
  if (need === "energie") return t("Ich bin müde, {m} Minuten", { m }) + d;
  if (need === "ruhe") return t("Ich bin gestresst, {m} Minuten", { m }) + d;
  return t("Plane {n} Minuten {f}", { n: m, f: need === "nacken" ? t("Nacken") : need === "ruecken" ? t("Rücken") : t("Handgelenke") }) + d;
};
let guided = 0;
for (const l of ["de", "en"] as const) {
  setLang(l);
  for (const m of [2, 3, 5, 10]) for (const need of ["nacken", "ruecken", "haende", "augen", "energie", "ruhe"]) for (const disc of [true, false]) {
    const q = composeB(m, need, disc); const { reply } = think(q, BRAIN_START, base("buero")); guided++;
    const d = reply.details?.type === "plan" ? reply.details : undefined;
    ok(!!d && d.area === "buero" && reply.actions?.[0]?.run === "startPlan", `Geführt (${l}) „${q}“ → Büro-Plan (bekam ${reply.kind})`);
    if (d) ok(Math.abs(d.totalSecs / 60 - m) <= Math.max(1.6, m * 0.35), `Geführt (${l}) „${q}“: Dauer ${Math.round(d.totalSecs / 6) / 10} statt ${m} Min`);
    if (d && need === "nacken") ok(/Nacken|Neck/.test(d.title), `„${q}“ zielt auf den Nacken`);
    if (d && need === "haende") ok(/Handgelenk|Wrist/.test(d.title), `„${q}“ zielt auf die Handgelenke`);
  }
  for (const m of [30, 45, 60]) for (const goal of ["Kraft", "Muskelaufbau", "Ausdauer", "Mobility"]) for (const feel of ["", ` ${t("hart")}`, ` ${t("locker")}`]) {
    const q = t("Plane ein Studio-Workout: {m} Minuten {goal}", { m, goal: t(goal) }) + feel;
    const { reply } = think(q, BRAIN_START, base("studio")); guided++;
    const d = reply.details?.type === "plan" ? reply.details : undefined;
    ok(!!d && d.area === "studio", `Geführt (${l}) „${q}“ → Studio-Plan (bekam ${reply.kind})`);
    const want = goal === "Kraft" ? /Kraft|Strength/ : goal === "Muskelaufbau" ? /Muskelaufbau|Hypertrophy/ : goal === "Ausdauer" ? /HIIT|Ausdauer|Endurance|Hyrox/ : /Mobility/;
    if (d) ok(want.test(d.title), `„${q}“ → Ziel passt (${d.title})`);
  }
}
setLang("de");
console.log(`Frag Kineo – Welle 11: ${n - fails}/${n} Prüfungen ok · ${CASES.length} neue Anliegen, ${sug} Vorschläge, ${guided} Sätze des geführten Wegs`);
if (fails) process.exit(1);
