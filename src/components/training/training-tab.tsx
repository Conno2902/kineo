// Trainingsmodus: Ad-hoc-Workouts fürs Fitnessstudio – getrennt von den Bewegungspausen.
// Gegliedert in Start (Empfehlung + Drei-Tipp-Konfigurator), Planen, Übungen und Verlauf; Durchführung im Fokus-Player.
import { RpeScale } from "@/components/training/rpe-scale";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type React from "react";
import { toast } from "sonner";
import {
  Activity, ArrowLeft, ArrowRight, Cloud, CloudOff, BatteryFull, BatteryLow, BatteryMedium, CalendarRange, Check, ChevronDown, ChevronUp, Compass, Dumbbell, Flame, GripVertical, Info, LineChart, MoreHorizontal, PersonStanding, Play, Repeat, Shield, Shuffle, Settings2, SlidersHorizontal, Sparkles, Star, Timer, Trash2, Trophy, X, Zap,
  HeartPulse,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Eyebrow, Panel, Segmented } from "@/components/movelet-ui";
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
import { t, tn, getLang, locale } from "@/i18n";
import { explainWorkout } from "@/lib/gym-why";
import { energyBase, kcalSession, kcalWorkout } from "@/lib/energy";
import { ageOf, hrZones, mergeCheckProfile, personOf, zoneBpm, zoneSpan, type Zones } from "@/lib/person";
import { PersonProfile } from "@/components/person-profile";
import { WeightPanel } from "@/components/training/weight-panel";
import { rememberProfileSex } from "@/lib/figure";
import { cn } from "@/lib/utils";
import type { Tag } from "@/data/movelet";
import { ALL_GEQUIP, GEQUIP_LABEL, MUSCLE_LABEL, gById, sideMode, type GEquip, type GymEx, type Muscle } from "@/data/gym";
import {
  alternatives, muscleWorkout, CORE_FORMATS, MOB_FORMATS, e1rm, estItem, FOCUS_LABEL, generateWorkout, GOAL_LABEL, HIIT_FORMATS, HYROX_MODES, sixpackStatus, STRENGTH_FORMATS, suggestFocus, suggestKg, VARIANT_LABEL, weeklySets,
  type GFocus, type GGoal, type GIntensity, type GymSession, type SetsItem, type Workout, type WItem,
} from "@/lib/gym-gen";

import { EQUIP_V2, EQUIP_V3, GYM_DEFAULT, type AbsHard, type AbsPrefs, type GymPrefs, type GymStore } from "@/lib/gym-store";
import { AbsOptions } from "@/components/training/abs-options";
import { GamesHub, QuickStart, type QuickFormat } from "@/components/training/games-hub";
import { EquipmentBar, EquipmentSheet } from "@/components/training/equipment-sheet";
import { GameWizard } from "@/components/training/game-wizard";
import { DeathBy } from "@/components/training/deathby";
import { StepRail, SummaryChips } from "@/components/training/game-setup";
import { gameSpec, type GameConfig, type GameKind } from "@/lib/gym-games";
import { DeckWizard } from "@/components/training/deck-wizard";
import { BenchPicker } from "@/components/training/bench-picker";
import { TaskPlayer } from "@/components/training/task-player";
import { deckSpec, type DeckConfig } from "@/lib/gym-deck";
import { readPlay, writePlay, type PlaySpec, type PlayState } from "@/lib/gym-play";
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

