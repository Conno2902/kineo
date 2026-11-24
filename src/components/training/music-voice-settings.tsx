// „Musik & Ansagen“: Stimme über eigener Musik verständlich machen (Spotify u. a.).
import { useEffect, useState } from "react";
import { Activity, Copy, Music2, Play } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Segmented } from "@/components/movelet-ui";
import { setVoiceFocusPrefs, voiceFocusPrefs } from "@/lib/duck";
import { speak, stopSpeaking } from "@/lib/coach";
import { canSystemDuck, unlockSound } from "@/lib/splash-sound";
import { hapticSupported, setTempoHaptic, setTempoMusic, useTempoPrefs } from "@/lib/tempo";
import { setWakeWanted, wakeSupported, wakeWanted } from "@/lib/wake-lock";
import { setWakeWord, wakeWordOn } from "@/lib/duck";
import { useSpotifyState } from "@/lib/use-spotify";
import {
  nowPlaying, redirectUri, setSpotifyClientId, setSpotifyPrefs, spotifyClientId, spotifyConnect, spotifyDisconnect, spotifyPrefs,
  type DuckMode, type NowPlaying,
} from "@/lib/spotify";
import { t } from "@/i18n";
import { setTrailerOn, trailerOn } from "@/lib/trailer-pref";

const isIOS = () => typeof navigator !== "undefined" && /iPhone|iPad|iPod/.test(navigator.userAgent);
const isAndroid = () => typeof navigator !== "undefined" && /Android/.test(navigator.userAgent);

