// „Frag Kineo“ – Dialog-Engine über dem Kern-Assistenten (assistant.ts).
// Regelbasiert und lokal, ohne Sprachmodell und ohne Netzwerk: Normalisierung, Umgangssprache, Tippfehler-Toleranz,
// gewichtete Muster je Absicht, Angaben (Slots), Rückfragen bei Unklarheit, Folgefragen zum letzten Plan bzw. zur letzten Übung,
// Wissensfragen (assistant-kb.ts), Auswertungen aus den lokalen Daten und ein kleines Gedächtnis für Vorlieben.
import { AREA_GROUPS, EXERCISES, buildCustomRoutine, hardExclusion, type GenInput, type Region, type Tag } from "@/data/movelet";
import { GYM, MUSCLE_LABEL, gById, type GymEx, type Muscle } from "@/data/gym";
import {
  BUERO_REGION, RX, explainExercise, explainQuery, findExercise, focusLabel, helpDetails, loadContext, norm, parseLimitations, parseSlots, planResult,
  replaceQuery, replaceResult, reviewResult, safetyResult, tokens,
  type Area, type AssistantContext, type AssistantResult, type BodyFocus, type Found, type OpenBuilderPayload, type OpenExercisePayload, type Parsed,
  type PlanDetails, type SafetyLevel, type StartPlanPayload, type StatRow,
} from "@/lib/assistant";
import { KB, dlDist, kbAnswer, kbChip, kbSearch, typoBudget, type KbHit } from "@/lib/assistant-kb";
import { FOCUS_LABEL, e1rm, suggestFocus } from "@/lib/gym-gen";
import { readinessEffect, readinessToday } from "@/lib/gym-plan";
import { areaLabel as recAreaLabel, recoveryOf, type RecArea } from "@/lib/recovery";
import { weekReview } from "@/lib/week-review";
import { myProgramIds } from "@/lib/favorites";
import { TARGET } from "@/lib/gym-coach";
import { weekStart, workdayStreak } from "@/lib/achievements";
import { monthRecap } from "@/lib/month-recap";
import { CTX_LABEL, CTX_REGION, exercisesFor, type Ctx } from "@/data/effects";
import { BITE_KIND_LABEL, markBiteSeen, randomBite } from "@/data/knowledge";
import { PROGRAMS } from "@/data/programs";
import { DIMS, DIM_LABEL, DIM_PROGRAM, PROGRAM_DIMS, delta, isDue, latest, loadCheckins, pairFor, previous, scaleOf, topGain, weakest, type CheckIn } from "@/data/checkin";
import { areaLabel, exName, getLang, locale, t, tagLabel, tn } from "@/i18n";

/* ───────── Öffentliche Typen ───────── */

export interface BrainMemory {
  likes: string[]; dislikes: string[]; minutes?: number; area?: Area; notes: string[];
  /** Gemerkte Einschränkungen („ich habe Knieprobleme“) – fließen in jeden Plan ein */
  limits?: Tag[];
  /** Übungs-IDs, die nicht mehr vorkommen sollen (aus „ich mag keine …“) */
  blockIds?: string[];
}
export interface LastPlan { parsed: Parsed; area: Area; seed?: number; sitting?: boolean; reason?: string; start?: StartPlanPayload; title?: string }
export interface BrainState {
  turn: number; misses: number; last?: BrainReply; lastPlan?: LastPlan; pending?: { kind: string; options: string[] }; hintsShown: string[];
  /** Gedächtnis dieser Sitzung (wird zusätzlich lokal gespeichert, sofern möglich) */
  memory?: BrainMemory;
}
export const BRAIN_START: BrainState = { turn: 0, misses: 0, hintsShown: [] };

export type BrainRun = "startPlan" | "openExercise" | "openBuilder" | "navigate" | "setting" | "mode" | "quickStart" | "startLast" | "remember" | "openPanel" | "feedback" | "readiness";
/** Welle 14: Tagesform aus dem Gespräch („Muskelkater in den Beinen“, „schlecht geschlafen“) – nur die genannten Teile */
export interface ReadinessPayload { muscles?: 1 | 3 | 5; sore?: string[]; sleep?: 1 | 3 | 5 }
export interface BrainAction { label: string; run: BrainRun; payload: unknown }
export type NavTarget = "heute" | "uebungen" | "planen" | "fortschritt" | "profil" | "tr-start" | "tr-coach" | "tr-uebungen" | "tr-verlauf";
export interface NavPayload { to: NavTarget; /** Kapitel öffnen, z. B. „pl:gespeichert“ (Plan › Favoriten) */ chapter?: string }
export type SettingKey = "voice" | "sound" | "captions" | "theme" | "lang" | "effects" | "weeklyGoal" | "reminders" | "music" | "talk" | "haptics" | "wake" | "auszeit";
export interface SettingPayload { key: SettingKey; value: string | number | boolean }
export interface ModePayload { area: Area }
export interface QuickStartPayload { minutes: number; focus?: Region; discreet?: boolean }
export interface RememberPayload {
  dislike?: string; like?: string; exerciseId?: string; area?: Area;
  /** Alle Übungen, die gesperrt (bzw. bei `unblock` wieder freigegeben) werden sollen */
  ids?: string[]; unblock?: boolean; limits?: Tag[]; minutes?: number; forget?: boolean;
}
export interface BrainReply extends Omit<AssistantResult, "actions" | "kind"> {
  kind: string;
  actions?: BrainAction[];
  auto?: BrainAction;
  chips: string[];
  confidence: number;
  parts?: BrainReply[];
  answer?: { title: string; bullets: string[]; note?: string };
}
export interface BrainExtra { name?: string; hour?: number; playerActive?: boolean; prefs?: BrainMemory }

/* ───────── Gedächtnis ───────── */

const MEM_KEY = "kineo:brain:mem";
const emptyMemory = (): BrainMemory => ({ likes: [], dislikes: [], notes: [] });

export function loadMemory(): BrainMemory {
  try {
    const raw = JSON.parse(localStorage.getItem(MEM_KEY) ?? "null") as Partial<BrainMemory> | null;
    if (!raw || typeof raw !== "object") return emptyMemory();
    const arr = (x: unknown) => (Array.isArray(x) ? x.filter((v): v is string => typeof v === "string") : []);
    return {
      likes: arr(raw.likes), dislikes: arr(raw.dislikes), notes: arr(raw.notes), limits: arr(raw.limits) as Tag[], blockIds: arr(raw.blockIds),
      minutes: typeof raw.minutes === "number" ? raw.minutes : undefined, area: raw.area === "studio" || raw.area === "buero" ? raw.area : undefined,
    };
  } catch { return emptyMemory(); }
}
export function saveMemory(m: BrainMemory): void {
  try { localStorage.setItem(MEM_KEY, JSON.stringify(m)); } catch { /* kein Speicher */ }
}

/* ───────── Kleine Hilfen ───────── */

const uniq = <T,>(a: T[]) => [...new Set(a)];
const R = (src: string) => new RegExp(`\\b(?:${src})\\b`);
const RS = (src: string) => new RegExp(`^(?:${src})$`);
const firstName = (n?: string) => (n ?? "").trim().split(/\s+/)[0] || "";

