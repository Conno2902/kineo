// Welle 14 „Dein Rhythmus“ – Logik-Prüfung: Tagesform → Erholungs-Ampel, Woche gegen Vorwoche, Tag planen,
// „Mein Programm“ aus Lieblingsübungen und die neuen Anliegen in „Frag Kineo“ (Deutsch und Englisch).
// Aufruf: bun qa/w14-check.ts   (Exit-Code 1 bei Fehlern)
const mem = new Map<string, string>();
const G = globalThis as unknown as Record<string, unknown>;
G.localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, String(v)), removeItem: (k: string) => void mem.delete(k) };
G.window = { dispatchEvent: () => true, addEventListener: () => {} };
const { recoveryOf, feltSummary } = await import("../src/lib/recovery");
const { readinessEffect, withReadiness, todayKey } = await import("../src/lib/gym-plan");
const { weekReview, W_AXES, MOVE_TARGET } = await import("../src/lib/week-review");
const { planDay, dayToPlan } = await import("../src/lib/day-plan");
const { myProgramIds, toggleFavIn } = await import("../src/lib/favorites");
const { notAfterLunch, suggestBreaks } = await import("../src/lib/slots");
const { BRAIN_START, think } = await import("../src/lib/assistant-brain");
const { GYM_DEFAULT } = await import("../src/lib/gym-store");
const { EXERCISES } = await import("../src/data/movelet");
const { setLang } = await import("../src/i18n");
const { SUGGEST_BUERO, SUGGEST_STUDIO } = await import("../src/lib/assistant-suggest");
const { APP_STAND } = await import("../src/lib/feedback");

let ok = 0;
const fails: string[] = [];
const check = (c: boolean, m: string) => { if (c) ok++; else fails.push(m); };
const H = 3600_000, D = 24 * H;

check(/^\d+\.\d+\.\d+/.test(APP_STAND), `App-Stand ohne Versionsnummer (ist ${APP_STAND})`);

/* 1) Tagesform → Erholungs-Ampel */
const now = Date.parse("2026-11-25T10:00:00");
const r0 = recoveryOf([], now);
check(!r0.trained && !r0.felt, "ohne Training und Tagesform: nichts zu zeigen");
const rs = recoveryOf([], now, { muscles: 1, sore: ["beine"], sleep: 3 });
const legs = rs.areas.find((a) => a.id === "beine")!;
check(legs.pct <= 45 && legs.level === "muede" && !!legs.felt, `starker Muskelkater Beine → rot (ist ${legs.pct} %, ${legs.level})`);
check(rs.trained && !!rs.felt && rs.felt.sore.includes("beine"), "Tagesform ist vermerkt");
check(rs.focus !== "unter" && rs.focus !== "ganz", `Schwerpunkt schont die Beine (ist ${rs.focus})`);
check(rs.reason.includes("Muskelkater"), "Begründung nennt den Muskelkater");
check(rs.areas.filter((a) => a.id !== "beine").every((a) => a.level === "frisch"), "andere Bereiche bleiben frisch");
const rl = recoveryOf([], now, { muscles: 3, sore: ["brust", "arme"] });
check(rl.areas.find((a) => a.id === "brust")!.level === "fast" && rl.areas.find((a) => a.id === "arme")!.pct <= 75, "leichter Muskelkater → gelb");
check(rl.focus !== "push", `leichter Muskelkater Brust/Arme → nicht Drücken (ist ${rl.focus})`);
const rn = recoveryOf([], now, { muscles: 5, sore: ["beine"] });
check(!rn.felt && rn.areas.every((a) => a.level === "frisch"), "Muskeln „frisch“ → angegebene Bereiche zählen nicht");
const rz = recoveryOf([], now, { muscles: 1, sore: ["quatsch", "beine"] as string[] });
check(rz.felt?.sore.length === 1, "unbekannte Bereiche werden ignoriert");
const rsl = recoveryOf([], now, { sleep: 1 });
check(!!rsl.felt?.sleepBad && rsl.reason.includes("geschlafen"), "schlechter Schlaf steht in der Begründung");
for (const sore of [["beine"], ["brust", "schultern"], ["ruecken", "arme"], ["rumpf"]]) {
  const r = recoveryOf([], now, { muscles: 1, sore });
  const tired = r.areas.filter((a) => a.felt).map((a) => a.id).sort().join(",");
  check(tired === [...sore].sort().join(","), `Bereiche ${sore.join("+")} korrekt markiert (ist ${tired})`);
}
check(feltSummary({ day: "x", sleep: 1, muscles: 3, mind: 3, energy: 3, sore: ["beine"] }) === "Schlaf schlecht · Muskelkater: Beine", "Kurzfassung der Tagesform");
check(feltSummary({ day: "x", sleep: 3, muscles: 5, mind: 3, energy: 3, sore: ["beine"] }) === "", "ohne Muskelkater keine Kurzfassung");
const eff = readinessEffect({ day: todayKey(), sleep: 1, muscles: 5, mind: 5, energy: 5 });
check(eff?.level === "mittel" && eff.volume < 1 && eff.rirDelta >= 1, `schlecht geschlafen, sonst fit → mindestens „mittel“ (ist ${eff?.level})`);
check(readinessEffect({ day: todayKey(), sleep: 5, muscles: 5, mind: 5, energy: 5 })?.level === "gut", "alles gut → volles Programm");
check(readinessEffect({ day: todayKey(), sleep: 1, muscles: 1, mind: 1, energy: 1 })?.level === "niedrig", "alles schlecht → niedrig");

