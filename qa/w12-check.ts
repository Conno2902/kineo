// Welle 12 – Übungsablauf (Seiten, Wiederholungen, Phasen) und integriertes Feedback.
// Aufruf: bun qa/w12-check.ts
const mem = new Map<string, string>();
const G = globalThis as unknown as Record<string, unknown>;
G.localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, String(v)), removeItem: (k: string) => void mem.delete(k) };
G.window = { dispatchEvent: () => true, addEventListener: () => {}, innerWidth: 390, innerHeight: 844 };
const { EXERCISES } = await import("../src/data/movelet");
const { FLOW, flowOf, planFlow, flowState, repSecs, tempoText, ONE_SIDED_HINT } = await import("../src/data/exercise-flow");
const { addFeedback, readFeedback, toCsv, fromCsv, mergeFeedback, guessCategory, setFeedbackContext, CSV_HEAD, decodeText, FB_CATEGORIES } = await import("../src/lib/feedback");
const { BRAIN_START, think } = await import("../src/lib/assistant-brain");
const { GYM_DEFAULT } = await import("../src/lib/gym-store");
const { setLang } = await import("../src/i18n");
type Ctx = import("../src/lib/assistant").AssistantContext;

let n = 0, fails = 0;
const ok = (c: boolean, m: string) => { n++; if (!c) { fails++; console.log("FEHLER:", m); } };

/* 1) Ablauf für jede Büro-Übung – bei Standarddauer und bei kürzerer/längerer Dauer (Player passt Zeiten an) */
for (const ex of EXERCISES) {
  ok(!!FLOW[ex.id], `${ex.id}: Ablauf hinterlegt`);
  const f = flowOf(ex);
  const oneSided = !!ex.bilateral || ONE_SIDED_HINT.test(ex.steps.join(" "));
  ok(!oneSided || f.side !== "beide", `${ex.id}: einseitig mit Seitenangabe`);
  for (const secs of [Math.round(ex.secs * 0.7), ex.secs, Math.round(ex.secs * 1.4)]) {
    const p = planFlow(ex, secs);
    ok(p.windows.length === (f.side === "nacheinander" ? 2 : 1), `${ex.id}: Seitenfenster`);
    if (f.side === "nacheinander") {
      ok(p.windows[0].side === "links" && p.windows[1].side === "rechts", `${ex.id}: erst links, dann rechts`);
      ok(Math.abs(p.switchAt! - secs / 2) < 0.01, `${ex.id}: Wechsel zur Hälfte`);
      const before = flowState(p, secs / 2 - 3), after = flowState(p, secs / 2 + 0.5);
      ok(before.toSwitch != null && Math.abs(before.toSwitch - 3) < 0.01 && before.side === "links", `${ex.id}: Vorwarnung 3 s vor dem Wechsel`);
      ok(after.side === "rechts" && after.window === 1 && after.toSwitch == null, `${ex.id}: nach dem Wechsel rechts`);
    }
    if (f.kind === "reps") {
      ok(p.reps >= 1 && p.rep > 0, `${ex.id}: Wiederholungen > 0 (${secs} s)`);
      ok(p.scale >= 1 && p.scale <= 1.3, `${ex.id}: Tempo höchstens 30 % gestreckt`);
      const win = p.windows[0].to - p.windows[0].from;
      ok(p.reps * p.rep <= win + 1e-6, `${ex.id}: Wiederholungen passen in die Zeit (${secs} s)`);
      if (f.side === "wechsel") {
        ok(p.reps % 2 === 0 || p.reps === 1, `${ex.id}: gerade Zahl im Wechsel`);
        const a = flowState(p, 0.1), b = flowState(p, p.rep + 0.1);
        ok(a.side === "links" && b.side === "rechts", `${ex.id}: Seiten im Wechsel je Wiederholung`);
      }
      // Zähler steigt im Takt, Abschnitte laufen durch
      let last = 0, mono = true;
      for (let t = 0; t < win; t += 0.25) { const st = flowState(p, t); if (st.rep < last) mono = false; last = st.rep; }
      ok(mono && last === p.reps, `${ex.id}: Zähler 1 … ${p.reps} steigt gleichmäßig (${last})`);
      const segs = f.rep!.length;
      const seen = new Set<number>(); for (let t = 0; t < p.rep; t += p.rep / 40) seen.add(flowState(p, t).seg);
      ok(seen.size === segs, `${ex.id}: alle ${segs} Abschnitte einer Wiederholung erscheinen`);
      // selbst weitertippen
      const st0 = flowState(p, 0.2), st1 = flowState(p, 0.2, 1);
      ok(st1.rep === Math.min(p.reps, st0.rep + 1), `${ex.id}: Antippen zählt eine weiter`);
      ok(flowState(p, 0.2, p.reps + 3).done, `${ex.id}: Zählen über das Ziel → fertig`);
      ok(tempoText(f).length > 0 && tempoText(f, "en").length > 0, `${ex.id}: Tempo als Text`);
    }
    if (f.phases) {
      const seenP = new Set<number>();
      const span = f.kind === "reps" ? p.rep : p.windows[0].to - p.windows[0].from;
      for (let t = 0; t < span; t += span / 60) seenP.add(flowState(p, t).phase);
      ok(seenP.size === f.phases.length, `${ex.id}: alle ${f.phases.length} Phasen erscheinen im Takt`);
      ok(f.phases.every((ph) => ph.de.length > 3 && ph.en.length > 3), `${ex.id}: Phasen mit Kurztext DE/EN`);
    }
  }
}
// Phasen innerhalb einer Wiederholung passen zu den Takt-Abschnitten (Grenzen höchstens 8 % auseinander)
for (const ex of EXERCISES) {
  const f = flowOf(ex);
  if (f.kind !== "reps" || !f.phases || !f.rep) continue;
  const tot = repSecs(f); let acc = 0; const segB = f.rep.map((x) => (acc += x.s) / tot);
  let pa = 0; const phB = f.phases.map((x) => (pa += x.share));
  const worst = Math.max(...phB.slice(0, -1).map((b) => Math.min(...segB.map((x) => Math.abs(x - b)))));
  ok(worst <= 0.08, `${ex.id}: Phasengrenzen passen zum Takt (Abweichung ${worst.toFixed(2)})`);
}
// Sekunden je Wiederholung plausibel (Grenzen wie qa/visual-check.ts) – Stichproben aus der Trainingslehre
const rs = (id: string) => repSecs(flowOf(EXERCISES.find((e) => e.id === id)!));
ok(rs("EX-004") === 5, "Halbe Kniebeuge: 2 s runter · 1 s halten · 2 s hoch");
ok(rs("EX-123") === 7, "Tempo-Kniebeuge 3-1-3 = 7 s");
ok(rs("EX-064") === 16, "Box-Atmung 4-4-4-4 = 16 s");
ok(rs("EX-042") === 10, "Atmen 4 s ein, 6 s aus");
ok(planFlow(EXERCISES.find((e) => e.id === "EX-090")!, 45).reps >= 14 && planFlow(EXERCISES.find((e) => e.id === "EX-090")!, 45).reps <= 17, "Kniebeugen zügig: etwa 15 Wiederholungen wie im Text");
const ex110 = EXERCISES.find((e) => e.id === "EX-110")!;
ok(flowOf(ex110).phases?.length === 4, "Burpee in 4 Phasen");
const p110 = planFlow(ex110, 45);
ok(flowState(p110, p110.rep * 0.6).phase === 2, "Burpee: Phase 3 bei 60 % einer Wiederholung");

