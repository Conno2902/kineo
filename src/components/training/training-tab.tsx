// Trainingsmodus: Ad-hoc-Workouts fürs Fitnessstudio – getrennt von den Bewegungspausen.
// Gegliedert in Start (Empfehlung + Drei-Tipp-Konfigurator), Planen, Übungen und Verlauf; Durchführung im Fokus-Player.
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type React from "react";
import { toast } from "sonner";
import {
  Activity, Cloud, CloudOff, BatteryFull, BatteryLow, BatteryMedium, CalendarRange, Check, ChevronDown, ChevronUp, Compass, Dumbbell, Flame, GripVertical, LineChart, PersonStanding, Play, Shield, Shuffle, Settings2, SlidersHorizontal, Sparkles, Star, Timer, Trash2, Trophy, X, Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Eyebrow, Panel, Segmented, Toggle, ToggleGroupField } from "@/components/movelet-ui";
import { ExerciseDetail, ExercisePhoto, GymLibrary } from "@/components/training/exercise-visual";
import { MuscleExplorer } from "@/components/training/gym-extras";
import { FocusPlayer } from "@/components/training/focus-player";
import { ACTIVE_KEY, gName, itemDetail, itemEx, itemLabel, mmss, readActive, say, vibrate, type Active } from "@/components/training/training-shared";
import { useAppShortcut, useShortcutScope } from "@/components/shortcut-provider";
import { readGymEvents, writeGymEvents, adjustWorkout, blockPhase, intensityFor, readinessEffect, readinessToday, refreshWorkout, todayKey, type Level3 } from "@/lib/gym-plan";
import { BlockPanel, SavedWorkouts } from "@/components/training/plan-panels";
import { GymScheduler } from "@/components/training/gym-scheduler";
import { HealthCheck, StudioSettings } from "@/components/training/studio-settings";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { SixpackPanel } from "@/components/training/sixpack-panel";
import { AnalysisPanel } from "@/components/training/analysis-panel";
import { AssessmentPanel } from "@/components/training/assessment";
import { CoachView, Ring } from "@/components/training/coach-panel";
import { coach, logWeek, type CoachAction } from "@/lib/gym-coach";
import { fitWorkout, studioOf } from "@/lib/gym-studio";
import { t, getLang, locale } from "@/i18n";
import { cn } from "@/lib/utils";
import type { Tag } from "@/data/movelet";
import { ALL_GEQUIP, GEQUIP_LABEL, MUSCLE_LABEL, gById, type GEquip, type GymEx, type Muscle } from "@/data/gym";
import {
  alternatives, muscleWorkout, CORE_FORMATS, MOB_FORMATS, e1rm, estItem, FOCUS_LABEL, generateWorkout, GOAL_LABEL, HIIT_FORMATS, HYROX_MODES, sixpackStatus, STRENGTH_FORMATS, suggestFocus, suggestKg, VARIANT_LABEL, weeklySets,
  type GFocus, type GGoal, type GIntensity, type GymSession, type SetsItem, type Workout,
} from "@/lib/gym-gen";

import { EQUIP_V2, GYM_DEFAULT, type AbsHard, type AbsPrefs, type GymPrefs, type GymStore } from "@/lib/gym-store";
import { AbsOptions } from "@/components/training/abs-options";
export { GYM_DEFAULT, type GymPrefs, type GymStore };

const eqLabel = (q: GEquip) => GEQUIP_LABEL[q][getLang() === "en" ? 1 : 0];
const muLabel = (m: Muscle) => MUSCLE_LABEL[m][getLang() === "en" ? 1 : 0];

const GOALS: { id: GGoal; icon: typeof Zap; desc: string; glow: string }[] = [
  { id: "aufbau", icon: Dumbbell, desc: "8–12 Wdh., Muskelmasse", glow: "linear-gradient(135deg,#ff6b6b,#ff2d6f)" },
  { id: "kraft", icon: Trophy, desc: "4–6 Wdh., schwere Grundübungen", glow: "linear-gradient(135deg,#ff9f43,#ff4d4d)" },
  { id: "fitness", icon: Activity, desc: "10–15 Wdh., kurze Pausen", glow: "linear-gradient(135deg,#5ee7ff,#3b82f6)" },
  { id: "hiit", icon: Flame, desc: "Intervalle am Gerät", glow: "linear-gradient(135deg,#ffd166,#ff6b35)" },
  { id: "hyrox", icon: Timer, desc: "8 Stationen + Laufen", glow: "linear-gradient(135deg,#c084fc,#6366f1)" },
  { id: "core", icon: Shield, desc: "Sixpack-Programm & Stabilität", glow: "linear-gradient(135deg,#34d399,#0ea5e9)" },
  { id: "mobil", icon: PersonStanding, desc: "Beweglichkeit & Dehnen", glow: "linear-gradient(135deg,#a3e635,#14b8a6)" },
];

export type TrainSub = "start" | "coach" | "planen" | "uebungen" | "verlauf";
type Sub = TrainSub;
const SUBS: { id: Sub; label: string; icon: typeof Zap }[] = [
  { id: "start", label: "Start", icon: Zap },
  { id: "coach", label: "Plan", icon: CalendarRange },
  { id: "uebungen", label: "Übungen", icon: Dumbbell },
  { id: "verlauf", label: "Fortschritt", icon: LineChart },
];
const SUB_KEY = "movelet:trainSub";
const ABS_HARD_LABEL: Record<AbsHard, string> = { sanft: "Sanft", fordernd: "Fordernd", hart: "Hart", extrem: "Extrem" };
const SUB_TITLE: Record<Sub, string> = { start: "Training", coach: "Plan", planen: "Plan", uebungen: "Übungen", verlauf: "Fortschritt" };
const readSub = (): Sub => { try { const v = localStorage.getItem(SUB_KEY); return v === "coach" || v === "planen" || v === "uebungen" || v === "verlauf" ? v : "start"; } catch { return "start"; } };
const FEEL: { lv: Level3; label: string; desc: string; icon: typeof Zap }[] = [
  { lv: 1, label: "Eher müde", desc: "weniger Sätze, mehr Reserve", icon: BatteryLow },
  { lv: 3, label: "Okay", desc: "etwas weniger Umfang", icon: BatteryMedium },
  { lv: 5, label: "Richtig fit", desc: "volles Programm", icon: BatteryFull },
];

