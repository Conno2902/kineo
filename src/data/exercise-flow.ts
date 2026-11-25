// Welle 12 – Ablauf jeder Büro-Übung: Seiten (links/rechts), Tempo je Wiederholung, Phasen bei komplexen Abläufen.
// Grundlage: Tempo-Angaben der Trainingslehre (kontrolliert 2 s hin · 1 s halten · 2 s zurück; zügig 1–1,5 s; Dehnung gehalten
// 15–30 s je Seite, ACSM), Atemmuster aus den Übungstexten. Wiederholungen werden aus der Dauer im Player abgeleitet, nie fest gespeichert.
import type { Exercise } from "./movelet";

/** Wie die Seiten verteilt sind: beidseitig gleichzeitig, erst die eine dann die andere Seite, oder im Wechsel je Wiederholung. */
export type SideMode = "beide" | "nacheinander" | "wechsel";
/** reps = zählbare Wiederholungen, hold = gehaltene Position, flow = gleichmäßige Bewegung im eigenen Tempo (z. B. Gehen). */
export type FlowKind = "reps" | "hold" | "flow";
export type Side = "links" | "rechts";

/** Abschnitt einer Wiederholung mit Bewegungswort und Sekunden. */
export interface Seg { key: SegKey; s: number }

export interface Flow {
  kind: FlowKind;
  side: SideMode;
  /** Eine Wiederholung (reps) bzw. ein Atemzug. Summe = Sekunden je Wiederholung. */
  rep?: Seg[];
  /** Komplexer Ablauf: Phasen mit Kurztext und Zeitanteil (Anteile summieren sich zu 1) – über die ganze Seite bzw. Übung. */
  phases?: { key: SegKey; share: number; de: string; en: string; pose?: number }[];
  /** Zählwort für die Anzeige: Wiederholung, Atemzug, Kreis, Schritt … */
  unit?: "wdh" | "atem" | "kreis";
}

/** Kurze Bewegungswörter für Anzeige und Ansage (Deutsch/Englisch). */
export const SEG_WORD = {
  runter: ["runter", "down"], hoch: ["hoch", "up"], halten: ["halten", "hold"], heben: ["heben", "raise"], senken: ["senken", "lower"],
  ziehen: ["ziehen", "pull"], zurueck: ["zurück", "back"], druecken: ["drücken", "press"], loesen: ["lösen", "release"], drehen: ["drehen", "turn"],
  ein: ["einatmen", "breathe in"], aus: ["ausatmen", "breathe out"], oeffnen: ["öffnen", "open"], schliessen: ["schließen", "close"],
  beugen: ["beugen", "bend"], strecken: ["strecken", "extend"], kreisen: ["kreisen", "circle"], anspannen: ["anspannen", "tense"],
  rund: ["rund machen", "round"], lang: ["lang machen", "lengthen"], neigen: ["neigen", "tilt"], tippen: ["tippen", "tap"], schritt: ["Schritt", "step"],
  pendeln: ["pendeln", "swing"], nachspueren: ["nachspüren", "notice"], phase: ["", ""],
} as const;
export type SegKey = keyof typeof SEG_WORD;

const S = (key: SegKey, s: number): Seg => ({ key, s });
const P = (key: SegKey, share: number, de: string, en: string, pose?: number) => ({ key, share, de, en, pose });

// Grundmuster
const SQUAT = [S("runter", 2), S("halten", 1), S("hoch", 2)];
const SQUAT_FAST = [S("runter", 1.2), S("halten", 0.3), S("hoch", 1.2)];
const RAISE = [S("heben", 2), S("halten", 1), S("senken", 2)];
const RAISE_SLOW = [S("heben", 2), S("halten", 1), S("senken", 3)];
const PULL = [S("ziehen", 1.5), S("halten", 1), S("zurueck", 2)];
const PRESS = [S("druecken", 1.5), S("halten", 0.5), S("zurueck", 2)];
const PUSHUP = [S("runter", 2), S("halten", 0.5), S("hoch", 1.5)];
const TURN = [S("drehen", 2), S("halten", 2), S("zurueck", 2)];
const SHRUG = [S("heben", 1.5), S("halten", 1), S("loesen", 1.5)];
const SQUEEZE = (hold: number) => [S("anspannen", 1), S("halten", hold), S("loesen", 2)];
const CIRCLE = (s: number) => [S("kreisen", s)];
const SWING = [S("pendeln", 1.2)];
const HOLD: Flow = { kind: "hold", side: "beide" };
const HOLD_SIDES: Flow = { kind: "hold", side: "nacheinander" };
const R = (rep: Seg[], side: SideMode = "beide", unit?: Flow["unit"]): Flow => ({ kind: "reps", side, rep, unit });

