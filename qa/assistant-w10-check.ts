// Welle 10: „Frag Kineo“ beantwortet „Was hilft gegen …?“ mit Tipp, passendem Programm und Übungen, erzählt Wissenshappen,
// öffnet die Wissensbox und erklärt bei „Was bringt …?“ die Wirkung einer Übung. Aufruf: bun qa/assistant-w10-check.ts
import { BRAIN_START, think, type BrainAction } from "../src/lib/assistant-brain";
import type { AssistantContext } from "../src/lib/assistant";
import { GYM_DEFAULT } from "../src/lib/gym-store";
import { setLang } from "../src/i18n";

const ctx: AssistantContext = { mode: "buero", seed: 7, now: new Date(2026, 10, 24, 10, 15), profile: { posMode: "gemischt", equipment: ["tisch", "wand"], chairStable: false, experience: 1, exclusions: [], floorOk: false }, blocked: [], intensity: 1, regionCap: {}, weeklyGoal: 10, history: [], gym: { ...GYM_DEFAULT, sessions: [] } };
/* Erwartung: "prog:<id>" = Antwort mit Knopf „Programm ansehen“, "progs" = Programmliste, "bite" = Wissenshappen,
   "box" = öffnet die Wissensbox, "why:<Wort>" = Wirkung einer Übung, "not" = keine dieser Antworten */
type Case = [q: string, want: string, en?: boolean];
const CASES: Case[] = [
  ["Was hilft gegen langes Sitzen?", "prog:sitzen-ausgleich"], ["Ich sitze den ganzen Tag, was hilft?", "prog:sitzen-ausgleich"],
  ["Was hilft bei müden Augen?", "prog:augen-atem"], ["Was hilft beim Tippen?", "prog:haende-tippen"], ["Übungen gegen Stress", "prog:augen-atem"],
  ["Gibt es ein Programm für den Nacken?", "prog:nacken-kraft"], ["Was hilft im Mittagstief?", "prog:snacks"], ["Tipps gegen Bildschirmarbeit", "prog:nacken-kraft"],
  ["Was kann ich gegen einen steifen Rücken tun?", "prog:ruecken-mobil"], ["Programm gegen Maus-Arm", "prog:haende-tippen"],
  ["Welche Programme gibt es?", "progs"], ["Zeig mir alle Programme", "progs"],
  ["What helps against sitting all day?", "prog:sitzen-ausgleich", true], ["What helps with tired eyes?", "prog:augen-atem", true], ["Which programs are there?", "progs", true],
  ["Erzähl mir was Spannendes", "bite"], ["Fun fact", "bite"], ["Hast du einen Wissenshappen?", "bite"], ["Erzähl mir was über Sitzen", "bite"], ["Tell me something interesting", "bite", true],
  ["Wissensbox öffnen", "box"], ["Zeig meine Wissensbox", "box"],
  ["Was bringt Kinn-Rückzug?", "why:Halsbeuger"], ["Was bringt Wadenheben?", "why:Wade"], ["Wofür ist die Blickpause in die Ferne gut?", "why:Ferne"],
  ["Ich habe Rückenschmerzen", "not"], ["Plane 5 Minuten für den Nacken", "not"], ["Studio Workout für mehr Kraft", "not"], ["Wie war meine Woche?", "not"], ["Mir tut das Handgelenk beim Tippen weh", "not"],
];
let ok = 0;
const fails: string[] = [];
const progOf = (a?: BrainAction) => (a?.payload as { panel?: string; id?: string } | undefined);
const classify = (r: ReturnType<typeof think>["reply"]) => {
  const pa = r.actions?.find((a) => a.run === "openPanel" && progOf(a)?.panel === "programm");
  if (pa) return `prog:${progOf(pa)?.id}`;
  if (r.actions?.some((a) => a.run === "openPanel" && progOf(a)?.panel === "programme")) return "progs";
  if (r.auto?.run === "openPanel" && progOf(r.auto)?.panel === "wissen") return "box";
  if (r.kind === "bite") return "bite";
  if (r.kind === "explain") return `why:${r.text}`;
  return `other:${r.kind}`;
};
for (const [q, want, en] of CASES) {
  setLang(en ? "en" : "de");
  const { reply } = think(q, BRAIN_START, ctx);
  const got = classify(reply);
  const pass = want === "not" ? !/^(prog|progs|bite|box)/.test(got) : want.startsWith("why:") ? got.startsWith("why:") && got.includes(want.slice(4)) : got === want;
  if (pass) ok++; else fails.push(`${q} → ${got.slice(0, 120)} (erwartet ${want})`);
}
// „Noch einer“ nach einem Wissenshappen liefert einen weiteren (anderen) Happen
setLang("de");
const a = think("Erzähl mir was Spannendes", BRAIN_START, ctx);
const b = think("Noch einer", a.state, ctx);
if (b.reply.kind === "bite" && b.reply.text !== a.reply.text) ok++; else fails.push(`Noch einer → ${b.reply.kind}: ${b.reply.text.slice(0, 80)}`);
// Antworten nennen Quelle bzw. Übungen
const sit = think("Was hilft gegen langes Sitzen?", BRAIN_START, ctx).reply;
if ((sit.answer?.bullets ?? []).some((x) => /Sofort machbar/.test(x)) && (sit.answer?.bullets ?? []).some((x) => /et al\.|WHO|Physiologie|DGUV|NVL|Jacobson|Praxis/.test(x))) ok++; else fails.push(`Sitzen-Antwort ohne Übungen/Quelle: ${JSON.stringify(sit.answer)}`);
// Jeder angebotene Vorschlag wird verstanden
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
console.log(`Frag Kineo – Wirkung, Programme & Wissen: ${ok}/${CASES.length + 2} richtig, Vorschläge ${chipOk}/${chipN} verstanden`);
console.log("Beispiel:", sit.text, "|", (sit.answer?.bullets ?? []).join(" | "));
if (fails.length) { console.log(fails.join("\n")); process.exit(1); }
