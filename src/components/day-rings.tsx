// Tagesringe: Bewegungspausen, Puls-Snacks und aktive Minuten (Pausen + Training) auf einen Blick.
import { useEffect, useState } from "react";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";

export interface Ring { key: string; label: string; value: number; goal: number; unit: string; color: string; hint: string }

/** Drei konzentrische, animierte Ringe; antippen zeigt Details zum jeweiligen Ring. */
export function DayRings({ rings, size = 132 }: { rings: Ring[]; size?: number }) {
  const [shown, setShown] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => { const id = window.requestAnimationFrame(() => setShown(true)); return () => window.cancelAnimationFrame(id); }, []);
  const active = rings.find((r) => r.key === sel);
  return (
    <div className="flex flex-wrap items-center gap-4">
      <svg viewBox="0 0 100 100" width={size} height={size} className="shrink-0 -rotate-90" role="img"
        aria-label={rings.map((r) => `${r.label}: ${r.value} / ${r.goal} ${r.unit}`).join(", ")}>
        {rings.map((r, k) => {
          const rad = 44 - k * 12, c = 2 * Math.PI * rad;
          const frac = Math.min(1, r.goal ? r.value / r.goal : 0);
          return (
            <g key={r.key} onClick={() => setSel(sel === r.key ? null : r.key)} style={{ cursor: "pointer" }}>
              <circle cx="50" cy="50" r={rad} fill="none" stroke={r.color} strokeOpacity="0.16" strokeWidth="9" />
              <circle cx="50" cy="50" r={rad} fill="none" stroke={r.color} strokeWidth="9" strokeLinecap="round" className="mv-ring-arc"
                strokeDasharray={c} strokeDashoffset={shown ? c * (1 - frac) : c} style={{ opacity: sel && sel !== r.key ? 0.35 : 1, transitionDelay: `${k * 120}ms` }} />
            </g>
          );
        })}
      </svg>
      <ul className="min-w-[160px] flex-1 space-y-1.5">
        {rings.map((r) => (
          <li key={r.key}>
            <button type="button" aria-pressed={sel === r.key} onClick={() => setSel(sel === r.key ? null : r.key)}
              className={cn("flex min-h-9 w-full items-center gap-2 rounded-lg px-1.5 py-0.5 text-left text-xs", sel === r.key && "bg-sunken")}>
              <span className="size-2.5 shrink-0 rounded-full" style={{ background: r.color }} aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">{r.label}</span>
              <span className="shrink-0 font-semibold tabular-nums">{r.value}<span className="font-normal text-foreground/65">/{r.goal}{r.unit ? ` ${r.unit}` : ""}</span></span>
            </button>
          </li>
        ))}
        <li aria-live="polite" className="min-h-[2.5em] px-1.5 text-[11px] leading-snug text-foreground/70">{active ? active.hint : t("Tippe auf einen Ring für Details.")}</li>
      </ul>
    </div>
  );
}
