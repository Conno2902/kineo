// Welle 13 – Anzeige des Satz-Takts: „5 von 8–12 · runter“, Fortschritt in der Wiederholung, Antippen = selbst zählen.
import { Hand, Metronome, Square } from "lucide-react";
import { t, getLang } from "@/i18n";
import { cn } from "@/lib/utils";
import { gymTempoText, type GymTempo } from "@/data/gym-flow";
import type { Pacer } from "@/lib/set-pacer";

export function SetPacerView({ p, tempo, lo, hi, side }: { p: Pacer; tempo: GymTempo; lo: number; hi: number; side?: 0 | 1 | 2 }) {
  const en = getLang() === "en";
  const range = lo === hi ? `${hi}` : `${lo}–${hi}`;
  const sideTxt = side === 1 ? t("links") : side === 2 ? t("rechts") : "";
  if (!p.running && !p.tapped) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-line bg-background/40 px-2.5 py-1.5" data-noswipe>
        <Metronome className="size-4 shrink-0 text-primary" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate text-xs text-foreground/80">{t("Takt")}: {gymTempoText(tempo, en)}</span>
        <button type="button" onClick={p.start} className="mv-press mv-hit inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full bg-primary px-3 text-xs font-semibold text-primary-foreground" aria-label={t("Takt starten und Wiederholungen mitzählen")}>
          {t("Takt starten")}
        </button>
      </div>
    );
  }
  const word = en ? p.wordEn : p.word;
  const reached = p.done >= lo;
  return (
    <div className="flex items-stretch gap-2" data-noswipe>
      <button type="button" onClick={p.tap} className={cn("mv-hit flex min-w-0 flex-1 items-center gap-3 rounded-2xl border px-3 py-1.5 text-left focus-visible:outline-2 focus-visible:outline-ring", reached ? "border-primary/60 bg-primary/10" : "border-line bg-background/40")}
        aria-label={p.tapped ? t("Selbst gezählt: {a} Wiederholungen – antippen für die nächste", { a: p.done }) : t("Wiederholung {a} von {b} im Takt – antippen, um selbst zu zählen", { a: p.rep, b: range })}>
        <span className="shrink-0 tabular-nums leading-none" aria-hidden="true">
          <span key={p.rep} className="mv-rep text-3xl font-semibold text-foreground">{p.rep}</span>
          <span className="text-sm text-foreground/75"> {t("von")} {range}</span>
        </span>
        <span className="min-w-0 flex-1" aria-hidden="true">
          <span className="block truncate text-[11px] font-medium uppercase tracking-wider text-foreground/75">{p.tapped ? t("selbst gezählt") : t("im Takt")}{sideTxt ? ` · ${sideTxt}` : ""}</span>
          <span className="mt-0.5 flex items-center gap-2">
            <span className="truncate text-base font-semibold first-letter:uppercase">{word}</span>
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-track"><span className="block h-full rounded-full bg-primary" style={{ width: `${Math.round(p.frac * 100)}%` }} /></span>
          </span>
        </span>
        <Hand className="size-4 shrink-0 text-foreground/60" aria-hidden="true" />
      </button>
      <button type="button" onClick={p.stop} className="mv-press mv-hit grid w-11 shrink-0 place-items-center rounded-2xl border border-line bg-background/40" aria-label={t("Takt anhalten")}>
        <Square className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
