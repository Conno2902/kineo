// Darstellungsoptionen über das helle/dunkle Design hinaus: Akzentfarbe, Stil, Ecken, Hintergrund, Tiefschwarz, Schrift.
// Gespeichert lokal im Browser (je Gerät, wie das Design) und als data-Attribute auf <html> angewendet – reine CSS-Variablen.
import { useCallback, useEffect, useState } from "react";

export type Accent = "amber" | "koralle" | "rose" | "violett" | "indigo" | "ozean" | "tuerkis" | "mint" | "limette";
export type UiStyle = "futur" | "klar" | "glas" | "kontrast";
export type Radius = "rund" | "standard" | "kantig";
export type Bg = "aurora" | "ruhig" | "schlicht";
export type Font = "geist" | "system" | "rund";
/** Mottos verändern Hintergrund, Karten, Überschriften und Navigation eines Bereichs grundlegend. */
export type BMotto = "tageslicht" | "aurora" | "zen" | "blaupause" | "pop";
export type SMotto = "nachtgym" | "synthwave" | "beton" | "puls" | "carbon";
export interface BueroLook { accent: Accent; style: UiStyle; radius: Radius; bg: Bg; oled: boolean; font: Font; bMotto: BMotto }
/** Studio: eigene Farbwelt, Kulisse, Schriftstil und Leuchteffekte – bewusst getrennt vom Büro, damit man immer sieht, wo man ist. */
export type StAccent = "glut" | "rot" | "gold" | "volt" | "eis" | "neon" | "violett" | "buero";
export type StScene = "foto" | "dunkel" | "schwarz";
export type StType = "sport" | "schlicht";
export interface StudioLook { stAccent: StAccent; stScene: StScene; stType: StType; stGlow: boolean; sMotto: SMotto }
export type Appearance = BueroLook & StudioLook;

export const STUDIO_DEFAULT: StudioLook = { stAccent: "glut", stScene: "foto", stType: "sport", stGlow: true, sMotto: "nachtgym" };
export const APPEARANCE_DEFAULT: Appearance = { accent: "amber", style: "futur", radius: "standard", bg: "aurora", oled: false, font: "geist", bMotto: "tageslicht", ...STUDIO_DEFAULT };

export const B_MOTTOS: { id: BMotto; label: string; desc: string; set: Partial<BueroLook> }[] = [
  { id: "tageslicht", label: "Tageslicht", desc: "Warmes Licht, dein Büro im Hintergrund", set: { accent: "amber", style: "futur", bg: "aurora" } },
  { id: "aurora", label: "Aurora", desc: "Polarlichter, tiefes Glas, leuchtende Titel", set: { accent: "violett", style: "glas", bg: "aurora" } },
  { id: "zen", label: "Zen", desc: "Papier, Tusche und viel Ruhe", set: { accent: "mint", style: "klar", bg: "schlicht" } },
  { id: "blaupause", label: "Blaupause", desc: "Technisches Raster, präzise Linien", set: { accent: "ozean", style: "klar", bg: "schlicht" } },
  { id: "pop", label: "Pop", desc: "Kräftige Formen, dicke Kanten, verspielt", set: { accent: "koralle", style: "futur", bg: "schlicht" } },
];
export const S_MOTTOS: { id: SMotto; label: string; desc: string; set: Partial<StudioLook> }[] = [
  { id: "nachtgym", label: "Nacht-Gym", desc: "Studio-Foto, Glut und LED-Kante", set: { stAccent: "glut", stGlow: true, stType: "sport" } },
  { id: "synthwave", label: "Synthwave", desc: "Neon-Raster und Retro-Sonne", set: { stAccent: "neon", stGlow: true, stType: "sport" } },
  { id: "beton", label: "Beton", desc: "Rohes Industrie-Gym mit Warnstreifen", set: { stAccent: "gold", stGlow: false, stType: "sport" } },
  { id: "puls", label: "Puls", desc: "Tiefschwarz mit Herzschlag-Linie", set: { stAccent: "rot", stGlow: true, stType: "schlicht" } },
  { id: "carbon", label: "Carbon", desc: "Motorsport: Karbon, Metall, Rennstreifen", set: { stAccent: "eis", stGlow: true, stType: "sport" } },
];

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