export const FLOW: Record<string, Flow> = {
  "EX-001": { kind: "flow", side: "beide", phases: [P("schritt", 0.15, "Aufstehen", "Stand up"), P("schritt", 0.7, "Locker gehen, Arme schwingen mit", "Walk loosely, let your arms swing"), P("schritt", 0.15, "Zurück zum Platz", "Back to your seat")] },
  "EX-002": { kind: "flow", side: "wechsel" },
  "EX-003": R([S("heben", 1.5), S("halten", 1), S("senken", 2)]),
  "EX-004": R(SQUAT),
  "EX-005": R([S("heben", 1.5), S("halten", 1), S("senken", 1.5)], "wechsel"),
  "EX-006": R(SQUEEZE(3)),
  "EX-007": { kind: "reps", side: "beide", rep: [S("hoch", 2.5), S("halten", 0.5), S("runter", 3)],
    phases: [P("hoch", 0.42, "Vorn auf der Stuhlkante, Füße hinter den Knien – Oberkörper nach vorn, ohne Schwung aufstehen", "On the front edge, feet behind your knees – lean forward, stand up without momentum", 1), P("halten", 0.08, "Oben kurz aufrecht stehen", "Stand tall for a moment", 2), P("runter", 0.5, "Hüfte zurück, langsam hinsetzen", "Hips back, sit down slowly", 3)] },
  "EX-008": R([S("schritt", 1.5), S("schritt", 1.5)], "wechsel"),
  "EX-009": R(CIRCLE(4), "beide", "kreis"),
  "EX-010": HOLD_SIDES,
  "EX-011": R(TURN, "wechsel"),
  "EX-012": R([S("zurueck", 1.5), S("halten", 2), S("loesen", 1.5)]),
  "EX-013": R([S("ziehen", 1.5), S("halten", 2), S("loesen", 1.5)]),
  "EX-014": R([S("heben", 1.5), S("halten", 1.5), S("loesen", 2)]),
  "EX-015": HOLD_SIDES,
  "EX-016": R([S("oeffnen", 2), S("halten", 1), S("schliessen", 2)]),
  "EX-017": R([S("oeffnen", 2.5), S("halten", 1), S("zurueck", 2.5)], "nacheinander"),
  "EX-018": R([S("drehen", 2), S("halten", 2), S("zurueck", 1)], "wechsel"),
  "EX-019": R([S("aus", 3), S("ein", 3)], "beide", "atem"),
  "EX-020": R([S("heben", 2), S("halten", 3), S("senken", 2)]),
  "EX-021": HOLD_SIDES,
  "EX-022": R(RAISE),
  "EX-023": R(PUSHUP),
  "EX-024": R(PULL),
  "EX-025": R(PULL),
  "EX-026": R([S("drehen", 1.5), S("halten", 1), S("zurueck", 2)], "nacheinander"),
  "EX-027": R(SHRUG),
  "EX-028": R(RAISE),
  "EX-029": HOLD_SIDES,
  "EX-030": HOLD_SIDES,
  "EX-031": R([S("beugen", 2), S("halten", 1), S("hoch", 2)]),
  "EX-032": HOLD_SIDES,
  "EX-033": HOLD_SIDES,
  "EX-034": HOLD_SIDES,
  "EX-035": R(CIRCLE(5), "beide", "kreis"),
  "EX-036": R(CIRCLE(2.5), "nacheinander", "kreis"),
  "EX-037": R([S("heben", 1), S("senken", 1), S("heben", 1), S("senken", 1)]),
  "EX-038": R(CIRCLE(3), "beide", "kreis"),
  "EX-039": HOLD_SIDES,
  "EX-040": R([S("oeffnen", 1.5), S("halten", 1), S("schliessen", 1.5)]),
  "EX-041": HOLD_SIDES,
  "EX-042": R([S("ein", 4), S("aus", 6)], "beide", "atem"),
  "EX-043": R([S("rund", 3), S("lang", 3)], "beide", "atem"),
  "EX-044": R([S("zurueck", 2.5), S("zurueck", 2.5)], "beide"),
  "EX-045": R(RAISE_SLOW),
  "EX-046": R(RAISE_SLOW),
  "EX-047": R(PULL),
  "EX-048": R(PRESS),
  "EX-049": R([S("druecken", 1.5), S("halten", 0.5), S("senken", 2.5)]),
  "EX-050": R([S("beugen", 1.5), S("halten", 0.5), S("senken", 2.5)]),
  "EX-051": HOLD,
  "EX-052": { kind: "reps", side: "nacheinander", rep: [S("zurueck", 1.5), S("runter", 1.5), S("hoch", 2)] },
  "EX-053": R([S("heben", 1.5), S("halten", 1), S("senken", 2)], "nacheinander"),
  "EX-054": HOLD,
  "EX-055": R(SQUAT),
  "EX-056": R([S("heben", 1.5), S("halten", 1), S("senken", 2)], "nacheinander"),
  "EX-057": R(SQUEEZE(5)),
  "EX-058": R([S("strecken", 1.5), S("halten", 2), S("senken", 1.5)], "nacheinander"),
  "EX-059": R(SQUEEZE(5)),
  "EX-060": R([S("ziehen", 1.5), S("halten", 3), S("loesen", 1.5)]),
  "EX-061": { kind: "flow", side: "beide", phases: [P("phase", 0.15, "Blick vom Bildschirm lösen", "Look away from the screen"), P("phase", 0.65, "Weit in die Ferne schauen", "Look far into the distance"), P("phase", 0.2, "Ein paarmal bewusst blinzeln", "Blink deliberately a few times")] },
  "EX-062": { kind: "reps", side: "beide", rep: [S("tippen", 0.75), S("tippen", 0.75), S("tippen", 0.75), S("tippen", 0.75)],
    phases: [P("tippen", 0.25, "Zeigefinger", "Index finger"), P("tippen", 0.25, "Mittelfinger", "Middle finger"), P("tippen", 0.25, "Ringfinger", "Ring finger"), P("tippen", 0.25, "Kleiner Finger", "Little finger")] },
  "EX-063": { kind: "flow", side: "wechsel" },
  "EX-064": { kind: "reps", side: "beide", unit: "atem", rep: [S("ein", 4), S("halten", 4), S("aus", 4), S("halten", 4)] },
  "EX-065": R(TURN, "nacheinander"),
  "EX-066": HOLD_SIDES,
  "EX-067": R(SWING, "nacheinander"),
  "EX-068": R(SWING, "nacheinander"),
  "EX-069": HOLD_SIDES,
  "EX-070": R(CIRCLE(1.5), "beide", "kreis"),
  "EX-071": HOLD_SIDES,
  "EX-072": HOLD,
  "EX-073": R([S("neigen", 2), S("halten", 2), S("hoch", 2)]),
  "EX-074": HOLD_SIDES,
  "EX-075": R([S("drehen", 2.5), S("drehen", 2.5)], "nacheinander"),
  "EX-076": R([S("heben", 1.5), S("halten", 1), S("senken", 2)], "nacheinander"),
  "EX-077": R([S("heben", 1), S("senken", 1)], "wechsel"),
  "EX-078": R([S("zurueck", 2.5), S("zurueck", 2.5)]),
  "EX-079": { kind: "flow", side: "beide", phases: [P("schritt", 0.45, "Ferse direkt vor die Zehen – langsam vorwärts", "Heel right in front of your toes – slowly forward"), P("drehen", 0.1, "Vorsichtig umdrehen, Hand an der Stütze", "Turn carefully, hand on the support"), P("schritt", 0.45, "Genauso zurück", "Same way back")] },
  "EX-080": HOLD,
  "EX-081": { kind: "reps", side: "beide", rep: [S("strecken", 1.5), S("beugen", 1.5), S("beugen", 1.5), S("beugen", 1.5)],
    phases: [P("strecken", 0.25, "Finger gestreckt", "Fingers straight"), P("beugen", 0.25, "Hakenfaust", "Hook fist"), P("beugen", 0.25, "Flache Faust", "Flat fist"), P("beugen", 0.25, "Volle Faust", "Full fist")] },
  "EX-082": R([S("drehen", 1.5), S("drehen", 1.5)]),
  "EX-083": R([S("heben", 1.5), S("halten", 0.5), S("senken", 2)]),
  "EX-084": { kind: "flow", side: "beide" },
  "EX-085": { kind: "flow", side: "wechsel", phases: [P("hoch", 0.55, "Zügig hochgehen, Hand am Geländer", "Walk up briskly, hand on the rail"), P("halten", 0.05, "Oben kurz durchatmen", "Catch your breath at the top"), P("runter", 0.4, "Langsam hinuntergehen, dabei erholen", "Walk down slowly and recover")] },
  "EX-086": { kind: "reps", side: "nacheinander", rep: [S("hoch", 1.5), S("halten", 0.5), S("runter", 2)] },
  "EX-087": { kind: "flow", side: "wechsel" },
  "EX-088": R([S("schritt", 0.9), S("schritt", 0.9)], "wechsel"),
  "EX-089": R([S("druecken", 0.6), S("zurueck", 0.6)], "wechsel"),
  "EX-090": R(SQUAT_FAST),
  "EX-091": { kind: "reps", side: "beide", rep: [S("anspannen", 1), S("halten", 5), S("loesen", 2), S("nachspueren", 10)],
    phases: [P("anspannen", 0.06, "Fäuste ballen, Schultern hochziehen", "Make fists, lift your shoulders"), P("halten", 0.28, "Etwa 5 s fest halten", "Hold firmly for about 5 s"), P("loesen", 0.11, "Mit dem Ausatmen lösen", "Release as you breathe out"), P("nachspueren", 0.55, "Nachspüren – wie fühlt sich die Entspannung an?", "Notice how the relaxation feels")] },
  "EX-092": { kind: "flow", side: "beide", phases: [P("phase", 0.2, "Füße", "Feet"), P("phase", 0.2, "Beine", "Legs"), P("phase", 0.2, "Bauch", "Belly"), P("phase", 0.2, "Schultern", "Shoulders"), P("phase", 0.2, "Gesicht", "Face")] },
  "EX-093": R([S("ein", 2), S("ein", 1), S("aus", 6)], "beide", "atem"),
  "EX-094": { kind: "flow", side: "beide" },
  "EX-095": R(SQUAT),
  "EX-096": { kind: "reps", side: "beide", rep: [S("beugen", 2), S("halten", 0.5), S("hoch", 2)] },
  "EX-097": { kind: "flow", side: "nacheinander" },
  "EX-098": HOLD,
  "EX-099": R([S("ziehen", 1.5), S("halten", 1), S("loesen", 2)]),
  "EX-100": R([S("schritt", 1.5), S("schritt", 1.5)]),
  "EX-101": R([S("oeffnen", 1.5), S("halten", 1), S("schliessen", 2)]),
  "EX-102": R([S("drehen", 1.5), S("halten", 1), S("zurueck", 2)]),
  "EX-103": { kind: "reps", side: "nacheinander", rep: [S("runter", 2), S("halten", 0.5), S("hoch", 1.5)],
    phases: [P("runter", 0.5, "Senkrecht absenken – der hintere Fußrücken liegt auf der Sitzfläche", "Lower straight down – the top of your back foot rests on the seat", 1), P("halten", 0.125, "Unten kurz halten, vorderes Knie über dem Fuß", "Pause at the bottom, front knee over the foot", 2), P("hoch", 0.375, "Über die vordere Ferse hochdrücken", "Push up through the front heel", 3)] },
  "EX-104": { kind: "reps", side: "nacheinander", rep: [S("runter", 3), S("halten", 0.5), S("hoch", 2)] },
  "EX-105": R(PUSHUP),
  "EX-106": R(PUSHUP),
  "EX-107": R([S("runter", 2), S("halten", 0.5), S("hoch", 1.5)]),
  "EX-108": { kind: "reps", side: "nacheinander", rep: [S("neigen", 2), S("halten", 1), S("hoch", 2)] },
  "EX-109": R([S("runter", 1), S("hoch", 0.8), S("halten", 0.7)]),
  "EX-110": { kind: "reps", side: "beide", rep: [S("runter", 1.2), S("zurueck", 1.2), S("zurueck", 1), S("hoch", 1.2)],
    phases: [P("runter", 0.25, "In die Hocke, Hände auf den Boden", "Squat down, hands on the floor", 1), P("zurueck", 0.25, "Füße nacheinander zurück in den Stütz", "Step your feet back into a plank, one at a time", 2), P("zurueck", 0.25, "Füße nacheinander wieder heran", "Step your feet back in", 3), P("hoch", 0.25, "Aufrichten", "Stand up", 4)] },
  "EX-111": R([S("heben", 0.5), S("zurueck", 0.5)], "wechsel"),
  "EX-112": R([S("heben", 1), S("senken", 1)], "wechsel"),
  "EX-113": { kind: "reps", side: "nacheinander", rep: [S("zurueck", 1), S("runter", 1), S("hoch", 1), S("halten", 0.6)],
    phases: [P("zurueck", 0.25, "Großer Schritt zurück", "Big step back", 1), P("runter", 0.25, "Beide Knie beugen", "Bend both knees", 1), P("hoch", 0.3, "Hochdrücken, hinteres Knie nach vorn-oben ziehen", "Drive up, pull the back knee forward and up", 2), P("halten", 0.2, "Kurz stabil auf einem Bein", "Briefly steady on one leg", 2)] },
  "EX-114": HOLD,
  "EX-115": HOLD_SIDES,
  "EX-116": { kind: "reps", side: "beide", rep: [S("runter", 1.5), S("hoch", 1), S("druecken", 1), S("senken", 1)],
    phases: [P("runter", 0.3, "In die Kniebeuge, Brust aufrecht", "Squat down, chest up", 1), P("hoch", 0.25, "Kraftvoll aufrichten", "Stand up powerfully", 2), P("druecken", 0.25, "Arme nach oben strecken", "Press your arms overhead", 2), P("senken", 0.2, "Hände zurück auf Schulterhöhe", "Hands back to shoulder height", 3)] },
  "EX-117": { kind: "reps", side: "beide", rep: [S("beugen", 2), S("halten", 0.5), S("hoch", 2)] },
  "EX-118": { kind: "reps", side: "beide", rep: [S("zurueck", 0.8), S("hoch", 0.8)] },
  "EX-119": { kind: "reps", side: "beide", rep: [S("hoch", 2), S("senken", 4), S("zurueck", 2)],
    phases: [P("hoch", 0.25, "Vom Stuhl aus oben einsteigen, Kinn über der Stange", "Step up from the chair, chin above the bar", 0), P("senken", 0.5, "In 3–5 s langsam ablassen", "Lower slowly over 3–5 s", 1), P("zurueck", 0.25, "Wieder auf den Stuhl steigen", "Step back onto the chair", 2)] },
  "EX-120": { kind: "flow", side: "wechsel", phases: [P("hoch", 0.4, "Zügig ein Stockwerk hoch, Hand am Geländer", "Briskly up one floor, hand on the rail"), P("runter", 0.6, "Langsam hinunter und erholen", "Walk down slowly and recover")] },
  "EX-121": R([S("oeffnen", 0.7), S("schliessen", 0.7)]),
  "EX-122": { kind: "reps", side: "beide", rep: [S("druecken", 10), S("loesen", 3)] },
  "EX-123": R([S("runter", 3), S("halten", 1), S("hoch", 3)]),
  "EX-124": R([S("strecken", 2), S("halten", 2), S("zurueck", 2)]),
  "EX-125": { kind: "reps", side: "nacheinander", rep: [S("drehen", 2), S("oeffnen", 2.5), S("zurueck", 1.5)],
    phases: [P("drehen", 0.33, "Eine Hand auf dem Tisch – freien Arm unter dem Stützarm durchschieben", "One hand on the desk – slide your free arm under the supporting arm", 1), P("oeffnen", 0.42, "Weit zur Decke aufdrehen, Blick folgt", "Rotate open to the ceiling, eyes follow", 2), P("zurueck", 0.25, "Zurück zur Mitte", "Back to the middle", 3)] },
  "EX-126": HOLD,
  "EX-127": R([S("drehen", 2), S("halten", 1), S("zurueck", 2)], "wechsel"),
  "EX-128": HOLD_SIDES,
  "EX-129": HOLD_SIDES,
  "EX-130": HOLD,
  "EX-131": { kind: "hold", side: "nacheinander", phases: [P("phase", 0.2, "Hinteres Knie auf die Matte, Fußrücken auf den Stuhl", "Back knee on the mat, top of the foot on the chair", 0), P("strecken", 0.2, "Oberkörper aufrichten", "Lift your upper body", 1), P("anspannen", 0.6, "Gesäß anspannen, halten und ruhig atmen", "Squeeze your glutes, hold and breathe calmly", 1)] },
  "EX-132": R([S("neigen", 2.5), S("neigen", 2.5)], "wechsel"),
  "EX-133": HOLD,
  "EX-134": HOLD,
  "EX-135": { kind: "hold", side: "beide", phases: [P("runter", 0.25, "Langsam nach vorn sinken, Ellbogen fassen", "Slowly fold forward, hold your elbows"), P("pendeln", 0.5, "Locker hin und her pendeln", "Sway gently from side to side"), P("hoch", 0.25, "Wirbel für Wirbel aufrollen", "Roll up one vertebra at a time")] },
  "EX-136": HOLD_SIDES,
  "EX-137": { kind: "reps", side: "beide", rep: [S("rund", 2), S("runter", 2), S("hoch", 2), S("oeffnen", 1.5)],
    phases: [P("rund", 0.27, "Kinn zur Brust, oben einrollen", "Chin to chest, curl from the top", 1), P("runter", 0.27, "Wirbel für Wirbel nach vorn", "Forward one vertebra at a time", 2), P("hoch", 0.26, "Vom Becken aus aufrollen", "Roll up from the pelvis", 3), P("oeffnen", 0.2, "Brust öffnen", "Open your chest", 4)] },
  "EX-138": R(CIRCLE(4), "nacheinander", "kreis"),
};

