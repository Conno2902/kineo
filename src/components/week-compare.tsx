// Welle 14 „Dein Rhythmus“ – Woche gegen Vorwoche: Befindens-Radar mit fünf Achsen (Energie, Nacken & Rücken, Schlaf,
// Stimmung, Bewegung), ein erklärender Satz und die Werte als Liste (die Liste ist die Textfassung des Radars).
import { useId, useState } from "react";
import { ArrowDownRight, ArrowUpRight, ChevronDown, Minus, Play, Radar as RadarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Eyebrow } from "@/components/movelet-ui";
import { useIsMobile } from "@/hooks/use-mobile";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import { axisValue, W_AXES, W_AXIS_LABEL, type WAxis, type WeekReview, type WeekVals } from "@/lib/week-review";

/** Radar mit fünf Achsen; fehlende Werte liegen in der Mitte und bekommen keinen Punkt. */
export function AxisRadar({ now, prev, size = 200, labels = true, label, className }: { now: WeekVals; prev?: WeekVals; size?: number; labels?: boolean; label: string; className?: string }) {
  const id = useId().replace(/:/g, "");
  const pad = labels ? Math.round(size * 0.17) : 6, mx = labels ? Math.round(size * 0.24) : 0;
  const c = size / 2, R = c - pad;
  const ang = (k: number) => -Math.PI / 2 + (k * 2 * Math.PI) / W_AXES.length;
  const pt = (k: number, r: number) => [c + Math.cos(ang(k)) * r, c + Math.sin(ang(k)) * r] as const;
  const rad = (v?: number) => (v == null ? 0 : (Math.max(0, Math.min(5, v)) / 5) * R);
  const poly = (v: WeekVals) => W_AXES.map((a, k) => pt(k, rad(v[a])).join(",")).join(" ");
  const ring = (l: number) => W_AXES.map((_, k) => pt(k, (l / 5) * R).join(",")).join(" ");
  const hasPrev = !!prev && Object.keys(prev).length > 0;
  return (
    <svg viewBox={`${-mx} 0 ${size + 2 * mx} ${size}`} width={size + 2 * mx} height={size} role="img" aria-label={label} className={cn("max-w-full overflow-visible", className)}>
      <defs>
        <radialGradient id={`${id}-f`} cx="50%" cy="50%" r="60%"><stop offset="0%" stopColor="var(--primary)" stopOpacity={0.12} /><stop offset="100%" stopColor="var(--primary)" stopOpacity={0.4} /></radialGradient>
      </defs>
      {[1, 2, 3, 4, 5].map((l) => <polygon key={l} points={ring(l)} fill="none" stroke="currentColor" strokeOpacity={l === 5 ? 0.3 : 0.12} strokeWidth={1} />)}
      {W_AXES.map((a, k) => { const [x, y] = pt(k, R); return <line key={a} x1={c} y1={c} x2={x} y2={y} stroke="currentColor" strokeOpacity={0.14} />; })}
      {hasPrev && <polygon points={poly(prev!)} fill="var(--mv-accent2)" fillOpacity={0.08} stroke="var(--mv-accent2)" strokeWidth={1.6} strokeDasharray="4 4" />}
      {Object.keys(now).length > 0 && <polygon points={poly(now)} fill={`url(#${id}-f)`} stroke="var(--primary)" strokeWidth={2.2} strokeLinejoin="round" />}
      {W_AXES.map((a, k) => { if (now[a] == null) return null; const [x, y] = pt(k, rad(now[a])); return <circle key={a} cx={x} cy={y} r={size > 150 ? 3.6 : 2.8} fill="var(--primary)" />; })}
      {labels && W_AXES.map((a, k) => {
        const [x, y] = pt(k, R + pad * 0.62); const cos = Math.cos(ang(k));
        return <text key={a} x={x} y={y} textAnchor={Math.abs(cos) < 0.2 ? "middle" : cos > 0 ? "start" : "end"} dominantBaseline="middle" fill="currentColor" fillOpacity={0.85} fontSize={Math.max(10, Math.round(size * 0.058))}>{t(W_AXIS_LABEL[a])}</text>;
      })}
    </svg>
  );
}

