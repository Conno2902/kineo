// „Frag Kineo“ – lokaler Assistent: Absicht erkennen und mit den vorhandenen Generatoren und Daten der App antworten.
// Läuft komplett im Browser: kein Server, kein Sprachmodell, keine Netzwerkzugriffe.
import {
  AREA_GROUPS, DETAILS, EXERCISES, generate, hardExclusion,
  type Equip, type Exercise, type GenInput, type PosMode, type Region, type Routine, type Tag,
} from "@/data/movelet";
import { GYM, MUSCLE_LABEL, PATTERN_LABEL, PATTERN_STEPS, gById, type GEquip, type GymEx, type Muscle } from "@/data/gym";
import {
  alternatives as gymAlternatives, available, estItem, generateWorkout, suggestFocus, weeklySets,
  type GFocus, type GGoal, type GIntensity, type WItem, type Workout,
} from "@/lib/gym-gen";
import { adjustWorkout, blockPhase, intensityFor, readinessEffect, readinessToday } from "@/lib/gym-plan";
import { GYM_DEFAULT, type GymStore } from "@/lib/gym-store";
import { weekStart, workdayStreak, type HistEntry } from "@/lib/achievements";
import { areaLabel, catLabel, detailFor, exCue, exName, exSafety, exSteps, genText, getLang, regionLabel, t, tagLabel } from "@/i18n";
import { CTX_LABEL, effectOf } from "@/data/effects";

/* ───────── Typen ───────── */

export type Intent = "plan" | "replace" | "explain" | "review" | "help" | "safety" | "unknown";
export type Area = "buero" | "studio";
export type BodyFocus = "ruecken" | "nacken" | "schulter" | "beine" | "core" | "oberkoerper" | "ganzkoerper" | "mobility" | "huefte" | "handgelenke" | "brust";
export type EquipWish = "none" | "dumbbells" | "band" | "kettlebell";
export type IntensityWish = "leicht" | "normal" | "hart";
export type SafetyLevel = "red" | "medical" | "caution" | "mild";

export interface Parsed {
  intent: Intent;
  minutes?: number;
  area?: Area;
  focus?: BodyFocus;
  mobility: boolean;
  equipment?: EquipWish;
  intensity?: IntensityWish;
  limitations: Tag[];
  goal?: GGoal;
  discreet: boolean;
  /** Erkannter Übungsname (für Tauschen/Erklären) */
  query?: string;
  /** „Warum …?“ – bei Erklärungen zuerst den Nutzen nennen */
  why?: boolean;
  safety?: SafetyLevel;
}

export interface PlanItem { id: string; name: string; secs: number; detail: string }
export interface PlanDetails { type: "plan"; area: Area; title: string; totalSecs: number; targetSecs: number; items: PlanItem[]; notes: string[]; routine?: Routine; workout?: Workout }
export interface AltItem { id: string; area: Area; name: string; why: string }
export interface AltDetails { type: "alternatives"; original: { id: string; area: Area; name: string }; items: AltItem[]; considered: string[] }
export interface ExerciseDetails { type: "exercise"; id: string; area: Area; name: string; cue: string; steps: string[]; safety: string[]; why: string[]; breath?: string; errors?: string[]; fix?: string }
export interface StatRow { label: string; value: string }
export interface StatsDetails { type: "stats"; rows: StatRow[]; most: string[]; least: string[]; recent: { when: string; title: string; minutes: number }[] }
export interface HelpDetails { type: "help"; capabilities: string[]; examples: string[] }
export interface SafetyDetails { type: "safety"; level: SafetyLevel; points: string[]; plan?: PlanDetails }
export type Details = PlanDetails | AltDetails | ExerciseDetails | StatsDetails | HelpDetails | SafetyDetails;

export type ActionRun = "startPlan" | "openExercise" | "openBuilder";
export interface AssistantAction { label: string; run: ActionRun; payload: unknown }
export interface StartPlanPayload { area: Area; routine?: Routine; workout?: Workout }
export interface OpenExercisePayload { area: Area; id: string }
export interface OpenBuilderPayload { area: Area; ids?: string[] }

export interface AssistantResult {
  kind: Intent;
  /** Kurz und vorlesbar: höchstens zwei Sätze */
  text: string;
  /** „allgemein“ = allgemeine Empfehlung, „daten“ = aus deinen lokal gespeicherten Daten */
  source: "allgemein" | "daten";
  details?: Details;
  actions?: AssistantAction[];
  parsed: Parsed;
}

interface Profile { posMode: PosMode; equipment: Equip[]; chairStable: boolean; experience: 1 | 2 | 3; exclusions: Tag[]; floorOk: boolean }
export interface AssistantContext {
  mode: Area;
  profile: Profile;
  blocked: string[];
  intensity: 1 | 2 | 3;
  regionCap: Partial<Record<Region, 1 | 2 | 3>>;
  history: HistEntry[];
  weeklyGoal: number;
  gym: GymStore;
  seed?: number;
  now?: Date;
  /** Welle 11: laufendes Programm und abgeschlossene Programme (für „Wirkt mein Programm?“) */
  activeProgram?: { id: string; start: string; sessions: string[] } | null;
  programRuns?: { id: string; start: string; end: string; sessions: string[] }[];
  /** Welle 14: Lieblingsübungen (Büro „EX-…“ und Studio „G-…“) */
  favorites?: string[];
}

const DEFAULT_PROFILE: Profile = { posMode: "gemischt", equipment: ["tisch", "wand"], chairStable: false, experience: 1, exclusions: [], floorOk: false };

/** Kontext aus dem lokalen Speicher der App (movelet:v1, kineo:mode). Ohne Speicher: Standardwerte. */
export function loadContext(): AssistantContext {
  let raw: Record<string, unknown> = {};
  let mode: Area = "buero";
  try { raw = JSON.parse(localStorage.getItem("movelet:v1") ?? "{}") ?? {}; } catch { raw = {}; }
  try { mode = localStorage.getItem("kineo:mode") === "studio" ? "studio" : "buero"; } catch { /* kein Speicher */ }
  const adapt = (raw.adapt ?? {}) as { intensity?: 1 | 2 | 3; regionLowUntil?: Partial<Record<Region, string>> };
  const regionCap: Partial<Record<Region, 1 | 2 | 3>> = {};
  for (const [r, until] of Object.entries(adapt.regionLowUntil ?? {})) if (until && new Date(until).getTime() > Date.now()) regionCap[r as Region] = 1;
  const g = (raw.gym ?? {}) as Partial<GymStore>;
  return {
    mode,
    profile: { ...DEFAULT_PROFILE, ...((raw.profile ?? {}) as Partial<Profile>) },
    blocked: Array.isArray(raw.blocked) ? (raw.blocked as string[]) : [],
    intensity: adapt.intensity ?? 1,
    regionCap,
    history: Array.isArray(raw.history) ? (raw.history as HistEntry[]) : [],
    weeklyGoal: typeof raw.weeklyGoal === "number" ? raw.weeklyGoal : 8,
    gym: { ...GYM_DEFAULT, ...g, prefs: { ...GYM_DEFAULT.prefs, ...g.prefs }, sessions: Array.isArray(g.sessions) ? g.sessions : [] },
    activeProgram: raw.activeProgram && typeof raw.activeProgram === "object" ? (raw.activeProgram as AssistantContext["activeProgram"]) : null,
    programRuns: Array.isArray(raw.programRuns) ? (raw.programRuns as NonNullable<AssistantContext["programRuns"]>) : [],
    favorites: Array.isArray(raw.favorites) ? (raw.favorites as unknown[]).filter((x): x is string => typeof x === "string") : [],
  };
}

/* ───────── Text-Normalisierung und Zahlen ───────── */

/** Kleinbuchstaben, Umlaute als ae/oe/ue, ß als ss, nur a–z/0–9 und Leerzeichen. */
export function norm(s: string): string {
  return s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

const UNITS_DE: Record<string, number> = { ein: 1, eine: 1, einer: 1, einen: 1, eins: 1, zwei: 2, drei: 3, vier: 4, fuenf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9 };
const WORDS_DE: Record<string, number> = {
  ...UNITS_DE, zehn: 10, elf: 11, zwoelf: 12, dreizehn: 13, vierzehn: 14, fuenfzehn: 15, sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19,
  zwanzig: 20, dreissig: 30, vierzig: 40, fuenfzig: 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90,
};
const TENS_DE: Record<string, number> = { zwanzig: 20, dreissig: 30, vierzig: 40, fuenfzig: 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90 };
const WORDS_EN: Record<string, number> = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14,
  fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, ninety: 90,
};
const TENS_EN = new Set(["twenty", "thirty", "forty", "fifty", "sixty"]);

