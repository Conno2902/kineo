// Begrüßungsbildschirm: Wahl zwischen „Büro“ und „Studio“ als filmische Doppel-Szene.
// Zwei fotorealistische Bilder mit eigenen Lichteffekten (Sonnenstrahlen, Staub, Linsenreflex bzw. Dunst, Funken, LED-Puls).
// Darüberfahren öffnet die Szene, die andere tritt zurück; Antippen wählt den Bereich. Bleibt stehen, bis du wählst.
// Oben links: Frau/Mann auf den Bildern direkt umschalten.
// Wow-Ebene (20.11.): Die Musik wird sichtbar – Handpan = Lichtwelle aus dem Logo, Kalimba = Funkeln im Büro-Licht,
// Trommel = Herzschlag-Glühen im Studio. Mit Maus: Tiefe (Ebenen verschieben sich) und ein Lichtkegel folgt dem Zeiger.
// Am Handy wandert der Klang von selbst zwischen Büro und Studio (nur Ton und Licht, nichts verschiebt sich).
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Briefcase, Dumbbell, Play, Volume2, VolumeX } from "lucide-react";
import { focusAmbience, playFigure, playPick, playWelcome, preloadAmbience, setSplashSound, soundRunning, splashSoundOn, stopAmbience, trySoundNow, unlockSound } from "@/lib/splash-sound";
import { useAppShortcut, useShortcutScope } from "@/components/shortcut-provider";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import { BRAND } from "@/lib/brand";
import { phoneDirect } from "@/lib/phone-mode";
import officeImg from "@/assets/splash/office.webp";
import gymImg from "@/assets/splash/gym.webp";
import officeTiny from "@/assets/splash/office-tiny.webp";
import gymTiny from "@/assets/splash/gym-tiny.webp";
import officeImgW from "@/assets/splash/office-w.webp";
import gymImgW from "@/assets/splash/gym-w.webp";
import officeTinyW from "@/assets/splash/office-w-tiny.webp";
import gymTinyW from "@/assets/splash/gym-w-tiny.webp";
import { figure, setFigurePref } from "@/lib/figure";
import logo3d from "@/assets/splash/logo-3d.webp";
import { kwOnNote } from "@/lib/klangwelt";
import { BAR } from "@/lib/klangwelt-score";

const KEY = "movelet:splash";
const SESSION = "movelet:splashShown";
const DAY = "movelet:splashDay";
export type SplashMode = "immer" | "sitzung" | "tag" | "aus";
export type SplashSide = "buero" | "studio";
/** Einstellung: wann der Begrüßungsbildschirm erscheint (Standard: bei jedem Start). Alte Werte „1“/„0“ werden übernommen. */
export const splashMode = (): SplashMode => {
  try { const v = localStorage.getItem(KEY); return v === "sitzung" || v === "tag" || v === "aus" ? v : v === "0" ? "aus" : "immer"; } catch { return "immer"; }
};
export const setSplashMode = (m: SplashMode) => { try { localStorage.setItem(KEY, m); } catch { /* voll */ } };
const today = () => new Date().toDateString();
export const shouldShowSplash = () => {
  try {
    const m = splashMode();
    if (m === "aus" || phoneDirect()) return false;
    if (m === "sitzung") return !sessionStorage.getItem(SESSION);
    if (m === "tag") return localStorage.getItem(DAY) !== today();
    return true;
  } catch { return false; }
};
const markShown = () => { try { sessionStorage.setItem(SESSION, "1"); localStorage.setItem(DAY, today()); } catch { /* privat */ } };
const reduced = () => typeof window !== "undefined" && (window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("mv-reduce"));
const noHover = () => typeof window !== "undefined" && window.matchMedia("(hover: none)").matches;

function SplashKeys({ onPick, onMove, onLast }: { onPick: () => void; onMove: (s: SplashSide) => void; onLast: () => void }) {
  const scope = useShortcutScope("splash");
  useAppShortcut("enter", onPick, { scope, description: t("Bereich öffnen") });
  useAppShortcut("escape", onLast, { scope, description: t("Zuletzt genutzten Bereich öffnen") });
  useAppShortcut("arrowleft", () => onMove("buero"), { scope, description: t("Büro wählen") });
  useAppShortcut("arrowup", () => onMove("buero"), { scope, description: t("Büro wählen") });
  useAppShortcut("arrowright", () => onMove("studio"), { scope, description: t("Studio wählen") });
  useAppShortcut("arrowdown", () => onMove("studio"), { scope, description: t("Studio wählen") });
  return null;
}