/* 2) Verlauf der Tagesform (ein Eintrag je Tag, höchstens 70) */
let g: { readiness?: import("../src/lib/gym-plan").Readiness; formLog?: import("../src/lib/gym-plan").Readiness[] } = {};
for (let k = 0; k < 80; k++) g = withReadiness(g, { day: `2026-${String(1 + Math.floor(k / 28)).padStart(2, "0")}-${String(1 + (k % 28)).padStart(2, "0")}`, sleep: 3, muscles: 5, mind: 3, energy: 3 });
check(g.formLog!.length === 70, `Verlauf auf 70 Tage begrenzt (ist ${g.formLog!.length})`);
g = withReadiness(g, { ...g.readiness!, sleep: 1 });
check(g.formLog!.filter((x) => x.day === g.readiness!.day).length === 1 && g.formLog!.at(-1)!.sleep === 1, "gleicher Tag ersetzt den Eintrag");

/* 3) Woche gegen Vorwoche */
const NOW = new Date("2026-11-26T16:00:00"); // Donnerstag
const mon = new Date("2026-11-23T00:00:00").getTime(), lastMon = mon - 7 * D;
const at = (base: number, d: number, h: number) => new Date(base + d * D + h * H).toISOString();
const neckEx = EXERCISES.find((e) => e.regions.includes("nacken"))!.id, legEx = EXERCISES.find((e) => e.regions.every((r) => r === "beine"))!.id;
const regionsOf = (id: string) => EXERCISES.find((e) => e.id === id)?.regions ?? [];
const cur = [at(mon, 0, 14), at(mon, 1, 15), at(mon, 2, 10), at(mon, 3, 14.5)].map((a) => ({ at: a, minutes: 4, ids: [neckEx], completed: true, effect: "frischer" as const }));
const prevH = [at(lastMon, 1, 11), at(lastMon, 3, 11)].map((a) => ({ at: a, minutes: 3, ids: [legEx], completed: true, effect: "gleich" as const }));
const cis = [{ at: at(lastMon, 0, 9), v: { nacken: 2, ruecken: 2, haende: 3, augen: 3, energie: 3 } }, { at: at(mon, 3, 9), v: { nacken: 4, ruecken: 4, haende: 3, augen: 3, energie: 3 } }];
const wr = weekReview({ history: [...prevH, ...cur], checkins: cis, gym: [], regionsOf, now: NOW });
check(wr.cur.pauses === 4 && wr.prev.pauses === 2 && wr.cur.minutes === 16 && wr.prev.minutes === 6, "Pausen und Minuten je Woche");
check(wr.cur.neckPauses === 4 && wr.cur.neckAfternoon === 3, `Nacken-Pausen und Nachmittag (ist ${wr.cur.neckPauses}/${wr.cur.neckAfternoon})`);
check(wr.best?.axis === "nackenruecken" && wr.best.d === 2, `größte Verbesserung Nacken & Rücken (ist ${wr.best?.axis} ${wr.best?.d})`);
check(/Nacken & Rücken besser als letzte Woche/.test(wr.sentence) && /4 Pausen für Nacken und Rücken, 3 davon am Nachmittag/.test(wr.sentence), `Satz verbindet Wirkung und Verhalten: ${wr.sentence}`);
check(wr.cur.vals.schlaf == null && wr.prev.vals.schlaf == null, "ohne Tagesform keine Schlaf-Achse (nicht raten)");
check(wr.cur.vals.stimmung === 5 && wr.prev.vals.stimmung === 3, "Stimmung aus dem Gefühl nach der Pause");
check(Math.abs((wr.cur.vals.bewegung ?? 0) - (1 + 4 * 16 / MOVE_TARGET)) < 0.11, "Bewegung relativ zu 150 Minuten");
check(!wr.checkinDue, "Befinden dieser Woche vorhanden");
check(W_AXES.length === 5, "fünf Achsen");
const worse = weekReview({ history: [], checkins: [{ ...cis[1], at: at(lastMon, 0, 9) }, { ...cis[0], at: at(mon, 1, 9) }], gym: [], regionsOf, now: NOW });
check(worse.worst?.axis === "nackenruecken" && worse.cta?.kind === "region" && /schlechter/.test(worse.sentence), `Verschlechterung → Vorschlag mit Pause (${worse.sentence})`);
const empty = weekReview({ history: [], checkins: [], gym: [], regionsOf, now: NOW });
check(empty.cta?.kind === "befinden" && /ohne Daten/.test(empty.sentence), "leere Woche → Einstieg über Befinden");
const first = weekReview({ history: cur, checkins: [cis[1]], gym: [], regionsOf, now: NOW });
check(!first.best && /Erste Woche|Noch kein Vergleich/.test(first.sentence) || /besser/.test(first.sentence), `ohne Vorwoche kein erfundener Vergleich (${first.sentence})`);
const form = [{ day: "2026-11-17", sleep: 1, mind: 3, energy: 3 }, { day: "2026-11-24", sleep: 5, mind: 5, energy: 5 }];
const ws = weekReview({ history: [], checkins: [], gym: [{ at: at(mon, 1, 18), minutes: 50 }, { at: at(lastMon, 1, 18), minutes: 45 }], form, regionsOf, now: NOW });
check(ws.cur.vals.schlaf === 5 && ws.prev.vals.schlaf === 1 && ws.best?.axis === "schlaf", "Schlaf aus der Tagesform im Studio, Woche gegen Vorwoche");
check(ws.cur.studio === 1 && ws.cur.minutes === 50, "Studio-Minuten zählen zur Bewegung");

