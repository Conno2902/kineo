// Wer ist auf den Bildern zu sehen? „auto“ folgt dem Studio-Profil (Geschlecht für Normwerte), sonst fest Frau/Mann.
export type FigurePref = "auto" | "w" | "m";
const KEY = "kineo:figure";
const SEX_KEY = "kineo:profileSex";
export const figurePref = (): FigurePref => { try { const v = localStorage.getItem(KEY); return v === "w" || v === "m" ? v : "auto"; } catch { return "auto"; } };
export const setFigurePref = (v: FigurePref) => { try { if (v === "auto") localStorage.removeItem(KEY); else localStorage.setItem(KEY, v); } catch { /* voll */ } };
/** Vom Profil gemerktes Geschlecht – damit der Begrüßungsbildschirm es schon vor dem Laden der Daten kennt. */
export const rememberProfileSex = (s?: "m" | "w") => { try { if (s) localStorage.setItem(SEX_KEY, s); } catch { /* voll */ } };
export function figure(): "w" | "m" {
  const p = figurePref(); if (p !== "auto") return p;
  try { return localStorage.getItem(SEX_KEY) === "w" ? "w" : "m"; } catch { return "m"; }
}

/** Aussehen der 3D-Figur: „premium“ = matte Studiofigur ohne Gesicht (Standard), „klassisch“ = bisherige Figur mit Gesicht. */
export type FigLook = "premium" | "klassisch";
const LOOK_KEY = "kineo:figLook";
export const FIG_LOOK_EVENT = "kineo:figlook";
export const figLook = (): FigLook => { try { return localStorage.getItem(LOOK_KEY) === "klassisch" ? "klassisch" : "premium"; } catch { return "premium"; } };
export const setFigLook = (v: FigLook) => {
  try { localStorage.setItem(LOOK_KEY, v); } catch { /* voll */ }
  window.dispatchEvent(new Event(FIG_LOOK_EVENT));
};
