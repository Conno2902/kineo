// Interaktive Trainings-Bausteine: Scheibenrechner, Fortschrittskurve, Muskel-Explorer, Sprachsteuerung.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Mic, MicOff, Play, TrendingUp, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Eyebrow, Panel } from "@/components/movelet-ui";
import { t, getLang, locale } from "@/i18n";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { isSpeaking, speak } from "@/lib/coach";
import { wakeWordOn } from "@/lib/duck";
import { GYM, MUSCLE_LABEL, gById, type GymEx, type Muscle } from "@/data/gym";
import { e1rm, weeklySets, type GymSession } from "@/lib/gym-gen";
import { levelLabel, REC_COLOR, useRecovery } from "@/lib/recovery";
import { BodyOutline, ExerciseDetail, ExercisePhoto, gName, MUSCLE_SHAPES, ShapeEl } from "@/components/training/exercise-visual";

const muLabel = (m: Muscle) => MUSCLE_LABEL[m][getLang() === "en" ? 1 : 0];
const fmtKg = (n: number) => n.toLocaleString(locale(), { maximumFractionDigits: 2 });

/* ───────── Scheibenrechner ───────── */
const PLATES: { kg: number; color: string; h: number; w: number }[] = [
  { kg: 25, color: "#d7263d", h: 64, w: 12 }, { kg: 20, color: "#1b6fd8", h: 64, w: 11 }, { kg: 15, color: "#e6b400", h: 58, w: 10 },
  { kg: 10, color: "#1f9d55", h: 50, w: 9 }, { kg: 5, color: "#e8e8e8", h: 40, w: 7 }, { kg: 2.5, color: "#3a3a3a", h: 32, w: 6 }, { kg: 1.25, color: "#9aa0a6", h: 26, w: 5 },
];
export function platesPerSide(total: number, bar = 20) {
  let rest = Math.max(0, (total - bar) / 2);
  const out: number[] = [];
  for (const p of PLATES) while (rest >= p.kg - 1e-6) { out.push(p.kg); rest = Math.round((rest - p.kg) * 100) / 100; }
  return { plates: out, rest };
}
/** Zeigt die Scheiben je Seite für eine Langhantel (20 kg Stange). Für Kurzhanteln: Gewicht je Hand. */
export function PlateCalc({ kg, ex }: { kg: number | null; ex: GymEx }) {
  if (!kg || ex.unit !== "kg") return null;
  const barbell = ex.equip.includes("langhantel") && !["G-28", "G-82"].includes(ex.id);
  if (!barbell) {
    if (!ex.equip.includes("kurzhantel") && !ex.equip.includes("kettlebell")) return null;
    return <p className="rounded-xl border border-line bg-sunken px-3 py-2 text-xs">{t("Je Hand: {kg} kg", { kg: fmtKg(kg) })}</p>;
  }
  if (kg < 20) return <p className="rounded-xl border border-line bg-sunken px-3 py-2 text-xs">{t("Leichter als die Langhantel-Stange (20 kg) – SZ-Stange oder leichtere Stange nutzen.")}</p>;
  const { plates, rest } = platesPerSide(kg);
  let x = 204;
  const side = plates.map((p) => { const spec = PLATES.find((q) => q.kg === p)!; const el = { ...spec, x }; x += spec.w + 1.5; return el; });
  return (
    <figure className="rounded-2xl border border-line bg-sunken p-3" aria-label={t("Scheibenrechner")}>
      <figcaption className="mb-1 flex flex-wrap items-baseline justify-between gap-2 text-xs">
        <span className="font-semibold">{t("Scheiben pro Seite")}</span>
        <span className="tabular-nums text-foreground/80">{plates.length ? plates.map(fmtKg).join(" + ") : t("keine – nur Stange")} {rest > 0 ? `(+${fmtKg(rest)})` : ""}</span>
      </figcaption>
      <svg viewBox="0 0 300 72" className="h-auto w-full" role="img" aria-label={t("Pro Seite: {list} kg, Stange 20 kg", { list: plates.map(fmtKg).join(", ") || "0" })}>
        <rect x="14" y="33" width="272" height="6" rx="3" fill="currentColor" fillOpacity="0.45" />
        <rect x="100" y="31" width="100" height="10" rx="3" fill="currentColor" fillOpacity="0.25" />
        <rect x="196" y="27" width="6" height="18" rx="2" fill="currentColor" fillOpacity="0.65" />
        <rect x="98" y="27" width="6" height="18" rx="2" fill="currentColor" fillOpacity="0.65" />
        {side.map((p, k) => (
          <g key={`r${k}`} className="mv-plate" style={{ animationDelay: `${k * 70}ms` }}>
            <rect x={p.x} y={36 - p.h / 2} width={p.w} height={p.h} rx="2" fill={p.color} stroke="black" strokeOpacity="0.25" />
          </g>
        ))}
        {side.map((p, k) => (
          <g key={`l${k}`} className="mv-plate" style={{ animationDelay: `${k * 70}ms` }}>
            <rect x={300 - p.x - p.w} y={36 - p.h / 2} width={p.w} height={p.h} rx="2" fill={p.color} stroke="black" strokeOpacity="0.25" />
          </g>
        ))}
      </svg>
    </figure>
  );
}