/* 2) Feedback: speichern mit Kontext, Tabelle hin und zurück, Status aus der Tabelle */
setFeedbackContext({ screen: "Pause", exId: "EX-010", exName: "Nacken-Seitneige-Dehnung", phase: "halten", side: "links", rep: "2 von 4", time: "0:08 von 0:25" }, true);
const e1 = addFeedback({ cat: "seite", detail: "Welche Seite zuerst?", text: 'Wechsel kam "zu früh"; sonst gut', lang: "de" }, new Date("2026-11-24T10:00:00Z"));
const e2 = addFeedback({ cat: "idee", text: "Mehr Übungen für die Augen", context: { screen: "Frag Kineo", exId: undefined, exName: undefined, phase: undefined, side: undefined, rep: undefined, time: undefined } }, new Date("2026-11-24T11:00:00Z"));
ok(readFeedback().length === 2, "zwei Einträge lokal");
ok(e1.exId === "EX-010" && e1.side === "links" && e1.rep === "2 von 4" && /\d+\.\d+\.\d+/.test(e1.stand) && e1.device.length > 3 && e1.status === "neu" && !e1.synced, "Kontext automatisch (Übung, Seite, Wiederholung, Stand, Gerät)");
ok(e2.screen === "Frag Kineo" && !e2.exId, "Kontext aus Frag Kineo ohne Übung");
const csv = toCsv(readFeedback());
ok(csv.startsWith("\uFEFF" + CSV_HEAD.join(";")), "Tabelle mit Kopfzeile (Excel, Semikolon)");
const back = fromCsv(csv);
ok(back.length === 2 && back[0].text === e1.text && back[0].cat === "seite" && back[0].detail === "Welche Seite zuerst?" && back[0].side === "links" && back[0].phase === "halten", "Tabelle verlustfrei zurückgelesen (auch Anführungszeichen und Semikolon)");
ok(decodeText(btoa(unescape(encodeURIComponent(csv.slice(1))))).startsWith("ID;"), "Dateiinhalt base64 wird gelesen");
// Verbesserungsrunde setzt Status in der Tabelle → App übernimmt; neue lokale Einträge kommen dazu
const edited = csv.replace(/;neu;\r\n/, ";umgesetzt;Welle 12\r\n");
const remote = fromCsv(edited);
ok(remote[0].status === "umgesetzt" && remote[0].doneIn === "Welle 12", "Status und „Umgesetzt in“ aus der Tabelle");
const e3 = addFeedback({ cat: "bild", detail: "Sitzen/Stehen falsch" });
const merged = mergeFeedback(readFeedback(), remote);
ok(merged.local.find((x) => x.id === e1.id)?.status === "umgesetzt", "lokaler Eintrag zeigt Status aus der Tabelle");
ok(merged.table.length === 3 && merged.table.some((x) => x.id === e3.id), "neuer lokaler Eintrag kommt in die Tabelle");
ok(merged.local.every((x) => x.synced), "nach Abgleich alles übertragen");
ok(merged.table.find((x) => x.id === e1.id)?.status === "umgesetzt", "Tabelle behält gepflegten Status");
// Excel-Bearbeitung: Spalten umsortiert, deutscher Status
const swapped = "Status;ID;Datum;Kategorie;Text\r\numgesetzt;fb-x;2026-11-20 09:00;Bild passt nicht;kurz\r\n";
ok(fromCsv(swapped)[0].status === "umgesetzt" && fromCsv(swapped)[0].cat === "bild" && fromCsv(swapped)[0].text === "kurz", "Spalten über die Kopfzeile gefunden (Reihenfolge egal)");
ok(guessCategory("Das Bild passt nicht zur Übung") === "bild" && guessCategory("Welche Seite zuerst?") === "seite" && guessCategory("zu schnell gezählt") === "tempo" && guessCategory("Ich hätte eine Idee") === "idee", "Kategorie aus freiem Text");
ok(FB_CATEGORIES.length === 8 && FB_CATEGORIES.map((c) => c.id).join() === "bild,seite,tempo,ablauf,ui,text,idee,sonst", "acht Kategorien in der verlangten Reihenfolge");

