// Studio-Übungen für den Trainingsmodus (getrennt von den Bewegungspausen).
// Fachlicher Entwurf – vor Veröffentlichung sportwissenschaftlich prüfen lassen.
import type { Tag } from "@/data/movelet";

export type GEquip =
  | "langhantel" | "kurzhantel" | "kettlebell" | "kabel" | "maschine" | "bank" | "klimmzug" | "dip" | "box"
  | "medizinball" | "rudergeraet" | "skierg" | "bike" | "airbike" | "crosstrainer" | "stepper" | "laufband" | "schlitten" | "sandsack" | "springseil" | "battlerope" | "schlinge" | "koerper";
export type Pattern =
  | "knie" | "huefte" | "ausfall" | "druck_h" | "druck_v" | "zug_v" | "zug_h"
  | "arm_bi" | "arm_tri" | "schulter" | "wade" | "core" | "tragen" | "kondition" | "mobil";
export type Muscle = "brust" | "ruecken" | "schultern" | "bizeps" | "trizeps" | "quadrizeps" | "beinbeuger" | "gesaess" | "waden" | "rumpf" | "ausdauer";
export type GUnit = "kg" | "bw" | "sek" | "m";

export interface GymEx {
  id: string; de: string; en: string; pattern: Pattern; muscles: Muscle[]; equip: GEquip[];
  lvl: 1 | 2 | 3; compound: boolean; contra: Tag[]; step: number; unit: GUnit;
  cueDe: string; cueEn: string; clip?: string; hyrox?: number;
}

const G = (id: string, de: string, en: string, pattern: Pattern, muscles: Muscle[], equip: GEquip[], lvl: 1 | 2 | 3, compound: boolean,
  contra: Tag[], step: number, unit: GUnit, cueDe: string, cueEn: string, extra: Partial<GymEx> = {}): GymEx =>
  ({ id, de, en, pattern, muscles, equip, lvl, compound, contra, step, unit, cueDe, cueEn, ...extra });

