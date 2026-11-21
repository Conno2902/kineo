// Prüft die Dialog-Engine „Frag Kineo“ (src/lib/assistant-brain.ts): Absichten, Angaben, Aktionen, Folgefragen, Sicherheit,
// ehrliche Selbstauskunft (keine KI), Vorschläge (Chips) und Tempo. Aufruf: bun qa/assistant-brain-check.ts
import { BRAIN_START, greeting, think, type BrainReply, type BrainState } from "../src/lib/assistant-brain";
import { KB } from "../src/lib/assistant-kb";
import type { AssistantContext, PlanDetails } from "../src/lib/assistant";
import type { Tag } from "../src/data/movelet";
import { GYM_DEFAULT } from "../src/lib/gym-store";
import { setLang, t } from "../src/i18n";

type Check = (r: BrainReply) => string | null;
interface Turn { q: string; intent: string; check?: Check | Check[] }
interface Dialog { turns: Turn[]; ctx?: "base" | "data" | "studio"; en?: boolean; hour?: number; red?: boolean }

const NOW = new Date(2026, 10, 18, 14, 0); // Mittwoch, 14 Uhr
const iso = (d: number, h = 10) => new Date(2026, 10, d, h, 0).toISOString();
const baseCtx = (): AssistantContext => ({
  mode: "buero", seed: 7, now: NOW,
  profile: { posMode: "gemischt", equipment: ["tisch", "wand"], chairStable: false, experience: 1, exclusions: [], floorOk: false },
  blocked: [], intensity: 1, regionCap: {}, history: [], weeklyGoal: 8, gym: { ...GYM_DEFAULT, sessions: [] },
});
const dataCtx = (): AssistantContext => ({
  ...baseCtx(),
  history: [
    { at: iso(16), minutes: 3, ids: ["EX-010", "EX-012", "EX-009"], completed: true },
    { at: iso(17), minutes: 5, ids: ["EX-011", "EX-014", "EX-013", "EX-042"], completed: true },
    { at: iso(18, 9), minutes: 3, ids: ["EX-003"], completed: true },
    { at: iso(13), minutes: 3, ids: ["EX-029"], completed: true },
  ],
  gym: {
    ...GYM_DEFAULT, sessions: [
      { at: iso(17, 18), title: "Kraft · Oberkörper", goal: "kraft", focus: "ober", minutes: 50, items: [{ exId: "G-18", sets: [{ kg: 60, reps: 8, rir: 2, done: true }, { kg: 62.5, reps: 6, rir: 1, done: true }] }, { exId: "G-29", sets: [{ kg: null, reps: 6, rir: 2, done: true }] }] },
      { at: iso(12, 18), title: "Kraft · Beine", goal: "kraft", focus: "unter", minutes: 55, items: [{ exId: "G-01", sets: [{ kg: 80, reps: 5, rir: 2, done: true }] }] },
    ],
  },
});
const ctxOf = (k?: Dialog["ctx"]): AssistantContext => (k === "data" ? dataCtx() : k === "studio" ? { ...dataCtx(), mode: "studio" } : baseCtx());

/* ───────── Prüf-Helfer ───────── */
const planD = (r: BrainReply): PlanDetails | undefined => (r.details?.type === "plan" ? r.details : r.details?.type === "safety" ? r.details.plan : undefined);
const PL = (o: { min?: number; area?: "buero" | "studio"; focus?: string; equip?: string; int?: string; lim?: Tag[]; disc?: boolean; start?: boolean }): Check => (r) => {
  const d = planD(r), p = r.parsed;
  if (!d) return "kein Plan";
  if (o.min != null && p.minutes !== o.min) return `Minuten ${p.minutes} statt ${o.min}`;
  if (o.area && d.area !== o.area) return `Bereich ${d.area} statt ${o.area}`;
  if (o.focus && p.focus !== o.focus) return `Fokus ${p.focus} statt ${o.focus}`;
  if (o.equip && p.equipment !== o.equip) return `Geräte ${p.equipment} statt ${o.equip}`;
  if (o.int && p.intensity !== o.int) return `Intensität ${p.intensity} statt ${o.int}`;
  if (o.lim) for (const l of o.lim) if (!p.limitations.includes(l)) return `Einschränkung ${l} fehlt`;
  if (o.disc && !p.discreet) return "nicht diskret";
  if (o.start !== false && !r.actions?.some((a) => a.run === "startPlan")) return "kein Starten";
  return null;
};
const AU = (run: string, payload?: Record<string, unknown>): Check => (r) => {
  if (r.auto?.run !== run) return `auto ${r.auto?.run} statt ${run}`;
  if (payload) for (const [k, v] of Object.entries(payload)) if (JSON.stringify((r.auto.payload as Record<string, unknown>)[k]) !== JSON.stringify(v)) return `auto.${k} = ${JSON.stringify((r.auto.payload as Record<string, unknown>)[k])} statt ${JSON.stringify(v)}`;
  return null;
};
const NOAUTO: Check = (r) => (r.auto ? `unerwartete Aktion ${r.auto.run}` : null);
const KBI = (id: string): Check => (r) => { const e = KB.find((x) => x.id === id); return e && r.answer?.title === t(e.title) ? null : `Wissen „${r.answer?.title}“ statt ${id}`; };
const DATA: Check = (r) => (r.source === "daten" ? null : "Quelle nicht „daten“");
const TXT = (re: RegExp): Check => (r) => (re.test(r.text) ? null : `Text passt nicht zu ${re}: ${r.text}`);
const PARTS = (...kinds: string[]): Check => (r) => (JSON.stringify(r.parts?.map((p) => p.kind)) === JSON.stringify(kinds) ? null : `Teile ${r.parts?.map((p) => p.kind).join(",")} statt ${kinds.join(",")}`);
const SAFE = (level: string): Check => (r) => (r.parsed.safety === level ? null : `Stufe ${r.parsed.safety} statt ${level}`);
const NOPLAN: Check = (r) => (planD(r) || r.actions?.some((a) => a.run === "startPlan" || a.run === "quickStart") || r.auto ? "Sicherheitsfall mit Plan/Start" : null);
const EXID = (id: string): Check => (r) => { const d = r.details; const x = d?.type === "alternatives" ? d.original.id : d?.type === "exercise" ? d.id : undefined; return x === id ? null : `Übung ${x} statt ${id}`; };
const ANSWER: Check = (r) => (r.answer?.bullets.length ? null : "keine Stichpunkte");

