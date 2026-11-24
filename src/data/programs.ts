// Programme über mehrere Wochen mit fester Steigerung. Dosierung angelehnt an die genannten Studien,
// Übungsauswahl und Steigerung sind fachliche Entwürfe (physiotherapeutische Prüfung erforderlich).
import { EXERCISES, buildCustomRoutine, hardExclusion, type Exercise, type GenInput, type PosMode, type Routine } from "./movelet";
import type { Ctx } from "./effects";

export interface ProgramPhase { fromWeek: number; ids: string[]; note: string }
export interface Program {
  id: string; title: string; desc: string; basis: string; weeks: number; perWeek: number; phases: ProgramPhase[]; glow: string;
  /** Wobei hilft es? (Welle 10) – für Filter, Assistent und Karte */
  ctx: Ctx[];
  /** Was du erwarten kannst – ehrlich, mit Einordnung */
  expect: string;
  /** Wie gut ist die Grundlage? E1 direkt untersucht · E2 aus Studien zu Pausen/Prinzipien abgeleitet */
  ev: "E1" | "E2";
}

export const PROGRAMS: Program[] = [
  {
    id: "nacken-kraft", title: "Nacken & Schultern stärken", weeks: 10, perWeek: 5, glow: "linear-gradient(135deg,#5ee7ff,#8b7bff)",
    desc: "Täglich wenige Minuten Kräftigung mit dem Band – steigert sich über 10 Wochen.",
    basis: "Angelehnt an Andersen et al. 2011 (2–12 Minuten pro Tag, 5 Tage pro Woche, elastisches Band).",
    ctx: ["bildschirm", "kraft"], ev: "E1",
    expect: "In der Studie nahmen Nacken- und Schulterschmerzen nach 10 Wochen spürbar ab – schon mit 2 Minuten pro Tag.",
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
    ctx: ["kraft", "sitzen"], ev: "E2",
    expect: "Mehr Kraft für Alltag und Haltung. Entscheidend ist die Regelmäßigkeit, nicht die eine lange Einheit.",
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
    ctx: ["ruecken", "sitzen"], ev: "E2",
    expect: "Rücken und Hüfte fühlen sich beweglicher an. Wichtiger als die perfekte Haltung ist der regelmäßige Wechsel.",
    phases: [
      { fromWeek: 1, ids: ["EX-019", "EX-018", "EX-065", "EX-031", "EX-073", "EX-042"], note: "Sanft beginnen." },
      { fromWeek: 4, ids: ["EX-019", "EX-017", "EX-066", "EX-021", "EX-031", "EX-029", "EX-093"], note: "Mehr Bewegungsumfang." },
    ],
  },
  {
    id: "snacks", title: "Bewegt durch den Tag", weeks: 4, perWeek: 10, glow: "linear-gradient(135deg,#ffd28a,#f2a23a)",
    desc: "Zwei kurze Bewegungs-Snacks pro Arbeitstag – je etwa 2 Minuten.",
    basis: "Angelehnt an Exercise Snacks (Islam, Gibala & Little 2022) – bisher kleine Machbarkeitsstudien, daher ohne Wirkversprechen.",
    ctx: ["muede", "sitzen"], ev: "E2",
    expect: "Mehr Schwung im Arbeitstag. Die Wirkung auf die Ausdauer ist bisher nur in kleinen Studien untersucht.",
    phases: [
      { fromWeek: 1, ids: ["EX-002", "EX-008", "EX-003"], note: "Locker in Gang kommen." },
      { fromWeek: 3, ids: ["EX-087", "EX-002", "EX-088", "EX-008", "EX-094"], note: "Zügiger – nur wenn es sich gut anfühlt." },
    ],
  },
  // ── Welle 10: drei Programme für typische Büro-Belastungen ──
  {
    id: "sitzen-ausgleich", title: "Hüfte & Beine gegen langes Sitzen", weeks: 4, perWeek: 10, glow: "linear-gradient(135deg,#9be15d,#00c9a7)",
    desc: "Zweimal pro Arbeitstag etwa 3 Minuten: Waden, Beine und Hüfte wieder in Bewegung bringen.",
    basis: "Angelehnt an Dunstan et al. 2012, Peddie et al. 2013 und Dempsey et al. 2016 (kurze, häufige Bewegung statt Sitzen am Stück), Winters et al. 2004 (Hüftbeuger dehnen) und die WHO-Leitlinie 2020.",
    ctx: ["sitzen", "ruecken"], ev: "E2",
    expect: "Beine und Hüfte fühlen sich nach langen Sitzphasen lockerer an. In Studien senkten solche kurzen Unterbrechungen den Blutzucker nach dem Essen – gemessen an einzelnen Labortagen.",
    phases: [
      { fromWeek: 1, ids: ["EX-002", "EX-003", "EX-004", "EX-006", "EX-029"], note: "Locker anfangen: Marsch, Waden, halbe Kniebeuge, Hüfte öffnen." },
      { fromWeek: 2, ids: ["EX-002", "EX-003", "EX-007", "EX-053", "EX-029", "EX-069"], note: "Mehr Bein: Aufstehen ohne Schwung und Hüftstrecken kommen dazu." },
      { fromWeek: 3, ids: ["EX-008", "EX-056", "EX-051", "EX-076", "EX-029", "EX-034"], note: "Aufbau: einbeinig auf die Zehen, Wandsitz, Hüfte seitlich." },
    ],
  },
  {
    id: "haende-tippen", title: "Hände & Unterarme – Ausgleich zum Tippen", weeks: 4, perWeek: 5, glow: "linear-gradient(135deg,#f6d365,#fda085)",
    desc: "Fünfmal pro Woche 2–3 Minuten für Finger, Handgelenke und Unterarme – direkt am Schreibtisch.",
    basis: "Angelehnt an Studien zu Kurzpausen bei Bildschirmarbeit (McLean et al. 2001; Galinsky et al. 2000). Für einzelne Hand-Übungen ist die Studienlage dünn (Page et al. 2012) – daher ohne Wirkversprechen.",
    ctx: ["tippen", "bildschirm"], ev: "E2",
    expect: "Hände und Unterarme fühlen sich nach langen Tipp-Phasen lockerer an. Bei Taubheit, Kribbeln oder nächtlichen Schmerzen bitte ärztlich abklären lassen.",
    phases: [
      { fromWeek: 1, ids: ["EX-038", "EX-040", "EX-081", "EX-039", "EX-084"], note: "Sanft beginnen: kreisen, spreizen, Sehnen gleiten lassen." },
      { fromWeek: 3, ids: ["EX-082", "EX-062", "EX-081", "EX-133", "EX-080", "EX-009", "EX-084"], note: "Dazu: Unterarme drehen und am Tisch dehnen – plus Schultern lockern." },
    ],
  },
  {
    id: "augen-atem", title: "Augen & Atem – Bildschirm-Reset", weeks: 3, perWeek: 10, glow: "linear-gradient(135deg,#a18cd1,#5ee7ff)",
    desc: "Zweimal pro Arbeitstag etwa 2 Minuten: Blick in die Ferne, ruhiger Atem, lockere Schultern.",
    basis: "Angelehnt an die 20-20-20-Regel (Talens-Estarelles et al. 2023, kleine Studie ohne Kontrollgruppe) und Studien zu langsamer Atmung (Zaccaro et al. 2018; Balban et al. 2023).",
    ctx: ["stress", "bildschirm"], ev: "E2",
    expect: "Augen und Kopf kommen kurz zur Ruhe. Langsames Atmen beruhigt messbar den Herzschlag; anhaltende Augenbeschwerden gehören in augenärztliche Hände.",
    phases: [
      { fromWeek: 1, ids: ["EX-061", "EX-042", "EX-014", "EX-012"], note: "Ankommen: Blickpause, langer Atem, Schultern lösen." },
      { fromWeek: 2, ids: ["EX-061", "EX-093", "EX-011", "EX-060", "EX-064"], note: "Vertiefen: Seufzer-Atmung und Box-Atmung im Wechsel." },
    ],
  },
];

/** Wie gut ist die Grundlage eines Programms – in Alltagssprache */
export const PROG_EV_LABEL = { E1: "Programm direkt untersucht", E2: "Aus Studien abgeleitet" } as const;

export interface ActiveProgram { id: string; start: string; sessions: string[] }
/** Abgeschlossener Durchlauf (Welle 11) – für die Programm-Story und „Wirkt mein Programm?“ */
export interface ProgramRun { id: string; start: string; end: string; sessions: string[] }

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
