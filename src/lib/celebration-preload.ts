// Abschluss-Feier (3D) im Hintergrund vorladen, z. B. wenn eine Pause oder ein Workout startet –
// damit die Feier am Ende ohne Verzögerung erscheint, die 3D-Bibliothek aber nicht im Startpaket liegt.
export function preloadCelebration(): void {
  const go = () => { void import("@/components/celebration-3d").catch(() => undefined); };
  const w = typeof window !== "undefined" ? (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }) : undefined;
  if (w?.requestIdleCallback) w.requestIdleCallback(go, { timeout: 4000 });
  else setTimeout(go, 1500);
}
