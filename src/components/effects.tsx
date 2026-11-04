import { useEffect, useMemo, useRef, useState } from "react";
import { t } from "@/i18n";
import { prefersReduced } from "@/lib/motion";

const reduced = () => typeof window !== "undefined" && prefersReduced();

/** Zahl zählt beim Erscheinen sanft hoch. */
export function CountUp({ value, duration = 900, className }: { value: number; duration?: number; className?: string }) {
  const [shown, setShown] = useState(() => (reduced() ? value : 0));
  const from = useRef(0);
  useEffect(() => {
    if (reduced()) { setShown(value); return; }
    const start = performance.now(), a = from.current;
    let raf = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / duration), e = 1 - (1 - k) ** 3;
      setShown(Math.round(a + (value - a) * e));
      if (k < 1) raf = requestAnimationFrame(step); else from.current = value;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <span className={className}>{shown}</span>;
}

/** Feier-Effekt: Lichtfunken und Ringwelle (rein dekorativ). */
export function Celebration() {
  const sparks = useMemo(() => Array.from({ length: 46 }, (_, i) => {
    const a = (i / 46) * Math.PI * 2 + Math.random() * 0.3, d = 90 + Math.random() * 170;
    const colors = ["var(--primary)", "#ffd28a", "#ff5e7a", "#5ee7ff", "#8b7bff"];
    return { x: Math.cos(a) * d, y: Math.sin(a) * d - 40, r: Math.random() * 360, c: colors[i % colors.length], s: 4 + Math.random() * 6, delay: Math.random() * 120 };
  }), []);
  if (reduced()) return null;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-visible" aria-hidden="true">
      <div className="mv-wave absolute left-1/2 top-1/2 size-40 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary" />
      <div className="mv-wave absolute left-1/2 top-1/2 size-40 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[var(--mv-accent2)]" style={{ animationDelay: "180ms" }} />
      {sparks.map((p, i) => (
        <span key={i} className="mv-spark absolute left-1/2 top-1/2 rounded-[2px]"
          style={{ width: p.s, height: p.s * 0.45, background: p.c, ["--tx" as string]: `${p.x}px`, ["--ty" as string]: `${p.y}px`, ["--rot" as string]: `${p.r}deg`, animationDelay: `${p.delay}ms` }} />
      ))}
    </div>
  );
}

/** Start-Countdown 3 · 2 · 1 vor der Routine. */
export function StartCountdown({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(3);
  const done = useRef(onDone); done.current = onDone;
  useEffect(() => {
    if (n === 0) { const id = setTimeout(() => done.current(), 450); return () => clearTimeout(id); }
    const id = setTimeout(() => setN((x) => x - 1), 800);
    return () => clearTimeout(id);
  }, [n]);
  return (
    <div className="absolute inset-0 z-30 grid place-items-center rounded-2xl bg-black/55 backdrop-blur-md" role="status" aria-live="assertive">
      <div className="relative grid place-items-center">
        <div key={`r${n}`} className="mv-count-ring absolute size-48 rounded-full border-2 border-primary" />
        <span key={n} className="mv-count text-8xl font-bold tabular-nums text-white">{n === 0 ? t("Los!") : n}</span>
      </div>
      <button type="button" onClick={() => done.current()} className="absolute bottom-5 rounded-lg px-3 py-2 text-sm text-white/85 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-white">{t("Überspringen")}</button>
    </div>
  );
}

/** Atem-Begleiter: Kugel wächst beim Einatmen (4 s) und schrumpft beim Ausatmen (6 s). */
export function BreathOrb({ running }: { running: boolean }) {
  const [phase, setPhase] = useState<"ein" | "aus">("ein");
  useEffect(() => {
    if (!running) return;
    const id = setTimeout(() => setPhase((p) => (p === "ein" ? "aus" : "ein")), phase === "ein" ? 4000 : 6000);
    return () => clearTimeout(id);
  }, [phase, running]);
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[18%] z-10 grid place-items-center" aria-live="polite">
      <div className="relative grid size-56 place-items-center">
        <div className={`mv-orb absolute inset-0 rounded-full ${phase === "ein" ? "mv-orb-in" : "mv-orb-out"}`} style={{ animationPlayState: running ? "running" : "paused" }} />
        <span className="relative text-lg font-semibold tracking-wide text-white drop-shadow">{phase === "ein" ? t("Einatmen") : t("Ausatmen")}</span>
      </div>
    </div>
  );
}
