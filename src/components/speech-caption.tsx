// Untertitel für Ansagen: zeigt den gerade gesprochenen Satz groß unten – hilfreich bei lauter Musik oder Kopfhörern aus.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Pause, Play, SkipForward, Volume1, Volume2 } from "lucide-react";
import { voiceFocusPrefs } from "@/lib/duck";
import { nowPlaying, spNext, spNudgeVolume, spPause, spPlay, type NowPlaying } from "@/lib/spotify";
import { useSpotifyState } from "@/lib/use-spotify";
import { t } from "@/i18n";

export function SpeechCaption() {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    let hide: number | null = null;
    const f = (e: Event) => {
      const d = (e as CustomEvent<string | null>).detail;
      if (hide != null) { window.clearTimeout(hide); hide = null; }
      if (d && voiceFocusPrefs().captions) setText(d);
      else hide = window.setTimeout(() => setText(null), 900);
    };
    window.addEventListener("kineo-speech", f);
    return () => { window.removeEventListener("kineo-speech", f); if (hide != null) window.clearTimeout(hide); };
  }, []);
  if (!text || typeof document === "undefined") return null;
  return createPortal(
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-[200] flex justify-center px-4">
      <p className="mv-caption max-w-2xl rounded-2xl bg-black/80 px-4 py-2.5 text-center text-base font-medium leading-snug text-white shadow-lg backdrop-blur-md sm:text-lg">{text}</p>
    </div>, document.body);
}

/** Kleine Spotify-Steuerung im Player (nur wenn verbunden). */
export function SpotifyMini({ className }: { className?: string }) {
  const connected = useSpotifyState();
  const [np, setNp] = useState<NowPlaying | null>(null);
  useEffect(() => {
    if (!connected) return;
    let alive = true;
    const load = () => void nowPlaying().then((n) => { if (alive) setNp(n); }).catch(() => undefined);
    load(); const iv = window.setInterval(load, 15000);
    return () => { alive = false; window.clearInterval(iv); };
  }, [connected]);
  if (!connected) return null;
  const act = (fn: () => Promise<unknown>) => () => void fn().then(() => window.setTimeout(() => void nowPlaying().then(setNp).catch(() => undefined), 450)).catch(() => undefined);
  const btn = "grid size-9 place-items-center rounded-full hover:bg-foreground/10 focus-visible:outline-2";
  return (
    <div className={`flex items-center gap-1 rounded-full border border-line bg-background/70 px-2 py-1 text-xs backdrop-blur ${className ?? ""}`} aria-label={t("Spotify-Steuerung")}>
      {np?.art && <img src={np.art} alt="" className="size-7 rounded" />}
      <span className="max-w-[10rem] truncate px-1" title={np?.track ? `${np.track} – ${np.artist ?? ""}` : undefined}>{np?.track ?? t("Spotify")}</span>
      {np?.canVolume && <button type="button" className={btn} onClick={act(() => spNudgeVolume(-10))} aria-label={t("Musik leiser")}><Volume1 className="size-4" /></button>}
      {np?.canVolume && <button type="button" className={btn} onClick={act(() => spNudgeVolume(10))} aria-label={t("Musik lauter")}><Volume2 className="size-4" /></button>}
      <button type="button" className={btn} onClick={act(np?.playing ? spPause : spPlay)} aria-label={np?.playing ? t("Musik pausieren") : t("Musik abspielen")}>{np?.playing ? <Pause className="size-4" /> : <Play className="size-4" />}</button>
      <button type="button" className={btn} onClick={act(spNext)} aria-label={t("Nächster Titel")}><SkipForward className="size-4" /></button>
    </div>
  );
}