/** Zahl aus Ziffern oder Zahlwort an Position k; liefert Wert und Anzahl verbrauchter Tokens. */
function numberAt(tok: string[], k: number): { v: number; n: number } | null {
  const w = tok[k];
  if (!w) return null;
  if (/^\d{1,3}$/.test(w)) return { v: Number(w), n: 1 };
  if (WORDS_DE[w] != null) return { v: WORDS_DE[w], n: 1 };
  const comp = /^(ein|zwei|drei|vier|fuenf|sechs|sieben|acht|neun)und(zwanzig|dreissig|vierzig|fuenfzig|sechzig|siebzig|achtzig|neunzig)$/.exec(w);
  if (comp) return { v: UNITS_DE[comp[1]] + TENS_DE[comp[2]], n: 1 };
  if (WORDS_EN[w] != null) {
    const next = tok[k + 1];
    if (TENS_EN.has(w) && next && WORDS_EN[next] != null && WORDS_EN[next] < 10 && next !== "a" && next !== "an") return { v: WORDS_EN[w] + WORDS_EN[next], n: 2 };
    return { v: WORDS_EN[w], n: 1 };
  }
  return null;
}

const MIN_UNIT = /^(min|mins|minute|minuten|minutes|minuetig\w*|minutig\w*|minuetige\w*|minuten\w+)$/;
const HOUR_UNIT = /^(h|std|stunde|stunden|hour|hours|hr|hrs|stuendig\w*)$/;

/** Dauer in Minuten aus freiem Text (Ziffern, Zahlwörter, „halbe Stunde“, „Viertelstunde“). */
export function parseMinutes(text: string): number | undefined {
  const n = norm(text);
  if (/\bdreiviertel ?stunde\b/.test(n)) return 45;
  if (/\b(halbe stunde|halben stunde|halbstuendig\w*|half an hour|half hour|30 min)\b/.test(n)) return 30;
  if (/\b(viertel ?stunde|quarter (of an )?hour)\b/.test(n)) return 15;
  if (/\b(anderthalb|eineinhalb) stunden\b|\b(an|one) hour and a half\b/.test(n)) return 90;
  const tok = n.split(" ");
  for (let k = 0; k < tok.length; k++) {
    const num = numberAt(tok, k);
    if (!num) continue;
    const unit = tok[k + num.n];
    if (unit && MIN_UNIT.test(unit) && num.v > 0) return num.v;
    if (unit && HOUR_UNIT.test(unit) && num.v > 0 && num.v <= 3) return num.v * 60;
  }
  // „20-Minuten-Workout“ normalisiert zu „20 minuten workout“ ist oben abgedeckt; sonst eine einzelne Zahl als Minuten
  const lone = tok.filter((w) => /^\d{1,3}$/.test(w)).map(Number).filter((v) => v >= 1 && v <= 120);
  return lone.length === 1 ? lone[0] : undefined;
}

/* ───────── Erkennung ───────── */

export const RX = {
  red: /brustschmerz|brust schmerz|brustdruck|druck (auf|in) der brust|engegefuehl|atemnot|luftnot|kurzatmig|keine luft|schwindel|ohnmacht|ohnmaechtig|bewusstlos|herzrasen|herzstolpern|herzschmerz|herzinfarkt|\btaub\b|taubheit|laehmung|gelaehmt|\bakut\w*|starke\w* schmerz|heftige\w* schmerz|stechend\w*|ausstrahl\w*|kribbel\w*|chest pain|chest tightness|short(ness)? of breath|can t breathe|cannot breathe|\bdizz\w*|\bfaint\w*|\bnumb\w*|palpitation|severe pain|sharp pain|\bacute\b|tingl\w*|blackout|black out/,
  medical: /\b(verletz\w*|op|operation\w*|operiert|schwanger\w*|krank|kranke\w*|krankheit\w*|erkrank\w*|fieber\w*|erkaelt\w*|grippe|infekt\w*|bandscheibe\w*|bruch|gebrochen|riss|gerissen|arthrose|rheuma|bluthochdruck|herzkrank\w*|herzproblem\w*|diabet\w*|injur\w*|surgery|operated|pregnan\w*|sick|illness|fever|flu|fracture\w*|broken|torn|hernia|osteoporose|osteoporosis|thrombose|thrombosis)\b/,
  pain: /schmerz|weh tut|tut weh|\bpain\w*|\bhurt\w*|\bache\w*|\baching\b|\bsore\b|\baua\b/,
  mild: /\b(leicht\w*|etwas|bisschen|bissl|wenig|minimal\w*|mild\w*|slight\w*|a bit|a little|little|kleine\w*)\b/,
  help: /^(hilfe|help|\?|was kannst du|what can you do)$|\bwas kannst du\b|\bwie funktionierst du\b|\bwas kann ich (dich )?fragen\b|\bwhat can you do\b|\bwhat can i ask\b|\bhilfe\b|\bhelp\b|\bbefehle\b|\bcommands\b/,
  review: /\bwie (war|lief) (meine|die|diese|mein)\b|\bwas (habe|hab) ich\b.*\b(trainiert|gemacht|bewegt)\b|\b(meine|diese) woche\b|\bwochen(bilanz|rueckblick|statistik)\b|\b(statistik|bilanz|rueckblick|zusammenfassung|fortschritt|serie|streak)\b|\bhow (was|did) my\b|\bwhat did i (do|train)\b|\bmy (week|stats|progress|streak)\b|\bsummary\b|\bthis week\b.*\b(train|did)\b/,
  replace: /\b(statt|anstatt|stattdessen|anstelle|alternative\w*|ersatz|ersetze\w*|austausch\w*|tausch\w*|instead|replace\w*|swap\w*|substitut\w*)\b/,
  explain: /\b(erklaer\w*|erlaeuter\w*|wie geht|wie gehen|wie mache ich|wie macht man|wie fuehre ich|warum|wieso|weshalb|wozu|was bringt|was bringen|was ist|ausfuehrung|technik|explain\w*|how do i|how to|why|what is|what s|technique)\b/,
  plan: /\b(plan\w*|plane|erstell\w*|mach mir|gib mir|stell\w*|zusammenstell\w*|workout\w*|training|trainier\w*|einheit|pause|pausen|routine|session|uebung\w*|bewegen|bewegung|build|create|give me|make me|suggest|need|brauche|moechte|will)\b/,
};

const LIMIT_PARTS: { rx: RegExp; tags: Tag[] }[] = [
  { rx: /knie|knee/, tags: ["knie_schonen"] },
  { rx: /ruecken|kreuz|lws|back|wirbelsaeule|spine/, tags: ["keine_rumpfbeuge"] },
  { rx: /schulter|shoulder/, tags: ["schulter_schonen"] },
  { rx: /handgelenk|wrist|haende|hand/, tags: ["handgelenke_schonen"] },
  { rx: /nacken|hals|neck/, tags: ["nacken_sanft"] },
  { rx: /(^|\s)(gelenk\w*|joints?)\b/, tags: ["knie_schonen", "keine_schnellen"] },
];
const BODY_WORD = "(knie|kniee|knien|knees?|ruecken|kreuz|lws|wirbelsaeule|back|spine|schultern?|shoulders?|handgelenke?n?|haende|hands?|wrists?|nacken|hals|neck|gelenke?|joints?)";
const LIMIT_PHRASES: RegExp[] = [
  new RegExp(`\\b(?:(?:mein|meine|meinen|die|den|das|my|the)\\s+)?${BODY_WORD}\\s+(?:etwas\\s+|bitte\\s+|ein bisschen\\s+)?(schonen|schonend|entlasten|schonung)\\b`, "g"),
  new RegExp(`\\b(schone|schon|entlaste)\\s+(?:(?:mein|meine|meinen|die|den|das)\\s+)?${BODY_WORD}\\b`, "g"),
  /\b(knie|ruecken|schulter|handgelenk|nacken|gelenk)\w*schonend\w*\b/g,
  new RegExp(`\\b(?:go easy on|easy on|protect|spare|mind)\\s+(?:my\\s+|the\\s+)?${BODY_WORD}\\b`, "g"),
  new RegExp(`\\b(?:bad|weak|sore|stiff|empfindlich\\w*|schwache\\w*)\\s+${BODY_WORD}\\b`, "g"),
  new RegExp(`\\b${BODY_WORD}\\s*(?:friendly)\\b`, "g"),
  new RegExp(`\\bohne\\s+(?:belastung\\s+(?:fuer|der|des|auf)\\s+(?:die|den|das)?\\s*)${BODY_WORD}\\b`, "g"),
];
const EXTRA_LIMITS: { rx: RegExp; tag: Tag }[] = [
  { rx: /\b(ohne (springen|spruenge|sprung)|keine spruenge|nicht springen|kein springen|no jump\w*|without jump\w*|leise)\b/, tag: "keine_schnellen" },
  { rx: /\b(nicht knien|ohne knien|kein knien|no kneeling)\b/, tag: "nicht_knien" },
  { rx: /\b(nicht auf den boden|ohne boden|kein boden|keine bodenuebung\w*|no floor|not on the floor)\b/, tag: "kein_boden" },
  { rx: /\b(kein ueberkopf|keine ueberkopf\w*|nicht ueber (den )?kopf|no overhead)\b/, tag: "kein_ueberkopf" },
  { rx: /\b(kein einbeinstand|ohne einbeinstand|no single leg)\b/, tag: "kein_einbeinstand" },
];

