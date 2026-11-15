// Studio › Start: „Formate & Spiele“ – Kartenspiel, Workouts auf Zeit und neue Trainingsstrukturen mit einem Tipp.
import { Flame, Layers, Repeat, Shield, Shuffle, Sparkles, Timer, Trophy, Waves } from "lucide-react";
import { HScroll } from "@/components/hscroll";
import { CardFace } from "@/components/training/play-card";
import { mmss } from "@/components/training/training-shared";
import type { GEquip } from "@/data/gym";
import type { GGoal, GymSession } from "@/lib/gym-gen";
import { BENCHMARKS } from "@/lib/gym-bench";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";

export interface QuickFormat { goal: GGoal; variant: string; label: string; minutes: number; need?: GEquip[]; hiit?: boolean; icon: typeof Flame }
const QUICK_FORMATS: QuickFormat[] = [
  { goal: "hiit", variant: "tabata", label: "Tabata", minutes: 30, hiit: true, icon: Flame },
  { goal: "hiit", variant: "koerper", label: "Körpergewicht-Zirkel", minutes: 30, hiit: true, icon: Sparkles },
  { goal: "hiit", variant: "trx", label: "TRX-Zirkel", minutes: 40, need: ["schlinge"], hiit: true, icon: Waves },
  { goal: "hiit", variant: "kettlebell", label: "Kettlebell-Zirkel", minutes: 30, need: ["kettlebell"], hiit: true, icon: Flame },
  { goal: "aufbau", variant: "triset", label: "Tri-Sätze", minutes: 45, icon: Layers },
  { goal: "kraft", variant: "emomkraft", label: "EMOM-Kraft", minutes: 40, icon: Repeat },
  { goal: "core", variant: "tabata", label: "Bauch-Tabata", minutes: 20, icon: Shield },
  { goal: "mobil", variant: "stretch", label: "Stretching lang", minutes: 30, icon: Waves },
  { goal: "mobil", variant: "faszien", label: "Faszienrolle & Dehnen", minutes: 30, need: ["rolle"], icon: Waves },
];

export function FormatsStrip({ onDeck, onBench, onFormat, equipment, restricted, sessions }: {
  onDeck: () => void; onBench: () => void; onFormat: (f: QuickFormat) => void; equipment: GEquip[]; restricted: boolean; sessions: GymSession[];
}) {
  const decks = sessions.filter((s) => s.game?.kind === "deck").length;
  const lastBench = [...sessions].reverse().find((s) => s.game?.kind === "bench");
  return (
    <section aria-labelledby="fmt-h" className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <h2 id="fmt-h" className="mv-section-title">{t("Formate & Spiele")}</h2>
        <span className="text-xs text-foreground/75">{t("{n} Workouts auf Zeit", { n: BENCHMARKS.length })}</span>
      </div>
      {restricted && <p className="rounded-xl border border-[var(--mv-warn)]/60 bg-[var(--mv-warn)]/10 px-3 py-2 text-xs">{t("Laut Gesundheits-Check vorerst keine Intervall-Formate – bitte vorher ärztlich abklären.")}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <button type="button" onClick={onDeck} disabled={restricted} data-tour="tr-deck"
          className="mv-press mv-glow-card group relative flex min-h-36 items-stretch gap-4 overflow-hidden rounded-3xl border border-line bg-glass p-4 text-left focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50">
          {/* Aufgefächertes Blatt: zeigt, worum es geht */}
          <span className="relative w-24 shrink-0" aria-hidden="true">
            {(["kreuz", "karo", "herz", "pik"] as const).map((s, k) => (
              <span key={s} className="absolute left-2 top-2 w-14" style={{ transform: `rotate(${-18 + k * 12}deg) translateX(${k * 7}px)`, transformOrigin: "30% 95%" }}>
                <CardFace card={{ suit: s, rank: ([14, 7, 10, 13] as const)[k], id: s }} small className="aspect-[5/7] w-14 shadow-md" />
              </span>
            ))}
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">{t("Neu")}</span>
            <span className="text-lg font-semibold leading-tight">{t("Kartenspiel")}</span>
            <span className="text-sm text-foreground/80">{t("Farbe = Übung, Wert = Wiederholungen. Gemischt aufdecken, bis der Stapel leer ist – mit Vorschlag und Begründung.")}</span>
            <span className="mt-auto inline-flex items-center gap-1.5 pt-1 text-xs font-semibold text-primary"><Shuffle className="size-3.5" aria-hidden="true" />{decks ? t("Deck zusammenstellen · {n}× gespielt", { n: decks }) : t("Deck zusammenstellen")}</span>
          </span>
        </button>
        <button type="button" onClick={onBench} disabled={restricted}
          className="mv-press mv-glow-card relative flex min-h-36 items-stretch gap-4 overflow-hidden rounded-3xl border border-line bg-glass p-4 text-left focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50">
          <span className="grid w-24 shrink-0 place-items-center" aria-hidden="true">
            <span className="relative grid size-20 place-items-center rounded-full border-4 border-primary/70 bg-sunken font-mono text-lg font-semibold tabular-nums shadow-[0_0_30px_-8px_var(--primary)]">
              <span className="absolute -top-2 h-2.5 w-4 rounded-sm bg-primary/70" />
              {lastBench ? mmss(lastBench.game!.sec) : "0:00"}
            </span>
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">{t("Neu")}</span>
            <span className="text-lg font-semibold leading-tight">{t("Workouts auf Zeit")}</span>
            <span className="text-sm text-foreground/80">{t("Leiter 50-40-30-20-10, Countdown 21-15-9, Chipper, Pyramide – mit Bestzeit.")}</span>
            <span className="mt-auto inline-flex items-center gap-1.5 pt-1 text-xs font-semibold text-primary">{lastBench ? <Trophy className="size-3.5" aria-hidden="true" /> : <Timer className="size-3.5" aria-hidden="true" />}{t("Workout wählen")}</span>
          </span>
        </button>
      </div>
      <HScroll as="ul" className="-mx-1 gap-2 px-1 pb-1" label={t("Weitere Formate")}>
        {QUICK_FORMATS.map((f) => {
          const miss = f.need?.some((q) => !equipment.includes(q));
          const dis = (restricted && f.hiit) || miss;
          return (
            <li key={`${f.goal}-${f.variant}`} className="shrink-0">
              <button type="button" disabled={dis} onClick={() => onFormat(f)} title={miss ? t("Gerät fehlt in „Mein Studio“") : undefined}
                className={cn("mv-press flex h-11 items-center gap-2 rounded-full border border-line bg-sunken px-3.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-45")}>
                <f.icon className="size-4 text-primary" aria-hidden="true" />{t(f.label)}<span className="text-xs font-normal text-foreground/70">{f.minutes} {t("Min")}</span>
              </button>
            </li>
          );
        })}
      </HScroll>
    </section>
  );
}
