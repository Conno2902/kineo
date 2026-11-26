// Kapitel für lange Seiten (Fortschritt im Büro und im Studio): eine Leiste mit wenigen Kapiteln, die beim Scrollen
// oben bleibt. Es ist immer nur ein Kapitel zu sehen – das hält die Seite kurz und übersichtlich.
// Bedienung: Knöpfe mit sichtbarem Zustand (aria-pressed), per Tab erreichbar; Touren können ein Kapitel öffnen.
import { useEffect, useRef, type ReactNode } from "react";
import type React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { prefersReduced } from "@/lib/motion";

export interface ChapterItem<T extends string> { id: T; label: string; icon?: LucideIcon; hint?: string }

/* Richtung des letzten Wechsels je Kapitelleiste: neues Kapitel gleitet von rechts (weiter) oder links (zurück) herein */
const lastDir: Record<string, 1 | -1> = {};
/* Wischen: die Kapitelleiste meldet sich hier an, die Kapitelfläche ruft sie auf */
const swipeTo: Record<string, (dir: 1 | -1) => void> = {};

/** Wischen auf dem Kapitelinhalt (Touch): nicht in waagerecht scrollbaren Leisten, Eingaben, 3D-Ansichten oder [data-noswipe]. */
function swipeBlocked(target: EventTarget | null, panel: Element): boolean {
  let el = target instanceof Element ? target : null;
  while (el && el !== panel) {
    if (el.matches("input, textarea, select, canvas:not([role=img]), [role=slider], [data-noswipe], .mv-hscroll")) return true;
    if (el.scrollWidth > el.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
    el = el.parentElement;
  }
  return false;
}

export function ChapterTabs<T extends string>({ name, items, label, value, onChange, className }: {
  name: string; items: ChapterItem<T>[]; label: string; value: T; onChange: (v: T) => void; className?: string;
}) {
  const anchor = useRef<HTMLDivElement | null>(null);
  const pick = (v: T) => {
    if (v === value) return;
    const a = items.findIndex((x) => x.id === value), b = items.findIndex((x) => x.id === v);
    lastDir[name] = b >= a ? 1 : -1;
    onChange(v);
    /* Wer schon weit unten war, landet am Anfang des neuen Kapitels – nicht mitten darin */
    const el = anchor.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 6;
    if (window.scrollY > top + 2) window.scrollTo({ top, behavior: prefersReduced() ? "auto" : "smooth" });
  };
  /* Wischen zwischen Kapiteln (nur Touch): die Kapitelfläche meldet die Richtung, hier wird gewechselt */
  const live = useRef({ value, items, pick });
  live.current = { value, items, pick };
  useEffect(() => {
    swipeTo[name] = (dir) => {
      const { value: v, items: its, pick: pk } = live.current;
      const k = its.findIndex((x) => x.id === v) + dir;
      if (k >= 0 && k < its.length) pk(its[k].id);
    };
    return () => { delete swipeTo[name]; };
  }, [name]);
  return (
    <>
      <div ref={anchor} aria-hidden="true" />
      <div className={cn("mv-chapters sticky top-0 z-20 -mx-4 bg-background/85 px-4 py-2 backdrop-blur-xl md:mx-0 md:rounded-2xl md:px-0", className)}>
        <div role="group" aria-label={label} className="mv-segbar relative grid gap-1 rounded-2xl border border-line bg-sunken p-1" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
          {/* Facelift: die Markierung gleitet zum gewählten Kapitel (Ursache → Wirkung), statt hart umzuspringen */}
          <span aria-hidden="true" className="mv-seg-thumb" style={{ "--i": Math.max(0, items.findIndex((x) => x.id === value)), "--n": items.length } as React.CSSProperties} />
          {items.map((it) => {
            const on = it.id === value;
            return (
              <button key={it.id} type="button" aria-pressed={on} aria-controls={`${name}-panel`} onClick={() => pick(it.id)} title={it.hint}
                className={cn("mv-press relative z-[1] flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl px-1.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                  on ? "mv-seg-on-text" : "text-foreground/80 hover:text-foreground")}>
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
  /* Wischen (Touch): waagerecht > 70 px, deutlich mehr als senkrecht, zügig – nicht in Leisten, Eingaben, 3D-Ansichten */
  const start = useRef<{ x: number; y: number; t: number } | null>(null);
  const onStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1 || swipeBlocked(e.target, e.currentTarget)) { start.current = null; return; }
    start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
  };
  const onEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const s0 = start.current; start.current = null;
    if (!s0) return;
    const tch = e.changedTouches[0]; const dx = tch.clientX - s0.x, dy = tch.clientY - s0.y;
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.8 || Date.now() - s0.t > 700) return;
    swipeTo[name]?.(dx < 0 ? 1 : -1);
  };
  return <div id={`${name}-panel`} role="region" aria-label={label} data-dir={lastDir[name] ?? undefined} onTouchStart={onStart} onTouchEnd={onEnd} className="mv-chapter-in space-y-5">{children}</div>;
}