/** Ablauf einer Übung (fehlt ein Eintrag: Dehnungen gehalten, sonst gleichmäßig). */
export function flowOf(ex: Exercise): Flow {
  return FLOW[ex.id] ?? (ex.cat === "Dehnung" ? (ex.bilateral ? HOLD_SIDES : HOLD) : { kind: "flow", side: ex.bilateral ? "nacheinander" : "beide" });
}

export const repSecs = (f: Flow) => (f.rep ?? []).reduce((a, s) => a + s.s, 0);

/** Wörter in Name und Schritten, die auf eine einseitige Ausführung hinweisen (für die Prüfung „keine einseitige Übung ohne Seitenangabe“). */
export const ONE_SIDED_HINT = /Seite wechseln|andere Seite|anderen Seite|Füße tauschen|Hand wechseln|Bein nach der Hälfte|Seiten abwechseln|im Wechsel|abwechselnd|Einen Arm|Ein Bein|einen Fuß|eine Ferse|Eine Hand|freien Arm|Unterschenkel quer|Knöchel auf das andere|eine Seite|zur Seite neigen|links und rechts|Richtung und Fuß|einer Hand/i;

export interface FlowPlan {
  flow: Flow;
  /** Zeitfenster je Seite (Sekunden ab Übungsbeginn); bei „beide“ ein Fenster ohne Seite. */
  windows: { side: Side | null; from: number; to: number }[];
  /** Wiederholungen je Fenster (reps) – gerade Zahl bei „wechsel“, damit beide Seiten gleich oft drankommen. */
  reps: number;
  rep: number;
  /** Faktor, um den das Grundtempo gestreckt wurde, damit die Wiederholungen die Zeit füllen (1 … 1,3). */
  scale: number;
  /** Zeitpunkt des Seitenwechsels (nur „nacheinander“). */
  switchAt: number | null;
}

