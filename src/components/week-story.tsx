import { useEffect, useState } from "react";
import { Dumbbell, ChevronLeft, ChevronRight, Flame, Mail, Radar as RadarIcon, Send, Share2, Sparkles, Target, Timer, Trophy } from "lucide-react";
import { AxisRadar } from "@/components/week-compare";
import type { WeekVals } from "@/lib/week-review";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ModalShortcutBoundary, useAppShortcut, useModalShortcutScope } from "@/components/shortcut-provider";
import { CountUp } from "@/components/effects";
import { t, tn } from "@/i18n";

export interface StoryData {
  count: number; minutes: number; goal: number; streak: number;
  areas: string[]; missing: string[]; top?: string;
  gym?: { count: number; minutes: number; sets: number };
  /** Welle 14: Woche gegen Vorwoche (fünf Achsen) und der erklärende Satz */
  review?: { now: WeekVals; prev: WeekVals; sentence: string };
}

const SLIDE_MS = 5200;

/** Wochenrückblick im Story-Format: animierte Folien, automatisch weiter, antippen zum Blättern. */
export function WeekStory({ open, onOpenChange, data, onSendTeams, onSendMail, onShare, sending }: {
  open: boolean; onOpenChange: (v: boolean) => void; data: StoryData; onSendTeams: () => void; onSendMail?: () => void; onShare?: () => void; sending: boolean;
}) {
  const [i, setI] = useState(0);
  useEffect(() => { if (open) { setI(0); } }, [open]);

  const slides = [
    { key: "count", icon: Trophy, glow: "var(--primary)", eyebrow: t("Deine Woche"),
      big: <CountUp value={data.count} className="tabular-nums" />, line: tn(data.count, "Bewegungspause diese Woche", "Bewegungspausen diese Woche"),
      sub: data.count >= data.goal ? t("Wochenziel erreicht – stark!") : t("Noch {n} bis zum Wochenziel.", { n: data.goal - data.count }) },
    { key: "min", icon: Timer, glow: "var(--mv-accent2)", eyebrow: t("Bewegungszeit"),
      big: <CountUp value={data.minutes} className="tabular-nums" />, line: t("Minuten aktiv statt sitzen"),
      sub: t("Kleine Dosen summieren sich – genau darum geht es.") },
    { key: "areas", icon: Target, glow: "var(--mv-accent3)", eyebrow: t("Vielfalt"),
      big: <span className="tabular-nums">{data.areas.length}</span>, line: tn(data.areas.length, "Körperbereich bewegt", "Körperbereiche bewegt"),
      sub: data.missing.length ? t("Nächste Woche drin: {list}", { list: data.missing.join(", ") }) : t("Alle Bereiche abgedeckt.") },
    { key: "streak", icon: Flame, glow: "#ff8a3d", eyebrow: t("Serie"),
      big: <span className="tabular-nums">{data.streak}</span>, line: tn(data.streak, "Arbeitstag in Folge", "Arbeitstage in Folge"),
      sub: data.top ? t("Häufigste Übung: {name}", { name: data.top }) : t("Starte heute eine neue Serie.") },
    ...(data.gym && data.gym.count ? [{ key: "gym", icon: Dumbbell, glow: "#ff6b6b", eyebrow: t("Training"),
      big: <CountUp value={data.gym.count} className="tabular-nums" />, line: tn(data.gym.count, "Workout im Studio", "Workouts im Studio"),
      sub: t("{m} Minuten · {s} Arbeitssätze", { m: data.gym.minutes, s: data.gym.sets }) }] : []),
    ...(data.review && Object.keys(data.review.now).length ? [{ key: "radar", icon: RadarIcon, glow: "var(--mv-accent2)", eyebrow: t("Woche gegen Vorwoche"),
      big: <span className="block text-white"><AxisRadar now={data.review.now} prev={data.review.prev} size={150} label={t("Befindens-Radar: diese Woche gegen letzte Woche")} /></span>,
      line: data.review.sentence, sub: Object.keys(data.review.prev).length ? t("Gestrichelt: letzte Woche") : t("Ab nächster Woche mit Vergleich.") }] : []),
    { key: "end", icon: Sparkles, glow: "var(--primary)", eyebrow: t("Fertig"),
      big: <Sparkles className="mx-auto size-16" aria-hidden="true" />, line: t("Weiter so – nächste Woche geht’s weiter."),
      sub: t("Speichere den Rückblick in Teams, per Mail oder teile ihn.") },
  ];
  const last = slides.length - 1;
  const s = slides[i];

  useEffect(() => {
    if (!open || i >= last) return;
    const id = window.setTimeout(() => setI((k) => Math.min(last, k + 1)), SLIDE_MS);
    return () => window.clearTimeout(id);
  }, [open, i, last]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <ModalShortcutBoundary active={open} name="story">
        <DialogContent className="dark max-h-[92dvh] max-w-[420px] overflow-y-auto overflow-x-hidden border-line-strong bg-[#070a12] p-0 text-foreground">
          <StoryKeys onNext={() => setI((k) => Math.min(last, k + 1))} onPrev={() => setI((k) => Math.max(0, k - 1))} />
          <DialogTitle className="sr-only">{t("Wochenrückblick")}</DialogTitle>
          <DialogDescription className="sr-only">{t("Folien zu deiner Bewegungswoche. Pfeiltasten zum Blättern.")}</DialogDescription>
          <div className="flex gap-1.5 px-4 pt-4" aria-hidden="true">
            {slides.map((x, k) => (
              <div key={x.key} className="mv-story-bar h-1 flex-1 overflow-hidden rounded-full bg-white/15">
                <span key={`${k}-${i}`} className="block h-full bg-white"
                  style={k === i && i !== last ? { animationDuration: `${SLIDE_MS}ms` } : { animation: "none", transform: k <= i ? "scaleX(1)" : "scaleX(0)" }} />
              </div>
            ))}
          </div>
          <div className="relative h-[460px]">
            <span className="pointer-events-none absolute left-1/2 top-1/3 size-72 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-40 blur-3xl transition-colors duration-700" style={{ background: s.glow }} aria-hidden="true" />
            <div key={s.key} className="mv-story-slide relative flex h-full flex-col items-center justify-center gap-3 px-8 text-center" aria-live="polite">
              <span className="grid size-12 place-items-center rounded-2xl border border-white/20 bg-white/10" aria-hidden="true"><s.icon className="size-6" /></span>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">{s.eyebrow}</p>
              <div className="text-7xl font-semibold tracking-tight">{s.big}</div>
              <p className={s.key === "radar" ? "text-base font-medium leading-snug" : "text-lg font-medium"}>{s.line}</p>
              <p className="text-sm text-white/75">{s.sub}</p>
              {i === last && (
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <Button className="mv-cta h-11" onClick={onSendTeams} disabled={sending}>
                    <span className="mv-shine" aria-hidden="true" /><Send aria-hidden="true" />{sending ? t("Sende …") : t("In Teams speichern")}
                  </Button>
                  {onSendMail && <Button variant="outline" className="h-11" onClick={onSendMail} disabled={sending}><Mail aria-hidden="true" />{t("Per Mail an mich")}</Button>}
                  {onShare && <Button variant="outline" className="h-11" onClick={onShare}><Share2 aria-hidden="true" />{t("Teilen")}</Button>}
                </div>
              )}
            </div>
            <button type="button" className="absolute inset-y-0 left-0 grid w-14 place-items-center text-white/50 hover:text-white disabled:opacity-0" onClick={() => setI((k) => Math.max(0, k - 1))} disabled={i === 0} aria-label={t("Vorige Folie")}><ChevronLeft aria-hidden="true" /></button>
            <button type="button" className="absolute inset-y-0 right-0 grid w-14 place-items-center text-white/50 hover:text-white disabled:opacity-0" onClick={() => setI((k) => Math.min(last, k + 1))} disabled={i === last} aria-label={t("Nächste Folie")}><ChevronRight aria-hidden="true" /></button>
          </div>
        </DialogContent>
      </ModalShortcutBoundary>
    </Dialog>
  );
}

function StoryKeys({ onNext, onPrev }: { onNext: () => void; onPrev: () => void }) {
  const scope = useModalShortcutScope();
  useAppShortcut("arrowright", onNext, { scope, description: t("Nächste Folie") });
  useAppShortcut("arrowleft", onPrev, { scope, description: t("Vorige Folie") });
  return null;
}