/** Farbtöne im Studio: Haupt-, Neben- und Kontrastfarbton, Sättigung, Helligkeit. */
interface StTone { h: number; h2: number; h3: number; c: number; l: number }
export const ST_ACCENTS: { id: StAccent; label: string; desc: string; tone?: StTone }[] = [
  { id: "glut", label: "Glut", desc: "Orange-rot, der Kineo-Klassiker", tone: { h: 42, h2: 75, h3: 25, c: 0.19, l: 0.72 } },
  { id: "rot", label: "Power-Rot", desc: "Kräftig und angriffslustig", tone: { h: 25, h2: 50, h3: 5, c: 0.2, l: 0.68 } },
  { id: "gold", label: "Gold", desc: "Warm, edel, ruhig", tone: { h: 85, h2: 65, h3: 105, c: 0.15, l: 0.8 } },
  { id: "volt", label: "Volt", desc: "Neon-Gelbgrün, maximal wach", tone: { h: 128, h2: 100, h3: 160, c: 0.21, l: 0.85 } },
  { id: "eis", label: "Eisblau", desc: "Kühl und klar", tone: { h: 225, h2: 195, h3: 260, c: 0.14, l: 0.76 } },
  { id: "neon", label: "Neon-Pink", desc: "Club-Licht, laut", tone: { h: 350, h2: 310, h3: 20, c: 0.22, l: 0.72 } },
  { id: "violett", label: "Ultraviolett", desc: "Dunkel und intensiv", tone: { h: 295, h2: 265, h3: 330, c: 0.19, l: 0.7 } },
  { id: "buero", label: "Wie Büro", desc: "Gleicher Farbton wie im Büro – Kulisse bleibt Studio" },
];
const ACCENT_HUE: Record<Accent, number> = { amber: 65, koralle: 32, rose: 355, violett: 300, indigo: 270, ozean: 240, tuerkis: 200, mint: 160, limette: 125 };
export function studioTone(a: Pick<Appearance, "stAccent" | "accent">): StTone {
  const hit = ST_ACCENTS.find((x) => x.id === a.stAccent)?.tone;
  if (hit) return hit;
  const h = ACCENT_HUE[a.accent] ?? 42;
  return { h, h2: (h + 30) % 360, h3: (h + 340) % 360, c: 0.17, l: a.accent === "limette" || a.accent === "mint" ? 0.8 : 0.74 };
}
export const studioSwatch = (a: Pick<Appearance, "stAccent" | "accent">) => { const t = studioTone(a); return `oklch(${t.l} ${t.c} ${t.h})`; };
export const sameStudio = (x: StudioLook, y: StudioLook) => (Object.keys(STUDIO_DEFAULT) as (keyof StudioLook)[]).every((k) => x[k] === y[k]);

const BUERO_DEFAULT: BueroLook = { accent: "amber", style: "futur", radius: "standard", bg: "aurora", oled: false, font: "geist", bMotto: "tageslicht" };
export const PRESETS: { id: string; label: string; desc: string; a: Omit<BueroLook, "bMotto"> }[] = [
  { id: "kineo", label: "Kineo", desc: "Warm, futuristisch, mit Lichtfeldern", a: BUERO_DEFAULT },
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
  set("data-bm", a.bMotto === "tageslicht" ? null : a.bMotto);
  set("data-sm", a.sMotto === "nachtgym" ? null : a.sMotto);
  set("data-st-scene", a.stScene === "foto" ? null : a.stScene);
  set("data-st-type", a.stType === "sport" ? null : a.stType);
  set("data-st-glow", a.stGlow ? null : "0");
  const t = studioTone(a);
  el.style.setProperty("--st-h", String(t.h)); el.style.setProperty("--st-h2", String(t.h2)); el.style.setProperty("--st-h3", String(t.h3));
  el.style.setProperty("--st-c", String(t.c)); el.style.setProperty("--st-l", String(t.l));
}
/** Büro-Teil gleich? (Stilpakete betreffen nur das Büro) */
export const sameBuero = (x: BueroLook, y: BueroLook) => (Object.keys(BUERO_DEFAULT) as (keyof BueroLook)[]).every((k) => x[k] === y[k]);
export const sameAppearance = (x: Appearance, y: Appearance) => (Object.keys(APPEARANCE_DEFAULT) as (keyof Appearance)[]).every((k) => x[k] === y[k]);
export { BUERO_DEFAULT };

// Sofort beim Laden anwenden, damit die App nicht erst im Standard aufblitzt
try { applyAppearance(readAppearance()); } catch { /* kein DOM */ }

const EVT = "kineo:look";
/** Mehrere Stellen (Profil, Mein Studio) dürfen das Aussehen ändern – alle bleiben über ein Ereignis synchron. */
export function useAppearance(): [Appearance, (p: Partial<Appearance>) => void] {
  const [a, setA] = useState<Appearance>(readAppearance);
  useEffect(() => { const on = () => setA(readAppearance()); window.addEventListener(EVT, on); return () => window.removeEventListener(EVT, on); }, []);
  const update = useCallback((p: Partial<Appearance>) => {
    const next = { ...readAppearance(), ...p };
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* voll */ }
    applyAppearance(next);
    window.dispatchEvent(new Event(EVT));
  }, []);
  return [a, update];
}