interface SideInfo { id: SplashSide; img: string; tiny: string; eyebrow: string; title: string; desc: string; stat?: string; icon: typeof Briefcase }

export function Splash({ name, onDone, last = "buero", stats, day, quick }: { name?: string; onDone: (side: SplashSide, quick?: boolean) => void; last?: SplashSide; stats?: Partial<Record<SplashSide, string>>; /** Tagesbezug, z. B. „Dienstag: 2 von 3 Pausen – noch eine?“ */ day?: string;
  /** Schnellstart für Wiederkehrer: ein Tipp startet direkt die Pause bzw. das heutige Workout. */ quick?: { side: SplashSide; label: string } }) {
  const [hover, setHover] = useState<SplashSide | null>(null);
  const [pick, setPick] = useState<SplashSide | null>(null);
  const [loaded, setLoaded] = useState(0);
  const calm = useMemo(reduced, []);
  const touch = useMemo(noHover, []);
  const user = useRef(false);
  const btn = useRef<Record<SplashSide, HTMLButtonElement | null>>({ buero: null, studio: null });
  const hour = new Date().getHours();
  const greet = hour < 11 ? t("Guten Morgen") : hour < 17 ? t("Hallo") : t("Guten Abend");
  const ready = loaded >= 2;

  useEffect(() => { markShown(); }, []);
  const root = useRef<HTMLDivElement | null>(null);
  const fx = useRef<{ buero: HTMLSpanElement | null; studio: HTMLSpanElement | null; ring: HTMLSpanElement | null }>({ buero: null, studio: null, ring: null });

  /* Musik sichtbar machen: jede Note löst genau zum Anschlag einen Lichteffekt aus (Web Animations, ohne React-Neuzeichnen) */
  useEffect(() => {
    if (calm) return;
    let alive = true; let live = 0;
    const timers = new Set<number>();
    const fire = (layer: string, v: number, inst: string) => {
      if (!alive || live > 10) return;
      const host = layer === "mitte" ? fx.current.ring : layer === "buero" ? fx.current.buero : fx.current.studio;
      if (!host || typeof host.animate !== "function") return;
      const el = document.createElement("i");
      let anim: Animation;
      if (layer === "mitte") {
        el.className = "mv-sp-ripple";
        anim = el.animate([{ transform: "translate(-50%,-50%) scale(.55)", opacity: 0.18 + v * 0.5 }, { transform: "translate(-50%,-50%) scale(3.4)", opacity: 0 }], { duration: 1500 + v * 900, easing: "cubic-bezier(.15,.7,.3,1)" });
      } else if (layer === "buero") {
        el.className = "mv-sp-glint";
        el.style.left = `${6 + Math.random() * 62}%`; el.style.top = `${8 + Math.random() * 52}%`;
        const sc = 0.6 + v * 0.9;
        anim = el.animate([{ transform: "translate(-50%,-50%) scale(0) rotate(0deg)", opacity: 0 }, { transform: `translate(-50%,-50%) scale(${sc}) rotate(45deg)`, opacity: 1, offset: 0.18 }, { transform: "translate(-50%,-50%) scale(0) rotate(90deg)", opacity: 0 }], { duration: 900 + v * 500, easing: "ease-out" });
      } else {
        el.className = "mv-sp-beat"; void inst;
        anim = el.animate([{ opacity: 0 }, { opacity: Math.min(0.85, 0.25 + v * 0.7), offset: 0.08 }, { opacity: 0 }], { duration: 750 + v * 400, easing: "cubic-bezier(.2,.7,.3,1)" });
      }
      host.appendChild(el); live += 1;
      anim.onfinish = anim.oncancel = () => { el.remove(); live -= 1; };
    };
    const off = kwOnNote((layer, v, inst, inS) => {
      const id = window.setTimeout(() => { timers.delete(id); fire(layer, v, inst); }, inS * 1000);
      timers.add(id);
    });
    return () => { alive = false; off(); for (const id of timers) window.clearTimeout(id); };
  }, [calm]);

  /* Tiefe mit der Maus: Bild, Partikel, Schriftzug und Text liegen auf verschiedenen Ebenen; ein Lichtkegel folgt dem Zeiger */
  useEffect(() => {
    const el = root.current;
    if (calm || !el || !window.matchMedia("(pointer: fine)").matches) return;
    let raf = 0, mx = 0, my = 0, lx = 50, ly = 40;
    const apply = () => { raf = 0; el.style.setProperty("--mx", mx.toFixed(3)); el.style.setProperty("--my", my.toFixed(3)); el.style.setProperty("--lx", `${lx.toFixed(1)}%`); el.style.setProperty("--ly", `${ly.toFixed(1)}%`); };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mx = (e.clientX / window.innerWidth) * 2 - 1; my = (e.clientY / window.innerHeight) * 2 - 1;
      lx = (e.clientX / window.innerWidth) * 100; ly = (e.clientY / window.innerHeight) * 100;
      el.dataset.px = "1";
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const leave = () => { mx = 0; my = 0; delete el.dataset.px; if (!raf) raf = requestAnimationFrame(apply); };
    el.addEventListener("pointermove", move); el.addEventListener("pointerleave", leave);
    return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); if (raf) cancelAnimationFrame(raf); };
  }, [calm]);
  /* Klang: Begrüßung sofort, falls der Browser Ton schon erlaubt – sonst nach dem ersten Tipp auf den Lautsprecher, eine Taste oder die Wahl */
  const [snd, setSnd] = useState(() => splashSoundOn());
  const [live, setLive] = useState(false);
  const welcomed = useRef(false);
  const welcome = () => { if (welcomed.current) return; welcomed.current = true; playWelcome(); if (touch) wander(); };
  /* Am Handy gibt es kein Darüberfahren: der Klang wandert von selbst Büro → Studio → beide; dazu nur sanftes Licht */
  const wanderTimers = useRef<number[]>([]);
  const wander = () => {
    for (const id of wanderTimers.current) window.clearTimeout(id);
    const at = (bars: number, side: SplashSide | null) => window.setTimeout(() => {
      if (user.current || pick) return;
      focusAmbience(side);
      const el = root.current; if (el) { if (side) el.dataset.wander = side; else delete el.dataset.wander; }
    }, (0.3 + bars * BAR) * 1000);
    wanderTimers.current = [at(3, "buero"), at(6, "studio"), at(9, null)];
  };
  useEffect(() => () => { for (const id of wanderTimers.current) window.clearTimeout(id); }, []);
  useEffect(() => () => stopAmbience(1.4), []);
  useEffect(() => {
    /* Datensparmodus bzw. langsames Netz: Klänge erst laden, wenn jemand tippt – nicht schon beim Öffnen */
    const net = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (!splashSoundOn() || net?.saveData || /(^|-)2g$|^3g$/.test(net?.effectiveType ?? "")) return;
    preloadAmbience();
    const id = window.setTimeout(() => { if (trySoundNow()) { setLive(true); welcome(); } }, 450);
    return () => window.clearTimeout(id);
  }, []);
  const wake = () => { if (!snd || soundRunning()) return Promise.resolve(soundRunning()); return unlockSound().then((ok) => { setLive(ok); return ok; }); };
  const toggleSound = () => {
    if (snd && live) { setSnd(false); setSplashSound(false); setLive(false); stopAmbience(0.2); return; }
    setSnd(true); setSplashSound(true);
    void unlockSound().then((ok) => { setLive(ok); if (ok) { welcomed.current = false; welcome(); } });
  };
  const choose = (s: SplashSide) => {
    if (pick) return;
    user.current = true; if (root.current) delete root.current.dataset.wander;
    setPick(s); setHover(s);
    void wake().then((ok) => { if (ok) playPick(s); });
    window.setTimeout(() => onDone(s), calm ? 120 : touch ? 700 : 1250);
  };
  /* Schnellstart: Welt wählen und direkt loslegen – kürzere Überblendung als beim normalen Öffnen */
  const chooseQuick = (s: SplashSide) => {
    if (pick) return;
    user.current = true; if (root.current) delete root.current.dataset.wander;
    setPick(s); setHover(s);
    void wake().then((ok) => { if (ok) playPick(s); });
    window.setTimeout(() => onDone(s, true), calm ? 60 : touch ? 420 : 650);
  };
  const move = (s: SplashSide) => {
    user.current = true; setHover(s); btn.current[s]?.focus();
    void wake().then((ok) => { if (!ok) return; if (!welcomed.current) welcome(); focusAmbience(s); });
  };
  const hoverIn = (s: SplashSide) => { user.current = true; setHover(s); if (soundRunning()) focusAmbience(s); };

  // Funken, Staub und Kreide: feste Zufallsmuster, damit nichts beim Neu-Rendern springt
  const few = touch || (typeof window !== "undefined" && window.innerWidth < 768);
  const dust = useMemo(() => Array.from({ length: few ? 12 : 34 }, (_, i) => ({ x: (i * 53) % 100, y: (i * 29) % 100, s: 1.5 + ((i * 7) % 4), d: 9 + ((i * 13) % 9), dl: -((i * 1.7) % 12), o: 0.35 + ((i * 11) % 6) / 10 })), [few]);
  const embers = useMemo(() => Array.from({ length: few ? 12 : 30 }, (_, i) => ({ x: 8 + ((i * 41) % 86), s: 2 + ((i * 5) % 4), d: 4 + ((i * 7) % 5), dl: -((i * 0.9) % 8), dx: ((i % 7) - 3) * 14 })), [few]);
  const chalk = useMemo(() => Array.from({ length: 22 }, (_, i) => ({ a: (i / 22) * Math.PI * 2, r: 60 + ((i * 37) % 120), s: 3 + ((i * 3) % 6) })), []);

  /* Person auf den Bildern: direkt hier umschaltbar, gilt ab sofort auch für die nächsten Starts */
  const [fig, setFig] = useState<"w" | "m">(figure);
  const fem = fig === "w";
  const pickFig = (v: "w" | "m") => {
    if (v === fig || pick) return;
    setFig(v); setFigurePref(v);
    void wake().then((ok) => { if (ok) playFigure(v); });
  };
  const sides: SideInfo[] = [
    { id: "buero", img: fem ? officeImgW : officeImg, tiny: fem ? officeTinyW : officeTiny, icon: Briefcase, eyebrow: t("Büro"), title: t("Bewegungspausen"), desc: t("Kurze Pausen für Nacken, Rücken und Kopf – passend zu deinem Arbeitstag."), stat: stats?.buero },
    { id: "studio", img: fem ? gymImgW : gymImg, tiny: fem ? gymTinyW : gymTiny, icon: Dumbbell, eyebrow: t("Studio"), title: t("Training"), desc: t("Workouts mit Coach, Satz-Logger und Analyse – gemacht fürs Fitnessstudio."), stat: stats?.studio },
  ];

  return createPortal(
    <div ref={root} role="dialog" aria-modal="true" aria-label={t("Willkommen bei {brand}", { brand: BRAND })}
      className={cn("mv-sp dark fixed inset-0 z-[90] overflow-hidden bg-black text-white", calm && "mv-sp-calm", ready && "mv-sp-ready", pick && "mv-sp-picked")}
      data-hover={hover ?? undefined} data-pick={pick ?? undefined}>
      <SplashKeys onPick={() => choose(hover ?? last)} onMove={move} onLast={() => choose(last)} />

      <div className="mv-sp-split absolute inset-0 flex flex-col md:flex-row">
        {sides.map((s) => (
          <button key={s.id} ref={(el) => { btn.current[s.id] = el; }} type="button" data-side={s.id} data-state={pick ? (pick === s.id ? "on" : "gone") : hover === s.id ? "on" : hover ? "off" : "idle"}
            onPointerEnter={(e) => { if (e.pointerType === "mouse") hoverIn(s.id); }}
            onPointerLeave={(e) => { if (e.pointerType === "mouse" && !pick) { setHover(null); focusAmbience(null); } }}
            onFocus={() => setHover(s.id)} onClick={() => choose(s.id)}
            aria-label={`${s.eyebrow}: ${s.title}. ${s.desc}`}
            className={cn("mv-sp-half group relative min-h-0 min-w-0 overflow-hidden text-left outline-none", `mv-sp-${s.id}`)}>
            {/* Bild mit langsamer Kamerafahrt */}
            <span className="mv-sp-img absolute inset-0" aria-hidden="true">
              <img src={s.tiny} alt="" className="absolute inset-0 size-full scale-110 object-cover blur-xl" />
              <img key={s.img} src={s.img} alt="" decoding="async" draggable={false} onLoad={() => setLoaded((n) => n + 1)}
                className="mv-sp-photo mv-sp-fade absolute inset-0 size-full select-none object-cover" />
            </span>

            {/* Lichteffekte je Szene */}
            {s.id === "buero" ? (
              <span className="mv-sp-fx pointer-events-none absolute inset-0" aria-hidden="true">
                <span className="mv-sp-rays absolute inset-0" />
                <span className="mv-sp-sun absolute" />
                <span className="mv-sp-flare absolute inset-0"><i /><i /><i /><i /></span>
                {!calm && dust.map((p, i) => <span key={i} className="mv-sp-dust absolute rounded-full" style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.s, height: p.s, animationDuration: `${p.d}s`, animationDelay: `${p.dl}s`, ["--o" as string]: p.o }} />)}
                <span className="mv-sp-leak absolute inset-0" />
              </span>
            ) : (
              <span className="mv-sp-fx pointer-events-none absolute inset-0" aria-hidden="true">
                <span className="mv-sp-haze absolute inset-0" />
                <span className="mv-sp-haze mv-sp-haze2 absolute inset-0" />
                <span className="mv-sp-led absolute" />
                <span className="mv-sp-chalk absolute">{chalk.map((c, i) => <i key={i} style={{ ["--tx" as string]: `${Math.cos(c.a) * c.r}px`, ["--ty" as string]: `${Math.sin(c.a) * c.r * 0.6 - 30}px`, width: c.s, height: c.s, animationDelay: `${(i % 5) * 40}ms` }} />)}</span>
                {!calm && embers.map((p, i) => <span key={i} className="mv-sp-ember absolute bottom-[-10px] rounded-full" style={{ left: `${p.x}%`, width: p.s, height: p.s, animationDuration: `${p.d}s`, animationDelay: `${p.dl}s`, ["--dx" as string]: `${p.dx}px` }} />)}
                <span className="mv-sp-flicker absolute inset-0" />
              </span>
            )}

            {/* Farbe und Lesbarkeit */}
            <span className="mv-sp-shade pointer-events-none absolute inset-0" aria-hidden="true" />
            <span className="mv-sp-word pointer-events-none absolute select-none font-black uppercase" aria-hidden="true">{s.eyebrow}</span>
            {/* Musik sichtbar: Funkeln (Büro) bzw. Herzschlag-Glühen (Studio) – über dem Schatten, unter dem Text */}
            <span ref={(el) => { fx.current[s.id] = el; }} className="mv-sp-notes pointer-events-none absolute inset-0" aria-hidden="true" />

            {/* Inhalt */}
            <span className="mv-sp-copy absolute inset-x-0 bottom-0 flex flex-col gap-2 p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:p-10 lg:p-14">
              <span className="mv-sp-eyebrow inline-flex w-fit items-center gap-2 rounded-full border border-white/25 bg-black/30 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] backdrop-blur-md">
                <s.icon className="size-3.5" aria-hidden="true" />{s.eyebrow}
              </span>
              <span className="text-3xl font-semibold tracking-tight sm:text-5xl">{s.title}</span>
              <span className="mv-sp-desc line-clamp-2 max-w-md text-sm text-white/85 sm:line-clamp-none sm:text-base">{s.desc}</span>
              {s.stat && <span className="mv-sp-desc text-xs font-medium text-white/70">{s.stat}</span>}
              <span className="mv-sp-cta mt-2 inline-flex w-fit items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold">
                {s.id === last ? t("Weiter im {x}", { x: s.eyebrow }) : t("{x} öffnen", { x: s.eyebrow })}<ArrowRight className="size-4" aria-hidden="true" />
              </span>
            </span>
          </button>
        ))}
      </div>

      {/* Kopf: Glas-Logo, Schriftzug, Begrüßung – am Handy als eigenes Band über den Szenen, damit nichts überlappt */}
      <div className="mv-sp-head pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center px-6 pt-[calc(1rem+env(safe-area-inset-top))] text-center sm:pt-10">
        <span className="mv-sp-logo relative block size-12 sm:size-20">
          <span ref={(el) => { fx.current.ring = el; }} className="mv-sp-ripples pointer-events-none absolute left-1/2 top-1/2 size-0" aria-hidden="true" />
          <img src={logo3d} alt="" className="mv-sp-logo-img relative size-full drop-shadow-[0_12px_30px_rgb(255_150_80/0.5)]" draggable={false} />
          <span className="mv-sp-logo-shine absolute inset-[6%] overflow-hidden rounded-[28%]" aria-hidden="true" />
        </span>
        <h1 className="mt-2 flex gap-[0.04em] pl-[0.42em] text-xl font-semibold uppercase tracking-[0.42em] sm:mt-3 sm:text-3xl" aria-label={BRAND}>
          {BRAND.split("").map((c, i) => <span key={i} className="mv-sp-letter inline-block" style={{ animationDelay: `${300 + i * 80}ms` }} aria-hidden="true">{c}</span>)}
        </h1>
        <p className="mv-sp-greet mt-1 text-sm font-medium text-white/90 sm:mt-2 sm:text-lg">{name ? t("{greet}, {name}.", { greet, name }) : `${greet}.`} {day ? null : t("Wohin geht’s heute?")}</p>
        {day && <p className="mv-sp-day mt-1.5 inline-flex max-w-[min(92vw,34rem)] items-center gap-2 rounded-full border border-white/20 bg-black/35 px-3.5 py-1 text-xs font-medium text-white/90 backdrop-blur-md sm:text-sm"><span className="mv-sp-day-dot size-1.5 shrink-0 rounded-full" aria-hidden="true" />{day}</p>}
        {quick && (
          <button type="button" onClick={() => chooseQuick(quick.side)} disabled={!!pick} data-kineo-quick={quick.side}
            className="mv-sp-quick pointer-events-auto mt-2.5 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-neutral-950 shadow-[0_10px_40px_-10px_rgb(255_190_120/0.85)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-12 sm:px-6 sm:text-base">
            <Play className="size-4 fill-current" aria-hidden="true" />{quick.label}
          </button>
        )}
      </div>

      <p className="mv-sp-hint pointer-events-none absolute inset-x-0 bottom-3 hidden text-center text-[11px] tracking-wide text-white/55 md:block">
        {t("← → wählen · Enter öffnen · Esc: zuletzt genutzt ({x})", { x: last === "studio" ? t("Studio") : t("Büro") })}
      </p>
      <button type="button" onClick={toggleSound} aria-pressed={snd && live} aria-label={snd && live ? t("Klänge aus") : t("Klänge an")}
        className="mv-sp-sound absolute right-3 top-[calc(0.75rem+env(safe-area-inset-top))] z-[10] grid size-11 place-items-center rounded-full border border-white/25 bg-black/35 text-white/90 backdrop-blur-md focus-visible:outline-2 focus-visible:outline-white sm:right-5 sm:top-5">
        {snd && live ? <Volume2 className="size-4" aria-hidden="true" /> : <VolumeX className="size-4" aria-hidden="true" />}
      </button>
      <div role="group" aria-label={t("Person auf den Bildern")}
        className="mv-sp-sound absolute left-3 top-[calc(0.75rem+env(safe-area-inset-top))] z-[10] flex rounded-full border border-white/25 bg-black/35 p-0.5 backdrop-blur-md sm:left-5 sm:top-5">
        {(["w", "m"] as const).map((v) => (
          <button key={v} type="button" onClick={() => pickFig(v)} aria-pressed={fig === v}
            className={cn("h-9 min-w-[3.75rem] rounded-full px-3 text-xs font-semibold tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-white",
              fig === v ? "bg-white text-black" : "text-white/80 hover:text-white")}>
            {v === "w" ? t("Frau") : t("Mann")}
          </button>
        ))}
      </div>
      <span className="mv-sp-torch pointer-events-none absolute inset-0" aria-hidden="true" />
      <span className="mv-sp-grain pointer-events-none absolute inset-0" aria-hidden="true" />
      <span className="mv-sp-bars pointer-events-none absolute inset-0" aria-hidden="true" />
      <span className="mv-sp-flash pointer-events-none absolute inset-0" aria-hidden="true" />
    </div>,
    document.body,
  );
}
