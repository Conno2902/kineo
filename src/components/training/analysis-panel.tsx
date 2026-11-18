// Analyse im Verlauf: je Übung (Kurve, Bestleistungen, Trend/Plateau), je Muskel (Wochenvolumen) und je Woche; CSV-Export.
import { lazy, Suspense, useMemo, useState } from "react";
import { AlertTriangle, Download, LineChart, TrendingDown, TrendingUp, Minus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Eyebrow, Panel, Segmented } from "@/components/movelet-ui";
import { gName } from "@/components/training/training-shared";
import { t, getLang, locale } from "@/i18n";
import { cn } from "@/lib/utils";
import { gById, MUSCLE_LABEL, type Muscle } from "@/data/gym";
import type { GymSession } from "@/lib/gym-gen";
import {
  ANALYSIS_MUSCLES, strengthOverview, exHistory, exPrs, exTrend, flagged, mainMetric, metricOf, toCsv, trackedExercises, volumeZone, weeks, type Metric, type TrendKind,
} from "@/lib/gym-analysis";

import { weeklyHeat } from "@/lib/muscle-groups";

/** 3D-Muskelkarte erst beim Öffnen der Muskel-Ansicht laden (eigenes Paket). */
const MuscleMap3D = lazy(() => import("@/components/muscle-map-3d"));

type View = "kraft" | "uebung" | "muskeln" | "wochen";
const fmt = (n: number, d = 1) => n.toLocaleString(locale(), { maximumFractionDigits: d });
const day = (iso: string | Date) => new Date(iso).toLocaleDateString(locale(), { day: "numeric", month: "short" });
const muLabel = (m: Muscle) => MUSCLE_LABEL[m][getLang() === "en" ? 1 : 0];
const TREND: Record<TrendKind, { label: string; cls: string; icon: typeof TrendingUp }> = {
  neu: { label: "Neu", cls: "border-line text-foreground/75", icon: Sparkles },
  steigend: { label: "Steigend", cls: "border-primary/50 bg-primary/10 text-primary", icon: TrendingUp },
  stabil: { label: "Stabil", cls: "border-line text-foreground/80", icon: Minus },
  plateau: { label: "Plateau", cls: "border-[var(--mv-warn)]/60 bg-[var(--mv-warn)]/10 text-warn", icon: Minus },
  rueckgang: { label: "Rückgang", cls: "border-[var(--mv-warn)]/60 bg-[var(--mv-warn)]/10 text-warn", icon: TrendingDown },
};

