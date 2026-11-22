// Visuelle Führung für jede Studio-Übung: 3D-Bewegung, Muskelkarte und Schritt-Grafik.
import { HScroll } from "@/components/hscroll";
import type React from "react";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Wind, Gauge, Search, Pause, Play } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Eyebrow, Panel, Segmented } from "@/components/movelet-ui";
import { musclesForExercise } from "@/lib/muscle-groups";
import { t, getLang } from "@/i18n";
import { cn } from "@/lib/utils";
import { dedicatedClip, GEQUIP_LABEL, GYM, matOk, MUSCLE_LABEL, PATTERN_LABEL, PATTERN_STEPS, visualClip, type GEquip, type GymEx, type Muscle, type Pattern } from "@/data/gym";
import type { Region } from "@/data/movelet";
import { figLook } from "@/lib/figure";
import { useFigLook } from "@/lib/use-fig-look";

/** 3D-Bewegungsmuster als Ersatz, solange es für eine Übung noch kein Foto gibt (nur für Übungen im Stand). */
const Mannequin3D = lazy(() => import("@/components/mannequin/mannequin-3d").then((m) => ({ default: m.Mannequin3D })));
/** Übungs-3D (Start/Ende) und 3D-Muskelkarte – eigene Pakete, erst beim Öffnen geladen. */
const Exercise3DView = lazy(() => import("@/components/exercise-3d-view"));
const MuscleMap3D = lazy(() => import("@/components/muscle-map-3d"));
const REGION_OF: Record<Muscle, Region> = { brust: "schultern", ruecken: "ruecken", schultern: "schultern", bizeps: "schultern", trizeps: "schultern", quadrizeps: "beine", beinbeuger: "beine", gesaess: "huefte", waden: "sprunggelenke", rumpf: "ruecken", ausdauer: "ganzkoerper" };
/** Übungen am Boden oder kniend zeigt die stehende 3D-Figur nicht sinnvoll – dort bleibt die Muskelkarte. */
const standing = (ex: GymEx) => dedicatedClip(ex) || (!ex.contra.includes("kein_boden") && !ex.contra.includes("nicht_knien") && ex.pattern !== "mobil");
import { prefersReduced } from "@/lib/motion";