/** Plan für eine Übung mit gegebener Dauer: Seitenfenster, Wiederholungen aus Dauer und Tempo. */
export function planFlow(ex: Exercise, secs: number, first: Side = "links"): FlowPlan {
  const flow = flowOf(ex);
  const other: Side = first === "links" ? "rechts" : "links";
  const base = repSecs(flow);
  /* Grundtempo leicht strecken (höchstens 30 %), damit die letzte Wiederholung mit der Zeit endet */
  const fit = (win: number, reps: number) => { const sc = reps > 0 ? win / (reps * base) : 1; return sc >= 1 && sc <= 1.3 ? sc : 1; };
  if (flow.side === "nacheinander") {
    const half = secs / 2;
    const reps = flow.kind === "reps" && base > 0 ? Math.max(1, Math.floor(half / base)) : 0;
    const scale = fit(half, reps);
    return { flow, windows: [{ side: first, from: 0, to: half }, { side: other, from: half, to: secs }], reps, rep: base * scale, scale, switchAt: half };
  }
  let reps = flow.kind === "reps" && base > 0 ? Math.max(1, Math.floor(secs / base)) : 0;
  if (flow.side === "wechsel" && reps > 1 && reps % 2 === 1) reps -= 1;
  const scale = fit(secs, reps);
  return { flow, windows: [{ side: null, from: 0, to: secs }], reps, rep: base * scale, scale, switchAt: null };
}