/** Einschränkungen („Knie schonen“) erkennen; liefert Tags und den Text ohne diese Phrasen. */
export function parseLimitations(n: string): { tags: Tag[]; rest: string } {
  const tags = new Set<Tag>();
  let rest = ` ${n} `;
  for (const rx of LIMIT_PHRASES) {
    rest = rest.replace(rx, (m) => { LIMIT_PARTS.forEach((p) => { if (p.rx.test(m)) p.tags.forEach((g) => tags.add(g)); }); return " "; });
  }
  for (const x of EXTRA_LIMITS) if (x.rx.test(rest)) { tags.add(x.tag); rest = rest.replace(x.rx, " "); }
  if (tags.has("schulter_schonen")) tags.add("kein_ueberkopf");
  return { tags: [...tags], rest: rest.replace(/\s+/g, " ").trim() };
}

const FOCUS_RX: { f: BodyFocus; rx: RegExp }[] = [
  { f: "nacken", rx: /\b(nacken\w*|hals|neck)\b/ },
  { f: "schulter", rx: /\b(schulter\w*|shoulders?)\b/ },
  { f: "handgelenke", rx: /\b(handgelenk\w*|unterarm\w*|haende|finger|fingern|wrists?|forearms?|hands|fingers)\b/ },
  { f: "core", rx: /\b(core|bauch\w*|rumpf\w*|abs|sixpack|six pack|plank)\b/ },
  { f: "ruecken", rx: /\b(ruecken\w*|kreuz|back)\b/ },
  { f: "brust", rx: /\b(brust|chest)\b/ },
  { f: "oberkoerper", rx: /\b(oberkoerper\w*|upper body|arme|arms?)\b/ },
  { f: "huefte", rx: /\b(huefte\w*|hip|hips)\b/ },
  { f: "beine", rx: /\b(bein\w*|unterkoerper\w*|oberschenkel\w*|gesaess|po|legs?|lower body|glutes?|waden?)\b/ },
  { f: "ganzkoerper", rx: /\b(ganzkoerper\w*|ganzen koerper|ganzer koerper|full body|whole body|total body)\b/ },
];
const MOBILITY_RX = /\b(mobility|mobil|mobilisation|mobilisier\w*|beweglich\w*|dehn\w*|stretch\w*|lockern|lockerung|flexib\w*|yoga)\b/;

function parseFocus(rest: string): { focus?: BodyFocus; mobility: boolean } {
  let best: { f: BodyFocus; at: number } | null = null;
  for (const { f, rx } of FOCUS_RX) {
    const m = rx.exec(rest);
    if (m && (!best || m.index < best.at)) best = { f, at: m.index };
  }
  const mobility = MOBILITY_RX.test(rest);
  return { focus: best?.f ?? (mobility ? "mobility" : undefined), mobility };
}

function parseEquipment(n: string): EquipWish | undefined {
  if (/\b(ohne (geraete?|equipment|hilfsmittel|hanteln?|gewichte?)|keine (geraete|hilfsmittel|hanteln|gewichte)|nur (mit )?(dem )?(eigenen )?koerpergewicht|koerpergewicht|eigengewicht|bodyweight|body weight|no equipment|without equipment|no weights|without weights|ohne alles)\b/.test(n)) return "none";
  if (/\b(kurzhantel\w*|hanteln?|dumbbells?)\b/.test(n)) return "dumbbells";
  if (/\b(kettlebell\w*)\b/.test(n)) return "kettlebell";
  if (/\b(theraband|widerstandsband|gummiband|band|resistance band)\b/.test(n)) return "band";
  return undefined;
}

function parseIntensity(n: string): IntensityWish | undefined {
  if (/\b(hart|harte\w*|intensiv\w*|anstrengend\w*|fordernd\w*|power|knackig\w*|auspowern|schwitzen|hard|intense|tough|challenging|sweaty)\b/.test(n)) return "hart";
  if (/\b(leicht|leichte|leichtes|leichten|locker|lockere|lockeres|lockeren|sanft\w*|ruhig\w*|entspannt\w*|easy|gentle|light|relaxed)\b/.test(n)) return "leicht";
  if (/\b(normal|mittel|moderat\w*|moderate|medium)\b/.test(n)) return "normal";
  return undefined;
}

function parseGoal(n: string): GGoal | undefined {
  if (/\bhyrox\b/.test(n)) return "hyrox";
  if (/\b(hiit|intervall\w*|interval\w*|tabata|cardio|ausdauer|kondition|endurance|conditioning)\b/.test(n)) return "hiit";
  if (/\b(muskelaufbau|aufbau|hypertroph\w*|muscle building|build muscle)\b/.test(n)) return "aufbau";
  if (/\b(kraft|maximalkraft|strength)\b/.test(n)) return "kraft";
  return undefined;
}

function parseArea(n: string): Area | undefined {
  if (/\b(buero|office|schreibtisch|desk|arbeitsplatz|am platz|im meeting|meeting)\b/.test(n)) return "buero";
  if (/\b(studio|gym|fitnessstudio|langhantel|maschinen?|machines?|barbell)\b/.test(n)) return "studio";
  if (/\b(pause|pausen|kurzpause|break|zwischendurch|sitzend|im sitzen|seated)\b/.test(n)) return "buero";
  if (/\b(workout|kraft|hiit|hyrox|muskelaufbau|strength)\b/.test(n)) return "studio";
  return undefined;
}

function slotsOf(text: string, n: string): { p: Parsed; rest: string } {
  const lim = parseLimitations(n);
  const { focus, mobility } = parseFocus(lim.rest);
  const p: Parsed = {
    intent: "unknown", minutes: parseMinutes(text), area: parseArea(n), focus, mobility, equipment: parseEquipment(n), intensity: parseIntensity(lim.rest),
    limitations: lim.tags, goal: parseGoal(n), discreet: /\b(unauffaellig\w*|diskret\w*|im meeting|discreet\w*|in a meeting)\b/.test(n),
  };
  return { p, rest: lim.rest };
}

/** Nur die Angaben (Dauer, Bereich, Fokus, Geräte, Intensität, Einschränkungen, Ziel) – ohne Absicht und ohne Übungssuche. */
export function parseSlots(text: string): Parsed {
  return slotsOf(text, norm(text)).p;
}

