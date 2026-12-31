// Profile auf einem Gerät: Wer die App teilt (z. B. Familie, Testgeräte), braucht
// getrennte Daten. Bisher gab es genau einen anonymen Speicher für alle.
//
// Ein Profil ist ein eigener Satz Daten (Verlauf, Einstellungen, Körperdaten). Die
// Daten liegen weiter in localStorage – beim Umschalten wird der aktuelle Satz
// gesichert und der des Zielprofils geladen. So muss keine der 50 Dateien, die
// localStorage nutzen, umgebaut werden.
//
// Was geräteweit bleibt (nie zum Profil gehört): Anmeldung, Einwilligung, Speicherort,
// Sprache der Oberfläche, Theme der Shell – sonst müsste man sich pro Profil neu anmelden.

export const PROFILES_KEY = "kineo:profiles";
export const ACTIVE_KEY = "kineo:activeProfile";
const DATA_PREFIX = "kineo:profileData:";

/** Schlüssel, die zum Gerät gehören und beim Profilwechsel bleiben. */
export const DEVICE_KEYS = [
  "kineo:platform",
  "kineo:owner",
  "kineo:consent",
  "kineo:webWelcome",
  "kineo:webToken",
  "kineo:webAccount",
  "kineo:webReauth",
  "kineo:webSilentAt",
  "kineo:storageLocation",
  "kineo:profiles",
  "kineo:activeProfile",
  "movelet:lang",
  "movelet:theme",
] as const;

export interface ProfileInfo {
  id: string;
  name: string;
  createdAt: string;
}

/** Erlaubte Kennung: kurz, ohne Pfad- oder Sonderzeichen (wird auch Dateiname). */
export function cleanProfileId(raw: string): string | null {
  const s = raw.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{0,23}$/.test(s)) return null;
  return s;
}

/** Dateiname der Sync-Datei für ein Profil. Das erste Profil behält den alten Namen,
 *  damit bestehende Sicherungen in der OneDrive weiter gefunden werden. */
export function syncFileName(profileId: string): string {
  const id = cleanProfileId(profileId) ?? "default";
  return id === "default" ? "kineo-sync.json" : `kineo-sync-${id}.json`;
}

/** Liest die Profilliste. Fehlt sie, gibt es genau ein Profil „Standard“. */
export function readProfiles(storage: Pick<Storage, "getItem">): ProfileInfo[] {
  try {
    const raw = storage.getItem(PROFILES_KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : null;
    if (Array.isArray(list) && list.length) {
      const out = list.filter((p): p is ProfileInfo => !!p && typeof p === "object" && typeof (p as ProfileInfo).id === "string");
      if (out.length) return out;
    }
  } catch { /* kaputte Liste → Standard */ }
  return [{ id: "default", name: "Standard", createdAt: new Date().toISOString() }];
}

export function activeProfileId(storage: Pick<Storage, "getItem">): string {
  try {
    const v = cleanProfileId(storage.getItem(ACTIVE_KEY) ?? "");
    const list = readProfiles(storage);
    if (v && list.some((p) => p.id === v)) return v;
  } catch { /* egal */ }
  return "default";
}

/** Schlüssel, die zum Profil gehören (nicht die Geräte-Schlüssel). */
export function isProfileKey(key: string): boolean {
  if ((DEVICE_KEYS as readonly string[]).includes(key)) return false;
  // Die Sicherungen der Profile selbst sind kein Inhalt (sonst nisten sie ineinander).
  if (key.startsWith(DATA_PREFIX)) return false;
  return key.startsWith("movelet:") || key.startsWith("kineo:");
}

/** Alle Profil-Schlüssel im Speicher (in stabiler Reihenfolge). */
export function profileKeys(storage: Pick<Storage, "getItem" | "length" | "key">): string[] {
  const out: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k && isProfileKey(k)) out.push(k);
  }
  return out.sort();
}

/** Sichert den aktuellen Datenstand unter der Kennung des Profils. */
export function saveProfileData(storage: Storage, id: string): void {
  const snapshot: Record<string, string> = {};
  for (const k of profileKeys(storage)) {
    const v = storage.getItem(k);
    if (v !== null) snapshot[k] = v;
  }
  try { storage.setItem(DATA_PREFIX + id, JSON.stringify(snapshot)); } catch { /* voll */ }
}

/** Lädt den Datenstand eines Profils und entfernt die Daten des vorherigen.
 *  Gibt false zurück, wenn für das Ziel nichts gespeichert war (dann bleibt es leer). */
export function loadProfileData(storage: Storage, id: string): boolean {
  let snapshot: Record<string, string> | null = null;
  try {
    const raw = storage.getItem(DATA_PREFIX + id);
    snapshot = raw ? (JSON.parse(raw) as Record<string, string>) : null;
  } catch { snapshot = null; }
  for (const k of profileKeys(storage)) storage.removeItem(k);
  if (!snapshot) return false;
  for (const [k, v] of Object.entries(snapshot)) {
    if (isProfileKey(k)) storage.setItem(k, v);
  }
  return true;
}

/** Wechselt das aktive Profil: sichert den Ist-Stand, lädt den Ziel-Stand. */
export function switchProfile(storage: Storage, toId: string): boolean {
  const id = cleanProfileId(toId);
  if (!id) return false;
  const from = activeProfileId(storage);
  if (from === id) return true;
  saveProfileData(storage, from);
  loadProfileData(storage, id);
  try { storage.setItem(ACTIVE_KEY, id); } catch { /* egal */ }
  return true;
}
