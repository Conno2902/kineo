// Runde 38: 100 neue, realistische Äußerungen an „Frag Kineo“ (Alltagssprache, Tippfehler, Sprachdiktat ohne Satzzeichen,
// Englisch, Folgefragen). Gezählt wird die erkannte Absicht; wo zwei Deutungen vernünftig sind, gelten beide.
// Ziel laut Masterprompt: mindestens 95 % richtig erkannte Absichten. Aufruf: bun qa/assistant-r38-check.ts
import { BRAIN_START, think, type BrainState } from "../src/lib/assistant-brain";
import type { AssistantContext } from "../src/lib/assistant";
import { GYM_DEFAULT } from "../src/lib/gym-store";
import { setLang } from "../src/i18n";

type Turn = [q: string, intent: string | string[]];
interface Dialog { turns: Turn[]; en?: boolean; studio?: boolean; hour?: number }
const S = (q: string, intent: string | string[], o: Omit<Dialog, "turns"> = {}): Dialog => ({ turns: [[q, intent]], ...o });
const D = (turns: Turn[], o: Omit<Dialog, "turns"> = {}): Dialog => ({ turns, ...o });

const NOW = new Date(2026, 10, 24, 10, 15); // Dienstag, 10:15
const iso = (d: number, h = 10) => new Date(2026, 10, d, h, 0).toISOString();
const ctx = (studio = false): AssistantContext => ({
  mode: studio ? "studio" : "buero", seed: 11, now: NOW,
  profile: { posMode: "gemischt", equipment: ["tisch", "wand"], chairStable: false, experience: 1, exclusions: [], floorOk: false },
  blocked: [], intensity: 1, regionCap: {}, weeklyGoal: 10,
  history: [
    { at: iso(23, 9), minutes: 3, ids: ["EX-010", "EX-012", "EX-009"], completed: true },
    { at: iso(23, 14), minutes: 4, ids: ["EX-011", "EX-014", "EX-013"], completed: true },
    { at: iso(24, 9), minutes: 3, ids: ["EX-003"], completed: true },
  ],
  gym: {
    ...GYM_DEFAULT, sessions: [
      { at: iso(20, 18), title: "Kraft · Oberkörper", goal: "kraft", focus: "ober", minutes: 50, items: [{ exId: "G-18", sets: [{ kg: 60, reps: 8, rir: 2, done: true }, { kg: 62.5, reps: 6, rir: 1, done: true }] }] },
      { at: iso(17, 18), title: "Kraft · Beine", goal: "kraft", focus: "unter", minutes: 55, items: [{ exId: "G-07", sets: [{ kg: 100, reps: 5, rir: 2, done: true }] }] },
    ],
  },
});

