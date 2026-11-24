// Coach-Ansicht: Wochen-Review, Wochenplan, begründete Empfehlungen (Was · Warum · Wie · Wann) und Rückblick auf die Umsetzung.
import { useState } from "react";
import { Activity, BrainCircuit, Check, ChevronDown, CircleSlash, Dumbbell, Flame, Gauge, HeartPulse, PersonStanding, Play, Shield, Sparkles, Target, TrendingUp, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Eyebrow, Panel } from "@/components/movelet-ui";
import { t, locale } from "@/i18n";
import { cn } from "@/lib/utils";
import type { CoachAction, CoachArea, CoachRec, CoachResult, PlanSlot } from "@/lib/gym-coach";
import { coachReview } from "@/lib/gym-coach";
import type { GymStore } from "@/lib/gym-store";

const AREA: Record<CoachArea, { label: string; icon: typeof Activity }> = {
  start: { label: "Einstieg", icon: Sparkles }, frequenz: { label: "Häufigkeit", icon: Target }, erholung: { label: "Erholung", icon: HeartPulse },
  volumen: { label: "Umfang", icon: Dumbbell }, balance: { label: "Balance", icon: Gauge }, fortschritt: { label: "Fortschritt", icon: TrendingUp },
  core: { label: "Core", icon: Shield }, mobil: { label: "Mobility", icon: PersonStanding }, ausdauer: { label: "Ausdauer", icon: Flame }, test: { label: "Leistungs-Check", icon: Activity },
};
const PRIO = ["", "Wichtig", "Empfohlen", "Tipp"];
const delta = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : null);
const kw = (key: string) => { const d = new Date(`${key}T12:00:00`); const j = new Date(d.getFullYear(), 0, 4); return 1 + Math.round(((d.getTime() - j.getTime()) / 864e5 - 3 + ((j.getDay() + 6) % 7)) / 7); };

export function Ring({ done, total }: { done: number; total: number }) {
  const r = 30, c = 2 * Math.PI * r, p = total ? Math.min(1, done / total) : 0;
  return (
    <div className="relative grid size-20 shrink-0 place-items-center" role="img" aria-label={t("{a} von {b} Workouts", { a: done, b: total })}>
      <svg viewBox="0 0 72 72" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="36" cy="36" r={r} fill="none" stroke="var(--track, rgba(127,127,127,.2))" strokeWidth="7" />
        <circle cx="36" cy="36" r={r} fill="none" stroke="var(--primary)" strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - p)} className="transition-[stroke-dashoffset] duration-700" />
      </svg>
      <span className="text-lg font-semibold tabular-nums">{done}<span className="text-xs text-foreground/75">/{total}</span></span>
    </div>
  );
}

/** Kompakte Coach-Karte für den Start-Bereich. */
export function CoachCard({ res, onSlot, onOpen }: { res: CoachResult; onSlot: (s: PlanSlot) => void; onOpen: () => void }) {
  const top = res.recs.find((r) => r.prio <= 2) ?? res.recs[0];
  return (
    <Panel className="flex flex-col gap-3 p-4 md:p-5" data-tour="tr-coach">
      <div className="flex items-center gap-3">
        <Ring done={res.done} total={res.target} />
        <div className="min-w-0 flex-1">
          <Eyebrow className="flex items-center gap-1.5"><BrainCircuit className="size-3.5" aria-hidden="true" />{t("Dein Coach")}</Eyebrow>
          <p className="mt-0.5 text-base font-semibold leading-snug">{res.headline}</p>
          {top && <p className="mt-0.5 line-clamp-2 text-xs text-foreground/75">{top.what}</p>}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {res.next && <Button className="h-11 flex-1 rounded-xl sm:flex-none" onClick={() => onSlot(res.next as PlanSlot)}><Play aria-hidden="true" />{res.next.label}</Button>}
        <Button variant="outline" className="h-11 flex-1 rounded-xl sm:flex-none" onClick={onOpen}>{t("Plan & Empfehlungen")}</Button>
      </div>
    </Panel>
  );
}

