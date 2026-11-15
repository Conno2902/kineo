// Workouts auf Zeit: Liste mit Format, Geräten und Bestzeit → Detail mit Ablauf, Skalierung, Richtzeiten und Begründung.
import { useMemo, useState } from "react";
import { ArrowLeft, BookOpen, Play, Timer, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Eyebrow, Segmented } from "@/components/movelet-ui";
import { gName, mmss } from "@/components/training/training-shared";
import { gById } from "@/data/gym";
import type { Tag } from "@/data/movelet";
import { BENCHMARKS, BENCH_TAG_LABEL, benchBest, benchMissing, benchSpec, benchTasks, benchTotals, partLabel, resolveEx, type Benchmark } from "@/lib/gym-bench";
import type { PlaySpec } from "@/lib/gym-play";
import type { GymStore } from "@/lib/gym-store";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";

type Filter = "alle" | Benchmark["tags"][number];
const SCALES = [0.5, 0.75, 1] as const;

export function BenchPicker({ open, onOpenChange, gym, exclusions, experience, onStart }: {
  open: boolean; onOpenChange: (v: boolean) => void; gym: GymStore; exclusions: Tag[]; experience: 1 | 2 | 3; onStart: (spec: PlaySpec) => void;
}) {
  const ctx = useMemo(() => ({ equipment: gym.prefs.equipment, exclusions, skip: gym.prefs.skip }), [gym.prefs.equipment, gym.prefs.skip, exclusions]);
  const [filter, setFilter] = useState<Filter>("alle");
  const [sel, setSel] = useState<Benchmark | null>(null);
  const [scale, setScale] = useState<number>(1);
  const list = BENCHMARKS.filter((b) => filter === "alle" || b.tags.includes(filter));
  const pick = (b: Benchmark) => { setSel(b); setScale(b.level > experience + 1 ? 0.5 : b.level > experience ? 0.75 : 1); };
  const missing = sel ? benchMissing(sel, ctx) : [];
  const best = sel ? benchBest(sel.id, scale, gym.sessions) : null;
  const f = 0.5 + scale * 0.5;

  return (
    <Sheet open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) setSel(null); }}>
      <SheetContent side="bottom" className="no-scrollbar mv-train flex max-h-[94dvh] flex-col gap-0 overflow-hidden rounded-t-3xl p-0 md:mx-auto md:max-w-3xl">
        <SheetHeader className="border-b border-line px-4 pb-3 pt-4">
          <SheetTitle className="flex items-center gap-2 text-xl"><Timer className="size-5 text-primary" aria-hidden="true" />{sel ? sel.name : t("Workouts auf Zeit")}</SheetTitle>
          <SheetDescription>{sel ? t(sel.style) : t("Feste Aufgaben, Stoppuhr, Bestzeit – Leitern, Countdowns, Chipper und Runden.")}</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          {!sel ? (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("Filter")}>
                {(["alle", "ohne", "kh", "kb", "trx", "band", "studio", "core"] as Filter[]).map((k) => (
                  <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)} className={cn("rounded-full border px-3 py-1.5 text-xs font-semibold", filter === k ? "border-primary bg-primary/15" : "border-line bg-sunken")}>
                    {k === "alle" ? t("Alle") : t(BENCH_TAG_LABEL[k])}
                  </button>
                ))}
              </div>
              <ul className="grid gap-2 sm:grid-cols-2">
                {list.map((b) => {
                  const miss = benchMissing(b, ctx);
                  const pb = benchBest(b.id, 1, gym.sessions);
                  return (
                    <li key={b.id}>
                      <button type="button" onClick={() => pick(b)} className="mv-press mv-glow-card flex h-full w-full flex-col gap-1.5 rounded-2xl border border-line bg-glass p-4 text-left focus-visible:outline-2 focus-visible:outline-ring">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="text-lg font-semibold tracking-tight">{b.name}</span>
                          <span className="flex gap-0.5" aria-label={t("Stufe {n}", { n: b.level })}>{[1, 2, 3].map((k) => <span key={k} className={cn("size-1.5 rounded-full", k <= b.level ? "bg-primary" : "bg-track")} />)}</span>
                        </span>
                        <span className="text-sm font-medium text-primary">{t(b.style)}</span>
                        <span className="text-xs text-foreground/80">{t(b.desc)}</span>
                        <span className="mt-auto flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                          {b.tags.map((g) => <span key={g} className="rounded-full border border-line px-2 py-0.5">{t(BENCH_TAG_LABEL[g])}</span>)}
                          {pb && <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 font-semibold"><Trophy className="size-3" aria-hidden="true" />{mmss(pb.sec)}</span>}
                          {miss.length > 0 && <span className="rounded-full border border-[var(--mv-warn)]/60 px-2 py-0.5">{t("Ersatz nötig")}</span>}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-foreground/85">{t(sel.desc)}</p>
              <Segmented label={t("Umfang")} value={scale} onChange={setScale} options={SCALES.map((s) => ({ value: s, label: s === 1 ? t("100 % · Original") : s === 0.75 ? "75 %" : t("50 % · Einstieg") }))} />
              <dl className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl border border-line bg-sunken p-2"><dt className="text-[11px] text-foreground/75">{t("Stark unter")}</dt><dd className="text-lg font-semibold tabular-nums">{Math.round(sel.stark * f)} {t("Min")}</dd></div>
                <div className="rounded-xl border border-line bg-sunken p-2"><dt className="text-[11px] text-foreground/75">{t("Gut unter")}</dt><dd className="text-lg font-semibold tabular-nums">{Math.round(sel.gut * f)} {t("Min")}</dd></div>
                <div className="rounded-xl border border-line bg-sunken p-2"><dt className="text-[11px] text-foreground/75">{t("Zeitlimit")}</dt><dd className="text-lg font-semibold tabular-nums">{Math.round(sel.cap * f)} {t("Min")}</dd></div>
              </dl>
              {best && <p className="flex items-center gap-2 text-sm"><Trophy className="size-4 text-primary" aria-hidden="true" />{t("Deine Bestzeit bei diesem Umfang: {t}", { t: mmss(best.sec) })}</p>}
              {missing.length > 0 && <p className="rounded-xl border border-[var(--mv-warn)]/60 bg-[var(--mv-warn)]/10 px-3 py-2 text-xs">{t("Ohne passende Geräte bzw. wegen deiner Ausschlüsse fehlt: {l}. Diese Aufgaben werden ausgelassen.", { l: missing.join(", ") })}</p>}
              <div>
                <Eyebrow>{t("Ablauf")}</Eyebrow>
                <ol className="mt-1.5 space-y-1.5">
                  {sel.parts.map((p, k) => (
                    <li key={k} className="rounded-xl border border-line bg-sunken/60 px-3 py-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-foreground/70">{partLabel(p)}</p>
                      <p className="text-sm">{p.tasks.map((tk) => { const ex = resolveEx(tk.ex, ctx); return ex ? `${tk.unit === "m" ? Math.max(50, Math.round((tk.n * scale) / 50) * 50) + " m" : tk.unit === "s" ? Math.max(10, Math.round((tk.n * scale) / 5) * 5) + " s" : Math.max(1, Math.round(tk.n * scale))} ${gName(ex)}` : null; }).filter(Boolean).join(" · ")}</p>
                    </li>
                  ))}
                </ol>
              </div>
              <div>
                <Eyebrow>{t("Gesamt")}</Eyebrow>
                <p className="mt-1 text-sm">{benchTotals(sel, scale, ctx).map((x) => `${x.amount}${x.unit === "Wdh." ? "" : ` ${x.unit}`} ${gName(gById(x.exId))}`).join(" · ")}</p>
              </div>
              <details className="rounded-2xl border border-line">
                <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-3 font-semibold focus-visible:outline-2 focus-visible:outline-ring"><BookOpen className="size-4 text-primary" aria-hidden="true" />{t("Warum auf Zeit?")}</summary>
                <ul className="space-y-3 border-t border-line p-3 text-sm">
                  <li><p className="font-semibold">{t("Dichte statt Dauer")}</p><p className="text-foreground/85">{t("Feste Aufgaben gegen die Uhr zwingen zu hoher Trainingsdichte: viel Arbeit in wenig Zeit, Puls dauerhaft hoch – Kraftausdauer und Herz-Kreislauf in einem.")}</p><p className="mt-0.5 text-[11px] text-foreground/65">Klika & Jordan 2013, ACSM Health Fit J 17(3):8–13</p></li>
                  <li><p className="font-semibold">{t("Kurz, aber wirksam")}</p><p className="text-foreground/85">{t("Ganzkörper-Intervalle mit dem eigenen Körpergewicht verbessern die Ausdauer ähnlich wie Laufen – und zusätzlich die Kraftausdauer.")}</p><p className="mt-0.5 text-[11px] text-foreground/65">McRae et al. 2012, Appl Physiol Nutr Metab 37:1124–1131</p></li>
                  <li><p className="font-semibold">{t("Messbarer Fortschritt")}</p><p className="text-foreground/85">{t("Dasselbe Workout in 4–6 Wochen wiederholen: Die Bestzeit zeigt ehrlich, ob du fitter wirst. Verglichen wird nur bei gleichem Umfang.")}</p></li>
                  <li className="rounded-xl bg-sunken px-3 py-2 text-xs text-foreground/85">{t("Technik vor Tempo: Wenn die Bewegung unsauber wird, kurz durchatmen. Eine saubere Wiederholung zählt, eine schlampige nicht.")}</li>
                </ul>
              </details>
            </div>
          )}
        </div>
        {sel && (
          <footer className="flex items-center gap-2 border-t border-line bg-background/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
            <Button variant="outline" className="h-12" onClick={() => setSel(null)}><ArrowLeft aria-hidden="true" />{t("Alle Workouts")}</Button>
            <span className="flex-1" />
            <Button className="mv-cta h-12 px-5 text-base" disabled={!benchTasks(sel, scale, ctx).length} onClick={() => onStart(benchSpec(sel, scale, ctx))}>
              <span className="mv-shine" aria-hidden="true" /><Play aria-hidden="true" />{t("Uhr starten")}
            </Button>
          </footer>
        )}
        {!sel && <p className="sr-only" aria-live="polite">{t("{n} Workouts", { n: list.length })}</p>}
      </SheetContent>
    </Sheet>
  );
}