const CORPUS: Dialog[] = [
  // Sofort starten (9)
  S("Starte bitte sofort eine kurze Pause", "quickstart"),
  S("Ich will jetzt 2 Minuten was für den Nacken machen, los", "quickstart"),
  S("Kannst du direkt eine Pause starten?", "quickstart"),
  S("jetzt bewegen", ["quickstart", "recommend"]),
  S("Los, 4 Minuten Schultern", "quickstart"),
  S("Pause starten aber unauffällig ich sitze im Call", "quickstart"),
  S("start a quick break", "quickstart", { en: true }),
  S("Mach mal ne Pause an", "quickstart"),
  S("Fang mit 3 Minuten Rücken an", "quickstart"),
  // Planen (11)
  S("Stell mir eine 10-Minuten-Einheit für den unteren Rücken zusammen", "plan"),
  S("Ich hab 15 Minuten im Homeoffice, was Ganzkörper ohne Geräte", "plan"),
  S("Plan für morgen früh: 5 Minuten Mobilisation", "plan"),
  S("Brauch was gegen verspannte Schultern, 6 Minuten", "plan"),
  S("Mach mir ein Oberkörper-Workout für heute Abend im Gym, 45 Minuten", "plan"),
  S("Beine und Po 30 Minuten Studio", "plan"),
  S("Kurzes Core-Workout ohne Liegen", "plan"),
  S("Workout mit Kettlebell und Kurzhanteln für 25 min", "plan"),
  S("Ich will heute Push trainieren", ["plan", "recommend"], { studio: true }),
  S("Make me a 20 minute full body workout", "plan", { en: true }),
  S("Stretching für den Nacken bitte, drei Minuten", ["plan", "quickstart"]),
  // Empfehlung (7)
  S("Was würdest du mir jetzt raten?", "recommend"),
  S("Was ist gerade sinnvoll?", "recommend"),
  S("Hast du eine Idee was ich machen kann", "recommend"),
  S("Was passt jetzt nach dem langen Meeting?", "recommend"),
  S("Was soll ich heute im Studio machen", "recommend", { studio: true }),
  S("any suggestion for right now?", "recommend", { en: true }),
  S("Womit soll ich anfangen?", ["recommend", "help"]),
  // Verfassung (5)
  S("Ich bin gestresst", "mood"),
  S("Bin echt platt heute", "mood"),
  S("Mir ist langweilig", ["mood", "smalltalk", "recommend"]),
  S("Ich fühl mich schlapp und unkonzentriert", "mood"),
  S("I'm exhausted", "mood", { en: true }),
  // Zahlen aus deinen Daten (8)
  S("Wie viele Pausen hab ich heute schon gemacht?", "stats"),
  S("Wie oft war ich diese Woche im Studio?", ["stats", "review"]),
  S("Was ist mein bestes Bankdrücken?", "stats", { studio: true }),
  S("Wie viele Minuten hab ich mich diese Woche bewegt", ["stats", "review"]),
  S("Wie lange geht meine Serie schon?", "stats"),
  S("Wann war mein letztes Workout?", "stats"),
  S("how many breaks did I do today", "stats", { en: true }),
  S("Wie viel Gewicht hatte ich zuletzt beim Kreuzheben?", "stats", { studio: true }),
  // Rückblick (2)
  S("Gib mir einen Rückblick auf die Woche", "review"),
  S("Fass meine Trainingswoche zusammen", "review"),
  // Navigation (7)
  S("Zeig mir meinen Fortschritt", "navigate"),
  S("Wo stelle ich die Erinnerungen ein?", ["navigate", "setting", "knowledge", "help"]),
  S("Bring mich zum Planer", "navigate"),
  S("Öffne mein Profil", "navigate"),
  S("Wo finde ich die Übungsbibliothek", "navigate"),
  S("Kalender öffnen", ["navigate", "setting"]),
  S("open my progress", "navigate", { en: true }),
  // Einstellungen (9)
  S("Mach die Stimme leiser", "setting"),
  S("Bitte keine Ansagen mehr", "setting"),
  S("Musik aus", "setting"),
  S("Schalte das helle Design ein", "setting"),
  S("Stell auf Englisch um", "setting"),
  S("Vibration an", "setting"),
  S("Der Bildschirm soll anbleiben", "setting"),
  S("Sprich weniger", "setting"),
  S("turn off the voice", "setting", { en: true }),
  // Bereich wechseln (3)
  S("Ich bin jetzt im Gym", "mode"),
  S("Zurück ins Büro", "mode"),
  S("Wechsle in den Trainingsbereich", "mode"),
  // Wissen (9)
  S("Wie lange sollte man am Stück sitzen?", "knowledge"),
  S("Ist Muskelkater ein gutes Zeichen?", "knowledge"),
  S("Was bedeutet RIR?", "knowledge"),
  S("Wie viele Sätze pro Muskel pro Woche?", "knowledge"),
  S("Soll ich vor dem Training dehnen?", "knowledge"),
  S("Was bringt ein Stehtisch?", "knowledge"),
  S("Wie oft sollte ich die Gewichte steigern?", "knowledge"),
  S("is sitting bad for you", "knowledge", { en: true }),
  S("Wo werden meine Daten gespeichert?", "knowledge"),
  // Übungen erklären, zeigen, ersetzen (6)
  S("Wie mach ich Rudern am Kabel richtig?", "explain"),
  S("Zeig mir die Übung Brücke", ["show", "explain"]),
  S("Was kann ich statt Kniebeugen machen, mein Knie zwickt", ["replace", "safety"]),
  S("Alternative für Klimmzüge?", "replace"),
  S("what's a good alternative to lunges", "replace", { en: true }),
  S("Erklär mir den Kreuzheber", "explain"),
  // Gedächtnis (5)
  S("Ich mag keine Übungen auf dem Boden", "remember"),
  S("Merk dir, dass ich ein Theraband habe", "remember"),
  S("Ich trainiere lieber morgens", ["remember", "smalltalk"]),
  S("Was hast du dir über mich gemerkt?", "memory"),
  S("Vergiss dass ich keine Burpees mag", ["memory", "remember"]),
  // Sicherheit (4)
  S("Mir tut beim Training plötzlich die Brust weh", "safety"),
  S("Ich habe seit gestern starke Rückenschmerzen mit Taubheit im Bein", "safety"),
  S("Mir wird schwarz vor Augen", "safety"),
  S("I feel dizzy", "safety", { en: true }),
  // Wer, was, Höflichkeit (6)
  S("Bist du ein Chatbot mit KI?", "identity"),
  S("Was kannst du alles?", "help"),
  S("Hey Kineo", "greet"),
  S("Super, danke!", "thanks"),
  S("Gute Nacht", "bye"),
  S("Wie heißt du eigentlich?", ["identity", "smalltalk"]),
  // Folgefragen im Gespräch (9 Äußerungen)
  D([["Plane mir 8 Minuten für den Rücken", "plan"], ["etwas kürzer bitte", "adjust"], ["und ohne Boden", "adjust"]]),
  D([["Workout 40 Minuten Oberkörper Studio", "plan"], ["härter", "adjust"], ["starte das", ["start", "quickstart"]]]),
  D([["Was soll ich jetzt machen?", "recommend"], ["was anderes", ["adjust", "recommend", "plan"]], ["passt, los", ["start", "quickstart"]]]),
];

