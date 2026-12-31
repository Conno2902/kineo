// App-Badge (Zahl am Symbol): nativ über @capawesome/capacitor-badge, im Browser über
// navigator.setAppBadge (installierte PWA). Fehlt beides: stiller No-op.
import { IS_NATIVE } from "@/lib/platform";

interface Plugin { set(o: { count: number }): Promise<void>; clear(): Promise<void> }

async function plugin(): Promise<Plugin | null> {
  if (!IS_NATIVE) return null;
  try {
    const mod = await import("@capawesome/capacitor-badge");
    return (mod as unknown as { Badge: Plugin }).Badge;
  } catch { return null; }
}

export async function setBadge(n: number): Promise<void> {
  const count = Math.max(0, Math.floor(n));
  const p = await plugin();
  if (p) {
    try { if (count > 0) await p.set({ count }); else await p.clear(); return; } catch { /* weiter */ }
  }
  const nav = typeof navigator === "undefined" ? undefined : (navigator as unknown as { setAppBadge?: (n?: number) => Promise<void>; clearAppBadge?: () => Promise<void> });
  try {
    if (count > 0) await nav?.setAppBadge?.(count); else await nav?.clearAppBadge?.();
  } catch { /* nicht unterstützt */ }
}
