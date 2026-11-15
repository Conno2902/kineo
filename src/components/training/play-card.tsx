// Spielkarte fürs Kartenspiel-Workout: klassische Vorderseite (Eck-Index, Farbsymbol) und gemusterte Rückseite.
// Umdrehen per 3D-Drehung; bei „Bewegung reduzieren“ ohne Animation.
import type React from "react";
import { cn } from "@/lib/utils";
import { rankLabel, SUIT_RED, SUIT_SYMBOL, type Card } from "@/lib/gym-deck";
import { BRAND } from "@/lib/brand";

const ink = (c: Card) => (c.suit === "joker" ? "#6d28d9" : SUIT_RED[c.suit] ? "#c81d25" : "#111317");
const sym = (c: Card) => (c.suit === "joker" ? "★" : SUIT_SYMBOL[c.suit]);

/** Eck-Index: Wert über Farbsymbol (oben links, unten rechts gedreht). */
function Index({ c, flip, small }: { c: Card; flip?: boolean; small?: boolean }) {
  return (
    <span aria-hidden="true" className={cn("absolute flex flex-col items-center font-bold leading-none", small ? "text-[11px]" : "text-[15px] sm:text-lg", flip ? "bottom-1.5 right-1.5 rotate-180" : "left-1.5 top-1.5")} style={{ color: ink(c) }}>
      <span className="tabular-nums">{rankLabel(c.rank)}</span>
      <span className={small ? "text-[10px]" : "text-sm sm:text-base"}>{sym(c)}</span>
    </span>
  );
}

/** Rückseite: dezentes Rautenmuster in der Studio-Farbe mit Kineo-Schriftzug. */
export function CardBack({ className, label }: { className?: string; label?: string }) {
  return (
    <span className={cn("relative block overflow-hidden rounded-[0.9rem] border-[3px] border-white bg-[#1b1f2a] shadow-[0_18px_40px_-18px_rgb(0_0_0/0.8)]", className)} aria-hidden={label ? undefined : "true"} role={label ? "img" : undefined} aria-label={label}>
      <span className="absolute inset-1.5 rounded-[0.6rem] border border-white/25"
        style={{ backgroundImage: "repeating-linear-gradient(45deg, color-mix(in oklab, var(--primary) 55%, transparent) 0 6px, transparent 6px 14px), repeating-linear-gradient(-45deg, color-mix(in oklab, var(--primary) 35%, transparent) 0 6px, transparent 6px 14px)" }} />
      <span className="absolute inset-0 grid place-items-center">
        <span className="rounded-full border border-white/40 bg-black/55 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.3em] text-white/90 backdrop-blur">{BRAND}</span>
      </span>
    </span>
  );
}

/** Vorderseite – `children` füllt die Kartenmitte (z. B. Übung und Wiederholungen). */
export function CardFace({ card, className, small, children }: { card: Card; className?: string; small?: boolean; children?: React.ReactNode }) {
  return (
    <span className={cn("relative block overflow-hidden rounded-[0.9rem] border border-black/10 bg-[#fbfaf7] text-[#111317] shadow-[0_18px_40px_-18px_rgb(0_0_0/0.8)]", className)}>
      <Index c={card} small={small} />
      <Index c={card} flip small={small} />
      {children ?? (
        <span className={cn("absolute inset-0 grid place-items-center", small ? "text-2xl" : "text-6xl")} style={{ color: ink(card) }} aria-hidden="true">{sym(card)}</span>
      )}
    </span>
  );
}

/** Karte mit Umdreh-Animation: `up` = Vorderseite sichtbar. */
export function FlipCard({ card, up, className, children, backLabel }: { card: Card; up: boolean; className?: string; children?: React.ReactNode; backLabel?: string }) {
  return (
    <span className={cn("relative block [perspective:1200px]", className)}>
      <span className={cn("absolute inset-0 block transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] [transform-style:preserve-3d] motion-reduce:transition-none", up ? "[transform:rotateY(180deg)]" : "")}>
        <span className="absolute inset-0 block [backface-visibility:hidden]"><CardBack className="size-full" label={up ? undefined : backLabel} /></span>
        <span className="absolute inset-0 block [backface-visibility:hidden] [transform:rotateY(180deg)]" aria-hidden={up ? undefined : "true"}>
          <CardFace card={card} className="size-full">{children}</CardFace>
        </span>
      </span>
    </span>
  );
}

/** Kleine Karte für Übersichten (Stapel, abgelegte Karten, Auswahl). */
export function MiniCard({ card, className, dim }: { card: Card; className?: string; dim?: boolean }) {
  return <CardFace card={card} small className={cn("aspect-[5/7] w-9 shrink-0 rounded-md", dim && "opacity-45", className)} />;
}

export const cardInk = ink;
export const cardSymbol = sym;
