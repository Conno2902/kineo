// Welle 5: „Frag Kineo“ springt direkt in Kapitel – Favoriten, Trainingsblock, Studio-Termine, Muskel-Explorer, Übungen selbst auswählen.
// Wissensfragen („Was ist ein Trainingsblock?“) bleiben Wissensfragen. Aufruf: bun qa/assistant-w5-check.ts
import { BRAIN_START, think, type BrainState, type NavPayload } from "../src/lib/assistant-brain";
import type { AssistantContext } from "../src/lib/assistant";
import { GYM_DEFAULT } from "../src/lib/gym-store";
import { setLang } from "../src/i18n";

const NOW = new Date(2026, 10, 24, 10, 15);
const ctx = (studio: boolean): AssistantContext => ({
  mode: studio ? "studio" : "buero", seed: 11, now: NOW,
  profile: { posMode: "gemischt", equipment: ["tisch", "wand"], chairStable: false, experience: 1, exclusions: [], floorOk: false },
  blocked: [], intensity: 1, regionCap: {}, weeklyGoal: 10, history: [], gym: { ...GYM_DEFAULT, sessions: [] },
});
type Case = [q: string, studio: boolean, want: string | null, en?: boolean];
const CASES: Case[] = [
  ["Zeig meine Favoriten", true, "tr-coach|pl:gespeichert"],
  ["Öffne meine gespeicherten Workouts", true, "tr-coach|pl:gespeichert"],
  ["Favoriten", true, "tr-coach|pl:gespeichert"],
  ["Wo finde ich meine Lieblingsworkouts?", true, "tr-coach|pl:gespeichert"],
  ["Zeig meine Favoriten-Workouts", false, "tr-coach|pl:gespeichert"],
  ["Öffne den Trainingsblock", true, "tr-coach|pl:block"],
  ["Ich will einen Block planen", true, "tr-coach|pl:block"],
  ["Studio-Termine", true, "tr-coach|pl:termine"],
  ["Zeig mir die Trainingstermine", false, "tr-coach|pl:termine"],
  ["Zeig die Muskelkarte", true, "tr-uebungen|su:muskeln"],
  ["Muskel-Explorer öffnen", true, "tr-uebungen|su:muskeln"],
  ["Ich möchte Übungen selbst auswählen", true, "tr-uebungen|su:bibliothek"],
  ["Workout selbst zusammenstellen", true, "tr-uebungen|su:bibliothek"],
  ["show my saved workouts", true, "tr-coach|pl:gespeichert", true],
  ["open the muscle map", true, "tr-uebungen|su:muskeln", true],
  ["build my own workout", true, "tr-uebungen|su:bibliothek", true],
  ["Was ist ein Trainingsblock?", true, null],
  ["Öffne den Plan", true, "tr-coach|"],
  ["Zeig mir die Übungen", true, "tr-uebungen|"],
];
let ok = 0;
for (const [q, studio, want, en] of CASES) {
  setLang(en ? "en" : "de");
  const st: BrainState = { ...BRAIN_START, memory: { likes: [], dislikes: [], notes: [] } };
  const { reply } = think(q, st, ctx(studio), { hour: 10, name: "Alex" });
  const p = reply.kind === "navigate" ? (reply.auto?.payload as NavPayload | undefined) : undefined;
  const got = p ? `${p.to}|${p.chapter ?? ""}` : null;
  const pass = want === null ? reply.kind !== "navigate" || !p?.chapter : got === want;
  if (pass) ok++; else console.log("MISS", `„${q}“ (${studio ? "Studio" : "Büro"}): ${reply.kind} ${got ?? ""} statt ${want ?? "kein Kapitel-Sprung"} – ${reply.text.slice(0, 80)}`);
}
console.log(`Frag Kineo – Kapitel-Sprünge: ${ok}/${CASES.length} richtig`);
if (ok !== CASES.length) process.exit(1);
