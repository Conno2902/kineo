// Daten auf dem Gerät schützen (vor allem in der Web-Ausgabe ohne Konto):
// • dauerhafte Speicherung beim Browser beantragen (sonst darf er bei Platzmangel löschen),
// • Hinweis „Zum Home-Bildschirm“ (iPhone: Safari löscht Daten von Webseiten nach 7 Tagen ohne Besuch, Home-Bildschirm-Apps nicht),
// • vollständige Sicherung als Datei (Verlauf, Studio, Profil UND Einstellungen) – teilen/speichern und wieder einspielen,
// • Erinnerung an die Sicherung, wenn kein Geräte-Sync läuft.
import { applyAppearance, readAppearance } from "@/lib/appearance";
import { IS_WEB } from "@/lib/platform";
import { SHARED_KEYS } from "@/lib/onedrive-sync";

const LAST = "kineo:lastBackup";
const SNOOZE = "kineo:backupSnooze";
const PERSIST = "kineo:persistAsked";
const DAY = 86_400_000;
/** Erinnerung an die Sicherung: frühestens so lange nach der letzten. */
export const BACKUP_EVERY_DAYS = 14;

const get = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* Speicher gesperrt */ } };

/* ───────── Sicherung ───────── */

export interface BackupInfo { v: 1; app: "kineo"; at: string; settings: Record<string, string | null> }

/** Einstellungen, die zur Person gehören (Stimme, Töne, Aussehen, Zeiten …) – dieselben wie beim Geräte-Sync. */
export function readSettings(): Record<string, string | null> {
  const o: Record<string, string | null> = {};
  for (const k of SHARED_KEYS) o[k] = get(k);
  return o;
}

/** Sicherung als Text. Die Daten stehen wie bisher oben (ältere Versionen können sie weiter einspielen), Einstellungen unter „kineoBackup“. */
export function buildBackup(store: object, settings: Record<string, string | null>, at = new Date()): string {
  const info: BackupInfo = { v: 1, app: "kineo", at: at.toISOString(), settings };
  return JSON.stringify({ ...store, kineoBackup: info }, null, 2);
}

/** Liest eine Sicherung (auch ältere ohne Einstellungen). Wirft bei fremden Dateien. */
export function parseBackup(text: string): { store: Record<string, unknown>; settings?: Record<string, string | null>; at?: string } {
  const data = JSON.parse(text.replace(/^\uFEFF/, "")) as Record<string, unknown> | null;
  if (!data || typeof data !== "object" || Array.isArray(data) || !("profile" in data) || !Array.isArray(data.history)) throw new Error("format");
  const { kineoBackup, ...store } = data;
  const info = kineoBackup && typeof kineoBackup === "object" ? kineoBackup as Partial<BackupInfo> : undefined;
  let settings: Record<string, string | null> | undefined;
  if (info?.settings && typeof info.settings === "object") {
    const raw = info.settings as Record<string, unknown>;
    settings = Object.fromEntries(SHARED_KEYS.filter((k) => typeof raw[k] === "string" || raw[k] === null).map((k) => [k, raw[k] as string | null]));
  }
  return { store, settings, at: typeof info?.at === "string" ? info.at : undefined };
}

/** Spielt gesicherte Einstellungen ein. Gibt die Zahl der geänderten Einstellungen zurück. */
export function applySettings(values: Record<string, string | null>): number {
  let n = 0;
  for (const [k, v] of Object.entries(values)) {
    if (!(SHARED_KEYS as readonly string[]).includes(k) || get(k) === v) continue;
    try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); n++; } catch { /* voll */ }
  }
  if (n) {
    applyAppearance(readAppearance());
    window.dispatchEvent(new Event("kineo:look"));
    window.dispatchEvent(new Event("kineo-settings"));
  }
  return n;
}

export const lastBackup = (): string | null => get(LAST);
const isPhone = () => /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** Sicherung speichern: auf dem Handy über „Teilen“ (In Dateien sichern, iCloud, Mail …), sonst als Download.
 *  Gibt false zurück, wenn die Person abgebrochen hat. */
