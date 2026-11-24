// Befinden (Welle 11): Radar, 10-Sekunden-Eintrag und die Karten für Heute (Programm-Cockpit) und Fortschritt.
// Eigene Einschätzung 1–5 je Bereich, kein Messwert – das sagen die Texte auch so.
import { useEffect, useId, useRef, useState } from "react";
import { BatteryMedium, Check, Eye, Hand, PersonStanding, Radar as RadarIcon, ScanEye, Sparkles, TrendingUp } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Eyebrow, Panel } from "@/components/movelet-ui";
import { useAppShortcut, useShortcutScope } from "@/components/shortcut-provider";
import { DIMS, DIM_LABEL, DIM_SHORT, delta, isDue, latest, pairFor, previous, saveCheckin, scaleOf, topGain, type CheckIn, type Dim, type Vals } from "@/data/checkin";
import { prefersReduced } from "@/lib/motion";
import { useIsMobile } from "@/hooks/use-mobile";
import { locale, t } from "@/i18n";
import { cn } from "@/lib/utils";

const ICON: Record<Dim, LucideIcon> = { nacken: PersonStanding, ruecken: TrendingUp, haende: Hand, augen: ScanEye, energie: BatteryMedium };
const day = (iso: string) => new Date(iso).toLocaleDateString(locale(), { weekday: "short", day: "numeric", month: "numeric" });
const sign = (x: number) => (x > 0 ? `+${x}` : String(x));

/* ───────── Radar ───────── */