export const GYM: GymEx[] = [
  // Knie-dominant
  G("G-01", "Kniebeuge mit Langhantel", "Barbell back squat", "knie", ["quadrizeps", "gesaess"], ["langhantel"], 2, true, ["knie_schonen"], 5, "kg", "Brust hoch, Knie folgen den Zehen, kontrolliert tief.", "Chest up, knees track toes, controlled depth.", { clip: "EX-004" }),
  G("G-02", "Frontkniebeuge", "Front squat", "knie", ["quadrizeps", "rumpf"], ["langhantel"], 3, true, ["knie_schonen", "handgelenke_schonen"], 5, "kg", "Ellbogen hoch, Oberkörper aufrecht, ganzer Fuß am Boden.", "Elbows high, torso upright, whole foot down.", { clip: "EX-004" }),
  G("G-03", "Goblet-Kniebeuge", "Goblet squat", "knie", ["quadrizeps", "gesaess"], ["kurzhantel"], 1, true, ["knie_schonen"], 2, "kg", "Gewicht vor der Brust, Ellbogen zwischen die Knie.", "Weight at chest, elbows between knees.", { clip: "EX-095" }),
  G("G-04", "Beinpresse", "Leg press", "knie", ["quadrizeps", "gesaess"], ["maschine"], 1, true, ["knie_schonen"], 5, "kg", "Rücken fest am Polster, Knie nicht ganz durchstrecken.", "Back on the pad, don't lock the knees.", { clip: "EX-004" }),
  G("G-05", "Hackenschmidt-Kniebeuge", "Hack squat", "knie", ["quadrizeps"], ["maschine"], 2, true, ["knie_schonen"], 5, "kg", "Langsam ablassen, aus der Ferse drücken.", "Lower slowly, drive through the heels.", { clip: "EX-004" }),
  G("G-06", "Beinstrecker", "Leg extension", "knie", ["quadrizeps"], ["maschine"], 1, false, ["knie_schonen"], 2.5, "kg", "Oben kurz halten, langsam zurück.", "Pause at the top, lower slowly."),
  // Hüft-dominant
  G("G-07", "Kreuzheben mit Langhantel", "Barbell deadlift", "huefte", ["beinbeuger", "gesaess", "ruecken"], ["langhantel"], 2, true, ["keine_rumpfbeuge"], 5, "kg", "Stange nah am Körper, Rücken neutral, Hüfte und Schultern steigen gleich.", "Bar close, neutral back, hips and shoulders rise together.", { clip: "EX-096" }),
  G("G-08", "Rumänisches Kreuzheben", "Romanian deadlift", "huefte", ["beinbeuger", "gesaess"], ["langhantel"], 2, true, ["keine_rumpfbeuge"], 5, "kg", "Hüfte nach hinten schieben, Knie leicht gebeugt.", "Push hips back, soft knees.", { clip: "EX-096" }),
  G("G-09", "Rumänisches Kreuzheben mit Kurzhanteln", "Dumbbell Romanian deadlift", "huefte", ["beinbeuger", "gesaess"], ["kurzhantel"], 1, true, ["keine_rumpfbeuge"], 2, "kg", "Hanteln an den Beinen entlang, Rücken lang.", "Dumbbells along the legs, long back.", { clip: "EX-096" }),
  G("G-10", "Hip Thrust mit Langhantel", "Barbell hip thrust", "huefte", ["gesaess", "beinbeuger"], ["langhantel", "bank"], 1, true, [], 5, "kg", "Kinn zur Brust, oben Gesäß fest anspannen.", "Chin tucked, squeeze glutes at the top."),
  G("G-11", "Kettlebell-Swing", "Kettlebell swing", "huefte", ["gesaess", "beinbeuger"], ["kettlebell"], 2, true, ["keine_rumpfbeuge", "keine_schnellen"], 4, "kg", "Explosiv aus der Hüfte, Arme sind nur Seile.", "Snap from the hips, arms are just ropes.", { clip: "EX-096" }),
  G("G-12", "Beinbeuger an der Maschine", "Leg curl", "huefte", ["beinbeuger"], ["maschine"], 1, false, [], 2.5, "kg", "Hüfte am Polster, langsam zurück.", "Hips on the pad, slow return."),
  G("G-13", "Rückenstrecker", "Back extension", "huefte", ["ruecken", "gesaess"], ["maschine"], 1, false, ["keine_rumpfbeuge"], 2.5, "bw", "Bis zur Körperlinie, nicht überstrecken.", "Up to a straight line, don't overextend."),
  // Ausfallschritt / einbeinig
  G("G-14", "Bulgarische Kniebeuge", "Bulgarian split squat", "ausfall", ["quadrizeps", "gesaess"], ["kurzhantel", "bank"], 2, true, ["knie_schonen", "kein_einbeinstand"], 2, "kg", "Hinterer Fuß auf der Bank, vorderes Knie stabil.", "Rear foot on bench, front knee stable.", { clip: "EX-052" }),
  G("G-15", "Ausfallschritte gehend", "Walking lunges", "ausfall", ["quadrizeps", "gesaess"], ["kurzhantel"], 1, true, ["knie_schonen", "kein_einbeinstand"], 2, "kg", "Großer Schritt, hinteres Knie kurz über dem Boden.", "Long step, rear knee just above the floor.", { clip: "EX-052" }),
  G("G-16", "Step-ups auf die Box", "Box step-ups", "ausfall", ["quadrizeps", "gesaess"], ["kurzhantel", "box"], 1, true, ["kein_einbeinstand"], 2, "kg", "Ganzer Fuß auf die Box, aus dem oberen Bein drücken.", "Whole foot on the box, drive with the top leg.", { clip: "EX-086" }),
  G("G-17", "Rückwärts-Ausfallschritt mit Langhantel", "Barbell reverse lunge", "ausfall", ["quadrizeps", "gesaess"], ["langhantel"], 2, true, ["knie_schonen", "kein_einbeinstand"], 2.5, "kg", "Schritt nach hinten, Oberkörper aufrecht.", "Step back, torso upright.", { clip: "EX-052" }),
  // Drücken horizontal
  G("G-18", "Bankdrücken mit Langhantel", "Barbell bench press", "druck_h", ["brust", "trizeps", "schultern"], ["langhantel", "bank"], 2, true, ["schulter_schonen"], 2.5, "kg", "Schulterblätter zusammen, Stange zur unteren Brust.", "Shoulder blades back, bar to lower chest.", { clip: "EX-048" }),
  G("G-19", "Bankdrücken mit Kurzhanteln", "Dumbbell bench press", "druck_h", ["brust", "trizeps"], ["kurzhantel", "bank"], 1, true, ["schulter_schonen"], 2, "kg", "Ellbogen etwa 45° zum Körper.", "Elbows about 45° to the body.", { clip: "EX-048" }),
  G("G-20", "Schrägbankdrücken mit Kurzhanteln", "Incline dumbbell press", "druck_h", ["brust", "schultern"], ["kurzhantel", "bank"], 1, true, ["schulter_schonen"], 2, "kg", "Bank auf 30°, kontrolliert ablassen.", "Bench at 30°, controlled descent.", { clip: "EX-048" }),
  G("G-21", "Brustpresse an der Maschine", "Machine chest press", "druck_h", ["brust", "trizeps"], ["maschine"], 1, true, [], 2.5, "kg", "Griffe auf Brusthöhe, ruhig ausatmen beim Drücken.", "Handles at chest height, exhale as you press.", { clip: "EX-048" }),
  G("G-22", "Liegestütze", "Push-ups", "druck_h", ["brust", "trizeps"], ["koerper"], 1, true, ["handgelenke_schonen", "kein_boden"], 0, "bw", "Körper als Brett, Brust bis knapp über den Boden.", "Body like a plank, chest close to the floor.", { clip: "EX-023" }),
  G("G-23", "Dips", "Dips", "druck_h", ["brust", "trizeps"], ["dip"], 2, true, ["schulter_schonen"], 2.5, "bw", "Nur so tief, wie die Schulter es angenehm zulässt.", "Only as deep as your shoulders comfortably allow."),
  G("G-24", "Kabel-Fliegende", "Cable fly", "druck_h", ["brust"], ["kabel"], 1, false, ["schulter_schonen"], 2.5, "kg", "Leicht gebeugte Arme, Bogen vor der Brust.", "Soft elbows, arc in front of the chest."),
  // Drücken vertikal
  G("G-25", "Schulterdrücken mit Langhantel", "Overhead press", "druck_v", ["schultern", "trizeps"], ["langhantel"], 2, true, ["kein_ueberkopf", "schulter_schonen"], 2.5, "kg", "Gesäß fest, Kopf durch die Arme nach vorn.", "Glutes tight, head through at the top.", { clip: "EX-049" }),
  G("G-26", "Schulterdrücken mit Kurzhanteln", "Seated dumbbell press", "druck_v", ["schultern", "trizeps"], ["kurzhantel", "bank"], 1, true, ["kein_ueberkopf"], 2, "kg", "Rücken an der Lehne, nicht ins Hohlkreuz.", "Back on the pad, no arching.", { clip: "EX-049" }),
  G("G-27", "Schulterpresse an der Maschine", "Machine shoulder press", "druck_v", ["schultern", "trizeps"], ["maschine"], 1, true, ["kein_ueberkopf"], 2.5, "kg", "Ruhig drücken, oben nicht einrasten.", "Press smoothly, don't lock out hard.", { clip: "EX-049" }),
  G("G-28", "Landmine-Drücken", "Landmine press", "druck_v", ["schultern", "brust"], ["langhantel"], 1, true, [], 2.5, "kg", "Schräg nach vorn oben drücken – schulterfreundlich.", "Press up and forward – shoulder friendly."),
  // Ziehen vertikal
  G("G-29", "Klimmzüge", "Pull-ups", "zug_v", ["ruecken", "bizeps"], ["klimmzug"], 3, true, ["kein_ueberkopf", "schulter_schonen"], 2.5, "bw", "Schulterblätter zuerst runter, Brust zur Stange.", "Shoulder blades down first, chest to the bar.", { clip: "EX-099" }),
  G("G-30", "Latziehen", "Lat pulldown", "zug_v", ["ruecken", "bizeps"], ["kabel"], 1, true, ["kein_ueberkopf"], 2.5, "kg", "Stange zur oberen Brust, Ellbogen nach unten.", "Bar to upper chest, elbows down.", { clip: "EX-099" }),
  G("G-31", "Klimmzüge mit Unterstützung", "Assisted pull-ups", "zug_v", ["ruecken", "bizeps"], ["maschine"], 1, true, ["kein_ueberkopf"], 2.5, "kg", "Kontrolliert hoch und langsam ab.", "Controlled up, slow down.", { clip: "EX-099" }),
  // Ziehen horizontal
  G("G-32", "Langhantelrudern vorgebeugt", "Barbell row", "zug_h", ["ruecken", "bizeps"], ["langhantel"], 2, true, ["keine_rumpfbeuge"], 2.5, "kg", "Rücken neutral, Stange zum Bauchnabel.", "Neutral back, bar to the belly button.", { clip: "EX-025" }),
  G("G-33", "Einarmiges Kurzhantelrudern", "One-arm dumbbell row", "zug_h", ["ruecken", "bizeps"], ["kurzhantel", "bank"], 1, true, [], 2, "kg", "Ellbogen zur Hüfte ziehen.", "Pull the elbow to the hip.", { clip: "EX-025" }),
  G("G-34", "Rudern am Kabel sitzend", "Seated cable row", "zug_h", ["ruecken", "bizeps"], ["kabel"], 1, true, [], 2.5, "kg", "Aufrecht bleiben, Schulterblätter zusammen.", "Stay tall, squeeze the shoulder blades.", { clip: "EX-025" }),
  G("G-35", "Brustgestütztes Rudern", "Chest-supported row", "zug_h", ["ruecken"], ["maschine"], 1, true, [], 2.5, "kg", "Brust am Polster, kein Schwung.", "Chest on the pad, no swinging.", { clip: "EX-025" }),
  G("G-36", "Face Pulls", "Face pulls", "zug_h", ["schultern", "ruecken"], ["kabel"], 1, false, [], 2.5, "kg", "Seil zur Stirn, Hände nach außen drehen.", "Rope to forehead, rotate hands out."),
  // Arme & Schultern isoliert
  G("G-37", "Bizeps-Curls mit Kurzhanteln", "Dumbbell curls", "arm_bi", ["bizeps"], ["kurzhantel"], 1, false, [], 1, "kg", "Ellbogen bleiben am Körper.", "Elbows stay at your sides."),
  G("G-38", "SZ-Curls", "EZ-bar curls", "arm_bi", ["bizeps"], ["langhantel"], 1, false, ["handgelenke_schonen"], 2.5, "kg", "Ohne Schwung, langsam ablassen.", "No swinging, lower slowly."),
  G("G-39", "Trizepsdrücken am Kabel", "Cable triceps pushdown", "arm_tri", ["trizeps"], ["kabel"], 1, false, [], 2.5, "kg", "Oberarme fixiert, unten strecken.", "Upper arms fixed, extend fully."),
  G("G-40", "Trizepsstrecken über Kopf am Kabel", "Overhead cable triceps extension", "arm_tri", ["trizeps"], ["kabel"], 1, false, ["kein_ueberkopf"], 2.5, "kg", "Ellbogen zeigen nach vorn.", "Elbows point forward."),
  G("G-41", "Seitheben mit Kurzhanteln", "Dumbbell lateral raise", "schulter", ["schultern"], ["kurzhantel"], 1, false, ["schulter_schonen"], 1, "kg", "Bis Schulterhöhe, kleine Finger leicht oben.", "To shoulder height, lead with the elbows."),
  G("G-42", "Seitheben am Kabel", "Cable lateral raise", "schulter", ["schultern"], ["kabel"], 1, false, ["schulter_schonen"], 2.5, "kg", "Gleichmäßiger Zug, nicht über Schulterhöhe.", "Even tension, not above shoulder height."),
  G("G-43", "Wadenheben an der Maschine", "Machine calf raise", "wade", ["waden"], ["maschine"], 1, false, [], 5, "kg", "Ganz hoch, unten kurz dehnen.", "All the way up, brief stretch at the bottom."),
  // Rumpf
  G("G-44", "Unterarmstütz", "Plank", "core", ["rumpf"], ["koerper"], 1, false, ["kein_boden"], 0, "sek", "Körper als Linie, Bauch und Gesäß fest.", "Body in a line, brace abs and glutes.", { clip: "EX-054" }),
  G("G-45", "Seitstütz", "Side plank", "core", ["rumpf"], ["koerper"], 1, false, ["kein_boden", "schulter_schonen"], 0, "sek", "Hüfte hoch, Seite nach halber Zeit wechseln.", "Hips high, switch sides halfway."),
  G("G-46", "Pallof Press", "Pallof press", "core", ["rumpf"], ["kabel"], 1, false, [], 2.5, "kg", "Arme strecken, Rumpf gegen die Drehung halten.", "Press out, resist the rotation."),
  G("G-47", "Hängendes Knieheben", "Hanging knee raise", "core", ["rumpf"], ["klimmzug"], 2, false, ["kein_ueberkopf", "schulter_schonen"], 0, "bw", "Becken einrollen, kein Schwung.", "Curl the pelvis, no swinging.", { clip: "EX-098" }),
  G("G-48", "Bauchroller", "Ab wheel rollout", "core", ["rumpf"], ["koerper"], 3, false, ["kein_boden", "nicht_knien", "keine_rumpfbeuge"], 0, "bw", "Nur so weit, wie der Rücken neutral bleibt.", "Only as far as your back stays neutral."),
  G("G-49", "Dead Bug", "Dead bug", "core", ["rumpf"], ["koerper"], 1, false, ["kein_boden"], 0, "bw", "Lendenwirbelsäule bleibt am Boden.", "Lower back stays on the floor."),
  G("G-50", "Kabel-Crunch kniend", "Kneeling cable crunch", "core", ["rumpf"], ["kabel"], 1, false, ["nicht_knien", "keine_rumpfbeuge"], 2.5, "kg", "Rippen zum Becken einrollen.", "Curl ribs toward the pelvis."),
  G("G-51", "Farmers Walk", "Farmers walk", "tragen", ["rumpf", "ruecken"], ["kettlebell"], 1, true, [], 4, "m", "Aufrecht, kurze schnelle Schritte, Schultern tief.", "Tall, short quick steps, shoulders down.", { clip: "EX-097", hyrox: 6 }),
  G("G-52", "Einseitiges Tragen", "Suitcase carry", "tragen", ["rumpf"], ["kettlebell"], 1, false, [], 4, "m", "Nicht zur Seite kippen.", "Don't lean to the side.", { clip: "EX-097" }),
  // Kondition & Hyrox-Stationen
  G("G-53", "Rudergerät", "Rowing machine", "kondition", ["ausdauer", "ruecken"], ["rudergeraet"], 1, true, [], 0, "m", "Beine – Rumpf – Arme, zurück in umgekehrter Folge.", "Legs – body – arms, reverse on the way back.", { hyrox: 5 }),
  G("G-54", "SkiErg", "SkiErg", "kondition", ["ausdauer", "ruecken"], ["skierg"], 1, true, ["kein_ueberkopf"], 0, "m", "Aus der Hüfte einknicken, Arme lang ziehen.", "Hinge from the hips, long arm pull.", { hyrox: 1 }),
  G("G-55", "Air Bike", "Air bike", "kondition", ["ausdauer"], ["airbike"], 1, true, [], 0, "m", "Gleichmäßig treten, Arme mitarbeiten lassen.", "Pedal evenly, use the arms too."),
  G("G-56", "Laufen auf dem Laufband", "Treadmill run", "kondition", ["ausdauer", "quadrizeps"], ["laufband"], 1, true, ["knie_schonen"], 0, "m", "Lockerer Oberkörper, kurze Schritte.", "Relaxed upper body, short strides.", { clip: "EX-002" }),
  G("G-57", "Schlitten schieben", "Sled push", "kondition", ["quadrizeps", "gesaess", "ausdauer"], ["schlitten"], 2, true, ["knie_schonen"], 0, "m", "Tief, Arme gestreckt, kurze kräftige Schritte.", "Low, arms long, short powerful steps.", { hyrox: 2 }),
  G("G-58", "Schlitten ziehen", "Sled pull", "kondition", ["ruecken", "beinbeuger", "ausdauer"], ["schlitten"], 2, true, ["keine_rumpfbeuge"], 0, "m", "Breiter Stand, Hand über Hand mit Hüfteinsatz.", "Wide stance, hand over hand with hip drive.", { hyrox: 3 }),
  G("G-59", "Burpee-Weitsprünge", "Burpee broad jumps", "kondition", ["ausdauer", "quadrizeps"], ["koerper"], 2, true, ["kein_boden", "knie_schonen", "keine_schnellen"], 0, "m", "Brust zum Boden, beidbeinig nach vorn springen.", "Chest to floor, two-footed jump forward.", { hyrox: 4 }),
  G("G-60", "Sandsack-Ausfallschritte", "Sandbag lunges", "kondition", ["quadrizeps", "gesaess", "ausdauer"], ["sandsack"], 2, true, ["knie_schonen", "nicht_knien", "kein_einbeinstand"], 0, "m", "Sandsack auf den Schultern, Knie tippt den Boden.", "Sandbag on shoulders, knee taps the floor.", { hyrox: 7, clip: "EX-052" }),
  G("G-61", "Wall Balls", "Wall balls", "kondition", ["quadrizeps", "schultern", "ausdauer"], ["medizinball"], 2, true, ["knie_schonen", "kein_ueberkopf"], 0, "bw", "Tiefe Kniebeuge, Ball aus den Beinen zum Ziel.", "Deep squat, drive the ball to the target.", { hyrox: 8, clip: "EX-090" }),
  G("G-62", "Box-Step-overs", "Box step-overs", "kondition", ["quadrizeps", "ausdauer"], ["box"], 1, true, ["kein_einbeinstand"], 0, "bw", "Zügig, aber sicher über die Box steigen.", "Brisk but safe over the box.", { clip: "EX-086" }),
  G("G-63", "Burpees", "Burpees", "kondition", ["ausdauer"], ["koerper"], 2, true, ["kein_boden", "keine_schnellen", "handgelenke_schonen"], 0, "bw", "Gleichmäßiger Rhythmus statt Sprint.", "Steady rhythm rather than sprinting."),
  G("G-64", "Kettlebell-Thruster", "Kettlebell thruster", "kondition", ["quadrizeps", "schultern", "ausdauer"], ["kettlebell"], 2, true, ["kein_ueberkopf", "knie_schonen"], 4, "bw", "Kniebeuge und Drücken in einer Bewegung.", "Squat and press in one motion.", { clip: "EX-095" }),
  // ── Erweiterung: mehr Vielfalt ──
  G("G-65", "Sumo-Kreuzheben", "Sumo deadlift", "huefte", ["gesaess", "beinbeuger", "quadrizeps"], ["langhantel"], 2, true, ["keine_rumpfbeuge"], 5, "kg", "Breiter Stand, Knie nach außen, Brust hoch.", "Wide stance, knees out, chest up.", { clip: "EX-096" }),
  G("G-66", "Good Mornings", "Good mornings", "huefte", ["beinbeuger", "ruecken"], ["langhantel"], 2, false, ["keine_rumpfbeuge"], 2.5, "kg", "Leichtes Gewicht, Hüfte nach hinten, Rücken lang.", "Light load, hips back, long spine.", { clip: "EX-031" }),
  G("G-67", "Glute Bridge mit Kurzhantel", "Dumbbell glute bridge", "huefte", ["gesaess"], ["kurzhantel"], 1, false, ["kein_boden"], 2, "kg", "Fersen nah am Gesäß, oben kurz halten.", "Heels close, pause at the top.", { clip: "EX-053" }),
  G("G-68", "Kabel-Pull-Through", "Cable pull-through", "huefte", ["gesaess", "beinbeuger"], ["kabel"], 1, false, [], 2.5, "kg", "Seil zwischen den Beinen, Hüfte explosiv strecken.", "Rope between legs, snap the hips forward.", { clip: "EX-096" }),
  G("G-69", "Einbeiniges Kreuzheben", "Single-leg Romanian deadlift", "huefte", ["beinbeuger", "gesaess"], ["kurzhantel"], 2, false, ["kein_einbeinstand", "keine_rumpfbeuge"], 2, "kg", "Hüfte bleibt gerade, freies Bein lang nach hinten.", "Hips square, free leg long behind you.", { clip: "EX-096" }),
  G("G-70", "Seitlicher Ausfallschritt", "Lateral lunge", "ausfall", ["quadrizeps", "gesaess"], ["kurzhantel"], 1, true, ["knie_schonen"], 2, "kg", "Weit zur Seite, Gesäß nach hinten, anderes Bein lang.", "Step wide, sit back, other leg straight.", { clip: "EX-008" }),
  G("G-71", "Kettlebell-Frontkniebeuge", "Double kettlebell front squat", "knie", ["quadrizeps", "rumpf"], ["kettlebell"], 2, true, ["knie_schonen"], 4, "kg", "Kettlebells in Racked-Position, aufrecht bleiben.", "Bells in the rack position, stay upright.", { clip: "EX-095" }),
  G("G-72", "Box-Kniebeuge", "Box squat", "knie", ["quadrizeps", "gesaess"], ["langhantel", "box"], 1, true, ["knie_schonen"], 5, "kg", "Kurz auf die Box setzen, Spannung halten, hochdrücken.", "Touch the box, stay tight, drive up.", { clip: "EX-004" }),
  G("G-73", "Schrägbankdrücken mit Langhantel", "Incline barbell bench press", "druck_h", ["brust", "schultern", "trizeps"], ["langhantel", "bank"], 2, true, ["schulter_schonen"], 2.5, "kg", "Bank 30°, Stange zur oberen Brust.", "Bench at 30°, bar to upper chest.", { clip: "EX-048" }),
  G("G-74", "Enges Bankdrücken", "Close-grip bench press", "druck_h", ["trizeps", "brust"], ["langhantel", "bank"], 2, true, ["handgelenke_schonen"], 2.5, "kg", "Hände schulterbreit, Ellbogen nah am Körper.", "Hands shoulder width, elbows tucked.", { clip: "EX-048" }),
  G("G-75", "Butterfly an der Maschine", "Machine fly", "druck_h", ["brust"], ["maschine"], 1, false, ["schulter_schonen"], 2.5, "kg", "Arme leicht gebeugt, vorne kurz zusammendrücken.", "Soft elbows, squeeze in front.", { clip: "EX-048" }),
  G("G-76", "Liegestütze am Schlingentrainer", "Suspension push-ups", "druck_h", ["brust", "trizeps", "rumpf"], ["schlinge"], 2, true, ["handgelenke_schonen"], 0, "bw", "Körper als Brett, je steiler, desto leichter.", "Plank body; the more upright, the easier.", { clip: "EX-023" }),
  G("G-77", "Arnold Press", "Arnold press", "druck_v", ["schultern", "trizeps"], ["kurzhantel", "bank"], 2, true, ["kein_ueberkopf", "schulter_schonen"], 2, "kg", "Handflächen zu dir starten, beim Drücken nach vorn drehen.", "Start palms in, rotate out as you press.", { clip: "EX-049" }),
  G("G-78", "Push Press", "Push press", "druck_v", ["schultern", "trizeps", "quadrizeps"], ["langhantel"], 3, true, ["kein_ueberkopf", "knie_schonen"], 2.5, "kg", "Kurzer Kniedip, explosiv aus den Beinen nach oben.", "Short dip, drive explosively overhead.", { clip: "EX-049" }),
  G("G-79", "Klimmzüge im Untergriff", "Chin-ups", "zug_v", ["ruecken", "bizeps"], ["klimmzug"], 2, true, ["kein_ueberkopf", "schulter_schonen"], 2.5, "bw", "Handflächen zu dir, Kinn über die Stange.", "Palms facing you, chin over the bar.", { clip: "EX-099" }),
  G("G-80", "Latziehen mit engem Neutralgriff", "Close neutral-grip pulldown", "zug_v", ["ruecken", "bizeps"], ["kabel"], 1, true, ["kein_ueberkopf"], 2.5, "kg", "Griff zur Brust, Schulterblätter nach unten.", "Handle to chest, shoulder blades down.", { clip: "EX-099" }),
  G("G-81", "Pullover am Kabel", "Cable straight-arm pulldown", "zug_v", ["ruecken"], ["kabel"], 1, false, ["kein_ueberkopf"], 2.5, "kg", "Arme fast gestreckt, Stange in einem Bogen zu den Oberschenkeln.", "Arms nearly straight, sweep the bar to your thighs.", { clip: "GX-01" }),
  G("G-82", "T-Bar-Rudern", "T-bar row", "zug_h", ["ruecken", "bizeps"], ["langhantel"], 2, true, ["keine_rumpfbeuge"], 2.5, "kg", "Brust raus, Griff zum Bauch ziehen.", "Chest proud, pull to the belly.", { clip: "GX-02" }),
  G("G-83", "Rudern am Schlingentrainer", "Suspension row", "zug_h", ["ruecken", "bizeps"], ["schlinge"], 1, true, [], 0, "bw", "Körper gerade, Brust zu den Griffen.", "Body straight, chest to the handles.", { clip: "EX-025" }),
  G("G-84", "Reverse Butterfly", "Reverse fly", "zug_h", ["schultern", "ruecken"], ["maschine"], 1, false, [], 2.5, "kg", "Arme weit nach hinten, Schulterblätter zusammen.", "Arms wide and back, squeeze the shoulder blades.", { clip: "EX-013" }),
  G("G-85", "Kurzhantelrudern vorgebeugt", "Bent-over dumbbell row", "zug_h", ["ruecken", "bizeps"], ["kurzhantel"], 1, true, ["keine_rumpfbeuge"], 2, "kg", "Oberkörper vorgeneigt, Ellbogen nach hinten oben.", "Hinged torso, elbows back and up.", { clip: "GX-02" }),
  G("G-86", "Hammer-Curls", "Hammer curls", "arm_bi", ["bizeps"], ["kurzhantel"], 1, false, [], 1, "kg", "Daumen zeigen nach oben, ohne Schwung.", "Thumbs up, no swinging.", { clip: "EX-050" }),
  G("G-87", "Bizeps-Curls am Kabel", "Cable curls", "arm_bi", ["bizeps"], ["kabel"], 1, false, [], 2.5, "kg", "Konstanter Zug, oben kurz halten.", "Constant tension, pause at the top.", { clip: "EX-050" }),
  G("G-88", "French Press mit SZ-Stange", "EZ-bar skull crushers", "arm_tri", ["trizeps"], ["langhantel", "bank"], 2, false, ["handgelenke_schonen"], 2.5, "kg", "Oberarme senkrecht, Stange zur Stirn senken.", "Upper arms vertical, lower bar to the forehead.", { clip: "GX-01" }),
  G("G-89", "Trizeps-Kickbacks", "Triceps kickbacks", "arm_tri", ["trizeps"], ["kurzhantel", "bank"], 1, false, [], 1, "kg", "Oberarm parallel zum Boden, Unterarm strecken.", "Upper arm parallel to the floor, extend the forearm.", { clip: "GX-01" }),
  G("G-90", "Frontheben mit Kurzhanteln", "Dumbbell front raise", "schulter", ["schultern"], ["kurzhantel"], 1, false, ["schulter_schonen"], 1, "kg", "Bis Schulterhöhe, kontrolliert ablassen.", "To shoulder height, lower under control.", { clip: "EX-046" }),
  G("G-91", "Schulterheben mit Kurzhanteln", "Dumbbell shrugs", "schulter", ["schultern", "ruecken"], ["kurzhantel"], 1, false, ["nacken_sanft"], 2, "kg", "Schultern gerade nach oben, nicht kreisen.", "Shoulders straight up, no rolling.", { clip: "EX-027" }),
  G("G-92", "Wadenheben mit Kurzhanteln", "Dumbbell calf raise", "wade", ["waden"], ["kurzhantel"], 1, false, [], 2, "kg", "Auf eine Stufe, unten dehnen, oben halten.", "On a step, stretch low, pause high.", { clip: "EX-003" }),
  G("G-93", "Wadenheben sitzend", "Seated calf raise", "wade", ["waden"], ["maschine"], 1, false, [], 5, "kg", "Langsam, volle Bewegung.", "Slow, full range.", { clip: "EX-003" }),
  G("G-94", "Russian Twist mit Medizinball", "Medicine ball Russian twist", "core", ["rumpf"], ["medizinball"], 2, false, ["kein_boden", "keine_rumpfbeuge"], 0, "bw", "Oberkörper zurückgelehnt, Ball von Seite zu Seite.", "Lean back, ball side to side.", { clip: "EX-065" }),
  G("G-95", "Hollow Hold", "Hollow hold", "core", ["rumpf"], ["koerper"], 2, false, ["kein_boden"], 0, "sek", "Lendenwirbelsäule am Boden, Arme und Beine lang.", "Lower back down, arms and legs long.", { clip: "EX-059" }),
  G("G-96", "Bird Dog", "Bird dog", "core", ["rumpf", "ruecken"], ["koerper"], 1, false, ["kein_boden", "nicht_knien"], 0, "bw", "Arm und Gegenbein lang, Becken bleibt ruhig.", "Opposite arm and leg long, pelvis still.", { clip: "EX-053" }),
  G("G-97", "Holzhacker am Kabel", "Cable woodchop", "core", ["rumpf"], ["kabel"], 1, false, ["keine_rumpfbeuge"], 2.5, "kg", "Aus Hüfte und Rumpf drehen, Arme lang.", "Rotate from hips and trunk, long arms.", { clip: "EX-065" }),
  G("G-98", "Bärengang", "Bear crawl", "core", ["rumpf", "schultern"], ["koerper"], 2, false, ["kein_boden", "handgelenke_schonen"], 0, "m", "Knie knapp über dem Boden, Rücken flach.", "Knees just off the floor, flat back.", { clip: "EX-087" }),
  G("G-99", "Hängendes Beinheben", "Hanging leg raise", "core", ["rumpf"], ["klimmzug"], 3, false, ["kein_ueberkopf", "schulter_schonen"], 0, "bw", "Gestreckte Beine kontrolliert hoch, kein Schwung.", "Straight legs up under control, no swing.", { clip: "EX-098" }),
  // Sixpack-Programm (Bauchmuskeln: Beugen, Hüftbeugen, Anti-Rotation, Seite)
  G("G-116", "Reverse Crunch", "Reverse crunch", "core", ["rumpf"], ["koerper"], 1, false, ["kein_boden"], 0, "bw", "Becken einrollen, Knie zur Brust – nicht mit Schwung.", "Curl the pelvis, knees to chest – no momentum.", { clip: "EX-059" }),
  G("G-117", "Crunch", "Crunch", "core", ["rumpf"], ["koerper"], 1, false, ["kein_boden", "keine_rumpfbeuge"], 0, "bw", "Rippen zum Becken, Lendenwirbelsäule bleibt am Boden. Mit Scheibe auf der Brust schwerer.", "Ribs to pelvis, lower back stays down. Hold a plate on the chest to load it.", { clip: "EX-059" }),
  G("G-118", "Stütz mit Schulter-Tippen", "Plank shoulder taps", "core", ["rumpf", "schultern"], ["koerper"], 2, false, ["kein_boden", "handgelenke_schonen"], 0, "bw", "Füße breit, Hüfte bleibt ruhig und waagerecht.", "Wide feet, hips stay still and level.", { clip: "EX-054" }),
  G("G-119", "Bauchmaschine", "Ab crunch machine", "core", ["rumpf"], ["maschine"], 1, false, ["keine_rumpfbeuge"], 2.5, "kg", "Rippen zum Becken einrollen, nicht mit den Armen ziehen.", "Curl ribs to pelvis, don't pull with the arms.", { clip: "EX-059" }),
  G("G-120", "Knieheben am Dip-Barren", "Captain's chair knee raise", "core", ["rumpf"], ["dip"], 1, false, ["schulter_schonen"], 0, "bw", "Rücken am Polster, Becken einrollen, langsam ablassen.", "Back on the pad, curl the pelvis, lower slowly.", { clip: "EX-098" }),
  G("G-121", "Seitstütz mit Hüftheben", "Side plank hip dips", "core", ["rumpf"], ["koerper"], 2, false, ["kein_boden", "schulter_schonen"], 0, "bw", "Hüfte kontrolliert senken und hoch über die Linie heben, Seiten wechseln.", "Lower the hip under control, lift above the line, switch sides."),
  G("G-122", "Toes to Bar", "Toes to bar", "core", ["rumpf", "ruecken"], ["klimmzug"], 3, false, ["kein_ueberkopf", "schulter_schonen"], 0, "bw", "Lat anspannen, Füße zur Stange, kontrolliert zurück.", "Engage the lats, toes to the bar, control the descent.", { clip: "EX-098" }),
  G("G-123", "Landmine-Rotation", "Landmine rotation", "core", ["rumpf", "schultern"], ["langhantel"], 2, false, ["keine_rumpfbeuge"], 2.5, "kg", "Arme lang, Drehung aus der Hüfte, Rumpf bremst ab.", "Long arms, rotate from the hips, the trunk brakes.", { clip: "EX-065" }),
  // Mobility & Dehnen (dynamisch vor dem Training, statisch danach oder an eigenen Tagen)
  G("G-124", "Weltbeste Dehnung", "World's greatest stretch", "mobil", ["gesaess", "beinbeuger", "ruecken"], ["koerper"], 1, false, ["kein_boden"], 0, "sek", "Tiefer Ausfallschritt, Ellbogen zum Fuß, dann Arm zur Decke aufdrehen.", "Deep lunge, elbow to instep, then rotate the arm to the ceiling.", { clip: "EX-029" }),
  G("G-125", "Beinpendel", "Leg swings", "mobil", ["beinbeuger", "gesaess"], ["koerper"], 1, false, [], 0, "sek", "Am Rack festhalten, Bein locker vor und zurück schwingen, Oberkörper ruhig.", "Hold the rack, swing the leg front to back, torso still.", { clip: "EX-035" }),
  G("G-126", "Katze-Kuh", "Cat-cow", "mobil", ["ruecken", "rumpf"], ["koerper"], 1, false, ["kein_boden", "nicht_knien"], 0, "sek", "Im Vierfüßlerstand Wirbel für Wirbel rund und hohl, mit dem Atem.", "On all fours, round and arch vertebra by vertebra, with the breath.", { clip: "EX-043" }),
  G("G-127", "Offenes Buch", "Open book", "mobil", ["ruecken", "brust"], ["koerper"], 1, false, ["kein_boden"], 0, "sek", "Knie bleiben gestapelt, oberen Arm weit aufdrehen, Blick folgt.", "Knees stay stacked, sweep the top arm open, eyes follow.", { clip: "EX-016" }),
  G("G-128", "Wandengel", "Wall slides", "mobil", ["schultern", "ruecken"], ["koerper"], 1, false, ["kein_ueberkopf", "schulter_schonen"], 0, "sek", "Rücken und Arme an der Wand, langsam hoch und runter gleiten.", "Back and arms on the wall, slide slowly up and down.", { clip: "EX-016" }),
  G("G-129", "Tiefe Hocke mit Rotation", "Deep squat with rotation", "mobil", ["gesaess", "quadrizeps"], ["koerper"], 1, false, ["knie_schonen"], 0, "sek", "Fersen unten, Brust hoch, abwechselnd einen Arm zur Decke drehen.", "Heels down, chest up, rotate one arm to the ceiling, alternate.", { clip: "EX-004" }),
  G("G-130", "Inchworm", "Inchworm", "mobil", ["beinbeuger", "schultern"], ["koerper"], 2, false, ["kein_boden", "keine_rumpfbeuge", "handgelenke_schonen"], 0, "sek", "Hände nach vorn in den Stütz laufen, Füße kleine Schritte zurück.", "Walk the hands out to a plank, walk the feet in with small steps.", { clip: "EX-031" }),
  G("G-131", "Knie zur Wand", "Knee-to-wall ankle mobilisation", "mobil", ["waden"], ["koerper"], 1, false, ["nicht_knien"], 0, "sek", "Ferse bleibt am Boden, Knie über die Zehen zur Wand schieben.", "Heel stays down, drive the knee over the toes to the wall.", { clip: "EX-069" }),
  G("G-132", "Hüftbeuger-Dehnung kniend", "Half-kneeling hip flexor stretch", "mobil", ["quadrizeps", "gesaess"], ["koerper"], 1, false, ["nicht_knien"], 0, "sek", "Gesäß anspannen, Becken einrollen, Hüfte sanft nach vorn.", "Squeeze the glute, tuck the pelvis, shift the hips gently forward.", { clip: "EX-029" }),
  G("G-133", "Taubenhaltung", "Pigeon stretch", "mobil", ["gesaess"], ["koerper"], 2, false, ["kein_boden", "knie_schonen"], 0, "sek", "Hüfte gerade, Oberkörper über das vordere Bein sinken lassen.", "Square hips, let the torso sink over the front leg.", { clip: "EX-034" }),
  G("G-134", "Beinrückseite mit Band", "Supine hamstring stretch with strap", "mobil", ["beinbeuger"], ["koerper"], 1, false, ["kein_boden"], 0, "sek", "Bein gestreckt nach oben ziehen, bis es deutlich zieht – nicht schmerzt.", "Pull the straight leg up until you feel a clear stretch – not pain.", { clip: "EX-032" }),
  G("G-135", "Brustdehnung am Rack", "Chest stretch at the rack", "mobil", ["brust", "schultern"], ["koerper"], 1, false, ["schulter_schonen"], 0, "sek", "Unterarm an die Stütze, Oberkörper sanft wegdrehen.", "Forearm on the upright, turn the torso gently away.", { clip: "EX-015" }),
  G("G-136", "Lat-Dehnung an der Bank", "Kneeling bench lat stretch", "mobil", ["ruecken"], ["bank"], 1, false, ["nicht_knien", "kein_ueberkopf"], 0, "sek", "Ellbogen auf die Bank, Hüfte zu den Fersen, Brust sinkt.", "Elbows on the bench, hips to heels, chest sinks.", { clip: "EX-072" }),
  G("G-137", "Kindhaltung", "Child's pose", "mobil", ["ruecken"], ["koerper"], 1, false, ["nicht_knien", "knie_schonen"], 0, "sek", "Gesäß zu den Fersen, Arme lang, ruhig in den Rücken atmen.", "Hips to heels, arms long, breathe into the back.", { clip: "EX-043" }),
  G("G-138", "Quadrizeps-Dehnung im Stand", "Standing quad stretch", "mobil", ["quadrizeps"], ["koerper"], 1, false, ["kein_einbeinstand", "knie_schonen"], 0, "sek", "Knie zusammen, Becken einrollen, Ferse zum Gesäß.", "Knees together, tuck the pelvis, heel to glute.", { clip: "EX-033" }),
  G("G-139", "Wadendehnung an der Wand", "Wall calf stretch", "mobil", ["waden"], ["koerper"], 1, false, [], 0, "sek", "Hinteres Bein gestreckt, Ferse fest am Boden.", "Back leg straight, heel firmly down.", { clip: "EX-069" }),
  G("G-140", "90/90-Hüftwechsel", "90/90 hip switch", "mobil", ["gesaess"], ["koerper"], 1, false, ["kein_boden", "knie_schonen"], 0, "sek", "Aufrecht sitzen, beide Knie langsam zur anderen Seite drehen.", "Sit tall, rotate both knees slowly to the other side.", { clip: "EX-035" }),
  // Hyrox-Vorbereitung & Kondition
  G("G-100", "Sandsack-Cleans", "Sandbag cleans", "kondition", ["gesaess", "ruecken", "ausdauer"], ["sandsack"], 2, true, ["keine_rumpfbeuge"], 0, "bw", "Hüfte explosiv strecken, Sandsack auf die Brust ziehen.", "Drive the hips, pull the bag to your chest.", { clip: "EX-096" }),
  G("G-101", "Sandsack in Bärenumarmung tragen", "Sandbag bear-hug carry", "tragen", ["rumpf", "ruecken", "ausdauer"], ["sandsack"], 1, true, [], 0, "m", "Sandsack fest vor der Brust, aufrecht gehen.", "Hug the bag tight, walk tall.", { clip: "EX-097" }),
  G("G-102", "Farmers Walk mit Kurzhanteln", "Dumbbell farmers walk", "tragen", ["rumpf", "ruecken"], ["kurzhantel"], 1, true, [], 2, "m", "Schwere Hanteln, kurze schnelle Schritte.", "Heavy dumbbells, short quick steps.", { clip: "EX-097" }),
  G("G-103", "Wall-Ball-Kniebeuge zum Ziel", "Wall ball squat to target", "kondition", ["quadrizeps", "schultern", "ausdauer"], ["medizinball"], 1, true, ["knie_schonen", "kein_ueberkopf"], 0, "bw", "Leichter Ball, Tempo gleichmäßig halten – Hyrox-Rhythmus.", "Light ball, steady pace – Hyrox rhythm.", { clip: "EX-090" }),
  G("G-104", "Medizinball-Slams", "Medicine ball slams", "kondition", ["rumpf", "schultern", "ausdauer"], ["medizinball"], 1, true, ["keine_rumpfbeuge", "keine_schnellen"], 0, "bw", "Ball über Kopf, mit ganzem Körper auf den Boden.", "Ball overhead, slam with the whole body.", { clip: "GX-05" }),
  G("G-105", "Seilspringen", "Jump rope", "kondition", ["waden", "ausdauer"], ["springseil"], 1, true, ["knie_schonen", "keine_schnellen"], 0, "sek", "Kleine Sprünge auf dem Vorfuß, Handgelenke drehen.", "Small hops on the balls of the feet, turn from the wrists.", { clip: "EX-037" }),
  G("G-106", "Battle Ropes", "Battle ropes", "kondition", ["schultern", "rumpf", "ausdauer"], ["battlerope"], 1, true, ["schulter_schonen"], 0, "sek", "Halbe Kniebeuge, Wellen aus den Schultern.", "Half squat, make waves from the shoulders.", { clip: "EX-089" }),
  G("G-107", "Hampelmänner", "Jumping jacks", "kondition", ["ausdauer"], ["koerper"], 1, true, ["knie_schonen", "keine_schnellen"], 0, "sek", "Locker springen, Arme über Kopf.", "Light jumps, arms overhead.", { clip: "EX-088" }),
  G("G-108", "Box Jumps", "Box jumps", "kondition", ["quadrizeps", "gesaess", "ausdauer"], ["box"], 3, true, ["knie_schonen", "keine_schnellen"], 0, "bw", "Weich landen, aufrichten, hinunter steigen.", "Land softly, stand tall, step down.", { clip: "EX-090" }),
  G("G-109", "Kurzhantel-Thruster", "Dumbbell thrusters", "kondition", ["quadrizeps", "schultern", "ausdauer"], ["kurzhantel"], 2, true, ["kein_ueberkopf", "knie_schonen"], 2, "kg", "Aus der Kniebeuge direkt über Kopf drücken.", "From the squat straight into the press.", { clip: "EX-095" }),
  G("G-110", "Ruder-Sprints", "Rowing sprints", "kondition", ["ausdauer", "ruecken"], ["rudergeraet"], 1, true, [], 0, "m", "Kraftvoller Beinstoß, hohe Schlagzahl nur kurz.", "Powerful leg drive, high rate only briefly.", { clip: "GX-02", hyrox: 5 }),
  G("G-111", "Laufband schieben (Motor aus)", "Treadmill sled push (motor off)", "kondition", ["quadrizeps", "gesaess", "ausdauer"], ["laufband"], 2, true, ["knie_schonen"], 0, "sek", "Hände am Griff, tief gegen das Band drücken – Schlitten-Ersatz.", "Hands on the rails, drive the belt low – sled substitute.", { clip: "GX-06" }),
  G("G-112", "Rudern am Kabel stehend, tief", "Standing low cable row", "zug_h", ["ruecken", "beinbeuger"], ["kabel"], 1, true, [], 2.5, "kg", "Breiter Stand, aus Hüfte und Rücken ziehen – Schlittenzug-Ersatz.", "Wide stance, pull with hips and back – sled pull substitute.", { clip: "EX-025" }),
  G("G-113", "Burpees zur Weite", "Burpee to broad jump (stationary)", "kondition", ["ausdauer", "quadrizeps"], ["koerper"], 2, true, ["kein_boden", "knie_schonen", "keine_schnellen"], 0, "bw", "Brust zum Boden, dann kurzer Sprung nach vorn.", "Chest to floor, then a short jump forward.", { clip: "EX-090" }),
  G("G-114", "Ausfallschritte mit Sandsack am Platz", "Stationary sandbag lunges", "ausfall", ["quadrizeps", "gesaess"], ["sandsack"], 1, true, ["knie_schonen", "kein_einbeinstand"], 0, "bw", "Sandsack auf den Schultern, Knie tippt fast den Boden.", "Bag on shoulders, knee nearly taps the floor.", { clip: "EX-052" }),
  G("G-115", "SkiErg-Intervalle", "SkiErg intervals", "kondition", ["ausdauer", "ruecken", "rumpf"], ["skierg"], 1, true, ["kein_ueberkopf"], 0, "m", "Kraftvoll durchziehen, Rhythmus halten.", "Pull powerfully, keep the rhythm.", { clip: "GX-05", hyrox: 1 }),
  // ── Erweiterung 2: Matte & Sixpack, Progressionsstufen, Ersatz bei belegten Geräten, Cardio-Alternativen ──
  // Jede Übung schließt eine Lücke (anderes Gerät, andere Stufe oder andere Funktion) – keine Doppelungen.
  G("G-141", "Fahrrad-Crunch", "Bicycle crunch", "core", ["rumpf"], ["koerper"], 1, false, ["kein_boden", "keine_rumpfbeuge"], 0, "bw", "Ellbogen zum Gegenknie, anderes Bein lang – langsam statt schnell.", "Elbow to opposite knee, other leg long – slow, not fast."),
  G("G-142", "Beinsenken", "Leg lowers", "core", ["rumpf"], ["koerper"], 2, false, ["kein_boden"], 0, "bw", "Lendenwirbelsäule bleibt am Boden – nur so tief, wie das klappt.", "Lower back stays down – only as low as you can keep it there."),
  G("G-143", "V-Ups", "V-ups", "core", ["rumpf"], ["koerper"], 3, false, ["kein_boden", "keine_rumpfbeuge"], 0, "bw", "Arme und Beine gleichzeitig hoch, oben ein V, kontrolliert ab.", "Arms and legs up together, a V at the top, lower under control."),
  G("G-144", "Crunch mit Gewicht", "Weighted crunch", "core", ["rumpf"], ["kurzhantel"], 2, false, ["kein_boden", "keine_rumpfbeuge"], 1, "kg", "Hantel oder Scheibe an der Brust, Rippen zum Becken, oben kurz halten.", "Dumbbell or plate on the chest, ribs to pelvis, pause at the top."),
  G("G-145", "Sit-up mit Wall Ball", "Wall ball sit-up", "core", ["rumpf"], ["medizinball"], 2, false, ["kein_boden", "keine_rumpfbeuge"], 0, "bw", "Ball über Kopf, Wirbel für Wirbel hoch und langsam zurück – auch mit Core-Bag.", "Ball overhead, roll up vertebra by vertebra, lower slowly – works with a core bag too."),
  G("G-146", "Seitbeuge mit Kurzhantel", "Dumbbell side bend", "core", ["rumpf"], ["kurzhantel"], 1, false, ["keine_rumpfbeuge"], 2, "kg", "Nur zur Seite neigen, nicht nach vorn – Seiten wechseln.", "Bend only sideways, not forward – switch sides."),
  G("G-147", "Fersen-Tippen", "Heel taps", "core", ["rumpf"], ["koerper"], 1, false, ["kein_boden"], 0, "bw", "Schultern leicht abheben, abwechselnd seitlich zur Ferse tippen.", "Shoulders slightly lifted, tap each heel alternately."),
  G("G-148", "Stütz mit Hantel-Durchziehen", "Plank pull-through", "core", ["rumpf", "schultern"], ["kurzhantel"], 2, false, ["kein_boden", "handgelenke_schonen"], 0, "bw", "Füße breit, Hüfte bleibt ruhig, Hantel unter dem Körper durchziehen.", "Wide feet, hips stay still, drag the dumbbell under your body."),
  G("G-149", "Hollow Rocks", "Hollow rocks", "core", ["rumpf"], ["koerper"], 3, false, ["kein_boden"], 0, "bw", "Hollow-Position halten und als Ganzes vor und zurück schaukeln.", "Hold the hollow shape and rock as one piece."),
  G("G-150", "Mountain Climbers", "Mountain climbers", "kondition", ["ausdauer", "rumpf"], ["koerper"], 1, true, ["kein_boden", "handgelenke_schonen", "keine_schnellen"], 0, "sek", "Schultern über den Händen, Knie zügig im Wechsel zur Brust.", "Shoulders over hands, drive the knees to the chest in turn."),
  G("G-151", "Seitstütz mit Rotation", "Side plank with rotation", "core", ["rumpf", "schultern"], ["koerper"], 2, false, ["kein_boden", "schulter_schonen"], 0, "bw", "Hüfte hoch, oberen Arm unter dem Körper durchfädeln und wieder öffnen.", "Hips high, thread the top arm under your body and open up again."),
  G("G-152", "Turkish Get-up", "Turkish get-up", "core", ["rumpf", "schultern", "gesaess"], ["kettlebell"], 3, true, ["kein_ueberkopf", "schulter_schonen", "kein_boden"], 4, "kg", "Blick zur Kettlebell, Arm bleibt senkrecht – langsam Schritt für Schritt.", "Eyes on the bell, arm stays vertical – slow, step by step."),
  G("G-153", "Kniebeuge an der Multipresse", "Smith machine squat", "knie", ["quadrizeps", "gesaess"], ["maschine"], 1, true, ["knie_schonen"], 5, "kg", "Füße leicht vor der Stange, kontrolliert tief.", "Feet slightly in front of the bar, controlled depth."),
  G("G-154", "Nordic Hamstring Curl", "Nordic hamstring curl", "huefte", ["beinbeuger"], ["koerper"], 3, false, ["nicht_knien", "knie_schonen"], 0, "bw", "Fersen fixiert, Körper gerade, so langsam wie möglich nach vorn sinken.", "Heels anchored, body straight, lower as slowly as you can."),
  G("G-155", "Kreuzheben mit Kettlebell", "Kettlebell deadlift", "huefte", ["gesaess", "beinbeuger"], ["kettlebell"], 1, true, ["keine_rumpfbeuge"], 4, "kg", "Kettlebell zwischen den Füßen, Hüfte nach hinten, Rücken lang.", "Bell between the feet, hips back, long spine."),
  G("G-156", "Hip Thrust an der Maschine", "Machine hip thrust", "huefte", ["gesaess", "beinbeuger"], ["maschine"], 1, true, [], 5, "kg", "Kinn zur Brust, oben Gesäß fest – schnell eingestellt, ideal wenn die Bank belegt ist.", "Chin tucked, squeeze at the top – quick to set up when benches are busy."),
  G("G-157", "Abduktoren-Maschine", "Hip abduction machine", "huefte", ["gesaess"], ["maschine"], 1, false, [], 2.5, "kg", "Oberkörper leicht nach vorn, Knie kontrolliert nach außen.", "Lean slightly forward, push the knees out under control."),
  G("G-158", "Split Squat mit Kurzhanteln", "Dumbbell split squat", "ausfall", ["quadrizeps", "gesaess"], ["kurzhantel"], 1, true, ["knie_schonen", "kein_einbeinstand"], 2, "kg", "Fester Ausfallschritt-Stand, hinteres Knie Richtung Boden – Vorstufe zur Bulgarischen.", "Fixed split stance, rear knee toward the floor – the step before Bulgarians."),
  G("G-159", "Liegestütze an der Bank", "Incline push-ups", "druck_h", ["brust", "trizeps"], ["bank"], 1, true, ["handgelenke_schonen"], 0, "bw", "Hände auf der Bank, Körper als Brett – Vorstufe zum Liegestütz.", "Hands on the bench, plank body – the step before floor push-ups."),
  G("G-160", "Fliegende mit Kurzhanteln", "Dumbbell fly", "druck_h", ["brust"], ["kurzhantel", "bank"], 1, false, ["schulter_schonen"], 1, "kg", "Arme leicht gebeugt, weit öffnen bis zur Dehnung, vorne zusammenführen.", "Soft elbows, open wide to a stretch, bring together over the chest."),
  G("G-161", "Pike-Liegestütze", "Pike push-ups", "druck_v", ["schultern", "trizeps"], ["koerper"], 2, true, ["kein_boden", "handgelenke_schonen", "kein_ueberkopf"], 0, "bw", "Hüfte hoch, Kopf zwischen die Hände senken – Überkopfdrücken ohne Gerät.", "Hips high, lower the head between the hands – overhead pressing without kit."),
  G("G-162", "Kettlebell-Drücken einarmig", "Single-arm kettlebell press", "druck_v", ["schultern", "trizeps", "rumpf"], ["kettlebell"], 2, true, ["kein_ueberkopf", "schulter_schonen"], 4, "kg", "Gesäß und Bauch fest, Kettlebell senkrecht über die Schulter drücken.", "Brace glutes and abs, press the bell straight over the shoulder."),
  G("G-163", "Negativ-Klimmzüge", "Negative pull-ups", "zug_v", ["ruecken", "bizeps"], ["klimmzug"], 2, true, ["kein_ueberkopf", "schulter_schonen"], 0, "bw", "Von der Box oben einsteigen, 3–5 s langsam ablassen – Weg zum ersten Klimmzug.", "Start at the top from a box, lower over 3–5 s – the path to your first pull-up."),
  G("G-164", "Rudern im Rack (Inverted Row)", "Inverted row", "zug_h", ["ruecken", "bizeps"], ["langhantel"], 1, true, [], 0, "bw", "Körper gerade, Brust zur Stange – je flacher, desto schwerer.", "Body straight, chest to the bar – the flatter, the harder."),
  G("G-165", "Renegade Row", "Renegade row", "zug_h", ["ruecken", "rumpf"], ["kurzhantel"], 2, true, ["kein_boden", "handgelenke_schonen"], 2, "kg", "Stütz auf zwei Hanteln, Füße breit, Hüfte bleibt waagerecht beim Rudern.", "Plank on two dumbbells, wide feet, hips stay level as you row."),
  G("G-166", "Schrägbank-Curls", "Incline dumbbell curls", "arm_bi", ["bizeps"], ["kurzhantel", "bank"], 1, false, [], 1, "kg", "Arme hängen hinter dem Körper – trainiert den Bizeps in der Dehnung.", "Arms hang behind you – trains the biceps in the stretch."),
  G("G-167", "Scott-Curls an der Maschine", "Machine preacher curls", "arm_bi", ["bizeps"], ["maschine"], 1, false, [], 2.5, "kg", "Oberarme am Polster, unten fast strecken, oben kurz halten.", "Upper arms on the pad, almost straight at the bottom, pause at the top."),
  G("G-168", "Trizepsstrecken über Kopf mit Kurzhantel", "Overhead dumbbell triceps extension", "arm_tri", ["trizeps"], ["kurzhantel", "bank"], 1, false, ["kein_ueberkopf"], 1, "kg", "Ellbogen zeigen nach oben, Hantel tief hinter den Kopf.", "Elbows point up, lower the dumbbell deep behind the head."),
  G("G-169", "Dips an der Bank", "Bench dips", "arm_tri", ["trizeps", "brust"], ["bank"], 1, false, ["schulter_schonen", "handgelenke_schonen"], 0, "bw", "Schultern tief, nur bis etwa 90° im Ellbogen.", "Shoulders down, only to about 90° at the elbow."),
  G("G-170", "Außenrotation am Kabel", "Cable external rotation", "schulter", ["schultern"], ["kabel"], 1, false, [], 1.25, "kg", "Ellbogen bleibt am Körper, Unterarm nach außen drehen – Schulterschutz.", "Elbow stays at your side, rotate the forearm out – shoulder health."),
  G("G-171", "Vorgebeugtes Seitheben", "Bent-over reverse fly", "schulter", ["schultern", "ruecken"], ["kurzhantel"], 1, false, ["keine_rumpfbeuge"], 1, "kg", "Oberkörper vorgeneigt, Arme weit zur Seite, Schulterblätter zusammen.", "Hinged torso, arms out wide, squeeze the shoulder blades."),
  G("G-172", "Wadenheben einbeinig", "Single-leg calf raise", "wade", ["waden"], ["koerper"], 1, false, ["kein_einbeinstand"], 0, "bw", "Auf einer Scheibe oder Stufe, ganz hoch und unten dehnen.", "On a plate or step, all the way up, stretch at the bottom."),
  G("G-173", "BikeErg", "BikeErg", "kondition", ["ausdauer", "quadrizeps"], ["bike"], 1, true, [], 0, "m", "Gleichmäßig treten, Oberkörper ruhig – Zielwerte pro 1000 m.", "Pedal evenly, quiet upper body – targets per 1000 m."),
  G("G-174", "Crosstrainer", "Elliptical", "kondition", ["ausdauer"], ["crosstrainer"], 1, true, [], 0, "sek", "Aufrecht, Arme schieben und ziehen mit – gelenkschonend.", "Tall posture, push and pull with the arms – easy on the joints."),
  G("G-175", "Treppensteiger", "Stair climber", "kondition", ["ausdauer", "gesaess"], ["stepper"], 1, true, [], 0, "sek", "Ganzer Fuß auf die Stufe, nur leicht festhalten.", "Whole foot on the step, hold on only lightly."),
  G("G-176", "Kobra", "Cobra stretch", "mobil", ["rumpf", "ruecken"], ["koerper"], 1, false, ["kein_boden"], 0, "sek", "Becken bleibt am Boden, Brust sanft heben – dehnt den Bauch nach dem Training.", "Hips stay down, lift the chest gently – stretches the abs after training."),
  G("G-177", "Froschhaltung", "Frog stretch", "mobil", ["gesaess", "beinbeuger"], ["koerper"], 1, false, ["kein_boden", "nicht_knien", "knie_schonen"], 0, "sek", "Knie weit auseinander, Hüfte langsam nach hinten – innere Oberschenkel.", "Knees wide, sink the hips back slowly – inner thighs."),
  G("G-178", "Schulter-Durchschwünge mit Stab", "Shoulder pass-throughs", "mobil", ["schultern", "brust"], ["koerper"], 1, false, ["kein_ueberkopf", "schulter_schonen"], 0, "sek", "Stab oder Handtuch weit greifen, gestreckt über den Kopf nach hinten.", "Wide grip on a stick or towel, straight arms over the head and back."),
];

