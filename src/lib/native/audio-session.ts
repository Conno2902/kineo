// Audio-Session der nativen Hülle: Ansagen und Klangwelt laufen bei gesperrtem Bildschirm weiter.
//
// Die Wiedergabe selbst bleibt im Web-Code (new Audio(blob), Web Audio, Web Speech). Das Plugin
// (@capgo/capacitor-native-audio, MPL-2.0) richtet nur die Session ein:
//   iOS      AVAudioSession „playback“, läuft auch bei Stummschalter und im Hintergrund
//            (braucht UIBackgroundModes=audio in Info.plist).
//   Android  Audio-Fokus + Vordergrunddienst für Medienwiedergabe, solange eine Einheit läuft.
//
// ensure() ist idempotent und billig; release() beendet den Vordergrunddienst, sobald
// der Player stoppt – sonst bliebe die App dauerhaft als „spielt Musik“ sichtbar.
import { IS_NATIVE } from "@/lib/platform";

interface Plugin {
  configure(o: { focus?: boolean; background?: boolean; ignoreSilent?: boolean; showNotification?: boolean }): Promise<void>;
}

let cached: Promise<Plugin | null> | null = null;
function plugin(): Promise<Plugin | null> {
  if (!IS_NATIVE) return Promise.resolve(null);
  if (!cached) {
    cached = import("@capgo/capacitor-native-audio")
      .then((m) => (m as unknown as { NativeAudio: Plugin }).NativeAudio)
      .catch(() => null);
  }
  return cached;
}

let active = false;

/** Session für Wiedergabe im Hintergrund aktivieren. Im Browser No-op. */
export async function ensureAudioSession(): Promise<void> {
  if (active) return;
  const p = await plugin();
  if (!p) return;
  try {
    await p.configure({ focus: true, background: true, ignoreSilent: true, showNotification: false });
    active = true;
  } catch { /* Hülle ohne Audio-Plugin: Wiedergabe läuft trotzdem, nur nicht im Hintergrund */ }
}

/** Hintergrund-Betrieb beenden (Einheit vorbei). Im Browser No-op. */
export async function releaseAudioSession(): Promise<void> {
  if (!active) return;
  const p = await plugin();
  active = false;
  if (!p) return;
  try { await p.configure({ focus: false, background: false, ignoreSilent: true, showNotification: false }); } catch { /* egal */ }
}

/** Nur für Tests. */
export const audioSessionActive = () => active;