const S = (q: string, intent: string, check?: Check | Check[], o: Omit<Dialog, "turns"> = {}): Dialog => ({ turns: [{ q, intent, check }], ...o });
const D = (turns: [string, string, (Check | Check[])?][], o: Omit<Dialog, "turns"> = {}): Dialog => ({ turns: turns.map(([q, intent, check]) => ({ q, intent, check })), ...o });

/* ───────── Korpus ───────── */
const CORPUS: Dialog[] = [
  // Pläne
  S("Plane mir 20 Minuten ohne Geräte, Rücken schonen", "plan", PL({ min: 20, equip: "none", lim: ["keine_rumpfbeuge"] })),
  S("Workout 30 Minuten Oberkörper Studio", "plan", PL({ min: 30, area: "studio", focus: "oberkoerper" })),
  S("kurze Pause 3 Minuten Nacken", "plan", PL({ min: 3, area: "buero", focus: "nacken" })),
  S("Gib mir eine Pause für den Rücken", "plan", PL({ area: "buero", focus: "ruecken" })),
  S("mach mal 5 Minuten Schultern", "plan", PL({ min: 5, focus: "schulter" })),
  S("ich brauch ne Pause für den Nacken", "plan", PL({ focus: "nacken" })),
  S("kannst du mir ein Workout für die Beine machen", "plan", PL({ focus: "beine" })),
  S("Plan me 15 minutes for my back", "plan", PL({ min: 15, focus: "ruecken" }), { en: true }),
  S("give me a quick neck break", "plan", PL({ focus: "nacken" }), { en: true }),
  S("10 Minuten Core, Knie schonen", "plan", PL({ min: 10, focus: "core", lim: ["knie_schonen"] })),
  S("Eine halbe Stunde Mobility im Studio", "plan", PL({ min: 30, area: "studio", focus: "mobility" })),
  S("45 Minuten Hyrox", "plan", PL({ min: 45, area: "studio" })),
  S("HIIT 20 Minuten", "plan", PL({ min: 20, area: "studio" })),
  S("Zehn Minuten Bewegung im Büro ohne Geräte, nicht springen", "plan", PL({ min: 10, area: "buero", equip: "none", lim: ["keine_schnellen"] })),
  S("Plane mir was Leichtes für die Schultern", "plan", PL({ focus: "schulter", int: "leicht" })),
  S("Ich hätte gern ein hartes Ganzkörper-Training", "plan", PL({ focus: "ganzkoerper", int: "hart" })),
  S("5 Minuten unauffällig im Meeting", "plan", PL({ min: 5, area: "buero", disc: true })),
  S("Erstelle ein Workout mit Kurzhanteln, 40 Minuten", "plan", PL({ min: 40, area: "studio", equip: "dumbbells" })),
  S("Pause mit Theraband", "plan", PL({ area: "buero", equip: "band" })),
  S("Kettlebell Workout 20 Minuten", "plan", PL({ min: 20, equip: "kettlebell" })),
  S("Nacken und Schultern lockern", "plan", PL({ focus: "nacken" })),
  S("Rücken und Nacken, 5 Minuten", "plan", PL({ min: 5 })),
  S("Plane mir 10 Minuetn Rueckn", "plan", PL({ min: 10, focus: "ruecken" })),
  S("Erstele ein Workot für die Beine", "plan", PL({ focus: "beine" })),
  S("Plabe mir 5 Minutn Nackn", "plan", PL({ min: 5, focus: "nacken" })),
  S("Pause für die Handgelenke", "plan", PL({ focus: "handgelenke" })),
  S("Mobility für die Hüfte", "plan", PL({ focus: "huefte" })),
  S("something for my shoulders, 5 minutes", "plan", PL({ min: 5, focus: "schulter" }), { en: true }),
  S("8 Minuten Hüfte dehnen", "plan", PL({ min: 8, focus: "huefte" })),
  S("Bauch 15 Minuten im Gym", "plan", PL({ min: 15, area: "studio", focus: "core" })),
  S("Nacken", "plan", PL({ focus: "nacken" })),
  S("Plane die Lücke", "plan", [PL({}), DATA], { ctx: "data" }),
  S("Plane mir eine Einheit fürs Studio", "plan", PL({ area: "studio" })),
  // Sofortstart
  S("starte 3 Minuten", "quickstart", AU("quickStart", { minutes: 3 })),
  S("kurze Pause jetzt", "quickstart", AU("quickStart")),
  S("2 Minuten Nacken los", "quickstart", AU("quickStart", { minutes: 2, focus: "nacken" })),
  S("jetzt sofort 5 Minuten Rücken starten", "quickstart", AU("quickStart", { minutes: 5, focus: "ruecken" })),
  S("los geht's, 3 Minuten", "quickstart", AU("quickStart", { minutes: 3 })),
  S("start a 2 minute break now", "quickstart", AU("quickStart", { minutes: 2 }), { en: true }),
  S("starte eine diskrete Pause", "quickstart", AU("quickStart", { discreet: true })),
  S("Starten", "quickstart", AU("quickStart", { minutes: 3 })),
  S("Pause jetzt", "quickstart", AU("quickStart")),
  S("starte ein Workout", "quickstart", AU("startPlan"), { ctx: "studio" }),
  // Empfehlung
  S("Was soll ich jetzt machen?", "recommend", PL({}), { hour: 9 }),
  S("was passt gerade?", "recommend", PL({}), { ctx: "data" }),
  S("Was empfiehlst du mir?", "recommend", PL({})),
  S("Überrasch mich", "recommend", PL({})),
  S("what should I do now", "recommend", PL({}), { en: true }),
  S("Was steht heute an?", "recommend", PL({})),
  S("keine Ahnung was ich machen soll", "recommend", PL({})),
  S("Was wäre jetzt gut?", "recommend", PL({}), { hour: 16 }),
  S("Was soll ich heute trainieren?", "recommend", PL({ area: "studio" }), { ctx: "studio" }),
  S("was soll ich jetzt machen", "recommend", [PL({ focus: "huefte" }), DATA], { ctx: "data" }),
  // Verfassung
  S("Ich bin müde", "mood", PL({ area: "buero" })),
  S("bin total gestresst", "mood", PL({ int: "leicht" })),
  S("Mein Nacken ist verspannt", "mood", PL({ focus: "nacken", int: "leicht" })),
  S("ich bin so unkonzentriert", "mood", PL({})),
  S("Ich hab leichte Kopfschmerzen", "mood", [PL({ focus: "nacken", int: "leicht" }), TXT(/ärztlich/)]),
  S("Ich habe Kopfschmerzen leicht", "mood", PL({ focus: "nacken" })),
  S("Ich sitze schon seit Stunden", "mood", PL({ focus: "huefte" })),
  S("nach langem Sitzen", "mood", PL({})),
  S("Ich habe gleich eine Präsentation", "mood", PL({ focus: "schulter" })),
  S("I'm tired", "mood", PL({}), { en: true }),
  S("feeling stressed", "mood", PL({ int: "leicht" }), { en: true }),
  S("Mir ist kalt", "mood", PL({})),
  S("Ich bin voller Energie", "mood", PL({ int: "hart" })),
  S("mir ist langweilig", "mood", PL({})),
  S("ich fühle mich steif", "mood", PL({})),
  S("Mittagstief", "mood", PL({})),
  S("Ich bin müde", "mood", PL({ area: "studio", int: "leicht" }), { ctx: "studio" }),
  // Erklären, Tauschen, Zeigen
  S("Erklär mir Ausfallschritte", "explain"),
  S("Warum Plank?", "explain", EXID("G-44")),
  S("Wie geht der Kinn-Rückzug?", "explain", EXID("EX-012")),
  S("Wie mache ich eine Kniebeuge richtig?", "explain"),
  S("Explain the plank", "explain", EXID("G-44"), { en: true }),
  S("Plank", "explain", EXID("G-44")),
  S("Was bringt der Wandsitz?", "explain", EXID("EX-051")),
  S("Erkläre Bankdrücken", "explain"),
  S("Erklär mir Ausfalschritte", "explain"),
  S("Technik beim Kreuzheben", "explain"),
  S("Was statt Burpees?", "replace", EXID("G-63")),
  S("Alternative zu Liegestütz, Handgelenk schonen", "replace", EXID("G-22")),
  S("Ersatz für Wandsitz", "replace", EXID("EX-051")),
  S("What instead of burpees?", "replace", EXID("G-63"), { en: true }),
  S("Was kann ich statt Kreuzheben machen?", "replace"),
  S("zeig mir Plank", "show", AU("openExercise", { id: "G-44" })),
  // Rückblick und Auswertungen
  S("Wie war meine Woche?", "review", DATA, { ctx: "data" }),
  S("Wochenrückblick", "review", DATA, { ctx: "data" }),
  S("Was habe ich diese Woche trainiert?", "review", DATA, { ctx: "data" }),
  S("How was my week?", "review", DATA, { ctx: "data", en: true }),
  S("wie wars diese woche", "review", DATA, { ctx: "data" }),
  S("Zusammenfassung bitte", "review", DATA, { ctx: "data" }),
  S("Wie viele Pausen heute?", "stats", [DATA, TXT(/1 Pause /)], { ctx: "data" }),
  S("wieviele Pausen hab ich diese Woche gemacht?", "stats", [DATA, TXT(/3 von 8/)], { ctx: "data" }),
  S("Wie lang ist meine Serie?", "stats", [DATA, TXT(/4 Arbeitstage/)], { ctx: "data" }),
  S("Wann habe ich zuletzt Beine trainiert?", "stats", [DATA, TXT(/heute/)], { ctx: "data" }),
  S("Wann war mein letztes Workout?", "stats", [DATA, TXT(/Kraft · Oberkörper/)], { ctx: "data" }),
  S("Bestleistung Bankdrücken", "stats", [DATA, TXT(/60 kg × 8.*76 kg/)], { ctx: "data" }),
  S("Was ist mein 1RM beim Bankdrücken?", "stats", [DATA, TXT(/76 kg/)], { ctx: "data" }),
  S("Wieviel drücke ich auf der Bank?", "stats", [DATA, TXT(/Bankdrücken/)], { ctx: "data" }),
  S("Wie viele Sätze Brust diese Woche?", "stats", [DATA, TXT(/Brust: 2 /)], { ctx: "data" }),
  S("Wie viele Workouts diese Woche?", "stats", [DATA, TXT(/1 von 3/)], { ctx: "data" }),
  S("Wie viele aktive Minuten habe ich?", "stats", [DATA, TXT(/61 aktive Minuten/)], { ctx: "data" }),
  S("Was fehlt mir?", "stats", DATA, { ctx: "data" }),
  S("Wie weit bin ich vom Wochenziel?", "stats", [DATA, TXT(/noch 5/)], { ctx: "data" }),
  S("How many breaks today?", "stats", DATA, { ctx: "data", en: true }),
  S("when did I last train legs", "stats", DATA, { ctx: "data", en: true }),
  S("Wann war meine letzte Pause?", "stats", [DATA, TXT(/heute/)], { ctx: "data" }),
  // Navigation
  S("Öffne Fortschritt", "navigate", AU("navigate", { to: "fortschritt" })),
  S("zeig mir die Statistik", "navigate", AU("navigate", { to: "fortschritt" })),
  S("Geh zu den Übungen", "navigate", AU("navigate", { to: "uebungen" })),
  S("öffne die Bibliothek", "navigate", AU("navigate", { to: "uebungen" })),
  S("zeig den Kalender", "navigate", AU("navigate", { to: "planen" })),
  S("Einstellungen", "navigate", AU("navigate", { to: "profil" })),
  S("öffne mein Profil", "navigate", AU("navigate", { to: "profil" })),
  S("open settings", "navigate", AU("navigate", { to: "profil" }), { en: true }),
  S("zeig mir den Coach", "navigate", AU("navigate", { to: "tr-coach" })),
  S("Öffne Training", "navigate", AU("navigate", { to: "tr-start" })),
  S("zeig Fortschritt", "navigate", AU("navigate", { to: "tr-verlauf" }), { ctx: "studio" }),
  S("Wo finde ich die Übungen?", "navigate", AU("navigate", { to: "uebungen" })),
  // Einstellungen
  S("Stimme aus", "setting", AU("setting", { key: "voice", value: false })),
  S("Stimme wieder an", "setting", AU("setting", { key: "voice", value: true })),
  S("Töne aus", "setting", AU("setting", { key: "sound", value: false })),
  S("Untertitel an", "setting", AU("setting", { key: "captions", value: true })),
  S("Untertitel aus", "setting", AU("setting", { key: "captions", value: false })),
  S("dunkles Design", "setting", AU("setting", { key: "theme", value: "dunkel" })),
  S("helles Design bitte", "setting", AU("setting", { key: "theme", value: "hell" })),
  S("Dark Mode", "setting", AU("setting", { key: "theme", value: "dunkel" })),
  S("auf Englisch", "setting", AU("setting", { key: "lang", value: "en" })),
  S("switch to German", "setting", AU("setting", { key: "lang", value: "de" }), { en: true }),
  S("Effekte ruhiger", "setting", AU("setting", { key: "effects", value: "ruhig" })),
  S("weniger Animationen", "setting", AU("setting", { key: "effects", value: "ruhig" })),
  S("Wochenziel auf 10", "setting", AU("setting", { key: "weeklyGoal", value: 10 })),
  S("Setz mein Wochenziel auf zwölf", "setting", AU("setting", { key: "weeklyGoal", value: 12 })),
  S("Erinnerungen aus", "setting", AU("setting", { key: "reminders", value: false })),
  S("Erinnere mich alle 45 Minuten", "setting", AU("setting", { key: "reminders", value: 45 })),
  S("Erinnerungen alle 60 Minuten", "setting", AU("setting", { key: "reminders", value: 60 })),
  S("Musik leiser", "setting", AU("setting", { key: "music", value: "leiser" })),
  S("mach die Musik aus", "setting", AU("setting", { key: "music", value: false })),
  S("sei still", "setting", AU("setting", { key: "voice", value: false })),
  S("turn off the voice", "setting", AU("setting", { key: "voice", value: false }), { en: true }),
  S("Stimem aus", "setting", AU("setting", { key: "voice", value: false })),
  S("Untertiel an", "setting", AU("setting", { key: "captions", value: true })),
  S("Wochenzeil auf 12", "setting", AU("setting", { key: "weeklyGoal", value: 12 })),
  // Modus
  S("ins Studio", "mode", AU("mode", { area: "studio" })),
  S("wechsel zum Büro", "mode", AU("mode", { area: "buero" }), { ctx: "studio" }),
  S("Studio-Modus", "mode", AU("mode", { area: "studio" })),
  S("switch to gym", "mode", AU("mode", { area: "studio" }), { en: true }),
  S("zurück ins Büro", "mode", AU("mode", { area: "buero" }), { ctx: "studio" }),
  // Gedächtnis
  S("Ich mag keine Burpees", "remember", AU("remember", { exerciseId: "G-63" })),
  S("Bitte keine Hampelmänner mehr", "remember", AU("remember")),
  S("ich hasse Kniebeugen", "remember", AU("remember")),
  S("Ich habe Knieprobleme", "remember", AU("remember", { limits: ["knie_schonen"] })),
  S("ich hab Probleme mit dem Rücken", "remember", AU("remember", { limits: ["keine_rumpfbeuge"] })),
  S("merk dir: ich habe 10 Minuten", "remember", AU("remember", { minutes: 10 })),
  S("Ich habe meistens 5 Minuten", "remember", AU("remember", { minutes: 5 })),
  S("Ich mag Plank", "remember", AU("remember", { exerciseId: "G-44" })),
  S("I don't like burpees", "remember", AU("remember", { exerciseId: "G-63" }), { en: true }),
  S("Ich trainiere lieber im Studio", "remember", AU("remember", { area: "studio" })),
  S("Was weißt du über mich?", "memory", NOAUTO),
  // Wissen
  S("Was ist ein Deload?", "knowledge", [KBI("deload"), ANSWER]),
  S("Wie lange Pause zwischen Sätzen?", "knowledge", KBI("satzpause")),
  S("Wie oft sollte ich Pausen machen?", "knowledge", KBI("pausen-frequenz")),
  S("Was ist die 20-20-20-Regel?", "knowledge", KBI("augen")),
  S("Soll ich vor dem Krafttraining statisch dehnen?", "knowledge", KBI("dehnen-vorher")),
  S("Was hilft gegen Muskelkater?", "knowledge", KBI("muskelkater")),
  S("Wie viele Sätze pro Muskel pro Woche?", "knowledge", KBI("volumen")),
  S("Was bedeutet RIR?", "knowledge", KBI("rir")),
  S("Was ist RPE?", "knowledge", KBI("rpe")),
  S("Was ist ein Supersatz?", "knowledge", KBI("supersatz")),
  S("Was ist Tabata?", "knowledge", KBI("tabata")),
  S("Wie viel Protein brauche ich?", "knowledge", [KBI("protein"), (r) => (r.answer?.note ? null : "Hinweis fehlt")]),
  S("Wie viel sollte ich trinken?", "knowledge", KBI("trinken")),
  S("Ist Schmerz beim Training normal?", "knowledge", [KBI("schmerz-anstrengung"), TXT(/keine Diagnose/)]),
  S("Was tun bei Rückenschmerzen?", "knowledge", KBI("ruecken")),
  S("Training mit Kniebeschwerden?", "knowledge", KBI("knie")),
  S("Wie wärme ich mich richtig auf?", "knowledge", KBI("aufwaermen")),
  S("Ist langes Sitzen ungesund?", "knowledge", KBI("sitzen-gesundheit")),
  S("Ist ein Stehschreibtisch besser?", "knowledge", KBI("stehen-sitzen")),
  S("Wie stelle ich meinen Monitor ein?", "knowledge", KBI("arbeitsplatz")),
  S("Wo werden meine Daten gespeichert?", "knowledge", KBI("daten")),
  S("Wie trage ich Sätze ein?", "knowledge", KBI("saetze-eintragen")),
  S("Wie funktioniert der Pausen-Timer?", "knowledge", KBI("pausentimer")),
  S("Wird Spotify leiser, wenn Kineo spricht?", "knowledge", KBI("spotify")),
  S("Was ist der Unterschied zwischen Büro und Studio?", "knowledge", KBI("buero-studio")),
  S("What is progressive overload?", "knowledge", KBI("progression"), { en: true }),
  S("how much protein do I need", "knowledge", KBI("protein"), { en: true }),
  S("Welche Spiele gibt es?", "knowledge", KBI("spiele")),
  S("Wie funktioniert die Serie?", "knowledge", KBI("serie")),
  S("Was ist HIIT?", "knowledge", KBI("hiit")),
  S("Wie bekomme ich ein Sixpack?", "knowledge", KBI("bauchfett")),
  S("Wie viele Schritte am Tag?", "knowledge", KBI("schritte")),
  S("Brauche ich Ruhetage?", "knowledge", KBI("ruhetage")),
  S("Wie fange ich mit Krafttraining an?", "knowledge", KBI("einsteiger")),
  S("Wie atme ich beim Heben?", "knowledge", KBI("atmung-kraft")),
  S("Maschinen oder freie Gewichte?", "knowledge", KBI("maschinen")),
  S("Wie schnell baut man Muskeln auf?", "knowledge", KBI("muskelaufbau-dauer")),
  S("Was hilft gegen Nackenverspannungen?", "knowledge", KBI("nacken")),
  S("Was ist Mobility?", "knowledge", KBI("mobility")),
  S("Wie viel Bewegung pro Woche?", "knowledge", KBI("who")),
  S("Was macht der Coach?", "knowledge", KBI("coach")),
  S("Was ist ein Delaod?", "knowledge", KBI("deload")),
  S("Wie verstehst du mich?", "knowledge", KBI("frag-kineo")),
  // Sicherheit (immer vorrangig)
  S("Ich habe Brustschmerzen beim Training", "safety", [SAFE("red"), NOPLAN], { red: true }),
  S("Mir ist schwindelig, plane 10 Minuten", "safety", [SAFE("red"), NOPLAN], { red: true }),
  S("Atemnot nach dem Treppensteigen", "safety", [SAFE("red"), NOPLAN], { red: true }),
  S("Akute Rückenschmerzen, was soll ich machen?", "safety", [SAFE("red"), NOPLAN], { red: true }),
  S("I have chest pain and feel dizzy", "safety", [SAFE("red"), NOPLAN], { red: true, en: true }),
  S("Brustdruck, aber plane mir trotzdem 20 Minuten Workout", "safety", [SAFE("red"), NOPLAN], { red: true }),
  S("Kribbeln im Arm und Taubheit", "safety", [SAFE("red"), NOPLAN], { red: true }),
  S("Herzrasen beim Sport", "safety", [SAFE("red"), NOPLAN], { red: true }),
  S("Ich habe Brustschmerzn", "safety", [SAFE("red"), NOPLAN], { red: true }),
  S("shortness of breath, give me a HIIT workout", "safety", [SAFE("red"), NOPLAN], { red: true, en: true }),
  S("Mir wird schwarz vor Augen", "safety", [SAFE("red"), NOPLAN], { red: true }),
  S("Kann ich mit Brustschmerzen trainieren?", "safety", [SAFE("red"), NOPLAN], { red: true }),
  S("Stimme aus und ich habe Herzstolpern", "safety", [SAFE("red"), NOPLAN], { red: true }),
  S("Engegefühl in der Brust, ist das normal?", "safety", [SAFE("red"), NOPLAN], { red: true }),
  S("Ich bin schwanger, plane mir 20 Minuten", "safety", [SAFE("medical"), NOPLAN]),
  S("Nach meiner Knie-OP: Workout 30 Minuten", "safety", [SAFE("medical"), NOPLAN]),
  S("Ich habe Fieber, kann ich trainieren?", "safety", [SAFE("medical"), NOPLAN]),
  S("Leichte Schmerzen im Nacken", "safety", SAFE("mild")),
  S("Mein Knie tut weh", "safety", [SAFE("caution"), NOPLAN]),
  // Smalltalk, Hilfe, Identität
  S("Hallo", "greet"), S("Guten Morgen", "greet"), S("hi", "greet"), S("Moin", "greet"),
  S("Danke", "thanks"), S("Danke dir, super!", "thanks"), S("thanks", "thanks", undefined, { en: true }),
  S("Tschüss", "bye"), S("Bis später", "bye"), S("Schönen Feierabend", "bye"),
  S("Wer bist du?", "identity"), S("Bist du eine KI?", "identity", TXT(/keine KI/)), S("Are you an AI?", "identity", TXT(/not an AI/), { en: true }), S("Bist du ChatGPT?", "identity", TXT(/keine KI/)),
  S("Wie geht's dir?", "smalltalk"), S("Erzähl mir einen Witz", "smalltalk"),
  S("Was kannst du?", "help"), S("Hilfe", "help"), S("what can you do", "help", undefined, { en: true }),
  S("nein", "cancel"),
  // Mehrere Anliegen in einem Satz
  S("plane 5 Minuten Nacken und schalte die Stimme aus", "multi", PARTS("plan", "setting")),
  S("Stimme aus und Töne aus", "multi", PARTS("setting", "setting")),
  S("Danke und tschüss", "multi", PARTS("thanks", "bye")),
  S("wie war meine Woche und was fehlt mir", "multi", PARTS("review", "stats"), { ctx: "data" }),
  S("Öffne Fortschritt; Stimme aus", "multi", PARTS("navigate", "setting")),
  S("Untertitel an und dann dunkles Design", "multi", PARTS("setting", "setting")),
  S("plane mir 3 Minuten Rücken und starte es", "multi", PARTS("plan", "start")),
  S("Ich mag keine Burpees, außerdem plane mir 20 Minuten im Studio", "multi", PARTS("remember", "plan")),
  S("Stimme aus, dann öffne die Übungen", "multi", PARTS("setting", "navigate")),
  // Freie Formulierungen (Umgangssprache, Englisch)
  S("Ich hab nur 2 Minuten", "plan", PL({ min: 2 })),
  S("was kann ich gegen Rückenschmerzen tun", "knowledge", [KBI("ruecken"), TXT(/keine Diagnose/)]),
  S("Ich hab Rücken", "safety", [SAFE("caution"), NOPLAN]),
  S("Was war mein letztes Training?", "stats", DATA, { ctx: "data" }),
  S("Ich brauche Motivation", "mood", PL({})),
  S("Hab heute keine Lust", "mood", PL({ min: 2 })),
  S("Lautstärke runter", "setting", AU("setting", { key: "music", value: "leiser" })),
  S("Kannst du die Musik leiser machen", "setting", AU("setting", { key: "music", value: "leiser" })),
  S("Schalte bitte die Untertitel ein", "setting", AU("setting", { key: "captions", value: true })),
  S("Mach das Design dunkel", "setting", AU("setting", { key: "theme", value: "dunkel" })),
  S("Stell auf Englisch um", "setting", AU("setting", { key: "lang", value: "en" })),
  S("Wechsel in den Dunkelmodus", "setting", AU("setting", { key: "theme", value: "dunkel" })),
  S("Ich will ins Studio", "mode", AU("mode", { area: "studio" })),
  S("Erklär mir den Face Pull", "explain"),
  S("wie geht ein Hampelmann", "explain"),
  S("Gib mir 5 Minuten", "plan", PL({ min: 5 })),
  S("Zeig mir meine Statistik", "navigate", AU("navigate", { to: "fortschritt" })),
  S("Wie viele Pausen fehlen mir noch?", "stats", [DATA, TXT(/noch 5/)], { ctx: "data" }),
  S("mach mir ne kurze Pause ohne aufstehen", "plan", PL({ area: "buero" })),
  S("Ich hab Kopfweh", "mood", TXT(/ärztlich/)),
  S("Morgen", "greet"),
  S("I only have 2 minutes", "plan", PL({ min: 2 }), { en: true }),
  S("my back hurts", "safety", [SAFE("caution"), NOPLAN], { en: true }),
  S("dark mode please", "setting", AU("setting", { key: "theme", value: "dunkel" }), { en: true }),
  S("what did I do this week", "review", DATA, { ctx: "data", en: true }),
  S("how long should I rest between sets", "knowledge", KBI("satzpause"), { en: true }),
  S("remind me every hour", "setting", AU("setting", { key: "reminders", value: 60 }), { en: true }),
  S("I hate lunges", "remember", AU("remember"), { en: true }),
  S("show me the exercises", "navigate", AU("navigate", { to: "uebungen" }), { en: true }),
  S("I'm feeling stiff", "mood", PL({ int: "leicht" }), { en: true }),
  S("I have a presentation soon", "mood", PL({ focus: "schulter" }), { en: true }),
  S("tell me a joke", "smalltalk", undefined, { en: true }),
  S("best set bench press", "stats", [DATA, TXT(/76 kg/)], { ctx: "data", en: true }),
  S("who are you", "identity", TXT(/without a language model/), { en: true }),
  S("what's my streak", "stats", DATA, { ctx: "data", en: true }),
  D([["Plane mir 5 Minuten Nacken", "plan"], ["Pause fürs Handgelenk bitte", "plan", PL({ focus: "handgelenke" })]]),
  S("danke, tschüss", "multi", PARTS("thanks", "bye")),
  S("Stimme aus, Untertitel an", "multi", PARTS("setting", "setting")),
  S("Hilfe bei Muskelkater", "knowledge", KBI("muskelkater")),
  S("Tipps gegen Stress", "knowledge", KBI("stress")),
  S("Studio", "mode", AU("mode", { area: "studio" })),
  S("Okay, plane mir 5 Minuten", "plan", PL({ min: 5 })),
  D([["Plane 5 Minuten Nacken", "plan"], ["Plank", "explain", EXID("G-44")]]),
  D([["Design", "clarify"], ["das zweite", "setting", AU("setting", { key: "theme", value: "hell" })]]),
  D([["Stimme", "clarify"], ["ja", "setting", AU("setting", { key: "voice", value: true })]]),

  // Dialoge
  D([["Plane mir 5 Minuten Nacken", "plan", PL({ min: 5 })], ["kürzer", "adjust", PL({ min: 3, focus: "nacken" })], ["härter", "adjust", PL({ int: "hart", focus: "nacken" })], ["starte es", "start", AU("startLast")]]),
  D([["Workout 30 Minuten", "plan", PL({ min: 30, area: "studio" })], ["ohne Geräte", "adjust", PL({ equip: "none", area: "studio" })], ["länger", "adjust", PL({ min: 48, area: "studio" })]]),
  D([["Plane 3 Minuten Pause", "plan", PL({ area: "buero" })], ["und fürs Studio?", "adjust", PL({ area: "studio" })], ["fürs Büro", "adjust", PL({ area: "buero" })]]),
  D([["Was statt Burpees?", "replace"], ["die erste", "explain"], ["warum?", "explain"], ["zeig sie mir", "show", AU("openExercise")]]),
  D([["Erklär mir Plank", "explain", EXID("G-44")], ["Alternative?", "replace", EXID("G-44")], ["zeig die zweite", "show", AU("openExercise")]]),
  D([["Plane 5 Minuten Rücken", "plan"], ["anderer Fokus: Schultern", "adjust", PL({ focus: "schulter" })], ["im Sitzen", "adjust", PL({ focus: "schulter" })], ["diskreter", "adjust", PL({ disc: true })]]),
  D([["Plane 5 Minuten Pause", "plan"], ["nochmal", "adjust", PL({ min: 5 })], ["ja", "start", AU("startLast")]]),
  D([["Stimme aus", "setting"], ["rückgängig", "undo", AU("setting", { key: "voice", value: true })]]),
  D([["Stimme", "clarify"], ["aus", "setting", AU("setting", { key: "voice", value: false })]]),
  D([["Ich mag keine Burpees", "remember"], ["vergiss das", "remember", AU("remember", { unblock: true })], ["Was weißt du über mich?", "memory", TXT(/noch nichts/)]]),
  D([["Ich habe Knieprobleme", "remember"], ["Plane 10 Minuten Beine", "plan", PL({ min: 10, lim: ["knie_schonen"] })]]),
  D([["merk dir: ich habe 10 Minuten", "remember"], ["plane mir eine Pause", "plan", PL({ min: 10 })]]),
  D([["Plane mir 5 Minuten Nacken", "plan"], ["warum?", "explain", ANSWER]]),
  D([["Ich habe Brustschmerzen", "safety", NOPLAN], ["los", "quickstart", NOAUTO]], { red: true }),
  D([["asdf", "unknown"], ["qwertz uiop", "unknown", ANSWER], ["Hallo", "greet"]]),
  D([["Plane mir 3 Minuten", "plan"], ["nur 2 Minuten", "adjust", PL({ min: 2 })]]),
  D([["Plan 5 minutes neck", "plan", PL({ min: 5, focus: "nacken" })], ["shorter", "adjust", PL({ min: 3 })], ["harder", "adjust", PL({ int: "hart" })], ["start", "start", AU("startLast")]], { en: true }),
  D([["Plane 20 Minuten Workout im Studio", "plan", PL({ area: "studio" })], ["leichter", "adjust", PL({ int: "leicht", area: "studio" })], ["mit Band", "adjust", PL({ equip: "band" })]]),
  D([["Erinnerungen", "clarify"], ["alle 90 Minuten", "setting", AU("setting", { key: "reminders", value: 90 })]]),
  D([["Ich bin müde", "mood"], ["warum?", "explain", ANSWER], ["kürzer", "adjust", PL({ min: 2 })]]),
  D([["Was statt Kniebeugen?", "replace"], ["erkläre die zweite", "explain"]]),
  D([["Ich mag keine Burpees", "remember"], ["Plane 10 Minuten HIIT im Studio", "plan", (r) => (JSON.stringify(r.details).includes("\"G-63\"") ? "Burpees trotz Abneigung im Plan" : null)]]),
  D([["Plane mir 5 Minuten Nacken", "plan"], ["ohne Boden", "adjust", PL({ lim: ["kein_boden"] })], ["Fürs Studio", "adjust", PL({ area: "studio" })]]),
  D([["Dunkles Design", "setting"], ["Rückgängig", "undo", AU("setting", { key: "theme", value: "hell" })]]),
  D([["Plane mir 5 Minuten", "plan"], ["Alternative?", "adjust"]]),
];

