// Datenschema-Versionierung: sorgt dafür, dass ein gespeicherter Stand einer älteren
// App-Version beim Öffnen sauber weiterläuft – auch dann, wenn die Web-Ausgabe über
// Monate auf demselben Gerät benutzt und zwischendurch aktualisiert wird.
//
// Regeln:
//  • Jede Erhöhung von SCHEMA bekommt einen Schritt in MIGRATIONS.
//  • Ein Schritt ist rein (Eingabe → Ausgabe) und wird nur vorwärts angewandt.
//  • Unbekannte, zu neue Stände werden NICHT verworfen: sie laufen weiter, damit eine
//    versehentlich neuere Version die Daten nicht zerstört.
//  • Fehlende Felder füllt immer der übergebene Standardstand, damit ein altes
//    Dokument nie halb initialisiert ist.

/** Aktuelle Fassung des gespeicherten Stands (`movelet:v1`). */
export const SCHEMA = 2;

/** Standard-Pausenzeiten, wie sie die App beim ersten Start anbietet. */
const DEFAULT_TIMES = ["10:00", "13:00", "16:00"];

/** Erinnerungs-Modus: nur diese beiden Werte kennt die App. */
export type ReminderMode = "zeiten" | "intervall";

/** Nur die Felder, die die Migration anfasst. Der Rest bleibt unberührt. */
export interface Migratable {
  schema?: number;
  a11y?: { reduceMotion?: boolean; largeText?: boolean };
  reminders?: {
    on?: boolean;
    mode?: ReminderMode;
    interval?: number;
    max?: number;
    times?: string[];
    from?: string;
    to?: string;
  };
  lunch?: { on?: boolean; from?: string; to?: string };
  [key: string]: unknown;
}

type Step = (s: Migratable) => Migratable;

/**
 * Schritt von Fassung n auf n+1. Jeder Schritt muss idempotent sein, weil er bei
 * einem Abbruch mitten im Speichern erneut laufen kann.
 */
const MIGRATIONS: Record<number, Step> = {
  // 1 → 2: Frühe Stände konnten einzelne Felder der Erinnerungen und des
  //        Mittagsfensters unvollständig speichern (z. B. `reminders` ohne `mode`,
  //        wenn nur `on` gesetzt wurde, oder `lunch` ohne `to`). Das ergänzt sie,
  //        ohne gesetzte Werte anzufassen – die Anzeige bleibt dadurch vollständig.
  1: (s) => ({
    ...s,
    reminders: {
      on: false,
      mode: "zeiten" as ReminderMode,
      times: DEFAULT_TIMES,
      interval: 60,
      max: 4,
      from: "08:30",
      to: "17:30",
      ...(s.reminders ?? {}),
    },
    lunch: { on: true, from: "12:00", to: "13:00", ...(s.lunch ?? {}) },
  }),
};

export interface MigrateResult<T> {
  store: T;
  /** Fassung vor der Migration (undefined = unversioniert). */
  from: number | undefined;
  /** Fassung nach der Migration. */
  to: number;
  /** Wurde tatsächlich etwas verändert? */
  changed: boolean;
  /** Der Stand stammt aus einer neueren App-Version – nur lesen, nicht zurückschreiben. */
  future: boolean;
}

/**
 * Bringt einen gespeicherten Stand auf SCHEMA. `defaults` wird vorher
 * daruntergelegt, damit fehlende Felder nie halb initialisiert sind.
 */
export function migrateStored<T extends object>(
  raw: Partial<T> | null | undefined,
  defaults: T,
  target: number = SCHEMA,
): MigrateResult<T> {
  // Reihenfolge: Standardwerte → gespeicherter Stand → Migrationsschritte.
  // So kann kein Schritt ein Feld übersehen, das der Standardstand schon füllt,
  // und der gespeicherte Stand gewinnt immer gegen den Standard.
  const merged = { ...defaults, ...(raw ?? {}) } as T & Migratable;
  const rawSchema = (raw as Migratable | null | undefined)?.schema;
  const from = typeof rawSchema === "number" ? rawSchema : undefined;

  // Zukunft: nicht anfassen. Die App läuft damit weiter, das Speichern
  // überschreibt aber keinen neueren Stand (siehe shouldPersist).
  if (from !== undefined && from > target) {
    return { store: merged as T, from, to: from, changed: false, future: true };
  }

  let current: Migratable = merged;
  let v = from ?? 1;
  while (v < target) {
    const step = MIGRATIONS[v];
    // Ein fehlender Schritt ist ein Programmierfehler; lieber nichts tun als raten.
    if (!step) break;
    current = step(current);
    v += 1;
  }
  current.schema = v;
  return { store: current as T, from, to: v, changed: from !== v, future: false };
}

/**
 * Darf dieser Stand zurückgeschrieben werden? Nein, wenn er aus einer neueren
 * App-Version stammt – sonst würde ein alter Tab einen neuen Stand überschreiben.
 */
export function shouldPersist(r: { future: boolean }): boolean {
  return !r.future;
}
