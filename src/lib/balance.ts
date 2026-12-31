// Balance: Belastung, Erholung und Schlaf als drei Tages-Werte – die Idee von Bevel
// („Strain · Recovery · Sleep") auf die Daten übertragen, die Kineo wirklich hat.
//
// Keine erfundenen Messwerte: alles, was einfließt, stammt aus Kineos eigener Historie
// (Pausen, Studio-Einheiten, RPE, Tagesform, Muskelkater-Bereiche, Check-ins).
// Fehlt eine Angabe, sagt die Kennzahl das („nur Schätzung"/„keine Angabe") und wird
// nicht als Messwert ausgegeben.
import type { GymSession } from "@/lib/gym-gen";
import type { Readiness } from "@/lib/gym-plan";
import type { CheckIn } from "@/data/checkin";
import { recoveryOf } from "@/lib/recovery";

export type BalanceLevel = "gut" | "mittel" | "hoch" | "niedrig" | "keine";

export interface BalanceScore {
  /** 0–100, oder null, wenn keine Grundlage vorhanden ist. */
  value: number | null;
  level: BalanceLevel;
  /** Kurze Einordnung („normal", „hoch", …) – übersetzbarer Schlüssel. */
  label: string;
  /** Was eingeflossen ist. */
  basis: string[];
}

export interface BalanceDay {
  day: string; // JJJJ-MM-TT
  strain: BalanceScore;
  recovery: BalanceScore;
  sleep: BalanceScore;
}

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Belastung eines Tages: Minuten Bewegung + Kraftvolumen-leichter Anteil (RPE) + Pausen + externe Aktivitäten. */
function strainOfDay(day: string, sessions: GymSession[], breaks: { at: string; minutes: number }[], external: ExternalActivity[] = []): BalanceScore {
  const s = sessions.filter((x) => dayKey(new Date(x.at)) === day);
  const b = breaks.filter((x) => dayKey(new Date(x.at)) === day);
  const e = external.filter((x) => dayKey(new Date(x.at)) === day);
  const basis: string[] = [];
  if (s.length) basis.push("training");
  if (b.length) basis.push("breaks");
  if (e.length) basis.push("external");
  if (!s.length && !b.length && !e.length) return { value: null, level: "keine", label: "keine", basis: [] };
  // 90 Minuten harte Einheit + 3 Pausen à 3 min ≈ 100. RPE skaliert die Einheit (5 = normal),
  // aber nur einmal – nicht zusätzlich über das Tagesmittel.
  const raw = s.reduce((a, x) => a + (x.minutes || 0) * (x.rpe ? Math.max(0.7, Math.min(1.4, x.rpe / 5)) : 1), 0)
    + b.reduce((a, x) => a + (x.minutes || 0) * 1.2, 0)
    + e.reduce((a, x) => a + (x.minutes || 0) * (x.intensity ?? 1), 0);
  const value = Math.round(Math.max(0, Math.min(100, (raw / 90) * 100)));
  const level: BalanceLevel = value >= 70 ? "hoch" : value <= 25 ? "niedrig" : "mittel";
  return { value, level, label: level === "hoch" ? "hoch" : level === "niedrig" ? "locker" : "normal", basis };
}

/** Erholung eines Tages: Muskel-Erholung (Ampel) + Tagesform-Befinden. */
function recoveryOfDay(day: string, sessions: GymSession[], ready?: Readiness): BalanceScore {
  // Ohne jede Einheit ist die Muskel-Ampel keine Aussage (sie stünde sonst auf 100 %).
  const now = new Date(`${day}T12:00:00`).getTime();
  const rec = sessions.length ? recoveryOf(sessions, now) : null;
  const musclePct = rec && rec.areas.length ? Math.round(rec.areas.reduce((a, x) => a + x.pct, 0) / rec.areas.length) : null;
  const felt = ready ? Math.round(((ready.sleep + ready.muscles + ready.mind + ready.energy) / 4) * 20) : null;
  const basis: string[] = [];
  if (musclePct !== null) basis.push("muscles");
  if (felt !== null) basis.push("readiness");
  if (musclePct === null && felt === null) return { value: null, level: "keine", label: "keine", basis: [] };
  const value = musclePct !== null && felt !== null ? Math.round((musclePct + felt) / 2) : (musclePct ?? felt!);
  const level: BalanceLevel = value >= 75 ? "gut" : value >= 50 ? "mittel" : "niedrig";
  return { value, level, label: value >= 75 ? "erholt" : value >= 50 ? "mittel" : "niedrig", basis };
}