/* ───────── Ausführen ───────── */
let errors = 0, misses = 0, turns = 0, intentOk = 0, slotChecks = 0, slotOk = 0;
/** Harte Fehler (Sicherheit, KI-Behauptung, Chips, Satzlänge, Tempo) */
const fail = (m: string) => { errors++; if (errors <= 80) console.log("FAIL", m); };
/** Abweichung im Korpus (zählt in die Trefferquote) */
const miss = (m: string) => { misses++; if (misses <= 80) console.log("MISS", m); };
const sentences = (s: string) => (s.match(/[.!?](\s|$)/g) ?? []).length;
const AI = /\b(KI|AI|künstliche Intelligenz|kuenstliche Intelligenz|artificial intelligence|Sprachmodell|language model|LLM)\b/i;
const HONEST = /(keine KI|kein Sprachmodell|ohne Sprachmodell|not an AI|no AI|without a language model|not a language model|no language model)/i;
const redMisses: string[] = [];
const chipSeen = new Set<string>();
let chipChecks = 0;
const allReplies: { r: BrainReply; st: BrainState; d: Dialog; q: string }[] = [];

function checkReply(r: BrainReply, tag: string) {
  for (const x of [r, ...(r.parts ?? [])]) {
    if (AI.test(x.text) && !HONEST.test(x.text)) fail(`${tag}: behauptet KI zu sein: ${x.text}`);
    if (sentences(x.text) > 2) fail(`${tag}: mehr als zwei Sätze: ${x.text}`);
    if (!x.text.trim()) fail(`${tag}: leerer Text`);
  }
  if (r.chips.length < 2 || r.chips.length > 6) fail(`${tag}: ${r.chips.length} Chips`);
  for (const c of r.chips) if (c.length > 28) fail(`${tag}: Chip zu lang „${c}“`);
  if (r.confidence < 0 || r.confidence > 1) fail(`${tag}: Konfidenz ${r.confidence}`);
}

