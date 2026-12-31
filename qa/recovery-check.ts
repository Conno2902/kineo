// Welle 9: Erholungs-Ampel – Modell, Schwerpunkt-Vorschlag, Sätze (Grammatik DE/EN), Konflikt mit dem Plan.
// Aufruf: bun qa/recovery-check.ts
const { recoveryOf, recoverySentence, focusConflict, areaPhrase, levelOf } = await import("../src/lib/recovery");
const { suggestFocus } = await import("../src/lib/gym-gen");
const { setLang } = await import("../src/i18n");
const { loadUiEn } = await import("../src/i18n/ui-en-lazy");
type S = Parameters<typeof recoveryOf>[0][number];

let err = 0, n = 0;
const bad = (m: string) => { err++; console.log("FEHLER", m); };
const ok = (c: boolean, m: string) => { n++; if (!c) bad(m); };
const H = 3600_000;
const NOW = new Date(2026, 10, 24, 18, 0, 0).getTime();
const set = (kg: number, reps: number, rir = 2) => ({ kg, reps, rir, done: true });
const sess = (hAgo: number, items: { exId: string; n: number; rir?: number }[], extra: Partial<S> = {}): S => ({
  at: new Date(NOW - hAgo * H).toISOString(), title: "T", goal: "aufbau", focus: "ganz", minutes: 55,
  items: items.map((it) => ({ exId: it.exId, sets: [{ kg: 20, reps: 10, rir: null, warm: true, done: true }, ...Array.from({ length: it.n }, () => set(60, 8, it.rir ?? 2))] })), ...extra,
});
const PUSH = [{ exId: "G-18", n: 4 }, { exId: "G-20", n: 3 }, { exId: "G-21", n: 3 }];
const LEGS = [{ exId: "G-01", n: 4 }, { exId: "G-08", n: 4 }];

// 1) Ohne Training: alles frisch, Ganzkörper
const r0 = recoveryOf([], NOW);
ok(!r0.trained && r0.focus === "ganz" && Object.values(r0.muscles).every((m) => m.pct === 100 && m.level === "frisch"), "leer: nicht alles frisch");

// 2) Brust-Tag vor 24 h: Brust müde, Beine frisch → Unterkörper; Plan „Drücken“ kollidiert
const r1 = recoveryOf([sess(24, PUSH)], NOW);
ok(r1.muscles.brust.level === "muede", `Brust nach 24 h erwartet müde, ist ${r1.muscles.brust.pct} %`);
ok(r1.muscles.brust.hoursLeft > 12 && r1.muscles.brust.hoursLeft < 60, `Brust Reststunden unplausibel: ${r1.muscles.brust.hoursLeft}`);
ok(r1.muscles.quadrizeps.level === "frisch", "Beine nach Brust-Tag nicht frisch");
ok(r1.focus === "unter", `Brust-Tag → erwartet unter, ist ${r1.focus}`);
ok(focusConflict("push", r1)?.area === "brust", "Konflikt Drücken/Brust nicht erkannt");
ok(focusConflict("unter", r1) == null, "Unterkörper fälschlich als Konflikt");
ok(suggestFocus([sess(24, PUSH)]).focus !== "push", "suggestFocus schlägt Drücken trotz müder Brust vor");

// 3) Erholung steigt mit der Zeit, nach 4 Tagen frisch
let prev = -1;
for (const h of [2, 12, 24, 36, 48, 60, 72, 96]) {
  const p = recoveryOf([sess(h, PUSH)], NOW).muscles.brust.pct;
  ok(p >= prev, `Erholung nicht monoton bei ${h} h (${p} < ${prev})`); prev = p;
}
ok(recoveryOf([sess(96, PUSH)], NOW).muscles.brust.level === "frisch", "nach 96 h nicht frisch");

// 4) Bein-Tag vor 30 h → Oberkörper; Satz nennt „Beine erholen sich“ (Plural)
const r2 = recoveryOf([sess(30, LEGS)], NOW);
ok(r2.areas.find((a) => a.id === "beine")!.level !== "frisch", "Beine nach 30 h frisch");
ok(r2.focus === "ober" || r2.focus === "push" || r2.focus === "pull", `Bein-Tag → erwartet Oberkörper, ist ${r2.focus}`);
const s2 = recoverySentence(r2);
ok(/Beine (erholen sich|fast erholt)/.test(s2), `Satz Beine: ${s2}`);
ok(!/Beine erholt sich/.test(s2), `Grammatik Beine: ${s2}`);

