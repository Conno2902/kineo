// Programm im Detail (Welle 10): Wobei es hilft, was dich erwartet, Ablauf je Phase mit Übungsbildern und die
// fachliche Grundlage – vor dem Start, damit klar ist, worauf man sich einlässt.
import { CalendarClock, CheckCircle2, FlaskConical, Play, Sparkles } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { CTX_LABEL, EX_MECH, MECH } from "@/data/effects";
import { PROG_EV_LABEL, type Program } from "@/data/programs";
import { t } from "@/i18n";


export function ProgramSheet({ program: p, open, onOpenChange, thumb, name, active, done, replaces, onStart }: {
  program: Program | null; open: boolean; onOpenChange: (v: boolean) => void;
  thumb: (id: string) => string | undefined; name: (id: string) => string;
  /** läuft gerade (Woche) */ active?: { week: number } | null; done?: boolean;
  /** anderes laufendes Programm, das beim Start ersetzt würde */ replaces?: string | null;
  onStart: (id: string) => void;
}) {
  return (
    <Sheet open={open && !!p} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="mx-auto max-h-[92dvh] max-w-3xl overflow-y-auto rounded-t-3xl pr-0 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        {p && (
          <>
            <span className="pointer-events-none absolute -right-10 -top-16 size-56 rounded-full opacity-35 blur-3xl" style={{ background: p.glow }} aria-hidden="true" />
            <SheetHeader className="pr-12">
              <SheetTitle className="text-2xl tracking-tight">{t(p.title)}</SheetTitle>
              <SheetDescription>{t(p.desc)}</SheetDescription>
            </SheetHeader>
            <div className="space-y-5 px-4">
              <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
                <span className="inline-flex items-center gap-1 rounded-full bg-glass-strong px-2.5 py-1"><CalendarClock className="size-3.5" aria-hidden="true" />{t("{w} Wochen · {n}× pro Woche", { w: p.weeks, n: p.perWeek })}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-primary"><FlaskConical className="size-3.5" aria-hidden="true" />{t(PROG_EV_LABEL[p.ev])}</span>
                <span className="rounded-full border border-line px-2.5 py-1 font-medium">{t("Gut bei")}: {p.ctx.map((c) => t(CTX_LABEL[c])).join(" · ")}</span>
              </div>
              <div className="rounded-2xl border border-primary/35 bg-primary/[0.07] p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary"><Sparkles className="size-3.5" aria-hidden="true" />{t("Was dich erwartet")}</p>
                <p className="mt-1.5 text-sm leading-snug">{t(p.expect)}</p>
              </div>
              <section aria-label={t("Ablauf")}>
                <h3 className="mv-section-title">{t("Ablauf")}</h3>
                <ol className="mt-2 space-y-3">
                  {p.phases.map((ph, k) => (
                    <li key={k} className="rounded-2xl border border-line bg-sunken/60 p-3">
                      <p className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                        <span className="font-semibold">{k === 0 ? t("Start") : t("Ab Woche {w}", { w: ph.fromWeek })}</span>
                        <span className="text-xs text-foreground/75">{t(ph.note)}</span>
                      </p>
                      <ul className="mt-2 flex gap-2 overflow-x-auto pb-1">
                        {ph.ids.map((id) => {
                          const src = thumb(id), mk = EX_MECH[id];
                          return (
                            <li key={id} className="w-[104px] shrink-0">
                              <div className="aspect-[4/3] overflow-hidden rounded-xl bg-track">{src && <img src={src} alt="" loading="lazy" decoding="async" className="size-full object-cover" />}</div>
                              <p className="mt-1 line-clamp-2 text-[11px] font-medium leading-tight">{name(id)}</p>
                              {mk && <p className="truncate text-[10px] text-primary">{t(MECH[mk].label)}</p>}
                            </li>
                          );
                        })}
                      </ul>
                    </li>
                  ))}
                </ol>
              </section>
              <section aria-label={t("Grundlage")} className="rounded-2xl bg-sunken/60 p-3 text-xs leading-relaxed text-foreground/80">
                <p className="font-semibold text-foreground">{t("Grundlage")}</p>
                <p className="mt-1">{t(p.basis)}</p>
                <p className="mt-1">{t("Übungsauswahl und Steigerung sind fachliche Entwürfe. Bei Beschwerden: ärztlich oder physiotherapeutisch abklären.")}</p>
              </section>
              <div className="flex flex-wrap items-center gap-2">
                {active ? (
                  <p className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary/15 px-3 text-sm font-semibold text-primary"><CheckCircle2 className="size-4" aria-hidden="true" />{t("Läuft · Woche {a} von {b}", { a: Math.min(active.week, p.weeks), b: p.weeks })}</p>
                ) : (
                  <Button className="mv-cta h-12 rounded-xl" onClick={() => onStart(p.id)}><span className="mv-shine" aria-hidden="true" /><Play aria-hidden="true" />{done ? t("Noch einmal starten") : t("Programm starten")}</Button>
                )}
                {replaces && !active && <p className="text-xs text-foreground/75">{t("Ersetzt dein laufendes Programm „{name}“.", { name: t(replaces) })}</p>}
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
