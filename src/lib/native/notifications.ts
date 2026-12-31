// Native Erinnerungen für die App-Hülle (Capacitor, @capacitor/local-notifications).
//
// Im Browser laufen Erinnerungen nur, solange er offen ist (reminders.ts). In der Hülle
// plant das Betriebssystem – die Erinnerung kommt auch bei geschlossener App. Kein Server,
// keine Anmeldung: die Termine bleiben im Gerät.
//
// Android 14+ verweigert SCHEDULE_EXACT_ALARM standardmäßig. Dann planen wir ausdrücklich
// inexakt (Zustellung kann um Minuten abweichen) und sagen das dem Aufrufer – statt zu
// scheitern oder still zu lügen.
import { IS_NATIVE } from "@/lib/platform";

export type ScheduleOutcome = "exact" | "inexact" | "denied";

interface Perm { display: "granted" | "denied" | "prompt" | "prompt-with-rationale" }
interface ExactSetting { exact_alarm: "granted" | "denied" | "prompt" | "prompt-with-rationale" }
interface Plugin {
  checkPermissions(): Promise<Perm>;
  requestPermissions(): Promise<Perm>;
  checkExactNotificationSetting(): Promise<ExactSetting>;
  schedule(o: { notifications: { id: number; title: string; body: string; schedule?: { at?: Date; allowWhileIdle?: boolean }; isExactNotification?: boolean; extra?: Record<string, unknown> }[] }): Promise<unknown>;
  cancel(o: { notifications: { id: number }[] }): Promise<void>;
}

async function plugin(): Promise<Plugin | null> {
  if (!IS_NATIVE) return null;
  try {
    const mod = await import("@capacitor/local-notifications");
    return (mod as unknown as { LocalNotifications: Plugin }).LocalNotifications;
  } catch { return null; }
}

/** Stabile Nummer aus der Text-Kennung (die Hülle braucht Zahlen). */
export function numId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h % 2000000000) + 1;
}

async function granted(p: Plugin): Promise<boolean> {
  try {
    const r = await p.checkPermissions();
    if (r.display === "granted") return true;
    if (r.display === "denied") return false;
    return (await p.requestPermissions()).display === "granted";
  } catch { return false; }
}

/** Plant eine Erinnerung. "exact" wenn das System es erlaubt, sonst "inexact"; "denied" ohne Erlaubnis. */
export async function scheduleExact(id: string, at: number, title: string, body: string, url?: string): Promise<ScheduleOutcome> {
  const p = await plugin();
  if (!p || !(await granted(p))) return "denied";
  let exact = true;
  try { exact = (await p.checkExactNotificationSetting()).exact_alarm === "granted"; } catch { exact = false; }
  try {
    await p.schedule({ notifications: [{
      id: numId(id), title, body,
      schedule: { at: new Date(at), allowWhileIdle: true },
      // Bei Verweigerung ausdrücklich inexakt planen – sonst wirft das Plugin oder öffnet
      // ungefragt die Systemeinstellung.
      isExactNotification: exact ? true : false,
      extra: url ? { url } : {},
    }] });
    return exact ? "exact" : "inexact";
  } catch {
    // Letzter Versuch: inexakt ohne Idle-Flag.
    try {
      await p.schedule({ notifications: [{ id: numId(id), title, body, schedule: { at: new Date(at) }, isExactNotification: false, extra: url ? { url } : {} }] });
      return "inexact";
    } catch { return "denied"; }
  }
}

export async function cancelScheduled(id: string): Promise<void> {
  const p = await plugin();
  if (!p) return;
  try { await p.cancel({ notifications: [{ id: numId(id) }] }); } catch { /* egal */ }
}

export async function notifyNow(title: string, body: string): Promise<boolean> {
  const p = await plugin();
  if (!p || !(await granted(p))) return false;
  try {
    await p.schedule({ notifications: [{ id: numId(`now-${Date.now()}`), title, body, isExactNotification: false }] });
    return true;
  } catch { return false; }
}
