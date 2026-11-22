// Kapitel für lange Seiten (Fortschritt im Büro und im Studio): eine Leiste mit wenigen Kapiteln, die beim Scrollen
// oben bleibt. Es ist immer nur ein Kapitel zu sehen – das hält die Seite kurz und übersichtlich.
// Bedienung: Knöpfe mit sichtbarem Zustand (aria-pressed), per Tab erreichbar; Touren können ein Kapitel öffnen.
import { useRef, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { prefersReduced } from "@/lib/motion";

export interface ChapterItem<T extends string> { id: T; label: string; icon?: LucideIcon; hint?: string }

export function ChapterTabs<T extends string>({ name, items, label, value, onChange, className }: {
  name: string; items: ChapterItem<T>[]; label: string; value: T; onChange: (v: T) => void; className?: string;
}) {
  const anchor = useRef<HTMLDivElement | null>(null);
  const pick = (v: T) => {
    if (v === value) return;
    onChange(v);
    /* Wer schon weit unten war, landet am Anfang des neuen Kapitels – nicht mitten darin */
    const el = anchor.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 6;
    if (window.scrollY > top + 2) window.scrollTo({ top, behavior: prefersReduced() ? "auto" : "smooth" });
  };
  return (
    <>
      <div ref={anchor} aria-hidden="true" />
      <div className={cn("mv-chapters sticky top-0 z-20 -mx-4 bg-background/85 px-4 py-2 backdrop-blur-xl md:mx-0 md:rounded-2xl md:px-0", className)}>
        <div role="group" aria-label={label} className="grid gap-1 rounded-2xl border border-line bg-sunken p-1" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
          {items.map((it) => {
            const on = it.id === value;
            return (
              <button key={it.id} type="button" aria-pressed={on} aria-controls={`${name}-panel`} onClick={() => pick(it.id)} title={it.hint}
                className={cn("mv-press flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl px-1.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                  on ? "bg-primary text-primary-foreground shadow-[0_6px_18px_-8px_var(--primary)]" : "text-foreground/80 hover:text-foreground")}>
                {it.icon && <it.icon className="hidden size-4 shrink-0 min-[420px]:block" aria-hidden="true" />}<span className="truncate">{it.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}

/** Inhalt des gewählten Kapitels – mit kurzem Einblenden beim Wechsel (Eltern setzen key = Kapitel). */
export function ChapterPanel({ name, label, children }: { name: string; label: string; children: ReactNode }) {
  return <div id={`${name}-panel`} role="region" aria-label={label} className="mv-chapter-in space-y-5">{children}</div>;
}