/** Nur die Analyse – ohne Antwort. */
export function parse(text: string): Parsed {
  const n = norm(text);
  const { p, rest } = slotsOf(text, n);
  const lim = { tags: p.limitations, rest };
  const wantsPlan = RX.plan.test(n) || p.minutes != null || !!p.focus || !!p.equipment || p.limitations.length > 0;
  if (RX.red.test(n)) { p.intent = "safety"; p.safety = "red"; return p; }
  if (RX.medical.test(n)) { p.intent = "safety"; p.safety = "medical"; return p; }
  if (RX.pain.test(n)) { p.intent = "safety"; p.safety = RX.mild.test(n) ? "mild" : "caution"; return p; }
  if (RX.help.test(n) && !RX.replace.test(n)) { p.intent = "help"; return p; }
  if (RX.review.test(n)) { p.intent = "review"; return p; }
  if (RX.replace.test(n)) { p.intent = "replace"; p.query = replaceQuery(lim.rest); return p; }
  if (RX.explain.test(n)) {
    const q = explainQuery(lim.rest);
    p.why = /\b(warum|wieso|weshalb|wozu|was bringt|was bringen|why)\b/.test(n);
    if (q && findExercise(q)) { p.intent = "explain"; p.query = q; return p; }
    if (!wantsPlan) { p.intent = "explain"; p.query = q; return p; }
  }
  if (wantsPlan) { p.intent = "plan"; return p; }
  if (findExercise(lim.rest, undefined, 0.85)) { p.intent = "explain"; p.query = lim.rest; return p; }
  return p;
}

/* ───────── Übungssuche (unscharf, umlaut-unabhängig) ───────── */

const STOP = new Set([
  "der", "die", "das", "den", "dem", "des", "ein", "eine", "einen", "einem", "einer", "mir", "mich", "ich", "du", "bitte", "was", "kann", "koennte", "machen", "mache", "macht", "man",
  "statt", "anstatt", "stattdessen", "anstelle", "von", "zu", "fuer", "alternative", "alternativen", "ersatz", "ersetzen", "ersetze", "tauschen", "austauschen", "uebung", "uebungen",
  "erklaer", "erklaere", "erklaeren", "erklaert", "erlaeutere", "wie", "geht", "gehen", "warum", "wieso", "weshalb", "wozu", "bringt", "bringen", "ist", "sind", "soll", "sollte", "ausfuehrung", "technik",
  "richtig", "genau", "mal", "noch", "und", "oder", "mit", "bei", "im", "in", "am", "an", "auf", "nicht", "kein", "keine", "gut", "gute", "besser", "fuehre", "aus", "mag", "habe", "hab", "gibt", "es",
  "the", "a", "an", "for", "to", "of", "me", "my", "please", "what", "can", "could", "i", "do", "does", "how", "why", "is", "explain", "instead", "alternative", "alternatives", "replace", "swap",
  "exercise", "exercises", "instead", "with", "something", "else", "other", "some", "give", "show", "tell", "about", "doing", "kineo", "frag", "hey", "hallo", "hi",
]);
const stem = (w: string) => (w.length > 4 ? w.replace(/(en|er|es|e|n|s)$/, "") : w);
export const tokens = (s: string) => norm(s).split(" ").filter((w) => w.length >= 3 && !STOP.has(w)).map(stem);

const LEV_ROW = new Int32Array(64);
function lev(a: string, b: string): number {
  const dp = b.length < LEV_ROW.length ? LEV_ROW : new Int32Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) dp[j] = j;
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0]; dp[0] = i;
    for (let j = 1; j <= b.length; j++) { const tmp = dp[j]; dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = tmp; }
  }
  return dp[b.length];
}
function tokSim(q: string, n: string): number {
  if (q === n) return 1;
  if (q.length >= 4 && n.length >= 4 && (n.startsWith(q) || q.startsWith(n))) return 0.9;
  if (q.length >= 5 && n.includes(q)) return 0.75;
  if (n.length >= 5 && q.includes(n)) return 0.6;
  const max = Math.max(q.length, n.length);
  // Die Distanz ist mindestens der Längenunterschied – reicht der schon zum Verwerfen, entfällt die Rechnung.
  if (1 - Math.abs(q.length - n.length) / max < 0.75) return 0;
  const r = 1 - lev(q, n) / max;
  return r >= 0.75 ? r * 0.8 : 0;
}
const NAME_TOK = new Map<string, string[]>();
/** Namens-Tokens einmal berechnen und merken (nur Beschleunigung, gleiches Ergebnis). */
function nameTokens(name: string): string[] {
  let nt = NAME_TOK.get(name);
  if (!nt) { nt = norm(name).split(" ").filter((w) => w.length >= 2).map(stem); NAME_TOK.set(name, nt); }
  return nt;
}
function nameScore(qt: string[], name: string): number {
  const nt = nameTokens(name);
  if (!qt.length || !nt.length) return 0;
  let sum = 0; const used = new Set<number>();
  for (const q of qt) {
    let best = 0, bi = -1;
    nt.forEach((n, k) => { const s = tokSim(q, n); if (s > best) { best = s; bi = k; } });
    sum += best; if (bi >= 0 && best > 0) used.add(bi);
  }
  return sum / qt.length + 0.25 * (used.size / nt.length);
}

export type Found = { area: "buero"; ex: Exercise; score: number } | { area: "studio"; ex: GymEx; score: number };

/** Beste Übung zum Suchtext aus Büro- und Studio-Bibliothek. */
const FIND_MEMO = new Map<string, Found | null>();
export function findExercise(query: string, prefer?: Area, min = 0.62): Found | null {
  const key = `${prefer ?? ""}|${min}|${query}`;
  const hit = FIND_MEMO.get(key);
  if (hit !== undefined) return hit;
  const r = findExerciseUncached(query, prefer, min);
  if (FIND_MEMO.size > 500) FIND_MEMO.clear();
  FIND_MEMO.set(key, r);
  return r;
}
function findExerciseUncached(query: string, prefer: Area | undefined, min: number): Found | null {
  const qt = tokens(query);
  if (!qt.length) return null;
  let best: Found | null = null;
  const bonus = (a: Area) => (prefer === a ? 0.04 : 0);
  for (const ex of EXERCISES) {
    const s = Math.max(nameScore(qt, ex.de), nameScore(qt, ex.en)) + bonus("buero");
    if (!best || s > best.score) best = { area: "buero", ex, score: s };
  }
  for (const ex of GYM) {
    const s = Math.max(nameScore(qt, ex.de), nameScore(qt, ex.en)) + bonus("studio");
    if (!best || s > best.score) best = { area: "studio", ex, score: s };
  }
  return best && best.score >= min ? best : null;
}

export function replaceQuery(rest: string): string {
  const m = /\b(?:alternative\w* (?:zu|zur|zum|fuer|for|to)|ersatz fuer|anstelle von|anstelle|anstatt|statt|instead of|replace(?:ment for)?|swap(?: out)?|substitute(?: for)?)\s+(.+)$/.exec(rest);
  if (m && tokens(m[1]).length) return m[1];
  const before = /^(.+?)\s+(?:ersetzen|ersetze|austauschen|tauschen|stattdessen|replace|swap)\b/.exec(rest);
  if (before && tokens(before[1]).length) return before[1];
  return rest;
}
export function explainQuery(rest: string): string {
  return rest.replace(/\b(erklaer\w*|erlaeuter\w*|wie geht|wie gehen|wie mache ich|wie macht man|wie fuehre ich|warum|wieso|weshalb|wozu|was bringt|was bringen|was ist|explain\w*|how do i do|how do i|how to do|how to|why|what is|what s)\b/g, " ").replace(/\s+/g, " ").trim();
}

/* ───────── Hilfen ───────── */

const gName = (ex: GymEx) => (getLang() === "en" ? ex.en : ex.de);
const muscleName = (m: Muscle) => MUSCLE_LABEL[m][getLang() === "en" ? 1 : 0];
const list = (a: string[]) => (a.length <= 1 ? a.join("") : `${a.slice(0, -1).join(", ")} ${t("und")} ${a[a.length - 1]}`);
const uniq = <T,>(a: T[]) => [...new Set(a)];
const mins = (secs: number) => Math.max(1, Math.round(secs / 60));

export function focusLabel(f: BodyFocus): string {
  switch (f) {
    case "ruecken": return t("Rücken");
    case "nacken": return t("Nacken");
    case "schulter": return t("Schultern");
    case "beine": return t("Beine");
    case "core": return t("Bauch & Rumpf");
    case "oberkoerper": return t("Oberkörper");
    case "ganzkoerper": return t("Ganzkörper");
    case "mobility": return t("Mobility");
    case "huefte": return t("Hüfte");
    case "handgelenke": return t("Handgelenke");
    case "brust": return t("Brust");
  }
}