export function MusicVoiceSettings() {
  const [vf, setVf] = useState(voiceFocusPrefs);
  const [wake, setWake] = useState(wakeWordOn);
  const tp = useTempoPrefs();
  const [wl, setWl] = useState(wakeWanted);
  const [trailer, setTrailer] = useState(trailerOn);
  const connected = useSpotifyState();
  const [sp, setSp] = useState(spotifyPrefs);
  const [cid, setCid] = useState("");
  const [showSetup, setShowSetup] = useState(false);
  const [np, setNp] = useState<NowPlaying | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { void spotifyClientId().then(setCid); }, []);
  useEffect(() => { if (connected) void nowPlaying().then(setNp).catch(() => setNp(null)); }, [connected]);
  const upd = (p: Parameters<typeof setVoiceFocusPrefs>[0]) => setVf(setVoiceFocusPrefs(p));
  const test = () => { stopSpeaking(); speak(t("Ansage-Test. Noch zehn Sekunden, dann Satz drei mit zweiundsechzig Komma fünf Kilo."), { prio: 2 }); };
  const connect = async () => {
    setSpotifyClientId(cid); setBusy(true);
    try { await spotifyConnect(); toast.success(t("Spotify verbunden.")); }
    catch (e) { toast.error((e as Error).message === "no-client" ? t("Bitte zuerst die Client-ID eintragen.") : t("Spotify-Anmeldung nicht abgeschlossen.")); }
    finally { setBusy(false); }
  };
  const platformNote = isIOS()
    ? (canSystemDuck() ? t("iPhone/iPad: Während Kineo spricht, senkt iOS deine Musik automatisch ab – auch Spotify, ohne Anmeldung.") : t("iPhone/iPad: Automatisches Absenken braucht iOS 16.4 oder neuer."))
    : isAndroid() ? t("Android: Die Sprachausgabe des Systems senkt Spotify meist von selbst ab. Wenn nicht: Spotify unten verbinden.")
      : t("Computer: Browser dürfen andere Programme nicht leiser stellen. Verbinde Spotify unten – dann regelt Kineo die Spotify-Lautstärke während der Ansage.");

  return (
    <div className="space-y-4 rounded-2xl border border-line p-3.5">
      <div className="flex items-center gap-2 text-sm font-semibold"><Music2 aria-hidden="true" className="size-4" />{t("Musik & Ansagen")}</div>
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="mv-duck" className="text-sm">{t("Stimme hervorheben")}<span className="block text-xs font-normal text-foreground/65">{t("Musik und Kineo-Klänge werden während jeder Ansage leiser.")}</span></Label>
        <Switch id="mv-duck" checked={vf.duck} onCheckedChange={(v) => upd({ duck: v })} />
      </div>
      <p className="-mt-2 text-xs text-foreground/70">{platformNote}</p>
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="mv-cue" className="text-sm">{t("Hinweiston vor Ansagen")}<span className="block text-xs font-normal text-foreground/65">{t("Ein kurzer, heller Ton – damit du bei lauter Musik weißt: jetzt kommt was.")}</span></Label>
        <Switch id="mv-cue" checked={vf.cue} onCheckedChange={(v) => upd({ cue: v })} />
      </div>
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="mv-cap" className="text-sm">{t("Untertitel (Barrierefreiheit)")}<span className="block text-xs font-normal text-foreground/65">{t("Standardmäßig aus. Zeigt jede Ansage als Text – nur einschalten, wenn du die Stimme nicht hören kannst.")}</span></Label>
        <Switch id="mv-cap" checked={vf.captions} onCheckedChange={(v) => upd({ captions: v })} />
      </div>
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="mv-wake" className="text-sm">{t("Weckwort „Kineo“")}<span className="block text-xs font-normal text-foreground/65">{t("Sprachbefehle nur, wenn du mit „Kineo …“ beginnst – gegen Fehlauslöser im Studio.")}</span></Label>
        <Switch id="mv-wake" checked={wake} onCheckedChange={(v) => { setWake(v); setWakeWord(v); }} />
      </div>
      <Button variant="outline" className="h-11" onClick={test}><Play aria-hidden="true" />{t("Ansage-Test mit Musik")}</Button>

      <div className="space-y-3 border-t border-line pt-3">
        <div className="flex items-center gap-2 text-sm font-semibold"><Activity aria-hidden="true" className="size-4" />{t("Im Takt")}</div>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="mv-tmusic" className="text-sm">{t("Musik im Übungstakt")}<span className="block text-xs font-normal text-foreground/65">{t("Leise Klangwelt (Handpan, Kalimba, Trommel) im Tempo deiner Wiederholungen. Spotify wird dabei zusätzlich etwas leiser.")}</span></Label>
          <Switch id="mv-tmusic" checked={tp.music} onCheckedChange={(v) => { setTempoMusic(v); if (v) void unlockSound(); }} />
        </div>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="mv-thap" className="text-sm">{t("Vibration je Wiederholung")}<span className="block text-xs font-normal text-foreground/65">{hapticSupported() ? t("Kurzer Impuls bei jeder Wiederholung – so bleibst du im Takt, ohne hinzusehen.") : t("Auf diesem Gerät nicht verfügbar (Browser auf dem iPhone unterstützen keine Vibration).")}</span></Label>
          <Switch id="mv-thap" checked={tp.haptic} disabled={!hapticSupported()} onCheckedChange={(v) => { setTempoHaptic(v); if (v) { try { navigator.vibrate?.(30); } catch { /* egal */ } } }} />
        </div>
        {wakeSupported() && (
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="mv-wl" className="text-sm">{t("Bildschirm anlassen")}<span className="block text-xs font-normal text-foreground/65">{t("Während eines Workouts geht der Bildschirm nicht aus. Im Player oben am Sonnen-Symbol jederzeit umschaltbar.")}</span></Label>
            <Switch id="mv-wl" checked={wl} onCheckedChange={(v) => { setWl(v); setWakeWanted(v); }} />
          </div>
        )}
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="mv-trailer" className="text-sm">{t("Workout-Vorschau zum Start")}<span className="block text-xs font-normal text-foreground/65">{t("Drei Sekunden: Titel, Übungen und Umfang – dann geht es los. Antippen überspringt.")}</span></Label>
          <Switch id="mv-trailer" checked={trailer} onCheckedChange={(v) => { setTrailer(v); setTrailerOn(v); }} />
        </div>
      </div>

      <div className="space-y-2 border-t border-line pt-3">
        <div className="text-sm font-semibold">{t("Spotify")}</div>
        {connected ? (
          <>
            <p className="text-xs text-foreground/75">{np?.track ? t("Verbunden · läuft: {s} – {a} ({d})", { s: np.track, a: np.artist ?? "", d: np.device ?? "" }) : t("Verbunden. Starte Musik in Spotify, dann regelt Kineo sie bei Ansagen.")}</p>
            {np && !np.canVolume && <p className="text-xs text-foreground/75">{t("Dieses Gerät erlaubt keine Lautstärke-Fernsteuerung (typisch für die Handy-App). Wähle „Kurz pausieren“ oder nutze das automatische Absenken des Handys.")}</p>}
            <Segmented label={t("Bei Ansagen")} value={sp.mode} onChange={(v: DuckMode) => setSp(setSpotifyPrefs({ mode: v }))}
              options={[{ value: "leiser" as DuckMode, label: t("Leiser") }, { value: "pause" as DuckMode, label: t("Kurz pausieren") }, { value: "aus" as DuckMode, label: t("Nichts") }]} />
            {sp.mode === "leiser" && (
              <Segmented label={t("Musik während Ansage")} value={sp.level} onChange={(v: number) => setSp(setSpotifyPrefs({ level: v }))}
                options={[{ value: 15, label: "15 %" }, { value: 30, label: "30 %" }, { value: 50, label: "50 %" }]} />
            )}
            <Button variant="ghost" className="h-10" onClick={() => spotifyDisconnect()}>{t("Spotify trennen")}</Button>
          </>
        ) : (
          <>
            <p className="text-xs text-foreground/75">{t("Optional, braucht Spotify Premium. Kineo steuert dann nur die Lautstärke und Wiedergabe – es liest keine Playlists und speichert nichts außerhalb dieses Geräts.")}</p>
            <div className="flex gap-2">
              <Input aria-label={t("Spotify Client-ID")} placeholder={t("Spotify Client-ID")} value={cid} onChange={(e) => setCid(e.target.value)} className="h-11" />
              <Button className="h-11 shrink-0" disabled={busy || !cid.trim()} onClick={() => void connect()}>{t("Verbinden")}</Button>
            </div>
            <button type="button" className="text-xs underline underline-offset-2" onClick={() => setShowSetup(!showSetup)}>{t("Wie bekomme ich eine Client-ID? (5 Minuten, einmalig)")}</button>
            {showSetup && (
              <ol className="list-decimal space-y-1 pl-5 text-xs leading-relaxed text-foreground/80">
                <li>{t("developer.spotify.com/dashboard öffnen, mit deinem Spotify-Konto anmelden, Nutzungsbedingungen bestätigen.")}</li>
                <li>{t("„Create app“: Name „Kineo“, Beschreibung beliebig, bei „Which API/SDKs“ „Web API“ ankreuzen.")}</li>
                <li>{t("Bei „Redirect URIs“ genau diese Adresse eintragen und speichern:")}
                  <span className="mt-1 flex items-center gap-2"><code className="break-all rounded bg-sunken px-1.5 py-0.5">{redirectUri()}</code>
                    <Button size="sm" variant="outline" onClick={() => { void navigator.clipboard?.writeText(redirectUri()); toast(t("Kopiert.")); }}><Copy aria-hidden="true" />{t("Kopieren")}</Button></span></li>
                <li>{t("Die „Client ID“ der App kopieren und oben einfügen, dann „Verbinden“.")}</li>
                <li>{t("Andere Personen: unter „User Management“ mit Name und Spotify-E-Mail freischalten (Spotify erlaubt im Entwicklungsmodus nur freigeschaltete Nutzer).")}</li>
              </ol>
            )}
          </>
        )}
      </div>
    </div>
  );
}