function RecCard({ r, onAction, open, onToggle }: { r: CoachRec; onAction: (a: CoachAction) => void; open: boolean; onToggle: () => void }) {
  const A = AREA[r.area];
  return (
    <li className={cn("rounded-2xl border bg-sunken", r.prio === 1 ? "border-primary/50" : "border-line")}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-3 p-3 text-left focus-visible:outline-2 focus-visible:outline-ring">
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", r.prio === 1 ? "bg-primary text-primary-foreground" : "bg-primary/12 text-primary")} aria-hidden="true"><A.icon className="size-4.5" /></span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold uppercase tracking-wide text-foreground/75">{t(A.label)}<span className={cn(r.prio === 1 && "text-primary")}>· {t(PRIO[r.prio])}</span></span>
          <span className="block text-sm font-semibold leading-snug">{r.what}</span>
          <span className="mt-0.5 block text-xs text-foreground/70">{t("Wann")}: {r.when}</span>
        </span>
        <ChevronDown className={cn("mt-1 size-4 shrink-0 transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>
      {open && (
        <div className="space-y-2 border-t border-line px-3 pb-3 pt-2 text-sm">
          <p><span className="font-semibold">{t("Warum")}: </span><span className="text-foreground/85">{r.why}</span></p>
          {r.how && <p><span className="font-semibold">{t("Wie")}: </span><span className="text-foreground/85">{r.how}</span></p>}
          {r.src && <p className="text-[11px] text-foreground/75">{t("Grundlage")}: {r.src}</p>}
          {r.action && <Button size="sm" className="mt-1 h-10 rounded-xl" onClick={() => onAction(r.action as CoachAction)}>
            {r.action.kind === "train" ? <><Play aria-hidden="true" />{t("Workout dazu erstellen")}</> : r.action.kind === "intensity" ? <><HeartPulse aria-hidden="true" />{t("Lockere Woche aktivieren")}</> : r.action.kind === "finisher" ? <><Shield aria-hidden="true" />{t("Bauch-Finisher einschalten")}</> : <><Activity aria-hidden="true" />{t("Zum Leistungs-Check")}</>}
          </Button>}
        </div>
      )}
    </li>
  );
}

/** Coach im Plan: Kapitel „Woche“ (Review, Wochenplan, Empfehlungen) bzw. „Rückblick“ (umgesetzte Empfehlungen, Grundlagen). */
export function CoachView({ res, gym, onAction, onSlot, show = "alle" }: { res: CoachResult; gym: GymStore; onAction: (a: CoachAction) => void; onSlot: (s: PlanSlot) => void; show?: "alle" | "woche" | "rueckblick" }) {
  const [open, setOpen] = useState<string | null>(res.recs[0]?.id ?? null);
  const week = show !== "rueckblick", back = show !== "woche";
  /* Die drei wichtigsten Empfehlungen zuerst – der Rest auf Wunsch (hält das Kapitel „Woche“ kurz) */
  const [allRecs, setAllRecs] = useState(false);
  const recs = allRecs ? res.recs : res.recs.slice(0, 3);
  const review = coachReview(gym.coachLog, gym);
  const tw = res.thisWeek, lw = res.lastWeek;
  const stats: { label: string; v: string; d: number | null }[] = [
    { label: "Workouts", v: String(tw.sessions), d: null },
    { label: "Arbeitssätze", v: String(tw.sets), d: delta(tw.sets, lw.sets) },
    { label: "Volumen (kg)", v: tw.volume.toLocaleString(locale()), d: delta(tw.volume, lw.volume) },
    { label: "Ø Anstrengung", v: tw.rpe != null ? `${tw.rpe}/10` : "–", d: null },
  ];
  return (
    <div className="space-y-4">
      {week && <>
      {/* Wochen-Review */}
      <div className="mv-glow-card relative overflow-hidden rounded-3xl border border-line bg-glass p-5 md:p-6">
        <span className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-primary opacity-20 blur-3xl" aria-hidden="true" />
        <div className="flex items-center gap-4">
          <Ring done={res.done} total={res.target} />
          <div className="min-w-0">
            <Eyebrow>{t("Wochen-Review · KW {w}", { w: kw(res.weekKey) })}</Eyebrow>
            <p className="mt-1 text-xl font-semibold leading-tight md:text-2xl">{res.headline}</p>
            <p className="mt-1 text-xs text-foreground/70">{res.daysLeft === 1 ? t("Noch 1 Tag in dieser Woche") : t("Noch {n} Tage in dieser Woche", { n: res.daysLeft })}{res.deload ? ` · ${t("Deload empfohlen")}` : ""}</p>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-xl border border-line bg-sunken px-3 py-2">
              <dt className="text-[11px] text-foreground/65">{t(s.label)}</dt>
              <dd className="flex items-baseline gap-1.5 text-lg font-semibold tabular-nums">{s.v}
                {s.d != null && <span className={cn("text-[11px] font-medium", s.d > 30 ? "text-warn" : s.d >= 0 ? "text-primary" : "text-foreground/60")}>{s.d > 0 ? "+" : ""}{s.d} %</span>}
              </dd>
            </div>
          ))}
        </dl>
        {lw.sessions > 0 && <p className="mt-2 text-[11px] text-foreground/75">{t("Vergleich mit der Vorwoche: {n} Workouts, {s} Sätze.", { n: lw.sessions, s: lw.sets })}</p>}
      </div>

      {/* Wochenplan */}
      <Panel className="p-4 md:p-5">
        <Eyebrow>{t("Dein Plan diese Woche")}</Eyebrow>
        <p className="mb-3 mt-1 text-xs text-foreground/70">{t("Abgeleitet aus deinem Ziel, deinem Umfang je Muskel und deiner Erholung. Erledigte Workouts werden automatisch abgehakt.")}</p>
        <ol className="space-y-2">
          {res.plan.map((p, k) => (
            <li key={p.key} className={cn("flex items-center gap-3 rounded-2xl border px-3 py-2.5", p.done ? "border-line bg-sunken/60" : res.next?.key === p.key ? "border-primary/60 bg-primary/8" : "border-line bg-sunken")}>
              <span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold", p.done ? "bg-primary text-primary-foreground" : "border border-line text-foreground/70")} aria-hidden="true">{p.done ? <Check className="size-4" /> : k + 1}</span>
              <span className="min-w-0 flex-1">
                <span className={cn("block text-sm font-semibold", p.done && "text-foreground/60 line-through decoration-foreground/30")}>{p.label}</span>
                <span className="block text-[11px] text-foreground/75">{p.done && p.doneAt ? t("Erledigt am {d}", { d: new Date(p.doneAt).toLocaleDateString(locale(), { weekday: "short", day: "numeric", month: "numeric" }) }) : p.goal === "mobil" ? t("Optional · auch an freien Tagen") : `${p.minutes ?? ""}${p.minutes ? ` ${t("Min")}` : t("Deine Dauer")}`}</span>
              </span>
              {!p.done && <Button size="sm" variant={res.next?.key === p.key ? "default" : "outline"} className="h-10 shrink-0 rounded-xl" onClick={() => onSlot(p)}><Play aria-hidden="true" /><span className="sr-only sm:not-sr-only">{t("Starten")}</span></Button>}
            </li>
          ))}
        </ol>
      </Panel>

      {/* Empfehlungen */}
      <Panel className="p-4 md:p-5">
        <Eyebrow>{t("Empfehlungen")}</Eyebrow>
        <p className="mb-3 mt-1 text-xs text-foreground/70">{t("Was, wann, warum und wie – tippe eine Empfehlung an.")}</p>
        {res.recs.length ? (
          <>
            <ul className="space-y-2">{recs.map((r) => <RecCard key={r.id} r={r} onAction={onAction} open={open === r.id} onToggle={() => setOpen(open === r.id ? null : r.id)} />)}</ul>
            {res.recs.length > 3 && (
              <Button variant="ghost" className="mt-2 h-11 w-full rounded-xl border border-line" aria-expanded={allRecs} onClick={() => setAllRecs((v) => !v)}>
                <ChevronDown className={cn("transition-transform", allRecs && "rotate-180")} aria-hidden="true" />
                {allRecs ? t("Weniger zeigen") : t("Alle {n} Empfehlungen zeigen", { n: res.recs.length })}
              </Button>
            )}
          </>
        ) : <p className="rounded-xl border border-line bg-sunken px-3 py-3 text-sm">{t("Alles im grünen Bereich – zieh deinen Plan durch.")}</p>}
      </Panel>
      </>}

      {back && <>
      {/* Rückblick */}
      <Panel className="p-4 md:p-5">
        <div className="flex items-baseline justify-between gap-2">
          <Eyebrow>{t("Rückblick: Hat’s funktioniert?")}</Eyebrow>
          {review.rate != null && <span className="text-sm font-semibold tabular-nums text-primary">{t("{p} % umgesetzt", { p: review.rate })}</span>}
        </div>
        {review.rows.length ? (
          <ul className="mt-3 space-y-3">
            {review.rows.map((w) => (
              <li key={w.week}>
                <p className="text-xs font-semibold text-foreground/75">{t("KW {w}", { w: kw(w.week) })} · {t("{a} von {b}", { a: w.ok, b: w.total })}</p>
                <ul className="mt-1 space-y-1">
                  {w.items.map((i) => (
                    <li key={i.id} className="flex items-start gap-2 text-sm">
                      {i.ok ? <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-label={t("umgesetzt")} /> : i.ok === false ? <X className="mt-0.5 size-4 shrink-0 text-foreground/50" aria-label={t("nicht umgesetzt")} /> : <CircleSlash className="mt-0.5 size-4 shrink-0 text-foreground/40" aria-hidden="true" />}
                      <span className={cn("min-w-0", !i.ok && "text-foreground/65")}>{i.what}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        ) : <p className="mt-2 text-sm text-foreground/75">{t("Ab nächster Woche siehst du hier, welche Empfehlungen du umgesetzt hast – und ob deine Werte danach gestiegen sind.")}</p>}
      </Panel>
      <p className="text-xs text-foreground/75">{t("Grundlagen: Schoenfeld 2017 (10–20 Sätze je Muskel und Woche), ACSM (Häufigkeit, Beweglichkeit, Tests), Bell 2023 (Deload), WHO 2020 (Ausdauer), Vispute 2011 (kein punktuelles Fettverbrennen). Fachlicher Entwurf, keine medizinische Beratung.")}</p>
      </>}
    </div>
  );
}