/** Sätze trennen, ohne Dezimalzahlen („1,5“/„1.5“) zu zerteilen. */
function sentencesOf(s: string): string[] {
  const out: string[] = []; let cur = "";
  for (let i = 0; i < s.length; i++) {
    cur += s[i];
    if (".!?".includes(s[i]) && (i + 1 >= s.length || /\s/.test(s[i + 1]))) { if (cur.trim()) out.push(cur.trim()); cur = ""; }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
const clamp = (s: string, max = 2) => sentencesOf(s).slice(0, max).join(" ").trim();
const firstSentence = (s: string) => sentencesOf(s)[0] ?? s;

/* ───────── Lexikon (normalisierte Muster) ───────── */

const P = {
  planVerb: "plan|plane|planen|planst|plant|planung|planne\\w*|erstell\\w*|mach mir|mach uns|gib mir|stell mir|stelle mir|zusammenstell\\w*|zusammenstellen|mach (?:was|etwas|eine?n?)|ich brauche|brauche|brauch|ich will|ich moechte|moechte|haette gerne?|bau mir|empfiehl mir|build|create|give me|make me|suggest|i need|i want|generier\\w*|generate|organisier\\w*",
  planNoun: "pause|pausen|kurzpause|bewegungspause\\w*|workout\\w*|training\\w*|einheit|routine|session|uebungen|uebung|programm|zirkel|break|exercises?|circuit|bewegung|dehnpause|aktivpause|lockerung|something",
  start: "starte\\w*|start|starten|los|leg los|pause an|pausen an|mach\\w* (?:mal )?(?:ne|eine|die|nen) pause an|fang\\w* (?:\\w+ ){1,5}an|beginn\\w* (?:\\w+ ){1,4}an|lets go|let s go|go|auf gehts|auf geht s|beginn\\w*|begin|fang an|anfangen",
  now: "jetzt|sofort|direkt|gleich|now|right now|immediately",
  question: "^(?:was|wie|wann|warum|wieso|weshalb|welche\\w*|wo|wofuer|wozu|ist|sind|soll|sollte|darf|kann man|kann ich|brauche ich|hilft|bringt|what|how|when|why|which|where|is|are|should|do i|does|can i)\\b",
  me: "ich|mir|mich|mein\\w*|bin|hab|habe|i|me|my|i m|im",
  shorter: "kuerzer|weniger zeit|zu lang|shorter|less time|nicht so lang\\w*|knapper",
  longer: "laenger|mehr zeit|zu kurz|longer|more time|ausgedehnter",
  harder: "haerter|intensiver|anstrengender|schwerer|fordernder|mehr power|zu leicht|harder|more intense|tougher|knackiger|heftiger",
  easier: "leichter|lockerer|sanfter|einfacher|ruhiger|entspannter|zu hart|zu schwer|zu anstrengend|easier|gentler|lighter|softer|weniger intensiv",
  reroll: "nochmal|noch mal|noch einmal|andere uebungen|andere uebung|anderen plan|anderer plan|neu wuerfeln|neu mischen|was anderes|etwas anderes|noch einen|noch eine|neuer plan|neuen plan|another one|other exercises|different exercises|again|shuffle|reroll|abwechslung",
  discreet: "diskreter|unauffaelliger|diskret|unauffaellig|more discreet|discreet|im meeting",
  sitting: "im sitzen|sitzend|am platz|seated|sitting|auf dem stuhl|vom stuhl aus|ohne aufstehen|ohne aufzustehen|without standing up",
  forStudio: "fuers studio|fuer das studio|fuer studio|fuer s studio|fuers gym|fuer das gym|fuer s gym|for the gym|for gym|im studio|im gym",
  forOffice: "fuers buero|fuer das buero|fuer buero|fuer s buero|for the office|for office|im buero|am schreibtisch",
  focusShift: "anderer fokus|anderen fokus|lieber|mehr|stattdessen|eher|nur|instead|rather|focus on|fokus auf|fokus",
  why: "warum|wieso|weshalb|wozu|why|was bringt das|was bringt sie|was bringt es|begruendung|how come|wofuer",
  alt: "alternative\\w*|ersatz|statt\\w*|anstatt|andere variante|austausch\\w*|tausch\\w*|instead|replace\\w*|swap\\w*|substitut\\w*|was anderes",
  show: "zeig sie mir|zeig mir die|zeig es mir|zeig sie|zeig es|zeig mal|zeigen|zeig|show me|show it|show it to me|oeffne sie|oeffne es|open it|ansehen|anschauen|anzeigen",
  navVerb: "oeffne\\w*|zeig\\w*|geh zu\\w*|gehe zu\\w*|geh zum|gehe zum|geh zur|gehe zur|geh in|gehe in|wechsel\\w*|wechsle|navigier\\w*|bring mich|spring\\w*|aufrufen|rufe|open|show|go to|take me|switch to|wo finde ich|wo ist|wo sind|where is|where are|where can i find|zu den|zur|zum",
  yes: "ja|jo|jep|jap|jawohl|yes|yep|yeah|sure|gerne?|klar|na klar|einverstanden|ja bitte|ja gerne|ja klar|genau|richtig|stimmt|correct|right",
  no: "nein|ne|nee|noe|no|nope|lieber nicht|nicht jetzt|spaeter|abbrechen|abbruch|cancel|stopp|stop|egal|vergiss es|weder noch|keins|keine davon|none|nichts|nevermind|never mind",
  startOnly: "ja|jo|jep|ok|okay|gerne?|los|los gehts|los geht s|start|starten|starte|go|leg los|lets go|let s go|mach|machen wir|passt|auf gehts|auf geht s|yes|yep|yeah|sure|do it|klingt gut|sounds good|einverstanden|ja bitte|ja gerne|ja los|ok los|okay los|starte (?:es|ihn|sie|das|den plan|die pause|das workout|jetzt)|start it|start now|jetzt starten|jetzt los|go for it|starten bitte|dann los|na dann los|und los",
  recommend: "was soll ich (?:jetzt |heute |gerade |nun |als naechstes )?(?:im studio |im gym |im buero |am schreibtisch )?(?:machen|tun|trainieren|ueben)|was (?:wuerdest|wurdest) du (?:mir )?(?:jetzt |heute |gerade )?(?:raten|empfehlen|vorschlagen)|was raetst du(?: mir)?|(?:hast du|haettest du) (?:eine |ne )?idee,? was ich (?:jetzt |heute )?(?:machen|tun) (?:kann|koennte|soll)|was (?:ist|waere) (?:jetzt |gerade |heute )?(?:sinnvoll|gut|am besten|angesagt|dran)|womit soll ich (?:anfangen|beginnen|starten)|was passt (?:jetzt |gerade )?nach|any suggestions?(?: for (?:right )?now)?|was (?:passt|mache ich|machen wir|ist) (?:jetzt|gerade|heute|nun)(?: dran| sinnvoll| gut| am besten)?|was passt|was (?:empfiehlst|schlaegst|wuerdest) du|was (?:kannst|wuerdest) du mir empfehlen|empfehlung|vorschlag|what should i do|what now|what do you (?:recommend|suggest)|recommend\\w*|suggestion|what fits|was steht (?:heute |jetzt )?an|ueberrasch mich|surprise me|irgendwas|keine ahnung was|was waere (?:jetzt )?gut|was bietet sich an|womit soll ich anfangen|was ist sinnvoll|was mache ich als naechstes",
  greet: "(?:hallo|hi|hey|moin|servus|huhu|hello) kineo|hallo|hi|hey|moin|moinsen|servus|gruess (?:dich|gott)|guten (?:morgen|tag|abend)|morgen|hello|good (?:morning|afternoon|evening)|yo|na|huhu|hallo zusammen|hey du|hi there|hey there",
  thanks: "danke\\w*|dankeschoen|vielen dank|merci|thx|thanks|thank you|ty|super danke|perfekt danke|top danke|cool danke|nice|klasse|prima|super|toll|cool|perfekt|great|awesome|love it|sehr gut|gut gemacht|well done|wunderbar|spitze|stark|mega",
  bye: "tschuess|tschau|ciao|bye|goodbye|bis dann|bis spaeter|bis morgen|bis bald|see you|gute nacht|schoenen feierabend|schoenen abend|schoenen tag|feierabend|ich bin dann weg|ich bin weg|machs gut|mach s gut|good night|have a nice day|ade",
  identity: "wer bist du|was bist du|who are you|what are you|bist du (?:ein |eine )?(?:ki|ai|bot|mensch|roboter|chatgpt|kuenstliche intelligenz|echt|computer|programm|maschine|chatbot|sprachmodell|llm|gpt)|are you (?:an? )?(?:ai|bot|human|robot|real|chatgpt|llm|language model)|kuenstliche intelligenz|sprachmodell|chatgpt|gpt|llm|language model|wie heisst du|what s your name|whats your name|dein name|bist du schlau|bist du intelligent",
  chat: "wie geht s(?: dir)?|wie gehts(?: dir)?|wie geht es dir|how are you|how s it going|was machst du|du bist (?:toll|super|klasse|cool|nett|lustig|dumm|bloed|doof|schlecht|nutzlos|witzig)|you re (?:great|stupid|awesome|useless|funny)|erzaehl (?:mir )?(?:einen )?witz|witz|joke|tell me a joke|a joke|ich liebe dich|magst du mich|hast du gefuehle|lol|haha|hm+|aha|ok|okay|alles klar|verstehe|i see|gut|nice one|interessant|interesting|cool cool",
  help: "hilfe|help|was kannst du(?: alles)?|what can you do|was kann ich (?:dich )?fragen|what can i ask|wie funktionierst du|befehle|commands|funktionen|wie benutze ich (?:dich|das)|how do i use (?:you|this)|was verstehst du|zeig (?:mir )?beispiele|beispiele|examples",
  undo: "rueckgaengig(?: machen)?|undo|mach das rueckgaengig|nimm das zurueck|doch nicht|zuruecksetzen|revert",
  memoryShow: "was weisst du (?:ueber|von) (?:mir|mich)|was hast du (?:dir )?(?:ueber mich |von mir )?gemerkt|was hast du (?:dir )?(?:ueber mich|von mir) gespeichert|was merkst du dir|meine vorlieben|what do you know about me|what do you remember|kennst du mich|was hast du gespeichert|mein gedaechtnis",
  forget: "vergiss\\w*|loesch\\w* (?:meine|alle|alles|das gedaechtnis|das)|forget|reset memory|vergessen",
  dislike: "ich mag kein\\w*|mag kein\\w*|ich mag \\w+ nicht|ich hasse|hasse|nervt mich|nerven mich|mag ich nicht|kann ich nicht leiden|nie wieder|bitte kein\\w*|lass \\w+ weg|ohne \\w+ bitte|i (?:don t|dont|do not) like|i hate|no more|keine? \\w+ mehr",
  like: "ich mag|ich liebe|mag ich|liebe ich|gefaellt mir|finde ich (?:gut|toll|super)|i like|i love|i enjoy|lieblingsuebung|meine lieblingsuebung",
  remember: "ich (?:trainiere|mache|bewege mich|mach) (?:lieber|am liebsten|meistens) (?:morgens|mittags|abends|frueh|spaet|vormittags|nachmittags)|merk dir|merke dir|merk es dir|remember|notier\\w*|speicher\\w* dir|ab jetzt|von jetzt an|in zukunft|kuenftig|standardmaessig|by default|from now on",
  habit: "meistens|normalerweise|immer|in der regel|usually|always|normally|typically|meist",
  limitBody: "knie|ruecken|schulter|nacken|handgelenk|huefte|hals|kreuz|back|knee|shoulder|neck|wrist|hip",
  limitWord: "problem\\w*|beschwerde\\w*|issues?|problems?|probleme|empfindlich\\w*|kaputt|angeschlagen|bad",
  toStudio: "ich bin (?:jetzt |gerade |grad |schon )?(?:im|beim) (?:gym|studio|fitnessstudio|training)|bin (?:jetzt |gerade )?im (?:gym|studio|fitnessstudio)|ins studio|zum studio|in das studio|ins gym|zum gym|studio ?modus|gym ?modus|studiomodus|wechsel\\w* (?:ins|zum|in den|in das) (?:studio|gym|training)|switch to (?:the )?(?:gym|studio)|gym mode|go to (?:the )?gym|zum training|ins training|trainingsbereich",
  toOffice: "ich bin (?:jetzt |gerade |wieder )?im buero|ins buero|zum buero|in das buero|zurueck ins buero|buero ?modus|bueromodus|wechsel\\w* (?:ins|zum|in den|in das) buero|switch to (?:the )?office|office mode|back to (?:the )?office|zu den pausen|zu den bewegungspausen|bewegungspausen modus",
  gap: "luecke\\w*|gaps?|was fehlt|fehlt mir|zu kurz gekommen|kam zu kurz|vernachlaessig\\w*|what am i missing|what s missing|neglect\\w*",
  dataCue: "ich|mein\\w*|mir|i|my|me|bisher|schon|habe|hab|diese woche|this week|heute|today|letzte\\w*|zuletzt|last|aktuell\\w*|current",
  silence: "sei still|sei ruhig|halt die klappe|ruhe bitte|nicht reden|hoer auf zu reden|shut up|be quiet|stop talking|stumm",
};

const RXB = {
  planVerb: R(P.planVerb), planNoun: R(P.planNoun), start: R(P.start), now: R(P.now), question: new RegExp(P.question), me: R(P.me),
  shorter: R(P.shorter), longer: R(P.longer), harder: R(P.harder), easier: R(P.easier), reroll: R(P.reroll), discreet: R(P.discreet), sitting: R(P.sitting),
  forStudio: R(P.forStudio), forOffice: R(P.forOffice), focusShift: R(P.focusShift), why: R(P.why), alt: R(P.alt), show: R(P.show), navVerb: R(P.navVerb),
  yes: RS(P.yes), no: RS(P.no), startOnly: RS(P.startOnly), recommend: R(P.recommend), greet: RS(P.greet), greetPrefix: new RegExp(`^(?:${P.greet})(?: kineo)?\\s+`),
  thanks: R(P.thanks), bye: R(P.bye), identity: R(P.identity), chat: RS(P.chat), help: R(P.help), undo: R(P.undo), memoryShow: R(P.memoryShow), forget: R(P.forget),
  dislike: R(P.dislike), like: R(P.like), remember: R(P.remember), habit: R(P.habit), toStudio: R(P.toStudio), toOffice: R(P.toOffice), gap: R(P.gap),
  dataCue: R(P.dataCue), silence: R(P.silence),
  limitCompound: new RegExp(`\\b(?:${P.limitBody})\\w*(?:${P.limitWord})\\b|\\b(?:${P.limitBody})\\w*\\s+(?:${P.limitWord})\\b|\\b(?:probleme?|beschwerden|issues?|problems?|trouble) (?:mit|with) (?:dem |den |der |meinem |meinen |meiner |my |the )?(?:${P.limitBody})\\w*`),
};

/* ───────── Normalisierung: Umgangssprache, Füllwörter, Tippfehler ───────── */

const COLLOQUIAL: [RegExp, string][] = [
  [/\b(?:hey|hallo|hi|ok|okay)? ?(?:frag )?kineo\b/g, " "],
  [/\bmach mal\b/g, " mach "], [/\bgib mal\b/g, " gib "], [/\bzeig mal\b/g, " zeig "], [/\bsag mal\b/g, " "],
  [/\bich brauch\b/g, " ich brauche "], [/\bbrauch ne\b|\bbrauch eine\b/g, " brauche eine "],
  [/\b(?:ne|n)\b(?= (?:pause|runde|uebung|einheit|session|kurze|kleine|schnelle|alternative|idee|empfehlung))/g, " eine "],
  [/\bnen\b/g, " einen "], [/\bwars\b/g, " war "], [/\bwar s\b/g, " war "], [/\bgibt s\b/g, " gibt es "], [/\bgeht s\b/g, " geht es "], [/\bgehts\b/g, " geht es "],
  [/\bwie isses\b/g, " wie ist es "], [/\bwieviele\b/g, " wie viele "], [/\bwieviel\b/g, " wie viel "], [/\bwielange\b/g, " wie lange "], [/\bwieoft\b/g, " wie oft "], [/\bhab\b/g, " habe "], [/\bwillst\b/g, " will "],
  [/\b(?:bitte|bitteschoen|please|pls|plz|mal|doch|eben|halt|eigentlich|einfach|vielleicht|irgendwie|so ne|so eine)\b/g, " "],
  [/\bi m\b/g, " i am "], [/\bdon t\b/g, " dont "], [/\bcan t\b/g, " cant "], [/\bwhat s\b/g, " whats "],
];

const COMMON = ("aber alle alles also auch auf aus bei beim bin bis bitte da dann das dass dein deine dem den denn der des dich die dies diese dieser dir doch dort du durch ein eine einem einen einer es etwas euch für fuer gegen genau gerade gern gerne gut habe haben hat heute hier ihr im immer in ist ja jetzt kann kein keine man mehr mein meine mich mir mit morgen muss nach nein nicht noch nur ob oder ohne schon sehr sein sich sie sind so soll sollte über ueber um und uns unter viel vom von vor war was weil wenn wer wie wieder wir wird wo zu zum zur zwei drei vier fuenf sechs sieben acht neun zehn " +
  "arbeit arbeite arbeiten bank bein beine gestern woche wochen monat monate tag tage tages abend morgens mittags nachmittag stunde stunden minute minuten sekunden mittwoch montag dienstag donnerstag freitag samstag sonntag wetter " +
  "leben lange lang kurz kurze kurzen kleine klein grosse gross neue neu alte alt letzte erste zweite dritte beste besser besten weiter weil warum wann woher wohin welche welcher welches nichts niemand jemand " +
  "the and for with this that what when where which who why how you your have has had was were are is be been do does did not can could would should will just very much more most less some any all " +
  "machen mache macht gemacht tun tue getan sagen sage gesagt gehen gehe geht ging kommen komme kommt sehen sehe sieht wissen weiss finden finde findet nehmen nehme nimm geben gebe gibt lassen lasse laesst " +
  "heisst heissen frage fragen antwort antworten hilft helfen danke ok okay klar sicher wirklich echt total voll ganz ziemlich richtig falsch " +
  "sitze sitzt sitzen sitzend stehe stehen trainiere trainierst lieber meistens eher immer selten oft manchmal schon noch fast bank theke kaffee wasser essen mittag mittagessen feierabend urlaub " +
  "turn switch open show start stop plan give make want need like love hate know remember forget help much many minute minutes break breaks neck back legs arms shoulders today week last time " +
  "please thanks thank good great nice voice sound sounds music dark light mode settings profile library progress stats history gym office workout quick short long longer shorter harder easier " +
  "tired stressed feel feeling something anything nothing again other another first second instead about from into onto over under after before then also only just really " +
  "every each hour hourly daily tonight morning evening afternoon month little some make take keep tell told close done next sorry fine happy funny joke jokes chair desk home work working " +
  "monthly recap recaps review summary story stories monatsrueckblick monatsbilanz monatsstory monatsstatistik vormonat tageslinie tagesplan tagesablauf zeitleiste timeline " +
  "wissensbox wissenshappen happen gewusst wusstest fakt fakten interessantes spannendes erzaehl erzaehle mittagstief schlapp bildschirm monitor augen auge tippen tastatur maus " +
  "sitzen sitze sitzt sitzend langes langem programm programme alltag wirkung wirkt bringt knowledge fact facts trivia typing keyboard mouse screen eyes sitting slump effect benefit benefits interesting " +
  "exercise exercises rest reps weight weights goal goals streak sets lift lifting bench squat press train training trained doing done went been have having were will would could should " +
  "there their they them then than these those here where while with without your yours mine ours what which whom whose name named call called talk talking speak speaking say said " +
  "always never often sometimes usually maybe perhaps please kindly could would shall might must need needs wanted wants like likes liked love loved hate hated enjoy prefer " +
  "against best better worst worse helps helped helping does doing should much many most mostly less least long longer fast slow slowly easy hard heavy light record records personal " +
  "weit weiter vom beim fern nah nahe ganz halb viertel genug wenig weniger mehr meist meisten manche manchmal jeder jede jedes jeden alle allen allem anders andere anderen anderer anderes " +
  "dafür dagegen damit danach davor dazu deshalb trotzdem sonst sowie sogar selbst schon bald heute gestern vorgestern übermorgen jetzt nun gleich sofort später früher spät früh " +
  "gehabt gewesen geworden gemacht gesagt gesehen gegangen gekommen gefunden genommen gegeben gelassen gestanden gesessen gelegen geschafft geschlafen gearbeitet trainiert bewegt " +
  "kann kannst können könnte könnten muss musst müssen müsste soll sollst sollen sollte sollten will willst wollen wollte darf darfst dürfen möchte möchtest mag magst mögen " +
  "habe hast hat haben hatte hatten hätte bin bist ist sind seid war warst waren wäre wären werde wirst wird werden wurde wurden würde würden " +
  "gibt geht gehts läuft lauf laufen steht stehen liegt liegen sitzt passt passen fehlt fehlen hilft helfen bringt bringen tut tun macht machen findet finden sieht sehen " +
  "fühle fühlst fühlt fühlen merke merkst merkt denke denkst denkt glaube glaubst weiß weisst wissen kenne kennst kennt verstehe verstehst versteht frage fragst fragt " +
  "arbeit arbeiten büro hause zuhause home office laptop computer bildschirm stuhl tisch schreibtisch kollegen kollege chef team projekt termin termine meeting meetings call " +
  "körper kopf arm arme hand hände finger fuss fuesse füße bauch brust rücken nacken schulter schultern hüfte knie bein beine augen ohren gesicht herz atem " +
  "gut gute guten guter gutes schlecht schlechte besser beste schön schöne schnell langsam leicht schwer hart weich warm kalt heiß müde wach fit krank gesund stark schwach " +
  "groß große klein kleine kurz kurze lang lange neu neue alt alte erste letzte nächste nächsten richtig falsch wichtig einfach schwierig möglich nötig sinnvoll " +
  "morgen mittag abend nacht woche wochen wochenende monat jahr stunde stunden minute minuten sekunde sekunden uhr zeit zeiten mal male tag tage tagen " +
  "eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf zwanzig dreißig vierzig fünfzig sechzig hundert erste zweite dritte vierte fünfte " +
  "wirklich eigentlich vielleicht natürlich bestimmt sicher genau eben halt einfach bitte danke gerne leider hoffentlich ungefähr etwa circa fast kaum ziemlich sehr total").split(/\s+/);

const FOCUS_WORDS = "nacken hals neck schulter schultern shoulder shoulders handgelenk handgelenke unterarm unterarme wrist wrists forearm core bauch rumpf abs sixpack plank ruecken kreuz back brust chest oberkoerper arme arms huefte hip hips bein beine unterkoerper oberschenkel gesaess legs glutes waden ganzkoerper mobility mobil mobilisation beweglich beweglichkeit dehnen dehnung stretch stretching lockern lockerung yoga knie knee knees";
const KEYWORDS = "plane planen plan erstelle erstellen erstell mache machen gib gibt stelle starte starten start zeige zeig zeigen oeffne oeffnen erklaere erklaer erklaeren wechsle wechseln schalte schalten merke merk vergiss vergessen loesche loeschen brauche moechte empfiehl empfehlen empfehlung vorschlag kuerzer laenger haerter leichter lockerer sanfter nochmal andere anderen alternative ersatz statt warum wieso stimme toene untertitel musik design sprache englisch deutsch effekte wochenziel erinnerungen erinnerung fortschritt statistik uebungen bibliothek kalender profil einstellungen coach heute studio buero pause pausen workout training danke tschuess hallo hilfe muede gestresst verspannt unkonzentriert kopfschmerzen sitzen praesentation motiviert langweilig bestleistung rekord saetze serie zuletzt woche fehlt luecke wissen befinden checkin check quiz wissenstest vorher nachher eintragen wirkt augenpause gebracht geholfen brachte veraendert verbessert line knowledge remember records bests lifts endurance wellbeing";
const SLOT_WORDS = "minuten minute minutes stunde stunden hour hours halbe viertelstunde dreiviertelstunde ohne geraete equipment hanteln hantel kurzhantel kurzhanteln dumbbell dumbbells kettlebell band theraband widerstandsband gummiband koerpergewicht eigengewicht bodyweight hart harte intensiv anstrengend fordernd knackig auspowern schwitzen hard intense tough leicht leichte locker lockere sanft ruhig entspannt easy gentle light normal mittel moderat buero office schreibtisch desk arbeitsplatz meeting studio gym fitnessstudio langhantel maschine maschinen pause pausen kurzpause workout training hiit hyrox tabata intervall cardio ausdauer kondition muskelaufbau aufbau kraft maximalkraft strength unauffaellig diskret schonen schonend entlasten springen spruenge boden knien ueberkopf einbeinstand";

let VOCAB: Set<string> | null = null;
/** Schlüsselwörter der Absichten und Angaben – bei gleich guten Korrekturen bevorzugt. */
let CORE = new Set<string>();
let BUCKETS = new Map<string, string[]>();
const FIXED = new Map<string, string>();

function vocab(): Set<string> {
  if (VOCAB) return VOCAB;
  const v = new Set<string>(), core = new Set<string>();
  const add = (s: string, into: Set<string>[] = [v]) => { for (const w of s.match(/[a-z]{4,}/g) ?? []) into.forEach((x) => x.add(w)); };
  Object.values(P).forEach((x) => add(x, [v, core]));
  Object.values(RX).forEach((r) => add(r.source, [v, core]));
  [FOCUS_WORDS, SLOT_WORDS, KEYWORDS].forEach((x) => add(x, [v, core]));
  COMMON.forEach((w) => add(norm(w)));
  for (const e of EXERCISES) { add(norm(e.de)); add(norm(e.en)); }
  for (const g of GYM) { add(norm(g.de)); add(norm(g.en)); }
  for (const e of KB) { add(norm(e.kw)); add(norm(e.chip)); add(norm(e.title)); }
  [...SET_KEYS.map((x) => x.rx), ...NAV.map((x) => x.rx), ...MOODS.map((x) => x.rx), ...MUSCLE_WORDS.map((x) => x.rx), OFF, ON, FEEL, RED_EXTRA, ORD, RXB.limitCompound].forEach((r) => add(r.source, [v, core]));
  VOCAB = v; CORE = core;
  BUCKETS = new Map();
  for (const w of [...v].sort()) { const k = w[0]; const b = BUCKETS.get(k); if (b) b.push(w); else BUCKETS.set(k, [w]); }
  return v;
}

/** Nächstes bekanntes Wort mit höchstens `max` Fehlern (Damerau-Levenshtein); bei Gleichstand Schlüsselwörter, dann gleiche Länge. */
function nearest(w: string, max: number): string | null {
  const pool = [...(BUCKETS.get(w[0]) ?? []), ...(w[1] !== w[0] ? (BUCKETS.get(w[1]) ?? []).filter((c) => c[1] === w[0]) : [])];
  let best: string | null = null, bk = Infinity;
  for (const c of pool) {
    if (Math.abs(c.length - w.length) > max) continue;
    const d = dlDist(w, c, max);
    if (d > max) continue;
    const k = d * 100 + (CORE.has(c) ? 0 : 10) + Math.abs(c.length - w.length);
    if (k < bk) { bk = k; best = c; }
  }
  return best;
}

/** Wort korrigieren: ≤ 1 Fehler bei 4–6 Zeichen, ≤ 2 ab 7 Zeichen; zusammengesetzte Wörter mit bekanntem Anfang bleiben, außer ein Tippfehler liegt sehr nahe. */
function fixWord(w: string): string {
  if (w.length < 4 || /\d/.test(w)) return w;
  const v = vocab();
  if (v.has(w)) return w;
  const hit = FIXED.get(w);
  if (hit !== undefined) return hit;
  const base = w.replace(/(es|en|er|em|e|n|s)$/, "");
  if (base.length >= 4 && v.has(base)) { FIXED.set(w, w); return w; }
  let out = nearest(w, 1);
  if (!out) {
    let compound = false;
    for (let k = w.length - 3; k >= 4 && !compound; k--) if (v.has(w.slice(0, k))) compound = true;
    if (!compound && typoBudget(w) > 1) out = nearest(w, typoBudget(w));
  }
  if (FIXED.size > 2000) FIXED.clear();
  FIXED.set(w, out ?? w);
  return out ?? w;
}

function clean(raw: string): { n0: string; n: string } {
  const n0 = norm(raw);
  let n = ` ${n0} `;
  // „Kannst du mir … machen?“ ist eine Bitte – „Was kannst du?“ dagegen eine Frage nach den Fähigkeiten.
  if (!/\b(?:was|wie|wo|wann) (?:kannst|koenntest) du\b|\bwhat can you\b/.test(n)) n = n.replace(/\b(?:kannst|koenntest|wuerdest|magst) du(?: mir)? (?=\w)|\b(?:can|could|would) you (?=\w)/g, " gib mir ");
  for (const [re, to] of COLLOQUIAL) n = n.replace(re, to);
  n = n.replace(/\s+/g, " ").trim();
  if (!n) n = n0;
  n = n.split(" ").map(fixWord).join(" ");
  return { n0, n };
}

/* ───────── Signale ───────── */

/** „Kannst du …“, „Könntest du …“, „Würdest du …“ + Handlung = Auftrag (nicht als Frage werten). */
const POLITE = /^(?:kannst|koenntest|wuerdest|magst|willst|could|can|would|will) (?:du|you)\b(?=.*\b(?:starte\w*|start|starten|plane?n?|erstell\w*|mach\w*|schalt\w*|stell\w*|oeffne\w*|zeig\w*|wechsel\w*|set|turn|open|show|switch|make|create)\b)/;

interface Sig {
  raw: string; n0: string; n: string; tok: string[]; p: Parsed; rest: string;
  q: boolean;
  state: BrainState; ctx: AssistantContext; extra: BrainExtra; mem: BrainMemory; hour: number; now: Date;
}

function signals(raw: string, state: BrainState, ctx: AssistantContext, extra: BrainExtra, mem: BrainMemory): Sig {
  const { n0, n: n1 } = clean(raw);
  const n = n1.replace(RXB.greetPrefix, "").trim() || n1;
  const p = parseSlots(n);
  const lim = parseLimitations(n);
  const tok = n.split(" ").filter(Boolean);
  const now = ctx.now ?? new Date();
  return {
    raw, n0, n, tok, p, rest: lim.rest, q: (RXB.question.test(n) || /\?\s*$/.test(raw)) && !POLITE.test(n0),
    state, ctx, extra, mem, hour: extra.hour ?? now.getHours(), now,
  };
}

/* ───────── Kandidaten ───────── */

interface Out { reply: BrainReply; patch?: Partial<BrainState> }
interface Cand { intent: string; score: number; canon?: string; build: () => Out }

const FAMILY: Record<string, string> = {
  plan: "act", quickstart: "act", adjust: "act", mood: "act", recommend: "act", start: "act",
  review: "data", stats: "data", memory: "data",
  explain: "info", knowledge: "info", replace: "info", show: "info", bite: "info",
  navigate: "app", setting: "app", mode: "app", undo: "app",
  greet: "talk", thanks: "talk", bye: "talk", identity: "talk", smalltalk: "talk", help: "talk", cancel: "talk",
  remember: "mem",
  checkin: "data", progeffect: "data", quiz: "info", eyes: "act", feedback: "app",
  dayplan: "act", readiness: "data", favorites: "act",
};
const fam = (i: string) => FAMILY[i] ?? i;
const noisyOr = (ws: number[]) => 1 - ws.reduce((a, w) => a * (1 - Math.max(0, Math.min(1, w))), 1);

function emptyParsed(): Parsed { return { intent: "unknown", mobility: false, limitations: [], discreet: false }; }

function mk(kind: string, text: string, s: Sig, o: Partial<BrainReply> = {}): BrainReply {
  return { kind, text: clamp(text), source: "allgemein", parsed: s.p, chips: [], confidence: 0, ...o };
}

/* ───────── Gedächtnis anwenden ───────── */

function memCtx(s: Sig, seed: number, sitting?: boolean): AssistantContext {
  const c = s.ctx, m = s.mem, ids = m.blockIds ?? [];
  return {
    ...c, seed,
    blocked: uniq([...c.blocked, ...ids.filter((id) => id.startsWith("EX-"))]),
    profile: { ...c.profile, posMode: sitting ? "sitzen" : c.profile.posMode },
    gym: { ...c.gym, prefs: { ...c.gym.prefs, skip: uniq([...(c.gym.prefs.skip ?? []), ...ids.filter((id) => id.startsWith("G-"))]) } },
  };
}

function withMemory(p: Parsed, s: Sig): Parsed {
  const q: Parsed = { ...p, limitations: uniq([...p.limitations, ...(s.mem.limits ?? [])]) };
  const area = q.area ?? (q.discreet ? "buero" : q.goal ? "studio" : q.minutes != null ? (q.minutes >= 25 ? "studio" : q.minutes <= 10 ? "buero" : s.ctx.mode) : s.ctx.mode);
  if (q.minutes == null && s.mem.minutes != null && (area === "buero" ? s.mem.minutes <= 20 : s.mem.minutes >= 10)) { q.minutes = s.mem.minutes; q.area = area; }
  return q;
}

const newSeed = (s: Sig) => (s.ctx.seed != null ? s.ctx.seed + s.state.turn * 7919 : Math.floor(Math.random() * 1e6));

/* ───────── Pläne ───────── */

function planChips(p: Parsed, d: PlanDetails): string[] {
  const c = [t("Starten"), t("Kürzer")];
  c.push(p.intensity === "hart" ? t("Leichter") : t("Härter"));
  if (d.area === "buero" && !p.limitations.includes("kein_boden")) c.push(t("Ohne Boden"));
  c.push(d.area === "buero" ? t("Fürs Studio") : t("Fürs Büro"));
  c.push(t("Andere Übungen"));
  return c;
}

function startPayload(d: PlanDetails): StartPlanPayload { return { area: d.area, routine: d.routine, workout: d.workout }; }

function planOut(kind: string, p0: Parsed, s: Sig, o: { seed?: number; sitting?: boolean; reason?: string; lead?: string; conf?: number; source?: "allgemein" | "daten"; keepText?: boolean; noReason?: boolean } = {}): Out {
  const seed = o.seed ?? newSeed(s);
  const p = withMemory({ ...p0, intent: "plan" }, s);
  const r = planResult(p, memCtx(s, seed, o.sitting));
  const d = r.details as PlanDetails;
  const lead = firstSentence(r.text);
  const text = o.keepText || !o.lead ? r.text : `${o.lead} ${lead}`;
  const actions: BrainAction[] = (r.actions ?? []).map((a) => ({ ...a }));
  const reply = mk(kind, text, s, {
    parsed: p, details: d, actions, source: o.source ?? "allgemein", chips: planChips(p, d), confidence: o.conf ?? 0.9,
  });
  // Einmal pro Sitzung zeigen, wie man den Plan per Zuruf anpasst
  const hint = !s.state.hintsShown.includes("adjust") && kind !== "adjust";
  if (hint) reply.answer = { title: t("Tipp"), bullets: [t("Sag „kürzer“, „härter“, „ohne Boden“ oder „fürs Studio“, um den Plan anzupassen."), t("Mit „Starten“ oder „los“ geht es sofort los.")] };
  return { reply, patch: { ...(hint ? { hintsShown: [...s.state.hintsShown, "adjust"] } : {}), lastPlan: { parsed: { ...p, area: d.area }, area: d.area, seed, sitting: o.sitting, reason: o.noReason ? o.reason : o.reason ?? o.lead, start: startPayload(d), title: d.title } } };
}

/** Kurzer, vorlesbarer Wunsch als Vorschlag (für Rückfragen). */
function planCanon(p: Parsed): string {
  const f = p.focus ? focusLabel(p.focus) : "";
  if (p.minutes != null && f) return t("Plane {n} Minuten {f}", { n: p.minutes, f });
  if (p.minutes != null) return t("Plane {n} Minuten", { n: p.minutes });
  if (f) return t("Plane eine Pause: {f}", { f });
  return t("Plane mir eine Pause");
}

/* ───────── Detektoren ───────── */

/** Zusätzliche Warnzeichen (ergänzend zu RX.red im Kern-Assistenten). */
const RED_EXTRA = R("schwarz vor (?:den )?augen|kollabier\\w*|kollaps|zusammengebrochen|enge in der brust|brust (?:ist|wird) (?:so )?eng|stechen in der brust|schmerz\\w* im (?:linken )?arm|sehstoerung\\w*|sprachstoerung\\w*|ploetzlich\\w* (?:sehr )?(?:starke\\w* )?kopfschmerz\\w*|staerkste\\w* kopfschmerz\\w*|blut husten|bluthusten|seeing black|passed out|pass out|chest pressure|tight chest|left arm pain|pain in my left arm|herzstolpern|herzrasen|brust\\w* (?:\\w+ ){0,3}(?:weh|schmerz\\w*|drueck\\w*|sticht|stechen\\w*)|(?:weh|schmerz\\w*|drueck\\w*|sticht|stechen\\w*) (?:\\w+ ){0,3}(?:in der |in die |an der )?brust|tut (?:\\w+ ){0,5}brust (?:\\w+ )?weh|chest hurts|my chest");
/** Umgangssprachlich für Schmerzen: „Ich hab Rücken“, „hab's im Kreuz“, „my back is killing me“. */
const PAIN_EXTRA = /^(?:ich )?(?:hab|habe)(?: es| s)?(?: (?:am|im|mit dem|mit der|mit den))? (?:ruecken|nacken|knie|kreuz|schulter|hals|huefte)$|\b(?:is killing me|killing me)\b|\b(?:tut|tun) (?:\w+ ){1,5}weh\b/;
function safetyLevel(n: string): SafetyLevel | undefined {
  if (RX.red.test(n) || RED_EXTRA.test(n)) return "red";
  if (PAIN_EXTRA.test(n)) return "caution";
  if (RX.medical.test(n)) return "medical";
  if (RX.pain.test(n)) return RX.mild.test(n) ? "mild" : "caution";
  return undefined;
}

function detSafety(s: Sig): Cand[] {
  const lvl = safetyLevel(s.n0) ?? (RX.red.test(s.n) || RED_EXTRA.test(s.n) ? "red" : undefined);
  if (!lvl) return [];
  const headache = /\b(kopfschmerz\w*|kopfweh|headache\w*)\b/.test(s.n);
  if (lvl === "mild" && headache) return [{ intent: "mood", score: 0.99, build: () => moodOut("kopf", s, 0.95) }];
  const personal = /\b(ich habe|ich hab|hab|habe|mir tut|mir tun|tut mir|tun mir|mein\w* \w+ (?:tut|tun|schmerzt|schmerzen)|bei mir|i have|i ve got|ive got|my \w+ (?:hurts?|aches?))\b/.test(s.n);
  if ((lvl === "caution" || lvl === "mild") && s.q && !personal) {
    const kb = kbSearch(s.n)[0];
    if (kb && kb.entry.health && kb.conf >= 0.45) return [{ intent: "knowledge", score: 0.99, build: () => knowledgeOut([kb], s, 0.9) }];
  }
  return [{ intent: "safety", score: 1, build: () => safetyOut(lvl, s) }];
}

function painTagsFor(f?: BodyFocus): Tag[] {
  switch (f) {
    case "nacken": return ["nacken_sanft"];
    case "schulter": return ["schulter_schonen", "kein_ueberkopf"];
    case "ruecken": case "core": return ["keine_rumpfbeuge"];
    case "beine": return ["knie_schonen"];
    case "handgelenke": return ["handgelenke_schonen"];
    default: return [];
  }
}

function safetyOut(level: SafetyLevel, s: Sig): Out {
  const p: Parsed = { ...s.p, intent: "safety", safety: level };
  const seed = newSeed(s);
  const r = safetyResult(p, { ...memCtx(s, seed), seed });
  const chips: string[] = [];
  let patch: Partial<BrainState> = { lastPlan: undefined, hintsShown: uniq([...s.state.hintsShown, ...(level === "red" ? [`red@${s.state.turn + 1}`] : [])]) };
  if (level === "mild" && r.details?.type === "safety" && r.details.plan) {
    const d = r.details.plan;
    const gentle: Parsed = { ...p, intent: "plan", area: "buero", intensity: "leicht", mobility: true, minutes: Math.min(5, p.minutes ?? 3), equipment: p.equipment ?? "none", limitations: uniq([...p.limitations, ...painTagsFor(p.focus)]) };
    patch = { ...patch, lastPlan: { parsed: gentle, area: "buero", seed, start: startPayload(d), title: d.title } };
    chips.push(t("Starten"), t("Kürzer"), t("Danke"));
  } else if (level === "caution" && p.focus && painTagsFor(p.focus).length) {
    chips.push(t("Plane sanft für {f}", { f: focusLabel(p.focus) }), t("Danke"), t("Was kannst du?"));
  } else if (level === "medical" && /\b(krank\w*|erkaelt\w*|fieber|infekt|grippe|sick|ill|flu|cold)\b/.test(s.n)) {
    /* Krank: keine Pläne – aber die Serie schützen und Erinnerungen pausieren */
    chips.push(t("Auszeit bis Freitag"), t("Danke"), t("Was kannst du?"));
  } else {
    chips.push(t("Danke"), t("Was kannst du?"));
  }
  const actions: BrainAction[] = (r.actions ?? []).map((a) => ({ ...a }));
  return { reply: mk("safety", r.text, s, { parsed: p, details: r.details, actions, chips, confidence: 1 }), patch };
}

/* Begrüßung, Dank, Abschied, Identität, Smalltalk, Hilfe */

function detTalk(s: Sig): Cand[] {
  const out: Cand[] = [];
  const n = s.n, len = s.tok.length;
  if (RXB.identity.test(n)) out.push({ intent: "identity", score: 0.95, build: () => identityOut(s) });
  if (RXB.greet.test(n) || RXB.greet.test(s.n0)) out.push({ intent: "greet", score: 0.92, build: () => ({ reply: { ...greeting(s.ctx, s.extra), confidence: 0.92 } }) });
  if (RXB.thanks.test(n)) out.push({ intent: "thanks", score: len <= 4 ? 0.9 : 0.5, build: () => thanksOut(s) });
  if (RXB.bye.test(n)) out.push({ intent: "bye", score: len <= 5 ? 0.9 : 0.55, build: () => byeOut(s) });
  if (RXB.help.test(n)) {
    const explicit = /\b(was kannst du|what can you do|was kann ich (?:dich )?fragen|what can i ask|wie funktionierst du|befehle|commands|funktionen|wie benutze ich|how do i use|was verstehst du|beispiele|examples)\b/.test(n);
    const bare = len <= 2 && !/\b(bei|mit|fuer|zu|with|for|on)\b/.test(n);
    out.push({ intent: "help", score: explicit || bare ? 0.9 : 0.4, canon: t("Was kannst du?"), build: () => helpOut(s) });
  }
  if (RXB.chat.test(n)) out.push({ intent: "smalltalk", score: 0.8, build: () => chatOut(s) });
  if (RXB.silence.test(n)) out.push({ intent: "setting", score: 0.88, canon: t("Stimme aus"), build: () => settingOut("voice", false, s) });
  return out;
}

function identityOut(s: Sig): Out {
  const ai = /\b(ki|ai|kuenstliche|sprachmodell|chatgpt|gpt|llm|language model|bot|roboter|robot|mensch|human|real|echt|computer|maschine|programm|chatbot|intelligent|schlau)\b/.test(s.n);
  const text = ai
    ? t("Nein, ich bin keine KI und kein Sprachmodell: Ich bin ein regelbasierter Assistent, der lokal auf deinem Gerät läuft. Ich erkenne Schlüsselwörter und nutze die Daten und Generatoren der App.")
    : t("Ich bin Kineo, dein regelbasierter Assistent für Bewegungspausen und Training. Ich laufe lokal auf deinem Gerät, ganz ohne Sprachmodell.");
  return { reply: mk("identity", text, s, { chips: [t("Was kannst du?"), t("Was soll ich jetzt machen?"), t("Wie verstehst du mich?")], confidence: 0.95 }) };
}

function thanksOut(s: Sig): Out {
  const name = firstName(s.extra.name);
  const text = name && s.state.turn % 2 === 0 ? t("Gern, {name}! Sag Bescheid, wenn du die nächste Pause brauchst.", { name }) : t("Gern geschehen! Sag Bescheid, wenn du die nächste Pause brauchst.");
  return { reply: mk("thanks", text, s, { chips: [t("Was soll ich jetzt machen?"), t("Wie war meine Woche?"), t("Starte 2 Minuten")], confidence: 0.9 }) };
}

function byeOut(s: Sig): Out {
  const name = firstName(s.extra.name);
  const late = s.hour >= 16;
  const text = late
    ? (name ? t("Schönen Feierabend, {name}! Eine lockere Dehnung zum Abschluss tut gut.", { name }) : t("Schönen Feierabend! Eine lockere Dehnung zum Abschluss tut gut."))
    : (name ? t("Bis später, {name}! Ich bin da, wenn du die nächste Pause brauchst.", { name }) : t("Bis später! Ich bin da, wenn du die nächste Pause brauchst."));
  return { reply: mk("bye", text, s, { chips: [t("Starte 2 Minuten"), t("Wie war meine Woche?")], confidence: 0.9 }) };
}

function chatOut(s: Sig): Out {
  const n = s.n;
  let text: string;
  if (/\b(wie geht|how are you|how s it going)\b/.test(n)) text = t("Mir geht es gut, danke – ich bin bereit für deine nächste Pause. Wie fühlst du dich gerade?");
  else if (/\b(witz|joke)\b/.test(n)) text = t("Warum nehmen Hanteln nie Urlaub? Sie wollen nicht aus der Übung kommen.");
  else if (/\b(dumm|bloed|doof|schlecht|nutzlos|stupid|useless)\b/.test(n)) text = t("Das tut mir leid – ich verstehe noch nicht alles. Probier es mit einem der Vorschläge unten.");
  else if (/\b(toll|super|klasse|cool|nett|lustig|witzig|great|awesome|funny|liebe|magst|gefuehle)\b/.test(n)) text = t("Danke, das freut mich! Ich bin zwar nur ein regelbasierter Helfer, aber ein motivierter.");
  else if (/\b(was machst du)\b/.test(n)) text = t("Ich warte darauf, dir die nächste Bewegungspause zu planen.");
  else text = s.state.lastPlan ? t("Alles klar. Sag „Starten“, wenn du loslegen willst.") : t("Alles klar. Was darf es sein?");
  const chips = s.state.lastPlan ? [t("Starten"), t("Kürzer"), t("Was soll ich jetzt machen?")] : [t("Was soll ich jetzt machen?"), t("Ich bin müde"), t("Was kannst du?")];
  return { reply: mk("smalltalk", text, s, { chips, confidence: 0.8 }) };
}

function helpOut(s: Sig): Out {
  const caps = [
    t("Pläne für Büro und Studio – mit Dauer, Fokus, Geräten und Einschränkungen"),
    t("Sofort starten, zum Beispiel „2 Minuten Nacken los“"),
    t("Empfehlung für jetzt – passend zu Uhrzeit, Tag und Woche"),
    t("Auf deine Verfassung eingehen: müde, gestresst, verspannt"),
    t("Übungen erklären und Alternativen vorschlagen"),
    t("Deine Daten auswerten: Pausen, Serie, Sätze, Bestleistungen"),
    t("Wissensfragen zu Pausen, Training und Kineo"),
    t("Einstellungen ändern und Bereiche öffnen"),
    t("Vorlieben merken, etwa „ich mag keine Burpees“"),
    t("Befinden eintragen und zeigen, was ein Programm verändert"),
    t("Quiz „Stimmt das?“ mit Quellen starten"),
  ];
  return {
    reply: mk("help", t("Ich plane und starte Pausen und Workouts, beantworte Trainingsfragen, werte deine Daten aus und ändere Einstellungen. Alles läuft lokal auf diesem Gerät, ohne Sprachmodell."), s, {
      details: helpDetails(), answer: { title: t("Das kann ich"), bullets: caps }, confidence: 0.9,
      chips: [t("Was soll ich jetzt machen?"), t("Plane 5 Minuten Nacken"), t("Wie war meine Woche?"), t("Was ist ein Deload?"), t("Stimme aus")],
    }),
  };
}

/* Plan, Sofortstart, Empfehlung */

function slotWeights(s: Sig): number[] {
  const p = s.p, w: number[] = [];
  if (p.minutes != null) w.push(0.45);
  if (p.focus) w.push(0.35);
  if (p.equipment) w.push(0.3);
  if (p.limitations.length) w.push(0.25);
  if (p.goal) w.push(0.35);
  if (p.intensity) w.push(0.15);
  if (p.discreet) w.push(0.3);
  if (p.mobility && !p.focus) w.push(0.3);
  return w;
}
const SLOT_ONLY = new Set(["und", "and", "mit", "with", "fuer", "for", "den", "die", "das", "der", "am", "im", "in", "eine", "einen", "ein", "a", "an", "the", "mein", "meinen", "my", "kurz", "kurze", "kurzer", "kleine", "quick", "short", "etwas"]);

function slotOnly(s: Sig): boolean {
  if (s.tok.length > 5) return false;
  const p = s.p;
  const slotish = (w: string) => SLOT_ONLY.has(w) || /^\d+$/.test(w) || !!parseSlots(w).focus || !!parseSlots(w).intensity || !!parseSlots(w).equipment || /^(min|minuten|minutes|stunde|hour|ohne|geraete|schonen|mobility|dehnen|lockern|diskret|unauffaellig|buero|studio|gym)$/.test(w);
  return (p.minutes != null || !!p.focus || !!p.equipment || p.limitations.length > 0 || p.mobility || p.discreet) && s.tok.every(slotish);
}

/** „Mach mal ne Pause an“, „Fang mit 3 Minuten Rücken an“: trennbare Start-Verben. */
const START_PHRASE = /\b(?:pause|pausen) an$|\bmach\w* (?:mal )?(?:ne|eine|die|nen) pause an\b|\bfang\w* (?:\w+ ){1,5}an$|\bbeginn\w* (?:\w+ ){1,4}an$/;

function detPlan(s: Sig): Cand[] {
  const n = s.n, out: Cand[] = [];
  const verb = RXB.planVerb.test(n), noun = RXB.planNoun.test(n);
  const w = slotWeights(s);
  const slots = w.length;
  if (verb) w.push(0.55);
  if (noun) w.push(0.45);
  if (s.p.minutes != null && /\b(nur|noch|gerade|only|just|got|habe|hab|have)\b/.test(n) && !s.q && !RXB.habit.test(n) && !RXB.remember.test(n)) w.push(0.4);
  let score = noisyOr(w);
  if (slotOnly(s)) score = Math.max(score, 0.65);
  if (s.q && (!verb || (!noun && !slots))) score *= 0.5;
  if (RXB.start.test(n) && !verb) score *= 0.8;
  else if (RXB.start.test(n) && RXB.now.test(n)) score *= 0.85;
  if (START_PHRASE.test(n)) score *= 0.6;
  const sitting = RXB.sitting.test(n);
  if (score > 0.05) out.push({ intent: "plan", score: Math.min(0.95, score), canon: planCanon(s.p), build: () => planOut("plan", s.p, s, { keepText: true, conf: score, sitting }) });
  if (RXB.gap.test(n) && (verb || noun)) out.push({ intent: "plan", score: 0.92, canon: t("Plane die Lücke"), build: () => gapPlanOut(s) });
  return out;
}

function detQuick(s: Sig): Cand[] {
  const n = s.n;
  /* „jetzt bewegen“ (wie der Hauptknopf) = sofort eine Pause */
  if (/^(?:jetzt |sofort |gleich )?(?:bewegen|beweg mich|bewegung|lass uns (?:uns )?bewegen|move|let s move)$/.test(n)) return [{ intent: "quickstart", score: 0.85, canon: t("Starte 3 Minuten"), build: () => quickOut(s) }];
  const st = RXB.start.test(n), now = RXB.now.test(n);
  if (!st && !now) return [];
  if (RXB.startOnly.test(n) && s.state.lastPlan) return [];
  const w: number[] = [];
  if (st) w.push(0.6);
  if (now) w.push(0.45);
  if (RXB.planNoun.test(n)) w.push(0.35);
  if (/\b(kurze?|kurzen|schnelle?|quick|short)\b/.test(n)) w.push(0.15);
  if (s.p.minutes != null) w.push(0.3);
  if (s.p.focus) w.push(0.2);
  if (s.p.discreet) w.push(0.2);
  let score = noisyOr(w);
  if (/(?:^|\s)los$/.test(n)) score = noisyOr([score, 0.3]);
  if (START_PHRASE.test(n)) score = noisyOr([score, 0.3]);
  else if (RXB.planVerb.test(n)) score *= st && now ? 0.92 : 0.6;
  if (s.q) score *= 0.3;
  if (!st && w.length < 2) score *= 0.6;
  return [{ intent: "quickstart", score, canon: s.p.minutes ? t("Starte {n} Minuten", { n: s.p.minutes }) : t("Starte 3 Minuten"), build: () => quickOut(s) }];
}

function recentRed(s: Sig): boolean {
  return s.state.hintsShown.some((h) => h.startsWith("red@") && s.state.turn + 1 - Number(h.slice(4)) <= 4);
}

function quickOut(s: Sig): Out {
  const p = withMemory(s.p, s);
  const area: Area = p.area ?? (p.minutes != null && p.minutes > 20 ? "studio" : p.goal ? "studio" : s.ctx.mode === "studio" && (p.minutes == null || p.minutes >= 10) ? "studio" : "buero");
  if (area === "studio") {
    const o = planOut("quickstart", { ...p, area: "studio" }, s, { conf: 0.85 });
    const start = o.patch?.lastPlan?.start;
    if (start && !s.extra.playerActive && !recentRed(s)) o.reply.auto = { label: t("Starten"), run: "startPlan", payload: start };
    o.reply.text = clamp(`${t("Los geht’s:")} ${firstSentence(o.reply.text)}`);
    return o;
  }
  const minutes = Math.max(2, Math.min(20, Math.round(p.minutes ?? 3)));
  const region = p.focus ? BUERO_REGION[p.focus] : undefined;
  const payload: QuickStartPayload = { minutes, ...(region ? { focus: region } : {}), ...(p.discreet ? { discreet: true } : {}) };
  const f = p.focus ? focusLabel(p.focus) : "";
  if (s.extra.playerActive || recentRed(s)) {
    const text = s.extra.playerActive ? t("Gerade läuft schon eine Einheit – beende sie zuerst, dann starte ich die nächste.") : t("Nach den genannten Warnzeichen starte ich nichts automatisch – bitte erst ärztlich abklären lassen.");
    return { reply: mk("quickstart", text, s, { parsed: p, confidence: 0.85, actions: [{ label: t("Trotzdem starten"), run: "quickStart", payload }], chips: [t("Was soll ich jetzt machen?"), t("Wie war meine Woche?")] }) };
  }
  const text = f ? t("Los geht’s: {n} Minuten {f}.", { n: minutes, f }) : t("Los geht’s: {n} Minuten Bewegungspause.", { n: minutes });
  return {
    reply: mk("quickstart", text, s, {
      parsed: p, confidence: 0.85, auto: { label: t("Starten"), run: "quickStart", payload },
      chips: [t("Was soll ich jetzt machen?"), t("Wie war meine Woche?"), t("Stimme aus")],
    }),
  };
}

function detRecommend(s: Sig): Cand[] {
  if (!RXB.recommend.test(s.n) && !RXB.recommend.test(s.n0)) return [];
  const slots = s.p.minutes != null || !!s.p.focus;
  const timed = /\b(jetzt|gerade|grad|heute|nun|now|right now)\b/.test(s.n0);
  return [{ intent: "recommend", score: slots ? 0.6 : timed ? 0.97 : 0.9, canon: t("Was soll ich jetzt machen?"), build: () => recommendOut(s) }];
}

function todayBreaks(s: Sig) {
  const d0 = new Date(s.now); d0.setHours(0, 0, 0, 0);
  return s.ctx.history.filter((h) => h.completed && new Date(h.at).getTime() >= d0.getTime() && new Date(h.at).getTime() <= s.now.getTime());
}
function weekBreaks(s: Sig) {
  const ws = weekStart(s.now).getTime();
  return s.ctx.history.filter((h) => h.completed && new Date(h.at).getTime() >= ws);
}
function weekSessions(s: Sig) {
  const ws = weekStart(s.now).getTime();
  return s.ctx.gym.sessions.filter((x) => new Date(x.at).getTime() >= ws);
}

const GROUP_FOCUS: Record<string, BodyFocus> = {
  "Nacken und Schultern": "nacken", "Brustwirbelsäule und Rücken": "ruecken", "Handgelenke": "handgelenke", "Hüfte": "huefte", "Beine": "beine", "Sprunggelenke": "beine",
};
/** Körperbereiche dieser Woche ohne Pause (nur wenn es schon Pausen gibt). */
function weekGaps(s: Sig): { label: string; focus: BodyFocus }[] {
  const br = weekBreaks(s);
  if (!br.length) return [];
  const count: Record<string, number> = {};
  AREA_GROUPS.forEach((g) => { count[g.label] = 0; });
  br.forEach((h) => h.ids.forEach((id) => { const ex = EXERCISES.find((e) => e.id === id); AREA_GROUPS.forEach((g) => { if (ex?.regions.some((r) => g.regions.includes(r))) count[g.label]++; }); }));
  const prio = ["Brustwirbelsäule und Rücken", "Nacken und Schultern", "Hüfte", "Beine", "Handgelenke"];
  return AREA_GROUPS.filter((g) => count[g.label] === 0 && prio.includes(g.label)).sort((a, b) => prio.indexOf(a.label) - prio.indexOf(b.label)).map((g) => ({ label: areaLabel(g.label), focus: GROUP_FOCUS[g.label] }));
}

function recommendOut(s: Sig): Out {
  if (s.extra.playerActive) {
    return { reply: mk("recommend", t("Bleib dran – die laufende Einheit ist gerade genau richtig."), s, { confidence: 0.9, chips: [t("Wie war meine Woche?"), t("Stimme aus")] }) };
  }
  const h = s.hour, today = todayBreaks(s);
  const last = today.map((x) => new Date(x.at).getTime()).sort((a, b) => b - a)[0];
  const since = last != null ? Math.round((s.now.getTime() - last) / 60000) : undefined;
  const ready = readinessEffect(readinessToday(s.ctx.gym.readiness));
  const base: Parsed = { ...emptyParsed(), intent: "plan" };
  if (s.ctx.mode === "studio") {
    const doneToday = s.ctx.gym.sessions.some((x) => new Date(x.at).toDateString() === s.now.toDateString());
    if (doneToday) return planOut("recommend", { ...base, area: "buero", mobility: true, focus: "mobility", intensity: "leicht", minutes: 5 }, s, { lead: t("Du warst heute schon im Studio – jetzt passt eine lockere Mobility-Pause."), source: "daten" });
    if (ready && ready.level === "niedrig") return planOut("recommend", { ...base, area: "studio", mobility: true, focus: "mobility", intensity: "leicht", minutes: 20 }, s, { lead: t("Deine Tagesform ist heute niedrig – lieber locker und beweglich."), source: "daten" });
    const sf = suggestFocus(s.ctx.gym.sessions);
    return planOut("recommend", { ...base, area: "studio" }, s, { lead: sf.reason, source: "daten" });
  }
  if (since != null && since < 25) {
    return planOut("recommend", { ...base, area: "buero", minutes: 2, discreet: true, intensity: "leicht" }, s, { lead: t("Deine letzte Pause ist erst {n} Minuten her – jetzt reicht etwas Kurzes und Unauffälliges.", { n: since }), source: "daten" });
  }
  const gaps = weekGaps(s);
  if (gaps.length && h >= 9 && h < 18) {
    const g = gaps[0];
    return planOut("recommend", { ...base, area: "buero", minutes: 3, focus: g.focus }, s, { lead: t("Diese Woche kam {area} noch nicht vor – heute ist der Bereich dran.", { area: g.label }), source: "daten" });
  }
  if (h < 10) return planOut("recommend", { ...base, area: "buero", minutes: 3, focus: "mobility", mobility: true, intensity: "leicht" }, s, { lead: t("Guter Start in den Tag: sanft mobilisieren, damit Rücken und Hüfte in Gang kommen.") });
  if (h >= 12 && h < 15) return planOut("recommend", { ...base, area: "buero", minutes: 3, focus: "ganzkoerper", intensity: "normal" }, s, { lead: t("Gegen das Mittagstief hilft kurze, zügige Bewegung.") });
  if (h >= 15 && h < 18) return planOut("recommend", { ...base, area: "buero", minutes: 3, focus: "nacken" }, s, { lead: t("Am Nachmittag tun Nacken und Schultern Bewegung besonders gut.") });
  if (h >= 18 || h < 6) return planOut("recommend", { ...base, area: "buero", minutes: 5, focus: "mobility", mobility: true, intensity: "leicht" }, s, { lead: t("Zum Feierabend: lockere Dehnung zum Abschalten.") });
  if (!today.length) return planOut("recommend", { ...base, area: "buero", minutes: 3 }, s, { lead: t("Heute noch keine Pause – drei Minuten sind ein guter Anfang."), source: "daten" });
  return planOut("recommend", { ...base, area: "buero", minutes: 3, focus: "ruecken" }, s, { lead: t("Zeit für eine kurze Unterbrechung – gut für Rücken und Kreislauf.") });
}

/* Verfassung */

type MoodId = "kopf" | "stress" | "verspannt" | "muede" | "fokus" | "sitzen" | "praesentation" | "energie" | "kalt" | "gelangweilt" | "lustlos";
const MOODS: { id: MoodId; rx: RegExp }[] = [
  { id: "kopf", rx: R("kopfschmerz\\w*|kopfweh|headache\\w*|brummschaedel") },
  { id: "sitzen", rx: R("lange gesessen|langem sitzen|langen sitzen|viel gesessen|seit stunden|den ganzen tag gesessen|ganzen tag sitz\\w*|stundenlang\\w*|sitting all day|sat all day|been sitting|long sitting|nach dem sitzen|zu viel sitzen|zu lange gesessen") },
  { id: "praesentation", rx: R("praesentation\\w*|vortrag\\w*|pitch|vorstellungsgespraech|pruefung\\w*|interview|presentation|rede halten|wichtiges meeting|gleich ein meeting|vor dem meeting|lampenfieber") },
  { id: "stress", rx: R("gestresst|stress\\w*|angespannt|nervoes\\w*|hektisch\\w*|ueberfordert|unruhig\\w*|aufgeregt|gereizt|stressed|anxious|nervous|overwhelmed|unter druck") },
  { id: "verspannt", rx: R("verspann\\w*|steif\\w*|eingerostet|ungelenk|festgefahren|stiff|tight|knotted|tense") },
  { id: "fokus", rx: R("unkonzentriert\\w*|konzentrationsprobleme|fahrig|zerstreut|abgelenkt|unfocused|distracted|cant focus|cannot focus|brain fog|kopf ist voll|nebel im kopf|benebelt|kann mich nicht konzentrieren") },
  { id: "muede", rx: R("muede\\w*|erschoepft\\w*|schlapp\\w*|energielos\\w*|kaputt|platt|ausgelaugt|antriebslos\\w*|schlaefrig\\w*|tired|exhausted|sleepy|drained|low energy|keine energie|wenig energie|mittagstief|lustlos") },
  { id: "kalt", rx: R("kalt|friere\\w*|froestel\\w*|kalte haende|kalte fuesse|cold|freezing") },
  { id: "gelangweilt", rx: R("gelangweilt|langweilig|langeweile|bored|boring") },
  { id: "lustlos", rx: R("keine lust|kein bock|null bock|unmotiviert|demotiviert|motivation|no motivation|not motivated|unmotivated|cant be bothered|don t feel like|dont feel like") },
  { id: "energie", rx: R("motiviert|voller energie|energiegeladen|hibbelig|zappelig|bewegungsdrang|energised|energized|motivated|pumped|lust auf (?:sport|training|bewegung|action)|bock auf (?:sport|training|bewegung)|fit") },
];
const FEEL = R("ich sitze|sitze|ich stehe|i ve been|ive been|ich bin|bin|bin so|ich fuehle mich|fuehle mich|mir ist|ich habe|habe|i am|i feel|feeling|i have|ganz schoen|total|voll|echt|ziemlich|richtig|so|mega|mein \\w+ ist|meine \\w+ sind|heute");

function detMood(s: Sig): Cand[] {
  const m = MOODS.find((x) => x.rx.test(s.n));
  if (!m) return [];
  let score = FEEL.test(s.n) ? 0.88 : s.tok.length <= 3 ? 0.8 : 0.6;
  if (/\b(was hilft|hilft|what helps|tipps?|tips?|ratschlag|advice)\b/.test(s.n) && (s.q || !FEEL.test(s.n))) score = 0.45;
  if (RXB.planVerb.test(s.n) && (s.p.minutes != null)) score = Math.max(0.5, score - 0.2);
  return [{ intent: "mood", score, canon: t("Ich bin müde"), build: () => moodOut(m.id, s, score) }];
}

function moodOut(id: MoodId, s: Sig, conf: number): Out {
  const studio = s.ctx.mode === "studio";
  const base: Parsed = { ...s.p, intent: "plan" };
  const o = (p: Partial<Parsed>, lead: string) => planOut("mood", { ...base, ...p }, s, { lead, conf });
  switch (id) {
    case "kopf": {
      const r = o({ area: "buero", minutes: 2, focus: "nacken", mobility: true, intensity: "leicht" }, t("Bei leichten Kopfschmerzen kann sanftes Lockern von Nacken und Schultern guttun."));
      r.reply.text = clamp(`${t("Bei leichten Kopfschmerzen kann sanftes Lockern von Nacken und Schultern guttun.")} ${t("Bei starken oder ungewohnten Kopfschmerzen bitte nicht trainieren und ärztlich abklären.")}`);
      r.reply.answer = { title: t("Sanft bei Kopfschmerzen"), bullets: [t("Langsam bewegen, nur im angenehmen Bereich."), t("Trinken und ein Blick in die Ferne helfen zusätzlich.")], note: t("Ich kann keine Diagnose stellen.") };
      return r;
    }
    case "stress": return o({ area: "buero", minutes: s.p.minutes ?? 3, focus: s.p.focus ?? "mobility", mobility: true, intensity: "leicht" }, t("Stress? Ruhige Bewegung und lange Ausatmung helfen beim Runterkommen."));
    case "verspannt": return o({ area: "buero", minutes: s.p.minutes ?? 3, focus: s.p.focus ?? "nacken", mobility: true, intensity: "leicht" }, t("Verspannt? Sanftes Lockern im schmerzfreien Bereich tut jetzt gut."));
    case "fokus": return o({ area: "buero", minutes: s.p.minutes ?? 2, focus: "ganzkoerper", intensity: "normal" }, t("Kurz bewegen, dann geht es oft konzentrierter weiter."));
    case "sitzen": return o({ area: "buero", minutes: s.p.minutes ?? 5, focus: s.p.focus ?? "huefte", mobility: true, intensity: "normal" }, t("Nach langem Sitzen tun Hüfte und Rücken Bewegung besonders gut."));
    case "praesentation": return o({ area: "buero", minutes: 2, focus: "schulter", intensity: "leicht" }, t("Vor dem Auftritt: aufrichten, Schultern lösen und ruhig ausatmen."));
    case "kalt": return o({ area: "buero", minutes: 3, focus: "ganzkoerper", intensity: "normal" }, t("Kalt? Ein paar zügige Bewegungen wärmen von innen."));
    case "lustlos": return o({ area: "buero", minutes: 2, focus: "ganzkoerper", intensity: "leicht" }, t("Keine Lust? Zwei Minuten reichen – danach fühlt es sich meist besser an."));
    case "gelangweilt": return o({ area: s.ctx.mode, minutes: s.p.minutes ?? (studio ? undefined : 3), focus: "ganzkoerper", intensity: "normal" }, t("Langeweile? Hier kommt etwas Abwechslung."));
    case "energie": return studio
      ? o({ area: "studio", intensity: "hart" }, t("Viel Energie? Dann darf es heute knackig werden."))
      : o({ area: "buero", minutes: s.p.minutes ?? 5, focus: "ganzkoerper", intensity: "hart" }, t("Viel Energie? Dann darf es knackig werden."));
    case "muede":
    default: return studio
      ? o({ area: "studio", intensity: "leicht", minutes: s.p.minutes ?? 30 }, t("Bei Müdigkeit lieber locker trainieren – Bewegung hilft, aber ohne Vollgas."))
      : o({ area: "buero", minutes: s.p.minutes ?? 3, focus: "ganzkoerper", intensity: "normal" }, t("Müde? Ein paar zügige Bewegungen bringen den Kreislauf in Schwung."));
  }
}

/* Folgefragen zum letzten Plan */

function adjustFeatures(s: Sig) {
  const n = s.n;
  return {
    shorter: RXB.shorter.test(n), longer: RXB.longer.test(n), harder: RXB.harder.test(n), easier: RXB.easier.test(n), reroll: RXB.reroll.test(n),
    discreet: RXB.discreet.test(n), sitting: RXB.sitting.test(n), studio: RXB.forStudio.test(n), office: RXB.forOffice.test(n),
    minutes: s.p.minutes, focus: s.p.focus, equipment: s.p.equipment, limits: s.p.limitations,
  };
}

function detAdjust(s: Sig): Cand[] {
  const f = adjustFeatures(s);
  const any = f.shorter || f.longer || f.harder || f.easier || f.reroll || f.discreet || f.sitting || f.studio || f.office || f.minutes != null || !!f.focus || !!f.equipment || f.limits.length > 0;
  if (!any) return [];
  const lp = s.state.lastPlan;
  if (!lp) {
    const generic = f.shorter || f.longer || f.harder || f.easier || f.reroll;
    if (!generic || s.tok.length > 4) return [];
    return [{ intent: "plan", score: 0.55, canon: t("Plane mir eine Pause"), build: () => planOut("plan", { ...s.p, minutes: f.shorter ? 2 : f.longer ? 10 : s.p.minutes, intensity: f.harder ? "hart" : f.easier ? "leicht" : s.p.intensity }, s, { keepText: true, conf: 0.55 }) }];
  }
  const lead = /^(und|aber|lieber|nur|mach es|mach sie|mach den plan|bitte|dann|and|but|just|only|make it|now|jetzt|eher)\b/.test(s.n);
  let score = s.tok.length <= 6 ? 0.9 : lead ? 0.85 : 0.55;
  if (RXB.remember.test(s.n) || RXB.habit.test(s.n) || RXB.dislike.test(s.n) || RXB.like.test(s.n) || RXB.limitCompound.test(s.n)) score = 0.3;
  if (SET_KEYS.some((x) => x.rx.test(s.n)) || RXB.toStudio.test(s.n) || RXB.toOffice.test(s.n) || (RXB.navVerb.test(s.n) && navTarget(s))) score = Math.min(score, 0.3);
  if (RXB.start.test(s.n) && !RXB.startOnly.test(s.n) && !lead) score = Math.min(score, 0.4);
  const explicitChange = f.shorter || f.longer || f.harder || f.easier || f.reroll || f.studio || f.office || f.discreet || f.sitting;
  if (RXB.planNoun.test(s.n) && !explicitChange && !lead) score = Math.min(score, 0.5);
  if (RXB.planVerb.test(s.n) && RXB.planNoun.test(s.n) && !lead) score = Math.min(score, 0.5);
  if (/^(?:der |die |das |the )?(?:plank|planks)$/.test(s.n)) score = Math.min(score, 0.5);
  if (RXB.planVerb.test(s.n) && !lead && (f.minutes != null || f.focus) && !f.shorter && !f.longer && !f.harder && !f.easier && !f.reroll) score = 0.5;
  if (s.q && !/^(und|and|aber|but)\b/.test(s.n)) score *= 0.4;
  return [{ intent: "adjust", score, canon: t("Kürzer"), build: () => adjustOut(s, lp) }];
}

function adjustOut(s: Sig, lp: LastPlan): Out {
  const f = adjustFeatures(s);
  const p: Parsed = { ...lp.parsed, intent: "plan" };
  let area: Area = lp.area;
  const notes: string[] = [];
  const cur = p.minutes ?? (area === "studio" ? s.ctx.gym.prefs.minutes : 3);
  if (f.studio && area !== "studio") { area = "studio"; if (p.minutes != null && p.minutes < 20) p.minutes = undefined; p.discreet = false; notes.push(t("Okay, fürs Studio.")); }
  else if (f.office && area !== "buero") { area = "buero"; if (p.minutes != null && p.minutes > 20) p.minutes = undefined; p.goal = undefined; notes.push(t("Okay, fürs Büro.")); }
  if (f.minutes != null) { p.minutes = f.minutes; notes.push(t("Okay, {n} Minuten.", { n: f.minutes })); }
  else if (f.shorter) {
    const min = area === "studio" ? 10 : 2;
    const next = Math.max(min, Math.round(cur * 0.6));
    if (next >= cur) notes.push(area === "studio" ? t("Kürzer als zehn Minuten plane ich im Studio nicht.") : t("Kürzer geht es nicht – zwei Minuten sind das Minimum."));
    else notes.push(t("Okay, etwas kürzer."));
    p.minutes = next;
  } else if (f.longer) {
    const max = area === "studio" ? 120 : 20;
    const next = Math.min(max, Math.max(cur + 1, Math.round(cur * 1.6)));
    if (cur >= max) notes.push(area === "buero" ? t("Länger als 20 Minuten geht im Büro nicht – sag „fürs Studio“ für mehr.") : t("Okay, etwas länger."));
    else notes.push(t("Okay, etwas länger."));
    p.minutes = next;
  }
  if (f.harder) { p.intensity = "hart"; notes.push(t("Okay, härter.")); }
  if (f.easier) { p.intensity = "leicht"; notes.push(t("Okay, leichter.")); }
  if (f.equipment) { p.equipment = f.equipment; notes.push(f.equipment === "none" ? t("Okay, ohne Geräte.") : t("Okay, mit Gerät.")); }
  if (f.limits.length) { p.limitations = uniq([...p.limitations, ...f.limits]); notes.push(f.limits.includes("kein_boden") ? t("Okay, ohne Bodenübungen.") : t("Okay, berücksichtigt: {tags}.", { tags: f.limits.map(tagLabel).join(", ") })); }
  if (f.discreet) { p.discreet = true; area = "buero"; notes.push(t("Okay, unauffälliger.")); }
  if (f.focus && !f.studio && !f.office) { p.focus = f.focus; p.mobility = f.focus === "mobility" || p.mobility; notes.push(t("Okay, Fokus {f}.", { f: focusLabel(f.focus) })); }
  if (f.sitting) notes.push(t("Okay, im Sitzen."));
  const reroll = f.reroll || (!notes.length);
  if (reroll && !notes.length) notes.push(t("Okay, andere Übungen."));
  p.area = area;
  const seed = reroll || f.focus ? (lp.seed ?? 0) + 7919 + s.state.turn : lp.seed;
  return planOut("adjust", p, s, { seed, sitting: f.sitting || lp.sitting, lead: notes[0], conf: 0.9, reason: lp.reason, noReason: true });
}

function detStart(s: Sig): Cand[] {
  const lp = s.state.lastPlan;
  if (!RXB.startOnly.test(s.n)) return [];
  if (lp?.start) return [{ intent: "start", score: 0.95, canon: t("Starten"), build: () => startOut(s, lp) }];
  if (RXB.start.test(s.n)) return [{ intent: "quickstart", score: 0.7, canon: t("Starte 3 Minuten"), build: () => quickOut(s) }];
  return [];
}

function startOut(s: Sig, lp: LastPlan): Out {
  const payload = lp.start;
  if (s.extra.playerActive || recentRed(s)) {
    const text = s.extra.playerActive ? t("Gerade läuft schon eine Einheit – beende sie zuerst, dann starte ich die nächste.") : t("Nach den genannten Warnzeichen starte ich nichts automatisch – bitte erst ärztlich abklären lassen.");
    return { reply: mk("start", text, s, { confidence: 0.9, actions: [{ label: t("Trotzdem starten"), run: "startLast", payload }], chips: [t("Was soll ich jetzt machen?"), t("Wie war meine Woche?")] }) };
  }
  const title = lp.title ?? t("Bewegungspause");
  return {
    reply: mk("start", t("Los geht’s: {title}. Viel Spaß!", { title }), s, {
      parsed: lp.parsed, confidence: 0.95, auto: { label: t("Starten"), run: "startLast", payload },
      chips: [t("Wie war meine Woche?"), t("Was soll ich jetzt machen?"), t("Stimme aus")],
    }),
  };
}

/* Folgefragen zur letzten Übung, Erklären, Tauschen, Zeigen */

interface ExRef { area: Area; id: string; name: string }
function lastExercise(st: BrainState): ExRef | undefined {
  const scan = (r?: BrainReply): ExRef | undefined => {
    if (!r) return undefined;
    const d = r.details;
    if (d?.type === "exercise") return { area: d.area, id: d.id, name: d.name };
    if (d?.type === "alternatives") return d.original;
    for (const p of r.parts ?? []) { const x = scan(p); if (x) return x; }
    return undefined;
  };
  return scan(st.last);
}
function lastAlternatives(st: BrainState) {
  const d = st.last?.details;
  return d?.type === "alternatives" ? d.items : undefined;
}

const ORD = R("(?:die |den |das |the )?(?:erste|ersten|erstes|1|eins|first|zweite|zweiten|zweites|2|second|dritte|dritten|drittes|3|third|letzte|letzten|letztes|last)");
function ordinalOf(n: string, len: number): number | undefined {
  if (/\b(erste|ersten|erstes|eins|first|1)\b/.test(n)) return 0;
  if (/\b(zweite|zweiten|zweites|second|2)\b/.test(n)) return 1;
  if (/\b(dritte|dritten|drittes|third|3)\b/.test(n)) return 2;
  if (/\b(letzte|letzten|letztes|last)\b/.test(n)) return len - 1;
  return undefined;
}

/** Wie sicher ist die Übung gemeint? Anteil der getroffenen Namensteile. */
function exStrength(query: string, f: Found): number {
  const qt = tokens(query);
  const nt = norm(f.ex.de).split(" ").filter((w) => w.length >= 3);
  const ntEn = norm(f.ex.en).split(" ").filter((w) => w.length >= 3);
  const near = (q: string, w: string) => q === w || dlDist(q, w, w.length >= 7 ? 2 : 1) <= (w.length >= 7 ? 2 : 1) || (q.length >= 4 && Math.abs(w.length - q.length) <= 2 && (w.startsWith(q) || q.startsWith(w)));
  const cov = (names: string[]) => (names.length ? names.filter((w) => qt.some((q) => near(q, w))).length / names.length : 0);
  return Math.max(cov(nt), cov(ntEn));
}

function detFollowEx(s: Sig): Cand[] {
  const out: Cand[] = [];
  const ex = lastExercise(s.state);
  const alts = lastAlternatives(s.state);
  const n = s.n, len = s.tok.length;
  if (alts?.length && ORD.test(n) && len <= 5) {
    const k = ordinalOf(n, alts.length);
    const it = k != null ? alts[Math.min(k, alts.length - 1)] : undefined;
    if (it) {
      const show = RXB.show.test(n) || RXB.navVerb.test(n);
      out.push({ intent: show ? "show" : "explain", score: 0.95, canon: t("Erkläre die erste"), build: () => (show ? showOut(s, it) : explainOut(s, it, false)) });
    }
  }
  if (ex && len <= 5) {
    if (RXB.why.test(n) && !RXB.planNoun.test(n)) out.push({ intent: "explain", score: 0.95, canon: t("Warum?"), build: () => explainOut(s, ex, true) });
    if (RXB.alt.test(n) && !findInText(s, 0.8)) out.push({ intent: "replace", score: 0.95, canon: t("Alternative?"), build: () => replaceOut(s, ex.name, ex.area) });
    if (RXB.show.test(n) && !navTarget(s)) out.push({ intent: "show", score: 0.95, canon: t("Zeig sie mir"), build: () => showOut(s, ex) });
  }
  if (!ex && s.state.lastPlan && len <= 4) {
    if (RXB.why.test(n)) out.push({ intent: "explain", score: 0.95, canon: t("Warum?"), build: () => planWhyOut(s, s.state.lastPlan as LastPlan) });
    if (RXB.alt.test(n) && !findInText(s, 0.8)) out.push({ intent: "adjust", score: 0.93, canon: t("Andere Übungen"), build: () => adjustOut({ ...s, n: "andere uebungen", p: emptyParsed() }, s.state.lastPlan as LastPlan) });
  }
  return out;
}

function findInText(s: Sig, min: number): Found | null {
  const q = s.rest.replace(R(`${P.alt}|${P.why}|${P.show}|${P.navVerb}`), " ").replace(/\s+/g, " ").trim();
  return q ? findExercise(q, s.ctx.mode, min) : null;
}

function explainOut(s: Sig, ex: ExRef, why: boolean): Out {
  const d = explainExercise(ex.area, ex.id);
  if (!d) return unknownOut(s);
  const text = why ? `${d.name}: ${d.why[0]} ${d.cue}` : `${d.name}: ${d.cue} ${d.steps[0] ?? ""}`;
  return {
    reply: mk("explain", text.trim(), s, {
      details: d, confidence: 0.9,
      actions: [{ label: ex.area === "studio" ? t("In der Studio-Bibliothek ansehen") : t("In der Bibliothek ansehen"), run: "openExercise", payload: { area: ex.area, id: ex.id } satisfies OpenExercisePayload }],
      chips: why ? [t("Alternative?"), t("Zeig sie mir"), t("Plane 5 Minuten Pause")] : [t("Warum?"), t("Alternative?"), t("Zeig sie mir")],
    }),
  };
}

function showOut(s: Sig, ex: ExRef): Out {
  const d = explainExercise(ex.area, ex.id);
  const payload: OpenExercisePayload = { area: ex.area, id: ex.id };
  return {
    reply: mk("show", t("Ich öffne {name}.", { name: ex.name }), s, {
      details: d ?? undefined, confidence: 0.92, auto: { label: t("Ansehen"), run: "openExercise", payload },
      chips: [t("Warum?"), t("Alternative?"), t("Was soll ich jetzt machen?")],
    }),
  };
}

function replaceOut(s: Sig, query: string, prefer?: Area): Out {
  const p: Parsed = { ...s.p, intent: "replace", query, area: prefer ?? s.p.area, limitations: uniq([...s.p.limitations, ...(s.mem.limits ?? [])]) };
  const r = replaceResult(p, memCtx(s, newSeed(s)));
  const ok = r.details?.type === "alternatives" && r.details.items.length > 0;
  return {
    reply: mk("replace", r.text, s, {
      parsed: p, details: r.details, confidence: 0.9,
      chips: ok ? [t("Erkläre die erste"), t("Zeig die erste"), t("Plane 5 Minuten Pause")] : [t("Was kannst du?"), t("Plane 5 Minuten Pause")],
    }),
  };
}

function planWhyOut(s: Sig, lp: LastPlan): Out {
  const p = lp.parsed;
  const bits: string[] = [];
  if (p.focus) bits.push(t("Fokus {f}", { f: focusLabel(p.focus) }));
  if (p.minutes != null) bits.push(t("{n} Minuten", { n: p.minutes }));
  if (p.intensity) bits.push(p.intensity === "hart" ? t("fordernd") : p.intensity === "leicht" ? t("sanft") : t("mittel"));
  if (p.limitations.length) bits.push(p.limitations.map(tagLabel).join(", "));
  const first = lp.reason ?? (bits.length ? t("Der Plan folgt deinen Angaben: {list}.", { list: bits.join(", ") }) : t("Der Plan mischt Übungen, die zu deinem Profil und deiner Woche passen."));
  return {
    reply: mk("explain", `${first} ${t("Kurze, regelmäßige Bewegung unterbricht das Sitzen und hält Gelenke und Muskeln in Schwung.")}`, s, {
      parsed: p, confidence: 0.9, chips: [t("Starten"), t("Andere Übungen"), t("Kürzer")],
      answer: { title: lp.title ?? t("Dein Plan"), bullets: bits.length ? bits : [t("Abwechslungsreiche Auswahl passend zu deinem Profil.")] },
    }),
  };
}

function detExplain(s: Sig): Cand[] {
  const n = s.n, out: Cand[] = [];
  const explicit = /\b(erklaer\w*|erlaeuter\w*|wie geht|wie gehen|wie mache ich|wie mach ich|wie macht man|wie mach man|wie fuehrt man|richtig aus(?:fuehren|gefuehrt)|wie fuehre ich|ausfuehrung|technik|explain\w*|how do i|how to|beschreib\w*|anleitung|zeig mir wie)\b/.test(n);
  const ambiguous = /\b(was ist|was sind|was bringt|was bringen|warum|wieso|weshalb|wozu|what is|whats|why|wofuer)\b/.test(n);
  const repl = RX.replace.test(n);
  if (repl) {
    const q = replaceQuery(s.rest);
    const f = findExercise(q, s.p.area ?? s.ctx.mode);
    if (!RXB.dislike.test(n)) out.push({ intent: "replace", score: f ? 0.9 : 0.5, canon: t("Was statt Burpees?"), build: () => replaceOut(s, q) });
  }
  if (explicit || ambiguous) {
    const q = explainQuery(s.rest);
    const f = q ? findExercise(q, s.p.area ?? s.ctx.mode) : null;
    const strong = f ? exStrength(q, f) >= 0.5 && f.score >= 0.85 : false;
    const score = f ? (explicit ? (strong ? 0.92 : 0.86) : strong ? 0.82 : 0.5) : explicit ? 0.4 : 0.2;
    const why = /\b(warum|wieso|weshalb|wozu|was bringt|was bringen|why|wofuer)\b/.test(n);
    if (f) out.push({ intent: "explain", score, canon: t("Erkläre {name}", { name: f.area === "buero" ? exName(f.ex) : getLang() === "en" ? f.ex.en : f.ex.de }), build: () => explainOut(s, { area: f.area, id: f.ex.id, name: f.area === "buero" ? exName(f.ex) : getLang() === "en" ? f.ex.en : f.ex.de }, why) });
    else out.push({ intent: "explain", score, build: () => notFoundOut(s) });
  }
  const navish = RXB.navVerb.test(n) && !navTarget(s);
  if (navish && !explicit) {
    const q = s.rest.replace(R(P.navVerb), " ").replace(/\b(mir|mal|die|den|das|uebung)\b/g, " ").replace(/\s+/g, " ").trim();
    const f = q ? findExercise(q, s.ctx.mode, 0.8) : null;
    if (f && exStrength(q, f) >= 0.5) {
      const ref: ExRef = { area: f.area, id: f.ex.id, name: f.area === "buero" ? exName(f.ex) : getLang() === "en" ? f.ex.en : f.ex.de };
      out.push({ intent: "show", score: 0.86, build: () => showOut(s, ref) });
    } else if (/\b(uebung|exercise)\b/.test(n)) out.push({ intent: "explain", score: 0.7, build: () => notFoundOut(s) });
  }
  return out;
}

function notFoundOut(s: Sig): Out {
  return {
    reply: mk("explain", t("Diese Übung habe ich nicht gefunden. Nenne mir den Namen so, wie er in der Übungsbibliothek steht."), s, {
      details: helpDetails(), confidence: 0.4, chips: [t("Öffne Übungen"), t("Erkläre Plank"), t("Was kannst du?")],
    }),
  };
}

/* Wissen */

function detKnowledge(s: Sig): Cand[] {
  const a = kbSearch(s.n), b = s.n0 !== s.n ? kbSearch(s.n0) : [];
  const hits = (b[0]?.conf ?? 0) > (a[0]?.conf ?? 0) ? b : a;
  if (!hits.length) return [];
  let conf = hits[0].conf;
  if (conf >= 0.95) return [{ intent: "knowledge", score: 0.97, canon: kbChip(hits[0].entry), build: () => knowledgeOut(hits, s, 0.97) }];
  if (/\b(habe ich|hab ich|bin ich|did i|have i|diese woche|this week|bisher|so far|mein\w* letzte\w*|my last|last time|wann war (?:mein|meine)|meine (?:woche|serie|pausen|workouts?|minuten|saetze|statistik|daten|bestleistung)|my (?:week|streak|breaks|workouts?|minutes|sets|stats))\b/.test(s.n)) conf *= 0.65;
  if (s.q) conf += 0.08;
  else if (conf < 0.95 && !/\b(info\w*|tipps?|tips?|wissen|erklaer\w*|fakten|facts?|hilfe|help)\b/.test(s.n)) conf *= 0.65;
  if (s.p.minutes != null && !s.q) conf -= 0.2;
  if (RXB.planVerb.test(s.n) && !s.q) conf -= 0.25;
  conf = Math.max(0, Math.min(0.93, conf));
  return [{ intent: "knowledge", score: conf, canon: kbChip(hits[0].entry), build: () => knowledgeOut(hits, s, conf) }];
}

function knowledgeOut(hits: KbHit[], s: Sig, conf: number): Out {
  const top = hits[0].entry;
  const a = kbAnswer(top);
  const sep = /[?!]$/.test(a.title) ? " " : a.bullets[0].includes(":") ? " – " : ": ";
  const text = `${a.title}${sep}${a.bullets[0]}${top.health ? ` ${t("Das ist allgemeine Information, keine Diagnose.")}` : ""}`;
  const chips: string[] = [];
  const second = hits[1];
  if (second && second.conf >= 0.45 && hits[0].score - second.score < hits[0].score * 0.2) chips.push(kbChip(second.entry));
  const related = KB.filter((e) => e.cat === top.cat && e.id !== top.id && e.id !== second?.entry.id);
  const off = s.state.turn % Math.max(1, related.length);
  related.slice(off).concat(related.slice(0, off)).slice(0, 2).forEach((e) => chips.push(kbChip(e)));
  chips.push(top.cat === "training" ? t("Plane ein Studio-Workout") : top.cat === "app" ? t("Was kannst du?") : t("Plane 5 Minuten Pause"));
  /* Welle 10: passende Wissensfragen führen direkt zum passenden Programm */
  const pid = KB_PROG[top.id];
  const actions: BrainAction[] | undefined = pid === "*" ? [{ label: t("Programme ansehen"), run: "openPanel", payload: { panel: "programme" } }]
    : pid ? [{ label: t("Programm ansehen"), run: "openPanel", payload: { panel: "programm", id: pid } }] : undefined;
  return { reply: mk("knowledge", text, s, { answer: a, confidence: conf, chips, actions }) };
}

/* Navigation, Einstellungen, Modus, Rückgängig */

const NAV: { b: NavTarget; s: NavTarget; rx: RegExp }[] = [
  { b: "fortschritt", s: "tr-verlauf", rx: R("fortschritt\\w*|statistik\\w*|verlauf|historie|progress|stats|statistics|history|auswertung\\w*|erfolge|achievements|diagramm\\w*|charts?|tagebuch") },
  { b: "uebungen", s: "tr-uebungen", rx: R("uebungen|uebungsbibliothek|bibliothek|library|exercises|katalog|uebungskatalog") },
  { b: "tr-coach", s: "tr-coach", rx: R("coach") },
  { b: "planen", s: "tr-coach", rx: R("plan|planer|planen|kalender|wochenplan|planner|calendar|schedule|trainingsplan|planung") },
  { b: "profil", s: "profil", rx: R("profil|einstellungen|settings|profile|konto|account|praeferenzen|preferences") },
  { b: "heute", s: "tr-start", rx: R("heute|startseite|home|today|uebersicht|overview|dashboard|start|training") },
];
/* Kapitel als Sprungziel (Welle 5): Favoriten, Trainingsblock, Studio-Termine, Muskel-Explorer, Übungen selbst auswählen */
interface NavChapter { to: NavTarget; ch: string; name: string; rx: RegExp; studioOnly?: boolean }
const NAV_CH: NavChapter[] = [
  { to: "tr-coach", ch: "pl:gespeichert", name: "Favoriten", rx: R("favoriten|lieblingsworkouts?|gespeicherte(?:n)? workouts?|meine workouts|saved workouts?|favou?rite workouts?|favou?rites"), studioOnly: true },
  { to: "tr-coach", ch: "pl:block", name: "Trainingsblock", rx: R("trainingsblock\\w*|training ?block|periodisierung|periodi[sz]ation|block planen|plan a block") },
  { to: "tr-coach", ch: "pl:termine", name: "Studio-Termine", rx: R("studio ?termine?|trainingstermine?|workout ?termine?|gym schedule|training schedule") },
  { to: "tr-uebungen", ch: "su:muskeln", name: "Muskel-Explorer", rx: R("muskel ?explorer|muskelkarte|muscle (?:map|explorer)") },
  { to: "planen", ch: "bp:heute", name: "Tageslinie", rx: R("tageslinie|tagesplan|tagesablauf|zeitleiste|day ?line|my day plan|daily plan|timeline") },
  { to: "tr-uebungen", ch: "su:bibliothek", name: "Studio-Bibliothek", rx: R("uebungen (?:selbst |einzeln )?(?:aus)?waehlen|workout selbst zusammenstellen|eigenes workout aus (?:der bibliothek|uebungen)|pick (?:my own )?exercises|build my own workout") },
];
function navChapter(s: Sig): NavChapter | undefined {
  for (const x of NAV_CH) {
    if (!x.rx.test(s.n)) continue;
    if (x.studioOnly && s.ctx.mode !== "studio" && !/\b(workouts?|studio|gym)\b/.test(s.n)) continue;
    return x;
  }
  return undefined;
}

const navLabel = (to: NavTarget) => {
  switch (to) {
    case "heute": return t("Öffne Heute");
    case "uebungen": return t("Öffne Übungen");
    case "planen": return t("Öffne Planen");
    case "fortschritt": return t("Öffne Fortschritt");
    case "profil": return t("Öffne Profil");
    case "tr-start": return t("Öffne Studio-Start");
    case "tr-coach": return t("Öffne den Coach");
    case "tr-uebungen": return t("Öffne Studio-Übungen");
    case "tr-verlauf": return t("Öffne Studio-Verlauf");
  }
};

function navTarget(s: Sig): NavTarget | undefined {
  const c = navChapter(s);
  if (c) return c.to;
  const n = s.n;
  const studio = /\b(studio|gym|training\w*)\b/.test(n) ? true : /\b(buero|office)\b/.test(n) ? false : s.ctx.mode === "studio";
  for (const x of NAV) if (x.rx.test(n)) return /\btraining\b/.test(n) && x.b === "heute" ? "tr-start" : studio ? x.s : x.b;
  return undefined;
}

function detNavigate(s: Sig): Cand[] {
  const to = navTarget(s);
  if (!to) return [];
  const verb = RXB.navVerb.test(s.n);
  const ch = navChapter(s);
  if (ch) {
    /* „Zeig meine Favoriten“, „Muskelkarte“ – aber „Was ist ein Trainingsblock?“ bleibt eine Wissensfrage */
    /* „Übungen selbst auswählen“ ist eindeutig (selbst wählen statt planen lassen), „Block planen“ fast */
    const own = ch.ch === "su:bibliothek", act = /\b(block planen|plan a block)\b/.test(s.n);
    let sc = own ? 0.97 : verb ? 0.94 : act ? 0.92 : s.tok.length <= 3 ? 0.7 : 0;
    if (s.q && !/\b(wo|where)\b/.test(s.n)) sc *= 0.5;
    if (!sc) return [];
    return [{ intent: "navigate", score: sc, canon: t("Öffne {target}", { target: t(ch.name) }), build: () => navOut(s, ch.to, ch) }];
  }
  let score = verb ? 0.93 : s.tok.length <= 2 && /\b(einstellungen|settings|profil|profile|bibliothek|library|kalender|calendar|coach)\b/.test(s.n) ? 0.62 : 0;
  if (s.q && !/\b(wo|where)\b/.test(s.n)) score *= 0.5;
  if (RXB.planVerb.test(s.n) && to === "planen" && !/\b(oeffne\w*|zeig\w*|open|show|go to|wechsel\w*)\b/.test(s.n)) score *= 0.4;
  if (!score) return [];
  return [{ intent: "navigate", score, canon: navLabel(to), build: () => navOut(s, to) }];
}

function navName(to: NavTarget): string {
  switch (to) {
    case "heute": return t("Heute");
    case "uebungen": return t("Übungen");
    case "planen": return t("Planen");
    case "fortschritt": return t("Fortschritt");
    case "profil": return t("Profil");
    case "tr-start": return t("Studio-Start");
    case "tr-coach": return t("Coach");
    case "tr-uebungen": return t("Studio-Übungen");
    case "tr-verlauf": return t("Studio-Verlauf");
  }
}

function navOut(s: Sig, to: NavTarget, ch?: NavChapter): Out {
  const label = ch ? t("Öffne {target}", { target: t(ch.name) }) : navLabel(to);
  const text = t("Ich öffne {target}.", { target: ch ? t(ch.name) : navName(to) });
  const chips = to.startsWith("tr-") ? [t("Plane ein Studio-Workout"), t("Was fehlt mir?")] : [t("Was soll ich jetzt machen?"), t("Wie war meine Woche?")];
  const payload: NavPayload = ch ? { to, chapter: ch.ch } : { to };
  return { reply: mk("navigate", text, s, { confidence: 0.93, auto: { label, run: "navigate", payload }, chips }) };
}

const SET_KEYS: { key: SettingKey; rx: RegExp }[] = [
  /* Auszeit (Urlaub, krank, Pause): Serie bleibt, keine Erinnerungen – vor „Erinnerungen“, damit „eine Woche nicht erinnern“ hier landet */
  { key: "auszeit", rx: R("auszeit\\w*|urlaub\\w*|ferien|time off|vacation|on holiday|krankgeschrieben|krank geschrieben|^pausier\\w*(?: bitte)?$|pausier\\w* (?:die app|alles)|erinner\\w* (?:eine|1|zwei|2) wochen? pausier\\w*|(?:eine|1|zwei|2) wochen? (?:keine|nicht|ohne) erinner\\w*|erinner\\w* mich (?:eine|1|zwei|2) wochen? nicht|(?:take|taking) (?:a )?break from kineo") },
  { key: "talk", rx: R("sprich (?:weniger|mehr|knapper|ausfuehrlicher)|(?:weniger|mehr) (?:reden|sprechen|erklaeren|ansagen)|red\\w* (?:weniger|mehr)|nicht so viel (?:reden|quatschen|erklaeren)|knapper|ausfuehrlicher|gespraechig\\w*|talk (?:less|more)|less talking|more talking|fewer announcements") },
  { key: "haptics", rx: R("vibration\\w*|vibrier\\w*|haptik|haptic\\w*|ruettel\\w*") },
  { key: "wake", rx: R("bildschirm darf (?:wieder )?ausgehen|bildschirm (?:soll |muss )?(?:an ?bleiben|anlassen|an lassen|nicht ausgehen|nicht ausschalten|wach halten)|bildschirm an|display (?:an|wach)|screen (?:on|awake)|keep (?:the )?screen (?:on|awake)|anbleiben|wake ?lock|bildschirmsperre") },
  { key: "captions", rx: R("untertitel\\w*|captions?|subtitles?|einblendung\\w*") },
  { key: "weeklyGoal", rx: R("wochenziel\\w*|weekly goal|ziel pro woche|pausen pro woche|breaks per week") },
  { key: "reminders", rx: R("erinnerung\\w*|erinnere mich|erinner mich|reminders?|benachrichtigung\\w*|notifications?|remind me") },
  { key: "music", rx: R("musik|music|klangwelt|hintergrundmusik|soundtrack|playlist|lautstaerke|volume") },
  { key: "voice", rx: R("stimme|sprachausgabe|vorlesen|vorleser\\w*|ansage\\w*|sprecher\\w*|voice|speech|sprechen|reden") },
  { key: "sound", rx: R("toene|ton|sounds?|klaenge|klang|signalton\\w*|piep\\w*|beeps?|geraeusche?|soundeffekte?") },
  { key: "theme", rx: R("design|theme|farbschema|dark ?mode|darkmode|light ?mode|nachtmodus|dunkelmodus|hellmodus|erscheinungsbild|dunkel\\w* (?:modus|design|ansicht)|hell\\w* (?:modus|design|ansicht)") },
  { key: "lang", rx: R("sprache|language|auf englisch|in english|auf deutsch|in german|englisch|english|deutsch|german") },
  { key: "effects", rx: R("effekte?|animationen?|bewegungseffekte|effects?|animations?") },
];
const OFF = R("aus|ausschalten|ausmachen|abschalten|abstellen|deaktivier\\w*|stumm\\w*|off|disable\\w*|mute\\w*|weg|ruhe|still|nicht mehr|kein\\w*|ohne|stop\\w*|stopp|nie")
const ON = R("an|ein|einschalten|anschalten|anmachen|aktivier\\w*|on|enable\\w*|unmute|wieder an|wieder ein|mit|aufdrehen");

function numberIn(n: string): number | undefined {
  const words: Record<string, number> = { eins: 1, ein: 1, eine: 1, zwei: 2, drei: 3, vier: 4, fuenf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwoelf: 12, fuenfzehn: 15, zwanzig: 20, dreissig: 30, vierzig: 40, fuenfzig: 50, sechzig: 60, neunzig: 90, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, ninety: 90 };
  for (const w of n.split(" ")) { if (/^\d{1,3}$/.test(w)) return Number(w); if (words[w] != null && w !== "ein" && w !== "eine") return words[w]; }
  return undefined;
}

function settingValue(key: SettingKey, n: string): string | number | boolean | undefined {
  const off = OFF.test(n), on = ON.test(n);
  switch (key) {
    case "theme":
      if (/\b(dunkel\w*|dunkl\w*|dark|nacht\w*|schwarz\w*)\b/.test(n)) return "dunkel";
      if (/\b(hell\w*|light|weiss\w*)\b/.test(n)) return "hell";
      if (/\b(system|automatisch|auto)\b/.test(n)) return "system";
      return undefined;
    case "lang":
      if (/\b(englisch|english|en)\b/.test(n)) return "en";
      if (/\b(deutsch|german|de)\b/.test(n)) return "de";
      return undefined;
    case "effects":
      if (/\b(auto\w*|standard|default)\b/.test(n)) return "auto";
      if (/\b(ruhig\w*|weniger|reduzier\w*|dezent\w*|sanft\w*|less|calm\w*|aus|off|minimal)\b/.test(n)) return "ruhig";
      if (/\b(voll|mehr|alle|full|more|an|ein|on|maximal)\b/.test(n)) return "voll";
      return undefined;
    case "weeklyGoal": {
      const v = numberIn(n);
      return v != null ? Math.max(1, Math.min(50, v)) : undefined;
    }
    case "reminders": {
      if (/\b(jede stunde|stuendlich|every hour|hourly)\b/.test(n)) return 60;
      if (/\b(jede halbe stunde|halbstuendlich|every half hour)\b/.test(n)) return 30;
      const m = /\b(?:alle|every|jede|im abstand von)\s+(\d{1,3}|\w+)\s*(?:min\w*|minutes?)\b/.exec(n);
      if (m) { const v = numberIn(m[1]); if (v) return Math.max(15, Math.min(240, v)); }
      if (off) return false;
      if (/\b(einschalten|anschalten|aktivier\w*|enable\w*|on|wieder an)\b/.test(n) || /\berinnerung\w* (an|ein)\b/.test(n)) return true;
      return undefined;
    }
    case "auszeit": {
      if (/\b(beend\w*|vorbei|zu ende|stopp?|end|over|finish\w*)\b/.test(n)) return false;
      const why = /\b(krank\w*|erkaelt\w*|fieber|infekt|grippe|sick|ill|flu)\b/.test(n) ? "krank" : /\b(urlaub\w*|ferien|vacation|holiday)\b/.test(n) ? "urlaub" : "pause";
      const dur = /\b(?:zwei|2) wochen\b|\btwo weeks\b|\b2 weeks\b/.test(n) ? "w2" : /\b(?:eine|ein|1) woche\b|\b(?:one|a|1) week\b/.test(n) ? "w1"
        : /\b(bis freitag|diese woche|bis zum wochenende|until friday|this week)\b/.test(n) ? "fr" : /\b(nur heute|heute|today)\b/.test(n) ? "heute" : "";
      return dur ? `${dur}:${why}` : undefined;
    }
    case "talk":
      if (/\b(weniger|knapper|less|fewer|nicht so viel)\b/.test(n)) return "knapp";
      if (/\b(mehr|ausfuehrlicher|more|gespraechig\w*)\b/.test(n)) return "viel";
      if (/\b(normal|standard)\b/.test(n)) return "normal";
      return undefined;
    case "wake":
      if (/\b(darf ausgehen|ausgehen lassen|nicht anlassen|aus|off|deaktivier\w*)\b/.test(n) && !/\bnicht ausgehen|nicht ausschalten\b/.test(n)) return false;
      return true;
    case "music":
      if (/\b(leiser|lower|quieter|softer|weniger laut|runter)\b/.test(n)) return "leiser";
      if (/\b(lauter|louder|higher|rauf|hoch)\b/.test(n)) return "lauter";
      if (off) return false;
      if (on) return true;
      return undefined;
    default:
      if (off && !/\b(wieder an|wieder ein)\b/.test(n)) return false;
      if (on) return true;
      return undefined;
  }
}

function detSetting(s: Sig): Cand[] {
  const n = s.n;
  const k = SET_KEYS.find((x) => x.rx.test(n));
  const out: Cand[] = [];
  if (k) {
    if (k.key === "reminders" && /\b(remind me (?:of|about|to)|erinner\w* mich an (?:die|eine|den)\b)/.test(n) && !/\b(alle|every|aus|off)\b/.test(n)) return [];
    if (k.key === "auszeit" && !/\b(auszeit\w*|time off)\b/.test(n) && /\b(uebung\w*|workout\w*|training|trainier\w*|hotel|plan\w*|programm\w*|exercises?|routine)\b/.test(n)) return [];
    if (k.key === "auszeit" && /\b(naechste woche|naechsten montag|ab montag|ab morgen|morgen|next week|from monday|tomorrow)\b/.test(n) && !/\b(beend\w*|vorbei|end)\b/.test(n)) {
      return [{ intent: "setting", score: 0.9, canon: t("Auszeit bis Freitag"), build: () => ({ reply: mk("setting", t("Eine Auszeit beginnt immer am selben Tag. Sag am ersten freien Tag einfach „Auszeit“ – oder starte sie jetzt."), s, { confidence: 0.9, chips: [t("Auszeit bis Freitag"), t("Auszeit 1 Woche"), t("Danke")] }) }) }];
    }
    if (k.key === "lang" && !/\b(sprache|language|auf|in|switch|wechsel\w*|stell\w*|umstell\w*|change)\b/.test(n) && s.tok.length > 2) return [];
    if (k.key === "voice" && /\b(leiser|lauter|quieter|louder|lautstaerke|volume)\b/.test(n)) return [{ intent: "setting", score: 0.9, canon: t("Sprich weniger"), build: () => voiceVolumeOut(s) }];
    const v = settingValue(k.key, n);
    let score = v != null ? 0.95 : s.tok.length <= 2 ? 0.62 : 0.5;
    if (s.q && v == null) score = 0.35;
    if (s.q && v != null && /^(wie|was|how|what)\b/.test(n)) score = 0.45;
    out.push({ intent: "setting", score, canon: settingCanon(k.key), build: () => (v != null ? settingOut(k.key, v, s) : settingAsk(k.key, s)) });
  } else if (/^(leiser|lauter|quieter|louder)$/.test(n)) {
    out.push({ intent: "setting", score: 0.75, build: () => settingOut("music", /leiser|quieter/.test(n) ? "leiser" : "lauter", s) });
  }
  return out;
}

/** Lautstärke der Stimme regelt das Gerät – ehrlich sagen und passende Alternativen anbieten. */
function voiceVolumeOut(s: Sig): Out {
  return { reply: mk("setting", t("Die Lautstärke der Stimme regelst du am Gerät. Ich kann sie knapper sprechen lassen oder ausschalten."), s, { confidence: 0.9, chips: [t("Sprich weniger"), t("Stimme aus"), t("Musik leiser")] }) };
}

function settingCanon(key: SettingKey): string {
  switch (key) {
    case "talk": return t("Sprich weniger");
    case "haptics": return t("Vibration an");
    case "wake": return t("Bildschirm anlassen");
    case "voice": return t("Stimme aus");
    case "sound": return t("Töne aus");
    case "captions": return t("Untertitel an");
    case "theme": return t("Dunkles Design");
    case "lang": return t("Auf Englisch umstellen");
    case "effects": return t("Effekte ruhiger");
    case "weeklyGoal": return t("Wochenziel auf 10");
    case "reminders": return t("Erinnerungen alle 60 Minuten");
    case "music": return t("Musik leiser");
    case "auszeit": return t("Auszeit bis Freitag");
  }
}

function settingAsk(key: SettingKey, s: Sig): Out {
  let text: string, options: string[];
  switch (key) {
    case "voice": text = t("Soll ich die Stimme ein- oder ausschalten?"); options = [t("Stimme an"), t("Stimme aus")]; break;
    case "sound": text = t("Sollen die Töne an oder aus sein?"); options = [t("Töne an"), t("Töne aus")]; break;
    case "captions": text = t("Untertitel an oder aus?"); options = [t("Untertitel an"), t("Untertitel aus")]; break;
    case "theme": text = t("Welches Design hättest du gern?"); options = [t("Dunkles Design"), t("Helles Design"), t("Design wie System")]; break;
    case "lang": text = t("In welcher Sprache soll ich antworten?"); options = [t("Auf Englisch umstellen"), t("Auf Deutsch umstellen")]; break;
    case "effects": text = t("Effekte ruhiger oder voll?"); options = [t("Effekte ruhiger"), t("Effekte voll")]; break;
    case "weeklyGoal": text = t("Auf wie viele Pausen pro Woche soll das Ziel stehen?"); options = [t("Wochenziel auf 5"), t("Wochenziel auf 10"), t("Wochenziel auf 15")]; break;
    case "reminders": text = t("Wie soll ich dich erinnern?"); options = [t("Erinnerungen alle 60 Minuten"), t("Erinnerungen alle 90 Minuten"), t("Erinnerungen aus")]; break;
    case "music": text = t("Musik leiser, lauter oder aus?"); options = [t("Musik leiser"), t("Musik lauter"), t("Musik aus")]; break;
    case "talk": text = t("Soll ich weniger oder mehr sagen?"); options = [t("Sprich weniger"), t("Sprich mehr")]; break;
    case "haptics": text = t("Vibration an oder aus?"); options = [t("Vibration an"), t("Vibration aus")]; break;
    case "wake": text = t("Soll der Bildschirm während der Übungen an bleiben?"); options = [t("Bildschirm anlassen"), t("Bildschirm darf ausgehen")]; break;
    case "auszeit": text = t("Wie lange soll die Auszeit dauern? Deine Serie bleibt erhalten, und ich erinnere dich in der Zeit nicht."); options = [t("Auszeit bis Freitag"), t("Auszeit 1 Woche"), t("Auszeit 2 Wochen")]; break;
  }
  return { reply: mk("clarify", text, s, { confidence: 0.5, chips: options }), patch: { pending: { kind: `setting:${key}`, options } } };
}

function settingOut(key: SettingKey, value: string | number | boolean, s: Sig): Out {
  let text: string, undo: string | undefined;
  switch (key) {
    case "voice": text = value ? t("Okay, die Stimme ist an.") : t("Okay, die Stimme ist aus."); undo = value ? t("Stimme aus") : t("Stimme an"); break;
    case "sound": text = value ? t("Okay, die Töne sind an.") : t("Okay, die Töne sind aus."); undo = value ? t("Töne aus") : t("Töne an"); break;
    case "captions": text = value ? t("Okay, Untertitel sind an.") : t("Okay, Untertitel sind aus."); undo = value ? t("Untertitel aus") : t("Untertitel an"); break;
    case "theme": text = value === "dunkel" ? t("Okay, dunkles Design.") : value === "hell" ? t("Okay, helles Design.") : t("Okay, das Design folgt jetzt dem System."); undo = value === "dunkel" ? t("Helles Design") : t("Dunkles Design"); break;
    case "lang": text = value === "en" ? t("Okay, ich stelle auf Englisch um.") : t("Okay, ich stelle auf Deutsch um."); undo = value === "en" ? t("Auf Deutsch umstellen") : t("Auf Englisch umstellen"); break;
    case "effects": text = value === "ruhig" ? t("Okay, die Effekte sind jetzt ruhiger.") : value === "voll" ? t("Okay, volle Effekte.") : t("Okay, die Effekte richten sich wieder nach dem Gerät."); undo = value === "ruhig" ? t("Effekte voll") : t("Effekte ruhiger"); break;
    case "weeklyGoal": text = t("Okay, dein Wochenziel ist jetzt {n} Pausen.", { n: value as number }); break;
    case "reminders": text = value === false ? t("Okay, Erinnerungen sind aus.") : value === true ? t("Okay, Erinnerungen sind an.") : t("Okay, ich erinnere dich alle {n} Minuten.", { n: value as number }); undo = value === false ? t("Erinnerungen an") : t("Erinnerungen aus"); break;
    case "music": text = value === "leiser" ? t("Okay, die Musik wird leiser.") : value === "lauter" ? t("Okay, die Musik wird lauter.") : value ? t("Okay, die Musik ist an.") : t("Okay, die Musik ist aus."); undo = value === "leiser" ? t("Musik lauter") : value === "lauter" ? t("Musik leiser") : value ? t("Musik aus") : t("Musik an"); break;
    case "talk": text = value === "knapp" ? t("Okay, ich sage nur noch das Nötigste.") : value === "viel" ? t("Okay, ich erkläre mehr.") : t("Okay, ich spreche wieder normal viel."); undo = value === "knapp" ? t("Sprich mehr") : t("Sprich weniger"); break;
    case "haptics": text = value ? t("Okay, Vibration ist an.") : t("Okay, Vibration ist aus."); undo = value ? t("Vibration aus") : t("Vibration an"); break;
    case "wake": text = value ? t("Okay, der Bildschirm bleibt während der Übungen an.") : t("Okay, der Bildschirm darf wieder ausgehen."); undo = value ? t("Bildschirm darf ausgehen") : t("Bildschirm anlassen"); break;
    case "auszeit": {
      if (value === false) { text = t("Okay, die Auszeit ist beendet – willkommen zurück! Heute reicht eine kurze Pause."); undo = t("Auszeit bis Freitag"); break; }
      const [dur, why] = String(value).split(":");
      const span = dur === "w2" ? t("für zwei Wochen") : dur === "w1" ? t("für eine Woche") : dur === "heute" ? t("für heute") : t("bis Freitag");
      text = why === "krank" ? t("Gute Besserung! Auszeit {span}: Deine Serie bleibt erhalten, und ich erinnere dich in der Zeit nicht.", { span })
        : t("Okay, Auszeit {span}: Deine Serie bleibt erhalten, und ich erinnere dich in der Zeit nicht.", { span });
      undo = t("Auszeit beenden");
      break;
    }
  }
  const chips = uniq([t("Rückgängig"), ...(undo ? [undo] : []), key === "voice" ? t("Töne aus") : t("Stimme aus"), t("Öffne Profil")]);
  return { reply: mk("setting", text, s, { confidence: 0.95, auto: { label: text, run: "setting", payload: { key, value } satisfies SettingPayload }, chips }), patch: { pending: undefined } };
}

function detMode(s: Sig): Cand[] {
  const n = s.n, out: Cand[] = [];
  const lp = s.state.lastPlan;
  if (RXB.toStudio.test(n)) out.push({ intent: "mode", score: 0.9, canon: t("Ins Studio wechseln"), build: () => modeOut("studio", s) });
  else if (RXB.toOffice.test(n)) out.push({ intent: "mode", score: 0.9, canon: t("Ins Büro wechseln"), build: () => modeOut("buero", s) });
  else if (/^(?:studio|gym|fitnessstudio|buero|office)$/.test(n) && !lp) out.push({ intent: "mode", score: 0.55, canon: /studio|gym/.test(n) ? t("Ins Studio wechseln") : t("Ins Büro wechseln"), build: () => modeOut(/studio|gym/.test(n) ? "studio" : "buero", s) });
  return out;
}

function modeOut(area: Area, s: Sig): Out {
  if (s.ctx.mode === area) {
    return { reply: mk("mode", area === "studio" ? t("Du bist schon im Studio.") : t("Du bist schon im Büro-Bereich."), s, { confidence: 0.9, chips: area === "studio" ? [t("Plane ein Studio-Workout"), t("Was soll ich jetzt machen?")] : [t("Plane 5 Minuten Pause"), t("Was soll ich jetzt machen?")] }) };
  }
  const text = area === "studio" ? t("Okay, ich wechsle ins Studio.") : t("Okay, ich wechsle in den Büro-Bereich.");
  const label = area === "studio" ? t("Ins Studio wechseln") : t("Ins Büro wechseln");
  return {
    reply: mk("mode", text, s, { confidence: 0.9, auto: { label, run: "mode", payload: { area } satisfies ModePayload }, chips: area === "studio" ? [t("Plane ein Studio-Workout"), t("Was fehlt mir?"), t("Rückgängig")] : [t("Plane 5 Minuten Pause"), t("Was soll ich jetzt machen?"), t("Rückgängig")] }),
  };
}

function detUndo(s: Sig): Cand[] {
  if (!RXB.undo.test(s.n) || s.tok.length > 4) return [];
  return [{ intent: "undo", score: 0.9, canon: t("Rückgängig"), build: () => undoOut(s) }];
}

function undoOut(s: Sig): Out {
  const a = s.state.last?.auto ?? s.state.last?.parts?.map((x) => x.auto).find((x) => !!x);
  if (a?.run === "setting") {
    const { key, value } = a.payload as SettingPayload;
    const inv: string | number | boolean | undefined = typeof value === "boolean" ? !value : key === "theme" ? (value === "dunkel" ? "hell" : "dunkel") : key === "lang" ? (value === "en" ? "de" : "en")
      : key === "effects" ? (value === "ruhig" ? "voll" : "ruhig") : key === "music" ? (value === "leiser" ? "lauter" : "leiser") : key === "talk" ? (value === "knapp" ? "normal" : "knapp") : key === "reminders" ? false : key === "auszeit" ? false : undefined;
    if (inv != null) { const o = settingOut(key, inv, s); o.reply.kind = "undo"; return o; }
  }
  if (a?.run === "mode") { const o = modeOut((a.payload as ModePayload).area === "studio" ? "buero" : "studio", { ...s, ctx: { ...s.ctx, mode: (a.payload as ModePayload).area } }); o.reply.kind = "undo"; return o; }
  if (a?.run === "remember") { const o = forgetLast(s, a.payload as RememberPayload); o.reply.kind = "undo"; return o; }
  return { reply: mk("undo", t("Da gibt es gerade nichts rückgängig zu machen."), s, { confidence: 0.6, chips: [t("Was soll ich jetzt machen?"), t("Was kannst du?")] }) };
}

/* Auswertungen aus den lokalen Daten */

type StatSub = "gaps" | "best" | "sets" | "workouts" | "today" | "last" | "streak" | "minutes" | "goal" | "week";

function detStats(s: Sig): Cand[] {
  const n = s.n, out: Cand[] = [];
  const data = RXB.dataCue.test(n) || s.q;
  const add = (sub: StatSub, score: number, canon: string) => out.push({ intent: "stats", score, canon, build: () => statsOut(sub, s) });
  if (RXB.gap.test(n) && !RXB.planVerb.test(n)) add("gaps", 0.9, t("Was fehlt mir?"));
  if (/\b(bestleistung\w*|rekord\w*|bester? satz|bestwert\w*|mein\w* beste\w*|hoechste\w* gewicht|schwerste\w*|my best|1rm|1 rm|one rep max|e1rm|maximalkraft|maximalgewicht|personal bests?|personal records?|best sets?|best lifts?|pbs?|wie viel (?:drueck|heb|schaff|stemm)\w*|how much (?:do i|can i) (?:lift|bench|squat|press))\b/.test(n)) {
    add("best", findExercise(s.rest.replace(/\b(bestleistung\w*|rekord\w*|bester? satz|bestwert\w*|beste\w*|hoechste\w*|schwerste\w*|gewicht|best|1rm|1 rm|one rep max|e1rm|maximalkraft|maximalgewicht|personal bests?|personal records?|best sets?|best lifts?|pbs?|beim|bei|im|in|mein\w*|my|for|wie viel|drueck\w*|heb\w*|schaff\w*|stemm\w*|was ist|whats|ist|is)\b/g, " ").trim() || "x", "studio") ? 0.9 : 0.6, t("Was ist mein 1RM?"));
  }
  if (/\b(saetze|sets|satzzahl|volumen|volume)\b/.test(n) && (/\b(wie viele?|how many|anzahl|meine|my|diese woche|this week|letzte\w* (?:7|sieben) tage|bisher|so far)\b/.test(n)) && !/\bpro woche|per week|sollte|should\b/.test(n)) add("sets", 0.88, t("Wie viele Sätze diese Woche?"));
  if (/\b(wie (?:viele|oft)|how (?:many|often)|anzahl)\b/.test(n) && /\b(workouts?|einheiten|trainings?|sessions?|im studio|im gym|at the gym)\b/.test(n) && data && !/\bpro woche|per week|sollte|should\b/.test(n)) add("workouts", 0.88, t("Wie viele Workouts diese Woche?"));
  if (/\b(heute|today)\b/.test(n) && /\b(wie viele?|wie oft|how many|how often|anzahl|wie lange|wie viel|schon)\b/.test(n)) add("today", 0.88, t("Wie viele Pausen heute?"));
  if (/\b(wann|when)\b/.test(n) && /\b(zuletzt|letzte\w*|das letzte mal|last)\b/.test(n) || /\b(zuletzt|last time)\b/.test(n) && s.q || /\b(mein\w* letzte\w*|my last)\b/.test(n) && /\b(training|workout|pause|session|einheit|break)\b/.test(n)) add("last", 0.9, t("Wann war mein letztes Workout?"));
  if (/\b(serie|streak|am stueck|in folge|in a row)\b/.test(n) && (RXB.me.test(n) || /\b(wie lang|wie viele|how long|current|aktuell\w*)\b/.test(n))) add("streak", 0.86, t("Wie lang ist meine Serie?"));
  if (/\b(aktive minuten|wie viele minuten|how many minutes|active minutes|(?:meine )?minuten (?:diese woche|heute|insgesamt|bisher)|my minutes)\b/.test(n) || /\bwie lange\b/.test(n) && /\b(bewegt|trainiert|aktiv)\b/.test(n)) add("minutes", 0.9, t("Meine Minuten diese Woche?"));
  if (/\b(wochenziel|weekly goal|mein ziel|my goal)\b/.test(n) && /\b(wie weit|stand|erreicht|geschafft|schaffe|wie steht|steht mein|how far|hows my|how s my|how is my|progress|fehlt|fehlen|left)\b/.test(n) && !/\b(wie geht|wie funktioniert|how does|how the)\b/.test(n) && numberIn(n) == null) add("goal", 0.86, t("Wie steht mein Wochenziel?"));
  if (/\b(wie viele? pausen|how many breaks|pausen diese woche|breaks this week)\b/.test(n) && !/\b(heute|today)\b/.test(n) && !/\bpro woche|per week|sollte|should|soll ich\b/.test(n)) add("week", 0.86, t("Wie viele Pausen diese Woche?"));
  return out;
}

function detReview(s: Sig): Cand[] {
  const n = s.n;
  const strong = /\b(wie (?:war|lief) (?:meine|die|diese|mein|der|das)|how (?:was|did) my|wochen(?:bilanz|rueckblick|statistik)|rueckblick|zusammenfassung|fass\w* (?:\w+ ){0,4}zusammen|zusammenfass\w*|summary|bilanz|was (?:habe|hab) ich\b.*\b(?:trainiert|gemacht|bewegt)|what did i (?:do|train)|meine woche|my week)\b/.test(n);
  const strong2 = strong || /\b(fass\w* (?:\w+ ){0,4}zusammen|zusammenfass\w*)\b/.test(s.n0);
  if (!strong2 && !RX.review.test(n)) return [];
  let score = strong2 ? 0.9 : 0.78;
  if (!strong2 && /^(wie funktioniert|wie zaehlt|was ist|was bedeutet|was heisst|how does|what is|whats)\b/.test(n)) score = 0.4;
  if (RXB.navVerb.test(n) && navTarget(s)) score = 0.5;
  return [{ intent: "review", score, canon: t("Wie war meine Woche?"), build: () => reviewOut(s) }];
}

/* Monatsrückblick (Welle 9): „Wie war mein Monat?“, „Monatsrückblick“, „letzter Monat“ – Zahlen plus die Story zum Ansehen */
const RX_MONTH = /\b(monats ?(?:rueckblick|bilanz|story|statistik|uebersicht|auswertung)\w*|month(?:ly)? (?:recap|review|summary|story|stats)|(?:wie (?:war|lief)|zeig\w*|zusammenfassung) (?:\w+ ){0,2}(?:monat|month)|(?:mein|meinen|dieser|diesen|letzte\w*) monat|vormonat|my month|this month|last month)\b/;
/* ───────── Welle 10: Wobei hilft was? – Alltagssituationen, Programme, Wissenshappen ───────── */
const SIT_RX: Record<Ctx, RegExp> = {
  sitzen: /\b(lange\w* sitzen|viel\w* sitzen|sitze|sitzt|sitzend\w*|sitzerei|im sitzen|ganzen tag am schreibtisch|gesessen|sitting|sit all day|sedentary)\b/,
  bildschirm: /\b(bildschirm\w*|monitor\w*|screen\w*|nacken\w*|handynacken|augen|auge|eyes?|text neck|neck)\b/,
  tippen: /\b(tippen|tippe|tipperei|tastatur\w*|maus|mausarm|klicken|keyboard|typing|mouse|handgelenk\w*|unterarm\w*|wrists?|forearms?)\b/,
  stress: /\b(stress\w*|gestresst|angespannt|anspannung|nervoes|unruhig|runterkommen|abschalten|entspannen|tense|anxious|calm down|relax)\b/,
  muede: /\b(muede|mueden|muedigkeit|mittagstief|schlapp|energielos|keine energie|tired|sleepy|slump|low energy)\b/,
  ruecken: /\b(ruecken\w*|kreuz|steif|back)\b/,
  kraft: /\b(kraeftiger|staerker|mehr kraft|strength|stronger)\b/,
  balance: /\b(gleichgewicht|balance|wackelig|sicher stehen)\b/,
};
const HELP_RX = /\b(was hilft|hilft (?:gegen|bei)|hilft mir|was (?:kann|soll) ich (?:tun |machen )?(?:gegen|bei)|was mache ich (?:gegen|bei)|was tun (?:gegen|bei)|tipps? (?:gegen|bei|fuer)|uebung\w* (?:gegen|bei|fuer)|programm\w* (?:gegen|bei|fuer)|welche\w* programm\w*|gibt es (?:ein|eine|einen) programm\w*|what helps|helps? (?:with|against)|what can i do (?:about|for|against)|exercises? for|programs? for|tips? for|good for)\b/;
const PAIN_RX = /\b(schmerz\w*|weh|tut weh|kribbel\w*|taub\w*|stechen\w*|pain\w*|ache\w*|hurts?|numb\w*|tingl\w*)\b/;
const EYES_RX = /\b(augen|auge|eyes?)\b/;
const CTX_PROGRAM: Partial<Record<Ctx, string>> = { sitzen: "sitzen-ausgleich", bildschirm: "nacken-kraft", tippen: "haende-tippen", stress: "augen-atem", muede: "snacks", ruecken: "ruecken-mobil", kraft: "kraft-buero" };
const CTX_TIP: Record<Ctx, string> = {
  sitzen: "Gegen langes Sitzen hilft vor allem häufige, kurze Bewegung: alle 20–30 Minuten Waden, Beine und Hüfte aktivieren.",
  bildschirm: "Bei Bildschirmarbeit entlasten Kräftigung für Schultern und oberen Rücken sowie regelmäßige Blickpausen in die Ferne.",
  tippen: "Für Tippen und Maus: Hände und Unterarme zwischendurch bewegen und dehnen, die Schultern locker lassen.",
  stress: "Bei Anspannung hilft langsames Atmen mit langer Ausatmung – schon wenige Minuten.",
  muede: "Im Mittagstief bringen ein paar zügige Minuten Bewegung den Kreislauf in Schwung.",
  ruecken: "Für einen steifen Rücken: die Wirbelsäule in alle Richtungen bewegen und die Position oft wechseln.",
  kraft: "Für mehr Kraft im Alltag: zwei- bis dreimal pro Woche die großen Muskeln fordern – auch in kurzen Einheiten.",
  balance: "Gleichgewicht trainierst du mit kurzen Übungen auf einem Bein oder im Tandemstand – mit Stütze in Reichweite.",
};
const KB_PROG: Record<string, string> = { "sitzen-gesundheit": "sitzen-ausgleich", "stehen-sitzen": "sitzen-ausgleich", augen: "augen-atem", nacken: "nacken-kraft", mittagstief: "snacks", stress: "augen-atem", ruecken: "ruecken-mobil", handgelenk: "haende-tippen", programme: "*" };
const ctxOf = (n: string) => (Object.keys(SIT_RX) as Ctx[]).filter((c) => SIT_RX[c].test(n));

function detSituation(s: Sig): Cand[] {
  const n = s.n;
  const progAsk = /\b(programm\w*|programs?)\b/.test(n);
  const studio = /\b(studio|gym|workout\w*|training\w*|hantel\w*|langhantel)\b/.test(n);
  if (PAIN_RX.test(n) || (studio && !progAsk)) return [];
  /* Vorschläge aus der Wissensbasis („Was hilft gegen Stress?“) bleiben bei ihrer Antwort – die bekommt dort den Programm-Knopf */
  if (KB.some((e) => clean(kbChip(e)).n === n)) return [];
  /* Gesundheitsthemen (Nacken, Stress, Rücken, Handgelenk) beantwortet die Wissensbasis mit Sicherheitshinweis – plus Programm-Knopf */
  const kb = kbSearch(n)[0];
  if (kb && kb.conf >= 0.6 && kb.entry.cat === "gesundheit" && KB_PROG[kb.entry.id]) return [];
  const help = HELP_RX.test(n);
  const ctxs = ctxOf(n);
  if (progAsk && !ctxs.length && /\b(welche|zeig\w*|liste|uebersicht|alle|gibt es|which|show|list|what)\b/.test(n)) return [{ intent: "knowledge", score: 0.9, canon: t("Welche Programme gibt es?"), build: () => programsOut(s) }];
  if (!ctxs.length || (!help && !progAsk)) return [];
  const c: Ctx = ctxs.includes("tippen") ? "tippen" : ctxs.includes("bildschirm") ? "bildschirm" : ctxs[0];
  return [{ intent: "knowledge", score: 0.975, canon: t("Was hilft gegen langes Sitzen?"), build: () => situationOut(s, c) }];
}

function situationOut(s: Sig, c: Ctx): Out {
  const eyes = EYES_RX.test(s.n);
  const pid = eyes ? "augen-atem" : CTX_PROGRAM[c];
  const pg = pid ? PROGRAMS.find((x) => x.id === pid) : undefined;
  const pool = eyes ? ["EX-061", ...exercisesFor(c).filter((id) => id !== "EX-061")] : exercisesFor(c);
  const exs = pool.filter((id) => !s.ctx.blocked.includes(id)).map((id) => EXERCISES.find((e) => e.id === id)).filter((e): e is NonNullable<typeof e> => !!e && e.lvl === 1 && !e.req.length).slice(0, 3);
  const tip = eyes ? t("Für müde Augen: regelmäßig in die Ferne schauen, bewusst blinzeln und den Bildschirm etwa eine Armlänge entfernt aufstellen.") : t(CTX_TIP[c]);
  const prog = pg ? ` ${t("Passend dazu: das Programm „{p}“ ({w} Wochen, {n}× pro Woche).", { p: t(pg.title), w: pg.weeks, n: pg.perWeek })}` : "";
  const bite = randomBite(c, `${s.state.turn}:${c}`);
  const bullets = [
    ...(exs.length ? [t("Sofort machbar: {list}.", { list: exs.map((e) => exName(e)).join(", ") })] : []),
    `${t("Gewusst?")} ${t(bite.text)} (${t(bite.src)})`,
  ];
  const actions: BrainAction[] = [];
  if (pg) actions.push({ label: t("Programm ansehen"), run: "openPanel", payload: { panel: "programm", id: pg.id } });
  actions.push({ label: t("3-Minuten-Pause dafür"), run: "quickStart", payload: { minutes: 3, focus: CTX_REGION[c] } satisfies QuickStartPayload });
  return {
    reply: mk("knowledge", `${tip}${prog}`, s, {
      source: "allgemein", confidence: 0.92, actions,
      answer: { title: t(CTX_LABEL[c]), bullets },
      chips: [t("Erzähl mir was Spannendes"), t("Welche Programme gibt es?"), t("Was soll ich jetzt machen?")],
    }),
  };
}

function programsOut(s: Sig): Out {
  const text = t("Es gibt {n} Programme für den Büro-Alltag. Jedes läuft über einige Wochen und steigert sich von selbst.", { n: PROGRAMS.length });
  return {
    reply: mk("knowledge", text, s, {
      confidence: 0.9,
      answer: { title: t("Programme"), bullets: PROGRAMS.map((p) => `${t(p.title)} – ${t("{w} Wochen · {n}× pro Woche", { w: p.weeks, n: p.perWeek })}`) },
      actions: [{ label: t("Programme ansehen"), run: "openPanel", payload: { panel: "programme" } }],
      chips: [t("Was hilft gegen langes Sitzen?"), t("Was hilft bei müden Augen?"), t("Was hilft beim Tippen?")],
    }),
  };
}

const BITE_RX = /\b(wissenshappen|wissensbox|knowledge box|fun fact|fakt|fakten|gewusst|wusstest du|did you know|erzaehl\w* (?:mir )?(?:was|etwas|noch)|tell me (?:something|a fact|more)|interessant\w*|spannend\w*|trivia)\b/;
function detBite(s: Sig): Cand[] {
  const n = s.n;
  const again = /^(noch (?:einer|eins|einen|mehr)|und noch einer|another(?: one)?|one more|mehr davon|weiter)$/.test(n) && s.state.last?.kind === "bite";
  if (!again && !BITE_RX.test(n)) return [];
  if (/\b(wissensbox|knowledge box|sammlung|gesammelt\w*|collection)\b/.test(n) && !/\b(erzaehl|tell)\b/.test(n)) {
    return [{ intent: "navigate", score: 0.95, canon: t("Wissensbox öffnen"), build: () => ({ reply: mk("navigate", t("Ich öffne deine Wissensbox."), s, { confidence: 0.95, auto: { label: t("Wissensbox öffnen"), run: "openPanel", payload: { panel: "wissen" } }, chips: [t("Erzähl mir was Spannendes"), t("Was hilft gegen langes Sitzen?")] }) }) }];
  }
  if (PAIN_RX.test(n)) return [];
  const c = ctxOf(n)[0];
  return [{ intent: "bite", score: again ? 0.96 : 0.93, canon: t("Erzähl mir was Spannendes"), build: () => biteOut(s, c) }];
}

function biteOut(s: Sig, c?: Ctx): Out {
  const b = randomBite(c, `${s.state.turn}:${s.raw}`);
  const fresh = markBiteSeen(b.id);
  return {
    reply: mk("bite", `${t("Gewusst?")} ${t(b.text)}`, s, {
      confidence: 0.9,
      answer: { title: t(BITE_KIND_LABEL[b.kind]), bullets: [t(b.src)], note: fresh ? t("Neu in deiner Wissensbox.") : undefined },
      actions: [{ label: t("Wissensbox öffnen"), run: "openPanel", payload: { panel: "wissen" } }],
      chips: [t("Noch einer"), t("Was hilft gegen langes Sitzen?"), t("Was soll ich jetzt machen?")],
    }),
  };
}

/* ───────── Welle 11: Befinden, Programm-Wirkung, Quiz, Augen-Pause ───────── */
const CHECKIN_DO_RX = /\b(?:befinden|check ?in|wochen ?check)\b(?: \w+){0,2} (?:eintragen|erfassen|ausfuellen|machen|starten|angeben|notieren|aktualisieren|abgeben)\b|\b(?:trag\w*|mach\w*|start\w*|erfass\w*|oeffne\w*) (?:\w+ ){0,3}(?:befinden|check ?in|wochen ?check)\b|^(?:befinden|check ?in|wochen ?check|weekly check ?in|log (?:my )?(?:wellbeing|check ?in)|do (?:my |the )?check ?in)$/;
const CHECKIN_ASK_RX = /\b(?:wie geht (?:es|s) mir|wie gehts mir|wie fuehl\w* ich mich|mein\w* befinden|befinden\w* (?:verlauf|radar|trend|kurve)|befindens ?(?:verlauf|radar)|how am i (?:doing|feeling)|how do i feel|my (?:wellbeing|well being)|wellbeing (?:trend|history))\b/;
const PROG_EFFECT_RX = /\b(?:wirkt|bringt|brachte|hilft|half|gebracht|geholfen|veraendert|verbessert)\b (?:\w+ ){0,3}(?:mein|meinem|das|dem|dieses|diesem|mein aktuelles) programm\b|\b(?:mein|das|dieses) programm (?:\w+ ){0,3}(?:wirkt|bringt|gebracht|geholfen|hilft|veraendert)\b|\bvorher ?nachher\b|\b(?:is|does) my program (?:\w+ ){0,2}(?:working|helping|help)\b|\bbefore (?:and|&) after\b/;
const QUIZ_RX = /\b(?:quiz\w*|quizz\w*|stimmt das|wissens ?test|teste? (?:mich|mein wissen)|frag mich ab|test me|test my knowledge|true or false|wahr oder falsch)\b/;
const EYE_DO_RX = /\b(?:augenpause|augen ?pause|augen ?entspann\w*|augen ?training|eye break|eye rest)\b|\b(?:augen|auge|eyes?)\b (?:\w+ ){0,3}(?:muede|trocken\w*|brennen|angestrengt|ueberanstrengt|anstrengend|erschoepft|tired|strained|dry)\b|\b(?:muede|trockene|brennende|angestrengte|tired|strained|dry) (?:augen|eyes)\b/;
const fmtDay = (iso: string) => new Date(iso).toLocaleDateString(locale(), { weekday: "short", day: "numeric", month: "numeric" });
const dimWord = (d: (typeof DIMS)[number], v: number) => t(scaleOf(d)[Math.max(1, Math.min(5, v)) - 1]);
const sign = (x: number) => (x > 0 ? `+${x}` : String(x));

function detWellbeing(s: Sig): Cand[] {
  const n = s.n;
  if (QUIZ_RX.test(n)) return [{ intent: "quiz", score: 0.96, canon: t("Starte das Quiz"), build: () => quizOut(s) }];
  if (PROG_EFFECT_RX.test(n)) return [{ intent: "progeffect", score: 0.96, canon: t("Wirkt mein Programm?"), build: () => progEffectOut(s) }];
  if (CHECKIN_DO_RX.test(n)) return [{ intent: "checkin", score: 0.97, canon: t("Befinden eintragen"), build: () => checkinDoOut(s) }];
  if (CHECKIN_ASK_RX.test(n)) return [{ intent: "checkin", score: 0.95, canon: t("Wie geht es mir?"), build: () => checkinAskOut(s) }];
  return [];
}

const CHECKIN_ACTION = (): BrainAction => ({ label: t("Befinden eintragen"), run: "openPanel", payload: { panel: "befinden" } });

function checkinDoOut(s: Sig): Out {
  return {
    reply: mk("checkin", t("Gern – fünf Mal antippen, etwa 10 Sekunden. Daraus wird dein Befindens-Verlauf."), s, {
      confidence: 0.97, auto: CHECKIN_ACTION(), chips: [t("Wie geht es mir?"), t("Wirkt mein Programm?")],
    }),
  };
}

function valuesLine(c: CheckIn, prev?: CheckIn): string[] {
  const dd = prev ? delta(prev.v, c.v) : null;
  return DIMS.map((d) => `${t(DIM_LABEL[d])}: ${c.v[d]}/5 · ${dimWord(d, c.v[d])}${dd && dd[d] ? ` (${sign(dd[d])})` : ""}`);
}

function checkinAskOut(s: Sig): Out {
  const list = loadCheckins();
  const now = s.ctx.now ?? new Date();
  const c = latest(list);
  if (!c) {
    return {
      reply: mk("checkin", t("Du hast noch kein Befinden eingetragen. Fünf Antippen genügen – danach sehe ich, wie es Nacken, Rücken, Händen, Augen und Energie geht."), s, {
        confidence: 0.95, actions: [CHECKIN_ACTION()], chips: [t("Was soll ich jetzt machen?"), t("Starte das Quiz")],
      }),
    };
  }
  const prev = previous(list, c);
  const weak = weakest(c.v);
  const best = DIMS.reduce((b, d) => (c.v[d] > c.v[b] ? d : b), DIMS[0]);
  const gain = prev ? topGain(prev.v, c.v) : null;
  const first = t("Dein Befinden vom {d}: am besten {b}, am meisten gefordert {w}.", { d: fmtDay(c.at), b: t(DIM_LABEL[best]), w: t(DIM_LABEL[weak]) });
  const second = gain ? t("Seit dem Eintrag davor: {dim} {x}.", { dim: t(DIM_LABEL[gain.dim]), x: sign(gain.d) }) : isDue(list, now) ? t("Für diese Woche fehlt noch dein Eintrag.") : "";
  const pg = PROGRAMS.find((x) => x.id === DIM_PROGRAM[weak]);
  const actions: BrainAction[] = [];
  if (isDue(list, now)) actions.push(CHECKIN_ACTION());
  actions.push({ label: t("Verlauf ansehen"), run: "navigate", payload: { to: "fortschritt", chapter: "fs:woche" } satisfies NavPayload });
  if (pg && c.v[weak] <= 3) actions.push({ label: t("Programm ansehen"), run: "openPanel", payload: { panel: "programm", id: pg.id } });
  return {
    reply: mk("checkin", `${first} ${second}`.trim(), s, {
      source: "daten", confidence: 0.95, actions,
      answer: { title: t("Befinden"), bullets: valuesLine(c, prev), note: t("Deine eigene Einschätzung auf einer Skala von 1 bis 5 – kein Messwert.") },
      chips: [t("Wirkt mein Programm?"), pg && c.v[weak] <= 3 ? t("Was hilft gegen langes Sitzen?") : t("Was soll ich jetzt machen?"), t("Starte das Quiz")],
    }),
  };
}

function progEffectOut(s: Sig): Out {
  const list = loadCheckins();
  const ap = s.ctx.activeProgram;
  const runs = s.ctx.programRuns ?? [];
  const run: { id: string; start: string; end?: string } | undefined = ap ? { id: ap.id, start: ap.start } : runs[runs.length - 1];
  if (!run) {
    return {
      reply: mk("progeffect", t("Gerade läuft kein Programm. Programme gehen über einige Wochen – mit Befinden vorher und nachher siehst du, was sich verändert."), s, {
        confidence: 0.92, actions: [{ label: t("Programme ansehen"), run: "openPanel", payload: { panel: "programme" } }], chips: [t("Welche Programme gibt es?"), t("Wie geht es mir?")],
      }),
    };
  }
  const pg = PROGRAMS.find((x) => x.id === run.id);
  const title = pg ? t(pg.title) : run.id;
  const { before, after } = pairFor(list, run.start, run.end);
  const note = t("Deine eigene Einschätzung – kein Messwert. Auch Schlaf, Stress und Arbeit beeinflussen das Befinden.");
  if (!before) {
    return {
      reply: mk("progeffect", t("Für „{p}“ fehlt mir dein Ausgangswert. Trag jetzt dein Befinden ein – dann zeige ich dir in den nächsten Wochen die Veränderung.", { p: title }), s, {
        confidence: 0.92, actions: [CHECKIN_ACTION()], chips: [t("Wie geht es mir?"), t("Was soll ich jetzt machen?")],
      }),
    };
  }
  if (!after) {
    return {
      reply: mk("progeffect", t("Dein Ausgangswert für „{p}“ ist da ({d}). Ab der zweiten Woche zeigt ein neuer Eintrag, was sich verändert.", { p: title, d: fmtDay(before.at) }), s, {
        source: "daten", confidence: 0.92, actions: isDue(list, s.ctx.now ?? new Date()) ? [CHECKIN_ACTION()] : [], answer: { title: t("Vorher"), bullets: valuesLine(before), note },
        chips: [t("Wie geht es mir?"), t("Was soll ich jetzt machen?")],
      }),
    };
  }
  const prefer = PROGRAM_DIMS[run.id] ?? [];
  const gain = topGain(before.v, after.v, prefer);
  const dd = delta(before.v, after.v);
  const focus = prefer.map((d) => `${t(DIM_LABEL[d])} ${before.v[d]} → ${after.v[d]}`).join(", ");
  const text = gain
    ? t("Seit dem Start von „{p}“ am stärksten verbessert: {dim} ({x}). Im Fokus des Programms: {f}.", { p: title, dim: t(DIM_LABEL[gain.dim]), x: sign(gain.d), f: focus || "–" })
    : t("Seit dem Start von „{p}“ ist dein Befinden etwa gleich geblieben. Im Fokus des Programms: {f}.", { p: title, f: focus || "–" });
  return {
    reply: mk("progeffect", text, s, {
      source: "daten", confidence: 0.94,
      answer: { title: t("Vorher → Nachher"), bullets: DIMS.map((d) => `${t(DIM_LABEL[d])}: ${before.v[d]} → ${after.v[d]}${dd[d] ? ` (${sign(dd[d])})` : ""}`), note },
      actions: ap ? [{ label: t("Verlauf ansehen"), run: "navigate", payload: { to: "fortschritt", chapter: "fs:woche" } satisfies NavPayload }]
        : [{ label: t("Programm-Story ansehen"), run: "openPanel", payload: { panel: "programmstory" } }],
      chips: [t("Wie geht es mir?"), t("Welche Programme gibt es?"), t("Starte das Quiz")],
    }),
  };
}

function quizOut(s: Sig): Out {
  return {
    reply: mk("quiz", t("Fünf Aussagen, du entscheidest: stimmt oder stimmt nicht. Jede Auflösung kommt mit Quelle."), s, {
      confidence: 0.96, auto: { label: t("Quiz starten"), run: "openPanel", payload: { panel: "quiz" } }, chips: [t("Erzähl mir was Spannendes"), t("Wissensbox öffnen")],
    }),
  };
}

/* Augen: eigene kurze Pause aus Blickpause, ruhigem Atmen und Nacken – der Generator kennt „Augen“ nicht als Körperbereich */
const EYE_SEQ = ["EX-061", "EX-042", "EX-012", "EX-010", "EX-014", "EX-064", "EX-011", "EX-093", "EX-071", "EX-132", "EX-091", "EX-092"];
function detEyes(s: Sig): Cand[] {
  const n = s.n;
  if (PAIN_RX.test(n) || s.ctx.mode === "studio" && !/\b(buero|office)\b/.test(n)) return [];
  const ask = HELP_RX.test(n) || /\b(was hilft|what helps)\b/.test(n);
  const plan = (RXB.planVerb.test(n) || RXB.start.test(n) || s.p.minutes != null) && EYES_RX.test(n);
  if (ask || (!plan && !EYE_DO_RX.test(n))) return [];
  return [{ intent: "eyes", score: 0.93, canon: t("Plane 3 Minuten für die Augen"), build: () => eyesOut(s) }];
}

function eyesOut(s: Sig): Out {
  const minutes = Math.max(1, Math.min(10, Math.round(s.p.minutes ?? 2)));
  const c = memCtx(s, newSeed(s));
  const p = withMemory({ ...s.p, intent: "plan", area: "buero" }, s);
  const inp: GenInput = {
    minutes, focus: "nacken", posMode: p.discreet ? "sitzen" : c.profile.posMode, intensity: 1, energy: "normal", equipment: c.profile.equipment, chairStable: c.profile.chairStable,
    exclusions: uniq([...c.profile.exclusions, ...p.limitations]), blocked: c.blocked, experience: c.profile.experience, floorOk: c.profile.floorOk, recent: [], seed: c.seed ?? 1, discreet: p.discreet || undefined,
  };
  /* Zuerst Augen, Atem, Nacken – für längere Pausen ergänzt um ruhige Übungen für Bildschirm und Anspannung */
  const pool = [...new Set([...EYE_SEQ, ...exercisesFor("bildschirm"), ...exercisesFor("stress")])];
  const ok = pool.map((id) => EXERCISES.find((e) => e.id === id)).filter((e): e is NonNullable<typeof e> => !!e && e.int <= 2 && !c.blocked.includes(e.id) && !hardExclusion(e, inp) && (!p.discreet || !!e.discreet));
  const ids: string[] = [];
  let secs = 0;
  for (const e of ok) { if (secs >= minutes * 60 * 0.85 && ids.length >= 2) break; ids.push(e.id); secs += e.secs * (e.bilateral ? 2 : 1) + 8; }
  const routine = buildCustomRoutine(ids, inp.posMode);
  const d: PlanDetails = {
    type: "plan", area: "buero", title: t("Augen-Pause · {min} Minuten", { min: minutes }), totalSecs: routine.totalSecs, targetSecs: minutes * 60, routine,
    items: routine.items.map((it) => ({ id: it.ex.id, name: exName(it.ex), secs: it.total, detail: `${it.secs} s${it.ex.bilateral ? ` · ${t("beide Seiten")}` : ""}` })),
    notes: [t("Zwischendurch bewusst blinzeln – am Bildschirm blinzeln wir seltener.")],
  };
  const actions: BrainAction[] = [
    { label: t("Starten"), run: "startPlan", payload: { area: "buero", routine } satisfies StartPlanPayload },
    { label: t("Im Baukasten bearbeiten"), run: "openBuilder", payload: { area: "buero", ids } satisfies OpenBuilderPayload },
  ];
  const text = t("Augen-Pause: {n} Übungen, etwa {m} Minuten – Blick in die Ferne, ruhiges Atmen, Nacken lösen.", { n: ids.length, m: Math.max(1, Math.round(routine.totalSecs / 60)) });
  return {
    reply: mk("plan", text, s, { parsed: p, details: d, actions, chips: [t("Starten"), t("Was hilft bei müden Augen?"), t("Erzähl mir was Spannendes")], confidence: 0.93 }),
    patch: { lastPlan: { parsed: { ...p, area: "buero" }, area: "buero", start: { area: "buero", routine }, title: d.title } },
  };
}

function detMonth(s: Sig): Cand[] {
  if (!RX_MONTH.test(s.n)) return [];
  /* „Programm für einen Monat“, „jeden Monat“ u. Ä. sind keine Rückblicke */
  if (/\b(programm|plan\w*|ziel|jeden|pro|per|fuer einen|for a)\b/.test(s.n) && !/\b(rueckblick|bilanz|wie war|wie lief|recap|review|how was)\b/.test(s.n)) return [];
  return [{ intent: "review", score: 0.95, canon: t("Wie war mein Monat?"), build: () => monthOut(s) }];
}

function monthOut(s: Sig): Out {
  const now = s.now;
  const prevAsked = /\b(letzte\w* monat|vormonat|last month|previous month)\b/.test(s.n);
  const base = prevAsked || (now.getDate() <= 3 && !/\b(dieser|diesen|this month)\b/.test(s.n)) ? new Date(now.getFullYear(), now.getMonth() - 1, 1) : now;
  const y = base.getFullYear(), m = base.getMonth();
  const r = monthRecap(s.ctx.history, s.ctx.gym.sessions, y, m, now, []);
  const parts = [r.buero.count ? tn(r.buero.count, "{n} Bewegungspause", "{n} Bewegungspausen") : "", r.studio.count ? tn(r.studio.count, "{n} Workout", "{n} Workouts") : ""].filter(Boolean).join(t(" und "));
  const text = r.total
    ? `${t("{m}: {d} aktive Tage und {min} Minuten Bewegung – {list}.", { m: r.partial ? t("{m} bis heute", { m: r.monthName }) : r.label, d: r.activeDays, min: r.totalMinutes, list: parts })}${r.streak >= 2 ? ` ${t("Längste Serie: {n} Arbeitstage.", { n: r.streak })}` : ""}${r.studio.prs.length ? ` ${tn(r.studio.prs.length, "Dazu {n} neue Bestleistung.", "Dazu {n} neue Bestleistungen.")}` : ""}`
    : t("Im {m} ist noch nichts eingetragen – die erste Pause wartet.", { m: r.monthName });
  const action: BrainAction = { label: t("Monatsrückblick ansehen"), run: "openPanel", payload: { panel: "monat", ym: [y, m] } };
  const open = RXB.navVerb.test(s.n) && r.total > 0;
  return { reply: mk("review", text, s, { source: "daten", confidence: 0.92, ...(open ? { auto: action } : { actions: r.total ? [action] : [] }), chips: [t("Wie war meine Woche?"), t("Was fehlt mir?"), t("Was soll ich jetzt machen?")] }) };
}

function reviewOut(s: Sig): Out {
  const r = reviewResult({ ...s.p, intent: "review" }, s.ctx);
  /* Welle 14: Woche gegen Vorwoche in einem Satz – nur wenn es einen echten Vergleich gibt */
  const wr = weekReview({ history: s.ctx.history, checkins: loadCheckins(), gym: s.ctx.gym.sessions, form: s.ctx.gym.formLog ?? [], regionsOf: (id) => EXERCISES.find((e) => e.id === id)?.regions ?? [], now: s.now });
  const text = wr.best || wr.worst ? `${firstSentence(r.text)} ${wr.sentence}` : r.text;
  return { reply: mk("review", text, s, { details: r.details, source: "daten", confidence: 0.9, chips: [t("Was fehlt mir?"), t("Plane die Lücke"), t("Was soll ich jetzt machen?")] }) };
}

function relDay(at: string, now: Date): string {
  const a = new Date(at); a.setHours(0, 0, 0, 0);
  const b = new Date(now); b.setHours(0, 0, 0, 0);
  const d = Math.round((b.getTime() - a.getTime()) / 864e5);
  if (d <= 0) return t("heute");
  if (d === 1) return t("gestern");
  if (d < 14) return t("vor {n} Tagen", { n: d });
  return t("vor {n} Wochen", { n: Math.round(d / 7) });
}

const MUSCLE_WORDS: { m: Muscle[]; rx: RegExp }[] = [
  { m: ["brust"], rx: R("brust|chest|pecs?") }, { m: ["ruecken"], rx: R("ruecken|back|lat\\w*") }, { m: ["schultern"], rx: R("schulter\\w*|shoulders?|delts?") },
  { m: ["bizeps"], rx: R("bizeps|biceps") }, { m: ["trizeps"], rx: R("trizeps|triceps") }, { m: ["quadrizeps", "beinbeuger", "gesaess"], rx: R("beine?|legs?") },
  { m: ["gesaess"], rx: R("gesaess|po|glutes?") }, { m: ["waden"], rx: R("waden?|calves|calf") }, { m: ["rumpf"], rx: R("bauch|rumpf|core|abs") },
];
const muscleName = (m: Muscle) => MUSCLE_LABEL[m][getLang() === "en" ? 1 : 0];
const FOCUS_REGIONS: Record<BodyFocus, Region[]> = {
  ruecken: ["ruecken", "bws"], nacken: ["nacken"], schulter: ["schultern"], beine: ["beine", "sprunggelenke"], core: ["ruecken"], oberkoerper: ["schultern", "bws", "nacken"],
  ganzkoerper: [], mobility: [], huefte: ["huefte"], handgelenke: ["handgelenke"], brust: ["bws"],
};
const FOCUS_MUSCLES: Record<BodyFocus, Muscle[]> = {
  ruecken: ["ruecken"], nacken: ["schultern"], schulter: ["schultern"], beine: ["quadrizeps", "beinbeuger", "gesaess", "waden"], core: ["rumpf"], oberkoerper: ["brust", "ruecken", "schultern", "bizeps", "trizeps"],
  ganzkoerper: [], mobility: [], huefte: ["gesaess", "beinbeuger"], handgelenke: [], brust: ["brust"],
};

function setsByMuscle(s: Sig): Record<Muscle, number> {
  const out = { brust: 0, ruecken: 0, schultern: 0, bizeps: 0, trizeps: 0, quadrizeps: 0, beinbeuger: 0, gesaess: 0, waden: 0, rumpf: 0, ausdauer: 0 } as Record<Muscle, number>;
  const cut = s.now.getTime() - 7 * 864e5;
  s.ctx.gym.sessions.filter((x) => new Date(x.at).getTime() >= cut && new Date(x.at).getTime() <= s.now.getTime()).forEach((x) => x.items.forEach((it) => {
    const ex = gById(it.exId); if (!ex) return;
    const k = it.sets.filter((st) => st.done !== false && !st.warm).length;
    ex.muscles.forEach((m, i) => { out[m] += i === 0 ? k : k * 0.5; });
  }));
  return out;
}

/** Studio-Übung zum Suchtext – bevorzugt eine, für die schon Sätze eingetragen sind („Bankdrücken“ → Bankdrücken mit Langhantel). */
function gymFor(q: string, s: Sig): GymEx | undefined {
  const qt = tokens(q);
  if (!qt.length) return undefined;
  const near = (x: string, w: string) => w.startsWith(x.slice(0, Math.max(4, x.length - 1))) || x.startsWith(w.slice(0, Math.max(4, w.length - 1))) || dlDist(x, w, 1) <= 1;
  const match = (name: string) => { const nt = norm(name).split(" "); return qt.every((x) => nt.some((w) => near(x, w))); };
  const logged = (id: string) => s.ctx.gym.sessions.reduce((a, x) => a + x.items.filter((it) => it.exId === id).reduce((b, it) => b + it.sets.filter((st) => st.kg && st.reps && st.done !== false && !st.warm).length, 0), 0);
  const withData = GYM.filter((g) => match(g.de) || match(g.en)).map((g) => ({ g, n: logged(g.id) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
  if (withData.length) return withData[0].g;
  const f = findExercise(q, "studio");
  return f?.area === "studio" ? f.ex : f ? GYM.find((x) => x.clip === f.ex.id) : undefined;
}

const fmt = (v: number) => (Math.round(v * 10) / 10).toLocaleString(getLang() === "en" ? "en-GB" : "de-DE");

function statsOut(sub: StatSub, s: Sig): Out {
  const rows: StatRow[] = [];
  let text = "";
  let chips = [t("Was fehlt mir?"), t("Plane die Lücke"), t("Wie war meine Woche?")];
  const br = weekBreaks(s), ses = weekSessions(s);
  const goalGym = TARGET[s.ctx.gym.prefs.goal] ?? 3;
  switch (sub) {
    case "today": {
      const td = todayBreaks(s);
      const m = Math.round(td.reduce((a, h) => a + (h.minutes || 0), 0));
      text = td.length ? tn(td.length, "Heute: {n} Pause mit {m} Minuten Bewegung.", "Heute: {n} Pausen mit {m} Minuten Bewegung.", { m }) : t("Heute ist noch keine Pause eingetragen. Zwei Minuten reichen für den Anfang.");
      rows.push({ label: t("Pausen heute"), value: `${td.length}` }, { label: t("Minuten heute"), value: `${m}` });
      if (!td.length) chips = [t("Starte 2 Minuten"), t("Was soll ich jetzt machen?"), t("Wie war meine Woche?")];
      break;
    }
    case "week": case "goal": {
      const left = Math.max(0, s.ctx.weeklyGoal - br.length);
      text = left ? t("Diese Woche {b} von {g} Pausen – noch {l} bis zum Wochenziel.", { b: br.length, g: s.ctx.weeklyGoal, l: left }) : t("Diese Woche {b} von {g} Pausen – Wochenziel erreicht!", { b: br.length, g: s.ctx.weeklyGoal });
      rows.push({ label: t("Bewegungspausen diese Woche"), value: `${br.length} / ${s.ctx.weeklyGoal}` });
      break;
    }
    case "minutes": {
      const bm = Math.round(br.reduce((a, h) => a + (h.minutes || 0), 0)), sm = Math.round(ses.reduce((a, x) => a + (x.minutes || 0), 0));
      text = t("Diese Woche {t} aktive Minuten: {b} in Pausen und {s} im Studio.", { t: bm + sm, b: bm, s: sm });
      rows.push({ label: t("Minuten in Pausen"), value: `${bm}` }, { label: t("Minuten im Studio"), value: `${sm}` });
      break;
    }
    case "streak": {
      const k = workdayStreak(s.ctx.history, s.now);
      text = k ? tn(k, "Deine Serie: {n} Arbeitstag in Folge.", "Deine Serie: {n} Arbeitstage in Folge.") : t("Gerade läuft keine Serie – eine Pause heute startet sie.");
      rows.push({ label: t("Serie (Arbeitstage)"), value: `${k}` });
      if (!k) chips = [t("Starte 2 Minuten"), t("Wie zählt die Serie?"), t("Wie war meine Woche?")];
      break;
    }
    case "workouts": {
      text = t("Diese Woche {n} von {g} Studio-Einheiten.", { n: ses.length, g: goalGym });
      rows.push({ label: t("Studio-Einheiten diese Woche"), value: `${ses.length} / ${goalGym}` });
      chips = [t("Plane ein Studio-Workout"), t("Was fehlt mir?"), t("Wie war meine Woche?")];
      break;
    }
    case "last": {
      const f = s.p.focus;
      const wantsStudio = /\b(studio|gym|workout\w*|training)\b/.test(s.n) || (!f && s.ctx.mode === "studio");
      const wantsBreak = /\b(pause|pausen|break)\b/.test(s.n);
      const lastBreak = (pred: (ids: string[]) => boolean) => s.ctx.history.filter((h) => h.completed && pred(h.ids)).sort((a, b) => b.at.localeCompare(a.at))[0];
      if (f && FOCUS_REGIONS[f].length + FOCUS_MUSCLES[f].length) {
        const regs = FOCUS_REGIONS[f], mus = FOCUS_MUSCLES[f];
        const hb = regs.length ? lastBreak((ids) => ids.some((id) => EXERCISES.find((e) => e.id === id)?.regions.some((r) => regs.includes(r)))) : undefined;
        const hs = mus.length ? [...s.ctx.gym.sessions].filter((x) => x.items.some((it) => gById(it.exId)?.muscles.some((m) => mus.includes(m)) && it.sets.some((st) => st.done !== false))).sort((a, b) => b.at.localeCompare(a.at))[0] : undefined;
        const best = [hb ? { at: hb.at, what: t("Bewegungspause") } : null, hs ? { at: hs.at, what: hs.title } : null].filter((x): x is { at: string; what: string } => !!x).sort((a, b) => b.at.localeCompare(a.at))[0];
        text = best ? t("{f} zuletzt {when}: {what}.", { f: focusLabel(f), when: relDay(best.at, s.now), what: best.what }) : t("{f} finde ich in deinen Daten noch nicht.", { f: focusLabel(f) });
        chips = [t("Plane {n} Minuten {f}", { n: 3, f: focusLabel(f) }), t("Was fehlt mir?"), t("Wie war meine Woche?")];
      } else if (wantsStudio && !wantsBreak) {
        const ls = [...s.ctx.gym.sessions].sort((a, b) => b.at.localeCompare(a.at))[0];
        text = ls ? t("Dein letztes Workout: {title}, {when}, {m} Minuten.", { title: ls.title, when: relDay(ls.at, s.now), m: Math.round(ls.minutes) }) : t("Im Studio ist noch kein Workout eingetragen.");
        chips = [t("Plane ein Studio-Workout"), t("Was fehlt mir?"), t("Wie viele Workouts diese Woche?")];
      } else {
        const lb = lastBreak(() => true);
        text = lb ? t("Deine letzte Pause: {when}, {m} Minuten.", { when: relDay(lb.at, s.now), m: Math.round(lb.minutes) }) : t("Es ist noch keine Pause eingetragen.");
        chips = [t("Starte 2 Minuten"), t("Was fehlt mir?"), t("Wie war meine Woche?")];
      }
      break;
    }
    case "best": {
      const q = s.rest.replace(/\b(bestleistung\w*|rekord\w*|bester? satz|bestwert\w*|1rm|1 rm|one rep max|e1rm|maximalkraft|maximalgewicht|personal bests?|personal records?|best sets?|best lifts?|pbs?|beim|bei|im|in|mein\w*|my|for|wie viel|drueck\w*|heb\w*|schaff\w*|stemm\w*|was ist|whats|ist|is|ich|i|on|the|der|die|das|auf)\b/g, " ").replace(/\s+/g, " ").trim();
      const g = q ? gymFor(q, s) : undefined;
      if (!g) {
        text = t("Nenne mir die Übung, zum Beispiel „Bestleistung Bankdrücken“.");
        chips = [t("Bestleistung Bankdrücken"), t("Bestleistung Kniebeuge"), t("Was ist das 1RM?")];
        break;
      }
      const name = getLang() === "en" ? g.en : g.de;
      let best: { kg: number; reps: number; e: number; at: string } | null = null;
      for (const x of s.ctx.gym.sessions) for (const it of x.items) if (it.exId === g.id) for (const st of it.sets) {
        if (st.warm || st.done === false || !st.kg || !st.reps) continue;
        const e = e1rm(st.kg, st.reps);
        if (!best || e > best.e) best = { kg: st.kg, reps: st.reps, e, at: x.at };
      }
      if (!best) { text = t("Für {name} habe ich noch keine Sätze mit Gewicht gespeichert.", { name }); chips = [t("Plane ein Studio-Workout"), t("Was ist das 1RM?")]; break; }
      text = t("{name}: bester Satz {kg} kg × {reps}, geschätztes 1RM etwa {e} kg. Geschätzt mit der Epley-Formel.", { name, kg: fmt(best.kg), reps: best.reps, e: fmt(Math.round(best.e * 2) / 2) });
      rows.push({ label: t("Bester Satz"), value: `${fmt(best.kg)} kg × ${best.reps}` }, { label: t("Geschätztes 1RM"), value: `${fmt(Math.round(best.e * 2) / 2)} kg` }, { label: t("Wann"), value: relDay(best.at, s.now) });
      chips = [t("Was ist das 1RM?"), t("Wann Gewicht erhöhen?"), t("Plane ein Studio-Workout")];
      break;
    }
    case "sets": {
      const ms = setsByMuscle(s);
      const named = MUSCLE_WORDS.find((x) => x.rx.test(s.n));
      const major: Muscle[] = ["brust", "ruecken", "schultern", "quadrizeps", "beinbeuger", "gesaess", "rumpf"];
      major.forEach((m) => rows.push({ label: muscleName(m), value: fmt(ms[m]) }));
      if (named) {
        const v = named.m.reduce((a, m) => a + ms[m], 0);
        const label = named.m.length > 1 ? t("Beine") : muscleName(named.m[0]);
        text = t("{m}: {n} Arbeitssätze in den letzten sieben Tagen. Richtwert für Muskelaufbau: etwa 10 bis 20 pro Muskel und Woche.", { m: label, n: fmt(v) });
      } else {
        const top = major.slice().sort((a, b) => ms[b] - ms[a]);
        const total = major.reduce((a, m) => a + ms[m], 0);
        text = total ? t("Die meisten Sätze der letzten sieben Tage: {a} mit {n}. Am wenigsten: {b}.", { a: muscleName(top[0]), n: fmt(ms[top[0]]), b: muscleName(top[top.length - 1]) }) : t("In den letzten sieben Tagen sind keine Studio-Sätze eingetragen.");
      }
      chips = [t("Was fehlt mir?"), t("Plane ein Studio-Workout"), t("Wie viele Sätze pro Woche?")];
      break;
    }
    case "gaps": {
      const gaps = weekGaps(s);
      const ms = setsByMuscle(s);
      const low = (["brust", "ruecken", "schultern", "quadrizeps", "beinbeuger", "gesaess", "rumpf"] as Muscle[]).filter((m) => ms[m] < 1);
      const parts: string[] = [];
      if (gaps.length) parts.push(t("In den Pausen kam diese Woche zu kurz: {list}.", { list: gaps.map((g) => g.label).join(", ") }));
      if (ses.length && low.length) parts.push(t("Im Studio fehlen Sätze für {list}.", { list: low.slice(0, 3).map(muscleName).join(", ") }));
      if (!parts.length) parts.push(br.length || ses.length ? t("Diese Woche ist alles gut verteilt – weiter so.") : t("Diese Woche ist noch nichts eingetragen – starte mit einer kurzen Pause."));
      text = parts.join(" ");
      gaps.forEach((g) => rows.push({ label: g.label, value: "0" }));
      low.slice(0, 3).forEach((m) => rows.push({ label: muscleName(m), value: fmt(ms[m]) }));
      chips = gaps.length || low.length ? [t("Plane die Lücke"), t("Wie war meine Woche?"), t("Was soll ich jetzt machen?")] : [t("Was soll ich jetzt machen?"), t("Wie war meine Woche?")];
      break;
    }
  }
  return { reply: mk("stats", text, s, { source: "daten", confidence: 0.88, details: { type: "stats", rows, most: [], least: [], recent: [] }, chips }) };
}

function gapPlanOut(s: Sig): Out {
  const gaps = weekGaps(s);
  const ms = setsByMuscle(s);
  if (s.ctx.mode === "studio" && weekSessions(s).length) {
    const legs = ms.quadrizeps + ms.beinbeuger + ms.gesaess, upper = ms.brust + ms.ruecken + ms.schultern;
    const focus: BodyFocus = legs < upper ? "beine" : "oberkoerper";
    return planOut("plan", { ...emptyParsed(), intent: "plan", area: "studio", focus }, s, { lead: t("Diese Woche kam {f} zu kurz – darauf liegt jetzt der Fokus.", { f: focusLabel(focus) }), source: "daten" });
  }
  if (gaps.length) return planOut("plan", { ...emptyParsed(), intent: "plan", area: "buero", minutes: s.p.minutes ?? 3, focus: gaps[0].focus }, s, { lead: t("Diese Woche kam {area} noch nicht vor – heute ist der Bereich dran.", { area: gaps[0].label }), source: "daten" });
  return planOut("plan", { ...emptyParsed(), intent: "plan", area: "buero", minutes: s.p.minutes ?? 3, focus: "ganzkoerper" }, s, { lead: t("Keine echte Lücke diese Woche – hier eine ausgewogene Pause."), source: "daten" });
}

/* Gedächtnis */

function detRemember(s: Sig): Cand[] {
  const n = s.n, out: Cand[] = [];
  if (RXB.memoryShow.test(n)) out.push({ intent: "memory", score: 0.96, canon: t("Was weißt du über mich?"), build: () => memoryOut(s) });
  if (RXB.forget.test(n)) {
    const lastRem = s.state.last?.auto?.run === "remember";
    const all = /\b(alles|alle|everything|all|komplett|gedaechtnis|vorlieben)\b/.test(n);
    const specific = n.replace(R(`${P.forget}|dass|that|ich|i|mag|like|keine?|nicht|das|es|bitte|wieder`), " ").replace(/\s+/g, " ").trim();
    const f = specific ? findExercise(specific, s.ctx.mode, 0.75) : null;
    if (all || f || lastRem || /\b(vergiss das|forget that|forget it)\b/.test(n)) out.push({ intent: "remember", score: 0.9, canon: t("Vergiss das"), build: () => forgetOut(s, all, f) });
  }
  if (/\bich mag \w+ (doch|wieder)\b|\bwieder okay\b|\bwieder ok\b|\bdoch okay\b/.test(n)) {
    const f = findExercise(n.replace(/\b(ich|mag|doch|wieder|okay|ok|sind|ist)\b/g, " ").trim() || "x", s.ctx.mode, 0.75);
    if (f) out.push({ intent: "remember", score: 0.9, build: () => forgetOut(s, false, f) });
  }
  const limitHit = RXB.limitCompound.test(n);
  if (limitHit) {
    const tags = limitTagsOf(n);
    const first = /\b(ich|mir|mein\w*|i|my|habe|hab)\b/.test(n);
    if (tags.length) out.push({ intent: "remember", score: first && !s.q ? 0.9 : 0.35, canon: t("Ich habe Knieprobleme"), build: () => rememberLimits(s, tags) });
  }
  if (RXB.dislike.test(n) && !RXB.forget.test(n) && !/\b(ansage\w*|stimme|toene|ton|musik|vibration\w*|untertitel\w*|erinnerung\w*|benachrichtigung\w*|effekte?|animation\w*|sounds?|klaenge?|voice|announcements?|notifications?)\b/.test(n)) {
    out.push({ intent: "remember", score: 0.9, canon: t("Ich mag keine Burpees"), build: () => dislikeOut(s) });
  } else if (RXB.like.test(n) && !/\b(ich mag kein|mag kein|nicht)\b/.test(n) && !s.q) {
    const q = n.replace(R(P.like), " ").replace(/\b(sehr|total|besonders|die|den|das|übung|uebung|uebungen)\b/g, " ").trim();
    const f = q ? findExercise(q, s.ctx.mode, 0.75) : null;
    if (f) out.push({ intent: "remember", score: 0.85, build: () => likeOut(s, f) });
  }
  if ((RXB.remember.test(n) || RXB.habit.test(n)) && s.p.minutes != null && !RXB.planVerb.test(n.replace(R(P.remember), " "))) {
    out.push({ intent: "remember", score: RXB.remember.test(n) ? 0.92 : 0.8, canon: t("Merk dir: 10 Minuten"), build: () => rememberMinutes(s, s.p.minutes as number) });
  } else if (/\b(ich trainiere (?:lieber|meistens|meist|eher)|ich bin (?:meistens|eher|lieber)|i (?:usually|mostly|prefer to) train)\b/.test(n) && s.p.area) {
    out.push({ intent: "remember", score: 0.85, build: () => rememberArea(s, s.p.area as Area) });
  } else if (/\bich (?:trainiere|mache|bewege mich|mach) (?:lieber|am liebsten|meistens) (?:morgens|mittags|abends|frueh|spaet|vormittags|nachmittags)\b/.test(n)) {
    out.push({ intent: "remember", score: 0.85, build: () => rememberNote(s) });
  } else if (RXB.remember.test(n) && /^(merk dir|merke dir|merk es dir|remember|notier\w*)\b/.test(n) && !limitHit) {
    out.push({ intent: "remember", score: 0.85, build: () => rememberNote(s) });
  }
  return out;
}

function limitTagsOf(n: string): Tag[] {
  const tags = new Set<Tag>();
  if (/\b(knie|knee)/.test(n)) tags.add("knie_schonen");
  if (/\b(ruecken|kreuz|back)/.test(n)) tags.add("keine_rumpfbeuge");
  if (/\b(schulter|shoulder)/.test(n)) { tags.add("schulter_schonen"); tags.add("kein_ueberkopf"); }
  if (/\b(handgelenk|wrist)/.test(n)) tags.add("handgelenke_schonen");
  if (/\b(nacken|hals|neck)/.test(n)) tags.add("nacken_sanft");
  if (/\b(huefte|hip)/.test(n)) tags.add("knie_schonen");
  return [...tags];
}

function remembered(s: Sig, m: BrainMemory): Partial<BrainState> { saveMemory(m); return { memory: m }; }
const memChips = () => [t("Was weißt du über mich?"), t("Plane 5 Minuten Pause"), t("Vergiss das")];

function rememberLimits(s: Sig, tags: Tag[]): Out {
  const m: BrainMemory = { ...s.mem, limits: uniq([...(s.mem.limits ?? []), ...tags]) };
  const text = t("Notiert: Ich plane ab jetzt mit „{tags}“. Bei anhaltenden Beschwerden lass das bitte ärztlich abklären.", { tags: tags.map(tagLabel).join(", ") });
  return { reply: mk("remember", text, s, { confidence: 0.9, auto: { label: t("Merken"), run: "remember", payload: { limits: tags } satisfies RememberPayload }, chips: memChips() }), patch: remembered(s, m) };
}

function relatedIds(f: Found): string[] {
  const key = tokens(f.ex.de)[0] ?? "";
  const ids = [f.ex.id];
  if (key.length >= 5) {
    for (const e of EXERCISES) if (norm(e.de).includes(key) && !ids.includes(e.id)) ids.push(e.id);
    for (const g of GYM) if (norm(g.de).includes(key) && !ids.includes(g.id)) ids.push(g.id);
  }
  return ids.slice(0, 6);
}
const foundName = (f: Found) => (f.area === "buero" ? exName(f.ex) : getLang() === "en" ? f.ex.en : f.ex.de);

function dislikeOut(s: Sig): Out {
  const lim = parseLimitations(s.n).tags;
  if (lim.length) return rememberLimits(s, lim);
  const q = s.n.replace(/\b(ich|mag|keine?n?|nicht|mehr|bitte|die|den|das|uebung|uebungen|weg|lass|so|wirklich|echt|gar|i|like|hate|hasse|nervt|nerven|mich|dont|do|not|no|more|machen|leiden|kann|nie|wieder|ohne|stehen|ausstehen)\b/g, " ").replace(/\s+/g, " ").trim();
  const f = q ? findExercise(q, s.ctx.mode, 0.7) : null;
  if (!f) {
    const m: BrainMemory = { ...s.mem, dislikes: uniq([...s.mem.dislikes, q || s.raw]) };
    return { reply: mk("remember", t("Notiert. Diese Übung habe ich nicht eindeutig gefunden – nenne mir den Namen aus der Bibliothek, dann lasse ich sie weg."), s, { confidence: 0.7, chips: memChips() }), patch: remembered(s, m) };
  }
  const name = foundName(f), ids = relatedIds(f);
  const m: BrainMemory = { ...s.mem, dislikes: uniq([...s.mem.dislikes, name]), likes: s.mem.likes.filter((x) => x !== name), blockIds: uniq([...(s.mem.blockIds ?? []), ...ids]) };
  const payload: RememberPayload = { dislike: name, exerciseId: f.ex.id, area: f.area, ids };
  return {
    reply: mk("remember", t("Notiert: Ich lasse {name} ab jetzt weg. Wenn du es dir anders überlegst, sag „Vergiss das“.", { name }), s, { confidence: 0.92, auto: { label: t("Merken"), run: "remember", payload }, chips: [t("Plane 5 Minuten Pause"), t("Was weißt du über mich?"), t("Vergiss das")] }),
    patch: remembered(s, m),
  };
}

function likeOut(s: Sig, f: Found): Out {
  const name = foundName(f);
  const m: BrainMemory = { ...s.mem, likes: uniq([...s.mem.likes, name]), dislikes: s.mem.dislikes.filter((x) => x !== name) };
  return {
    reply: mk("remember", t("Schön – ich merke mir, dass du {name} magst.", { name }), s, { confidence: 0.85, auto: { label: t("Merken"), run: "remember", payload: { like: name, exerciseId: f.ex.id, area: f.area } satisfies RememberPayload }, chips: memChips() }),
    patch: remembered(s, m),
  };
}

function rememberMinutes(s: Sig, minutes: number): Out {
  const m: BrainMemory = { ...s.mem, minutes };
  return {
    reply: mk("remember", t("Notiert: Ohne andere Angabe plane ich {n} Minuten.", { n: minutes }), s, { confidence: 0.92, auto: { label: t("Merken"), run: "remember", payload: { minutes } satisfies RememberPayload }, chips: [t("Plane mir eine Pause"), t("Was weißt du über mich?"), t("Vergiss das")] }),
    patch: remembered(s, m),
  };
}

function rememberArea(s: Sig, area: Area): Out {
  const m: BrainMemory = { ...s.mem, area };
  return { reply: mk("remember", area === "studio" ? t("Notiert: Du trainierst lieber im Studio.") : t("Notiert: Du bewegst dich lieber im Büro."), s, { confidence: 0.85, auto: { label: t("Merken"), run: "remember", payload: { area } satisfies RememberPayload }, chips: memChips() }), patch: remembered(s, m) };
}

function rememberNote(s: Sig): Out {
  const note = s.raw.replace(/^\s*(merk dir|merke dir|merk es dir|remember( that)?|notiere?( dir)?)\s*[:,]?\s*/i, "").trim();
  if (!note) return { reply: mk("remember", t("Was soll ich mir merken?"), s, { confidence: 0.6, chips: [t("Merk dir: 10 Minuten"), t("Ich mag keine Burpees")] }) };
  const m: BrainMemory = { ...s.mem, notes: uniq([...s.mem.notes, note]).slice(-20) };
  return { reply: mk("remember", t("Notiert – das bleibt nur auf diesem Gerät."), s, { confidence: 0.85, chips: memChips() }), patch: remembered(s, m) };
}

function forgetLast(s: Sig, pl: RememberPayload): Out {
  const m: BrainMemory = { ...s.mem };
  if (pl.dislike) m.dislikes = m.dislikes.filter((x) => x !== pl.dislike);
  if (pl.like) m.likes = m.likes.filter((x) => x !== pl.like);
  if (pl.ids?.length) m.blockIds = (m.blockIds ?? []).filter((x) => !pl.ids?.includes(x));
  if (pl.limits?.length) m.limits = (m.limits ?? []).filter((x) => !pl.limits?.includes(x));
  if (pl.minutes != null) m.minutes = undefined;
  if (pl.area) m.area = undefined;
  const payload: RememberPayload = { ...pl, unblock: true, forget: true };
  return { reply: mk("remember", t("Okay, das habe ich wieder vergessen."), s, { confidence: 0.9, auto: { label: t("Vergessen"), run: "remember", payload }, chips: [t("Was weißt du über mich?"), t("Plane 5 Minuten Pause")] }), patch: remembered(s, m) };
}

function forgetOut(s: Sig, all: boolean, f: Found | null): Out {
  if (all) {
    const payload: RememberPayload = { ids: s.mem.blockIds ?? [], limits: s.mem.limits ?? [], unblock: true, forget: true };
    return { reply: mk("remember", t("Okay, ich habe alles vergessen, was ich mir über dich gemerkt hatte."), s, { confidence: 0.9, auto: { label: t("Vergessen"), run: "remember", payload }, chips: [t("Was kannst du?"), t("Plane 5 Minuten Pause")] }), patch: remembered(s, emptyMemory()) };
  }
  if (f) { const name = foundName(f); return forgetLast(s, { dislike: name, like: name, exerciseId: f.ex.id, area: f.area, ids: relatedIds(f) }); }
  const a = s.state.last?.auto;
  if (a?.run === "remember") return forgetLast(s, a.payload as RememberPayload);
  return { reply: mk("remember", t("Was soll ich vergessen? Sag zum Beispiel „Vergiss alles“."), s, { confidence: 0.6, chips: [t("Was weißt du über mich?"), t("Vergiss alles")] }) };
}

function memoryOut(s: Sig): Out {
  const m = s.mem, bullets: string[] = [];
  if (m.dislikes.length) bullets.push(t("Lieber nicht: {list}", { list: m.dislikes.join(", ") }));
  if (m.likes.length) bullets.push(t("Magst du: {list}", { list: m.likes.join(", ") }));
  if (m.limits?.length) bullets.push(t("Berücksichtigt: {tags}.", { tags: m.limits.map(tagLabel).join(", ") }));
  if (m.minutes != null) bullets.push(t("Standarddauer: {n} Minuten", { n: m.minutes }));
  if (m.area) bullets.push(m.area === "studio" ? t("Lieber im Studio") : t("Lieber im Büro"));
  m.notes.slice(-5).forEach((x) => bullets.push(x));
  const text = bullets.length ? tn(bullets.length, "Ich habe mir {n} Sache gemerkt – alles nur lokal auf diesem Gerät.", "Ich habe mir {n} Dinge gemerkt – alles nur lokal auf diesem Gerät.") : t("Ich habe mir noch nichts gemerkt. Sag zum Beispiel „Ich mag keine Burpees“ oder „Merk dir: 10 Minuten“.");
  return { reply: mk("memory", text, s, { source: "daten", confidence: 0.92, answer: bullets.length ? { title: t("Das weiß ich über dich"), bullets } : undefined, chips: bullets.length ? [t("Vergiss alles"), t("Plane 5 Minuten Pause")] : [t("Ich mag keine Burpees"), t("Merk dir: 10 Minuten")] }) };
}

/* Ja/Nein ohne Bezug, Abbruch */

function detYesNo(s: Sig): Cand[] {
  if (RXB.no.test(s.n)) return [{ intent: "cancel", score: 0.85, build: () => ({ reply: mk("cancel", t("Okay, kein Problem."), s, { confidence: 0.85, chips: s.state.lastPlan ? [t("Andere Übungen"), t("Kürzer"), t("Was soll ich jetzt machen?")] : [t("Was soll ich jetzt machen?"), t("Was kannst du?")] }), patch: { pending: undefined } }) }];
  if (RXB.yes.test(s.n) && !s.state.lastPlan) return [{ intent: "smalltalk", score: 0.6, build: () => ({ reply: mk("smalltalk", t("Gern – womit soll ich anfangen?"), s, { confidence: 0.6, chips: [t("Was soll ich jetzt machen?"), t("Plane 5 Minuten Nacken"), t("Was kannst du?")] }) }) }];
  return [];
}

/* ───────── Unbekannt, Rückfrage, Menü ───────── */

function unknownOut(s: Sig): Out {
  const misses = s.state.misses + 1;
  if (misses >= 2) {
    return {
      reply: mk("unknown", t("Ich verstehe das leider noch nicht. Das kann ich zum Beispiel:"), s, {
        confidence: 0.1, details: helpDetails(),
        answer: { title: t("Das kann ich"), bullets: [t("Pausen und Workouts planen und starten"), t("Sagen, was jetzt passt"), t("Fragen zu Training und Pausen beantworten"), t("Deine Woche auswerten"), t("Einstellungen ändern")] },
        chips: [t("Was soll ich jetzt machen?"), t("Plane 5 Minuten Nacken"), t("Wie war meine Woche?"), t("Was ist ein Deload?"), t("Stimme aus")],
      }),
    };
  }
  return { reply: mk("unknown", t("Das habe ich nicht verstanden. Magst du es anders sagen – oder einen Vorschlag wählen?"), s, { confidence: 0.1, chips: [t("Was soll ich jetzt machen?"), t("Plane 5 Minuten Nacken"), t("Was kannst du?")] }) };
}

function clarifyOut(s: Sig, options: string[]): Out {
  const text = options.length > 1 ? t("Meinst du „{a}“ oder „{b}“?", { a: options[0], b: options[1] }) : t("Meinst du „{a}“?", { a: options[0] });
  const chips = options.length > 1 ? options : [options[0], t("Was kannst du?")];
  return { reply: mk("clarify", text, s, { confidence: 0.4, chips }), patch: { pending: { kind: "clarify", options: chips } } };
}

/* ───────── Klassifikation ───────── */

/* ───────── Welle 12: Rückmeldung zur App (Text oder Sprache) ───────── */
const FB_PREFIX_RX = /^(?:feedback|rueckmeldung|anmerkung|fehlermeldung|fehler melden|problem melden|bug|idee fuer kineo|vorschlag fuer kineo)\b[\s:,.-]*(.*)$/;
const FB_ASK_RX = /\b(?:feedback|rueckmeldung|problem|fehler|bug)\b (?:\w+ ){0,3}(?:geben|senden|schicken|melden|abgeben|loswerden|report)\b|\b(?:ich (?:moechte|will|wuerde gern) (?:\w+ ){0,2}(?:melden|feedback geben))\b|\b(?:give|send|leave) (?:some )?feedback\b|\breport (?:a )?(?:bug|problem)\b/;
const FB_ISSUE_RX = /\b(?:bild|foto|figur|animation)\b (?:\w+ ){0,3}(?:passt nicht|stimmt nicht|falsch|zeigt (?:\w+ ){0,2}(?:falsch|anders))|\b(?:seite|seiten) (?:\w+ ){0,2}(?:unklar|falsch)\b|\b(?:zaehlung|zaehler|tempo|takt) (?:\w+ ){0,2}(?:stimmt nicht|passt nicht|falsch|zu schnell|zu langsam)\b|\b(?:knopf|button) (?:\w+ ){0,3}(?:verdeckt|zu klein|geht nicht|funktioniert nicht)\b|\bich hab\w* (?:eine )?idee\b|\b(?:picture|image|animation) (?:\w+ ){0,2}(?:is wrong|doesn.?t match)\b/;
function detFeedback(s: Sig): Cand[] {
  /* ungekürzter Text (n0): die Tippfehler-Korrektur würde z. B. „bild“ zu „bald“ machen */
  const n = s.n0 || s.n;
  /* „Taube“ ist hier die Übung (Taube am Schreibtisch), kein Taubheitsgefühl */
  if (PAIN_RX.test(n.replace(/\btaube\b/g, ""))) return [];
  if (/\bmeine (?:rueckmeldungen|feedbacks?)\b|\bmy feedback\b/.test(n)) return [{ intent: "feedback", score: 0.97, canon: t("Meine Rückmeldungen ansehen"), build: () => ({ reply: mk("feedback", t("Hier sind deine Rückmeldungen mit Stand: neu, geplant oder umgesetzt."), s, { confidence: 0.97, auto: { label: t("Meine Rückmeldungen"), run: "navigate", payload: { to: "profil" } } }) }) }];
  const m = FB_PREFIX_RX.exec(n);
  if (m) {
    const body = s.raw.replace(/^\s*[^\s:,.-]+(?:\s+(?:melden|für kineo|fuer kineo))?[\s:,.-]*/i, "").trim();
    return [{ intent: "feedback", score: 0.98, canon: t("Rückmeldung geben"), build: () => feedbackOut(s, m[1] ? body : "") }];
  }
  if (FB_ASK_RX.test(n)) return [{ intent: "feedback", score: 0.95, canon: t("Rückmeldung geben"), build: () => feedbackOut(s, "", true) }];
  if (FB_ISSUE_RX.test(n)) return [{ intent: "feedback", score: 0.985, canon: t("Rückmeldung geben"), build: () => feedbackOut(s, s.raw.trim(), true) }];
  return [];
}
function feedbackOut(s: Sig, text: string, confirm = false): Out {
  if (text && !confirm) {
    return { reply: mk("feedback", t("Notiert – danke! Deine Rückmeldung landet in der Kineo-Feedback-Tabelle; den Stand siehst du unter Profil › Meine Rückmeldungen."), s, {
      confidence: 0.98, auto: { label: t("Rückmeldung gespeichert"), run: "feedback", payload: { save: true, text } }, chips: [t("Meine Rückmeldungen ansehen")],
    }) };
  }
  return { reply: mk("feedback", text ? t("Das klingt nach einer Rückmeldung. Ich öffne das Feedback-Fenster mit deinem Satz – ein Tipp auf „Senden“ genügt.") : t("Gern. Wähle kurz, worum es geht – Übung, Seite und Gerät gehen automatisch mit."), s, {
    confidence: 0.95, auto: { label: t("Rückmeldung geben"), run: "openPanel", payload: { panel: "feedback", text } },
  }) };
}

/* ───────── Welle 14 „Dein Rhythmus“: Tag planen, Tagesform aus dem Gespräch, Lieblingsübungen ───────── */
const DAYPLAN_RX = /\b(?:plan\w* (?:mir |uns )?(?:heute |morgen |uebermorgen )?(?:meinen|den|meinem|diesen|heutigen|morgigen|den ganzen) (?:ganzen )?(?:arbeits)?tag|tages ?plan\w*|tag (?:mit (?:bewegungs)?pausen )?(?:planen|durchplanen|verplanen)|verteil\w* (?:\w+ ){0,3}(?:pausen|bewegung)|(?:trag|leg|setz)\w* (?:\w+ ){0,3}pausen (?:\w+ ){0,3}(?:kalender|outlook|ein)|pausen (?:\w+ ){0,2}(?:in|im) (?:meinen |den )?(?:kalender|outlook)|wann (?:habe|hab|passt|passen) (?:ich )?(?:heute |morgen )?(?:zeit fuer |platz fuer )?(?:eine |die )?(?:bewegungs)?pausen?|plan (?:my|the) (?:work ?)?day|schedule (?:my |some )?(?:movement )?breaks|spread (?:my |some )?breaks|breaks (?:in|into) (?:my )?calendar)\b/;
const SORE_RX = /\b(?:muskelkater|sore|doms|aching muscles)\b/;
const SORE_STATE_RX = /\b(?:ich|hab|habe|bin|mein\w*|i|i m|im|my|have|got)\b|^(?:muskelkater|sore) (?:in|im|an|am)\b|^(?:starker|leichter|heftiger|bisschen) muskelkater\b/;
const SLEEP_BAD_RX = /\b(?:schlecht|wenig|kaum|unruhig|nicht gut|nicht genug|zu wenig|mies) geschlafen\b|\bschlechte nacht\b|\bslept (?:badly|poorly|little|bad)\b|\b(?:bad|rough|short) night\b|\b(?:didn t|did not|couldn t) sleep(?: well)?\b|\bbarely slept\b/;
const SLEEP_GOOD_RX = /\b(?:gut|super|prima|lange|ausgeschlafen) geschlafen\b|\bausgeschlafen\b|\bslept (?:well|great)\b/;
const SORE_STRONG_RX = /\b(?:stark\w*|heftig\w*|extrem\w*|krass\w*|richtig\w*|sehr|brutal\w*|mega|bad|really|very|badly|severe)\b/;
const SORE_AREAS: { a: RecArea; rx: RegExp }[] = [
  { a: "beine", rx: R("bein\\w*|oberschenkel|waden?|po|gesaess|hintern|quads?|hamstrings?|glutes?|legs?|calves|thighs?") },
  { a: "brust", rx: R("brust|chest|pecs?") }, { a: "ruecken", rx: R("ruecken|back|lats?|kreuz") }, { a: "schultern", rx: R("schulter\\w*|shoulders?|delts?|nacken|neck") },
  { a: "arme", rx: R("arme?n?|oberarm\\w*|bizeps|trizeps|unterarm\\w*|arms?|biceps|triceps|forearms?") }, { a: "rumpf", rx: R("bauch|rumpf|core|abs|sixpack|bauchmuskel\\w*") },
];
/* Lieblingsübungen (Herz). „Favoriten“ allein meint im Studio weiter die gespeicherten Workouts (Plan › Favoriten). */
const FAV_EX_RX = /\b(?:lieblings ?uebung\w*|favou?rite exercises?|mein programm aus lieblings\w*)\b/;
const FAV_ANY_RX = /\b(?:favorit\w*|favou?rites?)\b/;

function detRhythm(s: Sig): Cand[] {
  const n = s.n0 || s.n;
  const out: Cand[] = [];
  /* „Zeig meinen Tagesplan“ öffnet weiter die Tageslinie (Planen › Heute) */
  if (DAYPLAN_RX.test(n) && !/\b(?:zeig\w*|oeffne\w*|show|open)\b/.test(n)) out.push({ intent: "dayplan", score: 0.985, canon: t("Plane meinen Tag"), build: () => dayPlanOut(s) });
  const sore = SORE_RX.test(n) && SORE_STATE_RX.test(n) && !/^(?:was|wie|warum|wieso|hilft|what|how|why|does)\b/.test(n);
  const sleepBad = SLEEP_BAD_RX.test(n), sleepGood = !sleepBad && SLEEP_GOOD_RX.test(n) && /\b(?:ich|hab|habe|i)\b/.test(n);
  if (sore || sleepBad || sleepGood) out.push({ intent: "readiness", score: 0.975, canon: t("Tagesform eintragen"), build: () => readinessOut(s, { sore, sleepBad, sleepGood }) });
  const favWanted = FAV_EX_RX.test(n) || (s.ctx.mode !== "studio" && FAV_ANY_RX.test(n) && !/workout|training/.test(n));
  if (favWanted && !/\b(?:speicher\w*|save)\b/.test(n)) out.push({ intent: "favorites", score: 0.95, canon: t("Mein Programm aus Lieblingsübungen"), build: () => favoritesOut(s) });
  return out;
}

function dayPlanOut(s: Sig): Out {
  const tomorrow = /\b(?:morgen|tomorrow)\b/.test(s.n0 || s.n);
  return { reply: mk("dayplan", tomorrow
    ? t("Gern. Ich verteile 3–5 Pausen über deinen nächsten Arbeitstag – in freie Kalenderlücken, ohne Kalender im Raster deiner Arbeitszeit. Eingetragen wird erst nach deinem Ja.")
    : t("Gern. Ich verteile 3–5 Pausen über deinen Tag – in freie Kalenderlücken, ohne Kalender im Raster deiner Arbeitszeit. Eingetragen wird erst nach deinem Ja."), s, {
    confidence: 0.97, auto: { label: t("Tagesplan öffnen"), run: "openPanel", payload: { panel: "tagesplan", tomorrow } }, chips: [t("Was soll ich jetzt machen?"), t("Wie war meine Woche?")],
  }) };
}

function readinessOut(s: Sig, f: { sore: boolean; sleepBad: boolean; sleepGood: boolean }): Out {
  const n = s.n0 || s.n;
  const areas = f.sore ? SORE_AREAS.filter((x) => x.rx.test(n)).map((x) => x.a) : [];
  const muscles: 1 | 3 | undefined = f.sore ? (SORE_STRONG_RX.test(n) ? 1 : 3) : undefined;
  const payload: ReadinessPayload = { ...(muscles ? { muscles, sore: areas } : {}), ...(f.sleepBad ? { sleep: 1 } : f.sleepGood ? { sleep: 5 } : {}) };
  const prev = readinessToday(s.ctx.gym.readiness);
  const felt = { muscles: muscles ?? prev?.muscles, sleep: payload.sleep ?? prev?.sleep, sore: [...new Set([...(prev?.sore ?? []), ...areas])] };
  const rec = recoveryOf(s.ctx.gym.sessions, s.now.getTime(), felt);
  const studio = s.ctx.mode === "studio";
  const parts: string[] = [];
  if (f.sore) parts.push(areas.length ? t("Muskelkater – {a}", { a: areas.map(recAreaLabel).join(", ") }) : t("Muskelkater"));
  if (f.sleepBad) parts.push(t("schlecht geschlafen"));
  if (f.sleepGood) parts.push(t("gut geschlafen"));
  const first = t("Notiert für heute: {list}.", { list: parts.join(", ") });
  let second = "";
  if (f.sore && !areas.length) second = t("Wo genau? Sag z. B. „in den Beinen“ – dann schont Kineo genau diese Bereiche.");
  else if (studio && areas.length && !rec.easy) second = t("Die Erholungs-Ampel schont das – heute passt {f}.", { f: t(FOCUS_LABEL[rec.focus]) });
  else if (studio && rec.easy) second = t("Heute lieber locker oder Mobility.");
  else if (studio && f.sleepBad) second = t("Heute gibt es weniger Sätze und mehr Reserve – Technik vor Gewicht.");
  else if (f.sleepBad) second = t("Kurze, aktive Pausen helfen gegen das Tief – lieber öfter kurz als einmal lang.");
  else if (f.sore) second = t("Lockere Bewegung tut bei Muskelkater meist gut – sanft statt schwer.");
  const actions: BrainAction[] = studio ? [{ label: t("Erholung ansehen"), run: "openPanel", payload: { panel: "erholung" } }] : [];
  return { reply: mk("readiness", `${first} ${second}`.trim(), s, {
    source: "daten", confidence: 0.96, auto: { label: t("Tagesform gespeichert"), run: "readiness", payload }, actions,
    chips: studio ? [t("Was soll ich heute trainieren?"), t("Was hilft bei Muskelkater?")] : [t("Was hilft bei Muskelkater?"), t("Was soll ich jetzt machen?")],
  }) };
}

function favoritesOut(s: Sig): Out {
  const studio = s.ctx.mode === "studio" || /\b(?:studio|gym|training)\b/.test(s.n0 || s.n);
  const favs = s.ctx.favorites ?? [];
  if (studio) {
    const ids = myProgramIds(favs, (id) => !!gById(id), "G-", 12);
    if (!ids.length) return { reply: mk("favorites", t("Noch keine Lieblingsübungen im Studio. Tippe bei einer Übung auf „Als Lieblingsübung merken“ – daraus wird „Mein Programm“."), s, {
      confidence: 0.94, actions: [{ label: t("Übungen ansehen"), run: "navigate", payload: { to: "tr-uebungen" } satisfies NavPayload }], chips: [t("Plane mir ein Workout")] }) };
    return { reply: mk("favorites", tn(ids.length, "Dein Programm aus {n} Lieblingsübung – als Workout mit Sätzen, Takt und Seiten wie gewohnt.", "Dein Programm aus {n} Lieblingsübungen – als Workout mit Sätzen, Takt und Seiten wie gewohnt."), s, {
      source: "daten", confidence: 0.95, actions: [{ label: t("Als Workout öffnen"), run: "openPanel", payload: { panel: "studiofavs" } }], chips: [t("Was soll ich heute trainieren?")] }) };
  }
  const ids = myProgramIds(favs, (id) => EXERCISES.some((e) => e.id === id), "EX-");
  if (!ids.length) return { reply: mk("favorites", t("Noch keine Lieblingsübungen. Tippe bei einer Übung auf das Herz – daraus baut Kineo „Mein Programm“."), s, {
    confidence: 0.94, actions: [{ label: t("Übungen ansehen"), run: "navigate", payload: { to: "uebungen" } satisfies NavPayload }], chips: [t("Plane mir eine Pause")] }) };
  const routine = buildCustomRoutine(ids, s.ctx.profile.posMode);
  const m = Math.max(1, Math.round(routine.totalSecs / 60));
  return { reply: mk("favorites", tn(ids.length, "Dein Programm aus {n} Lieblingsübung – etwa {m} Minuten, mit Seiten, Tempo und Phasen wie gewohnt.", "Dein Programm aus {n} Lieblingsübungen – etwa {m} Minuten, mit Seiten, Tempo und Phasen wie gewohnt.", { m }), s, {
    source: "daten", confidence: 0.95,
    actions: [{ label: t("Mein Programm starten"), run: "startPlan", payload: { area: "buero", routine } satisfies StartPlanPayload }, { label: t("Im Baukasten anpassen"), run: "openBuilder", payload: { area: "buero", ids } satisfies OpenBuilderPayload }],
    chips: [t("Plane meinen Tag"), t("Was soll ich jetzt machen?")] }) };
}

const DETECTORS = [detFeedback, detRhythm, detTalk, detPlan, detQuick, detRecommend, detMood, detAdjust, detStart, detFollowEx, detExplain, detSituation, detBite, detWellbeing, detEyes, detKnowledge, detNavigate, detSetting, detMode, detUndo, detStats, detMonth, detReview, detRemember, detYesNo];

function classify(s: Sig): Cand[] {
  const safety = detSafety(s);
  if (safety.length) return safety;
  const all = DETECTORS.flatMap((d) => d(s));
  const best = new Map<string, Cand>();
  for (const c of all) { const b = best.get(c.intent); if (!b || c.score > b.score) best.set(c.intent, c); }
  const out = [...best.values()].sort((a, b) => b.score - a.score);
  // Nur ein Übungsname („Plank“, „Burpees“) → erklären
  const top = out[0]?.score ?? 0;
  if (top < 0.8 && s.tok.length <= 4 && !RXB.planVerb.test(s.n) && !RXB.start.test(s.n) && s.p.minutes == null) {
    const f = findExercise(s.rest, s.ctx.mode, 0.85);
    const st = f ? exStrength(s.rest, f) : 0;
    if (f && (st >= 0.8 || (st >= 0.3 && top < 0.45))) {
      const ref: ExRef = { area: f.area, id: f.ex.id, name: foundName(f) };
      const score = st >= 0.8 ? 0.82 : 0.6;
      if (score > top) out.unshift({ intent: "explain", score, canon: t("Erkläre {name}", { name: ref.name }), build: () => explainOut(s, ref, false) });
    }
  }
  return out;
}

const scoreOf = (s: Sig) => classify(s)[0];

/* ───────── Mehrere Anliegen in einem Satz ───────── */

const SPLIT = [" und dann ", " danach ", " dann ", " ausserdem ", " und ", " and then ", " then ", " also ", " and "];

function trySplit(raw: string, s: Sig, mk2: (text: string, st: BrainState) => Sig): string[] | null {
  /* Welle 14: „Muskelkater in Brust und Armen“, „… und schlecht geschlafen“ ist EINE Tagesform-Angabe */
  if (SORE_RX.test(s.n) || SLEEP_BAD_RX.test(s.n)) {
    const tail = s.n.split(/ und | and |, /).slice(1);
    if (tail.length && tail.every((x) => SORE_AREAS.some((a) => a.rx.test(x)) || SORE_RX.test(x) || SLEEP_BAD_RX.test(x) || SLEEP_GOOD_RX.test(x))) return null;
  }
  const semi = raw.split(/;/).map((x) => x.trim()).filter(Boolean);
  if (semi.length > 1 && semi.every((x) => (scoreOf(mk2(x, s.state))?.score ?? 0) >= 0.6)) return semi.slice(0, 3);
  // Komma: nur bei klar getrennten Anliegen („Danke, tschüss“, „Stimme aus, Untertitel an“), nie bei Angaben zum selben Plan
  const comma = raw.split(/,\s+/).map((x) => x.trim()).filter(Boolean);
  if (comma.length > 1 && comma.length <= 3) {
    const cs = comma.map((x) => scoreOf(mk2(x, s.state)));
    const ok = cs.every((c) => c && c.score >= 0.75 && c.intent !== "smalltalk" && c.intent !== "safety")
      && cs.every((c, k) => k === 0 || !(fam(c?.intent ?? "") === "act" && fam(cs[k - 1]?.intent ?? "") === "act"))
      && cs.every((c, k) => k === 0 || c?.intent !== cs[k - 1]?.intent || ((c?.score ?? 0) >= 0.85 && fam(c?.intent ?? "") === "app"));
    if (ok) return comma;
  }
  const n = ` ${s.n} `;
  for (const sep of SPLIT) {
    let at = n.indexOf(sep);
    while (at > 0) {
      const left = n.slice(0, at).trim(), right = n.slice(at + sep.length).trim();
      if (left && right) {
        const a = scoreOf(mk2(left, s.state)), b = scoreOf(mk2(right, s.state));
        if (a && b && a.score >= 0.6 && b.score >= 0.6 && a.intent !== "safety" && b.intent !== "safety") {
          const sameAct = fam(a.intent) === "act" && fam(b.intent) === "act";
          const thenStart = RXB.startOnly.test(right) && fam(a.intent) === "act" && a.intent !== "start";
          const okPair = thenStart || (a.intent !== b.intent ? !sameAct && (fam(a.intent) !== fam(b.intent) || (a.score >= 0.75 && b.score >= 0.75)) : b.score >= 0.85 && a.score >= 0.85 && fam(a.intent) === "app");
          if (okPair) {
            const rest = trySplit(right, mk2(right, s.state), mk2);
            return [left, ...(rest ?? [right])].slice(0, 3);
          }
        }
      }
      at = n.indexOf(sep, at + 1);
    }
  }
  return null;
}

/* ───────── Einstieg ───────── */

function finish(out: Out, state: BrainState, ok: boolean): { reply: BrainReply; state: BrainState } {
  const r = out.reply;
  r.text = clamp(r.text);
  r.chips = uniq(r.chips.filter((c) => c && c.length <= 28)).slice(0, 6);
  for (const f of [t("Was soll ich jetzt machen?"), t("Was kannst du?"), t("Wie war meine Woche?")]) if (r.chips.length < 2 && !r.chips.includes(f)) r.chips.push(f);
  const next: BrainState = { ...state, ...out.patch, turn: state.turn + 1, last: r, misses: ok ? 0 : state.misses + 1 };
  if (!out.patch || !("pending" in out.patch)) next.pending = undefined;
  return { reply: r, state: next };
}

/** Antwort auf eine offene Rückfrage („Stimme an oder aus?“ → „aus“, „das erste“, „ja“) in den gemeinten Vorschlag übersetzen. */
function resolvePending(s: Sig): string | null {
  const pend = s.state.pending;
  if (!pend?.options.length || safetyLevel(s.n0)) return null;
  const n = s.n;
  const opts = pend.options;
  const idx = opts.findIndex((o) => norm(o) === n || norm(o) === s.n0);
  if (idx >= 0) return opts[idx];
  if (s.tok.length <= 4) {
    const k = ordinalOf(n, opts.length);
    if (k != null && /\b(erste|ersten|erstes|eins|first|1|zweite|zweiten|zweites|second|2|dritte|dritten|drittes|third|3|letzte|letzten|letztes|last|ersteres|letzteres)\b/.test(n)) return opts[Math.min(k, opts.length - 1)];
    if (/\b(ersteres)\b/.test(n)) return opts[0];
    if (/\b(letzteres)\b/.test(n)) return opts[opts.length - 1];
    if (RXB.yes.test(n)) return opts[0];
    const fuzzy = opts.find((o) => { const on = norm(o); return on.includes(n) && n.length >= 4; });
    if (fuzzy) return fuzzy;
    if (pend.kind.startsWith("setting:")) {
      const key = pend.kind.slice(8) as SettingKey;
      const v = settingValue(key, n);
      if (v != null) {
        const o = opts.find((x) => settingValue(key, norm(x)) === v);
        if (o) return o;
      }
    }
  }
  return null;
}

export function think(text: string, state: BrainState = BRAIN_START, ctx: AssistantContext = loadContext(), extra: BrainExtra = {}): { reply: BrainReply; state: BrainState } {
  const mem = extra.prefs ?? state.memory ?? loadMemory();
  const mk2 = (x: string, st: BrainState) => signals(x, st, ctx, extra, mem);
  const s = mk2(text, state);
  if (!s.n0) {
    return finish({ reply: mk("unknown", t("Frag mich etwas oder wähle einen Vorschlag."), s, { confidence: 0, chips: greeting(ctx, extra).chips }) }, state, false);
  }
  const resolved = resolvePending(s);
  if (resolved) return think(resolved, { ...state, pending: undefined }, ctx, extra);

  const cands = classify(s);
  const top = cands[0];
  const run = (c: Cand) => { const o = c.build(); if (o.reply.kind !== "clarify") o.reply.confidence = Math.min(1, Math.max(0, c.score)); return o; };
  if (top?.intent === "safety" || (top && top.score >= 0.99)) return finish(run(top), state, true);

  const parts = trySplit(text, s, mk2);
  if (parts && parts.length > 1) {
    const replies: BrainReply[] = [];
    let st = state;
    for (const part of parts) {
      const r = think(part, { ...st, pending: undefined }, ctx, extra);
      replies.push(r.reply); st = r.state;
    }
    const multi: BrainReply = {
      kind: "multi", text: clamp(replies.map((r) => firstSentence(r.text)).join(" ")), source: replies.some((r) => r.source === "daten") ? "daten" : "allgemein",
      parsed: s.p, chips: uniq(replies.flatMap((r) => r.chips)).slice(0, 6), confidence: Math.min(...replies.map((r) => r.confidence)), parts: replies,
      actions: replies.flatMap((r) => r.actions ?? []), details: replies.find((r) => r.details)?.details,
    };
    return { reply: multi, state: { ...st, last: multi, turn: state.turn + 1, misses: 0 } };
  }

  if (!top || top.score < 0.25) return finish(unknownOut(s), state, false);
  const second = cands.find((c) => c.intent !== top.intent);
  if (top.score < 0.45) return finish(clarifyOut(s, [top.canon ?? planCanon(s.p)]), state, true);
  if (second && second.score >= 0.45 && top.score - second.score < 0.15 && fam(top.intent) !== fam(second.intent) && top.canon && second.canon && top.canon !== second.canon) {
    return finish(clarifyOut(s, [top.canon, second.canon]), state, true);
  }
  return finish(run(top), state, true);
}

/* ───────── Begrüßung ───────── */

export function greeting(ctx: AssistantContext = loadContext(), extra: BrainExtra = {}): BrainReply {
  const now = ctx.now ?? new Date();
  const hour = extra.hour ?? now.getHours();
  const name = firstName(extra.name);
  const hello = hour < 11 ? (name ? t("Guten Morgen, {name}!", { name }) : t("Guten Morgen!")) : hour >= 18 ? (name ? t("Guten Abend, {name}!", { name }) : t("Guten Abend!")) : (name ? t("Hallo, {name}!", { name }) : t("Hallo!"));
  const d0 = new Date(now); d0.setHours(0, 0, 0, 0);
  const ws = weekStart(now).getTime();
  const today = ctx.history.filter((h) => h.completed && new Date(h.at).getTime() >= d0.getTime()).length;
  const week = ctx.history.filter((h) => h.completed && new Date(h.at).getTime() >= ws).length;
  let status: string;
  let chips: string[];
  if (ctx.mode === "studio") {
    const last = [...ctx.gym.sessions].sort((a, b) => b.at.localeCompare(a.at))[0];
    const ready = readinessEffect(readinessToday(ctx.gym.readiness));
    if (last && new Date(last.at).getTime() >= d0.getTime()) status = t("Heute warst du schon im Studio – Zeit für Erholung oder Mobility.");
    else if (ready?.level === "niedrig") status = t("Deine Tagesform ist heute niedrig – ich plane gern etwas Lockeres.");
    else if (last) status = t("Dein letztes Workout war {when}: {title}.", { when: relDay(last.at, now), title: last.title });
    else status = t("Bereit fürs Studio? Ich plane dir ein passendes Workout.");
    chips = [t("Was soll ich jetzt machen?"), t("Plane ein Studio-Workout"), t("Was fehlt mir?"), t("Wie war meine Woche?")];
  } else {
    if (week >= ctx.weeklyGoal) status = t("Dein Wochenziel ist geschafft – stark!");
    else if (!today && hour >= 8 && hour < 19) status = t("Heute noch keine Pause – wie wäre es mit drei Minuten?");
    else if (hour >= 19) status = t("Zum Abschluss passt eine lockere Dehnung.");
    else status = t("Diese Woche {b} von {g} Pausen.", { b: week, g: ctx.weeklyGoal });
    chips = [t("Was soll ich jetzt machen?"), t("Starte 3 Minuten"), t("Plane 5 Minuten Nacken"), t("Wie war meine Woche?")];
  }
  if (!ctx.history.length && !ctx.gym.sessions.length) chips.push(t("Was kannst du?"));
  return {
    kind: "greet", text: clamp(`${hello} ${status}`), source: ctx.history.length || ctx.gym.sessions.length ? "daten" : "allgemein",
    parsed: emptyParsed(), chips: uniq(chips).slice(0, 5), confidence: 1,
  };
}

/** Für Tests und die Oberfläche: unterstützte Absichten. */
export const BRAIN_INTENTS = [
  "safety", "plan", "quickstart", "recommend", "mood", "adjust", "start", "explain", "replace", "show", "knowledge", "review", "stats",
  "navigate", "setting", "mode", "undo", "remember", "memory", "help", "greet", "thanks", "bye", "identity", "smalltalk", "cancel", "clarify", "multi", "unknown",
  "checkin", "progeffect", "quiz", "eyes", "feedback",
  "dayplan", "readiness", "favorites",
] as const;
export type { OpenBuilderPayload, OpenExercisePayload, StartPlanPayload };

/** Nur für Prüfskripte: Kandidaten mit Bewertung (zeigt, warum eine Absicht gewinnt). */
export function debugCandidates(text: string, ctx: AssistantContext, state: BrainState = BRAIN_START): { n: string; q: boolean; cands: { intent: string; score: number; canon?: string }[] } {
  const s = signals(text, state, ctx, {}, state.memory ?? { likes: [], dislikes: [], notes: [] });
  return { n: s.n, q: s.q, cands: classify(s).slice(0, 4).map((c) => ({ intent: c.intent, score: Math.round(c.score * 100) / 100, canon: c.canon })) };
}
