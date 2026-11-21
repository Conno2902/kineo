// Im Takt der Wiederholungen: leise Klangwelt-Musik und/oder kurzes Vibrieren je Wiederholung (beides standardmäßig aus).
// Läuft Spotify (verbunden), wird es für die Dauer der Takt-Musik zusätzlich etwas leiser gestellt und danach zurückgesetzt.
import { useEffect, useRef, useState } from "react";
import { grooveRep, grooveStart, grooveStop } from "@/lib/splash-sound";
import { nowPlaying, spotifyConnected, spVolume } from "@/lib/spotify";

const MUSIC = "kineo:tempoMusic";
const HAPTIC = "kineo:hapticTempo";
const EVT = "kineo:tempo";
const get = (k: string) => { try { return localStorage.getItem(k) === "1"; } catch { return false; } };
const put = (k: string, v: boolean) => { try { localStorage.setItem(k, v ? "1" : "0"); window.dispatchEvent(new Event(EVT)); } catch { /* voll */ } };
export const tempoMusicOn = () => get(MUSIC);
export const setTempoMusic = (v: boolean) => { put(MUSIC, v); if (!v) tempoEnd(); };
export const tempoHapticOn = () => get(HAPTIC);
export const setTempoHaptic = (v: boolean) => put(HAPTIC, v);
/** Vibration gibt es praktisch nur auf Android (iPhone unterstützt sie im Browser nicht). */
export const hapticSupported = () => typeof navigator !== "undefined" && typeof navigator.vibrate === "function";

let running = false;
let spSaved: number | null = null;
async function spotifyLower(on: boolean) {
  if (!spotifyConnected()) return;
  try {
    if (on) {
      const n = await nowPlaying();
      if (n?.playing && n.volume != null && spSaved == null) { spSaved = n.volume; await spVolume(Math.round(n.volume * 0.6)); }
    } else if (spSaved != null) { const v = spSaved; spSaved = null; await spVolume(v); }
  } catch { /* Spotify nicht erreichbar – egal */ }
}

/** Arbeitsphase beginnt (Musik nur, wenn eingeschaltet). `lively` = Studio (etwas mehr Puls). */
export function tempoBegin(lively = false) {
  if (!tempoMusicOn()) return;
  grooveStart(lively);
  if (!running) { running = true; void spotifyLower(true); }
}
/** Eine Wiederholung beginnt bzw. ist geschafft. `period` = feste Dauer in s (sonst gemessen). */
export function tempoRep(period?: number) {
  if (running) grooveRep(period);
  if (tempoHapticOn() && hapticSupported()) { try { navigator.vibrate(16); } catch { /* nicht unterstützt */ } }
}
/** Arbeitsphase vorbei (Pause, Ende, Abbruch). */
export function tempoEnd() {
  grooveStop();
  if (running) { running = false; void spotifyLower(false); }
}

/** Aktuelle Einstellungen (aktualisiert sich, wenn sie irgendwo umgeschaltet werden). */
export function useTempoPrefs() {
  const read = () => ({ music: tempoMusicOn(), haptic: tempoHapticOn() });
  const [v, setV] = useState(read);
  useEffect(() => { const f = () => setV(read()); window.addEventListener(EVT, f); return () => window.removeEventListener(EVT, f); }, []);
  return v;
}
/** Studio-Zeitblöcke ohne Bewegungsbild: gleichmäßiger Takt (Standard 88 Schläge/min, je Wiederholung zwei Schläge). */
export function useTempoClock(active: boolean, period = 1.36) {
  const ref = useRef(period); ref.current = period;
  const { music, haptic } = useTempoPrefs();
  useEffect(() => {
    if (!active || (!music && !haptic)) return;
    tempoBegin(true);
    tempoRep(ref.current);
    const id = window.setInterval(() => tempoRep(ref.current), ref.current * 1000);
    return () => { window.clearInterval(id); tempoEnd(); };
  }, [active, music, haptic, period]);
}
