// Fokus-Player fürs Studio: Vollbild, für das Smartphone in einer Hand gebaut.
// Oben Fortschritt, Mitte Übung und aktueller Satz, unten im Daumenbereich die eine Hauptaktion.
// Satzpause und Intervalle als Vollbild-Timer, Coach-Stimme und Töne abschaltbar, Wischen wechselt die Übung.
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type React from "react";
import { toast } from "sonner";
import {
  Headphones, Music, WifiOff, EyeOff, Hourglass, Maximize2, Minimize2, Check, ChevronLeft, ChevronRight, Info, List, Mic, MicOff, Minus, Pause, Play, Plus, RotateCcw, SkipForward, Trophy, Volume2, VolumeX, X, Repeat, Trash2, Clock, Pencil, History, Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RingTimer } from "@/components/movelet-ui";
import { ExercisePhoto, MuscleMap, StepGraphic, prefetchPhotos } from "@/components/training/exercise-visual";
import { PlateCalc, useVoiceCommands, type VoiceCmd, type VoiceValues } from "@/components/training/gym-extras";
import { useAppShortcut, useShortcutScope } from "@/components/shortcut-provider";
import { stopSpeaking } from "@/lib/coach";
import { safeUrl } from "@/lib/safe-url";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import type { Tag } from "@/data/movelet";
import { gById, GEQUIP_LABEL, MOB, type GEquip } from "@/data/gym";
import { getLang } from "@/i18n";
import { autoAdjust, fitReps, perHand, rankAlternatives, roundLoad, stepLoad, loadKind, type Studio } from "@/lib/gym-studio";
import { estItem, lastPerf, suggestKg, type GymSession, type GymSet, type SetsItem, type Workout, type WItem } from "@/lib/gym-gen";
import { coachOn, gCue, gName, itemDetail, itemDone, itemEx, itemLabel, mmss, say, sound, soundOn, talkLevel, vibrate, type Active } from "@/components/training/training-shared";
import { VoiceSettings } from "@/components/training/voice-settings";
import { describeItem, holdCue, intervalLast10, intervalMid, introText, midSetCue, pushCue, restStart, restTip, tenSeconds } from "@/lib/gym-voice";

/** done: der gerade beendete Arbeitssatz (Übung i, Satz si) – in der Pause noch korrigierbar; auto: Folgegewicht stammt vom Coach. */
type Rest = { id?: number; until: number; total: number; then?: number; label: string; coach?: string; done?: { i: number; si: number; auto: boolean } };
type Tm = { k: number; phase: "work" | "rest"; until: number; left?: number };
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

function PlayerKeys({ onMain, onNext, onPrev }: { onMain: () => void; onNext: () => void; onPrev: () => void }) {
  const scope = useShortcutScope("gymplayer");
  useAppShortcut("space", onMain, { scope, description: t("Hauptaktion (Satz geschafft / Start / Pause)") });
  useAppShortcut("arrowright", onNext, { scope, description: t("Nächste Übung") });
  useAppShortcut("arrowleft", onPrev, { scope, description: t("Vorige Übung") });
  return null;
}