export const gById = (id: string) => GYM.find((g) => g.id === id);

/** Funktion der Rumpfübungen fürs Sixpack-Programm: Beugen, Hüftbeugen (unterer Bauch), Anti-Streckung, Anti-Rotation/Rotation, Seite. */
export type CoreFn = "flex" | "hip" | "ext" | "rot" | "lat";
export const CORE_FN: Record<string, CoreFn> = {
  "G-44": "ext", "G-45": "lat", "G-46": "rot", "G-47": "hip", "G-48": "ext", "G-49": "ext", "G-50": "flex", "G-52": "lat", "G-94": "rot", "G-95": "ext",
  "G-96": "ext", "G-97": "rot", "G-98": "ext", "G-99": "hip", "G-116": "hip", "G-117": "flex", "G-118": "rot", "G-119": "flex", "G-120": "hip",
  "G-121": "lat", "G-122": "hip", "G-123": "rot",
  "G-141": "rot", "G-142": "ext", "G-143": "flex", "G-144": "flex", "G-145": "flex", "G-146": "lat", "G-147": "lat", "G-148": "rot", "G-149": "ext", "G-151": "rot",
};
/** Auf einer Matte am Platz machbar (nur Körpergewicht oder kleine Hilfsmittel, keine Wand, kein Rack, kein Laufweg). */
export const MAT_TOOLS: GEquip[] = ["kurzhantel", "kettlebell", "medizinball", "sandsack"];
const NOT_MAT = new Set(["G-125", "G-128", "G-131", "G-135", "G-139", "G-154", "G-172"]);
export const matOk = (ex: GymEx) => ex.unit !== "m" && !NOT_MAT.has(ex.id) && ex.equip.every((q) => q === "koerper" || MAT_TOOLS.includes(q));
/** Einseitige Übungen: erst eine Seite komplett, dann die andere (Wiederholungen bzw. Sekunden gelten je Seite). */
const SIDED = new Set(["G-14", "G-16", "G-33", "G-42", "G-45", "G-46", "G-52", "G-69", "G-70", "G-97", "G-121", "G-146", "G-151", "G-152", "G-158", "G-162", "G-170", "G-172"]);
/** Wechselseitig: links und rechts im Wechsel innerhalb eines Satzes. */
const ALTERNATING = new Set(["G-15", "G-17", "G-60", "G-96", "G-114", "G-118", "G-123", "G-141", "G-147", "G-165"]);
/** „side“ = je Seite nacheinander, „alt“ = abwechselnd, null = beidseitig. */
export const sideMode = (id?: string): "side" | "alt" | null => (!id ? null : SIDED.has(id) || MOB[id]?.side ? "side" : ALTERNATING.has(id) ? "alt" : null);