// 5) Zwei harte Ganzkörper-Tage hintereinander → locker
const FULL = [{ exId: "G-01", n: 5, rir: 1 }, { exId: "G-18", n: 5, rir: 1 }, { exId: "G-34", n: 5, rir: 1 }, { exId: "G-08", n: 4, rir: 1 }];
const r3 = recoveryOf([sess(40, FULL), sess(16, FULL)], NOW);
ok(r3.easy, `zwei harte Tage: erwartet „locker“, Fokus ${r3.focus}, ${recoverySentence(r3)}`);

// 6) Workout ohne Satzdaten (HIIT 30 Min, RPE 8) hinterlässt Ermüdung, Mobility nicht
const r4 = recoveryOf([sess(10, [], { goal: "hiit", focus: "unter", minutes: 32, rpe: 8, items: [] })], NOW);
ok(r4.muscles.quadrizeps.pct < 100 && r4.muscles.brust.pct === 100, "HIIT ohne Sätze: Beine nicht belastet oder Brust belastet");
const r5 = recoveryOf([sess(10, [], { goal: "mobil", minutes: 25, items: [] })], NOW);
ok(!r5.trained, "Mobility zählt als Belastung");

// 7) Aufwärmsätze und Zukunft zählen nicht; alte Einheiten (> 6 Tage) auch nicht
const warmOnly: S = { ...sess(5, []), items: [{ exId: "G-18", sets: [{ kg: 40, reps: 10, rir: null, warm: true, done: true }] }] };
ok(recoveryOf([warmOnly], NOW).muscles.brust.pct === 100, "Aufwärmsatz zählt");
ok(recoveryOf([sess(-5, PUSH)], NOW).muscles.brust.pct === 100, "Einheit in der Zukunft zählt");
ok(recoveryOf([sess(24 * 7, PUSH)], NOW).muscles.brust.pct === 100, "Einheit vor 7 Tagen zählt");
ok(recoveryOf([sess(24 * 7, PUSH)], NOW).muscles.brust.daysSince === 7, "Tage seit letzter Belastung falsch");

// 8) Härtere Sätze (RIR 0) ermüden mehr als lockere (RIR 4)
const hard = recoveryOf([sess(20, [{ exId: "G-18", n: 4, rir: 0 }])], NOW).muscles.brust.pct;
const easy = recoveryOf([sess(20, [{ exId: "G-18", n: 4, rir: 4 }])], NOW).muscles.brust.pct;
ok(hard < easy, `RIR 0 (${hard} %) nicht müder als RIR 4 (${easy} %)`);

// 9) Ampel-Grenzen
ok(levelOf(90) === "frisch" && levelOf(89) === "fast" && levelOf(60) === "fast" && levelOf(59) === "muede", "Ampel-Grenzen");

// 10) Zufallsprofile: Werte im Bereich, keine NaN, Satz nie leer
let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const IDS = ["G-01", "G-08", "G-18", "G-19", "G-20", "G-21", "G-22", "G-34", "G-35", "G-74", "G-82"];
for (let k = 0; k < 2000; k++) {
  const list: S[] = Array.from({ length: Math.floor(rnd() * 6) }, () => sess(rnd() * 160, Array.from({ length: 1 + Math.floor(rnd() * 4) }, () => ({ exId: IDS[Math.floor(rnd() * IDS.length)], n: 1 + Math.floor(rnd() * 5), rir: Math.floor(rnd() * 5) }))));
  const r = recoveryOf(list, NOW);
  for (const m of Object.values(r.muscles)) if (!(m.pct >= 0 && m.pct <= 100) || Number.isNaN(m.hoursLeft) || (m.level !== "frisch" && m.hoursLeft <= 0)) { bad(`Profil ${k}: ${m.m} ${m.pct} % / ${m.hoursLeft} h`); break; }
  if (!recoverySentence(r)) bad(`Profil ${k}: leerer Satz`);
  n++;
}

// 11) Englisch
setLang("en");
await loadUiEn();
const en = recoverySentence(recoveryOf([sess(30, LEGS)], NOW));
ok(/Legs/.test(en) && !/erhol|frisch/.test(en), `EN-Satz: ${en}`);
ok(areaPhrase("brust", "muede") === "Chest recovering", `EN Phrase: ${areaPhrase("brust", "muede")}`);
setLang("de");
ok(areaPhrase("arme", "muede") === "Arme erholen sich" && areaPhrase("ruecken", "fast") === "Rücken fast erholt", "DE Phrasen");

console.log(`Erholungs-Ampel: ${n} Prüfungen, Fehler: ${err}`);
console.log("Beispiele:", recoverySentence(r1), "|", r1.reason, "|", recoverySentence(r2), "|", r2.reason, "|", recoverySentence(r3), "|", r3.reason);
process.exit(err ? 1 : 0);
