// Start über Launcher-Verknüpfung oder Lesezeichen: ?tab=… öffnet direkt einen Bereich.
//
// Die Verknüpfungen stehen im Manifest (`shortcuts`): Langes Drücken auf das App-Symbol
// (Android, Chrome/Edge am Rechner) zeigt „3 Min Pause“, „Studio-Training“, „Fortschritt“.
// Die Pause läuft über `?pause=3` (siehe nudge.ts); die Bereiche über `?tab=…` hier.
export const LAUNCH_TABS = [
  "heute",
  "planen",
  "uebungen",
  "fortschritt",
  "profil",
  "tr-start",
  "tr-coach",
  "tr-uebungen",
  "tr-verlauf",
] as const;
export type LaunchTab = (typeof LAUNCH_TABS)[number];

/** Liest den gewünschten Bereich aus Adresse oder Anker (#tab=…). Unbekannt = null. */
export function readLaunchTab(): LaunchTab | null {
  try {
    const src = new URLSearchParams(window.location.search);
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const v = src.get("tab") ?? hash.get("tab");
    if (!v) return null;
    return (LAUNCH_TABS as readonly string[]).includes(v) ? (v as LaunchTab) : null;
  } catch {
    return null;
  }
}

/** Entfernt den Bereichswunsch aus der Adresse, damit ein Neuladen nicht wieder dorthin springt. */
export function clearLaunchTab(): void {
  try {
    const u = new URL(window.location.href);
    u.searchParams.delete("tab");
    if (/tab=/.test(u.hash)) u.hash = "";
    window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash);
  } catch { /* nicht änderbar */ }
}