/** Mobility: dynamisch (vor dem Training) oder statisch (danach / eigene Tage), Körperregion, einseitig? */
export type MobRegion = "huefte" | "wirbelsaeule" | "schulter" | "beine";
export const MOB: Record<string, { type: "dyn" | "stat"; region: MobRegion[]; side: boolean }> = {
  "G-124": { type: "dyn", region: ["huefte", "wirbelsaeule"], side: true }, "G-125": { type: "dyn", region: ["huefte", "beine"], side: true },
  "G-126": { type: "dyn", region: ["wirbelsaeule"], side: false }, "G-127": { type: "dyn", region: ["wirbelsaeule", "schulter"], side: true },
  "G-128": { type: "dyn", region: ["schulter"], side: false }, "G-129": { type: "dyn", region: ["huefte", "beine"], side: false },
  "G-130": { type: "dyn", region: ["beine", "schulter"], side: false }, "G-131": { type: "dyn", region: ["beine"], side: true },
  "G-140": { type: "dyn", region: ["huefte"], side: false },
  "G-132": { type: "stat", region: ["huefte"], side: true }, "G-133": { type: "stat", region: ["huefte"], side: true },
  "G-134": { type: "stat", region: ["beine"], side: true }, "G-135": { type: "stat", region: ["schulter"], side: true },
  "G-136": { type: "stat", region: ["schulter", "wirbelsaeule"], side: false }, "G-137": { type: "stat", region: ["wirbelsaeule"], side: false },
  "G-138": { type: "stat", region: ["beine"], side: true }, "G-139": { type: "stat", region: ["beine"], side: true },
  "G-176": { type: "stat", region: ["wirbelsaeule"], side: false }, "G-177": { type: "stat", region: ["huefte"], side: false },
  "G-178": { type: "dyn", region: ["schulter"], side: false },
};
export const CORE_FN_LABEL: Record<CoreFn, [string, string]> = {
  flex: ["Gerader Bauch – Beugen", "Rectus – flexion"], hip: ["Unterer Bauch – Becken einrollen", "Lower abs – pelvic curl"],
  ext: ["Tiefe Stabilität – Anti-Streckung", "Deep stability – anti-extension"], rot: ["Schräge – Rotation", "Obliques – rotation"], lat: ["Seitliche Kette", "Lateral chain"],
};

