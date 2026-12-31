// Welle 9: Monatsrückblick (Zahlen, Bestleistungen, Serie, Rhythmus, Vormonat, Hinweis am Monatsanfang) und Live-Vergleich (Geist).
// Aufruf: bun qa/month-check.ts
const mem = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); }, removeItem: (k: string) => { mem.delete(k); },
  clear: () => mem.clear(), key: () => null, length: 0,
} as Storage;
const { monthRecap, prevLine, teaserMonth, markMonthSeen, defaultMonth, activeMonths, recapText } = await import("../src/lib/month-recap");
const { setDelta, prTarget, ghostRace, workOf, e1rmCap } = await import("../src/lib/ghost");
const { setLang } = await import("../src/i18n");
const { loadUiEn } = await import("../src/i18n/ui-en-lazy");
type S = Parameters<typeof monthRecap>[1][number];

let err = 0, n = 0;
const ok = (c: boolean, m: string) => { n++; if (!c) { err++; console.log("FEHLER", m); } };
const D = (m: number, d: number, h = 10, mi = 0) => new Date(2026, m - 1, d, h, mi);
const b = (d: Date, ids = ["EX-009"], minutes = 3) => ({ at: d.toISOString(), minutes, ids, completed: true });
const g = (d: Date, items: [string, number, number, number][], minutes = 50): S => ({ at: d.toISOString(), title: "W", goal: "aufbau", focus: "ganz", minutes, items: items.map(([exId, sets, kg, reps]) => ({ exId, sets: [{ kg: kg / 2, reps, rir: null, warm: true, done: true }, ...Array.from({ length: sets }, () => ({ kg, reps, rir: 2, done: true }))] })) });

// Oktober: 2 Pausen, 1 Workout (Bankdrücken 60 × 8 – Basis für Bestleistung)
const hist = [b(D(10, 6)), b(D(10, 7))];
const sess: S[] = [g(D(10, 8, 18), [["G-18", 3, 60, 8]])];
// November: Mo 2.–Fr 6. jeden Tag eine Pause (Serie 5), Mo 9. Lücke, Di 10. Pause; 2 Workouts mit Bestleistung
for (const d of [2, 3, 4, 5, 6, 10]) hist.push(b(D(11, d, 10, 30), ["EX-009", "EX-020"], 4));
hist.push({ ...b(D(11, 4, 15)), completed: false }); // abgebrochen zählt nicht
sess.push(g(D(11, 3, 18), [["G-18", 3, 62.5, 8], ["G-01", 4, 80, 6]], 55), g(D(11, 12, 19), [["G-34", 3, 50, 10]], 40));
const NOW = D(11, 20, 12);
const r = monthRecap(hist, sess, 2026, 10, NOW, []);
ok(r.buero.count === 6, `Pausen November: ${r.buero.count}`);
ok(r.studio.count === 2, `Workouts November: ${r.studio.count}`);
ok(r.studio.sets === 10, `Sätze: ${r.studio.sets}`);
ok(r.studio.volume === Math.round(3 * 62.5 * 8 + 4 * 80 * 6 + 3 * 50 * 10), `Volumen: ${r.studio.volume}`);
ok(r.studio.prs.length === 1 && r.studio.prs[0].exId === "G-18", `Bestleistungen: ${JSON.stringify(r.studio.prs)}`);
ok(r.activeDays === 7, `aktive Tage: ${r.activeDays}`);
ok(r.streak === 5, `Serie: ${r.streak}`);
ok(r.partial && r.buero.workdays === 15, `Arbeitstage bis heute: ${r.buero.workdays}`);
ok(r.buero.workdaysActive === 6, `aktive Arbeitstage: ${r.buero.workdaysActive}`);
ok(r.daypart === "vormittag", `Tageszeit: ${r.daypart}`);
ok(r.bestWeekday === 1, `Lieblingstag (Di=1): ${r.bestWeekday}`);
ok(r.tiles.length === 30 && r.tiles.filter((x) => x.sig).length === 7, `Kacheln: ${r.tiles.length} / Bilder ${r.tiles.filter((x) => x.sig).length}`);
ok(r.tiles[2].world === "studio", "3.11. sollte das Studio-Bild zeigen");
ok(r.newEx >= 3, `neue Übungen: ${r.newEx}`);
ok(r.prev?.total === 3, `Vormonat: ${JSON.stringify(r.prev)}`);
ok(prevLine(r) === null, "laufender Monat ohne Vormonatsvergleich");
// Abgeschlossener Monat: Vergleich mit Vormonat
const rDone = monthRecap(hist, sess, 2026, 10, D(12, 2, 9), []);
ok(!rDone.partial && rDone.buero.workdays === 21, `November komplett: ${rDone.buero.workdays} Arbeitstage`);
ok(/mehr Bewegungszeit als im Oktober/.test(prevLine(rDone) ?? ""), `Vormonatssatz: ${prevLine(rDone)}`);
// Auszeit-Tage zählen nicht als Arbeitstage und brechen die Serie nicht
const rOff = monthRecap(hist, sess, 2026, 10, NOW, [{ from: "2026-11-09", to: "2026-11-09", why: "krank" }]);
ok(rOff.streak === 6 && rOff.buero.workdays === 14, `Auszeit: Serie ${rOff.streak}, Arbeitstage ${rOff.buero.workdays}`);
// Leerer Monat
const rEmpty = monthRecap(hist, sess, 2026, 8, NOW, []);
ok(rEmpty.total === 0 && rEmpty.daypart === null && rEmpty.bestDay === null && rEmpty.activeDays === 0, "leerer Monat");
// Monate, Standardmonat, Hinweis am Monatsanfang
ok(JSON.stringify(activeMonths(hist, sess)) === JSON.stringify([[2026, 10], [2026, 9]]), `aktive Monate: ${JSON.stringify(activeMonths(hist, sess))}`);
ok(JSON.stringify(defaultMonth(hist, sess, D(12, 3))) === "[2026,10]", "1.–7.: Vormonat");
ok(JSON.stringify(defaultMonth(hist, sess, D(11, 20))) === "[2026,10]", "sonst: laufender Monat");
ok(JSON.stringify(teaserMonth(hist, sess, D(12, 3))) === "[2026,10]", "Hinweis am 3.12. für November");
ok(teaserMonth(hist, sess, D(12, 9)) === null, "kein Hinweis nach dem 7.");
markMonthSeen(2026, 10);
ok(teaserMonth(hist, sess, D(12, 3)) === null, "kein Hinweis nach dem Ansehen");
ok(teaserMonth(hist.slice(0, 1), [], D(11, 2)) === null, "kein Hinweis bei weniger als 3 Aktivitäten");
ok(recapText(r).includes("6 Bewegungspausen"), `Teilen-Text: ${recapText(r)}`);
setLang("en");
await loadUiEn();
const rEn = monthRecap(hist, sess, 2026, 10, NOW, []);
ok(rEn.label === "November 2026" && /movement breaks/.test(recapText(rEn)), `EN: ${rEn.label} / ${recapText(rEn)}`);
setLang("de");