export const BUERO_REGION: Record<BodyFocus, Region> = {
  ruecken: "ruecken", nacken: "nacken", schulter: "schultern", beine: "beine", core: "ruecken", oberkoerper: "schultern", ganzkoerper: "ganzkoerper",
  mobility: "ganzkoerper", huefte: "huefte", handgelenke: "handgelenke", brust: "bws",
};
const STUDIO_FOCUS: Partial<Record<BodyFocus, GFocus>> = {
  ruecken: "pull", nacken: "ober", schulter: "ober", beine: "unter", huefte: "unter", oberkoerper: "ober", brust: "push", ganzkoerper: "ganz", handgelenke: "ober",
};

export function decideArea(p: Parsed, ctx: AssistantContext): Area {
  if (p.area) return p.area;
  if (p.discreet) return "buero";
  if (p.goal) return "studio";
  if (p.minutes != null && p.minutes >= 25) return "studio";
  if (p.minutes != null && p.minutes <= 10) return "buero";
  return ctx.mode;
}

const safetyNote = () => t("Allgemeine Empfehlung: Bewege dich nur im schmerzfreien Bereich und hör bei Schmerzen auf.");

/* ───────── Plan: Büro (Routinen-Generator) ───────── */

function bueroInput(p: Parsed, ctx: AssistantContext, minutes: number): GenInput {
  const region = BUERO_REGION[p.focus ?? "ganzkoerper"];
  const hard = p.intensity === "hart", easy = p.intensity === "leicht";
  const equipment: Equip[] = p.equipment === "none" ? [] : p.equipment === "dumbbells" ? ["hantel"] : p.equipment === "band" ? ["band"] : p.equipment === "kettlebell" ? ["kettlebell"] : ctx.profile.equipment;
  const exclusions = uniq([...ctx.profile.exclusions, ...p.limitations]);
  const goal: GenInput["goal"] = p.mobility ? "mobil" : hard && !p.limitations.length ? "power" : p.focus === "core" ? "kraft" : undefined;
  return {
    minutes, focus: region, posMode: p.discreet ? "sitzen" : ctx.profile.posMode,
    intensity: easy ? 1 : hard ? 3 : p.intensity === "normal" ? 2 : ctx.intensity,
    energy: hard ? "munter" : "normal", equipment, chairStable: ctx.profile.chairStable, exclusions, blocked: ctx.blocked,
    experience: ctx.profile.experience, floorOk: ctx.profile.floorOk && !exclusions.includes("kein_boden"), recent: [], seed: ctx.seed ?? Math.floor(Math.random() * 1e6),
    regionCap: ctx.regionCap, discreet: p.discreet || undefined, goal,
    weekRegions: region === "ganzkoerper" ? weekRegionsOf(ctx) : undefined,
  };
}

function weekRegionsOf(ctx: AssistantContext): Region[] {
  const now = (ctx.now ?? new Date()).getTime();
  return uniq(ctx.history.filter((h) => h.completed && now - new Date(h.at).getTime() < 7 * 864e5)
    .flatMap((h) => h.ids.flatMap((id) => EXERCISES.find((e) => e.id === id)?.regions ?? [])));
}

function bueroPlan(p: Parsed, ctx: AssistantContext): PlanDetails {
  const want = p.minutes ?? 3;
  const minutes = Math.max(2, Math.min(20, Math.round(want)));
  const notes: string[] = [];
  if (want > 20) notes.push(t("Bewegungspausen dauern höchstens 20 Minuten – für mehr sag „Studio“."));
  const input = bueroInput(p, ctx, minutes);
  let r = generate(input);
  // Bei zu wenig passenden Übungen: Intensität eine Stufe öffnen, damit die Dauer passt (Ausschlüsse bleiben)
  if (r.totalSecs < r.targetSecs * 0.8 && input.intensity < 3 && p.intensity !== "leicht") {
    const r2 = generate({ ...input, intensity: (input.intensity + 1) as 1 | 2 | 3 });
    if (r2.totalSecs > r.totalSecs) r = r2;
  }
  const region = input.focus;
  const title = t("Bewegungspause · {min} Minuten · {focus}", { min: minutes, focus: p.focus ? focusLabel(p.focus) : input.goal === "mobil" ? t("Mobility") : regionLabel(region) });
  return {
    type: "plan", area: "buero", title, totalSecs: r.totalSecs, targetSecs: r.targetSecs, routine: r,
    items: r.items.map((it) => ({ id: it.ex.id, name: exName(it.ex), secs: it.total, detail: `${it.secs} s${it.ex.bilateral ? ` · ${t("beide Seiten")}` : ""}` })),
    notes: [...notes, ...r.notes.map(genText)],
  };
}

/* ───────── Plan: Studio (Workout-Generator) ───────── */

const workSets = (it: WItem) => (it.kind === "sets" ? it.sets.filter((s) => !s.warm).length : 0);
const estW = (items: WItem[]) => items.reduce((a, x) => a + estItem(x), 0);

/** Workout an die gewünschte Dauer anpassen: Sätze/Runden kürzen oder ergänzen (Reihenfolge und Übungen bleiben). */
export function fitWorkout(w: Workout, minutes: number): Workout {
  const target = minutes * 60;
  const items: WItem[] = w.items.map((x) => (x.kind === "sets" ? { ...x, sets: x.sets.map((s) => ({ ...s })) } : x.kind === "timed" ? { ...x, exIds: [...x.exIds] } : { ...x }));
  for (let g = 0; g < 80 && estW(items) > target * 1.1; g++) {
    const sets = items.filter((x) => workSets(x) > 1).sort((a, b) => workSets(b) - workSets(a))[0];
    if (sets && sets.kind === "sets" && workSets(sets) > 2) { const k = sets.sets.map((s) => !!s.warm).lastIndexOf(false); sets.sets.splice(k, 1); continue; }
    const timed = items.filter((x): x is Extract<WItem, { kind: "timed" }> => x.kind === "timed" && x.rounds > 1 && x.phase === "main").sort((a, b) => b.rounds * b.workSec - a.rounds * a.workSec)[0];
    if (timed && timed.rounds > 2) { timed.rounds--; continue; }
    const warm = items.find((x): x is Extract<WItem, { kind: "timed" }> => x.kind === "timed" && x.phase === "warm" && x.rounds === 1 && x.workSec > 120);
    if (warm) { warm.workSec -= 60; continue; }
    const coolIdx = items.findIndex((x) => x.kind === "timed" && x.phase === "cool");
    if (coolIdx >= 0 && items.length > 2) { items.splice(coolIdx, 1); continue; }
    if (sets && sets.kind === "sets") { const k = sets.sets.map((s) => !!s.warm).lastIndexOf(false); sets.sets.splice(k, 1); continue; }
    if (timed && timed.rounds > 1) { timed.rounds--; continue; }
    const lastSets = items.map((x) => x.kind).lastIndexOf("sets");
    if (lastSets >= 0 && items.filter((x) => x.kind === "sets").length > 1) { items.splice(lastSets, 1); continue; }
    break;
  }
  for (let g = 0; g < 80 && estW(items) < target * 0.9; g++) {
    const sets = items.filter((x) => x.kind === "sets" && workSets(x) < 5).sort((a, b) => workSets(a) - workSets(b))[0];
    if (sets && sets.kind === "sets") { const last = [...sets.sets].reverse().find((s) => !s.warm) ?? sets.sets[sets.sets.length - 1]; sets.sets.push({ ...last, done: false, warm: false }); continue; }
    const timed = items.find((x): x is Extract<WItem, { kind: "timed" }> => x.kind === "timed" && x.phase === "main" && x.rounds < 40);
    if (timed) { timed.rounds += Math.max(1, Math.min(timed.exIds.length, 4)); continue; }
    break;
  }
  return { ...w, items, minutes };
}

