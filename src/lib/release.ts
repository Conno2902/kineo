// App-Fassung und Änderungsprotokoll: eine Stelle für „Was ist neu?" und den App-Stand.
//
// Die Versionsnummer steht hier bewusst als Konstante (vite.config/tsconfig sind geschützte
// Vorlagen und dürfen nicht angefasst werden). qa/release-check.ts prüft, dass APP_VERSION
// mit package.json übereinstimmt – so kann keine der beiden Stellen auseinanderlaufen.
//
// Der Kanal (Beta/Stabil) kommt zur Laufzeit aus kineo-web.json (Feld `channel`): eine
// laufende Seite lässt sich damit ohne neuen Build von Beta auf Stabil schalten.

export type ReleaseChannel = "beta" | "stable";

export const APP_VERSION = "16.0.0-rc.1";

/** Zielversion ohne Vorabkennung: "16.0.0-rc.1" → "16.0.0". */
export const baseVersion = (v: string = APP_VERSION): string => v.split("-")[0];

/** Was sich in dieser Fassung geändert hat – neueste zuerst, kurz in Klartext. */
export interface ReleaseNote {
  version: string;
  at: string;
  title: string;
  items: string[];
}
export const RELEASES: ReleaseNote[] = [
  {
    version: "16.0.0",
    at: "2026-12-31",
    title: "Native App: Android, iOS, Auslieferung aus GitHub",
    items: [
      "Kineo läuft als native App (Android jetzt, iOS vorbereitet) – Erinnerungen kommen auch bei geschlossener App.",
      "Ansagen laufen bei gesperrtem Bildschirm weiter; Haptik je Wiederholung auch am iPhone.",
      "Veröffentlichung in einem Schritt: Web-Ausgabe, Android-Paket und Aktualisierung ohne Store-Durchlauf.",
    ],
  },
  {
    version: "15.2.0",
    at: "2026-12-27",
    title: "Lizenzmodell, Härtung im Browser-Speicher",
    items: [
      "Lizenzschlüssel: Zusatzfunktionen offline freischalten (Profil › Lizenz).",
      "Läuft auch, wenn der Browser keinen dauerhaften Speicher erlaubt (Notlösung im Arbeitsspeicher).",
      "Speicher voll wird gemeldet statt verschluckt; zwei offene Tabs überschreiben sich nicht mehr.",
      "Hosten ohne Rewrite-Regeln: 404-Fallback liegt im Paket.",
    ],
  },
  {
    version: "15.1.0",
    at: "2026-12-27",
    title: "Beta: eigenständig, offline, mit Update-Hinweis",
    items: [
      "Läuft nach dem ersten Öffnen auch ohne Netz (Übungsbilder werden still nachgeladen).",
      "Neue Fassungen kommen an: Hinweis „Neue Fassung ist bereit“ mit Knopf „Neu laden“.",
      "Verknüpfungen auf dem Startbildschirm: 3 Min Pause, Studio-Training, Fortschritt.",
      "Installation als App auch am Rechner (Chrome/Edge: App installieren).",
      "Alle 448 Übungen mit Fotopaar; Studio-Bewegung jetzt auch in der Prüfung.",
    ],
  },
  {
    version: "15.0.0",
    at: "2026-12-25",
    title: "Studio-Bilder fertig",
    items: [
      "310 Studio-Übungen mit Fotopaar, 3D-Standbilder entfernt.",
      "Bewegungsstarke Paare neu gebaut (G-44, G-52, G-95).",
    ],
  },
];

/** Kurzbeschreibung des App-Stands für Rückmeldungen (z. B. „15.1.0 · Beta · 27.12.2026"). */
export function standLabel(channel: ReleaseChannel = "stable", version = APP_VERSION, at = RELEASES[0]?.at ?? ""): string {
  return [version, channel === "beta" ? "Beta" : "", at].filter(Boolean).join(" · ");
}

/** Hat die Person den Hinweis „Was ist neu?" schon für diese Fassung gesehen? */
const SEEN = "kineo:seenVersion";
export function whatsNewDue(now = APP_VERSION): boolean {
  try { return localStorage.getItem(SEEN) !== now; } catch { return false; }
}
export function markWhatsNewSeen(now = APP_VERSION): void {
  try { localStorage.setItem(SEEN, now); } catch { /* voll */ }
}
/** Aktueller Eintrag des Protokolls (leer, wenn keiner zur Version passt). */
export function currentRelease(version = APP_VERSION): ReleaseNote | undefined {
  const target = baseVersion(version);
  return RELEASES.find((r) => r.version === target);
}