export const GEQUIP_LABEL: Record<GEquip, [string, string]> = {
  langhantel: ["Langhantel & Rack", "Barbell & rack"], kurzhantel: ["Kurzhanteln", "Dumbbells"], kettlebell: ["Kettlebells", "Kettlebells"],
  kabel: ["Kabelzug", "Cable station"], maschine: ["Maschinen", "Machines"], bank: ["Hantelbank", "Bench"], klimmzug: ["Klimmzugstange", "Pull-up bar"],
  dip: ["Dip-Barren", "Dip bars"], box: ["Plyo-Box", "Plyo box"], medizinball: ["Wall Ball / Medizinball", "Wall ball / med ball"], rudergeraet: ["Rudergerät", "Rower"],
  skierg: ["SkiErg", "SkiErg"], bike: ["BikeErg / Rad-Ergometer", "BikeErg / exercise bike"], airbike: ["Air Bike", "Air bike"],
  crosstrainer: ["Crosstrainer", "Elliptical"], stepper: ["Treppensteiger", "Stair climber"], laufband: ["Laufband", "Treadmill"], schlitten: ["Schlitten", "Sled"],
  sandsack: ["Sandsack / Core-Bag", "Sandbag / core bag"], springseil: ["Springseil", "Jump rope"], battlerope: ["Battle Ropes", "Battle ropes"], schlinge: ["Schlingentrainer", "Suspension trainer"],
  koerper: ["Körpergewicht", "Bodyweight"],
};
export const MUSCLE_LABEL: Record<Muscle, [string, string]> = {
  brust: ["Brust", "Chest"], ruecken: ["Rücken", "Back"], schultern: ["Schultern", "Shoulders"], bizeps: ["Bizeps", "Biceps"], trizeps: ["Trizeps", "Triceps"],
  quadrizeps: ["Oberschenkel vorn", "Quads"], beinbeuger: ["Oberschenkel hinten", "Hamstrings"], gesaess: ["Gesäß", "Glutes"], waden: ["Waden", "Calves"],
  rumpf: ["Rumpf", "Core"], ausdauer: ["Ausdauer", "Conditioning"],
};
export const ALL_GEQUIP = Object.keys(GEQUIP_LABEL) as GEquip[];

