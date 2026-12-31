// Native Erinnerungen für die App-Hülle (Capacitor).
//
// Im Browser können Erinnerungen nur laufen, solange er offen ist (siehe reminders.ts).
// In der nativen Hülle plant das Betriebssystem die Benachrichtigung – sie kommt auch,
// wenn die App geschlossen ist. Kein Server, keine Anmeldung: die Termine bleiben im Gerät.
//
// Diese Datei wird nur geladen, wenn die App in der Hülle läuft (isNative()).

import { Capacitor } from "@capacitor/core";

export const isNative = (): boolean => {
  try { return Capacitor.isNativePlatform(); } catch { return false; }
};

interface LocalNotificationsPlugin {
  checkPermissions(): Promise<{ display: "granted" | "denied" | "prompt" }>;
  requestPermissions(): Promise<{ display: "granted" | "denied" | "prompt" }>;
  schedule(o: { notifications: { id: number; title: string; body: string; schedule?: { at?: Date; allowWhileIdle?: boolean }; extra?: Record<string, unknown> }[] }): Promise<unknown>;
  cancel(o: { notifications: { id: number }[] }): Promise<void>;
}

async function plugin(): Promise<LocalNotificationsPlugin | null> {
  if (!isNative()) return null;
  try {
    const mod = await import("@capacitor/local-notifications");
    return (mod as unknown as { LocalNotifications: LocalNotificationsPlugin }).LocalNotifications;
  } catch { return null; }
}

/** Stabile Nummer aus der Text-Kennung (die Hülle braucht Zahlen). */
function numId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h % 2000000000) + 1;
}

export async function nativePermission(): Promise<"granted" | "denied" | "prompt" | "unsupported"> {
  const p = await plugin();
  if (!p) return "unsupported";
  try {
    const r = await p.checkPermissions();
    if (r.display === "granted") return "granted";
    if (r.display === "denied") return "denied";
    const q = await p.requestPermissions();
    return q.display;
  } catch { return "unsupported"; }
}

export async function nativeSchedule(id: string, at: number, title: string, body: string, url?: string): Promise<boolean> {
  const p = await plugin();
  if (!p) return false;
  try {
    const perm = await p.checkPermissions();
    if (perm.display !== "granted") { const q = await p.requestPermissions(); if (q.display !== "granted") return false; }
    await p.schedule({ notifications: [{ id: numId(id), title, body, schedule: { at: new Date(at), allowWhileIdle: true }, extra: url ? { url } : {} }] });
    return true;
  } catch { return false; }
}

export async function nativeCancel(id: string): Promise<void> {
  const p = await plugin();
  if (!p) return;
  try { await p.cancel({ notifications: [{ id: numId(id) }] }); } catch { /* egal */ }
}

export async function nativeNotifyNow(title: string, body: string): Promise<boolean> {
  const p = await plugin();
  if (!p) return false;
  try {
    const perm = await p.checkPermissions();
    if (perm.display !== "granted") { const q = await p.requestPermissions(); if (q.display !== "granted") return false; }
    await p.schedule({ notifications: [{ id: numId(`now-${Date.now()}`), title, body }] });
    return true;
  } catch { return false; }
}
