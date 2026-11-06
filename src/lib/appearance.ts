// Darstellungsoptionen über das helle/dunkle Design hinaus: Akzentfarbe, Stil, Ecken, Hintergrund, Tiefschwarz, Schrift.
// Gespeichert lokal im Browser (je Gerät, wie das Design) und als data-Attribute auf <html> angewendet – reine CSS-Variablen.
import { useEffect, useState } from "react";

export type Accent = "amber" | "koralle" | "rose" | "violett" | "indigo" | "ozean" | "tuerkis" | "mint" | "limette";
export type UiStyle = "futur" | "klar" | "glas" | "kontrast";
export type Radius = "rund" | "standard" | "kantig";
export type Bg = "aurora" | "ruhig" | "schlicht";
export type Font = "geist" | "system" | "rund";
export interface Appearance { accent: Accent; style: UiStyle; radius: Radius; bg: Bg; oled: boolean; font: Font }

export const APPEARANCE_DEFAULT: Appearance = { accent: "amber", style: "futur", radius: "standard", bg: "aurora", oled: false, font: "geist" };

/** Farbvorschau je Akzent (für die Auswahlkreise; die eigentlichen Werte stehen in index.css). */
export const ACCENTS: { id: Accent; label: string; swatch: string }[] = [
  { id: "amber", label: "Bernstein", swatch: "oklch(.74 .15 65)" },
  { id: "koralle", label: "Koralle", swatch: "oklch(.7 .17 32)" },
  { id: "rose", label: "Rosé", swatch: "oklch(.7 .17 355)" },
  { id: "violett", label: "Violett", swatch: "oklch(.66 .18 300)" },
  { id: "indigo", label: "Indigo", swatch: "oklch(.62 .17 270)" },
  { id: "ozean", label: "Ozean", swatch: "oklch(.66 .14 240)" },
  { id: "tuerkis", label: "Türkis", swatch: "oklch(.74 .12 200)" },
  { id: "mint", label: "Mint", swatch: "oklch(.76 .14 160)" },
  { id: "limette", label: "Limette", swatch: "oklch(.82 .17 125)" },
];

export const PRESETS: { id: string; label: string; desc: string; a: Appearance }[] = [
  { id: "kineo", label: "Kineo", desc: "Warm, futuristisch, mit Lichtfeldern", a: APPEARANCE_DEFAULT },
  { id: "nordisch", label: "Nordisch", desc: "Ruhig, klar, kühles Blau", a: { accent: "ozean", style: "klar", radius: "rund", bg: "ruhig", oled: false, font: "geist" } },
  { id: "neon", label: "Neon", desc: "Violett, Glas und Leuchten", a: { accent: "violett", style: "glas", radius: "rund", bg: "aurora", oled: true, font: "geist" } },
  { id: "business", label: "Business", desc: "Sachlich, kantig, ohne Effekte", a: { accent: "indigo", style: "klar", radius: "kantig", bg: "schlicht", oled: false, font: "system" } },
  { id: "natur", label: "Natur", desc: "Frisches Grün, weich und rund", a: { accent: "mint", style: "futur", radius: "rund", bg: "ruhig", oled: false, font: "rund" } },
  { id: "kontrast", label: "Kontrast", desc: "Maximal gut lesbar", a: { accent: "amber", style: "kontrast", radius: "standard", bg: "schlicht", oled: true, font: "system" } },
];

const KEY = "movelet:appearance";
export function readAppearance(): Appearance {
  try { return { ...APPEARANCE_DEFAULT, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return APPEARANCE_DEFAULT; }
}
export function applyAppearance(a: Appearance) {
  const el = document.documentElement;
  const set = (k: string, v: string | null) => { if (v === null) el.removeAttribute(k); else el.setAttribute(k, v); };
  set("data-accent", a.accent === "amber" ? null : a.accent);
  set("data-style", a.style === "futur" ? null : a.style);
  set("data-radius", a.radius === "standard" ? null : a.radius);
  set("data-bg", a.bg === "aurora" ? null : a.bg);
  set("data-oled", a.oled ? "1" : null);
  set("data-font", a.font === "geist" ? null : a.font);
}
export const sameAppearance = (x: Appearance, y: Appearance) => (Object.keys(APPEARANCE_DEFAULT) as (keyof Appearance)[]).every((k) => x[k] === y[k]);

// Sofort beim Laden anwenden, damit die App nicht erst im Standard aufblitzt
try { applyAppearance(readAppearance()); } catch { /* kein DOM */ }

export function useAppearance(): [Appearance, (p: Partial<Appearance>) => void] {
  const [a, setA] = useState<Appearance>(readAppearance);
  useEffect(() => { applyAppearance(a); try { localStorage.setItem(KEY, JSON.stringify(a)); } catch { /* voll */ } }, [a]);
  return [a, (p) => setA((s) => ({ ...s, ...p }))];
}