function Trend({ a, r }: { a: WAxis; r: WeekReview }) {
  const n = r.cur.vals[a], p = r.prev.vals[a];
  if (n == null || p == null) return <span className="w-5" aria-hidden="true" />;
  const d = a === "bewegung" ? r.cur.minutes - r.prev.minutes : n - p;
  const up = a === "bewegung" ? d >= 10 : d >= 0.5, down = a === "bewegung" ? d <= -10 : d <= -0.5;
  const Icon = up ? ArrowUpRight : down ? ArrowDownRight : Minus;
  return (
    <span className={cn("inline-flex w-5 justify-center", up ? "text-primary" : down ? "text-warn" : "text-foreground/60")}>
      <Icon className="size-4" aria-hidden="true" /><span className="sr-only">{up ? t("besser") : down ? t("schlechter") : t("gleich")}</span>
    </span>
  );
}

/** Fortschritt › Woche: Woche gegen Vorwoche – im Wochen-Einblick eingebettet. Erst der Satz, Radar und Werte auf Wunsch
    (progressive Offenlegung: das Kapitel bleibt kurz). `onCta` startet die vorgeschlagene Pause. */
export function WeekCompare({ review, onCta }: { review: WeekReview; onCta: () => void }) {
  const phone = useIsMobile();
  const [open, setOpen] = useState(false);
  const r = review;
  const hasPrev = Object.keys(r.prev.vals).length > 0;
  const ctaLabel = r.cta?.kind === "region" ? t("{m} Min starten", { m: r.cta.minutes }) : r.cta?.kind === "pause" ? t("2 Minuten starten") : null;
  return (
    <div data-tour="fs-compare" className="mt-4 border-t border-line/70 pt-3">
      <Eyebrow>{t("Woche gegen Vorwoche")}</Eyebrow>
      <p className="mt-1 text-[15px] leading-snug" aria-live="polite">{r.sentence}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button variant="outline" className="h-10 rounded-xl" aria-expanded={open} aria-controls="wk-compare" onClick={() => setOpen((v) => !v)}>
          <RadarIcon aria-hidden="true" />{open ? t("Radar ausblenden") : t("Radar ansehen")}<ChevronDown className={cn("transition-transform", open && "rotate-180")} aria-hidden="true" />
        </Button>
        {ctaLabel && <Button className="h-10 rounded-xl" onClick={onCta}><Play aria-hidden="true" />{ctaLabel}</Button>}
      </div>
      {open && (
        <div id="wk-compare" className={cn("mt-3 grid items-center", phone ? "grid-cols-1 gap-2" : "gap-5 sm:grid-cols-[minmax(0,300px)_minmax(0,1fr)]")}>
          <figure className="mx-auto grid place-items-center text-foreground">
            <AxisRadar now={r.cur.vals} prev={r.prev.vals} size={phone ? 150 : 210} label={t("Befindens-Radar: diese Woche gegen letzte Woche")} />
            {hasPrev && (
              <figcaption className="mt-1 flex flex-wrap justify-center gap-x-3 text-[11px] text-foreground/75">
                <span className="inline-flex items-center gap-1"><span className="inline-block h-0.5 w-4 bg-primary" aria-hidden="true" />{t("diese Woche")}</span>
                <span className="inline-flex items-center gap-1"><span className="inline-block h-0 w-4 border-t-2 border-dashed border-[var(--mv-accent2)]" aria-hidden="true" />{t("letzte Woche")}</span>
              </figcaption>
            )}
          </figure>
          <div>
            <table className="w-full text-sm">
              <caption className="sr-only">{t("Werte diese Woche und letzte Woche")}</caption>
              <thead className="text-[11px] text-foreground/70">
                <tr><th scope="col" className="pb-1 text-left font-medium"><span className="sr-only">{t("Achse")}</span></th><th scope="col" className="pb-1 text-right font-medium">{t("diese")}</th><th scope="col" className="pb-1 text-right font-medium">{t("letzte")}</th><th scope="col" className="pb-1"><span className="sr-only">{t("Tendenz")}</span></th></tr>
              </thead>
              <tbody>
                {W_AXES.map((a) => (
                  <tr key={a} className="border-t border-line/60">
                    <th scope="row" className="py-1.5 pr-2 text-left font-medium">{t(W_AXIS_LABEL[a])}</th>
                    <td className="py-1.5 text-right tabular-nums">{axisValue(a, r.cur)}</td>
                    <td className="py-1.5 pl-2 text-right tabular-nums text-foreground/70">{axisValue(a, r.prev)}</td>
                    <td className="py-1.5 pl-1 text-right"><Trend a={a} r={r} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-[11px] leading-snug text-foreground/65">{t("Schlaf und Stimmung kommen aus der Tagesform im Studio und deinem Gefühl nach den Pausen, Energie und Nacken & Rücken aus dem Befinden. Zusammenhang, keine Ursache.")}</p>
          </div>
        </div>
      )}
    </div>
  );
}