/* 3) Frag Kineo: Rückmeldung per Text oder Sprache */
const base = (): Ctx => ({ mode: "buero", seed: 7, now: new Date(2026, 10, 24, 10, 15), profile: { posMode: "gemischt", equipment: ["tisch", "wand"], chairStable: false, experience: 1, exclusions: [], floorOk: false }, blocked: [], intensity: 1, regionCap: {}, weeklyGoal: 10, history: [], gym: { ...GYM_DEFAULT, sessions: [] } });
const CASES: [string, "save" | "open" | "nav" | null, boolean?][] = [
  ["Feedback: Beim Wadenheben fehlt der Tisch im Bild", "save"], ["Rückmeldung: Seitenwechsel kam zu spät", "save"], ["Feedback", "open"],
  ["Ich möchte Feedback geben", "open"], ["Problem melden", "open"], ["Das Bild passt nicht zur Übung", "open"], ["Die Zählung stimmt nicht", "open"],
  ["Ich habe eine Idee", "open"], ["Meine Rückmeldungen", "nav"], ["Give feedback", "open", true], ["Feedback: the timer is too small", "save", true],
  ["Feedback: Seitenwechsel bei der Taube kam zu spät", "save"], ["Mir tut der Nacken weh", null], ["Feedback: mir tut der Nacken weh", null], ["Plane 5 Minuten Nacken", null], ["Wie geht es mir?", null], ["Starte das Quiz", null],
];
for (const [q, want, en] of CASES) {
  setLang(en ? "en" : "de");
  const { reply } = think(q, BRAIN_START, base());
  if (want === null) { ok(reply.kind !== "feedback", `„${q}“ bleibt bei seiner Absicht (${reply.kind})`); continue; }
  ok(reply.kind === "feedback", `„${q}“ → Rückmeldung (bekam ${reply.kind})`);
  const a = reply.auto;
  if (want === "save") ok(a?.run === "feedback" && !!(a.payload as { text?: string }).text, `„${q}“ speichert direkt`);
  if (want === "open") ok(a?.run === "openPanel" && (a.payload as { panel?: string }).panel === "feedback", `„${q}“ öffnet das Feedback-Fenster`);
  if (want === "nav") ok(a?.run === "navigate", `„${q}“ zeigt die Liste`);
}
setLang("de");
const saved = think("Feedback: Beim Wadenheben fehlt der Tisch im Bild", BRAIN_START, base()).reply.auto?.payload as { text?: string };
ok(saved?.text === "Beim Wadenheben fehlt der Tisch im Bild", `Text ohne „Feedback:“ übernommen („${saved?.text}“)`);

console.log(fails ? `\n${fails} Fehler von ${n} Prüfungen` : `OK – ${n} Prüfungen, 0 Fehler`);
process.exit(fails ? 1 : 0);
