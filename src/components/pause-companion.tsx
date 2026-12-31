// Pausen-Begleiter: kleines schwebendes Fenster, das über allen Programmen bleibt (Outlook, Teams, PowerPoint …).
// Zeigt die Sitzzeit und die nächste Pause; wenn es Zeit ist, leuchtet es auf. Ein Klick startet die Pause.
// Bevorzugt Dokument-Bild-im-Bild (mit Knöpfen). Wo der Browser das im eingebetteten Fenster nicht erlaubt,
// läuft ein Video-Bild-im-Bild mit zwei kurzen Schleifen („wartet“ / „Pause fällig“):
// „Zurück zum Tab“ startet dann die Pause, „Weiter“ (▶▶|) verschiebt sie um 15 Minuten.
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Clock, Play, X } from "lucide-react";
import { t, getLang } from "@/i18n";
import idleDe from "@/assets/companion/companion-idle-de.mp4";
import dueDe from "@/assets/companion/companion-due-de.mp4";
import idleEn from "@/assets/companion/companion-idle-en.mp4";
import dueEn from "@/assets/companion/companion-due-en.mp4";
import { cn } from "@/lib/utils";
import { BRAND } from "@/lib/brand";

export interface CompanionState { due: boolean; title: string; sub: string; progress: number; busy?: boolean }
type Mode = "doc" | "video" | null;

const VID = {
  de: { idle: idleDe, due: dueDe },
  en: { idle: idleEn, due: dueEn },
};
const vidFor = (due: boolean) => VID[getLang() === "en" ? "en" : "de"][due ? "due" : "idle"];

export function usePauseCompanion(state: CompanionState, onStart: () => void, onSnooze: (min: number) => void) {
  const [mode, setMode] = useState<Mode>(null);
  const [win, setWin] = useState<Window | null>(null);
  const video = useRef<HTMLVideoElement | null>(null);
  const stateRef = useRef(state); stateRef.current = state;
  const startRef = useRef(onStart); startRef.current = onStart;
  const snoozeRef = useRef(onSnooze); snoozeRef.current = onSnooze;
  const supported = typeof window !== "undefined" && ("documentPictureInPicture" in window || (typeof document !== "undefined" && document.pictureInPictureEnabled));

  const close = useCallback(() => {
    win?.close(); setWin(null);
    if (document.pictureInPictureElement) void document.exitPictureInPicture().catch(() => undefined);
    setMode(null);
  }, [win]);

  /** Muss direkt aus einem Klick aufgerufen werden (Browser-Vorgabe). */
  const open = useCallback(async (): Promise<boolean> => {
    const dpip = (window as unknown as { documentPictureInPicture?: { requestWindow: (o: { width: number; height: number }) => Promise<Window> } }).documentPictureInPicture;
    if (dpip) {
      try {
        const w = await dpip.requestWindow({ width: 340, height: 196 });
        for (const sheet of [...document.styleSheets]) {
          try { const st = w.document.createElement("style"); st.textContent = [...sheet.cssRules].map((r) => r.cssText).join("\n"); w.document.head.appendChild(st); }
          catch { if (sheet.href) { const l = w.document.createElement("link"); l.rel = "stylesheet"; l.href = sheet.href; w.document.head.appendChild(l); } }
        }
        w.document.documentElement.className = document.documentElement.className;
        w.document.documentElement.lang = document.documentElement.lang || "de";
        w.document.title = `${BRAND} – ${t("Pausen-Begleiter")}`;
        w.addEventListener("pagehide", () => { setWin(null); setMode(null); }, { once: true });
        setWin(w); setMode("doc");
        return true;
      } catch { /* im eingebetteten Fenster nicht erlaubt → Video */ }
    }
    if (!document.pictureInPictureEnabled) return false;
    try {
      if (!video.current) {
        const v = document.createElement("video"); v.muted = true; v.loop = true; v.playsInline = true;
        v.setAttribute("aria-hidden", "true"); v.style.cssText = "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;bottom:0;left:0";
        document.body.appendChild(v); video.current = v;
      }
      const v = video.current;
      v.src = vidFor(stateRef.current.due);
      await v.play();
      await v.requestPictureInPicture();
      setMode("video");
      const ms = (navigator as Navigator & { mediaSession?: MediaSession }).mediaSession;
      try {
        ms?.setActionHandler("nexttrack", () => snoozeRef.current(15));
        ms?.setActionHandler("play", () => { void v.play(); });
        ms?.setActionHandler("pause", () => { void v.play(); });
      } catch { /* nicht unterstützt */ }
      v.addEventListener("leavepictureinpicture", () => {
        setMode(null);
        // „Zurück zum Tab“: kam der Tab dadurch nach vorn und ist eine Pause fällig, startet sie direkt
        const wasHidden = document.visibilityState === "hidden" || !document.hasFocus();
        window.setTimeout(() => { if (wasHidden && stateRef.current.due && document.visibilityState === "visible") startRef.current(); }, 400);
      }, { once: true });
      return true;
    } catch { return false; }
  }, []);

  /* Video-Begleiter: zwischen „wartet“ und „Pause fällig“ umschalten – das schwebende Fenster bleibt offen */
  useEffect(() => {
    const v = video.current;
    if (mode !== "video" || !v) return;
    const want = vidFor(state.due);
    if (!v.src.endsWith(want)) { v.src = want; void v.play().catch(() => undefined); }
  }, [mode, state.due]);
  useEffect(() => () => { win?.close(); }, [win]);

  const portal = mode === "doc" && win ? createPortal(
    <CompanionCard state={state} onStart={() => { startRef.current(); try { window.focus(); } catch { /* egal */ } }} onSnooze={(m) => snoozeRef.current(m)} onClose={close} />,
    win.document.body,
  ) : null;

  return { active: mode !== null, mode, open, close, supported, portal };
}