/** Fotos je Übung: <id>.webp = Phase A, <id>-b.webp = Phase B (sofern vorhanden). */
const PHOTOS = import.meta.glob("../../assets/gym/*.webp", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const photo = (id: string, b = false) => PHOTOS[`../../assets/gym/${id.toLowerCase()}${b ? "-b" : ""}.webp`];
/** Ohne Foto: Standbilder der 3D-Figur (Start = <id>.webp, Endposition = <id>-b.webp) – klar als 3D-Darstellung gekennzeichnet. */
const RENDERS = import.meta.glob("../../assets/gym3d/*.webp", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
/** Dieselben Standbilder mit der Premium-Figur (ohne Gesicht) – je nach Einstellung „3D-Figur“, sonst klassisch. */
const RENDERS_P = import.meta.glob("../../assets/gym3d-p/*.webp", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const render = (id: string, b = false) => {
  const f = `${id.toLowerCase()}${b ? "-b" : ""}.webp`;
  return (figLook() === "premium" ? RENDERS_P[`../../assets/gym3d-p/${f}`] : undefined) ?? RENDERS[`../../assets/gym3d/${f}`];
};
export const hasPhoto = (ex: GymEx) => !!photo(ex.id);
/** Bild je Phase: echtes Foto, sonst 3D-Standbild. */
const still = (id: string, b = false) => (photo(id) ? photo(id, b) : render(id, b));
/** Kleines Vorschaubild – Foto (Ausgangsposition) bzw. 3D-Standbild der Endposition (zeigt die Bewegung besser). */
export const exThumb = (ex?: GymEx) => (ex ? photo(ex.id) ?? render(ex.id, true) ?? render(ex.id) : undefined);
/** Lädt die Bilder eines Workouts vorab, damit sie im Studio auch bei schlechtem Empfang sofort da sind. */
export function prefetchPhotos(ids: string[]) {
  for (const id of new Set(ids)) for (const b of [false, true]) { const u = still(id, b); if (u) { const im = new Image(); im.decoding = "async"; im.src = u; } }
}

const L = () => (getLang() === "en" ? 1 : 0);
export const gName = (ex?: GymEx) => (ex ? (getLang() === "en" ? ex.en : ex.de) : "");
const muLabel = (m: Muscle) => MUSCLE_LABEL[m][L()];

/** Geometrie der Muskelkarte (Vorder- und Rückansicht), gemeinsam für statische und interaktive Karte. */
type Shape = { m: Muscle; kind: "e" | "r" | "p"; a: Record<string, string | number> };
export const MUSCLE_SHAPES: Shape[] = [
  { m: "schultern", kind: "e", a: { cx: 29, cy: 31, rx: 6, ry: 5 } }, { m: "schultern", kind: "e", a: { cx: 59, cy: 31, rx: 6, ry: 5 } },
  { m: "brust", kind: "r", a: { x: 31, y: 31, width: 12, height: 11, rx: 4 } }, { m: "brust", kind: "r", a: { x: 45, y: 31, width: 12, height: 11, rx: 4 } },
  { m: "bizeps", kind: "r", a: { x: 21, y: 38, width: 6, height: 17, rx: 3 } }, { m: "bizeps", kind: "r", a: { x: 61, y: 38, width: 6, height: 17, rx: 3 } },
  { m: "rumpf", kind: "r", a: { x: 36, y: 45, width: 16, height: 30, rx: 5 } },
  { m: "quadrizeps", kind: "r", a: { x: 31, y: 95, width: 10, height: 30, rx: 5 } }, { m: "quadrizeps", kind: "r", a: { x: 47, y: 95, width: 10, height: 30, rx: 5 } },
  { m: "schultern", kind: "e", a: { cx: 121, cy: 31, rx: 6, ry: 5 } }, { m: "schultern", kind: "e", a: { cx: 151, cy: 31, rx: 6, ry: 5 } },
  { m: "ruecken", kind: "p", a: { d: "M115 30 L157 30 L151 66 L121 66 Z" } },
  { m: "trizeps", kind: "r", a: { x: 113, y: 38, width: 6, height: 17, rx: 3 } }, { m: "trizeps", kind: "r", a: { x: 153, y: 38, width: 6, height: 17, rx: 3 } },
  { m: "gesaess", kind: "e", a: { cx: 129, cy: 86, rx: 7, ry: 8 } }, { m: "gesaess", kind: "e", a: { cx: 143, cy: 86, rx: 7, ry: 8 } },
  { m: "beinbeuger", kind: "r", a: { x: 123, y: 98, width: 10, height: 26, rx: 5 } }, { m: "beinbeuger", kind: "r", a: { x: 139, y: 98, width: 10, height: 26, rx: 5 } },
  { m: "waden", kind: "r", a: { x: 124, y: 128, width: 8, height: 18, rx: 4 } }, { m: "waden", kind: "r", a: { x: 140, y: 128, width: 8, height: 18, rx: 4 } },
];
const BODY = { fill: "currentColor", fillOpacity: 0.06, stroke: "currentColor", strokeOpacity: 0.35, strokeWidth: 1 };
export function BodyOutline() {
  const Sil = ({ x }: { x: number }) => (
    <g transform={`translate(${x} 0)`}>
      <circle cx="40" cy="12" r="9" {...BODY} />
      <path d="M26 24 Q40 20 54 24 L60 30 L64 70 L58 72 L54 40 L54 92 L47 150 L42 150 L41 98 L39 98 L38 150 L33 150 L26 92 L26 40 L22 72 L16 70 L20 30 Z" {...BODY} />
    </g>
  );
  return (<><Sil x={4} /><Sil x={96} />
    <text x="44" y="155" textAnchor="middle" fontSize="7" fill="currentColor" fillOpacity="0.6">{t("vorne")}</text>
    <text x="136" y="155" textAnchor="middle" fontSize="7" fill="currentColor" fillOpacity="0.6">{t("hinten")}</text></>);
}
export const ShapeEl = ({ s, ...rest }: { s: Shape } & React.SVGProps<SVGElement>) =>
  s.kind === "e" ? <ellipse {...(s.a as React.SVGProps<SVGEllipseElement>)} {...(rest as React.SVGProps<SVGEllipseElement>)} />
    : s.kind === "r" ? <rect {...(s.a as React.SVGProps<SVGRectElement>)} {...(rest as React.SVGProps<SVGRectElement>)} />
      : <path {...(s.a as React.SVGProps<SVGPathElement>)} {...(rest as React.SVGProps<SVGPathElement>)} />;

/** Muskelkarte: Vorder- und Rückansicht, Hauptmuskel kräftig, Nebenmuskeln halbtransparent. */
export function MuscleMap({ muscles, className, showLegend }: { muscles: Muscle[]; className?: string; showLegend?: boolean }) {
  const lvl = (m: Muscle) => (muscles[0] === m ? 1 : muscles.includes(m) ? 0.5 : 0);
  const fill = (m: Muscle) => { const v = lvl(m); return v ? { fill: "var(--primary)", fillOpacity: v === 1 ? 0.95 : 0.5 } : { fill: "currentColor", fillOpacity: 0.12 }; };
  const label = muscles.length ? t("Beansprucht: {list}", { list: muscles.filter((m) => m !== "ausdauer").map(muLabel).join(", ") || muLabel("ausdauer") }) : t("Muskelkarte");
  return (
    <figure className={cn("text-foreground", className)}>
      <svg viewBox="0 0 180 156" role="img" aria-label={label} className="h-auto w-full">
        <BodyOutline />
        {MUSCLE_SHAPES.map((sh, k) => <ShapeEl key={k} s={sh} {...fill(sh.m)} />)}
        {lvl("ausdauer") > 0 && <path d="M50 36 c-3-4-9-2-8 3 c1 4 8 8 8 8 s7-4 8-8 c1-5-5-7-8-3z" fill="var(--primary)" />}
      </svg>
      {showLegend && (
        <figcaption className="mt-1 flex flex-wrap gap-1">
          {muscles.map((m, k) => <span key={m} className={cn("rounded-full border px-2 py-0.5 text-[11px]", k === 0 ? "border-primary bg-primary/15" : "border-line")}>{muLabel(m)}</span>)}
        </figcaption>
      )}
    </figure>
  );
}

/** Schritt-Grafik: Ausgangsstellung → Ausführung → Rückweg, plus Tempo und Atmung. */
export function StepGraphic({ ex }: { ex: GymEx }) {
  const steps = PATTERN_STEPS[ex.pattern].map((s) => s[L()]);
  const icons = [Gauge, ArrowUp, ArrowDown];
  const pushPull = ["druck_h", "druck_v", "zug_v", "zug_h", "arm_bi", "arm_tri", "schulter"].includes(ex.pattern);
  return (
    <div className="space-y-2">
      <ol className="grid gap-2 sm:grid-cols-3">
        {steps.map((s, k) => {
          const Icon = icons[k];
          return (
            <li key={k} className="relative rounded-2xl border border-line bg-sunken p-3">
              <span className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-primary"><span className="grid size-6 place-items-center rounded-full bg-primary text-[11px] text-primary-foreground">{k + 1}</span><Icon className="size-3.5" aria-hidden="true" />{[t("Ausgang"), t("Ausführung"), t("Zurück")][k]}</span>
              <p className="text-[13px] leading-snug">{s}</p>
              {k < 2 && <span className="absolute -right-2 top-1/2 hidden size-4 -translate-y-1/2 rotate-45 border-r border-t border-line bg-sunken sm:block" aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
      <p className="flex flex-wrap gap-1.5 text-[11px]">
        {ex.unit === "kg" || ex.unit === "bw" ? <span className="rounded-full border border-line px-2 py-0.5">{t("Tempo: 2 s ablassen · kurz halten · zügig zurück")}</span> : null}
        <span className="flex items-center gap-1 rounded-full border border-line px-2 py-0.5"><Wind className="size-3" aria-hidden="true" />{pushPull || ex.pattern === "knie" || ex.pattern === "huefte" ? t("Ausatmen bei der Anstrengung") : t("Gleichmäßig atmen")}</span>
        <span className="rounded-full border border-line px-2 py-0.5">{PATTERN_LABEL[ex.pattern][L()]}</span>
        {ex.equip.filter((q) => q !== "koerper").map((q) => <span key={q} className="rounded-full border border-line px-2 py-0.5">{GEQUIP_LABEL[q][L()]}</span>)}
      </p>
    </div>
  );
}

/** Fotorealistische Bewegungsdarstellung: Start- und Endposition blenden weich ineinander über. */
export function ExercisePhoto({ ex, className, compact, motion }: { ex: GymEx; className?: string; compact?: boolean; motion?: boolean }) {
  useFigLook(); // Standbilder wechseln sofort mit der Einstellung „3D-Figur“
  const real = !!photo(ex.id);
  const a = still(ex.id), b = still(ex.id, true);
  const regions = useMemo(() => [...new Set(ex.muscles.map((m) => REGION_OF[m]))], [ex.muscles]);
  const [phase, setPhase] = useState<0 | 1>(0);
  const [playing, setPlaying] = useState(() => !prefersReduced());
  useEffect(() => { setPhase(0); }, [ex.id]);
  useEffect(() => {
    if (!b || !playing) return;
    const id = window.setInterval(() => setPhase((p) => (p ? 0 : 1)), 1900);
    return () => window.clearInterval(id);
  }, [b, playing, ex.id]);
  if (!real && motion && standing(ex)) {
    return (
      <div className={cn("mv-stage dark relative overflow-hidden rounded-3xl border border-line bg-black", className)}>
        <Suspense fallback={<div className="absolute inset-0 grid place-items-center p-4"><MuscleMap muscles={ex.muscles} className="w-full max-w-[200px]" /></div>}>
          <Mannequin3D exerciseId={visualClip(ex)} regions={regions} seated={false} label={t("Bewegungsmuster: {name}", { name: gName(ex) })} className="absolute inset-0" />
        </Suspense>
        <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-0.5 text-[11px] font-semibold text-white/85 backdrop-blur">{t("Bewegungsmuster in 3D")}</span>
      </div>
    );
  }
  if (!a) {
    return (
      <div className={cn("relative grid place-items-center overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-sunken to-glass p-4", className)}>
        <MuscleMap muscles={ex.muscles} className="w-full max-w-[220px]" />
        {!compact && <p className="absolute bottom-2 left-3 right-3 text-center text-[11px] text-foreground/70">{t("Foto folgt – hier die beanspruchten Muskeln.")}</p>}
      </div>
    );
  }
  const labels = [t("Start"), t("Ende")];
  return (
    <figure className={cn("group relative overflow-hidden rounded-3xl border border-line bg-black", className)}>
      <img src={a} alt={t("{name} – Ausgangsposition", { name: gName(ex) })} loading="lazy" decoding="async" draggable={false}
        className={cn("absolute inset-0 size-full object-cover transition-opacity duration-700 ease-in-out", b && phase === 1 ? "opacity-0" : "opacity-100")} />
      {b && <img src={b} alt={t("{name} – Endposition", { name: gName(ex) })} loading="lazy" decoding="async" draggable={false}
        className={cn("absolute inset-0 size-full object-cover transition-opacity duration-700 ease-in-out", phase === 1 ? "opacity-100" : "opacity-0")} />}
      <span className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/70 to-transparent" aria-hidden="true" />
      {b && !compact && (
        <>
          <div className="absolute left-3 top-3 flex gap-1 rounded-full bg-black/55 p-1 backdrop-blur" role="group" aria-label={t("Bewegungsphase")}>
            {labels.map((l, k) => (
              <button key={l} type="button" aria-pressed={phase === k} onClick={() => { setPlaying(false); setPhase(k as 0 | 1); }}
                className={cn("mv-hit rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white/80 transition-colors", phase === k && "bg-primary text-primary-foreground")}>{k + 1} · {l}</button>
            ))}
          </div>
          <button type="button" onClick={() => setPlaying((v) => !v)} aria-label={playing ? t("Ablauf anhalten") : t("Ablauf abspielen")}
            className="mv-hit absolute right-3 top-3 grid size-8 place-items-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/70">
            {playing ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
          </button>
          <span className="absolute bottom-3 left-3 right-3 flex items-center gap-2" aria-hidden="true">
            {labels.map((l, k) => <span key={l} className={cn("h-1 flex-1 overflow-hidden rounded-full bg-white/25")}><span className={cn("block h-full rounded-full bg-primary transition-[width] duration-700", phase === k ? "w-full" : "w-0")} /></span>)}
          </span>
        </>
      )}
      {!b && !compact && <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-0.5 text-[11px] font-semibold text-white/85 backdrop-blur">{t("Schlüsselposition")}</span>}
      {!real && (compact
        ? <span className="absolute right-1 top-1 rounded bg-black/60 px-1 text-[9px] font-bold leading-tight text-white/85" aria-hidden="true">3D</span>
        : <span className="absolute bottom-3 right-3 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-semibold text-white/80 backdrop-blur">{t("3D-Darstellung")}</span>)}
    </figure>
  );
}

type VisualTab = "foto" | "3d" | "muskeln";
/** Umschalter „Foto | 3D | Muskeln“ im Detail – „Foto“ nur, wenn es ein echtes Foto gibt. */
function DetailVisual({ ex }: { ex: GymEx }) {
  const real = hasPhoto(ex);
  const [tab, setTab] = useState<VisualTab>(real ? "foto" : "3d");
  const mus = useMemo(() => musclesForExercise(ex.id), [ex.id]);
  const options: { value: VisualTab; label: string }[] = [
    ...(real ? [{ value: "foto" as const, label: t("Foto") }] : []),
    { value: "3d", label: t("3D") }, { value: "muskeln", label: t("Muskeln") },
  ];
  const wait = <div className="grid aspect-[4/3] w-full place-items-center rounded-3xl border border-line bg-sunken/60 text-xs text-foreground/70">{t("3D wird geladen …")}</div>;
  return (
    <div className="min-w-0 space-y-2">
      <Segmented label={t("Darstellung der Übung")} hideLabel value={tab} onChange={setTab} options={options} />
      {tab === "foto" ? <ExercisePhoto ex={ex} motion className="aspect-[4/3] w-full" />
        : <Suspense fallback={wait}>
          {tab === "3d" ? <Exercise3DView exerciseId={ex.id} />
            : <MuscleMap3D primary={mus.primary} secondary={mus.secondary} size={300} label={t("Muskeln: {name}", { name: gName(ex) })} />}
        </Suspense>}
    </div>
  );
}

/** Detail: Foto-Ablauf + Muskelkarte + Schritte. */
export function ExerciseDetail({ ex, open, onOpenChange }: { ex: GymEx | null; open: boolean; onOpenChange: (v: boolean) => void }) {
  return (
    <Dialog open={open && !!ex} onOpenChange={onOpenChange}>
      <DialogContent className="mv-train max-h-[92vh] max-w-3xl overflow-y-auto">
        {ex && (
          <>
            <DialogHeader><DialogTitle>{gName(ex)}</DialogTitle><DialogDescription>{getLang() === "en" ? ex.cueEn : ex.cueDe}</DialogDescription></DialogHeader>
            <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_200px]">
              <DetailVisual key={ex.id} ex={ex} />
              <MuscleMap muscles={ex.muscles} showLegend />
            </div>
            <StepGraphic ex={ex} />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

const PATTERNS: Pattern[] = ["knie", "huefte", "ausfall", "druck_h", "druck_v", "zug_v", "zug_h", "arm_bi", "arm_tri", "schulter", "wade", "core", "tragen", "kondition", "mobil"];

/** Übungsbibliothek im Trainingsmodus. */
/** Geräte-Filter der Bibliothek – bei über 300 Übungen die schnellste Abkürzung (z. B. „alles mit TRX“). */
type EqFilter = "alle" | "mein" | "frei" | "kh" | "kb" | "trx" | "band" | "rolle" | "matte";
const has = (g: GymEx, ...q: GEquip[]) => g.equip.some((x) => q.includes(x));
const EQ_FILTER: { id: EqFilter; label: string; test: (g: GymEx, mine: GEquip[]) => boolean }[] = [
  { id: "alle", label: "Alle Geräte", test: () => true },
  { id: "mein", label: "In meinem Studio", test: (g, mine) => g.equip.every((x) => x === "koerper" || mine.includes(x)) },
  { id: "frei", label: "Ohne Geräte", test: (g) => g.equip.every((x) => x === "koerper") },
  { id: "kh", label: "Kurzhanteln", test: (g) => has(g, "kurzhantel") },
  { id: "kb", label: "Kettlebell", test: (g) => has(g, "kettlebell") },
  { id: "trx", label: "TRX", test: (g) => has(g, "schlinge") },
  { id: "band", label: "Bänder", test: (g) => has(g, "band", "miniband") },
  { id: "rolle", label: "Faszienrolle", test: (g) => has(g, "rolle") },
  { id: "matte", label: "Bauch auf der Matte", test: (g) => g.pattern === "core" && matOk(g) },
];

export function GymLibrary({ equipment }: { equipment: GEquip[] }) {
  const [q, setQ] = useState("");
  const [pat, setPat] = useState<Pattern | "alle">("alle");
  const [eqf, setEqf] = useState<EqFilter>("alle");
  const [limit, setLimit] = useState(12);
  const [sel, setSel] = useState<GymEx | null>(null);
  const list = useMemo(() => {
    const ef = EQ_FILTER.find((f) => f.id === eqf)!;
    const needle = q.trim().toLowerCase();
    return GYM.filter((g) => (pat === "alle" || g.pattern === pat) && ef.test(g, equipment) && (!needle || `${g.de} ${g.en}`.toLowerCase().includes(needle)));
  }, [q, pat, eqf, equipment]);
  return (
    <Panel className="space-y-4 p-5" aria-label={t("Übungsbibliothek")}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><Eyebrow>{t("Übungsbibliothek")}</Eyebrow><p className="text-sm text-foreground/80">{t("{n} Studio-Übungen – mit Ablauf, Muskelkarte und Schritt-Anleitung.", { n: GYM.length })}</p></div>
        <label className="relative w-full max-w-xs">
          <span className="sr-only">{t("Übung suchen")}</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground/50" aria-hidden="true" />
          <input type="search" enterKeyHint="search" value={q} onChange={(e) => { setQ(e.target.value); setLimit(12); }} placeholder={t("Übung suchen …")} className="h-11 w-full rounded-xl border border-line bg-sunken pl-9 pr-3 text-sm" />
        </label>
      </div>
      <HScroll className="-mx-1 gap-1.5 px-1 pb-1" role="group" label={t("Bewegungsmuster")}>
        {(["alle", ...PATTERNS] as const).map((p) => (
          <button key={p} type="button" aria-pressed={pat === p} onClick={() => { setPat(p); setLimit(12); }}
            className={cn("mv-press mv-hit flex h-9 shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring", pat === p ? "border-primary bg-primary/15" : "border-line bg-sunken")}>
            {p === "alle" ? t("Alle") : PATTERN_LABEL[p][L()]}
          </button>
        ))}
      </HScroll>
      <HScroll className="-mx-1 -mt-2 gap-1.5 px-1 pb-1" role="group" label={t("Geräte")}>
        {EQ_FILTER.map((f) => (
          <button key={f.id} type="button" aria-pressed={eqf === f.id} onClick={() => { setEqf(f.id); setLimit(12); }}
            className={cn("mv-press mv-hit flex h-9 shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring", eqf === f.id ? "border-primary bg-primary/15" : "border-dashed border-line bg-transparent")}>
            {t(f.label)}
          </button>
        ))}
      </HScroll>
      {(pat !== "alle" || eqf !== "alle" || q) && <p className="-mt-2 text-xs text-foreground/70" aria-live="polite">{t("{n} Treffer", { n: list.length })}</p>}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {list.slice(0, limit).map((g) => {
          const avail = g.equip.every((x) => x === "koerper" || equipment.includes(x));
          return (
            <li key={g.id}>
              <button type="button" onClick={() => setSel(g)} className={cn("mv-press mv-glow-card flex h-full w-full flex-col overflow-hidden rounded-2xl border border-line bg-glass text-left focus-visible:outline-2 focus-visible:outline-ring", !avail && "opacity-60")}>
                <ExercisePhoto ex={g} compact className="aspect-[4/3] w-full rounded-none border-0" />
                <span className="flex min-w-0 items-center gap-2 p-3">
                <MuscleMap muscles={g.muscles} className="w-10 shrink-0" />
                <span className="min-w-0">
                  <span className="block font-medium leading-tight">{gName(g)}</span>
                  <span className="mt-0.5 block text-[11px] text-foreground/70">{PATTERN_LABEL[g.pattern][L()]} · {t("Stufe {n}", { n: g.lvl })}</span>
                  <span className="mt-0.5 block truncate text-[11px] text-foreground/60">{g.equip.map((x) => GEQUIP_LABEL[x][L()]).join(", ")}</span>
                </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {list.length > limit && <Button variant="outline" onClick={() => setLimit((n) => n + 12)}>{t("Mehr anzeigen ({n})", { n: list.length - limit })}</Button>}
      {list.length === 0 && <p className="text-sm text-foreground/75">{t("Keine Übung gefunden.")}</p>}
      <ExerciseDetail ex={sel} open={!!sel} onOpenChange={(v) => { if (!v) setSel(null); }} />
    </Panel>
  );
}