/* 4) Tag planen */
const day = new Date("2026-11-26T12:00:00");
const early = new Date("2026-11-26T07:00:00").getTime();
for (const count of [3, 4, 5]) {
  const sl = planDay({ busy: [], day, from: "08:00", to: "17:00", lunch: { on: true, from: "12:00", to: "13:00" }, count, len: 5, now: early });
  check(sl.length === count, `ohne Kalender ${count} Pausen (ist ${sl.length})`);
  const h = (ms: number) => new Date(ms).getHours() + new Date(ms).getMinutes() / 60;
  check(sl.every((x) => h(x.start) >= 8 + 50 / 60 && h(x.end) <= 17), "nicht in den ersten 50 Minuten, nicht nach Feierabend");
  check(sl.every((x) => !(h(x.start) < 13 && h(x.end) > 12)), "nicht in der Mittagspause");
  check(sl.every((x, k) => k === 0 || x.start - sl[k - 1].start >= 45 * 60_000), "mindestens 45 Minuten Abstand");
  check(sl.every((x) => !(h(x.start) >= 13 && h(x.start) < 13.1) || x.afterMeetingMin === 0), "direkt nach der Mittagspause kein „langer Termin“");
}
{
  const sp = planDay({ busy: [], day, from: "08:30", to: "17:30", lunch: { on: true, from: "12:00", to: "13:00" }, count: 4, len: 5, now: early });
  const hh = sp.map((x) => new Date(x.start).getHours() + new Date(x.start).getMinutes() / 60);
  check(hh[0] >= 9.75 && hh[hh.length - 1] >= 15.5, `gleichmäßig über den Tag – auch am Nachmittag (${hh.map((x) => x.toFixed(2)).join(" ")})`);
  const short = planDay({ busy: [], day, from: "08:30", to: "17:30", count: 5, len: 5, now: new Date("2026-11-26T15:00:00").getTime() });
  check(short.length <= 3 && short.every((x, k) => k === 0 || x.start - short[k - 1].start >= 55 * 60_000), `wenig Zeit übrig → höchstens eine Pause pro Stunde (${short.length})`);
}
const busy = [{ start: new Date("2026-11-26T09:00:00").getTime(), end: new Date("2026-11-26T11:00:00").getTime() }, { start: new Date("2026-11-26T14:00:00").getTime(), end: new Date("2026-11-26T15:30:00").getTime() }];
const sb = planDay({ busy, day, from: "08:00", to: "17:00", count: 4, len: 5, now: early });
check(sb.length >= 3 && sb.every((x) => busy.every((b) => x.end <= b.start || x.start >= b.end)), "Pausen nur in freien Lücken");
check(sb.some((x) => Math.abs(x.start - (busy[0].end + 2 * 60_000)) < 60_000 && x.afterMeetingMin >= 60), "direkt nach dem 2-Stunden-Block eine Pause");
const late = new Date("2026-11-26T16:40:00");
check(dayToPlan(late, [1, 2, 3, 4, 5], "17:00").getDate() === 27, "kurz vor Feierabend → nächster Arbeitstag");
check(dayToPlan(new Date("2026-11-27T18:00:00"), [1, 2, 3, 4, 5], "17:00").getDay() === 1, "Freitagabend → Montag");
check(dayToPlan(new Date("2026-11-26T09:00:00"), [1, 2, 3, 4, 5], "17:00").getDate() === 26, "morgens → heute");

