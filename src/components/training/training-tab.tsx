// Trainingsmodus: Ad-hoc-Workouts fürs Fitnessstudio – getrennt von den Bewegungspausen.
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Check, ChevronLeft, ChevronRight, ChevronUp, ChevronDown, Compass, GripVertical, Dumbbell, Flame, HeartPulse, Minus, Play, Plus, Shuffle, Sparkles, Timer, Trash2, Trophy, X, Zap, Shield, Activity, Pause, SkipForward, Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Eyebrow, Panel, RingTimer, Segmented, Toggle, ToggleGroupField } from "@/components/movelet-ui";
import { ExerciseDetail, ExercisePhoto, GymLibrary, MuscleMap, StepGraphic } from "@/components/training/exercise-visual";
import { MuscleExplorer, PlateCalc, ProgressChart, useVoiceCommands, VoiceButton, type VoiceCmd } from "@/components/training/gym-extras";
import { beep } from "@/lib/coach";
import { readGymEvents, writeGymEvents, adjustWorkout, blockPhase, intensityFor, readinessEffect, readinessToday, refreshWorkout } from "@/lib/gym-plan";
import { BlockPanel, ErgBenchFields, ReadinessStrip, SavedWorkouts } from "@/components/training/plan-panels";
import { GymScheduler } from "@/components/training/gym-scheduler";
import { t, getLang, locale } from "@/i18n";
import { cn } from "@/lib/utils";
import type { Tag } from "@/data/movelet";
import { ALL_GEQUIP, GEQUIP_LABEL, MUSCLE_LABEL, gById, type GEquip, type GymEx, type Muscle } from "@/data/gym";
import {
  alternatives, muscleWorkout, CORE_FORMATS, e1rm, estItem, FOCUS_LABEL, generateWorkout, GOAL_LABEL, HIIT_FORMATS, HYROX_MODES, lastPerf, STRENGTH_FORMATS, suggestFocus, suggestKg, VARIANT_LABEL, weeklySets,
  type GFocus, type GGoal, type GymSession, type GymSet, type SetsItem, type Workout, type WItem,
} from "@/lib/gym-gen";

import { GYM_DEFAULT, type GymPrefs, type GymStore } from "@/lib/gym-store";
export { GYM_DEFAULT, type GymPrefs, type GymStore };

const ACTIVE_KEY = "movelet:gymActive";
interface Active { w: Workout; idx: number; startedAt: number }
const readActive = (): Active | null => { try { const a = JSON.parse(localStorage.getItem(ACTIVE_KEY) ?? "null"); return a && a.w && Array.isArray(a.w.items) ? a : null; } catch { return null; } };

const gName = (ex?: GymEx) => (ex ? (getLang() === "en" ? ex.en : ex.de) : "");
const gCue = (ex?: GymEx) => (ex ? (getLang() === "en" ? ex.cueEn : ex.cueDe) : "");
const eqLabel = (q: GEquip) => GEQUIP_LABEL[q][getLang() === "en" ? 1 : 0];
const muLabel = (m: Muscle) => MUSCLE_LABEL[m][getLang() === "en" ? 1 : 0];
const mmss = (sec: number) => `${Math.floor(Math.max(0, sec) / 60)}:${String(Math.floor(Math.max(0, sec) % 60)).padStart(2, "0")}`;
const vibrate = (p: number | number[]) => { if (localStorage.getItem("movelet:haptics") === "0") return; try { navigator.vibrate?.(p); } catch { /* nicht unterstützt */ } };
const sound = (f: number, ms: number) => { if (localStorage.getItem("movelet:sound") !== "0") beep(f, ms); };

const GOALS: { id: GGoal; icon: typeof Zap; desc: string; glow: string }[] = [
  { id: "aufbau", icon: Dumbbell, desc: "8–12 Wdh., Muskelmasse", glow: "linear-gradient(135deg,#ff6b6b,#ff2d6f)" },
  { id: "kraft", icon: Trophy, desc: "4–6 Wdh., schwere Grundübungen", glow: "linear-gradient(135deg,#ff9f43,#ff4d4d)" },
  { id: "fitness", icon: Activity, desc: "10–15 Wdh., kurze Pausen", glow: "linear-gradient(135deg,#5ee7ff,#3b82f6)" },
  { id: "hiit", icon: Flame, desc: "Intervalle am Gerät", glow: "linear-gradient(135deg,#ffd166,#ff6b35)" },
  { id: "hyrox", icon: Timer, desc: "8 Stationen + Laufen", glow: "linear-gradient(135deg,#c084fc,#6366f1)" },
  { id: "core", icon: Shield, desc: "Rumpfkraft & Stabilität", glow: "linear-gradient(135deg,#34d399,#0ea5e9)" },
];
const HEALTH_Q = [
  "Hat dir eine Ärztin oder ein Arzt gesagt, dass du eine Herzerkrankung oder Bluthochdruck hast?",
  "Hast du in Ruhe, im Alltag oder beim Sport Schmerzen in der Brust?",
  "Hast du in den letzten 12 Monaten wegen Schwindel das Gleichgewicht oder das Bewusstsein verloren?",
  "Wurde bei dir eine andere chronische Erkrankung festgestellt?",
  "Nimmst du verschreibungspflichtige Medikamente wegen einer chronischen Erkrankung?",
  "Hast du ein Knochen-, Gelenk- oder Weichteilproblem, das durch mehr Training schlimmer werden könnte?",
  "Hat man dir geraten, nur unter ärztlicher Aufsicht zu trainieren?",
];