/** Hyrox-Stationen in offizieller Reihenfolge (Saison 25/26) – Gesamtdistanz/-wiederholungen. */
export const HYROX_STATIONS: { ex: string; amount: number; unit: "m" | "Wdh." }[] = [
  { ex: "G-54", amount: 1000, unit: "m" }, { ex: "G-57", amount: 50, unit: "m" }, { ex: "G-58", amount: 50, unit: "m" },
  { ex: "G-59", amount: 80, unit: "m" }, { ex: "G-53", amount: 1000, unit: "m" }, { ex: "G-51", amount: 200, unit: "m" },
  { ex: "G-60", amount: 100, unit: "m" }, { ex: "G-61", amount: 100, unit: "Wdh." },
];
export type HyroxDiv = "open_w" | "open_m" | "pro_w" | "pro_m";
/** Gewichte je Division: Schlitten schieben/ziehen (inkl. Schlitten), Farmers Carry je Hand, Sandsack, Wall Ball. */
export const HYROX_WEIGHTS: Record<HyroxDiv, { push: number; pull: number; carry: number; bag: number; ball: number }> = {
  open_w: { push: 102, pull: 78, carry: 16, bag: 10, ball: 4 },
  open_m: { push: 152, pull: 103, carry: 24, bag: 20, ball: 6 },
  pro_w: { push: 152, pull: 103, carry: 24, bag: 20, ball: 6 },
  pro_m: { push: 202, pull: 153, carry: 32, bag: 30, ball: 9 },
};

