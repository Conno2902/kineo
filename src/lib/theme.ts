// Darstellung: dunkel, hell oder wie das System. Gespeichert lokal im Browser.
import { useEffect, useState } from "react";

export type ThemePref = "dunkel" | "hell" | "system";
const KEY = "movelet:theme";

export function readTheme(): ThemePref {
  const v = localStorage.getItem(KEY);
  return v === "hell" || v === "system" ? v : "dunkel";
}

/** Setzt die Klasse `dark` auf <html> passend zur Einstellung und folgt bei „system“ dem Betriebssystem. */
export function useThemePref(): [ThemePref, (t: ThemePref) => void] {
  const [pref, setPref] = useState<ThemePref>(readTheme);
  useEffect(() => {
    localStorage.setItem(KEY, pref);
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    // „light“ explizit setzen, damit ein dunkles Betriebssystem das helle Design nicht teilweise überschreibt
    const apply = () => { const d = pref === "dunkel" || (pref === "system" && mq.matches); document.documentElement.classList.toggle("dark", d); document.documentElement.classList.toggle("light", !d); };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [pref]);
  return [pref, setPref];
}

/** Beobachtet, ob gerade das dunkle Design aktiv ist (für Komponenten außerhalb der Seite). */
export function useIsDark() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  useEffect(() => {
    const el = document.documentElement;
    const mo = new MutationObserver(() => setDark(el.classList.contains("dark")));
    mo.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);
  return dark;
}