export function TrainingTab({ gym, setGym, exclusions, experience, onTour, calendarOn = false, onCalendarEnable }: {
  calendarOn?: boolean; onCalendarEnable?: (v: boolean) => void;
  gym: GymStore; setGym: (fn: (g: GymStore) => GymStore) => void; exclusions: Tag[]; experience: 1 | 2 | 3; onTour?: () => void;
}) {
  const prefs = gym.prefs;
  const setPrefs = (p: Partial<GymPrefs>) => setGym((g) => ({ ...g, prefs: { ...g.prefs, ...p } }));
  const restricted = !!gym.health?.flags && !gym.health?.cleared;
  const sugg = useMemo(() => suggestFocus(gym.sessions), [gym.sessions]);
  const [active, setActive] = useState<Active | null>(readActive);
  const [preview, setPreview] = useState<Workout | null>(null);
  const [healthOpen, setHealthOpen] = useState(false);
  const [eqOpen, setEqOpen] = useState(false);
  const [summary, setSummary] = useState<{ w: Workout; startedAt: number } | null>(null);
  // Einmalige Übernahme früher nur lokal gemerkter Studio-Termine in den synchronisierten Speicher
  useEffect(() => {
    const local = readGymEvents();
    if (Object.keys(local).length) { setGym((g) => ({ ...g, events: { ...local, ...g.events } })); writeGymEvents({}); }
  }, [setGym]);
  useEffect(() => { if (active) localStorage.setItem(ACTIVE_KEY, JSON.stringify(active)); else localStorage.removeItem(ACTIVE_KEY); }, [active]);

  const goal: GGoal = restricted && (prefs.goal === "hiit" || prefs.goal === "hyrox") ? "fitness" : prefs.goal;
  const phase = useMemo(() => blockPhase(gym.block), [gym.block]);
  const ready = readinessToday(gym.readiness);
  const readyEff = useMemo(() => readinessEffect(ready), [ready]);
  const effIntensity = restricted ? "locker" : intensityFor(prefs.intensity, phase, readyEff);
  const adjust = (w: Workout) => adjustWorkout(w, { phase, readiness: readyEff, erg: prefs.erg, sessions: gym.sessions });
  const build = () => {
    const focus: GFocus = prefs.focus === "auto" ? sugg.focus : prefs.focus;
    const pref = prefs.variants?.[goal] ?? "auto";
    // Im Hyrox-Block bestimmt die Phase die Trainingsart, solange „Abwechselnd“ gewählt ist
    const variant = goal === "hyrox" && pref === "auto" && phase?.hyroxVariant && !(restricted && phase.hyroxVariant === "simulation") ? phase.hyroxVariant : pref;
    return adjust(generateWorkout({ goal, focus, minutes: prefs.minutes, intensity: effIntensity, level: experience,
      equipment: prefs.equipment, exclusions, sessions: gym.sessions, seed: Math.floor(Math.random() * 1e6), hyroxDiv: prefs.hyroxDiv, variant }));
  };
  const create = () => { if (!gym.health) { setHealthOpen(true); return; } setPreview(build()); };
  const start = (w: Workout) => { setActive({ w, idx: 0, startedAt: Date.now() }); setPreview(null); setGym((g) => ({ ...g, last: w })); };
  const startSaved = (w: Workout) => { if (!gym.health) { setHealthOpen(true); return; } setPreview(adjust(refreshWorkout(w, gym.sessions))); window.setTimeout(() => document.getElementById("tr-preview")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); };
  const saveWorkout = (w: Workout) => {
    setGym((g) => ({ ...g, saved: [...(g.saved ?? []).filter((x) => x.name !== w.title), { id: `S-${Date.now().toString(36)}`, name: w.title, at: new Date().toISOString(), w }].slice(-12) }));
    toast.success(t("Als Favorit gespeichert"));
  };

  if (active) return <GymPlayer onTour={onTour} active={active} setActive={setActive} sessions={gym.sessions} exclusions={exclusions} experience={experience} equipment={prefs.equipment}
    onFinish={(w) => { setSummary({ w, startedAt: active.startedAt }); setActive(null); }} />;

  return (
    <section aria-labelledby="tr-h" className="mv-train mx-auto max-w-6xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Eyebrow>{t("Trainingsmodus · Fitnessstudio")}</Eyebrow>
          <h1 id="tr-h" className="mv-page-title">{t("Training")}</h1>
        </div>
        <div className="flex items-center gap-3">
          <p className="max-w-md text-sm text-foreground/75">{t("Getrennt von deinen Bewegungspausen: eigene Planung, eigener Verlauf.")}</p>
          {onTour && <Button variant="outline" size="sm" onClick={onTour}><Compass aria-hidden="true" />{t("Tour")}</Button>}
        </div>
      </div>

      {/* Bento: Empfehlung + Wochenstand */}
      <div className="mv-bento grid gap-3 lg:grid-cols-3">
        <div data-tour="tr-reco" className="mv-glow-card relative overflow-hidden rounded-3xl border border-line bg-glass p-5 lg:col-span-2 md:p-6">
          <span className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-primary opacity-25 blur-3xl" aria-hidden="true" />
          <Eyebrow>{t("Empfohlen für heute")}</Eyebrow>
          <p className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">
            {t(GOAL_LABEL[goal])}{(goal === "kraft" || goal === "aufbau" || goal === "fitness") ? ` · ${t(FOCUS_LABEL[prefs.focus === "auto" ? sugg.focus : prefs.focus])}` : ""} · {prefs.minutes} {t("Min")}
          </p>
          <p className="mt-1 text-sm text-foreground/80">{phase ? `${t("Block")}: ${phase.label} · ` : ""}{sugg.reason}</p>
          <div className="mt-3"><ReadinessStrip value={ready} onChange={(r) => setGym((g) => ({ ...g, readiness: r }))} /></div>
          {restricted && <p className="mt-2 rounded-lg border border-[var(--mv-warn)]/60 bg-[var(--mv-warn)]/10 px-3 py-2 text-xs">{t("Laut Gesundheits-Check: nur lockere Einheiten, kein HIIT und keine Hyrox-Simulation – bitte vorher ärztlich abklären.")}</p>}
          {!gym.health && <p className="mt-2 text-xs text-foreground/75">{t("Vor dem ersten Training fragt Kineo einmalig 7 kurze Gesundheitsfragen.")}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button className="mv-cta h-12 rounded-xl text-base" onClick={create}><span className="mv-shine" aria-hidden="true" /><Sparkles aria-hidden="true" />{t("Workout erstellen")}</Button>
            <Button variant="outline" className="h-12 rounded-xl" onClick={() => { if (!gym.health) { setHealthOpen(true); return; } start(build()); }}><Play aria-hidden="true" />{t("Sofort starten")}</Button>
          </div>
          <div className="mt-3"><SavedWorkouts saved={gym.saved ?? []} last={gym.last} onStart={startSaved} onDelete={(id) => setGym((g) => ({ ...g, saved: (g.saved ?? []).filter((x) => x.id !== id) }))} /></div>
        </div>
        <WeekPanel sessions={gym.sessions} />
      </div>

      <BlockPanel block={gym.block} goal={goal} onChange={(b) => setGym((g) => ({ ...g, block: b }))} />
      {onCalendarEnable && <GymScheduler enabled={calendarOn} onEnable={onCalendarEnable} minutes={prefs.minutes} title={t(GOAL_LABEL[goal])}
        events={gym.events ?? {}} onEvents={(fn) => setGym((g) => ({ ...g, events: fn(g.events ?? {}) }))} />}

      {/* Zusammenstellen */}
      <Panel className="space-y-5 p-5" data-tour="tr-config">
        <fieldset>
          <legend className="mb-2"><Eyebrow>{t("Ziel")}</Eyebrow></legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {GOALS.map((g) => {
              const dis = restricted && (g.id === "hiit" || g.id === "hyrox");
              const on = prefs.goal === g.id;
              return (
                <button key={g.id} type="button" disabled={dis} aria-pressed={on} onClick={() => setPrefs({ goal: g.id })}
                  className={cn("mv-press relative flex flex-col items-start gap-1.5 overflow-hidden rounded-2xl border p-3 text-left focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-40",
                    on ? "border-primary bg-primary/10 shadow-[0_0_24px_-10px_var(--primary)]" : "border-line bg-sunken hover:border-line-strong")}>
                  <span className="grid size-9 place-items-center rounded-xl text-white" style={{ background: g.glow }} aria-hidden="true"><g.icon className="size-5" /></span>
                  <span className="font-semibold leading-tight">{t(GOAL_LABEL[g.id])}</span>
                  <span className="text-[11px] leading-snug text-foreground/75">{t(g.desc)}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
        <div className="grid gap-4 lg:grid-cols-2">
          <Segmented label={t("Dauer (Minuten)")} value={prefs.minutes} onChange={(m) => setPrefs({ minutes: m })} options={[20, 30, 45, 60, 75, 90, 120].map((m) => ({ value: m, label: String(m) }))} />
          <Segmented label={t("Intensität")} value={restricted ? "locker" : prefs.intensity} onChange={(v) => { if (!restricted) setPrefs({ intensity: v }); }}
            options={[{ value: "locker", label: t("Locker") }, { value: "normal", label: t("Normal") }, { value: "hart", label: t("Hart") }]} />
          {(goal === "kraft" || goal === "aufbau" || goal === "fitness") && (
            <Segmented label={t("Schwerpunkt")} value={prefs.focus} onChange={(f) => setPrefs({ focus: f })}
              options={[{ value: "auto", label: t("Automatisch") }, ...(["ganz", "ober", "unter", "push", "pull"] as GFocus[]).map((f) => ({ value: f, label: t(FOCUS_LABEL[f]) }))]} />
          )}
          <Segmented label={goal === "hyrox" ? t("Trainingsart") : t("Format")} value={prefs.variants?.[goal] ?? "auto"} onChange={(v) => setPrefs({ variants: { ...prefs.variants, [goal]: v } })}
            options={[{ value: "auto", label: t("Abwechselnd") }, ...((goal === "hiit" ? HIIT_FORMATS : goal === "hyrox" ? HYROX_MODES : goal === "core" ? CORE_FORMATS : STRENGTH_FORMATS) as readonly string[]).map((v) => ({ value: v, label: t(VARIANT_LABEL[v] ?? v) }))]} />
          {goal === "hyrox" && (
            <Segmented label={t("Hyrox-Division (Gewichte)")} value={prefs.hyroxDiv} onChange={(d) => setPrefs({ hyroxDiv: d })}
              options={[{ value: "open_w", label: t("Open Frauen") }, { value: "open_m", label: t("Open Männer") }, { value: "pro_w", label: t("Pro Frauen") }, { value: "pro_m", label: t("Pro Männer") }]} />
          )}
        </div>
        <div>
          <Button variant="ghost" size="sm" aria-expanded={eqOpen} onClick={() => setEqOpen((v) => !v)}>
            <Dumbbell aria-hidden="true" />{t("Geräte")}: {prefs.equipment.length === ALL_GEQUIP.length ? t("alle verfügbar") : t("{n} ausgewählt", { n: prefs.equipment.length })}
          </Button>
          {eqOpen && (
            <div className="mt-2 space-y-2">
              <ToggleGroupField label={t("Was ist heute frei bzw. vorhanden?")}>
                {ALL_GEQUIP.filter((q) => q !== "koerper").map((q) => (
                  <Toggle key={q} pressed={prefs.equipment.includes(q)} onClick={() => setPrefs({ equipment: prefs.equipment.includes(q) ? prefs.equipment.filter((x) => x !== q) : [...prefs.equipment, q] })}>{eqLabel(q)}</Toggle>
                ))}
              </ToggleGroupField>
              <Button variant="link" size="sm" className="h-auto p-0" onClick={() => setPrefs({ equipment: ALL_GEQUIP })}>{t("Alle auswählen")}</Button>
              <div className="border-t border-line pt-3"><ErgBenchFields value={prefs.erg} onChange={(erg) => setPrefs({ erg })} /></div>
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
          <Button className="mv-cta h-11" onClick={create}><span className="mv-shine" aria-hidden="true" /><Sparkles aria-hidden="true" />{t("Workout erstellen")}</Button>
          <Button variant="outline" className="h-11" onClick={() => setHealthOpen(true)}><HeartPulse aria-hidden="true" />{gym.health ? t("Gesundheits-Check wiederholen") : t("Gesundheits-Check (1 Min)")}</Button>
        </div>
      </Panel>

      {preview && <div id="tr-preview" className="scroll-mt-4" data-tour="tr-preview"><Preview w={preview} setW={setPreview} onStart={() => start(preview)} onSave={() => saveWorkout(preview)} onReroll={create} exclusions={exclusions} experience={experience} equipment={prefs.equipment} sessions={gym.sessions} /></div>}

      <MuscleExplorer sessions={gym.sessions} onStartMuscle={(m) => {
        if (!gym.health) { setHealthOpen(true); return; }
        setPreview(adjust(muscleWorkout(m, { goal: "aufbau", focus: "ganz", minutes: 30, intensity: effIntensity, level: experience, equipment: prefs.equipment, exclusions, sessions: gym.sessions, seed: Math.floor(Math.random() * 1e6), hyroxDiv: prefs.hyroxDiv })));
        window.setTimeout(() => document.getElementById("tr-preview")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
      }} />

      <div data-tour="tr-library"><GymLibrary equipment={prefs.equipment} /></div>

      <ProgressChart sessions={gym.sessions} />

      <HistoryPanel sessions={gym.sessions} onDelete={(at) => setGym((g) => ({ ...g, sessions: g.sessions.filter((s) => s.at !== at) }))} />

      <p className="text-xs text-foreground/65">{t("Grundlagen: ACSM Position Stand 2026 zum Krafttraining (alle großen Muskelgruppen mindestens 2× pro Woche; ≥10 Sätze pro Muskel und Woche für Muskelaufbau), Meta-Analyse zu HIIT (Milanović 2015), Hyrox-Regelwerk 25/26. Inhalte sind ein Entwurf und ersetzen keine Trainerbetreuung.")}</p>

      <HealthCheck open={healthOpen} onOpenChange={setHealthOpen} health={gym.health} onSave={(flags, cleared) => { setGym((g) => ({ ...g, health: { at: new Date().toISOString(), flags, cleared } })); setHealthOpen(false); toast.success(t("Gesundheits-Check gespeichert")); }} />
      {summary && <Summary onFavorite={() => saveWorkout(summary.w)} w={summary.w} startedAt={summary.startedAt} sessions={gym.sessions} onClose={() => setSummary(null)}
        onSave={(sess) => { setGym((g) => ({ ...g, sessions: [...g.sessions, sess] })); setSummary(null); toast.success(t("Training gespeichert")); }} />}
    </section>
  );
}

function WeekPanel({ sessions }: { sessions: GymSession[] }) {
  const ws = weeklySets(sessions);
  const week = sessions.filter((s) => Date.now() - new Date(s.at).getTime() < 7 * 864e5);
  const groups: Muscle[] = ["brust", "ruecken", "schultern", "quadrizeps", "beinbeuger", "gesaess", "rumpf"];
  return (
    <div className="mv-glow-card flex flex-col gap-3 rounded-3xl border border-line bg-glass p-5">
      <Eyebrow>{t("Letzte 7 Tage")}</Eyebrow>
      <p><span className="text-3xl font-semibold tabular-nums">{week.length}</span> <span className="text-sm text-foreground/80">{week.length === 1 ? t("Einheit") : t("Einheiten")}</span></p>
      <ul className="space-y-1.5" aria-label={t("Arbeitssätze pro Muskel (Ziel ≥ 10)")}>
        {groups.map((m) => (
          <li key={m} className="grid grid-cols-[110px_minmax(0,1fr)_28px] items-center gap-2 text-xs">
            <span className="truncate text-foreground/80">{muLabel(m)}</span>
            <span className="relative h-2 overflow-hidden rounded-full bg-track">
              <span className="absolute inset-y-0 left-0 rounded-full bg-primary transition-[width] duration-700" style={{ width: `${Math.min(100, (ws[m] / 10) * 100)}%` }} />
            </span>
            <span className="text-right tabular-nums">{Math.round(ws[m])}</span>
          </li>
        ))}
      </ul>
      <p className="mt-auto text-[11px] text-foreground/65">{t("Sätze pro Muskel; ab 10 pro Woche wächst Muskulatur besonders gut.")}</p>
    </div>
  );
}

function itemLabel(it: WItem) {
  if (it.kind === "sets") return gName(gById(it.exId));
  if (it.kind === "timed") return it.title;
  return `${it.runM} m + ${gName(gById(it.exId))}`;
}
function itemDetail(it: WItem) {
  if (it.kind === "sets") {
    const w = it.sets.filter((s) => !s.warm).length; const ex = gById(it.exId);
    return ex?.unit === "sek" ? t("{s} × {lo}–{hi} s", { s: w, lo: it.lo, hi: it.hi }) : t("{s} × {lo}–{hi} Wdh. · Pause {p}", { s: w, lo: it.lo, hi: it.hi, p: mmss(it.rest) }) + (it.suggestKg ? ` · ${it.suggestKg} kg` : "");
  }
  if (it.kind === "timed") return it.rounds > 1 ? t("{r} × {w} s / {p} s", { r: it.rounds, w: it.workSec, p: it.restSec }) : mmss(it.workSec);
  return `${it.amount} ${it.unit}${it.load ? ` · ${it.load}` : ""}`;
}

function Preview({ w, setW, onStart, onSave, onReroll, exclusions, experience, equipment, sessions }: {
  w: Workout; setW: (w: Workout) => void; onStart: () => void; onSave: () => void; onReroll: () => void; exclusions: Tag[]; experience: 1 | 2 | 3; equipment: GEquip[]; sessions: GymSession[];
}) {
  const total = Math.round(w.items.reduce((a, x) => a + estItem(x), 0) / 60);
  const [detail, setDetail] = useState<GymEx | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const movable = (k: number) => !(w.items[k].kind === "timed" && (w.items[k] as { phase?: string }).phase !== "main");
  const move = (from: number, to: number) => {
    if (from === to || !movable(from) || !movable(to)) return;
    const items = [...w.items]; const [x] = items.splice(from, 1); items.splice(to, 0, x);
    setW({ ...w, items });
  };
  const swap = (k: number, exId: string) => {
    const it = w.items[k]; if (it.kind !== "sets") return;
    const ex = gById(exId)!; const sug = suggestKg(ex, it.lo, it.hi, it.rir, sessions);
    const items = w.items.map((x, j) => (j === k ? { ...it, exId, note: sug.note, suggestKg: sug.kg, sets: it.sets.filter((s) => !s.warm).map(() => ({ kg: sug.kg, reps: null, rir: null })) } : x));
    setW({ ...w, items });
  };
  return (
    <Panel className="space-y-4 p-5" aria-label={t("Vorschau")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Eyebrow>{t("Dein Workout")} · {t("ca. {n} Min", { n: total })}</Eyebrow>
          <p className="text-xl font-semibold tracking-tight">{w.title}</p>
          <p className="text-[11px] text-foreground/65">{t("Reihenfolge per Ziehen oder mit den Pfeilen ändern.")}</p>
          <ul className="mt-1 space-y-0.5 text-xs text-foreground/75">{w.why.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={onSave} aria-label={t("Als Favorit speichern")} title={t("Als Favorit speichern")}><Star aria-hidden="true" />{t("Speichern")}</Button>
          <Button variant="outline" onClick={onReroll}><Shuffle aria-hidden="true" />{t("Neu würfeln")}</Button>
          <Button className="mv-cta" onClick={onStart}><span className="mv-shine" aria-hidden="true" /><Play aria-hidden="true" />{t("Starten")}</Button>
        </div>
      </div>
      <ol className="divide-y divide-line rounded-2xl border border-line">
        {w.items.map((it, k) => {
          const alts = it.kind === "sets" ? alternatives(it.exId, { equipment, exclusions, level: experience }) : [];
          return (
            <li key={`${k}-${it.kind === "timed" ? it.title : it.exId}`} draggable={movable(k)}
              onDragStart={(e) => { setDrag(k); e.dataTransfer.effectAllowed = "move"; }} onDragOver={(e) => { if (drag != null && movable(k)) { e.preventDefault(); setOver(k); } }}
              onDragLeave={() => setOver((o) => (o === k ? null : o))} onDrop={(e) => { e.preventDefault(); if (drag != null) move(drag, k); setDrag(null); setOver(null); }} onDragEnd={() => { setDrag(null); setOver(null); }}
              className={cn("flex flex-wrap items-center gap-3 px-4 py-3 transition-colors", drag === k && "opacity-50", over === k && drag !== k && "bg-primary/10 shadow-[inset_0_2px_0_var(--primary)]")}>
              {movable(k) ? (
                <span className="flex shrink-0 flex-col items-center" >
                  <GripVertical className="hidden size-4 cursor-grab text-foreground/40 md:block" aria-hidden="true" />
                  <span className="flex md:hidden">
                    <Button variant="ghost" size="icon" className="size-7" aria-label={t("Nach oben")} disabled={!movable(k - 1)} onClick={() => move(k, k - 1)}><ChevronUp aria-hidden="true" /></Button>
                    <Button variant="ghost" size="icon" className="size-7" aria-label={t("Nach unten")} disabled={k + 1 >= w.items.length || !movable(k + 1)} onClick={() => move(k, k + 1)}><ChevronDown aria-hidden="true" /></Button>
                  </span>
                </span>
              ) : <span className="w-4 shrink-0" aria-hidden="true" />}
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary/15 text-xs font-semibold tabular-nums text-primary">{it.kind === "sets" && it.group ? it.group : k + 1}</span>
              {itemEx(it) && <ExercisePhoto ex={itemEx(it)!} compact className="hidden aspect-[4/3] w-24 shrink-0 rounded-xl sm:block" />}
              <div className="min-w-0 flex-1">
                {itemEx(it) && it.kind !== "timed" ? (
                  <button type="button" className="text-left font-medium leading-tight underline-offset-4 hover:underline" onClick={() => setDetail(itemEx(it)!)}>{itemLabel(it)}</button>
                ) : <p className="font-medium leading-tight">{itemLabel(it)}</p>}
                <p className="text-xs text-foreground/75">{itemDetail(it)}{it.kind === "sets" && it.group ? ` · ${t("Supersatz")}` : ""}</p>
                {it.kind === "timed" && it.list && <p className="mt-0.5 text-xs text-foreground/70">{it.list.join(" · ")}</p>}
                {it.kind === "timed" && !it.list && it.exIds.length > 0 && it.phase === "main" && <p className="mt-0.5 text-xs text-foreground/70">{it.exIds.map((x) => gName(gById(x))).join(" · ")}</p>}
              </div>
              {alts.length > 0 && it.kind === "sets" && (
                <select className="h-9 max-w-[180px] rounded-lg border border-line bg-sunken px-2 text-xs" value="" onChange={(e) => { if (e.target.value) swap(k, e.target.value); }} aria-label={t("Übung tauschen")}>
                  <option value="">{t("Tauschen …")}</option>
                  {alts.map((a) => <option key={a.id} value={a.id}>{gName(a)}</option>)}
                </select>
              )}
              {movable(k) && (
                <span className="hidden md:flex">
                  <Button variant="ghost" size="icon" className="size-8" aria-label={t("Nach oben")} disabled={!movable(k - 1)} onClick={() => move(k, k - 1)}><ChevronUp aria-hidden="true" /></Button>
                  <Button variant="ghost" size="icon" className="size-8" aria-label={t("Nach unten")} disabled={k + 1 >= w.items.length || !movable(k + 1)} onClick={() => move(k, k + 1)}><ChevronDown aria-hidden="true" /></Button>
                </span>
              )}
              {it.kind !== "timed" && (
                <Button variant="ghost" size="icon" aria-label={t("Entfernen")} onClick={() => setW({ ...w, items: w.items.filter((_, j) => j !== k) })}><X aria-hidden="true" /></Button>
              )}
            </li>
          );
        })}
      </ol>
      <ExerciseDetail ex={detail} open={!!detail} onOpenChange={(v) => { if (!v) setDetail(null); }} />
    </Panel>
  );
}
const itemEx = (it: WItem) => (it.kind === "timed" ? (it.exIds[0] ? gById(it.exIds[0]) : undefined) : gById(it.exId));

/* ───────────── Studio-Player ───────────── */
function GymPlayer({ active, setActive, sessions, onFinish, exclusions, experience, equipment, onTour }: {
  onTour?: () => void; active: Active; setActive: (a: Active | null) => void; sessions: GymSession[]; onFinish: (w: Workout) => void; exclusions: Tag[]; experience: 1 | 2 | 3; equipment: GEquip[];
}) {
  const { w, idx } = active;
  const it = w.items[idx];
  const [now, setNow] = useState(Date.now());
  const [rest, setRest] = useState<{ until: number; total: number } | null>(null);
  const [tm, setTm] = useState<{ k: number; phase: "work" | "rest"; until: number; left?: number } | null>(null);
  const [seg, setSeg] = useState<number | null>(null);
  const [wide, setWide] = useState(() => typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches);
  useEffect(() => { const mq = window.matchMedia("(min-width: 1024px)"); const f = () => setWide(mq.matches); mq.addEventListener("change", f); return () => mq.removeEventListener("change", f); }, []);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const setW = (nw: Workout, nextIdx = idx) => setActive({ ...active, w: nw, idx: nextIdx });
  const go = (k: number) => { setTm(null); setSeg(null); setActive({ ...active, idx: Math.max(0, Math.min(w.items.length - 1, k)) }); };
  useEffect(() => { const i = window.setInterval(() => setNow(Date.now()), 250); return () => window.clearInterval(i); }, []);
  /* Bildschirm anlassen */
  useEffect(() => {
    const wl = (navigator as unknown as { wakeLock?: { request: (x: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock;
    let lock: { release: () => Promise<void> } | null = null; let alive = true;
    wl?.request("screen").then((l) => { if (alive) lock = l; else void l.release(); }).catch(() => undefined);
    return () => { alive = false; if (lock) void lock.release().catch(() => undefined); };
  }, []);
  /* Pausentimer */
  const restLeft = rest ? Math.ceil((rest.until - now) / 1000) : 0;
  const lastBeep = useRef(0);
  useEffect(() => {
    if (!rest) return;
    if (restLeft <= 3 && restLeft >= 1 && lastBeep.current !== restLeft) { lastBeep.current = restLeft; sound(740, 100); }
    if (restLeft <= 0) { sound(990, 250); vibrate([120, 80, 120]); setRest(null); lastBeep.current = 0; }
  }, [restLeft, rest]);
  /* Intervall-Timer */
  const tmLeft = tm ? (tm.left ?? Math.ceil((tm.until - now) / 1000)) : 0;
  const timed = it.kind === "timed" ? it : null;
  const itemsLen = w.items.length;
  const goRef = useRef(go); goRef.current = go;
  useEffect(() => {
    if (!tm || tm.left != null || !timed) return;
    if (tmLeft <= 3 && tmLeft >= 1 && lastBeep.current !== tmLeft) { lastBeep.current = tmLeft; sound(740, 90); }
    if (tmLeft > 0) return;
    lastBeep.current = 0; vibrate(80);
    if (tm.phase === "work" && timed.restSec > 0 && tm.k < timed.rounds - 1) { sound(620, 200); setTm({ k: tm.k, phase: "rest", until: Date.now() + timed.restSec * 1000 }); }
    else if (tm.k < timed.rounds - 1) { sound(990, 200); setTm({ k: tm.k + 1, phase: "work", until: Date.now() + timed.workSec * 1000 }); }
    else { sound(990, 400); vibrate([150, 80, 150]); setTm(null); toast.success(t("Block geschafft")); if (idx < itemsLen - 1) goRef.current(idx + 1); }
  }, [tmLeft, tm, timed, idx, itemsLen]);

  const elapsed = Math.floor((now - active.startedAt) / 1000);
  const doneCount = w.items.filter((x) => (x.kind === "sets" ? x.sets.every((s) => s.done) : x.kind === "station" ? x.done : false)).length;
  const ex = it.kind === "timed" ? gById(it.exIds[(tm?.k ?? 0) % Math.max(1, it.exIds.length)]) : gById(it.exId);

  const updSet = (si: number, p: Partial<GymSet>) => {
    if (it.kind !== "sets") return;
    const sets = it.sets.map((s, j) => (j === si ? { ...s, ...p } : s));
    setW({ ...w, items: w.items.map((x, j) => (j === idx ? { ...it, sets } : x)) });
  };
  const completeSet = (si: number) => {
    if (it.kind !== "sets") return;
    const s = it.sets[si];
    const reps = s.reps ?? (s.warm ? s.reps : it.hi);
    const sets = it.sets.map((x, j) => (j === si ? { ...x, reps, done: true } : j > si && !x.done && x.kg == null && !x.warm ? { ...x, kg: s.kg } : x));
    setW({ ...w, items: w.items.map((x, j) => (j === idx ? { ...it, sets } : x)) });
    vibrate(40);
    // Supersatz: direkt zur Partner-Übung wechseln, solange dort Sätze offen sind
    const pIdx = it.group ? (it.group.endsWith("1") ? idx + 1 : idx - 1) : -1;
    const partner = pIdx >= 0 ? w.items[pIdx] : undefined;
    const partnerOpen = partner && partner.kind === "sets" && partner.group?.[0] === it.group?.[0] && partner.sets.some((x) => !x.done);
    const nw = { ...w, items: w.items.map((x, j) => (j === idx ? { ...it, sets } : x)) };
    if (partnerOpen && !s.warm) {
      setW(nw, pIdx);
      setRest({ until: Date.now() + it.rest * 1000, total: it.rest });
      toast(t("Supersatz: weiter mit {name}", { name: gName(gById((partner as SetsItem).exId)) }));
      return;
    }
    if (!sets.every((x) => x.done)) { const sec = s.warm ? 60 : it.rest; setRest({ until: Date.now() + sec * 1000, total: sec }); }
    else { const sec = Math.min(it.rest, 90); setRest({ until: Date.now() + sec * 1000, total: sec }); toast.success(t("Übung erledigt")); }
  };
  const last = it.kind === "sets" ? lastPerf(it.exId, sessions) : null;
  const [voiceOn, setVoiceOn] = useState(false);
  const onVoice = (c: VoiceCmd, heard: string) => {
    toast(t("Gehört: „{w}“", { w: heard }), { duration: 1500 });
    if (c === "weiter") go(idx + 1);
    else if (c === "zurueck") go(idx - 1);
    else if (c === "skip") { if (rest) setRest(null); else go(idx + 1); }
    else if (c === "fertig") {
      if (it.kind === "sets") { const si = it.sets.findIndex((x) => !x.done); if (si >= 0) completeSet(si); }
      else if (it.kind === "station") { if (seg) { const sec = Math.round((Date.now() - seg) / 1000); setSeg(null); setW({ ...w, items: w.items.map((x, j) => (j === idx && x.kind === "station" ? { ...x, done: true, splitSec: sec } : x)) }, Math.min(w.items.length - 1, idx + 1)); } else setSeg(Date.now()); }
      else go(idx + 1);
    } else if (c === "pause") { if (tm && tm.left == null) setTm({ ...tm, left: tmLeft }); }
    else if (c === "start") {
      if (it.kind === "timed") { if (!tm) setTm({ k: 0, phase: "work", until: Date.now() + it.workSec * 1000 }); else if (tm.left != null) setTm({ ...tm, until: Date.now() + tm.left * 1000, left: undefined }); }
      else if (it.kind === "station" && !seg && !it.done) setSeg(Date.now());
    }
  };
  const listening = useVoiceCommands(voiceOn, onVoice, () => { setVoiceOn(false); toast.error(t("Kein Mikrofonzugriff – bitte im Browser erlauben.")); });
  const curKg = it.kind === "sets" ? (it.sets.find((x) => !x.done && !x.warm)?.kg ?? it.sets.find((x) => !x.done)?.kg ?? null) : null;
  const alts = it.kind === "sets" ? alternatives(it.exId, { equipment, exclusions, level: experience }) : [];

  return (
    <section className="mv-train mx-auto max-w-5xl space-y-4" aria-label={t("Training läuft")}>
      <header className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <Eyebrow>{w.title} · {t("{a} von {b} erledigt", { a: doneCount, b: w.items.length })}</Eyebrow>
          <p className="text-sm tabular-nums text-foreground/80"><Timer className="mr-1 inline size-4" aria-hidden="true" />{mmss(elapsed)}</p>
        </div>
        {onTour && <Button variant="ghost" size="icon" onClick={onTour} aria-label={t("Tour für diesen Bereich starten")}><Compass aria-hidden="true" /></Button>}
        <VoiceButton on={voiceOn} setOn={setVoiceOn} listening={listening} />
        <Button variant="outline" onClick={() => setConfirmEnd(true)}><Check aria-hidden="true" />{t("Training beenden")}</Button>
      </header>
      <nav aria-label={t("Ablauf")} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {w.items.map((x, k) => {
          const done = x.kind === "sets" ? x.sets.every((s) => s.done) : x.kind === "station" ? !!x.done : k < idx;
          return (
            <button key={k} type="button" onClick={() => go(k)} aria-current={k === idx ? "step" : undefined}
              className={cn("shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium", k === idx ? "border-primary bg-primary/15" : done ? "border-line bg-sunken text-foreground/60 line-through" : "border-line bg-glass")}>
              {k + 1}. {itemLabel(x).slice(0, 26)}
            </button>
          );
        })}
      </nav>

      <div className={cn("grid gap-4", ex && "lg:grid-cols-[minmax(0,1fr)_340px]")}>
        <Panel className="space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold tracking-tight" aria-live="polite">{it.kind === "timed" ? it.title : gName(ex)}</h1>
              {it.kind === "timed" && ex && <p className="mt-0.5 text-sm font-medium text-primary">{gName(ex)}</p>}
              {ex && <p className="mt-1 text-sm text-foreground/85">{gCue(ex)}</p>}
              {it.kind === "sets" && it.group && <p className="mt-1 inline-block rounded-full border border-primary/50 bg-primary/10 px-2 py-0.5 text-[11px] font-semibold">{t("Supersatz {g}", { g: it.group })}</p>}
            </div>
          </div>

          {ex && !wide && <div data-tour="tr-photo"><ExercisePhoto ex={ex} className="aspect-[4/3] w-full" /></div>}
          {ex && !wide && <MuscleMap muscles={ex.muscles} showLegend className="mx-auto max-w-[240px]" />}
          {ex && <StepGraphic ex={ex} />}
          {it.kind === "sets" && (
            <>
              <div className="flex flex-wrap gap-2 text-xs">
                {last && <span className="rounded-lg border border-line bg-sunken px-2.5 py-1">{t("Letztes Mal")}: {last.sets.map((s) => `${s.kg ?? "–"}×${s.reps}`).join(" · ")}</span>}
                {it.note && <span className="rounded-lg border border-primary/40 bg-primary/10 px-2.5 py-1">{it.note}</span>}
                <span className="rounded-lg border border-line bg-sunken px-2.5 py-1">{t("Ziel: {lo}–{hi} · noch {rir} in Reserve", { lo: it.lo, hi: it.hi, rir: it.rir })}</span>
              </div>
              <ol className="space-y-2" data-tour="tr-sets">
                {it.sets.map((s, si) => (
                  <li key={si} className={cn("grid grid-cols-[34px_minmax(0,1fr)_44px] items-center gap-2 rounded-2xl border p-2.5 md:grid-cols-[34px_minmax(0,1fr)_minmax(0,1fr)_auto_44px]", s.done ? "border-primary/50 bg-primary/10" : "border-line bg-sunken")}>
                    <span className="grid size-8 place-items-center rounded-full bg-glass text-xs font-semibold">{s.warm ? "W" : it.sets.filter((x, j) => !x.warm && j <= si).length}</span>
                    <div className="col-span-1 grid gap-2 sm:grid-cols-2 md:contents">
                      {ex?.unit === "kg" || ex?.unit === "bw" ? (
                        <Stepper label={t("Gewicht (kg)")} value={s.kg} step={ex.step || 2.5} unit="kg" onChange={(v) => updSet(si, { kg: v })} placeholder={ex.unit === "bw" ? t("KG") : undefined} />
                      ) : null}
                      <Stepper label={ex?.unit === "sek" ? t("Sekunden") : ex?.unit === "m" ? t("Meter") : t("Wiederholungen")} value={s.reps} placeholder={String(it.hi)}
                        step={ex?.unit === "m" ? 10 : ex?.unit === "sek" ? 5 : 1} unit={ex?.unit === "sek" ? "s" : ex?.unit === "m" ? "m" : t("Wdh.")} onChange={(v) => updSet(si, { reps: v })} />
                      {!s.warm ? (
                        <div role="group" aria-label={t("Wiederholungen in Reserve")} className="flex gap-1">
                          {[0, 1, 2, 3, 4].map((r) => (
                            <button key={r} type="button" aria-pressed={s.rir === r} onClick={() => updSet(si, { rir: r })} title={t("noch {n} möglich", { n: r })}
                              className={cn("size-8 rounded-lg border text-xs font-semibold tabular-nums", s.rir === r ? "border-primary bg-primary text-primary-foreground" : "border-line bg-glass")}>{r === 4 ? "4+" : r}</button>
                          ))}
                        </div>
                      ) : <span className="text-[11px] text-foreground/65">{t("Aufwärmsatz")}</span>}
                    </div>
                    <Button size="icon-lg" className={cn("size-11 rounded-xl", s.done && "bg-primary/30 text-foreground")} aria-label={s.done ? t("Satz erledigt") : t("Satz abhaken")} aria-pressed={!!s.done}
                      onClick={() => (s.done ? updSet(si, { done: false }) : completeSet(si))}><Check aria-hidden="true" /></Button>
                  </li>
                ))}
              </ol>
              {ex && <div data-tour="tr-plates"><PlateCalc kg={curKg} ex={ex} /></div>}
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => setW({ ...w, items: w.items.map((x, j) => (j === idx && x.kind === "sets" ? { ...x, sets: [...x.sets, { kg: x.sets[x.sets.length - 1]?.kg ?? null, reps: null, rir: null }] } : x)) })}><Plus aria-hidden="true" />{t("Satz hinzufügen")}</Button>
                {alts.length > 0 && (
                  <select className="h-9 rounded-lg border border-line bg-sunken px-2 text-sm" value="" aria-label={t("Gerät belegt? Übung tauschen")}
                    onChange={(e) => { const id = e.target.value; if (!id) return; const nx = gById(id)!; const sug = suggestKg(nx, it.lo, it.hi, it.rir, sessions);
                      setW({ ...w, items: w.items.map((x, j) => (j === idx && x.kind === "sets" ? { ...x, exId: id, note: sug.note, suggestKg: sug.kg, sets: x.sets.filter((q) => !q.warm).map((q) => (q.done ? q : { kg: sug.kg, reps: null, rir: null })) } : x)) }); }}>
                    <option value="">{t("Gerät belegt? Tauschen …")}</option>
                    {alts.map((a) => <option key={a.id} value={a.id}>{gName(a)}</option>)}
                  </select>
                )}
              </div>
            </>
          )}

          {it.kind === "timed" && (
            <div className="flex flex-wrap items-center gap-6">
              <RingTimer left={tm ? tmLeft : it.workSec} total={tm ? (tm.phase === "work" ? it.workSec : it.restSec) : it.workSec} size={190}>
                <span className="block text-4xl font-semibold tabular-nums">{mmss(tm ? tmLeft : it.workSec)}</span>
                <span className="block text-xs font-medium uppercase tracking-[0.16em] text-foreground/75">{!tm ? t("bereit") : tm.phase === "work" ? t("Belastung") : t("Pause")}</span>
                {it.rounds > 1 && <span className="block text-xs tabular-nums text-foreground/70">{(tm?.k ?? 0) + 1} / {it.rounds}</span>}
              </RingTimer>
              <div className="min-w-0 flex-1 space-y-3">
                <p className="text-[15px] leading-snug">{it.note}</p>
                {it.list && (
                  <ol className="space-y-1 text-sm">
                    {it.list.map((x, k) => <li key={x} className={cn("rounded-lg border px-2.5 py-1", it.rounds > 1 && k === (tm?.k ?? 0) % it.list!.length ? "border-primary bg-primary/15 font-semibold" : "border-line bg-sunken")}>{x}</li>)}
                  </ol>
                )}
                {it.exIds.length > 1 && it.rounds > 1 && <p className="text-xs text-foreground/75">{t("Als Nächstes")}: {gName(gById(it.exIds[((tm?.k ?? 0) + 1) % it.exIds.length]))}</p>}
                <div className="flex flex-wrap gap-2">
                  {!tm ? <Button className="mv-cta h-11" onClick={() => setTm({ k: 0, phase: "work", until: Date.now() + it.workSec * 1000 })}><span className="mv-shine" aria-hidden="true" /><Play aria-hidden="true" />{t("Start")}</Button>
                    : tm.left != null ? <Button className="h-11" onClick={() => setTm({ ...tm, until: Date.now() + (tm.left ?? 0) * 1000, left: undefined })}><Play aria-hidden="true" />{t("Weiter")}</Button>
                      : <Button variant="outline" className="h-11" onClick={() => setTm({ ...tm, left: tmLeft })}><Pause aria-hidden="true" />{t("Pause")}</Button>}
                  <Button variant="ghost" className="h-11" onClick={() => go(idx + 1)} disabled={idx >= w.items.length - 1}><SkipForward aria-hidden="true" />{t("Block überspringen")}</Button>
                </div>
              </div>
            </div>
          )}

          {it.kind === "station" && (
            <div className="space-y-3">
              <ol className="grid gap-2 sm:grid-cols-2">
                <li className="rounded-2xl border border-line bg-sunken p-3"><Eyebrow>1 · {t("Laufen")}</Eyebrow><p className="text-2xl font-semibold tabular-nums">{it.runM} m</p></li>
                <li className="rounded-2xl border border-primary/40 bg-primary/10 p-3"><Eyebrow>2 · {gName(ex)}</Eyebrow><p className="text-2xl font-semibold tabular-nums">{it.amount} {it.unit}</p>{it.load && <p className="text-xs">{it.load}</p>}</li>
              </ol>
              <p className="text-3xl font-semibold tabular-nums" aria-live="off">{seg ? mmss((now - seg) / 1000) : it.splitSec ? mmss(it.splitSec) : "0:00"}</p>
              <div className="flex flex-wrap gap-2">
                {!seg && !it.done && <Button className="mv-cta h-11" onClick={() => setSeg(Date.now())}><span className="mv-shine" aria-hidden="true" /><Play aria-hidden="true" />{t("Abschnitt starten")}</Button>}
                {seg && (
                  <Button className="h-11" onClick={() => {
                    const sec = Math.round((Date.now() - seg) / 1000);
                    const nw = { ...w, items: w.items.map((x, j) => (j === idx && x.kind === "station" ? { ...x, done: true, splitSec: sec } : x)) };
                    setSeg(null); vibrate([80, 60, 80]); sound(990, 200);
                    setW(nw, Math.min(w.items.length - 1, idx + 1));
                  }}><Check aria-hidden="true" />{t("Abschnitt fertig")}</Button>
                )}
              </div>
            </div>
          )}
          <div className="flex items-center justify-between border-t border-line pt-3">
            <Button variant="ghost" onClick={() => go(idx - 1)} disabled={idx === 0}><ChevronLeft aria-hidden="true" />{t("Zurück")}</Button>
            {idx < w.items.length - 1 ? <Button onClick={() => go(idx + 1)}>{t("Weiter")}<ChevronRight aria-hidden="true" /></Button>
              : <Button className="mv-cta" onClick={() => onFinish(w)}><span className="mv-shine" aria-hidden="true" /><Trophy aria-hidden="true" />{t("Abschließen")}</Button>}
          </div>
        </Panel>
        {ex && wide && (
          <aside className="space-y-3" aria-label={t("Visuelle Anleitung")}>
            <div data-tour="tr-photo"><ExercisePhoto ex={ex} className="aspect-[4/3] w-full" /></div>
            <Panel className="p-4"><Eyebrow>{t("Muskelkarte")}</Eyebrow><MuscleMap muscles={ex.muscles} showLegend className="mt-2" /></Panel>
          </aside>
        )}
      </div>

      {rest && (
        <div role="timer" aria-live="polite" className="fixed inset-x-3 bottom-24 z-40 mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-primary/50 bg-background/90 p-3 shadow-2xl backdrop-blur md:bottom-6">
          <span className="relative grid size-12 place-items-center">
            <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden="true">
              <circle cx="18" cy="18" r="16" fill="none" strokeWidth="3" className="stroke-track" />
              <circle cx="18" cy="18" r="16" fill="none" strokeWidth="3" className="stroke-primary transition-[stroke-dashoffset] duration-300" strokeDasharray="100.5" strokeDashoffset={100.5 * (1 - Math.max(0, restLeft) / rest.total)} strokeLinecap="round" />
            </svg>
            <span className="text-sm font-semibold tabular-nums">{mmss(restLeft)}</span>
          </span>
          <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{t("Satzpause")}</p><p className="truncate text-xs text-foreground/75">{it.kind === "sets" && it.sets.every((x) => x.done) && w.items[idx + 1] ? `${t("Als Nächstes")}: ${itemLabel(w.items[idx + 1])}` : t("Atmen, trinken, nächsten Satz vorbereiten.")}</p></div>
          <Button variant="outline" size="sm" onClick={() => setRest({ ...rest, until: rest.until + 30_000, total: rest.total + 30 })}>+30 s</Button>
          <Button variant="ghost" size="sm" onClick={() => setRest(null)}>{t("Überspringen")}</Button>
        </div>
      )}

      <Dialog open={confirmEnd} onOpenChange={setConfirmEnd}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("Training beenden?")}</DialogTitle><DialogDescription>{t("Erledigte Sätze werden gespeichert. Du kannst auch abbrechen, ohne zu speichern.")}</DialogDescription></DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="ghost" onClick={() => { setConfirmEnd(false); setActive(null); }}><Trash2 aria-hidden="true" />{t("Verwerfen")}</Button>
            <Button variant="outline" onClick={() => setConfirmEnd(false)}>{t("Weitertrainieren")}</Button>
            <Button onClick={() => { setConfirmEnd(false); onFinish(w); }}><Check aria-hidden="true" />{t("Beenden & speichern")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function Stepper({ label, value, step, unit, onChange, placeholder }: { label: string; value: number | null; step: number; unit: string; onChange: (v: number | null) => void; placeholder?: string }) {
  const [txt, setTxt] = useState(value == null ? "" : String(value));
  useEffect(() => { setTxt(value == null ? "" : String(value)); }, [value]);
  const bump = (d: number) => onChange(Math.max(0, Math.round(((value ?? 0) + d) * 100) / 100));
  return (
    <div className="flex items-center gap-1" role="group" aria-label={label}>
      <Button variant="outline" size="icon" className="size-9 shrink-0 rounded-lg" aria-label={t("{l} verringern", { l: label })} onClick={() => bump(-step)}><Minus aria-hidden="true" /></Button>
      <label className="relative min-w-0 flex-1">
        <span className="sr-only">{label}</span>
        <input inputMode="decimal" className="h-9 w-full min-w-[56px] rounded-lg border border-line bg-glass px-2 pr-9 text-center text-base font-semibold tabular-nums" value={txt} placeholder={placeholder ?? "–"}
          onChange={(e) => { setTxt(e.target.value); const n = parseFloat(e.target.value.replace(",", ".")); onChange(Number.isFinite(n) ? n : null); }} />
        <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-foreground/60">{unit}</span>
      </label>
      <Button variant="outline" size="icon" className="size-9 shrink-0 rounded-lg" aria-label={t("{l} erhöhen", { l: label })} onClick={() => bump(step)}><Plus aria-hidden="true" /></Button>
    </div>
  );
}

function Summary({ w, startedAt, sessions, onSave, onClose, onFavorite }: { w: Workout; startedAt: number; sessions: GymSession[]; onSave: (s: GymSession) => void; onClose: () => void; onFavorite: () => void }) {
  const [fav, setFav] = useState(false);
  const [rpe, setRpe] = useState(7);
  const [minutes] = useState(() => Math.max(1, Math.round((Date.now() - startedAt) / 60000)));
  const items = w.items.filter((x): x is SetsItem => x.kind === "sets").map((x) => ({ exId: x.exId, sets: x.sets.filter((s) => s.done) })).filter((x) => x.sets.length);
  const sets = items.reduce((a, x) => a + x.sets.filter((s) => !s.warm).length, 0);
  const volume = Math.round(items.reduce((a, x) => a + x.sets.filter((s) => !s.warm).reduce((b, s) => b + (s.kg ?? 0) * (s.reps ?? 0), 0), 0));
  const splits = w.items.flatMap((x) => (x.kind === "station" && x.splitSec ? [x.splitSec] : []));
  const prs = items.flatMap((x) => {
    const best = Math.max(0, ...x.sets.filter((s) => !s.warm && s.kg && s.reps).map((s) => e1rm(s.kg!, s.reps!)));
    const prev = Math.max(0, ...sessions.flatMap((s) => s.items.filter((y) => y.exId === x.exId).flatMap((y) => y.sets.filter((q) => !q.warm && q.done && q.kg && q.reps).map((q) => e1rm(q.kg!, q.reps!)))));
    return best > 0 && best > prev && prev > 0 ? [{ exId: x.exId, best }] : [];
  });
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="mv-train">
        <DialogHeader><DialogTitle>{t("Stark trainiert!")}</DialogTitle><DialogDescription>{w.title}</DialogDescription></DialogHeader>
        <dl className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl border border-line bg-sunken p-2"><dt className="text-[11px] text-foreground/75">{t("Dauer")}</dt><dd className="text-base sm:text-xl font-semibold tabular-nums">{minutes} {t("Min")}</dd></div>
          <div className="rounded-xl border border-line bg-sunken p-2"><dt className="text-[11px] text-foreground/75">{t("Arbeitssätze")}</dt><dd className="text-base sm:text-xl font-semibold tabular-nums">{sets}</dd></div>
          <div className="rounded-xl border border-line bg-sunken p-2"><dt className="text-[11px] text-foreground/75">{t("Volumen")}</dt><dd className="text-base sm:text-xl font-semibold tabular-nums">{volume.toLocaleString(locale())} kg</dd></div>
        </dl>
        {splits.length > 0 && <p className="text-sm">{t("Abschnitte")}: {splits.map(mmss).join(" · ")} ({t("gesamt")} {mmss(splits.reduce((a, b) => a + b, 0))})</p>}
        {prs.length > 0 && (
          <ul className="space-y-1 rounded-xl border border-primary/50 bg-primary/10 p-3 text-sm">
            {prs.map((p) => <li key={p.exId} className="flex items-center gap-2"><Trophy className="size-4 text-primary" aria-hidden="true" />{t("Neue Bestleistung")}: {gName(gById(p.exId))} ({t("ca. {kg} kg Maximalkraft", { kg: Math.round(p.best) })})</li>)}
          </ul>
        )}
        <Segmented label={t("Wie anstrengend war die Einheit? (1–10)")} value={rpe} onChange={setRpe} options={[3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ value: n, label: String(n) }))} />
        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="ghost" onClick={onClose}>{t("Nicht speichern")}</Button>
          <Button variant="outline" disabled={fav} onClick={() => { onFavorite(); setFav(true); }}><Star aria-hidden="true" />{fav ? t("Als Favorit gespeichert") : t("Als Favorit speichern")}</Button>
          <Button onClick={() => onSave({ at: new Date().toISOString(), title: w.title, goal: w.goal, focus: w.focus, minutes, items, splits: splits.length ? splits : undefined, rpe, variant: w.variant })}><Check aria-hidden="true" />{t("Speichern")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function HistoryPanel({ sessions, onDelete }: { sessions: GymSession[]; onDelete: (at: string) => void }) {
  const recent = [...sessions].reverse().slice(0, 8);
  const prs = useMemo(() => {
    const best = new Map<string, number>();
    sessions.forEach((s) => s.items.forEach((x) => x.sets.forEach((q) => { if (!q.warm && q.done && q.kg && q.reps) best.set(x.exId, Math.max(best.get(x.exId) ?? 0, e1rm(q.kg, q.reps))); })));
    return [...best.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [sessions]);
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <Panel className="p-5">
        <Eyebrow>{t("Verlauf")}</Eyebrow>
        {recent.length === 0 ? <p className="mt-2 text-sm text-foreground/80">{t("Noch keine Trainings. Erstelle oben dein erstes Workout.")}</p> : (
          <ul className="mt-2 divide-y divide-line">
            {recent.map((s) => {
              const sets = s.items.reduce((a, x) => a + x.sets.filter((q) => !q.warm).length, 0);
              return (
                <li key={s.at} className="flex items-center gap-3 py-2.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary" aria-hidden="true"><Dumbbell className="size-4" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{s.title}</p>
                    <p className="text-xs text-foreground/75">{new Date(s.at).toLocaleDateString(locale(), { weekday: "short", day: "numeric", month: "short" })} · {s.minutes} {t("Min")} · {t("{n} Sätze", { n: sets })}{s.rpe ? ` · ${t("Anstrengung")} ${s.rpe}/10` : ""}</p>
                  </div>
                  <Button variant="ghost" size="icon" aria-label={t("Training löschen")} onClick={() => onDelete(s.at)}><Trash2 aria-hidden="true" /></Button>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
      <Panel className="p-5">
        <Eyebrow>{t("Bestleistungen (geschätzte Maximalkraft)")}</Eyebrow>
        {prs.length === 0 ? <p className="mt-2 text-sm text-foreground/80">{t("Erscheinen nach deinen ersten Sätzen mit Gewicht.")}</p> : (
          <ol className="mt-2 space-y-1.5">
            {prs.map(([id, kg]) => <li key={id} className="flex items-center justify-between gap-2 text-sm"><span className="truncate">{gName(gById(id))}</span><span className="font-semibold tabular-nums">{Math.round(kg)} kg</span></li>)}
          </ol>
        )}
      </Panel>
    </div>
  );
}

function HealthCheck({ open, onOpenChange, health, onSave }: { open: boolean; onOpenChange: (v: boolean) => void; health?: GymStore["health"]; onSave: (flags: boolean, cleared: boolean) => void }) {
  const [ans, setAns] = useState<(boolean | null)[]>(() => HEALTH_Q.map(() => null));
  const [cleared, setCleared] = useState(!!health?.cleared);
  useEffect(() => { if (open) { setAns(HEALTH_Q.map(() => null)); setCleared(!!health?.cleared); } }, [open, health?.cleared]);
  const flags = ans.some((a) => a === true);
  const complete = ans.every((a) => a !== null);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="mv-train max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("Gesundheits-Check vor dem Training")}</DialogTitle>
          <DialogDescription>{t("Angelehnt an den PAR-Q+ Fragebogen. Deine Antworten bleiben auf deinem Gerät.")}</DialogDescription>
        </DialogHeader>
        <ol className="space-y-3">
          {HEALTH_Q.map((q, k) => (
            <li key={q} className="space-y-1.5">
              <p className="text-sm">{k + 1}. {t(q)}</p>
              <div className="flex gap-2">
                {[false, true].map((v) => (
                  <button key={String(v)} type="button" aria-pressed={ans[k] === v} onClick={() => setAns((a) => a.map((x, j) => (j === k ? v : x)))}
                    className={cn("h-9 rounded-lg border px-4 text-sm font-medium", ans[k] === v ? (v ? "border-[var(--mv-warn)] bg-[var(--mv-warn)]/20" : "border-primary bg-primary/15") : "border-line bg-sunken")}>{v ? t("Ja") : t("Nein")}</button>
                ))}
              </div>
            </li>
          ))}
        </ol>
        {flags && (
          <div className="space-y-2 rounded-xl border border-[var(--mv-warn)]/60 bg-[var(--mv-warn)]/10 p-3 text-sm">
            <p>{t("Mindestens eine Antwort ist „Ja“. Bitte kläre vor intensivem Training ärztlich ab, was für dich passt. Bis dahin schlägt Kineo nur lockere Einheiten vor.")}</p>
            <div className="flex items-start gap-2"><Switch id="hc-ok" checked={cleared} onCheckedChange={setCleared} /><Label htmlFor="hc-ok">{t("Ich habe eine ärztliche Freigabe für intensives Training.")}</Label></div>
          </div>
        )}
        <DialogFooter><Button disabled={!complete} onClick={() => onSave(flags, flags && cleared)}><Check aria-hidden="true" />{t("Speichern")}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