const ease = (x: number) => 1 - Math.pow(1 - x, 3);
/** Werte weich überblenden (z. B. Vorher → Nachher); ohne Bewegung sofort */
function useTween(target: Vals, from: Vals | undefined, ms = 1100): Vals {
  const [v, setV] = useState<Vals>(() => from ?? target);
  const tgt = useRef(target), src = useRef(from);
  tgt.current = target; src.current = from;
  const key = DIMS.map((d) => target[d]).join(",") + (from ? `|${DIMS.map((d) => from[d]).join(",")}` : "");
  useEffect(() => {
    const goal = tgt.current, start = src.current ?? goal;
    if (prefersReduced()) { setV(goal); return; }
    let raf = 0; const t0 = performance.now();
    const step = (now: number) => {
      const k = ease(Math.min(1, (now - t0) / ms));
      const out = { ...goal };
      for (const d of DIMS) out[d] = start[d] + (goal[d] - start[d]) * k;
      setV(out);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [key, ms]);
  return v;
}

const FLAT: Vals = { nacken: 1, ruecken: 1, haende: 1, augen: 1, energie: 1 };

export function Radar({ now, before, size = 220, labels = true, sweep = true, morph, className, label, decorative }: {
  now?: Vals; before?: Vals; size?: number; labels?: boolean; sweep?: boolean;
  /** Nur Schmuck (z. B. in einem Knopf, dessen Text alles sagt) – für Screenreader ausgeblendet */
  decorative?: boolean;
  /** Animiert vom Vorher-Wert zum Jetzt-Wert (Programm-Story); sonst wächst die Form aus der Mitte */
  morph?: boolean; className?: string; label: string;
}) {
  const id = useId().replace(/:/g, "");
  const shown = useTween(now ?? FLAT, morph && before ? before : FLAT);
  const pad = labels ? Math.round(size * 0.16) : 6;
  /* seitlich Platz für die Beschriftung, ohne das Radar zu verkleinern */
  const mx = labels ? Math.round(size * 0.2) : 0;
  const c = size / 2, R = c - pad;
  const rad = (v: number) => R * (0.16 + 0.84 * (Math.max(1, Math.min(5, v)) - 1) / 4);
  const pt = (k: number, r: number) => { const a = -Math.PI / 2 + (k * 2 * Math.PI) / DIMS.length; return [c + r * Math.cos(a), c + r * Math.sin(a)] as const; };
  const poly = (vals: Vals) => DIMS.map((d, k) => pt(k, rad(vals[d])).map((x) => x.toFixed(1)).join(",")).join(" ");
  const ring = (lvl: number) => DIMS.map((_, k) => pt(k, rad(lvl)).map((x) => x.toFixed(1)).join(",")).join(" ");
  const desc = [
    now ? `${t("Jetzt")}: ${DIMS.map((d) => `${t(DIM_SHORT[d])} ${now[d]}`).join(", ")}` : t("Noch keine Werte"),
    before ? `${t("Vorher")}: ${DIMS.map((d) => `${t(DIM_SHORT[d])} ${before[d]}`).join(", ")}` : "",
  ].filter(Boolean).join(". ");
  return (
    <svg viewBox={`${-mx} 0 ${size + 2 * mx} ${size}`} width={size + 2 * mx} height={size} className={cn("mv-radar max-w-full overflow-visible", className)}
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-labelledby": `${id}-t ${id}-d` })}>
      {!decorative && <title id={`${id}-t`}>{label}</title>}
      {!decorative && <desc id={`${id}-d`}>{desc}</desc>}
      <defs>
        <radialGradient id={`${id}-fill`} cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.55" />
          <stop offset="100%" stopColor="var(--mv-accent2)" stopOpacity="0.22" />
        </radialGradient>
        <linearGradient id={`${id}-sw`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="var(--primary)" stopOpacity="0" />
          <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.32" />
        </linearGradient>
        <clipPath id={`${id}-clip`}><polygon points={ring(5)} /></clipPath>
      </defs>
      {[1, 2, 3, 4, 5].map((l) => <polygon key={l} points={ring(l)} fill={l === 5 ? "var(--mv-radar-bg, transparent)" : "none"} stroke="currentColor" strokeOpacity={l === 5 ? 0.28 : 0.12} strokeWidth={1} />)}
      {DIMS.map((d, k) => { const [x, y] = pt(k, rad(5)); return <line key={d} x1={c} y1={c} x2={x} y2={y} stroke="currentColor" strokeOpacity={0.14} strokeWidth={1} />; })}
      {sweep && (
        <g clipPath={`url(#${id}-clip)`} aria-hidden="true">
          <g className="mv-radar-sweep" style={{ transformOrigin: `${c}px ${c}px` }}>
            <path d={`M ${c} ${c} L ${c + R} ${c} A ${R} ${R} 0 0 0 ${(c + R * Math.cos(-0.7)).toFixed(1)} ${(c + R * Math.sin(-0.7)).toFixed(1)} Z`} fill={`url(#${id}-sw)`} />
          </g>
        </g>
      )}
      {before && <polygon className="mv-radar-before" points={poly(before)} fill="var(--mv-accent2)" fillOpacity={0.08} stroke="var(--mv-accent2)" strokeWidth={1.6} strokeDasharray="4 4" />}
      {now && (
        <>
          <polygon className="mv-radar-now" points={poly(shown)} fill={`url(#${id}-fill)`} stroke="var(--primary)" strokeWidth={2.2} strokeLinejoin="round" />
          {DIMS.map((d, k) => { const [x, y] = pt(k, rad(shown[d])); return <circle key={d} className="mv-radar-dot" cx={x} cy={y} r={size > 160 ? 4 : 3} fill="var(--primary)" />; })}
        </>
      )}
      {labels && DIMS.map((d, k) => {
        const [x, y] = pt(k, rad(5) + Math.max(10, size * 0.07));
        const anchor = Math.abs(x - c) < 4 ? "middle" : x > c ? "start" : "end";
        return <text key={d} x={x} y={y} dy="0.35em" textAnchor={anchor} fontSize={Math.max(10, Math.round(size * 0.052))} fontWeight={600} fill="currentColor" fillOpacity={0.82}>{t(DIM_SHORT[d])}{now ? ` ${now[d]}` : ""}</text>;
      })}
    </svg>
  );
}

/* ───────── Eintrag: 5 × antippen ───────── */

export type CheckinContext = "week" | "start" | "end";

function ScaleRow({ dim, value, last, onPick, autoFocus }: { dim: Dim; value?: number; last?: number; onPick: (v: number, advance: boolean) => void; autoFocus?: boolean }) {
  const words = scaleOf(dim);
  const lid = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const Icon = ICON[dim];
  useEffect(() => { if (autoFocus) refs.current[(value ?? 3) - 1]?.focus({ preventScroll: true }); }, [autoFocus, value]);
  /* Pfeiltasten wie in einer Optionsgruppe: Wert ändern, Fokus bleibt in der Zeile */
  const scope = useShortcutScope(`ci-${dim}`);
  const move = (dir: 1 | -1) => { const next = Math.max(1, Math.min(5, (value ?? 3) + (value ? dir : 0))); onPick(next, false); refs.current[next - 1]?.focus(); };
  useAppShortcut(["arrowright", "arrowup"], () => move(1), { scope, description: t("Höher") });
  useAppShortcut(["arrowleft", "arrowdown"], () => move(-1), { scope, description: t("Niedriger") });
  return (
    <div className={cn("mv-ci-row rounded-2xl border p-2.5 transition-colors", value ? "border-primary/45 bg-primary/[0.06]" : "border-line bg-sunken/50")}>
      <p id={lid} className="flex items-center gap-2 text-sm font-semibold">
        <span className={cn("grid size-7 place-items-center rounded-lg", value ? "bg-primary text-primary-foreground" : "bg-glass-strong text-foreground/80")} aria-hidden="true">{value ? <Check className="size-4" /> : <Icon className="size-4" />}</span>
        <span className="min-w-0 flex-1">{t(DIM_LABEL[dim])}</span>
        <span className={cn("text-xs font-medium", value ? "text-primary" : "text-foreground/60")} aria-hidden="true">{value ? t(words[value - 1]) : last ? t("letzte Woche: {w}", { w: t(words[last - 1]) }) : ""}</span>
      </p>
      <div role="radiogroup" aria-labelledby={lid} className="mt-2 grid grid-cols-5 gap-1.5" {...scope.bindings}>
        {[1, 2, 3, 4, 5].map((k) => (
          <button key={k} ref={(el) => { refs.current[k - 1] = el; }} type="button" role="radio" aria-checked={value === k} tabIndex={value ? (value === k ? 0 : -1) : k === 3 ? 0 : -1}
            aria-label={`${k} – ${t(words[k - 1])}`} onClick={() => onPick(k, true)}
            className={cn("mv-ci-step mv-press relative h-10 rounded-xl border text-sm font-semibold tabular-nums focus-visible:outline-2 focus-visible:outline-ring",
              value === k ? "mv-ci-on border-primary bg-primary text-primary-foreground" : value && k < value ? "border-primary/40 bg-primary/15" : "border-line bg-background/40 hover:border-primary/50")}>
            {k}
            {last === k && value !== k && <span className="absolute -top-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-[var(--mv-accent2)]" aria-hidden="true" />}
          </button>
        ))}
      </div>
      <p className="mt-1 flex justify-between text-[10px] font-medium text-foreground/60" aria-hidden="true"><span>{t(words[0])}</span><span>{t(words[4])}</span></p>
    </div>
  );
}

/** 10-Sekunden-Ring: füllt sich mit jedem beantworteten Bereich */
function TenRing({ n }: { n: number }) {
  const R = 20, C = 2 * Math.PI * R, seg = C / 5;
  return (
    <span className="relative grid size-14 shrink-0 place-items-center" role="img" aria-label={t("{n} von 5 beantwortet", { n })}>
      <svg viewBox="0 0 48 48" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((k) => (
          <circle key={k} cx="24" cy="24" r={R} fill="none" strokeWidth="5" strokeLinecap="round" className={cn("transition-[stroke] duration-300", k < n ? "mv-ci-seg-on" : "")}
            stroke={k < n ? "var(--primary)" : "var(--mv-track)"} strokeDasharray={`${seg - 4} ${C}`} strokeDashoffset={-k * seg} />
        ))}
      </svg>
      <span className="text-sm font-bold tabular-nums">{n}<span className="text-[10px] font-medium text-foreground/70">/5</span></span>
    </span>
  );
}

export function CheckinSheet({ open, onOpenChange, list, context = "week", progId, progTitle, onSaved }: {
  open: boolean; onOpenChange: (v: boolean) => void; list: CheckIn[]; context?: CheckinContext; progId?: string; progTitle?: string; onSaved?: (c: CheckIn) => void;
}) {
  const [vals, setVals] = useState<Partial<Vals>>({});
  const [saved, setSaved] = useState<CheckIn | null>(null);
  const [focusDim, setFocusDim] = useState<Dim | null>(null);
  useEffect(() => { if (open) { setVals({}); setSaved(null); setFocusDim(null); } }, [open]);
  const last = latest(list);
  const n = DIMS.filter((d) => vals[d] != null).length;
  const pick = (d: Dim, v: number, advance: boolean) => {
    setVals((x) => ({ ...x, [d]: v }));
    /* nach dem Antippen weiter zum nächsten offenen Bereich (mit Pfeiltasten bleibt der Fokus in der Zeile) */
    if (!advance) return;
    const nextOpen = DIMS.find((x, k) => k > DIMS.indexOf(d) && vals[x] == null && x !== d);
    setFocusDim(nextOpen ?? null);
  };
  const save = () => {
    if (n < 5) return;
    const entry = saveCheckin(vals as Vals, { prog: progId });
    setSaved(entry);
    onSaved?.(entry);
  };
  const prev = saved ? previous([...list.filter((c) => c.at !== saved.at), saved], saved) : undefined;
  const gain = saved && prev ? topGain(prev.v, saved.v) : null;
  const title = context === "start" ? t("Dein Ausgangspunkt") : context === "end" ? t("Und wie geht's dir jetzt?") : t("Wie geht's dir diese Woche?");
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="mv-ci mx-auto max-h-[94dvh] max-w-lg overflow-y-auto rounded-t-3xl pr-0 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <SheetHeader className="pr-12">
          <div className="flex items-center gap-3">
            {!saved && <TenRing n={n} />}
            <div className="min-w-0">
              <SheetTitle className="flex items-center gap-2 text-xl">{saved ? <><Sparkles className="size-5 text-primary" aria-hidden="true" />{t("Gespeichert")}</> : title}</SheetTitle>
              <SheetDescription>{saved ? t("Eingetragen am {d}", { d: day(saved.at) }) : progTitle && context === "start" ? t("Kurz festhalten, wie es dir zum Start von „{p}“ geht – so siehst du später, was sich verändert.", { p: progTitle }) : t("Fünf Mal antippen – etwa 10 Sekunden. Deine eigene Einschätzung, kein Messwert.")}</SheetDescription>
            </div>
          </div>
        </SheetHeader>
        {!saved ? (
          <div className="space-y-2 px-4">
            {DIMS.map((d) => <ScaleRow key={d} dim={d} value={vals[d]} last={last?.v[d]} onPick={(v, adv) => pick(d, v, adv)} autoFocus={focusDim === d} />)}
            {last && <p className="flex items-center gap-1.5 text-[11px] text-foreground/65"><span className="size-1.5 rounded-full bg-[var(--mv-accent2)]" aria-hidden="true" />{t("Punkt = dein letzter Eintrag ({d})", { d: day(last.at) })}</p>}
            <div className="sticky bottom-0 -mx-4 flex gap-2 border-t border-line bg-background/95 px-4 pt-3 backdrop-blur">
              <Button variant="ghost" className="h-12 rounded-xl" onClick={() => onOpenChange(false)}>{t("Später")}</Button>
              <Button className={cn("h-12 flex-1 rounded-xl", n === 5 && "mv-cta")} disabled={n < 5} onClick={save}>
                {n === 5 && <span className="mv-shine" aria-hidden="true" />}<Check aria-hidden="true" />{n === 5 ? t("Speichern") : t("Noch {n} offen", { n: 5 - n })}
              </Button>
            </div>
          </div>
        ) : (
          <div className="mv-ci-done space-y-4 px-4 text-center">
            <div className="mx-auto grid w-fit place-items-center text-foreground">
              <Radar now={saved.v} before={prev?.v} morph={!!prev} size={250} label={t("Befindens-Radar")} />
            </div>
            <p className="text-sm" role="status">
              {gain ? t("Seit {d}: {dim} {x} – schön!", { d: day(prev!.at), dim: t(DIM_LABEL[gain.dim]), x: sign(gain.d) })
                : prev ? t("Seit {d} etwa gleich – auch Stabilität ist ein Ergebnis.", { d: day(prev.at) })
                  : t("Dein erster Eintrag. Ab nächster Woche siehst du hier die Veränderung.")}
            </p>
            {prev && <RadarLegend />}
            <Button className="h-12 w-full rounded-xl" onClick={() => onOpenChange(false)}>{t("Fertig")}</Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

export function RadarLegend({ beforeLabel, nowLabel }: { beforeLabel?: string; nowLabel?: string }) {
  return (
    <p className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-foreground/75" aria-hidden="true">
      <span className="flex items-center gap-1.5"><span className="h-0.5 w-5 rounded bg-primary" />{nowLabel ?? t("Jetzt")}</span>
      <span className="flex items-center gap-1.5"><span className="h-0 w-5 border-t-2 border-dashed border-[var(--mv-accent2)]" />{beforeLabel ?? t("Vorher")}</span>
    </p>
  );
}

/* ───────── Karten ───────── */

/** Wochenstreifen je Bereich: die letzten Einträge als Punkte (Höhe = Wert) – die Liste neben dem Radar */
function DimRows({ list, compare, compact }: { list: CheckIn[]; compare?: CheckIn; compact?: boolean }) {
  const cur = latest(list);
  if (!cur) return null;
  const dd = compare ? delta(compare.v, cur.v) : null;
  const recent = list.slice(-8);
  return (
    <ul className={compact ? "space-y-1" : "space-y-1.5"} aria-label={t("Befinden je Bereich")}>
      {DIMS.map((d) => {
        const Icon = ICON[d];
        return (
          <li key={d} className={cn("flex items-center text-sm", compact ? "gap-1.5" : "gap-2.5")}>
            <Icon className="size-4 shrink-0 text-foreground/70" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate">{t(compact ? DIM_SHORT[d] : DIM_LABEL[d])}</span>
            {!compact && (
              <span className="flex h-5 items-end gap-0.5" aria-hidden="true">
                {recent.map((c) => <span key={c.at} className={cn("w-1.5 rounded-sm", c === cur ? "bg-primary" : "bg-primary/35")} style={{ height: `${4 + c.v[d] * 3.2}px` }} />)}
              </span>
            )}
            <span className={cn("text-right font-semibold tabular-nums", compact ? "w-9" : "w-14")}>{cur.v[d]}/5</span>
            <span className={cn("w-8 text-right text-xs font-semibold tabular-nums", dd && dd[d] > 0 ? "text-[var(--mv-rec-ok)]" : dd && dd[d] < 0 ? "text-warn" : "text-foreground/50")}>
              {dd ? (dd[d] ? sign(dd[d]) : "±0") : ""}
              <span className="sr-only">{dd ? t(" seit {d}", { d: day(compare!.at) }) : ""}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Fortschritt › Woche: Befindens-Radar mit Verlauf und Vergleich zum ersten (bzw. Programm-Start-)Eintrag */
export function CheckinPanel({ list, onOpen, program }: { list: CheckIn[]; onOpen: () => void; program?: { start: string; title: string } | null }) {
  /* Am Handy kompakt: kleines Radar ohne Beschriftung neben der Liste (die Liste nennt die Bereiche) */
  const phone = useIsMobile();
  const cur = latest(list);
  const due = isDue(list);
  const pair = program ? pairFor(list, program.start) : null;
  const compare = pair?.before && pair.before !== cur ? pair.before : list.length > 1 ? list[Math.max(0, list.length - 5)] : undefined;
  const cmpLabel = pair?.before && compare === pair.before ? t("Programmstart") : compare ? day(compare.at) : "";
  const gain = cur && compare ? topGain(compare.v, cur.v) : null;
  return (
    <Panel data-tour="fs-befinden" className="mv-ci-panel relative overflow-hidden p-5">
      <span className="pointer-events-none absolute -left-16 -top-16 size-52 rounded-full bg-primary opacity-[0.12] blur-3xl" aria-hidden="true" />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Eyebrow>{t("Dein Befinden")}</Eyebrow>
          <p className="mt-1 text-lg font-semibold tracking-tight">
            {!cur ? t("Wie geht es dir – Woche für Woche?") : gain ? t("{dim}: {x} seit {d}", { dim: t(DIM_LABEL[gain.dim]), x: sign(gain.d), d: cmpLabel }) : compare ? t("Stabil seit {d}", { d: cmpLabel }) : t("Erster Eintrag vom {d}", { d: day(cur.at) })}
          </p>
        </div>
        <Button className={cn("h-11 rounded-xl", due && "mv-cta")} variant={due ? "default" : "outline"} onClick={onOpen} data-tour="ci-open">
          {due && <span className="mv-shine" aria-hidden="true" />}<RadarIcon aria-hidden="true" />{due ? t("Diese Woche eintragen · 10 s") : t("Eintrag ändern")}
        </Button>
      </div>
      {cur ? (
        <div className={cn("mt-3 grid items-center", phone ? "grid-cols-[124px_minmax(0,1fr)] gap-3" : "gap-4 sm:grid-cols-[minmax(0,340px)_minmax(0,1fr)]")}>
          <figure className="mx-auto grid place-items-center text-foreground">
            <Radar now={cur.v} before={compare?.v} size={phone ? 124 : 240} labels={!phone} label={t("Befindens-Radar")} />
            {!phone && <figcaption className="mt-1">{compare && <RadarLegend beforeLabel={cmpLabel} nowLabel={day(cur.at)} />}</figcaption>}
          </figure>
          <div className="min-w-0 space-y-2">
            <DimRows list={list} compare={compare} compact={phone} />
            {phone && compare && <RadarLegend beforeLabel={cmpLabel} nowLabel={day(cur.at)} />}
          </div>
          <p className={cn("text-xs text-foreground/65", phone ? "col-span-2" : "sm:col-start-2")}>{t("Skala 1–5, höher = besser. Deine eigene Einschätzung – kein Messwert; auch Schlaf, Stress und Arbeit wirken mit.")}</p>
        </div>
      ) : (
        <div className={cn("mt-3 grid items-center", phone ? "grid-cols-[96px_minmax(0,1fr)] gap-3" : "gap-4 sm:grid-cols-[260px_minmax(0,1fr)]")}>
          <div className="mx-auto text-foreground/70"><Radar size={phone ? 96 : 180} labels={!phone} label={t("Befindens-Radar – noch leer")} sweep={false} /></div>
          <p className="text-sm text-foreground/85">{t("Einmal pro Woche antippen, wie es Nacken, Rücken, Händen, Augen und deiner Energie geht. Nach ein paar Wochen siehst du hier, was sich verändert – besonders während eines Programms.")}</p>
        </div>
      )}
    </Panel>
  );
}

/** Heute › Programm-Cockpit: kleines Radar + Status + Knopf */
export function CheckinMini({ list, start, onOpen }: { list: CheckIn[]; start: string; onOpen: () => void }) {
  const due = isDue(list);
  const { before, after } = pairFor(list, start);
  const cur = latest(list);
  const gain = before && after ? topGain(before.v, after.v) : null;
  const line = !before ? t("Noch kein Ausgangswert") : gain ? t("{dim} {x} seit Start", { dim: t(DIM_SHORT[gain.dim]), x: sign(gain.d) }) : after ? t("Stabil seit Start") : t("Ausgangswert gespeichert");
  return (
    <button type="button" onClick={onOpen} data-tour="prog-befinden" aria-haspopup="dialog"
      className={cn("mv-press mv-ci-mini group flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left focus-visible:outline-2 focus-visible:outline-ring", due ? "border-primary/60 bg-primary/10" : "border-line bg-sunken/60")}>
      <span className="shrink-0 text-foreground"><Radar now={cur?.v} before={before && cur !== before ? before.v : undefined} size={76} labels={false} sweep={due} decorative label={t("Befindens-Radar")} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground/70">{t("Befinden")}</span>
        <span className="block text-sm font-semibold leading-tight">{line}</span>
        <span className={cn("mt-0.5 flex items-center gap-1 text-xs font-semibold", due ? "text-primary" : "text-foreground/65")}>
          {due ? <><Sparkles className="size-3.5" aria-hidden="true" />{t("Jetzt eintragen · 10 s")}</> : <><Eye className="size-3.5" aria-hidden="true" />{t("Eingetragen · ansehen")}</>}
        </span>
      </span>
    </button>
  );
}
