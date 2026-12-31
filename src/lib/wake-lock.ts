// Bildschirm anlassen während eines Workouts (Screen Wake Lock API) – sichtbar und abschaltbar.
// Einstellung gilt für alle Player; das System gibt die Sperre beim Sperren/Wechseln frei, wir fordern sie danach neu an.
// In der nativen Hülle übernimmt das Plugin (KeepAwake) – zuverlässiger als die Browser-API in der WebView.
import { useCallback, useEffect, useRef, useState } from "react";
import { IS_NATIVE, keepAwake } from "@/lib/native";

const KEY = "kineo:wakeLock";
const EVT = "kineo:wakelock";
type Lock = { release: () => Promise<void>; released?: boolean; addEventListener?: (t: "release", f: () => void) => void };
type WL = { request: (x: "screen") => Promise<Lock> };

const api = (): WL | undefined => (typeof navigator === "undefined" ? undefined : (navigator as unknown as { wakeLock?: WL }).wakeLock);
export const wakeSupported = () => IS_NATIVE || !!api();
export const wakeWanted = () => { try { return localStorage.getItem(KEY) !== "0"; } catch { return true; } };
export function setWakeWanted(on: boolean) {
  try { if (on) localStorage.removeItem(KEY); else localStorage.setItem(KEY, "0"); } catch { /* voll */ }
  try { window.dispatchEvent(new Event(EVT)); } catch { /* egal */ }
}

/** Hält den Bildschirm an, solange `active` und die Einstellung an ist. `held` = Sperre wirklich aktiv. */
export function useWakeLock(active: boolean) {
  const supported = wakeSupported();
  const [wanted, setWanted] = useState(wakeWanted);
  const [held, setHeld] = useState(false);
  const lockRef = useRef<Lock | null>(null);
  useEffect(() => { const f = () => setWanted(wakeWanted()); window.addEventListener(EVT, f); return () => window.removeEventListener(EVT, f); }, []);
  useEffect(() => {
    if (IS_NATIVE) {
      if (!active || !wanted) { setHeld(false); return; }
      let alive = true;
      void keepAwake(true).then((ok) => { if (alive) setHeld(ok); });
      return () => { alive = false; setHeld(false); void keepAwake(false); };
    }
    const wl = api();
    if (!wl || !active || !wanted) { setHeld(false); return; }
    let alive = true;
    const ask = () => {
      if (document.visibilityState !== "visible") return;
      wl.request("screen").then((l) => {
        if (!alive) { void l.release().catch(() => undefined); return; }
        lockRef.current = l; setHeld(true);
        l.addEventListener?.("release", () => { if (lockRef.current === l) { lockRef.current = null; setHeld(false); } });
      }).catch(() => { if (alive) setHeld(false); });
    };
    const onVis = () => { if (document.visibilityState === "visible" && (!lockRef.current || lockRef.current.released)) ask(); };
    ask();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      alive = false; document.removeEventListener("visibilitychange", onVis);
      const l = lockRef.current; lockRef.current = null; setHeld(false);
      if (l) void l.release().catch(() => undefined);
    };
  }, [active, wanted]);
  const toggle = useCallback(() => setWakeWanted(!wakeWanted()), []);
  return { supported, wanted, held, toggle };
}