function studioPlan(p: Parsed, ctx: AssistantContext): PlanDetails {
  const gym = ctx.gym;
  const prefs = gym.prefs;
  const restricted = !!gym.health?.flags && !gym.health?.cleared;
  let goal: GGoal = p.goal ?? (p.mobility || p.focus === "mobility" ? "mobil" : p.focus === "core" ? "core" : p.focus ? "fitness" : prefs.goal);
  if (restricted && (goal === "hiit" || goal === "hyrox")) goal = "fitness";
  const focus: GFocus = (p.focus && STUDIO_FOCUS[p.focus]) ?? (prefs.focus === "auto" ? suggestFocus(gym.sessions).focus : prefs.focus);
  const want: GIntensity = restricted || p.intensity === "leicht" ? "locker" : p.intensity === "hart" ? "hart" : p.intensity === "normal" ? "normal" : prefs.intensity;
  const phase = blockPhase(gym.block, ctx.now ?? new Date());
  const ready = readinessEffect(readinessToday(gym.readiness));
  const intensity = restricted ? "locker" : intensityFor(want, phase, ready);
  const equipment: GEquip[] = p.equipment === "none" ? ["koerper"] : p.equipment === "dumbbells" ? ["kurzhantel"] : p.equipment === "band" ? ["band"] : p.equipment === "kettlebell" ? ["kettlebell"] : prefs.equipment;
  const exclusions = uniq([...ctx.profile.exclusions, ...p.limitations]);
  const minutes = Math.max(10, Math.min(120, Math.round(p.minutes ?? (goal === "core" ? 20 : prefs.minutes))));
  const seed0 = ctx.seed ?? Math.floor(Math.random() * 1e6);
  const make = (m: number, seed: number) => adjustWorkout(generateWorkout({
    goal, focus, minutes: m, intensity, level: ctx.profile.experience, equipment, exclusions, skip: prefs.skip, sessions: gym.sessions, seed, hyroxDiv: prefs.hyroxDiv,
    mobPrep: prefs.mobPrep !== false, absFinisher: false, variant: goal === "core" ? "auto" : undefined,
  }), { phase, readiness: ready, erg: prefs.erg, sessions: gym.sessions });
  // Generator nutzen, Dauer prüfen und bei Bedarf über Minuten-Vorgabe und Startwert nachjustieren
  let best = make(minutes, seed0);
  let off = Math.abs(estW(best.items) - minutes * 60);
  let m = minutes;
  for (let k = 1; k <= 5 && off > minutes * 60 * 0.12; k++) {
    m = Math.max(10, Math.round(m * (minutes * 60) / Math.max(60, estW(best.items))));
    const w = make(m, seed0 + k);
    const o = Math.abs(estW(w.items) - minutes * 60);
    if (o < off) { best = w; off = o; }
  }
  const w = fitWorkout({ ...best, minutes }, minutes);
  const total = Math.round(estW(w.items));
  const notes: string[] = [...w.why.slice(0, 2)];
  if (restricted) notes.unshift(t("Laut deinem Gesundheits-Check bleibt es vorerst locker."));
  return {
    type: "plan", area: "studio", title: w.title, totalSecs: total, targetSecs: minutes * 60, workout: w,
    items: w.items.map((it, k) => studioItem(it, k)), notes,
  };
}

function studioItem(it: WItem, k: number): PlanItem {
  const secs = Math.round(estItem(it));
  if (it.kind === "sets") {
    const ex = gById(it.exId);
    const unit = ex?.unit === "sek" ? " s" : ex?.unit === "m" ? " m" : "";
    return { id: it.exId, name: ex ? gName(ex) : it.exId, secs, detail: `${workSets(it)} × ${it.lo}–${it.hi}${unit}` };
  }
  if (it.kind === "timed") {
    const names = uniq(it.exIds).map((id) => gById(id)).filter((x): x is GymEx => !!x).slice(0, 4).map(gName);
    return { id: `timed-${k}`, name: names.length ? `${it.title}: ${names.join(", ")}` : it.title, secs, detail: it.rounds > 1 ? `${it.rounds} × ${it.workSec} s` : `${mins(it.workSec)} ${t("Min")}` };
  }
  const ex = gById(it.exId);
  return { id: it.exId, name: ex ? gName(ex) : it.exId, secs, detail: `${it.runM ? `${it.runM} m + ` : ""}${it.amount} ${it.unit}` };
}

export function planResult(p: Parsed, ctx: AssistantContext, notice?: string): AssistantResult {
  const area = decideArea(p, ctx);
  const plan = area === "studio" ? studioPlan(p, ctx) : bueroPlan(p, ctx);
  const ids = plan.area === "buero" ? plan.items.map((x) => x.id) : undefined;
  const n = plan.workout ? uniq(plan.workout.items.flatMap((it) => (it.kind === "timed" ? it.exIds : [it.exId]))).length : plan.items.length;
  const lead = t("{title}: {n} Übungen, etwa {min} Minuten.", { title: plan.title, n, min: mins(plan.totalSecs) });
  const tail = notice ?? (p.limitations.length ? safetyNote() : t("Tippe auf Starten, wenn es passt."));
  return {
    kind: "plan", source: "allgemein", parsed: p, text: `${lead} ${tail}`,
    details: { ...plan, notes: [...(p.limitations.length ? [t("Berücksichtigt: {tags}.", { tags: p.limitations.map(tagLabel).join(", ") })] : []), ...plan.notes] },
    actions: [
      { label: t("Starten"), run: "startPlan", payload: { area: plan.area, routine: plan.routine, workout: plan.workout } satisfies StartPlanPayload },
      { label: plan.area === "studio" ? t("Im Baukasten anpassen") : t("Im Baukasten bearbeiten"), run: "openBuilder", payload: { area: plan.area, ids } satisfies OpenBuilderPayload },
    ],
  };
}

/* ───────── Tauschen ───────── */

function bueroAlternatives(ex: Exercise, p: Parsed, ctx: AssistantContext): AltItem[] {
  const base = bueroInput(p, ctx, 5);
  const inp: GenInput = { ...base, intensity: Math.max(ex.int, ctx.intensity) as 1 | 2 | 3, experience: Math.max(ex.lvl, ctx.profile.experience) as 1 | 2 | 3, energy: "normal", discreet: undefined, posMode: p.discreet ? "sitzen" : "gemischt" };
  const d = DETAILS[ex.id];
  const own = tokens(ex.de);
  return EXERCISES.filter((e) => e.id !== ex.id && !hardExclusion(e, inp) && e.regions.some((r) => ex.regions.includes(r)) && (nameScore(own, e.de) < 0.6 || d?.easier === e.id || d?.harder === e.id))
    .map((e) => {
      const shared = e.regions.filter((r) => ex.regions.includes(r));
      const s = shared.length * 2 + (e.motion === ex.motion ? 2 : 0) + (e.cat === ex.cat ? 1 : 0) + (d?.easier === e.id || d?.harder === e.id ? 3 : 0) - Math.abs(e.int - ex.int) * 0.5 + (e.anim ? 0.1 : 0);
      const why = [t("gleiche Region: {r}", { r: shared.map(regionLabel).join(", ") }), e.motion === ex.motion ? t("ähnliche Bewegung") : "", d?.easier === e.id ? t("leichtere Variante") : d?.harder === e.id ? t("schwerere Variante") : ""].filter(Boolean).join(" · ");
      return { e, s, why };
    })
    .sort((a, b) => b.s - a.s).slice(0, 3)
    .map(({ e, why }) => ({ id: e.id, area: "buero" as const, name: exName(e), why }));
}

function studioAlternatives(ex: GymEx, p: Parsed, ctx: AssistantContext): AltItem[] {
  const prefs = ctx.gym.prefs;
  const equipment: GEquip[] = p.equipment === "none" ? ["koerper"] : p.equipment === "dumbbells" ? ["kurzhantel"] : p.equipment === "band" ? ["band"] : p.equipment === "kettlebell" ? ["kettlebell"] : prefs.equipment;
  const opts = { equipment, exclusions: uniq([...ctx.profile.exclusions, ...p.limitations]), level: Math.max(ex.lvl, ctx.profile.experience) as 1 | 2 | 3, skip: prefs.skip };
  const same = new Set(gymAlternatives(ex.id, opts).map((g) => g.id));
  const bw = ex.equip.every((q) => q === "koerper");
  // Varianten mit fast gleichem Namen („Burpees zur Weite“ statt „Burpees“) sind keine echte Alternative
  const own = tokens(ex.de);
  return GYM.filter((g) => g.id !== ex.id && available(g, opts) && nameScore(own, g.de) < 0.6 && (same.has(g.id) || (g.pattern !== "mobil" && g.muscles.some((m) => ex.muscles.includes(m)))))
    .map((g) => {
      const shared = g.muscles.filter((m) => ex.muscles.includes(m));
      const s = (same.has(g.id) ? 3 : 0) + (g.muscles[0] === ex.muscles[0] ? 2 : 0) + shared.length + (bw && g.equip.every((q) => q === "koerper") ? 1 : 0) - Math.abs(g.lvl - ex.lvl) * 0.3 + (g.compound === ex.compound ? 0.3 : 0);
      const why = [shared.length ? t("trainiert ebenfalls {m}", { m: list(shared.map(muscleName)) }) : "", same.has(g.id) ? t("gleiches Bewegungsmuster") : ""].filter(Boolean).join(" · ");
      return { g, s, why };
    })
    .sort((a, b) => b.s - a.s).slice(0, 3)
    .map(({ g, why }) => ({ id: g.id, area: "studio" as const, name: gName(g), why }));
}

