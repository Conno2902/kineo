// Welle 10: Wirkung je Büro-Übung, Wissenshappen und Programme. Aufruf: bun qa/effects-check.ts
import { EXERCISES, hardExclusion, type GenInput } from "../src/data/movelet";
import { CTX_ORDER, EX_MECH, MECH, exercisesFor, effectOf, routineEffects, type MechKey } from "../src/data/effects";
import { BITES, pickBite } from "../src/data/knowledge";
import { PROGRAMS, sessionRoutine } from "../src/data/programs";

const fails: string[] = [];
let checks = 0;
const ok = (cond: boolean, msg: string) => { checks++; if (!cond) fails.push(msg); };

// 1. Jede Übung hat genau ein Wirkprinzip, jede Zuordnung zeigt auf eine echte Übung, jedes Prinzip wird genutzt
for (const e of EXERCISES) ok(!!EX_MECH[e.id] && !!MECH[EX_MECH[e.id]], `Übung ohne Wirkung: ${e.id}`);
for (const id of Object.keys(EX_MECH)) ok(EXERCISES.some((e) => e.id === id), `Wirkung für unbekannte Übung: ${id}`);
const used = new Set(Object.values(EX_MECH));
for (const k of Object.keys(MECH) as MechKey[]) ok(used.has(k), `Wirkprinzip nie genutzt: ${k}`);
for (const [k, m] of Object.entries(MECH)) {
  ok(m.text.length <= 125 && m.text.endsWith("."), `Wirkungstext zu lang oder ohne Punkt: ${k} (${m.text.length})`);
  ok(m.label.length <= 28, `Wirkungs-Titel zu lang: ${k}`);
  ok(m.ctx.length >= 1, `Wirkung ohne Alltagssituation: ${k}`);
}
// 2. Alltagssituationen: genug Übungen und Wissenshappen je Situation
for (const c of CTX_ORDER) {
  ok(exercisesFor(c).length >= 3, `Zu wenige Übungen für ${c}: ${exercisesFor(c).length}`);
  ok(BITES.filter((b) => b.ctx.includes(c)).length >= 2, `Zu wenige Wissenshappen für ${c}`);
}
// 3. Wissenshappen: eindeutig, kurz genug für einen Übergang, mit Quelle, gültige Bezüge
const ids = new Set<string>();
for (const b of BITES) {
  ok(!ids.has(b.id), `Doppelte Happen-ID ${b.id}`); ids.add(b.id);
  ok(b.text.length <= 140, `Happen zu lang (${b.text.length}): ${b.id}`);
  ok(b.src.length > 3, `Happen ohne Quelle: ${b.id}`);
  ok(b.ctx.length >= 1, `Happen ohne Alltagssituation: ${b.id}`);
  for (const m of b.mech ?? []) ok(!!MECH[m], `Happen ${b.id} verweist auf unbekannte Wirkung ${m}`);
}
// 4. Zu jeder Übung findet sich ein passender Happen; Neues hat Vorrang; nichts doppelt in einer Pause
for (const e of EXERCISES) ok(!!pickBite(e.id, { seen: {} }), `Kein Happen für ${e.id}`);
const allSeen = Object.fromEntries(BITES.map((b) => [b.id, "2026-11-01T10:00:00.000Z"]));
const target = BITES.find((b) => b.mech?.includes("wadenpumpe") && b.id === "b08")!;
delete (allSeen as Record<string, string>)[target.id];
ok(pickBite("EX-003", { seen: allSeen, salt: "x" })?.id === target.id, "Ungesehener passender Happen sollte Vorrang haben");
const skip = new Set<string>();
for (let k = 0; k < 6; k++) { const b = pickBite("EX-003", { seen: {}, skip, salt: String(k) }); if (b) { ok(!skip.has(b.id), "Happen doppelt in einer Pause"); skip.add(b.id); } }
ok(pickBite("EX-061", { seen: {} })?.mech?.includes("augen") ?? false, "Blickpause sollte einen Augen-Happen bekommen");
// 5. Wirkungs-Bilanz einer Pause
const fx = routineEffects(["EX-003", "EX-037", "EX-012", "EX-042"]);
ok(fx.mechs[0]?.key === "wadenpumpe" && fx.mechs.length === 3, `Bilanz-Reihenfolge: ${fx.mechs.map((m) => m.key).join(",")}`);
ok(fx.ctx[0] === "sitzen", `Bilanz-Situation: ${fx.ctx.join(",")}`);
ok(effectOf("EX-999") === null, "Unbekannte Übung ohne Wirkung");
// 6. Programme: gültige Übungen, jede Phase ergibt im Standardprofil eine Pause mit mindestens 2 Übungen
const input: GenInput = { minutes: 5, focus: "ganzkoerper", posMode: "gemischt", intensity: 2, energy: "normal", equipment: ["stuhl", "tisch", "wand", "band", "treppe"], chairStable: true, exclusions: [], blocked: [], experience: 2, floorOk: false, recent: [], seed: 3 };
for (const p of PROGRAMS) {
  ok(p.ctx.length >= 1 && p.expect.length > 20, `Programm ohne Situation/Erwartung: ${p.id}`);
  for (const ph of p.phases) {
    for (const id of ph.ids) ok(EXERCISES.some((e) => e.id === id), `Programm ${p.id}: unbekannte Übung ${id}`);
    const sess = sessionRoutine(p, ph.fromWeek, input, "gemischt");
    ok(sess.routine.items.length >= 2, `Programm ${p.id} ab Woche ${ph.fromWeek}: nur ${sess.routine.items.length} Übungen`);
    ok(ph.fromWeek <= p.weeks, `Programm ${p.id}: Phase nach Programmende`);
  }
}
// Neue Programme: im Sitzen (Position „sitzen“) bleiben bei Hände/Augen mindestens 3 Übungen
for (const pid of ["haende-tippen", "augen-atem"]) {
  const p = PROGRAMS.find((x) => x.id === pid)!;
  const sess = sessionRoutine(p, 1, { ...input, posMode: "sitzen" }, "sitzen");
  ok(sess.routine.items.length >= 3, `${pid} im Sitzen: nur ${sess.routine.items.length} Übungen`);
}
ok(PROGRAMS.length === 7, `Erwartet 7 Programme, gefunden ${PROGRAMS.length}`);
// Hinweis: keine harte Ausschlussregel blockiert die Startphase der neuen Programme im Standardprofil
for (const pid of ["sitzen-ausgleich", "haende-tippen", "augen-atem"]) {
  const p = PROGRAMS.find((x) => x.id === pid)!;
  const blocked = p.phases[0].ids.filter((id) => hardExclusion(EXERCISES.find((e) => e.id === id)!, input));
  ok(blocked.length === 0, `${pid}: Startphase im Standardprofil blockiert: ${blocked.join(",")}`);
}
console.log(`Wirkung & Wissen: ${checks - fails.length}/${checks} Prüfungen ok · ${Object.keys(MECH).length} Wirkprinzipien · ${BITES.length} Wissenshappen · ${PROGRAMS.length} Programme`);
if (fails.length) { console.log(fails.join("\n")); process.exit(1); }
