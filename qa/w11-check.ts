// Welle 11 „Spürbarer Fortschritt“ – Daten und Logik: Befinden (Speichern je Woche, Vorher/Nachher, Abgleich zwischen Geräten),
// Quiz „Stimmt das?“ (jede Aussage gehört zu einem Wissenshappen, ausgewogene Runden) und Wirkung der Studio-Übungen.
// Aufruf: bun qa/w11-check.ts
const mk = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), clear: () => m.clear(), m }; };
const A = mk(), B = mk();
const G = globalThis as unknown as Record<string, unknown>;
let events = 0;
G.window = { dispatchEvent: () => { events++; return true; }, addEventListener: () => {} };
G.document = { documentElement: { setAttribute() {}, removeAttribute() {}, style: { setProperty() {} }, classList: { toggle() {}, contains: () => false } } };
let cur = A; G.localStorage = new Proxy({}, { get: (_t, k) => (cur as unknown as Record<string | symbol, unknown>)[k] });
const { DIMS, isDue, loadCheckins, pairFor, saveCheckin, thisWeek, topGain, weakest, delta, PROGRAM_DIMS, DIM_PROGRAM } = await import("../src/data/checkin");
const { QUIZ, pickRound, recordAnswer, loadQuiz, biteOf } = await import("../src/data/quiz");
const { BITES } = await import("../src/data/knowledge");
const { GYM } = await import("../src/data/gym");
const { GCTX_ORDER, gymEffect, gymEffectText } = await import("../src/data/gym-effects");
const { PROGRAMS } = await import("../src/data/programs");
const { mergeShared } = await import("../src/lib/onedrive-sync");
const { setLang } = await import("../src/i18n");

let n = 0, fails = 0;
const ok = (c: boolean, m: string) => { n++; if (!c) { fails++; console.log("FEHLER:", m); } };
const V = (a: number, b: number, c: number, d: number, e: number) => ({ nacken: a, ruecken: b, haende: c, augen: d, energie: e });

/* ── Befinden ── */
const mon = new Date(2026, 10, 23, 9), wed = new Date(2026, 10, 25, 17), nextMon = new Date(2026, 10, 30, 9);
ok(isDue([], mon), "ohne Eintrag ist die Woche offen");
saveCheckin(V(2, 3, 3, 2, 3), { now: mon, prog: "nacken-kraft" });
saveCheckin(V(3, 3, 4, 2, 3), { now: wed });
let list = loadCheckins();
ok(list.length === 1 && list[0].v.nacken === 3, "zweiter Eintrag derselben Woche ersetzt den ersten");
ok(!isDue(list, wed) && isDue(list, nextMon), "Woche erledigt, nächste Woche wieder offen");
ok(thisWeek(list, wed)?.v.haende === 4, "Eintrag dieser Woche gefunden");
saveCheckin(V(4, 4, 4, 3, 4), { now: nextMon });
list = loadCheckins();
ok(list.length === 2 && list[0].at < list[1].at, "Einträge sortiert");
const start = new Date(2026, 10, 24, 8).toISOString();
const pr = pairFor(list, start, undefined, Date.parse("2026-12-01T12:00:00Z"));
ok(pr.before?.v.nacken === 3 && pr.after?.v.nacken === 4, "Vorher nahe am Start, Nachher ab Woche 2");
ok(!pairFor(list, new Date(2026, 9, 1).toISOString(), new Date(2026, 9, 30).toISOString()).before, "kein Ausgangswert außerhalb des Fensters");
ok(topGain(V(2, 3, 3, 2, 3), V(4, 3, 3, 3, 3))?.dim === "nacken", "größte Verbesserung erkannt");
ok(topGain(V(3, 3, 3, 3, 3), V(3, 2, 3, 3, 3)) === null, "keine Verbesserung → null");
ok(topGain(V(2, 2, 3, 3, 3), V(3, 3, 3, 3, 3), ["ruecken"])?.dim === "ruecken", "bei Gleichstand gewinnt der Programm-Fokus");
ok(weakest(V(4, 2, 5, 2, 3)) === "ruecken", "schwächster Bereich (feste Reihenfolge bei Gleichstand)");
ok(DIMS.every((d) => delta(V(1, 1, 1, 1, 1), V(2, 2, 2, 2, 2))[d] === 1), "Differenz je Bereich");
ok(Object.keys(PROGRAM_DIMS).every((id) => PROGRAMS.some((p) => p.id === id)) && PROGRAMS.every((p) => PROGRAM_DIMS[p.id]?.length), "jedes Programm hat Fokus-Bereiche");
ok(Object.values(DIM_PROGRAM).every((id) => PROGRAMS.some((p) => p.id === id)), "jeder Bereich verweist auf ein Programm");
A.setItem("kineo:befinden", JSON.stringify([{ at: "kaputt", v: {} }, { at: "2026-11-02T08:00:00Z", v: V(9, 1, 1, 1, 1) }, { at: "2026-11-03T08:00:00Z", v: V(1, 2, 3, 4, 5) }]));
ok(loadCheckins().length === 1, "ungültige Einträge werden verworfen");
/* Abgleich zwischen Geräten: Einträge beider Geräte vereinigt, je Woche gewinnt der neuere */
A.clear(); B.clear();
cur = A; saveCheckin(V(2, 2, 2, 2, 2), { now: new Date(2026, 10, 2, 9) }); saveCheckin(V(3, 3, 3, 3, 3), { now: new Date(2026, 10, 9, 9) });
let doc = mergeShared(undefined).out;
cur = B; saveCheckin(V(4, 4, 4, 4, 4), { now: new Date(2026, 10, 10, 18) }); saveCheckin(V(5, 5, 5, 5, 5), { now: new Date(2026, 10, 16, 9) });
doc = mergeShared(doc).out;
const bl = loadCheckins();
ok(bl.length === 3 && bl[1].v.nacken === 4 && bl[2].v.nacken === 5, "B: drei Wochen, neuerer Eintrag der doppelten Woche gewinnt");
cur = A; mergeShared(doc);
ok(loadCheckins().length === 3 && loadCheckins()[1].v.nacken === 4, "A bekommt die Einträge von B");
ok(events > 0, "Ereignis für die Oberfläche ausgelöst");

