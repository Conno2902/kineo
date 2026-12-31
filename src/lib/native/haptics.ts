// Haptik: nativ über @capacitor/haptics (auch iPhone), im Browser navigator.vibrate (nur Android).
// Alle Aufrufer gehen über `impact`/`vibratePattern`; die Einstellung (an/aus) prüfen sie selbst.
import { IS_NATIVE } from "@/lib/platform";

export type ImpactStyle = "light" | "medium" | "heavy";

interface Plugin {
  impact(o: { style: "LIGHT" | "MEDIUM" | "HEAVY" }): Promise<void>;
  vibrate(o?: { duration?: number }): Promise<void>;
}

let cached: Promise<Plugin | null> | null = null;
function plugin(): Promise<Plugin | null> {
  if (!IS_NATIVE) return Promise.resolve(null);
  if (!cached) {
    cached = import("@capacitor/haptics")
      .then((m) => (m as unknown as { Haptics: Plugin }).Haptics)
      .catch(() => null);
  }
  return cached;
}

/** Ist irgendeine Haptik möglich? Nativ immer; im Browser nur mit navigator.vibrate. */
export const hapticsAvailable = (): boolean =>
  IS_NATIVE || (typeof navigator !== "undefined" && typeof navigator.vibrate === "function");

/** Ein einzelner Impuls. Browser-Rückfall: kurze Vibration je Stärke. */
export async function impact(style: ImpactStyle = "light"): Promise<void> {
  const p = await plugin();
  if (p) {
    try { await p.impact({ style: style === "heavy" ? "HEAVY" : style === "medium" ? "MEDIUM" : "LIGHT" }); return; } catch { /* weiter */ }
  }
  const ms = style === "heavy" ? 40 : style === "medium" ? 24 : 12;
  try { navigator.vibrate?.(ms); } catch { /* nicht unterstützt */ }
}

/** Ein Muster (ms an/aus/an …). Nativ wird die Gesamtdauer der Ein-Phasen vibriert. */
export async function vibratePattern(pattern: number | number[]): Promise<void> {
  const p = await plugin();
  if (p) {
    const arr = Array.isArray(pattern) ? pattern : [pattern];
    const on = arr.filter((_, i) => i % 2 === 0).reduce((a, b) => a + b, 0);
    try { await p.vibrate({ duration: Math.max(10, Math.min(on, 1000)) }); return; } catch { /* weiter */ }
  }
  try { navigator.vibrate?.(pattern); } catch { /* nicht unterstützt */ }
}
