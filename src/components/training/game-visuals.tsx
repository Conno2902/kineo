// Spielgeräte fürs Studio: Würfel (mit Augen) und Glücksrad (SVG) – rein darstellend, Ergebnis kommt immer aus dem Spielplan.
import { useEffect, useRef, useState } from "react";
import type { WheelSeg } from "@/lib/gym-play";
import { gById } from "@/data/gym";
import { gName } from "@/components/training/exercise-visual";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";

const PIPS: Record<number, [number, number][]> = {
  1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [0, 2], [2, 0], [2, 2]],
  5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]], 6: [[0, 0], [1, 0], [2, 0], [0, 2], [1, 2], [2, 2]],
};
/** Würfel mit Augen; `tone` färbt den Würfel (Übung = Akzent, Menge = hell). */
export function Die({ value, tone = "light", className, label }: { value: number; tone?: "accent" | "light"; className?: string; label?: string }) {
  return (
    <span role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : "true"}
      className={cn("relative block aspect-square rounded-[22%] shadow-[inset_0_-3px_0_rgb(0_0_0/0.18),0_10px_24px_-12px_rgb(0_0_0/0.8)]",
        tone === "accent" ? "bg-primary text-primary-foreground" : "bg-[#fbfaf7] text-[#111317]", className)}>
      {/* Augen in einem 3×3-Raster mit festem Rand (in % der Würfelgröße, nicht des Elternelements) */}
      <span className="absolute inset-[15%] grid grid-cols-3 grid-rows-3">
        {(PIPS[value] ?? []).map(([r, c], i) => (
          <span key={i} className="m-auto aspect-square w-[64%] rounded-full bg-current" style={{ gridRow: r + 1, gridColumn: c + 1 }} />
        ))}
      </span>
    </span>
  );
}

const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Zwei Würfel: rollen kurz (zufällige Augen), dann zeigen sie das Ergebnis. */
export function DicePair({ a, b, rolling }: { a?: number; b?: number; rolling: boolean }) {
  const [face, setFace] = useState<[number, number]>([a ?? 1, b ?? 1]);
  useEffect(() => {
    if (!rolling || reduced()) { setFace([a ?? 1, b ?? 1]); return; }
    const id = window.setInterval(() => setFace([1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]), 90);
    return () => window.clearInterval(id);
  }, [rolling, a, b]);
  const show = rolling || (a != null && b != null);
  return (
    <div className="flex items-end justify-center gap-5" aria-live="polite">
      {[0, 1].map((k) => (
        <figure key={k} className="flex flex-col items-center gap-1.5">
          <span className={cn("block", rolling && "animate-[mv-dice_0.35s_ease-in-out_infinite]")}>
            {show ? <Die value={face[k]} tone={k === 0 ? "accent" : "light"} className="w-[min(28vw,7.5rem)] md:w-36" label={rolling ? undefined : `${k === 0 ? t("Übung") : t("Menge")}: ${face[k]}`} />
              : <span className="grid aspect-square w-[min(28vw,7.5rem)] place-items-center md:w-36 rounded-[22%] border-2 border-dashed border-line text-3xl font-bold text-foreground/40">?</span>}
          </span>
          <figcaption className="text-xs font-semibold uppercase tracking-wider text-foreground/70">{k === 0 ? t("Übung") : t("Menge")}</figcaption>
        </figure>
      ))}
      <style>{"@keyframes mv-dice{0%{transform:rotate(-14deg) translateY(0)}50%{transform:rotate(12deg) translateY(-10px)}100%{transform:rotate(-14deg) translateY(0)}}"}</style>
    </div>
  );
}

const SEG_COLORS = ["#f2a23a", "#38bdf8", "#a78bfa", "#34d399", "#ff5a63", "#facc15", "#60a5fa", "#f472b6"];
/** Kurzname fürs Rad (erstes Wort bzw. gekürzt). */
const shortName = (s: WheelSeg) => (s.kind === "pause" ? t("Pause") : s.kind === "wahl" ? t("Joker") : (() => { const n = gName(gById(s.exId ?? "")); return n.length > 12 ? `${n.slice(0, 11)}…` : n; })());