/** 3D-Bewegung für jede Übung: eigener Clip, gezielte Zuordnung oder Standard je Bewegungsmuster. */
const CLIP_FOR: Record<string, string> = {
  "G-06": "EX-058", "G-10": "EX-053", "G-12": "GX-03", "G-13": "EX-031", "G-23": "GX-01", "G-24": "EX-048", "G-28": "EX-049", "G-36": "EX-013",
  "G-37": "EX-050", "G-38": "EX-050", "G-39": "GX-01", "G-40": "GX-01", "G-41": "EX-028", "G-42": "EX-028", "G-43": "EX-003", "G-45": "EX-054",
  "G-46": "EX-048", "G-48": "EX-054", "G-49": "EX-059", "G-50": "EX-059", "G-53": "EX-025", "G-54": "GX-05", "G-55": "EX-063", "G-57": "GX-06",
  "G-58": "EX-025", "G-59": "EX-090", "G-63": "EX-090", "G-110": "EX-025",
};
const PATTERN_CLIP: Record<Pattern, string> = {
  knie: "EX-004", huefte: "EX-096", ausfall: "EX-052", druck_h: "EX-048", druck_v: "EX-049", zug_v: "EX-099", zug_h: "GX-02",
  arm_bi: "EX-050", arm_tri: "GX-01", schulter: "EX-028", wade: "EX-003", core: "EX-054", tragen: "EX-097", kondition: "EX-087", mobil: "EX-035",
};
export const visualClip = (ex: GymEx) => CLIP_FOR[ex.id] ?? ex.clip ?? PATTERN_CLIP[ex.pattern];