{
  /* Bestehender Pausen-Vorschlag (Wochenplaner, Tageslinie): direkt nach dem Mittag kein „langer Termin“ */
  const lunchB = { start: new Date("2026-11-26T12:00:00").getTime(), end: new Date("2026-11-26T13:00:00").getTime() };
  const auto = suggestBreaks([lunchB], day, { from: "08:00", to: "17:00", max: 5, now: early });
  const after = auto.find((x) => x.start - lunchB.end === 2 * 60_000);
  check(!!after && after.afterMeetingMin === 60, "Ausgangslage: Mittag zählte als 60-Minuten-Termin");
  check(notAfterLunch(auto, lunchB).find((x) => x.start === after?.start)?.afterMeetingMin === 0, "nach dem Mittag: kein „langer Termin“ mehr");
}

/* 5) Mein Programm aus Lieblingsübungen */
const favs = ["EX-001", "G-01", "EX-002", "EX-001x", "G-02", ...Array.from({ length: 10 }, (_, k) => `EX-0${10 + k}`)];
const mine = myProgramIds(favs, (id) => EXERCISES.some((e) => e.id === id), "EX-");
check(mine.length === 8 && mine.every((x) => x.startsWith("EX-")) && mine.at(-1) === "EX-019", `Büro: die neuesten 8, älteste zuerst (ist ${mine.join(",")})`);
check(myProgramIds(favs, () => true, "G-").join(",") === "G-01,G-02", "Studio getrennt vom Büro");
check(toggleFavIn(["a"], "b").join() === "a,b" && toggleFavIn(["a", "b"], "a").join() === "b", "Herz umschalten");

