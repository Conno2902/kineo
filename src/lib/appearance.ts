// Aussehen: je Bereich genau zwei Entscheidungen – Motto (Hintergrund, Flächen, Typografie) und Farbe.
// Dazu drei gemeinsame Optionen für beide Bereiche: Ecken, Schrift, hoher Kontrast.
// Gespeichert lokal im Browser (je Gerät) und als data-Attribute/CSS-Variablen auf <html> angewendet.
import "@/lib/device";
import { useCallback, useEffect, useState } from "react";

export type Accent = "amber" | "koralle" | "rose" | "violett" | "indigo" | "ozean" | "tuerkis" | "mint" | "limette";
export type Radius = "rund" | "standard" | "kantig";
export type Font = "geist" | "system" | "rund";
/** Mottos verändern Hintergrund, Karten, Überschriften und Navigation eines Bereichs – die Farbe bleibt deine Wahl. */
export type BMotto = "tageslicht" | "atrium" | "skyline" | "klar" | "aurora" | "graphit";
export type SMotto = "nachtgym" | "arena" | "loft" | "outdoor" | "lab" | "mono";
export type StAccent = "glut" | "rot" | "gold" | "volt" | "jade" | "eis" | "violett" | "magenta" | "silber";
export interface Appearance { accent: Accent; bMotto: BMotto; stAccent: StAccent; sMotto: SMotto; radius: Radius; font: Font; contrast: boolean }

export const APPEARANCE_DEFAULT: Appearance = { accent: "amber", bMotto: "tageslicht", stAccent: "glut", sMotto: "nachtgym", radius: "standard", font: "geist", contrast: false };

/** photo: Motto hat ein Hintergrundfoto; dark: Motto ist immer dunkel (Büro). */
export interface MottoDef<T extends string> { id: T; label: string; desc: string; photo?: boolean; dark?: boolean; family: string }
export const B_MOTTOS: MottoDef<BMotto>[] = [
  { id: "tageslicht", label: "Tageslicht", desc: "Warmes Licht, dein Büro unscharf im Hintergrund", photo: true, family: "Foto" },
  { id: "atrium", label: "Atrium", desc: "Helles Atrium mit Pflanzen – ruhig und natürlich", photo: true, family: "Foto" },
  { id: "skyline", label: "Skyline", desc: "Stadt zur blauen Stunde, Glasflächen", photo: true, family: "Foto" },
  { id: "klar", label: "Klar", desc: "Schweizer Minimalismus: Weißraum, feine Linien", family: "Minimal" },
  { id: "aurora", label: "Aurora", desc: "Sanfte Lichtverläufe hinter mattem Glas", family: "Licht" },
  { id: "graphit", label: "Graphit", desc: "Dunkel, präzise, feines Messraster", dark: true, family: "Technik" },
];
export const S_MOTTOS: MottoDef<SMotto>[] = [
  { id: "nachtgym", label: "Nacht-Gym", desc: "Studio bei Nacht, warme LED-Kante", photo: true, family: "Foto" },
  { id: "arena", label: "Arena", desc: "Flutlicht im Dunst, große Bühne", photo: true, family: "Foto" },
  { id: "loft", label: "Loft", desc: "Sichtbeton, Fabrikfenster, Morgenlicht", photo: true, family: "Foto" },
  { id: "outdoor", label: "Outdoor", desc: "Laufbahn im Morgengrauen", photo: true, family: "Foto" },
  { id: "lab", label: "Performance Lab", desc: "Messraster und Datenlinien wie im Leistungslabor", family: "Technik" },
  { id: "mono", label: "Monochrom", desc: "Schwarz, Weiß, eine Farbe – maximal reduziert", family: "Minimal" },
];

/** Büro-Farben (Vorschau; die vollständigen Werte stehen in index.css). Der Farbton steuert auch Büro-Kennzeichen überall in der App. */
export const ACCENTS: { id: Accent; label: string; swatch: string; h: number }[] = [
  { id: "amber", label: "Bernstein", swatch: "oklch(.74 .15 65)", h: 65 },
  { id: "koralle", label: "Koralle", swatch: "oklch(.7 .17 32)", h: 32 },
  { id: "rose", label: "Rosé", swatch: "oklch(.7 .17 355)", h: 355 },
  { id: "violett", label: "Violett", swatch: "oklch(.66 .18 300)", h: 300 },
  { id: "indigo", label: "Indigo", swatch: "oklch(.62 .17 270)", h: 270 },
  { id: "ozean", label: "Ozean", swatch: "oklch(.66 .14 240)", h: 240 },
  { id: "tuerkis", label: "Türkis", swatch: "oklch(.74 .12 200)", h: 200 },
  { id: "mint", label: "Mint", swatch: "oklch(.76 .14 160)", h: 160 },
  { id: "limette", label: "Limette", swatch: "oklch(.82 .17 125)", h: 125 },
];

