// Benachrichtigungen der Web-Ausgabe.
//
// Was zuverlässig geht, in dieser Reihenfolge:
//   1. Kalender-Termin mit Erinnerung  → meldet auch bei geschlossenem Browser (Outlook-App).
//      Das ist der einzige Weg, der ohne Server wirklich zuverlässig ist.
//   2. Service Worker + lokale Benachrichtigung → meldet, solange der Browser läuft,
//      auch wenn der Tab im Hintergrund ist. Kein Server, keine Datenübertragung.
//   3. Reine Seiten-Benachrichtigung → nur bei offenem Tab.
//
// Was bewusst NICHT geht: Push bei geschlossenem Browser. Das bräuchte einen Push-Server
// mit gespeicherter Anmeldung – gegen die Grundentscheidung dieser App (keine Nutzerdaten
// auf fremden Servern). Die App sagt das offen, statt es zu versprechen.
//
// iOS: Safari erlaubt Benachrichtigungen nur für installierte PWAs, ohne Push-Server aber
// keine Hintergrund-Trigger. Dort ist der Kalender-Termin der Weg.
//
// Native Hülle (IS_NATIVE): das Betriebssystem plant die Benachrichtigung – sie kommt
// auch bei geschlossener App. Die Termine bleiben im Gerät, kein Server.
import { IS_NATIVE } from "@/lib/platform";

export type ReminderChannel = "kalender" | "benachrichtigung" | "nur-seite";

/** Was kann dieses Gerät? Rein, damit testbar (qa/reminder-check.ts). */
export interface ReminderAbility {
  serviceWorker: boolean;
  notifications: boolean;
  permission: NotificationPermission | "unsupported";
  ios: boolean;
  standalone: boolean;
}

export function detectAbility(): ReminderAbility {
  const hasSW = typeof navigator !== "undefined" && "serviceWorker" in navigator;
  const hasNotif = typeof Notification !== "undefined";
  const ios = typeof navigator !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent);
  const standalone = typeof window !== "undefined" &&
    (window.matchMedia?.("(display-mode: standalone)")?.matches ?? false);
  let permission: ReminderAbility["permission"] = "unsupported";
  try { if (hasNotif) permission = Notification.permission; } catch { permission = "unsupported"; }
  return { serviceWorker: hasSW, notifications: hasNotif, permission, ios, standalone };
}

/**
 * Reine Regel: welcher Kanal ist der beste verfügbare?
 * Kalender wird nicht hier entschieden (das hängt von der Zustimmung des Nutzers ab),
 * deshalb liefert diese Funktion nur den Benachrichtigungsweg.
 */
export function bestChannel(a: ReminderAbility): ReminderChannel {
  // iOS ohne installierte PWA: Safari zeigt keine Benachrichtigungen – ehrlich „nur Seite".
  if (a.ios && !a.standalone) return "nur-seite";
  if (!a.notifications || a.permission === "denied") return "nur-seite";
  if (a.serviceWorker && a.permission === "granted") return "benachrichtigung";
  if (a.permission === "granted") return "benachrichtigung";
  return "nur-seite";
}

/** Erklärt in einem Satz, was auf diesem Gerät zu erwarten ist. */
export function explainChannel(c: ReminderChannel, a: ReminderAbility): string {
  if (c === "benachrichtigung") return "Erinnerungen erscheinen auch, wenn der Tab im Hintergrund ist.";
  if (c === "nur-seite" && a.ios && !a.standalone) {
    return "Auf dem iPhone erscheinen Benachrichtigungen erst, wenn Kineo auf dem Startbildschirm liegt. Zuverlässig ist der Kalender-Termin.";
  }
  if (c === "nur-seite") return "Erinnerungen erscheinen nur, solange Kineo geöffnet ist. Für zuverlässige Hinweise den Kalender-Termin nutzen.";
  return "Erinnerungen erscheinen, solange Kineo geöffnet ist.";
}

let reg: ServiceWorkerRegistration | null = null;

/** Registriert den Worker (idempotent, still bei Fehlern). */
export async function ensureWorker(): Promise<ServiceWorkerRegistration | null> {
  if (reg) return reg;
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
  try {
    reg = await navigator.serviceWorker.register("./sw.js", { scope: "./" });
    return reg;
  } catch { return null; }
}

/** Bittet den Worker, die Übungsbilder in den Cache zu legen (still, im Hintergrund). */
export async function cacheMediaForOffline(): Promise<void> {
  try {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return; // Datensparmodus: nichts ungefragt nachladen
    const r = await ensureWorker();
    const send = () => (r?.active ?? navigator.serviceWorker.controller)?.postMessage({ type: "kineo:cache-media" });
    if (r?.active) send(); else navigator.serviceWorker.ready.then(() => { send(); }).catch(() => undefined);
  } catch { /* kein Worker – App bleibt nutzbar */ }
}

/** Meldet, wenn eine neue Fassung bereitliegt: der neue Worker hat installiert und wartet
 *  (kein automatisches Übernehmen, damit eine laufende Sitzung ihre Dateien noch laden kann). */
