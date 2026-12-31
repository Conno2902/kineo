// „Deine Woche“ – Büro und Studio auf einen Blick, mit einem klaren Tipp für heute.
import { Briefcase, Dumbbell, Footprints, Play, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { t, locale } from "@/i18n";
import { cn } from "@/lib/utils";
import type { WeekDay, WeekPlan } from "@/lib/week-plan";

const regionName = (r?: "huefte" | "schultern") => (r === "schultern" ? t("Schultern & Brustwirbelsäule") : t("Hüfte & Beine"));

function StudioMark({ d }: { d: WeekDay }) {
  if (d.kind === "studio") return <span className="grid size-7 place-items-center rounded-full bg-[var(--mv-studio-deep)] text-white shadow-[0_0_12px_-2px_var(--mv-studio)]"><Dumbbell className="size-3.5" aria-hidden="true" /></span>;
  if (d.kind === "studio-plan") return <span className="grid size-7 place-items-center rounded-full border-2 border-[var(--mv-studio)] text-[var(--mv-studio-ink)]"><Dumbbell className="size-3.5" aria-hidden="true" /></span>;
  if (d.kind === "studio-tipp") return <span className="grid size-7 place-items-center rounded-full border-2 border-dashed border-[var(--mv-studio)]/70 text-[var(--mv-studio-ink)]/80"><Dumbbell className="size-3.5" aria-hidden="true" /></span>;
  if (!d.workday) return <span className="grid size-7 place-items-center rounded-full text-foreground/40"><Footprints className="size-3.5" aria-hidden="true" /></span>;
  return <span className="size-7" aria-hidden="true" />;
}

function dayLabel(d: WeekDay) {
  const parts: string[] = [];
  if (d.breaks) parts.push(t("{n} Pausen", { n: d.breaks }));
  if (d.kind === "studio") parts.push(t("Studio erledigt"));
  else if (d.kind === "studio-plan") parts.push(t("Studio-Termin"));
  else if (d.kind === "studio-tipp") parts.push(t("Coach-Tipp: Studio"));
  else if (d.kind === "buero-mobil") parts.push(t("Büro: sanfte Mobilität"));
  else if (d.kind === "buero") parts.push(t("Büro: Bewegungspausen"));
  else parts.push(t("Erholung"));
  return parts.join(", ");
}

export function WeekBoard({ plan, onBreak, onStudio }: { plan: WeekPlan; onBreak: (region?: "huefte" | "schultern") => void; onStudio: () => void }) {
  const d = plan.today;
  const restWork = plan.days.filter((x) => x.workday && (x.today || !x.past)).length || 1;
  const perDay = Math.max(1, Math.ceil(Math.max(0, plan.breaksGoal - plan.breaksDone) / restWork));
  const tip = (() => {
    switch (d.kind) {
      case "studio": return { text: t("Studio erledigt – stark! Heute im Büro nur noch lockere Pausen, das hilft der Erholung."), studio: false, region: undefined };
      case "studio-plan": return { text: t("Heute steht dein Studio-Termin an. Im Büro vorher kurz mobilisieren statt zusätzlich zu belasten."), studio: true, region: undefined };
      case "studio-tipp": return { text: t("Coach-Tipp: Heute passt ein Studio-Workout – noch {n} von {g} diese Woche, genug Abstand zur letzten.", { n: Math.max(0, plan.studioGoal - plan.studioDone), g: plan.studioGoal }), studio: true, region: undefined };
      case "buero-mobil": return { text: t("Nach dem Studio gestern: sanfte Pausen für {r} fördern die Erholung.", { r: regionName(d.region) }), studio: false, region: d.region };
      case "buero": return { text: t("Studio-freier Arbeitstag: etwa {n} kurze Bewegungspausen halten dich in Schwung.", { n: perDay }), studio: false, region: undefined };
      default: return { text: t("Erholungstag: ein Spaziergang oder lockere Mobilität reicht völlig."), studio: false, region: undefined };
    }
  })();
  const pct = (a: number, b: number) => `${Math.min(100, b ? (a / b) * 100 : 0)}%`;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-2xl border border-line bg-sunken/60 p-3">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--mv-buero-ink)]"><Briefcase className="size-3.5" aria-hidden="true" />{t("Büro")}</p>
          <p className="mt-0.5 text-xl font-semibold tabular-nums">{plan.breaksDone}<span className="text-sm font-normal text-foreground/65"> / {plan.breaksGoal} {t("Pausen")}</span></p>
          <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-track"><span className="block h-full rounded-full bg-[var(--mv-buero)]" style={{ width: pct(plan.breaksDone, plan.breaksGoal) }} /></span>
        </div>
        <div className="rounded-2xl border border-line bg-sunken/60 p-3">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--mv-studio-ink)]"><Dumbbell className="size-3.5" aria-hidden="true" />{t("Studio")}</p>
          <p className="mt-0.5 text-xl font-semibold tabular-nums">{plan.studioDone}<span className="text-sm font-normal text-foreground/65"> / {plan.studioGoal} {t("Workouts")}</span></p>
          <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-track"><span className="block h-full rounded-full bg-[var(--mv-studio)]" style={{ width: pct(plan.studioDone, plan.studioGoal) }} /></span>
        </div>
      </div>
      <ol className="grid grid-cols-7 gap-1" aria-label={t("Wochentage")}>
        {plan.days.map((x) => (
          <li key={x.key} aria-label={`${x.date.toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" })}: ${dayLabel(x)}`}
            className={cn("flex flex-col items-center gap-1 rounded-xl border px-0.5 py-2", x.today ? "border-primary bg-primary/10" : "border-transparent", x.past && !x.today && "opacity-70")}>
            <span className="text-[10px] font-semibold uppercase text-foreground/65" aria-hidden="true">{x.date.toLocaleDateString(locale(), { weekday: "short" }).replace(".", "").slice(0, 2)}</span>
            <span className={cn("text-sm font-semibold tabular-nums", x.today && "text-primary")} aria-hidden="true">{x.date.getDate()}</span>
            <StudioMark d={x} />
            <span className="flex h-2 items-center gap-0.5" aria-hidden="true">
              {Array.from({ length: Math.min(4, x.breaks) }, (_, k) => <span key={k} className="size-1.5 rounded-full bg-[var(--mv-buero)]" />)}
              {x.breaks === 0 && (x.kind === "buero" || x.kind === "buero-mobil") && !x.past && <span className="size-1.5 rounded-full border border-[var(--mv-buero)]/70" />}
            </span>
          </li>
        ))}
      </ol>
      <div className="rounded-2xl border border-primary/40 bg-primary/[0.07] p-3">
        <p className="flex items-start gap-2 text-sm leading-snug"><Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{tip.text}</p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {tip.studio && <Button className="h-11 rounded-xl" onClick={onStudio}><Dumbbell aria-hidden="true" />{t("Zum Studio")}</Button>}
          {d.kind !== "frei" || d.workday ? <Button variant={tip.studio ? "outline" : "default"} className="h-11 rounded-xl" onClick={() => onBreak(tip.region)}><Play aria-hidden="true" />{tip.region ? t("Passende Pause starten") : t("Pause starten")}</Button> : null}
        </div>
      </div>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-foreground/65">
        <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-full bg-[var(--mv-studio)]" />{t("erledigt")}</span>
        <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-full border-2 border-[var(--mv-studio)]" />{t("Termin")}</span>
        <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-full border-2 border-dashed border-[var(--mv-studio)]" />{t("Coach-Tipp")}</span>
        <span className="inline-flex items-center gap-1"><span className="size-1.5 rounded-full bg-[var(--mv-buero)]" />{t("Bewegungspause")}</span>
        <span>{t("Mindestens ein Tag Abstand zwischen Studio-Workouts für die Erholung.")}</span>
      </p>
    </div>
  );
}
