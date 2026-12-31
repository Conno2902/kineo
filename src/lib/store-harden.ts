// Härtung gespeicherter Stände: Ein alter oder halber Stand darf die App nie
// abstürzen lassen. Bisher füllte `migrateStored` nur Felder auf der obersten Ebene.
// Ein `gym`-Objekt, dem `sessions` fehlt (z. B. weil eine ältere Version nur `prefs`
// gespeichert hat), brachte die App mit „Cannot read properties of undefined (reading
// 'length')" zum Absturz – ein weißer Bildschirm.
//
// Diese Normalisierung repariert solche Teilstände beim Laden, bevor die Oberfläche
// sie liest. Sie ist rein, idempotent und wirft nie.

export interface StoreShape {
  history?: unknown[];
  favorites?: unknown[];
  customRoutines?: unknown[];
  blocked?: unknown[];
  gym?: Record<string, unknown>;
  [key: string]: unknown;
}

/** Felder im `gym`-Objekt, die immer ein Array sind. */
export const GYM_ARRAYS = ["sessions", "saved", "tests", "body", "formLog", "coachLog", "events"] as const;

/** Objekte im `gym`-Objekt, die immer vorhanden sein müssen. */
export const GYM_OBJECTS = ["prefs", "profile", "studio", "exNotes", "games", "deathBy"] as const;

/** Repariert fehlende oder falsch typisierte Arrays/Objekte in einem gespeicherten Stand.
 *  Gibt einen NEUEN Stand zurück; die Eingabe bleibt unverändert. */
export function normalizeStored<T extends object>(store: T): T {
  if (!store || typeof store !== "object") return store;
  const s = { ...store } as Record<string, unknown>;

  // Erwartete Arrays auf der obersten Ebene
  for (const key of ["history", "favorites", "customRoutines", "blocked"]) {
    if (!Array.isArray(s[key])) s[key] = [];
  }

  if (s.gym && typeof s.gym === "object" && !Array.isArray(s.gym)) {
    const gym = { ...(s.gym as Record<string, unknown>) };
    for (const key of GYM_ARRAYS) {
      if (!Array.isArray(gym[key])) gym[key] = [];
    }
    for (const key of GYM_OBJECTS) {
      if (gym[key] === null || typeof gym[key] !== "object" || Array.isArray(gym[key])) gym[key] = {};
    }
    s.gym = gym;
  }

  return s as T;
}

/** Ist ein Wert ein brauchbares Array? (für Aufrufer, die nur eine Liste brauchen) */
export function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}
