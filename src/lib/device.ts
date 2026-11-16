// Geräteklasse und Effekt-Stufe: Smartphone, Tablet oder Desktop – jeweils mit passender Darstellung.
// Tablets und Smartphones bekommen standardmäßig „ruhige“ Effekte: keine Dauer-Animationen großer Flächen, keine Hintergrund-
// Unschärfe (backdrop-filter) und keine Mischmodi über dem ganzen Bildschirm. Genau diese Kombination lässt Tablets flimmern.
// Desktop behält alle Effekte. Einstellbar unter Profil › Aussehen › Effekte.
import { useEffect, useState } from "react";

export type DeviceKind = "phone" | "tablet" | "desktop";
export type FxPref = "auto" | "voll" | "ruhig";
const FX_KEY = "kineo:fx";
const EVT = "kineo:device";

/** iPad meldet sich seit iPadOS 13 als Mac – erkennbar an mehreren Touchpunkten. */
const isIpadOs = () => typeof navigator !== "undefined" && /Macintosh|MacIntel/.test(navigator.userAgent + navigator.platform) && navigator.maxTouchPoints > 1;

export function detectDevice(): DeviceKind {
  if (typeof window === "undefined") return "desktop";
  const mq = (q: string) => window.matchMedia?.(q).matches ?? false;
  const touchFirst = mq("(pointer: coarse)") || (mq("(hover: none)") && navigator.maxTouchPoints > 0) || isIpadOs();
  if (!touchFirst) return "desktop";
  // kürzere Bildschirmseite in CSS-Pixeln: < 600 = Smartphone, sonst Tablet (auch quer gehalten)
  const short = Math.min(window.screen?.width || window.innerWidth, window.screen?.height || window.innerHeight);
  return short >= 600 ? "tablet" : "phone";
}

export const readFxPref = (): FxPref => { try { const v = localStorage.getItem(FX_KEY); return v === "voll" || v === "ruhig" ? v : "auto"; } catch { return "auto"; } };
export const fxFor = (kind: DeviceKind, pref: FxPref = readFxPref()) => (pref === "auto" ? (kind === "desktop" ? "voll" : "ruhig") : pref);

/** Setzt data-device und data-fx auf <html> – nur bei Änderung, damit es keine unnötigen Neuberechnungen gibt. */
export function applyDevice() {
  if (typeof document === "undefined") return;
  const el = document.documentElement;
  const kind = detectDevice();
  const fx = fxFor(kind);
  if (el.dataset.device !== kind) el.dataset.device = kind;
  if (el.dataset.fx !== fx) el.dataset.fx = fx;
  const touch = kind === "desktop" ? "mouse" : "touch";
  if (el.dataset.input !== touch) el.dataset.input = touch;
}
export function setFxPref(p: FxPref) {
  try { localStorage.setItem(FX_KEY, p); } catch { /* voll */ }
  applyDevice();
  window.dispatchEvent(new Event(EVT));
}
export const currentDevice = (): DeviceKind => (typeof document !== "undefined" && (document.documentElement.dataset.device as DeviceKind)) || detectDevice();
/** Ruhige Effekte aktiv (Tablet/Smartphone oder bewusst gewählt)? */
export const calmFx = () => typeof document !== "undefined" && document.documentElement.dataset.fx === "ruhig";

/** Für Einstellungen: aktuelles Gerät und Effekt-Wahl, bleibt bei Drehen/Ändern synchron. */
export function useDevice(): { kind: DeviceKind; fx: "voll" | "ruhig"; pref: FxPref; setPref: (p: FxPref) => void } {
  const read = () => ({ kind: currentDevice(), pref: readFxPref() });
  const [s, setS] = useState(read);
  useEffect(() => { const on = () => setS(read()); window.addEventListener(EVT, on); return () => window.removeEventListener(EVT, on); }, []);
  return { kind: s.kind, fx: fxFor(s.kind, s.pref) as "voll" | "ruhig", pref: s.pref, setPref: setFxPref };
}

// Sofort beim Laden anwenden (vor dem ersten Zeichnen) und bei Drehen/Fenstergröße nachführen – entprellt.
if (typeof window !== "undefined") {
  try { applyDevice(); } catch { /* kein DOM */ }
  let tid = 0;
  const later = () => { window.clearTimeout(tid); tid = window.setTimeout(() => { const before = document.documentElement.dataset.device; applyDevice(); if (document.documentElement.dataset.device !== before) window.dispatchEvent(new Event(EVT)); }, 250); };
  window.addEventListener("orientationchange", later);
  window.addEventListener("resize", later);
}