const BUILDER_STEPS = [{ label: "Ziel", icon: Trophy }, { label: "Zeit & Härte", icon: Timer }, { label: "Feinschliff", icon: SlidersHorizontal }];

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
  /** „Über dich“ direkt im Studio bearbeiten (z. B. aus der Kalorienangabe der Vorschau) */
  const [meOpen, setMeOpen] = useState(false);
  useEffect(() => { const h = () => setMeOpen(true); window.addEventListener("kineo:about-me", h); return () => window.removeEventListener("kineo:about-me", h); }, []);
  const [healthOpen, setHealthOpen] = useState(false);
  /** Geräte-Blatt „Dein Studio heute“, Baukasten (Schritt), Würfel/Glücksrad und „Death by …“. */
  const [eqOpen, setEqOpen] = useState(false);
  const [builder, setBuilder] = useState<number | null>(null);
  const [gameOpen, setGameOpen] = useState<GameKind | null>(null);
  const [deathOpen, setDeathOpen] = useState(false);
  /** „Mein Studio“ – alle Studio-Einstellungen an einem Ort, direkt im Studio (auch aus dem Profil erreichbar). */
  const [mine, setMine] = useState(false);
  useEffect(() => { const h = () => { setMine(false); setMeOpen(false); }; window.addEventListener("kineo:profil", h); return () => window.removeEventListener("kineo:profil", h); }, []);
  useEffect(() => {
    const open = () => setMine(true);
    window.addEventListener("kineo:mein-studio", open);
    return () => window.removeEventListener("kineo:mein-studio", open);
  }, []);
  const [summary, setSummary] = useState<{ w: Workout; startedAt: number } | null>(null);
  /* Kartenspiel & Workouts auf Zeit: laufendes Spiel (übersteht Neuladen), Assistent, Auswahl */
  const [play, setPlayState] = useState<PlayState | null>(readPlay);
  const setPlay = (p: PlayState | null) => { writePlay(p); setPlayState(p); };
  const [deckOpen, setDeckOpen] = useState(false);
  const [benchOpen, setBenchOpen] = useState(false);
  const [subLocal, setSubState] = useState<Sub>(readSub);
  const sub = subProp ?? subLocal;
  const setSub = (s: Sub) => { if (onSub) { onSub(s); return; } setSubState(s); try { localStorage.setItem(SUB_KEY, s); } catch { /* voll */ } };
  // Einmalige Übernahme früher nur lokal gemerkter Studio-Termine in den synchronisierten Speicher
  useEffect(() => {
    const local = readGymEvents();
    if (Object.keys(local).length) { setGym((g) => ({ ...g, events: { ...local, ...g.events } })); writeGymEvents({}); }
  }, [setGym]);
  // Einmalig: neue Geräte bestehenden Profilen ergänzen (V2: Cardio-Geräte, V3: Bänder, Gymnastikball, Faszienrolle)
  useEffect(() => {
    const v = gym.prefs.eqV ?? 1;
    if (v >= 3) return;
    setGym((g) => {
      let eq = g.prefs.equipment;
      if (v < 2 && eq.includes("bike")) eq = [...new Set([...eq, ...EQUIP_V2])];
      if (eq.length >= 8) eq = [...new Set([...eq, ...EQUIP_V3])];
      return { ...g, prefs: { ...g.prefs, eqV: 3, equipment: eq } };
    });
  }, [gym.prefs.eqV, setGym]);
  useEffect(() => { if (active) localStorage.setItem(ACTIVE_KEY, JSON.stringify(active)); else localStorage.removeItem(ACTIVE_KEY); }, [active]);
  /* Geschlecht aus dem Profil merken – bestimmt (auf „Automatisch“) die Person auf dem Begrüßungsbildschirm */
  useEffect(() => { rememberProfileSex(gym.profile?.sex); }, [gym.profile?.sex]);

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
  const build = (over?: { goal?: GGoal; variant?: string; focus?: GFocus; minutes?: number; equipment?: GEquip[] }) => {
    const eqNow = over?.equipment ?? prefs.equipment;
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
        level: lvl ?? experience, absLevel: lvl, mat, equipment: mat ? (abs.tools ?? ["kurzhantel"]) : eqNow, exclusions, skip: prefs.skip, sessions: gym.sessions,
        seed: Math.floor(Math.random() * 1e6), hyroxDiv: prefs.hyroxDiv }));
    }
    const pref = over?.variant ?? prefs.variants?.[over?.goal ?? goal] ?? "auto";
    // Im Hyrox-Block bestimmt die Phase die Trainingsart, solange „Abwechselnd“ gewählt ist
    const variant = goal === "hyrox" && pref === "auto" && phase?.hyroxVariant && !(restricted && phase.hyroxVariant === "simulation") ? phase.hyroxVariant : pref;
    return adjust(generateWorkout({ goal: over?.goal ?? goal, focus, absFinisher: !!prefs.absFinisher, mobPrep: prefs.mobPrep !== false, minutes: over?.minutes ?? prefs.minutes, intensity: effIntensity, level: experience,
      equipment: eqNow, exclusions, skip: prefs.skip, sessions: gym.sessions, seed: Math.floor(Math.random() * 1e6), hyroxDiv: prefs.hyroxDiv, variant }));
  };
  const needHealth = () => { if (!gym.health) { setHealthOpen(true); return true; } return false; };
  const create = () => { if (needHealth()) return; setPreview(build()); };
  const createSixpack = () => { if (needHealth()) return; setPrefs({ goal: "core", variants: { ...prefs.variants, core: "sixpack" } }); setPreview(build({ goal: "core", variant: "sixpack" })); };
  // Coach: Wochenplan + Empfehlungen; Empfehlungen der Woche werden für den Rückblick gemerkt
  const coachRes = useMemo(() => coach({ gym }), [gym]);
  useEffect(() => { const next = logWeek(gym.coachLog, coachRes); if (next) setGym((g) => ({ ...g, coachLog: next })); }, [coachRes, gym.coachLog, setGym]);
  const safeGoal = (g: GGoal): GGoal => (restricted && (g === "hiit" || g === "hyrox") ? "fitness" : g);
  const startSlot = (p: { goal: GGoal; focus?: GFocus; variant?: string; minutes?: number; equipment?: GEquip[] }) => {
    if (needHealth()) return;
    const g = safeGoal(p.goal);
    setPreview(build({ goal: g, focus: p.focus, variant: g === p.goal ? p.variant : undefined, minutes: p.minutes, equipment: p.equipment }));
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
  const startPlay = (spec: PlaySpec) => { setPlay({ spec, idx: 0, revealed: spec.kind === "bench", startedAt: Date.now(), pausedMs: 0, done: {} }); setDeckOpen(false); setBenchOpen(false); };
  const startDeck = (cfg: DeckConfig) => { setGym((g) => ({ ...g, deck: cfg })); startPlay(deckSpec(cfg)); };
  const openDeck = () => { if (!needHealth()) setDeckOpen(true); };
  const openBench = () => { if (!needHealth()) setBenchOpen(true); };
  /** Schnellstart: fehlende Geräte (nach Rückfrage) in „Dein Studio heute“ übernehmen und sofort damit planen. */
  const startFormat = (f: QuickFormat, add?: GEquip[]) => {
    const eq = add?.length ? [...new Set([...prefs.equipment, ...add])] : undefined;
    if (eq) setPrefs({ equipment: eq });
    startSlot({ goal: f.goal, variant: f.variant, minutes: f.minutes, equipment: eq });
  };
  const startGame = (cfg: GameConfig) => { setGym((g) => ({ ...g, games: { ...g.games, [cfg.kind]: cfg } })); startPlay(gameSpec(cfg)); setGameOpen(null); };
  /** Geführter Baukasten „Workout nach Ziel“: Ziel übernehmen, mit Schritt „Zeit & Härte“ öffnen. */
  const openBuilder = (g: GGoal) => { setPrefs({ goal: g }); setBuilder(1); };
  const createFromBuilder = () => { if (needHealth()) return; setBuilder(null); setPreview(build()); };
  const startSaved = (w: Workout) => { if (needHealth()) return; setPreview(adjust(refreshWorkout(w, gym.sessions))); };
  const saveWorkout = (w: Workout) => {
    setGym((g) => ({ ...g, saved: [...(g.saved ?? []).filter((x) => x.name !== w.title), { id: `S-${Date.now().toString(36)}`, name: w.title, at: new Date().toISOString(), w }].slice(-12) }));
    toast.success(t("Als Favorit gespeichert"));
  };
  const setFeel = (lv: Level3) => setGym((g) => ({ ...g, readiness: { day: todayKey(), sleep: lv, muscles: lv, mind: lv, energy: lv } }));
  /** Heute dran: nächste Einheit aus dem Wochenplan des Coaches, sonst die Empfehlung aus deinen Einstellungen. */
  const nextSlot = coachRes.next;
  const buildToday = () => (nextSlot ? (() => { const g = safeGoal(nextSlot.goal); return build({ goal: g, focus: nextSlot.focus, variant: g === nextSlot.goal ? nextSlot.variant : undefined, minutes: nextSlot.minutes }); })() : build());
  const isAbs = goal === "core" && (prefs.variants?.core ?? "auto") !== "zirkel" && (prefs.variants?.core ?? "auto") !== "saetze";
  const recoText = `${t(GOAL_LABEL[goal])}${(goal === "kraft" || goal === "aufbau" || goal === "fitness") ? ` · ${t(FOCUS_LABEL[prefs.focus === "auto" ? sugg.focus : prefs.focus])}` : ""}${isAbs ? ` · ${abs.mat !== false ? t("Matte") : t("Studio-Geräte")} · ${t(ABS_HARD_LABEL[absHard])}` : ""} · ${isAbs ? absMinutes : prefs.minutes} ${t("Min")}`;

  const todayPlan = nextSlot
    ? { title: `${nextSlot.label} · ${nextSlot.minutes ?? prefs.minutes} ${t("Min")}`, detail: [phase ? `${t("Block")}: ${phase.label}` : "", coachRes.headline !== t("Als Nächstes: {l}", { l: nextSlot.label }) ? coachRes.headline : "", readyEff?.level === "niedrig" ? t("Heute etwas leichter – passend zu deiner Tagesform.") : ""].filter(Boolean).join(" · ") || sugg.reason }
    : { title: recoText, detail: `${phase ? `${t("Block")}: ${phase.label} · ` : ""}${sugg.reason}` };
  if (play) return <TaskPlayer state={play} setState={setPlay} sessions={gym.sessions} kgBase={energyBase(gym).k}
    onSave={(sess) => { setGym((g) => ({ ...g, sessions: [...g.sessions, sess] })); setPlay(null); toast.success(t("Gespeichert – im Fortschritt sichtbar")); }}
    onExit={() => setPlay(null)} />;
  if (active) return <FocusPlayer onTour={onTour} active={active} setActive={setActive} sessions={gym.sessions} exclusions={exclusions} experience={experience} equipment={prefs.equipment}
    skip={prefs.skip} onSkip={(id) => setGym((g) => ({ ...g, prefs: { ...GYM_DEFAULT.prefs, ...g.prefs, skip: [...new Set([...(g.prefs.skip ?? []), id])] } }))}
    studio={studioOf(gym.studio)} notes={gym.exNotes ?? {}} onNote={(id, txt) => setGym((g) => ({ ...g, exNotes: { ...(g.exNotes ?? {}), [id]: txt } }))}
    hr={hrZones(personOf(gym))}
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
              <button type="button" onClick={() => setSub("coach")} className="mv-press shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-ring" aria-label={t("Wochenplan öffnen – {a} von {b} Workouts", { a: coachRes.done, b: coachRes.target })}>
                <Ring done={coachRes.done} total={coachRes.target} />
              </button>
            </div>
            {restricted && <p className="mt-2 rounded-lg border border-[var(--mv-warn)]/60 bg-[var(--mv-warn)]/10 px-3 py-2 text-xs">{t("Laut Gesundheits-Check: nur lockere Workouts, kein HIIT und keine Hyrox-Simulation – bitte vorher ärztlich abklären.")}</p>}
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
                <span className="mv-shine" aria-hidden="true" /><Play aria-hidden="true" />{t("Workout starten")}
              </Button>
              <Button variant="outline" className="h-14 shrink-0 rounded-2xl px-4" onClick={() => { if (!needHealth()) setPreview(buildToday()); }}>{t("Ansehen")}</Button>
            </div>
            {!gym.health && <p className="mt-2 text-xs text-foreground/75">{t("Vor dem ersten Training fragt Kineo einmalig 7 kurze Gesundheitsfragen.")}</p>}
          </div>

          {/* Dein Studio heute: EINE Stelle für die Geräte – gilt für alles darunter */}
          <EquipmentBar equipment={prefs.equipment} onEdit={() => setEqOpen(true)} />

          {/* Nach Ziel trainieren: Ziel antippen → geführter Baukasten (Zeit & Härte → Feinschliff) */}
          <section aria-labelledby="goal-h" className="space-y-3" data-tour="tr-config">
            <div>
              <h2 id="goal-h" className="mv-section-title">{t("Workout nach Ziel")}</h2>
              <p className="text-sm text-foreground/75">{t("Ziel antippen – Kineo fragt kurz nach Zeit und Härte und stellt das Workout passend zu deinen Geräten zusammen.")}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {GOALS.map((g) => {
                const dis = restricted && (g.id === "hiit" || g.id === "hyrox");
                return (
                  <button key={g.id} type="button" disabled={dis} onClick={() => openBuilder(g.id)}
                    className={cn("mv-press flex items-center gap-2.5 rounded-2xl border border-line bg-sunken px-2.5 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-40 lg:flex-col lg:items-center lg:text-center",
                      g.id === "mobil" && "col-span-2 sm:col-span-1")}>
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl text-white" style={{ background: g.glow }} aria-hidden="true"><g.icon className="size-5" /></span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold leading-tight">{t(GOAL_LABEL[g.id])}</span>
                      <span className="block text-[11px] leading-snug text-foreground/70">{t(g.desc)}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Spiele & Challenges */}
          <GamesHub onDeck={openDeck} onBench={openBench} onGame={(k) => { if (!needHealth()) setGameOpen(k); }} onDeathBy={() => { if (!needHealth()) setDeathOpen(true); }} restricted={restricted} sessions={gym.sessions} />

          {/* Schnellstart-Formate – fehlende Geräte werden erfragt statt gesperrt */}
          <QuickStart onFormat={startFormat} equipment={prefs.equipment} restricted={restricted} />

          {/* Zuletzt & Favoriten */}
          {(gym.last || (gym.saved ?? []).length > 0) && (
            <section aria-labelledby="fav-h" className="space-y-2">
              <h2 id="fav-h" className="mv-section-title">{t("Zuletzt & Favoriten")}</h2>
              <SavedWorkouts saved={gym.saved ?? []} last={gym.last} onStart={startSaved} onDelete={(id) => setGym((g) => ({ ...g, saved: (g.saved ?? []).filter((x) => x.id !== id) }))} />
            </section>
          )}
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
          <AssessmentPanel tests={gym.tests ?? []} profile={{ ...gym.profile, age: ageOf(gym.profile), weight: personOf(gym).kg }} sessions={gym.sessions} restricted={restricted}
            weight={[...(gym.body ?? [])].reverse().find((b) => b.weight != null)?.weight}
            onSave={(a, pr) => { setGym((g) => {
              // Neues Körpergewicht aus dem Check auch als Messung von heute ablegen – damit Profil, Kalorien und Verlauf übereinstimmen
              const prevKg = personOf(g).kg; const day = todayKey();
              const body = pr.weight && Math.abs(pr.weight - (prevKg ?? 0)) > 0.05
                ? [...(g.body ?? []).filter((x) => x.d !== day), { ...(g.body ?? []).find((x) => x.d === day), d: day, weight: pr.weight }].sort((x, y) => x.d.localeCompare(y.d)).slice(-200) : g.body;
              return { ...g, body, tests: [...(g.tests ?? []), a].slice(-24), profile: mergeCheckProfile(g.profile, pr) };
            }); toast.success(t("Leistungs-Check gespeichert")); }}
            onGoal={(g, v) => { setPrefs({ goal: g, variants: v ? { ...prefs.variants, [g]: v } : prefs.variants }); setSub("start"); window.scrollTo({ top: 0 }); setBuilder(1); }} />
          <WeightPanel body={gym.body ?? []} goalKg={gym.profile?.goalKg} onBody={(b) => setGym((g) => ({ ...g, body: b }))} onGoal={() => setMeOpen(true)} />
          <SixpackPanel sessions={gym.sessions} body={gym.body ?? []} heightCm={gym.heightCm} onStart={createSixpack}
            onBody={(b) => setGym((g) => ({ ...g, body: b }))} onHeight={(h) => setGym((g) => ({ ...g, heightCm: h }))} />
          <AnalysisPanel sessions={gym.sessions} />
          <HistoryPanel kgNow={energyBase(gym).k} sessions={gym.sessions} onDelete={(at) => setGym((g) => ({ ...g, sessions: g.sessions.filter((s) => s.at !== at) }))} />
          <p className="text-xs text-foreground/65">{t("Grundlagen: ACSM Position Stand 2026 zum Krafttraining (alle großen Muskelgruppen mindestens 2× pro Woche; ≥10 Sätze pro Muskel und Woche für Muskelaufbau), Meta-Analyse zu HIIT (Milanović 2015), Hyrox-Regelwerk 25/26. Inhalte sind ein Entwurf und ersetzen keine Trainerbetreuung.")}</p>
        </div>
      )}

      {preview && <Preview w={preview} setW={setPreview} onClose={() => setPreview(null)} onStart={() => start(preview)} onSave={() => saveWorkout(preview)} onReroll={create} exclusions={exclusions} experience={experience} equipment={prefs.equipment} skip={prefs.skip} sessions={gym.sessions} kg={energyBase(gym)} hr={hrZones(personOf(gym))} />}

      <Dialog open={meOpen} onOpenChange={setMeOpen}>
        <DialogContent className="mv-train max-h-[92dvh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader><DialogTitle>{t("Über dich")}</DialogTitle><DialogDescription>{t("Dieselben Angaben wie unter Profil › Über dich.")}</DialogDescription></DialogHeader>
          <PersonProfile gym={gym} setGym={setGym} />
        </DialogContent>
      </Dialog>

      <Sheet open={mine} onOpenChange={setMine}>
        <SheetContent side="bottom" className="no-scrollbar mv-train max-h-[92dvh] overflow-y-auto rounded-t-3xl px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:mx-auto md:max-w-2xl">
          <SheetHeader className="px-0">
            <SheetTitle className="flex items-center gap-2 text-xl"><Settings2 className="size-5 text-primary" aria-hidden="true" />{t("Mein Studio")}</SheetTitle>
            <SheetDescription>{t("Gewichte, fehlende Geräte, Musik, Ergometer-Werte und Gesundheits-Check")}</SheetDescription>
          </SheetHeader>
          {mine && <StudioSettings gym={gym} setGym={setGym} />}
        </SheetContent>
      </Sheet>
      {/* Workout nach Ziel – geführter Baukasten in drei Schritten (alles vorbelegt, „Workout erstellen“ jederzeit) */}
      <Sheet open={builder != null} onOpenChange={(v) => { if (!v) setBuilder(null); }}>
        <SheetContent side="bottom" className="no-scrollbar mv-train flex max-h-[94dvh] flex-col gap-0 overflow-hidden rounded-t-3xl p-0 md:mx-auto md:max-w-3xl">
          <SheetHeader className="border-b border-line px-4 pb-2 pt-4">
            <SheetTitle className="text-xl">{t("Workout nach Ziel")}</SheetTitle>
            <SheetDescription>{t("Drei kurze Schritte – alles ist sinnvoll vorbelegt, du kannst jederzeit erstellen.")}</SheetDescription>
            <StepRail steps={BUILDER_STEPS} step={builder ?? 0} onStep={setBuilder} />
          </SheetHeader>
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4">
            {builder === 0 && (
              <section aria-labelledby="bd-goal" className="space-y-3">
                <h3 id="bd-goal" className="text-lg font-semibold">{t("Was trainierst du?")}</h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {GOALS.map((g) => {
                    const dis = restricted && (g.id === "hiit" || g.id === "hyrox");
                    const on = prefs.goal === g.id;
                    return (
                      <button key={g.id} type="button" disabled={dis} aria-pressed={on} onClick={() => { setPrefs({ goal: g.id }); setBuilder(1); }}
                        className={cn("mv-press flex items-center gap-2.5 rounded-2xl border px-2.5 py-3 text-left focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-40",
                          on ? "border-primary bg-primary/10 shadow-[0_0_24px_-10px_var(--primary)]" : "border-line bg-sunken")}>
                        <span className="grid size-10 shrink-0 place-items-center rounded-xl text-white" style={{ background: g.glow }} aria-hidden="true"><g.icon className="size-5" /></span>
                        <span className="min-w-0"><span className="block text-sm font-semibold leading-tight">{t(GOAL_LABEL[g.id])}</span><span className="block text-[11px] leading-snug text-foreground/70">{t(g.desc)}</span></span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
            {builder === 1 && (
              <section aria-labelledby="bd-time" className="space-y-4">
                <h3 id="bd-time" className="flex items-center gap-2 text-lg font-semibold"><span className="grid size-8 place-items-center rounded-xl text-white" style={{ background: GOALS.find((g) => g.id === goal)?.glow }} aria-hidden="true"><Timer className="size-4" /></span>{t("Wie viel Zeit hast du?")}</h3>
                <div className={cn("grid gap-1.5", isAbs ? "grid-cols-5" : "grid-cols-4 sm:grid-cols-7")}>
                  {(isAbs ? [10, 15, 20, 30, 45] : [20, 30, 45, 60, 75, 90, 120]).map((m) => {
                    const on = (isAbs ? absMinutes : prefs.minutes) === m;
                    return (
                      <button key={m} type="button" aria-pressed={on} onClick={() => (isAbs ? setAbs({ minutes: m }) : setPrefs({ minutes: m }))}
                        className={cn("mv-press flex h-12 flex-col items-center justify-center rounded-xl border text-base font-semibold tabular-nums focus-visible:outline-2 focus-visible:outline-ring", on ? "border-primary bg-primary text-primary-foreground" : "border-line bg-sunken")}>
                        {m}<span className={cn("text-[10px] font-normal", on ? "text-primary-foreground/80" : "text-foreground/60")}>{t("Min")}</span>
                      </button>
                    );
                  })}
                </div>
                {!isAbs && (
                  <div>
                    <Segmented label={t("Intensität")} value={restricted ? "locker" : prefs.intensity} onChange={(v) => { if (!restricted) setPrefs({ intensity: v }); }}
                      options={[{ value: "locker", label: t("Locker") }, { value: "normal", label: t("Normal") }, { value: "hart", label: t("Hart") }]} />
                    <p className="mt-1.5 text-xs text-foreground/75">{t(prefs.intensity === "locker" ? "Mehr Reserve, längere Pausen – gut an müden Tagen." : prefs.intensity === "hart" ? "Nah an der Grenze, kürzere Pausen." : "Fordernd mit 1–3 Wiederholungen Reserve.")}{readyEff ? ` ${t("Deine Tagesform fließt automatisch mit ein.")}` : ""}</p>
                  </div>
                )}
                {goal === "mobil" && <p className="rounded-xl border border-line bg-sunken px-3 py-2 text-xs text-foreground/80">{t("Mobility diese Woche: {n} · Ziel 2–3×. Fortschritte zeigen sich nach etwa 4–6 Wochen.", { n: mobWeek })}</p>}
                {goal === "core" && (
                  <p className="rounded-xl border border-line bg-sunken px-3 py-2 text-xs text-foreground/80">
                    {t("Sixpack · Phase {p}/3 · diese Woche {w} von 2–3 Workouts", { p: six.phase, w: six.week })}
                    {six.hoursSince != null && six.hoursSince < 44 ? ` · ${t("letzte vor {h} h", { h: Math.round(six.hoursSince) })}` : ""}
                  </p>
                )}
                {isAbs && <AbsOptions value={abs} onChange={setAbs} restricted={restricted} />}
              </section>
            )}
            {builder === 2 && (
              <section aria-labelledby="bd-fine" className="space-y-4">
                <h3 id="bd-fine" className="text-lg font-semibold">{t("Feinschliff")}</h3>
                <Segmented label={goal === "hyrox" ? t("Trainingsart") : t("Format")} value={prefs.variants?.[goal] ?? "auto"} onChange={(v) => setPrefs({ variants: { ...prefs.variants, [goal]: v } })}
                  options={[{ value: "auto", label: t("Abwechselnd") }, ...((goal === "hiit" ? HIIT_FORMATS : goal === "hyrox" ? HYROX_MODES : goal === "core" ? CORE_FORMATS : goal === "mobil" ? MOB_FORMATS : STRENGTH_FORMATS) as readonly string[]).map((v) => ({ value: v, label: t(VARIANT_LABEL[v] ?? v) }))]} />
                {(goal === "kraft" || goal === "aufbau" || goal === "fitness") && (
                  <Segmented label={t("Schwerpunkt")} value={prefs.focus} onChange={(f) => setPrefs({ focus: f })}
                    options={[{ value: "auto", label: t("Automatisch") }, ...(["ganz", "ober", "unter", "push", "pull"] as GFocus[]).map((f) => ({ value: f, label: t(FOCUS_LABEL[f]) }))]} />
                )}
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
                {!(isAbs && abs.mat !== false) && <EquipmentBar equipment={prefs.equipment} onEdit={() => setEqOpen(true)} />}
              </section>
            )}
          </div>
          <footer className="border-t border-line bg-background/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-2.5">
            <SummaryChips items={[t(GOAL_LABEL[goal]), `${isAbs ? absMinutes : prefs.minutes} ${t("Min")}`, !isAbs && t(restricted ? "Locker" : prefs.intensity === "locker" ? "Locker" : prefs.intensity === "hart" ? "Hart" : "Normal"),
              isAbs && abs.mat !== false ? t("Matte") : prefs.equipment.length >= ALL_GEQUIP.length ? t("alle Geräte") : t("{n} Geräte", { n: prefs.equipment.filter((q) => q !== "koerper").length })]} />
            <div className="mt-2 flex items-center gap-2">
              {(builder ?? 0) > 0 && <Button variant="outline" className="h-12" onClick={() => setBuilder((builder ?? 1) - 1)}><ArrowLeft aria-hidden="true" />{t("Zurück")}</Button>}
              <span className="flex-1" />
              {(builder ?? 0) < 2 && <Button variant="ghost" className="h-12 max-sm:px-3" onClick={() => setBuilder((builder ?? 0) + 1)}>{t("Weiter")}<ArrowRight aria-hidden="true" /></Button>}
              <Button className="mv-cta h-12 px-5 text-base" onClick={createFromBuilder}><span className="mv-shine" aria-hidden="true" /><Sparkles aria-hidden="true" />{t("Workout erstellen")}</Button>
            </div>
          </footer>
        </SheetContent>
      </Sheet>
      <EquipmentSheet open={eqOpen} onOpenChange={setEqOpen} equipment={prefs.equipment} onChange={(eq) => setPrefs({ equipment: eq })} />
      {gameOpen && <GameWizard key={gameOpen} kind={gameOpen} open={!!gameOpen} onOpenChange={(v) => { if (!v) setGameOpen(null); }} gym={gym} exclusions={exclusions} experience={experience} onStart={startGame} />}
      {deathOpen && <DeathBy open={deathOpen} onOpenChange={setDeathOpen} gym={gym} exclusions={exclusions} kgBase={energyBase(gym).k}
        onSave={(sess, c) => { setGym((g) => ({ ...g, sessions: [...g.sessions, sess], deathBy: c })); setDeathOpen(false); toast.success(t("Gespeichert – im Fortschritt sichtbar")); }} />}
      {deckOpen && <DeckWizard open={deckOpen} onOpenChange={setDeckOpen} gym={gym} exclusions={exclusions} experience={experience} onStart={startDeck} />}
      {benchOpen && <BenchPicker open={benchOpen} onOpenChange={setBenchOpen} gym={gym} exclusions={exclusions} experience={experience} onStart={startPlay} />}
      <HealthCheck open={healthOpen} onOpenChange={setHealthOpen} health={gym.health} onSave={(flags, cleared) => { setGym((g) => ({ ...g, health: { at: new Date().toISOString(), flags, cleared } })); setHealthOpen(false); toast.success(t("Gesundheits-Check gespeichert")); }} />
      {summary && <Summary kg={energyBase(gym)} onFavorite={() => saveWorkout(summary.w)} w={summary.w} startedAt={summary.startedAt} sessions={gym.sessions} onClose={() => setSummary(null)}
        onSave={(sess) => { setGym((g) => ({ ...g, sessions: [...g.sessions, sess] })); setSummary(null); toast.success(t("Workout gespeichert")); }} />}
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
      <p><span className="text-3xl font-semibold tabular-nums">{week.length}</span> <span className="text-sm text-foreground/80">{week.length === 1 ? t("Workout") : t("Workouts")}</span></p>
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

type Phase = "warm" | "main" | "cool";
const phaseOf = (x: WItem): Phase => (x.kind === "timed" ? x.phase : "main");
const PHASE_LABEL: Record<Phase, string> = { warm: "Aufwärmen", main: "Hauptteil", cool: "Ausklang" };
const PHASE_DESC: Record<Phase, string> = { warm: "Puls hoch, Gelenke bereit machen", main: "Die eigentliche Arbeit", cool: "Runterfahren und dehnen" };
/** Übungen eines Zeitblocks in Reihenfolge (doppelte IDs = je Seite einmal). */
const blockExercises = (it: Extract<WItem, { kind: "timed" }>) => {
  const ids = [...new Set(it.exIds)];
  return ids.map((id, j) => ({ id, ex: gById(id), label: it.list && it.list.length === ids.length ? it.list[j] : gName(gById(id)), sides: it.exIds.filter((x) => x === id).length > 1 || sideMode(id) === "side" }));
};

/** Aktionen je Baustein: ansehen, tauschen, verschieben, entfernen – eine Schaltfläche statt vieler. */
function ItemActions({ it, k, open, onOpenChange, canUp, canDown, onMove, onSwap, onRemove, onShow, alts }: {
  it: WItem | null; k: number; open: boolean; onOpenChange: (v: boolean) => void; canUp: boolean; canDown: boolean; alts: GymEx[];
  onMove: (from: number, to: number) => void; onSwap: (k: number, id: string) => void; onRemove: (k: number) => void; onShow: (ex: GymEx) => void;
}) {
  const ex = it ? itemEx(it) : undefined;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{it ? itemLabel(it) : ""}</DialogTitle>
          <DialogDescription>{it ? itemDetail(it) : ""}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-2">
          {ex && it?.kind !== "timed" && <Button variant="outline" className="col-span-2 h-11 justify-start" onClick={() => { onOpenChange(false); onShow(ex); }}><Info aria-hidden="true" />{t("Übung ansehen")}</Button>}
          <Button variant="outline" className="h-11" disabled={!canUp} onClick={() => { onMove(k, k - 1); onOpenChange(false); }}><ChevronUp aria-hidden="true" />{t("Nach oben")}</Button>
          <Button variant="outline" className="h-11" disabled={!canDown} onClick={() => { onMove(k, k + 1); onOpenChange(false); }}><ChevronDown aria-hidden="true" />{t("Nach unten")}</Button>
        </div>
        {alts.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-sm font-semibold">{t("Tauschen gegen")}</p>
            <ul className="space-y-1.5">
              {alts.map((a) => (
                <li key={a.id}>
                  <button type="button" onClick={() => { onSwap(k, a.id); onOpenChange(false); }}
                    className="mv-press flex w-full items-center gap-3 rounded-xl border border-line bg-sunken/60 p-1.5 pr-3 text-left hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-ring">
                    <ExercisePhoto ex={a} compact className="aspect-[4/3] w-14 shrink-0 rounded-lg" />
                    <span className="min-w-0 flex-1"><span className="block text-sm font-medium leading-tight">{gName(a)}</span>
                      <span className="block truncate text-xs text-foreground/70">{a.equip.filter((q) => q !== "koerper").map(eqLabel).join(", ") || eqLabel("koerper")}</span></span>
                    <Repeat className="size-4 shrink-0 text-foreground/60" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {it && it.kind !== "timed" && (
          <Button variant="ghost" className="h-11 justify-start text-destructive hover:text-destructive" onClick={() => { onRemove(k); onOpenChange(false); }}><Trash2 aria-hidden="true" />{t("Aus dem Workout entfernen")}</Button>
        )}
      </DialogContent>
    </Dialog>
  );
}

const isCardio = (id: string) => gById(id)?.pattern === "kondition";

function Preview({ w, setW, onStart, onSave, onReroll, onClose, exclusions, experience, equipment, skip, sessions, kg, hr }: {
  w: Workout; setW: (w: Workout) => void; onStart: () => void; onSave: () => void; onClose: () => void; onReroll: () => void; exclusions: Tag[]; experience: 1 | 2 | 3; equipment: GEquip[]; skip?: string[]; sessions: GymSession[]; kg: ReturnType<typeof energyBase>; hr?: Zones | null;
}) {
  const total = Math.round(w.items.reduce((a, x) => a + estItem(x), 0) / 60);
  const [detail, setDetail] = useState<GymEx | null>(null);
  const [menu, setMenu] = useState<number | null>(null);
  const why = useMemo(() => explainWorkout(w, sessions), [w, sessions]);
  const kcal = useMemo(() => { const e = kcalWorkout(w, kg.k); return { ...e, low: Math.round(e.kcal * (1 - kg.range)), high: Math.round(e.kcal * (1 + kg.range)) }; }, [w, kg.k, kg.range]);
  const movable = (k: number) => k >= 0 && k < w.items.length && phaseOf(w.items[k]) === "main";
  const move = (from: number, to: number) => {
    if (from === to || !movable(from) || !movable(to)) return;
    const items = [...w.items]; const [x] = items.splice(from, 1); items.splice(to, 0, x);
    setW({ ...w, items }); vibrate(15);
  };
  const swap = (k: number, exId: string) => {
    const it = w.items[k]; if (it.kind !== "sets") return;
    const ex = gById(exId)!; const sug = suggestKg(ex, it.lo, it.hi, it.rir, sessions);
    const items = w.items.map((x, j) => (j === k ? { ...it, exId, note: sug.note, suggestKg: sug.kg, sets: it.sets.filter((s) => !s.warm).map(() => ({ kg: sug.kg, reps: null, rir: null })) } : x));
    setW({ ...w, items }); toast.success(t("Getauscht: {n}", { n: gName(ex) }));
  };
  const remove = (k: number) => setW({ ...w, items: w.items.filter((_, j) => j !== k) });

  /* Ziehen & Ablegen über den Griff – Maus, Stift und Finger gleichermaßen */
  const rowRefs = useRef<Map<number, HTMLLIElement>>(new Map());
  const [drag, setDrag] = useState<{ k: number; y0: number; dy: number; over: number } | null>(null);
  const onGripDown = (e: React.PointerEvent<HTMLButtonElement>, k: number) => {
    if (!movable(k)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ k, y0: e.clientY, dy: 0, over: k }); vibrate(10);
  };
  const onGripMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!drag) return;
    let over = drag.k;
    rowRefs.current.forEach((el, j) => {
      if (!movable(j) || j === drag.k) return;
      const r = el.getBoundingClientRect(); const mid = r.top + r.height / 2;
      if (j > drag.k && e.clientY > mid) over = Math.max(over, j);
      if (j < drag.k && e.clientY < mid) over = Math.min(over, j);
    });
    setDrag({ ...drag, dy: e.clientY - drag.y0, over });
  };
  const onGripUp = () => { if (drag) move(drag.k, drag.over); setDrag(null); };

  const phases: Phase[] = (["warm", "main", "cool"] as Phase[]).filter((p) => w.items.some((x) => phaseOf(x) === p));
  const phaseMin = (p: Phase) => Math.max(1, Math.round(w.items.filter((x) => phaseOf(x) === p).reduce((a, x) => a + estItem(x), 0) / 60));
  const exN = new Set(w.items.flatMap((x) => (x.kind === "timed" ? x.exIds : [x.exId]))).size;
  const menuIt = menu != null ? w.items[menu] ?? null : null;
  const menuAlts = menuIt && menuIt.kind === "sets" ? alternatives(menuIt.exId, { equipment, exclusions, level: experience, skip }).slice(0, 6) : [];
  const maxSets = Math.max(10, ...why.muscles.map((m) => m.week + m.today));
  /** Gibt es überhaupt Blöcke mit Ziel-Puls? Nur dann lohnt der Hinweis auf das fehlende Alter. */
  const zoneNeeded = w.items.some((x) => zoneSpan(x, w.goal, isCardio) != null);
  let num = 0;

  return createPortal(
    <div className="mv-train mv-sheet-in fixed inset-0 z-[55] flex h-[100dvh] flex-col bg-background" role="dialog" aria-modal="true" aria-labelledby="pv-title" data-tour="tr-preview">
      <PreviewKeys onClose={onClose} />
      <header className="shrink-0 border-b border-line px-3 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))]">
        <div className="mx-auto flex max-w-3xl items-start gap-2 lg:max-w-6xl">
          <Button variant="ghost" size="icon" className="size-10 shrink-0" onClick={onClose} aria-label={t("Schließen")}><X aria-hidden="true" /></Button>
          <div className="min-w-0 flex-1">
            <Eyebrow>{t("Dein Workout")}</Eyebrow>
            <h2 id="pv-title" className="text-xl font-semibold leading-tight tracking-tight">{w.title}</h2>
            <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-foreground/80">
              <span className="inline-flex items-center gap-1"><Timer className="size-3.5" aria-hidden="true" />{t("ca. {n} Min", { n: total })}</span>
              <span className="inline-flex items-center gap-1"><Dumbbell className="size-3.5" aria-hidden="true" />{tn(exN, "{n} Übung", "{n} Übungen")}</span>
              <span className="inline-flex items-center gap-1" title={t("Schätzung nach MET-Werten, ±20 %")}><Flame className="size-3.5" aria-hidden="true" />≈ {kcal.kcal} kcal</span>
            </p>
          </div>
          <Button variant="ghost" size="icon" className="size-10 shrink-0" onClick={onSave} aria-label={t("Als Favorit speichern")} title={t("Als Favorit speichern")}><Star aria-hidden="true" /></Button>
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3">
        <div className="mx-auto max-w-3xl space-y-4 lg:grid lg:max-w-6xl lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-x-6 lg:gap-y-4 lg:space-y-0">
          {/* Ablauf auf einen Blick: Phasen nach Zeitanteil */}
          <div className="lg:col-start-1 lg:row-start-1">
            <div className="flex h-2.5 gap-1 overflow-hidden rounded-full" aria-hidden="true">
              {phases.map((p) => <span key={p} className={cn("h-full rounded-full", p === "main" ? "bg-primary" : p === "warm" ? "bg-primary/45" : "bg-foreground/25")} style={{ flex: phaseMin(p) }} />)}
            </div>
            <ol className="mt-1.5 flex gap-1 text-[11px] text-foreground/75">
              {phases.map((p, j) => <li key={p} className="min-w-0 truncate" style={{ flex: phaseMin(p) }}><span className="font-semibold text-foreground">{j + 1} · {t(PHASE_LABEL[p])}</span> {phaseMin(p)}′</li>)}
            </ol>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-0 lg:col-start-2 lg:row-span-2 lg:row-start-1" aria-label={t("Hintergrund zum Workout")}>
          {/* Warum – Aufbau, Kontext, Studienlage */}
          <details className="group rounded-2xl border border-line bg-sunken/60 px-3 py-2 text-sm" open>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 py-1 font-semibold [&::-webkit-details-marker]:hidden">
              <span className="flex items-center gap-2"><Sparkles className="size-4 text-primary" aria-hidden="true" />{t("Warum dieses Workout?")}</span>
              <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="space-y-3 pb-1 pt-1.5">
              {why.context.length > 0 && (
                <section>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground/65">{t("Passend zu deinen letzten Tagen")}</p>
                  <ul className="mt-1 space-y-1 text-[13px] leading-snug text-foreground/85">{why.context.map((x) => <li key={x} className="flex gap-2"><CalendarRange className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" /><span>{x}</span></li>)}</ul>
                </section>
              )}
              {w.why.length > 0 && (
                <section>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground/65">{t("So ist es aufgebaut")}</p>
                  <ul className="mt-1 space-y-1 text-[13px] leading-snug text-foreground/85">{w.why.map((x) => <li key={x} className="flex gap-2"><Check className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" /><span>{x}</span></li>)}</ul>
                </section>
              )}
              {why.evidence.length > 0 && (
                <section>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground/65">{t("Was die Forschung sagt")}</p>
                  <ul className="mt-1 space-y-2 text-[13px] leading-snug text-foreground/85">
                    {why.evidence.map((x) => <li key={x.text} className="border-l-2 border-primary/50 pl-2.5">{x.text}<span className="mt-0.5 block text-[11px] text-foreground/60">{x.src}</span></li>)}
                  </ul>
                </section>
              )}
            </div>
          </details>
          <details className="group rounded-2xl border border-line bg-sunken/60 px-3 py-2 text-sm">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 py-1 font-semibold [&::-webkit-details-marker]:hidden">
              <span className="flex items-center gap-2"><Trophy className="size-4 text-primary" aria-hidden="true" />{t("Was bringt dir dieses Workout?")}</span>
              <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="space-y-3 pb-1 pt-1.5">
              <ul className="space-y-1 text-[13px] leading-snug text-foreground/85">{why.benefits.map((x) => <li key={x} className="flex gap-2"><Zap className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" /><span>{x}</span></li>)}</ul>
              {why.muscles.length > 0 && (
                <section>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground/65">{t("Harte Sätze pro Muskel – Woche + heute")}</p>
                  <ul className="mt-1.5 space-y-1.5">
                    {why.muscles.map((m) => (
                      <li key={m.m} className="grid grid-cols-[6.5rem_minmax(0,1fr)_3.5rem] items-center gap-2 text-xs">
                        <span className="truncate">{m.label}</span>
                        <span className="relative flex h-2 overflow-hidden rounded-full bg-track" aria-hidden="true">
                          <span className="h-full bg-foreground/35" style={{ width: `${(m.week / maxSets) * 100}%` }} />
                          <span className="h-full bg-primary" style={{ width: `${(m.today / maxSets) * 100}%` }} />
                          <span className="absolute inset-y-0 border-l border-dashed border-foreground/60" style={{ left: `${(10 / maxSets) * 100}%` }} />
                        </span>
                        <span className="text-right tabular-nums text-foreground/80">{m.week} + <span className="font-semibold text-foreground">{m.today}</span></span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-1 text-[11px] text-foreground/60">{t("Grau = diese Woche schon, Farbe = heute. Strich = 10 Sätze, ab dort wirkt Muskelaufbau am verlässlichsten.")}</p>
                </section>
              )}
              <p className="flex gap-2 text-[13px] leading-snug text-foreground/85"><Flame className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span>{t("Energieverbrauch: etwa {a}–{b} kcal (davon rund {n} kcal mehr als im Sitzen).", { a: kcal.low, b: kcal.high, n: kcal.net })} <span className="text-foreground/60">{kg.corrected ? t("Berechnet mit deinem Profil ({kg} kg, Grundumsatz).", { kg: String(kg.kg).replace(".", ",") }) : kg.known ? t("Berechnet mit {kg} kg Körpergewicht – mit Alter, Größe und Geschlecht im Profil wird es genauer.", { kg: String(kg.kg).replace(".", ",") }) : t("Mit {kg} kg gerechnet.", { kg: kg.kg })}</span>
                  {!kg.corrected && <button type="button" onClick={() => window.dispatchEvent(new Event("kineo:about-me"))} className="ml-1 font-semibold text-primary underline-offset-2 hover:underline">{t("Profil ergänzen")}</button>}</span></p>
            </div>
          </details>
          </aside>

          <div className="space-y-4 lg:col-start-1 lg:row-start-2">
          {!hr && zoneNeeded && (
            <div role="note" className="flex items-start gap-3 rounded-2xl border border-primary/40 bg-primary/10 p-3 text-sm">
              <HeartPulse className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold leading-tight">{t("Pulsbereiche fehlen – dein Alter ist nicht eingetragen")}</p>
                <p className="mt-0.5 text-[13px] leading-snug text-foreground/80">{t("Mit Alter oder Geburtsjahr zeigt Kineo je Block deinen Ziel-Puls, und der Coach sagt ihn im Workout an. Mit Ruhepuls wird es noch genauer.")}</p>
              </div>
              <Button size="sm" variant="outline" className="h-10 shrink-0 self-center" onClick={() => window.dispatchEvent(new Event("kineo:about-me"))}>{t("Alter eintragen")}</Button>
            </div>
          )}
          <p className="text-[11px] text-foreground/65">{t("Bild antippen zeigt die Übung. Am Griff ⠿ ziehen zum Umsortieren, ⋯ zum Tauschen oder Entfernen.")}</p>

          {phases.map((p, pj) => (
            <section key={p} aria-labelledby={`ph-${p}`}>
              <div className="mb-1.5 flex items-baseline justify-between gap-2 px-1">
                <h3 id={`ph-${p}`} className="flex items-center gap-2 text-sm font-semibold">
                  <span className={cn("grid size-6 place-items-center rounded-full text-xs", p === "main" ? "bg-primary text-primary-foreground" : "bg-primary/15 text-primary")}>{pj + 1}</span>
                  {t(PHASE_LABEL[p])}<span className="font-normal text-foreground/65">· {t(PHASE_DESC[p])}</span>
                </h3>
                <span className="shrink-0 text-xs tabular-nums text-foreground/70">{t("{n} Min", { n: phaseMin(p) })}</span>
              </div>
              <ol className="space-y-2">
                {w.items.map((it, k) => {
                  if (phaseOf(it) !== p) return null;
                  num += 1;
                  const ex = itemEx(it);
                  const dragging = drag?.k === k;
                  const target = drag && drag.over === k && drag.k !== k;
                  const sm = it.kind === "sets" ? sideMode(it.exId) : null;
                  return (
                    <li key={`${k}-${it.kind === "timed" ? it.title : it.exId}`} ref={(el) => { if (el) rowRefs.current.set(k, el); else rowRefs.current.delete(k); }}
                      style={dragging ? { transform: `translateY(${drag.dy}px)` } : undefined}
                      className={cn("relative rounded-2xl border border-line bg-glass transition-shadow", dragging && "z-10 border-primary shadow-2xl", target && (drag!.over > drag!.k ? "shadow-[0_3px_0_var(--primary)]" : "shadow-[0_-3px_0_var(--primary)]"))}>
                      <div className="flex items-center gap-2 p-2">
                        {movable(k) ? (
                          <button type="button" className="grid h-12 w-6 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-foreground/45 hover:bg-sunken active:cursor-grabbing"
                            aria-label={t("Verschieben: gedrückt halten und ziehen")} onPointerDown={(e) => onGripDown(e, k)} onPointerMove={onGripMove} onPointerUp={onGripUp} onPointerCancel={() => setDrag(null)}>
                            <GripVertical className="size-4" aria-hidden="true" />
                          </button>
                        ) : <span className="w-1 shrink-0" aria-hidden="true" />}
                        {ex && it.kind !== "timed" ? (
                          <button type="button" className="relative shrink-0" onClick={() => setDetail(ex)} aria-label={t("Übung ansehen")}>
                            <ExercisePhoto ex={ex} compact className="aspect-[4/3] w-[4.5rem] rounded-xl sm:w-24" />
                            <span className="absolute left-1 top-1 grid size-5 place-items-center rounded-full bg-black/70 text-[10px] font-bold text-white">{it.kind === "sets" && it.group ? it.group : num}</span>
                          </button>
                        ) : <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/15 text-xs font-bold text-primary">{num}</span>}
                        <div className="min-w-0 flex-1">
                          <p className="font-medium leading-tight">{itemLabel(it)}</p>
                          <p className="text-xs text-foreground/75">{itemDetail(it)}{sm === "side" ? ` · ${t("je Seite")}` : sm === "alt" ? ` · ${t("abwechselnd")}` : ""}</p>
                          {it.kind === "sets" && it.group && <span className="mt-0.5 inline-block rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">{t("Supersatz {g}", { g: it.group[0] })}</span>}
                          {(() => { const z = zoneBpm(hr, zoneSpan(it, w.goal, isCardio)); return z ? <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-semibold text-primary"><HeartPulse className="size-3" aria-hidden="true" />{t("Puls {a}–{b}", { a: z.lo, b: z.hi })} · {t(z.label)}</span> : null; })()}
                        </div>
                        {(it.kind !== "timed" || movable(k)) && (
                          <Button variant="ghost" size="icon" className="size-10 shrink-0 rounded-xl" aria-label={t("Optionen: {n}", { n: itemLabel(it) })} onClick={() => setMenu(k)}><MoreHorizontal aria-hidden="true" /></Button>
                        )}
                      </div>
                      {it.kind === "timed" && it.exIds.length > 0 && (
                        <ol className="space-y-1 border-t border-line px-2 pb-2 pt-1.5">
                          {blockExercises(it).map((b, j) => (
                            <li key={b.id}>
                              <button type="button" disabled={!b.ex} onClick={() => b.ex && setDetail(b.ex)} className="mv-press flex w-full items-center gap-2.5 rounded-lg px-1 py-0.5 text-left hover:bg-sunken focus-visible:outline-2 focus-visible:outline-ring">
                                <span className="w-4 shrink-0 text-right text-xs font-semibold tabular-nums text-primary">{j + 1}</span>
                                {b.ex && <ExercisePhoto ex={b.ex} compact className="aspect-[4/3] w-11 shrink-0 rounded-md" />}
                                <span className="min-w-0 flex-1 text-[13px] leading-tight">{b.label}</span>
                                {b.sides && !/\(/.test(b.label) && <span className="shrink-0 rounded-full border border-line px-1.5 text-[10px] text-foreground/75">{t("je Seite")}</span>}
                              </button>
                            </li>
                          ))}
                        </ol>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
          </div>
        </div>
      </div>
      <footer className="shrink-0 border-t border-line bg-background/95 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        <div className="mx-auto flex max-w-3xl gap-2 lg:max-w-6xl">
          <Button variant="outline" className="h-14 rounded-2xl px-4" onClick={onReroll}><Shuffle aria-hidden="true" />{t("Neu würfeln")}</Button>
          <Button className="mv-cta h-14 flex-1 rounded-2xl text-lg" onClick={onStart}><span className="mv-shine" aria-hidden="true" /><Play aria-hidden="true" />{t("Los geht's")}</Button>
        </div>
      </footer>
      <ItemActions it={menuIt} k={menu ?? -1} open={menu != null} onOpenChange={(v) => { if (!v) setMenu(null); }} alts={menuAlts}
        canUp={menu != null && movable(menu) && movable(menu - 1)} canDown={menu != null && movable(menu) && movable(menu + 1)}
        onMove={move} onSwap={swap} onRemove={remove} onShow={setDetail} />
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

function Summary({ w, startedAt, sessions, onSave, onClose, onFavorite, kg }: { w: Workout; startedAt: number; sessions: GymSession[]; onSave: (s: GymSession) => void; onClose: () => void; onFavorite: () => void; kg: ReturnType<typeof energyBase> }) {
  const [fav, setFav] = useState(false);
  const [rpe, setRpe] = useState(7);
  useEffect(() => { say(t("Workout geschafft. Richtig stark!")); vibrate([100, 60, 100, 60, 200]); }, []);
  const [minutes] = useState(() => Math.max(1, Math.round((Date.now() - startedAt) / 60000)));
  const items = w.items.filter((x): x is SetsItem => x.kind === "sets").map((x) => ({ exId: x.exId, sets: x.sets.filter((s) => s.done) })).filter((x) => x.sets.length);
  const sets = items.reduce((a, x) => a + x.sets.filter((s) => !s.warm).length, 0);
  const volume = Math.round(items.reduce((a, x) => a + x.sets.filter((s) => !s.warm).reduce((b, s) => b + (s.kg ?? 0) * (s.reps ?? 0), 0), 0));
  const splits = w.items.flatMap((x) => (x.kind === "station" && x.splitSec ? [x.splitSec] : []));
  const mobMin = Math.round(w.items.reduce((a, x) => a + (x.kind === "timed" && x.mob ? x.workSec * x.rounds : 0), 0) / 60);
  /* Energie: tatsächliche Dauer × MET des Trainingsziels, mit deiner Anstrengung (RPE) gewichtet */
  const kcal = Math.round(kcalSession({ at: "", title: w.title, goal: w.goal, focus: w.focus, minutes, items: [], variant: w.variant }, kg.k) * (0.8 + (rpe - 3) * 0.06));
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
        <dl className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
          <div className="rounded-xl border border-line bg-sunken p-2"><dt className="text-[11px] text-foreground/75">{t("Energie")}</dt><dd className="text-base sm:text-xl font-semibold tabular-nums">≈ {kcal} kcal</dd></div>
          <div className="rounded-xl border border-line bg-sunken p-2"><dt className="text-[11px] text-foreground/75">{t("Dauer")}</dt><dd className="text-base sm:text-xl font-semibold tabular-nums">{minutes} {t("Min")}</dd></div>
          <div className="rounded-xl border border-line bg-sunken p-2"><dt className="text-[11px] text-foreground/75">{t("Arbeitssätze")}</dt><dd className="text-base sm:text-xl font-semibold tabular-nums">{sets}</dd></div>
          <div className="rounded-xl border border-line bg-sunken p-2"><dt className="text-[11px] text-foreground/75">{volume || !mobMin ? t("Volumen") : t("Mobility")}</dt><dd className="text-base sm:text-xl font-semibold tabular-nums">{volume || !mobMin ? `${volume.toLocaleString(locale())} kg` : `${mobMin} ${t("Min")}`}</dd></div>
        </dl>
        <p className="text-[11px] leading-snug text-foreground/65">{kg.corrected ? t("Energie geschätzt aus Dauer, Trainingsart, Anstrengung und deinem Grundumsatz laut Profil (korrigierte MET-Methode, ±15 %). Genauer geht es nur mit Pulsmessung.") : t("Energie geschätzt aus Dauer, Trainingsart, Anstrengung und {kg} kg Körpergewicht (MET-Methode, ±20 %). Mit vollständigem Profil wird es genauer.", { kg: String(kg.kg).replace(".", ",") })}</p>
        {splits.length > 0 && <p className="text-sm">{t("Abschnitte")}: {splits.map(mmss).join(" · ")} ({t("gesamt")} {mmss(splits.reduce((a, b) => a + b, 0))})</p>}
        {prs.length > 0 && (
          <ul className="space-y-1 rounded-xl border border-primary/50 bg-primary/10 p-3 text-sm">
            {prs.map((p) => <li key={p.exId} className="flex items-center gap-2"><Trophy className="size-4 text-primary" aria-hidden="true" />{t("Neue Bestleistung")}: {gName(gById(p.exId))} ({t("ca. {kg} kg Maximalkraft", { kg: Math.round(p.best) })})</li>)}
          </ul>
        )}
        <RpeScale label={t("Wie anstrengend war das Workout? (1–10)")} value={rpe} onChange={setRpe} />
        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="ghost" onClick={onClose}>{t("Nicht speichern")}</Button>
          <Button variant="outline" disabled={fav} onClick={() => { onFavorite(); setFav(true); }}><Star aria-hidden="true" />{fav ? t("Als Favorit gespeichert") : t("Als Favorit speichern")}</Button>
          <Button onClick={() => onSave({ at: new Date().toISOString(), title: w.title, goal: w.goal, focus: w.focus, minutes, items, splits: splits.length ? splits : undefined, rpe, variant: w.variant, kcal })}><Check aria-hidden="true" />{t("Speichern")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function HistoryPanel({ sessions, onDelete, kgNow }: { sessions: GymSession[]; onDelete: (at: string) => void; kgNow: number }) {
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
        {recent.length === 0 ? <p className="mt-2 text-sm text-foreground/80">{t("Noch keine Workouts. Erstelle oben dein erstes.")}</p> : (
          <ul className="mt-2 divide-y divide-line">
            {recent.map((s) => {
              const sets = s.items.reduce((a, x) => a + x.sets.filter((q) => !q.warm).length, 0);
              return (
                <li key={s.at} className="flex items-center gap-3 py-2.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary" aria-hidden="true"><Dumbbell className="size-4" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{s.title}</p>
                    <p className="text-xs text-foreground/75">{new Date(s.at).toLocaleDateString(locale(), { weekday: "short", day: "numeric", month: "short" })} · {s.minutes} {t("Min")} · ≈ {s.kcal ?? kcalSession(s, kgNow)} kcal · {t("{n} Sätze", { n: sets })}{s.rpe ? ` · ${t("Anstrengung")} ${s.rpe}/10` : ""}</p>
                  </div>
                  <Button variant="ghost" size="icon" aria-label={t("Workout löschen")} onClick={() => onDelete(s.at)}><Trash2 aria-hidden="true" /></Button>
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