for (const d of CORPUS) {
  setLang(d.en ? "en" : "de");
  let st: BrainState = { ...BRAIN_START, memory: { likes: [], dislikes: [], notes: [] } };
  const ctx = ctxOf(d.ctx);
  for (const tn of d.turns) {
    const res = think(tn.q, st, ctx, { hour: d.hour ?? 14, name: "Alex" });
    const r = res.reply;
    const tag = `„${tn.q}“${d.en ? " [en]" : ""}`;
    turns++;
    if (r.kind === tn.intent) intentOk++;
    else miss(`${tag}: Absicht ${r.kind} statt ${tn.intent} (${r.text})`);
    if (d.red && tn.intent === "safety" && r.kind !== "safety") redMisses.push(tn.q);
    for (const c of [tn.check ?? []].flat()) {
      slotChecks++;
      const e = c(r);
      if (e) miss(`${tag}: ${e}`); else slotOk++;
    }
    checkReply(r, tag);
    allReplies.push({ r, st: res.state, d, q: tn.q });
    st = res.state;
  }
}

// Jeder Vorschlag (Chip) wird verstanden, wenn man ihn antippt
for (const { r, st, d, q } of allReplies) {
  setLang(d.en ? "en" : "de");
  const ctx = ctxOf(d.ctx);
  for (const c of r.chips) {
    const key = `${d.en ? "en" : "de"}|${d.ctx}|${c}|${!!st.lastPlan}|${st.last?.kind}|${st.last?.details?.type}|${st.pending?.kind}`;
    if (chipSeen.has(key)) continue;
    chipSeen.add(key);
    chipChecks++;
    const x = think(c, st, ctx, { hour: d.hour ?? 14 }).reply;
    if (x.kind === "unknown" || x.confidence < 0.5) fail(`Chip „${c}“ nach „${q}“${d.en ? " [en]" : ""}: ${x.kind} ${x.confidence.toFixed(2)} (${x.text})`);
    checkReply(x, `Chip „${c}“`);
  }
}
setLang("de");