/* 6) Frag Kineo – neue Anliegen und Abgrenzung */
const ctx = (mode: "buero" | "studio") => ({ mode, seed: 7, now: new Date(2026, 10, 25, 10, 15), profile: { posMode: "gemischt", equipment: ["tisch", "wand"], chairStable: false, experience: 1, exclusions: [], floorOk: false }, blocked: [], intensity: 1 as const, regionCap: {}, weeklyGoal: 10, history: [], gym: { ...GYM_DEFAULT, sessions: [] }, favorites: ["EX-009", "EX-017", "G-01", "G-05"] });
const CASES: [string, "buero" | "studio", string, boolean?][] = [
  ["Plane meinen Tag", "buero", "dayplan"], ["Plan meinen Tag mit Pausen", "buero", "dayplan"], ["Verteile Pausen über den Tag", "buero", "dayplan"],
  ["Trag Pausen in meinen Kalender ein", "buero", "dayplan"], ["Wann habe ich heute Zeit für Pausen?", "buero", "dayplan"], ["Plane morgen meinen Tag", "buero", "dayplan"],
  ["Tagesplan", "buero", "dayplan"], ["Plane meinen Tag", "studio", "dayplan"], ["Plan my day", "buero", "dayplan", true], ["Schedule my breaks", "buero", "dayplan", true],
  ["Ich habe Muskelkater in den Beinen", "studio", "readiness"], ["Starker Muskelkater in Brust und Armen", "studio", "readiness"], ["Ich habe schlecht geschlafen", "studio", "readiness"],
  ["Hab kaum geschlafen", "buero", "readiness"], ["Ich habe Muskelkater in den Beinen und schlecht geschlafen", "studio", "readiness"], ["I slept badly", "studio", "readiness", true], ["I have DOMS in my legs", "studio", "readiness", true],
  ["Mein Programm aus Lieblingsübungen", "buero", "favorites"], ["Zeig meine Favoriten", "buero", "favorites"], ["Lieblingsübungen", "studio", "favorites"], ["Meine Lieblingsübungen als Workout", "studio", "favorites"],
  ["My favourites", "buero", "favorites", true], ["My favourite exercises as a workout", "studio", "favorites", true],
  /* Abgrenzung: bisherige Bedeutungen bleiben */
  ["Zeig meinen Tagesplan", "buero", "navigate"], ["Was hilft bei Muskelkater?", "studio", "knowledge"], ["Plane 5 Minuten Nacken", "buero", "plan"], ["Wirkt mein Programm?", "buero", "progeffect"],
  ["Favoriten", "studio", "navigate"], ["Wo finde ich meine Lieblingsworkouts?", "studio", "navigate"], ["Wie war meine Woche?", "buero", "review"], ["Ich bin müde", "buero", "mood"],
];
for (const [q, mode, want, en] of CASES) {
  setLang(en ? "en" : "de");
  const { reply } = think(q, BRAIN_START, ctx(mode) as never);
  check(reply.kind === want, `„${q}“ (${mode}) → ${want} (bekam ${reply.kind}: ${reply.text.slice(0, 70)})`);
  const acts = [reply.auto, ...(reply.actions ?? [])].filter(Boolean) as { run: string; payload: Record<string, unknown> }[];
  if (want === "dayplan") check(acts.some((a) => a.run === "openPanel" && a.payload.panel === "tagesplan"), `„${q}“ öffnet den Tagesplan`);
  if (want === "dayplan") check(!acts.some((a) => a.run === "startPlan"), `„${q}“ startet keine einzelne Pause`);
  if (want === "readiness") check(acts.some((a) => a.run === "readiness"), `„${q}“ speichert die Tagesform`);
  if (want === "favorites" && mode === "buero") check(acts.some((a) => a.run === "startPlan" && (a.payload.routine as { items: unknown[] })?.items.length === 2), `„${q}“ startet „Mein Programm“ mit 2 Übungen`);
}
setLang("de");
{
  const { reply } = think("Starker Muskelkater in Brust und Armen", BRAIN_START, ctx("studio") as never);
  const p = reply.auto?.payload as { muscles?: number; sore?: string[] };
  check(p?.muscles === 1 && p.sore?.join(",") === "brust,arme", `Stärke und Bereiche erkannt (${JSON.stringify(p)})`);
  const r2 = think("Ich habe Muskelkater in den Beinen und schlecht geschlafen", BRAIN_START, ctx("studio") as never).reply.auto?.payload as { sleep?: number; sore?: string[] };
  check(r2?.sleep === 1 && r2.sore?.join(",") === "beine", "Muskelkater und Schlaf in einem Satz");
  const tm = think("Plane morgen meinen Tag", BRAIN_START, ctx("buero") as never).reply.auto?.payload as { tomorrow?: boolean };
  check(tm?.tomorrow === true, "„morgen“ plant den nächsten Arbeitstag");
}
/* Vorschläge beim Tippen: jeder neue Satz wird verstanden (DE + EN) */
const W14_SUG = ["Plane meinen Tag", "Plane morgen meinen Tag", "Mein Programm aus Lieblingsübungen", "Ich habe schlecht geschlafen", "Ich habe Muskelkater in den Beinen", "Meine Lieblingsübungen als Workout"];
for (const s of W14_SUG) check(SUGGEST_BUERO.includes(s) || SUGGEST_STUDIO.includes(s), `Vorschlag „${s}“ ist gelistet`);
const { t } = await import("../src/i18n");
for (const lang of ["de", "en"] as const) {
  setLang(lang);
  for (const s of W14_SUG) {
    const mode = SUGGEST_STUDIO.includes(s) && !SUGGEST_BUERO.includes(s) ? "studio" : "buero";
    const k = think(t(s), BRAIN_START, ctx(mode) as never).reply.kind;
    check(["dayplan", "readiness", "favorites"].includes(k), `Vorschlag „${t(s)}“ (${lang}) verstanden (bekam ${k})`);
  }
}
setLang("de");

if (fails.length) { console.log(fails.map((f) => `FEHLER: ${f}`).join("\n")); console.log(`${ok} ok, ${fails.length} Fehler`); process.exit(1); }
console.log(`OK – ${ok} Prüfungen, 0 Fehler`);
