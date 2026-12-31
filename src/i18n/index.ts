// Mehrsprachigkeit: Deutsch ist Quelltext, Englisch über Wörterbuch (UI) und Inhaltsdateien (Übungen).
import { DETAILS, EQUIP_LABEL, REGION_LABEL, TAG_LABEL, type Equip, type Exercise, type ExerciseDetail, type Region, type Tag } from "@/data/movelet";
import { AREA_EN, CAT_EN, EQUIP_EN, EX_EN, REGION_EN, TAG_EN } from "./content-en";
import { loadUiEn, uiEnReady, uiEnTable } from "./ui-en-lazy";

export type Lang = "de" | "en";
let LANG: Lang = (() => { try { return localStorage.getItem("movelet:lang") === "en" ? "en" : "de"; } catch { return "de"; } })();
// Steht die Sprache auf Englisch, wird die Tabelle sofort nachgeladen (nur dann).
if (LANG === "en") void loadUiEn();
export const getLang = () => LANG;
/** Wird beim Rendern der Seite gesetzt; alle Kinder rendern danach in derselben Sprache. */
/** Sprache am <html> setzen – nötig für korrekte Silbentrennung und Vorlesen. */
const syncHtmlLang = () => { try { document.documentElement.lang = LANG; } catch { /* kein DOM */ } };
syncHtmlLang();
export function setLang(l: Lang) { LANG = l; syncHtmlLang(); if (l === "en") void loadUiEn(); }
export const locale = () => (LANG === "en" ? "en-GB" : "de-DE");

/** Übersetzt einen deutschen UI-Text. Platzhalter: {name}.
 *  Englische Tabelle kommt per dynamic import: ist sie noch nicht da, bleibt der deutsche Text. */
export function t(de: string, vars?: Record<string, string | number>): string {
  let s = LANG === "en" && uiEnReady() ? (uiEnTable()[de] ?? de) : de;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}
/** Plural: t1 bei n === 1, sonst tn. */
export const tn = (n: number, one: string, many: string, vars?: Record<string, string | number>) => t(n === 1 ? one : many, { n, ...vars });

export const exName = (ex: Exercise) => (LANG === "en" ? ex.en : ex.de);
export const exCue = (ex: Exercise) => (LANG === "en" ? EX_EN[ex.id]?.cue ?? ex.cue : ex.cue);
export const exSteps = (ex: Exercise) => (LANG === "en" ? EX_EN[ex.id]?.steps ?? ex.steps : ex.steps);
export const exSafety = (ex: Exercise) => (LANG === "en" ? (ex.safety ? EX_EN[ex.id]?.safety ?? ex.safety : undefined) : ex.safety);
export function detailFor(id: string): ExerciseDetail | undefined {
  const d = DETAILS[id];
  if (!d || LANG !== "en") return d;
  const e = EX_EN[id];
  return e ? { ...d, breath: e.breath, errors: e.errors, fix: e.fix } : d;
}
export const regionLabel = (r: Region) => (LANG === "en" ? REGION_EN[r] : REGION_LABEL[r]);
export const equipLabel = (q: Equip) => (LANG === "en" ? EQUIP_EN[q] : EQUIP_LABEL[q]);
export const tagLabel = (g: Tag) => (LANG === "en" ? TAG_EN[g] : TAG_LABEL[g]);
export const catLabel = (c: string) => (LANG === "en" ? CAT_EN[c] ?? c : c);
export const areaLabel = (a: string) => (LANG === "en" ? AREA_EN[a] ?? a : a);

const REGION_BY_DE = Object.fromEntries(Object.entries(REGION_LABEL).map(([k, v]) => [v, k])) as Record<string, Region>;
/** Begründungen und Hinweise aus dem Routine-Generator (deutsch erzeugt) übersetzen. */
export function genText(s: string): string {
  if (LANG !== "en") return s;
  let m = s.match(/^ergänzt (.+)$/); if (m) return `adds ${REGION_EN[REGION_BY_DE[m[1]]] ?? m[1]}`;
  m = s.match(/^passt zu Fokus (.+)$/); if (m) return `matches focus ${REGION_EN[REGION_BY_DE[m[1]]] ?? m[1]}`;
  m = s.match(/^Mit deinen Einstellungen passen nur (.+) Minuten\. Die Pause ist kürzer\.$/); if (m) return `With your settings only ${m[1]} minutes fit. The routine is shorter.`;
  return uiEnReady() ? (uiEnTable()[s] ?? s) : s;
}
