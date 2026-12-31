// Zugriffsstufen (Scopes) für die Web-Ausgabe.
//
// Warum gestuft: Ein Nutzer soll nur einwilligen, was er tatsächlich nutzt.
// Wer nur Pausen macht, braucht keinen Kalender-Zugriff. Wer den Sync will,
// aber keinen Kalender, bekommt keinen Kalender-Dialog.
//
// Microsoft-Regel, die die Stufung trägt: Ein neuer Zustimmungsdialog ist nur
// nötig, wenn ein Scope hinzukommt. Bereits erteilte Scopes gelten weiter, und
// `prompt=none` funktioniert, solange die Microsoft-Sitzung im Browser gilt.
// Deshalb ist die Erweiterung „Basis → Basis+Kalender" ein einziger, kurzer
// Dialog – kein zweiter Anmeldevorgang.
//
// Rein (keine Netzwerkzugriffe), damit qa/access-check.ts es prüfen kann.

/** Die drei Stufen. Reihenfolge = aufsteigender Vertrauensbedarf. */
export type ScopeTier = "basis" | "kalender" | "ordner";

/**
 * Was jede Stufe zusätzlich anfordert.
 * `basis` ist Pflicht: ohne Profil keine Begrüßung, ohne App-Ordner kein Sync.
 */
export const TIER_SCOPES: Record<ScopeTier, readonly string[]> = {
  basis: ["openid", "profile", "offline_access", "User.Read", "Files.ReadWrite.AppFolder"],
  kalender: ["Calendars.ReadWrite"],
  ordner: ["Files.ReadWrite"],
};

/** Immer angeforderte Stufen – sie tragen die App selbst. */
export const BASE_TIERS: readonly ScopeTier[] = ["basis"];

/** Alle Stufen in Anzeigereihenfolge. */
export const ALL_TIERS: readonly ScopeTier[] = ["basis", "kalender", "ordner"];

/**
 * Baut den Scope-String aus den gewünschten Stufen.
 * Dedupliziert und hält die Reihenfolge stabil (Microsoft vergleicht Strings).
 */
export function scopesFor(tiers: readonly ScopeTier[]): string {
  const want = new Set<ScopeTier>([...BASE_TIERS, ...tiers]);
  const out: string[] = [];
  const seen = new Set<string>();
  for (const tier of ALL_TIERS) {
    if (!want.has(tier)) continue;
    for (const s of TIER_SCOPES[tier]) {
      if (!seen.has(s)) { seen.add(s); out.push(s); }
    }
  }
  return out.join(" ");
}

/** Welche Stufen fehlen gegenüber den gewünschten? Leer = alles bereits erteilt. */
export function missingTiers(granted: readonly ScopeTier[] | undefined, wanted: readonly ScopeTier[]): ScopeTier[] {
  const have = new Set(granted ?? []);
  return wanted.filter((t) => !have.has(t));
}

/**
 * Liest die erteilten Stufen aus einem zurückgegebenen Scope-String
 * (space-separated, wie Microsoft ihn im Token liefert).
 * Unbekannte Scopes werden ignoriert; sie ändern nichts an der Stufung.
 */
export function tiersFromScopes(scope: string): ScopeTier[] {
  const have = new Set(scope.split(/\s+/).filter(Boolean));
  const out: ScopeTier[] = [];
  for (const tier of ALL_TIERS) {
    // Eine Stufe gilt als erteilt, wenn ALLE ihre Scopes vorhanden sind.
    if (TIER_SCOPES[tier].every((s) => have.has(s))) out.push(tier);
  }
  return out;
}

/**
 * Braucht diese Erweiterung einen neuen Dialog?
 * `prompt=none` klappt nur, wenn keine Stufe fehlt. Kurzform für den Aufrufer.
 */
export function needsConsent(granted: readonly ScopeTier[] | undefined, wanted: readonly ScopeTier[]): boolean {
  return missingTiers(granted, wanted).length > 0;
}

/** Menschliche Erklärung je Stufe – für den Einwilligungs-Dialog in der App. */
export const TIER_PURPOSE: Record<ScopeTier, { title: string; why: string; right: string }> = {
  basis: {
    title: "Anmeldung und Abgleich",
    why: "Deinen Namen für die Begrüßung, und ein eigener Kineo-Ordner in deiner OneDrive für Pausen, Workouts und Fortschritt.",
    right: "Liest und schreibt ausschließlich im Kineo-Ordner. Andere Dateien sieht Kineo nicht.",
  },
  kalender: {
    title: "Kalender",
    why: "Damit Kineo Pausen in freie Zeiten legt und keine Termine überschneidet. Zusätzlich kannst du Pausen als Termin mit Erinnerung eintragen.",
    right: "Liest nur Beginn, Ende und Frei/Gebucht-Status. Betreff, Teilnehmer und Inhalte werden verworfen.",
  },
  ordner: {
    title: "Eigener Speicherordner",
    why: "Damit du den Kineo-Ordner selbst wählen kannst – etwa in einem bestimmten OneDrive- oder SharePoint-Ordner.",
    right: "Darf Dateien in deiner OneDrive lesen und schreiben. Nur wählen, wenn du das willst; sonst genügt der Kineo-Ordner.",
  },
};