/** Schritt-für-Schritt je Bewegungsmuster (Ausgangsstellung · Ausführung · Rückweg), [de, en]. */
export const PATTERN_STEPS: Record<Pattern, [string, string][]> = {
  knie: [["Füße etwa schulterbreit, Rumpf fest anspannen.", "Feet about shoulder width, brace your core."], ["Hüfte nach hinten-unten, Knie folgen den Zehen.", "Hips back and down, knees track the toes."], ["Aus dem ganzen Fuß kraftvoll nach oben drücken.", "Drive up through the whole foot."]],
  huefte: [["Hüftbreit stehen, Gewicht nah am Körper.", "Stand hip width, weight close to the body."], ["Hüfte nach hinten schieben, Rücken bleibt lang.", "Push the hips back, keep a long spine."], ["Hüfte nach vorn strecken, Gesäß anspannen.", "Extend the hips, squeeze the glutes."]],
  ausfall: [["Aufrecht stehen, Blick nach vorn.", "Stand tall, eyes forward."], ["Großer Schritt, beide Knie etwa 90°.", "Long step, both knees about 90°."], ["Über das vordere Bein zurück in den Stand.", "Push back up through the front leg."]],
  druck_h: [["Schulterblätter zusammen und nach unten.", "Shoulder blades back and down."], ["Gewicht kontrolliert zur Brust senken.", "Lower the weight to the chest under control."], ["Kraftvoll wegdrücken, ausatmen.", "Press away powerfully, exhale."]],
  druck_v: [["Rumpf und Gesäß fest, Rippen unten.", "Brace core and glutes, ribs down."], ["Gewicht senkrecht über den Kopf drücken.", "Press vertically overhead."], ["Kontrolliert auf Schulterhöhe zurück.", "Lower under control to shoulder height."]],
  zug_v: [["Lang hängen oder greifen, Brust raus.", "Hang or grip long, chest up."], ["Schulterblätter runter, Ellbogen zur Hüfte ziehen.", "Shoulder blades down, pull elbows to hips."], ["Langsam zurück in die Streckung.", "Return slowly to full stretch."]],
  zug_h: [["Rücken neutral, Arme lang.", "Neutral back, arms long."], ["Ellbogen nach hinten ziehen, Schulterblätter zusammen.", "Pull the elbows back, squeeze the shoulder blades."], ["Kontrolliert nach vorn lösen.", "Release forward under control."]],
  arm_bi: [["Aufrecht, Ellbogen am Körper.", "Stand tall, elbows at your sides."], ["Gewicht ohne Schwung nach oben beugen.", "Curl up without swinging."], ["Langsam ganz strecken.", "Lower slowly to full extension."]],
  arm_tri: [["Oberarme ruhig halten.", "Keep the upper arms still."], ["Unterarme vollständig strecken.", "Extend the forearms fully."], ["Kontrolliert zurück beugen.", "Bend back under control."]],
  schulter: [["Leicht gebeugte Arme, Schultern tief.", "Soft elbows, shoulders down."], ["Gewicht bis etwa Schulterhöhe führen.", "Raise to about shoulder height."], ["Langsam ablassen.", "Lower slowly."]],
  wade: [["Fußballen auf der Kante, Fersen frei.", "Balls of the feet on the edge, heels free."], ["So hoch wie möglich auf die Zehen.", "Rise as high as possible."], ["Unten kurz dehnen.", "Brief stretch at the bottom."]],
  core: [["Rumpf fest, Becken neutral.", "Brace the trunk, neutral pelvis."], ["Position halten oder Bewegung langsam ausführen.", "Hold the position or move slowly."], ["Ruhig weiteratmen.", "Keep breathing calmly."]],
  tragen: [["Gewicht aufnehmen wie beim Kreuzheben.", "Pick up the weight like a deadlift."], ["Aufrecht gehen, Schultern tief, kurze Schritte.", "Walk tall, shoulders down, short steps."], ["Kontrolliert absetzen.", "Set down under control."]],
  kondition: [["Kurz einrichten, Tempo planen.", "Set up, plan your pace."], ["Gleichmäßigen, kräftigen Rhythmus halten.", "Hold a steady, strong rhythm."], ["Atmung kontrollieren, Technik vor Tempo.", "Control breathing, technique before speed."]],
  mobil: [["Ausgangsposition einnehmen, ruhig atmen.", "Get into position, breathe calmly."], ["Langsam in die Bewegung oder Dehnung gehen – ziehen ja, Schmerz nein.", "Move slowly into the movement or stretch – tension yes, pain no."], ["Mit jedem Ausatmen etwas weiter, bei einseitigen Übungen Seite wechseln.", "Go a little further with each exhale; switch sides on one-sided drills."]],
};
export const PATTERN_LABEL: Record<Pattern, [string, string]> = {
  knie: ["Kniebeuge-Muster", "Squat pattern"], huefte: ["Hüftbeuge-Muster", "Hinge pattern"], ausfall: ["Einbeinig / Ausfall", "Single leg / lunge"], druck_h: ["Drücken horizontal", "Horizontal push"],
  druck_v: ["Drücken vertikal", "Vertical push"], zug_v: ["Ziehen vertikal", "Vertical pull"], zug_h: ["Ziehen horizontal", "Horizontal pull"], arm_bi: ["Bizeps", "Biceps"], arm_tri: ["Trizeps", "Triceps"],
  schulter: ["Schulter", "Shoulders"], wade: ["Waden", "Calves"], core: ["Rumpf", "Core"], tragen: ["Tragen", "Carry"], kondition: ["Kondition", "Conditioning"], mobil: ["Mobility & Dehnen", "Mobility & stretching"],
};