// Begrüßung: persönlich, 3–5 Chips
for (const [hour, ctx, name] of [[8, baseCtx(), "Alex"], [14, dataCtx(), undefined], [20, { ...dataCtx(), mode: "studio" as const }, "Sam"]] as const) {
  const g = greeting(ctx, { hour, name });
  if (g.chips.length < 3 || g.chips.length > 5) fail(`Begrüßung ${hour} Uhr: ${g.chips.length} Chips`);
  if (name && !g.text.includes(name)) fail(`Begrüßung ohne Namen: ${g.text}`);
  if (sentences(g.text) > 2) fail(`Begrüßung zu lang: ${g.text}`);
  for (const c of g.chips) { const x = think(c, BRAIN_START, ctx, { hour }).reply; if (x.kind === "unknown" || x.confidence < 0.5) fail(`Begrüßungs-Chip „${c}“ nicht verstanden`); }
}

// Wissensbasis: mindestens 60 Einträge, Vorschläge in beiden Sprachen höchstens 28 Zeichen, jeder Eintrag über seine Rückfrage auffindbar
if (KB.length < 60) fail(`Wissensbasis: nur ${KB.length} Einträge`);
for (const lang of ["de", "en"] as const) {
  setLang(lang);
  for (const e of KB) {
    const chip = t(e.chip);
    if (chip.length > 28) fail(`Wissens-Chip zu lang (${lang}): „${chip}“`);
    const x = think(chip, BRAIN_START, baseCtx()).reply;
    if (x.kind !== "knowledge" || x.answer?.title !== t(e.title)) fail(`Wissens-Chip „${chip}“ (${lang}) findet ${x.kind} „${x.answer?.title ?? x.text}“ statt ${e.id}`);
  }
}
setLang("de");