function CompanionCard({ state, onStart, onSnooze, onClose }: { state: CompanionState; onStart: () => void; onSnooze: (m: number) => void; onClose: () => void }) {
  const pct = Math.round(Math.min(1, Math.max(0, state.progress)) * 100);
  return (
    <div className={cn("mv-scope-buero flex h-screen flex-col gap-2 overflow-hidden p-3 text-foreground", state.due ? "bg-[color-mix(in_oklab,var(--mv-buero)_22%,var(--background))]" : "bg-background")}>
      <div className="flex items-center gap-3">
        <div className={cn("relative grid size-14 shrink-0 place-items-center rounded-full", state.due && "mv-sit-alert")}
          style={{ background: `conic-gradient(var(--mv-buero) ${pct}%, color-mix(in oklab, currentColor 12%, transparent) 0)` }} aria-hidden="true">
          <span className="grid size-11 place-items-center rounded-full bg-background">{state.due ? <Play className="size-5 text-[var(--mv-buero-ink)]" /> : <Clock className="size-5 opacity-70" />}</span>
        </div>
        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="text-[10px] font-semibold uppercase tracking-wider opacity-70">{BRAND} · {t("Büro")}</p>
          <p className="truncate font-semibold leading-tight">{state.title}</p>
          <p className="truncate text-xs opacity-75">{state.sub}</p>
        </div>
        <button type="button" onClick={onClose} aria-label={t("Begleiter schließen")} className="grid size-8 shrink-0 place-items-center rounded-lg opacity-70 hover:bg-foreground/10 hover:opacity-100"><X className="size-4" aria-hidden="true" /></button>
      </div>
      <div className="mt-auto flex gap-2">
        <button type="button" onClick={onStart} disabled={state.busy}
          className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--mv-buero-deep)] text-sm font-semibold text-white disabled:opacity-50"><Play className="size-4" aria-hidden="true" />{t("Jetzt Pause")}</button>
        <button type="button" onClick={() => onSnooze(15)} className="h-10 rounded-xl border border-foreground/20 px-3 text-sm font-medium">{t("15 Min später")}</button>
      </div>
    </div>
  );
}