export type SyncInfo = { on: boolean; status: "aus" | "sync" | "ok" | "fehler"; at?: string; onEnable: () => void; onSync: () => void };

/** Kleiner Hinweis oben im Studio: Sind die Trainingsdaten schon mit dem anderen Gerät abgeglichen? */
function SyncChip({ s }: { s: SyncInfo }) {
  const time = s.at ? new Date(s.at).toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" }) : "";
  if (!s.on) return (
    <button type="button" onClick={s.onEnable} className="mv-press inline-flex items-center gap-1.5 rounded-full border border-dashed border-line px-2.5 py-1 text-xs text-foreground/75"
      title={t("Trainings, Gewichte und Checks über deine OneDrive zwischen Handy und Rechner abgleichen")}>
      <CloudOff className="size-3.5" aria-hidden="true" />{t("Nur hier gespeichert · Sync an")}
    </button>
  );
  return (
    <button type="button" onClick={s.onSync} disabled={s.status === "sync"} aria-label={t("Jetzt abgleichen")}
      className={cn("mv-press inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs", s.status === "fehler" ? "border-[var(--mv-warn)]/60 bg-[var(--mv-warn)]/10" : "border-line")}>
      <Cloud className={cn("size-3.5", s.status === "sync" && "animate-pulse", s.status === "ok" && "text-primary")} aria-hidden="true" />
      {s.status === "sync" ? t("Gleiche ab …") : s.status === "fehler" ? t("Sync später erneut") : time ? t("Abgeglichen {t}", { t: time }) : t("Sync an")}
    </button>
  );
}