export function AnalysisPanel({ sessions }: { sessions: GymSession[] }) {
  const [view, setView] = useState<View>("kraft");
  const [sel, setSel] = useState("");
  const exportCsv = () => {
    const blob = new Blob([toCsv(sessions)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `kineo-training-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  return (
    <Panel className="space-y-4 p-5" data-tour="tr-chart">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Eyebrow className="flex items-center gap-1.5"><LineChart className="size-3.5" aria-hidden="true" />{t("Analyse")}</Eyebrow>
        <Button variant="ghost" size="sm" onClick={exportCsv} disabled={!sessions.length}><Download aria-hidden="true" />{t("CSV exportieren")}</Button>
      </div>
      <Segmented label={t("Ansicht")} hideLabel value={view} onChange={setView}
        options={[{ value: "kraft", label: t("Kraft") }, { value: "uebung", label: t("Übung") }, { value: "muskeln", label: t("Muskeln") }, { value: "wochen", label: t("Wochen") }]} />
      {!sessions.length ? <p className="text-sm text-foreground/80">{t("Nach deinen ersten gespeicherten Trainings siehst du hier Kurven, Bestleistungen und dein Wochenvolumen.")}</p>
        : view === "kraft" ? <StrengthView sessions={sessions} onPick={(id) => { setSel(id); setView("uebung"); }} />
        : view === "uebung" ? <ExerciseView sessions={sessions} sel={sel} setSel={setSel} /> : view === "muskeln" ? <MuscleView sessions={sessions} /> : <WeekView sessions={sessions} />}
    </Panel>
  );
}

/** Kraft-Überblick: alle Gewichtsübungen auf einen Blick – fürs schnelle Draufschauen am Handy. */
function StrengthView({ sessions, onPick }: { sessions: GymSession[]; onPick: (id: string) => void }) {
  const rows = useMemo(() => strengthOverview(sessions), [sessions]);
  if (!rows.length) return <p className="text-sm text-foreground/80">{t("Sobald du Gewichte mit höchstens 10 Wiederholungen einträgst, siehst du hier deine Kraftentwicklung je Übung.")}</p>;
  const up = rows.filter((r) => (r.pct ?? 0) > 0.5).length;
  return (
    <div className="space-y-2">
      <p className="text-sm text-foreground/80">{t("{a} von {b} Übungen stärker als vor 4 Wochen.", { a: up, b: rows.filter((r) => r.pct != null).length })}</p>
      <ul className="space-y-1.5">
        {rows.slice(0, 15).map((r) => {
          const T = TREND[r.trend];
          return (
            <li key={r.id}>
              <button type="button" onClick={() => onPick(r.id)} className="mv-press flex w-full items-center gap-3 rounded-2xl border border-line bg-sunken/60 px-3 py-2.5 text-left">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{gName(gById(r.id))}</span>
                  <span className="block text-xs text-foreground/70">{t("{n} Workouts", { n: r.n })} · {day(r.at)}</span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-base font-semibold tabular-nums">{fmt(r.now)} kg</span>
                  <span className={cn("inline-flex items-center gap-1 text-xs font-semibold tabular-nums", r.pct == null ? "text-foreground/60" : r.pct > 0.5 ? "text-primary" : r.pct < -0.5 ? "text-warn" : "text-foreground/70")}>
                    <T.icon className="size-3" aria-hidden="true" />{r.pct == null ? t(T.label) : `${r.pct > 0 ? "+" : ""}${fmt(r.pct)} %`}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="text-[11px] text-foreground/65">{t("Geschätzte Maximalkraft (Epley) aus Sätzen mit höchstens 10 Wdh., verglichen mit dem Stand vor rund 4 Wochen. Tippe auf eine Übung für Kurve und Bestleistungen.")}</p>
    </div>
  );
}

function ExerciseView({ sessions, sel, setSel }: { sessions: GymSession[]; sel: string; setSel: (id: string) => void }) {
  const list = useMemo(() => trackedExercises(sessions), [sessions]);
  const flags = useMemo(() => flagged(sessions), [sessions]);
  const id = sel && list.some((x) => x.id === sel) ? sel : list[0]?.id;
  const ex = id ? gById(id) : undefined;
  const isKg = ex?.unit === "kg";
  const [metric, setMetric] = useState<Metric>("e1rm");
  const m: Metric = isKg ? metric : "reps";
  const pts = useMemo(() => (id ? exHistory(id, sessions) : []), [id, sessions]);
  const trend = useMemo(() => exTrend(pts, mainMetric(ex)), [pts, ex]);
  const prs = useMemo(() => exPrs(pts), [pts]);
  if (!id || !ex) return <p className="text-sm text-foreground/80">{t("Noch keine Sätze gespeichert.")}</p>;
  const unit = ex.unit === "sek" ? "s" : ex.unit === "m" ? "m" : t("Wdh.");
  const series = pts.map((p) => ({ at: p.at, v: metricOf(p, m) })).filter((p) => p.v > 0);
  const T = TREND[trend.kind];
  return (
    <div className="space-y-3">
      {flags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="flex items-center gap-1 font-semibold text-warn"><AlertTriangle className="size-3.5" aria-hidden="true" />{t("Auffällig")}:</span>
          {flags.map((f) => (
            <button key={f.id} type="button" onClick={() => setSel(f.id)} className={cn("rounded-full border px-2.5 py-1", TREND[f.trend.kind].cls, f.id === id && "ring-2 ring-ring")}>
              {gName(gById(f.id))} · {t(TREND[f.trend.kind].label)}
            </button>
          ))}
        </div>
      )}
      <select value={id} onChange={(e) => setSel(e.target.value)} aria-label={t("Übung wählen")} className="h-10 w-full rounded-lg border border-line bg-sunken px-2 text-sm">
        {list.map((o) => <option key={o.id} value={o.id}>{gName(gById(o.id))} ({o.n}×)</option>)}
      </select>
      <div className="flex flex-wrap items-start gap-2">
        <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold", T.cls)}><T.icon className="size-3.5" aria-hidden="true" />{t(T.label)}{trend.pct != null && pts.length >= 3 ? ` · ${trend.pct > 0 ? "+" : ""}${fmt(trend.pct)} %` : ""}</span>
        <p className="min-w-0 flex-1 text-sm">{trend.text}</p>
      </div>
      {trend.advice && <p className="rounded-xl border border-[var(--mv-warn)]/50 bg-[var(--mv-warn)]/10 px-3 py-2 text-sm">{trend.advice}</p>}
      {isKg && (
        <Segmented label={t("Kennzahl")} hideLabel value={metric} onChange={setMetric}
          options={[{ value: "e1rm", label: t("Max. geschätzt") }, { value: "kg", label: t("Top-Gewicht") }, { value: "volume", label: t("Volumen") }]} />
      )}
      {series.length >= 2 ? <LineSvg pts={series} unit={m === "reps" ? unit : "kg"} /> : <p className="text-sm text-foreground/75">{m === "e1rm" ? t("Für die geschätzte Maximalkraft zählen nur Sätze mit höchstens 10 Wiederholungen. Ab zwei solchen Workouts erscheint die Kurve.") : t("Ab zwei Workouts mit dieser Übung erscheint hier deine Kurve.")}</p>}
      <dl className="grid grid-cols-2 gap-2 text-sm">
        {isKg && prs.e1rm && <Pr label={t("Max. geschätzt")} v={`${fmt(prs.e1rm.v)} kg`} at={prs.e1rm.at} />}
        {isKg && prs.heaviest && <Pr label={t("Schwerster Satz")} v={`${fmt(prs.heaviest.kg, 2)} kg × ${prs.heaviest.reps}`} at={prs.heaviest.at} />}
        {prs.reps && <Pr label={t("Meiste {u}", { u: unit })} v={`${prs.reps.reps}${prs.reps.kg ? ` · ${fmt(prs.reps.kg, 2)} kg` : ""}`} at={prs.reps.at} />}
        {isKg && prs.volume && <Pr label={t("Bestes Volumen")} v={`${fmt(prs.volume.v, 0)} kg`} at={prs.volume.at} />}
      </dl>
      <div>
        <p className="mb-1 text-xs font-semibold text-foreground/75">{t("Letzte Workouts")}</p>
        <ul className="divide-y divide-line rounded-xl border border-line text-sm">
          {[...pts].reverse().slice(0, 6).map((p) => (
            <li key={p.at} className="flex items-center justify-between gap-2 px-3 py-2">
              <span className="w-14 shrink-0 text-xs text-foreground/70">{day(p.at)}</span>
              <span className="min-w-0 flex-1 truncate font-medium tabular-nums">{p.best?.kg ? `${fmt(p.best.kg, 2)} kg × ` : ""}{p.best?.reps} {p.best?.kg ? "" : unit}{p.avgRir != null ? <span className="font-normal text-foreground/65"> · RIR {fmt(p.avgRir)}</span> : null}</span>
              <span className="shrink-0 text-xs tabular-nums text-foreground/70">{t("{n} Sätze", { n: p.sets })}{p.volume ? ` · ${fmt(p.volume, 0)} kg` : ""}</span>
            </li>
          ))}
        </ul>
      </div>
      {isKg && <p className="text-[11px] text-foreground/65">{t("Max. geschätzt = rechnerisches 1-Wiederholungs-Maximum (Epley) aus Sätzen mit höchstens 10 Wdh. Bei Kurzhanteln je Hand.")}</p>}
    </div>
  );
}

function Pr({ label, v, at }: { label: string; v: string; at: string }) {
  return (
    <div className="rounded-xl border border-line bg-sunken px-3 py-2">
      <dt className="text-[11px] text-foreground/70">{label}</dt>
      <dd className="font-semibold tabular-nums">{v} <span className="text-[11px] font-normal text-foreground/60">{day(at)}</span></dd>
    </div>
  );
}

function LineSvg({ pts, unit }: { pts: { at: string; v: number }[]; unit: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 320, H = 150, P = 28;
  const min = Math.min(...pts.map((p) => p.v)), max = Math.max(...pts.map((p) => p.v));
  const lo = Math.floor(min * 0.95), hi = Math.ceil(max * 1.05) || 1;
  const x = (k: number) => P + (k * (W - P * 1.5)) / Math.max(1, pts.length - 1);
  const y = (v: number) => H - P - ((v - lo) / Math.max(1, hi - lo)) * (H - P * 1.6);
  const line = pts.map((p, k) => `${k ? "L" : "M"}${x(k).toFixed(1)} ${y(p.v).toFixed(1)}`).join(" ");
  const bestK = pts.reduce((b, p, k) => (p.v > pts[b].v ? k : b), 0);
  const h = hover ?? pts.length - 1;
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full touch-none" role="img" aria-label={t("Verlauf von {a} auf {b} {u}", { a: fmt(pts[0].v), b: fmt(pts[pts.length - 1].v), u: unit })}>
        <defs><linearGradient id="mv-an-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--primary)" stopOpacity="0.3" /><stop offset="1" stopColor="var(--primary)" stopOpacity="0" /></linearGradient></defs>
        {[lo, (lo + hi) / 2, hi].map((v) => <g key={v}><line x1={P} x2={W - 6} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity="0.1" /><text x={P - 4} y={y(v) + 3} fontSize="8" textAnchor="end" fill="currentColor" fillOpacity="0.6">{Math.round(v)}</text></g>)}
        <path d={`${line} L${x(pts.length - 1)} ${H - P} L${x(0)} ${H - P} Z`} fill="url(#mv-an-area)" />
        <path d={line} fill="none" stroke="var(--primary)" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
        {pts.map((p, k) => (
          <g key={p.at + k} onPointerEnter={() => setHover(k)} onClick={() => setHover(k)} style={{ cursor: "pointer" }}>
            <circle cx={x(k)} cy={y(p.v)} r="11" fill="transparent" />
            <circle cx={x(k)} cy={y(p.v)} r={k === h ? 4.5 : k === bestK ? 3.8 : 2.6} fill={k === bestK ? "var(--primary)" : "var(--background)"} stroke="var(--primary)" strokeWidth="1.6" />
          </g>
        ))}
        <text x={P} y={H - 8} fontSize="8" fill="currentColor" fillOpacity="0.6">{day(pts[0].at)}</text>
        <text x={W - 6} y={H - 8} fontSize="8" textAnchor="end" fill="currentColor" fillOpacity="0.6">{day(pts[pts.length - 1].at)}</text>
      </svg>
      <p className="text-center text-sm tabular-nums" aria-live="polite"><span className="font-semibold">{fmt(pts[h].v)} {unit}</span> · {day(pts[h].at)}{h === bestK ? ` · ${t("Bestwert")}` : ""}</p>
    </div>
  );
}

function MuscleView({ sessions }: { sessions: GymSession[] }) {
  const ws = useMemo(() => weeks(sessions, 4), [sessions]);
  const cur = ws[ws.length - 1];
  const rows = ANALYSIS_MUSCLES.map((m) => ({ m, avg: ws.reduce((a, w) => a + w.muscles[m], 0) / ws.length, now: cur.muscles[m] }));
  const MAX = 26;
  const week = useMemo(() => weeklyHeat(sessions), [sessions]);
  return (
    <div className="space-y-3">
      <section className="space-y-2 rounded-2xl border border-line bg-sunken/40 p-3" aria-labelledby="mv-week-muscles">
        <h3 id="mv-week-muscles" className="text-sm font-semibold">{t("Was habe ich trainiert?")}</h3>
        {week.sessions ? (
          <>
            <p className="text-xs text-foreground/75">{t("Letzte 7 Tage: Je kräftiger die Farbe, desto mehr Sätze für diese Muskelgruppe.")}</p>
            <Suspense fallback={<p className="text-xs text-foreground/70">{t("3D wird geladen …")}</p>}>
              <MuscleMap3D primary={[]} heat={week.heat} size={280} label={t("Trainierte Muskeln der letzten 7 Tage")} />
            </Suspense>
          </>
        ) : <p className="text-xs text-foreground/75">{t("In den letzten 7 Tagen ist noch kein Training gespeichert.")}</p>}
      </section>
      <p className="text-sm text-foreground/80">{t("Harte Sätze je Muskel und Woche – Durchschnitt der letzten 4 Wochen. Zielbereich für Muskelaufbau: 10–20.")}</p>
      <ul className="space-y-2">
        {rows.map((r) => {
          const z = volumeZone(r.avg);
          return (
            <li key={r.m} className="grid grid-cols-[96px_minmax(0,1fr)_74px] items-center gap-2 text-xs">
              <span className="truncate text-foreground/85">{muLabel(r.m)}</span>
              <span className="relative h-3 overflow-hidden rounded-full bg-track" aria-hidden="true">
                <span className="absolute inset-y-0 rounded-full bg-primary/15" style={{ left: `${(10 / MAX) * 100}%`, width: `${(10 / MAX) * 100}%` }} />
                <span className={cn("absolute inset-y-0.5 left-0.5 rounded-full", z === "ziel" ? "bg-primary" : z === "hoch" ? "bg-[var(--mv-warn)]" : "bg-foreground/40")} style={{ width: `calc(${Math.min(100, (r.avg / MAX) * 100)}% - 2px)` }} />
              </span>
              <span className="text-right tabular-nums">{fmt(r.avg)} <span className="text-foreground/60">({t("diese Wo.")} {fmt(r.now)})</span></span>
            </li>
          );
        })}
      </ul>
      <p className="text-[11px] text-foreground/65">{t("Hauptmuskel zählt einen Satz, mitarbeitende Muskeln einen halben. Unter 10: mehr Reiz möglich. Über 20: Erholung im Blick behalten – mehr bringt dann kaum noch mehr (Schoenfeld 2017).")}</p>
    </div>
  );
}

function WeekView({ sessions }: { sessions: GymSession[] }) {
  const ws = useMemo(() => weeks(sessions, 8), [sessions]);
  const maxV = Math.max(1, ...ws.map((w) => w.volume)), maxS = Math.max(1, ...ws.map((w) => w.sets));
  const [k, setK] = useState(ws.length - 1);
  const w = ws[k], prev = ws[k - 1];
  const delta = prev && prev.sets ? Math.round(((w.sets - prev.sets) / prev.sets) * 100) : null;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-6 items-end gap-1.5 sm:grid-cols-8" style={{ height: 120 }}>
        {ws.map((x, j) => (
          <button key={x.start.toISOString()} type="button" onClick={() => setK(j)} aria-pressed={j === k} aria-label={t("Woche ab {d}: {n} Sätze", { d: day(x.start), n: x.sets })}
            className={cn("h-full flex-col items-center justify-end gap-1 rounded-md focus-visible:outline-2 focus-visible:outline-ring", j < ws.length - 6 ? "hidden sm:flex" : "flex")}>
            <span className={cn("w-full rounded-t-md transition-[height]", j === k ? "bg-primary" : "bg-primary/35")} style={{ height: `${Math.max(3, (x.sets / maxS) * 100)}%` }} />
          </button>
        ))}
      </div>
      <div className="grid grid-cols-6 gap-1.5 text-center text-[11px] text-foreground/65 sm:grid-cols-8" aria-hidden="true">{ws.map((x, j) => <span key={x.start.toISOString()} className={cn(j < ws.length - 6 && "hidden sm:block")}>{day(x.start)}</span>)}</div>
      <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        <div className="rounded-xl border border-line bg-sunken px-3 py-2"><dt className="text-[11px] text-foreground/70">{t("Workouts")}</dt><dd className="text-lg font-semibold tabular-nums">{w.sessions}</dd></div>
        <div className="rounded-xl border border-line bg-sunken px-3 py-2"><dt className="text-[11px] text-foreground/70">{t("Arbeitssätze")}</dt><dd className="text-lg font-semibold tabular-nums">{w.sets}{delta != null ? <span className={cn("ml-1 text-xs font-normal", delta > 30 ? "text-warn" : "text-foreground/65")}>{delta > 0 ? "+" : ""}{delta} %</span> : null}</dd></div>
        <div className="rounded-xl border border-line bg-sunken px-3 py-2"><dt className="text-[11px] text-foreground/70">{t("Volumen")}</dt><dd className="text-lg font-semibold tabular-nums">{fmt(w.volume / 1000)} t<span className="ml-1 text-[10px] font-normal text-foreground/60">{maxV ? `${Math.round((w.volume / maxV) * 100)} %` : ""}</span></dd></div>
        <div className="rounded-xl border border-line bg-sunken px-3 py-2"><dt className="text-[11px] text-foreground/70">{t("Anstrengung Ø")}</dt><dd className="text-lg font-semibold tabular-nums">{w.rpe != null ? `${fmt(w.rpe)}/10` : "–"}</dd></div>
      </dl>
      {delta != null && delta > 30 && <p className="text-xs text-warn">{t("Deutlich mehr Sätze als in der Vorwoche – steigere lieber schrittweise und achte auf Erholung.")}</p>}
      <p className="text-[11px] text-foreground/65">{t("Balken = Arbeitssätze je Kalenderwoche (Mo–So). Tippe auf eine Woche für Details. Volumen = Gewicht × Wiederholungen.")}</p>
    </div>
  );
}
