// Fokus-Player fürs Studio: Vollbild, für das Smartphone in einer Hand gebaut.
// Oben Fortschritt, Mitte Übung und aktueller Satz, unten im Daumenbereich die eine Hauptaktion.
// Satzpause und Intervalle als Vollbild-Timer, Coach-Stimme und Töne abschaltbar, Wischen wechselt die Übung.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type React from "react";
import { toast } from "sonner";
import {
  ArrowLeft, ArrowLeftRight, ArrowRight, Music, WifiOff, EyeOff, Hourglass, Check, ChevronLeft, ChevronRight, Info, List, Mic, MicOff, Minus, Pause, Play, Plus, RotateCcw, SkipForward, Trophy, X, Repeat, Trash2, Clock, Pencil, History, Sparkles,
  HeartPulse, Flame, Wind, Route, Dumbbell, Lightbulb,
  Sun, Ghost, TrendingUp, TrendingDown, Equal, MessageSquarePlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { RingTimer } from "@/components/movelet-ui";
import { Celebration3D } from "@/components/celebration-lazy";
import { preloadCelebration } from "@/lib/celebration-preload";
import { CountdownOverlay } from "@/components/countdown-overlay";
import { ExercisePhoto, MuscleMap, StepGraphic, prefetchPhotos } from "@/components/training/exercise-visual";
import { SpotifyMini } from "@/components/speech-caption";
import { PlateCalc, useVoiceCommands, type VoiceCmd, type VoiceValues } from "@/components/training/gym-extras";
import { useAppShortcut, useShortcutScope } from "@/components/shortcut-provider";
import { speak, speechSupported, stopSpeaking } from "@/lib/coach";
import { getCoachStyle, styleLines } from "@/lib/coach-style";
import { playSignal } from "@/lib/splash-sound";
import { AudioToggles } from "@/components/audio-toggles";
import { safeUrl } from "@/lib/safe-url";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import type { Tag } from "@/data/movelet";
import { gById, GEQUIP_LABEL, sideMode, type GEquip, type GymEx } from "@/data/gym";
import { zoneBpm, zoneSpan, type Zones } from "@/lib/person";
import { getLang, locale } from "@/i18n";
import { autoAdjust, fitReps, perHand, rankAlternatives, roundLoad, stepLoad, loadKind, type Studio } from "@/lib/gym-studio";
import { estItem, lastPerf, suggestKg, type GymSession, type GymSet, type SetsItem, type Workout, type WItem } from "@/lib/gym-gen";
import { useWakeLock } from "@/lib/wake-lock";
import { useTempoClock } from "@/lib/tempo";
import { useSetPacer } from "@/lib/set-pacer";
import { GYM_PHASES, gymRepSecs, gymSideText, gymTempo, gymTempoText } from "@/data/gym-flow";
import { SetPacerView } from "@/components/training/set-pacer";
import { FeedbackSheet } from "@/components/feedback-sheet";
import { setFeedbackContext } from "@/lib/feedback";
import { WakeChip } from "@/components/wake-chip";
import { coachOn, setPref, setSoundOn, gCue, gName, itemDetail, itemDone, itemEx, itemLabel, mmss, say, sound, soundOn, talkLevel, vibrate, type Active } from "@/components/training/training-shared";
import { VoiceSettings } from "@/components/training/voice-settings";
import { useBackClose } from "@/lib/back-close";
import { techTip } from "@/lib/gym-technique";
import { WorkoutTrailer } from "@/components/training/workout-trailer";
import { trailerOn } from "@/lib/trailer-pref";
import { ghostRace, prTarget, setDelta, type GhostRace } from "@/lib/ghost";
import { describeItem, holdCue, intervalLast10, intervalMid, introText, midSetCue, pushCue, restStart, restTip, tenSeconds, pick } from "@/lib/gym-voice";

/** done: der gerade beendete Arbeitssatz (Übung i, Satz si) – in der Pause noch korrigierbar; auto: Folgegewicht stammt vom Coach. */
type Rest = { id?: number; until: number; total: number; then?: number; label: string; coach?: string; done?: { i: number; si: number; auto: boolean } };
type Tm = { k: number; phase: "work" | "rest"; until: number; left?: number };
/** Phase des Players: steuert Farbe, Wort, Symbol und den Übergang („Phasenwelle“). */
export type PlayerPhase = "ready" | "work" | "set" | "rest" | "switch" | "paused" | "done";
/** Einheit fürs Geist-Rennen */
const raceUnit = (r: GhostRace) => (r.unit === "kg" ? "kg" : r.unit === "sek" ? "s" : r.unit === "m" ? "m" : t("Wdh."));
/** Geschätztes Maximum (Epley, bis 15 Wdh. gedeckelt) – für „Neue Bestleistung“ im Satz. */
const e1rm = (kg: number, reps: number) => kg * (1 + Math.min(reps, 15) / 30);
function bestE1(exId: string, sessions: GymSession[]): number {
  let b = 0;
  for (const se of sessions) for (const li of se.items ?? []) if (li.exId === exId) for (const q of li.sets ?? []) if (q.done !== false && !q.warm && q.kg && q.kg > 0 && q.reps) b = Math.max(b, e1rm(q.kg, q.reps));
  return b;
}
type TimedIt = Extract<WItem, { kind: "timed" }>;

/* Laufende Uhren (Satzpause, Intervall, Hyrox-Abschnitt) überleben ein Neuladen der Seite –
   z. B. wenn das Handy die App im Hintergrund beendet hat, während Musik lief. */
const TIMER_KEY = "movelet:gymTimers";
type Saved = { startedAt: number; idx: number; rest: Rest | null; tm: Tm | null; seg: number | null; blockDone: boolean };
const readTimers = (startedAt: number, idx: number): Saved | null => {
  try { const v = JSON.parse(localStorage.getItem(TIMER_KEY) ?? "null") as Saved | null; return v && v.startedAt === startedAt && v.idx === idx ? v : null; } catch { return null; }
};
const writeTimers = (v: Saved) => { try { localStorage.setItem(TIMER_KEY, JSON.stringify(v)); } catch { /* Speicher voll – egal */ } };

/** Holt einen Intervall-Block nach, der weitergelaufen ist, während das Display aus war. */
function catchUp(tm: Tm, it: TimedIt, now: number): { tm: Tm | null; done: boolean } {
  let c = tm;
  for (let guard = 0; c.until <= now && guard < 500; guard++) {
    if (c.phase === "work" && it.restSec > 0 && c.k < it.rounds - 1) c = { k: c.k, phase: "rest", until: c.until + it.restSec * 1000 };
    else if (c.k < it.rounds - 1) c = { k: c.k + 1, phase: "work", until: c.until + it.workSec * 1000 };
    else return { tm: null, done: true };
  }
  return { tm: c, done: false };
}

/** Online-Status – im Studio-Keller ist der Empfang oft weg; das Training läuft trotzdem weiter. */
function useOnline() {
  const [on, setOn] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));
  useEffect(() => {
    const up = () => setOn(true), down = () => setOn(false);
    window.addEventListener("online", up); window.addEventListener("offline", down);
    return () => { window.removeEventListener("online", up); window.removeEventListener("offline", down); };
  }, []);
  return on;
}

/** Sprechbare Zahl für Gewichte („62,5“ statt „62.5“). */
const kgText = (kg: number | null | undefined) => (kg == null ? "" : String(kg).replace(".", ","));

function PlayerKeys({ onMain, onNext, onPrev, onFeedback }: { onMain: () => void; onNext: () => void; onPrev: () => void; onFeedback: () => void }) {
  const scope = useShortcutScope("gymplayer");
  useAppShortcut("f", onFeedback, { scope, description: t("Rückmeldung geben") });
  useAppShortcut("space", onMain, { scope, description: t("Hauptaktion (Satz geschafft / Start / Pause)") });
  useAppShortcut("arrowright", onNext, { scope, description: t("Nächste Übung") });
  useAppShortcut("arrowleft", onPrev, { scope, description: t("Vorige Übung") });
  return null;
}

function EndKeys({ onClose }: { onClose: () => void }) {
  const scope = useShortcutScope("gymend");
  useAppShortcut("escape", onClose, { scope, description: t("Weitertrainieren") });
  return null;
}

/** Große Zahl mit Plus/Minus – für Daumen gemacht. Eine volle Zeile je Wert, damit auch dreistellige Zahlen mit Komma lesbar bleiben. */
function BigStepper({ label, value, step, unit, onChange, ghost, stepFn, min = 0, compact }: { label: string; value: number | null; step: number; unit: string; onChange: (v: number | null) => void; ghost?: number | null; stepFn?: (base: number | null, dir: 1 | -1) => number; min?: number; compact?: boolean }) {
  const [txt, setTxt] = useState(value == null ? "" : String(value).replace(".", ","));
  useEffect(() => { setTxt(value == null ? "" : String(value).replace(".", ",")); }, [value]);
  const base = value ?? ghost ?? 0;
  const bump = (d: number) => { onChange(stepFn ? stepFn(value ?? ghost ?? null, d > 0 ? 1 : -1) : Math.max(min, Math.round((base + d) * 100) / 100)); vibrate(10); };
  /* Kompakt: Beschriftung oben, darunter − Wert + – zwei davon passen nebeneinander (Gewicht | Wiederholungen) */
  if (compact) return (
    <div className="mv-stepper min-w-0 rounded-2xl border border-line bg-sunken/70 p-1.5" role="group" aria-label={label}>
      <p className="truncate px-1 text-[11px] font-semibold uppercase leading-tight tracking-[0.08em] text-foreground/70">{label} <span className="font-normal normal-case tracking-normal text-foreground/55">{unit}</span></p>
      <div className="mt-1 flex items-center gap-1">
        <button type="button" onClick={() => bump(-step)} aria-label={t("{l} verringern", { l: label })}
          className="mv-press grid size-11 shrink-0 place-items-center rounded-xl border border-line bg-background/60 active:bg-primary/20 focus-visible:outline-2 focus-visible:outline-ring"><Minus className="size-5" aria-hidden="true" /></button>
        <label className="min-w-0 flex-1">
          <span className="sr-only">{label}</span>
          <input inputMode="decimal" data-noswipe value={txt} placeholder={ghost != null ? String(ghost).replace(".", ",") : "–"}
            onChange={(e) => { setTxt(e.target.value); const n = parseFloat(e.target.value.replace(",", ".")); onChange(Number.isFinite(n) ? n : null); }}
            className="mv-stepper-val h-11 w-full min-w-0 rounded-xl bg-transparent text-center font-semibold tabular-nums outline-none placeholder:text-foreground/35 focus-visible:ring-2 focus-visible:ring-ring" />
        </label>
        <button type="button" onClick={() => bump(step)} aria-label={t("{l} erhöhen", { l: label })}
          className="mv-press grid size-11 shrink-0 place-items-center rounded-xl border border-line bg-background/60 active:bg-primary/20 focus-visible:outline-2 focus-visible:outline-ring"><Plus className="size-5" aria-hidden="true" /></button>
      </div>
    </div>
  );
  return (
    <div className="flex items-center gap-2 rounded-2xl border border-line bg-sunken/70 p-1.5" role="group" aria-label={label}>
      <div className="w-[5.25rem] shrink-0 pl-1.5">
        <p className="text-[11px] font-semibold uppercase leading-tight tracking-[0.1em] text-foreground/70">{label}</p>
        <p className="text-[11px] text-foreground/55">{unit}</p>
      </div>
      <button type="button" onClick={() => bump(-step)} aria-label={t("{l} verringern", { l: label })}
        className="mv-press grid size-12 shrink-0 place-items-center rounded-xl border border-line bg-background/60 active:bg-primary/20 focus-visible:outline-2 focus-visible:outline-ring"><Minus className="size-5" aria-hidden="true" /></button>
      <label className="min-w-0 flex-1">
        <span className="sr-only">{label}</span>
        <input inputMode="decimal" data-noswipe value={txt} placeholder={ghost != null ? String(ghost).replace(".", ",") : "–"}
          onChange={(e) => { setTxt(e.target.value); const n = parseFloat(e.target.value.replace(",", ".")); onChange(Number.isFinite(n) ? n : null); }}
          className="h-12 w-full min-w-0 rounded-xl bg-transparent text-center text-3xl font-semibold tabular-nums outline-none placeholder:text-foreground/35 focus-visible:ring-2 focus-visible:ring-ring" />
      </label>
      <button type="button" onClick={() => bump(step)} aria-label={t("{l} erhöhen", { l: label })}
        className="mv-press grid size-12 shrink-0 place-items-center rounded-xl border border-line bg-background/60 active:bg-primary/20 focus-visible:outline-2 focus-visible:outline-ring"><Plus className="size-5" aria-hidden="true" /></button>
    </div>
  );
}

/** Seiten-Anzeige für einseitige Übungen: groß, farbig, auch aus zwei Metern lesbar. */
function SideBadge({ side, className, warn, progress }: { side: 1 | 2; className?: string; warn?: boolean; progress?: number }) {
  return (
    <span className={cn("flex flex-col items-start gap-1", className)}>
      <span key={side} className={cn("mv-count-pop inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold uppercase tracking-[0.14em] shadow-lg", side === 1 ? "bg-primary text-primary-foreground" : "bg-white text-black")} aria-live="polite">
        {side === 1 ? <ArrowLeft className="size-4" aria-hidden="true" /> : null}{side === 1 ? t("Links") : t("Rechts")}{side === 2 ? <ArrowRight className="size-4" aria-hidden="true" /> : null}
      </span>
      {progress != null && <span className="block h-1 w-24 overflow-hidden rounded-full bg-black/45" aria-hidden="true"><span className="block h-full rounded-full bg-white" style={{ width: `${Math.round(Math.min(1, Math.max(0, progress)) * 100)}%` }} /></span>}
      {warn && <span className="mv-sidebadge-pulse rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground" role="status">{t("Gleich Seitenwechsel")}</span>}
    </span>
  );
}

/** Phase als Wort + Symbol + Farbe – nie nur Farbe (Barrierefreiheit). */
function PhaseChip({ phase, label, big, className }: { phase: PlayerPhase; label: string; big?: boolean; className?: string }) {
  const Icon = phase === "work" ? Flame : phase === "rest" ? Wind : phase === "switch" ? Route : phase === "paused" ? Pause : phase === "done" ? Check : phase === "set" ? Dumbbell : Hourglass;
  return <span className={cn("mv-ph-chip", big && "mv-ph-chip-big", className)} data-ph={phase}><Icon aria-hidden="true" />{label}</span>;
}

/** Blockwechsel: die Strecke des Workouts – erledigte Blöcke gefüllt, der nächste leuchtet. */
function BlockRoute({ items, next }: { items: WItem[]; next: number }) {
  const n = items.length;
  const pct = n > 1 ? (next / (n - 1)) * 100 : 100;
  return (
    <div className="mv-route w-full" role="img" aria-label={t("Block {a} von {b}", { a: next + 1, b: n })}>
      <div className="mv-route-track"><span className="mv-route-fill" style={{ width: `${pct}%` }} /></div>
      <ol className="mv-route-dots" aria-hidden="true">
        {items.map((x, k) => <li key={k} data-s={k < next ? "done" : k === next ? "next" : "todo"} style={{ left: `${n > 1 ? (k / (n - 1)) * 100 : 50}%` }}>{k < next ? <Check /> : null}</li>)}
      </ol>
    </div>
  );
}

