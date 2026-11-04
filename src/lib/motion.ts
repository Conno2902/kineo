// Bewegung reduzieren: Systemeinstellung ODER App-Einstellung (Klasse mv-reduce auf <html>).
export function prefersReduced(win: Window = window): boolean {
  return win.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("mv-reduce");
}