/** Schlaf eines Tages: aus der Tagesform (1/3/5) oder dem Befinden-Check-in (1–5). */
function sleepOfDay(day: string, ready?: Readiness, checkins: CheckIn[] = []): BalanceScore {
  if (ready) {
    const v = ready.sleep === 5 ? 90 : ready.sleep === 3 ? 65 : 30;
    return { value: v, level: v >= 75 ? "gut" : v >= 50 ? "mittel" : "niedrig", label: v >= 75 ? "gut" : v >= 50 ? "mittel" : "schlecht", basis: ["readiness"] };
  }
  const c = checkins.find((x) => dayKey(new Date(x.at)) === day);
  if (c) {
    const v = Math.round((c.v.energie / 5) * 100);
    return { value: v, level: v >= 75 ? "gut" : v >= 50 ? "mittel" : "niedrig", label: v >= 75 ? "gut" : v >= 50 ? "mittel" : "niedrig", basis: ["checkin"] };
  }
  return { value: null, level: "keine", label: "keine", basis: [] };
}

export interface BalanceInput {
  sessions: GymSession[];
  breaks: { at: string; minutes: number }[];
  readiness: (Readiness | undefined)[];
  checkins?: CheckIn[];
  /** Aktivitäten aus Strava/Garmin (schon auf Minuten und Intensität gebracht). */
  external?: ExternalActivity[];
  now?: Date;
}

/** Eine externe Aktivität, wie sie in die Balance eingeht. */
export interface ExternalActivity {
  /** Startzeit (ISO). */
  at: string;
  /** Bewegungszeit in Minuten. */
  minutes: number;
  /** Intensitätsfaktor um 1 (1 = normal; 0,85 locker; 1,2 hart). */
  intensity?: number;
  /** Anzeigename (z. B. „Laufen · 8 km"). */
  name?: string;
  /** Quelle: "strava" | "garmin". */
  source?: string;
}

/** Die letzten N Tage (heute zuerst). */
export function balanceDays(input: BalanceInput, days = 14): BalanceDay[] {
  const now = input.now ?? new Date();
  const out: BalanceDay[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = dayKey(d);
    const ready = input.readiness.find((r) => r?.day === key);
    out.push({
      day: key,
      strain: strainOfDay(key, input.sessions, input.breaks, input.external),
      recovery: recoveryOfDay(key, input.sessions, ready),
      sleep: sleepOfDay(key, ready, input.checkins),
    });
  }
  return out;
}

/** Mittel über Tage, die einen Wert haben (null = keine Grundlage). */
export function averageOf(days: BalanceDay[], pick: (d: BalanceDay) => BalanceScore): { value: number | null; n: number } {
  const vals = days.map(pick).map((s) => s.value).filter((v): v is number => v != null);
  if (!vals.length) return { value: null, n: 0 };
  return { value: Math.round(vals.reduce((a, x) => a + x, 0) / vals.length), n: vals.length };
}

/** Ein Satz zur Balance: Was heißt das heute? (übersetzbarer Schlüssel) */
export function balanceVerdict(today: BalanceDay): { key: string; level: BalanceLevel } {
  const s = today.strain.value, r = today.recovery.value, sl = today.sleep.value;
  if (s == null && r == null) return { key: "Keine Daten für heute – eine Pause oder ein Training genügt für den Anfang.", level: "keine" };
  if (r != null && r < 50 && s != null && s > 60) return { key: "Viel Belastung bei niedriger Erholung: heute locker angehen.", level: "niedrig" };
  if (sl != null && sl < 50 && r != null && r < 60) return { key: "Wenig Schlaf und niedrige Erholung: eine kurze Bewegungspause reicht heute.", level: "niedrig" };
  if (s != null && s > 70 && (r ?? 100) >= 60) return { key: "Starke Belastung bei guter Erholung: gut gearbeitet.", level: "hoch" };
  if (s != null && s < 25 && (r ?? 0) >= 75) return { key: "Frisch und wenig belastet: ein Trainingsreiz würde gut passen.", level: "gut" };
  return { key: "Alles im normalen Bereich.", level: "mittel" };
}