/** Studio-Farbtöne: Haupt-, Neben- und Kontrastfarbton, Sättigung, Helligkeit. */
interface StTone { h: number; h2: number; h3: number; c: number; l: number }
export const ST_ACCENTS: { id: StAccent; label: string; tone: StTone }[] = [
  { id: "glut", label: "Glut", tone: { h: 42, h2: 75, h3: 25, c: 0.19, l: 0.72 } },
  { id: "rot", label: "Rot", tone: { h: 25, h2: 45, h3: 8, c: 0.2, l: 0.68 } },
  { id: "gold", label: "Gold", tone: { h: 85, h2: 70, h3: 100, c: 0.14, l: 0.8 } },
  { id: "volt", label: "Volt", tone: { h: 125, h2: 105, h3: 150, c: 0.2, l: 0.86 } },
  { id: "jade", label: "Jade", tone: { h: 165, h2: 145, h3: 190, c: 0.14, l: 0.78 } },
  { id: "eis", label: "Eisblau", tone: { h: 225, h2: 200, h3: 250, c: 0.13, l: 0.77 } },
  { id: "violett", label: "Violett", tone: { h: 295, h2: 270, h3: 320, c: 0.18, l: 0.7 } },
  { id: "magenta", label: "Magenta", tone: { h: 350, h2: 320, h3: 15, c: 0.2, l: 0.7 } },
  { id: "silber", label: "Silber", tone: { h: 250, h2: 240, h3: 260, c: 0.02, l: 0.86 } },
];
export const studioTone = (a: Pick<Appearance, "stAccent">): StTone => (ST_ACCENTS.find((x) => x.id === a.stAccent) ?? ST_ACCENTS[0]).tone;
export const studioSwatch = (id: StAccent) => { const t = studioTone({ stAccent: id }); return `oklch(${t.l} ${Math.max(t.c, 0.02)} ${t.h})`; };
export const bueroHue = (a: Pick<Appearance, "accent">) => (ACCENTS.find((x) => x.id === a.accent) ?? ACCENTS[0]).h;

/** Was ein Motto unter der Haube einstellt (Flächenstil, Hintergrund, Studio-Typo/Leuchten). */
const B_STYLE: Record<BMotto, { style: "futur" | "glas" | "klar"; bg: "aurora" | "schlicht"; oled?: boolean }> = {
  tageslicht: { style: "futur", bg: "aurora" }, atrium: { style: "glas", bg: "schlicht" }, skyline: { style: "glas", bg: "schlicht" },
  klar: { style: "klar", bg: "schlicht" }, aurora: { style: "glas", bg: "aurora" }, graphit: { style: "klar", bg: "schlicht", oled: true },
};
const S_STYLE: Record<SMotto, { type: "sport" | "schlicht"; glow: boolean }> = {
  nachtgym: { type: "sport", glow: true }, arena: { type: "sport", glow: true }, loft: { type: "schlicht", glow: false },
  outdoor: { type: "schlicht", glow: false }, lab: { type: "schlicht", glow: true }, mono: { type: "sport", glow: false },
};
/** Ist das Büro-Motto immer dunkel (unabhängig von Hell/Dunkel)? */
export const bueroForcesDark = (m: BMotto) => !!B_MOTTOS.find((x) => x.id === m)?.dark;

const KEY = "movelet:appearance";
/* Alte Mottos und Farben aus früheren Versionen auf die neuen abbilden. */
const OLD_B: Record<string, BMotto> = { zen: "klar", blaupause: "graphit", pop: "tageslicht" };
const OLD_S: Record<string, SMotto> = { synthwave: "lab", beton: "loft", puls: "mono", carbon: "lab" };
const OLD_ST: Record<string, StAccent> = { neon: "magenta", buero: "glut" };
export function readAppearance(): Appearance {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, unknown>;
    const a = { ...APPEARANCE_DEFAULT, ...raw } as Appearance & { style?: string };
    if (OLD_B[a.bMotto]) a.bMotto = OLD_B[a.bMotto];
    if (OLD_S[a.sMotto]) a.sMotto = OLD_S[a.sMotto];
    if (OLD_ST[a.stAccent]) a.stAccent = OLD_ST[a.stAccent];
    if (!B_MOTTOS.some((m) => m.id === a.bMotto)) a.bMotto = "tageslicht";
    if (!S_MOTTOS.some((m) => m.id === a.sMotto)) a.sMotto = "nachtgym";
    if (!ST_ACCENTS.some((m) => m.id === a.stAccent)) a.stAccent = "glut";
    if (!ACCENTS.some((m) => m.id === a.accent)) a.accent = "amber";
    if (raw.contrast == null && raw.style === "kontrast") a.contrast = true;
    return { accent: a.accent, bMotto: a.bMotto, stAccent: a.stAccent, sMotto: a.sMotto, radius: a.radius, font: a.font, contrast: !!a.contrast };
  } catch { return APPEARANCE_DEFAULT; }
}
export function applyAppearance(a: Appearance) {
  const el = document.documentElement;
  const set = (k: string, v: string | null) => { if (v === null) el.removeAttribute(k); else el.setAttribute(k, v); };
  const b = B_STYLE[a.bMotto], s = S_STYLE[a.sMotto];
  set("data-accent", a.accent === "amber" ? null : a.accent);
  set("data-style", a.contrast ? "kontrast" : b.style === "futur" ? null : b.style);
  set("data-radius", a.radius === "standard" ? null : a.radius);
  set("data-bg", b.bg === "aurora" ? null : b.bg);
  set("data-oled", b.oled ? "1" : null);
  set("data-font", a.font === "geist" ? null : a.font);
  set("data-bm", a.bMotto === "tageslicht" ? null : a.bMotto);
  set("data-sm", a.sMotto === "nachtgym" ? null : a.sMotto);
  set("data-st-type", s.type === "sport" ? null : s.type);
  set("data-st-glow", s.glow ? null : "0");
  set("data-st-scene", null);
  const t = studioTone(a);
  el.style.setProperty("--st-h", String(t.h)); el.style.setProperty("--st-h2", String(t.h2)); el.style.setProperty("--st-h3", String(t.h3));
  el.style.setProperty("--st-c", String(t.c)); el.style.setProperty("--st-l", String(t.l));
  el.style.setProperty("--b-h", String(bueroHue(a)));
}
export const sameAppearance = (x: Appearance, y: Appearance) => (Object.keys(APPEARANCE_DEFAULT) as (keyof Appearance)[]).every((k) => x[k] === y[k]);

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
