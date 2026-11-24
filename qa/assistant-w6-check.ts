// Welle 7: „Frag Kineo“ versteht Auszeit (Urlaub, krank, Pause) – mit Dauer, Rückfrage ohne Dauer, Beenden, Rückgängig,
// Hinweis bei künftigem Start; bei „ich bin krank“ bleibt der Sicherheitshinweis und Auszeit wird angeboten.
// Keine Fehlgriffe bei Übungswünschen oder Erinnerungen. Aufruf: bun qa/assistant-w6-check.ts
import { BRAIN_START, think, type BrainState, type SettingPayload } from "../src/lib/assistant-brain";
import type { AssistantContext } from "../src/lib/assistant";
import { GYM_DEFAULT } from "../src/lib/gym-store";
import { setLang } from "../src/i18n";

const NOW = new Date(2026, 10, 24, 10, 15);
const ctx: AssistantContext = { mode: "buero", seed: 11, now: NOW, profile: { posMode: "gemischt", equipment: ["tisch", "wand"], chairStable: false, experience: 1, exclusions: [], floorOk: false }, blocked: [], intensity: 1, regionCap: {}, weeklyGoal: 10, history: [], gym: { ...GYM_DEFAULT, sessions: [] } };
/* Erwartung: "set:<wert>" = Auszeit wird gesetzt (Wert-Anfang), "ask" = Rückfrage nach Dauer, "future" = Hinweis künftiger Start,
   "safety+chip" = Sicherheitsantwort mit Auszeit-Vorschlag, "not" = keine Auszeit, "reminders" = Erinnerungs-Einstellung */
type Case = [q: string, want: string, en?: boolean];
const CASES: Case[] = [
  ["Auszeit bis Freitag", "set:fr"], ["Ich nehme eine Auszeit bis Freitag", "set:fr"], ["Auszeit 1 Woche", "set:w1"], ["Auszeit 2 Wochen", "set:w2"],
  ["Erinnere mich eine Woche nicht", "set:w1"], ["Ich bin eine Woche im Urlaub", "set:w1:urlaub"], ["Urlaub bis Freitag", "set:fr:urlaub"],
  ["Ich bin krankgeschrieben bis Freitag", "set:fr:krank"], ["Nur heute Auszeit", "set:heute"], ["Auszeit beenden", "set:false"], ["Die Auszeit ist vorbei", "set:false"],
  ["Auszeit", "ask"], ["Ich bin im Urlaub", "ask"], ["Ich bin krankgeschrieben", "ask"], ["Kineo pausieren", "ask"],
  ["Ich bin nächste Woche im Urlaub", "future"], ["Ab morgen Urlaub", "future"],
  ["Ich bin krank", "safety+chip"], ["Ich bin erkältet", "safety+chip"], ["Ich habe Fieber", "safety+chip"],
  ["Übungen für den Urlaub im Hotel", "not"], ["Plane ein Workout für den Urlaub", "not"], ["Erinnerungen alle 60 Minuten", "reminders"], ["Erinnerungen aus", "reminders"],
  ["time off until friday", "set:fr", true], ["take time off for two weeks", "set:w2", true], ["end time off", "set:false", true], ["I'm on vacation", "ask", true], ["I am sick", "safety+chip", true],
];
let ok = 0;
const fails: string[] = [];
for (const [q, want, en] of CASES) {
  setLang(en ? "en" : "de");
  const { reply } = think(q, BRAIN_START, ctx);
  const auto = reply.auto?.run === "setting" ? (reply.auto.payload as SettingPayload) : null;
  let got = "other";
  if (auto?.key === "auszeit") got = `set:${String(auto.value)}`;
  else if (auto?.key === "reminders" || (reply.kind === "clarify" && reply.chips?.some((c) => /Erinnerung|reminder/i.test(c)))) got = "reminders";
  else if (reply.kind === "clarify" && reply.chips?.some((c) => /Auszeit|time off/i.test(c))) got = "ask";
  else if (reply.kind === "setting" && /selben Tag|same day/.test(reply.text)) got = "future";
  else if (reply.kind === "safety" && reply.chips?.some((c) => /Auszeit|time off/i.test(c))) got = "safety+chip";
  const pass = want === "not" ? !got.startsWith("set:") && got !== "ask" && got !== "future" : want.startsWith("set:") ? got.startsWith(want) : got === want;
  if (pass) ok++; else fails.push(`${q} → ${got} (erwartet ${want})`);
}
// Folgedialog: Rückgängig beendet die Auszeit wieder
setLang("de");
let st: BrainState = BRAIN_START;
for (const q of ["Auszeit 2 Wochen", "Rückgängig"]) { const r = think(q, st, ctx); st = r.state; if (q === "Rückgängig") { const p = r.reply.auto?.payload as SettingPayload | undefined; if (p?.key === "auszeit" && p.value === false) ok++; else fails.push(`Rückgängig → ${JSON.stringify(p)}`); } }
// Jeder angebotene Vorschlag wird verstanden (kein „nicht verstanden“)
const chips = new Set<string>();
for (const [q, , en] of CASES) { setLang(en ? "en" : "de"); think(q, BRAIN_START, ctx).reply.chips?.forEach((c) => chips.add(`${en ? "en" : "de"}|${c}`)); }
let chipOk = 0;
for (const c of chips) { const [l, q] = c.split("|"); setLang(l as "de" | "en"); const r = think(q, BRAIN_START, ctx).reply; if (r.kind !== "fallback" && !/nicht verstanden|didn't understand|did not understand/i.test(r.text)) chipOk++; else fails.push(`Vorschlag nicht verstanden: ${q}`); }
setLang("de");
console.log(`Frag Kineo – Auszeit: ${ok}/${CASES.length + 1} richtig, Vorschläge ${chipOk}/${chips.size} verstanden`);
if (fails.length) { console.log(fails.join("\n")); process.exit(1); }
