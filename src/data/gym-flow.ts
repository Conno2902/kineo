// Welle 13 – Ablauf je Studio-Übung: Tempo je Wiederholung (Takt), Halten oder eigener Rhythmus, Phasen bei komplexen Abläufen.
// Fachlicher Entwurf (Trainingswissenschaft): Grundübungen kontrolliert ablassen, kurz halten, zügig zurück; Explosives schnell, aber sauber.
import { sideMode, type GymEx, type Pattern } from "@/data/gym";

export interface GymSeg { s: number; de: string; en: string }
export type GymKind = "reps" | "hold" | "flow";
export interface GymTempo { kind: GymKind; segs: GymSeg[] }
export interface GymPhase { de: string; en: string; share: number }

const S = (s: number, de: string, en: string): GymSeg => ({ s, de, en });
/** Takt je Bewegungsmuster (Reihenfolge ab der Ausgangsstellung). */
const PATTERN_TEMPO: Record<Pattern, GymSeg[]> = {
  knie: [S(2, "runter", "down"), S(1, "unten halten", "hold"), S(1.5, "hoch", "up")],
  ausfall: [S(2, "runter", "down"), S(1, "unten halten", "hold"), S(1.5, "hoch", "up")],
  huefte: [S(2, "Hüfte zurück", "hips back"), S(0.5, "halten", "hold"), S(1.5, "strecken", "extend")],
  druck_h: [S(2, "ablassen", "lower"), S(0.5, "kurz halten", "pause"), S(1, "drücken", "press")],
  druck_v: [S(1, "drücken", "press"), S(0.5, "oben halten", "hold"), S(2, "ablassen", "lower")],
  zug_v: [S(1, "ziehen", "pull"), S(1, "halten", "hold"), S(2, "ablassen", "lower")],
  zug_h: [S(1, "ziehen", "pull"), S(1, "halten", "hold"), S(2, "zurück", "return")],
  arm_bi: [S(1, "beugen", "curl"), S(0.5, "halten", "hold"), S(2, "ablassen", "lower")],
  arm_tri: [S(1, "strecken", "extend"), S(0.5, "halten", "hold"), S(2, "zurück", "return")],
  schulter: [S(1, "heben", "raise"), S(0.5, "halten", "hold"), S(2, "senken", "lower")],
  wade: [S(1, "hoch", "up"), S(1, "oben halten", "hold"), S(1.5, "runter", "down"), S(0.5, "unten dehnen", "stretch")],
  core: [S(1.5, "einrollen", "curl up"), S(0.5, "halten", "hold"), S(1.5, "zurück", "return")],
  tragen: [S(1, "gehen", "walk")],
  kondition: [S(1, "Rhythmus", "rhythm")],
  mobil: [S(2, "langsam hinein", "ease in"), S(1, "halten", "hold"), S(2, "zurück", "return")],
};
const EXPLOSIVE = /Sprung|sprünge|springen|Jump|Swing|Snatch|Reißen|Clean|Umsetzen|Burpee|Thruster|Slam|Wall Ball|Jacks|Hampelmann|Push Press|Battle|Sprint|Kniehebelauf|Bergsteiger|Mountain|Eisschnell|Devil|Man Maker|Squat Thrust|High Pull|Atomic/i;
const ALT_FAST = /Fahrrad|Russian Twist|Flutter|Scheren|Fersen-Tippen|Spiderman-Stütz|Schulter-Tippen|Renegade|Dead Bug|Bird Dog|Up-Downs/i;

/** Takt einer Studio-Übung. */
export function gymTempo(ex: GymEx): GymTempo {
  if (ex.unit === "sek" && ex.pattern !== "kondition") return { kind: "hold", segs: [S(1, "halten", "hold")] };
  const counted = ex.unit === "kg" || ex.unit === "bw";
  if (counted && (EXPLOSIVE.test(ex.de) || ex.pattern === "kondition")) return { kind: "reps", segs: [S(0.8, "explosiv", "explode"), S(0.3, "oben", "top"), S(1.2, "sauber zurück", "reset")] };
  if (!counted || ex.pattern === "kondition" || ex.pattern === "tragen") return { kind: "flow", segs: PATTERN_TEMPO[ex.pattern] };
  if (ALT_FAST.test(ex.de)) return { kind: "reps", segs: [S(1, "links", "left"), S(1, "rechts", "right")] };
  return { kind: "reps", segs: PATTERN_TEMPO[ex.pattern] };
}
export const gymRepSecs = (t: GymTempo) => Math.round(t.segs.reduce((a, s) => a + s.s, 0) * 10) / 10;
export const gymTempoText = (t: GymTempo, en = false) => t.kind === "reps" ? t.segs.map((s) => `${String(s.s).replace(".", en ? "." : ",")} s ${en ? s.en : s.de}`).join(" · ") : "";