/** „Als Nächstes“ – mit Bild, damit man es aus dem Augenwinkel erkennt. */
function NextCard({ ex, title, sub, label, strong, slim, className }: { ex?: GymEx; title: string; sub?: string; label: string; strong?: boolean; slim?: boolean; className?: string }) {
  return (
    <div className={cn("mv-next flex items-center rounded-2xl border", slim ? "gap-2.5 p-1.5" : "gap-3 p-2", strong ? "border-[color-mix(in_oklch,var(--ph,var(--primary))_45%,transparent)] bg-[color-mix(in_oklch,var(--ph,var(--primary))_8%,transparent)]" : "border-line bg-sunken/50", className)}>
      {ex ? <ExercisePhoto ex={ex} compact className={cn("aspect-[4/3] shrink-0 rounded-xl", slim ? "w-14" : "w-[4.5rem]")} /> : <span className="grid aspect-[4/3] w-[4.5rem] shrink-0 place-items-center rounded-xl bg-sunken"><ChevronRight className="size-5" aria-hidden="true" /></span>}
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground/65">{label}</p>
        <p className="truncate text-base font-semibold leading-tight">{title}</p>
        {sub && <p className="truncate text-xs text-foreground/75">{sub}</p>}
      </div>
    </div>
  );
}

/** Untere Schublade für Übersicht und Details. */
function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  if (!open) return null;
  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" aria-label={t("Schließen")} onClick={onClose} />
      <div className="mv-sheet-in relative max-h-[78dvh] overflow-y-auto rounded-t-3xl border-t border-line bg-background p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line-strong" aria-hidden="true" />
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">{title}</h2>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label={t("Schließen")}><X aria-hidden="true" /></Button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function FocusPlayer({ active, setActive, sessions, onFinish: finishWorkout, exclusions, experience, equipment, skip, onSkip, onTour, studio, notes, onNote, hr }: {
  hr?: Zones | null; studio: Studio; notes: Record<string, string>; onNote: (exId: string, txt: string) => void;
  onTour?: () => void; active: Active; setActive: (a: Active | null) => void; sessions: GymSession[]; onFinish: (w: Workout) => void; exclusions: Tag[]; experience: 1 | 2 | 3; equipment: GEquip[]; skip?: string[]; onSkip?: (id: string) => void;
}) {
  const { w, idx } = active;
  const it = w.items[idx];
  /* Abschluss: erst kurze Feier, danach die bestehende Auswertung */
  const [cheer, setCheer] = useState<Workout | null>(null);
  const onFinish = useCallback((wk: Workout) => { stopSpeaking(); setCheer(wk); }, []);
  /* Ziel-Puls für Ausdauer-/Intervallteile (aus Profil › Über dich) */
  const zone = zoneBpm(hr, zoneSpan(it, w.goal, (id) => gById(id)?.pattern === "kondition"));
  const [now, setNow] = useState(Date.now());
  const [saved] = useState(() => readTimers(active.startedAt, idx));
  /* Workout-Trailer: nur beim frischen Start (Block 1, noch nichts erledigt), einmal pro Workout */
  const [trailer, setTrailer] = useState(() => {
    if (idx !== 0 || saved || !trailerOn()) return false;
    if (w.items.some((x) => (x.kind === "sets" ? x.sets.some((q) => q.done) : x.kind === "station" ? !!x.done : false))) return false;
    try { return sessionStorage.getItem(`kineo:trailer:${active.startedAt}`) !== "1"; } catch { return true; }
  });
  const endTrailer = useCallback(() => { setTrailer(false); try { sessionStorage.setItem(`kineo:trailer:${active.startedAt}`, "1"); } catch { /* egal */ } }, [active.startedAt]);
  const [rest, setRest] = useState<Rest | null>(saved?.rest ?? null);
  const [tm, setTm] = useState<Tm | null>(saved?.tm ?? null);
  const [getReady, setGetReady] = useState<number | null>(null);
  const [seg, setSeg] = useState<number | null>(saved?.seg ?? null);
  const online = useOnline();
  const [sheet, setSheet] = useState<"list" | "more" | "busy" | "audio" | null>(null);
  const [freeEq, setFreeEq] = useState<GEquip | null>(null);
  /** Zeitblock: welche Station (Intervall) gerade dran ist, solange die Uhr noch nicht läuft – bzw. AMRAP-Position. */
  const [cursor, setCursor] = useState(0);
  const waitRef = useRef<number | null>(null);
  useEffect(() => () => { if (waitRef.current) window.clearTimeout(waitRef.current); }, []);
  const [noteEdit, setNoteEdit] = useState<string | null>(null);
  const [confirmEnd, setConfirmEnd] = useState(false);
  /* Android-Zurück: erst Rückfrage bzw. offenes Blatt schließen, sonst wie „Workout beenden“ (Rückfrage, nie sofort verwerfen) */
  useBackClose(true, () => {
    if (confirmEnd) setConfirmEnd(false);
    else if (sheet) setSheet(null);
    else if (noteEdit != null) setNoteEdit(null);
    else setConfirmEnd(true);
  });
  const [snd, setSnd] = useState(soundOn);
  /** Geschätzte Dauer je Block (Sekunden) – bestimmt die Länge der Fortschrittsbalken oben. */
  const segSec = useMemo(() => w.items.map((x) => Math.max(15, Math.round(estItem(x)))), [w.items]);
  const [coach, setCoach] = useState(coachOn);
  const [mic, setMic] = useState(false);
  const [flash, setFlash] = useState(0);
  const [blockDone, setBlockDone] = useState(saved?.blockDone ?? false);
  /** Einseitige Übung im Satz: linke Seite erledigt, jetzt rechts. */
  const [sideR, setSideR] = useState(false);
  /** Bereits erledigten Satz korrigieren, ohne ihn wieder zu öffnen. */
  const [editSi, setEditSi] = useState<number | null>(null);
  /* Neue Bestleistung im gerade beendeten Satz (geschätztes Maximum über allen bisherigen Einheiten) */
  const [pr, setPr] = useState<{ i: number; si: number; kg: number; reps: number } | null>(null);
  /** Geist überholt: mit diesem Satz mehr als beim letzten Mal (Übung i, Satz si, Plus in %) */
  const [ghostWin, setGhostWin] = useState<{ i: number; si: number; pct: number } | null>(null);
  const setW = useCallback((nw: Workout, nextIdx = idx) => setActive({ ...active, w: nw, idx: nextIdx }), [active, idx, setActive]);
  const go = useCallback((k: number) => {
    setTm(null); setSeg(null); setGetReady(null); setSheet(null); setBlockDone(false); setCursor(0); setSideR(false); setEditSi(null);
    setActive({ ...active, idx: Math.max(0, Math.min(w.items.length - 1, k)) });
  }, [active, setActive, w.items.length]);

  useEffect(() => { const i = window.setInterval(() => setNow(Date.now()), 200); return () => window.clearInterval(i); }, []);
  useEffect(() => { preloadCelebration(); }, []);
  useEffect(() => () => stopSpeaking(), []);
  /* Uhren sichern, damit ein Neuladen mitten in der Pause nichts verliert */
  useEffect(() => { writeTimers({ startedAt: active.startedAt, idx, rest, tm, seg, blockDone }); }, [active.startedAt, idx, rest, tm, seg, blockDone]);
  /* Fotos des ganzen Workouts vorladen – danach geht's auch ohne Empfang */
  useEffect(() => {
    prefetchPhotos(w.items.flatMap((x) => (x.kind === "timed" ? x.exIds : [x.exId])));
  }, [w.items]);
  /* Bildschirm anlassen – sichtbar im Kopf, abschaltbar; nach dem Entsperren wird die Sperre neu angefordert */
  const wake = useWakeLock(true);

  /* Zeitblock: n Stationen je Durchgang; k = laufendes Intervall (oder Cursor vor dem Start). In der Pause zeigt die Bühne schon die nächste Station. */
  const nSt = it.kind === "timed" ? Math.max(1, it.exIds.length) : 1;
  const amrap = it.kind === "timed" && it.rounds === 1 && it.exIds.length > 1;
  /** Mobility-Block mit doppelter ID: Intervall k ist Seite 1 (links) oder 2 (rechts) – sonst 0. */
  const sideOfK = (k: number): 0 | 1 | 2 => {
    if (it.kind !== "timed" || !it.exIds.length) return 0;
    const n = it.exIds.length, j = ((k % n) + n) % n, id = it.exIds[j];
    const a = it.exIds.indexOf(id), b = it.exIds.lastIndexOf(id);
    return a === b ? 0 : j === a ? 1 : 2;
  };
  const sideWord = (k: number) => (sideOfK(k) === 1 ? `, ${t("linke Seite")}` : sideOfK(k) === 2 ? `, ${t("rechte Seite")}` : sideMode(it.kind === "timed" ? it.exIds[k % Math.max(1, it.exIds.length)] : undefined) === "side" ? `, ${t("erst links")}` : "");
  const kNow = it.kind === "timed" ? (amrap ? cursor : tm?.k ?? cursor) : 0;
  const kShow = it.kind === "timed" && !amrap && tm?.phase === "rest" ? kNow + 1 : kNow;
  const ex = it.kind === "timed" ? gById(it.exIds[kShow % nSt]) : gById(it.exId);
  const sets = it.kind === "sets" ? it : null;
  const exSide = sideMode(ex?.id);
  const curSi = sets ? sets.sets.findIndex((s) => !s.done) : -1;
  const cur = sets && curSi >= 0 ? sets.sets[curSi] : null;
  const workNo = (si: number) => (sets ? sets.sets.filter((x, j) => !x.warm && j <= si).length : 0);
  const workTotal = sets ? sets.sets.filter((x) => !x.warm).length : 0;
  const last = sets ? lastPerf(sets.exId, sessions) : null;
  const prevDone = sets && curSi > 0 ? sets.sets[curSi - 1] : null;
  /* Weicht das Gewicht vom Plan ab, rechnet der Coach das Wiederholungsziel um (gleiche Anstrengung). */
  const fit = sets && cur && !cur.warm && ex?.unit === "kg" && sets.suggestKg && cur.kg && Math.abs(cur.kg - sets.suggestKg) > 1e-9
    ? fitReps(sets.suggestKg, cur.kg, sets.lo, sets.hi, sets.rir) : null;
  const repsGhost = cur ? (cur.warm ? cur.reps : fit ?? (prevDone && !prevDone.warm ? prevDone.reps : null) ?? sets!.hi) : null;
  const next = w.items[idx + 1];
  const isLast = idx >= w.items.length - 1;

  /* Ansage beim Wechsel der Übung – wurde sie schon in der Pause angekündigt, nur noch kurz */
  const announced = useRef(-1);
  const preAnnounced = useRef<Set<number>>(new Set());
  const introTimer = useRef<number | null>(null);
  useEffect(() => {
    if (announced.current === idx) return;
    const first = announced.current === -1;
    announced.current = idx;
    const exI = it.kind === "sets" ? gById(it.exId) : undefined;
    const txt = introText(it, idx, w.items.length, {
      first, title: w.title, minutes: Math.round(w.items.reduce((a, x) => a + estItem(x), 0) / 60),
      note: exI ? notes[exI.id] : undefined, known: it.kind === "sets" && !!lastPerf(it.exId, sessions), talk: talkLevel(), pre: preAnnounced.current.has(idx), blocks: w.items.some((x) => x.kind === "timed" && x.exIds.length > 1),
    });
    const sm = it.kind === "sets" ? sideMode(it.exId) : null;
    const sideNote = sm === "side" ? ` ${t("Einseitig: jeden Satz erst links, dann rechts.")}` : sm === "alt" ? ` ${t("Abwechselnd links und rechts.")}` : "";
    const zoneNote = zone ? ` ${t("Ziel-Puls etwa {a} bis {b}.", { a: zone.lo, b: zone.hi })}` : "";
    if (introTimer.current) window.clearTimeout(introTimer.current);
    introTimer.current = window.setTimeout(() => { introTimer.current = null; say(txt + sideNote + zoneNote); }, first ? 400 : 150);
  }, [idx, it, w.items, w.title, notes, sessions, zone]);
  useEffect(() => () => { if (introTimer.current) window.clearTimeout(introTimer.current); }, []);

  /* Satz-Uhr: Nach dem Pausenende („Los“) schätzt der Coach, wann du mitten im Satz bist und wann es hart wird.
     Etwa 3 s pro Wiederholung; Technik-Hinweis zur Mitte, Motivation bei den letzten Wiederholungen. */
  const [setClock, setSetClock] = useState<{ at: number; i: number; si: number } | null>(null);
  const cueDone = useRef<string>("");
  useEffect(() => {
    if (!setClock || !sets || setClock.i !== idx || curSi !== setClock.si || !cur || cur.warm || rest) return;
    const talk = talkLevel(); if (talk === "knapp") return;
    const el = (now - setClock.at) / 1000;
    const key = `${idx}-${curSi}`;
    const lastWork = sets.sets.filter((q, j) => !q.warm && !q.done && j !== curSi).length === 0;
    if (ex?.unit === "sek") {
      const tgt = cur.reps ?? sets.hi;
      if (el >= tgt / 2 && el < tgt / 2 + 1 && cueDone.current !== `${key}-h` && tgt >= 30) { cueDone.current = `${key}-h`; say(holdCue(tgt - el), "ifIdle"); }
      if (el >= tgt - 10 && el < tgt - 9 && cueDone.current !== `${key}-e` && tgt >= 25) { cueDone.current = `${key}-e`; say(holdCue(10), "ifIdle"); }
      return;
    }
    if (ex?.unit !== "kg" && ex?.unit !== "bw") return;
    const reps = cur.reps ?? sets.lo;
    const mid = Math.max(6, reps * 3 * 0.45), push = Math.max(12, reps * 3 * 0.78);
    if (el >= mid && el < mid + 1.5 && !cueDone.current.startsWith(`${key}-m`) && !cueDone.current.startsWith(`${key}-p`)) { cueDone.current = `${key}-m`; say(midSetCue(ex), "ifIdle"); }
    if (el >= push && el < push + 1.5 && !cueDone.current.startsWith(`${key}-p`) && (talk === "viel" || lastWork || sets.rir <= 1)) { cueDone.current = `${key}-p`; say(pushCue(lastWork), "ifIdle"); }
    if (el > push + 30) setSetClock(null);
  }, [now, setClock, sets, idx, curSi, cur, rest, ex]);

  /* Welle 13 – Satz-Takt: Tempo je Übung, zählt im Takt; ab dem ersten Antippen zählst du selbst (dann wird die Zahl übernommen) */
  const tempo = useMemo(() => (ex ? gymTempo(ex) : null), [ex]);
  const pacerTempo = sets && cur && !cur.warm && !rest && tempo?.kind === "reps" && (ex?.unit === "kg" || ex?.unit === "bw") ? tempo : null;
  const pacerAuto = setClock && setClock.i === idx && setClock.si === curSi && !rest ? Math.max(setClock.at, Date.now() - 600000) : null;
  const pacer = useSetPacer(pacerTempo, `${idx}-${curSi}-${sideR ? "r" : "l"}`, pacerAuto, (b) => {
    if (b.kind === "seg" && soundOn()) sound(b.word && /halt|hold|oben|unten/i.test(b.word) ? 660 : 520, 40);
    if (b.kind === "rep" && talkLevel() !== "knapp" && tempo && gymRepSecs(tempo) >= 3) say(String(b.rep), "ifIdle");
  });
  /* Rückmeldung direkt aus dem Training: Kontext (Übung, Satz, Seite, Wiederholung) kommt automatisch mit */
  const [fbOpen, setFbOpen] = useState(false);

  /* Satzpause: Lob → Ausblick/Tipp → „noch zehn Sekunden“ → „Los“. So weiß man ohne Blick aufs Handy, was kommt. */
  const restLeft = rest ? Math.ceil((rest.until - now) / 1000) : 0;
  const lastTick = useRef(0);
  const restSaid = useRef("");
  const askedRir = useRef(false);
  const firstOpen = (x: WItem | undefined) => (x && x.kind === "sets" ? x.sets.findIndex((q) => !q.done) : -1);
  useEffect(() => {
    if (!rest?.id) return;
    const k = String(rest.id);
    const talk = talkLevel();
    const wechsel = rest.then != null && rest.then !== idx;
    const el = rest.total - restLeft;
    if (!restSaid.current.startsWith(`${k}-`)) {
      restSaid.current = `${k}-s`;
      if (rest.total >= 20 && (talk !== "knapp" || wechsel) && !rest.coach) say(restStart(rest.total, wechsel), { mode: "queue", maxSec: rest.total - 12 });
      return;
    }
    if (restSaid.current === `${k}-s` && el >= Math.max(7, rest.total * 0.28) && restLeft > 15) {
      restSaid.current = `${k}-i`;
      if (wechsel && rest.then != null) {
        const target = w.items[rest.then]; const tex = target ? itemEx(target) : undefined;
        // nur so viel, wie bis „noch zehn Sekunden“ sicher zu Ende gesprochen ist
        if (target) { say(`${t("Als Nächstes:")} ${describeItem(target, { note: tex ? notes[tex.id] : undefined, withCue: talk !== "knapp" })}`, { mode: "queue", maxSec: restLeft - (rest.total > 25 ? 12 : 4) }); preAnnounced.current.add(rest.then); }
      } else if (talk !== "knapp" && sets) {
        const d = rest.done ? sets.sets[rest.done.si] : undefined;
        const askRir = !askedRir.current && !!d && !d.warm && d.rir == null;
        if (askRir) askedRir.current = true;
        say(restTip({ ex, done: sets.sets.filter((q) => q.done && !q.warm).length, total: workTotal, lastKg: last?.sets[0]?.kg, lastReps: last?.sets[0]?.reps, askRir, talk }), { mode: "queue", prio: askRir ? 1 : 0, maxSec: restLeft - (rest.total > 25 ? 12 : 4) });
      }
    }
  }, [restLeft, rest, idx, w.items, notes, sets, ex, workTotal, last]);
  useEffect(() => {
    if (!rest) return;
    const wechsel = rest.then != null && rest.then !== idx;
    if (restLeft === 10 && rest.total > 25 && lastTick.current !== 10) {
      lastTick.current = 10;
      const target = wechsel && rest.then != null ? w.items[rest.then] : undefined;
      const nxt = sets?.sets.find((q) => !q.done);
      say(tenSeconds({ wechsel, name: target ? itemLabel(target) : undefined, kg: !wechsel ? nxt?.kg : null }));
    }
    if (restLeft <= 3 && restLeft >= 1 && lastTick.current !== restLeft) { lastTick.current = restLeft; sound(740, 100); vibrate(30); }
    if (restLeft <= 0) {
      lastTick.current = 0; sound(990, 260); vibrate([120, 80, 120]);
      const then = rest.then;
      setRest(null);
      if (then != null && then !== idx) { const si = firstOpen(w.items[then]); if (si >= 0) setSetClock({ at: Date.now() + 1500, i: then, si }); go(then); }
      else { if (rest.label) say(rest.label); const si = firstOpen(it); if (si >= 0) setSetClock({ at: Date.now(), i: idx, si }); }
    }
  }, [restLeft, rest, idx, go, it, sets, w.items]);

  /* Intervall-Timer mit 3-2-1-Start */
  useEffect(() => {
    if (getReady == null) return;
    if (getReady <= 0) {
      setGetReady(null);
      if (it.kind === "timed") { sound(990, 300); vibrate(120); const k0 = amrap ? 0 : Math.min(cursor, it.rounds - 1); const e0 = gById(it.exIds[(amrap ? cursor : k0) % Math.max(1, it.exIds.length)]); const sw = sideWord(amrap ? cursor : k0);
        say(e0 && it.exIds.length > 1 ? `${t("Los: {n}", { n: gName(e0) })}${sw}.${talkLevel() !== "knapp" ? ` ${gCue(e0)}` : ""}` : it.mob && e0 ? `${t("Los: {n}", { n: gName(e0) })}${sw}. ${gCue(e0)}` : sw ? `${t("Los!")} ${t("Erst links.")}` : t("Los!")); setTm({ k: k0, phase: "work", until: Date.now() + it.workSec * 1000 }); }
      else if (it.kind === "station") { sound(990, 300); vibrate(120); say(t("Los!")); setSeg(Date.now()); }
      return;
    }
    sound(740, 120); vibrate(30);
    const id = window.setTimeout(() => setGetReady((n) => (n == null ? null : n - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [getReady, it, cursor, amrap]);
  const tmLeft = tm ? (tm.left ?? Math.ceil((tm.until - now) / 1000)) : 0;
  const timed = it.kind === "timed" ? it : null;
  useEffect(() => {
    if (!tm || tm.left != null || !timed) return;
    const talk = talkLevel();
    const n = Math.max(1, timed.exIds.length);
    const curEx = gById(timed.exIds[tm.k % n]);
    const multi = timed.exIds.length > 1 && timed.rounds > 1;
    /* Einseitige Übung in einem Intervall: zur Hälfte Seitenwechsel – mit Doppelton, Vibration und Ansage */
    const splitSide = sideOfK(tm.k) === 0 && sideMode(curEx?.id) === "side";
    if (tm.phase === "work" && splitSide && timed.workSec >= 16 && tmLeft === Math.ceil(timed.workSec / 2) + 3 && lastTick.current !== -2000 - tm.k) {
      lastTick.current = -2000 - tm.k; vibrate(30); say(t("Gleich Seitenwechsel."), "ifIdle");
    }
    if (tm.phase === "work" && splitSide && tmLeft === Math.ceil(timed.workSec / 2) && lastTick.current !== -1000 - tm.k) {
      lastTick.current = -1000 - tm.k; sound(880, 110); window.setTimeout(() => sound(1175, 160), 160); vibrate([80, 50, 80]);
      say(t("Seitenwechsel! Jetzt rechts."));
    }
    /* Halbzeit im Intervall: knapp = nur bei langen Intervallen „Halbzeit“; normal = Technik-Tipp; viel = Technik + Motivation */
    if (tm.phase === "work" && timed.workSec >= 30 && !timed.mob && !splitSide && tmLeft === Math.floor(timed.workSec / 2) && lastTick.current !== -tmLeft) {
      lastTick.current = -tmLeft;
      if (talk === "knapp") { if (timed.workSec >= 60) say(t("Halbzeit.")); }
      else {
        const tip = curEx && multi ? gCue(curEx) : intervalMid();
        say(talk === "viel" ? `${timed.workSec >= 60 ? `${t("Halbzeit.")} ` : ""}${tip} ${multi ? intervalMid() : ""}`.trim() : tip, "ifIdle");
      }
    }
    if (tm.phase === "work" && timed.workSec >= 25 && !timed.mob && tmLeft === 10 && lastTick.current !== -10) {
      lastTick.current = -10;
      if (talk === "viel") say(intervalLast10(), "ifIdle"); else if (talk === "normal" && timed.workSec >= 40) say(t("Noch zehn."), "ifIdle");
    }
    if (tmLeft <= 3 && tmLeft >= 1 && lastTick.current !== tmLeft) { lastTick.current = tmLeft; sound(740, 90); }
    if (tmLeft > 0) return;
    lastTick.current = 0; vibrate(80); setFlash((f) => f + 1);
    const nextId = timed.exIds[(tm.k + 1) % n];
    const sameSide = timed.mob && timed.exIds.length > 1 && nextId === timed.exIds[tm.k % n];
    const nextExO = gById(nextId);
    const nextEx = timed.exIds.length > 1 ? gName(nextExO) : "";
    const lapDone = multi && (tm.k + 1) % n === 0 && tm.k < timed.rounds - 1;
    const lapsLeft = Math.ceil((timed.rounds - tm.k - 1) / n);
    const lapSay = lapDone ? `${t("Runde geschafft.")} ${lapsLeft === 1 ? t("Noch eine Runde.") : t("Noch {m} Runden.", { m: lapsLeft })} ` : "";
    const nSide = sideWord(tm.k + 1);
    const mobSay = sameSide ? t("Seitenwechsel. Jetzt die rechte Seite.") : timed.mob && nextEx ? `${t("Als Nächstes: {n}", { n: nextEx })}${nSide}. ${gCue(nextExO)}` : "";
    if (tm.phase === "work" && timed.restSec > 0 && tm.k < timed.rounds - 1) {
      sound(620, 220);
      say(mobSay || (nextEx ? `${t("Pause.")} ${lapSay}${t("Als Nächstes: {n}", { n: nextEx })}${nSide}.${talk === "viel" && nextExO ? ` ${gCue(nextExO)}` : ""}` : `${t("Pause.")} ${lapSay}`.trim()));
      setTm({ k: tm.k, phase: "rest", until: Date.now() + timed.restSec * 1000 });
    } else if (tm.k < timed.rounds - 1) {
      sound(990, 220); if (sameSide) { vibrate([80, 50, 80]); window.setTimeout(() => sound(1175, 160), 160); }
      say(mobSay || (nextEx ? `${lapSay}${t("Los: {n}", { n: nextEx })}${nSide}` : t("Los!")));
      setTm({ k: tm.k + 1, phase: "work", until: Date.now() + timed.workSec * 1000 });
    } else {
      sound(990, 420); vibrate([150, 80, 150]); setTm(null); setBlockDone(true);
      say(pick("blockDone", styleLines(getCoachStyle()).blockDone.map((x) => t(x))));
      const gap = timed.mob || timed.phase !== "main" ? 15 : 60;
      if (idx < w.items.length - 1) setRest({ id: Date.now(), until: Date.now() + gap * 1000, total: gap, then: idx + 1, label: "" });
    }
  }, [tmLeft, tm, timed, idx, w.items.length]);

  /* Zurück aus dem Hintergrund (Display aus, Musik-App): Intervalle nachholen, verpasstes Pausenende melden */
  const hiddenAt = useRef<number | null>(null);
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "hidden") { hiddenAt.current = Date.now(); return; }
      const away = hiddenAt.current ? Date.now() - hiddenAt.current : 0; hiddenAt.current = null;
      setNow(Date.now());
      if (away < 1500) return;
      if (rest && rest.until < Date.now() - 1500) toast(t("Deine Pause war vor {s} s zu Ende.", { s: Math.round((Date.now() - rest.until) / 1000) }), { duration: 3500 });
      if (tm && tm.left == null && timed && tm.until < Date.now()) {
        const c = catchUp(tm, timed, Date.now());
        lastTick.current = 0;
        if (c.done) { setTm(null); setBlockDone(true); toast.success(t("Der Intervall-Block ist weitergelaufen und fertig.")); }
        else if (c.tm) { setTm(c.tm); say(c.tm.phase === "work" ? t("Runde {r}: Belastung.", { r: c.tm.k + 1 }) : t("Runde {r}: Pause.", { r: c.tm.k + 1 })); }
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [rest, tm, timed]);

  const elapsed = Math.floor((now - active.startedAt) / 1000);
  /* Atem-Takt in der Pause (10 s: 4 s ein, 6 s aus) – startet mit der Pause, wie der Halo */
  const restAnchor = useRef({ id: "", at: 0 });
  const restId = rest ? `${rest.then ?? -1}|${rest.done?.i ?? -1}|${rest.done?.si ?? -1}` : "";
  if (restAnchor.current.id !== restId) restAnchor.current = { id: restId, at: restId ? Date.now() : 0 };
  const breathWord = (() => {
    if (!rest || restLeft <= 3) return "";
    const el = Math.max(0, (now - restAnchor.current.at) / 1000);
    return el % 10 < 4 ? t("einatmen") : t("ausatmen");
  })();
  /* Uhr in der Satzpause passt sich der Bildschirmhöhe an (kleine Handys: kleiner, damit nichts überlappt) */
  const [vh, setVh] = useState(() => (typeof window === "undefined" ? 800 : window.innerHeight));
  useEffect(() => { const f = () => setVh(window.innerHeight); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  const ringSize = Math.round(Math.max(120, Math.min(190, vh * 0.22)));

  const updSet = (si: number, p: Partial<GymSet>) => {
    if (!sets) return;
    const list = sets.sets.map((s, j) => (j === si ? { ...s, ...p } : s));
    setW({ ...w, items: w.items.map((x, j) => (j === idx ? { ...sets, sets: list } : x)) });
  };
  const completeSet = (over?: VoiceValues) => {
    if (!sets || curSi < 0) return;
    /* Einseitig: erster Druck = linke Seite fertig → Seitenwechsel ansagen, zweiter Druck schließt den Satz ab */
    if (sideMode(sets.exId) === "side" && !sideR && !over) {
      setSideR(true); vibrate([60, 40, 60]); sound(880, 90); window.setTimeout(() => sound(1175, 140), 140);
      say(t("Seitenwechsel. Jetzt rechts – gleiche Wiederholungen."));
      setSetClock({ at: Date.now(), i: idx, si: curSi }); setFlash((f) => f + 1);
      return;
    }
    setSideR(false);
    const s0 = sets.sets[curSi];
    /* Selbst gezählt (Antippen im Takt) und noch nichts eingetragen → gezählte Wiederholungen übernehmen */
    if (!over && pacer.tapped && pacer.done > 0 && s0.reps == null) over = { reps: pacer.done };
    const s = { ...s0, ...(over?.kg != null ? { kg: over.kg } : {}), ...(over?.reps != null ? { reps: over.reps } : {}), ...(over?.rir != null ? { rir: over.rir } : {}) };
    const reps = s.reps ?? repsGhost ?? sets.hi;
    let list = sets.sets.map((x, j) => (j === curSi ? { ...s, reps, done: true } : j > curSi && !x.done && x.kg == null && !x.warm ? { ...x, kg: s.kg } : x));
    /* Coach: nächstes Arbeitsgewicht an die Tagesform anpassen (nur wenn du dort noch nichts eigenes eingetragen hast) */
    let coachNote = "";
    const nj0 = list.findIndex((x, j) => j > curSi && !x.done && !x.warm);
    const done = s.warm ? undefined : { i: idx, si: curSi, auto: nj0 >= 0 && list[nj0].kg === s.kg };
    if (!s.warm && s.kg != null) {
      const nj = nj0;
      const adj = autoAdjust(s.kg, reps, s.rir ?? null, { lo: sets.lo, hi: sets.hi, rir: sets.rir }, ex, studio);
      if (nj >= 0 && adj.dir !== 0 && list[nj].kg === s.kg) {
        list = list.map((x, j) => (j > curSi && !x.done && !x.warm && x.kg === s.kg ? { ...x, kg: adj.kg } : x));
        const diff = kgText(Math.abs(Math.round((adj.kg - s.kg) * 100) / 100));
        coachNote = adj.dir > 0 ? t("Coach: +{d} kg – der Satz ging leichter als geplant.", { d: diff }) : t("Coach: −{d} kg – damit du sauber im Zielbereich bleibst.", { d: diff });
      }
    }
    const nw = { ...w, items: w.items.map((x, j) => (j === idx ? { ...sets, sets: list } : x)) };
    vibrate(40); sound(880, 90); setFlash((f) => f + 1);
    let prNow = false;
    if (!s.warm && s.kg != null && s.kg > 0 && reps > 0 && ex?.unit === "kg") {
      const before = bestE1(sets.exId, sessions);
      const today = sets.sets.reduce((b, q, j) => (j !== curSi && q.done && !q.warm && q.kg && q.reps ? Math.max(b, e1rm(q.kg, q.reps)) : b), 0);
      if (before > 0 && e1rm(s.kg, reps) > Math.max(before, today) + 0.05) { prNow = true; setPr({ i: idx, si: curSi, kg: s.kg, reps }); vibrate([30, 40, 30, 40, 80]); say(t("Neue Bestleistung!")); }
      else setPr(null);
    } else setPr(null);
    /* Geist überholt: erst mit diesem Satz mehr geleistet als beim letzten Mal (eine Bestleistung hat Vorrang) */
    const gBefore = !s.warm && ex && last ? ghostRace(sets.sets, last.sets, ex.unit) : null;
    const gAfter = gBefore && ex && last ? ghostRace(list, last.sets, ex.unit) : null;
    if (gBefore && gAfter && !gBefore.beaten && gAfter.beaten) {
      setGhostWin({ i: idx, si: curSi, pct: gAfter.pct });
      if (!prNow) { vibrate([20, 30, 20, 30, 60]); window.setTimeout(() => say(t("Mehr als letztes Mal!")), 500); }
    } else setGhostWin(null);
    const nextOpen = list.findIndex((x) => !x.done);
    const nextSet = nextOpen >= 0 ? list[nextOpen] : null;
    // Supersatz / Tri-Satz: kurz rüber zur nächsten Übung der Gruppe (A1 → A2 → A3 → A1 …), solange dort Sätze offen sind
    const gl = sets.group?.[0];
    const members = gl ? w.items.map((x, j) => (x.kind === "sets" && x.group?.[0] === gl ? j : -1)).filter((j) => j >= 0) : [];
    let pIdx = -1;
    for (let k = 1; k < members.length; k++) {
      const j = members[(members.indexOf(idx) + k) % members.length];
      const xj = w.items[j];
      if (j !== idx && xj && xj.kind === "sets" && xj.sets.some((x) => !x.done)) { pIdx = j; break; }
    }
    const partnerOpen = pIdx >= 0;
    if (partnerOpen && !s.warm) {
      setW(nw);
      setRest({ id: Date.now(), until: Date.now() + sets.rest * 1000, total: sets.rest, then: pIdx, label: "", coach: coachNote || undefined, done });
      return;
    }
    if (nextSet) {
      const sec = s.warm ? 60 : sets.rest;
      const n = workNo(nextOpen);
      const sidedNow = sideMode(sets.exId) === "side";
      const label = nextSet.warm ? t("Nächster Aufwärmsatz. Los.") : `${t("Satz {n}: {kg}{lo} bis {hi} Wiederholungen.", { n, kg: nextSet.kg ? `${kgText(nextSet.kg)} ${t("Kilo")}, ` : "", lo: sets.lo, hi: sets.hi })}${sidedNow ? ` ${t("Je Seite, erst links.")}` : ""} ${t("Los.")}`;
      setW(nw);
      setRest({ id: Date.now(), until: Date.now() + sec * 1000, total: sec, label, coach: coachNote || undefined, done });
      if (coachNote) window.setTimeout(() => say(coachNote), 900);
    } else {
      setW(nw);
      if (idx >= w.items.length - 1) say(t("Übung geschafft!"));
      if (idx < w.items.length - 1) { const sec = Math.min(sets.rest, 90); setRest({ id: Date.now(), until: Date.now() + sec * 1000, total: sec, then: idx + 1, label: "", done }); }
    }
  };
  /** In der Satzpause nachtragen, wie der Satz wirklich lief – der Coach passt das nächste Gewicht neu an. */
  const reviseDone = (p: { reps?: number; rir?: number | null }) => {
    const d = rest?.done; if (!rest || !d) return;
    const item = w.items[d.i]; if (!item || item.kind !== "sets") return;
    const s = { ...item.sets[d.si], ...p };
    let list = item.sets.map((x, j) => (j === d.si ? s : x));
    let coachTxt = rest.coach;
    const nx = list.find((x, j) => j > d.si && !x.done && !x.warm);
    if (d.auto && s.kg != null && nx) {
      const exD = gById(item.exId);
      const adj = autoAdjust(s.kg, s.reps ?? item.hi, s.rir ?? null, { lo: item.lo, hi: item.hi, rir: item.rir }, exD, studio);
      const prev = nx.kg;
      list = list.map((x, j) => (j > d.si && !x.done && !x.warm && x.kg === prev ? { ...x, kg: adj.kg } : x));
      const diff = kgText(Math.abs(Math.round((adj.kg - s.kg) * 100) / 100));
      coachTxt = adj.dir > 0 ? t("Coach: +{d} kg – der Satz ging leichter als geplant.", { d: diff }) : adj.dir < 0 ? t("Coach: −{d} kg – damit du sauber im Zielbereich bleibst.", { d: diff }) : undefined;
    }
    vibrate(10);
    setW({ ...w, items: w.items.map((x, j) => (j === d.i ? { ...item, sets: list } : x)) as WItem[] });
    setRest({ ...rest, coach: coachTxt });
  };
  const finishStation = () => {
    if (it.kind !== "station" || !seg) return;
    const sec = Math.round((Date.now() - seg) / 1000);
    setSeg(null); vibrate([80, 60, 80]); sound(990, 200); say(t("Abschnitt geschafft in {m} Minuten {s} Sekunden.", { m: Math.floor(sec / 60), s: sec % 60 }));
    setW({ ...w, items: w.items.map((x, j) => (j === idx && x.kind === "station" ? { ...x, done: true, splitSec: sec } : x)) }, Math.min(w.items.length - 1, idx + 1));
  };
  /** Die eine Hauptaktion – großer Knopf unten, Leertaste, Sprachbefehl „fertig“. */
  const mainAction = () => {
    if (rest) { setRest({ ...rest, until: Date.now() }); return; }
    if (getReady != null) return;
    if (it.kind === "sets") { if (curSi >= 0) completeSet(); else if (idx < w.items.length - 1) go(idx + 1); else onFinish(w); return; }
    if (it.kind === "timed") {
      if (blockDone && !tm) { if (isLast) onFinish(w); else go(idx + 1); return; }
      if (!tm) setGetReady(3);
      else if (tm.left != null) { setTm({ ...tm, until: Date.now() + tm.left * 1000, left: undefined }); say(t("Weiter.")); }
      else { setTm({ ...tm, left: tmLeft }); say(t("Pausiert.")); }
      return;
    }
    if (seg) finishStation(); else if (!it.done) setGetReady(3); else if (idx < w.items.length - 1) go(idx + 1); else onFinish(w);
  };
  /** Vor/Zurück: im Zeitblock von Übung zu Übung (Station), sonst von Abschnitt zu Abschnitt. */
  const step = (d: 1 | -1) => {
    if (rest) { if (d > 0) setRest({ ...rest, until: Date.now() }); else setRest(null); return; }
    if (timed && timed.exIds.length > 1) {
      if (amrap) {
        const nc = cursor + d;
        if (nc >= 0) {
          setCursor(nc); vibrate(15);
          const e = gById(timed.exIds[nc % nSt]);
          if (tm) say(d > 0 && nc % nSt === 0 ? `${t("Runde {r} geschafft.", { r: nc / nSt })} ${t("Weiter mit {n}", { n: gName(e) })}.` : gName(e));
          return;
        }
      } else {
        const k2 = kShow + d;
        if (k2 >= 0 && k2 < timed.rounds) {
          vibrate(15); lastTick.current = 0;
          const e = gById(timed.exIds[k2 % nSt]);
          if (tm) { setTm({ k: k2, phase: "work", until: Date.now() + timed.workSec * 1000, left: tm.left != null ? timed.workSec : undefined }); if (tm.left == null) say(t("Los: {n}", { n: gName(e) })); }
          else setCursor(k2);
          return;
        }
      }
    }
    go(idx + d);
  };
  /** Station direkt antippen (Stationsleiste). */
  const jumpStation = (j: number) => {
    if (!timed) return;
    if (amrap) { setCursor(Math.floor(cursor / nSt) * nSt + j); vibrate(10); return; }
    const k2 = Math.min(timed.rounds - 1, Math.floor(kShow / nSt) * nSt + j);
    vibrate(10); lastTick.current = 0;
    if (tm) { setTm({ k: k2, phase: "work", until: Date.now() + timed.workSec * 1000, left: tm.left != null ? timed.workSec : undefined }); if (tm.left == null) say(t("Los: {n}", { n: gName(gById(timed.exIds[j])) })); }
    else setCursor(k2);
  };
  const onVoice = (c: VoiceCmd | null, heard: string, vals?: VoiceValues | null) => {
    toast(t("Gehört: „{w}“", { w: heard }), { duration: 1500 });
    /* Werte ansagen: „80 Kilo, 8 Wiederholungen, 2 drin“ – mit „fertig“ dahinter wird der Satz gleich abgehakt */
    if (vals && sets && cur && !rest) {
      if (c === "fertig") { completeSet(vals); return; }
      updSet(curSi, { ...(vals.kg != null ? { kg: vals.kg } : {}), ...(vals.reps != null ? { reps: vals.reps } : {}), ...(vals.rir != null ? { rir: vals.rir } : {}) });
      vibrate(15); return;
    }
    if (c == null) return;
    if (c === "mehrzeit") {
      const add = (vals?.sec ?? 30) * 1000;
      if (rest) { setRest({ ...rest, until: rest.until + add, total: rest.total + add / 1000 }); say(t("Okay, {n} Sekunden mehr Pause.", { n: Math.round(add / 1000) })); }
      else if (tm && tm.left == null) { setTm({ ...tm, until: tm.until + add }); say(t("Okay, {n} Sekunden mehr.", { n: Math.round(add / 1000) })); }
      return;
    }
    if (c === "erklaer") { if (ex) say(`${gName(ex)}. ${gCue(ex)}`); return; }
    if (c === "status") {
      if (rest) say(t("Noch {n} Sekunden Pause.", { n: Math.max(0, Math.ceil((rest.until - Date.now()) / 1000)) }));
      else if (tm) say(t("Noch {n} Sekunden.", { n: Math.max(0, tmLeft) }));
      else if (sets && cur) say(t("Satz {a} von {b}. Danach noch {c} Übungen.", { a: workNo(curSi), b: workTotal, c: Math.max(0, w.items.length - idx - 1) }));
      return;
    }
    if ((c === "leichter" || c === "schwerer") && sets && cur && !rest && cur.kg != null && ex?.unit === "kg") {
      const kg = Math.max(0, Math.round((cur.kg + (c === "leichter" ? -2.5 : 2.5)) * 4) / 4);
      updSet(curSi, { kg }); vibrate(15); say(t("{n} Kilo.", { n: String(kg).replace(".", ",") })); return;
    }
    if (c === "weiter") step(1);
    else if (c === "zurueck") step(-1);
    else if (c === "skip") { if (rest) setRest({ ...rest, until: Date.now() }); else go(idx + 1); }
    else if (c === "fertig" || c === "start") mainAction();
    else if (c === "pause" && tm && tm.left == null) setTm({ ...tm, left: tmLeft });
  };
  const listening = useVoiceCommands(mic, onVoice, () => { setMic(false); toast.error(t("Kein Mikrofonzugriff – bitte im Browser erlauben.")); });

  /* Wischen: links = nächste, rechts = vorige Übung */
  const touch = useRef<{ x: number; y: number; ok: boolean } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    const tg = e.target as HTMLElement;
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, ok: !tg.closest("input, select, textarea, [data-noswipe]") };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const s = touch.current; touch.current = null;
    if (!s?.ok || rest || tm) return;
    const dx = e.changedTouches[0].clientX - s.x, dy = e.changedTouches[0].clientY - s.y;
    if (Math.abs(dx) > 70 && Math.abs(dy) < 60) { vibrate(15); step(dx < 0 ? 1 : -1); }
  };

  const curKg = cur && !cur.warm ? cur.kg : sets?.sets.find((x) => !x.done && !x.warm)?.kg ?? null;
  const inWorkout = w.items.map((x) => (x.kind === "sets" ? x.exId : ""));
  const alts = sets ? rankAlternatives(sets.exId, { equipment, exclusions, level: experience, skip }, sessions, inWorkout) : [];
  // „Was ist gerade frei?“ – breite Liste, nach Gerätetyp filterbar (ersetzt das Scannen am Gerät).
  const altsWide = sheet === "busy" && sets ? rankAlternatives(sets.exId, { equipment, exclusions, level: experience, skip }, sessions, inWorkout, 40) : [];
  const freeEquips = [...new Set(altsWide.map((a) => a.ex.equip[0]))];
  const shownAlts = freeEq && freeEquips.includes(freeEq) ? altsWide.filter((a) => a.ex.equip[0] === freeEq).slice(0, 8) : alts;
  const laterIdx = w.items.findIndex((x, k) => k > idx && !itemDone(x));
  /** Gerät belegt → Übung nach hinten schieben (hinter die nächste offene). */
  const postpone = () => {
    if (laterIdx < 0) return;
    const g = it.kind === "sets" ? it.group?.[0] : undefined;
    const items = w.items.map((x) => (g && x.kind === "sets" && x.group?.[0] === g ? { ...x, group: undefined } : x));
    const [moved] = items.splice(idx, 1);
    items.splice(laterIdx, 0, moved);
    setTm(null); setSeg(null); setGetReady(null); setSheet(null); setBlockDone(false); announced.current = -2;
    setW({ ...w, items }, idx);
    toast.success(t("Kommt später dran: {n}", { n: itemLabel(moved) }));
  };
  /** Gerät belegt → gleichwertige Übung nehmen; Gewicht nach Verlauf und Studio-Stufen. */
  const swapTo = (id: string) => {
    if (!sets) return;
    const nx = gById(id)!; const sug = suggestKg(nx, sets.lo, sets.hi, sets.rir, sessions); const kg = roundLoad(sug.kg, nx, studio);
    setW({ ...w, items: w.items.map((x, j) => (j === idx && x.kind === "sets" ? { ...x, exId: id, note: sug.note, suggestKg: kg, sets: x.sets.filter((q) => !q.warm || q.done).map((q) => (q.done ? q : { kg, reps: null, rir: null })) } as SetsItem : x)) as WItem[] });
    setSheet(null); announced.current = -2; toast.success(t("Getauscht: {n}", { n: gName(nx) }));
  };
  /** Gerät belegt: 2 Minuten warten, dann akustisch/haptisch erinnern. */
  const waitBriefly = () => {
    const n = gName(ex);
    if (waitRef.current) window.clearTimeout(waitRef.current);
    waitRef.current = window.setTimeout(() => {
      waitRef.current = null; vibrate([60, 60, 60]); sound(880, 160);
      say(t("Schau mal, ob {n} frei ist.", { n })); toast(t("Schau mal, ob {n} frei ist.", { n }), { duration: 8000 });
    }, 120_000);
    setSheet(null); toast.success(t("Ich erinnere dich in 2 Minuten."));
  };
  /** Übung gibt es im eigenen Studio nicht: dauerhaft ausblenden und direkt die beste Alternative nehmen. */
  const skipForever = () => {
    if (!ex || !onSkip) return;
    onSkip(ex.id);
    const best = alts[0];
    if (best) { swapTo(best.ex.id); toast(t("{n} wird nicht mehr vorgeschlagen – wieder einblenden unter Studio › Einstellungen.", { n: gName(ex) })); }
    else { setSheet(null); toast(t("{n} wird nicht mehr vorgeschlagen.", { n: gName(ex) })); }
  };
  const lastSame = last && cur && !cur.warm ? last.sets[Math.min(last.sets.length - 1, Math.max(0, workNo(curSi) - 1))] : null;
  /* Live-Vergleich (Welle 9): gleicher Satz vom letzten Mal, Rekord-Schwelle, Geist-Rennen der ganzen Übung */
  const plannedReps = cur ? cur.reps ?? repsGhost : null;
  const delta = cur && !cur.warm && lastSame && ex ? setDelta({ kg: cur.kg, reps: plannedReps }, lastSame, ex.unit) : null;
  const histBest = sets && cur && !cur.warm && ex?.unit === "kg" ? bestE1(sets.exId, sessions) : 0;
  const todayBest = sets ? sets.sets.reduce((b, q) => (q.done && !q.warm && q.kg && q.reps ? Math.max(b, e1rm(q.kg, q.reps)) : b), 0) : 0;
  const prNeed = histBest > 0 && cur ? prTarget(cur.kg, Math.max(histBest, todayBest)) : null;
  const prHot = prNeed != null && plannedReps != null && plannedReps >= prNeed;
  const race: GhostRace | null = sets && cur && !cur.warm && ex && last ? ghostRace(sets.sets, last.sets, ex.unit, { kg: cur.kg, reps: plannedReps }) : null;
  const exNote = ex ? notes[ex.id] ?? "" : "";
  const kgLabel = ex?.unit === "bw" ? t("Zusatzgewicht") : perHand(ex) ? t("Gewicht je Hand") : t("Gewicht");
  const working = !!tm && tm.left == null;
  const unit = ex?.unit;
  const groupOf = (j: number) => { const x = w.items[j]; return x && x.kind === "sets" ? x.group?.[0] : undefined; };
  const sameGroup = !!rest && rest.then != null && !!groupOf(idx) && groupOf(rest.then) === groupOf(idx);
  const phase: PlayerPhase = rest ? (rest.then != null && rest.then !== idx ? "switch" : "rest")
    : it.kind === "sets" ? (cur ? "set" : "done")
    : it.kind === "timed" ? (!tm ? (blockDone ? "done" : "ready") : tm.left != null ? "paused" : tm.phase === "work" ? "work" : "rest")
    : seg ? "work" : it.done ? "done" : "ready";
  /* Takt-Musik / Vibration im Takt (beides optional): Zeitblöcke 88 Schläge/min, Sätze ruhiges Hebetempo ≈ 3 s je Wiederholung */
  useTempoClock(phase === "work" || phase === "set", phase === "set" ? (pacer.on ? pacer.repSecs : 3) : 1.36);
  /* Phasenwelle: kurzer Vollbild-Farbschwung mit einem Wort, sobald sich die Phase ändert – unmissverständlich, auch aus 2 m */
  const phaseKey = `${phase}:${idx}:${tm?.k ?? ""}:${rest?.then ?? ""}`;
  const [wave, setWave] = useState<{ k: string; word: string; ph: PlayerPhase } | null>(null);
  const lastPhase = useRef(phaseKey);
  const waveTimer = useRef<number | null>(null);
  useEffect(() => {
    if (lastPhase.current === phaseKey) return;
    const prev = lastPhase.current.split(":")[0];
    lastPhase.current = phaseKey;
    const setAgain = phase === "set" && (prev === "rest" || prev === "switch");
    if (phase !== "work" && phase !== "rest" && phase !== "switch" && phase !== "done" && !setAgain) return;
    const target = rest?.then != null ? rest.then : idx + 1;
    const word = setAgain ? (cur?.warm ? t("Aufwärmen") : t("Satz {n}", { n: workNo(curSi) }))
      : phase === "work" ? t("Los!") : phase === "rest" ? t("Pause") : phase === "done" ? t("Geschafft") : sameGroup ? t("Wechsel") : t("Block {n}", { n: target + 1 });
    setWave({ k: phaseKey, word, ph: phase });
    if (waveTimer.current != null) window.clearTimeout(waveTimer.current);
    waveTimer.current = window.setTimeout(() => { waveTimer.current = null; setWave(null); }, 1150);
  }, [phaseKey, phase, rest, idx, sameGroup, cur, curSi, workNo]);
  useEffect(() => () => { if (waveTimer.current != null) window.clearTimeout(waveTimer.current); }, []);

  /* Text des Hauptknopfs */
  const act = (() => {
    if (it.kind === "sets") {
      if (cur && exSide === "side" && !sideR) return { label: t("Links geschafft – jetzt rechts"), icon: ArrowLeftRight };
      if (cur) return { label: cur.warm ? t("Aufwärmsatz geschafft") : exSide === "side" ? t("Rechts geschafft – Satz {n} fertig", { n: workNo(curSi) }) : t("Satz {n} geschafft", { n: workNo(curSi) }), icon: Check };
      return isLast ? { label: t("Workout abschließen"), icon: Trophy } : { label: t("Weiter: {n}", { n: itemLabel(next!) }), icon: ChevronRight };
    }
    if (it.kind === "timed" && blockDone && !tm) return isLast ? { label: t("Workout abschließen"), icon: Trophy } : { label: t("Weiter: {n}", { n: itemLabel(next!) }), icon: ChevronRight };
    if (it.kind === "timed") return !tm ? { label: t("Start"), icon: Play } : tm.left != null ? { label: t("Weiter"), icon: Play } : { label: t("Pause"), icon: Pause };
    if (seg) return { label: t("Abschnitt fertig"), icon: Check };
    if (!it.done) return { label: t("Abschnitt starten"), icon: Play };
    return isLast ? { label: t("Workout abschließen"), icon: Trophy } : { label: t("Weiter: {n}", { n: itemLabel(next!) }), icon: ChevronRight };
  })();

  const targetLine = sets ? [
    (unit === "sek" ? t("{s} × {lo}–{hi} s", { s: workTotal, lo: sets.lo, hi: sets.hi }) : t("{s} × {lo}–{hi} Wdh.", { s: workTotal, lo: sets.lo, hi: sets.hi })) + (exSide === "side" ? ` ${t("je Seite")}` : ""),
    t("{n} in Reserve", { n: sets.rir }), t("Pause {p}", { p: mmss(sets.rest) }),
  ].join(" · ") : "";
  /* Bühne: große Übungsdarstellung mit Namen darauf – das Wichtigste auf einen Blick, auch aus 2 m Entfernung */
  const multiW = w.items.some((x) => x.kind === "timed" && x.exIds.length > 1);
  const posLabel = multiW ? t("Block {a} von {b}", { a: idx + 1, b: w.items.length }) : t("Übung {a} von {b}", { a: idx + 1, b: w.items.length });
  const posShort = multiW ? t("Block {a}/{b}", { a: idx + 1, b: w.items.length }) : t("Übung {a}/{b}", { a: idx + 1, b: w.items.length });
  const phaseLabel = phase === "set" ? (cur?.warm ? t("Aufwärmsatz") : t("Satz {n} von {m}", { n: workNo(curSi), m: workTotal }))
    : phase === "work" ? (it.kind === "station" ? t("Läuft") : t("Belastung")) : phase === "rest" ? t("Pause") : phase === "paused" ? t("Pausiert")
    : phase === "done" ? t("Geschafft") : phase === "switch" ? (sameGroup ? t("Wechsel") : t("Blockwechsel")) : t("Bereit");
  /* Welche Seite ist gerade dran? Mobility: doppelte Intervalle; Intervall mit einseitiger Übung: Wechsel zur Hälfte; Sätze: links, dann rechts. */
  const half = timed ? timed.workSec / 2 : 0;
  const side: 0 | 1 | 2 = timed && ex
    ? (sideOfK(kShow) || (exSide === "side" ? (tm && tm.phase === "work" && tmLeft <= half ? 2 : 1) : 0))
    : sets && cur && exSide === "side" ? (sideR ? 2 : 1) : 0;
  const splitNow = !!timed && !!ex && sideOfK(kShow) === 0 && exSide === "side" && tm?.phase === "work" && tm.left == null;
  const sideWarn = splitNow && timed!.workSec >= 16 && tmLeft > Math.ceil(half) && tmLeft <= Math.ceil(half) + 3;
  const sideProg = splitNow ? (side === 1 ? (timed!.workSec - tmLeft) / half : (half - tmLeft) / half) : sets && cur && exSide === "side" && pacer.running ? Math.min(1, pacer.done / Math.max(1, sets.lo)) : undefined;
  /* Komplexer Ablauf im Takt: aktuelle Phase aus dem Anteil der laufenden Wiederholung */
  const phases = ex ? GYM_PHASES[ex.id] : undefined;
  const phaseNow = phases && pacer.running ? (() => { let acc = 0; for (let k = 0; k < phases.length; k++) { acc += phases[k].share; if (pacer.frac < acc) return k; } return phases.length - 1; })() : -1;
  const fbCtx = {
    screen: t("Studio › Training"), exId: ex?.id, exName: ex ? gName(ex) : undefined,
    phase: sets ? (cur ? phaseLabel : t("Geschafft")) + (phaseNow >= 0 && phases ? ` · ${phaseNow + 1}/${phases.length}` : "") : timed ? t("Runde {r}", { r: Math.floor(kShow / nSt) + 1 }) : undefined,
    side: side === 1 ? t("links") : side === 2 ? t("rechts") : undefined,
    rep: pacer.running || pacer.tapped ? t("{a} von {b}", { a: pacer.rep, b: sets ? `${sets.lo}–${sets.hi}` : "–" }) : cur?.kg != null ? `${kgText(cur.kg)} kg` : undefined,
    time: timed && tm ? t("{s} s übrig", { s: tmLeft }) : undefined,
  };
  useEffect(() => { setFeedbackContext({ screen: fbCtx.screen, exId: fbCtx.exId, exName: fbCtx.exName }, true); }, [fbCtx.screen, fbCtx.exId, fbCtx.exName]);
  const groupSize = sets?.group ? w.items.filter((x) => x.kind === "sets" && x.group?.[0] === sets.group?.[0]).length : 0;
  const stageKicker = sets?.group ? t(groupSize >= 4 ? "Riesensatz {g}" : groupSize === 3 ? "Tri-Satz {g}" : "Supersatz {g}", { g: sets.group })
    : timed ? (tm?.phase === "rest" ? `${t("Gleich")} · ${t("Übung {a}/{b}", { a: (kShow % nSt) + 1, b: nSt })}` : timed.exIds.length <= 1 ? timed.title : `${timed.title} · ${t("Übung {a}/{b}", { a: (kShow % nSt) + 1, b: nSt })}`) : "";
  const stageSub = [timed && timed.list && timed.list.length === nSt && amrap ? timed.list[kShow % nSt] : "", exSide === "side" ? t("Einseitig – erst links, dann rechts") : exSide === "alt" ? t("Abwechselnd links und rechts") : "", zone ? t("Puls {a}–{b}", { a: zone.lo, b: zone.hi }) : ""].filter(Boolean).join(" · ");
  const afterK = kShow + 1;
  const afterIn = !!timed && afterK < timed.rounds;
  const afterLabel = timed && !amrap && timed.exIds.length > 1 ? (afterIn ? gName(gById(timed.exIds[afterK % nSt])) : next ? itemLabel(next) : t("Ziel")) : "";
  const afterEx = timed && afterLabel ? (afterIn ? gById(timed.exIds[afterK % nSt]) : next ? itemEx(next) : undefined) : undefined;
  const afterSub = timed && afterLabel ? (afterIn ? [sideOfK(afterK) === 1 ? t("linke Seite") : sideOfK(afterK) === 2 ? t("rechte Seite") : "", afterK % nSt === 0 ? t("Runde {r}", { r: Math.floor(afterK / nSt) + 1 }) : ""].filter(Boolean).join(" · ") : next ? itemDetail(next) : "") : "";
  const tmTotal = tm ? (tm.phase === "work" ? timed?.workSec ?? 1 : timed?.restSec ?? 1) : 1;
  const tmPct = tm ? Math.min(100, Math.max(0, (1 - tmLeft / Math.max(1, tmTotal)) * 100)) : 0;
  const stripRef = useRef<HTMLOListElement | null>(null);
  useEffect(() => {
    const el = stripRef.current?.children[kShow % nSt] as HTMLElement | undefined;
    el?.scrollIntoView?.({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [kShow, nSt, idx]);
  const inBlock = !!timed && timed.exIds.length > 1 && !(blockDone && !tm);
  const canNextInBlock = inBlock && (amrap || kShow + 1 < (timed?.rounds ?? 0));
  const canPrev = idx > 0 || !!rest || (inBlock && (amrap ? cursor > 0 : kShow > 0));
  const meta = (
    <div className={cn("min-w-0", !exNote && noteEdit == null && "hidden")}>
      <div className="flex flex-wrap items-center gap-1.5">
        {ex && exNote && <button type="button" onClick={() => setNoteEdit(exNote)} className="mv-hit inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 text-xs font-medium"><Pencil className="size-3 shrink-0" aria-hidden="true" /><span className="truncate">{exNote}</span></button>}
      </div>
      {ex && noteEdit != null && (
        <form className="mt-1.5 flex gap-1.5" data-noswipe onSubmit={(e) => { e.preventDefault(); onNote(ex.id, noteEdit.trim()); setNoteEdit(null); toast.success(t("Notiz gespeichert")); }}>
          <label className="min-w-0 flex-1"><span className="sr-only">{t("Notiz zur Übung")}</span>
            <input autoFocus value={noteEdit} maxLength={80} onChange={(e) => setNoteEdit(e.target.value)} placeholder={t("z. B. Sitz 4, Polster Loch 3")}
              className="h-10 w-full rounded-lg border border-line bg-sunken px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" /></label>
          <Button type="submit" size="sm" className="h-10">{t("Speichern")}</Button>
        </form>
      )}
    </div>
  );

  return createPortal(
    <section data-phase={phase} className={cn("mv-train mv-player fixed inset-0 z-[60] flex h-[100dvh] flex-col bg-background text-foreground", working && tm?.phase === "work" && "mv-player-work", working && tm?.phase === "rest" && "mv-player-rest")} aria-label={t("Workout läuft")}>
      <PlayerKeys onMain={mainAction} onNext={() => step(1)} onPrev={() => step(-1)} onFeedback={() => setFbOpen(true)} />
      {/* Kopfzeile: nur Beenden, Stand, Ton und Ablauf */}
      <header className="relative z-10 shrink-0 px-3 pt-[calc(0.5rem+env(safe-area-inset-top))]" data-tour="tr-progress">
        {/* Blöcke anteilig zur geschätzten Dauer: Je länger ein Block, desto länger sein Balken */}
        <div className="flex gap-1" aria-hidden="true">
          {w.items.map((x, k) => (
            <span key={k} className={cn("h-1.5 min-w-1.5 overflow-hidden rounded-full bg-track", k === idx && "ring-1 ring-primary/50")} style={{ flex: `${segSec[k]} 1 0px` }}>
              <span className={cn("block h-full rounded-full transition-[width] duration-500", k === idx ? "mv-seg-now" : "bg-primary", k === idx && !itemDone(x) && "mv-pulse-soft")}
                style={{ width: itemDone(x) || k < idx ? "100%" : k === idx && x.kind === "sets" ? `${(x.sets.filter((s) => s.done).length / x.sets.length) * 100}%` : k === idx && tm && x.kind === "timed" ? `${((tm.k + (tm.phase === "rest" ? 1 : 0.5)) / x.rounds) * 100}%` : "0%" }} />
            </span>
          ))}
        </div>
        <div className="mt-1.5 flex items-center gap-1">
          <Button variant="ghost" size="icon" className="size-11" onClick={() => setConfirmEnd(true)} aria-label={t("Workout beenden")}><X aria-hidden="true" /></Button>
          <div className="min-w-0 flex-1 text-center">
            <p className="truncate text-sm font-semibold tabular-nums"><span className="sr-only">{posLabel}</span><span aria-hidden="true">{posShort}</span><span className="mv-hide-xs font-normal text-foreground/65"> · {mmss(elapsed)}</span></p>
            {!online && <p className="mx-auto mt-0.5 inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300" role="status"><WifiOff className="size-3" aria-hidden="true" />{t("Offline – dein Workout läuft weiter")}</p>}
          </div>
          {/* Ton im Training: Stimme und Töne als Symbole mit Zustand (gefüllt = an, durchgestrichen = aus) – ein Tipp schaltet */}
          <div className="flex shrink-0 items-center gap-1" data-tour="tr-voice">
            <AudioToggles iconOnly soundInSheetOnPhone voice={coach} voiceDisabled={!speechSupported()} sound={snd}
              onVoice={(v) => { setPref("movelet:gymCoach", v); setCoach(v); if (v) speak(t("Stimme an."), { prio: 2 }); else stopSpeaking(); }}
              onSound={(v) => { setSoundOn(v); setSnd(soundOn()); if (v) playSignal("tick"); }}
              onMore={() => setSheet("audio")} className="gap-1" />
            {mic && <Button variant="ghost" size="icon" className={cn("mv-hit size-10 text-primary", listening && "mv-mic-live")} aria-pressed={mic} aria-label={t("Sprachsteuerung aus")} onClick={() => setMic(false)}><Mic aria-hidden="true" /></Button>}
          </div>
          <WakeChip {...wake} className="max-sm:hidden" />
          <Button variant="ghost" size="icon" className="size-11" onClick={() => setSheet("list")} aria-label={t("Ablauf anzeigen")}><List aria-hidden="true" /></Button>
        </div>
        <SpotifyMini className="mv-spotify-mini mx-auto mt-1 w-fit" />
      </header>

      {/* Inhalt: eine Übung, ein Satz – alles Weitere hinter „i“ */}
      <div className="mv-pl-body relative min-h-0 flex-1 overscroll-contain px-4 pb-2" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div key={idx} className="mv-player-in mv-pl-grid mx-auto w-full pt-1">
          <div className="mv-pl-stagecol">
          {/* Stationsleiste: schmal – nur Nummern, die aktuelle Übung mit Namen. Antippen springt dorthin. */}
          {timed && timed.exIds.length > 1 && (
            <div data-noswipe className="flex items-center gap-2">
              <ol ref={stripRef} className="flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label={t("Übungen in diesem Block")}>
                {timed.exIds.map((id, j) => {
                  const e = gById(id); const pos = kShow % nSt;
                  const done = j < pos || (blockDone && !tm); const on = j === pos && !(blockDone && !tm);
                  const sd = sideOfK(j);
                  const name = timed.list && timed.list.length === nSt ? timed.list[j] : gName(e);
                  return (
                    <li key={j} className="shrink-0">
                      <button type="button" onClick={() => jumpStation(j)} aria-current={on ? "step" : undefined}
                        aria-label={`${j + 1}. ${name}${sd ? ` – ${sd === 1 ? t("links") : t("rechts")}` : ""}${done ? ` (${t("erledigt")})` : ""}`}
                        className={cn("mv-press mv-hit flex h-8 items-center gap-1 rounded-full border px-2.5 text-xs font-semibold tabular-nums transition-colors",
                          on ? "max-w-[11rem] border-primary bg-primary text-primary-foreground" : done ? "border-primary/40 bg-primary/15 text-foreground/80" : "border-line bg-sunken/70 text-foreground/70")}>
                        {done ? <Check className="size-3.5" aria-hidden="true" /> : <span>{j + 1}</span>}
                        {sd ? <span className="text-[10px] font-bold opacity-80">{sd === 1 ? "L" : "R"}</span> : null}
                        {on && <span className="truncate font-medium">{gName(e)}</span>}
                      </button>
                    </li>
                  );
                })}
              </ol>
              <p className="shrink-0 text-[11px] font-medium tabular-nums text-foreground/75">
                {amrap ? t("Runde {r}", { r: Math.floor(cursor / nSt) + 1 }) : t("Runde {c}/{d}", { c: Math.floor(Math.min(kShow, timed.rounds - 1) / nSt) + 1, d: Math.ceil(timed.rounds / nSt) })}
              </p>
            </div>
          )}

          {/* Bühne: große Übungsdarstellung */}
          {ex ? (
            <div className="mv-pl-stage relative w-full" data-tour="tr-photo">
              <ExercisePhoto ex={ex} compact motion className="size-full rounded-3xl" side={side} sync={pacer.running ? { frac: pacer.frac, rep: pacer.repSecs } : undefined} />
              <span className="mv-pl-tint" aria-hidden="true" />
              {side > 0 && <SideBadge side={side as 1 | 2} className="absolute left-3 top-3" warn={sideWarn} progress={sideProg} />}
              {phases && phaseNow >= 0 && <span className="absolute inset-x-3 top-14 mx-auto w-fit max-w-[90%] truncate rounded-full bg-black/65 px-3 py-1 text-sm font-semibold text-white backdrop-blur" role="status">{phaseNow + 1}/{phases.length} · {getLang() === "en" ? phases[phaseNow].en : phases[phaseNow].de}</span>}
              <Button variant="ghost" size="icon" className="absolute right-2 top-14 size-11 rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/70 hover:text-white" onClick={() => setFbOpen(true)} aria-label={t("Rückmeldung geben (F)")}><MessageSquarePlus aria-hidden="true" /></Button>
              {zone && <span className="absolute right-16 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1.5 text-sm font-semibold text-white backdrop-blur" aria-label={t("Ziel-Puls {a} bis {b} Schläge pro Minute", { a: zone.lo, b: zone.hi })}><HeartPulse className="size-4 text-[#ff7a3d]" aria-hidden="true" />{zone.lo}–{zone.hi}</span>}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 rounded-b-3xl bg-gradient-to-t from-black/90 via-black/45 to-transparent px-4 pb-3 pt-12 text-white">
                {stageKicker && <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/85">{stageKicker}</p>}
                <h1 className="text-2xl font-semibold leading-tight tracking-tight" aria-live="polite">{gName(ex)}</h1>
                {stageSub && <p className="text-sm text-white/85">{stageSub}</p>}
                {sets && targetLine && <p className="truncate text-sm text-white/85">{targetLine}</p>}
              </div>
              <Button variant="ghost" size="icon" className="absolute right-2 top-2 size-11 rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/70 hover:text-white" onClick={() => setSheet("more")} aria-label={t("Anleitung und Optionen")} data-tour="tr-more"><Info aria-hidden="true" /></Button>
            </div>
          ) : timed ? (
            <div className="mv-pl-stage rounded-3xl border border-line bg-glass p-5">
              <h1 className="text-2xl font-semibold leading-tight tracking-tight" aria-live="polite">{timed.title}</h1>
              {timed.note && <p className="mt-2 text-base leading-relaxed text-foreground/85">{timed.note}</p>}
            </div>
          ) : null}
          </div>
          <div className="mv-pl-panel">

          {/* Sätze: Phase + Satz, Gewicht | Wiederholungen nebeneinander, darunter die Satzleiste */}
          {sets && editSi == null && (cur ? (
            <div className={cn("mv-pl-card space-y-2 rounded-3xl border p-2.5", flash && "mv-set-pop")} key={`cur-${curSi}`} data-tour="tr-sets">
              <div className="flex flex-wrap items-center gap-1.5">
                <PhaseChip phase={phase} label={phaseLabel} big />
                <div className="ml-auto flex items-center gap-1">
                  {lastSame && <button type="button" className="mv-press mv-hit inline-flex min-h-9 items-center gap-1 rounded-full border border-line bg-background/40 px-2.5 text-xs text-foreground/80" data-noswipe
                    onClick={() => { updSet(curSi, { kg: lastSame.kg, reps: lastSame.reps }); vibrate(10); }} aria-label={t("Werte vom letzten Mal übernehmen")}><History className="size-3.5" aria-hidden="true" />{lastSame.kg != null ? `${kgText(lastSame.kg)}×${lastSame.reps ?? "–"}` : `×${lastSame.reps ?? "–"}`}</button>}
                  <button type="button" onClick={() => setSheet("busy")} data-tour="tr-busy" className="mv-press mv-hit inline-flex min-h-9 items-center gap-1 rounded-full border border-line bg-background/40 px-2.5 text-xs font-medium" aria-label={t("Gerät belegt? Alternative wählen")}><Repeat className="size-3.5" aria-hidden="true" /><span className="mv-hide-xs">{t("Belegt?")}</span></button>
                </div>
              </div>
              <div className={cn("grid gap-2", (unit === "kg" || unit === "bw") ? "grid-cols-2" : "grid-cols-1")}>
                {(unit === "kg" || unit === "bw") && <BigStepper compact label={kgLabel} unit="kg" value={cur.kg} step={ex?.step || 2.5} onChange={(v) => updSet(curSi, { kg: v })} ghost={unit === "bw" ? 0 : null}
                  min={unit === "bw" ? -60 : 0} stepFn={loadKind(ex) ? (b, d) => stepLoad(b, d, ex, studio) : undefined} />}
                <BigStepper compact label={unit === "sek" ? t("Sekunden") : unit === "m" ? t("Meter") : t("Wdh.")} unit={`${unit === "sek" ? "s" : unit === "m" ? "m" : ""}${exSide === "side" ? ` ${t("je Seite")}` : ""}`}
                  value={cur.reps} ghost={repsGhost} step={unit === "m" ? 10 : unit === "sek" ? 5 : 1} onChange={(v) => updSet(curSi, { reps: v })} />
              </div>
              {pacer.on && tempo && <SetPacerView p={pacer} tempo={tempo} lo={sets.lo} hi={sets.hi} side={exSide === "side" ? (sideR ? 2 : 1) : 0} />}
              {(delta || prNeed != null) && (
                <div className="flex flex-wrap items-center gap-1.5" data-noswipe>
                  {delta && <span className="mv-ghost-pill" data-dir={delta.dir}>
                    {delta.dir > 0 ? <TrendingUp aria-hidden="true" /> : delta.dir < 0 ? <TrendingDown aria-hidden="true" /> : <Equal aria-hidden="true" />}
                    {delta.kind === "same" ? t("Wie letztes Mal") : delta.kind === "kg" ? t("{s}{d} kg vs. letztes Mal", { s: delta.dir > 0 ? "+" : "−", d: kgText(delta.diff) }) : t("{s}{d} Wdh. vs. letztes Mal", { s: delta.dir > 0 ? "+" : "−", d: delta.diff })}
                  </span>}
                  {prNeed != null && <span className="mv-ghost-pill is-pr" data-hot={prHot || undefined}>
                    <Trophy aria-hidden="true" />{prHot ? t("Rekord in Reichweite!") : t("Rekord ab {n} Wdh.", { n: prNeed })}
                  </span>}
                </div>
              )}
              {race && (
                <div className="mv-pl-opt mv-ghost" data-beaten={race.beaten || undefined} role="img"
                  aria-label={t("Gegen letztes Mal: heute {a} von {b} {u}", { a: race.today.toLocaleString(locale()), b: race.last.toLocaleString(locale()), u: raceUnit(race) })}>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
                    <span className="flex items-center gap-1 text-foreground/80"><Ghost className="size-3.5" aria-hidden="true" />{race.beaten ? t("Letztes Mal überholt") : t("Gegen letztes Mal")}</span>
                    <span className="tabular-nums text-foreground/85">{race.today.toLocaleString(locale())} / {race.last.toLocaleString(locale())} {raceUnit(race)}{race.beaten ? ` · +${race.pct} %` : ""}</span>
                  </div>
                  <div className="mv-ghost-track" aria-hidden="true">
                    <span className="mv-ghost-next" style={{ width: `${Math.min(100, (race.next / race.last) * 80)}%` }} />
                    <span className="mv-ghost-fill" style={{ width: `${Math.min(100, (race.today / race.last) * 80)}%` }} />
                    <span className="mv-ghost-mark" />
                  </div>
                </div>
              )}
              {fit != null ? (
                <p className="flex items-center gap-1.5 text-xs leading-snug text-foreground/85" aria-live="polite">
                  <Sparkles className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">{t("Mit {kg} kg: Ziel etwa {r} Wdh.", { kg: kgText(cur.kg), r: fit })}</span>
                  <button type="button" className="shrink-0 font-semibold text-primary underline-offset-2 hover:underline" data-noswipe onClick={() => { updSet(curSi, { kg: sets.suggestKg ?? null }); vibrate(10); }}>{t("Vorschlag")}: {kgText(sets.suggestKg)} kg</button>
                </p>
              ) : unit === "bw" && !cur.warm ? <p className="mv-pl-opt text-[11px] text-foreground/65">{t("Minus = Unterstützung (z. B. −20 kg an der Maschine)")}</p> : null}
            </div>
          ) : (
            <div className="mv-set-pop rounded-3xl border p-3 text-center mv-pl-card">
              <PhaseChip phase="done" label={t("Übung geschafft!")} big />
              {next && <p className="mt-1.5 text-sm text-foreground/80">{t("Als Nächstes")}: {itemLabel(next)}</p>}
            </div>
          ))}
          {sets && (
            <ol className="mv-setbar flex gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label={t("Sätze")} data-noswipe>
              {sets.sets.map((s, si) => (
                <li key={si} className="shrink-0">
                  <button type="button" onClick={() => { if (s.done) setEditSi(editSi === si ? null : si); }}
                    disabled={!s.done} aria-current={si === curSi ? "step" : undefined} aria-expanded={s.done ? editSi === si : undefined}
                    aria-label={s.done ? t("Satz {n} korrigieren", { n: workNo(si) }) : undefined}
                    className={cn("flex min-w-[54px] flex-col items-center rounded-xl border px-2 py-0.5 text-xs tabular-nums",
                      s.done ? (editSi === si ? "border-primary bg-primary/25 ring-2 ring-primary/40" : "border-primary/50 bg-primary/15") : si === curSi ? "border-[var(--ph)] bg-background ring-2 ring-[color-mix(in_oklch,var(--ph)_45%,transparent)]" : "border-line bg-sunken text-foreground/60")}>
                    <span className="flex items-center gap-0.5 text-[10px] font-semibold uppercase">{s.warm ? "W" : `${t("Satz")} ${workNo(si)}`}{s.done && <Pencil className="size-2.5 opacity-70" aria-hidden="true" />}</span>
                    <span className="font-semibold">{s.done ? `${s.kg != null ? kgText(s.kg) : "–"}×${s.reps ?? "–"}` : s.kg ? `${kgText(s.kg)} kg` : "–"}</span>
                  </button>
                </li>
              ))}
            </ol>
          )}
          {sets && meta}
          {/* Erledigten Satz korrigieren – bleibt erledigt, der aktuelle Satz bleibt der aktuelle */}
          {sets && editSi != null && sets.sets[editSi]?.done && (() => {
            const es = sets.sets[editSi];
            return (
              <div className="space-y-2 rounded-3xl border border-line bg-sunken/50 p-3" data-noswipe>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">{es.warm ? t("Aufwärmsatz korrigieren") : t("Satz {n} korrigieren", { n: workNo(editSi) })}</p>
                  <Button size="sm" className="h-9 rounded-xl" onClick={() => setEditSi(null)}><Check aria-hidden="true" />{t("Fertig")}</Button>
                </div>
                {(unit === "kg" || unit === "bw") && <BigStepper label={kgLabel} unit="kg" value={es.kg} step={ex?.step || 2.5} onChange={(v) => updSet(editSi, { kg: v })} min={unit === "bw" ? -60 : 0}
                  stepFn={loadKind(ex) ? (b, d) => stepLoad(b, d, ex, studio) : undefined} />}
                <BigStepper label={unit === "sek" ? t("Sekunden") : unit === "m" ? t("Meter") : t("Wiederholungen")} unit={unit === "sek" ? "s" : unit === "m" ? "m" : t("Wdh.")}
                  value={es.reps} step={unit === "m" ? 10 : unit === "sek" ? 5 : 1} onChange={(v) => updSet(editSi, { reps: v })} />
                <button type="button" className="text-xs text-foreground/70 underline underline-offset-2" onClick={() => { updSet(editSi, { done: false }); setEditSi(null); toast(t("Satz wieder geöffnet – er ist jetzt als Nächstes dran.")); }}>{t("Diesen Satz komplett wiederholen")}</button>
              </div>
            );
          })()}
          {/* Danach: was nach dieser Übung kommt – damit man sich schon orientieren kann */}
          {sets && next && <NextCard slim className="mv-pl-opt" ex={itemEx(next)} title={itemLabel(next)} sub={itemDetail(next)} label={t("Danach")} />}

          {/* Zeitblock: große Uhr, Fortschritt des Intervalls, was danach kommt */}
          {timed && (
            <div className="mv-pl-card space-y-2 rounded-3xl border p-3" data-tour="tr-sets">
              <div className="flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <PhaseChip phase={phase} label={phaseLabel} big />
                  <p className="mv-pl-clock mt-1 font-semibold leading-none tracking-tight tabular-nums">{mmss(tm ? tmLeft : timed.workSec)}</p>
                </div>
                {!amrap && timed.rounds > 1 && nSt === 1 && <p className="pb-1 text-right text-sm tabular-nums text-foreground/80">{t("Runde {a}/{b}", { a: (tm?.k ?? 0) + 1, b: timed.rounds })}</p>}
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-track" aria-hidden="true"><span className="block h-full rounded-full bg-[var(--ph)] transition-[width] duration-200" style={{ width: `${tmPct}%` }} /></div>
              {afterLabel && !(blockDone && !tm) && <NextCard slim ex={afterEx} title={afterLabel} sub={afterSub} label={tm?.phase === "rest" ? t("Danach") : t("Als Nächstes")} strong />}
              {blockDone && !tm && next && <NextCard slim ex={itemEx(next)} title={itemLabel(next)} sub={itemDetail(next)} label={t("Als Nächstes")} strong />}
              {amrap && <p className="mv-pl-opt text-sm text-foreground/80">{t("Nach jeder Übung auf „Weiter“ (›) tippen – Kineo zählt die Runden mit.")}</p>}
              {!tm && !blockDone && timed.note && ex && <p className="mv-pl-opt line-clamp-3 text-sm leading-snug text-foreground/75">{timed.note}</p>}
              {timed.mob && ex && tm && <p className="mv-pl-opt line-clamp-2 text-sm leading-snug text-foreground/80">{gCue(ex)}</p>}
            </div>
          )}

          {/* Hyrox-Abschnitt */}
          {it.kind === "station" && (
            <div className="space-y-3">
              <ol className="grid grid-cols-2 gap-2">
                <li className="rounded-2xl border border-line bg-sunken p-3"><p className="text-[11px] font-semibold uppercase tracking-wider text-foreground/65">1 · {t("Laufen")}</p><p className="text-2xl font-semibold tabular-nums">{it.runM} m</p></li>
                <li className="rounded-2xl border border-primary/40 bg-primary/10 p-3"><p className="truncate text-[11px] font-semibold uppercase tracking-wider text-foreground/65">2 · {gName(ex)}</p><p className="text-2xl font-semibold tabular-nums">{it.amount} {it.unit}</p>{it.load && <p className="text-xs">{it.load}</p>}</li>
              </ol>
              <div className="flex justify-center"><PhaseChip phase={phase} label={phaseLabel} big /></div>
              <p className="mv-pl-clock text-center font-semibold tabular-nums" aria-live="off">{seg ? mmss((now - seg) / 1000) : it.splitSec ? mmss(it.splitSec) : "0:00"}</p>
            </div>
          )}
          </div>
        </div>

        {/* 3-2-1 */}
        {getReady != null && getReady > 0 && (
          <div className="absolute inset-0 z-20 grid place-items-center bg-background/80 backdrop-blur-sm" aria-live="assertive">
            <span key={getReady} className="mv-count-pop text-[9rem] font-bold leading-none text-primary tabular-nums">{getReady}</span>
          </div>
        )}
        <CountdownOverlay seconds={rest ? restLeft : tm && tm.left == null ? tmLeft : null} />
      </div>

      {/* Hauptaktion im Daumenbereich – immer sichtbar */}
      <footer className="mv-pl-foot relative z-10 shrink-0 border-t border-line bg-background/95 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-2.5 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center gap-2">
          <Button variant="outline" size="icon" className="size-14 shrink-0 rounded-2xl" onClick={() => step(-1)} disabled={!canPrev} aria-label={inBlock ? t("Vorige Übung im Block") : t("Vorige Übung")}><ChevronLeft className="size-6" aria-hidden="true" /></Button>
          <button type="button" onClick={mainAction} data-tour="tr-done"
            className={cn("mv-press mv-cta relative flex h-16 min-w-0 flex-1 items-center justify-center gap-2 overflow-hidden rounded-2xl bg-primary px-4 text-lg font-semibold text-primary-foreground shadow-[0_10px_30px_-10px_var(--primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              working && tm?.phase === "work" && "bg-foreground text-background")}>
            <span className="mv-shine" aria-hidden="true" /><act.icon className="size-6 shrink-0" aria-hidden="true" /><span className="line-clamp-2 text-center leading-tight">{act.label}</span>
          </button>
          <Button variant="outline" size="icon" className="size-14 shrink-0 rounded-2xl" onClick={() => (isLast && !canNextInBlock ? setConfirmEnd(true) : step(1))} aria-label={isLast && !canNextInBlock ? t("Workout beenden") : inBlock ? t("Nächste Übung im Block") : t("Nächste Übung")}>{isLast && !canNextInBlock ? <Trophy className="size-6" aria-hidden="true" /> : <SkipForward className="size-6" aria-hidden="true" />}</Button>
        </div>
      </footer>

      {/* Satzpause als Vollbild: Uhr, groß was als Nächstes kommt, kurz nachtragen, großer Weiter-Knopf unten */}
      {rest && (
        <div role="timer" aria-live="off" className="mv-rest-in mv-rest-sheet absolute inset-0 z-20 flex flex-col px-5 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <span className="mv-rest-glow pointer-events-none absolute left-1/2 top-1/4 size-[70vmin] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-30 blur-[80px]" aria-hidden="true" />
          <div className="relative -mx-2 -mt-2 flex shrink-0 items-center justify-between">
            <Button variant="ghost" size="icon" className="size-11" onClick={() => setConfirmEnd(true)} aria-label={t("Workout beenden")}><X aria-hidden="true" /></Button>
            <span className="text-xs font-medium tabular-nums text-foreground/70">{posShort} · {mmss(elapsed)}</span>
            <span className="size-11" aria-hidden="true" />
          </div>
          <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <div className="mv-rest-col mx-auto flex min-h-full w-full max-w-sm flex-col items-center justify-center gap-3 py-2">
              <span className="sr-only" role="status">{phase === "switch" ? phaseLabel : t("Satzpause")}</span>
              <PhaseChip phase={phase} label={phase === "switch" ? phaseLabel : t("Satzpause")} big className="shrink-0" />
              {phase === "switch" && !sameGroup && rest.then != null && <BlockRoute items={w.items} next={rest.then} />}
              {/* Uhr mit −15/+15 links und rechts – nichts kann sich überlappen */}
              <div className="mv-rest-ring flex w-full shrink-0 items-center justify-center gap-3">
                <Button variant="outline" className="h-12 w-14 shrink-0 rounded-xl px-0 text-sm" aria-label={t("Pause 15 Sekunden kürzer")} onClick={() => setRest({ ...rest, until: Math.max(Date.now() + 3000, rest.until - 15_000) })}>−15</Button>
                <div className="mv-ring-ph mv-breathe relative shrink-0">
                  {/* Atem-Halo: 4 s größer (einatmen), 6 s kleiner (ausatmen) – ruhig runterkommen, ohne etwas lesen zu müssen */}
                  <span key={`bh-${restAnchor.current.at}`} className="mv-breathe-halo" aria-hidden="true" />
                  <RingTimer left={Math.max(0, restLeft)} total={rest.total} size={ringSize}>
                    <span className="block font-semibold leading-none tabular-nums" style={{ fontSize: Math.round(ringSize * 0.27) }}>{mmss(restLeft)}</span>
                    {breathWord && <span className="mv-breathe-word mt-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ph)]" aria-hidden="true">{breathWord}</span>}
                  </RingTimer>
                </div>
                <Button variant="outline" className="h-12 w-14 shrink-0 rounded-xl px-0 text-sm" aria-label={t("Pause 15 Sekunden länger")} onClick={() => setRest({ ...rest, until: rest.until + 15_000, total: rest.total + 15 })}>+15</Button>
              </div>
              {(() => {
                const target = rest.then != null ? w.items[rest.then] : it;
                const tex = target ? itemEx(target) : undefined;
                const ns = target && target.kind === "sets" ? target.sets.find((s) => !s.done) : null;
                const tSide = tex ? sideMode(tex.id) : null;
                const line = ns ? `${ns.warm ? t("Aufwärmsatz") : t("Satz {n}", { n: target && target.kind === "sets" ? target.sets.filter((x, j) => !x.warm && j <= target.sets.indexOf(ns)).length : 1 })}${ns.kg ? ` · ${kgText(ns.kg)} kg` : ""}${target && target.kind === "sets" ? ` · ${target.lo}–${target.hi} ${t("Wdh.")}` : ""}` : target ? itemDetail(target) : "";
                return target ? (
                  <div className="mv-rest-next w-full shrink-0 overflow-hidden rounded-3xl border border-[color-mix(in_oklch,var(--ph)_45%,transparent)] bg-glass">
                    <div className="mv-rest-photo relative h-[clamp(84px,17svh,220px)] w-full">
                      {tex ? <ExercisePhoto ex={tex} compact className="size-full" /> : <span className="block size-full bg-sunken" />}
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent px-3 pb-2.5 pt-10 text-white">
                        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/80">{t("Als Nächstes")}</p>
                        <p className="text-xl font-semibold leading-tight">{itemLabel(target)}</p>
                      </div>
                    </div>
                    <div className="px-3 py-2">
                      <p className="text-sm font-medium">{line}</p>
                      {tSide === "side" && <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-primary"><ArrowLeftRight className="size-3.5" aria-hidden="true" />{t("Einseitig: erst links, dann rechts")}</p>}
                      {tex && notes[tex.id] && rest.then != null && rest.then !== idx && <p className="truncate text-xs text-primary">{notes[tex.id]}</p>}
                      {(() => {
                        /* Gegen dein letztes Mal: Werte der Arbeitssätze dieser Übung aus der letzten Einheit */
                        if (!tex || target?.kind !== "sets") return null;
                        const lp = lastPerf(tex.id, sessions); if (!lp) return null;
                        const kgs = [...new Set(lp.sets.map((x) => x.kg ?? null))];
                        const u = tex.unit === "sek" ? " s" : tex.unit === "m" ? " m" : "";
                        const txt = kgs.length === 1 && kgs[0] != null ? `${kgText(kgs[0])} kg × ${lp.sets.map((x) => x.reps).join(" · ")}${u}` : lp.sets.map((x) => `${x.kg != null ? `${kgText(x.kg)}×` : ""}${x.reps}${u}`).join(" · ");
                        return <p className="mt-1 flex items-center gap-1.5 text-xs text-foreground/75"><History className="size-3.5 shrink-0" aria-hidden="true" /><span className="truncate">{t("Letztes Mal")}: {txt}</span></p>;
                      })()}
                    </div>
                    {tex && (
                      <p className="mv-rest-tip flex items-start gap-2 border-t border-line px-3 py-2 text-[13px] leading-snug">
                        <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" /><span><span className="font-semibold">{t("Technik")}: </span>{techTip(tex, (rest.done?.si ?? 0) + idx)}</span>
                      </p>
                    )}
                  </div>
                ) : null;
              })()}
              {rest.coach && (
                <p className="flex w-full shrink-0 items-start gap-1.5 rounded-2xl border border-primary/40 bg-primary/10 px-3 py-2 text-sm leading-snug" aria-live="polite">
                  <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{rest.coach}
                </p>
              )}
              {(() => {
                const d = rest.done; const item = d ? w.items[d.i] : undefined;
                const ds = item && item.kind === "sets" && d ? item.sets[d.si] : undefined;
                if (!d || !ds || !item || item.kind !== "sets") return null;
                const dUnit = gById(item.exId)?.unit;
                const r = ds.reps ?? 0;
                const isPr = !!pr && pr.i === d.i && pr.si === d.si;
                return (
                  <div className={cn("w-full shrink-0 rounded-2xl border border-line bg-glass p-3", isPr && "mv-pr-card")} data-noswipe>
                    {isPr && (
                      <p className="mv-pr relative mb-2 flex items-center justify-center gap-2 rounded-xl px-3 py-1.5 text-sm font-bold" role="status">
                        <span className="mv-pr-burst" aria-hidden="true">{Array.from({ length: 10 }, (_, k) => <i key={k} style={{ ["--a" as string]: `${k * 36}deg` }} />)}</span>
                        <Trophy className="size-4" aria-hidden="true" />{t("Neue Bestleistung")} · {kgText(pr.kg)} kg × {pr.reps}
                      </p>
                    )}
                    {!isPr && ghostWin && ghostWin.i === d.i && ghostWin.si === d.si && (
                      <p className="mv-ghost-win mb-2 flex items-center justify-center gap-2 rounded-xl px-3 py-1.5 text-sm font-bold" role="status">
                        <Ghost className="size-4" aria-hidden="true" />{t("Letztes Mal überholt")} · +{ghostWin.pct} %
                      </p>
                    )}
                    <div className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate text-sm"><span className="text-[11px] font-semibold uppercase tracking-wider text-foreground/65">{t("Gerade geschafft")}: </span>{ds.kg != null ? `${kgText(ds.kg)} kg × ` : ""}<span className="text-lg font-semibold tabular-nums">{r}</span> {dUnit === "sek" ? "s" : dUnit === "m" ? "m" : t("Wdh.")}</span>
                      <Button variant="outline" size="icon" className="mv-hit size-10 rounded-xl" aria-label={t("Eine Wiederholung weniger")} disabled={r <= 0} onClick={() => reviseDone({ reps: Math.max(0, r - 1) })}><Minus aria-hidden="true" /></Button>
                      <Button variant="outline" size="icon" className="mv-hit size-10 rounded-xl" aria-label={t("Eine Wiederholung mehr")} onClick={() => reviseDone({ reps: r + 1 })}><Plus aria-hidden="true" /></Button>
                    </div>
                    <div className="mt-2.5" role="group" aria-label={t("Wie viele Wiederholungen wären noch gegangen?")}>
                      <p className="text-xs font-medium text-foreground/85">{t("Wie viele Wiederholungen wären noch gegangen?")}</p>
                      <div className="mt-1.5 flex gap-1">
                        {[0, 1, 2, 3, 4].map((v) => (
                          <button key={v} type="button" aria-pressed={ds.rir === v} onClick={() => reviseDone({ rir: ds.rir === v ? null : v })}
                            className={cn("mv-press h-10 flex-1 rounded-lg border text-sm font-semibold tabular-nums", ds.rir === v ? "border-primary bg-primary text-primary-foreground" : "border-line bg-background/50")}>{v === 4 ? "4+" : v}</button>
                        ))}
                      </div>
                      <p className="mv-pl-opt mt-1 text-[11px] leading-snug text-foreground/60">{t("0 = ging gar nichts mehr. Optional – hilft dem Coach, das nächste Gewicht genau zu wählen.")}</p>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
          <Button className="mv-rest-skip relative mx-auto mt-3 h-16 w-full max-w-sm shrink-0 rounded-2xl text-lg" onClick={() => setRest({ ...rest, until: Date.now() })}><SkipForward aria-hidden="true" />{phase === "switch" ? (sameGroup ? t("Weiter zur nächsten Übung") : t("Weiter zum nächsten Block")) : t("Pause überspringen")}</Button>
        </div>
      )}

      {/* Phasenwelle */}
      {wave && <div key={wave.k} className="mv-ph-wave" data-ph={wave.ph} aria-hidden="true"><span>{wave.word}</span></div>}

      {/* Ton & Stimme */}
      <Sheet open={sheet === "audio"} onClose={() => setSheet(null)} title={t("Ton & Stimme")}>
        <VoiceSettings onCoach={setCoach} onSound={setSnd} />
        {wake.supported && (
          <label className="mt-3 flex min-h-12 items-center gap-3 rounded-xl border border-line bg-sunken px-3">
            <Sun className="size-4 shrink-0 text-[oklch(.86_.15_90)]" aria-hidden="true" />
            <span className="min-w-0 flex-1 text-sm"><span className="block font-medium">{t("Bildschirm anlassen")}</span><span className="block text-xs text-foreground/70">{wake.wanted ? (wake.held ? t("Aktiv – der Bildschirm bleibt an.") : t("Wartet auf den Browser …")) : t("Aus – der Bildschirm darf ausgehen.")}</span></span>
            <Switch checked={wake.wanted} onCheckedChange={() => wake.toggle()} aria-label={t("Bildschirm anlassen")} />
          </label>
        )}
        <p className="mt-3 text-xs text-foreground/65">{t("Gilt für Büro und Studio – dieselben Einstellungen wie unter Profil › Coach & Ansagen.")}</p>
        <div className="mt-4 space-y-2 border-t border-line pt-4">
          <Button variant={mic ? "default" : "outline"} className="h-12 w-full justify-start rounded-xl" aria-pressed={mic} onClick={() => setMic(!mic)}>
            {mic ? <Mic aria-hidden="true" /> : <MicOff aria-hidden="true" />}{mic ? t("Sprachsteuerung ist an") : t("Sprachsteuerung einschalten")}
          </Button>
          <p className="text-xs text-foreground/70">{t("Sag „fertig“, „weiter“, „zurück“ oder Werte wie „80 Kilo, 8 Wiederholungen, fertig“.")}</p>
          {safeUrl(studio.music) && /^https?:/i.test(studio.music ?? "") && (
            <Button asChild variant="outline" className="h-12 w-full justify-start rounded-xl"><a href={safeUrl(studio.music)} target="_blank" rel="noopener noreferrer"><Music aria-hidden="true" />{t("Musik öffnen (neues Fenster)")}</a></Button>
          )}
        </div>
      </Sheet>

      {/* Ablauf */}
      <Sheet open={sheet === "list"} onClose={() => setSheet(null)} title={t("Ablauf")}>
        <ol className="space-y-1.5">
          {w.items.map((x, k) => {
            const xe = itemEx(x);
            return (
              <li key={k}>
                <button type="button" onClick={() => go(k)} aria-current={k === idx ? "step" : undefined}
                  className={cn("flex w-full items-center gap-3 rounded-2xl border p-2 text-left", k === idx ? "border-primary bg-primary/10" : "border-line bg-sunken/60")}>
                  {xe ? <ExercisePhoto ex={xe} compact className="aspect-[4/3] w-16 shrink-0 rounded-lg" /> : <span className="grid aspect-[4/3] w-16 place-items-center rounded-lg bg-glass text-sm font-semibold">{k + 1}</span>}
                  <span className="min-w-0 flex-1">
                    <span className={cn("block truncate font-medium", itemDone(x) && "text-foreground/60 line-through")}>{itemLabel(x)}</span>
                    <span className="block truncate text-xs text-foreground/70">{itemDetail(x)}</span>
                    {x.kind === "timed" && x.exIds.length > 1 && (
                      <span className="mt-1 block text-xs leading-snug text-foreground/80">{[...new Set(x.exIds)].map((id, j) => `${j + 1}. ${gName(gById(id))}`).join(" · ")}</span>
                    )}
                  </span>
                  {itemDone(x) && <Check className="size-5 shrink-0 text-primary" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ol>
        <div className="mt-3 flex flex-wrap gap-2">
          {onTour && <Button variant="ghost" size="sm" onClick={() => { setSheet(null); onTour(); }}>{t("Tour für diesen Bereich starten")}</Button>}
          <Button variant="outline" size="sm" onClick={() => { setSheet(null); setConfirmEnd(true); }}><Trophy aria-hidden="true" />{t("Workout beenden")}</Button>
        </div>
      </Sheet>

      {/* Gerät belegt */}
      <Sheet open={sheet === "busy"} onClose={() => setSheet(null)} title={t("Gerät belegt?")}>
        <p className="mb-3 text-sm text-foreground/80">{t("Kein Problem – wähle, wie es weitergeht. Dein Fortschritt bleibt erhalten.")}</p>
        <button type="button" disabled={laterIdx < 0} onClick={postpone}
          className="mv-press flex w-full items-center gap-3 rounded-2xl border border-primary/40 bg-primary/10 p-3 text-left disabled:opacity-50">
          <Clock className="size-6 shrink-0 text-primary" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{t("Später machen")}</span>
            <span className="block truncate text-xs text-foreground/75">{laterIdx >= 0 ? t("Erst {n}, dann zurück zu dieser Übung", { n: itemLabel(w.items[laterIdx]) }) : t("Keine weitere offene Übung")}</span>
          </span>
        </button>
        <button type="button" onClick={waitBriefly}
          className="mv-press mt-2 flex w-full items-center gap-3 rounded-2xl border border-line bg-sunken/60 p-3 text-left">
          <Hourglass className="size-6 shrink-0 text-primary" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{t("Kurz warten (2 Min)")}</span>
            <span className="block truncate text-xs text-foreground/75">{t("Kineo erinnert dich, nochmal nachzuschauen")}</span>
          </span>
        </button>
        {freeEquips.length > 1 && (
          <>
            <p className="mb-1.5 mt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground/65">{t("Was ist gerade frei?")}</p>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("Was ist gerade frei?")}>
              <button type="button" aria-pressed={!freeEq} onClick={() => setFreeEq(null)}
                className={cn("mv-press min-h-10 rounded-full border px-3.5 text-sm font-medium", !freeEq ? "border-primary bg-primary text-primary-foreground" : "border-line bg-sunken/60")}>{t("Beste Wahl")}</button>
              {freeEquips.map((q) => (
                <button key={q} type="button" aria-pressed={freeEq === q} onClick={() => setFreeEq(freeEq === q ? null : q)}
                  className={cn("mv-press min-h-10 rounded-full border px-3.5 text-sm font-medium", freeEq === q ? "border-primary bg-primary text-primary-foreground" : "border-line bg-sunken/60")}>{GEQUIP_LABEL[q][getLang() === "en" ? 1 : 0]}</button>
              ))}
            </div>
          </>
        )}
        {shownAlts.length > 0 && (
          <>
            <p className="mb-1.5 mt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground/65">{freeEq ? t("Stattdessen – {e}", { e: GEQUIP_LABEL[freeEq][getLang() === "en" ? 1 : 0] }) : t("Stattdessen – gleiche Muskeln")}</p>
            <ol className="space-y-1.5">
              {shownAlts.map((a) => {
                const kg = roundLoad(suggestKg(a.ex, sets?.lo ?? 8, sets?.hi ?? 12, sets?.rir ?? 2, sessions).kg, a.ex, studio);
                return (
                  <li key={a.ex.id}>
                    <button type="button" onClick={() => swapTo(a.ex.id)} className="mv-press flex w-full items-center gap-3 rounded-2xl border border-line bg-sunken/60 p-2 text-left">
                      <ExercisePhoto ex={a.ex} compact className="aspect-[4/3] w-16 shrink-0 rounded-lg" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{gName(a.ex)}</span>
                        <span className="block truncate text-xs text-foreground/70">
                          {GEQUIP_LABEL[a.ex.equip[0]][getLang() === "en" ? 1 : 0]}{a.sameEquip ? "" : ` · ${t("anderes Gerät")}`}
                          {a.last ? ` · ${t("Letztes Mal")} ${a.last.sets[0].kg ?? "–"}×${a.last.sets[0].reps}` : ` · ${t("neu")}`}{kg ? ` · ${kgText(kg)} kg` : ""}
                        </span>
                      </span>
                      <ChevronRight className="size-5 shrink-0 text-foreground/50" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ol>
          </>
        )}
        {onSkip && ex && (
          <button type="button" onClick={skipForever} className="mv-press mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm text-foreground/75 underline-offset-4 hover:underline">
            <EyeOff className="size-4" aria-hidden="true" />{t("Gibt es in meinem Studio nicht")}
          </button>
        )}
      </Sheet>

      {/* Anleitung & Optionen */}
      <Sheet open={sheet === "more"} onClose={() => setSheet(null)} title={gName(ex)}>
        {ex && (
          <div className="space-y-4">
            <ExercisePhoto ex={ex} motion className="aspect-[16/10] w-full rounded-2xl" />
            <p className="text-sm text-foreground/85">{gCue(ex)}</p>
            {(tempo?.kind === "reps" || gymSideText(ex)) && (
              <div className="flex flex-wrap gap-1.5 text-xs">
                {tempo?.kind === "reps" && <span className="rounded-full border border-line px-2 py-0.5">{t("Takt")}: {gymTempoText(tempo, getLang() === "en")}</span>}
                {gymSideText(ex) && <span className="rounded-full border border-line px-2 py-0.5">{t(gymSideText(ex))}</span>}
              </div>
            )}
            {GYM_PHASES[ex.id] && (
              <div>
                <p className="mb-1 text-sm font-semibold">{t("So läuft die Übung")}</p>
                <ol className="space-y-1 text-sm">{GYM_PHASES[ex.id].map((ph, k) => <li key={k} className="flex gap-2"><span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">{k + 1}</span>{getLang() === "en" ? ph.en : ph.de}</li>)}</ol>
              </div>
            )}
            <StepGraphic ex={ex} />
            <MuscleMap muscles={ex.muscles} showLegend className="mx-auto max-w-[260px]" />
            {sets && <PlateCalc kg={curKg} ex={ex} />}
            {sets && (
              <div className="flex flex-wrap gap-2 border-t border-line pt-3">
                <Button variant="outline" onClick={() => { setW({ ...w, items: w.items.map((x, j) => (j === idx && x.kind === "sets" ? { ...x, sets: [...x.sets, { kg: x.sets[x.sets.length - 1]?.kg ?? null, reps: null, rir: null }] } : x)) }); toast(t("Satz hinzugefügt")); }}><Plus aria-hidden="true" />{t("Satz hinzufügen")}</Button>
                <Button variant="outline" onClick={() => { setSheet(null); setNoteEdit(exNote); }}><Pencil aria-hidden="true" />{exNote ? t("Notiz ändern") : t("Geräte-Einstellung notieren")}</Button>
                <Button variant="outline" onClick={() => setSheet("busy")}><Repeat aria-hidden="true" />{t("Gerät belegt? Optionen")}</Button>
              </div>
            )}
            {timed && tm && <Button variant="ghost" onClick={() => { setTm(null); setSheet(null); }}><RotateCcw aria-hidden="true" />{t("Block neu starten")}</Button>}
            <Button variant="outline" className="w-full" onClick={() => { setSheet(null); setFbOpen(true); }}><MessageSquarePlus aria-hidden="true" />{t("Rückmeldung zu dieser Übung")}</Button>
          </div>
        )}
      </Sheet>

      {/* Beenden: liegt im Player selbst (über allem), damit es am Handy immer erreichbar ist */}
      {confirmEnd && (
        <div className="absolute inset-0 z-40 flex flex-col justify-end sm:items-center sm:justify-center" role="alertdialog" aria-modal="true" aria-labelledby="pe-title" aria-describedby="pe-desc"
>
          <EndKeys onClose={() => setConfirmEnd(false)} />
          <button type="button" className="absolute inset-0 bg-black/65 backdrop-blur-[2px]" aria-label={t("Weitertrainieren")} onClick={() => setConfirmEnd(false)} />
          <div className="mv-sheet-in relative w-full rounded-t-3xl border-t border-line bg-background p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl sm:max-w-md sm:rounded-3xl sm:border">
            <h2 id="pe-title" className="text-xl font-semibold">{t("Workout beenden?")}</h2>
            <p id="pe-desc" className="mt-1 text-sm text-foreground/80">{t("Erledigte Sätze werden gespeichert. Du kannst auch abbrechen, ohne zu speichern.")}</p>
            <div className="mt-4 grid gap-2">
              <Button className="h-14 rounded-2xl text-base" onClick={() => { setConfirmEnd(false); stopSpeaking(); finishWorkout(w); }}><Check aria-hidden="true" />{t("Beenden & speichern")}</Button>
              <Button autoFocus variant="outline" className="h-12 rounded-2xl" onClick={() => setConfirmEnd(false)}>{t("Weitertrainieren")}</Button>
              <Button variant="ghost" className="h-12 rounded-2xl text-destructive hover:text-destructive" onClick={() => { setConfirmEnd(false); stopSpeaking(); setActive(null); }}><Trash2 aria-hidden="true" />{t("Verwerfen, nicht speichern")}</Button>
            </div>
          </div>
        </div>
      )}
      <FeedbackSheet open={fbOpen} onOpenChange={setFbOpen} context={fbCtx} />
      {trailer && <WorkoutTrailer w={w} onDone={endTrailer} />}
      <Celebration3D open={!!cheer} variant="studio" title={t("Workout geschafft!")} subtitle={t("Stark – gleich siehst du deine Auswertung.")}
        onDone={() => { const wk = cheer; setCheer(null); if (wk) finishWorkout(wk); }} />
    </section>,
    document.body,
  );
}
