// Welle 9: „Frag Kineo“ versteht Fragen zum Monat („Wie war mein Monat?“, „Monatsrückblick“, „letzter Monat“) und öffnet die Story;
// „Tageslinie“ springt zu Planen › Heute. Keine Fehlgriffe bei „Programm für einen Monat“ u. Ä. Aufruf: bun qa/assistant-w9-check.ts
import { BRAIN_START, think, type BrainAction, type NavPayload } from "../src/lib/assistant-brain";
import type { AssistantContext } from "../src/lib/assistant";
import { GYM_DEFAULT } from "../src/lib/gym-store";
import { setLang } from "../src/i18n";

const NOW = new Date(2026, 10, 24, 10, 15);
const e = (m: number, d: number) => ({ at: new Date(2026, m - 1, d, 10).toISOString(), minutes: 3, ids: ["EX-009"], completed: true });
const history = [e(10, 6), e(10, 7), e(10, 20), e(11, 2), e(11, 3), e(11, 4), e(11, 16)];
const ctx: AssistantContext = { mode: "buero", seed: 11, now: NOW, profile: { posMode: "gemischt", equipment: ["tisch", "wand"], chairStable: false, experience: 1, exclusions: [], floorOk: false }, blocked: [], intensity: 1, regionCap: {}, weeklyGoal: 10, history, gym: { ...GYM_DEFAULT, sessions: [] } };
/* Erwartung: "month:10" = Monatsantwort mit Story-Knopf für November (Monat 10), "auto:10" = öffnet die Story direkt,
   "nav:bp:heute" = Sprung zur Tageslinie, "not" = keine Monatsantwort */
type Case = [q: string, want: string, en?: boolean];
const CASES: Case[] = [
  ["Wie war mein Monat?", "month:10"], ["Monatsrückblick", "month:10"], ["Monatsbilanz", "month:10"], ["Wie lief dieser Monat?", "month:10"],
  ["Zeig meinen Monatsrückblick", "auto:10"], ["Öffne den Monatsrückblick", "auto:10"],
  ["Wie war der letzte Monat?", "month:9"], ["Rückblick auf den Vormonat", "month:9"], ["Zeig mir den letzten Monat", "auto:9"],
  ["How was my month?", "month:10", true], ["Show my monthly recap", "auto:10", true], ["last month", "month:9", true],
  ["Plane ein Programm für einen Monat", "not"], ["Ich will jeden Monat 2 kg abnehmen", "not"], ["Wie war meine Woche?", "not"], ["Trainingsplan für einen Monat", "not"],
  ["Tageslinie", "nav:bp:heute"], ["Öffne die Tageslinie", "nav:bp:heute"], ["Zeig meinen Tagesplan", "nav:bp:heute"],
];
let ok = 0;
const fails: string[] = [];
const ymOf = (a?: BrainAction) => ((a?.payload as { ym?: number[] } | undefined)?.ym ?? [])[1];
for (const [q, want, en] of CASES) {
  setLang(en ? "en" : "de");
  const { reply } = think(q, BRAIN_START, ctx);
  let got = "other";
  const act = reply.actions?.find((a) => a.run === "openPanel");
  if (reply.auto?.run === "openPanel") got = `auto:${ymOf(reply.auto)}`;
  else if (act) got = `month:${ymOf(act)}`;
  else if (reply.auto?.run === "navigate") { const p = reply.auto.payload as NavPayload; got = p.chapter ? `nav:${p.chapter}` : `nav:${p.to}`; }
  const pass = want === "not" ? !got.startsWith("month") && !got.startsWith("auto") : got === want;
  if (pass) ok++; else fails.push(`${q} → ${got} (erwartet ${want}) · ${reply.kind}: ${reply.text.slice(0, 80)}`);
}
// Antworttext nennt echte Zahlen
setLang("de");
const t1 = think("Wie war mein Monat?", BRAIN_START, ctx).reply.text;
if (/4 aktive Tage/.test(t1) && /4 Bewegungspausen/.test(t1)) ok++; else fails.push(`Monatstext: ${t1}`);
// Jeder angebotene Vorschlag wird verstanden
/* Vorschläge im Zusammenhang der Antwort prüfen (Antworten auf eine Rückfrage brauchen deren Zustand) */
let chipOk = 0, chipN = 0;
for (const [q, , en] of CASES) {
  setLang(en ? "en" : "de");
  const first = think(q, BRAIN_START, ctx);
  for (const c of first.reply.chips ?? []) {
    chipN++;
    const r = think(c, first.state, ctx).reply;
    if (r.kind !== "fallback" && r.kind !== "unknown" && !/nicht verstanden|didn't understand|did not understand/i.test(r.text)) chipOk++; else fails.push(`Vorschlag nicht verstanden: ${c} (nach „${q}“)`);
  }
}
setLang("de");
console.log(`Frag Kineo – Monat & Tageslinie: ${ok}/${CASES.length + 1} richtig, Vorschläge ${chipOk}/${chipN} verstanden`);
console.log("Beispiel:", t1);
if (fails.length) { console.log(fails.join("\n")); process.exit(1); }
