// Gemeinsame Bewegungs-Bausteine: Dauern, Kurven (für die motion-Bibliothek und CSS), View-Transitions und Vibration.
import { flushSync } from "react-dom";
import { prefersReduced } from "@/lib/motion";

/** Dauern in Millisekunden: kurz (Tippen), normal (Wechsel), lang (Auftritt). */
export const DUR = { fast: 120, base: 220, slow: 420 } as const;
/** Dieselben Dauern in Sekunden – Einheit der motion-Bibliothek. */
export const DUR_S = { fast: DUR.fast / 1000, base: DUR.base / 1000, slow: DUR.slow / 1000 } as const;

/** Ausklingende Kurve (schnell los, weich aus). */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
export const EASE_OUT_CSS = "cubic-bezier(.22,1,.36,1)";
/** Federnde Kurve mit leichtem Überschwingen – CSS-Näherung der Feder. */
export const SPRING_CSS = "cubic-bezier(.2,1.4,.4,1)";

/** Feder für motion: knackig, kaum Nachschwingen. */
export const SPRING = { type: "spring", stiffness: 420, damping: 30, mass: 0.9 } as const;
/** Weichere Feder für große Flächen und Zahlen. */
export const SPRING_SOFT = { type: "spring", stiffness: 260, damping: 22, mass: 1 } as const;

/** Fertige Übergänge für motion. */
export const T_FAST = { duration: DUR_S.fast, ease: EASE_OUT } as const;
export const T_BASE = { duration: DUR_S.base, ease: EASE_OUT } as const;
export const T_SLOW = { duration: DUR_S.slow, ease: EASE_OUT } as const;

/** CSS-Übergang, z. B. `transition: ${cssTransition("opacity")}`. */
export const cssTransition = (prop = "all", d: keyof typeof DUR = "base", curve: "out" | "spring" = "out") =>
  `${prop} ${DUR[d]}ms ${curve === "spring" ? SPRING_CSS : EASE_OUT_CSS}`;

type VtDoc = Document & { startViewTransition?: (cb: () => void) => unknown };

/**
 * Führt eine Zustandsänderung als View-Transition aus (weicher Überblend-Wechsel), sofern der Browser das kann
 * und keine reduzierte Bewegung gewünscht ist – sonst direkt.
 */
export function viewTransition(fn: () => void): void {
  const doc = typeof document !== "undefined" ? (document as VtDoc) : null;
  let reduced = true;
  try { reduced = prefersReduced(); } catch { /* kein Fenster */ }
  if (!doc || typeof doc.startViewTransition !== "function" || reduced) { fn(); return; }
  try {
    // flushSync: React schreibt das DOM sofort, damit der Browser den neuen Zustand erfasst
    doc.startViewTransition.call(doc, () => { flushSync(fn); });
  } catch {
    fn();
  }
}

export type HapticKind = "tap" | "set" | "done";
const PATTERNS: Record<HapticKind, number | number[]> = { tap: 10, set: [30, 40, 30], done: [60, 50, 120] };

/** Haptik aus? Eigener Schalter „kineo:haptics“ oder bestehender Player-Schalter „movelet:haptics“. */
const hapticsOff = () => { try { return localStorage.getItem("kineo:haptics") === "0" || localStorage.getItem("movelet:haptics") === "0"; } catch { return false; } };

/** Kurze Vibration (nur wo unterstützt, sonst still). */
export function haptic(kind: HapticKind): void {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function" || hapticsOff()) return;
  try { navigator.vibrate(PATTERNS[kind]); } catch { /* nicht unterstützt */ }
}