export function TrainingTab({ gym, setGym, exclusions, experience, onTour, calendarOn = false, onCalendarEnable, sub: subProp, onSub, sync }: {
  sync?: SyncInfo;
  /** Gesteuert von der Hauptnavigation (Modus „Studio“); ohne Angabe eigene Unterleiste */
  sub?: TrainSub; onSub?: (s: TrainSub) => void;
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
  const [more, setMore] = useState(false);
  /** „Mein Studio“ – alle Studio-Einstellungen an einem Ort, direkt im Studio (auch aus dem Profil erreichbar). */
  const [mine, setMine] = useState(false);
  useEffect(() => {
    const open = () => setMine(true);
    window.addEventListener("kineo:mein-studio", open);
    return () => window.removeEventListener("kineo:mein-studio", open);
  }, []);
  const [summary, setSummary] = useState<{ w: Workout; startedAt: number } | null>(null);
  const [subLocal, setSubState] = useState<Sub>(readSub);
  const sub = subProp ?? subLocal;
  const setSub = (s: Sub) => { if (onSub) { onSub(s); return; } setSubState(s); try { localStorage.setItem(SUB_KEY, s); } catch { /* voll */ } };
  // Einmalige Übernahme früher nur lokal gemerkter Studio-Termine in den synchronisierten Speicher
  useEffect(() => {
    const local = readGymEvents();
    if (Object.keys(local).length) { setGym((g) => ({ ...g, events: { ...local, ...g.events } })); writeGymEvents({}); }
  }, [setGym]);
  // Einmalig: neue Cardio-Geräte (Air Bike, Crosstrainer, Treppensteiger) bestehenden Profilen ergänzen
  useEffect(() => {
    if ((gym.prefs.eqV ?? 1) >= 2) return;
    setGym((g) => ({ ...g, prefs: { ...g.prefs, eqV: 2, equipment: g.prefs.equipment.includes("bike") ? [...new Set([...g.prefs.equipment, ...EQUIP_V2])] : g.prefs.equipment } }));
  }, [gym.prefs.eqV, setGym]);
  useEffect(() => { if (active) localStorage.setItem(ACTIVE_KEY, JSON.stringify(active)); else localStorage.removeItem(ACTIVE_KEY); }, [active]);

  const goal: GGoal = restricted && (prefs.goal === "hiit" || prefs.goal === "hyrox") ? "fitness" : prefs.goal;
  const phase = useMemo(() => blockPhase(gym.block), [gym.block]);
  const ready = readinessToday(gym.readiness);
  const readyEff = useMemo(() => readinessEffect(ready), [ready]);
  const feel = readyEff ? (readyEff.level === "niedrig" ? 1 : readyEff.level === "mittel" ? 3 : 5) : null;
  const effIntensity = restricted ? "locker" : intensityFor(prefs.intensity, phase, readyEff);
  const adjust = (w: Workout) => adjustWorkout(w, { phase, readiness: readyEff, erg: prefs.erg, sessions: gym.sessions });
  const abs: AbsPrefs = prefs.abs ?? {};
  const setAbs = (p: Partial<AbsPrefs>) => setPrefs({ abs: { ...abs, ...p } });
  const absHard: AbsHard = abs.hard ?? "fordernd";
  const absMinutes = abs.minutes ?? 20;
  const build = (over?: { goal?: GGoal; variant?: string; focus?: GFocus; minutes?: number }) => {
    const focus: GFocus = over?.focus ?? (prefs.focus === "auto" ? sugg.focus : prefs.focus);
    const g0 = over?.goal ?? goal;
    const pref0 = over?.variant ?? prefs.variants?.[g0] ?? "auto";
    // Sixpack: eigene Einstellungen (Matte/Studio, Härte, Stufe, Dauer)
    if (g0 === "core" && (pref0 === "auto" || pref0 === "sixpack")) {
      const want: GIntensity = absHard === "sanft" ? "locker" : absHard === "fordernd" ? "normal" : "hart";
      const inten = restricted ? "locker" : intensityFor(want, phase, readyEff);
      const mat = abs.mat !== false;
      const lvl = abs.level ? abs.level : undefined;
      return adjust(generateWorkout({ goal: "core", focus, variant: "sixpack", minutes: over?.minutes ?? absMinutes, intensity: inten, extreme: absHard === "extrem" && inten === "hart",
        level: lvl ?? experience, absLevel: lvl, mat, equipment: mat ? (abs.tools ?? ["kurzhantel"]) : prefs.equipment, exclusions, skip: prefs.skip, sessions: gym.sessions,
        seed: Math.floor(Math.random() * 1e6), hyroxDiv: prefs.hyroxDiv }));
    }
    const pref = over?.variant ?? prefs.variants?.[over?.goal ?? goal] ?? "auto";
    // Im Hyrox-Block bestimmt die Phase die Trainingsart, solange „Abwechselnd“ gewählt ist
    const variant = goal === "hyrox" && pref === "auto" && phase?.hyroxVariant && !(restricted && phase.hyroxVariant === "simulation") ? phase.hyroxVariant : pref;
    return adjust(generateWorkout({ goal: over?.goal ?? goal, focus, absFinisher: !!prefs.absFinisher, mobPrep: prefs.mobPrep !== false, minutes: over?.minutes ?? prefs.minutes, intensity: effIntensity, level: experience,
      equipment: prefs.equipment, exclusions, skip: prefs.skip, sessions: gym.sessions, seed: Math.floor(Math.random() * 1e6), hyroxDiv: prefs.hyroxDiv, variant }));
  };
  const needHealth = () => { if (!gym.health) { setHealthOpen(true); return true; } return false; };
  const create = () => { if (needHealth()) return; setPreview(build()); };
  const createSixpack = () => { if (needHealth()) return; setPrefs({ goal: "core", variants: { ...prefs.variants, core: "sixpack" } }); setPreview(build({ goal: "core", variant: "sixpack" })); };
  // Coach: Wochenplan + Empfehlungen; Empfehlungen der Woche werden für den Rückblick gemerkt
  const coachRes = useMemo(() => coach({ gym }), [gym]);
  useEffect(() => { const next = logWeek(gym.coachLog, coachRes); if (next) setGym((g) => ({ ...g, coachLog: next })); }, [coachRes, gym.coachLog, setGym]);
  const safeGoal = (g: GGoal): GGoal => (restricted && (g === "hiit" || g === "hyrox") ? "fitness" : g);
  const startSlot = (p: { goal: GGoal; focus?: GFocus; variant?: string; minutes?: number }) => {
    if (needHealth()) return;
    const g = safeGoal(p.goal);
    setPreview(build({ goal: g, focus: p.focus, variant: g === p.goal ? p.variant : undefined, minutes: p.minutes }));
  };
  const onCoachAction = (a: CoachAction) => {
    if (a.kind === "train") startSlot(a);
    else if (a.kind === "intensity") { setPrefs({ intensity: a.v }); toast.success(t("Lockere Woche aktiv: Intensität steht auf „Locker“. Nach 7 Tagen wieder auf „Normal“ stellen.")); }
    else if (a.kind === "finisher") { setPrefs({ absFinisher: true }); toast.success(t("Bauch-Finisher eingeschaltet")); }
    else { setSub("verlauf"); window.scrollTo({ top: 0 }); }
  };
  const six = useMemo(() => sixpackStatus(gym.sessions), [gym.sessions]);
  const mobWeek = useMemo(() => { const cut = Date.now() - 7 * 864e5; return gym.sessions.filter((s) => s.goal === "mobil" && new Date(s.at).getTime() >= cut).length; }, [gym.sessions]);
  const start = (w: Workout) => { setActive({ w: fitWorkout(w, studioOf(gym.studio)), idx: 0, startedAt: Date.now() }); setPreview(null); setGym((g) => ({ ...g, last: w })); };
  const startSaved = (w: Workout) => { if (needHealth()) return; setPreview(adjust(refreshWorkout(w, gym.sessions))); };
  const saveWorkout = (w: Workout) => {
    setGym((g) => ({ ...g, saved: [...(g.saved ?? []).filter((x) => x.name !== w.title), { id: `S-${Date.now().toString(36)}`, name: w.title, at: new Date().toISOString(), w }].slice(-12) }));
    toast.success(t("Als Favorit gespeichert"));
  };
  const setFeel = (lv: Level3) => setGym((g) => ({ ...g, readiness: { day: todayKey(), sleep: lv, muscles: lv, mind: lv, energy: lv } }));
  const [custom, setCustom] = useState(false);
  /** Heute dran: nächste Einheit aus dem Wochenplan des Coaches, sonst die Empfehlung aus deinen Einstellungen. */
  const nextSlot = coachRes.next;
  const buildToday = () => (nextSlot ? (() => { const g = safeGoal(nextSlot.goal); return build({ goal: g, focus: nextSlot.focus, variant: g === nextSlot.goal ? nextSlot.variant : undefined, minutes: nextSlot.minutes }); })() : build());
  const isAbs = goal === "core" && (prefs.variants?.core ?? "auto") !== "zirkel" && (prefs.variants?.core ?? "auto") !== "saetze";
  const recoText = `${t(GOAL_LABEL[goal])}${(goal === "kraft" || goal === "aufbau" || goal === "fitness") ? ` · ${t(FOCUS_LABEL[prefs.focus === "auto" ? sugg.focus : prefs.focus])}` : ""}${isAbs ? ` · ${abs.mat !== false ? t("Matte") : t("Studio-Geräte")} · ${t(ABS_HARD_LABEL[absHard])}` : ""} · ${isAbs ? absMinutes : prefs.minutes} ${t("Min")}`;

  const todayPlan = nextSlot
    ? { title: `${nextSlot.label} · ${nextSlot.minutes ?? prefs.minutes} ${t("Min")}`, detail: [phase ? `${t("Block")}: ${phase.label}` : "", coachRes.headline !== t("Als Nächstes: {l}", { l: nextSlot.label }) ? coachRes.headline : "", readyEff?.level === "niedrig" ? t("Heute etwas leichter – passend zu deiner Tagesform.") : ""].filter(Boolean).join(" · ") || sugg.reason }
    : { title: recoText, detail: `${phase ? `${t("Block")}: ${phase.label} · ` : ""}${sugg.reason}` };
  if (active) return <FocusPlayer onTour={onTour} active={active} setActive={setActive} sessions={gym.sessions} exclusions={exclusions} experience={experience} equipment={prefs.equipment}
    skip={prefs.skip} onSkip={(id) => setGym((g) => ({ ...g, prefs: { ...GYM_DEFAULT.prefs, ...g.prefs, skip: [...new Set([...(g.prefs.skip ?? []), id])] } }))}
    studio={studioOf(gym.studio)} notes={gym.exNotes ?? {}} onNote={(id, txt) => setGym((g) => ({ ...g, exNotes: { ...(g.exNotes ?? {}), [id]: txt } }))}
    onFinish={(w) => { setSummary({ w, startedAt: active.startedAt }); setActive(null); }} />;

  return (
    <section aria-labelledby="tr-h" className="mv-train mx-auto max-w-5xl space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <Eyebrow>{t("Studio")}</Eyebrow>
          <h1 id="tr-h" className="mv-page-title">{t(SUB_TITLE[sub])}</h1>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {sync && <SyncChip s={sync} />}
          <Button variant="ghost" size="sm" className="min-h-10" onClick={() => setMine(true)} aria-label={t("Mein Studio")}><Settings2 aria-hidden="true" /><span className="hidden sm:inline">{t("Mein Studio")}</span></Button>
          {onTour && <Button variant="ghost" size="sm" onClick={onTour} aria-label={t("Tour")}><Compass aria-hidden="true" /><span className="hidden sm:inline">{t("Tour")}</span></Button>}
        </div>
      </div>

      {/* Unterbereiche (nur ohne Steuerung durch die Hauptnavigation) */}
      {!onSub && <nav aria-label={t("Bereiche im Training")} data-tour="tr-subnav"
        className="sticky top-0 z-20 -mx-4 bg-background/85 px-4 py-2 backdrop-blur-xl md:mx-0 md:rounded-2xl md:px-1">
        <div className="grid grid-cols-4 gap-1 rounded-2xl border border-line bg-sunken p-1">
          {SUBS.map((s) => (
            <button key={s.id} type="button" onClick={() => { setSub(s.id); window.scrollTo({ top: 0 }); }} aria-current={sub === s.id || (s.id === "coach" && sub === "planen") ? "page" : undefined}
              className={cn("mv-press flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-semibold sm:flex-row sm:gap-1.5 sm:text-sm focus-visible:outline-2 focus-visible:outline-ring",
                (sub === s.id || (s.id === "coach" && sub === "planen")) ? "bg-primary text-primary-foreground shadow-[0_6px_18px_-8px_var(--primary)]" : "text-foreground/75 hover:text-foreground")}>
              <s.icon className="size-4" aria-hidden="true" />{t(s.label)}
            </button>
          ))}
        </div>
      </nav>}

      {sub === "start" && (
        <div className="mv-sub-in space-y-4">
          {/* Heute: EIN Vorschlag (Coach-Plan + Tagesform), EIN Startknopf. Alles andere ist optional. */}
          <div data-tour="tr-reco" className="mv-glow-card relative overflow-hidden rounded-3xl border border-line bg-glass p-5 md:p-6">
            <span className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-primary opacity-25 blur-3xl" aria-hidden="true" />
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <Eyebrow>{t("Heute dran")}</Eyebrow>
                <p className="mt-1 text-2xl font-semibold leading-tight tracking-tight md:text-3xl">{todayPlan.title}</p>
                <p className="mt-1 text-sm text-foreground/80">{todayPlan.detail}</p>
              </div>
              <button type="button" onClick={() => setSub("coach")} className="mv-press shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-ring" aria-label={t("Wochenplan öffnen – {a} von {b} Einheiten", { a: coachRes.done, b: coachRes.target })}>
                <Ring done={coachRes.done} total={coachRes.target} />
              </button>
            </div>
            {restricted && <p className="mt-2 rounded-lg border border-[var(--mv-warn)]/60 bg-[var(--mv-warn)]/10 px-3 py-2 text-xs">{t("Laut Gesundheits-Check: nur lockere Einheiten, kein HIIT und keine Hyrox-Simulation – bitte vorher ärztlich abklären.")}</p>}
            <div className="mt-4" data-tour="tr-ready" role="group" aria-label={t("Wie fühlst du dich heute?")}>
              <p className="mb-1.5 text-xs font-medium text-foreground/75">{t("Wie fühlst du dich heute?")}</p>
              <div className="grid grid-cols-3 gap-1.5">
                {FEEL.map((f) => (
                  <button key={f.lv} type="button" aria-pressed={feel === f.lv} onClick={() => setFeel(f.lv)}
                    className={cn("mv-press flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-1 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring",
                      feel === f.lv ? (f.lv === 1 ? "border-[var(--mv-warn)] bg-[var(--mv-warn)]/12" : "border-primary bg-primary/10") : "border-line bg-sunken")}>
                    <f.icon className={cn("size-4 shrink-0", feel === f.lv ? (f.lv === 1 ? "text-warn" : "text-primary") : "text-foreground/60")} aria-hidden="true" />{t(f.label)}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <Button className="mv-cta h-14 flex-1 rounded-2xl text-lg" onClick={() => { if (!needHealth()) start(buildToday()); }}>
                <span className="mv-shine" aria-hidden="true" /><Play aria-hidden="true" />{t("Training starten")}
              </Button>
              <Button variant="outline" className="h-14 shrink-0 rounded-2xl px-4" onClick={() => { if (!needHealth()) setPreview(buildToday()); }}>{t("Ansehen")}</Button>
            </div>
            {!gym.health && <p className="mt-2 text-xs text-foreground/75">{t("Vor dem ersten Training fragt Kineo einmalig 7 kurze Gesundheitsfragen.")}</p>}
          </div>

          {/* Schneller Zugriff: letztes Workout und Favoriten */}
          <SavedWorkouts saved={gym.saved ?? []} last={gym.last} onStart={startSaved} onDelete={(id) => setGym((g) => ({ ...g, saved: (g.saved ?? []).filter((x) => x.id !== id) }))} />

          {/* Etwas anderes trainieren – eingeklappt */}
          <div className="rounded-3xl border border-line">
            <button type="button" onClick={() => setCustom((v) => !v)} aria-expanded={custom} aria-controls="tr-config"
              className="flex min-h-14 w-full items-center justify-between gap-2 px-4 text-left font-semibold focus-visible:outline-2 focus-visible:outline-ring">
              <span className="flex items-center gap-2"><SlidersHorizontal className="size-4 text-primary" aria-hidden="true" />{t("Etwas anderes trainieren")}</span>
              <ChevronDown className={cn("size-4 shrink-0 transition-transform", custom && "rotate-180")} aria-hidden="true" />
            </button>
            {custom && (
              <div className="border-t border-line p-1 md:p-2">
          {/* Schnell-Konfigurator: drei Tipps */}
          <Panel className="space-y-5 p-4 md:p-5" data-tour="tr-config" id="tr-config">
            <div>
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><span className="grid size-6 place-items-center rounded-full bg-primary text-xs text-primary-foreground">1</span>{t("Was trainierst du?")}</p>
              <div className="grid grid-cols-3 gap-2 lg:grid-cols-7">
                {GOALS.map((g) => {
                  const dis = restricted && (g.id === "hiit" || g.id === "hyrox");
                  const on = prefs.goal === g.id;
                  return (
                    <button key={g.id} type="button" disabled={dis} aria-pressed={on} onClick={() => setPrefs({ goal: g.id })}
                      className={cn("mv-press flex flex-col items-center gap-1.5 rounded-2xl border px-1 py-3 text-center focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-40",
                        g.id === "mobil" && "col-span-3 flex-row justify-center gap-3 py-2.5 lg:col-span-1 lg:flex-col lg:gap-1.5 lg:py-3",
                        on ? "border-primary bg-primary/10 shadow-[0_0_24px_-10px_var(--primary)]" : "border-line bg-sunken hover:border-line-strong")}>
                      <span className="grid size-10 place-items-center rounded-xl text-white" style={{ background: g.glow }} aria-hidden="true"><g.icon className="size-5" /></span>
                      <span className="text-sm font-semibold leading-tight">{t(GOAL_LABEL[g.id])}</span>
                      <span className="hidden text-[11px] leading-snug text-foreground/70 sm:block">{t(g.desc)}</span>
                    </button>
                  );
                })}
              </div>
              {goal === "mobil" && (
                <p className="mt-2 rounded-xl border border-line bg-sunken px-3 py-2 text-xs text-foreground/80">
                  {t("Mobility diese Woche: {n} · Ziel 2–3×. Fortschritte zeigen sich nach etwa 4–6 Wochen.", { n: mobWeek })}
                </p>
              )}
              {goal === "core" && (
                <p className="mt-2 rounded-xl border border-line bg-sunken px-3 py-2 text-xs text-foreground/80">
                  {t("Sixpack · Phase {p}/3 · diese Woche {w} von 2–3 Einheiten", { p: six.phase, w: six.week })}
                  {six.hoursSince != null && six.hoursSince < 44 ? ` · ${t("letzte vor {h} h", { h: Math.round(six.hoursSince) })}` : ""}
                  {" · "}<button type="button" className="font-semibold text-primary underline-offset-2 hover:underline" onClick={() => setSub("verlauf")}>{t("Taille messen")}</button>
                </p>
              )}
              {isAbs && <AbsOptions value={abs} onChange={setAbs} restricted={restricted} />}
            </div>
            <div>
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><span className="grid size-6 place-items-center rounded-full bg-primary text-xs text-primary-foreground">2</span>{t("Wie viel Zeit hast du?")}</p>
              <div className="grid grid-cols-6 gap-1.5">
                {(isAbs ? [10, 15, 20, 30, 45] : [20, 30, 45, 60, 75, 90]).map((m) => {
                  const on = (isAbs ? absMinutes : prefs.minutes) === m;
                  return (
                    <button key={m} type="button" aria-pressed={on} onClick={() => (isAbs ? setAbs({ minutes: m }) : setPrefs({ minutes: m }))}
                      className={cn("mv-press flex h-12 flex-col items-center justify-center rounded-xl border text-base font-semibold tabular-nums focus-visible:outline-2 focus-visible:outline-ring",
                        isAbs && m === 10 && "col-span-2", on ? "border-primary bg-primary text-primary-foreground" : "border-line bg-sunken")}>
                      {m}<span className={cn("text-[10px] font-normal", on ? "text-primary-foreground/80" : "text-foreground/60")}>{t("Min")}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="rounded-2xl border border-line">
              <button type="button" onClick={() => setMore((v) => !v)} aria-expanded={more}
                className="flex w-full items-center justify-between gap-2 px-3 py-3 text-left text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring">
                <span className="flex items-center gap-2"><SlidersHorizontal className="size-4" aria-hidden="true" />{t("Mehr Optionen")}</span>
                <span className="flex min-w-0 items-center gap-2 text-xs font-normal text-foreground/65">
                  <span className="truncate">{t(prefs.intensity === "locker" ? "Locker" : prefs.intensity === "hart" ? "Hart" : "Normal")} · {prefs.equipment.length === ALL_GEQUIP.length ? t("alle Geräte") : t("{n} Geräte", { n: prefs.equipment.length })}</span>
                  <ChevronDown className={cn("size-4 shrink-0 transition-transform", more && "rotate-180")} aria-hidden="true" />
                </span>
              </button>
              {more && (
                <div className="space-y-4 border-t border-line p-3">
                  {!isAbs && <Segmented label={t("Intensität")} value={restricted ? "locker" : prefs.intensity} onChange={(v) => { if (!restricted) setPrefs({ intensity: v }); }}
                    options={[{ value: "locker", label: t("Locker") }, { value: "normal", label: t("Normal") }, { value: "hart", label: t("Hart") }]} />}
                  {(goal === "kraft" || goal === "aufbau" || goal === "fitness") && (
                    <Segmented label={t("Schwerpunkt")} value={prefs.focus} onChange={(f) => setPrefs({ focus: f })}
                      options={[{ value: "auto", label: t("Automatisch") }, ...(["ganz", "ober", "unter", "push", "pull"] as GFocus[]).map((f) => ({ value: f, label: t(FOCUS_LABEL[f]) }))]} />
                  )}
                  <Segmented label={goal === "hyrox" ? t("Trainingsart") : t("Format")} value={prefs.variants?.[goal] ?? "auto"} onChange={(v) => setPrefs({ variants: { ...prefs.variants, [goal]: v } })}
                    options={[{ value: "auto", label: t("Abwechselnd") }, ...((goal === "hiit" ? HIIT_FORMATS : goal === "hyrox" ? HYROX_MODES : goal === "core" ? CORE_FORMATS : goal === "mobil" ? MOB_FORMATS : STRENGTH_FORMATS) as readonly string[]).map((v) => ({ value: v, label: t(VARIANT_LABEL[v] ?? v) }))]} />
                  {(goal === "kraft" || goal === "aufbau" || goal === "fitness") && (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-sunken px-3 py-2.5">
                      <Label htmlFor="tr-absfin" className="min-w-0 text-sm">{t("Bauch-Finisher anhängen")}<span className="block text-xs font-normal text-foreground/65">{t("2 Bauch-Supersätze am Ende, etwa 7 Min – zählt fürs Sixpack-Ziel")}</span></Label>
                      <Switch id="tr-absfin" checked={!!prefs.absFinisher} onCheckedChange={(v) => setPrefs({ absFinisher: v })} />
                    </div>
                  )}
                  {goal !== "mobil" && (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-sunken px-3 py-2.5">
                      <Label htmlFor="tr-mobprep" className="min-w-0 text-sm">{t("Mobilisieren & Dehnen einbauen")}<span className="block text-xs font-normal text-foreground/65">{t("Vorher 3 dynamische Übungen, nachher gezielte Dehnungen – ab 30 Min")}</span></Label>
                      <Switch id="tr-mobprep" checked={prefs.mobPrep !== false} onCheckedChange={(v) => setPrefs({ mobPrep: v })} />
                    </div>
                  )}
                  {goal === "hyrox" && (
                    <Segmented label={t("Hyrox-Division (Gewichte)")} value={prefs.hyroxDiv} onChange={(d) => setPrefs({ hyroxDiv: d })}
                      options={[{ value: "open_w", label: t("Open Frauen") }, { value: "open_m", label: t("Open Männer") }, { value: "pro_w", label: t("Pro Frauen") }, { value: "pro_m", label: t("Pro Männer") }]} />
                  )}
                  {!isAbs && <Segmented label={t("Dauer (Minuten)")} value={prefs.minutes} onChange={(m) => setPrefs({ minutes: m })} options={[20, 30, 45, 60, 75, 90, 120].map((m) => ({ value: m, label: String(m) }))} />}
                  <ToggleGroupField label={t("Was ist heute frei bzw. vorhanden?")}>
                    {ALL_GEQUIP.filter((q) => q !== "koerper").map((q) => (
                      <Toggle key={q} pressed={prefs.equipment.includes(q)} onClick={() => setPrefs({ equipment: prefs.equipment.includes(q) ? prefs.equipment.filter((x) => x !== q) : [...prefs.equipment, q] })}>{eqLabel(q)}</Toggle>
                    ))}
                  </ToggleGroupField>
                  <Button variant="link" size="sm" className="h-auto p-0" onClick={() => setPrefs({ equipment: ALL_GEQUIP })}>{t("Alle auswählen")}</Button>
                </div>
              )}
            </div>
            <Button className="mv-cta h-14 w-full rounded-2xl text-lg" onClick={create}>
              <span className="mv-shine" aria-hidden="true" /><Sparkles aria-hidden="true" />{t("Workout erstellen")}
            </Button>
          </Panel>
              </div>
            )}
          </div>
        </div>
      )}

      {(sub === "coach" || sub === "planen") && (
        <div className="mv-sub-in space-y-4">
          <CoachView res={coachRes} gym={gym} onAction={onCoachAction} onSlot={(p) => startSlot(p)} />
          <BlockPanel block={gym.block} goal={goal} onChange={(b) => setGym((g) => ({ ...g, block: b }))} />
          {onCalendarEnable && <GymScheduler enabled={calendarOn} onEnable={onCalendarEnable} minutes={prefs.minutes} title={t(GOAL_LABEL[goal])}
            events={gym.events ?? {}} onEvents={(fn) => setGym((g) => ({ ...g, events: fn(g.events ?? {}) }))} />}
        </div>
      )}

      {sub === "uebungen" && (
        <div className="mv-sub-in space-y-4">
          <MuscleExplorer sessions={gym.sessions} onStartMuscle={(m) => {
            if (needHealth()) return;
            setPreview(adjust(muscleWorkout(m, { goal: "aufbau", focus: "ganz", minutes: 30, intensity: effIntensity, level: experience, equipment: prefs.equipment, exclusions, skip: prefs.skip, sessions: gym.sessions, seed: Math.floor(Math.random() * 1e6), hyroxDiv: prefs.hyroxDiv })));
          }} />
          <div data-tour="tr-library"><GymLibrary equipment={prefs.equipment} /></div>
        </div>
      )}

      {sub === "verlauf" && (
        <div className="mv-sub-in space-y-4">
          <WeekPanel sessions={gym.sessions} />
          <AssessmentPanel tests={gym.tests ?? []} profile={gym.profile} sessions={gym.sessions} restricted={restricted}
            weight={[...(gym.body ?? [])].reverse().find((b) => b.weight != null)?.weight}
            onSave={(a, pr) => { setGym((g) => ({ ...g, tests: [...(g.tests ?? []), a].slice(-24), profile: pr })); toast.success(t("Leistungs-Check gespeichert")); }}
            onGoal={(g, v) => { setPrefs({ goal: g, variants: v ? { ...prefs.variants, [g]: v } : prefs.variants }); setSub("start"); window.scrollTo({ top: 0 }); }} />
          <SixpackPanel sessions={gym.sessions} body={gym.body ?? []} heightCm={gym.heightCm} onStart={createSixpack}
            onBody={(b) => setGym((g) => ({ ...g, body: b }))} onHeight={(h) => setGym((g) => ({ ...g, heightCm: h }))} />
          <AnalysisPanel sessions={gym.sessions} />
          <HistoryPanel sessions={gym.sessions} onDelete={(at) => setGym((g) => ({ ...g, sessions: g.sessions.filter((s) => s.at !== at) }))} />
          <p className="text-xs text-foreground/65">{t("Grundlagen: ACSM Position Stand 2026 zum Krafttraining (alle großen Muskelgruppen mindestens 2× pro Woche; ≥10 Sätze pro Muskel und Woche für Muskelaufbau), Meta-Analyse zu HIIT (Milanović 2015), Hyrox-Regelwerk 25/26. Inhalte sind ein Entwurf und ersetzen keine Trainerbetreuung.")}</p>
        </div>
      )}

      {preview && <Preview w={preview} setW={setPreview} onClose={() => setPreview(null)} onStart={() => start(preview)} onSave={() => saveWorkout(preview)} onReroll={create} exclusions={exclusions} experience={experience} equipment={prefs.equipment} skip={prefs.skip} sessions={gym.sessions} />}

      <Sheet open={mine} onOpenChange={setMine}>
        <SheetContent side="bottom" className="no-scrollbar mv-train max-h-[92dvh] overflow-y-auto rounded-t-3xl px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:mx-auto md:max-w-2xl">
          <SheetHeader className="px-0">
            <SheetTitle className="flex items-center gap-2 text-xl"><Settings2 className="size-5 text-primary" aria-hidden="true" />{t("Mein Studio")}</SheetTitle>
            <SheetDescription>{t("Gewichte, fehlende Geräte, Musik, Ergometer-Werte und Gesundheits-Check")}</SheetDescription>
          </SheetHeader>
          {mine && <StudioSettings gym={gym} setGym={setGym} />}
        </SheetContent>
      </Sheet>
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

function PreviewKeys({ onClose }: { onClose: () => void }) {
  const scope = useShortcutScope("preview");
  useAppShortcut("escape", onClose, { scope, description: t("Vorschau schließen") });
  return null;
}

function Preview({ w, setW, onStart, onSave, onReroll, onClose, exclusions, experience, equipment, skip, sessions }: {
  w: Workout; setW: (w: Workout) => void; onStart: () => void; onSave: () => void; onClose: () => void; onReroll: () => void; exclusions: Tag[]; experience: 1 | 2 | 3; equipment: GEquip[]; skip?: string[]; sessions: GymSession[];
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
  return createPortal(
    <div className="mv-train mv-sheet-in fixed inset-0 z-[55] flex h-[100dvh] flex-col bg-background" role="dialog" aria-modal="true" aria-labelledby="pv-title" data-tour="tr-preview">
      <PreviewKeys onClose={onClose} />
      <header className="shrink-0 border-b border-line px-3 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))]">
        <div className="mx-auto flex max-w-3xl items-start gap-2">
          <Button variant="ghost" size="icon" className="size-10 shrink-0" onClick={onClose} aria-label={t("Schließen")}><X aria-hidden="true" /></Button>
          <div className="min-w-0 flex-1">
            <Eyebrow>{t("Dein Workout")} · {t("ca. {n} Min", { n: total })} · {(() => { const exN = new Set(w.items.flatMap((x) => (x.kind === "timed" ? x.exIds : [x.exId]))).size; return w.items.some((x) => x.kind === "timed" && x.exIds.length > 1) ? t("{b} Blöcke · {e} Übungen", { b: w.items.length, e: exN }) : t("{n} Übungen", { n: exN }); })()}</Eyebrow>
            <h2 id="pv-title" className="text-xl font-semibold leading-tight tracking-tight">{w.title}</h2>
          </div>
          <Button variant="ghost" size="icon" className="size-10 shrink-0" onClick={onSave} aria-label={t("Als Favorit speichern")} title={t("Als Favorit speichern")}><Star aria-hidden="true" /></Button>
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3">
        <div className="mx-auto max-w-3xl space-y-3">
          {w.why.length > 0 && (
            <details className="rounded-2xl border border-line bg-sunken/60 px-3 py-2 text-sm">
              <summary className="cursor-pointer font-medium">{t("Warum dieses Workout?")}</summary>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-xs text-foreground/80">{w.why.map((x) => <li key={x}>{x}</li>)}</ul>
            </details>
          )}
          <p className="text-[11px] text-foreground/65">{t("Antippen zeigt die Übung. Tauschen, umsortieren oder entfernen – dann unten starten.")}</p>
      <ol className="divide-y divide-line rounded-2xl border border-line">
        {w.items.map((it, k) => {
          const alts = it.kind === "sets" ? alternatives(it.exId, { equipment, exclusions, level: experience, skip }) : [];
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
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary/15 text-xs font-semibold tabular-nums text-primary max-sm:hidden">{it.kind === "sets" && it.group ? it.group : k + 1}</span>
              {itemEx(it) && <button type="button" className="shrink-0" onClick={() => setDetail(itemEx(it)!)} aria-label={t("Übung ansehen")}><ExercisePhoto ex={itemEx(it)!} compact className="aspect-[4/3] w-16 rounded-xl sm:w-24" /></button>}
              <div className="min-w-0 flex-1">
                {itemEx(it) && it.kind !== "timed" ? (
                  <button type="button" className="text-left font-medium leading-tight underline-offset-4 hover:underline" onClick={() => setDetail(itemEx(it)!)}>{itemLabel(it)}</button>
                ) : <p className="font-medium leading-tight">{itemLabel(it)}</p>}
                <p className="text-xs text-foreground/75">{itemDetail(it)}{it.kind === "sets" && it.group ? ` · ${t("Supersatz")}` : ""}</p>
                {it.kind === "timed" && (it.list ?? (it.exIds.length > 1 ? [...new Set(it.exIds)].map((x) => gName(gById(x))) : [])).length > 0 && (
                  <ol className="mt-1 space-y-0.5 text-xs text-foreground/80">
                    {(it.list ?? [...new Set(it.exIds)].map((x) => gName(gById(x)))).map((x, j) => <li key={j} className="flex gap-1.5"><span className="w-4 shrink-0 text-right font-semibold tabular-nums text-primary">{j + 1}</span><span className="min-w-0">{x}</span></li>)}
                  </ol>
                )}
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
        </div>
      </div>
      <footer className="shrink-0 border-t border-line bg-background/95 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        <div className="mx-auto flex max-w-3xl gap-2">
          <Button variant="outline" className="h-14 rounded-2xl px-4" onClick={onReroll}><Shuffle aria-hidden="true" />{t("Neu würfeln")}</Button>
          <Button className="mv-cta h-14 flex-1 rounded-2xl text-lg" onClick={onStart}><span className="mv-shine" aria-hidden="true" /><Play aria-hidden="true" />{t("Los geht's")}</Button>
        </div>
      </footer>
      <ExerciseDetail ex={detail} open={!!detail} onOpenChange={(v) => { if (!v) setDetail(null); }} />
    </div>,
    document.body,
  );
}

/** Kurzer Konfetti-Regen zum Abschluss (reine CSS-Animation, bei „Bewegung reduzieren“ aus). */
function Confetti() {
  const colors = ["var(--primary)", "#ffd28a", "#8b7bff", "#5ee7ff", "#ff5e7a"];
  return (
    <div className="mv-confetti pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => (
        <span key={i} style={{ left: `${(i * 29) % 100}%`, background: colors[i % colors.length], animationDelay: `${(i * 47) % 600}ms`, animationDuration: `${1400 + ((i * 131) % 900)}ms`, ["--r" as string]: `${(i * 67) % 360}deg`, ["--dx" as string]: `${((i % 7) - 3) * 18}px` }} />
      ))}
    </div>
  );
}

function Summary({ w, startedAt, sessions, onSave, onClose, onFavorite }: { w: Workout; startedAt: number; sessions: GymSession[]; onSave: (s: GymSession) => void; onClose: () => void; onFavorite: () => void }) {
  const [fav, setFav] = useState(false);
  const [rpe, setRpe] = useState(7);
  useEffect(() => { say(t("Training geschafft. Richtig stark!")); vibrate([100, 60, 100, 60, 200]); }, []);
  const [minutes] = useState(() => Math.max(1, Math.round((Date.now() - startedAt) / 60000)));
  const items = w.items.filter((x): x is SetsItem => x.kind === "sets").map((x) => ({ exId: x.exId, sets: x.sets.filter((s) => s.done) })).filter((x) => x.sets.length);
  const sets = items.reduce((a, x) => a + x.sets.filter((s) => !s.warm).length, 0);
  const volume = Math.round(items.reduce((a, x) => a + x.sets.filter((s) => !s.warm).reduce((b, s) => b + (s.kg ?? 0) * (s.reps ?? 0), 0), 0));
  const splits = w.items.flatMap((x) => (x.kind === "station" && x.splitSec ? [x.splitSec] : []));
  const mobMin = Math.round(w.items.reduce((a, x) => a + (x.kind === "timed" && x.mob ? x.workSec * x.rounds : 0), 0) / 60);
  const prs = items.flatMap((x) => {
    const best = Math.max(0, ...x.sets.filter((s) => !s.warm && s.kg && s.reps).map((s) => e1rm(s.kg!, s.reps!)));
    const prev = Math.max(0, ...sessions.flatMap((s) => s.items.filter((y) => y.exId === x.exId).flatMap((y) => y.sets.filter((q) => !q.warm && q.done && q.kg && q.reps).map((q) => e1rm(q.kg!, q.reps!)))));
    return best > 0 && best > prev && prev > 0 ? [{ exId: x.exId, best }] : [];
  });
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="mv-train overflow-hidden">
        <Confetti />
        <DialogHeader><DialogTitle>{t("Stark trainiert!")}</DialogTitle><DialogDescription>{w.title}</DialogDescription></DialogHeader>
        <dl className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl border border-line bg-sunken p-2"><dt className="text-[11px] text-foreground/75">{t("Dauer")}</dt><dd className="text-base sm:text-xl font-semibold tabular-nums">{minutes} {t("Min")}</dd></div>
          <div className="rounded-xl border border-line bg-sunken p-2"><dt className="text-[11px] text-foreground/75">{t("Arbeitssätze")}</dt><dd className="text-base sm:text-xl font-semibold tabular-nums">{sets}</dd></div>
          <div className="rounded-xl border border-line bg-sunken p-2"><dt className="text-[11px] text-foreground/75">{volume || !mobMin ? t("Volumen") : t("Mobility")}</dt><dd className="text-base sm:text-xl font-semibold tabular-nums">{volume || !mobMin ? `${volume.toLocaleString(locale())} kg` : `${mobMin} ${t("Min")}`}</dd></div>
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

