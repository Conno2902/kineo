// Begrüßungsbildschirm: fotorealistische 3D-Szene aus Ebenen (Raum, Lichtstrahlen, Person, Partikel, Glas-Logo).
// Die Ebenen liegen in unterschiedlicher Tiefe und bewegen sich mit Maus/Finger gegeneinander (Parallaxe),
// dazu eine langsame Kamerafahrt. Bei jedem Start (einstellbar), jederzeit ad hoc abspielbar.
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useAppShortcut, useShortcutScope } from "@/components/shortcut-provider";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import { BRAND } from "@/lib/brand";
import widePlate from "@/assets/splash/wide-plate.webp";
import widePerson from "@/assets/splash/wide-person.webp";
import tallPlate from "@/assets/splash/tall-plate.webp";
import tallPerson from "@/assets/splash/tall-person.webp";
import wideTiny from "@/assets/splash/wide-tiny.webp";
import tallTiny from "@/assets/splash/tall-tiny.webp";
import logo3d from "@/assets/splash/logo-3d.webp";

const KEY = "movelet:splash";
const SESSION = "movelet:splashShown";
const DAY = "movelet:splashDay";
export type SplashMode = "immer" | "sitzung" | "tag" | "aus";
/** Einstellung: wann der Begrüßungsbildschirm erscheint (Standard: bei jedem Start). Alte Werte „1“/„0“ werden übernommen. */
export const splashMode = (): SplashMode => {
  try { const v = localStorage.getItem(KEY); return v === "sitzung" || v === "tag" || v === "aus" ? v : v === "0" ? "aus" : "immer"; } catch { return "immer"; }
};
export const setSplashMode = (m: SplashMode) => { try { localStorage.setItem(KEY, m); } catch { /* voll */ } };
const today = () => new Date().toDateString();
export const shouldShowSplash = () => {
  try {
    const m = splashMode();
    if (m === "aus") return false;
    if (m === "sitzung") return !sessionStorage.getItem(SESSION);
    if (m === "tag") return localStorage.getItem(DAY) !== today();
    return true;
  } catch { return false; }
};
const markShown = () => { try { sessionStorage.setItem(SESSION, "1"); localStorage.setItem(DAY, today()); } catch { /* privat */ } };

const DURATION = 4200;
const reduced = () => typeof window !== "undefined" && (window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("mv-reduce"));
const TALL = "(max-aspect-ratio: 4/5)";

function SplashKeys({ onSkip }: { onSkip: () => void }) {
  const scope = useShortcutScope("splash");
  useAppShortcut("enter", onSkip, { scope, description: t("Begrüßung überspringen") });
  useAppShortcut("escape", onSkip, { scope, description: t("Begrüßung überspringen") });
  useAppShortcut("space", onSkip, { scope, description: t("Begrüßung überspringen") });
  return null;
}

/** Eine Bildebene, je nach Bildschirmform Quer- oder Hochformat. */
function Layer({ wide, tall, className, onLoad }: { wide: string; tall: string; className?: string; onLoad?: () => void }) {
  return (
    <picture className={cn("absolute inset-0", className)} aria-hidden="true">
      <source media={TALL} srcSet={tall} />
      <img src={wide} alt="" onLoad={onLoad} decoding="async" draggable={false} className="absolute inset-0 size-full select-none object-cover object-[70%_center] max-[800px]:object-center" />
    </picture>
  );
}

