// Technik-Karte einer Studio-Übung (Welle 7): Atmung, typische Fehler mit Korrektur, Tipp, Dosierung,
// leichtere und schwerere Alternativen (antippen öffnet die Übung).
import { useMemo } from "react";
import { ArrowDownRight, ArrowUpRight, Check, Gauge, Lightbulb, Wind, X } from "lucide-react";
import { gName } from "@/components/training/training-shared";
import { technique } from "@/lib/gym-technique";
import type { GEquip, GymEx } from "@/data/gym";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";

export function TechniqueCard({ ex, equipment, onPick, className }: { ex: GymEx; equipment?: GEquip[]; onPick?: (ex: GymEx) => void; className?: string }) {
  const tq = useMemo(() => technique(ex, equipment), [ex, equipment]);
  const alt = (list: GymEx[], dir: "down" | "up") => list.map((g) => (
    <button key={g.id} type="button" onClick={() => onPick?.(g)} disabled={!onPick}
      className="mv-press mv-hit flex min-h-11 min-w-0 items-center gap-1.5 rounded-xl border border-line bg-background/40 px-3 py-1.5 text-left text-sm font-medium hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-100">
      {dir === "down" ? <ArrowDownRight className="size-4 shrink-0 text-[oklch(.79_.12_195)]" aria-hidden="true" /> : <ArrowUpRight className="size-4 shrink-0 text-primary" aria-hidden="true" />}
      <span className="min-w-0 truncate">{gName(g)}</span>
    </button>
  ));
  return (
    <section className={cn("mv-tech space-y-3 rounded-2xl border border-line bg-sunken p-3.5", className)} aria-label={t("Technik: {name}", { name: gName(ex) })}>
      <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-foreground/70">{t("Technik")}</h3>
      <p className="flex items-start gap-2 text-sm leading-snug"><Wind className="mt-0.5 size-4 shrink-0 text-[oklch(.79_.12_195)]" aria-hidden="true" /><span><span className="font-semibold">{t("Atmung")}: </span>{tq.breath}</span></p>
      <div>
        <p className="mb-1.5 text-sm font-semibold">{t("Typische Fehler")}</p>
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {tq.fixes.map((f, k) => (
            <li key={k} className="mv-tech-fix rounded-xl border border-line bg-background/40 p-2.5" style={{ ["--k" as string]: k }}>
              <p className="flex items-start gap-1.5 text-[13px] leading-snug text-foreground/75"><X className="mt-0.5 size-3.5 shrink-0 text-[oklch(.68_.19_25)]" aria-hidden="true" /><span><span className="sr-only">{t("Fehler")}: </span>{f.wrong}</span></p>
              <p className="mt-1 flex items-start gap-1.5 text-[13px] font-medium leading-snug"><Check className="mt-0.5 size-3.5 shrink-0 text-[oklch(.79_.17_150)]" aria-hidden="true" /><span><span className="sr-only">{t("Besser")}: </span>{f.right}</span></p>
            </li>
          ))}
        </ul>
      </div>
      {tq.tip && <p className="flex items-start gap-2 rounded-xl bg-primary/10 px-3 py-2 text-sm leading-snug"><Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{tq.tip}</p>}
      <p className="flex items-start gap-2 text-sm leading-snug"><Gauge className="mt-0.5 size-4 shrink-0 text-foreground/70" aria-hidden="true" /><span><span className="font-semibold">{t("Orientierung")}: </span>{tq.dose}</span></p>
      {(tq.easier.length > 0 || tq.harder.length > 0) && (
        <div className="grid gap-2 sm:grid-cols-2">
          {tq.easier.length > 0 && (
            <div className="min-w-0"><p className="mb-1 text-xs font-semibold text-foreground/75">{t("Leichter")}</p><div className="grid gap-1.5">{alt(tq.easier, "down")}</div></div>
          )}
          {tq.harder.length > 0 && (
            <div className="min-w-0"><p className="mb-1 text-xs font-semibold text-foreground/75">{t("Schwerer")}</p><div className="grid gap-1.5">{alt(tq.harder, "up")}</div></div>
          )}
        </div>
      )}
    </section>
  );
}