/* ── Quiz ── */
const ids = new Set(QUIZ.map((q) => q.id));
ok(ids.size === QUIZ.length, "Quiz-IDs eindeutig");
ok(QUIZ.every((q) => !!biteOf(q)), "jede Aussage gehört zu einem Wissenshappen");
ok(new Set(QUIZ.map((q) => q.bite)).size === QUIZ.length, "jeder Happen höchstens einmal im Quiz");
const tr = QUIZ.filter((q) => q.truth).length;
ok(tr >= 10 && QUIZ.length - tr >= 10, `ausgewogen: ${tr} stimmen, ${QUIZ.length - tr} stimmen nicht`);
ok(QUIZ.length >= 25 && QUIZ.length <= BITES.length, `Umfang ${QUIZ.length}`);
ok(QUIZ.every((q) => q.claim.length <= 125 && /[.!?]$/.test(q.claim)), "Aussagen kurz und als Satz");
cur = A; A.clear();
for (let k = 0; k < 40; k++) {
  const r = pickRound(5, `s${k}`);
  ok(r.length === 5 && new Set(r.map((q) => q.id)).size === 5, "Runde: fünf verschiedene Aussagen");
  ok(r.some((q) => q.truth) && r.some((q) => !q.truth), `Runde ${k}: beide Antworten kommen vor`);
}
for (const q of QUIZ.slice(0, 20)) recordAnswer(q.id, true);
const fresh = pickRound(5, "x");
ok(fresh.every((q) => !loadQuiz().ans[q.id]), "neue Runde bevorzugt noch nicht beantwortete Aussagen");

/* ── Studio-Wirkung ── */
const counts: Record<string, number> = {};
for (const g of GYM) {
  const e = gymEffect(g);
  ok(!!e.label && e.text.length > 30 && e.good.length >= 1 && e.good.length <= 3, `${g.id}: Wirkung vollständig`);
  for (const c of e.good) counts[c] = (counts[c] ?? 0) + 1;
  for (const l of ["de", "en"] as const) { setLang(l); const txt = gymEffectText(e); ok(!txt.includes("{") && txt.length > 30, `${g.id} (${l}): Text ohne Platzhalter`); }
  setLang("de");
  if (g.pattern === "mobil") ok(/Hüfte|Wirbelsäule|Schultern|Beine|Gelenke/.test(gymEffectText(e)), `${g.id}: Mobility nennt die Region`);
}
for (const c of GCTX_ORDER) ok((counts[c] ?? 0) >= 8, `„Gut bei“ ${c}: ${counts[c] ?? 0} Übungen`);
ok(!GYM.some((g) => /verspricht|garantiert|heilt|beseitigt/i.test(gymEffect(g).text)), "keine Heilsversprechen");

console.log(`Welle 11 (Daten): ${n - fails}/${n} Prüfungen ok · Befinden, Quiz (${QUIZ.length} Aussagen), Studio-Wirkung (${GYM.length} Übungen) · „Gut bei“: ${GCTX_ORDER.map((c) => `${c} ${counts[c] ?? 0}`).join(", ")}`);
if (fails) process.exit(1);
