// Smartphone-Modus: Kineo wird am Handy vor allem im Studio genutzt.
const PHONE_KEY = "movelet:phoneStudio";
/** Smartphone (Touch, ohne Maus, schmal) – dort wird Kineo vor allem im Studio genutzt. */
export const isPhone = () => typeof window !== "undefined" && window.matchMedia("(hover: none) and (pointer: coarse) and (max-width: 820px)").matches;
/** Einstellung: Am Smartphone ohne Begrüßung direkt ins Studio. */
export const phoneStudio = () => { try { return localStorage.getItem(PHONE_KEY) === "1"; } catch { return false; } };
export const setPhoneStudio = (on: boolean) => { try { localStorage.setItem(PHONE_KEY, on ? "1" : "0"); } catch { /* voll */ } };
export const phoneDirect = () => phoneStudio() && isPhone();
