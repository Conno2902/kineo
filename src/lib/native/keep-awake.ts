// Bildschirm anlassen: nativ über @capacitor-community/keep-awake, im Browser über
// die Screen Wake Lock API (wake-lock.ts behält den Browser-Weg und ruft hier zuerst an).
import { IS_NATIVE } from "@/lib/platform";

interface Plugin { keepAwake(): Promise<void>; allowSleep(): Promise<void>; isSupported(): Promise<{ isSupported: boolean }> }

async function plugin(): Promise<Plugin | null> {
  if (!IS_NATIVE) return null;
  try {
    const mod = await import("@capacitor-community/keep-awake");
    return (mod as unknown as { KeepAwake: Plugin }).KeepAwake;
  } catch { return null; }
}

/** Nativ: hält den Bildschirm an bzw. gibt ihn frei. Liefert true, wenn die Hülle es übernommen hat. */
export async function keepAwake(on: boolean): Promise<boolean> {
  const p = await plugin();
  if (!p) return false;
  try {
    if (on) await p.keepAwake(); else await p.allowSleep();
    return true;
  } catch { return false; }
}