let n = 0, ok = 0;
const misses: string[] = [];
const AI = /\b(KI|AI|künstliche Intelligenz|Sprachmodell|language model|LLM)\b/i;
const HONEST = /(keine KI|kein Sprachmodell|ohne Sprachmodell|kein KI-Sprachmodell|not an AI|no AI|without a language model|not a language model|no language model)/i;
let honestFail = 0, chips = 0;
const chipMiss: string[] = [];
for (const d of CORPUS) {
  setLang(d.en ? "en" : "de");
  let st: BrainState = { ...BRAIN_START, memory: { likes: [], dislikes: [], notes: [] } };
  const c = ctx(d.studio);
  for (const [q, want] of d.turns) {
    const { reply, state } = think(q, st, c, { hour: d.hour ?? 10, name: "Alex" });
    n++;
    const allowed = [want].flat();
    if (allowed.includes(reply.kind)) ok++;
    else misses.push(`„${q}“: ${reply.kind} statt ${allowed.join("|")} – ${reply.text.slice(0, 90)}`);
    for (const x of [reply, ...(reply.parts ?? [])]) if (AI.test(x.text) && !HONEST.test(x.text)) { honestFail++; console.log("KI-Behauptung:", q, x.text); }
    /* Jeder angebotene Vorschlag muss verstanden werden, wenn man ihn antippt */
    for (const chip of reply.chips) {
      chips++;
      const r2 = think(chip, state, c, { hour: d.hour ?? 10, name: "Alex" }).reply;
      if (r2.kind === "unknown" || r2.kind === "clarify") chipMiss.push(`„${chip}“ (nach „${q}“) → ${r2.kind}`);
    }
    st = state;
  }
}
for (const m of misses) console.log("MISS", m);
for (const m of chipMiss) console.log("CHIP", m);
const acc = ok / n;
console.log(`Frag Kineo – Runde 38: ${n} neue Äußerungen, Absicht ${(acc * 100).toFixed(1)} % (${ok}/${n}), Vorschläge ${chips - chipMiss.length}/${chips} verstanden, KI-Behauptungen: ${honestFail}`);
if (n !== 100) console.log(`Hinweis: Korpus hat ${n} statt 100 Äußerungen`);
if (acc < 0.95 || honestFail || chipMiss.length) process.exit(1);
