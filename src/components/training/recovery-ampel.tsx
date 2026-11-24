// Erholungs-Ampel (Welle 9): auf dem Studio-Start eine Zeile „Beine frisch · Brust erholt sich“, antippen öffnet die Erholung
// im Detail – Muskelkarte in Ampelfarben, je Bereich Prozent und Reststunden, Vorschlag mit einem Tipp.
import { useMemo, useState } from "react";
import { ChevronRight, Info, Play, Sparkles, Timer } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { MuscleMap } from "@/components/training/exercise-visual";
import { FOCUS_LABEL, type GFocus } from "@/lib/gym-gen";
import { areaLabel, areaPhrase, hoursText, levelLabel, muscleLabel, recoverySentence, REC_COLOR, REC_MUSCLES, type RecLevel, type Recovery } from "@/lib/recovery";
import type { Muscle } from "@/data/gym";
import { t, tn } from "@/i18n";
import { cn } from "@/lib/utils";

/** Kompakte Zeile für die „Heute dran“-Karte: sechs Bereiche als Ampel-Punkte plus ein Satz. */
export function RecoveryStrip({ rec, onOpen, className }: { rec: Recovery; onOpen: () => void; className?: string }) {
  const sentence = recoverySentence(rec);
  return (
    <button type="button" onClick={onOpen} data-tour="tr-recovery" aria-haspopup="dialog"
      aria-label={t("Erholung je Muskel: {s}. Details öffnen", { s: sentence })}
      className={cn("mv-press mv-rec-strip group flex w-full items-center gap-2.5 rounded-2xl border border-line bg-background/45 px-3 py-2 text-left backdrop-blur focus-visible:outline-2 focus-visible:outline-ring", className)}>
      <span className="flex shrink-0 items-center gap-1" aria-hidden="true">
        {rec.areas.map((a) => <span key={a.id} className="mv-rec-dot" data-level={a.level} style={{ background: REC_COLOR[a.level] }} />)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-foreground/70">{t("Erholung")}</span>
        <span className="line-clamp-2 text-sm font-medium leading-snug">{sentence}</span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-foreground/60 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </button>
  );
}

/** Erholung im Detail (Blatt von unten). `onPick` baut ein Workout mit dem vorgeschlagenen Schwerpunkt. */
export function RecoverySheet({ open, onOpenChange, rec, onPick, onMobility }: {
  open: boolean; onOpenChange: (v: boolean) => void; rec: Recovery; onPick: (f: GFocus) => void; onMobility: () => void;
}) {
  const [why, setWhy] = useState(false);
  const tone = useMemo(() => Object.fromEntries(REC_MUSCLES.map((m) => [m, { color: REC_COLOR[rec.muscles[m].level], pulse: rec.muscles[m].level === "muede" }])) as Partial<Record<Muscle, { color: string; pulse?: boolean }>>, [rec]);
  const mapLabel = t("Muskelkarte in Ampelfarben: {list}", { list: rec.areas.map((a) => areaPhrase(a.id, a.level)).join(", ") });
  const longAgo = rec.areas.filter((a) => a.daysSince != null && a.daysSince >= 7);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="mv-train mx-auto max-h-[92dvh] max-w-2xl overflow-y-auto rounded-t-3xl pr-0 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <SheetHeader className="pr-12">
          <SheetTitle>{t("Erholung")}</SheetTitle>
          <SheetDescription>{recoverySentence(rec)}</SheetDescription>
        </SheetHeader>
        <div className="space-y-4 px-4">
          <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,240px)_minmax(0,1fr)]">
            <div>
              <MuscleMap muscles={[]} tone={tone} label={mapLabel} className="mx-auto w-full max-w-[260px]" />
              <ul className="mt-1 flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11px] text-foreground/75" aria-label={t("Legende")}>
                {(["frisch", "fast", "muede"] as RecLevel[]).map((l) => (
                  <li key={l} className="flex items-center gap-1"><span className="size-2.5 rounded-full" style={{ background: REC_COLOR[l] }} aria-hidden="true" />{levelLabel(l)}</li>
                ))}
              </ul>
            </div>
            <ul className="space-y-2" aria-label={t("Erholung je Bereich")}>
              {rec.areas.map((a) => (
                <li key={a.id} className="rounded-xl border border-line bg-sunken/60 px-3 py-2">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-semibold">{areaLabel(a.id)}</span>
                    <span className="text-xs tabular-nums text-foreground/80">
                      {a.pct} % · {levelLabel(a.level)}{a.level !== "frisch" && a.hoursLeft ? ` · ${t("frisch in {h}", { h: hoursText(a.hoursLeft) })}` : ""}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-track" aria-hidden="true">
                    <div className="mv-rec-fill h-full rounded-full" style={{ width: `${Math.max(4, a.pct)}%`, background: REC_COLOR[a.level] }} />
                  </div>
                  {a.muscles.length > 1 && a.level !== "frisch" && (
                    <p className="mt-1 text-[11px] text-foreground/70">{a.muscles.map((m) => `${muscleLabel(m)} ${rec.muscles[m].pct} %`).join(" · ")}</p>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-primary/40 bg-primary/10 p-3">
            <p className="flex items-start gap-2 text-sm leading-snug"><Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" /><span>{rec.reason}</span></p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {rec.easy
                ? <Button className="mv-cta h-11 rounded-xl" onClick={onMobility}><span className="mv-shine" aria-hidden="true" /><Play aria-hidden="true" />{t("Mobility-Workout ansehen")}</Button>
                : <Button className="mv-cta h-11 rounded-xl" onClick={() => onPick(rec.focus)}><span className="mv-shine" aria-hidden="true" /><Play aria-hidden="true" />{t("Workout: {f}", { f: t(FOCUS_LABEL[rec.focus]) })}</Button>}
            </div>
          </div>

          {longAgo.length > 0 && (
            <p className="flex items-start gap-2 rounded-xl bg-sunken/70 px-3 py-2 text-xs text-foreground/80">
              <Timer className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              {tn(longAgo.length, "{list}: seit über einer Woche nicht trainiert – ein guter Kandidat.", "{list}: seit über einer Woche nicht trainiert – gute Kandidaten.", { list: longAgo.map((a) => areaLabel(a.id)).join(", ") })}
            </p>
          )}

          <div>
            <button type="button" className="mv-hit flex min-h-9 items-center gap-1.5 text-xs font-medium text-foreground/75 underline-offset-2 hover:underline" aria-expanded={why} onClick={() => setWhy((v) => !v)}>
              <Info className="size-3.5" aria-hidden="true" />{t("So rechnet Kineo")}
            </button>
            {why && (
              <p className="mt-1 text-xs leading-relaxed text-foreground/75">
                {t("Jeder erledigte Arbeitssatz ermüdet seinen Hauptmuskel voll und mitarbeitende Muskeln halb – harte Sätze (0–1 Wdh. in Reserve) etwas mehr. Die Ermüdung klingt über 1½ bis 3 Tage ab: große Muskeln wie Beine und Rücken brauchen länger als Arme oder Rumpf, viele Sätze länger als wenige. Ab 90 % gilt ein Muskel als frisch. Orientierung: ACSM-Empfehlung, dieselbe Muskelgruppe frühestens nach etwa 48 Stunden wieder fordernd zu trainieren. Es ist eine Schätzung – dein Körpergefühl hat Vorrang.")}
              </p>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