/* ───────── Fortschrittskurve ───────── */
export function ProgressChart({ sessions }: { sessions: GymSession[] }) {
  const options = useMemo(() => {
    const m = new Map<string, number>();
    sessions.forEach((s) => s.items.forEach((x) => { if (x.sets.some((q) => q.done && !q.warm && q.kg && q.reps)) m.set(x.exId, (m.get(x.exId) ?? 0) + 1); }));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  }, [sessions]);
  const [sel, setSel] = useState<string>("");
  const [hover, setHover] = useState<number | null>(null);
  const id = sel || options[0];
  const pts = useMemo(() => !id ? [] : sessions.flatMap((s) => {
    const it = s.items.find((x) => x.exId === id);
    const best = Math.max(0, ...(it?.sets ?? []).filter((q) => q.done && !q.warm && q.kg && q.reps).map((q) => e1rm(q.kg!, q.reps!)));
    return best > 0 ? [{ at: s.at, v: Math.round(best * 10) / 10 }] : [];
  }), [sessions, id]);
  return (
    <Panel className="space-y-3 p-5" data-tour="tr-chart">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Eyebrow className="flex items-center gap-1.5"><TrendingUp className="size-3.5" aria-hidden="true" />{t("Kraftentwicklung")}</Eyebrow>
        {options.length > 0 && (
          <select value={id} onChange={(e) => { setSel(e.target.value); setHover(null); }} aria-label={t("Übung für die Kurve wählen")} className="h-9 max-w-[220px] rounded-lg border border-line bg-sunken px-2 text-sm">
            {options.map((o) => <option key={o} value={o}>{gName(gById(o))}</option>)}
          </select>
        )}
      </div>
      {pts.length < 2 ? (
        <p className="text-sm text-foreground/80">{options.length ? t("Ab zwei Workouts mit dieser Übung erscheint hier deine Kurve.") : t("Nach deinen ersten Sätzen mit Gewicht siehst du hier, wie deine Kraft wächst.")}</p>
      ) : <Chart pts={pts} hover={hover} setHover={setHover} />}
      <p className="text-[11px] text-foreground/65">{t("Geschätzte Maximalkraft je Workout (aus Gewicht und Wiederholungen).")}</p>
    </Panel>
  );
}
function Chart({ pts, hover, setHover }: { pts: { at: string; v: number }[]; hover: number | null; setHover: (k: number | null) => void }) {
  const W = 320, H = 140, P = 26;
  const min = Math.min(...pts.map((p) => p.v)), max = Math.max(...pts.map((p) => p.v));
  const lo = Math.floor(min * 0.95), hi = Math.ceil(max * 1.05);
  const x = (k: number) => P + (k * (W - P * 2)) / Math.max(1, pts.length - 1);
  const y = (v: number) => H - P - ((v - lo) / Math.max(1, hi - lo)) * (H - P * 2);
  const line = pts.map((p, k) => `${k ? "L" : "M"}${x(k).toFixed(1)} ${y(p.v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(pts.length - 1)} ${H - P} L${x(0)} ${H - P} Z`;
  const bestK = pts.reduce((b, p, k) => (p.v > pts[b].v ? k : b), 0);
  const h = hover ?? pts.length - 1;
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={t("Verlauf von {a} auf {b} kg", { a: pts[0].v, b: pts[pts.length - 1].v })}>
        <defs><linearGradient id="mv-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--primary)" stopOpacity="0.35" /><stop offset="1" stopColor="var(--primary)" stopOpacity="0" /></linearGradient></defs>
        {[lo, (lo + hi) / 2, hi].map((v) => <g key={v}><line x1={P} x2={W - P} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity="0.1" /><text x={P - 4} y={y(v) + 3} fontSize="8" textAnchor="end" fill="currentColor" fillOpacity="0.6">{Math.round(v)}</text></g>)}
        <path d={area} fill="url(#mv-area)" className="mv-chart-area" />
        <path d={line} fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" className="mv-chart-line" pathLength={1} />
        {pts.map((p, k) => (
          <circle key={p.at} cx={x(k)} cy={y(p.v)} r={k === h ? 5.5 : k === bestK ? 4.5 : 3} fill={k === bestK ? "var(--primary)" : "var(--background)"} stroke="var(--primary)" strokeWidth="2"
            onMouseEnter={() => setHover(k)} onClick={() => setHover(k)} style={{ cursor: "pointer", transition: "r 0.2s" }} />
        ))}
        <line x1={x(h)} x2={x(h)} y1={P - 6} y2={H - P} stroke="var(--primary)" strokeOpacity="0.35" strokeDasharray="3 3" />
      </svg>
      <div className="pointer-events-none absolute top-0 rounded-lg border border-line bg-background/95 px-2 py-1 text-xs shadow-lg" style={{ left: `clamp(0px, calc(${(x(h) / W) * 100}% - 50px), calc(100% - 110px))` }}>
        <span className="font-semibold tabular-nums">{pts[h].v} kg</span> · {new Date(pts[h].at).toLocaleDateString(locale(), { day: "numeric", month: "short" })}
        {h === bestK && <Trophy className="ml-1 inline size-3 text-primary" aria-label={t("Bestleistung")} />}
      </div>
      <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label={t("Workout wählen")}>
        {pts.map((p, k) => (
          <button key={p.at} type="button" aria-pressed={k === h} onClick={() => setHover(k)} className={cn("rounded-md border px-1.5 py-0.5 text-[10px] tabular-nums", k === h ? "border-primary bg-primary/15" : "border-line")}>
            {new Date(p.at).toLocaleDateString(locale(), { day: "numeric", month: "numeric" })}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ───────── Muskel-Explorer ───────── */
const ALL_M: Muscle[] = ["brust", "ruecken", "schultern", "bizeps", "trizeps", "rumpf", "quadrizeps", "beinbeuger", "gesaess", "waden"];
export function MuscleExplorer({ sessions, onStartMuscle, renderAction }: { sessions: GymSession[]; onStartMuscle: (m: Muscle) => void;
  /** Aktionen im Detailfenster (z. B. „Zum Workout“) */ renderAction?: (ex: GymEx) => ReactNode }) {
  const ws = useMemo(() => weeklySets(sessions), [sessions]);
  const rec = useRecovery(sessions);
  const tired = (m: Muscle) => rec.muscles[m].level !== "frisch";
  const [sel, setSel] = useState<Muscle>("brust");
  const [detail, setDetail] = useState<GymEx | null>(null);
  const exs = useMemo(() => GYM.filter((g) => g.muscles.includes(sel)).sort((a, b) => Number(b.muscles[0] === sel) - Number(a.muscles[0] === sel)).slice(0, 8), [sel]);
  const heat = (m: Muscle) => Math.min(1, ws[m] / 10);
  return (
    <Panel className="space-y-4 p-5" data-tour="tr-muscles">
      <div>
        <Eyebrow>{t("Muskel-Explorer")}</Eyebrow>
        <p className="text-sm text-foreground/80">{t("Tippe einen Muskel an: passende Übungen, dein Wochenvolumen und ein Fokus-Workout.")}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-[minmax(0,260px)_minmax(0,1fr)]">
        <div>
          <svg viewBox="0 0 180 156" className="h-auto w-full text-foreground" aria-hidden="true">
            <BodyOutline />
            {MUSCLE_SHAPES.map((sh, k) => (
              <ShapeEl key={k} s={sh} onClick={() => setSel(sh.m)} style={{ cursor: "pointer", transition: "fill-opacity 0.3s" }}
                fill={sh.m === sel ? "var(--primary)" : heat(sh.m) > 0 ? "var(--primary)" : "currentColor"}
                fillOpacity={sh.m === sel ? 1 : heat(sh.m) > 0 ? 0.2 + heat(sh.m) * 0.5 : 0.12}
                stroke={tired(sh.m) ? REC_COLOR[rec.muscles[sh.m].level] : sh.m === sel ? "var(--primary)" : "none"} strokeWidth={tired(sh.m) || sh.m === sel ? 1.5 : 0}
                className={sh.m === sel ? "mv-muscle-pulse" : undefined} />
            ))}
          </svg>
          <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-foreground/70">
            <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-primary/30" />{t("wenig")}</span>
            <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-primary/70" />{t("≥ 10 Sätze/Woche")}</span>
            <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm border-[1.5px] border-[var(--mv-rec-mid)]" />{t("fast erholt")}</span>
            <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm border-[1.5px] border-[var(--mv-rec-low)]" />{t("erholt sich")}</span>
          </p>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("Muskel wählen")}>
            {ALL_M.map((m) => (
              <button key={m} type="button" aria-pressed={m === sel} onClick={() => setSel(m)}
                className={cn("rounded-full border px-2.5 py-1 text-xs font-medium", m === sel ? "border-primary bg-primary text-primary-foreground" : "border-line bg-sunken")}>
                {muLabel(m)} <span className="tabular-nums opacity-75">{Math.round(ws[m])}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-sunken px-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{muLabel(sel)}</p>
              <p className="text-xs text-foreground/75">{t("{n} Arbeitssätze in 7 Tagen", { n: Math.round(ws[sel]) })} · {t("Erholung {p} %", { p: rec.muscles[sel].pct })} ({levelLabel(rec.muscles[sel].level)})</p>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-track"><div className="h-full rounded-full bg-primary transition-[width] duration-700" style={{ width: `${heat(sel) * 100}%` }} /></div>
            </div>
            <Button size="sm" className="mv-cta" onClick={() => onStartMuscle(sel)}><span className="mv-shine" aria-hidden="true" /><Play aria-hidden="true" />{t("Fokus-Workout")}</Button>
          </div>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {exs.map((g) => (
              <li key={g.id}>
                <button type="button" onClick={() => setDetail(g)} className="mv-press w-full overflow-hidden rounded-xl border border-line bg-glass text-left focus-visible:outline-2 focus-visible:outline-ring">
                  <ExercisePhoto ex={g} compact className="aspect-[4/3] w-full rounded-none border-0" />
                  <span className="block truncate px-2 py-1.5 text-[11px] font-medium">{gName(g)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <ExerciseDetail ex={detail} open={!!detail} onOpenChange={(v) => { if (!v) setDetail(null); }} renderAction={renderAction} />
    </Panel>
  );
}

/* ───────── Sprachsteuerung ───────── */
type SR = { lang: string; continuous: boolean; interimResults: boolean; start: () => void; stop: () => void; abort: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null };
/** Ende der letzten Ansage (für die Echo-Sperre der Spracherkennung). */
let lastSpoke = 0;
if (typeof window !== "undefined") window.addEventListener("kineo-speech", (e) => { if ((e as CustomEvent<string | null>).detail == null) lastSpoke = Date.now(); });
const getSR = (): (new () => SR) | undefined => {
  const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
export const voiceSupported = () => typeof window !== "undefined" && !!getSR();
export type VoiceCmd = "fertig" | "weiter" | "zurueck" | "pause" | "start" | "skip" | "mehrzeit" | "erklaer" | "status" | "leichter" | "schwerer";
const MAP: [RegExp, VoiceCmd][] = [
  // Reihenfolge = Vorrang: genauere Sätze zuerst („noch 30 Sekunden“ vor „weiter“, „wie viele noch“ vor „fertig“)
  [/\b(noch|mehr|plus|extra)\s+(\d+|\w+)\s*(sek|sekunden|seconds?|s)\b|\bmehr zeit\b|\bmore time\b/i, "mehrzeit"],
  [/\b(erklär|erklaer|erkläre|wie geht|wie funktioniert|explain|how do i)\b/i, "erklaer"],
  [/\b(wie viele noch|wie lange noch|wie viel noch|status|how many left|how long left)\b/i, "status"],
  [/\b(leichter|weniger gewicht|lighter|easier)\b/i, "leichter"], [/\b(schwerer|mehr gewicht|heavier|harder)\b/i, "schwerer"],
  [/\b(fertig|erledigt|geschafft|done|finished|check)\b/i, "fertig"], [/\b(weiter|nächste|naechste|next)\b/i, "weiter"],
  [/\b(zurück|zurueck|vorige|back|previous)\b/i, "zurueck"], [/\b(pause|stopp|stop|halt)\b/i, "pause"], [/\b(start|los|go|begin)\b/i, "start"],
  [/\b(überspringen|ueberspringen|skip)\b/i, "skip"],
];
/** Zahlwörter, falls die Spracherkennung keine Ziffern liefert. */
const WORDS: Record<string, number> = { null: 0, zero: 0, eins: 1, ein: 1, eine: 1, one: 1, zwei: 2, two: 2, drei: 3, three: 3, vier: 4, four: 4, fünf: 5, fuenf: 5, five: 5,
  sechs: 6, six: 6, sieben: 7, seven: 7, acht: 8, eight: 8, neun: 9, nine: 9, zehn: 10, ten: 10, elf: 11, eleven: 11, zwölf: 12, zwoelf: 12, twelve: 12,
  dreizehn: 13, vierzehn: 14, fünfzehn: 15, sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19, zwanzig: 20, fifteen: 15, twenty: 20,
  dreißig: 30, dreissig: 30, vierzig: 40, fünfzig: 50, fuenfzig: 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90, hundert: 100, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
export type VoiceValues = { kg?: number; reps?: number; rir?: number; sec?: number };
/** Liest Gewicht, Wiederholungen und Reserve aus einem Satz wie „80 Kilo, 8 Wiederholungen, 2 drin“ oder „80 mal 8“. */
export function parseVoiceValues(raw: string): VoiceValues | null {
  const s = ` ${raw.toLowerCase().replace(/(\d),(\d)/g, "$1.$2").replace(/\bkomma\b|\bpoint\b/g, ".").replace(/(\d)\s*\.\s*(\d)/g, "$1.$2")} `
    .replace(/\b([a-zäöü]+)\b/g, (w) => (w in WORDS ? String(WORDS[w]) : w));
  const num = "(\\d+(?:\\.\\d+)?)";
  const v: VoiceValues = {};
  const pair = new RegExp(`${num}\\s*(?:kilo|kg)?\\s*(?:mal|x|times)\\s*(\\d+)`).exec(s);
  if (pair) { v.kg = parseFloat(pair[1]); v.reps = parseInt(pair[2], 10); }
  const kg = new RegExp(`${num}\\s*(?:kilo|kg|kilogramm|kilos)\\b`).exec(s); if (kg) v.kg = parseFloat(kg[1]);
  const reps = /(\d+)\s*(?:wiederholung\w*|wdh|reps?|repetitions?)\b/.exec(s); if (reps) v.reps = parseInt(reps[1], 10);
  const rir = /(\d)\s*(?:in reserve|reserve|drin|übrig|uebrig|left|more)\b/.exec(s); if (rir) v.rir = Math.min(4, parseInt(rir[1], 10));
  if (v.kg != null && (v.kg <= 0 || v.kg > 500)) delete v.kg;
  if (v.reps != null && (v.reps <= 0 || v.reps > 200)) delete v.reps;
  const sec = /(\d+)\s*(?:sek\w*|seconds?)\b/.exec(s); if (sec) v.sec = Math.min(180, parseInt(sec[1], 10));
  const min = /(\d+)\s*(?:minute\w*|min)\b/.exec(s); if (min && !sec) v.sec = Math.min(180, parseInt(min[1], 10) * 60);
  return v.kg != null || v.reps != null || v.rir != null || v.sec != null ? v : null;
}
/* ── Musik per Stimme (Spotify, falls verbunden) – unabhängig vom Player ── */
const MUSIC: [RegExp, "leiser" | "lauter" | "pause" | "play" | "next" | "prev"][] = [
  [/\bmusik\s+leiser\b|\bmusic\s+(down|quieter)\b/i, "leiser"], [/\bmusik\s+lauter\b|\bmusic\s+(up|louder)\b/i, "lauter"],
  [/\b(musik\s+(pause|stopp|aus)|pause\s+musik|stop\s+music|pause\s+music)\b/i, "pause"], [/\b(musik\s+(an|weiter|play)|play\s+music|resume\s+music)\b/i, "play"],
  [/\b(nächster|naechster|anderer)\s+(song|titel|track)\b|\bnext\s+(song|track)\b/i, "next"], [/\b(vorheriger|letzter)\s+(song|titel)\b|\bprevious\s+(song|track)\b/i, "prev"],
];
async function musicCmd(txt: string): Promise<boolean> {
  const hit = MUSIC.find(([re]) => re.test(txt)); if (!hit) return false;
  const sp = await import("@/lib/spotify");
  if (!sp.spotifyConnected()) { speak(t("Spotify ist nicht verbunden. Du kannst es unter Stimme und Ansagen verbinden."), { prio: 1 }); return true; }
  try {
    const a = hit[1];
    if (a === "leiser") await sp.spNudgeVolume(-15); else if (a === "lauter") await sp.spNudgeVolume(15);
    else if (a === "pause") await sp.spPause(); else if (a === "play") await sp.spPlay(); else if (a === "next") await sp.spNext(); else await sp.spPrev();
  } catch { toast.error(t("Spotify hat den Befehl nicht angenommen (Premium und aktives Gerät nötig).")); }
  return true;
}
const WAKE = /^\s*(hey\s+)?(kineo|kinneo|kino|kineos|keneo|chineo)\b[\s,]*/i;
/** Hört auf kurze Sprachbefehle, solange aktiv. */
export function useVoiceCommands(on: boolean, onCmd: (c: VoiceCmd | null, heard: string, values?: VoiceValues | null) => void, onError: (e: string) => void) {
  const cb = useRef(onCmd); cb.current = onCmd;
  const err = useRef(onError); err.current = onError;
  const [listening, setListening] = useState(false);
  useEffect(() => {
    const Ctor = getSR();
    if (!on || !Ctor) return;
    let alive = true;
    const rec = new Ctor();
    rec.lang = getLang() === "en" ? "en-GB" : "de-DE"; rec.continuous = true; rec.interimResults = false;
    try { (rec as unknown as { maxAlternatives: number }).maxAlternatives = 3; } catch { /* egal */ }
    rec.onresult = (e) => {
      for (let k = e.resultIndex; k < e.results.length; k++) {
        const r = e.results[k]; if (!r.isFinal) continue;
        // Die eigene Ansage nicht als Befehl verstehen (Lautsprecher → Mikrofon)
        if (isSpeaking() || Date.now() - lastSpoke < 700) continue;
        // Mehrere Erkennungs-Varianten prüfen: die erste, die einen Befehl ergibt, gewinnt
        const alts: string[] = [];
        for (let a = 0; a < (r.length ?? 1); a++) { const tx = r[a]?.transcript?.trim(); if (tx) alts.push(tx); }
        let done = false;
        for (const raw of alts) {
          let txt = raw;
          if (wakeWordOn()) { if (!WAKE.test(txt)) continue; txt = txt.replace(WAKE, ""); }
          if (MUSIC.some(([re]) => re.test(txt))) { void musicCmd(txt); done = true; break; }
          const hit = MAP.find(([re]) => re.test(txt));
          const vals = parseVoiceValues(txt);
          if (hit || vals) { cb.current(hit ? hit[1] : null, txt, vals); done = true; break; }
        }
        void done;
      }
    };
    rec.onerror = (e) => { if (e.error === "not-allowed" || e.error === "service-not-allowed") { alive = false; err.current(e.error); } };
    rec.onend = () => { setListening(false); if (alive) { try { rec.start(); setListening(true); } catch { /* läuft bereits */ } } };
    try { rec.start(); setListening(true); } catch { /* bereits aktiv */ }
    return () => { alive = false; rec.onend = null; try { rec.abort(); } catch { /* egal */ } setListening(false); };
  }, [on]);
  return listening;
}
export function VoiceButton({ on, setOn, listening }: { on: boolean; setOn: (v: boolean) => void; listening: boolean }) {
  if (!voiceSupported()) return null;
  return (
    <Button variant={on ? "default" : "outline"} onClick={() => setOn(!on)} aria-pressed={on} data-tour="tr-voice"
      title={t("Sprachbefehle: „fertig“, „weiter“, „zurück“, „Pause“, „Start“, „überspringen“, „noch 30 Sekunden“, „erklär die Übung“, „wie viele noch“, „leichter“/„schwerer“, „Musik leiser“, „nächster Song“ – oder Werte wie „80 Kilo, 8 Wiederholungen“")}>
      {on ? <Mic aria-hidden="true" className={cn(listening && "mv-mic-live")} /> : <MicOff aria-hidden="true" />}
      <span className="hidden sm:inline">{on ? t("Sprache an") : t("Sprachsteuerung")}</span>
    </Button>
  );
}
