// Brücke „Frag Kineo“ → Studio: Workout starten oder Baukasten öffnen, auch wenn der (lazy geladene) Trainingsbereich erst noch mountet.
import type { Workout } from "@/lib/gym-gen";

export type StudioRequest = { kind: "workout"; workout: Workout } | { kind: "builder" } | { kind: "today" } | { kind: "favs" } | { kind: "recovery" };
export const ASSISTANT_STUDIO_EVENT = "kineo:assistant-studio";

let pending: StudioRequest | null = null;

export function requestStudio(r: StudioRequest) {
  pending = r;
  try { window.dispatchEvent(new Event(ASSISTANT_STUDIO_EVENT)); } catch { /* kein DOM */ }
}

/** Liefert die offene Anfrage genau einmal. */
export function takeStudioRequest(): StudioRequest | null {
  const r = pending;
  pending = null;
  return r;
}