/** Große Zahl mit Plus/Minus – für Daumen gemacht. */
function BigStepper({ label, value, step, unit, onChange, ghost, stepFn, min = 0 }: { label: string; value: number | null; step: number; unit: string; onChange: (v: number | null) => void; ghost?: number | null; stepFn?: (base: number | null, dir: 1 | -1) => number; min?: number }) {
  const [txt, setTxt] = useState(value == null ? "" : String(value));
  useEffect(() => { setTxt(value == null ? "" : String(value)); }, [value]);
  const base = value ?? ghost ?? 0;
  const bump = (d: number) => { onChange(stepFn ? stepFn(value ?? ghost ?? null, d > 0 ? 1 : -1) : Math.max(min, Math.round((base + d) * 100) / 100)); vibrate(10); };
  return (
    <div className="min-w-0 flex-1 rounded-2xl border border-line bg-sunken/70 p-2" role="group" aria-label={label}>
      <p className="text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground/65">{label}</p>
      <div className="mt-1 flex items-center gap-1.5">
        <button type="button" onClick={() => bump(-step)} aria-label={t("{l} verringern", { l: label })}
          className="mv-press grid size-12 shrink-0 place-items-center rounded-xl border border-line bg-background/60 active:bg-primary/20 focus-visible:outline-2 focus-visible:outline-ring"><Minus className="size-5" aria-hidden="true" /></button>
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">{label}</span>
          <input inputMode="decimal" data-noswipe value={txt} placeholder={ghost != null ? String(ghost) : "–"}
            onChange={(e) => { setTxt(e.target.value); const n = parseFloat(e.target.value.replace(",", ".")); onChange(Number.isFinite(n) ? n : null); }}
            className="h-12 w-full min-w-0 rounded-xl bg-transparent text-center text-3xl font-semibold tabular-nums outline-none placeholder:text-foreground/35 focus-visible:ring-2 focus-visible:ring-ring" />
          <span className="pointer-events-none absolute bottom-0 left-0 right-0 text-center text-[10px] text-foreground/55">{unit}</span>
        </label>
        <button type="button" onClick={() => bump(step)} aria-label={t("{l} erhöhen", { l: label })}
          className="mv-press grid size-12 shrink-0 place-items-center rounded-xl border border-line bg-background/60 active:bg-primary/20 focus-visible:outline-2 focus-visible:outline-ring"><Plus className="size-5" aria-hidden="true" /></button>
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

export function FocusPlayer({ active, setActive, sessions, onFinish, exclusions, experience, equipment, skip, onSkip, onTour, studio, notes, onNote }: {
  studio: Studio; notes: Record<string, string>; onNote: (exId: string, txt: string) => void;
  onTour?: () => void; active: Active; setActive: (a: Active | null) => void; sessions: GymSession[]; onFinish: (w: Workout) => void; exclusions: Tag[]; experience: 1 | 2 | 3; equipment: GEquip[]; skip?: string[]; onSkip?: (id: string) => void;
}) {
  const { w, idx } = active;
  const it = w.items[idx];
  const [now, setNow] = useState(Date.now());
  const [saved] = useState(() => readTimers(active.startedAt, idx));
  const [rest, setRest] = useState<Rest | null>(saved?.rest ?? null);
  const [tm, setTm] = useState<Tm | null>(saved?.tm ?? null);
  const [getReady, setGetReady] = useState<number | null>(null);
  const [seg, setSeg] = useState<number | null>(saved?.seg ?? null);
  const online = useOnline();
  const [sheet, setSheet] = useState<"list" | "more" | "busy" | "audio" | null>(null);
  const [freeEq, setFreeEq] = useState<GEquip | null>(null);
  /** Foto: bekannte Übung oder ab dem ersten Arbeitssatz klein (Werte ohne Scrollen sichtbar); Tipp schaltet um. */
  const [photoBig, setPhotoBig] = useState<Record<number, boolean>>({});
  const waitRef = useRef<number | null>(null);
  useEffect(() => () => { if (waitRef.current) window.clearTimeout(waitRef.current); }, []);
  const [noteEdit, setNoteEdit] = useState<string | null>(null);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [snd, setSnd] = useState(soundOn);
  const [coach, setCoach] = useState(coachOn);
  const [mic, setMic] = useState(false);
  const [flash, setFlash] = useState(0);
  const [blockDone, setBlockDone] = useState(saved?.blockDone ?? false);
  const setW = useCallback((nw: Workout, nextIdx = idx) => setActive({ ...active, w: nw, idx: nextIdx }), [active, idx, setActive]);
  const go = useCallback((k: number) => {
    setTm(null); setSeg(null); setGetReady(null); setSheet(null); setBlockDone(false);
    setActive({ ...active, idx: Math.max(0, Math.min(w.items.length - 1, k)) });
  }, [active, setActive, w.items.length]);

  useEffect(() => { const i = window.setInterval(() => setNow(Date.now()), 200); return () => window.clearInterval(i); }, []);
  useEffect(() => () => stopSpeaking(), []);
  /* Uhren sichern, damit ein Neuladen mitten in der Pause nichts verliert */
  useEffect(() => { writeTimers({ startedAt: active.startedAt, idx, rest, tm, seg, blockDone }); }, [active.startedAt, idx, rest, tm, seg, blockDone]);
  /* Fotos des ganzen Workouts vorladen – danach geht's auch ohne Empfang */
  useEffect(() => {
    prefetchPhotos(w.items.flatMap((x) => (x.kind === "timed" ? x.exIds : [x.exId])));
  }, [w.items]);
  /* Bildschirm anlassen – und nach dem Entsperren / Zurückwechseln neu anfordern (das System gibt die Sperre dabei frei) */
  useEffect(() => {
    type Lock = { release: () => Promise<void>; released?: boolean };
    const wl = (navigator as unknown as { wakeLock?: { request: (x: "screen") => Promise<Lock> } }).wakeLock;
    if (!wl) return;
    let lock: Lock | null = null; let alive = true;
    const ask = () => { if (document.visibilityState !== "visible") return; wl.request("screen").then((l) => { if (alive) lock = l; else void l.release(); }).catch(() => undefined); };
    const onVis = () => { if (document.visibilityState === "visible" && (!lock || lock.released)) ask(); };
    ask();
    document.addEventListener("visibilitychange", onVis);
    return () => { alive = false; document.removeEventListener("visibilitychange", onVis); if (lock) void lock.release().catch(() => undefined); };
  }, []);

  const ex = it.kind === "timed" ? gById(it.exIds[(tm?.k ?? 0) % Math.max(1, it.exIds.length)]) : gById(it.exId);
  const sets = it.kind === "sets" ? it : null;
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
      note: exI ? notes[exI.id] : undefined, known: it.kind === "sets" && !!lastPerf(it.exId, sessions), talk: talkLevel(), pre: preAnnounced.current.has(idx),
    });
    if (introTimer.current) window.clearTimeout(introTimer.current);
    introTimer.current = window.setTimeout(() => { introTimer.current = null; say(txt); }, first ? 400 : 150);
  }, [idx, it, w.items, w.title, notes, sessions]);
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
      if (rest.total >= 20 && (talk !== "knapp" || wechsel) && !rest.coach) say(restStart(rest.total, wechsel), "queue");
      return;
    }
    if (restSaid.current === `${k}-s` && el >= Math.max(7, rest.total * 0.28) && restLeft > 15) {
      restSaid.current = `${k}-i`;
      if (wechsel && rest.then != null) {
        const target = w.items[rest.then]; const tex = target ? itemEx(target) : undefined;
        if (target) { say(`${t("Als Nächstes:")} ${describeItem(target, { note: tex ? notes[tex.id] : undefined, withCue: talk !== "knapp" })}`, "queue"); preAnnounced.current.add(rest.then); }
      } else if (talk !== "knapp" && sets) {
        const d = rest.done ? sets.sets[rest.done.si] : undefined;
        const askRir = !askedRir.current && !!d && !d.warm && d.rir == null;
        if (askRir) askedRir.current = true;
        say(restTip({ ex, done: sets.sets.filter((q) => q.done && !q.warm).length, total: workTotal, lastKg: last?.sets[0]?.kg, lastReps: last?.sets[0]?.reps, askRir, talk }), "queue");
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
      if (it.kind === "timed") { sound(990, 300); vibrate(120); const e0 = it.mob ? gById(it.exIds[0]) : undefined; say(e0 ? `${t("Los: {n}", { n: gName(e0) })}. ${gCue(e0)}` : t("Los!")); setTm({ k: 0, phase: "work", until: Date.now() + it.workSec * 1000 }); }
      else if (it.kind === "station") { sound(990, 300); vibrate(120); say(t("Los!")); setSeg(Date.now()); }
      return;
    }
    sound(740, 120); vibrate(30);
    const id = window.setTimeout(() => setGetReady((n) => (n == null ? null : n - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [getReady, it]);
  const tmLeft = tm ? (tm.left ?? Math.ceil((tm.until - now) / 1000)) : 0;
  const timed = it.kind === "timed" ? it : null;
  useEffect(() => {
    if (!tm || tm.left != null || !timed) return;
    const talk = talkLevel();
    if (tm.phase === "work" && timed.workSec >= 30 && !timed.mob && talk !== "knapp" && tmLeft === Math.floor(timed.workSec / 2) && lastTick.current !== -tmLeft) { lastTick.current = -tmLeft; say(timed.workSec >= 60 ? `${t("Halbzeit.")} ${intervalMid()}` : intervalMid(), "ifIdle"); }
    else if (tm.phase === "work" && timed.workSec >= 60 && talk === "knapp" && tmLeft === Math.floor(timed.workSec / 2) && lastTick.current !== -tmLeft) { lastTick.current = -tmLeft; say(t("Halbzeit.")); }
    if (tm.phase === "work" && timed.workSec >= 25 && !timed.mob && talk !== "knapp" && tmLeft === 10 && lastTick.current !== -10) { lastTick.current = -10; say(intervalLast10(), "ifIdle"); }
    if (tmLeft <= 3 && tmLeft >= 1 && lastTick.current !== tmLeft) { lastTick.current = tmLeft; sound(740, 90); }
    if (tmLeft > 0) return;
    lastTick.current = 0; vibrate(80); setFlash((f) => f + 1);
    const nextId = timed.exIds[(tm.k + 1) % Math.max(1, timed.exIds.length)];
    const sameSide = timed.mob && timed.exIds.length > 1 && nextId === timed.exIds[tm.k % timed.exIds.length];
    const nextEx = timed.exIds.length > 1 ? gName(gById(nextId)) : "";
    const mobSay = sameSide ? t("Seite wechseln.") : timed.mob && nextEx ? `${t("Als Nächstes: {n}", { n: nextEx })}. ${gCue(gById(nextId))}` : "";
    if (tm.phase === "work" && timed.restSec > 0 && tm.k < timed.rounds - 1) {
      sound(620, 220); say(mobSay || (nextEx ? t("Pause. Als Nächstes: {n}", { n: nextEx }) : t("Pause.")));
      setTm({ k: tm.k, phase: "rest", until: Date.now() + timed.restSec * 1000 });
    } else if (tm.k < timed.rounds - 1) {
      sound(990, 220); say(mobSay || (nextEx ? t("Los: {n}", { n: nextEx }) : t("Los!")));
      setTm({ k: tm.k + 1, phase: "work", until: Date.now() + timed.workSec * 1000 });
    } else {
      sound(990, 420); vibrate([150, 80, 150]); setTm(null); setBlockDone(true); say(t("Block geschafft. Stark!"));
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

  const updSet = (si: number, p: Partial<GymSet>) => {
    if (!sets) return;
    const list = sets.sets.map((s, j) => (j === si ? { ...s, ...p } : s));
    setW({ ...w, items: w.items.map((x, j) => (j === idx ? { ...sets, sets: list } : x)) });
  };
  const completeSet = (over?: VoiceValues) => {
    if (!sets || curSi < 0) return;
    const s0 = sets.sets[curSi];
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
    const nextOpen = list.findIndex((x) => !x.done);
    const nextSet = nextOpen >= 0 ? list[nextOpen] : null;
    // Supersatz: kurz rüber zur Partner-Übung
    const pIdx = sets.group ? (sets.group.endsWith("1") ? idx + 1 : idx - 1) : -1;
    const partner = pIdx >= 0 ? w.items[pIdx] : undefined;
    const partnerOpen = partner && partner.kind === "sets" && partner.group?.[0] === sets.group?.[0] && partner.sets.some((x) => !x.done);
    if (partnerOpen && !s.warm) {
      setW(nw);
      setRest({ id: Date.now(), until: Date.now() + sets.rest * 1000, total: sets.rest, then: pIdx, label: "", coach: coachNote || undefined, done });
      return;
    }
    if (nextSet) {
      const sec = s.warm ? 60 : sets.rest;
      const n = workNo(nextOpen);
      const label = nextSet.warm ? t("Nächster Aufwärmsatz. Los.") : `${t("Satz {n}: {kg}{lo} bis {hi} Wiederholungen.", { n, kg: nextSet.kg ? `${kgText(nextSet.kg)} ${t("Kilo")}, ` : "", lo: sets.lo, hi: sets.hi })} ${t("Los.")}`;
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
  const onVoice = (c: VoiceCmd | null, heard: string, vals?: VoiceValues | null) => {
    toast(t("Gehört: „{w}“", { w: heard }), { duration: 1500 });
    /* Werte ansagen: „80 Kilo, 8 Wiederholungen, 2 drin“ – mit „fertig“ dahinter wird der Satz gleich abgehakt */
    if (vals && sets && cur && !rest) {
      if (c === "fertig") { completeSet(vals); return; }
      updSet(curSi, { ...(vals.kg != null ? { kg: vals.kg } : {}), ...(vals.reps != null ? { reps: vals.reps } : {}), ...(vals.rir != null ? { rir: vals.rir } : {}) });
      vibrate(15); return;
    }
    if (c == null) return;
    if (c === "weiter") go(idx + 1);
    else if (c === "zurueck") go(idx - 1);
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
    if (Math.abs(dx) > 70 && Math.abs(dy) < 60) { vibrate(15); go(dx < 0 ? idx + 1 : idx - 1); }
  };

  const curKg = cur && !cur.warm ? cur.kg : sets?.sets.find((x) => !x.done && !x.warm)?.kg ?? null;
  const photoSmall = !!sets && !photoBig[idx] && (!!last || sets.sets.some((q) => q.done && !q.warm));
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
  const exNote = ex ? notes[ex.id] ?? "" : "";
  const kgLabel = ex?.unit === "bw" ? t("Zusatzgewicht") : perHand(ex) ? t("Gewicht je Hand") : t("Gewicht");
  const working = !!tm && tm.left == null;
  const unit = ex?.unit;

  /* Text des Hauptknopfs */
  const act = (() => {
    if (it.kind === "sets") {
      if (cur) return { label: cur.warm ? t("Aufwärmsatz geschafft") : t("Satz {n} geschafft", { n: workNo(curSi) }), icon: Check };
      return isLast ? { label: t("Training abschließen"), icon: Trophy } : { label: t("Weiter: {n}", { n: itemLabel(next!) }), icon: ChevronRight };
    }
    if (it.kind === "timed" && blockDone && !tm) return isLast ? { label: t("Training abschließen"), icon: Trophy } : { label: t("Weiter: {n}", { n: itemLabel(next!) }), icon: ChevronRight };
    if (it.kind === "timed") return !tm ? { label: t("Start"), icon: Play } : tm.left != null ? { label: t("Weiter"), icon: Play } : { label: t("Pause"), icon: Pause };
    if (seg) return { label: t("Abschnitt fertig"), icon: Check };
    if (!it.done) return { label: t("Abschnitt starten"), icon: Play };
    return isLast ? { label: t("Training abschließen"), icon: Trophy } : { label: t("Weiter: {n}", { n: itemLabel(next!) }), icon: ChevronRight };
  })();

  const talkNow = coach;
  const targetLine = sets ? [
    unit === "sek" ? t("{s} × {lo}–{hi} s", { s: workTotal, lo: sets.lo, hi: sets.hi }) : t("{s} × {lo}–{hi} Wdh.", { s: workTotal, lo: sets.lo, hi: sets.hi }),
    t("{n} in Reserve", { n: sets.rir }), t("Pause {p}", { p: mmss(sets.rest) }),
  ].join(" · ") : "";
  const head = (
    <div className="min-w-0 flex-1">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          {sets?.group && <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">{t("Supersatz {g}", { g: sets.group })}</p>}
          <h1 className="text-xl font-semibold leading-tight tracking-tight" aria-live="polite">{gName(ex)}</h1>
        </div>
        {ex && <Button variant="outline" size="icon" className="size-11 shrink-0 rounded-xl" onClick={() => setSheet("more")} aria-label={t("Anleitung und Optionen")} data-tour="tr-more"><Info aria-hidden="true" /></Button>}
      </div>
      {targetLine && <p className="mt-0.5 text-sm text-foreground/75">{targetLine}</p>}
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
        {sets && <button type="button" onClick={() => setSheet("busy")} data-tour="tr-busy" className="mv-press inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-sunken/70 px-3 text-xs font-medium"><Repeat className="size-3.5" aria-hidden="true" />{t("Belegt?")}</button>}
        {ex && exNote && <button type="button" onClick={() => setNoteEdit(exNote)} className="inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 text-xs font-medium"><Pencil className="size-3 shrink-0" aria-hidden="true" /><span className="truncate">{exNote}</span></button>}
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
    <section className={cn("mv-train mv-player fixed inset-0 z-[60] flex h-[100dvh] flex-col bg-background text-foreground", working && tm?.phase === "work" && "mv-player-work", working && tm?.phase === "rest" && "mv-player-rest")} aria-label={t("Training läuft")}>
      <PlayerKeys onMain={mainAction} onNext={() => go(idx + 1)} onPrev={() => go(idx - 1)} />
      {/* Kopfzeile: nur Beenden, Stand, Ton und Ablauf */}
      <header className="relative z-10 shrink-0 px-3 pt-[calc(0.5rem+env(safe-area-inset-top))]" data-tour="tr-progress">
        <div className="flex gap-1" aria-hidden="true">
          {w.items.map((x, k) => (
            <span key={k} className={cn("h-1.5 flex-1 overflow-hidden rounded-full bg-track", k === idx && "ring-1 ring-primary/50")}>
              <span className={cn("block h-full rounded-full bg-primary transition-[width] duration-500", k === idx && !itemDone(x) && "mv-pulse-soft")}
                style={{ width: itemDone(x) || k < idx ? "100%" : k === idx && x.kind === "sets" ? `${(x.sets.filter((s) => s.done).length / x.sets.length) * 100}%` : k === idx && tm && x.kind === "timed" ? `${((tm.k + (tm.phase === "rest" ? 1 : 0.5)) / x.rounds) * 100}%` : "0%" }} />
            </span>
          ))}
        </div>
        <div className="mt-1.5 flex items-center gap-1">
          <Button variant="ghost" size="icon" className="size-11" onClick={() => setConfirmEnd(true)} aria-label={t("Training beenden")}><X aria-hidden="true" /></Button>
          <div className="min-w-0 flex-1 text-center">
            <p className="text-sm font-semibold tabular-nums">{mmss(elapsed)} · {t("Übung {a} von {b}", { a: idx + 1, b: w.items.length })}</p>
            {!online && <p className="mx-auto mt-0.5 inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300" role="status"><WifiOff className="size-3" aria-hidden="true" />{t("Offline – dein Training läuft weiter")}</p>}
          </div>
          <span className="flex items-center" data-tour="tr-voice">
            {mic && <Button variant="ghost" size="icon" className={cn("size-11 text-primary", listening && "mv-mic-live")} aria-pressed={mic} aria-label={t("Sprachsteuerung aus")} onClick={() => setMic(false)}><Mic aria-hidden="true" /></Button>}
            <Button variant="ghost" size="icon" className={cn("size-11", talkNow && "text-primary")} onClick={() => setSheet("audio")} aria-label={t("Ton, Stimme und Sprachsteuerung")}>
              {talkNow ? <Headphones aria-hidden="true" /> : snd ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
            </Button>
            <Button variant="ghost" size="icon" className="size-11" onClick={() => setSheet("list")} aria-label={t("Ablauf anzeigen")}><List aria-hidden="true" /></Button>
          </span>
        </div>
      </header>

      {/* Inhalt: eine Übung, ein Satz – alles Weitere hinter „i“ */}
      <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-3" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div key={idx} className="mv-player-in mx-auto w-full max-w-xl space-y-3 pt-1">
          {/* Übung */}
          {it.kind !== "timed" && (
            <div className="flex items-start gap-3">
              {ex && (
                <button type="button" onClick={() => setPhotoBig((m) => ({ ...m, [idx]: photoSmall }))} aria-pressed={!photoSmall} aria-label={photoSmall ? t("Foto groß") : t("Foto klein")}
                  className={cn("mv-press relative shrink-0 overflow-hidden rounded-2xl transition-[width] duration-300", photoSmall ? "w-24" : "w-full")} data-tour="tr-photo">
                  <ExercisePhoto ex={ex} compact={photoSmall} className={cn("w-full", photoSmall ? "aspect-square" : "aspect-[16/10]")} />
                  <span className="absolute bottom-1 right-1 grid size-6 place-items-center rounded-full bg-black/55 text-white">{photoSmall ? <Maximize2 className="size-3" aria-hidden="true" /> : <Minimize2 className="size-3" aria-hidden="true" />}</span>
                </button>
              )}
              {photoSmall && head}
            </div>
          )}
          {it.kind !== "timed" && !photoSmall && head}

          {/* Sätze */}
          {sets && (cur ? (
            <div className={cn("space-y-2.5 rounded-3xl border border-primary/40 bg-primary/[0.06] p-3", flash && "mv-set-pop")} key={`cur-${curSi}`} data-tour="tr-sets">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-base font-semibold">{cur.warm ? t("Aufwärmsatz") : t("Satz {n} von {m}", { n: workNo(curSi), m: workTotal })}{cur.warm && <span className="text-sm font-normal text-foreground/70"> · {t("locker")}</span>}</p>
                {lastSame && <button type="button" className="mv-press inline-flex min-h-8 items-center gap-1 rounded-full px-2 text-xs text-foreground/75" data-noswipe
                  onClick={() => { updSet(curSi, { kg: lastSame.kg, reps: lastSame.reps }); vibrate(10); }} aria-label={t("Werte vom letzten Mal übernehmen")}><History className="size-3.5" aria-hidden="true" />{t("Letztes Mal")} {lastSame.kg ?? "–"}×{lastSame.reps}</button>}
              </div>
              <div className="flex gap-2">
                {(unit === "kg" || unit === "bw") && <BigStepper label={kgLabel} unit="kg" value={cur.kg} step={ex?.step || 2.5} onChange={(v) => updSet(curSi, { kg: v })} ghost={unit === "bw" ? 0 : null}
                  min={unit === "bw" ? -60 : 0} stepFn={loadKind(ex) ? (b, d) => stepLoad(b, d, ex, studio) : undefined} />}
                <BigStepper label={unit === "sek" ? t("Sekunden") : unit === "m" ? t("Meter") : t("Wiederholungen")} unit={unit === "sek" ? "s" : unit === "m" ? "m" : t("Wdh.")}
                  value={cur.reps} ghost={repsGhost} step={unit === "m" ? 10 : unit === "sek" ? 5 : 1} onChange={(v) => updSet(curSi, { reps: v })} />
              </div>
              {fit != null ? (
                <p className="flex items-start gap-1.5 text-xs leading-snug text-foreground/85" aria-live="polite">
                  <Sparkles className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
                  {t("Mit {kg} kg statt {p} kg: Ziel etwa {r} Wdh. – gleiche Anstrengung.", { kg: kgText(cur.kg), p: kgText(sets.suggestKg), r: fit })}
                  <button type="button" className="ml-auto shrink-0 font-semibold text-primary underline-offset-2 hover:underline" data-noswipe onClick={() => { updSet(curSi, { kg: sets.suggestKg ?? null }); vibrate(10); }}>{t("Vorschlag")}: {kgText(sets.suggestKg)} kg</button>
                </p>
              ) : unit === "bw" && !cur.warm ? <p className="text-[11px] text-foreground/65">{t("Minus = Unterstützung (z. B. −20 kg an der Maschine)")}</p> : null}
            </div>
          ) : (
            <div className="mv-set-pop rounded-3xl border border-primary/50 bg-primary/10 p-4 text-center">
              <Trophy className="mx-auto size-8 text-primary" aria-hidden="true" />
              <p className="mt-1 text-lg font-semibold">{t("Übung geschafft!")}</p>
              {next && <p className="text-sm text-foreground/80">{t("Als Nächstes")}: {itemLabel(next)}</p>}
            </div>
          ))}
          {sets && (
            <ol className="flex flex-wrap gap-1.5" aria-label={t("Sätze")}>
              {sets.sets.map((s, si) => (
                <li key={si}>
                  <button type="button" onClick={() => { if (s.done) { updSet(si, { done: false }); toast(t("Satz wieder geöffnet")); } }}
                    disabled={!s.done} aria-current={si === curSi ? "step" : undefined}
                    className={cn("flex min-w-[58px] flex-col items-center rounded-xl border px-2 py-1 text-xs tabular-nums",
                      s.done ? "border-primary/50 bg-primary/15" : si === curSi ? "border-primary bg-background ring-2 ring-primary/40" : "border-line bg-sunken text-foreground/60")}>
                    <span className="text-[10px] font-semibold uppercase">{s.warm ? "W" : `${t("Satz")} ${workNo(si)}`}</span>
                    <span className="font-semibold">{s.done ? `${s.kg ?? "–"}×${s.reps ?? "–"}` : s.kg ? `${s.kg} kg` : "–"}</span>
                  </button>
                </li>
              ))}
            </ol>
          )}

          {/* Intervalle */}
          {timed && (
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                {ex && <div className="w-24 shrink-0 overflow-hidden rounded-2xl" data-tour="tr-photo"><ExercisePhoto ex={ex} compact className="aspect-square w-full" /></div>}
                <div className="min-w-0 flex-1">
                  <h1 className="text-xl font-semibold leading-tight tracking-tight" aria-live="polite">{timed.title}</h1>
                  <p className="mt-0.5 text-sm text-foreground/80">{gName(ex)}{timed.mob && ex && MOB[ex.id]?.side ? ` · ${(tm?.k ?? 0) % Math.max(1, timed.exIds.length) === timed.exIds.indexOf(ex.id) ? t("Seite 1") : t("Seite 2")}` : ""}</p>
                  {timed.mob && ex && <p className="mt-0.5 text-xs text-foreground/75">{gCue(ex)}</p>}
                </div>
                {ex && <Button variant="outline" size="icon" className="size-11 shrink-0 rounded-xl" onClick={() => setSheet("more")} aria-label={t("Anleitung und Optionen")} data-tour="tr-more"><Info aria-hidden="true" /></Button>}
              </div>
              <div className="flex flex-col items-center">
                <RingTimer left={tm ? tmLeft : timed.workSec} total={tm ? (tm.phase === "work" ? timed.workSec : timed.restSec) : timed.workSec} size={210}>
                  <span className="block text-6xl font-semibold leading-none tabular-nums">{mmss(tm ? tmLeft : timed.workSec)}</span>
                  <span className={cn("mt-1 block text-xs font-bold uppercase tracking-[0.2em]", tm?.phase === "rest" ? "text-sky-400" : "text-primary")}>{!tm ? t("bereit") : tm.left != null ? t("pausiert") : tm.phase === "work" ? t("Belastung") : t("Pause")}</span>
                  {timed.rounds > 1 && <span className="mt-0.5 block text-sm tabular-nums text-foreground/75">{t("Runde {a}/{b}", { a: (tm?.k ?? 0) + 1, b: timed.rounds })}</span>}
                </RingTimer>
                {timed.exIds.length > 1 && timed.rounds > 1 && <p className="mt-2 text-center text-sm text-foreground/75">{t("Als Nächstes")}: {gName(gById(timed.exIds[((tm?.k ?? 0) + 1) % timed.exIds.length]))}</p>}
              </div>
              {timed.list ? (
                <ol className="space-y-1 text-sm">
                  {timed.list.map((x, k) => <li key={x} className={cn("rounded-lg border px-2.5 py-1.5", timed.rounds > 1 && k === (tm?.k ?? 0) % timed.list!.length ? "border-primary bg-primary/15 font-semibold" : "border-line bg-sunken")}>{x}</li>)}
                </ol>
              ) : !tm && timed.note ? <p className="text-center text-sm leading-snug text-foreground/80">{timed.note}</p> : null}
            </div>
          )}

          {/* Hyrox-Abschnitt */}
          {it.kind === "station" && (
            <div className="space-y-3">
              <ol className="grid grid-cols-2 gap-2">
                <li className="rounded-2xl border border-line bg-sunken p-3"><p className="text-[11px] font-semibold uppercase tracking-wider text-foreground/65">1 · {t("Laufen")}</p><p className="text-2xl font-semibold tabular-nums">{it.runM} m</p></li>
                <li className="rounded-2xl border border-primary/40 bg-primary/10 p-3"><p className="truncate text-[11px] font-semibold uppercase tracking-wider text-foreground/65">2 · {gName(ex)}</p><p className="text-2xl font-semibold tabular-nums">{it.amount} {it.unit}</p>{it.load && <p className="text-xs">{it.load}</p>}</li>
              </ol>
              <p className="text-center text-6xl font-semibold tabular-nums" aria-live="off">{seg ? mmss((now - seg) / 1000) : it.splitSec ? mmss(it.splitSec) : "0:00"}</p>
            </div>
          )}
        </div>

        {/* 3-2-1 */}
        {getReady != null && getReady > 0 && (
          <div className="absolute inset-0 z-20 grid place-items-center bg-background/80 backdrop-blur-sm" aria-live="assertive">
            <span key={getReady} className="mv-count-pop text-[9rem] font-bold leading-none text-primary tabular-nums">{getReady}</span>
          </div>
        )}
      </div>

      {/* Hauptaktion im Daumenbereich – immer sichtbar */}
      <footer className="relative z-10 shrink-0 border-t border-line bg-background/95 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-2.5 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center gap-2">
          <Button variant="outline" size="icon" className="size-14 shrink-0 rounded-2xl" onClick={() => go(idx - 1)} disabled={idx === 0} aria-label={t("Vorige Übung")}><ChevronLeft className="size-6" aria-hidden="true" /></Button>
          <button type="button" onClick={mainAction} data-tour="tr-done"
            className={cn("mv-press mv-cta relative flex h-16 min-w-0 flex-1 items-center justify-center gap-2 overflow-hidden rounded-2xl bg-primary px-4 text-lg font-semibold text-primary-foreground shadow-[0_10px_30px_-10px_var(--primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              working && tm?.phase === "work" && "bg-foreground text-background")}>
            <span className="mv-shine" aria-hidden="true" /><act.icon className="size-6 shrink-0" aria-hidden="true" /><span className="truncate">{act.label}</span>
          </button>
          <Button variant="outline" size="icon" className="size-14 shrink-0 rounded-2xl" onClick={() => (isLast ? setConfirmEnd(true) : go(idx + 1))} aria-label={isLast ? t("Training beenden") : t("Nächste Übung")}>{isLast ? <Trophy className="size-6" aria-hidden="true" /> : <SkipForward className="size-6" aria-hidden="true" />}</Button>
        </div>
      </footer>

      {/* Satzpause als Vollbild: Uhr, was als Nächstes kommt, kurz nachtragen, großer Weiter-Knopf unten */}
      {rest && (
        <div role="timer" aria-live="polite" className="mv-rest-in absolute inset-0 z-20 flex flex-col bg-background/95 px-5 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-xl">
          <span className="pointer-events-none absolute left-1/2 top-1/3 size-[70vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary opacity-20 blur-[80px]" aria-hidden="true" />
          <div className="relative mx-auto flex min-h-0 w-full max-w-sm flex-1 flex-col items-center justify-center gap-4 overflow-y-auto">
            <p className="text-sm font-bold uppercase tracking-[0.24em] text-primary">{rest.then != null && rest.then !== idx ? t("Wechsel") : t("Satzpause")}</p>
            <RingTimer left={Math.max(0, restLeft)} total={rest.total} size={200}>
              <span className="block text-6xl font-semibold leading-none tabular-nums">{mmss(restLeft)}</span>
            </RingTimer>
            <div className="flex w-full gap-2">
              <Button variant="outline" className="h-11 flex-1 rounded-xl" onClick={() => setRest({ ...rest, until: Math.max(Date.now() + 3000, rest.until - 15_000) })}>−15 s</Button>
              <Button variant="outline" className="h-11 flex-1 rounded-xl" onClick={() => setRest({ ...rest, until: rest.until + 15_000, total: rest.total + 15 })}>+15 s</Button>
            </div>
            {(() => {
              const target = rest.then != null ? w.items[rest.then] : it;
              const tex = target ? itemEx(target) : undefined;
              const ns = target && target.kind === "sets" ? target.sets.find((s) => !s.done) : null;
              return target ? (
                <div className="flex w-full items-center gap-3 rounded-2xl border border-line bg-glass p-2.5">
                  {tex && <ExercisePhoto ex={tex} compact className="aspect-square w-16 shrink-0 rounded-xl" />}
                  <div className="min-w-0 text-left">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground/65">{t("Als Nächstes")}</p>
                    <p className="truncate font-semibold">{itemLabel(target)}</p>
                    <p className="truncate text-sm text-foreground/80">{ns ? `${ns.warm ? t("Aufwärmsatz") : t("Satz {n}", { n: target.kind === "sets" ? target.sets.filter((x, j) => !x.warm && j <= target.sets.indexOf(ns)).length : 1 })}${ns.kg ? ` · ${kgText(ns.kg)} kg` : ""}${target.kind === "sets" ? ` · ${target.lo}–${target.hi}` : ""}` : itemDetail(target)}</p>
                    {tex && notes[tex.id] && rest.then != null && rest.then !== idx && <p className="truncate text-xs text-primary">{notes[tex.id]}</p>}
                  </div>
                </div>
              ) : null;
            })()}
            {rest.coach && (
              <p className="flex w-full items-start gap-1.5 rounded-2xl border border-primary/40 bg-primary/10 px-3 py-2 text-sm leading-snug" aria-live="polite">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{rest.coach}
              </p>
            )}
            {(() => {
              const d = rest.done; const item = d ? w.items[d.i] : undefined;
              const ds = item && item.kind === "sets" && d ? item.sets[d.si] : undefined;
              if (!d || !ds || !item || item.kind !== "sets") return null;
              const dUnit = gById(item.exId)?.unit;
              const r = ds.reps ?? 0;
              return (
                <div className="w-full rounded-2xl border border-line bg-glass p-3" data-noswipe>
                  <div className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-sm"><span className="text-[11px] font-semibold uppercase tracking-wider text-foreground/65">{t("Gerade")}: </span>{ds.kg != null ? `${kgText(ds.kg)} kg × ` : ""}<span className="text-lg font-semibold tabular-nums">{r}</span> {dUnit === "sek" ? "s" : dUnit === "m" ? "m" : t("Wdh.")}</span>
                    <Button variant="outline" size="icon" className="size-10 rounded-xl" aria-label={t("Eine Wiederholung weniger")} disabled={r <= 0} onClick={() => reviseDone({ reps: Math.max(0, r - 1) })}><Minus aria-hidden="true" /></Button>
                    <Button variant="outline" size="icon" className="size-10 rounded-xl" aria-label={t("Eine Wiederholung mehr")} onClick={() => reviseDone({ reps: r + 1 })}><Plus aria-hidden="true" /></Button>
                  </div>
                  <div className="mt-2 flex items-center gap-2" role="group" aria-label={t("Wie viele wären noch gegangen?")}>
                    <span className="shrink-0 text-xs text-foreground/75">{t("Noch drin")}</span>
                    <div className="flex flex-1 gap-1">
                      {[0, 1, 2, 3, 4].map((v) => (
                        <button key={v} type="button" aria-pressed={ds.rir === v} onClick={() => reviseDone({ rir: ds.rir === v ? null : v })}
                          className={cn("mv-press h-10 flex-1 rounded-lg border text-sm font-semibold tabular-nums", ds.rir === v ? "border-primary bg-primary text-primary-foreground" : "border-line bg-background/50")}>{v === 4 ? "4+" : v}</button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
          <Button className="relative mx-auto mt-3 h-16 w-full max-w-sm shrink-0 rounded-2xl text-lg" onClick={() => setRest({ ...rest, until: Date.now() })}><SkipForward aria-hidden="true" />{t("Pause überspringen")}</Button>
        </div>
      )}

      {/* Ton & Stimme */}
      <Sheet open={sheet === "audio"} onClose={() => setSheet(null)} title={t("Ton & Stimme")}>
        <VoiceSettings onCoach={setCoach} onSound={setSnd} />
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
                  </span>
                  {itemDone(x) && <Check className="size-5 shrink-0 text-primary" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ol>
        <div className="mt-3 flex flex-wrap gap-2">
          {onTour && <Button variant="ghost" size="sm" onClick={() => { setSheet(null); onTour(); }}>{t("Tour für diesen Bereich starten")}</Button>}
          <Button variant="outline" size="sm" onClick={() => { setSheet(null); setConfirmEnd(true); }}><Trophy aria-hidden="true" />{t("Training beenden")}</Button>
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
            <ExercisePhoto ex={ex} className="aspect-[16/10] w-full rounded-2xl" />
            <p className="text-sm text-foreground/85">{gCue(ex)}</p>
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
          </div>
        )}
      </Sheet>

      <Dialog open={confirmEnd} onOpenChange={setConfirmEnd}>
        <DialogContent className="mv-train">
          <DialogHeader><DialogTitle>{t("Training beenden?")}</DialogTitle><DialogDescription>{t("Erledigte Sätze werden gespeichert. Du kannst auch abbrechen, ohne zu speichern.")}</DialogDescription></DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="ghost" onClick={() => { setConfirmEnd(false); stopSpeaking(); setActive(null); }}><Trash2 aria-hidden="true" />{t("Verwerfen")}</Button>
            <Button variant="outline" onClick={() => setConfirmEnd(false)}>{t("Weitertrainieren")}</Button>
            <Button onClick={() => { setConfirmEnd(false); stopSpeaking(); onFinish(w); }}><Check aria-hidden="true" />{t("Beenden & speichern")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>,
    document.body,
  );
}