// Live-Vergleich
ok(JSON.stringify(setDelta({ kg: 62.5, reps: 8 }, { kg: 60, reps: 8 }, "kg")) === JSON.stringify({ dir: 1, kind: "kg", diff: 2.5 }), "Delta +2,5 kg");
ok(setDelta({ kg: 60, reps: 9 }, { kg: 60, reps: 8 }, "kg")?.kind === "reps", "Delta Wdh.");
ok(setDelta({ kg: 60, reps: 8 }, { kg: 60, reps: 8 }, "kg")?.kind === "same", "gleich");
ok(setDelta({ kg: 57.5, reps: 8 }, { kg: 60, reps: 8 }, "kg")?.dir === -1, "weniger Gewicht");
ok(setDelta({ kg: null, reps: 12 }, { kg: null, reps: 10 }, "bw")?.diff === 2, "Körpergewicht: Wdh.");
const best = e1rmCap(60, 8);
const need = prTarget(62.5, best);
ok(need != null && e1rmCap(62.5, need) > best + 0.05 && (need === 1 || e1rmCap(62.5, need - 1) <= best + 0.05), `Rekord-Schwelle: ${need}`);
ok(prTarget(40, best) === null, "zu leicht für einen Rekord");
ok(prTarget(80, best) === 1, "schwerer: schon 1 Wdh. ist Rekord");
ok(prTarget(60, 0) === null, "ohne bisherige Leistung kein Rekord-Ziel");
for (let kg = 20; kg <= 120; kg += 2.5) for (let k = 30; k <= 140; k += 7) { const nd = prTarget(kg, k); if (nd != null && !(nd >= 1 && nd <= 15 && e1rmCap(kg, nd) > k + 0.05 && (nd === 1 || e1rmCap(kg, nd - 1) <= k + 0.05))) ok(false, `Schwelle ${kg}/${k}: ${nd}`); n++; }
const last = [{ kg: 60, reps: 8, rir: 2, done: true }, { kg: 60, reps: 8, rir: 2, done: true }, { kg: 60, reps: 7, rir: 1, done: true }];
const today = [{ kg: 20, reps: 10, rir: null, warm: true, done: true }, { kg: 62.5, reps: 8, rir: 2, done: true }, { kg: 62.5, reps: 8, rir: 2, done: true }, { kg: 62.5, reps: null, rir: null }];
const gr = ghostRace(today, last, "kg", { kg: 62.5, reps: 8 })!;
ok(gr.last === 1380 && gr.today === 1000 && gr.next === 1500 && !gr.beaten && gr.unit === "kg", `Geist: ${JSON.stringify(gr)}`);
const gr2 = ghostRace([...today.slice(0, 3), { kg: 62.5, reps: 8, rir: 2, done: true }], last, "kg")!;
ok(gr2.beaten && gr2.pct === 9, `Geist überholt: ${JSON.stringify(gr2)}`);
ok(ghostRace([{ kg: null, reps: 12, rir: null, done: true }], [{ kg: null, reps: 10, rir: null, done: true }], "bw")?.unit === "reps", "Körpergewicht zählt Wdh.");
ok(ghostRace([], [{ kg: null, reps: null, rir: null, done: true }], "kg") === null, "ohne letzte Leistung kein Geist");
ok(workOf([{ kg: 0, reps: 10, rir: null, done: true }], "kg") === 10, "kg ohne Gewicht zählt Wdh.");
console.log(`Monatsrückblick & Live-Vergleich: ${n} Prüfungen, Fehler: ${err}`);
console.log("Beispiel:", r.label, "|", recapText(rDone).replace(/\n/g, " / "), "|", prevLine(rDone));
process.exit(err ? 1 : 0);