export function replaceResult(p: Parsed, ctx: AssistantContext): AssistantResult {
  const f = p.query ? findExercise(p.query, p.area ?? ctx.mode) : null;
  if (!f) return { kind: "replace", source: "allgemein", parsed: p, text: t("Diese Übung habe ich nicht gefunden. Nenne mir den Namen so, wie er in der Übungsbibliothek steht."), details: helpDetails() };
  const name = f.area === "buero" ? exName(f.ex) : gName(f.ex);
  const items = f.area === "buero" ? bueroAlternatives(f.ex, p, ctx) : studioAlternatives(f.ex, p, ctx);
  const considered = p.limitations.map(tagLabel);
  if (!items.length) return { kind: "replace", source: "allgemein", parsed: p, text: t("Für {name} habe ich mit deinen Einstellungen keine passende Alternative gefunden.", { name }), details: { type: "alternatives", original: { id: f.ex.id, area: f.area, name }, items, considered } };
  const text = `${t("Statt {name} passen zum Beispiel {list}.", { name, list: list(items.map((x) => x.name)) })}${considered.length ? ` ${t("Berücksichtigt: {tags}.", { tags: considered.join(", ") })}` : ""}`;
  return { kind: "replace", source: "allgemein", parsed: p, text, details: { type: "alternatives", original: { id: f.ex.id, area: f.area, name }, items, considered } };
}

/* ───────── Erklären ───────── */

function catWhy(cat: string): string {
  switch (cat) {
    case "Mobilisation": return t("Bringt Bewegung in Gelenke, die beim Sitzen steif werden.");
    case "Dehnung": return t("Löst Spannung in Muskeln, die beim langen Sitzen verkürzen.");
    case "leichte Kräftigung": return t("Kräftigt in kleinen Dosen – gut gegen Verspannungen und für eine stabile Haltung.");
    case "Kräftigung": return t("Fordernde Kräftigung für mehr Kraft im Alltag.");
    case "Aktivierung": return t("Bringt Kreislauf und Durchblutung in Schwung.");
    case "Haltungswechsel": return t("Unterbricht die Sitzhaltung und richtet dich auf.");
    case "Koordination": return t("Schult Gleichgewicht und Körpergefühl.");
    default: return t("Senkt die Anspannung und beruhigt den Atem.");
  }
}

/** Erklärung einer Übung aus den vorhandenen App-Daten (Schritte, Hinweis, Sicherheit, Atmung, Fehler). */
export function explainExercise(area: Area, id: string): ExerciseDetails | null {
  if (area === "buero") {
    const ex = EXERCISES.find((e) => e.id === id);
    if (!ex) return null;
    const d = detailFor(ex.id);
    const safety = [exSafety(ex), ex.contra.length ? t("Nicht geeignet bei: {tags}.", { tags: ex.contra.map(tagLabel).join(", ") }) : ""].filter((x): x is string => !!x);
    return {
      type: "exercise", id, area, name: exName(ex), cue: exCue(ex), steps: exSteps(ex), safety,
      /* Welle 10: zuerst die Wirkung der Übung, dann wobei sie hilft – Regionen und Kategorie danach */
      why: (() => {
        const eff = effectOf(ex.id);
        const base = [t("Wirkt auf: {regions}.", { regions: ex.regions.map(regionLabel).join(", ") }), `${catLabel(ex.cat)}: ${catWhy(ex.cat)}`];
        return eff ? [t(eff.text), t("Gut bei: {list}.", { list: eff.ctx.map((c) => t(CTX_LABEL[c])).join(", ") }), ...base] : base;
      })(),
      breath: d?.breath, errors: d?.errors, fix: d?.fix,
    };
  }
  const ex = gById(id);
  if (!ex) return null;
  const en = getLang() === "en" ? 1 : 0;
  return {
    type: "exercise", id, area, name: gName(ex), cue: en ? ex.cueEn : ex.cueDe, steps: PATTERN_STEPS[ex.pattern].map((s) => s[en]),
    safety: ex.contra.length ? [t("Nicht geeignet bei: {tags}.", { tags: ex.contra.map(tagLabel).join(", ") })] : [],
    why: [t("Trainiert vor allem {m}.", { m: list(ex.muscles.map(muscleName)) }), `${PATTERN_LABEL[ex.pattern][en]}: ${ex.compound ? t("Mehrgelenkübung – viele Muskeln auf einmal, effizient für Kraft.") : t("Isolationsübung – gezielt für einen Muskel.")}`],
  };
}

export function explainResult(p: Parsed, ctx: AssistantContext): AssistantResult {
  const f = p.query ? findExercise(p.query, p.area ?? ctx.mode) : null;
  const d = f ? explainExercise(f.area, f.ex.id) : null;
  if (!f || !d) return { kind: "explain", source: "allgemein", parsed: p, text: t("Diese Übung habe ich nicht gefunden. Nenne mir den Namen so, wie er in der Übungsbibliothek steht."), details: helpDetails() };
  const text = p.why ? `${d.name}: ${d.why[0]} ${d.cue}` : `${d.name}: ${d.cue} ${d.steps[0] ?? ""}`.trim();
  return {
    kind: "explain", source: "allgemein", parsed: p, text: clampSentences(text), details: d,
    actions: [{ label: f.area === "studio" ? t("In der Studio-Bibliothek ansehen") : t("In der Bibliothek ansehen"), run: "openExercise", payload: { area: f.area, id: f.ex.id } satisfies OpenExercisePayload }],
  };
}

/** Höchstens zwei Sätze (für Sprachausgabe). */
export function clampSentences(s: string, max = 2): string {
  const parts = s.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) ?? [s];
  return parts.slice(0, max).join("").trim();
}

/* ───────── Rückblick ───────── */