/** Stand des Takts nach `secs` Sekunden (+ selbst weitergetippte Wiederholungen). `rep` zählt ab 1. */
export function pacerState(t: GymTempo, secs: number, extra = 0): { rep: number; seg: number; frac: number; word: string; wordEn: string } {
  const len = Math.max(0.1, gymRepSecs(t));
  const done = Math.floor(secs / len);
  let r = secs - done * len, seg = 0;
  while (seg < t.segs.length - 1 && r >= t.segs[seg].s) { r -= t.segs[seg].s; seg++; }
  return { rep: done + 1 + extra, seg, frac: (secs % len) / len, word: t.segs[seg].de, wordEn: t.segs[seg].en };
}

/** Komplexe Abläufe: Phasen mit Kurztext und Zeitanteil (Summe 1). Fotos zeigen Start und Ende, die Phasen erklären den Weg dazwischen. */
export const GYM_PHASES: Record<string, GymPhase[]> = {
  "G-243": [{ de: "Glocke zwischen den Beinen zurück", en: "Hike the bell back", share: 0.3 }, { de: "Hüfte explosiv strecken, Ellbogen hoch", en: "Snap the hips, elbow high", share: 0.25 }, { de: "Unter die Glocke drehen, Arm gestreckt über Kopf", en: "Punch through, arm locked overhead", share: 0.25 }, { de: "Kontrolliert zurück in den Schwung", en: "Drop back into the swing", share: 0.2 }],
  "G-244": [{ de: "Glocke zwischen die Beine", en: "Hike the bell", share: 0.25 }, { de: "Umsetzen in die Ablage an der Schulter", en: "Clean to the rack", share: 0.25 }, { de: "Über Kopf drücken", en: "Press overhead", share: 0.3 }, { de: "Zurück in die Ablage", en: "Back to the rack", share: 0.2 }],
  "G-246": [{ de: "Stütz auf den Hanteln", en: "Plank on the dumbbells", share: 0.2 }, { de: "Brust zum Boden, wieder hoch", en: "Chest down and up", share: 0.25 }, { de: "Füße zu den Händen springen", en: "Jump feet to hands", share: 0.2 }, { de: "Hanteln in einem Zug über Kopf", en: "Swing the dumbbells overhead", share: 0.35 }],
  "G-247": [{ de: "Hantel vor dem Fuß greifen, Rücken lang", en: "Grip the dumbbell, long back", share: 0.3 }, { de: "Hüfte strecken, Ellbogen hoch", en: "Extend hips, elbow high", share: 0.25 }, { de: "Arm gestreckt über Kopf", en: "Lock out overhead", share: 0.25 }, { de: "Kontrolliert absenken, Hand wechseln", en: "Lower, switch hands", share: 0.2 }],
  "G-248": [{ de: "Liegestütz auf den Hanteln", en: "Push-up on the dumbbells", share: 0.25 }, { de: "Rudern links, dann rechts", en: "Row left, then right", share: 0.25 }, { de: "Füße zu den Händen, umsetzen", en: "Feet in, clean the dumbbells", share: 0.25 }, { de: "Kniebeuge und über Kopf drücken", en: "Squat and press overhead", share: 0.25 }],
  "G-241": [{ de: "Hocke, Hände auf den Boden", en: "Squat, hands down", share: 0.3 }, { de: "Füße zurück in den Stütz", en: "Jump back to plank", share: 0.25 }, { de: "Füße zu den Händen", en: "Jump feet in", share: 0.25 }, { de: "Aufrichten", en: "Stand up", share: 0.2 }],
  "G-63": [{ de: "Hocke, Hände auf den Boden", en: "Squat, hands down", share: 0.25 }, { de: "Füße zurück, Brust zum Boden", en: "Jump back, chest down", share: 0.3 }, { de: "Füße zu den Händen", en: "Jump feet in", share: 0.2 }, { de: "Strecksprung", en: "Jump up", share: 0.25 }],
  "G-191": [{ de: "Liegestütz, Füße in den Schlaufen", en: "Push-up, feet in the straps", share: 0.5 }, { de: "Knie zur Brust ziehen", en: "Tuck the knees", share: 0.5 }],
  "G-237": [{ de: "Unterarmstütz", en: "Forearm plank", share: 0.25 }, { de: "Erste Hand hoch", en: "First hand up", share: 0.25 }, { de: "Hoher Stütz", en: "High plank", share: 0.25 }, { de: "Nacheinander zurück auf die Unterarme", en: "Back down one arm at a time", share: 0.25 }],
  "G-219": [{ de: "Hände an den Schultern, tief beugen", en: "Hands at shoulders, squat deep", share: 0.4 }, { de: "Aus der Hocke hoch", en: "Drive up", share: 0.25 }, { de: "In einem Zug über Kopf drücken", en: "Press overhead in one go", share: 0.35 }],
  "G-109": [{ de: "Hanteln an den Schultern, tief beugen", en: "Dumbbells at shoulders, squat", share: 0.4 }, { de: "Aus der Hocke hoch", en: "Drive up", share: 0.25 }, { de: "In einem Zug über Kopf drücken", en: "Press overhead in one go", share: 0.35 }],
  "G-64": [{ de: "Glocken in der Ablage, tief beugen", en: "Bells in the rack, squat", share: 0.4 }, { de: "Aus der Hocke hoch", en: "Drive up", share: 0.25 }, { de: "Über Kopf drücken", en: "Press overhead", share: 0.35 }],
  "G-152": [{ de: "Auf den Ellbogen, dann auf die Hand", en: "To elbow, then to hand", share: 0.25 }, { de: "Becken hoch, Bein durchfädeln", en: "Hips up, sweep the leg", share: 0.25 }, { de: "Kniestand, aufstehen", en: "Half-kneel, stand up", share: 0.25 }, { de: "Den Weg zurück, Glocke immer senkrecht", en: "Reverse, bell always vertical", share: 0.25 }],
  "G-263": [{ de: "Hohlkörper auf dem Rücken", en: "Hollow hold on the back", share: 0.3 }, { de: "Als Brett über die Seite rollen", en: "Roll over the side as a plank", share: 0.2 }, { de: "Superman auf dem Bauch", en: "Superman on the belly", share: 0.3 }, { de: "Zurückrollen", en: "Roll back", share: 0.2 }],
  "G-59": [{ de: "Hocke, Hände auf den Boden", en: "Squat, hands down", share: 0.25 }, { de: "Füße zurück, Brust zum Boden", en: "Jump back, chest down", share: 0.3 }, { de: "Füße zu den Händen", en: "Jump feet in", share: 0.15 }, { de: "Weit nach vorn springen, weich landen", en: "Broad jump, soft landing", share: 0.3 }],
  "G-113": [{ de: "Hocke, Hände auf den Boden", en: "Squat, hands down", share: 0.25 }, { de: "Füße zurück, Brust zum Boden", en: "Jump back, chest down", share: 0.3 }, { de: "Füße zu den Händen", en: "Jump feet in", share: 0.15 }, { de: "Weit nach vorn springen, weich landen", en: "Broad jump, soft landing", share: 0.3 }],
  "G-100": [{ de: "Sandsack zwischen den Füßen greifen", en: "Grip the bag between the feet", share: 0.35 }, { de: "Hüfte explosiv strecken", en: "Snap the hips", share: 0.3 }, { de: "Auf die Schulter bzw. vor die Brust", en: "Catch at the chest", share: 0.35 }],
};

/** Kommt die Übung einseitig vor (laut Name/Text)? Dann muss eine Seitenangabe hinterlegt sein. */
export const GYM_ONE_SIDED = /einarmig|einbeinig|einseitig|Seitstütz|Copenhagen|Windmühle|Pistol|Kosaken|Ausfallschritt|Split Squat|Bulgarisch|Step-up|Taube|Figur-4|Turkish|Holzhacker|Pallof|Power Pull|Flugzeug|Echse|Couch|Hüftbeuger-Dehnung|Wadendehnung|Quadrizeps-Dehnung|Brustdehnung|Faden|Hüft-Kreise|Halsdehnung|Kickback|Clamshell|Sprinter|Trizeps-Kickback|90\/90/i;
export const gymSideText = (ex: GymEx, en = false) => {
  const m = sideMode(ex.id);
  return m === "side" ? (en ? "One side at a time – first left, then right" : "Einseitig – erst links, dann rechts") : m === "alt" ? (en ? "Alternate left and right" : "Abwechselnd links und rechts") : "";
};