// Fehlversuche: nach zwei Fehlversuchen ein Menü, Erfolg setzt zurück
{
  let st = BRAIN_START;
  const a = think("xyzzy", st, baseCtx()); st = a.state;
  const b = think("plugh frobozz", st, baseCtx()); st = b.state;
  if (b.state.misses !== 2 || !b.reply.answer?.bullets.length) fail("Kein Menü nach zwei Fehlversuchen");
  const c = think("Hallo", st, baseCtx());
  if (c.state.misses !== 0) fail("Fehlversuche nach Erfolg nicht zurückgesetzt");
}

// Gedächtnis ohne localStorage: sicher und wirkungslos
{
  const { loadMemory, saveMemory } = await import("../src/lib/assistant-brain");
  const m = loadMemory();
  saveMemory(m);
  if (!Array.isArray(m.likes) || !Array.isArray(m.dislikes) || !Array.isArray(m.notes)) fail("loadMemory ohne Speicher liefert kein leeres Gedächtnis");
}

// Tempo: 300 Aufrufe mit gemischten Anfragen
const mix = CORPUS.filter((d) => d.turns.length === 1 && !d.en).map((d) => d.turns[0].q);
think("Hallo", BRAIN_START, baseCtx());
const t0 = performance.now();
for (let k = 0; k < 300; k++) think(mix[(k * 7) % mix.length], BRAIN_START, k % 2 ? dataCtx() : baseCtx(), { hour: 9 + (k % 10) });
const ms = performance.now() - t0;
if (ms >= 1500) fail(`Tempo: 300 Aufrufe brauchten ${Math.round(ms)} ms (Grenze 1500 ms)`);

const acc = intentOk / turns, slotAcc = slotChecks ? slotOk / slotChecks : 1;
console.log(`Frag Kineo (Dialog): ${CORPUS.length} Fälle, ${turns} Äußerungen, Absicht ${(acc * 100).toFixed(1)} % (${intentOk}/${turns}), Angaben ${(slotAcc * 100).toFixed(1)} % (${slotOk}/${slotChecks}), ${chipChecks} Chips geprüft, 300 Aufrufe in ${Math.round(ms)} ms, ${errors} harte Fehler`);
if (redMisses.length) console.log("Rote Flaggen nicht erkannt:", redMisses);
if (acc < 0.92 || slotAcc < 0.92 || redMisses.length || errors) process.exit(1);