export function watchForUpdate(onReady: () => void): () => void {
  try {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return () => undefined;
    let fired = false;
    const fire = () => { if (fired) return; fired = true; onReady(); };
    const check = (r: ServiceWorkerRegistration | null) => {
      if (r?.waiting && navigator.serviceWorker.controller) fire();
    };
    let reg: ServiceWorkerRegistration | null = null;
    /** Ein Worker, der gerade installiert, wird auf „installed“ (wartend) geprüft. */
    const watch = (w: ServiceWorker | null) => {
      if (!w) return;
      const onChange = () => { if (w.state === "installed") check(reg); };
      w.addEventListener("statechange", onChange);
      onChange();
    };
    const onUpdate = () => watch(reg?.installing ?? null);
    void ensureWorker().then((r) => {
      reg = r;
      if (!r) return;
      watch(r.installing);
      check(r);
      r.addEventListener("updatefound", onUpdate);
    });
    const onController = () => { if (reg?.waiting) fire(); };
    navigator.serviceWorker.addEventListener("controllerchange", onController);
    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", onController);
      reg?.removeEventListener("updatefound", onUpdate);
    };
  } catch {
    return () => undefined;
  }
}

/** Bestätigt das Update: der wartende Worker übernimmt, die Seite lädt neu. */
export function applyUpdate(): void {
  try {
    void ensureWorker().then((r) => {
      if (r?.waiting) r.waiting.postMessage({ type: "kineo:apply-update" });
      else reloadForUpdate();
    });
  } catch { reloadForUpdate(); }
}

/** Lädt die Seite neu, damit die neue Fassung greift. */
export function reloadForUpdate(): void {
  try { window.location.reload(); } catch { /* nicht änderbar */ }
}

/** Fragt die Erlaubnis an (nur nach einem Klick des Nutzers aufrufen). */
export async function askPermission(): Promise<ReminderAbility["permission"]> {
  if (typeof Notification === "undefined") return "unsupported";
  try {
    if (Notification.permission === "granted") return "granted";
    return await Notification.requestPermission();
  } catch { return "denied"; }
}

/** Zuletzt gemeldete Genauigkeit der nativen Planung – für den Hinweis in der Oberfläche. */
export type ReminderPrecision = "exact" | "inexact" | null;
let lastPrecision: ReminderPrecision = null;
export const reminderPrecision = (): ReminderPrecision => lastPrecision;
/** Erklärtext, wenn das System nur ungefähre Zustellung erlaubt (Android 14+ ohne Alarm-Recht). */
export const PRECISION_HINT = "Dein Gerät erlaubt Kineo keine Weckzeiten auf die Minute. Erinnerungen können um einige Minuten abweichen. Unter Einstellungen › Apps › Kineo › Wecker und Erinnerungen lässt sich das ändern.";

/** Plant eine Erinnerung im Worker. Fällt still zurück, wenn kein Worker da ist. */
export async function scheduleReminder(id: string, at: number, title: string, body: string, url?: string): Promise<boolean> {
  // In der App-Hülle (Capacitor) plant das Betriebssystem – auch bei geschlossener App.
  if (IS_NATIVE) {
    try {
      const { scheduleExact } = await import("@/lib/native");
      const outcome = await scheduleExact(id, at, title, body, url);
      if (outcome !== "denied") { lastPrecision = outcome; return true; }
    } catch { /* Hülle nicht verfügbar: weiter mit dem Browser-Weg */ }
  }
  const r = await ensureWorker();
  if (!r?.active) {
    // Worker noch nicht aktiv (erste Registrierung): über die Registrierung senden, sobald bereit.
    navigator.serviceWorker?.ready.then((ready) => {
      ready.active?.postMessage({ type: "kineo:schedule", id, at, title, body, url });
    }).catch(() => undefined);
    return false;
  }
  r.active.postMessage({ type: "kineo:schedule", id, at, title, body, url });
  return true;
}

/** Nimmt eine geplante Erinnerung zurück. */
export async function cancelReminder(id: string): Promise<void> {
  if (IS_NATIVE) {
    try { const { cancelScheduled } = await import("@/lib/native"); await cancelScheduled(id); } catch { /* egal */ }
  }
  const r = reg ?? (await ensureWorker());
  r?.active?.postMessage({ type: "kineo:cancel", id });
}

/** Zeigt sofort eine Benachrichtigung (für Tests und „jetzt erinnern"). */
export async function notifyNow(title: string, body: string, url?: string): Promise<boolean> {
  if (IS_NATIVE) {
    try { const native = await import("@/lib/native"); if (await native.notifyNow(title, body)) return true; } catch { /* egal */ }
  }
  const r = await ensureWorker();
  if (r?.active) { r.active.postMessage({ type: "kineo:notify-now", id: "now", title, body, url }); return true; }
  try {
    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      new Notification(title, { body, icon: "./icon-192.png" });
      return true;
    }
  } catch { /* nicht erlaubt */ }
  return false;
}
