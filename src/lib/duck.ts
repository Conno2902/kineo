// Ansagen hervorheben: zentrale Steuerung, wird von der Sprach-Engine (coach.ts) aufgerufen.
// 1. Eigene Klänge von Kineo werden leiser.  2. iPhone/iPad: System senkt fremde Musik ab (Audio Session „transient“).
// 3. Spotify verbunden: Musik wird per Spotify leiser gestellt (oder kurz pausiert).  4. Optional Hinweiston vorab.
// 5. Untertitel: aktueller Satz wird als Ereignis „kineo-speech“ gemeldet (für die Einblendung im Player).
import { duckOwn, playCue, systemDuck } from "@/lib/splash-sound";
import { spotifyDuck } from "@/lib/spotify";

const KEY = "kineo:voiceFocus";
export interface VoiceFocusPrefs { duck: boolean; cue: boolean; captions: boolean }
/* Untertitel sind seit 21.11. standardmäßig aus (Wunsch: stören im Training). Einmalige Umstellung bestehender Einstellungen. */
const CAP_MIGRATED = "kineo:captionsOff2111";
function migrateCaptions() {
  try {
    if (localStorage.getItem(CAP_MIGRATED)) return;
    localStorage.setItem(CAP_MIGRATED, "1");
    const raw = localStorage.getItem(KEY);
    if (!raw) return;
    const cur = JSON.parse(raw) as Partial<VoiceFocusPrefs>;
    if (cur.captions) localStorage.setItem(KEY, JSON.stringify({ ...cur, captions: false }));
  } catch { /* kein Speicher */ }
}
export function voiceFocusPrefs(): VoiceFocusPrefs {
  migrateCaptions();
  try { return { duck: true, cue: false, captions: false, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return { duck: true, cue: false, captions: false }; }
}
export function setVoiceFocusPrefs(p: Partial<VoiceFocusPrefs>) {
  const n = { ...voiceFocusPrefs(), ...p }; localStorage.setItem(KEY, JSON.stringify(n)); window.dispatchEvent(new Event("kineo-voicefocus")); return n;
}
let active = false;
let release: number | null = null;
/** Vor dem ersten Satz einer Ansage. Liefert die Wartezeit (ms), bis gesprochen werden sollte (Hinweiston). */
export function speechBegin(prio: number): number {
  if (release != null) { window.clearTimeout(release); release = null; }
  const p = voiceFocusPrefs();
  let wait = 0;
  if (!active && p.duck) {
    active = true;
    duckOwn(true); systemDuck(true); void spotifyDuck(true);
    wait = 120;
  }
  if (p.cue && prio >= 1) { playCue(); wait = Math.max(wait, 260); }
  return wait;
}
/** Nach dem letzten Satz: kurz halten (Folgesatz?), dann alles zurück. */
export function speechEnd() {
  if (release != null) window.clearTimeout(release);
  release = window.setTimeout(() => {
    release = null; if (!active) return; active = false;
    duckOwn(false); systemDuck(false); void spotifyDuck(false);
  }, 700);
}
export function speechCaption(text: string | null) { window.dispatchEvent(new CustomEvent("kineo-speech", { detail: text })); }
/** Weckwort „Kineo“ (optional): Befehle nur, wenn der Satz damit beginnt – gegen Fehlauslöser im Studio. */
export const wakeWordOn = () => localStorage.getItem("kineo:wakeWord") === "1";
export const setWakeWord = (v: boolean) => localStorage.setItem("kineo:wakeWord", v ? "1" : "0");