export interface FlowState {
  side: Side | null;
  /** 0 oder 1 – welches Seitenfenster läuft */
  window: number;
  /** Fortschritt im aktuellen Seitenfenster 0…1 */
  sideProgress: number;
  /** Laufende Wiederholung (1-basiert), 0 = keine Zählung */
  rep: number;
  reps: number;
  /** Abschnitt in der Wiederholung (Index in flow.rep) und Fortschritt darin */
  seg: number;
  segProgress: number;
  /** Phase bei komplexem Ablauf (Index in flow.phases) */
  phase: number;
  /** Sekunden bis zum Seitenwechsel (nur „nacheinander“, sonst null) */
  toSwitch: number | null;
  /** fertig mit allen Wiederholungen dieses Fensters (Rest = ruhig halten/ausschütteln) */
  done: boolean;
}

/** Zustand zu einem Zeitpunkt (elapsed = Sekunden seit Übungsbeginn). `extra` = selbst weitergetippte Wiederholungen je Fenster. */
export function flowState(plan: FlowPlan, elapsed: number, extra = 0): FlowState {
  const t = Math.max(0, elapsed);
  const wi = plan.windows.length > 1 && t >= plan.windows[1].from ? 1 : 0;
  const w = plan.windows[wi];
  const local = t - w.from, len = Math.max(0.001, w.to - w.from);
  const f = plan.flow;
  let side = w.side, rep = 0, seg = 0, segProgress = 0, done = false;
  if (f.kind === "reps" && plan.rep > 0) {
    const n = Math.floor(local / plan.rep) + extra;
    done = n >= plan.reps;
    rep = Math.min(plan.reps, n + 1);
    let inRep = done ? plan.rep : local - (n - extra) * plan.rep;
    if (inRep > plan.rep) inRep = plan.rep;
    const segs = f.rep ?? [];
    let acc = 0;
    for (let k = 0; k < segs.length; k++) {
      const d = segs[k].s * plan.scale;
      if (inRep < acc + d || k === segs.length - 1) { seg = k; segProgress = Math.min(1, Math.max(0, (inRep - acc) / d)); break; }
      acc += d;
    }
    if (f.side === "wechsel") side = (rep - 1) % 2 === 0 ? "links" : "rechts";
  }
  let phase = 0;
  if (f.phases?.length) {
    // Phasen innerhalb einer Wiederholung (reps) bzw. über das ganze Fenster (hold/flow)
    const p = f.kind === "reps" && plan.rep > 0 ? (done ? 0.999 : ((local % plan.rep) / plan.rep)) : local / len;
    let acc = 0;
    for (let k = 0; k < f.phases.length; k++) { acc += f.phases[k].share; if (p < acc - 1e-9 || k === f.phases.length - 1) { phase = k; break; } }
  }
  const toSwitch = plan.switchAt != null && t < plan.switchAt ? plan.switchAt - t : null;
  return { side, window: wi, sideProgress: Math.min(1, local / len), rep, reps: plan.reps, seg, segProgress, phase, toSwitch, done };
}

/** Kurztext für Anzeige/Ansage, z. B. „2 s hin · 1 s halten · 2 s zurück“. */
export function tempoText(f: Flow, lang: "de" | "en" = "de"): string {
  const li = lang === "en" ? 1 : 0;
  return (f.rep ?? []).map((s) => `${String(s.s).replace(".", lang === "en" ? "." : ",")} s ${SEG_WORD[s.key][li]}`.trim()).join(" · ");
}