export function reviewResult(p: Parsed, ctx: AssistantContext): AssistantResult {
  const now = ctx.now ?? new Date();
  const ws = weekStart(now).getTime();
  const breaks = ctx.history.filter((h) => h.completed && new Date(h.at).getTime() >= ws);
  const bMin = Math.round(breaks.reduce((a, h) => a + (h.minutes || 0), 0));
  const sess = ctx.gym.sessions.filter((s) => new Date(s.at).getTime() >= ws);
  const sMin = Math.round(sess.reduce((a, s) => a + (s.minutes || 0), 0));
  const streak = workdayStreak(ctx.history, now);
  const count: Record<string, number> = {};
  AREA_GROUPS.forEach((g) => { count[g.label] = 0; });
  breaks.forEach((h) => h.ids.forEach((id) => { const ex = EXERCISES.find((e) => e.id === id); AREA_GROUPS.forEach((g) => { if (ex?.regions.some((r) => g.regions.includes(r))) count[g.label]++; }); }));
  const groups = Object.entries(count).sort((a, b) => b[1] - a[1]);
  const most: string[] = []; const least: string[] = [];
  if (breaks.length) { most.push(...groups.filter(([, v]) => v > 0 && v === groups[0][1]).map(([k]) => areaLabel(k))); least.push(...groups.filter(([, v]) => v === 0).slice(0, 3).map(([k]) => areaLabel(k))); }
  const ms = weeklySets(ctx.gym.sessions);
  const major: Muscle[] = ["brust", "ruecken", "schultern", "quadrizeps", "beinbeuger", "gesaess", "rumpf"];
  if (sess.length) {
    const top = (Object.entries(ms) as [Muscle, number][]).filter(([m, v]) => m !== "ausdauer" && v > 0).sort((a, b) => b[1] - a[1])[0];
    if (top) most.push(muscleName(top[0]));
    least.push(...major.filter((m) => (ms[m] ?? 0) < 0.5).slice(0, 2).map(muscleName));
  }
  const rows: StatRow[] = [
    { label: t("Bewegungspausen diese Woche"), value: `${breaks.length} / ${ctx.weeklyGoal}` },
    { label: t("Minuten in Pausen"), value: `${bMin}` },
    { label: t("Studio-Einheiten diese Woche"), value: `${sess.length}` },
    { label: t("Minuten im Studio"), value: `${sMin}` },
    { label: t("Serie (Arbeitstage)"), value: `${streak}` },
  ];
  const loc = getLang() === "en" ? "en-GB" : "de-DE";
  const recent = [
    ...ctx.history.filter((h) => h.completed).map((h) => ({ at: h.at, title: t("Bewegungspause"), minutes: h.minutes })),
    ...ctx.gym.sessions.map((s) => ({ at: s.at, title: s.title, minutes: s.minutes })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5)
    .map((x) => ({ when: new Date(x.at).toLocaleDateString(loc, { weekday: "short", day: "numeric", month: "short" }), title: x.title, minutes: Math.round(x.minutes) }));
  let text: string;
  if (!breaks.length && !sess.length) {
    text = recent.length ? t("Diese Woche ist noch nichts eingetragen. Zuletzt: {title} am {when}.", { title: recent[0].title, when: recent[0].when }) : t("Diese Woche ist noch nichts eingetragen. Starte mit einer kurzen Pause – zwei Minuten reichen.");
  } else {
    const first = t("Diese Woche: {b} Pausen mit {bm} Minuten und {s} Studio-Einheiten mit {sm} Minuten.", { b: breaks.length, bm: bMin, s: sess.length, sm: sMin });
    const second = most.length ? (least.length ? t("Am meisten: {most}. Zu kurz kam: {least}.", { most: list(uniq(most)), least: list(uniq(least)) }) : t("Am meisten: {most}.", { most: list(uniq(most)) })) : streak > 0 ? t("Deine Serie: {n} Arbeitstage.", { n: streak }) : "";
    text = clampSentences(`${first} ${second}`.trim(), 3);
    if ((text.match(/[.!?](\s|$)/g) ?? []).length > 2) text = `${first} ${least.length ? t("Zu kurz kam: {least}.", { least: list(uniq(least)) }) : t("Am meisten: {most}.", { most: list(uniq(most)) })}`;
  }
  return { kind: "review", source: "daten", parsed: p, text, details: { type: "stats", rows, most: uniq(most), least: uniq(least), recent } };
}

/* ───────── Hilfe & Sicherheit ───────── */

export function examples(): string[] {
  return [
    t("Plane mir 20 Minuten ohne Geräte, Rücken schonen"),
    t("Kurze Pause 3 Minuten Nacken"),
    t("Was statt Burpees?"),
    t("Wie war meine Woche?"),
  ];
}

export function helpDetails(): HelpDetails {
  return {
    type: "help",
    capabilities: [
      t("Pläne erstellen: Dauer, Bereich, Körperregion, Geräte und Einschränkungen"),
      t("Alternativen zu einer Übung vorschlagen"),
      t("Übungen erklären: Ablauf, Hinweise und Sicherheit"),
      t("Deine Woche zusammenfassen – aus den Daten auf diesem Gerät"),
    ],
    examples: examples(),
  };
}

export function safetyResult(p: Parsed, ctx: AssistantContext): AssistantResult {
  const level = p.safety ?? "caution";
  if (level === "red") {
    return {
      kind: "safety", source: "allgemein", parsed: p,
      text: t("Bitte hör sofort auf und trainiere jetzt nicht. Bei Brustschmerz, Atemnot, Schwindel oder akuten Schmerzen hol dir ärztliche Hilfe – im Notfall unter 112."),
      details: { type: "safety", level, points: [t("Ich kann keine Diagnose stellen."), t("Setz dich hin oder leg dich hin und bleib nicht allein."), t("Trainiere erst wieder, wenn die Beschwerden ärztlich abgeklärt sind.")] },
    };
  }
  if (level === "medical") {
    return {
      kind: "safety", source: "allgemein", parsed: p,
      text: t("Ich kann keine Diagnose stellen und keinen Plan für diese Situation erstellen. Bei Verletzung, nach einer OP, in der Schwangerschaft oder bei Krankheit sprich dein Training bitte vorher mit Ärztin, Arzt oder Physiotherapie ab."),
      details: { type: "safety", level, points: [t("Bei Fieber oder einem Infekt lieber pausieren."), t("Was dir freigegeben wurde, kannst du danach gezielt mit „schonen“ planen, zum Beispiel „Knie schonen“.")] },
    };
  }
  if (level === "mild") {
    const gentle: Parsed = { ...p, intent: "plan", area: "buero", intensity: "leicht", mobility: true, minutes: Math.min(5, p.minutes ?? 3), equipment: p.equipment ?? "none",
      limitations: uniq([...p.limitations, ...painTags(p)]) };
    const plan = bueroPlan(gentle, ctx);
    return {
      kind: "safety", source: "allgemein", parsed: p,
      text: t("Ich kann keine Diagnose stellen – bewege dich nur im schmerzfreien Bereich und hör auf, wenn es stärker wird. Hier ist eine sanfte Option."),
      details: { type: "safety", level, points: [t("Wenn die Beschwerden bleiben oder zunehmen, lass sie ärztlich abklären.")], plan },
      actions: [{ label: t("Sanft starten"), run: "startPlan", payload: { area: "buero", routine: plan.routine } satisfies StartPlanPayload }],
    };
  }
  return {
    kind: "safety", source: "allgemein", parsed: p,
    text: t("Ich kann keine Diagnose stellen. Bei anhaltenden oder starken Schmerzen lass das bitte ärztlich abklären."),
    details: { type: "safety", level, points: [t("Für leichte Beschwerden sag zum Beispiel „Nacken schonen“ – dann plane ich sanft und ohne Belastung für diese Stelle.")] },
  };
}

function painTags(p: Parsed): Tag[] {
  switch (p.focus) {
    case "nacken": return ["nacken_sanft"];
    case "schulter": return ["schulter_schonen", "kein_ueberkopf"];
    case "ruecken": case "core": return ["keine_rumpfbeuge"];
    case "beine": return ["knie_schonen"];
    case "handgelenke": return ["handgelenke_schonen"];
    default: return [];
  }
}

/* ───────── Einstieg ───────── */

/** Antwort auf freien Text (Deutsch oder Englisch). Ohne Kontext: lokale App-Daten. */
export function answer(text: string, ctx: AssistantContext = loadContext()): AssistantResult {
  const p = parse(text);
  let r: AssistantResult;
  switch (p.intent) {
    case "safety": r = safetyResult(p, ctx); break;
    case "help": r = { kind: "help", source: "allgemein", parsed: p, text: t("Ich plane Pausen und Workouts, schlage Alternativen vor, erkläre Übungen und fasse deine Woche zusammen. Alles läuft lokal auf diesem Gerät."), details: helpDetails() }; break;
    case "review": r = reviewResult(p, ctx); break;
    case "replace": r = replaceResult(p, ctx); break;
    case "explain": r = explainResult(p, ctx); break;
    case "plan": r = planResult(p, ctx); break;
    default: r = { kind: "unknown", source: "allgemein", parsed: p, text: t("Das habe ich nicht verstanden. Frag mich nach einem Plan, einer Alternative, einer Übung oder deiner Woche."), details: helpDetails() };
  }
  return { ...r, text: clampSentences(r.text) };
}

/** Erklärung direkt per ID (z. B. „Ansehen“ bei einer Alternative). */
export function answerExplain(area: Area, id: string): AssistantResult | null {
  const d = explainExercise(area, id);
  if (!d) return null;
  const p: Parsed = { intent: "explain", mobility: false, limitations: [], discreet: false, query: d.name };
  return {
    kind: "explain", source: "allgemein", parsed: p, text: clampSentences(`${d.name}: ${d.cue}`), details: d,
    actions: [{ label: area === "studio" ? t("In der Studio-Bibliothek ansehen") : t("In der Bibliothek ansehen"), run: "openExercise", payload: { area, id } satisfies OpenExercisePayload }],
  };
}