export function Splash({ name, onDone }: { name?: string; onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const [loaded, setLoaded] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const calm = useMemo(reduced, []);
  const total = calm ? 1600 : DURATION;
  const hour = new Date().getHours();
  const greet = hour < 11 ? t("Guten Morgen") : hour < 17 ? t("Hallo") : t("Guten Abend");
  const tagline = hour < 11 ? t("Starte beweglich in den Tag.") : hour < 17 ? t("Zeit für einen kurzen Moment Bewegung.") : t("Schön, dass du da bist – auch nach Feierabend.");
  // Lichtpartikel in drei Tiefen: fern (klein, scharf), mittel, nah (groß, unscharf – Bokeh)
  const particles = useMemo(() => Array.from({ length: 34 }, (_, i) => {
    const depth = i % 3;
    return { left: (i * 37 + depth * 11) % 100, size: depth === 2 ? 10 + ((i * 7) % 12) : 2 + ((i * 5) % 4), depth,
      delay: (i * 260) % 3600, dur: (depth === 2 ? 7000 : 5200) + ((i * 410) % 3600), drift: ((i % 5) - 2) * 16 };
  }), []);
  const ready = loaded >= 2;

  useEffect(() => {
    markShown();
    const a = window.setTimeout(() => setLeaving(true), total);
    return () => window.clearTimeout(a);
  }, [total]);
  useEffect(() => {
    if (!leaving) return;
    const b = window.setTimeout(onDone, calm ? 250 : 750);
    return () => window.clearTimeout(b);
  }, [leaving, onDone, calm]);
  const skip = () => setLeaving(true);
  /** Parallaxe: Neigung der Szene folgt Maus bzw. Finger (direkt als CSS-Variable, ohne Neu-Rendern). */
  const tilt = (e: React.PointerEvent) => {
    if (calm || !rootRef.current) return;
    const r = rootRef.current.getBoundingClientRect();
    rootRef.current.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    rootRef.current.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };

  return createPortal(
    <div ref={rootRef} className={cn("mv-splash dark fixed inset-0 z-[90] overflow-hidden bg-[#05070c] text-white", leaving && "mv-splash-out", calm && "mv-splash-calm", ready && "mv-splash-ready")}
      onClick={skip} onPointerMove={tilt} role="presentation" style={{ ["--mv-splash-ms" as string]: `${total}ms` }}>
      <SplashKeys onSkip={skip} />
      {/* Sofort sichtbar: weiche Vorschau, bis die Ebenen geladen sind */}
      <picture className="absolute inset-0" aria-hidden="true">
        <source media={TALL} srcSet={tallTiny} />
        <img src={wideTiny} alt="" className="absolute inset-0 size-full scale-110 object-cover blur-2xl" />
      </picture>

      {/* 3D-Szene */}
      <div className="mv-splash-stage absolute inset-0">
        <div className="mv-splash-scene absolute inset-0">
          <div className="mv-splash-layer mv-splash-far"><Layer wide={widePlate} tall={tallPlate} className="mv-splash-plate" onLoad={() => setLoaded((n) => n + 1)} /></div>
          {!calm && (
            <div className="mv-splash-layer mv-splash-mid pointer-events-none" aria-hidden="true">
              <span className="mv-splash-rays absolute inset-0" />
              {particles.filter((p) => p.depth < 2).map((p, i) => (
                <span key={i} className="mv-splash-dot absolute bottom-[-12px] rounded-full"
                  style={{ left: `${p.left}%`, width: p.size, height: p.size, animationDelay: `${p.delay}ms`, animationDuration: `${p.dur}ms`, ["--dx" as string]: `${p.drift}px`, opacity: 0 }} />
              ))}
            </div>
          )}
          <div className="mv-splash-layer mv-splash-near"><Layer wide={widePerson} tall={tallPerson} className="mv-splash-person" onLoad={() => setLoaded((n) => n + 1)} /></div>
          {!calm && (
            <div className="mv-splash-layer mv-splash-front pointer-events-none" aria-hidden="true">
              {particles.filter((p) => p.depth === 2).map((p, i) => (
                <span key={i} className="mv-splash-dot mv-splash-bokeh absolute bottom-[-30px] rounded-full"
                  style={{ left: `${p.left}%`, width: p.size, height: p.size, animationDelay: `${p.delay}ms`, animationDuration: `${p.dur}ms`, ["--dx" as string]: `${p.drift}px`, opacity: 0 }} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Lesbarkeit und Lichtstimmung */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgb(5_7_12/0.9)_0%,rgb(5_7_12/0.55)_36%,rgb(5_7_12/0)_66%)] max-[800px]:bg-[linear-gradient(180deg,rgb(5_7_12/0.88)_0%,rgb(5_7_12/0.5)_34%,rgb(5_7_12/0)_56%)]" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-[#05070c] to-transparent" aria-hidden="true" />
      <span className="mv-splash-aura pointer-events-none absolute -left-[12%] top-[6%] size-[55vmax] rounded-full opacity-35 blur-[90px]" style={{ background: "radial-gradient(circle, var(--primary), transparent 65%)" }} aria-hidden="true" />
      {!calm && <span className="mv-splash-sweep pointer-events-none absolute inset-y-0 -left-1/2 w-1/2" aria-hidden="true" />}
      <div className="mv-splash-vignette pointer-events-none absolute inset-0" aria-hidden="true" />

      {/* Inhalt in eigener Tiefe: Glas-Logo, Schriftzug, Begrüßung */}
      <div className="mv-splash-ui relative flex h-full flex-col justify-center px-8 pb-[16vh] sm:px-14 max-[800px]:justify-start max-[800px]:pb-0 max-[800px]:pt-[9vh] max-[800px]:text-center lg:px-24">
        <div className="max-w-xl max-[800px]:mx-auto">
          <div className="mv-splash-logo relative inline-block size-28 sm:size-36">
            <svg viewBox="0 0 100 100" className="absolute -inset-5 size-[calc(100%+2.5rem)]" aria-hidden="true">
              <circle cx="50" cy="50" r="47" fill="none" stroke="url(#mv-splash-ring)" strokeWidth="1" className="mv-splash-ring" pathLength={100} />
              <defs><linearGradient id="mv-splash-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffd28a" /><stop offset=".5" stopColor="#ff9a5a" /><stop offset="1" stopColor="#8b7bff" /></linearGradient></defs>
            </svg>
            <span className="mv-splash-logo-float absolute inset-0">
              <img src={logo3d} alt="" className="size-full drop-shadow-[0_18px_40px_rgb(255_150_80/0.45)]" draggable={false} />
              <span className="mv-splash-logo-shine absolute inset-[6%] overflow-hidden rounded-[28%]" aria-hidden="true" />
            </span>
            <img src={logo3d} alt="" className="mv-splash-reflect pointer-events-none absolute left-0 top-full mt-1 w-full opacity-25 blur-[2px]" aria-hidden="true" draggable={false} />
          </div>
          <h1 className="mt-10 flex gap-[0.04em] text-5xl font-semibold uppercase tracking-[0.34em] [perspective:600px] sm:text-6xl max-[800px]:justify-center" aria-label={BRAND}>
            {BRAND.split("").map((c, i) => <span key={i} className="mv-splash-letter inline-block" style={{ animationDelay: `${(calm ? 0 : 650) + i * 95}ms` }} aria-hidden="true">{c}</span>)}
          </h1>
          <p className="mv-splash-fade mt-5 text-xl font-medium text-white/95 sm:text-2xl" style={{ animationDelay: calm ? "0ms" : "1250ms" }}>
            {name ? t("{greet}, {name}", { greet, name }) : greet}
          </p>
          <p className="mv-splash-fade mt-1.5 text-base text-white/75 sm:text-lg" style={{ animationDelay: calm ? "0ms" : "1450ms" }}>{tagline}</p>
          <div className="mv-splash-fade mt-8 h-[3px] w-56 overflow-hidden rounded-full bg-white/12 max-[800px]:mx-auto" style={{ animationDelay: calm ? "0ms" : "700ms" }} aria-hidden="true">
            <span className="mv-splash-bar block h-full rounded-full bg-gradient-to-r from-[#ffd28a] via-[#ff9a5a] to-[#8b7bff]" />
          </div>
        </div>
      </div>
      <p className="mv-splash-fade pointer-events-none absolute inset-x-0 bottom-[calc(1.5rem+env(safe-area-inset-bottom))] text-center text-xs tracking-wide text-white/60" style={{ animationDelay: calm ? "0ms" : "1800ms" }}>
        {t("Tippen, um zu starten")}
      </p>
      <button type="button" autoFocus onClick={(e) => { e.stopPropagation(); skip(); }}
        className="absolute right-4 top-[calc(1rem+env(safe-area-inset-top))] rounded-full border border-white/20 bg-black/30 px-3.5 py-1.5 text-xs font-medium text-white/85 backdrop-blur hover:bg-black/50 focus-visible:outline-2 focus-visible:outline-white">
        {t("Überspringen")}
      </button>
      <span className="sr-only" role="status">{t("{brand} wird gestartet.", { brand: BRAND })}</span>
    </div>,
    document.body,
  );
}
