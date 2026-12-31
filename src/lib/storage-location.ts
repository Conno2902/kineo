// Wo liegt die Sync-Datei? Die Person wählt einmal, die Wahl bleibt auf dem Gerät.
//
// Zwei Orte (siehe lib/access-scopes.ts):
//   appfolder – Spezialordner „Apps/Kineo“ in der eigenen OneDrive. Engstes Recht.
//   custom    – ein selbst gewählter Ordner. Braucht Files.ReadWrite, also die Stufe „ordner“.
//
// Rein (bis auf localStorage), damit qa/access-check.ts die Regeln prüfen kann.
import type { ScopeTier } from "@/lib/access-scopes";

export type StorageLocation =
  | { kind: "appfolder" }
  | { kind: "custom"; path: string };

const KEY = "kineo:storageLocation";
/** Vorgabe: der enge App-Ordner. Niemand muss etwas wählen, um zu starten. */
export const DEFAULT_LOCATION: StorageLocation = { kind: "appfolder" };

/** Rein: Prüft und normalisiert eine Ordnerangabe. Gibt null zurück, wenn sie unbrauchbar ist. */
export function normalizePath(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;
  // Nur Pfade in der eigenen OneDrive: kein Laufwerksname, kein „..“, keine URL.
  if (/^https?:/i.test(s) || s.includes("..") || s.includes("\\")) return null;
  const parts = s.split("/").map((p) => p.trim()).filter(Boolean);
  if (!parts.length) return null;
  // Ein Dateiname ist kein Ordner: Kineo legt seine Datei selbst an.
  if (/\.[a-z0-9]{1,5}$/i.test(parts[parts.length - 1])) return null;
  return `/${parts.join("/")}`;
}

/** Ist die Angabe ein gültiger, wählbarer Ordner? */
export function isValidLocation(loc: StorageLocation): boolean {
  return loc.kind === "appfolder" || normalizePath(loc.path) !== null;
}

/** Liest die gespeicherte Wahl; fällt auf die Vorgabe zurück, wenn sie unbrauchbar ist. */
export function storageLocation(): StorageLocation {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_LOCATION;
    const v = JSON.parse(raw) as StorageLocation;
    if (v?.kind === "appfolder") return DEFAULT_LOCATION;
    if (v?.kind === "custom") {
      const p = normalizePath(v.path);
      if (p) return { kind: "custom", path: p };
    }
  } catch { /* Speicher gesperrt oder defekt */ }
  return DEFAULT_LOCATION;
}

export function setStorageLocation(loc: StorageLocation): void {
  try { localStorage.setItem(KEY, JSON.stringify(loc)); } catch { /* egal */ }
}

export function clearStorageLocation(): void {
  try { localStorage.removeItem(KEY); } catch { /* egal */ }
}

/** Welche Stufe braucht dieser Speicherort? Der App-Ordner steckt in der Basis. */
export function tierForLocation(loc: StorageLocation): ScopeTier | null {
  return loc.kind === "custom" ? "ordner" : null;
}

/** Kurztext für die Anzeige. */
export function describeLocation(loc: StorageLocation): string {
  return loc.kind === "appfolder" ? "Kineo-Ordner (Apps/Kineo)" : `Eigener Ordner: ${loc.path}`;
}

/** Hat sich der Ort geändert? Dann muss neu gelesen werden, nicht gemischt. */
export function locationChanged(a: StorageLocation, b: StorageLocation): boolean {
  if (a.kind !== b.kind) return true;
  if (a.kind === "custom" && b.kind === "custom") return a.path !== b.path;
  return false;
}