export async function saveBackup(store: object): Promise<boolean> {
  const now = new Date();
  const json = buildBackup(store, readSettings(), now);
  const name = `kineo-sicherung-${now.toISOString().slice(0, 10)}.json`;
  const file = typeof File === "function" ? new File([json], name, { type: "application/json" }) : null;
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (file && isPhone() && typeof nav.share === "function" && nav.canShare?.({ files: [file] })) {
    try { await nav.share({ files: [file], title: name }); set(LAST, now.toISOString()); return true; }
    catch (e) { if ((e as Error)?.name === "AbortError") return false; /* sonst: Download versuchen */ }
  }
  const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.rel = "noopener";
  document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  set(LAST, now.toISOString());
  return true;
}

/** Reine Regel (testbar): Soll an eine Sicherung erinnert werden? Nur ohne Geräte-Sync und erst, wenn es etwas zu verlieren gibt. */
export function backupDue(o: { web: boolean; syncOn: boolean; items: number; now: number; last?: string | null; snooze?: string | null }): boolean {
  if (!o.web || o.syncOn || o.items < 3) return false;
  if (o.snooze && Date.parse(o.snooze) > o.now) return false;
  const last = o.last ? Date.parse(o.last) : NaN;
  return Number.isNaN(last) || o.now - last > BACKUP_EVERY_DAYS * DAY;
}
export function backupReminderDue(syncOn: boolean, items: number): boolean {
  return backupDue({ web: IS_WEB, syncOn, items, now: Date.now(), last: get(LAST), snooze: get(SNOOZE) });
}
/** „Später“: eine Woche Ruhe. */
export function snoozeBackup(days = 7) { set(SNOOZE, new Date(Date.now() + days * DAY).toISOString()); }

/* ───────── Dauerhafte Speicherung ───────── */

/** Ist der Speicher dieses Browsers als dauerhaft markiert? null = unbekannt (Browser kann es nicht melden). */
export async function storageProtected(): Promise<boolean | null> {
  try { return navigator.storage?.persisted ? await navigator.storage.persisted() : null; } catch { return null; }
}

/** Bittet den Browser, Kineos Daten nicht automatisch zu löschen. Höchstens einmal pro Woche fragen (Firefox zeigt eine Rückfrage). */
export async function ensurePersistentStorage(): Promise<boolean | null> {
  try {
    const s = navigator.storage;
    if (!s?.persist || !s.persisted) return null;
    if (await s.persisted()) return true;
    const asked = Date.parse(get(PERSIST) ?? "");
    if (!Number.isNaN(asked) && Date.now() - asked < 7 * DAY) return false;
    set(PERSIST, new Date().toISOString());
    return await s.persist();
  } catch { return null; }
}

/* ───────── Als App auf den Startbildschirm ───────── */

export const isIos = (): boolean => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
export const isMobile = (): boolean => isPhone();
export function isStandalone(): boolean {
  try { return window.matchMedia?.("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true; }
  catch { return false; }
}

/** Chrome/Edge/Samsung Internet bieten „App installieren“ an – wir merken uns das Angebot und zeigen einen eigenen Knopf. */
type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
let deferred: InstallPrompt | null = null;
const subs = new Set<() => void>();
if (IS_WEB && typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e as InstallPrompt; subs.forEach((f) => f()); });
  window.addEventListener("appinstalled", () => { deferred = null; subs.forEach((f) => f()); });
}
export const canInstall = (): boolean => !!deferred;
export function onInstallChange(f: () => void): () => void { subs.add(f); return () => { subs.delete(f); }; }
/** Zeigt die Installations-Abfrage des Browsers. true = installiert. */
export async function promptInstall(): Promise<boolean> {
  const d = deferred;
  if (!d) return false;
  deferred = null; subs.forEach((f) => f());
  try { await d.prompt(); return (await d.userChoice).outcome === "accepted"; } catch { return false; }
}
