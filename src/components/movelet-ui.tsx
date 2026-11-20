import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Glas-Fläche für Arbeitsbereiche */
export function Panel({ className, children, as: Tag = "div", ...rest }: { className?: string; children: ReactNode; as?: "div" | "section" | "article" | "aside" } & HTMLAttributes<HTMLElement>) {
  return (
    <Tag
      className={cn("mv-glow-card rounded-2xl border border-line bg-glass shadow-[0_24px_60px_-28px_rgba(0,0,0,0.75)] backdrop-blur-xl", className)}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground/75", className)}>{children}</span>;
}

/** Segmentierte Auswahl (eine Option) */
export function Segmented<T extends string | number>({ label, value, options, onChange, size = "md", hideLabel }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; size?: "md" | "lg"; hideLabel?: boolean;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className={cn("mb-2", hideLabel && "sr-only")}><Eyebrow>{label}</Eyebrow></legend>
      <div className="flex w-full flex-wrap gap-1 rounded-xl border border-line bg-sunken p-1">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button
              key={String(o.value)} type="button" aria-pressed={on} onClick={() => onChange(o.value)}
              className={cn(
                "min-w-[3.25rem] flex-auto rounded-lg px-2.5 text-center leading-tight font-medium transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                size === "lg" ? "min-h-11 py-1.5 text-base tabular-nums" : "min-h-9 py-1.5 text-sm",
                on ? "bg-primary text-primary-foreground shadow-[0_0_24px_-6px_var(--primary)]" : "text-foreground/85 hover:bg-glass-strong hover:text-foreground",
              )}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Umschaltbarer Chip (Mehrfachauswahl) */
export function Toggle({ pressed, onClick, children, disabled }: { pressed: boolean; onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button" aria-pressed={pressed} disabled={disabled} onClick={onClick}
      className={cn(
        "inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-sm font-medium transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50",
        pressed ? "border-primary bg-primary/15 text-foreground shadow-[inset_0_0_0_1px_var(--primary)]" : "border-line-bold text-foreground/90 hover:border-line-bold hover:bg-glass",
      )}
    >
      {pressed && <span aria-hidden="true" className="inline-block size-1.5 shrink-0 rounded-full bg-primary" />}
      {children}
    </button>
  );
}

export function ToggleGroupField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2"><Eyebrow>{label}</Eyebrow></legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

/** Kreis-Timer */
export function RingTimer({ left, total, size = 220, children }: { left: number; total: number; size?: number; children?: ReactNode }) {
  const r = 46, c = 2 * Math.PI * r;
  const frac = total > 0 ? Math.max(0, Math.min(1, left / total)) : 0;
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" stroke="currentColor" strokeWidth="2.5" className="text-track" />
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="3" strokeLinecap="round" stroke="var(--primary)"
          strokeDasharray={c} strokeDashoffset={c * (1 - frac)} style={{ transition: "stroke-dashoffset 1s linear", filter: "drop-shadow(0 0 6px var(--primary))" }} />
      </svg>
      <div className="relative min-w-0 px-1 text-center" style={{ maxWidth: Math.round(size * 0.68) }}>{children}</div>
    </div>
  );
}

/** Kennzahl */
export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt><Eyebrow>{label}</Eyebrow></dt>
      <dd className="mt-1 truncate text-xl font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
