// Workout-Vorschau zum Start (Welle 6): an/aus, Standard an.
const KEY = "kineo:trailer";
export const trailerOn = () => { try { return localStorage.getItem(KEY) !== "aus"; } catch { return true; } };
export const setTrailerOn = (on: boolean) => { try { localStorage.setItem(KEY, on ? "an" : "aus"); } catch { /* egal */ } };
