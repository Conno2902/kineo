// Welle 12 – feiner Übungstakt für den Player: Sekunden seit Übungsbeginn (10× pro Sekunde), hält bei Pause an.
import { useEffect, useRef, useState } from "react";

/** Laufende Sekunden der Übung. `resetKey` wechselt bei jeder neuen Übung; `base` = Sekunden laut Player-Timer (zum Abgleich). */
export function useWorkClock(running: boolean, resetKey: string, base: number): number {
  const [t, setT] = useState(base);
  const acc = useRef(base);
  const baseRef = useRef(base);
  useEffect(() => { baseRef.current = base; });
  useEffect(() => { acc.current = baseRef.current; setT(baseRef.current); }, [resetKey]);
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const id = window.setInterval(() => { const n = performance.now(); acc.current += (n - last) / 1000; last = n; setT(acc.current); }, 100);
    return () => window.clearInterval(id);
  }, [running, resetKey]);
  /* Abgleich mit dem Sekunden-Timer des Players (z. B. nach „leichter/schwerer“ oder wenn der Tab im Hintergrund war) */
  useEffect(() => { if (Math.abs(acc.current - base) > 1.5) { acc.current = base; setT(base); } }, [base]);
  return t;
}
