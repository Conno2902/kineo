// Programme über mehrere Wochen mit fester Steigerung. Dosierung angelehnt an die genannten Studien,
// Übungsauswahl und Steigerung sind fachliche Entwürfe (physiotherapeutische Prüfung erforderlich).
import { EXERCISES, buildCustomRoutine, hardExclusion, type Exercise, type GenInput, type PosMode, type Routine } from "./movelet";

export interface ProgramPhase { fromWeek: number; ids: string[]; note: string }
export interface Program { id: string; title: string; desc: string; basis: string; weeks: number; perWeek: number; phases: ProgramPhase[]; glow: string }

export const PROGRAMS: Program[] = [
  {
    id: "nacken-kraft", title: "Nacken & Schultern stärken", weeks: 10, perWeek: 5, glow: "linear-gradient(135deg,#5ee7ff,#8b7bff)",
    desc: "Täglich wenige Minuten Kräftigung mit dem Band – steigert sich über 10 Wochen.",
    basis: "Angelehnt an Andersen et al. 2011 (2–12 Minuten pro Tag, 5 Tage pro Woche, elastisches Band).",
    phases: [
      { fromWeek: 1, ids: ["EX-009", "EX-045", "EX-013", "EX-042"], note: "Technik lernen: langsam und sauber." },
      { fromWeek: 4, ids: ["EX-070", "EX-045", "EX-024", "EX-013", "EX-071"], note: "Mehr Umfang: zusätzliche Zugübung." },
      { fromWeek: 8, ids: ["EX-070", "EX-045", "EX-049", "EX-024", "EX-072", "EX-071"], note: "Aufbau: Drücken über Kopf kommt dazu." },
    ],
  },
  {
    id: "kraft-buero", title: "Fit am Schreibtisch – Kraft", weeks: 8, perWeek: 3, glow: "linear-gradient(135deg,#ff8a5e,#ff3d77)",
    desc: "Dreimal pro Woche 6–8 Minuten Ganzkörperkraft – ohne Studio.",
    basis: "Angelehnt an Andersen et al. 2012 (Krafttraining flexibel über die Woche verteilt) und die WHO-Empfehlung zu Kräftigung an 2+ Tagen pro Woche.",
    phases: [
      { fromWeek: 1, ids: ["EX-002", "EX-007", "EX-023", "EX-053", "EX-045", "EX-006", "EX-042"], note: "Grundlagen mit Körpergewicht und Band." },
      { fromWeek: 4, ids: ["EX-002", "EX-004", "EX-023", "EX-053", "EX-048", "EX-051", "EX-054", "EX-042"], note: "Mehr Kraft: Wandsitz und Stütz." },
      { fromWeek: 7, ids: ["EX-087", "EX-004", "EX-052", "EX-047", "EX-048", "EX-051", "EX-054", "EX-093"], note: "Aufbau: Ausfallschritt und Face Pull." },
    ],
  },
  {
    id: "ruecken-mobil", title: "Rücken mobil", weeks: 6, perWeek: 3, glow: "linear-gradient(135deg,#7cf5b0,#2bb3a3)",
    desc: "Sanfte Mobilisation für Brustwirbelsäule, Rücken und Hüfte – je etwa 5 Minuten.",
    basis: "Aktive Pausen mit Haltungswechsel (Waongenngarm et al. 2018) und Bewegungsempfehlungen der WHO 2020.",
    phases: [
      { fromWeek: 1, ids: ["EX-019", "EX-018", "EX-065", "EX-031", "EX-073", "EX-042"], note: "Sanft beginnen." },
      { fromWeek: 4, ids: ["EX-019", "EX-017", "EX-066", "EX-021", "EX-031", "EX-029", "EX-093"], note: "Mehr Bewegungsumfang." },
    ],
  },
  {
    id: "snacks", title: "Bewegt durch den Tag", weeks: 4, perWeek: 10, glow: "linear-gradient(135deg,#ffd28a,#f2a23a)",
    desc: "Zwei kurze Bewegungs-Snacks pro Arbeitstag – je etwa 2 Minuten.",
    basis: "Angelehnt an Exercise Snacks (Islam, Gibala & Little 2022) – bisher kleine Machbarkeitsstudien, daher ohne Wirkversprechen.",
    phases: [
      { fromWeek: 1, ids: ["EX-002", "EX-008", "EX-003"], note: "Locker in Gang kommen." },
      { fromWeek: 3, ids: ["EX-087", "EX-002", "EX-088", "EX-008", "EX-094"], note: "Zügiger – nur wenn es sich gut anfühlt." },
    ],
  },
];

export interface ActiveProgram { id: string; start: string; sessions: string[] }

export function programWeek(p: ActiveProgram, now = Date.now()) {
  return Math.floor((now - new Date(p.start).getTime()) / (7 * 864e5)) + 1;
}
export function sessionsThisWeek(p: ActiveProgram, now = Date.now()) {
  const w = programWeek(p, now), start = new Date(p.start).getTime() + (w - 1) * 7 * 864e5;
  return p.sessions.filter((s) => { const t = new Date(s).getTime(); return t >= start && t < start + 7 * 864e5; }).length;
}
export function phaseFor(prog: Program, week: number) {
  return [...prog.phases].reverse().find((ph) => week >= ph.fromWeek) ?? prog.phases[0];
}

/** Heutige Einheit: Übungen der Phase, die zu den Bedingungen passen. Moderate Intensität ist im Programm erlaubt, zügige nur mit Einstellung „Zügig“. */
export function sessionRoutine(prog: Program, week: number, input: GenInput, posMode: PosMode): { routine: Routine; skipped: Exercise[] } {
  const ph = phaseFor(prog, week);
  const relaxed: GenInput = { ...input, intensity: Math.max(input.intensity, 2) as 1 | 2 | 3, energy: "normal", discreet: false };
  const ok: string[] = [], skipped: Exercise[] = [];
  for (const id of ph.ids) {
    const ex = EXERCISES.find((e) => e.id === id);
    if (!ex) continue;
    const reason = hardExclusion(ex, relaxed);
    const tooIntense = ex.int === 3 && input.intensity < 3;
    if (reason || tooIntense) skipped.push(ex); else ok.push(id);
  }
  return { routine: buildCustomRoutine(ok, posMode), skipped };
}
