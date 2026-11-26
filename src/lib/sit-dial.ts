// Sitzuhr (Facelift 26.11.2026): Ton und Bogen aus den Minuten ohne Bewegung – eine 60-Minuten-Skala.
// Ruhig (< 25 Min) → Zeit für Bewegung (25–44) → deutlich (45–59) → zu lange (ab 60). Außerhalb der Arbeitszeit: neutral.
export type DialTone = "idle" | "calm" | "due" | "warn" | "alarm";

export function dialTone(minutes: number, active: boolean): DialTone {
  if (!active) return "idle";
  const m = Math.max(0, minutes);
  return m >= 60 ? "alarm" : m >= 45 ? "warn" : m >= 25 ? "due" : "calm";
}

/** Anteil des Bogens (0–1) auf der 60-Minuten-Skala. */
export const dialFrac = (minutes: number, active: boolean) => (active ? Math.min(1, Math.max(0, minutes) / 60) : 0);

/** Wie viele der 12 Striche (je 5 Minuten) leuchten. */
export const dialTicksOn = (minutes: number, active: boolean) => Array.from({ length: 12 }, (_, k) => k / 12 < dialFrac(minutes, active)).filter(Boolean).length;