/** Glücksrad: dreht auf das vorgegebene Feld `target` (Zeiger oben). `spinning` startet die Drehung, `onDone` meldet das Ende. */
export function Wheel({ segs, target, spinning, onDone, hit }: { segs: WheelSeg[]; target?: number; spinning: boolean; onDone?: () => void; hit?: number }) {
  const n = Math.max(1, segs.length); const step = 360 / n;
  const [rot, setRot] = useState(0);
  const doneRef = useRef(onDone); doneRef.current = onDone;
  useEffect(() => {
    if (!spinning || target == null) return;
    const centre = (target + 0.5) * step;
    setRot((r) => { const base = r - (r % 360); return base + 360 * 5 + ((360 - centre) % 360); });
    const id = window.setTimeout(() => doneRef.current?.(), reduced() ? 50 : 3000);
    return () => window.clearTimeout(id);
  }, [spinning, target, step]);
  const R = 100;
  const pt = (deg: number, r = R) => { const a = ((deg - 90) * Math.PI) / 180; return [110 + r * Math.cos(a), 110 + r * Math.sin(a)]; };
  return (
    <div className="relative mx-auto w-[min(80vw,20rem)] md:w-[min(52dvh,26rem)]">
      <svg viewBox="0 0 220 220" className="block w-full drop-shadow-[0_18px_30px_rgb(0_0_0/0.55)]" role="img" aria-label={t("Glücksrad mit {n} Feldern", { n })}>
        <g style={{ transform: `rotate(${rot}deg)`, transformOrigin: "110px 110px", transition: reduced() ? "none" : "transform 3s cubic-bezier(.12,.72,.18,1)" }}>
          {segs.map((s, k) => {
            const [x1, y1] = pt(k * step); const [x2, y2] = pt((k + 1) * step);
            const [lx, ly] = pt((k + 0.5) * step, 62);
            const fill = s.kind === "pause" ? "#2b313c" : s.kind === "wahl" ? "#6d28d9" : SEG_COLORS[k % SEG_COLORS.length];
            return (
              <g key={k} opacity={hit != null && hit !== k ? 0.55 : 1}>
                <path d={`M110 110 L${x1} ${y1} A${R} ${R} 0 0 1 ${x2} ${y2} Z`} fill={fill} stroke="#0f1218" strokeWidth="2" />
                <text x={lx} y={ly} fill={s.kind === "work" ? "#111317" : "#fff"} fontSize="9.5" fontWeight="700" textAnchor="middle" dominantBaseline="middle"
                  transform={`rotate(${(k + 0.5) * step} ${lx} ${ly})`}>{s.kind === "pause" ? "⏸" : s.kind === "wahl" ? "★" : String(segs.slice(0, k + 1).filter((x) => x.kind === "work").length)}</text>
                <text x={pt((k + 0.5) * step, 84)[0]} y={pt((k + 0.5) * step, 84)[1]} fill={s.kind === "work" ? "#111317" : "#fff"} fontSize="6.5" fontWeight="600" textAnchor="middle" dominantBaseline="middle"
                  transform={`rotate(${(k + 0.5) * step} ${pt((k + 0.5) * step, 84)[0]} ${pt((k + 0.5) * step, 84)[1]})`}>{shortName(s)}</text>
              </g>
            );
          })}
          <circle cx="110" cy="110" r="16" fill="#0f1218" stroke="#fff" strokeOpacity="0.4" strokeWidth="2" />
        </g>
        <path d="M110 4 L99 -2 L121 -2 Z" fill="#fff" transform="translate(0 6)" />
        <path d="M110 22 L101 6 L119 6 Z" fill="#fbfaf7" stroke="#0f1218" strokeWidth="1.5" />
      </svg>
    </div>
  );
}
