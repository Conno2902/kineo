import { Activity as KeepAlive, lazy, startTransition, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { HScroll } from "@/components/hscroll";
import { ChapterPanel, ChapterTabs } from "@/components/chapter-tabs";
import { openChapter, useChapter } from "@/lib/chapter";
import type React from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import {
  Activity, AlertTriangle, Award, ChevronDown, Flame, Heart, Keyboard, ListPlus, ShieldCheck, SlidersHorizontal, Sparkles, Upload, BookOpen, CalendarClock, ChevronLeft, ChevronRight, Download, Eye, Feather, Gauge, Info, Smartphone, Cloud, Copy, Mail, Send, Hourglass, Users, Dumbbell, Compass,
  PictureInPicture2, Maximize2, Minimize2, Pause, Play, RotateCcw, Search, Shuffle, SkipBack, SkipForward, Trash2, Undo2, UserRound, Volume2, VolumeX, X, Zap, House, Wind, Moon,
  BellRing, Clock, Images, Lightbulb, FlaskConical, MessageSquarePlus, Share2, KeyRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { useAppShortcut, useShortcutScope } from "@/components/shortcut-provider";
import { useBackClose, useBackToStart } from "@/lib/back-close";
import type { View as CamView } from "@/components/mannequin/mannequin-3d";
import { flowState, planFlow, SEG_WORD, tempoText, type Side } from "@/data/exercise-flow";
import { PHOTO_META, photoFits } from "@/data/visual-meta";
import { useWorkClock } from "@/lib/flow-clock";
import { PhaseStrip, RepCounter, SideBadge } from "@/components/flow-hud";
import { FeedbackHost, FeedbackSheet, MyFeedbackList } from "@/components/feedback-sheet";
import { addFeedback, guessCategory, openFeedback, setFeedbackContext, syncFeedback } from "@/lib/feedback";
import { beep, canSpeakNow, speak, stopSpeaking, warmVoiceEngine } from "@/lib/coach";
import { coachOn, setSoundOn as setSignalPref, setTalkLevel, soundOn as signalsOn, talkLevel } from "@/components/training/training-shared";
import { AudioToggles } from "@/components/audio-toggles";
import { VoiceSettings } from "@/components/training/voice-settings";
import { personOf } from "@/lib/person";
import { useIsMobile } from "@/hooks/use-mobile";
import { useNarrow } from "@/hooks/use-narrow";
import { detectDevice, setFxPref } from "@/lib/device";
import { setVoiceFocusPrefs } from "@/lib/duck";
import { spNudgeVolume, spPause, spPlay } from "@/lib/spotify";
import { useThemePref, type ThemePref } from "@/lib/theme";
import { B_MOTTOS, S_MOTTOS, bueroForcesDark, useAppearance } from "@/lib/appearance";
import atriumBg from "@/assets/motto/atrium.webp";
import skylineBg from "@/assets/motto/skyline.webp";
import arenaBg from "@/assets/motto/arena.webp";
import loftBg from "@/assets/motto/loft.webp";
import outdoorBg from "@/assets/motto/outdoor.webp";
import { AppearanceSettings } from "@/components/appearance-settings";
import { MottoLayers } from "@/components/motto-layers";
import { shouldShowSplash, Splash } from "@/components/splash";
import { phoneDirect } from "@/lib/phone-mode";
import { clearLaunchTab, readLaunchTab } from "@/lib/launch";
import { clearShared, readShared, sharedQuestion } from "@/lib/share-target";
import { mirrorRead, mirrorWrite } from "@/lib/idb-mirror";
import officeBg from "@/assets/splash/office-bg.webp";
import { energyBase, kcalBreak, kcalBreakNet, kcalSession } from "@/lib/energy";
import { PersonProfile } from "@/components/person-profile";
import { rememberProfileSex } from "@/lib/figure";
import gymBg from "@/assets/splash/gym-bg.webp";
import { prefersReduced } from "@/lib/motion";
import { tapPoint, viewTransition } from "@/lib/motion-tokens";
import { Celebration3D } from "@/components/celebration-lazy";
import { preloadCelebration } from "@/lib/celebration-preload";
import { t as tr, tn, getLang, setLang, locale, exName, exCue, exSteps, exSafety, detailFor, regionLabel, equipLabel, tagLabel, catLabel, areaLabel, genText, type Lang } from "@/i18n";
import { onUiEnLoaded } from "@/i18n/ui-en-lazy";
import { SignatureArt, SignatureCard } from "@/components/signature-art";
import { sigBueroIds, sigCaption } from "@/lib/signature";
import { HoloCard } from "@/components/holo-card";
import { afterWorkdays, endAuszeit, startAuszeit, useAuszeit } from "@/lib/auszeit";
import { AuszeitSheet } from "@/components/auszeit-sheet";
import { WeekBand } from "@/components/week-band";
import { CalendarPlanner } from "@/components/calendar-planner";
import { usePauseCompanion } from "@/components/pause-companion";
import { SoundSettings } from "@/components/sound-settings";
import type { InvitePlan } from "@/lib/break-invite";
import { buzz, clearStartParams, pauseLink, readNudge, readStartParams, sendTeamsPing, snooze as writeSnooze, snoozedUntil, writeNudge, type NudgeCfg } from "@/lib/nudge";
import { playNudge, playSignal, playSwitch, unlockSound } from "@/lib/splash-sound";
import { DayRings } from "@/components/day-rings";
import { buildYearDays } from "@/lib/year-days";
import { setWakeWanted, useWakeLock } from "@/lib/wake-lock";
import { tempoBegin, tempoEnd, tempoRep, useTempoPrefs } from "@/lib/tempo";
import { WakeChip } from "@/components/wake-chip";
import { GYM_DEFAULT, type GymStore } from "@/lib/gym-store";
import { requestStudio, type StudioRequest } from "@/lib/assistant-bridge";
import { CTX_LABEL, CTX_ORDER, EV_PLAIN, effectOf, routineEffects, type Ctx } from "@/data/effects";
import { BITES, markBiteSeen, pickBite, seenBites, type Bite } from "@/data/knowledge";
import { KnowledgeBox, KnowledgeEntry } from "@/components/knowledge-box";
import { bitesOn, useSeenBites } from "@/lib/knowledge-prefs";
import { ProgramSheet } from "@/components/program-sheet";
import { CheckinMini, CheckinPanel, CheckinSheet, type CheckinContext } from "@/components/checkin";
import { useCheckins } from "@/data/checkin";
import { KineoCore } from "@/components/kineo-core";
import { Briefcase, CalendarDays, Check, History, LineChart, Mountain, Plus, type LucideIcon } from "lucide-react";
import type { TrainSub } from "@/components/training/training-tab";
// Schwere Teile erst bei Bedarf laden: 3D-Figur (three.js) und den Trainingsbereich
/** Nachladen mit Wiederholung: Im Studio bricht der Empfang oft kurz weg – dann einfach erneut versuchen, sobald wieder Netz da ist. */
function retryImport<T>(load: () => Promise<T>, tries = 4): Promise<T> {
  return load().catch((e: unknown) => {
    if (tries <= 1) throw e;
    return new Promise<T>((res, rej) => {
      const again = () => { window.removeEventListener("online", again); retryImport(load, tries - 1).then(res, rej); };
      if (typeof navigator !== "undefined" && !navigator.onLine) window.addEventListener("online", again);
      else window.setTimeout(again, 1200);
    });
  });
}
const Mannequin3D = lazy(() => retryImport(() => import("@/components/mannequin/mannequin-3d")).then((m) => ({ default: m.Mannequin3D })));
const TrainingTab = lazy(() => retryImport(() => import("@/components/training/training-tab")).then((m) => ({ default: m.TrainingTab })));
const AssistantPanel = lazy(() => retryImport(() => import("@/components/assistant-panel")).then((m) => ({ default: m.AssistantPanel })));
const ProgramStory = lazy(() => retryImport(() => import("@/components/program-story")).then((m) => ({ default: m.ProgramStory })));
/** Nach dem ersten Bild im Leerlauf vorladen, damit der Wechsel in „Übungen“ oder „Training“ sofort klappt – und das Studio auch ohne Empfang startet. */
const preloadHeavy = () => { void import("@/components/mannequin/mannequin-3d").catch(() => undefined); void import("@/components/training/training-tab").catch(() => undefined); void import("@/components/training/studio-settings").catch(() => undefined); };
const StageFallback = () => <div className="absolute inset-0 grid place-items-center" aria-hidden="true"><span className="size-10 animate-spin rounded-full border-2 border-white/15 border-t-primary" /></div>;
import { TrainingStatus } from "@/components/training/training-status";
import { afterGymBreak, gymWeek, nextGymEvent, readinessToday, todayKey, withReadiness } from "@/lib/gym-plan";
import type { ReadinessPayload } from "@/lib/assistant-brain";
import { weekPlan } from "@/lib/week-plan";
import { TARGET as STUDIO_TARGET } from "@/lib/gym-coach";
import { WeekBoard } from "@/components/week-board";
import { BRAND } from "@/lib/brand";
import { BrandMark, BrandWordmark } from "@/components/brand-logo";
import { BreathOrb, Celebration, CountUp, StartCountdown } from "@/components/effects";
import { CommandPalette, type PaletteItem } from "@/components/command-palette";
import { PROGRAMS, PROG_EV_LABEL, phaseFor, programWeek, sessionRoutine, sessionsThisWeek, type ActiveProgram, type ProgramRun } from "@/data/programs";
import { RoutineBuilder } from "@/components/routine-builder";
import { ShortcutHelp } from "@/components/onboarding-tour";
import { SpotlightTour, tourForTab, type TourId } from "@/components/spotlight-tour";
import { addBreakToOutlook, readEvents, useBusyDay, writeEvents } from "@/lib/outlook-calendar";
import { inviteHtml, inviteLocation, inviteSubject } from "@/lib/break-invite";
import { firstName, sendMailToSelf, sendTeamsSelfNote, useMyProfile } from "@/lib/m365";
import { IS_WEB } from "@/lib/platform";
import { completeWebLogin, renewWebLogin, renewWebLoginIfDue, requestTier, webAccount, webGrantedTiers, webReauthNeeded, webSignOut, webSignedIn, webTokenUsable } from "@/lib/web-account";
import { LegalDialog, markWebWelcomed, OwnerGuard, SYNC_AFTER_LOGIN, WebCareBanner, WebConnectDialog, WebWelcome, WebWelcomeInline } from "@/components/web-edition";
import { HostingReadiness, ShareApp } from "@/components/hosting-readiness";
import { BetaBadge, ReleaseNotes, WhatsNewDialog, whatsNewAutoDue } from "@/components/release-notes";
import { LicencePanel } from "@/components/licence-panel";
import { BalancePanel } from "@/components/balance-panel";
import { ProviderPanel } from "@/components/provider-panel";
import { ProfilePanel } from "@/components/profile-panel";
import { allExternalActivities } from "@/lib/providers";
import { ProGate } from "@/components/pro-gate";
import { useLicence } from "@/lib/use-licence";
import { useLocalName } from "@/lib/local-name";
import { APP_VERSION, standLabel } from "@/lib/release";
import { applySettings, lastBackup, parseBackup, saveBackup, storageProtected } from "@/lib/web-care";
import { deleteRemote, mergeShared, mergeStores, pullDoc, pushDoc, readMeta, trackChanges, writeMeta } from "@/lib/onedrive-sync";
import { migrateStored, shouldPersist, SCHEMA } from "@/lib/schema";
import { normalizeStored } from "@/lib/store-harden";
import { isMemoryStorage } from "@/lib/safe-storage";
import { askPermission, bestChannel, cacheMediaForOffline, cancelReminder, detectAbility, ensureWorker, explainChannel, notifyNow, applyUpdate, scheduleReminder, watchForUpdate, type ReminderChannel } from "@/lib/reminders";
import { WeekStory } from "@/components/week-story";
import { WeekCompare } from "@/components/week-compare";
import { DayPlanSheet } from "@/components/day-plan-sheet";
import { weekReview } from "@/lib/week-review";
import { myProgramIds, toggleFavIn } from "@/lib/favorites";
import { DayLine, type DayPlanItem } from "@/components/day-line";
import { MonthTeaser } from "@/components/month-teaser";
import { markMonthSeen, openMonthStory, teaserMonth } from "@/lib/month-recap";
import { APP_URL } from "@/lib/brand";
import { notAfterLunch, suggestBreaks } from "@/lib/slots";
import { dayKey, effectiveSlots, readLen, readMode, readOwn, writeMode, writeOwn } from "@/lib/own-slots";
import { activityGrid, goalWeekStreak, milestones, weekStart, workdayStreak } from "@/lib/achievements";
import { Eyebrow, Panel, RingTimer, Segmented, SitDial, Stat, Toggle, ToggleGroupField } from "@/components/movelet-ui";
import { cn } from "@/lib/utils";
import {
  AREA_GROUPS, EXERCISES, buildCustomRoutine, itemSecs, type Pos, REGION_LABEL, TAG_LABEL, alternative, shiftItem, fmt, generate, hardExclusion,
  type Equip, type Exercise, type GenInput, type Item, type PosMode, type Region, type Routine, type Tag,
} from "@/data/movelet";
const YearLandscape = lazy(() => retryImport(() => import("@/components/year-landscape")));
const MonthStory = lazy(() => retryImport(() => import("@/components/month-story")).then((m) => ({ default: m.MonthStory })));

/* ───────────── Lokale Speicherung (Privacy by Default: nichts verlässt das Gerät) ───────────── */

interface Profile { posMode: PosMode; equipment: Equip[]; chairStable: boolean; experience: 1 | 2 | 3; exclusions: Tag[]; floorOk: boolean }
type Anchor = "start" | "meeting" | "lunch" | "end";
const ANCHORS: { id: Anchor; when: string; then: string }[] = [
  { id: "start", when: "Wenn ich mit der Arbeit beginne", then: "starte ich mit 2 Minuten Mobilisation" },
  { id: "meeting", when: "Wenn ein Termin von 45 Minuten oder länger endet", then: "stehe ich auf und bewege mich 3 Minuten" },
  { id: "lunch", when: "Wenn meine Mittagspause endet", then: "mache ich eine kurze Aktivierung" },
  { id: "end", when: "Wenn noch 30 Minuten bis Feierabend sind", then: "löse ich Nacken und Rücken" },
];

interface Entry { at: string; minutes: number; ids: string[]; completed: boolean; fit?: "nein" | "teils" | "ja"; intensity?: "zu leicht" | "passend" | "zu viel"; complaint?: boolean; effect?: "frischer" | "gleich" | "mueder" }
interface Reminders { on: boolean; calendar?: boolean; mode: "zeiten" | "intervall"; times: string[]; interval: number; max: number; from: string; to: string }
interface Adapt { intensity: 1 | 2 | 3; regionLowUntil: Partial<Record<Region, string>>; dismissedOffer?: string }
interface CustomRoutine { id: string; name: string; ids: string[] }
interface Store { schema?: number; onboarded: boolean; profile: Profile; blocked: string[]; history: Entry[]; reminders: Reminders; weeklyGoal: number; adapt: Adapt; favorites: string[]; customRoutines: CustomRoutine[]; activeProgram?: ActiveProgram | null; programsDone?: string[]; programRuns?: ProgramRun[]; workdays: number[]; lunch: { on: boolean; from: string; to: string }; anchors?: Anchor[]; gym?: GymStore; a11y: { reduceMotion: boolean; largeText: boolean } }

const KEY = "movelet:v1";
const DEFAULT: Store = {
  schema: SCHEMA,
  onboarded: false,
  profile: { posMode: "gemischt", equipment: ["tisch", "wand"], chairStable: false, experience: 1, exclusions: [], floorOk: false },
  blocked: [],
  history: [],
  reminders: { on: false, mode: "zeiten", times: ["10:00", "13:00", "16:00"], interval: 60, max: 4, from: "08:30", to: "17:30" },
  weeklyGoal: 8,
  favorites: [],
  customRoutines: [],
  workdays: [1, 2, 3, 4, 5],
  lunch: { on: true, from: "12:00", to: "13:00" },
  anchors: [],
  a11y: { reduceMotion: false, largeText: false },
  adapt: { intensity: 1, regionLowUntil: {} },
};

function useStore() {
  // Beim Lesen auf das aktuelle Datenschema bringen: ein Stand aus einer älteren
  // App-Version läuft damit weiter, statt halb initialisiert zu sein. Ein Stand aus
  // einer NEUEREN Version wird nur gelesen und nicht zurückgeschrieben (siehe below).
  const loaded = useRef<{ future: boolean } | null>(null);
  const [store, setStore] = useState<Store>(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) { loaded.current = { future: false }; return DEFAULT; }
      const r = migrateStored<Store>(JSON.parse(raw) as Partial<Store>, DEFAULT);
      loaded.current = { future: r.future };
      return normalizeStored(r.store);
    } catch { loaded.current = { future: false }; return DEFAULT; }
  });
  /* Ist der lokale Stand weg (Browser hat aufgeraeumt), kommt er aus dem IndexedDB-Spiegel zurueck. */
  const mirrorTried = useRef(false);
  useEffect(() => {
    if (mirrorTried.current) return;
    mirrorTried.current = true;
    if (localStorage.getItem(KEY)) return;
    void mirrorRead(KEY).then((raw) => {
      if (!raw || localStorage.getItem(KEY)) return;
      try {
        const r = migrateStored<Store>(JSON.parse(raw) as Partial<Store>, DEFAULT);
        loaded.current = { future: r.future };
        setStore(normalizeStored(r.store));
      } catch { /* kaputter Spiegel: leer starten */ }
    });
  }, []);
  const fullWarned = useRef(false);
  useEffect(() => {
    // Ein neuerer Stand (andere App-Version/Tab) darf nicht überschrieben werden.
    if (loaded.current && !shouldPersist(loaded.current)) return;
    try {
      const json = JSON.stringify(store);
      localStorage.setItem(KEY, json);
      /* Zweite Schicht: IndexedDB-Spiegel (still, wenn IDB fehlt) */
      void mirrorWrite(KEY, json);
    }
    catch {
      // Speicher voll/gesperrt: die App läuft weiter, der Verlauf ist aber nicht gesichert.
      if (!fullWarned.current) {
        fullWarned.current = true;
        toast(tr("Speicher voll – Fortschritt wird nicht dauerhaft gesichert"), {
          description: tr("Bitte alte Rückmeldungen löschen oder eine Sicherung unter Profil › Daten & Datenschutz ablegen."),
          duration: 12000,
        });
      }
    }
  }, [store]);
  /* Zwei Tabs offen: Der andere Tab schreibt denselben Schlüssel. Statt dessen Stand zu
     verlieren, wird beim Eintreffen zusammengeführt (Verlauf, Routinen, Studio-Daten). */
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== KEY || !e.newValue) return;
      try {
        setStore((cur) => {
          const migrated = migrateStored<Store>(JSON.parse(e.newValue as string) as Partial<Store>, DEFAULT).store;
          const merged = normalizeStored(mergeStores(cur, migrated, true, readMeta(), undefined).store);
          return JSON.stringify(merged) === JSON.stringify(cur) ? cur : merged;
        });
      } catch { /* kaputter Stand im anderen Tab: eigenen behalten */ }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  return [store, setStore] as const;
}

type SyncState = { status: "aus" | "sync" | "ok" | "fehler"; at?: string; from?: string; step?: string };
const SYNC_STEP: Record<string, string> = { "read-meta": "Datei suchen", read: "Datei lesen", format: "Inhalt prüfen", write: "Speichern", delete: "Löschen", login: "Anmeldung nötig" };
/** Gleicht den Verlauf über eine Datei in der eigenen OneDrive zwischen Geräten ab. */
function useOneDriveSync(store: Store, setStore: React.Dispatch<React.SetStateAction<Store>>) {
  const [on, setOnState] = useState(() => localStorage.getItem("movelet:sync") === "1");
  const [state, setState] = useState<SyncState>(() => ({ status: on ? "sync" : "aus", at: localStorage.getItem("movelet:syncAt") ?? undefined }));
  const storeRef = useRef(store); storeRef.current = store;
  const prevRef = useRef(store);
  const skip = useRef(true);
  const busy = useRef(false);
  const pending = useRef(false);
  const onRef = useRef(on); onRef.current = on;
  const syncNow = useCallback(async () => {
    if (!onRef.current) return;
    if (busy.current) { pending.current = true; return; }
    busy.current = true; pending.current = false;
    setState((x) => ({ ...x, status: "sync" }));
    const localAtStart = localStorage.getItem("movelet:localAt") ?? "1970";
    try {
      // Bis zu drei Anläufe: Hat ein anderes Gerät zwischenzeitlich geschrieben,
      // lesen wir neu, führen zusammen und schreiben erneut – statt zu überschreiben.
      let attempt = 0;
      for (;;) {
        const remote = await pullDoc<Store>();
        let merged = storeRef.current;
        let meta = readMeta();
        if (remote) {
          // Auch der Stand aus der OneDrive kommt aus einer anderen App-Version:
          // erst migrieren, dann zusammenführen – sonst fehlen Felder im Merge.
          const migrated = migrateStored<Store>(remote.store as Partial<Store>, DEFAULT);
          const r = mergeStores(storeRef.current, migrated.store, remote.savedAt > localAtStart, meta, remote.meta);
          merged = r.store; meta = r.meta; writeMeta(meta);
          skip.current = true; prevRef.current = merged;
          setStore(merged);
        }
        // Einstellungen (Stimme, Töne, Aussehen, eigene Pausenzeiten …) je Schlüssel abgleichen
        const sh = mergeShared(remote?.settings);
        if (sh.applied.length && remote) toast.success(tr("Einstellungen vom {d} übernommen", { d: tr(remote.device) }));
        const res = await pushDoc(merged, meta, sh.out);
        if (res.conflict && attempt < 2) {
          // Konflikt: nichts überschrieben. Kurz warten, neu lesen, erneut zusammenführen.
          attempt += 1;
          await new Promise((r) => window.setTimeout(r, 400 * attempt));
          continue;
        }
        const at = res.savedAt;
        localStorage.setItem("movelet:syncAt", at);
        // Nur übernehmen, wenn während des Abgleichs nichts Neues dazukam
        if ((localStorage.getItem("movelet:localAt") ?? "1970") === localAtStart) localStorage.setItem("movelet:localAt", at);
        else pending.current = true;
        setState({ status: "ok", at, from: remote?.device });
        break;
      }
    } catch (e) {
      const step = SYNC_STEP[(e as Error)?.message ?? ""];
      console.warn("onedrive sync failed", step ?? "unbekannt");
      setState((x) => ({ ...x, status: "fehler", step }));
    } finally {
      busy.current = false;
      if (pending.current && onRef.current) window.setTimeout(() => { void syncNow(); }, 1500);
    }
  }, [setStore]);
  const setOn = (v: boolean) => { localStorage.setItem("movelet:sync", v ? "1" : "0"); onRef.current = v; setOnState(v); if (!v) setState((x) => ({ ...x, status: "aus" })); };
  useEffect(() => { if (on) void syncNow(); }, [on, syncNow]);
  /* Web-Ausgabe: Rückkehr von der Microsoft-Anmeldung abschließen und – falls gewünscht – den Sync einschalten */
  const [webAcc, setWebAcc] = useState(() => (IS_WEB ? webAccount() : null));
  const [reauth, setReauth] = useState(() => IS_WEB && webReauthNeeded());
  useEffect(() => {
    if (!IS_WEB) return;
    // Rückkehr von einer Anmeldung (Microsoft oder Spotify)? Dann beim Start nicht gleich wieder umleiten.
    const returning = /[?&](code|error)=/.test(window.location.search);
    void completeWebLogin().then((r) => {
      setReauth(webReauthNeeded());
      if (!r) {
        /* Microsoft lässt die Anmeldung von Web-Apps nach 24 Stunden ablaufen. Kurz vorher beim Start still erneuern
           (ein kurzes Neuladen, keine Eingabe) – so läuft der Geräte-Sync ohne Unterbrechung weiter. */
        if (!returning && localStorage.getItem("movelet:sync") === "1") void renewWebLoginIfDue();
        return;
      }
      setWebAcc(r.account);
      if (localStorage.getItem(SYNC_AFTER_LOGIN)) {
        localStorage.removeItem(SYNC_AFTER_LOGIN);
        localStorage.setItem("movelet:sync", "1"); onRef.current = true; setOnState(true);
      }
      // Kalender wurde beim Klick angefordert? Jetzt ist die Stufe da – einschalten.
      // Über ein Ereignis, weil der Zustand im Render-Body liegt (wie „kineo-settings").
      if (localStorage.getItem("kineo:calendarAfterLogin")) {
        localStorage.removeItem("kineo:calendarAfterLogin");
        if (webGrantedTiers().includes("kalender")) {
          localStorage.setItem("movelet:calendar", "1");
          window.dispatchEvent(new Event("kineo-calendar"));
        }
      }
      if (onRef.current) void syncNow();
      if (!r.silent) toast.success(tr("Angemeldet als {n}", { n: r.account.mail || r.account.name || "" }));
    }).catch(() => { setReauth(webReauthNeeded()); toast.error(tr("Anmeldung nicht abgeschlossen. Bitte erneut versuchen.")); });
  }, [syncNow]);
  const signOut = () => { webSignOut(); setWebAcc(null); setReauth(false); setOn(false); };
  /** Muss die Anmeldung erneuert werden, damit der Geräte-Sync weiterläuft? */
  const needLogin = IS_WEB && !!webAcc && on && ((state.status === "fehler" && state.step === "Anmeldung nötig") || (reauth && !webTokenUsable()));
  /* Lokale Änderungen merken (inkl. Löschungen) und nach kurzer Ruhe hochladen */
  useEffect(() => {
    const prev = prevRef.current; prevRef.current = store;
    if (skip.current) { skip.current = false; return; }
    writeMeta(trackChanges(prev, store, readMeta()));
    localStorage.setItem("movelet:localAt", new Date().toISOString());
    if (!on) return;
    const id = window.setTimeout(() => { void syncNow(); }, 4000);
    return () => window.clearTimeout(id);
  }, [store, on, syncNow]);
  /* Beim Zurückkehren zur App neu abgleichen (z. B. nach einer Pause auf dem Smartphone) */
  useEffect(() => {
    if (!on) return;
    const f = () => { void syncNow(); };
    /* Auf dem Smartphone feuert „focus“ oft nicht – daher auch beim Sichtbarwerden und wenn das Netz zurück ist */
    const v = () => { if (document.visibilityState === "visible") void syncNow(); };
    window.addEventListener("focus", f); window.addEventListener("online", f); document.addEventListener("visibilitychange", v);
    return () => { window.removeEventListener("focus", f); window.removeEventListener("online", f); document.removeEventListener("visibilitychange", v); };
  }, [on, syncNow]);
  /* Neues Gerät: Gibt es schon Kineo-Daten in der OneDrive, einmalig anbieten, sie zu übernehmen und ab jetzt abzugleichen */
  useEffect(() => {
    if (on || localStorage.getItem("movelet:sync") !== null || localStorage.getItem("movelet:syncAsked")) return;
    let alive = true;
    const id = window.setTimeout(() => {
      void pullDoc<Store>().then((doc) => {
        if (!alive || !doc || onRef.current) return;
        localStorage.setItem("movelet:syncAsked", "1");
        const when = new Date(doc.savedAt).toLocaleString(locale(), { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
        toast(tr("Deine Kineo-Daten sind schon in der OneDrive"), {
          description: tr("Stand {w}, zuletzt vom {d}. Übernehmen und ab jetzt alle Geräte automatisch abgleichen?", { w: when, d: tr(doc.device) }),
          duration: 60000,
          action: { label: tr("Übernehmen"), onClick: () => { localStorage.setItem("movelet:sync", "1"); onRef.current = true; setOnState(true); } },
          cancel: { label: tr("Nicht jetzt"), onClick: () => undefined },
        });
      }).catch(() => { /* ohne Netz oder ohne Datei: nichts anbieten */ });
    }, 3500);
    return () => { alive = false; window.clearTimeout(id); };
  }, [on]);
  /** Für „Alles löschen“: Sync aus und Datei in der OneDrive entfernen. */
  const wipe = async () => {
    const was = onRef.current;
    setOn(false);
    localStorage.removeItem("movelet:syncMeta"); localStorage.removeItem("movelet:localAt"); localStorage.removeItem("movelet:syncAt"); localStorage.removeItem("movelet:settingsSynced");
    if (was) await deleteRemote();
  };
  return { on, setOn, state, syncNow, wipe, webAcc, signOut, needLogin };
}

function durLabel(ms: number) { const m = Math.round(ms / 60_000); const h = Math.floor(m / 60); return h ? (m % 60 ? tr("{h} h {m} Min", { h, m: m % 60 }) : tr("{h} h", { h })) : tr("{n} Min", { n: m }); }

/** Längste zusammenhängende Termin-Strecke des Tages (Lücken unter 10 Min zählen nicht als Pause). */
function meetingRuns(busy: { start: number; end: number }[]) {
  const b = [...busy].sort((x, y) => x.start - y.start);
  const runs: { start: number; end: number }[] = [];
  for (const x of b) {
    const last = runs[runs.length - 1];
    if (last && x.start - last.end < 10 * 60_000) last.end = Math.max(last.end, x.end);
    else runs.push({ start: x.start, end: x.end });
  }
  return runs.filter((r) => r.end - r.start >= 120 * 60_000);
}

interface Preset { id: string; title: string; desc: string; minutes: number; focus: Region; energy: GenInput["energy"]; icon: typeof Zap; glow: string; posMode?: PosMode; discreet?: boolean; goal?: GenInput["goal"] }
/** Hintergrundfoto je Motto (Mottos ohne Foto haben eigene Muster). */
const WORLD_BG: Record<string, string> = { tageslicht: officeBg, atrium: atriumBg, skyline: skylineBg, nachtgym: gymBg, arena: arenaBg, loft: loftBg, outdoor: outdoorBg };

const PRESETS: Preset[] = [
  { id: "meeting-live", title: "Im Meeting", desc: "Unauffällig im Sitzen, auch mit Kamera", minutes: 3, focus: "ganzkoerper", energy: "normal", icon: Eye, glow: "linear-gradient(135deg,#5ee7ff,#2b8cff)", posMode: "sitzen", discreet: true },
  { id: "kraft", title: "Kraft-Snack", desc: "Kurze Kräftigung, ideal mit Band", minutes: 3, focus: "schultern", energy: "normal", icon: Gauge, glow: "linear-gradient(135deg,#ff8a5e,#ff3d77)", goal: "kraft" },
  { id: "power", title: "Power-Pause", desc: "Fordernd: Kraft und Puls, eine Stufe über deinem Profil", minutes: 8, focus: "ganzkoerper", energy: "munter", icon: Flame, glow: "linear-gradient(135deg,#ff5e3a,#c81d4e)", posMode: "stehen", goal: "power" },
  { id: "mobil", title: "Mobility & Dehnen", desc: "Tiefer dehnen: Hüfte, Brustwirbelsäule, Beine", minutes: 8, focus: "ganzkoerper", energy: "normal", icon: Feather, glow: "linear-gradient(135deg,#7cf5b0,#14b8a6)", goal: "mobil" },
  { id: "nacken", title: "Nacken-Reset", desc: "Verspannungen vom Bildschirm lösen", minutes: 2, focus: "nacken", energy: "normal", icon: RotateCcw, glow: "linear-gradient(135deg,#5ee7ff,#8b7bff)" },
  { id: "meeting", title: "Nach dem Meeting", desc: "Aufstehen, Brustkorb öffnen, durchatmen", minutes: 3, focus: "bws", energy: "normal", icon: Activity, glow: "linear-gradient(135deg,var(--mv-warn),#ff5e7a)" },
  { id: "boost", title: "Energie-Boost", desc: "Kreislauf anregen gegen das Tief", minutes: 5, focus: "ganzkoerper", energy: "munter", icon: Zap, glow: "linear-gradient(135deg,#ffd28a,var(--mv-warn))" },
  { id: "ruecken", title: "Rücken entlasten", desc: "Mobilisieren nach langem Sitzen", minutes: 5, focus: "ruecken", energy: "normal", icon: Shuffle, glow: "linear-gradient(135deg,#7cf5b0,#2bb3a3)" },
  { id: "hand", title: "Hände & Handgelenke", desc: "Für viel Tippen und Maus", minutes: 2, focus: "handgelenke", energy: "normal", icon: Feather, glow: "linear-gradient(135deg,#ff9ad5,#8b7bff)" },
  { id: "feierabend", title: "Feierabend-Entspannung", desc: "Runterfahren und abschalten", minutes: 5, focus: "entspannung", energy: "erschoepft", icon: Flame, glow: "linear-gradient(135deg,#8b7bff,#3b4cca)" },
];
const DURATIONS = [2, 3, 5, 8, 10, 15, 20];
const FOCI: Region[] = ["ganzkoerper", "nacken", "schultern", "bws", "ruecken", "handgelenke", "huefte", "beine", "sprunggelenke", "entspannung"];
const ALL_EQUIP: Equip[] = ["stuhl", "tisch", "wand", "band", "hantel", "matte", "rolle", "ball", "treppe", "kettlebell", "klimmzug", "miniband"];
const ALL_TAGS = Object.keys(TAG_LABEL) as Tag[];
const INT_LABEL = { 1: "Sanft", 2: "Moderat", 3: "Zügig" } as const;
const POS_LABEL: Record<PosMode, string> = { sitzen: "Sitzen", stehen: "Stehen", gemischt: "Gemischt" };
const ROLE_LABEL = { ein: "Einstieg", haupt: "Hauptteil", aus: "Ausklang" } as const;
const EV_LABEL = { E1: "direkt untersucht", E2: "aus Leitlinien/Prinzipien abgeleitet", E3: "nicht separat untersucht" } as const;
const VIEW_LABEL: Record<CamView, string> = { three: "3/4", front: "Front", side: "Seite", high: "Oben", close: "Nah" };
const byId = (id: string) => EXERCISES.find((e) => e.id === id);
const seatedFor = (ex: Exercise, mode: PosMode, pos?: string) => (pos ? pos === "S" : mode === "sitzen") && ex.pos.includes("S");

function regionSecs(items: { ex: Exercise; secs: number }[]) {
  const out: Partial<Record<Region, number>> = {};
  for (const it of items) for (const r of it.ex.regions) out[r] = (out[r] ?? 0) + Math.round(it.secs / it.ex.regions.length);
  return out;
}

/** 3D-Bühne mit Ansichtswahl */
/** Fotorealistische Übungsfotos fürs Büro: <id>.webp = Ausgangsposition, <id>-b.webp = Endposition. */
const OFFICE_PHOTOS = import.meta.glob("../assets/office/*.webp", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const officePhoto = (id: string, b = false) => OFFICE_PHOTOS[`../assets/office/${id.toLowerCase().replace("ex-", "ox-")}${b ? "-b" : ""}.webp`];
/** Ohne Foto (Bildfehler): kein Vorschaubild – die Bühne zeigt dann die bewegte 3D-Figur. */
const officeThumb = (id: string) => (PHOTO_META[id]?.issue ? undefined : officePhoto(id));
const STAGE_KEY = "kineo:stageMode";
type StageMode = "foto" | "3d";
const readStageMode = (): StageMode => { try { return localStorage.getItem(STAGE_KEY) === "3d" ? "3d" : "foto"; } catch { return "foto"; } };

/** Foto-Bühne: Start- und Endposition gleiten im Takt der Übung ineinander (gehaltene Dehnungen bleiben länger am Ziel).
 *  Welle 12: Takt aus dem Zähler (`repSecs`), gespiegelt für die andere Körperseite, bei Halteübungen ruht das Bild in der Zielposition. */
function PhotoStage({ ex, speed, playing, still, show, onCycle, mirrored, repSecs, hold }: { ex: Exercise; speed: number; playing: boolean; still: boolean; show: "ablauf" | "start" | "ende"; onCycle?: (n: number) => void; mirrored?: boolean; repSecs?: number; hold?: boolean }) {
  const a = officePhoto(ex.id), b = officePhoto(ex.id, true);
  const holdMotion = ex.motion === "stretch" || ex.motion === "breathe" || ex.cat === "Dehnung";
  const dur = repSecs ? repSecs / 2 / Math.max(0.25, speed) : (holdMotion ? 6 : 3.2) / Math.max(0.25, speed);
  const n = useRef(0);
  useEffect(() => { n.current = 0; }, [ex.id]);
  /* Welle 15: Bildprüfung sagt, ob sich Start- und Endbild überhaupt unterscheiden (gemessen in tools/photo-motion.py).
     Ohne Unterschied bleibt das Bild ruhig stehen – ein Wechsel wäre nur Flackern ohne Aussage. */
  const moves = PHOTO_META[ex.id]?.distinct !== false;
  const anim = moves && show === "ablauf" && playing && !still && !hold && !prefersReduced();
  const bOpacity = !moves ? 0 : show === "ende" || (show === "ablauf" && hold) ? 1 : show === "start" ? 0 : anim ? undefined : still ? 1 : 0;
  return (
    <div className="absolute inset-0 bg-black" role="img" aria-label={`${tr("Foto")}: ${exName(ex)}. ${exSteps(ex).join(" ")}${mirrored ? ` (${tr("gespiegelt für die andere Seite")})` : ""}`}>
      <div className={cn("absolute inset-0", mirrored && "-scale-x-100")}>
        {a && <img src={a} alt="" aria-hidden="true" decoding="async" draggable={false} className="absolute inset-0 size-full scale-110 select-none object-cover opacity-60 blur-2xl" />}
        {a && <img src={a} alt="" decoding="async" draggable={false} className="absolute inset-0 size-full select-none object-contain" />}
        {b && <img key={`${ex.id}-${anim}-${dur}`} src={b} alt="" decoding="async" draggable={false}
          onAnimationIteration={() => { n.current += 1; if (n.current % 2 === 0) onCycle?.(n.current / 2); }}
          className={cn("absolute inset-0 size-full select-none object-contain", anim && (holdMotion && !repSecs ? "mv-ph-hold" : "mv-ph-cycle"))}
          style={anim ? { animationDuration: `${dur}s` } : { opacity: bOpacity, transition: "opacity .5s ease" }} />}
      </div>
      <span className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/40 to-transparent" aria-hidden="true" />
    </div>
  );
}

function Stage({ ex, seated, className, speed = 1, playing = true, still = false, compact, onCycle, side, sync, hold }: {
  ex: Exercise; seated: boolean; className?: string; speed?: number; playing?: boolean; still?: boolean; compact?: boolean; onCycle?: (n: number) => void;
  /** Welle 12: aktuelle Körperseite, Takt des Zählers, Halteübung (Bild ruht in der Zielposition) */
  side?: Side | null; sync?: { frac: number; rep: number }; hold?: boolean;
}) {
  const [view, setView] = useState<CamView | undefined>(undefined);
  const [ghost, setGhost] = useState(true);
  useEffect(() => { setView(undefined); }, [ex.id]);
  const [smode, setSmodeState] = useState<StageMode>(readStageMode);
  useEffect(() => { const h = () => setSmodeState(readStageMode()); window.addEventListener("kineo-stage", h); return () => window.removeEventListener("kineo-stage", h); }, []);
  const setSmode = (m: StageMode) => { try { localStorage.setItem(STAGE_KEY, m); } catch { /* voll */ } window.dispatchEvent(new Event("kineo-stage")); };
  const [show, setShow] = useState<"ablauf" | "start" | "ende">("ablauf");
  useEffect(() => { setShow("ablauf"); }, [ex.id]);
  /* Foto nur, wenn es zur verlangten Position passt und keinen Bildfehler hat – sonst die 3D-Figur (kann sitzen und stehen) */
  const photoOk = !!officePhoto(ex.id) && photoFits(ex.id, seated);
  const photo = smode === "foto" && photoOk;
  const photoSide: Side = PHOTO_META[ex.id]?.side ?? "links";
  const ENVS = ["studio", "buero", "futur"] as const;
  const ENV_LABEL = { studio: "Studio", buero: "Homeoffice", futur: "Futuristisch" } as const;
  const readEnv = () => { const v = localStorage.getItem("movelet:env"); return (v === "buero" || v === "futur" ? v : "studio") as (typeof ENVS)[number]; };
  const [env, setEnvState] = useState(readEnv);
  useEffect(() => { const h = () => setEnvState(readEnv()); window.addEventListener("kineo-env", h); return () => window.removeEventListener("kineo-env", h); }, []);
  const cycleEnv = () => { const next = ENVS[(ENVS.indexOf(env) + 1) % ENVS.length]; localStorage.setItem("movelet:env", next); window.dispatchEvent(new Event("kineo-env")); };
  const chip = (on: boolean) => cn("mv-hit h-8 rounded-lg px-2.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-ring", on ? "bg-white text-neutral-950" : "text-white/90 hover:text-white");
  return (
    <div className={cn("mv-stage dark relative overflow-hidden rounded-2xl border border-line text-foreground", className)}>
      {photo ? <PhotoStage ex={ex} speed={speed} playing={playing} still={still} show={show} onCycle={onCycle} mirrored={!!side && side !== photoSide} repSecs={sync?.rep} hold={hold} /> : (
        <Suspense fallback={<StageFallback />}>
          <Mannequin3D exerciseId={ex.id} regions={ex.regions} seated={seated} view={view} speed={speed} playing={playing} still={still || !!hold} ghost={ghost} onCycle={onCycle}
            side={side ? (side === "links" ? "l" : "r") : undefined} sync={hold ? undefined : sync}
            label={`Animation: ${exName(ex)}. ${exSteps(ex).join(" ")}`} className="absolute inset-0" />
        </Suspense>
      )}
      <div className={cn("absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2", compact && "inset-x-2 bottom-2")}>
        {photo ? (
          <div className="flex gap-1 rounded-xl border border-line bg-black/45 p-1 backdrop-blur" role="group" aria-label={tr("Position")}>
            {(["ablauf", "start", "ende"] as const).map((v) => (
              <button key={v} type="button" aria-pressed={show === v} onClick={() => setShow(v)} className={chip(show === v)}>{tr({ ablauf: "Ablauf", start: "Start", ende: "Ende" }[v])}</button>
            ))}
          </div>
        ) : (
          <div className="flex gap-1 rounded-xl border border-line bg-black/45 p-1 backdrop-blur" role="group" aria-label={tr("Kameraansicht")}>
            {(["three", "front", "side", "high"] as CamView[]).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(view === v ? undefined : v)} className={chip(view === v)}>{tr(VIEW_LABEL[v])}</button>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          {photoOk && (
            <div className="flex gap-1 rounded-xl border border-line bg-black/45 p-1 backdrop-blur" role="group" aria-label={tr("Darstellung")}>
              <button type="button" aria-pressed={photo} onClick={() => setSmode("foto")} className={chip(photo)}>{tr("Foto")}</button>
              <button type="button" aria-pressed={!photo} onClick={() => setSmode("3d")} className={chip(!photo)}>3D</button>
            </div>
          )}
          {!photo && !compact && (<>
            <button type="button" aria-pressed={ghost} onClick={() => setGhost((g) => !g)}
              className={cn("flex h-10 items-center gap-1.5 rounded-xl border border-line bg-black/45 px-3 text-xs font-medium backdrop-blur focus-visible:outline-2 focus-visible:outline-ring", ghost ? "text-foreground" : "text-foreground/80")}>
              <Eye className="size-3.5" aria-hidden="true" />{tr("Zielposition")}
            </button>
            <button type="button" onClick={cycleEnv} aria-label={tr("Umgebung wechseln, aktuell: {env}", { env: tr(ENV_LABEL[env]) })}
              className="flex h-10 items-center gap-1.5 rounded-xl border border-line bg-black/45 px-3 text-xs font-medium text-foreground/90 backdrop-blur focus-visible:outline-2 focus-visible:outline-ring">
              <Sparkles className="size-3.5" aria-hidden="true" />{tr(ENV_LABEL[env])}
            </button>
          </>)}
        </div>
      </div>
    </div>
  );
}

/** Körperkarte: Anteil der Bewegungszeit je Region (Farbe ist hier die Information). */
function BodyMap({ secs, title, onPick }: { secs: Partial<Record<Region, number>>; title: string; onPick?: (r: Region) => void }) {
  const max = Math.max(1, ...Object.values(secs).map((v) => v ?? 0));
  const op = (r: Region) => 0.1 + 0.9 * ((secs[r] ?? 0) / max);
  const shape = (r: Region, el: ReactNode) => <g key={r} style={{ opacity: op(r) }} onClick={onPick ? () => onPick(r) : undefined} className={cn("fill-primary transition-opacity", onPick && "cursor-pointer hover:!opacity-100")}>{el}</g>;
  const rows = (Object.keys(REGION_LABEL) as Region[]).filter((r) => (secs[r] ?? 0) > 0).sort((a, b) => (secs[b] ?? 0) - (secs[a] ?? 0));
  return (
    <figure className="flex items-start gap-5">
      <svg viewBox="0 0 120 230" className="h-52 w-auto shrink-0" role="img" aria-labelledby="bm-t bm-d">
        <title id="bm-t">{title}</title>
        <desc id="bm-d">{rows.length ? rows.map((r) => `${regionLabel(r)} ${fmt(secs[r] ?? 0)}`).join(", ") : tr("Noch keine Bewegungszeit")}</desc>
        <g className="fill-none stroke-line-strong" strokeWidth="1.5">
          <circle cx="60" cy="22" r="14" /><path d="M36 48h48l8 70H28z" /><path d="M40 120h40l-4 100H44z" />
        </g>
        {shape("nacken", <rect x="53" y="36" width="14" height="10" rx="3" />)}
        {shape("schultern", <path d="M30 46h60l-4 14H34z" />)}
        {shape("bws", <rect x="40" y="62" width="40" height="26" rx="4" />)}
        {shape("ruecken", <rect x="40" y="90" width="40" height="22" rx="4" />)}
        {shape("handgelenke", <g><circle cx="20" cy="122" r="7" /><circle cx="100" cy="122" r="7" /></g>)}
        {shape("huefte", <rect x="38" y="114" width="44" height="16" rx="4" />)}
        {shape("beine", <g><rect x="42" y="132" width="16" height="70" rx="5" /><rect x="62" y="132" width="16" height="70" rx="5" /></g>)}
        {shape("sprunggelenke", <g><rect x="42" y="204" width="16" height="12" rx="3" /><rect x="62" y="204" width="16" height="12" rx="3" /></g>)}
        <path d="M30 48l-12 70M90 48l12 70" className="stroke-line-strong" strokeWidth="6" strokeLinecap="round" />
      </svg>
      <figcaption className="min-w-0 flex-1">
        <p className="mb-2 text-sm font-medium">{title}</p>
        {rows.length === 0 ? <p className="text-sm">{tr("Noch keine Bewegungszeit.")}</p> : (
          <ul className="space-y-1.5 text-sm">
            {rows.map((r) => (
              <li key={r} className="border-b border-line pb-1.5">
                {onPick ? (
                  <button type="button" onClick={() => onPick(r)} className="mv-hit flex min-h-7 w-full items-center justify-between gap-3 rounded text-left hover:text-primary focus-visible:outline-2 focus-visible:outline-ring">
                    <span>{regionLabel(r)}</span><span className="tabular-nums">{fmt(secs[r] ?? 0)}</span>
                  </button>
                ) : (<span className="flex justify-between gap-3"><span>{regionLabel(r)}</span><span className="tabular-nums">{fmt(secs[r] ?? 0)}</span></span>)}
              </li>
            ))}
          </ul>
        )}
        {onPick && <p className="mt-2 text-xs text-foreground/75">{tr("Region antippen, um passende Übungen zu sehen.")}</p>}
      </figcaption>
    </figure>
  );
}

/* ───────────── Onboarding ───────────── */

function Onboarding({ initial, onDone }: { initial: Profile; onDone: (p: Profile, tryNow: boolean) => void }) {
  /* Erster Start in drei Schritten: Begrüßung (Splash) → Willkommen & Sicherheit → Deine Bedingungen → erste Pause.
     Rechtliche Hinweise bleiben vollständig, nur zusammengelegt; die Tour wird danach nur angeboten. */
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Profile>(initial);
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const headRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => { headRef.current?.focus(); }, [step]);
  const preview = EXERCISES.find((e) => e.id === (step === 0 ? "EX-017" : "EX-004"))!;
  const avoidN = p.exclusions.length;
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:py-14">
      <div className="flex flex-col">
        <div className="mb-6 flex items-center gap-3"><BrandMark className="size-11" /><BrandWordmark /></div>
        <ol className="mb-6 flex items-center gap-2 text-xs font-medium text-foreground/70" aria-label={tr("Fortschritt")}>
          {[tr("Willkommen"), tr("Deine Bedingungen")].map((s, k) => (
            <li key={s} aria-current={k === step ? "step" : undefined} className="flex flex-1 flex-col gap-1.5">
              <span className={cn("h-1 rounded-full transition-colors", k <= step ? "bg-primary shadow-[0_0_12px_var(--primary)]" : "bg-track")} aria-hidden="true" />
              <span className={cn(k === step && "text-foreground")}>{k + 1}. {s}</span>
            </li>
          ))}
        </ol>
        {step === 0 && (
          <section className="space-y-5">
            <h1 ref={headRef} tabIndex={-1} className="text-3xl font-semibold tracking-tight outline-none md:text-4xl">{tr("Bewegungspausen, die in deinen Arbeitstag passen")}</h1>
            <Panel className="p-5 text-[15px] leading-relaxed">
              <p className="mb-3 flex items-center gap-2 font-medium"><Info className="size-4 text-primary" aria-hidden="true" />{tr("Bevor du startest")}</p>
              <p>{tr("Kineo bietet sanfte Bewegungspausen für gesunde Erwachsene. Es ersetzt keine ärztliche oder physiotherapeutische Beratung.")}</p>
              <p className="mt-2">{tr("Starte keine Bewegungspause bei akuten Schmerzen, Fieber, frischen Verletzungen oder wenn dir ärztlich von Bewegung abgeraten wurde.")}</p>
              <p className="mt-2">{tr("Brich sofort ab bei Schmerz, Schwindel, Atemnot, Druck in der Brust, Taubheit oder Kribbeln. Lass anhaltende Beschwerden ärztlich abklären.")}</p>
            </Panel>
            <WebWelcomeInline />
            <Button size="lg" className="mv-cta h-12 px-6 text-base" onClick={() => { markWebWelcomed(); setStep(1); }}><span className="mv-shine" aria-hidden="true" />{tr("Verstanden – weiter")}<ChevronRight aria-hidden="true" /></Button>
          </section>
        )}
        {step === 1 && (
          <section className="space-y-5">
            <h1 ref={headRef} tabIndex={-1} className="text-3xl font-semibold tracking-tight outline-none">{tr("Wo und womit bewegst du dich?")}</h1>
            <p className="-mt-2 text-sm text-foreground/75">{tr("Ein Blick genügt – alles ist vorausgefüllt und jederzeit unter Profil änderbar.")}</p>
            <Segmented label={tr("Meistens im")} value={p.posMode} onChange={(v) => setP({ ...p, posMode: v })}
              options={(["sitzen", "stehen", "gemischt"] as PosMode[]).map((m) => ({ value: m, label: tr(POS_LABEL[m]) }))} />
            <ToggleGroupField label={tr("Griffbereit")}>
              {ALL_EQUIP.map((e) => <Toggle key={e} pressed={p.equipment.includes(e)} onClick={() => setP({ ...p, equipment: toggle(p.equipment, e) })}>{equipLabel(e)}</Toggle>)}
            </ToggleGroupField>
            <div className="flex items-center gap-3">
              <Switch id="chair" checked={p.chairStable} onCheckedChange={(v) => setP({ ...p, chairStable: v, equipment: v && !p.equipment.includes("stuhl") ? [...p.equipment, "stuhl"] : p.equipment })} />
              <Label htmlFor="chair">{tr("Mein Stuhl ist standfest und hat keine Rollen")}</Label>
            </div>
            <Segmented label={tr("Bewegungserfahrung")} value={p.experience} onChange={(v) => setP({ ...p, experience: v })}
              options={([1, 2, 3] as const).map((x) => ({ value: x, label: tr(["Wenig", "Mittel", "Viel"][x - 1]) }))} />
            <details className="mv-reach group rounded-2xl border border-line p-3.5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium">
                <span>{tr("Bewegungen vermeiden (freiwillig)")}</span>
                <span className="text-xs text-foreground/70">{avoidN ? tn(avoidN, "{n} gewählt", "{n} gewählt", { n: avoidN }) : tr("keine")}</span>
              </summary>
              <div className="mt-3 space-y-4">
                <ToggleGroupField label={tr("Freiwillig, jederzeit änderbar")}>
                  {ALL_TAGS.map((tg) => <Toggle key={tg} pressed={p.exclusions.includes(tg)} onClick={() => setP({ ...p, exclusions: toggle(p.exclusions, tg) })}>{tagLabel(tg)}</Toggle>)}
                </ToggleGroupField>
                <div className="flex items-center gap-3">
                  <Switch id="floor" checked={p.floorOk} disabled={p.exclusions.includes("kein_boden")} onCheckedChange={(v) => setP({ ...p, floorOk: v })} />
                  <Label htmlFor="floor">{tr("Bodenübungen auf der Matte sind für mich in Ordnung")}</Label>
                </div>
              </div>
            </details>
            {/* Hauptknopf bleibt unten sichtbar – auch am kleinen Handy ohne Scrollen erreichbar */}
            <div className="mv-ob-bar sticky bottom-0 z-10 -mx-4 flex flex-wrap gap-2 border-t border-line bg-background/90 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-xl sm:-mx-0 sm:rounded-2xl sm:border sm:px-3">
              <Button variant="outline" size="lg" className="h-12" onClick={() => setStep(0)}>{tr("Zurück")}</Button>
              <Button size="lg" className="mv-cta h-12 flex-1 sm:flex-none" onClick={() => onDone(p, true)}><span className="mv-shine" aria-hidden="true" /><Play aria-hidden="true" />{tr("3-Minuten-Pause starten")}</Button>
              <Button variant="ghost" size="lg" className="h-12" onClick={() => onDone(p, false)}>{tr("Später")}</Button>
            </div>
          </section>
        )}
      </div>
      <Stage ex={preview} seated={false} className="min-h-[360px] lg:min-h-[620px]" />
    </div>
  );
}


/* ───────────── Player ───────────── */

type Symptom = "atemnot" | "schwindel" | "schmerz" | "taub" | "sonst";

/** Kurzes Vibrationssignal (Smartphone), abschaltbar im Profil. */
function haptic(p: number | number[]) {
  if (localStorage.getItem("movelet:haptics") === "0") return;
  if (typeof navigator !== "undefined" && "vibrate" in navigator) { try { navigator.vibrate(p); } catch { /* nicht unterstützt */ } }
}

/** Kurze Motivation für die letzten Sekunden längerer Übungen (nur bei „Viel“). */
const BUERO_PUSH = ["Noch zehn Sekunden – schön dranbleiben.", "Zehn Sekunden noch, ruhig weiteratmen.", "Fast geschafft – noch zehn Sekunden.", "Gleich vorbei. Spür, wie es locker wird."];

function Player({
  routine, input, posMode, onFinish, onBlock, favorites, onFav,
}: {
  routine: Routine; input: GenInput; posMode: PosMode;
  /** Welle 14: Herz für die aktuelle Übung */ favorites?: string[]; onFav?: (id: string) => void;
  onFinish: (r: Routine, completed: boolean, complaint?: { symptom: Symptom; ex: Exercise }) => void;
  onBlock: (id: string) => void;
}) {
  const [r, setR] = useState(routine);
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<"transition" | "work">("work");
  /* Welle 10: Wissenshappen je Übergang – vorab für die ganze Pause gewählt (nichts doppelt, Neues zuerst) */
  const [bSalt] = useState(() => String(Date.now()));
  const bitePlan = useMemo(() => {
    const seen = seenBites(), skip = new Set<string>(), plan: ({ b: Bite; fresh: boolean } | null)[] = [];
    if (!bitesOn()) return r.items.map(() => null);
    r.items.forEach((it, k) => {
      const b = k > 0 && it.transition > 0 ? pickBite(it.ex.id, { seen, skip, salt: `${bSalt}:${k}` }) : null;
      if (b) skip.add(b.id);
      plan.push(b ? { b, fresh: !seen[b.id] } : null);
    });
    return plan;
  }, [r.items, bSalt]);
  const [left, setLeft] = useState(routine.items[0]?.secs ?? 0);
  const [running, setRunning] = useState(true);
  const [intro, setIntro] = useState(() => localStorage.getItem("movelet:countdown") !== "0");
  const [speed, setSpeed] = useState(1);
  const [still, setStill] = useState(false);
  const [complaintOpen, setComplaintOpen] = useState(false);
  /* Welle 12: Rückmeldung im Player – Pause hält an, solange das Fenster offen ist, danach geht es weiter */
  const [fbOpen, setFbOpen] = useState(false);
  const fbResume = useRef(false);
  const [afterComplaint, setAfterComplaint] = useState<Symptom | null>(null);
  const [voiceOn, setVoiceOn] = useState(() => localStorage.getItem("movelet:voice") !== "0" && canSpeakNow());
  const [soundOn, setSoundOn] = useState(signalsOn);
  const [sheetAudio, setSheetAudio] = useState(false);
  const mobile = useIsMobile();
  const [vhP, setVhP] = useState(() => (typeof window === "undefined" ? 800 : window.innerHeight));
  useEffect(() => { const f = () => setVhP(window.innerHeight); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  const stageRef = useRef<HTMLDivElement>(null);
  /* Bildschirm bleibt während der Routine an (v. a. auf dem Smartphone) – sichtbar und abschaltbar */
  const wake = useWakeLock(running);
  const [fs, setFs] = useState(false);
  useEffect(() => {
    const el = stageRef.current; if (!el) return;
    const on = () => setFs(document.fullscreenElement === el);
    el.addEventListener("fullscreenchange", on);
    return () => el.removeEventListener("fullscreenchange", on);
  }, []);
  const toggleFs = () => {
    const el = stageRef.current; if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    else if (el.requestFullscreen) void el.requestFullscreen().catch(() => toast.error(tr("Vollbild wird hier nicht unterstützt.")));
  };
  useEffect(() => { localStorage.setItem("movelet:voice", voiceOn ? "1" : "0"); if (!voiceOn) stopSpeaking(); }, [voiceOn]);
  /* Schalter mit hörbarer Bestätigung – so merkt man sofort, dass er gewirkt hat */
  const toggleVoice = (v: boolean) => { setVoiceOn(v); if (v) { localStorage.setItem("movelet:voice", "1"); speak(tr("Stimme an."), { prio: 2 }); } };
  const toggleSound = (v: boolean) => { setSignalPref(v); setSoundOn(signalsOn()); if (v) playSignal("tick"); };
  const scope = useShortcutScope("player");
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [pipWin, setPipWin] = useState<Window | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  /* Schwebendes Fenster: bevorzugt Dokument-Bild-im-Bild (Figur, Timer, Steuerung);
     sonst Video-Bild-im-Bild nur mit der Figur. */
  const openPip = async () => {
    const dpip = (window as unknown as { documentPictureInPicture?: { requestWindow: (o: { width: number; height: number }) => Promise<Window> } }).documentPictureInPicture;
    if (dpip) {
      try {
        const w = await dpip.requestWindow({ width: 380, height: 560 });
        for (const sheet of [...document.styleSheets]) {
          try {
            const st = w.document.createElement("style");
            st.textContent = [...sheet.cssRules].map((rule) => rule.cssText).join("\n");
            w.document.head.appendChild(st);
          } catch {
            if (sheet.href) { const l = w.document.createElement("link"); l.rel = "stylesheet"; l.href = sheet.href; w.document.head.appendChild(l); }
          }
        }
        w.document.documentElement.className = document.documentElement.className;
        w.document.documentElement.lang = "de";
        w.document.title = BRAND;
        w.addEventListener("pagehide", () => setPipWin(null), { once: true });
        setPipWin(w);
        return;
      } catch { /* z. B. im eingebetteten Fenster nicht erlaubt: auf Video ausweichen */ }
    }
    const canvas = rootRef.current?.querySelector("canvas");
    const video = videoRef.current;
    if (canvas && video && "requestPictureInPicture" in video && document.pictureInPictureEnabled) {
      try {
        video.srcObject = canvas.captureStream(30);
        await video.play();
        await video.requestPictureInPicture();
        toast(tr("Die Figur läuft im schwebenden Fenster. Timer und Ansagen laufen hier weiter."));
        return;
      } catch { /* nicht erlaubt */ }
    }
    toast(tr("Dein Browser erlaubt hier kein schwebendes Fenster. Am besten klappt es in Edge oder Chrome."));
  };
  useEffect(() => () => {
    pipWin?.close();
    if (document.pictureInPictureElement) void document.exitPictureInPicture().catch(() => undefined);
  }, [pipWin]);
  const rootRef = useRef<HTMLDivElement>(null);
  const item = r.items[idx];
  const next = r.items[idx + 1];
  const elapsed = r.items.slice(0, idx).reduce((a, b) => a + b.total, 0) + (phase === "work" ? item.transition + item.secs - left : item.transition - left);

  useEffect(() => { rootRef.current?.focus(); preloadCelebration(); warmVoiceEngine(); return () => stopSpeaking(); }, []);
  /* Welle 15: die Bilder der nächsten Übungen im Voraus holen – am Handy im Firmennetz
     steht sonst beim Übungswechsel kurz ein schwarzes Bild, bis die Datei da ist. */
  useEffect(() => {
    for (const it of r.items.slice(idx, idx + 3)) {
      for (const b of [false, true]) {
        const u = officePhoto(it.ex.id, b);
        if (!u) continue;
        const im = new Image();
        im.decoding = "async";
        im.src = u;
      }
    }
  }, [idx, r.items]);
  /* Gezeigter Wissenshappen landet in der Wissensbox */
  const bite = phase === "transition" ? bitePlan[idx] ?? null : null;
  const effNow = effectOf(item.ex.id);
  useEffect(() => { if (bite) markBiteSeen(bite.b.id); }, [bite]);

  /* Coach: Ansagen beim Start jeder Phase, Signaltöne im Countdown, Seitenwechsel zur Halbzeit */
  /* Welle 12: Ablauf der Übung – Seiten, Wiederholungen aus Dauer und Tempo, Phasen. Erste Seite = Seite auf dem Foto (sonst links). */
  const seatedNow = seatedFor(item.ex, posMode, item.pos);
  const firstSide: Side = photoFits(item.ex.id, seatedNow) ? PHOTO_META[item.ex.id]?.side ?? "links" : "links";
  const plan = useMemo(() => planFlow(item.ex, item.secs, firstSide), [item.ex, item.secs, firstSide]);
  const workRunning = running && phase === "work" && !intro && !complaintOpen;
  const clock = useWorkClock(workRunning, `${idx}:${item.ex.id}:${item.secs}`, phase === "work" ? item.secs - left : 0);
  const [tapExtra, setTapExtra] = useState<{ key: string; n: number[] }>({ key: "", n: [0, 0] });
  const flowKey = `${idx}:${item.ex.id}`;
  const extraNow = tapExtra.key === flowKey ? tapExtra.n : [0, 0];
  const st0 = flowState(plan, phase === "work" ? clock : 0);
  const st = flowState(plan, phase === "work" ? clock : 0, extraNow[st0.window]);
  /** Selbst weitertippen: zählt die laufende Wiederholung als geschafft */
  const tapRep = useCallback(() => {
    setTapExtra((x) => { const n = x.key === flowKey ? [...x.n] : [0, 0]; n[st0.window] += 1; return { key: flowKey, n }; });
    haptic(20);
  }, [flowKey, st0.window]);
  const repFrac = plan.rep > 0 && !st.done ? ((phase === "work" ? clock : 0) - plan.windows[st.window].from) % plan.rep / plan.rep : 0;
  const stageSync = plan.flow.kind === "reps" && plan.rep > 0 ? { frac: repFrac, rep: plan.rep } : undefined;
  const stageSide: Side | null = st.side;
  /* Kontext für Rückmeldungen: wo genau in der Übung (Phase, Seite, Wiederholung, Zeit) */
  const fbCtx = {
    screen: "Pause", exId: item.ex.id, exName: item.ex.de,
    phase: phase === "transition" ? "Übergang" : plan.flow.phases?.[st.phase]?.de ?? (plan.flow.rep?.[st.seg] ? SEG_WORD[plan.flow.rep[st.seg].key][0] : undefined),
    side: st.side ?? undefined, rep: st.rep ? `${st.rep} von ${st.reps}` : undefined,
    time: `${fmt(Math.max(0, Math.round(phase === "work" ? clock : 0)))} von ${fmt(item.secs)}`,
  };
  /** Kurz gesagt, wie die Übung läuft: Seiten und Wiederholungen (Übergang und Ansage) */
  const flowHow = (() => {
    const f = plan.flow; const parts: string[] = [];
    if (f.side === "nacheinander") parts.push(firstSide === "links" ? tr("Erst links, dann rechts") : tr("Erst rechts, dann links"));
    if (f.side === "wechsel" && f.kind === "reps") parts.push(tr("Seiten im Wechsel"));
    if (f.kind === "reps" && plan.reps > 0) parts.push(f.side === "nacheinander" ? tr("{n} Wiederholungen je Seite", { n: plan.reps }) : tr("{n} Wiederholungen", { n: plan.reps }));
    if (f.kind === "hold") parts.push(f.side === "nacheinander" ? tr("je Seite {n} s halten", { n: Math.round(item.secs / 2) }) : tr("{n} s halten", { n: item.secs }));
    return parts.join(" · ");
  })();
  /* Takt-Musik und Vibration je Wiederholung (beides optional, Profil › Musik & Ansagen) */
  const tempoP = useTempoPrefs();
  const tempoLive = running && phase === "work" && (tempoP.music || tempoP.haptic);
  useEffect(() => { if (!tempoLive) return; tempoBegin(false); tempoRep(); return () => tempoEnd(); }, [tempoLive, idx]);
  const onRep = useCallback(() => { if (tempoLive && plan.flow.kind !== "reps") tempoRep(); }, [tempoLive, plan.flow.kind]);
  /* Zähler hörbar im Takt: Zahl zu Beginn jeder Wiederholung (bei ruhigem Tempo), kurzer Ton bei jedem Abschnitt, Vibration */
  const lastRep = useRef(""); const lastSeg = useRef("");
  useEffect(() => {
    if (phase !== "work" || !running || intro || plan.flow.kind !== "reps" || st.rep === 0 || st.done) return;
    const rk = `${flowKey}:${st.window}:${st.rep}`;
    if (lastRep.current !== rk) {
      lastRep.current = rk;
      if (tempoLive) tempoRep(plan.rep);
      if (voiceOn && plan.rep >= 2.5 && talkLevel() !== "knapp") speak(tr("{a} von {b}", { a: st.rep, b: st.reps }), { mode: "ifIdle", maxSec: Math.max(1, plan.rep * 0.45) });
    }
    const sk = `${rk}:${st.seg}`;
    if (lastSeg.current !== sk) { lastSeg.current = sk; if (soundOn && st.seg > 0 && plan.rep >= 3) beep(660, 50); }
  }, [phase, running, intro, plan, st.rep, st.reps, st.seg, st.window, st.done, flowKey, voiceOn, soundOn, tempoLive]);
  const lastItem = idx === r.items.length - 1 && r.items.length > 1;
  const posText = seatedFor(item.ex, posMode, item.pos) ? tr("Im Sitzen") : item.ex.pos.includes("B") && item.ex.pos.length === 1 ? tr("Auf der Matte") : tr("Im Stehen");
  const equipText = item.ex.req.length ? item.ex.req.map((q) => equipLabel(q)).join(", ") : "";
  /* Ansagen: im Übergang, was kommt und wie (Position, Hilfsmittel) – ohne aufs Handy schauen zu müssen; beim Start Name und Anleitung */
  /* Wurde die Übung schon im Übergang angesagt, kommt beim Start nur noch „Los“ + Anleitung – kürzer, nichts wird abgeschnitten. */
  const announced = useRef<string>("");
  /** Nach „leichter/schwerer“ hat der Coach schon gesprochen – diese Änderung nicht noch einmal ansagen. */
  const quietKey = useRef<string>("");
  useEffect(() => {
    if (!voiceOn || intro) return;
    const key = `${idx}:${item.ex.id}`;
    if (quietKey.current === `${key}:${phase}:${item.adjCue ?? ""}`) { quietKey.current = ""; announced.current = key; return; }
    if (phase === "transition") {
      announced.current = key;
      speak(`${lastItem ? tr("Letzte Übung.") + " " : ""}${tr("Als Nächstes: {name}.", { name: exName(item.ex) })} ${posText}${equipText ? `, ${equipText}` : ""}.`, { mode: "interrupt", prio: 1, maxSec: Math.max(3, item.transition - 1) });
    } else if (announced.current === key) {
      speak(`${tr("Los.")} ${flowHow ? `${flowHow}. ` : ""}${exCue(item.ex)}${item.adjCue ? ` ${tr(item.adjCue)}` : ""}`, { mode: "interrupt", prio: 2 });
    } else {
      announced.current = key;
      speak(`${idx === 0 ? "" : lastItem && item.transition === 0 ? tr("Letzte Übung.") + " " : ""}${exName(item.ex)}. ${flowHow ? `${flowHow}. ` : ""}${exCue(item.ex)}${item.adjCue ? ` ${tr(item.adjCue)}` : ""}`, { mode: "interrupt", prio: 2 });
    }
  }, [phase, idx, item.ex, item.transition, item.adjCue, voiceOn, intro, lastItem, posText, equipText, flowHow]);
  useEffect(() => { if (!running) stopSpeaking(); }, [running]);
  const fixText = detailFor(item.ex.id)?.fix ?? "";
  const switchAt = plan.switchAt != null ? Math.round(item.secs - plan.switchAt) : null;
  const secondSide = plan.windows[1]?.side ?? null;
  const coach = useRef({ running, complaintOpen, soundOn, voiceOn, phase, switchAt, secondSide, secs: item.secs, fix: fixText, last: lastItem });
  coach.current = { running, complaintOpen, soundOn, voiceOn, phase, switchAt, secondSide, secs: item.secs, fix: fixText, last: lastItem };
  useEffect(() => {
    const c = coach.current;
    if (!c.running || c.complaintOpen) return;
    if (c.soundOn && left >= 1 && left <= 3) beep(left === 1 ? 990 : 740, 120);
    if (left >= 1 && left <= 3) haptic(left === 1 ? 60 : 25);
    /* Welle 12: Seitenwechsel bei jeder einseitigen Übung – Vorwarnung 3 s vorher, dann Wechsel mit neuer Seite */
    if (c.phase === "work" && c.switchAt != null && c.switchAt > 0) {
      if (left === c.switchAt + 3 && c.switchAt + 3 < c.secs - 2) {
        if (c.voiceOn) speak(tr("Gleich Seitenwechsel."), { mode: "interrupt", prio: 2, maxSec: 2.6 });
        haptic(30);
      }
      if (left === c.switchAt) {
        if (c.soundOn) beep(620, 220);
        if (c.voiceOn) speak(c.secondSide === "rechts" ? tr("Seite wechseln – jetzt rechts.") : tr("Seite wechseln – jetzt links."), { mode: "interrupt", prio: 2 });
        haptic([80, 60, 80]);
      }
    }
    /* Zusätzliche Begleitung je nach Gesprächigkeit (Profil › Ton bzw. Mein Studio › Coach-Stimme) */
    const talk = talkLevel();
    if (c.voiceOn && c.phase === "work" && talk !== "knapp") {
      const half = Math.floor(c.secs / 2);
      const sideSwitch = c.switchAt != null;
      const tipAt = sideSwitch ? Math.floor(c.secs * 0.75) : half;
      /* Tipp nur, wenn er vor der nächsten festen Ansage (Vorwarnung Seitenwechsel, „noch zehn“, 3-2-1) zu Ende ist */
      const nextFixed = sideSwitch ? (c.switchAt ?? half) + 3 : talk === "viel" && c.secs >= 30 ? 10 : 3;
      if (c.secs >= 25 && left === tipAt && c.fix) speak(tr("Achte auf: {fix}", { fix: c.fix }), { mode: "ifIdle", maxSec: tipAt - nextFixed - 1 });
      if (talk === "viel" && c.secs >= 30 && left === 10) speak(c.last ? tr("Noch zehn Sekunden – die letzte Übung, gleich geschafft.") : tr(BUERO_PUSH[Math.floor(Math.random() * BUERO_PUSH.length)]), { mode: "ifIdle", maxSec: 6.5 });
    }
  }, [left]);

  const goto = useCallback((k: number) => {
    if (k >= r.items.length) { onFinish(r, true); return; }
    const target = Math.max(0, k);
    setIdx(target);
    if (target > idx && r.items[target].transition > 0) { setPhase("transition"); setLeft(r.items[target].transition); }
    else { setPhase("work"); setLeft(r.items[target].secs); }
  }, [r, idx, onFinish]);

  useEffect(() => {
    if (!running || complaintOpen || intro) return;
    const t = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [running, complaintOpen, intro]);

  useEffect(() => {
    if (left > 0) return;
    if (phase === "transition") { setPhase("work"); setLeft(item.secs); }
    else goto(idx + 1);
  }, [left, phase, item, idx, goto]);

  const replace = (easier: boolean) => {
    const alt = alternative(r, idx, { ...input, blocked: [...input.blocked] }, easier);
    if (!alt) { toast(tr("Keine passende Alternative gefunden.")); return; }
    const items = r.items.map((x, k) => (k === idx ? alt : x));
    setR({ ...r, items, totalSecs: items.reduce((a, b) => a + b.total, 0) });
    setPhase("work"); setLeft(alt.secs);
    toast(`${easier ? tr("Leichter") : tr("Getauscht")}: ${exName(alt.ex)}`);
  };
  const complain = () => { setRunning(false); setComplaintOpen(true); };
  const openFb = () => { fbResume.current = running; setRunning(false); setFbOpen(true); };
  const closeFb = (o: boolean) => { setFbOpen(o); if (!o && fbResume.current && !complaintOpen) { fbResume.current = false; setRunning(true); } };

  /* Ad-hoc leichter / schwerer: passt die laufende Übung UND den Rest der Pause sofort an, ohne anzuhalten.
     Die Gegenrichtung macht den letzten Schritt exakt rückgängig (gleiche Übungen wie vorher). */
  const level = item.level ?? 0;
  const hist = useRef<{ dir: -1 | 1; items: Routine["items"] }[]>([]);
  const shift = (dir: -1 | 1) => {
    if ((dir > 0 && level >= 2) || (dir < 0 && level <= -2)) { toast(dir > 0 ? tr("Das ist schon die schwerste Stufe für diese Pause.") : tr("Das ist schon die leichteste Stufe für diese Pause.")); return; }
    const top = hist.current[hist.current.length - 1];
    let items: Routine["items"];
    if (top && top.dir === -dir) {
      hist.current.pop();
      items = r.items.map((x, k) => (k >= idx ? top.items[k] ?? x : x));
    } else {
      hist.current.push({ dir, items: r.items });
      const taken = new Set(r.items.map((x) => x.ex.id));
      items = r.items.map((x, k) => {
        if (k < idx) return x;
        const n = shiftItem(x, { ...input, blocked: [...input.blocked] }, dir, taken, input.seed + k);
        taken.add(n.ex.id);
        return n;
      });
    }
    const now = items[idx];
    quietKey.current = `${idx}:${now.ex.id}:${phase}:${now.adjCue ?? ""}`;
    setR({ ...r, items, totalSecs: items.reduce((a, b) => a + b.total, 0) });
    if (phase === "work") setLeft(Math.max(Math.min(10, now.secs), Math.round((now.secs * Math.max(0, left)) / Math.max(1, item.secs))));
    haptic(dir > 0 ? [40, 40, 40] : 40);
    if (soundOn) playSignal(dir > 0 ? "switch" : "tick");
    const changed = now.ex.id !== item.ex.id;
    const head = dir > 0 ? tr("Etwas schwerer.") : tr("Etwas leichter.");
    if (voiceOn) speak(changed ? `${head} ${exName(now.ex)}. ${exCue(now.ex)}` : `${head} ${now.adjCue ? tr(now.adjCue) : ""}`.trim(), { mode: "interrupt", prio: 2 });
    const rest = items.slice(idx + 1).filter((x, k) => x !== r.items[idx + 1 + k]).length;
    toast(changed ? `${head} ${tr("Jetzt: {name}", { name: exName(now.ex) })}` : head, { description: rest ? tn(rest, "Auch die nächste Übung ist angepasst.", "Auch die nächsten {n} Übungen sind angepasst.") : undefined, duration: 2500 });
  };

  useAppShortcut("space", () => setRunning((v) => !v), { scope, description: tr("Anhalten / Weiter") });
  useAppShortcut("arrowright", () => goto(idx + 1), { scope, description: tr("Nächste Übung") });
  useAppShortcut("arrowleft", () => goto(idx - 1), { scope, description: tr("Vorige Übung") });
  useAppShortcut("l", () => shift(-1), { scope, description: tr("Leichter") });
  useAppShortcut("h", () => shift(1), { scope, description: tr("Schwerer") });
  useAppShortcut("t", () => replace(false), { scope, description: tr("Tauschen") });
  useAppShortcut("f", openFb, { scope, description: tr("Rückmeldung") });
  useAppShortcut("b", openFb, { scope, description: tr("Rückmeldung (auch bei Unwohlsein)") });
  useAppShortcut("escape", () => onFinish(r, false), { scope, description: tr("Beenden"), enabled: !complaintOpen && !fbOpen });
  /* Android-Zurück beendet die Pause wie „Beenden“ (ein offenes Beschwerde-Fenster schließt sich zuerst) */
  useBackClose(true, () => onFinish(r, false));
  useAppShortcut("s", () => setStill((v) => !v), { scope, description: tr("Standbild") });
  useAppShortcut("v", () => toggleVoice(!voiceOn), { scope, description: tr("Sprachansage an/aus") });
  useAppShortcut("m", () => toggleSound(!soundOn), { scope, description: tr("Töne an/aus") });
  useAppShortcut("p", () => (pipWin ? pipWin.close() : void openPip()), { scope, description: tr("Schwebendes Fenster") });

  const pickSymptom = (s: Symptom) => {
    if (s === "atemnot" || s === "schwindel") { setComplaintOpen(false); onFinish(r, false, { symptom: s, ex: item.ex }); return; }
    onBlock(item.ex.id);
    setAfterComplaint(s);
  };

  const LEVEL_LABEL: Record<number, string> = { [-2]: "Viel leichter", [-1]: "Leichter", 0: "Normal", 1: "Schwerer", 2: "Viel schwerer" };
  const intensity = (compact: boolean) => (
    <div role="group" aria-label={tr("Intensität anpassen")} className="flex items-stretch gap-2">
      <Button variant="outline" className={cn("flex-1 rounded-xl", compact ? "h-11 px-2 text-sm" : "h-12")} onClick={() => shift(-1)} disabled={level <= -2} aria-keyshortcuts="L">
        <Feather aria-hidden="true" />{tr("Leichter")}
      </Button>
      <div className={cn("grid shrink-0 place-items-center rounded-xl border border-line bg-sunken px-2.5", compact ? "min-w-[5.5rem]" : "min-w-[6.5rem]")} role="status" aria-live="polite" aria-label={tr("Intensität: {l}", { l: tr(LEVEL_LABEL[level]) })}>
        <span className="flex items-center gap-1" aria-hidden="true">
          {[-2, -1, 0, 1, 2].map((k) => (
            <span key={k} className={cn("h-1.5 rounded-full transition-all", k === 0 ? "w-2.5" : "w-1.5", k === level ? "w-4 bg-primary" : k === 0 ? "bg-foreground/45" : "bg-foreground/20")} />
          ))}
        </span>
        <span className={cn("mt-1 whitespace-nowrap font-semibold", compact ? "text-[11px]" : "text-xs", level !== 0 && "text-primary")} aria-hidden="true">{tr(LEVEL_LABEL[level])}</span>
      </div>
      <Button variant="outline" className={cn("flex-1 rounded-xl", compact ? "h-11 px-2 text-sm" : "h-12")} onClick={() => shift(1)} disabled={level >= 2} aria-keyshortcuts="H">
        <Flame aria-hidden="true" />{tr("Schwerer")}
      </Button>
    </div>
  );

  const total = r.totalSecs;
  const seated = seatedFor(item.ex, posMode, item.pos);
  const phaseTotal = phase === "work" ? item.secs : item.transition;
  /* Ring passt sich der Höhe an – alles bleibt ohne Scrollen sichtbar */
  const ringSize = Math.round(Math.max(120, Math.min(210, vhP * 0.26)));
  return (
    <div ref={rootRef} tabIndex={-1} {...scope.bindings} data-phase={phase === "transition" ? "switch" : running ? "work" : "paused"} className="mv-bplayer flex h-[100dvh] flex-col outline-none" aria-label={tr("Pausen-Player")}>
      {/* Kopfleiste */}
      <header className="flex items-center gap-3 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] md:gap-4 md:px-6 md:pt-4">
        <Button variant="ghost" className="h-11 px-2.5 md:px-4" onClick={() => onFinish(r, false)} aria-keyshortcuts="Escape" aria-label={tr("Beenden")}><X aria-hidden="true" /><span className="hidden md:inline">{tr("Beenden")}</span></Button>
        <div className="min-w-0 flex-1">
          <div className="flex gap-1" role="progressbar" aria-label={tr("Fortschritt der Pause")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((Math.max(0, elapsed) / total) * 100)}>
            {r.items.map((x, k) => {
              const fill = k < idx ? 1 : k > idx ? 0 : phase === "transition" ? 0 : Math.min(1, (x.secs - left) / x.secs);
              return (
                <div key={k} className="h-1.5 overflow-hidden rounded-full bg-track" style={{ flex: x.total }}>
                  <div className="h-full rounded-full bg-primary shadow-[0_0_10px_var(--primary)] transition-[width] duration-1000 ease-linear" style={{ width: `${fill * 100}%` }} />
                </div>
              );
            })}
          </div>
        </div>
        <span className="hidden text-sm tabular-nums text-foreground/85 sm:inline">{fmt(Math.max(0, elapsed))} / {fmt(total)}</span>
        <AudioToggles iconOnly voice={voiceOn} onVoice={toggleVoice} voiceDisabled={!canSpeakNow()} sound={soundOn} onSound={toggleSound} onMore={mobile ? undefined : () => setSheetAudio(true)} className="gap-1" />
        <WakeChip {...wake} />
        <Button variant="outline" size="icon-lg" className="hidden size-11 md:inline-flex" onClick={toggleFs} aria-pressed={fs} aria-label={fs ? tr("Vollbild beenden") : tr("Vollbild")} title={fs ? tr("Vollbild beenden") : tr("Vollbild")} disabled={!!pipWin}>
          {fs ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}
        </Button>
        <Button variant="outline" className="hidden h-11 md:inline-flex" onClick={() => (pipWin ? pipWin.close() : void openPip())} aria-pressed={!!pipWin} aria-keyshortcuts="P">
          <PictureInPicture2 aria-hidden="true" /><span className="hidden sm:inline">{pipWin ? tr("Fenster schließen") : tr("Schwebendes Fenster")}</span><span className="sm:hidden">{tr("PiP")}</span>
        </Button>
      </header>
      <video ref={videoRef} className="sr-only" muted playsInline aria-hidden="true" tabIndex={-1} />
      {pipWin && createPortal(
        <div className="dark flex h-screen flex-col gap-2 bg-background p-3 text-foreground" lang="de">
          <div className="flex items-baseline justify-between gap-2">
            <p className="min-w-0 truncate text-base font-semibold">{phase === "transition" ? tr("Gleich: {name}", { name: exName(item.ex) }) : exName(item.ex)}</p>
            <span className="text-2xl font-semibold tabular-nums">{fmt(Math.max(0, left))}</span>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-track"><div className="h-full bg-primary" style={{ width: `${Math.min(100, (Math.max(0, elapsed) / total) * 100)}%` }} /></div>
          <div className="relative min-h-0 flex-1">
            <Stage ex={item.ex} seated={seated} speed={speed} playing={running && phase === "work"} still={still} className="absolute inset-0" onCycle={onRep} compact side={stageSide} sync={stageSync} hold={plan.flow.kind === "hold" && phase === "work"} />
          </div>
          <p className="line-clamp-2 text-sm">{exCue(item.ex)}</p>
          <div className="flex items-center justify-center gap-2">
            <Button variant="outline" size="icon-lg" className="size-11 rounded-full" onClick={() => goto(idx - 1)} disabled={idx === 0} aria-label={tr("Zurück")}><SkipBack aria-hidden="true" /></Button>
            <Button size="icon-lg" className="size-12 rounded-full" onClick={() => setRunning((v) => !v)} aria-label={running ? tr("Anhalten") : tr("Weiter")}>{running ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}</Button>
            <Button variant="outline" size="icon-lg" className="size-11 rounded-full" onClick={() => goto(idx + 1)} aria-label={tr("Überspringen")}><SkipForward aria-hidden="true" /></Button>
            <Button variant="outline" size="icon-lg" className="size-11 rounded-full" onClick={() => { pipWin.close(); openFb(); }} aria-label={tr("Rückmeldung")}><MessageSquarePlus aria-hidden="true" /></Button>
          </div>
        </div>,
        pipWin.document.body,
      )}

      <div className="mv-bp-grid min-h-0 flex-1 gap-3 p-3 md:gap-4 md:p-5">
        <div ref={stageRef} className="mv-fs mv-bp-stage dark relative text-foreground">
          {fs && (
            <div className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded-full border border-line-strong bg-black/50 px-3 py-2 backdrop-blur">
              <span className="px-2 text-2xl font-semibold tabular-nums">{fmt(Math.max(0, left))}</span>
              <Button size="icon-lg" className="size-12 rounded-full" onClick={() => setRunning((v) => !v)} aria-label={running ? tr("Anhalten") : tr("Weiter")}>{running ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}</Button>
              <Button variant="outline" size="icon-lg" className="size-11 rounded-full" onClick={() => goto(idx + 1)} aria-label={tr("Überspringen")}><SkipForward aria-hidden="true" /></Button>
              <Button variant="outline" size="icon-lg" className="size-11 rounded-full" onClick={toggleFs} aria-label={tr("Vollbild beenden")}><Minimize2 aria-hidden="true" /></Button>
            </div>
          )}
          {pipWin ? (
            <div className="mv-stage absolute inset-0 grid place-items-center rounded-2xl border border-line p-6 text-center">
              <div>
                <PictureInPicture2 className="mx-auto size-10 text-primary" aria-hidden="true" />
                <p className="mt-3 text-lg font-semibold">{tr("Die Übung läuft im schwebenden Fenster")}</p>
                <p className="mt-1 text-sm text-foreground/80">{tr("Du kannst nebenbei in Teams oder Outlook weiterarbeiten.")}</p>
                <Button variant="outline" className="mt-4 h-11" onClick={() => pipWin.close()}>{tr("Zurück in die App holen")}</Button>
              </div>
            </div>
          ) : (
            <Stage ex={item.ex} seated={seated} speed={speed} playing={running && phase === "work"} still={still} className="absolute inset-0" onCycle={onRep} side={stageSide} sync={stageSync} hold={plan.flow.kind === "hold" && phase === "work"} />
          )}
          <div className="mv-stage-scrim pointer-events-none absolute inset-x-0 top-0 h-28 rounded-t-2xl md:h-32" aria-hidden="true" />
          {phase === "work" && !intro && !pipWin && (
            <div className="absolute right-3 top-3 z-10 md:right-4 md:top-4"><SideBadge plan={plan} st={st} compact={mobile} /></div>
          )}
          <div className={cn("mv-stage-title pointer-events-none absolute left-4 top-3.5 max-w-[78%] transition-opacity md:top-4 md:max-w-[70%]", st.side && phase === "work" && "max-w-[calc(100%-8.5rem)] md:max-w-[calc(100%-13rem)]", phase === "transition" && "opacity-0")}>
            <Eyebrow>{tr("Übung {a} von {b}", { a: idx + 1, b: r.items.length })} · {tr(ROLE_LABEL[item.role])}</Eyebrow>
            <h1 className="mt-1 text-xl font-semibold tracking-tight drop-shadow md:text-3xl" aria-live="polite">{exName(item.ex)}</h1>
          </div>
          {/* Restzeit der Übung als leuchtende Kante am Bild – am Handy ersetzt sie den großen Ring */}
          {phase === "work" && !pipWin && (
            <div className="pointer-events-none absolute inset-x-3 bottom-1.5 z-10 h-1 overflow-hidden rounded-full bg-white/10 md:hidden" aria-hidden="true">
              <div className="h-full rounded-full bg-primary shadow-[0_0_12px_var(--primary)] transition-[width] duration-1000 ease-linear" style={{ width: `${Math.max(0, Math.min(1, left / Math.max(1, phaseTotal))) * 100}%` }} />
            </div>
          )}
          {intro && !pipWin && <StartCountdown onDone={() => setIntro(false)} />}
          {!intro && !pipWin && item.ex.id === "EX-042" && phase === "work" && !still && <BreathOrb running={running} />}
          {phase === "transition" && (
            <div className="mv-bp-trans absolute inset-0 grid place-items-center overflow-hidden rounded-2xl backdrop-blur-sm">
              <div className="w-full px-4 text-center">
                <span className="mv-ph-chip mv-ph-chip-big" data-ph="rest"><Wind aria-hidden="true" />{tr("Gleich geht es weiter mit")}</span>
                <p className="mv-bp-trans-name mt-2 line-clamp-2 text-3xl font-semibold">{exName(item.ex)}</p>
                <p className="mt-2 text-sm">{seated ? tr("Im Sitzen") : item.ex.pos.includes("B") && item.ex.pos.length === 1 ? tr("Auf der Matte") : tr("Im Stehen")}{item.ex.req.length ? ` · ${item.ex.req.map((q) => equipLabel(q)).join(", ")}` : ""}</p>
                {flowHow && <p className="mv-bp-how mt-1 text-sm font-semibold">{flowHow}</p>}
                {effNow && <p className="mv-bp-eff mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full bg-primary/25 px-3 py-1 text-xs font-semibold"><Sparkles className="size-3.5 shrink-0" aria-hidden="true" /><span className="truncate">{tr(effNow.label)}</span></p>}
                {bite && (
                  <div className="mv-bp-bite mx-auto mt-3 max-w-sm rounded-2xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-left backdrop-blur" role="note" aria-label={tr("Gewusst?")}>
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/75"><Lightbulb className="size-3.5 text-primary" aria-hidden="true" />{tr("Gewusst?")}{bite.fresh && <span className="mv-bp-bite-new normal-case tracking-normal text-primary">· {tr("neu in deiner Wissensbox")}</span>}</p>
                    <p className="mt-1 text-sm leading-snug">{tr(bite.b.text)}</p>
                    <p className="mv-bp-bite-src mt-1 truncate text-[11px] text-white/60">{tr(bite.b.src)}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <Panel as="aside" className="mv-bp-panel flex min-h-0 flex-col p-4 md:p-5" aria-label={tr("Anleitung und Steuerung")}
          onTouchStart={(e) => { const t = e.touches[0]; touch.current = { x: t.clientX, y: t.clientY }; }}
          onTouchEnd={(e) => {
            const s0 = touch.current; touch.current = null; if (!s0) return;
            const t = e.changedTouches[0]; const dx = t.clientX - s0.x, dy = t.clientY - s0.y;
            if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) goto(dx < 0 ? idx + 1 : idx - 1);
          }}>
          <div className={cn("mv-bp-ring justify-center", mobile ? "hidden" : "flex")}>
            <RingTimer left={Math.max(0, left)} total={phaseTotal} size={ringSize}>
              <span aria-hidden="true" className="block font-semibold tabular-nums tracking-tight" style={{ fontSize: Math.round(ringSize * 0.23) }}>{fmt(Math.max(0, left))}</span>
              <span className="sr-only">{tr("Noch {n} Sekunden", { n: Math.max(0, left) })}</span>
              <span className="mt-1 block text-xs font-medium uppercase tracking-[0.16em] text-foreground/75">{phase === "transition" ? tr("Übergang") : st.side ? (st.side === "links" ? tr("LINKS") : tr("RECHTS")) : running ? tr("läuft") : tr("pausiert")}</span>
            </RingTimer>
          </div>
          {phase === "work" && !intro && (
            <div className="mv-bp-flow mt-3 space-y-2">
              <RepCounter plan={plan} st={st} left={Math.max(0, left)} onTap={tapRep} compact={mobile} />
              <PhaseStrip plan={plan} st={st} compact={mobile} />
            </div>
          )}
          <p className="mv-bp-cue mt-3 line-clamp-4 text-lg font-medium leading-snug" aria-live="polite">{exCue(item.ex)}</p>
          {item.adjCue && <p className="mt-2 flex gap-2 text-sm font-medium"><span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">{tr(LEVEL_LABEL[level])}</span><span>{tr(item.adjCue)}</span></p>}
          {detailFor(item.ex.id) && phase === "work" && <p className="mv-bp-opt mt-2 text-sm"><span className="font-semibold text-primary">{tr("Achte auf")} </span>{detailFor(item.ex.id)?.fix}</p>}
          {exSafety(item.ex) && <p className="mv-bp-opt mt-2 flex gap-2 text-sm"><Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{exSafety(item.ex)}</p>}
          {next && (
            <div className="mv-bp-opt2 mt-3 flex items-center justify-between gap-3 rounded-xl border border-line bg-sunken px-3 py-2 text-sm">
              <span className="min-w-0 truncate"><span className="text-foreground/75">{tr("Danach")} </span>{exName(next.ex)}</span>
              <span className="tabular-nums text-foreground/75">{fmt(next.secs)}</span>
            </div>
          )}

          <div className="mt-auto space-y-2.5 pt-4">
            <div className="hidden items-center justify-center gap-3 md:flex">
              <span className="mv-bp-time" aria-hidden="true">{fmt(Math.max(0, left))}</span>
              <Button variant="outline" size="icon-lg" className="size-12 rounded-full" onClick={() => goto(idx - 1)} disabled={idx === 0} aria-label={tr("Zurück")} aria-keyshortcuts="ArrowLeft"><SkipBack aria-hidden="true" /></Button>
              <Button size="icon-lg" className="size-16 rounded-full shadow-[0_0_32px_-6px_var(--primary)]" onClick={() => setRunning((v) => !v)} aria-label={running ? tr("Anhalten") : tr("Weiter")} aria-keyshortcuts="Space">
                {running ? <Pause className="size-6" aria-hidden="true" /> : <Play className="size-6" aria-hidden="true" />}
              </Button>
              <Button variant="outline" size="icon-lg" className="size-12 rounded-full" onClick={() => goto(idx + 1)} aria-label={tr("Überspringen")} aria-keyshortcuts="ArrowRight"><SkipForward aria-hidden="true" /></Button>
            </div>
            <div className="hidden md:block">{intensity(false)}</div>
            <div className={cn("grid gap-2", onFav ? "grid-cols-[1fr_1fr_auto]" : "grid-cols-2")}>
              <Button variant="outline" className="h-11" onClick={() => replace(false)} aria-keyshortcuts="T"><Shuffle aria-hidden="true" />{tr("Tauschen")}</Button>
              <Button variant="outline" onClick={openFb} aria-keyshortcuts="F" className="h-11"><MessageSquarePlus aria-hidden="true" />{tr("Rückmeldung")}</Button>
              {onFav && (() => { const fav = !!favorites?.includes(item.ex.id); return (
                <Button variant="outline" size="icon" className={cn("size-11", fav && "border-[var(--mv-accent2)] text-[var(--mv-accent2)]")} aria-pressed={fav} onClick={() => onFav(item.ex.id)}
                  aria-label={fav ? tr("{name}: Lieblingsübung – entfernen", { name: exName(item.ex) }) : tr("{name} als Lieblingsübung merken", { name: exName(item.ex) })} title={fav ? tr("Lieblingsübung") : tr("Als Lieblingsübung merken")}>
                  <Heart className={cn(fav && "fill-current")} aria-hidden="true" />
                </Button>); })()}
            </div>
            <div className="mv-bp-opt mv-bp-opt-m grid grid-cols-[1fr_auto] items-end gap-2">
              <Segmented label={tr("Tempo der Animation")} hideLabel value={speed} onChange={setSpeed} options={[{ value: 1, label: "1×" }, { value: 0.75, label: "0,75×" }, { value: 0.5, label: "0,5×" }]} />
              <Button variant="outline" className="h-11" aria-pressed={still} onClick={() => setStill((v) => !v)} aria-keyshortcuts="S">{tr("Standbild")}</Button>
            </div>
            <p className="mv-bp-opt hidden text-center text-xs text-foreground/70 md:block">{tr("Tastatur: Leertaste Pause · ← → Übung · L leichter · H schwerer · T tauschen · F Rückmeldung · S Standbild · V Stimme · M Töne · P Fenster · Esc beenden")}</p>
            <p className="mv-bp-opt mv-bp-opt-m text-center text-xs text-foreground/70 md:hidden">{tr("Wische hier im Steuerbereich für nächste oder vorige Übung. Auf der Figur drehst du die Ansicht.")}</p>
          </div>
        </Panel>
      </div>

      {/* Mobil: Steuerung immer am unteren Rand – mit dem Daumen erreichbar, ohne zu scrollen */}
      <div className="space-y-2 border-t border-line bg-background/95 px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur md:hidden">
      {intensity(true)}
      <div className="flex items-center gap-2">
        <span className="relative grid size-14 shrink-0 place-items-center" aria-hidden="true">
          <RingTimer left={Math.max(0, left)} total={phaseTotal} size={56}><span className="text-sm font-semibold tabular-nums">{fmt(Math.max(0, left))}</span></RingTimer>
        </span>
        <div className="flex flex-1 items-center justify-center gap-3">
          <Button variant="outline" size="icon-lg" className="size-12 rounded-full" onClick={() => goto(idx - 1)} disabled={idx === 0} aria-label={tr("Zurück")}><SkipBack aria-hidden="true" /></Button>
          <Button size="icon-lg" className="size-16 rounded-full shadow-[0_0_32px_-6px_var(--primary)]" onClick={() => setRunning((v) => !v)} aria-label={running ? tr("Anhalten") : tr("Weiter")}>
            {running ? <Pause className="size-6" aria-hidden="true" /> : <Play className="size-6" aria-hidden="true" />}
          </Button>
          <Button variant="outline" size="icon-lg" className="size-12 rounded-full" onClick={() => goto(idx + 1)} aria-label={tr("Überspringen")}><SkipForward aria-hidden="true" /></Button>
        </div>
        <Button variant="ghost" size="icon-lg" className="size-12 rounded-full" onClick={() => setSheetAudio(true)} aria-label={tr("Ton, Stimme und Sprachsteuerung")}><SlidersHorizontal aria-hidden="true" /></Button>
      </div>
      </div>

      <Dialog open={sheetAudio} onOpenChange={(o) => { setSheetAudio(o); if (!o) { setVoiceOn(localStorage.getItem("movelet:voice") !== "0" && canSpeakNow()); setSoundOn(signalsOn()); } }}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto">
          <DialogHeader><DialogTitle>{tr("Ton & Stimme")}</DialogTitle><DialogDescription className="sr-only">{tr("Ton, Stimme und Sprachsteuerung")}</DialogDescription></DialogHeader>
          <VoiceSettings everywhere onSound={(v) => setSoundOn(v && signalsOn())} onChange={() => { setVoiceOn(localStorage.getItem("movelet:voice") !== "0" && canSpeakNow()); setSoundOn(signalsOn()); }} />
        </DialogContent>
      </Dialog>

      <FeedbackSheet open={fbOpen} onOpenChange={closeFb} onBody={() => { fbResume.current = false; complain(); }} context={fbCtx} />

      <Dialog open={complaintOpen} onOpenChange={(o) => { if (!o) { setComplaintOpen(false); setAfterComplaint(null); } }}>
        <DialogContent>
          {afterComplaint === null ? (
            <>
              <DialogHeader>
                <DialogTitle>{tr("Brich die Übung ab. Was spürst du?")}</DialogTitle>
                <DialogDescription>{tr("Die Pause ist angehalten.")}</DialogDescription>
              </DialogHeader>
              <div className="grid gap-2">
                <Button variant="outline" className="h-11 justify-start" onClick={() => pickSymptom("atemnot")}>{tr("Atemnot oder Druck in der Brust")}</Button>
                <Button variant="outline" className="h-11 justify-start" onClick={() => pickSymptom("schwindel")}>{tr("Starker Schwindel")}</Button>
                <Button variant="outline" className="h-11 justify-start" onClick={() => pickSymptom("schmerz")}>{tr("Schmerz")}</Button>
                <Button variant="outline" className="h-11 justify-start" onClick={() => pickSymptom("taub")}>{tr("Taubheit oder Kribbeln")}</Button>
                <Button variant="outline" className="h-11 justify-start" onClick={() => pickSymptom("sonst")}>{tr("Etwas anderes")}</Button>
              </div>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>{tr("„{name}“ ist vorsorglich gesperrt", { name: exName(item.ex) })}</DialogTitle>
                <DialogDescription>{tr("Du kannst sie im Profil wieder freigeben.")}</DialogDescription>
              </DialogHeader>
              <p className="text-sm">{tr("Wenn Beschwerden anhalten oder wiederkehren, lass sie ärztlich oder physiotherapeutisch abklären.")}</p>
              <DialogFooter className="gap-2 sm:gap-2">
                <Button variant="outline" onClick={() => { setComplaintOpen(false); onFinish(r, false, { symptom: afterComplaint, ex: item.ex }); }}>{tr("Pause beenden")}</Button>
                <Button onClick={() => {
                  const alt = alternative(r, idx, { ...input, blocked: [...input.blocked, item.ex.id] }, true);
                  setComplaintOpen(false); setAfterComplaint(null);
                  if (alt) { const items = r.items.map((x, k) => (k === idx ? alt : x)); setR({ ...r, items, totalSecs: items.reduce((a, b) => a + b.total, 0) }); setPhase("work"); setLeft(alt.secs); setRunning(true); }
                  else goto(idx + 1);
                }}>{tr("Mit leichterer Übung weiter")}</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ───────────── Abschluss ───────────── */

function Feedback({ routine, completed, complaint, day, onSave, onAgain, at, onKnowledge }: {
  routine: Routine; completed: boolean; complaint?: { symptom: Symptom; ex: Exercise };
  /** Zeitpunkt des gespeicherten Eintrags – Startwert der Bewegungs-Signatur */ at: string;
  /** Stand nach dieser Pause: heute erledigt/Tagesziel, Serie (Arbeitstage) */
  day: { done: number; goal: number; streak: number };
  onSave: (e: Partial<Entry>, lessIds: string[]) => void;
  /** Speichern und direkt noch eine kurze Runde */
  onAgain: (e: Partial<Entry>, lessIds: string[]) => void;
  /** Wissensbox öffnen (Welle 10) */
  onKnowledge: () => void;
}) {
  const seenB = useSeenBites();
  const [fit, setFit] = useState<NonNullable<Entry["fit"]> | "">("");
  const [intensity, setIntensity] = useState<NonNullable<Entry["intensity"]> | "">("");
  const [less, setLess] = useState<string[]>([]);
  const [effect, setEffect] = useState<NonNullable<Entry["effect"]> | "">("");
  const [more, setMore] = useState(false);
  const urgent = complaint && (complaint.symptom === "atemnot" || complaint.symptom === "schwindel");
  const h = useRef<HTMLHeadingElement>(null);
  useEffect(() => { h.current?.focus(); }, []);
  const mins = Math.max(1, Math.round(routine.totalSecs / 60));
  const nEx = new Set(routine.items.map((x) => x.ex.id)).size;
  const goalHit = completed && day.done >= day.goal;
  const pay = (eff: Entry["effect"] | "" = effect): Partial<Entry> => ({ fit: fit || undefined, intensity: intensity || undefined, effect: eff || undefined, complaint: !!complaint, completed });
  /* Ein Tipp genügt: Gefühl antippen speichert und schließt – außer „Mehr Rückmeldung“ ist offen */
  const pick = (v: NonNullable<Entry["effect"]>) => { setEffect(v); if (!more) window.setTimeout(() => onSave(pay(v), less), prefersReduced() ? 0 : 260); };
  /* Android-Zurück: wie „Fertig“ – die Pause ist längst gespeichert, das Gefühl bleibt optional */
  useBackClose(true, () => onSave(pay(), less));
  const FEELS: { v: NonNullable<Entry["effect"]>; l: string; icon: LucideIcon }[] = [
    { v: "mueder", l: tr("Müder"), icon: Feather }, { v: "gleich", l: tr("Gleich"), icon: Wind }, { v: "frischer", l: tr("Frischer"), icon: Sparkles },
  ];
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-6 md:py-12">
      <Panel className="mv-finish relative isolate space-y-6 overflow-hidden p-5 md:p-8" data-done={completed ? "1" : undefined}>
        {urgent ? (
          <div role="alert" className="rounded-xl border border-danger-fg/70 bg-danger-bg p-5">
            <h1 ref={h} tabIndex={-1} className="flex items-center gap-2 text-xl font-semibold outline-none"><AlertTriangle className="size-5" aria-hidden="true" />{tr("Bewegungspause beendet")}</h1>
            <p className="mt-2">{tr("Setz oder leg dich hin und atme ruhig. Wenn die Beschwerden stark sind oder nicht nachlassen, ruf")} <strong>112</strong> {tr("oder hol ärztliche Hilfe.")}</p>
            <p className="mt-2 text-sm">{tr("Heute schlagen wir dir keine weiteren Pausen vor.")}</p>
          </div>
        ) : (
          <div className="flex flex-col items-center text-center">
            <span className="mv-finish-glow pointer-events-none absolute -top-24 left-1/2 -z-10 size-72 -translate-x-1/2 rounded-full bg-primary/30 blur-3xl" aria-hidden="true" />
            <div className="mv-finish-ring relative">
              {completed && <Celebration />}
              <RingTimer left={completed ? 1 : 0.5} total={1} size={112}>
                {completed ? <Check className="mv-finish-check mx-auto size-10 text-primary" strokeWidth={2.6} aria-hidden="true" />
                  : <><span className="text-2xl font-semibold tabular-nums">{mins}</span><span className="block text-[11px] uppercase tracking-[0.16em]">{tr("Min")}</span></>}
              </RingTimer>
            </div>
            <h1 ref={h} tabIndex={-1} className="mt-4 text-3xl font-semibold tracking-tight outline-none">{completed ? tr("Pause geschafft!") : tr("Bewegungspause beendet")}</h1>
            <p className="mt-1 text-sm text-foreground/80">{tn(nEx, "{m} Min · {n} Übung", "{m} Min · {n} Übungen", { m: mins, n: nEx })} · {tr("gespeichert")}</p>
            {completed && (
              <dl className="mt-5 grid w-full grid-cols-2 gap-2 text-left">
                <div className="rounded-2xl border border-line bg-sunken p-3">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-foreground/75">{tr("Heute")}</dt>
                  <dd className="mt-0.5 text-xl font-semibold tabular-nums"><CountUp value={day.done} /> <span className="text-sm font-medium text-foreground/75">/ {day.goal} {tr("Pausen")}</span></dd>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-track" aria-hidden="true"><div className="mv-finish-bar h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (day.done / Math.max(1, day.goal)) * 100)}%` }} /></div>
                </div>
                <div className="rounded-2xl border border-line bg-sunken p-3">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-foreground/75">{tr("Serie")}</dt>
                  <dd className="mt-0.5 flex items-center gap-1.5 text-xl font-semibold tabular-nums"><Flame className={cn("size-5", day.streak >= 2 ? "text-[#ff7a3d]" : "text-foreground/50")} aria-hidden="true" /><CountUp value={day.streak} /> <span className="text-sm font-medium text-foreground/75">{tn(day.streak, "Tag", "Tage")}</span></dd>
                  <p className="mt-1 text-[11px] text-foreground/75">{tr("Arbeitstage in Folge")}</p>
                </div>
              </dl>
            )}
            {goalHit && <p className="mv-finish-goal mt-3 inline-flex items-center gap-2 rounded-full bg-primary/15 px-3 py-1.5 text-sm font-semibold text-primary"><Award className="size-4" aria-hidden="true" />{tr("Tagesziel erreicht")}</p>}
            {completed && (() => {
              /* Welle 10: Was hat diese Pause bewirkt? – Wirkprinzipien als Chips, dazu neu entdeckte Wissenshappen */
              const fx = routineEffects(routine.items.map((x) => x.ex.id));
              if (!fx.mechs.length) return null;
              const startMs = Date.parse(at) - (routine.totalSecs + 120) * 1000;
              const fresh = BITES.filter((b) => { const v = seenB[b.id]; return !!v && Date.parse(v) >= startMs; });
              return (
                <div className="mv-fx-sum mt-4 w-full rounded-2xl border border-line bg-sunken/70 p-3 text-left" data-tour="fb-effect">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground/75">{tr("Das hat diese Pause bewirkt")}</p>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {fx.mechs.slice(0, 4).map((m, i) => <li key={m.key} className="mv-fx-chip inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-xs font-semibold" style={{ animationDelay: `${i * 90}ms` }}><Sparkles className="size-3 text-primary" aria-hidden="true" />{tr(m.label)}</li>)}
                  </ul>
                  <p className="mt-2 text-xs text-foreground/75">{tr("Gut bei")}: {fx.ctx.slice(0, 3).map((c) => tr(CTX_LABEL[c])).join(" · ")}</p>
                  {fresh.length > 0 && (
                    <button type="button" onClick={onKnowledge} className="mv-hit mt-2 flex w-full items-center gap-2 border-t border-line pt-2 text-left text-xs font-semibold text-primary">
                      <Lightbulb className="size-4 shrink-0" aria-hidden="true" />{tn(fresh.length, "{n} neuer Wissenshappen in deiner Wissensbox", "{n} neue Wissenshappen in deiner Wissensbox")}<ChevronRight className="ml-auto size-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })()}
            {completed && (() => {
              const sg = sigBueroIds(routine.items.map((x) => x.ex.id), at, mins);
              const legend = sg.legend.map((l) => ({ label: regionLabel(l.key), hue: l.hue }));
              return <SignatureCard className="mv-finish-sig mt-4 w-full" input={sg.input} legend={legend} caption={sigCaption(at, mins, legend.map((l) => l.label))} />;
            })()}
          </div>
        )}
        {complaint && !urgent && <p className="text-sm">{tr("„{name}“ ist vorsorglich gesperrt. Bei anhaltenden Beschwerden lass sie ärztlich abklären.", { name: exName(complaint.ex) })}</p>}
        {!urgent && (
          <div role="group" aria-labelledby="fb-feel">
            <p id="fb-feel" className="mb-2 text-center text-sm font-semibold">{tr("Wie fühlst du dich jetzt?")}</p>
            <div className="grid grid-cols-3 gap-2">
              {FEELS.map(({ v, l, icon: Icon }) => (
                <button key={v} type="button" aria-pressed={effect === v} onClick={() => pick(v)}
                  className={cn("mv-press flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring",
                    effect === v ? "border-primary bg-primary/15 text-foreground" : "border-line bg-sunken text-foreground/90 hover:border-primary/60")}>
                  <Icon className={cn("size-5", effect === v ? "text-primary" : "text-foreground/70")} aria-hidden="true" />{l}
                </button>
              ))}
            </div>
            {!more && <p className="mt-2 text-center text-xs text-foreground/75">{tr("Ein Tipp genügt – Kineo lernt daraus.")}</p>}
          </div>
        )}
        {!urgent && (
          <div className="rounded-2xl border border-line">
            <button type="button" aria-expanded={more} onClick={() => setMore((m) => !m)} className="flex min-h-11 w-full items-center justify-between gap-2 rounded-2xl px-4 text-left text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring">
              {tr("Mehr Rückmeldung")}<span className="text-xs text-foreground/70">{tr("Passung, Intensität, Übungen")}</span><ChevronDown className={cn("size-4 transition-transform", more && "rotate-180")} aria-hidden="true" />
            </button>
            {more && (
              <div className="space-y-5 border-t border-line p-4">
                <Segmented label={tr("Wie passend war die Pause?")} value={fit} onChange={setFit}
                  options={[{ value: "nein", label: tr("Nicht passend") }, { value: "teils", label: tr("Teils") }, { value: "ja", label: tr("Passend") }]} />
                <Segmented label={tr("Wie war die Intensität?")} value={intensity} onChange={setIntensity}
                  options={[{ value: "zu leicht", label: tr("Zu leicht") }, { value: "passend", label: tr("Passend") }, { value: "zu viel", label: tr("Zu viel") }]} />
                <ToggleGroupField label={tr("Eine Übung künftig seltener zeigen?")}>
                  {routine.items.filter((x, k, a) => a.findIndex((y) => y.ex.id === x.ex.id) === k).map((x) => (
                    <Toggle key={x.ex.id} pressed={less.includes(x.ex.id)} onClick={() => setLess((l) => (l.includes(x.ex.id) ? l.filter((y) => y !== x.ex.id) : [...l, x.ex.id]))}>{exName(x.ex)}</Toggle>
                  ))}
                </ToggleGroupField>
              </div>
            )}
          </div>
        )}
        <div className={cn("grid gap-2", !urgent && completed && !complaint && "sm:grid-cols-2")}>
          <Button size="lg" className="h-12 w-full text-base" onClick={() => onSave(pay(), less)}><Check aria-hidden="true" />{tr("Fertig")}</Button>
          {!urgent && completed && !complaint && <Button size="lg" variant="outline" className="h-12 w-full text-base" onClick={() => onAgain(pay(), less)}><RotateCcw aria-hidden="true" />{tr("Noch eine Runde")}</Button>}
        </div>
      </Panel>
    </div>
  );
}

/* ───────────── Bibliothek ───────────── */

const SOURCES: Record<string, string> = {
  "SRC-01": "WHO 2020, Leitlinie zu Bewegung und sitzendem Verhalten (Bull et al., Br J Sports Med 2020)",
  "SRC-03": "Dunstan et al. 2012, Diabetes Care: Unterbrechen langen Sitzens (RCT-Crossover)",
  "SRC-05": "Dempsey et al. 2016, Diabetes Care: Gehen oder einfache Übungen als Sitzunterbrechung (RCT-Crossover)",
  "SRC-11": "Konrad et al. 2024, J Sport Health Sci: Dehnen und Beweglichkeit (Metaanalyse)",
  "SRC-14": "Chen et al. 2018, Phys Ther: Übungen am Arbeitsplatz bei Nackenbeschwerden (Metaanalyse)",
  "SRC-20": "BAuA: Mehr Gesundheit im Büro durch Sitz-Steh-Dynamik (Praxisleitfaden)",
  "SRC-21": "Andersen et al. 2011, Pain: Täglich 2 oder 12 Minuten Krafttraining mit elastischem Band bei Nacken-/Schulterbeschwerden (RCT)",
  "SRC-22": "Andersen et al. 2012, Br J Sports Med: Verteilung von 1 Stunde Krafttraining pro Woche bei Büroangestellten (RCT)",
  "SRC-23": "Waongenngarm et al. 2018, Appl Ergon: Pausen bei Büroarbeit (systematische Übersicht)",
  "SRC-24": "Islam, Gibala & Little 2022, Exerc Sport Sci Rev: Exercise Snacks – kurze zügige Bewegungseinheiten (Übersicht, Machbarkeitsstudien)",
  "SRC-25": "Balban et al. 2023, Cell Rep Med: Kurze Atemübungen, u. a. Seufzer-Atmung (RCT)",
  "SRC-26": "Stamatakis et al. 2022, Nat Med: Kurze, zügige Alltagsbelastungen (VILPA) und Sterblichkeit (Kohortenstudie, Bewegungssensoren)",
  "SRC-27": "Jenkins et al. 2019, Appl Physiol Nutr Metab: Treppen-„Snacks“ – 3× täglich zügig 3 Stockwerke (60 Stufen), 3 Tage pro Woche über 6 Wochen – verbessern die Ausdauer messbar, wenn auch moderat (RCT)",
  "SRC-28": "Winters et al. 2004, Phys Ther: Aktives wie passives Dehnen der Hüftbeuger verbesserte die Hüftstreckung (RCT, zwei Dehnformen verglichen)",
  "SRC-29": "Sheikhhoseini et al. 2018, J Manipulative Physiol Ther: Übungen bei Kopf-Vorhaltung – deutliche Haltungsänderung, mäßig weniger Nackenschmerz (Metaanalyse)",
  "SRC-30": "Hamilton et al. 2022, iScience: Fersenheben im Sitzen (Soleus) über Stunden senkt den Blutzucker nach dem Essen (kleine Laborstudie)",
  "SRC-31": "Talens-Estarelles et al. 2023, Cont Lens Anterior Eye: 20-20-20-Regel lindert Augenbeschwerden, solange sie angewendet wird (kleine Studie ohne Kontrollgruppe)",
  "SRC-32": "Zaccaro et al. 2018, Front Hum Neurosci: Langsames Atmen (unter 10 Atemzüge pro Minute) – Herzratenvariabilität und Entspannung (systematische Übersicht)",
  "SRC-33": "Sherrington et al. 2019, Cochrane: Gleichgewichts- und Funktionsübungen senken Stürze bei Älteren um etwa ein Viertel (Metaanalyse)",
  "SRC-34": "Page et al. 2012, Cochrane: Übungen und Mobilisation beim Karpaltunnelsyndrom – nur schwache Hinweise (Übersicht)",
  "SRC-35": "McLean et al. 2001, Appl Ergon: Mikropausen bei Bildschirmarbeit verringern Beschwerden ohne Leistungsverlust (kleine Studie)",
};
const DIRECT_E1 = new Set(["EX-001", "EX-003", "EX-004", "EX-005", "EX-006"]);
function sourcesFor(ex: Exercise): string[] {
  const out = ["SRC-01"];
  if (DIRECT_E1.has(ex.id)) out.push(ex.id === "EX-001" ? "SRC-03" : "SRC-05");
  if (ex.cat === "Dehnung") out.push("SRC-11");
  if (ex.cat === "leichte Kräftigung" && ex.regions.some((r) => r === "schultern" || r === "nacken")) out.push("SRC-14");
  if (ex.cat === "Haltungswechsel") out.push("SRC-20");
  if (ex.cat === "leichte Kräftigung" && ex.req.includes("band")) out.push("SRC-21");
  if (ex.cat === "leichte Kräftigung") out.push("SRC-22");
  if (ex.discreet) out.push("SRC-23");
  if (ex.int === 3 && ex.cat === "Aktivierung") out.push("SRC-24", "SRC-26");
  if (ex.cat === "Kräftigung") out.push("SRC-22", "SRC-24");
  if (ex.id === "EX-120" || ex.id === "EX-085") out.push("SRC-27");
  if (ex.id === "EX-093") out.push("SRC-25");
  /* Welle 10: Quellen zu einzelnen Wirkprinzipien */
  const mk = effectOf(ex.id)?.key;
  if (mk === "hueftbeuger") out.push("SRC-28");
  if (mk === "kopfhaltung") out.push("SRC-29");
  if (ex.id === "EX-037") out.push("SRC-30");
  if (mk === "augen") out.push("SRC-31");
  if (mk === "atem") out.push("SRC-32");
  if (mk === "balance") out.push("SRC-33");
  if (mk === "hand_mobil" || mk === "unterarm_dehnung") out.push("SRC-35");
  if (ex.id === "EX-081") out.push("SRC-34");
  return [...new Set(out)];
}

function Library({ input, posMode, onUnblock, initialRegion = "alle", initialSel, favorites, onToggleFav, builder, draft, savedCount, onStartDraft, onAdd, onRemove, onStartFavs, onDraftFavs }: {
  input: GenInput; posMode: PosMode; onUnblock: (id: string) => void; initialRegion?: Region | "alle"; initialSel?: string;
  favorites: string[]; onToggleFav: (id: string) => void; builder: ReactNode; draft: string[]; savedCount: number; onStartDraft: () => void; onAdd: (id: string) => void;
  /** Plus im Bild: Übung aus der eigenen Pause nehmen (alle Vorkommen) */ onRemove: (id: string) => void;
  /** Welle 14: „Mein Programm“ aus Lieblingsübungen starten bzw. im Baukasten anpassen */ onStartFavs?: (ids: string[]) => void; onDraftFavs?: (ids: string[]) => void;
}) {
  /* Gleiches Muster wie die Studio-Bibliothek: Suche + eine wischbare Zeile Körperbereiche + Filter-Blatt,
     Karten mit Bild (12 auf einmal), Details als großes Fenster. Eigene Pause wie ein Korb unten am Rand. */
  const [fPos, setFPos] = useState<"alle" | Pos>("alle");
  const [fEq, setFEq] = useState<"alle" | "ohne" | "mit">("alle");
  const [fLen, setFLen] = useState<"alle" | "kurz" | "mittel" | "lang">("alle");
  const [favOnly, setFavOnly] = useState(false);
  const [discreetOnly, setDiscreetOnly] = useState(false);
  const seenB = useSeenBites();
  /* Welle 10: Übungen auch nach Alltagssituation finden („Langes Sitzen“, „Tippen & Maus“ …) */
  const [by, setBy] = useState<"koerper" | "situation">("koerper");
  const [fCtx, setFCtx] = useState<Ctx | "alle">("alle");
  const [q, setQ] = useState("");
  const [region, setRegion] = useState<Region | "alle">(initialRegion);
  const [sel, setSel] = useState<string | null>(initialSel || null);
  const [limit, setLimit] = useState(12);
  const [filterOpen, setFilterOpen] = useState(false);
  const [builderOpen, setBuilderOpen] = useState(false);
  const more = () => setLimit(12);
  const filtered = (o: { pos?: typeof fPos; eq?: typeof fEq; len?: typeof fLen; fav?: boolean; disc?: boolean } = {}) => {
    const pos = o.pos ?? fPos, eq = o.eq ?? fEq, len = o.len ?? fLen, fav = o.fav ?? favOnly, disc = o.disc ?? discreetOnly;
    const needle = q.trim().toLowerCase();
    return EXERCISES.filter((e) => (region === "alle" || e.regions.includes(region))
      && (pos === "alle" || e.pos.includes(pos))
      && (eq === "alle" || (eq === "ohne" ? e.req.length === 0 : e.req.length > 0))
      && (len === "alle" || (len === "kurz" ? itemSecs(e) <= 30 : len === "mittel" ? itemSecs(e) > 30 && itemSecs(e) <= 60 : itemSecs(e) > 60))
      && (!fav || favorites.includes(e.id))
      && (!disc || !!e.discreet)
      && (fCtx === "alle" || (effectOf(e.id)?.ctx.includes(fCtx) ?? false))
      && (needle === "" || `${e.de} ${e.en} ${e.cat} ${catLabel(e.cat)}`.toLowerCase().includes(needle)));
  };
  /* Passende zuerst – was gerade nicht passt, steht dahinter (mit kurzem Grund auf der Karte) */
  const list = filtered().map((e, i) => ({ e, i, bad: hardExclusion(e, input) ? 1 : 0 })).sort((a, b) => a.bad - b.bad || a.i - b.i).map((x) => x.e);
  const nActive = (fPos !== "alle" ? 1 : 0) + (fEq !== "alle" ? 1 : 0) + (fLen !== "alle" ? 1 : 0) + (favOnly ? 1 : 0) + (discreetOnly ? 1 : 0);
  const resetAll = () => { setFPos("alle"); setFEq("alle"); setFLen("alle"); setFavOnly(false); setDiscreetOnly(false); setQ(""); setRegion("alle"); setFCtx("alle"); more(); };
  const ex = sel ? EXERCISES.find((e) => e.id === sel) ?? null : null;
  const reason = ex ? hardExclusion(ex, input) : null;
  const d = ex ? detailFor(ex.id) : undefined;
  const draftSecs = draft.length ? buildCustomRoutine(draft, posMode).totalSecs : 0;
  const pill = (on: boolean) => cn("mv-press mv-hit flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring",
    on ? "border-primary bg-primary/15 text-foreground" : "border-line bg-sunken text-foreground/85 hover:border-primary/50");
  /* Welle 14: Lieblingsübungen als eigenes Programm (die zuletzt gemerkten zuerst, höchstens 8) */
  /* Nur was sicher passt (Hilfsmittel, Ausschlüsse, Position) – Tagesenergie und Stufe blenden eigene Lieblingsübungen nicht aus */
  const favEx = myProgramIds(favorites, (id) => { const e = EXERCISES.find((x) => x.id === id); const why = e ? hardExclusion(e, input) : "fehlt"; return !why || why === "Intensität" || why === "Schwierigkeit"; }, "EX-");
  const favMin = favEx.length ? Math.max(1, Math.round(buildCustomRoutine(favEx, posMode).totalSecs / 60)) : 0;
  return (
    <section aria-labelledby="lib-h" className="mx-auto max-w-6xl space-y-3">
      <div>
        <h1 id="lib-h" className="mv-page-title">{tr("Übungen")}</h1>
        <p className="mt-1 text-sm text-foreground/75">{tr("{n} Bewegungen fürs Büro – mit Anleitung, Atmung und typischen Fehlern.", { n: EXERCISES.length })}</p>
      </div>
      {favEx.length >= 2 && onStartFavs && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--mv-accent2)]/40 bg-[var(--mv-accent2)]/8 px-3 py-2.5" data-tour="lib-mine">
          <Heart className="size-4 shrink-0 fill-[var(--mv-accent2)] text-[var(--mv-accent2)]" aria-hidden="true" />
          <p className="min-w-0 flex-1 basis-[13rem] text-sm"><span className="font-semibold">{tr("Mein Programm")}</span> · {tn(favEx.length, "{n} Lieblingsübung", "{n} Lieblingsübungen")} · {tr("~{m} Min", { m: favMin })}</p>
          <div className="ml-auto flex gap-2">
            {onDraftFavs && <Button variant="outline" className="h-10 rounded-xl" onClick={() => { onDraftFavs(favEx); setBuilderOpen(true); }}>{tr("Anpassen")}</Button>}
            <Button className="h-10 rounded-xl" onClick={() => onStartFavs(favEx)}><Play aria-hidden="true" />{tr("Starten")}</Button>
          </div>
        </div>
      )}
      {favEx.length === 1 && <p className="flex items-center gap-2 text-xs text-foreground/75"><Heart className="size-3.5 text-[var(--mv-accent2)]" aria-hidden="true" />{tr("Noch eine Lieblingsübung mit dem Herz merken – dann entsteht daraus „Mein Programm“.")}</p>}
      {/* Werkzeugleiste bleibt beim Scrollen oben */}
      <div className="mv-lib-bar sticky top-0 z-20 -mx-4 space-y-2 border-b border-line/60 bg-background/85 px-4 py-2.5 backdrop-blur-xl md:mx-0 md:rounded-2xl md:border">
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground/70" aria-hidden="true" />
            <Label htmlFor="lib-q" className="sr-only">{tr("Übung suchen")}</Label>
            <Input id="lib-q" type="search" enterKeyHint="search" value={q} onChange={(e) => { setQ(e.target.value); more(); }} placeholder={tr("Übung suchen …")} className="h-11 rounded-xl border-line-strong bg-sunken pl-9" />
          </div>
          <Button variant="outline" className="relative h-11 shrink-0 rounded-xl" aria-haspopup="dialog" onClick={() => setFilterOpen(true)}>
            <SlidersHorizontal aria-hidden="true" />{tr("Filter")}
            {nActive > 0 && <span className="grid size-5 place-items-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground" aria-label={tn(nActive, "{n} Filter aktiv", "{n} Filter aktiv", { n: nActive })}>{nActive}</span>}
          </Button>
        </div>
        <HScroll className="-mx-1 gap-1.5 px-1 py-0.5" role="group" label={by === "koerper" ? tr("Körperbereich") : tr("Alltagssituation")}>
          <button type="button" data-tour="lib-by" onClick={() => { setBy((v) => (v === "koerper" ? "situation" : "koerper")); setRegion("alle"); setFCtx("alle"); more(); }}
            className={cn(pill(false), "border-dashed text-primary")} aria-label={by === "koerper" ? tr("Nach Alltagssituation filtern") : tr("Nach Körperbereich filtern")}>
            {by === "koerper" ? <><Sparkles className="size-3.5" aria-hidden="true" />{tr("Wobei?")}</> : <><Activity className="size-3.5" aria-hidden="true" />{tr("Körper")}</>}
          </button>
          {by === "koerper" ? <>
            <button type="button" aria-pressed={region === "alle"} onClick={() => { setRegion("alle"); more(); }} className={pill(region === "alle")}>{tr("Alle")}</button>
            {FOCI.filter((f) => f !== "ganzkoerper").map((f) => <button key={f} type="button" aria-pressed={region === f} onClick={() => { setRegion(f); more(); }} className={pill(region === f)}>{regionLabel(f)}</button>)}
          </> : <>
            <button type="button" aria-pressed={fCtx === "alle"} onClick={() => { setFCtx("alle"); more(); }} className={pill(fCtx === "alle")}>{tr("Alle")}</button>
            {CTX_ORDER.map((c) => <button key={c} type="button" aria-pressed={fCtx === c} onClick={() => { setFCtx(c); more(); }} className={pill(fCtx === c)}>{tr(CTX_LABEL[c])}</button>)}
          </>}
        </HScroll>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs tabular-nums text-foreground/75" role="status">{tn(list.length, "{n} Übung", "{n} Übungen", { n: list.length })}{nActive > 0 || q || region !== "alle" || fCtx !== "alle" ? ` · ${tr("gefiltert")}` : ""}</p>
        <div className="flex items-center gap-1">
          {(nActive > 0 || q || region !== "alle" || fCtx !== "alle") && <Button variant="ghost" size="sm" className="h-9" onClick={resetAll}><RotateCcw aria-hidden="true" />{tr("Zurücksetzen")}</Button>}
          {savedCount > 0 && draft.length === 0 && <Button variant="ghost" size="sm" className="h-9" onClick={() => setBuilderOpen(true)}><ListPlus aria-hidden="true" />{tn(savedCount, "Eigene Pause ({n})", "Eigene Pausen ({n})", { n: savedCount })}</Button>}
        </div>
      </div>
      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {list.slice(0, limit).map((e) => {
          const why = hardExclusion(e, input);
          const blocked = !!why;
          const thumb = officeThumb(e.id);
          return (
            <li key={e.id} className="relative">
              <button type="button" aria-haspopup="dialog" onClick={() => setSel(e.id)}
                className="mv-press mv-glow-card flex h-full w-full flex-col overflow-hidden rounded-2xl border border-line bg-glass text-left focus-visible:outline-2 focus-visible:outline-ring">
                <span className="relative block aspect-[4/3] w-full overflow-hidden bg-sunken">
                  {thumb ? <img src={thumb} alt="" loading="lazy" decoding="async" className={cn("size-full object-cover", blocked && "opacity-40 grayscale")} />
                    : <span className="grid size-full place-items-center text-foreground/40" aria-hidden="true"><BookOpen className="size-8" /></span>}
                  {!officePhoto(e.id) && <span className="absolute bottom-1.5 right-1.5 rounded bg-black/60 px-1 text-[11px] font-bold leading-tight text-white/90" aria-hidden="true">3D</span>}
                  <span className="absolute left-1.5 top-1.5 flex gap-1" aria-hidden="true">
                    {favorites.includes(e.id) && <span className="grid size-6 place-items-center rounded-full bg-black/55"><Heart className="size-3.5 fill-[var(--mv-accent2)] text-[var(--mv-accent2)]" /></span>}
                    {e.discreet && <span className="grid size-6 place-items-center rounded-full bg-black/55 text-white/90"><Eye className="size-3.5" /></span>}
                  </span>
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5 p-2.5">
                  <span className="line-clamp-2 text-sm font-semibold leading-tight">{exName(e)}</span>
                  <span className="truncate text-[11px] text-foreground/75"><span className="text-primary">{effectOf(e.id) ? tr(effectOf(e.id)!.label) : e.regions.map((r) => regionLabel(r)).join(", ")}</span> · {e.secs} s{e.bilateral ? " × 2" : ""}</span>
                  {why && <span className="text-[11px] font-medium text-foreground/70"><span className="sr-only">{tr("passt gerade nicht")}: </span>{why === "Intensität" ? tr("zu intensiv für jetzt") : why === "Schwierigkeit" ? tr("eher für Geübte") : tr(why)}</span>}
                  {favorites.includes(e.id) && <span className="sr-only">{tr("Favorit")}</span>}
                  {e.discreet && <span className="sr-only">{tr("Meeting-tauglich")}</span>}
                </span>
              </button>
              {/* Plus im Bild: direkt zur eigenen Pause – wie im Studio; Zahl = Platz in der Abfolge */}
              {(() => {
                const pos = draft.indexOf(e.id);
                return (
                  <button type="button" onClick={() => { if (pos >= 0) onRemove(e.id); else onAdd(e.id); }} aria-pressed={pos >= 0}
                    aria-label={pos >= 0 ? tr("{n} aus der eigenen Pause nehmen", { n: exName(e) }) : tr("{n} zur eigenen Pause hinzufügen", { n: exName(e) })}
                    className={cn("mv-press mv-hit absolute right-1.5 top-1.5 grid size-9 place-items-center rounded-full text-sm font-bold shadow-lg backdrop-blur focus-visible:outline-2 focus-visible:outline-ring",
                      pos >= 0 ? "bg-primary text-primary-foreground" : "bg-black/60 text-white hover:bg-black/75")}>
                    {pos >= 0 ? <span className="tabular-nums">{pos + 1}</span> : <Plus className="size-4.5" aria-hidden="true" />}
                  </button>
                );
              })()}
            </li>
          );
        })}
      </ul>
      {list.length > limit && <Button variant="outline" className="h-11 w-full rounded-xl sm:w-auto" onClick={() => setLimit((n) => n + 12)}>{tr("Mehr anzeigen ({n})", { n: list.length - limit })}</Button>}
      {list.length === 0 && (
        <div className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-foreground/80">
          <p>{tr("Keine Übung passt zu Suche und Filter.")}</p>
          <Button variant="outline" className="mt-3 h-11" onClick={resetAll}><RotateCcw aria-hidden="true" />{tr("Alles zurücksetzen")}</Button>
        </div>
      )}
      {/* Eigene Pause: wie ein Korb – wächst mit „Zur Pause“, startet mit einem Tipp */}
      {draft.length > 0 && (
        <div className="mv-draft-bar sticky bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-20 md:bottom-4">
          <div className="flex items-center gap-2 rounded-2xl border border-primary/50 bg-background/92 p-2 pl-4 shadow-[0_18px_50px_-18px_rgb(0_0_0/0.8)] backdrop-blur-xl">
            <ListPlus className="size-5 shrink-0 text-primary" aria-hidden="true" />
            <p className="min-w-0 flex-1 text-sm leading-tight"><span className="block font-semibold">{tr("Eigene Pause")}</span><span className="block text-xs text-foreground/75 tabular-nums">{tn(draft.length, "{n} Übung", "{n} Übungen", { n: draft.length })} · {fmt(draftSecs)}</span></p>
            <Button variant="outline" className="h-11 rounded-xl" onClick={() => setBuilderOpen(true)}>{tr("Bearbeiten")}</Button>
            <Button className="mv-cta h-11 rounded-xl" onClick={onStartDraft}><Play aria-hidden="true" />{tr("Starten")}</Button>
          </div>
        </div>
      )}

      {/* Filter */}
      <Sheet open={filterOpen} onOpenChange={setFilterOpen}>
        <SheetContent side="bottom" className="max-h-[88dvh] overflow-y-auto rounded-t-3xl px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:mx-auto md:max-w-xl">
          <SheetHeader className="px-0">
            <SheetTitle className="flex items-center gap-2 text-xl"><SlidersHorizontal className="size-5 text-primary" aria-hidden="true" />{tr("Filter")}</SheetTitle>
            <SheetDescription>{tr("Grenzt die Übungen ein – die Zahl unten zeigt sofort, wie viele passen.")}</SheetDescription>
          </SheetHeader>
          <div className="space-y-4">
            <Segmented label={tr("Position")} value={fPos} onChange={(v) => { setFPos(v); more(); }} options={[{ value: "alle", label: tr("Alle") }, { value: "S", label: tr("Sitzen") }, { value: "St", label: tr("Stehen") }, { value: "B", label: tr("Boden") }]} />
            <Segmented label={tr("Hilfsmittel")} value={fEq} onChange={(v) => { setFEq(v); more(); }} options={[{ value: "alle", label: tr("Alle") }, { value: "ohne", label: tr("Ohne") }, { value: "mit", label: tr("Mit") }]} />
            <Segmented label={tr("Dauer")} value={fLen} onChange={(v) => { setFLen(v); more(); }} options={[{ value: "alle", label: tr("Alle") }, { value: "kurz", label: "≤ 30 s" }, { value: "mittel", label: "≤ 60 s" }, { value: "lang", label: "> 60 s" }]} />
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="flex min-h-12 items-center gap-3 rounded-xl border border-line bg-sunken px-3"><Switch checked={discreetOnly} onCheckedChange={(v) => { setDiscreetOnly(v); more(); }} /><span className="flex items-center gap-1.5 text-sm font-medium"><Eye className="size-4" aria-hidden="true" />{tr("Meeting-tauglich")}</span></label>
              <label className="flex min-h-12 items-center gap-3 rounded-xl border border-line bg-sunken px-3"><Switch checked={favOnly} onCheckedChange={(v) => { setFavOnly(v); more(); }} /><span className="flex items-center gap-1.5 text-sm font-medium"><Heart className="size-4" aria-hidden="true" />{tr("Nur Favoriten")}</span></label>
            </div>
          </div>
          <div className="mt-5 flex gap-2">
            <Button variant="ghost" className="h-12 rounded-xl" disabled={nActive === 0} onClick={() => { setFPos("alle"); setFEq("alle"); setFLen("alle"); setFavOnly(false); setDiscreetOnly(false); more(); }}>{tr("Zurücksetzen")}</Button>
            <Button className="h-12 flex-1 rounded-xl text-base" onClick={() => setFilterOpen(false)}>{tn(list.length, "{n} Übung anzeigen", "{n} Übungen anzeigen", { n: list.length })}</Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Eigene Pause bearbeiten, gespeicherte laden */}
      <Sheet open={builderOpen} onOpenChange={setBuilderOpen}>
        <SheetContent side="bottom" className="max-h-[90dvh] overflow-y-auto rounded-t-3xl px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:mx-auto md:max-w-2xl">
          <SheetHeader className="px-0">
            <SheetTitle className="flex items-center gap-2 text-xl"><ListPlus className="size-5 text-primary" aria-hidden="true" />{tr("Eigene Pause")}</SheetTitle>
            <SheetDescription>{tr("Reihenfolge ändern, benennen, speichern – oder direkt starten.")}</SheetDescription>
          </SheetHeader>
          {builder}
        </SheetContent>
      </Sheet>

      {/* Details */}
      <Dialog open={!!ex} onOpenChange={(o) => { if (!o) setSel(null); }}>
        <DialogContent className="mv-lib-detail h-[100dvh] max-h-[100dvh] w-full max-w-none gap-0 overflow-y-auto rounded-none p-0 sm:h-auto sm:max-h-[92dvh] sm:max-w-[min(64rem,calc(100%-2rem))] sm:rounded-2xl">
          {ex && (
            <article className="grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
              <div className="bg-black lg:sticky lg:top-0 lg:self-start">
                <Stage ex={ex} seated={seatedFor(ex, posMode)} className="h-[clamp(240px,42svh,420px)] rounded-none border-0 lg:h-[min(80dvh,600px)]" />
              </div>
              <div className="space-y-5 p-5 md:p-6">
                <DialogHeader className="text-left">
                  <Eyebrow>{catLabel(ex.cat)} · {ex.id}{ex.discreet ? ` · ${tr("Meeting-tauglich")}` : ""}</Eyebrow>
                  <DialogTitle className="text-2xl font-semibold tracking-tight">{exName(ex)}</DialogTitle>
                  <DialogDescription>{getLang() === "en" ? ex.de : ex.en}</DialogDescription>
                </DialogHeader>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" className={cn("h-11 rounded-xl", favorites.includes(ex.id) && "border-[var(--mv-accent2)] text-[var(--mv-accent2)]")} aria-pressed={favorites.includes(ex.id)} onClick={() => onToggleFav(ex.id)}>
                    <Heart className={cn(favorites.includes(ex.id) && "fill-current")} aria-hidden="true" />{favorites.includes(ex.id) ? tr("Favorit") : tr("Als Favorit merken")}
                  </Button>
                  <Button className="h-11 rounded-xl" onClick={() => onAdd(ex.id)}><ListPlus aria-hidden="true" />{tr("Zur Pause")}{draft.length > 0 ? ` (${draft.length})` : ""}</Button>
                  <Button variant="ghost" className="h-11 rounded-xl" onClick={() => openFeedback({ context: { screen: "Büro › Übungen", exId: ex.id, exName: ex.de } })}><MessageSquarePlus aria-hidden="true" />{tr("Rückmeldung")}</Button>
                </div>
                {(() => {
                  /* Welle 12: So läuft die Übung – Seiten, Tempo, Phasen */
                  const pl = planFlow(ex, ex.secs);
                  const f = pl.flow; const en = getLang() === "en";
                  const side = f.side === "nacheinander" ? tr("Erst links, dann rechts") : f.side === "wechsel" ? tr("Seiten im Wechsel") : f.kind === "flow" ? tr("Im eigenen Tempo") : tr("Beide Seiten gleichzeitig");
                  const tempo = f.kind === "reps" ? `${tr("{n} Wiederholungen", { n: pl.reps })}${f.side === "nacheinander" ? ` ${tr("je Seite")}` : ""} · ${tempoText(f, en ? "en" : "de")}` : f.kind === "hold" ? (f.side === "nacheinander" ? tr("je Seite {n} s halten", { n: Math.round(ex.secs / 2) }) : tr("{n} s halten", { n: ex.secs })) : "";
                  return (
                    <div className="mv-howto rounded-2xl border border-line bg-sunken/60 p-3.5" aria-label={tr("So läuft die Übung")}>
                      <p className="text-xs font-semibold uppercase tracking-wider text-foreground/70">{tr("So läuft die Übung")}</p>
                      <p className="mt-1 text-sm font-medium">{side}{tempo ? ` · ${tempo}` : ""}</p>
                      {f.phases && <ol className="mt-2 space-y-1 text-sm">{f.phases.map((ph, k) => <li key={k} className="flex gap-2"><span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">{k + 1}</span>{en ? ph.en : ph.de}</li>)}</ol>}
                    </div>
                  );
                })()}
                <p className={cn("rounded-xl border px-3 py-2 text-sm", reason ? "border-line-strong bg-glass" : "border-primary/50 bg-primary/10")} role="status">
                  {reason ? <>{tr("Passt gerade nicht zu deinen Einstellungen: {reason}.", { reason: tr(reason) })}{" "}{reason === "Gesperrt" && <Button variant="link" className="h-auto p-0" onClick={() => onUnblock(ex.id)}>{tr("Wieder freigeben")}</Button>}</> : tr("Passt zu deinen Einstellungen.")}
                </p>
                {(() => {
                  /* Welle 10: Wirkung zuerst – was die Übung im Körper tut, wobei sie hilft, wie gut das belegt ist */
                  const eff = effectOf(ex.id);
                  if (!eff) return null;
                  const bite = BITES.find((b) => b.mech?.includes(eff.key) && seenB[b.id]);
                  return (
                    <div className="mv-effect rounded-2xl border border-primary/35 bg-primary/[0.07] p-3.5" data-tour="lib-effect">
                      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary"><Sparkles className="size-3.5" aria-hidden="true" />{tr("Wirkung")} · {tr(eff.label)}</p>
                      <p className="mt-1.5 text-sm leading-snug">{tr(eff.text)}</p>
                      <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                        <span className="text-foreground/70">{tr("Gut bei")}</span>
                        {eff.ctx.map((c) => <span key={c} className="rounded-full border border-line bg-glass px-2 py-0.5">{tr(CTX_LABEL[c])}</span>)}
                        <span className="inline-flex items-center gap-1 rounded-full bg-glass-strong px-2 py-0.5"><FlaskConical className="size-3" aria-hidden="true" />{tr(EV_PLAIN[ex.ev])}</span>
                      </p>
                      {bite && <p className="mt-2 flex gap-1.5 border-t border-line pt-2 text-xs leading-snug text-foreground/80"><Lightbulb className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" /><span>{tr(bite.text)} <span className="text-foreground/60">({tr(bite.src)})</span></span></p>}
                    </div>
                  );
                })()}
                <dl className="grid grid-cols-3 gap-4">
                  <Stat label={tr("Dauer")} value={`${ex.secs} s${ex.bilateral ? " × 2" : ""}`} />
                  <Stat label={tr("Intensität")} value={tr(INT_LABEL[ex.int])} />
                  <Stat label={tr("Stufe")} value={ex.lvl} />
                </dl>
                <div>
                  <Eyebrow>{tr("Ausführung")}</Eyebrow>
                  <ol className="mt-2 space-y-2 text-sm">{exSteps(ex).map((st, k) => <li key={st} className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-glass-strong text-xs font-semibold tabular-nums">{k + 1}</span><span className="pt-0.5">{st}</span></li>)}</ol>
                </div>
                {d && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div><Eyebrow>{tr("Atmung")}</Eyebrow><p className="mt-1.5 text-sm">{d.breath}</p></div>
                    <div><Eyebrow>{tr("So geht es richtig")}</Eyebrow><p className="mt-1.5 text-sm">{d.fix}</p></div>
                    <div className="sm:col-span-2"><Eyebrow>{tr("Typische Fehler")}</Eyebrow><ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-sm">{d.errors.map((er) => <li key={er}>{er}</li>)}</ul></div>
                  </div>
                )}
                {d && (d.easier || d.harder) && (
                  <div className="flex flex-wrap gap-2">
                    {d.easier && <Button variant="outline" className="h-11 rounded-xl" onClick={() => setSel(d.easier!)}><ChevronLeft aria-hidden="true" />{tr("Leichter")}: {byId(d.easier) ? exName(byId(d.easier)!) : ""}</Button>}
                    {d.harder && <Button variant="outline" className="h-11 rounded-xl" onClick={() => setSel(d.harder!)}>{tr("Anspruchsvoller")}: {byId(d.harder) ? exName(byId(d.harder)!) : ""}<ChevronRight aria-hidden="true" /></Button>}
                  </div>
                )}
                <dl className="grid grid-cols-[120px_minmax(0,1fr)] gap-x-3 gap-y-1.5 border-t border-line pt-4 text-sm">
                  <dt className="text-foreground/75">{tr("Positionen")}</dt><dd>{ex.pos.map((p) => tr({ S: "Sitzen", St: "Stehen", B: "Boden" }[p])).join(", ")}</dd>
                  <dt className="text-foreground/75">{tr("Hilfsmittel")}</dt><dd>{ex.req.length ? ex.req.map((r) => equipLabel(r)).join(", ") : tr("keine")}</dd>
                  <dt className="text-foreground/75">{tr("Risikoklasse")}</dt><dd>R{ex.risk}{ex.risk === 2 ? tr(", nur mit ausdrücklicher Freigabe") : ""}</dd>
                  <dt className="text-foreground/75">{tr("Nicht bei")}</dt><dd>{ex.contra.length ? ex.contra.map((tg) => tagLabel(tg)).join(", ") : tr("keine Angabe")}</dd>
                </dl>
                <p className="flex gap-2 text-sm"><Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{exSafety(ex) ?? tr("Bewege dich schmerzfrei. Brich ab bei Schmerz, Schwindel oder Taubheit.")}</p>
                <details className="group rounded-xl border border-line bg-sunken p-3 text-sm">
                  <summary className="cursor-pointer font-medium">{tr("Evidenz")} {ex.ev}: {tr(EV_LABEL[ex.ev])}</summary>
                  {ex.ev === "E3" && <p className="mt-2">{tr("Für diese Übung wird keine spezifische Wirkung behauptet.")}</p>}
                  <ul className="mt-2 space-y-1">{sourcesFor(ex).map((s) => <li key={s}>{tr(SOURCES[s])}</li>)}</ul>
                </details>
              </div>
            </article>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

/* ───────────── Hauptansicht ───────────── */

/** Android-Zurück auf einem anderen Reiter: zurück zum Start des Bereichs (nur wenn kein Fenster offen ist). */
function BackToStart({ enabled, onHome }: { enabled: boolean; onHome: () => void }) {
  useBackToStart(enabled, onHome);
  return null;
}

type Tab = "heute" | "uebungen" | "planen" | "fortschritt" | "training" | "profil";
type HeuteCard = "qs" | "own" | "pr" | "ts";
type View = { kind: "home" } | { kind: "player"; custom?: Routine; programId?: string } | { kind: "feedback"; routine: Routine; completed: boolean; complaint?: { symptom: Symptom; ex: Exercise }; at: string };
/** Programm-Cockpit: Ring mit einem Strich pro Einheit – erledigte leuchten, außen ein langsam kreisender Orbit. */
function ProgRing({ done, total, glow, label, children }: { done: number; total: number; glow: string; label: string; children: ReactNode }) {
  const size = 104, c = size / 2, r1 = 40, r2 = 47;
  const n = Math.max(1, Math.min(60, total));
  return (
    <span className="mv-progring relative grid shrink-0 place-items-center" style={{ width: size, height: size }} role="img" aria-label={label}>
      <span className="mv-progring-glow absolute inset-3 rounded-full opacity-40 blur-xl" style={{ background: glow }} aria-hidden="true" />
      <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 size-full" aria-hidden="true">
        <circle className="mv-progring-orbit" cx={c} cy={c} r={r2 + 3} fill="none" stroke="currentColor" strokeOpacity={0.18} strokeWidth={1} strokeDasharray="2 6" style={{ transformOrigin: `${c}px ${c}px` }} />
        {Array.from({ length: n }, (_, k) => {
          const a = -Math.PI / 2 + (k / n) * Math.PI * 2;
          const on = k < Math.round((done / Math.max(1, total)) * n);
          return <line key={k} x1={c + r1 * Math.cos(a)} y1={c + r1 * Math.sin(a)} x2={c + r2 * Math.cos(a)} y2={c + r2 * Math.sin(a)} strokeLinecap="round" strokeWidth={n > 36 ? 2.2 : 3}
            stroke={on ? "var(--primary)" : "var(--mv-track)"} className={on ? "mv-progring-on" : undefined} style={on ? { animationDelay: `${k * 18}ms` } : undefined} />;
        })}
      </svg>
      <span className="relative text-center">{children}</span>
    </span>
  );
}

/** Tageszeit für den Himmel im Heldenbereich. */
const dayPart = (h: number) => (h >= 5 && h < 11 ? "morgen" : h >= 11 && h < 17 ? "tag" : h >= 17 && h < 21 ? "abend" : "nacht");

/* Zwei Welten, ein Zuhause: „Büro“ (Bewegungspausen) und „Studio“ (Training) mit derselben Reihenfolge –
   1 = Start (Heute/Training), 2 = Planen/Plan, 3 = Übungen, 4 = Fortschritt, 5 = Profil (gemeinsam für beide). */
type Mode = "buero" | "studio";
type NavId = Tab | `tr-${TrainSub}`;
const NAV_BUERO: { id: NavId; label: string; icon: typeof Zap }[] = [
  { id: "heute", label: "Heute", icon: House },
  { id: "planen", label: "Planen", icon: CalendarClock },
  { id: "uebungen", label: "Übungen", icon: BookOpen },
  { id: "fortschritt", label: "Fortschritt", icon: Activity },
  { id: "profil", label: "Profil", icon: UserRound },
];
const NAV_STUDIO: { id: NavId; label: string; icon: typeof Zap }[] = [
  { id: "tr-start", label: "Training", icon: Dumbbell },
  { id: "tr-coach", label: "Plan", icon: CalendarClock },
  { id: "tr-uebungen", label: "Übungen", icon: BookOpen },
  { id: "tr-verlauf", label: "Fortschritt", icon: LineChart },
  { id: "profil", label: "Profil", icon: UserRound },
];
const NAV = [...NAV_BUERO, ...NAV_STUDIO.filter((n) => n.id !== "profil")];
const FS_CHAPTERS = ["woche", "balance", "jahr", "erfolge", "verlauf"] as const;
/** Planen (Büro) in Kapiteln: Tageslinie · Wochenplaner · Erinnerungen · Wege zu dir */
const BP_CHAPTERS = ["heute", "woche", "erinnern", "wege"] as const;
const MODE_KEY = "kineo:mode";
const SUB_KEY = "movelet:trainSub";
const readTrainSub = (): TrainSub => { try { const v = localStorage.getItem(SUB_KEY); return v === "coach" || v === "planen" ? "coach" : v === "uebungen" || v === "verlauf" ? v : "start"; } catch { return "start"; } };

/** Kennzeichen, für welchen Teil ein Bereich gilt (im gemeinsamen Profil). */
const PROF_SECTIONS = [["prof-me", "Über dich"], ["prof-week", "Deine Woche"], ["prof-set", "Darstellung"], ["prof-coach", "Coach & Ansagen"], ["prof-day", "Mein Arbeitstag"], ["prof-studio", "Mein Studio"], ["prof-release", "Fassung & Neuigkeiten"], ["prof-licence", "Lizenz"], ["prof-data", "Daten & Datenschutz"], ["prof-profiles", "Profile auf diesem Gerät"], ["prof-mobile", "Smartphone & Verbindungen"]] as const;

/** Kurzstatus für „Coach & Ansagen“ (liest die gemeinsamen Einstellungen). */
function coachSummary(): string {
  const b = localStorage.getItem("movelet:voice") !== "0", st = coachOn();
  const talk = talkLevel();
  if (!b && !st) return tr("Stimme aus");
  return `${b && st ? tr("Stimme an") : b ? tr("nur Büro") : tr("nur Studio")} · ${tr(talk === "knapp" ? "Knapp" : talk === "viel" ? "Viel" : "Normal")}`;
}

/** Einstellungen finden: ein Suchfeld über allen Abschnitten. Führt direkt an die richtige Stelle – auch zu „Planen“. */
const SETTING_INDEX: { label: string; kw: string; to: string; where: string }[] = [
  { label: "Stimme und Ansagen", kw: "stimme ansage ansagen sprecher vorlesen coach voice sprechen reden", to: "prof-coach", where: "Coach & Ansagen" },
  { label: "Wie viel die Stimme sagt", kw: "knapp viel normal weniger reden gespraechig talk", to: "prof-coach", where: "Coach & Ansagen" },
  { label: "Töne und Signale", kw: "ton toene piep signal klang klaenge sound geraeusch", to: "prof-coach", where: "Coach & Ansagen" },
  { label: "Vibration", kw: "vibration vibrieren haptik ruetteln", to: "prof-coach", where: "Coach & Ansagen" },
  { label: "Start-Countdown 3 · 2 · 1", kw: "countdown zaehlen start", to: "prof-coach", where: "Coach & Ansagen" },
  { label: "Musik, Spotify, Bildschirm an", kw: "musik spotify takt klangwelt leiser lauter bildschirm display wach anlassen untertitel", to: "prof-coach", where: "Coach & Ansagen" },
  { label: "Sprache", kw: "sprache deutsch englisch language", to: "prof-set", where: "Darstellung" },
  { label: "Design hell oder dunkel", kw: "design hell dunkel theme farbe farben nachtmodus stil look", to: "prof-set", where: "Darstellung" },
  { label: "3D-Figur und 3D-Umgebung", kw: "3d figur premium klassisch umgebung homeoffice futuristisch person frau mann", to: "prof-set", where: "Darstellung" },
  { label: "Begrüßungsbildschirm", kw: "begruessung startbildschirm splash intro klang", to: "prof-set", where: "Darstellung" },
  { label: "Bewegung reduzieren, größere Schrift", kw: "barrierefreiheit bewegung reduzieren animation animationen effekte schrift groesser", to: "prof-set", where: "Darstellung" },
  { label: "Arbeitstage, Arbeitszeit, Mittagspause", kw: "arbeitstage arbeitszeit mittag mittagspause wochenende feierabend", to: "prof-day", where: "Mein Arbeitstag" },
  { label: "Wochenziel", kw: "wochenziel ziel pausen pro woche", to: "prof-day", where: "Mein Arbeitstag" },
  { label: "Sitzen/Stehen, Geräte, Bewegungen vermeiden", kw: "sitzen stehen geraete stuhl boden matte vermeiden einschraenkung knie ruecken schulter", to: "prof-day", where: "Mein Arbeitstag" },
  { label: "Über dich: Alter, Größe, Gewicht", kw: "alter gewicht groesse geschlecht puls pulszonen energie grundumsatz", to: "prof-me", where: "Über dich" },
  { label: "Deine Woche", kw: "woche wochenplan uebersicht termine", to: "prof-week", where: "Deine Woche" },
  { label: "Mein Studio: Gewichte, Geräte, Gesundheits-Check", kw: "studio gym gewichte hanteln kurzhantel geraete gesundheit check ergometer", to: "prof-studio", where: "Mein Studio" },
  { label: "Daten: Export, Sicherung, Löschen", kw: "daten export sicherung backup loeschen datenschutz privat speichern", to: "prof-data", where: "Daten & Datenschutz" },
  { label: "Geräte abgleichen, aufs Handy holen", kw: "sync abgleich handy smartphone onedrive konto anmelden installieren", to: "prof-mobile", where: "Smartphone & Verbindungen" },
  { label: "Erinnerungen: Uhrzeiten, Intervall, Benachrichtigungen", kw: "erinnerung erinnerungen benachrichtigung benachrichtigungen uhrzeit intervall wecker ics", to: "planen:erinnern", where: "Planen › Erinnern" },
  { label: "Tageslinie: mein Tag auf einen Blick", kw: "tag heute tageslinie tagesplan sitzen sitzzeit zeitleiste", to: "planen:heute", where: "Planen › Heute" },
  { label: "Wochenplaner mit Outlook-Kalender", kw: "kalender outlook woche wochenplan wochenplaner luecke luecken termine", to: "planen:woche", where: "Planen › Woche" },
  { label: "Begleiter, Hinweiston, Teams-Hinweis, Handy", kw: "begleiter hinweiston ton teams handy smartphone vibration autostart wege", to: "planen:wege", where: "Planen › Wege" },
];
const fold = (x: string) => x.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
function SettingsFinder({ onPick }: { onPick: (to: string) => void }) {
  const [q, setQ] = useState("");
  const words = fold(q).split(/\s+/).filter((w) => w.length >= 2);
  const hits = words.length ? SETTING_INDEX.filter((x) => words.every((w) => fold(`${tr(x.label)} ${x.kw} ${tr(x.where)}`).includes(w))).slice(0, 6) : [];
  const pick = (to: string) => { onPick(to); setQ(""); };
  return (
    <form role="search" className="relative" onSubmit={(e) => { e.preventDefault(); if (hits[0]) pick(hits[0].to); }}>
      <label htmlFor="pf-find" className="sr-only">{tr("Einstellung suchen")}</label>
      <Search className="pointer-events-none absolute left-3.5 top-3.5 size-4 text-foreground/60" aria-hidden="true" />
      <Input id="pf-find" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("Einstellung suchen – z. B. Stimme, Design, Erinnerung")}
        type="search" enterKeyHint="search" className="h-11 rounded-xl pl-10" autoComplete="off" aria-controls="pf-find-list" aria-expanded={hits.length > 0} />
      {words.length > 0 && (
        <ul id="pf-find-list" className="mt-2 divide-y divide-line overflow-hidden rounded-xl border border-line bg-glass" aria-live="polite">
          {hits.length ? hits.map((x) => (
            <li key={x.label}><button type="button" onClick={() => pick(x.to)} className="flex min-h-11 w-full items-center justify-between gap-3 px-3.5 py-2 text-left text-sm hover:bg-sunken focus-visible:outline-2 focus-visible:outline-ring">
              <span className="font-medium">{tr(x.label)}</span><span className="shrink-0 text-xs text-foreground/75">{tr(x.where)} ›</span>
            </button></li>
          )) : <li className="px-3.5 py-3 text-sm text-foreground/75">{tr("Nichts gefunden – frag gern „Frag Kineo“.")}</li>}
        </ul>
      )}
    </form>
  );
}

/** Aufklappbarer Profil-Abschnitt: Kopf mit Bereich, Kurzstatus und Pfeil; Inhalt bleibt beim Zuklappen erhalten. */
function ProfSection({ id, title, sub, scope, icon: Icon, status, open, onToggle, children }: {
  id: string; title: string; sub: string; scope: "buero" | "studio" | "both"; icon: LucideIcon; status?: string; open: boolean; onToggle: (id: string) => void; children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-6">
      <h2 id={`${id}-h`} className="m-0">
        <button type="button" aria-expanded={open} aria-controls={`${id}-c`} onClick={() => onToggle(id)}
          className={cn("mv-press group flex w-full items-center gap-3 rounded-2xl border px-3 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring sm:px-4",
            open ? "border-line-strong bg-glass-strong" : "border-line bg-glass hover:border-primary/50")}>
          <span className="mv-tile grid size-10 shrink-0 place-items-center rounded-xl" aria-hidden="true"><Icon className="size-5" /></span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2 text-lg font-semibold tracking-tight">{title}{scope !== "both" && <ScopeChip k={scope} />}</span>
            <span className="block text-sm font-normal text-foreground/70">{sub}</span>
          </span>
          {status && <span className="hidden shrink-0 rounded-full border border-line bg-sunken px-2.5 py-1 text-xs font-medium text-foreground/80 sm:inline">{status}</span>}
          <ChevronDown className={cn("size-5 shrink-0 text-foreground/60 transition-transform", open && "rotate-180")} aria-hidden="true" />
        </button>
      </h2>
      {status && !open && <p className="mt-1 px-4 text-xs text-foreground/65 sm:hidden">{status}</p>}
      <div id={`${id}-c`} hidden={!open} className="mt-3 space-y-5">{children}</div>
    </section>
  );
}

function ScopeChip({ k }: { k: "buero" | "studio" | "both" }) {
  const Icon = k === "studio" ? Dumbbell : k === "buero" ? Briefcase : Shuffle;
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider", `mv-scope-${k}`)}>
      <Icon className="size-3" aria-hidden="true" />{k === "both" ? tr("Büro & Studio") : k === "studio" ? tr("Studio") : tr("Büro")}
    </span>
  );
}

/** Umschalter Büro/Studio – oben in der Seitenleiste (Desktop) bzw. über dem Inhalt (mobil). */
function ModeSwitch({ mode, onChange, vertical }: { mode: Mode; onChange: (m: Mode, from?: { x: number; y: number }) => void; vertical?: boolean }) {
  const opts: { id: Mode; label: string; icon: typeof Zap }[] = [{ id: "buero", label: "Büro", icon: Briefcase }, { id: "studio", label: "Studio", icon: Dumbbell }];
  return (
    <div role="radiogroup" aria-label={tr("Modus")} data-tour="mode" className={cn("relative grid rounded-2xl border border-line bg-sunken", vertical ? "w-[76px] grid-rows-2 gap-1 p-1" : "grid-cols-2 gap-0.5 p-0.5")}>
      {opts.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={mode === o.id} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); onChange(o.id, { x: r.left + r.width / 2, y: r.top + r.height / 2 }); }}
          className={cn("mv-press flex items-center justify-center gap-1.5 rounded-xl font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ring",
            vertical ? "flex-col py-2 text-[11px]" : "h-11 whitespace-nowrap px-3 text-sm min-[400px]:px-4",
            mode === o.id ? (o.id === "studio" ? "mv-mode-studio" : "mv-mode-buero") : "text-foreground/70 hover:text-foreground")}>
          <o.icon className="size-4" aria-hidden="true" />{tr(o.label)}
        </button>
      ))}
    </div>
  );
}

export function HomePage() {
  const auszeit = useAuszeit();
  const [auszeitOpen, setAuszeitOpen] = useState(false);
  const [goalEdit, setGoalEdit] = useState(false);
  const [store, setStore] = useStore();
  const phone = useNarrow(640);
  const devKind = useMemo(detectDevice, []);
  const sync = useOneDriveSync(store, setStore);
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem("movelet:lang") === "en" ? "en" : "de"));
  setLang(lang);
  /* Englische Texte kommen per dynamic import – kommt die Tabelle an, neu rendern */
  const [, setUiEnTick] = useState(0);
  useEffect(() => { onUiEnLoaded(() => setUiEnTick((k) => k + 1)); }, []);
  useEffect(() => { document.documentElement.lang = lang; localStorage.setItem("movelet:lang", lang); }, [lang]);
  const [theme, setTheme] = useThemePref();
  const [look, setLook] = useAppearance();
  const [libRegion, setLibRegion] = useState<Region | "alle">("alle");
  const [fsCh, setFsCh] = useChapter("fs", FS_CHAPTERS, "woche");
  const [bpCh, setBpCh] = useChapter("bp", BP_CHAPTERS, "heute");
  /* Monatsrückblick (Story): geöffnet über Fortschritt, Befehlspalette, Frag Kineo oder den Hinweis am Monatsanfang */
  const [monthStory, setMonthStory] = useState<[number, number] | "auto" | null>(null);
  /* Welle 10: Programm im Detail, Programm-Filter nach Alltagssituation, Wissensbox */
  const [progSheet, setProgSheet] = useState<string | null>(null);
  const [progCtx, setProgCtx] = useState<Ctx | "alle">("alle");
  const [kbOpen, setKbOpen] = useState(false);
  /* Welle 11: Wissensbox direkt im Quiz öffnen, Befinden (10 Sekunden), Programm-Abschluss als Story */
  const [kbTab, setKbTab] = useState<"sammlung" | "quiz">("sammlung");
  const openKb = (tab: "sammlung" | "quiz" = "sammlung") => { setKbTab(tab); setKbOpen(true); };
  const checkins = useCheckins();
  const [ciOpen, setCiOpen] = useState<{ context: CheckinContext; progId?: string; then?: ProgramRun } | null>(null);
  /** Welle 14: „Plane meinen Tag“ */
  const [dayPlanOpen, setDayPlanOpen] = useState<false | "heute" | "morgen">(false);
  const [progStory, setProgStory] = useState<ProgramRun | null>(null);
  const [pendingStory, setPendingStory] = useState<ProgramRun | null>(null);
  const [monthSeenV, setMonthSeenV] = useState(0);
  useEffect(() => {
    const h = (e: Event) => { const d = (e as CustomEvent<[number, number] | null>).detail; setMonthStory(Array.isArray(d) ? d : "auto"); };
    /* gleicher Name wie MONTH_EVENT in lib/month-recap */
    window.addEventListener("kineo:monatsrueckblick", h);
    return () => window.removeEventListener("kineo:monatsrueckblick", h);
  }, []);
  const teaser = useMemo(() => { void monthSeenV; return teaserMonth(store.history, store.gym?.sessions ?? []); }, [store.history, store.gym?.sessions, monthSeenV]);
  const [libSel, setLibSel] = useState("");
  /** Zähler: erneutes Öffnen derselben Übung (Befehlspalette, Assistent) öffnet die Details wieder. */
  const [libNonce, setLibNonce] = useState(0);
  const [tuneOpen, setTuneOpen] = useState(false);
  /* „Heute“ unter der Hauptkarte: Schnellstart, Eigene Pause, Programme als aufklappbare Karten – immer nur eine offen, gemerkt */
  const [heuteOpen, setHeuteOpenState] = useState<HeuteCard | null>(() => {
    try {
      const v = localStorage.getItem("kineo:heuteOpen");
      if (v === "none") return null;
      if (v === "qs" || v === "own" || v === "pr" || v === "ts") return v;
      return localStorage.getItem("kineo:bueroBuild") === "1" ? "own" : "qs";
    } catch { return "qs"; }
  });
  const toggleHeute = (c: HeuteCard) => setHeuteOpenState((v) => { const n = v === c ? null : c; try { localStorage.setItem("kineo:heuteOpen", n ?? "none"); } catch { /* voll */ } return n; });
  const buildOpen = heuteOpen === "own", progOpen = heuteOpen === "pr", qsOpen = heuteOpen === "qs";
  /* Profil: aufklappbare Abschnitte (gemerkt). „Über dich“ ist anfangs offen, solange Angaben fehlen. */
  const [profOpen, setProfOpenState] = useState<string[]>(() => {
    try { const v = JSON.parse(localStorage.getItem("kineo:profOpen") ?? "null"); if (Array.isArray(v)) return v as string[]; } catch { /* leer */ }
    return [];
  });
  const setProfOpen = (f: (o: string[]) => string[]) => setProfOpenState((o) => { const n = f(o); try { localStorage.setItem("kineo:profOpen", JSON.stringify(n)); } catch { /* voll */ } return n; });
  const toggleProf = (id: string) => setProfOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));
  const setProfOpenAll = (all: boolean) => setProfOpen(() => (all ? PROF_SECTIONS.map(([id]) => id) : []));
  const openProf = (id: string) => { setProfOpen((o) => (o.includes(id) ? o : [...o, id])); window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); };
  const [coachTick, setCoachTick] = useState(0);
  useEffect(() => {
    // Aus anderen Bereichen direkt zu einem Profil-Abschnitt springen (z. B. „Coach-Stimme“ in Mein Studio)
    const h = (e: Event) => { const id = (e as CustomEvent<string>).detail; go("profil"); if (id) window.setTimeout(() => openProf(id), 120); };
    window.addEventListener("kineo:profil", h); return () => window.removeEventListener("kineo:profil", h);
  });
  const importRef = useRef<HTMLInputElement>(null);
  const [envPref, setEnvPref] = useState<"studio" | "buero" | "futur">(() => { const v = localStorage.getItem("movelet:env"); return v === "buero" || v === "futur" ? v : "studio"; });
  const changeEnv = (v: "studio" | "buero" | "futur") => { localStorage.setItem("movelet:env", v); setEnvPref(v); window.dispatchEvent(new Event("kineo-env")); };
  useEffect(() => {
    document.documentElement.classList.toggle("mv-reduce", store.a11y.reduceMotion);
    document.documentElement.style.fontSize = store.a11y.largeText ? "112.5%" : "";
  }, [store.a11y.reduceMotion, store.a11y.largeText]);
  const [tourId, setTourId] = useState<TourId | null>(null);
  const setTourOpen = (v: boolean) => setTourId(v ? "app" : null);
  const startSectionTour = () => setTourId(tourForTab(tab));
  useEffect(() => {
    /* Im Datensparmodus nichts vorab laden – Studio und 3D kommen dann erst, wenn man sie öffnet */
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) { const id = w.requestIdleCallback(preloadHeavy, { timeout: 4000 }); return () => w.cancelIdleCallback?.(id); }
    const id = window.setTimeout(preloadHeavy, 2500); return () => window.clearTimeout(id);
  }, []);
  const [keysOpen, setKeysOpen] = useState(false);
  const me = useMyProfile();
  const [myOwnName] = useLocalName();
  const lic = useLicence();
  const [whatsNew, setWhatsNew] = useState(false);
  const [splash, setSplash] = useState(shouldShowSplash);
  const [storyOpen, setStoryOpen] = useState(false);
  const [storySending, setStorySending] = useState(false);
  const [prefs, setPrefs] = useState<Record<string, string | null>>(() => Object.fromEntries(["movelet:voice", "movelet:sound", "movelet:countdown", "movelet:haptics"].map((k) => [k, localStorage.getItem(k)])));
  useAppShortcut("mod+/", () => setKeysOpen((v) => !v), { description: tr("Tastenkürzel anzeigen") });
  const setPref = (k: string, v: string) => { localStorage.setItem(k, v); setPrefs((p) => ({ ...p, [k]: v })); };
  const [draft, setDraft] = useState<string[]>([]);
  const [paletteOpen, setPaletteOpen] = useState(false);
  useAppShortcut("mod+k", () => setPaletteOpen((v) => !v), { description: tr("Befehlspalette"), enableOnFormTags: true });
  /* „Frag Kineo“ – lokaler Assistent, erst beim ersten Öffnen geladen */
  const [assistOpen, setAssistOpenState] = useState(false);
  const [assistSeen, setAssistSeen] = useState(false);
  /* Geteilter Inhalt (Web Share Target): einmal als Frage an „Frag Kineo“ */
  const [assistSeed, setAssistSeed] = useState<string | undefined>(undefined);
  const shareDone = useRef(false);
  useEffect(() => {
    if (shareDone.current || !store.onboarded) return;
    shareDone.current = true;
    const shared = readShared();
    if (!shared) return;
    clearShared();
    setAssistSeed(sharedQuestion(shared));
    setAssistSeen(true);
    setAssistOpenState(true);
  }, [store.onboarded]);
  const setAssistOpen = (v: boolean) => { if (v) setAssistSeen(true); setAssistOpenState(v); };
  useAppShortcut("alt+j", () => { setAssistSeen(true); setAssistOpenState((v) => !v); }, { description: tr("Frag Kineo öffnen"), enableOnFormTags: true });
  const tilt = (e: React.MouseEvent<HTMLElement>) => {
    if (prefersReduced()) return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 10}deg`);
    e.currentTarget.style.setProperty("--rx", `${-((e.clientY - r.top) / r.height - 0.5) * 10}deg`);
  };
  const untilt = (e: React.MouseEvent<HTMLElement>) => { e.currentTarget.style.setProperty("--rx", "0deg"); e.currentTarget.style.setProperty("--ry", "0deg"); };
  const [calOn, setCalOnState] = useState(() => localStorage.getItem("movelet:calendar") === "1");
  const setCalOn = (v: boolean) => {
    if (v) {
      // Web-Ausgabe: Kalender braucht die Stufe „kalender". Fehlt sie, einmal zustimmen lassen –
      // nach der Rückkehr schaltet das Ereignis „kineo-calendar" den Kalender ein.
      if (IS_WEB && !webGrantedTiers().includes("kalender")) {
        localStorage.setItem("kineo:calendarAfterLogin", "1");
        void requestTier("kalender").catch(() => toast.error(tr("Anmeldung nicht abgeschlossen. Bitte erneut versuchen.")));
        return;
      }
    }
    localStorage.setItem("movelet:calendar", v ? "1" : "0"); setCalOnState(v);
  };
  // Rückkehr von der Kalender-Zustimmung: Zustand aus dem Speicher nachziehen.
  useEffect(() => {
    const apply = () => setCalOnState(localStorage.getItem("movelet:calendar") === "1");
    window.addEventListener("kineo-calendar", apply);
    return () => window.removeEventListener("kineo-calendar", apply);
  }, []);
  const [connectOpen, setConnectOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [minuteTick, setMinuteTick] = useState(() => Date.now());
  useEffect(() => { const i = setInterval(() => setMinuteTick(Date.now()), 60_000); return () => clearInterval(i); }, []);
  const todayNoon = useMemo(() => { const d = new Date(minuteTick); d.setHours(12, 0, 0, 0); return d; }, [minuteTick]);
  const calToday = useBusyDay(calOn, todayNoon);
  const [ownVersion, setOwnVersion] = useState(0);
  const activeProg = store.activeProgram ? PROGRAMS.find((x) => x.id === store.activeProgram!.id) ?? null : null;
  /** Programm starten (ersetzt ein laufendes) – aus Karte, Detailblatt oder Assistent */
  const startProgram = (id: string) => {
    const pg = PROGRAMS.find((x) => x.id === id);
    if (!pg) return;
    setStore((s) => ({ ...s, activeProgram: { id: pg.id, start: new Date().toISOString(), sessions: [] } }));
    setProgSheet(null);
    toast.success(tr("Programm „{name}“ gestartet", { name: tr(pg.title) }), { description: tr("Die erste Einheit wartet oben auf der Startseite.") });
    /* Ausgangspunkt fürs Vorher/Nachher – nur, wenn es aus den letzten Tagen keinen Eintrag gibt */
    const recent = checkins.some((c) => Date.now() - Date.parse(c.at) < 6 * 864e5);
    if (!recent) window.setTimeout(() => setCiOpen({ context: "start", progId: pg.id }), 450);
  };
  const todaySlots = useMemo(() => {
    if (!calOn || !store.workdays.includes(todayNoon.getDay())) return [];
    void ownVersion;
    const at = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); const d = new Date(todayNoon); d.setHours(h, m, 0, 0); return d.getTime(); };
    const lunchB = store.lunch.on ? { start: at(store.lunch.from), end: at(store.lunch.to) } : null;
    const busy = lunchB ? [...calToday.busy, lunchB] : calToday.busy;
    const auto = notAfterLunch(suggestBreaks(busy, todayNoon, { from: store.reminders.from, to: store.reminders.to, max: store.reminders.max, now: minuteTick - 4 * 60_000, len: readLen() }), lunchB);
    return effectiveSlots(auto, readOwn()[dayKey(todayNoon)] ?? [], readMode()).filter((sl) => sl.end > minuteTick - 4 * 60_000);
  }, [calOn, calToday.busy, todayNoon, store.reminders.from, store.reminders.to, store.reminders.max, store.workdays, store.lunch, minuteTick, ownVersion]);
  /* Bereichswechsel: Navigation reagiert sofort (navTab), der Inhalt folgt als Übergang (tab).
     Schon besuchte Bereiche bleiben erhalten und werden nur versteckt – kein Neuaufbau beim Zurückwechseln. */
  const [mode, setModeState] = useState<Mode>(() => { try { return localStorage.getItem(MODE_KEY) === "studio" ? "studio" : "buero"; } catch { return "buero"; } });
  const [trainSub, setTrainSubState] = useState<TrainSub>(readTrainSub);
  const startTab: Tab = mode === "studio" ? "training" : "heute";
  const [tab, setTabState] = useState<Tab>(startTab);
  const [navTab, setNavTab] = useState<NavId>(mode === "studio" ? `tr-${trainSub}` : "heute");
  /* Welle 12: Rückmeldungen wissen, wo man gerade ist */
  useEffect(() => {
    const lbl = [...NAV_BUERO, ...NAV_STUDIO].find((n) => n.id === navTab)?.label ?? (navTab === "profil" ? "Profil" : navTab);
    setFeedbackContext({ screen: `${mode === "studio" ? "Studio" : "Büro"} › ${lbl}` }, true);
  }, [navTab, mode]);
  const [seen, setSeen] = useState<Tab[]>([startTab]);
  const curTab = useRef<string>(String(navTab));
  const setMode = useCallback((m: Mode) => { setModeState(m); try { localStorage.setItem(MODE_KEY, m); } catch { /* voll */ } }, []);
  /** Zentrale Navigation: wählt Bereich und passenden Modus. Profil ist gemeinsam und behält den Modus. */
  const go = useCallback((id: NavId) => {
    const isTr = id.startsWith("tr-") || id === "training";
    const sub0 = id.startsWith("tr-") ? (id.slice(3) as TrainSub) : null;
    const sub: TrainSub | null = sub0 === "planen" ? "coach" : sub0; // „Planen“ ist jetzt Teil von „Plan“
    const x: Tab = isTr ? "training" : (id as Tab);
    const key = sub ? `tr-${sub}` : x;
    if (curTab.current !== key) { curTab.current = key; window.scrollTo({ top: 0 }); }
    if (isTr) setMode("studio"); else if (x !== "profil") setMode("buero");
    if (sub) { setTrainSubState(sub); try { localStorage.setItem(SUB_KEY, sub); } catch { /* voll */ } }
    setNavTab(isTr ? (`tr-${sub ?? readTrainSub()}` as NavId) : x);
    startTransition(() => { setTabState(x); setSeen((s) => (s.includes(x) ? s : [...s, x])); });
  }, [setMode]);
  const setTab = go;
  const showTab = useCallback((x: Tab) => go(x), [go]);
  const switchMode = (m: Mode, from?: { x: number; y: number }) => { if (m === mode) return; viewTransition(() => { if (tab === "profil") { setMode(m); return; } go(m === "studio" ? `tr-${trainSub}` : "heute"); }, from); };
  const navItems = mode === "studio" ? NAV_STUDIO : NAV_BUERO;
  const splashEnd = useRef(0);
  const [pendingQuick, setPendingQuick] = useState<Mode | null>(null);
  const endSplash = useCallback((s?: Mode, quick?: boolean) => { splashEnd.current = Date.now(); setSplash(false); if (s) go(s === "studio" ? "tr-start" : "heute"); if (s && quick) setPendingQuick(s); }, [go]);
  // Am Smartphone (falls eingestellt): ohne Begrüßung direkt zum Studio-Start
  const phoneJump = useRef(false);
  useEffect(() => { if (!phoneJump.current && phoneDirect()) { phoneJump.current = true; go("tr-start"); } }, [go]);
  /* Start über Launcher-Verknüpfung (?tab=fortschritt) – einmal beim Öffnen, nach der Begrüßung */
  const launchDone = useRef(false);
  useEffect(() => {
    if (launchDone.current || !store.onboarded) return;
    launchDone.current = true;
    const t = readLaunchTab();
    if (!t) return;
    clearLaunchTab();
    go(t);
  }, [store.onboarded, go]);
  /* „Was ist neu?" nach einem Update – einmal je Fassung, nicht beim ersten Start */
  const whatsNewShown = useRef(false);
  useEffect(() => {
    if (whatsNewShown.current || !store.onboarded) return;
    whatsNewShown.current = true;
    if (whatsNewAutoDue()) setWhatsNew(true);
  }, [store.onboarded]);
  /* Geschlecht aus „Über dich“ merken – bestimmt (auf „Wie im Profil“) die Person auf dem Begrüßungsbildschirm */
  useEffect(() => { rememberProfileSex(store.gym?.profile?.sex); }, [store.gym?.profile?.sex]);
  /* Sichtbare Welten: Studio hat ein eigenes dunkles Design, Büro nutzt deinen Stil, das Profil zeigt beide Farben */
  const shared = tab === "profil";
  const studioLook = mode === "studio" && !shared;
  useEffect(() => {
    const el = document.documentElement;
    el.classList.toggle("mv-studio", studioLook);
    el.classList.toggle("mv-buero", mode === "buero" && !shared);
    el.classList.toggle("mv-shared", shared);
    const dark = studioLook || bueroForcesDark(look.bMotto) || theme === "dunkel" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    el.classList.toggle("dark", dark); el.classList.toggle("light", !dark);
  }, [studioLook, shared, mode, theme, look.bMotto]);
  const [wipe, setWipe] = useState<{ k: number; m: Mode } | null>(null);
  const prevMode = useRef(mode);
  useEffect(() => {
    if (prevMode.current === mode) return;
    prevMode.current = mode;
    // Wechselklang (nicht direkt nach dem Begrüßungsbildschirm – der hat seinen eigenen)
    if (Date.now() - splashEnd.current > 1500) playSwitch(mode);
    if (prefersReduced()) return;
    setWipe((w) => ({ k: (w?.k ?? 0) + 1, m: mode }));
    const id = window.setTimeout(() => setWipe(null), 950);
    return () => window.clearTimeout(id);
  }, [mode]);
  const splashStats = useMemo(() => {
    const todayStr = new Date().toDateString();
    const n = store.history.filter((h) => h.completed && new Date(h.at).toDateString() === todayStr).length;
    const gs = store.gym?.sessions ?? [];
    const last = gs.length ? Math.floor((Date.now() - new Date(gs[gs.length - 1].at).getTime()) / 864e5) : null;
    return {
      buero: n ? tn(n, "Heute schon {n} Pause", "Heute schon {n} Pausen", { n }) : tr("Heute noch keine Pause"),
      studio: last == null ? tr("Bereit für dein erstes Workout") : last === 0 ? tr("Heute schon trainiert") : last === 1 ? tr("Letztes Workout gestern") : tr("Letztes Workout vor {d} Tagen", { d: last }),
    };
  }, [store.history, store.gym?.sessions]);
  const yearDays = useMemo(() => buildYearDays(store.history, store.gym?.sessions ?? []), [store.history, store.gym?.sessions]);
  /* Begrüßung mit Tagesbezug: Wochentag, Stand gegenüber dem Tagesziel, passende Frage */
  const splashDay = useMemo(() => {
    const d = new Date(); const todayStr = d.toDateString();
    const wd = new Intl.DateTimeFormat(getLang() === "en" ? "en-GB" : "de-DE", { weekday: "long" }).format(d);
    const n = store.history.filter((h) => h.completed && new Date(h.at).toDateString() === todayStr).length;
    const gymToday = (store.gym?.sessions ?? []).some((g) => new Date(g.at).toDateString() === todayStr);
    const work = (store.workdays?.length ? store.workdays : [1, 2, 3, 4, 5]).includes(d.getDay());
    const goal = Math.max(1, Math.ceil(store.weeklyGoal / Math.max(1, store.workdays?.length || 5)));
    const late = d.getHours() >= 17;
    if (!work) return gymToday ? tr("{wd}: Training erledigt – genieß den Tag.", { wd }) : tr("{wd} – frei. Lust auf eine Runde im Studio?", { wd });
    if (n >= goal) return gymToday ? tr("{wd}: Tagesziel und Training geschafft – stark!", { wd }) : tr("{wd}: Tagesziel geschafft ({n} von {g}). Noch ein Workout?", { wd, n, g: goal });
    if (n === 0) return late ? tr("{wd}: noch keine Pause – eine kurze vor Feierabend?", { wd }) : tr("{wd}: {g} kurze Pausen sind heute dein Ziel. Fangen wir an?", { wd, g: goal });
    return late ? tr("{wd}: {n} von {g} Pausen – eine kurze vor Feierabend?", { wd, n, g: goal }) : tr("{wd}: {n} von {g} Pausen – noch eine?", { wd, n, g: goal });
  }, [store.history, store.gym?.sessions, store.workdays, store.weeklyGoal]);
  /* Beim ersten Besuch eines Bereichs dessen Tour einmalig ANBIETEN (kleiner Hinweis unten) statt sie ungefragt zu starten –
     wer sich umsehen will, wird nicht unterbrochen. Angeboten ist angeboten: nach dem Hinweis gilt der Bereich als gesehen. */
  const [tourOffer, setTourOffer] = useState<TourId | null>(null);
  useEffect(() => {
    setTourOffer(null);
    if (!store.onboarded || tab === "heute" || localStorage.getItem("movelet:tour") !== "1" || localStorage.getItem(`movelet:tour:${tab}`) === "1") return;
    const id = window.setTimeout(() => { setTourOffer(tab); try { localStorage.setItem(`movelet:tour:${tab}`, "1"); } catch { /* voll */ } }, 1400);
    return () => window.clearTimeout(id);
  }, [tab, store.onboarded]);
  useEffect(() => { if (!tourOffer) return; const id = window.setTimeout(() => setTourOffer(null), 14_000); return () => window.clearTimeout(id); }, [tourOffer]);
  /* Erster Start: Die große Tour wird nur noch ANGEBOTEN (kein ungefragtes Overlay). Angeboten = erledigt. */
  useEffect(() => {
    if (splash || !store.onboarded || localStorage.getItem("movelet:tour") === "1") return;
    const id = window.setTimeout(() => { setTourOffer("app"); try { localStorage.setItem("movelet:tour", "1"); } catch { /* voll */ } }, 1200);
    return () => window.clearTimeout(id);
  }, [store.onboarded, splash]);
  const [view, setViewRaw] = useState<View>({ kind: "home" });
  /* Facelift: Eine Pause öffnet sich als Kreis genau aus dem angetippten Knopf (Ursache → Wirkung).
     Bei „Bewegung reduzieren“ oder ohne Browser-Unterstützung wechselt die Ansicht sofort. */
  const setView = useCallback((v: View) => {
    if (v.kind === "player") { viewTransition(() => setViewRaw(v), tapPoint(), "start"); return; }
    setViewRaw(v);
  }, []);
  /** Kurze Feier nach einer vollständig erledigten Pause (vor dem Feedback). */
  const [pauseCheer, setPauseCheer] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const [ind, setInd] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const place = () => {
      const el = navRef.current?.querySelector<HTMLElement>('[aria-current="page"] .mv-nav-icon');
      const nav = navRef.current;
      if (!el || !nav) { setInd(null); return; }
      const a = el.getBoundingClientRect(), b = nav.getBoundingClientRect();
      setInd({ x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [navTab, view.kind, store.onboarded, mode]);
  const [minutes, setMinutes] = useState(3);
  const [focus, setFocus] = useState<Region>("ganzkoerper");
  const [posMode, setPosMode] = useState<PosMode>(store.profile.posMode);
  const lastAt = store.history[store.history.length - 1]?.at;
  const returning = !!lastAt && Date.now() - new Date(lastAt).getTime() > 14 * 864e5;
  const intensity = store.adapt.intensity;
  const setIntensity = (v: 1 | 2 | 3) => setStore((s) => ({ ...s, adapt: { ...s.adapt, intensity: v } }));
  const regionCap = useMemo(() => {
    const out: Partial<Record<Region, 1 | 2 | 3>> = {};
    for (const [r, until] of Object.entries(store.adapt.regionLowUntil)) if (until && new Date(until).getTime() > Date.now()) out[r as Region] = 1;
    return out;
  }, [store.adapt.regionLowUntil]);
  const [energy, setEnergy] = useState<GenInput["energy"]>("normal");
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e6));
  const [swaps, setSwaps] = useState<Record<number, Item>>({});
  const [preview, setPreview] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);
  /* Web-Ausgabe: Schutz der Daten im Browser und letzte Sicherung (Profil › Daten & Datenschutz) */
  const [backupAt, setBackupAt] = useState(() => lastBackup());
  const [persisted, setPersisted] = useState<boolean | null>(null);
  useEffect(() => { if (IS_WEB) void storageProtected().then(setPersisted); }, []);
  const [stopToday, setStopToday] = useState<string | null>(null);
  const [notifState, setNotifState] = useState<string>(() => (typeof Notification === "undefined" ? "unsupported" : Notification.permission));

  const weekRegions = useMemo(() => [...new Set(store.history.filter((h) => h.completed && Date.now() - new Date(h.at).getTime() < 7 * 864e5)
    .flatMap((h) => h.ids.flatMap((id) => byId(id)?.regions ?? [])))], [store.history]);
  const recent = useMemo(() => store.history.filter((h) => Date.now() - new Date(h.at).getTime() < 3 * 864e5).flatMap((h) => h.ids), [store.history]);
  const input: GenInput = useMemo(() => ({
    minutes, focus, posMode, intensity, energy, equipment: store.profile.equipment, chairStable: store.profile.chairStable,
    exclusions: store.profile.exclusions, blocked: store.blocked, experience: store.profile.experience, floorOk: store.profile.floorOk, recent, seed, regionCap,
    weekRegions: focus === "ganzkoerper" ? weekRegions : undefined,
  }), [minutes, focus, posMode, intensity, energy, store.profile, store.blocked, recent, seed, regionCap, weekRegions]);
  const base = useMemo(() => generate(input), [input]);
  useEffect(() => { setSwaps({}); setPreview(0); }, [base]);
  const routine: Routine = useMemo(() => {
    const items = base.items.map((it, k) => swaps[k] ?? it);
    return { ...base, items, totalSecs: items.reduce((a, b) => a + b.total, 0) };
  }, [base, swaps]);

  const today = new Date().toDateString();
  const blockedToday = stopToday === today;

  /* ───────── Alltagsintegration: Pausen-Begleiter, Hinweiston, Teams-Hinweis, Direktstart-Link ───────── */
  const [nudgeCfg, setNudgeCfgState] = useState<NudgeCfg>(readNudge);
  const setNudgeCfg = (p: Partial<NudgeCfg>) => setNudgeCfgState((c) => { const n = { ...c, ...p }; writeNudge(n); return n; });
  /** Seit wann eine Pause fällig ist (Erinnerung ausgelöst, noch nicht erledigt) */
  const [dueAt, setDueAt] = useState<number | null>(null);
  const [snoozeAt, setSnoozeAt] = useState(snoozedUntil);
  const earlyFocus: Region = (() => {
    const gb = afterGymBreak(store.gym?.sessions ?? []);
    return gb && FOCI.includes(gb.region as Region) ? (gb.region as Region)
      : (["nacken", "schultern", "ruecken", "huefte", "beine"] as Region[]).find((g) => !weekRegions.includes(g)) ?? "ganzkoerper";
  })();
  /** Pause sofort starten – aus Begleiter, Teams-/Outlook-Link oder Hinweis. Diskret = nur unauffällige Übungen im Sitzen. */
  const startNow = (min = 3, o?: { focus?: Region; discreet?: boolean; seed?: number }) => {
    setDueAt(null); setSplash(false);
    const f = o?.focus && FOCI.includes(o.focus) ? o.focus : earlyFocus;
    /* Aus der Einladung: genau die angekündigte Abfolge (gleicher Startwert) */
    if (o?.seed && !o.discreet) { setView({ kind: "player", custom: generate({ ...input, minutes: min, focus: f, seed: o.seed }) }); return; }
    if (o?.discreet) { setView({ kind: "player", custom: generate({ ...input, minutes: min, focus: f, posMode: "sitzen", discreet: true, seed: Math.floor(Math.random() * 1e6) }) }); return; }
    setMinutes(min); setFocus(f); setEnergy("normal"); setView({ kind: "player" });
  };
  const startNowRef = useRef(startNow); startNowRef.current = startNow;
  /* Schnellstart von der Begrüßung: Büro → Pause läuft sofort; Studio → heutiges Workout (Player „Bereit“) */
  useEffect(() => {
    if (!pendingQuick) return;
    setPendingQuick(null);
    if (pendingQuick === "buero") startNowRef.current(3);
    else requestStudio({ kind: "today" });
  }, [pendingQuick]);
  /* Direktstart über Link (?pause=3&fokus=nacken&diskret=1) – z. B. aus dem Outlook-Termin oder dem Teams-Hinweis */
  useEffect(() => {
    if (!store.onboarded) return;
    const p = readStartParams(); if (!p) return;
    clearStartParams();
    startNowRef.current(p.min, { focus: p.focus as Region | undefined, discreet: p.discreet, seed: p.seed });
  }, [store.onboarded]);
  const snoozeFor = (min: number) => {
    const until = Date.now() + min * 60_000; writeSnooze(until); setSnoozeAt(until); setDueAt(null);
    toast(tr("Alles klar – ich melde mich in {n} Minuten wieder.", { n: min }));
  };
  /* Sitzzeit und nächster Termin für den Begleiter (eigene, frühe Berechnung – vor den Bildschirm-Weichen) */
  const cAt = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); const d = new Date(minuteTick); d.setHours(h, m, 0, 0); return d.getTime(); };
  const cDone = store.history.filter((h) => h.completed && new Date(h.at).toDateString() === new Date(minuteTick).toDateString()).map((h) => new Date(h.at).getTime());
  const cStart = cAt(store.reminders.from), cEnd = cAt(store.reminders.to);
  const cInWork = store.workdays.includes(new Date(minuteTick).getDay()) && minuteTick >= cStart && minuteTick <= cEnd;
  const cLast = Math.max(cStart, ...cDone);
  const cSit = Math.max(0, Math.round((minuteTick - cLast) / 60_000));
  const cMeeting = calOn ? calToday.busy.find((b) => b.start <= minuteTick && minuteTick < b.end) : undefined;
  const cNext = (() => {
    if (calOn && store.reminders.calendar) return todaySlots.find((sl) => sl.start > minuteTick)?.start ?? null;
    if (store.reminders.on && store.reminders.mode === "zeiten") { const n = store.reminders.times.map(cAt).find((x) => x > minuteTick); return n ?? null; }
    if (store.reminders.on) return cLast + store.reminders.interval * 60_000;
    return cLast + 60 * 60_000;
  })();
  const cSnoozed = minuteTick < snoozeAt;
  const cDue = !cSnoozed && !cMeeting && cInWork && !(stopToday === new Date().toDateString()) && (!!dueAt || cSit >= 60);

  /* Erinnerungen im Hintergrund: den Service Worker registrieren und die nächste Pause dort
     planen. So kommt der Hinweis auch, wenn der Tab im Hintergrund oder minimiert ist –
     ohne Server und ohne dass Daten das Gerät verlassen. Bei geschlossenem Browser bleibt
     der Kalender-Termin der zuverlässige Weg (die App sagt das offen). */
  const [remChannel, setRemChannel] = useState<ReminderChannel>("nur-seite");
  useEffect(() => {
    const a = detectAbility();
    setRemChannel(bestChannel(a));
    if (a.serviceWorker) void ensureWorker();
    // Nach dem Start die Übungsbilder still in den Offline-Cache legen (nicht im Datensparmodus).
    if (IS_WEB) void cacheMediaForOffline();
  }, []);
  /* Neue Fassung: der Service Worker hat übernommen und wartet – freundlich anbieten neu zu laden */
  useEffect(() => {
    if (!IS_WEB) return;
    return watchForUpdate(() => {
      toast(tr("Neue Fassung ist bereit"), {
        description: tr("Neu laden, um sie zu verwenden – deine Daten bleiben erhalten."),
        action: { label: tr("Neu laden"), onClick: () => applyUpdate() },
        duration: 60000,
      });
    });
  }, []);
  useEffect(() => {
    if (remChannel !== "benachrichtigung" || !store.reminders.on || !cNext || auszeit.active) return;
    const at = cNext;
    if (at <= Date.now() || at - Date.now() > 6 * 3600_000) return;
    void scheduleReminder("naechste-pause", at, BRAND, tr("Zeit für deine Bewegungspause."), APP_URL);
    return () => { void cancelReminder("naechste-pause"); };
  }, [remChannel, store.reminders.on, cNext, auszeit.active]);
  const cHm = (ms: number) => new Date(ms).toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" });
  const companionState = {
    due: cDue,
    busy: view.kind === "player",
    title: view.kind === "player" ? tr("Pause läuft") : !cInWork ? tr("Feierabend") : cDue ? tr("Zeit für 3 Min Bewegung") : cMeeting ? tr("Im Termin bis {t}", { t: cHm(cMeeting.end) }) : cSnoozed ? tr("Pause um {t}", { t: cHm(snoozeAt) }) : cNext ? tr("Nächste Pause {t}", { t: cHm(cNext) }) : tr("Heute alles geschafft"),
    sub: cInWork ? tr("{n} Min ohne Bewegung", { n: cSit }) : tr("Kineo hält sich zurück"),
    progress: cInWork ? cSit / 60 : 0,
  };
  /* Tageslinie (Planen › Heute): Arbeitsfenster, Mittag, Termine, erledigte und geplante Pausen */
  const dayLine = (() => {
    const day = new Date(minuteTick);
    const workday = store.workdays.includes(day.getDay());
    const lunch = store.lunch.on ? { start: cAt(store.lunch.from), end: cAt(store.lunch.to) } : null;
    const busy = calOn ? calToday.busy.filter((b) => b.end > cStart && b.start < cEnd).map((b) => ({ start: Math.max(b.start, cStart), end: Math.min(b.end, cEnd) })) : [];
    const done = store.history.filter((h) => h.completed && new Date(h.at).toDateString() === day.toDateString())
      .map((h) => ({ at: new Date(h.at).getTime(), minutes: h.minutes })).sort((a, b) => a.at - b.at);
    const planned: DayPlanItem[] = [];
    if (workday && !auszeit.active) {
      if (calOn && store.reminders.calendar) todaySlots.forEach((sl) => planned.push({ at: sl.start, kind: "slot", len: Math.round((sl.end - sl.start) / 60_000) }));
      else if (store.reminders.on && store.reminders.mode === "zeiten") store.reminders.times.map(cAt).filter((x) => x >= cStart && x <= cEnd).forEach((at) => planned.push({ at, kind: "zeit" }));
      else if (store.reminders.on) {
        const step = Math.max(15, store.reminders.interval) * 60_000;
        for (let at = cLast + step, n = done.length; at <= cEnd && n < store.reminders.max; at += step, n++) planned.push({ at, kind: "takt" });
      }
    }
    return { start: cStart, end: cEnd, lunch, busy, done, planned, workday };
  })();
  const companion = usePauseCompanion(companionState, () => startNowRef.current(3, { discreet: !!cMeeting }), snoozeFor);
  const openCompanion = async () => {
    void unlockSound();
    const ok = await companion.open();
    if (!ok) toast.error(tr("Dein Browser erlaubt hier kein schwebendes Fenster. Am besten klappt es in Edge oder Chrome am Computer."));
    else toast.success(tr("Begleiter angeheftet. Zieh ihn in eine Bildschirmecke – er bleibt über allen Programmen."));
  };
  const teamsPing = async (text: string, test = false) => {
    // Web-Ausgabe: kein Teams-Versand (bräuchte Chat.ReadWrite). Der Kalender-Termin
    // übernimmt die Erinnerung – das wird hier auch so gesagt, statt still zu scheitern.
    if (IS_WEB) {
      if (test) toast.info(tr("In der Web-Ausgabe übernimmt der Kalender-Termin die Erinnerung – Teams-Nachrichten brauchen Rechte, die Kineo hier bewusst nicht anfordert."));
      return;
    }
    const to = me.data?.mail; if (!to) { if (test) toast.error(tr("Deine Teams-Adresse ist noch nicht geladen.")); return; }
    try {
      await sendTeamsPing(to, test ? tr("{brand}: So sieht dein Pausen-Hinweis aus", { brand: BRAND }) : tr("{brand}: Zeit für Bewegung", { brand: BRAND }), text, { href: pauseLink({ min: 3, discreet: !!cMeeting }), label: tr("Jetzt 3 Min starten") });
      if (test) toast.success(tr("Test gesendet – schau in Teams nach dem Chat mit „Workflows“."));
    } catch {
      if (test) toast.error(tr("Teams-Hinweis konnte nicht gesendet werden. Evtl. ist der Workflows-Bot in Teams bei euch gesperrt."));
    }
  };
  /** Inhalt eines Outlook-Terminblockers: passender Schwerpunkt je Tageszeit/Kalenderlage, konkrete Übungen, fester Startwert */
  const planBreak = (sl: { start: number; end: number; afterMeetingMin: number }): InvitePlan => {
    const min = Math.max(2, Math.min(10, Math.round((sl.end - sl.start) / 60_000)));
    const d = new Date(sl.start); const hm = d.getHours() + d.getMinutes() / 60;
    const [focus, title, why]: [Region, string, string] =
      sl.afterMeetingMin >= 60 ? ["nacken", tr("Nacken & Schultern lösen"), tr("Du kommst aus {n} Minuten Terminen am Stück – kurz lösen, bevor es weitergeht.", { n: Math.round(sl.afterMeetingMin) })]
        : hm < 10.5 ? ["ganzkoerper", tr("Wach in den Tag"), tr("Guter Start: Gelenke mobilisieren und den Kreislauf wecken.")]
          : hm >= 12.5 && hm < 14.5 ? ["beine", tr("Kreislauf ankurbeln"), tr("Nach dem Mittag sinkt die Energie – aktive Beine helfen gegen das Tief.")]
            : hm >= 16 ? ["ruecken", tr("Rücken entlasten"), tr("Später Nachmittag: Rücken und Hüfte nach langem Sitzen entlasten.")]
              : sl.afterMeetingMin >= 30 ? ["schultern", tr("Schultern öffnen"), tr("Nach dem Termin kurz die Haltung wechseln – Schultern und Brustwirbelsäule freuen sich.")]
                : ["huefte", tr("Hüfte & Haltung"), tr("Seit einer Weile im Sitzen – Hüfte öffnen und die Haltung neu sortieren.")];
    const seed = (Math.floor(sl.start / 60_000) % 900_000) + 1;
    const r = generate({ ...input, minutes: min, focus: FOCI.includes(focus) ? focus : "ganzkoerper", seed });
    const seated = r.items.every((x) => (x.pos ?? x.ex.pos[0]) === "S"), standing = r.items.every((x) => (x.pos ?? x.ex.pos[0]) === "St");
    const eq = [...new Set(r.items.flatMap((x) => x.ex.req))].filter((e) => e !== "stuhl" && e !== "tisch");
    const setting = `${seated ? tr("im Sitzen") : standing ? tr("im Stehen") : tr("Sitzen & Stehen")} · ${eq.length ? eq.map((e) => equipLabel(e)).join(", ") : tr("ohne Hilfsmittel")}`;
    return { min, focus, seed, title, why, setting, items: r.items.map((x) => ({ name: exName(x.ex), secs: x.secs, cue: exCue(x.ex) })) };
  };
  /** Hinweiston nur, wenn er etwas bringt: nicht im Begrüßungsbildschirm, nicht wenn du Kineo gerade ansiehst,
      höchstens alle 15 Minuten – und nie beim bloßen Öffnen der App. */
  const lastChime = useRef(0);
  const chime = () => {
    if (splashRef.current) return;
    if (document.visibilityState === "visible" && document.hasFocus() && !companion.active) return;
    if (Date.now() - lastChime.current < 15 * 60_000) return;
    if (playNudge()) lastChime.current = Date.now();
  };
  const chimeRef = useRef(chime); chimeRef.current = chime;
  const splashRef = useRef(splash); splashRef.current = splash;
  const teamsPingRef = useRef(teamsPing); teamsPingRef.current = teamsPing;
  const nudgeRef = useRef(nudgeCfg); nudgeRef.current = nudgeCfg;
  /* Auch ohne eingestellte Erinnerungen: nach 60 Min Sitzen einmal Ton bzw. Teams-Hinweis (Begleiter leuchtet ohnehin) */
  const prevDue = useRef<boolean | null>(null);
  useEffect(() => {
    if (prevDue.current === null) { prevDue.current = cDue; return; } // beim Öffnen schon fällig: kein Ton, der Begleiter/Hinweis zeigt es
    if (cDue && !prevDue.current && !dueAt && view.kind !== "player") {
      if (nudgeRef.current.sound) chimeRef.current();
      if (nudgeRef.current.vibrate) buzz();
      if (nudgeRef.current.teams) void teamsPingRef.current(tr("Seit über einer Stunde ohne Bewegung – 3 Minuten reichen schon."));
    }
    prevDue.current = cDue;
  }, [cDue, dueAt, view.kind]);
  /* Tagesplan automatisch in Outlook: einmal pro Arbeitstag die restlichen Pausen eintragen.
     So erinnert die Outlook-App auf Handy, Tablet und Rechner – mit Ton/Vibration, auch wenn Kineo geschlossen ist. */
  const autoBusy = useRef(false);
  useEffect(() => {
    const cal = calToday.calendar.data as string | undefined;
    if (!nudgeCfg.autoBook || auszeit.active || !calOn || !cal || calToday.isPending || calToday.isError || autoBusy.current) return;
    const now = new Date(); if (!store.workdays.includes(now.getDay())) return;
    const key = `kineo:autoBooked:${now.toDateString()}`;
    if (localStorage.getItem(key)) return;
    const ev = readEvents();
    const list = todaySlots.filter((sl) => sl.start > Date.now() + 3 * 60_000 && !ev[sl.start]);
    localStorage.setItem(key, "1");
    if (!list.length) return;
    autoBusy.current = true;
    void (async () => {
      let ok = 0;
      for (const sl of list) {
        try {
          const plan = planBreak(sl);
          const r = await addBreakToOutlook(cal, sl.start, sl.end, inviteSubject(plan, BRAND), inviteHtml(plan, BRAND), { reminder: 0, location: inviteLocation(), categories: [BRAND] });
          const cur = readEvents(); cur[sl.start] = r?.id ?? "?"; writeEvents(cur); window.dispatchEvent(new Event("kineo-events")); ok++;
        } catch { /* einzelne Pause übersprungen */ }
      }
      autoBusy.current = false;
      if (ok) toast.success(tr("{n} Pausen für heute in Outlook eingetragen – die Erinnerung kommt auch aufs Handy.", { n: ok }));
      else toast.error(tr("Die Pausen konnten nicht in Outlook eingetragen werden. Bitte später erneut versuchen."));
    })();
  }, [nudgeCfg.autoBook, auszeit.active, calOn, calToday.calendar.data, calToday.isPending, calToday.isError, todaySlots, store.workdays, planBreak]);

  /* Erinnerungen, solange Movelet geöffnet ist */
  useEffect(() => {
    const rem = store.reminders;
    const anchors = store.anchors ?? [];
    /* Auszeit (Urlaub, krank, Pause): keine Erinnerungen */
    if ((!rem.on && !anchors.length) || auszeit.active || view.kind === "player" || view.kind === "feedback") return;
    const notify = (body: string) => {
      setDueAt(Date.now());
      if (nudgeRef.current.sound) chimeRef.current();
      if (nudgeRef.current.vibrate) buzz();
      if (nudgeRef.current.teams) void teamsPingRef.current(body);
      if (typeof Notification !== "undefined" && Notification.permission === "granted" && document.visibilityState !== "visible") {
        // Über den Service Worker: erscheint auch bei minimiertem Tab, nicht nur im Hintergrund-Tab.
        void notifyNow(BRAND, body, APP_URL).catch(() => {
          try { const n = new Notification(BRAND, { body, tag: "movelet-pause", icon: "./icon-192.png" }); n.onclick = () => { window.focus(); n.close(); }; } catch { /* Browser blockiert Benachrichtigungen im eingebetteten Fenster */ }
        });
      }
      toast(body, { action: { label: tr("3 Min starten"), onClick: () => startNowRef.current(3) }, cancel: { label: tr("15 Min später"), onClick: () => snoozeFor(15) }, duration: 60000 });
    };
    const tick = () => {
      const now = new Date(); const hm = now.toTimeString().slice(0, 5); const t = now.getTime();
      const at0 = (x: string) => { const [h, m] = x.split(":").map(Number); const d = new Date(now); d.setHours(h, m, 0, 0); return d.getTime(); };
      if (hm < rem.from || hm > rem.to) return;
      if (!store.workdays.includes(now.getDay())) return;
      /* „Später“: bis dahin still, danach genau einmal erneut erinnern */
      const sz = snoozedUntil();
      if (t < sz) return;
      const shownKey = `movelet:shown:${now.toDateString()}`;
      let shown: string[] = [];
      try { const raw = JSON.parse(localStorage.getItem(shownKey) ?? "[]"); if (Array.isArray(raw)) shown = raw; } catch { /* beschädigter Eintrag: neu beginnen */ }
      const inMeeting = calOn && calToday.busy.some((b) => b.start <= t && t < b.end);
      if (sz && t - sz < 30 * 60_000 && !shown.includes(`s@${sz}`) && !inMeeting) {
        localStorage.setItem(shownKey, JSON.stringify([...shown, `s@${sz}`])); notify(tr("Wie versprochen: Zeit für deine Bewegungspause.")); return;
      }
      /* Wenn-Dann-Pläne: feste Auslöser im Tagesablauf (zählen nicht gegen das Tageslimit) */
      if (!inMeeting) {
        const at = (x: string, plus = 0) => { const [h, m] = x.split(":").map(Number); const d = new Date(now); d.setHours(h, m, 0, 0); return d.getTime() + plus * 60_000; };
        const win = (a: number) => t >= a && t < a + 5 * 60_000;
        const hits: [string, boolean, string][] = [
          ["a-start", anchors.includes("start") && win(at(rem.from)), tr("Arbeitsbeginn: Starte mit 2 Minuten Mobilisation.")],
          ["a-lunch", anchors.includes("lunch") && store.lunch.on && win(at(store.lunch.to)), tr("Mittagspause vorbei: Zeit für eine kurze Aktivierung.")],
          ["a-end", anchors.includes("end") && win(at(rem.to, -30)), tr("Noch 30 Minuten bis Feierabend: Nacken und Rücken lösen.")],
        ];
        if (anchors.includes("meeting") && calOn) {
          const ended = calToday.busy.find((b) => b.end - b.start >= 45 * 60_000 && win(b.end) && !calToday.busy.some((o) => o.start <= t && t < o.end));
          if (ended) hits.push([`a-meet@${ended.end}`, true, tr("Termin vorbei: Steh auf und beweg dich 3 Minuten.")]);
        }
        const hit = hits.find(([k, ok]) => ok && !shown.includes(k));
        if (hit) { localStorage.setItem(shownKey, JSON.stringify([...shown, hit[0]])); notify(hit[2]); return; }
      }
      if (!rem.on) return;
      if (store.lunch.on && hm >= store.lunch.from && hm < store.lunch.to) return;
      const regular = shown.filter((k) => !k.startsWith("a-"));
      if (regular.length >= rem.max) return;
      // Mit Kalender: nie mitten in einem Termin erinnern
      if (inMeeting) return;
      let mark: string;
      let due: boolean;
      if (calOn && rem.calendar) {
        const slot = todaySlots.find((sl) => sl.start <= now.getTime() && now.getTime() < sl.start + 5 * 60_000 && !shown.includes(`k@${sl.start}`));
        due = !!slot; mark = slot ? `k@${slot.start}` : "";
      } else if (rem.mode === "zeiten") {
        // Fällig, wenn die Zeit in den letzten 5 Minuten lag (Browser drosseln Hintergrund-Timer)
        const hit = rem.times.find((x) => !shown.includes(x) && t >= at0(x) && t - at0(x) < 5 * 60_000);
        due = !!hit; mark = hit ?? "";
      }
      else {
        // Intervall zählt ab der letzten Erinnerung ODER der letzten erledigten Pause – je nachdem, was später war
        const lastShown = regular.filter((k) => k.startsWith("i@")).map((k) => Number(k.split("@")[1]) || 0);
        const lastDone = store.history.filter((h) => h.completed && new Date(h.at).toDateString() === now.toDateString()).map((h) => new Date(h.at).getTime());
        const since = Math.max(at0(rem.from), ...lastShown, ...lastDone);
        due = (t - since) / 60000 >= rem.interval; mark = `i@${t}`;
      }
      if (!due) return;
      localStorage.setItem(shownKey, JSON.stringify([...shown, mark]));
      notify(tr("Zeit für eine kurze Bewegungspause."));
    };
    const iv = setInterval(tick, 30000); tick();
    return () => clearInterval(iv);
  }, [store.reminders, store.workdays, store.lunch, store.anchors, store.history, view.kind, calOn, calToday.busy, todaySlots, snoozeAt, auszeit.active]);

  /* Programm abgeschlossen: zurück auf der Startseite erst „Wie geht's dir jetzt?“ (falls diese Woche noch offen), dann die Story */
  useEffect(() => {
    if (!pendingStory || view.kind !== "home") return;
    const run = pendingStory;
    setPendingStory(null);
    const fresh = checkins.some((c) => Date.parse(c.at) >= Date.parse(run.start) + 6 * 864e5 && Date.now() - Date.parse(c.at) < 4 * 864e5);
    window.setTimeout(() => { if (fresh) setProgStory(run); else setCiOpen({ context: "end", progId: run.id, then: run }); }, 500);
  }, [pendingStory, view.kind, checkins]);

  /* Welle 14: Woche gegen Vorwoche (Befindens-Radar mit fünf Achsen und einem erklärenden Satz) */
  /* bewusst ohne Zwischenspeicher: wenige Hundert Einträge, und der Satz folgt so sofort der gewählten Sprache */
  const review = weekReview({ history: store.history, checkins, gym: store.gym?.sessions ?? [], form: store.gym?.formLog ?? [], regionsOf: (id) => byId(id)?.regions ?? [] });
  /** Welle 14: Tagesplan ohne Outlook übernehmen – mit Kalender als eigene Pausen des Tages, ohne Kalender als Erinnerungszeiten */
  const keepDayPlan = (day: Date, slots: { start: number; end: number }[]) => {
    const hhmm = (ms: number) => { const d = new Date(ms); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
    if (calOn) {
      const own = readOwn();
      own[dayKey(day)] = slots.map((sl) => ({ start: sl.start, len: Math.max(2, Math.round((sl.end - sl.start) / 60_000)) }));
      writeOwn(own); if (readMode() === "auto") writeMode("beides");
      setOwnVersion((v) => v + 1);
      toast.success(tn(slots.length, "{n} Pause in Kineo geplant – Kineo erinnert dich.", "{n} Pausen in Kineo geplant – Kineo erinnert dich."));
    } else {
      setStore((s) => ({ ...s, reminders: { ...s.reminders, on: true, mode: "zeiten", times: slots.map((sl) => hhmm(sl.start)), max: Math.max(s.reminders.max, slots.length) } }));
      toast.success(tr("Erinnerungen um {list} – an jedem Arbeitstag.", { list: slots.map((sl) => hhmm(sl.start)).join(", ") }));
    }
  };
  /** Welle 14: Herz an jeder Übung (Büro und Studio) – eine Liste, Geräte-Sync wie bisher */
  const toggleFav = (id: string) => {
    const on = !store.favorites.includes(id);
    setStore((s) => ({ ...s, favorites: toggleFavIn(s.favorites, id) }));
    toast(on ? tr("Als Lieblingsübung gemerkt – sie kommt in „Mein Programm“.") : tr("Aus den Lieblingsübungen genommen"), { duration: 1800 });
  };
  const runReviewCta = () => {
    const c = review.cta;
    if (!c || c.kind === "befinden") { setCiOpen({ context: "week" }); return; }
    if (c.kind === "region") { setMinutes(c.minutes); setFocus(c.region); } else { setMinutes(2); setFocus("ganzkoerper"); }
    setView({ kind: "player" });
  };
  if (!store.onboarded) {
    return (
      <div id="arbeitsbereich" tabIndex={-1} className="mv-grid flex-1 outline-none">
        {splash && <Splash name={firstName(me.data)} onDone={() => setSplash(false)} last={mode} />}
        <Onboarding initial={store.profile} onDone={(p, tryNow) => {
          setStore((s) => ({ ...s, onboarded: true, profile: p })); setPosMode(p.posMode); setMinutes(3); setFocus("ganzkoerper");
          if (tryNow) setView({ kind: "player" });
        }} />
      </div>
    );
  }

  if (view.kind === "player") {
    return (
      <div id="arbeitsbereich" tabIndex={-1} className="outline-none">
        {companion.portal}
        <Player routine={view.custom ?? routine} input={input} posMode={posMode} favorites={store.favorites} onFav={toggleFav}
          onBlock={(id) => setStore((s) => ({ ...s, blocked: s.blocked.includes(id) ? s.blocked : [...s.blocked, id] }))}
          onFinish={(r, completed, complaint) => {
            const pid = view.programId;
            if (completed && pid) setStore((s) => {
              const ap = s.activeProgram;
              if (!ap || ap.id !== pid) return s;
              const next = { ...ap, sessions: [...ap.sessions, new Date().toISOString()] };
              const prog = PROGRAMS.find((x) => x.id === pid);
              const finished = prog && programWeek(next) >= prog.weeks && sessionsThisWeek(next) >= prog.perWeek;
              if (!finished) return { ...s, activeProgram: next };
              /* Abschluss: Durchlauf merken – nach der Rückmeldung folgt die Story (mit Vorher/Nachher) */
              const run: ProgramRun = { id: pid, start: ap.start, end: new Date().toISOString(), sessions: next.sessions };
              window.setTimeout(() => setPendingStory(run), 0);
              return { ...s, activeProgram: null, programsDone: [...(s.programsDone ?? []), pid], programRuns: [...(s.programRuns ?? []), run].slice(-30) };
            });
            if (complaint && (complaint.symptom === "atemnot" || complaint.symptom === "schwindel")) setStopToday(today);
            if (complaint) setStore((s) => {
              const until = new Date(Date.now() + 7 * 864e5).toISOString();
              const low = { ...s.adapt.regionLowUntil };
              complaint.ex.regions.forEach((g) => { low[g] = until; });
              return { ...s, blocked: s.blocked.includes(complaint.ex.id) ? s.blocked : [...s.blocked, complaint.ex.id], adapt: { ...s.adapt, intensity: 1, regionLowUntil: low } };
            });
            if (completed && !complaint) setPauseCheer(true);
            /* Sofort speichern – die Rückmeldung danach ergänzt nur noch den Eintrag */
            const at = new Date().toISOString();
            const entry: Entry = { at, minutes: Math.round(r.totalSecs / 60), ids: r.items.map((x) => x.ex.id), completed, complaint: !!complaint };
            if (completed) {
              const before = new Set(milestones(store.history, store.weeklyGoal).filter((m) => m.done).map((m) => m.id));
              const after = milestones([...store.history, entry], store.weeklyGoal);
              for (const m of after.filter((x) => x.done && !before.has(x.id))) toast.success(tr("Meilenstein erreicht: {name}", { name: tr(m.title) }), { description: tr(m.desc) });
            }
            setStore((s) => ({ ...s, history: [...s.history, entry] }));
            setView({ kind: "feedback", routine: r, completed, complaint, at });
          }} />
      </div>
    );
  }

  /** Rückmeldung zur gerade gespeicherten Pause ergänzen (Eintrag per Zeitstempel), Übungen seltener zeigen, Intensität anpassen. */
  const applyFeedback = (at: string, e: Partial<Entry>, less: string[]) => {
    setStore((s) => ({
      ...s,
      history: s.history.map((h) => (h.at === at ? { ...h, fit: e.fit, intensity: e.intensity, effect: e.effect } : h)),
      blocked: [...new Set([...s.blocked, ...less])],
    }));
    if (e.intensity === "zu viel") setIntensity(Math.max(1, intensity - 1) as 1 | 2 | 3);
    setSeed((x) => x + 1); setDueAt(null);
  };
  const afterBreakHint = () => {
    if (!companion.active && nudgeCfg.companionHint && companion.supported) toast(tr("Gut gemacht! Soll der Begleiter dich weiter erinnern?"), { action: { label: tr("Begleiter anheften"), onClick: () => void openCompanion() }, duration: 12000 });
  };
  if (view.kind === "feedback") {
    return (
      <div id="arbeitsbereich" tabIndex={-1} className="mv-grid flex-1 outline-none">
        {companion.portal}
        <Celebration3D open={pauseCheer} onDone={() => setPauseCheer(false)} variant="buero" title={tr("Pause geschafft!")} subtitle={tr("Gut gemacht – dein Körper sagt danke.")} />
        <KnowledgeBox open={kbOpen} onOpenChange={setKbOpen} tab={kbTab} />
        <Feedback routine={view.routine} completed={view.completed} complaint={view.complaint} at={view.at} onKnowledge={() => openKb()}
          day={(() => {
            const todayStr = new Date().toDateString();
            return { done: store.history.filter((h) => h.completed && new Date(h.at).toDateString() === todayStr).length,
              goal: Math.max(2, Math.ceil(store.weeklyGoal / Math.max(1, store.workdays.length))), streak: workdayStreak(store.history) };
          })()}
          onSave={(e, less) => { applyFeedback(view.at, e, less); setView({ kind: "home" }); setTab("heute"); afterBreakHint(); }}
          onAgain={(e, less) => { applyFeedback(view.at, e, less); startNow(3); }} />
      </div>
    );
  }

  /* Angebote: Steigerung nur anbieten, nie automatisch */
  const last3 = store.history.slice(-3);
  const noComplaint = !store.history.some((h) => h.complaint);
  const offer: { key: string; text: string; cta: string; apply: () => void } | null =
    last3.length === 3 && last3.every((h) => h.intensity === "zu leicht") && !last3.some((h) => h.complaint) && intensity < 3
      ? { key: `int-${store.history.length}`, text: tr("Deine letzten drei Pausen waren dir zu leicht. Möchtest du es mit „{level}“ versuchen?", { level: tr(INT_LABEL[(intensity + 1) as 1 | 2 | 3]) }), cta: tr("Ja, etwas mehr"), apply: () => setIntensity((intensity + 1) as 1 | 2 | 3) }
      : store.profile.experience === 1 && noComplaint && store.history.filter((h) => h.completed).length >= 5
        ? { key: "lvl2", text: tr("Fünf Pausen ohne Beschwerden. Sollen auch Übungen der Stufe 2 vorkommen?"), cta: tr("Stufe 2 freischalten"), apply: () => setStore((s) => ({ ...s, profile: { ...s.profile, experience: 2 } })) }
        : null;

  const eqNeeded = [...new Set(routine.items.flatMap((x) => x.ex.req))];
  const positions = routine.items.map((x) => tr({ S: "Sitzen", St: "Stehen", B: "Boden" }[x.pos ?? "S"])).filter((p, k, a) => k === 0 || a[k - 1] !== p);
  const maxInt = Math.max(...routine.items.map((x) => x.ex.int), 1) as 1 | 2 | 3;
  const safetyItem = routine.items.find((x) => x.ex.safety);
  const hint = routine.items.some((x) => x.ex.balance) ? tr("Halte für Gleichgewichtsübungen eine Stütze in Griffweite.")
    : eqNeeded.includes("band") ? tr("Prüfe das Band vor dem Start auf Risse.")
      : (safetyItem ? exSafety(safetyItem.ex) : undefined) ?? tr("Bewege dich schmerzfrei. Brich ab bei Schmerz, Schwindel oder Taubheit.");
  const pv = routine.items[Math.min(preview, routine.items.length - 1)];

  /* Kalenderwoche ab Montag – passend zu Wochenziel, Serien und Meilensteinen */
  const week = store.history.filter((h) => new Date(h.at).getTime() >= weekStart(new Date()).getTime() && h.completed);
  const streak = workdayStreak(store.history);
  const goalWeeks = goalWeekStreak(store.history, store.weeklyGoal);
  const miles = milestones(store.history, store.weeklyGoal);
  const act = activityGrid(store.history, 12);
  /* Sofortstart: 3 Minuten, Fokus auf eine diese Woche noch nicht bewegte Hauptregion */
  /* Nach Studio-Training (≤ 36 h): aktive Erholung für die trainierte Körperhälfte statt beliebiger Region */
  const gymBridge = afterGymBreak(store.gym?.sessions ?? []);
  const quickFocus: Region = gymBridge && FOCI.includes(gymBridge.region as Region) ? (gymBridge.region as Region)
    : (["nacken", "schultern", "ruecken", "huefte", "beine"] as Region[]).find((g) => FOCI.includes(g) && !weekRegions.includes(g)) ?? "ganzkoerper";
  /* Puls-Snack: zügige Stufe 3 nur mit Erfahrung ab „Mittel“ und ohne gemeldete Beschwerden – sonst moderat */
  const pulsInt = (store.profile.experience >= 2 && !store.history.some((h) => h.complaint) ? 3 : Math.max(2, intensity)) as typeof intensity;
  const startPuls = () => setView({ kind: "player", custom: generate({ ...input, minutes: 3, focus: "ganzkoerper", energy: "munter", intensity: pulsInt, goal: "puls", seed: Math.floor(Math.random() * 1e6) }) });
  const quickStart = () => { setMinutes(3); setFocus(quickFocus); setEnergy("normal"); setView({ kind: "player" }); };
  const startBreakFor = (r?: "huefte" | "schultern") => { setMinutes(3); setFocus(r && FOCI.includes(r as Region) ? (r as Region) : quickFocus); setEnergy("normal"); setView({ kind: "player" }); };
  // Günstig zu rechnen (eine Woche) – daher ohne Memo, weil hier schon früh zurückgegeben werden kann
  const weekBoard = weekPlan({ history: store.history, weeklyGoal: store.weeklyGoal, workdays: store.workdays, sessions: store.gym?.sessions ?? [],
    events: store.gym?.events, studioGoal: STUDIO_TARGET[store.gym?.prefs?.goal ?? "aufbau"] ?? 3 });
  const weekSecs = regionSecs(week.flatMap((h) => h.ids.map((id) => byId(id)).filter(Boolean).map((ex) => ({ ex: ex as Exercise, secs: (ex as Exercise).secs }))));
  /* Verlauf: Körperbereiche der letzten 4 Wochen (die Woche selbst zeigt „Vielfalt“) */
  const recentSecs = regionSecs(store.history.filter((h) => h.completed && Date.now() - new Date(h.at).getTime() < 28 * 864e5).flatMap((h) => h.ids.map((id) => byId(id)).filter(Boolean).map((ex) => ({ ex: ex as Exercise, secs: (ex as Exercise).secs }))));
  const weekMin = week.reduce((a, h) => a + h.minutes, 0);
  const myName = firstName(me.data) ?? (myOwnName || undefined);
  const todayDone = store.history.filter((h) => h.completed && new Date(h.at).toDateString() === new Date().toDateString());
  const gymToday = (store.gym?.sessions ?? []).filter((g) => new Date(g.at).toDateString() === new Date().toDateString());
  const activeMin = todayDone.reduce((a, h) => a + h.minutes, 0) + gymToday.reduce((a, g) => a + g.minutes, 0);
  /* Energie heute: Pausen (MET nach Intensität) + Studio-Einheiten – Schätzung, siehe lib/energy */
  const meP = personOf(store.gym);
  const meStatus = meP.missing.length ? tr("{n}/4 Angaben", { n: 4 - meP.missing.length }) : tr("vollständig");
  const setStatus = `${lang === "en" ? "English" : "Deutsch"}`;
  const dayFmt = (d: number) => tr(["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"][d]);
  const wd = [...store.workdays].sort((x, y) => ((x + 6) % 7) - ((y + 6) % 7));
  const dayStatus = `${wd.length >= 3 && wd.every((d, i) => i === 0 || (d - wd[i - 1] + 7) % 7 === 1) ? `${dayFmt(wd[0])}–${dayFmt(wd[wd.length - 1])}` : wd.map(dayFmt).join(", ")} · ${store.reminders.from}–${store.reminders.to}`;
  const dataStatus = sync.on ? tr("OneDrive-Sync an") : tr("nur auf diesem Gerät");
  const syncStatus = sync.on ? tr("Sync an") : undefined;
    const licStatus = lic.enabled ? (lic.pro ? tr("Freigeschaltet") : tr("Frei")) : undefined;
  void coachTick; const coachStatus = coachSummary();
  const bodyW = energyBase(store.gym);
  const avgInt = (ids: string[]) => { const v = ids.map((id) => byId(id)?.int ?? 1); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 1; };
  const kcalToday = todayDone.reduce((a, h) => a + kcalBreak(h.minutes, avgInt(h.ids), bodyW.k), 0) + gymToday.reduce((a, g) => a + (g.kcal ?? kcalSession(g, bodyW.k)), 0);
  const kcalWeekNet = week.reduce((a, h) => a + kcalBreakNet(h.minutes, avgInt(h.ids), bodyW.k), 0);
  const pulsToday = todayDone.filter((h) => h.ids.some((id) => (byId(id)?.int ?? 0) >= 3)).length;
  const nextSlot = todaySlots.find((sl) => sl.start > Date.now() - 60_000);
  const hour = new Date().getHours();
  const greet = hour < 11 ? "Guten Morgen" : hour < 17 ? "Hallo" : "Guten Abend";
  const storyData = (() => {
    const cnt: Record<string, number> = {};
    week.forEach((h) => h.ids.forEach((id) => { cnt[id] = (cnt[id] ?? 0) + 1; }));
    const topId = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]?.[0];
    const topEx = topId ? byId(topId) : undefined;
    return {
      count: week.length, minutes: weekMin, goal: store.weeklyGoal, streak,
      areas: AREA_GROUPS.filter((g) => g.regions.some((r) => weekRegions.includes(r))).map((g) => areaLabel(g.label)),
      missing: AREA_GROUPS.filter((g) => !g.regions.some((r) => weekRegions.includes(r))).map((g) => areaLabel(g.label)),
      top: topEx ? exName(topEx) : undefined,
      gym: gymWeek(store.gym?.sessions ?? []),
    };
  })();
  const effectCount = { frischer: 0, gleich: 0, mueder: 0 };
  store.history.forEach((h) => { if (h.effect) effectCount[h.effect] += 1; });
  const effectN = effectCount.frischer + effectCount.gleich + effectCount.mueder;
  const habitDays = new Set(store.history.filter((h) => h.completed).map((h) => new Date(h.at).toDateString())).size;
  const storyLines = () => [
    tn(storyData.count, "{n} Bewegungspause diese Woche", "{n} Bewegungspausen diese Woche") + ` (${tr("Ziel")}: ${storyData.goal})`,
    tr("{n} Minuten Bewegung", { n: storyData.minutes }),
    tr("Bewegte Bereiche: {list}", { list: storyData.areas.join(", ") || "–" }),
    ...(storyData.missing.length ? [tr("Nächste Woche drin: {list}", { list: storyData.missing.join(", ") })] : []),
    tn(storyData.streak, "{n} Arbeitstag in Folge", "{n} Arbeitstage in Folge"),
    ...(storyData.gym.count ? [tr("Training: {n} Workouts, {m} Minuten, {s} Arbeitssätze", { n: storyData.gym.count, m: storyData.gym.minutes, s: storyData.gym.sets })] : []),
    /* Welle 14: Woche gegen Vorwoche in einem Satz */
    review.sentence,
  ];
  const sendStoryMail = async () => {
    const to = me.data?.mail;
    if (!to) { toast.error(tr("Deine E-Mail-Adresse konnte nicht ermittelt werden.")); return; }
    setStorySending(true);
    try {
      await sendMailToSelf(to, tr("{brand} – Wochenrückblick", { brand: BRAND }), storyLines(), { href: APP_URL, label: tr("{brand} öffnen", { brand: BRAND }) });
      toast.success(tr("Wochenrückblick an {mail} gesendet.", { mail: to }));
    } catch { toast.error(tr("E-Mail konnte nicht gesendet werden. Bitte Verbindung prüfen.")); } finally { setStorySending(false); }
  };
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const shareStory = () => { void navigator.share({ title: tr("{brand} – Wochenrückblick", { brand: BRAND }), text: storyLines().join("\n") }).catch(() => undefined); };
  const sendLinkToTeams = async () => {
    try {
      await sendTeamsSelfNote(tr("{brand} auf dem Smartphone öffnen", { brand: BRAND }), [tr("Tippe auf den Link und füge die Seite zum Startbildschirm hinzu.")], { href: APP_URL, label: APP_URL });
      toast.success(tr("Link in deinem Teams-Chat „Notizen“ gespeichert – öffne ihn in Teams auf dem Handy."));
    } catch { toast.error(tr("Teams-Nachricht konnte nicht gesendet werden. Bitte Verbindung prüfen.")); }
  };
  const sendLinkMail = async () => {
    const to = me.data?.mail;
    if (!to) { toast.error(tr("Deine E-Mail-Adresse konnte nicht ermittelt werden.")); return; }
    try {
      await sendMailToSelf(to, tr("{brand} auf dem Smartphone öffnen", { brand: BRAND }), [tr("Tippe auf den Link und füge die Seite zum Startbildschirm hinzu.")], { href: APP_URL, label: APP_URL });
      toast.success(tr("Link an {mail} gesendet.", { mail: to }));
    } catch { toast.error(tr("E-Mail konnte nicht gesendet werden. Bitte Verbindung prüfen.")); }
  };
  const exportCsv = () => {
    const head = ["Datum", "Uhrzeit", "Minuten", "Abgeschlossen", "Passung", "Intensität", "Beschwerde", "Energie danach", "Übungen"];
    const q = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const rows = store.history.map((h) => { const d = new Date(h.at); return [d.toLocaleDateString("de-DE"), d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }), String(h.minutes), h.completed ? "ja" : "nein", h.fit ?? "", h.intensity ?? "", h.complaint ? "ja" : "nein", h.effect ?? "", h.ids.map((id) => { const e = byId(id); return e ? exName(e) : id; }).join(" | ")].map(q).join(";"); });
    const a = document.createElement("a");
    a.href = `data:text/csv;charset=utf-8,${encodeURIComponent("\uFEFF" + [head.map(q).join(";"), ...rows].join("\r\n"))}`;
    a.download = "kineo-verlauf.csv"; a.click();
  };
  /* Sitzzeit seit der letzten Bewegungspause (innerhalb der Arbeitszeit) */
  const atToday = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); const d = new Date(minuteTick); d.setHours(h, m, 0, 0); return d.getTime(); };
  const workStart = atToday(store.reminders.from), workEnd = atToday(store.reminders.to);
  const inWork = store.workdays.includes(new Date(minuteTick).getDay()) && minuteTick >= workStart && minuteTick <= workEnd;
  const lastMove = Math.max(workStart, ...todayDone.map((h) => new Date(h.at).getTime()));
  const sitMin = Math.max(0, Math.round((minuteTick - lastMove) / 60_000));
  const sitText = !inWork ? tr("Außerhalb deiner Arbeitszeit – Kineo hält sich zurück.")
    : sitMin >= 60 ? tr("Über eine Stunde ohne Bewegung. Jetzt ist ein guter Moment.")
      : sitMin >= 45 ? tr("Bald Zeit für Bewegung – spätestens nach 60 Minuten.")
        : sitMin >= 25 ? tr("Gut im Fluss. Die nächste Pause kommt bald.")
          : tr("Frisch bewegt. Weiter so.");
  /* Meeting-Marathons (≥ 2 h am Stück) erkennen */
  const runs = calOn ? meetingRuns(calToday.busy) : [];
  const justEnded = runs.find((r) => r.end <= minuteTick && minuteTick - r.end < 45 * 60_000);
  const upcoming = runs.find((r) => r.start > minuteTick);
  const afterMeeting = PRESETS.find((x) => x.id === "meeting")!;
  const sendStoryToTeams = async () => {
    setStorySending(true);
    try {
      await sendTeamsSelfNote(tr("{brand} – Wochenrückblick", { brand: BRAND }), storyLines(), { href: APP_URL, label: tr("{brand} öffnen", { brand: BRAND }) });
      toast.success(tr("Wochenrückblick in deinem Teams-Chat „Notizen“ gespeichert."));
    } catch {
      toast.error(tr("Teams-Nachricht konnte nicht gesendet werden. Bitte Verbindung prüfen."));
    } finally { setStorySending(false); }
  };
  const insight = (() => {
    const lines: string[] = [];
    const missing = AREA_GROUPS.filter((g) => !g.regions.some((r) => weekRegions.includes(r)));
    const top = (Object.entries(weekSecs) as [Region, number][]).sort((a, b) => b[1] - a[1])[0];
    if (week.length === 0) lines.push(tr("Diese Woche noch keine Pause. Starte mit 2 Minuten – das reicht für den Anfang."));
    else lines.push(tr("Diese Woche: {n} Pausen, {m} Minuten Bewegung. Am meisten bewegt: {top}.", { n: week.length, m: weekMin, top: top ? regionLabel(top[0]) : "–" }));
    const left = store.weeklyGoal - week.length;
    const d = new Date().getDay(); const workdaysLeft = d === 0 || d === 6 ? 0 : 6 - d;
    if (left <= 0) lines.push(tr("Wochenziel erreicht – stark!"));
    else if (workdaysLeft > 0) lines.push(tr("Noch {r} Pausen bis zum Wochenziel – etwa {p} pro verbleibendem Arbeitstag.", { r: left, p: Math.ceil(left / workdaysLeft) }));
    if (week.length > 0 && missing.length) lines.push(tr("Zu kurz kamen: {areas}.", { areas: missing.map((g) => areaLabel(g.label)).join(", ") }));
    const target = missing[0]?.regions[0];
    const cta = target ? { label: tr("3 Min für {region}", { region: regionLabel(target) }), run: () => { setMinutes(3); setFocus(target); setView({ kind: "player" }); } } : week.length === 0 ? { label: tr("2 Minuten starten"), run: () => { setMinutes(2); setFocus("ganzkoerper"); setView({ kind: "player" }); } } : null;
    return { lines, cta };
  })();
  const setRem = (p: Partial<Reminders>) => setStore((s) => ({ ...s, reminders: { ...s.reminders, ...p } }));

  /* „Frag Kineo“: Aktionen aus dem Gespräch. Einstellungen wirken sofort, ohne das Gespräch zu schließen. */
  const applySetting = (key: string, value: string | number | boolean) => {
    const on = value === true;
    try {
      if (key === "voice") { localStorage.setItem("movelet:voice", on ? "1" : "0"); localStorage.setItem("movelet:gymCoach", on ? "1" : "0"); if (!on) stopSpeaking(); }
      else if (key === "sound") setSignalPref(on);
      else if (key === "captions") setVoiceFocusPrefs({ captions: on });
      else if (key === "theme") setTheme(value === "hell" ? "hell" : value === "system" ? "system" : "dunkel");
      else if (key === "lang") setLangState(value === "en" ? "en" : "de");
      else if (key === "effects") setFxPref(value === "ruhig" ? "ruhig" : value === "voll" ? "voll" : "auto");
      else if (key === "weeklyGoal" && typeof value === "number") setStore((st) => ({ ...st, weeklyGoal: Math.max(1, Math.min(40, Math.round(value))) }));
      else if (key === "reminders") setRem(typeof value === "number" ? { on: true, mode: "intervall", interval: Math.max(15, Math.min(240, value)) } : { on: !!value });
      else if (key === "talk") setTalkLevel(value === "knapp" ? "knapp" : value === "viel" ? "viel" : "normal");
      else if (key === "haptics") { localStorage.setItem("kineo:haptics", on ? "1" : "0"); localStorage.setItem("movelet:haptics", on ? "1" : "0"); }
      else if (key === "wake") setWakeWanted(on);
      else if (key === "auszeit") {
        if (value === false) endAuszeit();
        else {
          const [dur, why] = String(value).split(":");
          const now = new Date(), fri = new Date(now); fri.setDate(now.getDate() + ((5 - now.getDay() + 7) % 7));
          startAuszeit(why === "krank" || why === "urlaub" ? why : "pause", dur === "w2" ? afterWorkdays(10) : dur === "w1" ? afterWorkdays(5) : dur === "heute" ? now : fri);
        }
      }
      else if (key === "music") { if (value === "leiser") void spNudgeVolume(-15).catch(() => undefined); else if (value === "lauter") void spNudgeVolume(15).catch(() => undefined); else if (value === false) void spPause().catch(() => undefined); else void spPlay().catch(() => undefined); }
    } catch { /* Speicher voll oder nicht verfügbar */ }
  };
  const onAssistant = (a: { run: string; payload: unknown }) => {
    const p = (a.payload ?? {}) as { area?: "buero" | "studio"; routine?: Routine; workout?: Extract<StudioRequest, { kind: "workout" }>["workout"]; id?: string; ids?: string[];
      to?: string; chapter?: string; key?: string; value?: string | number | boolean; minutes?: number; focus?: Region; discreet?: boolean; exerciseId?: string; unblock?: boolean; forget?: boolean; panel?: string; ym?: number[] };
    if (a.run === "setting") { if (p.key != null && p.value != null) applySetting(p.key, p.value); return; }
    if (a.run === "feedback") {
      const fp = a.payload as { text?: string };
      if (fp?.text) { addFeedback({ cat: guessCategory(fp.text), text: fp.text, context: { screen: "Frag Kineo" }, lang: getLang() }); void syncFeedback(); }
      return;
    }
    if (a.run === "remember") {
      const ids = [...(p.ids ?? []), ...(p.exerciseId ? [p.exerciseId] : [])].filter((x) => EXERCISES.some((e) => e.id === x));
      if (ids.length) setStore((st) => ({ ...st, blocked: p.unblock || p.forget ? st.blocked.filter((x) => !ids.includes(x)) : [...new Set([...st.blocked, ...ids])] }));
      return;
    }
    if (a.run === "readiness") {
      /* Welle 14: Tagesform aus dem Gespräch – nur die genannten Teile ändern, Muskelkater-Bereiche ergänzen */
      const rp = a.payload as ReadinessPayload;
      setStore((s) => {
        const g = { ...GYM_DEFAULT, ...s.gym, prefs: { ...GYM_DEFAULT.prefs, ...s.gym?.prefs } };
        const cur = readinessToday(g.readiness) ?? { day: todayKey(), sleep: 3 as const, muscles: 5 as const, mind: 3 as const, energy: 3 as const };
        const sore = rp.muscles && rp.muscles < 5 ? [...new Set([...(cur.sore ?? []), ...(rp.sore ?? [])])] : cur.sore;
        return { ...s, gym: withReadiness(g, { ...cur, day: todayKey(), ...(rp.sleep ? { sleep: rp.sleep } : {}), ...(rp.muscles ? { muscles: rp.muscles } : {}), ...(sore ? { sore } : {}) }) };
      });
      return;
    }
    setAssistOpen(false);
    if ((a.run === "startPlan" || a.run === "startLast") && p.routine) setView({ kind: "player", custom: p.routine });
    else if ((a.run === "startPlan" || a.run === "startLast") && p.workout) { go("tr-start"); requestStudio({ kind: "workout", workout: p.workout }); }
    else if (a.run === "quickStart") startNow(p.minutes ?? 3, { focus: p.focus, discreet: p.discreet });
    else if (a.run === "navigate" && p.to) { go(p.to as NavId); if (p.chapter) { const [n, id] = p.chapter.split(":"); if (n && id) openChapter(n, id); } }
    else if (a.run === "mode" && (p.area === "buero" || p.area === "studio")) switchMode(p.area);
    else if (a.run === "openPanel" && p.panel === "monat") setMonthStory(Array.isArray(p.ym) && p.ym.length === 2 ? [Number(p.ym[0]), Number(p.ym[1])] : "auto");
    else if (a.run === "openPanel" && p.panel === "wissen") openKb();
    else if (a.run === "openPanel" && p.panel === "quiz") openKb("quiz");
    else if (a.run === "openPanel" && p.panel === "feedback") { const fp = a.payload as { text?: string }; openFeedback({ text: fp?.text || undefined, cat: fp?.text ? guessCategory(fp.text) : undefined, context: { screen: "Frag Kineo" } }); }
    else if (a.run === "openPanel" && p.panel === "befinden") setCiOpen({ context: "week", progId: store.activeProgram?.id });
    else if (a.run === "openPanel" && p.panel === "tagesplan") { setDayPlanOpen((a.payload as { tomorrow?: boolean })?.tomorrow ? "morgen" : "heute"); }
    else if (a.run === "openPanel" && p.panel === "erholung") { go("tr-start"); requestStudio({ kind: "recovery" }); }
    else if (a.run === "openPanel" && p.panel === "studiofavs") { go("tr-uebungen"); requestStudio({ kind: "favs" }); }
    else if (a.run === "openPanel" && p.panel === "programmstory") { const run = (store.programRuns ?? []).slice(-1)[0]; if (run) setProgStory(run); else { go("fortschritt"); openChapter("fs", "erfolge"); } }
    else if (a.run === "openPanel" && p.panel === "programme") {
      if (mode === "studio") switchMode("buero");
      if (activeProg) setProgSheet(activeProg.id);
      else { go("heute"); setHeuteOpenState("pr"); window.setTimeout(() => document.getElementById("pr-h")?.scrollIntoView({ behavior: prefersReduced() ? "auto" : "smooth", block: "start" }), 300); }
    }
    else if (a.run === "openPanel" && p.panel === "programm" && p.id && PROGRAMS.some((x) => x.id === p.id)) { if (mode === "studio") switchMode("buero"); setProgSheet(p.id); }
    else if (a.run === "openExercise" && p.id) { if (p.area === "studio") go("tr-uebungen"); else { setLibRegion("alle"); setLibSel(p.id); setLibNonce((n) => n + 1); setTab("uebungen"); } }
    else if (a.run === "openBuilder") { if (p.area === "studio") { go("tr-start"); requestStudio({ kind: "builder" }); } else { if (p.ids?.length) setDraft(p.ids); setTab("uebungen"); } }
  };
  const paletteItems: PaletteItem[] = [
    { id: "go-now", group: tr("Aktionen"), label: tr("Jetzt 3 Minuten bewegen"), icon: <Zap className="size-4" />, run: quickStart },
    ...[2, 5, 10].map((m) => ({ id: `go-${m}`, group: tr("Aktionen"), label: tr("{n}-Minuten-Pause starten", { n: m }), icon: <Play className="size-4" />, run: () => startNow(m, { focus: "ganzkoerper" }) })),
    ...(["nacken", "schultern", "ruecken", "handgelenke"] as Region[]).map((r) => ({ id: `focus-${r}`, group: tr("Aktionen"), label: tr("3 Minuten für {region}", { region: regionLabel(r) }), icon: <Activity className="size-4" />, run: () => startNow(3, { focus: r }) })),
    ...NAV.map((n) => ({ id: `nav-${n.id}`, group: tr("Bereiche"), label: `${tr(n.id.startsWith("tr-") ? "Studio" : "Büro")} › ${tr(n.label)}`, icon: <n.icon className="size-4" />, run: () => go(n.id) })),
    { id: "nav-profil", group: tr("Bereiche"), label: tr("Profil"), icon: <UserRound className="size-4" />, run: () => go("profil") },
    { id: "month-story", group: tr("Aktionen"), label: tr("Monatsrückblick ansehen"), icon: <Images className="size-4" />, run: () => openMonthStory() },
    { id: "wissensbox", group: tr("Aktionen"), label: tr("Wissensbox öffnen"), icon: <Lightbulb className="size-4" />, run: () => openKb() },
    { id: "quiz", group: tr("Aktionen"), label: tr("Quiz „Stimmt das?“ starten"), keywords: "quiz wissen test stimmt", icon: <Sparkles className="size-4" />, run: () => openKb("quiz") },
    { id: "tagesplan", group: tr("Aktionen"), label: tr("Plane meinen Tag"), keywords: "tag planen tagesplan kalender pausen verteilen day plan schedule", icon: <CalendarClock className="size-4" />, run: () => setDayPlanOpen("heute") },
    { id: "feedback", group: tr("Aktionen"), label: tr("Rückmeldung geben"), keywords: "feedback rückmeldung fehler bild seite idee problem beschwerde", icon: <MessageSquarePlus className="size-4" />, run: () => openFeedback() },
    { id: "feedback-mine", group: tr("Aktionen"), label: tr("Meine Rückmeldungen ansehen"), keywords: "feedback status umgesetzt", icon: <MessageSquarePlus className="size-4" />, run: () => { setProfOpen((o) => (o.includes("prof-feedback") ? o : [...o, "prof-feedback"])); go("profil"); } },
    { id: "befinden", group: tr("Aktionen"), label: tr("Befinden eintragen (10 Sekunden)"), keywords: "befinden check-in checkin nacken ruecken augen energie wellbeing", icon: <Activity className="size-4" />, run: () => setCiOpen({ context: "week", progId: store.activeProgram?.id }) },
    ...PROGRAMS.map((pg) => ({ id: `prog-${pg.id}`, group: tr("Programme"), label: tr(pg.title), icon: <CalendarClock className="size-4" />, run: () => setProgSheet(pg.id) })),
    { id: "mode-switch", group: tr("Aktionen"), label: mode === "studio" ? tr("Zum Büro wechseln") : tr("Zum Studio wechseln"), icon: <Shuffle className="size-4" />, run: () => switchMode(mode === "studio" ? "buero" : "studio") },
    { id: "set-dark", group: tr("Einstellungen"), label: tr("Dunkles Design"), icon: <Gauge className="size-4" />, run: () => setTheme("dunkel") },
    { id: "set-light", group: tr("Einstellungen"), label: tr("Helles Design"), icon: <Gauge className="size-4" />, run: () => setTheme("hell") },
    ...B_MOTTOS.map((m) => ({ id: `bm-${m.id}`, group: tr("Einstellungen"), label: tr("Büro-Motto: {name}", { name: tr(m.label) }), icon: <Sparkles className="size-4" />, run: () => setLook({ bMotto: m.id }) })),
    ...S_MOTTOS.map((m) => ({ id: `sm-${m.id}`, group: tr("Einstellungen"), label: tr("Studio-Motto: {name}", { name: tr(m.label) }), icon: <Sparkles className="size-4" />, run: () => setLook({ sMotto: m.id }) })),
    { id: "set-lang", group: tr("Einstellungen"), label: lang === "de" ? "Switch to English" : "Auf Deutsch umstellen", icon: <Gauge className="size-4" />, run: () => setLangState(lang === "de" ? "en" : "de") },
    { id: "set-cal", group: tr("Einstellungen"), label: calOn ? tr("Kalender nicht mehr verwenden") : tr("Outlook-Kalender verwenden"), icon: <CalendarClock className="size-4" />, run: () => { setCalOn(!calOn); openChapter("bp", "woche"); setTab("planen"); } },
    { id: "help-splash", group: tr("Hilfe"), label: tr("Begrüßungsbildschirm ansehen"), icon: <Sparkles className="size-4" />, run: () => setSplash(true) },
    { id: "help-tour", group: tr("Hilfe"), label: tr("Einführungstour starten"), icon: <Sparkles className="size-4" />, run: () => setTourOpen(true) },
    { id: "help-section-tour", group: tr("Hilfe"), label: tr("Tour für diesen Bereich starten"), icon: <Compass className="size-4" />, run: startSectionTour },
    { id: "help-keys", group: tr("Hilfe"), label: tr("Tastenkürzel anzeigen"), icon: <Keyboard className="size-4" />, run: () => setKeysOpen(true) },
    { id: "assistant", group: tr("Hilfe"), label: tr("Frag Kineo"), hint: "Alt J", keywords: "assistent assistant chat frage fragen ask plan alternative erklären explain woche week", icon: <Sparkles className="size-4" />, run: () => setAssistOpen(true) },
    ...EXERCISES.map((e) => ({ id: `ex-${e.id}`, group: tr("Übungen"), label: exName(e), hint: catLabel(e.cat), keywords: `${e.de} ${e.en} ${e.regions.map((r) => regionLabel(r)).join(" ")}`, icon: <BookOpen className="size-4" />, run: () => { setLibRegion("alle"); setLibSel(e.id); setLibNonce((k) => k + 1); setTab("uebungen"); } })),
  ];

  return (
    <div className="flex min-h-screen">
      {splash && <Splash name={myName} onDone={endSplash} last={mode} stats={splashStats} day={splashDay}
        quick={(() => {
          const wd = (store.workdays?.length ? store.workdays : [1, 2, 3, 4, 5]).includes(new Date().getDay());
          const side: Mode = mode === "studio" || !wd ? "studio" : "buero";
          if (side === "buero" && blockedToday) return undefined;
          return { side, label: side === "buero" ? tr("Jetzt 3 Min bewegen") : tr("Workout starten") };
        })()} />}
      {companion.portal}
      {/* Hintergrund der jeweiligen Welt, Doppel-Band im gemeinsamen Bereich, Wischer beim Wechsel */}
      <div className={cn("mv-world-bg", studioLook ? "mv-world-studio" : "mv-world-buero")} data-m={studioLook ? look.sMotto : look.bMotto} aria-hidden="true">
        {(() => { const src = WORLD_BG[studioLook ? look.sMotto : look.bMotto]; return src ? <img key={src} src={src} alt="" decoding="async" /> : null; })()}
        <MottoLayers m={studioLook ? look.sMotto : look.bMotto} />
      </div>
      {shared && <div className="mv-shared-band" aria-hidden="true" />}
      {wipe && <div key={wipe.k} className={cn("mv-wipe", wipe.m === "studio" ? "mv-wipe-studio" : "mv-wipe-buero")} aria-hidden="true"><span>{tr(wipe.m === "studio" ? "Studio" : "Büro")}</span></div>}
      <span className="sr-only" role="status">{mode === "studio" ? tr("Studio-Modus") : tr("Büro-Modus")}</span>
      <WebWelcome onConnect={() => setConnectOpen(true)} />
      <WebConnectDialog open={connectOpen} onOpenChange={setConnectOpen} />
      <LegalDialog open={legalOpen} onOpenChange={setLegalOpen} />
      <WhatsNewDialog open={whatsNew} onOpenChange={setWhatsNew} auto />
      <OwnerGuard owner={IS_WEB ? sync.webAcc?.id : me.data?.mail} label={IS_WEB ? (sync.webAcc?.mail || sync.webAcc?.name) : me.data?.mail} onFresh={() => window.location.reload()} />
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} items={paletteItems} />
      <FeedbackHost />
      <AuszeitSheet open={auszeitOpen} onOpenChange={setAuszeitOpen} onStarted={(d) => toast.success(tr("Auszeit bis {d} – erhol dich gut. Deine Serie bleibt erhalten.", { d: d.toLocaleDateString(locale(), { weekday: "short", day: "numeric", month: "numeric" }) }))} />
      {assistSeen && <Suspense fallback={null}><AssistantPanel open={assistOpen} onOpenChange={setAssistOpen} onAction={onAssistant} name={myName} thumb={officeThumb} seed={assistSeed} /></Suspense>}
      {monthStory && <Suspense fallback={null}><MonthStory history={store.history} sessions={store.gym?.sessions ?? []} start={monthStory === "auto" ? undefined : monthStory}
        onClose={() => { setMonthStory(null); setMonthSeenV((v) => v + 1); }} /></Suspense>}
      <ProgramSheet program={PROGRAMS.find((x) => x.id === progSheet) ?? null} open={!!progSheet} onOpenChange={(v) => { if (!v) setProgSheet(null); }}
        thumb={officeThumb} name={(id) => (byId(id) ? exName(byId(id)!) : id)} done={!!progSheet && (store.programsDone ?? []).includes(progSheet)}
        active={activeProg && activeProg.id === progSheet ? { week: programWeek(store.activeProgram!) } : null}
        replaces={activeProg && activeProg.id !== progSheet ? activeProg.title : null} onStart={startProgram} />
      <KnowledgeBox open={kbOpen} onOpenChange={setKbOpen} tab={kbTab} />
      <DayPlanSheet open={!!dayPlanOpen} tomorrow={dayPlanOpen === "morgen"} onOpenChange={(v) => setDayPlanOpen(v ? "heute" : false)} calOn={calOn} web={IS_WEB} from={store.reminders.from} to={store.reminders.to} lunch={store.lunch}
        workdays={store.workdays} defaultCount={Math.min(5, Math.max(3, store.reminders.max))} len={readLen()} planBreak={planBreak} onConnect={() => setCalOn(true)} onKeep={keepDayPlan} />
      <CheckinSheet open={!!ciOpen} list={checkins} context={ciOpen?.context} progId={ciOpen?.progId ?? store.activeProgram?.id}
        progTitle={(() => { const id = ciOpen?.progId ?? store.activeProgram?.id; const pg = id ? PROGRAMS.find((x) => x.id === id) : undefined; return pg ? tr(pg.title) : undefined; })()}
        onOpenChange={(v) => { if (!v) { const then = ciOpen?.then; setCiOpen(null); if (then) window.setTimeout(() => setProgStory(then), 350); } }} />
      {progStory && <Suspense fallback={null}><ProgramStory run={progStory} history={store.history} onClose={() => setProgStory(null)} onProgram={(id) => { setProgStory(null); if (mode === "studio") switchMode("buero"); setProgSheet(id); }} /></Suspense>}
      <SpotlightTour id={tourId} brand={BRAND} onShowTab={showTab} onClose={() => { if (tourId) localStorage.setItem(tourId === "app" ? "movelet:tour" : `movelet:tour:${tourId}`, "1"); setTourId(null); }} />
      <ShortcutHelp open={keysOpen} onOpenChange={setKeysOpen} />
      {tourOffer && !tourId && !splash && (
        <div role="status" className="mv-tour-offer fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] left-1/2 z-40 flex w-[min(92vw,26rem)] -translate-x-1/2 items-center gap-3 rounded-2xl border border-line-strong bg-background/90 p-2.5 pl-3.5 shadow-2xl backdrop-blur-xl md:bottom-6 md:left-auto md:right-6 md:translate-x-0">
          <Compass className="size-5 shrink-0 text-primary" aria-hidden="true" />
          <p className="min-w-0 flex-1 text-sm leading-snug">{tourOffer === "app" ? tr("Willkommen! Lust auf einen kurzen Rundgang durch Kineo?") : tr("Neu hier? Kurze Tour durch diesen Bereich.")}</p>
          <Button size="sm" className="h-9 shrink-0" onClick={() => { setTourId(tourOffer); setTourOffer(null); }}>{tr("Zeigen")}</Button>
          <Button size="icon" variant="ghost" className="size-9 shrink-0" onClick={() => setTourOffer(null)} aria-label={tr("Schließen")}><X aria-hidden="true" /></Button>
        </div>
      )}
      {/* Navigation: Seitenleiste (Desktop) / Leiste unten (mobil) */}
      <nav ref={navRef} aria-label={tr("Bereiche")} className="mv-mainnav fixed inset-x-0 bottom-0 z-30 flex pb-[env(safe-area-inset-bottom)] border-t border-line bg-background/85 backdrop-blur-xl md:sticky md:top-0 md:h-screen md:w-[92px] md:flex-col md:items-center md:gap-1 md:border-r md:border-t-0 md:py-5">
        <div className="mb-4 hidden flex-col items-center gap-1 md:flex"><button type="button" onClick={() => setSplash(true)} title={tr("Begrüßungsbildschirm ansehen")} aria-label={tr("Begrüßungsbildschirm ansehen")} className="mv-press rounded-2xl focus-visible:outline-2 focus-visible:outline-ring"><BrandMark className="size-12" /></button><span className="mv-wordmark text-[10px] font-semibold uppercase tracking-[0.3em]">{BRAND}</span></div>
        <div className="mb-2 hidden md:block"><BetaBadge /></div>
        <div className="mb-4 hidden md:block"><ModeSwitch mode={mode} onChange={switchMode} vertical /></div>
        {mode === "buero" && <button type="button" onClick={quickStart} disabled={blockedToday} aria-describedby="quick-desc"
          className="group relative hidden min-w-0 flex-1 flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold text-foreground dark:text-primary focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 md:mb-4 md:flex md:w-[76px] md:flex-none md:rounded-xl md:py-3">
          <span className="mv-now-btn grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground shadow-[0_0_28px_-4px_var(--primary)] transition-transform group-hover:scale-105">
            <Play className="size-5 translate-x-px" fill="currentColor" aria-hidden="true" />
          </span>
          {tr("Jetzt")}
          <span id="quick-desc" className="sr-only">{quickFocus !== "ganzkoerper" ? tr("Startet sofort eine 3-Minuten-Pause mit Fokus {focus}.", { focus: regionLabel(quickFocus) }) : tr("Startet sofort eine 3-Minuten-Pause.")}</span>
        </button>}
        {ind && <span aria-hidden="true" className="mv-nav-ind pointer-events-none absolute left-0 top-0 rounded-xl border border-primary/60 bg-primary/15" style={{ width: ind.w, height: ind.h, transform: `translate(${ind.x}px, ${ind.y}px)` }} />}
        {navItems.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" data-tour={`nav-${id}`} onClick={() => go(id)} aria-current={navTab === id ? "page" : undefined}
            title={id === "profil" ? tr("Gemeinsam für Büro & Studio") : undefined}
            className={cn(id === "profil" && "md:mt-3 md:border-t md:border-line md:pt-4", "group relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium focus-visible:outline-2 focus-visible:outline-ring md:w-[76px] md:flex-none md:rounded-xl md:py-3",
              navTab === id ? "text-foreground" : "text-foreground/75 hover:text-foreground")}>
            <span className={cn("mv-nav-icon relative grid size-10 place-items-center rounded-xl transition-colors", navTab === id ? "text-primary" : "group-hover:bg-glass-strong")}>
              {id === "profil" ? <span className="mv-dual-ring size-8"><span><Icon className="size-4" aria-hidden="true" /></span></span> : <Icon className="size-5" aria-hidden="true" />}
            </span>
            <span className="max-w-full truncate px-0.5">{tr(label)}</span>
            {id === "profil" && <span className="hidden text-[11px] font-semibold uppercase tracking-wider text-foreground/75 md:block">{tr("Gemeinsam")}</span>}
          </button>
        ))}
        <button type="button" onClick={() => setAssistOpen(true)} aria-keyshortcuts="Alt+J" aria-label={tr("Frag Kineo")} title={tr("Frag Kineo (Alt J)")}
          className="mt-2 hidden flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-semibold text-foreground/85 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring md:flex md:w-[76px]">
          <span className="mv-ask-btn grid size-10 place-items-center rounded-full border border-primary/50 bg-[#07080f]"><KineoCore size={30} /></span>
          {tr("Frag Kineo")}
        </button>
        <button type="button" data-tour="tour-btn" onClick={startSectionTour} aria-label={tr("Tour für diesen Bereich starten")}
          className="mt-auto hidden flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-medium text-foreground/70 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring md:flex md:w-[76px]">
          <span className="grid size-9 place-items-center rounded-xl border border-line bg-glass"><Compass className="size-4" aria-hidden="true" /></span>
          {tr("Tour")}
        </button>
        <button type="button" data-tour="palette" onClick={() => setPaletteOpen(true)} aria-keyshortcuts="Control+K Meta+K" aria-label={tr("Befehlspalette öffnen")}
          className="mt-1 hidden flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-medium text-foreground/70 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring md:flex md:w-[76px]">
          <span className="grid size-9 place-items-center rounded-xl border border-line bg-glass"><Search className="size-4" aria-hidden="true" /></span>
          <kbd className="font-sans">Ctrl K</kbd>
        </button>
      </nav>

      <div id="arbeitsbereich" tabIndex={-1} className="mv-grid min-w-0 flex-1 px-4 pb-36 pt-5 outline-none md:mx-auto md:w-full md:max-w-[1180px] md:px-6 md:pb-8">
        <div className="mb-4 flex items-center justify-between gap-3 md:hidden">
          <button type="button" onClick={() => setSplash(true)} aria-label={tr("Begrüßungsbildschirm ansehen")} className="mv-press flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-ring"><BrandMark className="size-8" /><span className="mv-wordmark hidden text-[10px] font-semibold uppercase tracking-[0.3em] min-[420px]:inline">{BRAND}</span></button>
          <div className="flex items-center gap-2">
            <ModeSwitch mode={mode} onChange={switchMode} />
            <button type="button" onClick={() => setAssistOpen(true)} aria-label={tr("Frag Kineo")}
              className="mv-askorb grid size-11 shrink-0 place-items-center rounded-full border border-primary/40 bg-[#07080f] focus-visible:outline-2 focus-visible:outline-ring"><KineoCore size={30} /></button>
            <button type="button" onClick={startSectionTour} aria-label={tr("Tour für diesen Bereich starten")}
              className="mv-chrome-btn grid size-11 shrink-0 place-items-center rounded-full border border-line bg-glass text-foreground/80 focus-visible:outline-2 focus-visible:outline-ring"><Compass className="size-4" aria-hidden="true" /></button>
          </div>
        </div>
        {/* Sicherungs-Hinweis (Web) nur auf den Startseiten und im Profil – nicht über jeder Seite */}
        {IS_WEB && !splash && (tab === "heute" || tab === "profil" || (tab === "training" && trainSub === "start")) && (
          <WebCareBanner syncOn={sync.on} needLogin={sync.needLogin} onConnect={() => setConnectOpen(true)} onBackup={() => saveBackup(store)}
            items={store.history.length + (store.gym?.sessions.length ?? 0) + (store.gym?.tests?.length ?? 0) + (store.gym?.body?.length ?? 0)} />
        )}
        {/* Android-Zurück auf einem anderen Reiter führt zum Start des Bereichs – erst dort verlässt „Zurück“ die App */}
        <BackToStart enabled={!splash && navTab !== (mode === "studio" ? "tr-start" : "heute")} onHome={() => go(mode === "studio" ? "tr-start" : "heute")} />
        {/* Am Monatsanfang: der Vormonat als Story (einmal, ausblendbar) */}
        {!splash && teaser && (tab === "heute" || (tab === "training" && trainSub === "start")) && (
          <div className="mb-4"><MonthTeaser ym={teaser} onOpen={() => setMonthStory(teaser)} onDismiss={() => { markMonthSeen(teaser[0], teaser[1]); setMonthSeenV((v) => v + 1); }} /></div>
        )}
        <div key={tab} className="mv-enter">
        {seen.includes("heute") && (
          <KeepAlive mode={tab === "heute" ? "visible" : "hidden"}>
          <div className="space-y-5">
          <section aria-label={tr("Tagesstatus")} className="mv-bento grid grid-cols-2 gap-3 lg:grid-cols-3">
            {/* Hauptzelle: Sitzzeit + direkter Start */}
            <div data-tour="hero" className="mv-glow-card mv-hero relative isolate col-span-2 flex flex-col gap-4 overflow-hidden rounded-3xl border border-line bg-glass p-5 lg:row-span-2 md:p-6 lg:grid lg:grid-cols-[auto_minmax(0,1fr)] lg:content-center lg:gap-x-9 lg:gap-y-5 lg:px-8 lg:py-7">
              {/* Lebendiger Himmel: Farben der Tageszeit, langsam ziehend (ruhig auf Tablet/Handy) */}
              <span className="mv-hero-sky pointer-events-none absolute inset-0" data-part={dayPart(new Date(minuteTick).getHours())} aria-hidden="true"><i /><i /><i /></span>
              <span className={cn("pointer-events-none absolute -right-16 -top-20 size-64 rounded-full opacity-25 blur-3xl transition-colors duration-700", sitMin >= 60 && inWork ? "bg-danger-fg" : sitMin >= 45 && inWork ? "bg-[var(--mv-warn)]" : "bg-primary")} aria-hidden="true" />
              <div className="lg:col-start-2 lg:row-start-1 lg:self-end">
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-foreground/70">{new Date().toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" })}</p>
                <h1 className="mt-0.5 text-2xl font-semibold tracking-tight md:text-3xl">{myName ? tr(`${greet}, {name}`, { name: myName }) : tr(greet)}</h1>
                {auszeit.active ? (
                  <div className="mv-auszeit mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-2xl border border-[var(--mv-accent2)]/50 bg-[var(--mv-accent2)]/10 px-3 py-2 text-sm" role="status">
                    <Moon className="size-4 shrink-0 text-[var(--mv-accent2)]" aria-hidden="true" />
                    <span className="min-w-0 flex-1"><span className="font-semibold">{tr("Auszeit bis {d}", { d: new Date(`${auszeit.active.to}T12:00:00`).toLocaleDateString(locale(), { weekday: "short", day: "numeric", month: "numeric" }) })}</span> · {tr("deine Serie bleibt, Kineo erinnert nicht.")}</span>
                    <Button variant="ghost" size="sm" className="h-9 rounded-lg" onClick={() => { endAuszeit(); toast.success(tr("Willkommen zurück! Heute reicht eine kurze Pause.")); }}>{tr("Auszeit beenden")}</Button>
                  </div>
                ) : auszeit.back ? (
                  <p className="mt-2 flex items-center gap-2 text-sm text-foreground/85" role="status"><Sparkles className="size-4 shrink-0 text-primary" aria-hidden="true" />{tr("Schön, dass du wieder da bist – heute reicht eine kurze Pause.")}</p>
                ) : null}
              </div>
              <div className="flex flex-1 flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-5 lg:contents">
                <div className="flex items-center gap-4 sm:contents">
                <div className={cn("shrink-0 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-center", sitMin >= 60 && inWork && "mv-sit-alert rounded-full")}>
                  <SitDial minutes={sitMin} active={inWork} size={phone ? 120 : 196}>
                    <Hourglass className="mx-auto size-3.5 text-foreground/70" aria-hidden="true" />
                    <span className="mv-dial-num block font-semibold leading-none tabular-nums">{inWork ? sitMin : "–"}</span>
                    <span className="mt-1 block text-[11px] leading-tight text-foreground/75">{tr("Min")}<br />{tr("ohne Bewegung")}</span>
                  </SitDial>
                </div>
                <p className="min-w-0 flex-1 text-[15px] leading-snug sm:hidden">{sitText}</p>
                </div>
                <div className="min-w-0 flex-1 space-y-3 lg:col-start-2 lg:row-start-2 lg:self-start">
                  <p className="hidden text-[15px] leading-snug sm:block" aria-live="polite">{sitText}</p>
                  {gymBridge && inWork && <p className="text-xs text-foreground/75">{gymBridge.text}</p>}
                  <div className="grid gap-2 sm:flex sm:flex-wrap">
                    <Button className="mv-cta h-12 w-full rounded-xl text-base sm:h-11 sm:w-auto sm:text-sm" disabled={blockedToday} onClick={quickStart}><span className="mv-shine" aria-hidden="true" /><Play aria-hidden="true" />{tr("Jetzt 3 Min bewegen")}</Button>
                    <div className="grid grid-cols-2 gap-2 sm:contents">
                      <Button variant="outline" className="h-11 rounded-xl px-2 sm:px-4" disabled={blockedToday} onClick={() => startNow(2, { discreet: true })}><Eye aria-hidden="true" /><span className="sm:hidden">{tr("Diskret · 2 Min")}</span><span className="hidden sm:inline">{tr("Im Meeting · 2 Min diskret")}</span></Button>
                      <Button variant="ghost" className="h-11 rounded-xl border border-line px-2 sm:border-transparent sm:px-4" disabled={blockedToday} onClick={startPuls}><Zap aria-hidden="true" /><span className="sm:hidden">{tr("Puls · 3 Min")}</span><span className="hidden sm:inline">{tr("Kreislauf-Kick · 3 Min")}</span></Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            {/* Tagesringe */}
            <div data-tour="rings" className="mv-glow-card col-span-2 flex flex-col gap-2 rounded-3xl border border-line bg-glass p-4 sm:col-span-1">
              <Eyebrow>{tr("Tagesringe")}</Eyebrow>
              <DayRings size={108} rings={[
                { key: "pausen", label: tr("Bewegungspausen"), value: todayDone.length, goal: Math.max(2, Math.ceil(store.weeklyGoal / Math.max(1, store.workdays.length))), unit: "", color: "var(--primary)",
                  hint: tr("Pausen heute – das Tagesziel ergibt sich aus deinem Wochenziel.") },
                { key: "puls", label: tr("Puls-Snacks"), value: Math.min(3, pulsToday), goal: 3, unit: "", color: "#ff7a3d",
                  hint: tr("Kurze, zügige Belastungen – etwa 3 pro Tag sind ein gutes Ziel.") },
                { key: "min", label: tr("Aktive Minuten"), value: activeMin, goal: 30, unit: tr("Min"), color: "var(--mv-accent2)",
                  hint: tr("Minuten aus Pausen und Training zusammen – 30 am Tag entsprechen rund 150 pro Woche.") },
              ]} />
              <p className="flex items-center gap-1.5 text-xs text-foreground/80" title={tr("Schätzung nach MET-Werten (Compendium of Physical Activities), ±20 %")}>
                <Flame className="size-3.5 shrink-0 text-[#ff7a3d]" aria-hidden="true" />
                <span><span className="text-base font-semibold tabular-nums text-foreground">≈ {kcalToday}</span> {tr("kcal heute in Bewegung")}</span>
              </p>
              <div data-tour="week-cell" className="mt-auto space-y-1.5 border-t border-line pt-2.5">
                <p className="flex items-baseline justify-between gap-2 text-xs text-foreground/80">
                  <span>{tr("Woche")} <span className="text-base font-semibold tabular-nums text-foreground">{week.length}</span> / {store.weeklyGoal}</span>
                  <span className="flex items-center gap-1"><Flame className="size-3.5 text-primary" aria-hidden="true" />{tn(streak, "{n} Tag Serie", "{n} Tage Serie")}</span>
                </p>
                <div className="h-1.5 overflow-hidden rounded-full bg-track" role="progressbar" aria-valuemin={0} aria-valuemax={store.weeklyGoal} aria-valuenow={Math.min(week.length, store.weeklyGoal)} aria-label={tr("Wochenziel")}>
                  <div className="h-full rounded-full bg-primary transition-[width] duration-700" style={{ width: `${Math.min(100, (week.length / Math.max(1, store.weeklyGoal)) * 100)}%` }} />
                </div>
                {!auszeit.active && (
                  <button type="button" onClick={() => setAuszeitOpen(true)} className="mv-hit flex min-h-10 items-center gap-1.5 text-xs font-medium text-foreground/75 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
                    <Moon className="size-3.5" aria-hidden="true" />{tr("Urlaub oder krank? Auszeit nehmen")}
                  </button>
                )}
              </div>
            </div>
            {/* Nächste Lücke */}
            <button data-tour="gap-cell" type="button" onClick={() => { openChapter("bp", "heute"); setTab("planen"); }} className="mv-glow-card col-span-2 flex flex-col gap-2 rounded-3xl border border-primary/40 bg-glass p-4 text-left focus-visible:outline-2 focus-visible:outline-ring sm:col-span-1">
              {/* Mit Kalender: nächste freie Lücke; ohne: nächste geplante Pause aus den Erinnerungen (wie auf der Tageslinie) */}
              <Eyebrow>{calOn ? tr("Nächste Lücke") : tr("Nächste Pause")}</Eyebrow>
              <p className="text-2xl font-semibold tabular-nums">{nextSlot ? cHm(nextSlot.start) : calOn ? tr("keine mehr")
                : auszeit.active ? tr("Auszeit") : cInWork && cNext && cNext <= cEnd ? cHm(Math.max(cNext, minuteTick)) : dayLine.workday && minuteTick < cStart ? tr("ab {t}", { t: cHm(cStart) }) : tr("Feierabend")}</p>
              <p className="mt-auto flex items-center gap-1 text-xs text-primary"><CalendarClock className="size-3.5" aria-hidden="true" />{tr("Zur Tageslinie")}</p>
            </button>
          </section>
          {activeProg && (() => {
              const ap = store.activeProgram!, wk = Math.min(programWeek(ap), activeProg.weeks), done = sessionsThisWeek(ap), ph = phaseFor(activeProg, wk);
              const sess = sessionRoutine(activeProg, wk, input, posMode);
              const total = activeProg.weeks * activeProg.perWeek, all = ap.sessions.length;
              const thumbs = sess.routine.items.slice(0, 6).map((it) => ({ id: it.ex.id, src: officeThumb(it.ex.id), name: exName(it.ex) }));
              /* Programm-Cockpit (Welle 11): Gesamtfortschritt · heutige Einheit · Befinden – drei klare Zonen */
              return (
                <Panel data-tour="prog-cockpit" className="mv-cockpit relative overflow-hidden p-4 sm:p-5">
                  <span className="pointer-events-none absolute -right-10 -top-12 size-44 rounded-full opacity-30 blur-3xl" style={{ background: activeProg.glow }} aria-hidden="true" />
                  <div className="grid gap-4 lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,20rem)] lg:items-center">
                    <div className="flex items-center gap-4">
                      <ProgRing done={all} total={total} glow={activeProg.glow} label={tr("{a} von {b} Einheiten im Programm", { a: all, b: total })}>
                        <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground/70">{tr("Woche")}</span>
                        <span className="block text-2xl font-bold leading-none tabular-nums">{wk}<span className="text-sm font-medium text-foreground/60">/{activeProg.weeks}</span></span>
                      </ProgRing>
                      <div className="min-w-0 space-y-1 lg:hidden">
                        <Eyebrow>{tr("Dein Programm")}</Eyebrow>
                        <p className="text-lg font-semibold leading-tight tracking-tight">{tr(activeProg.title)}</p>
                      </div>
                    </div>
                    <div className="min-w-0 space-y-2">
                      <div className="hidden lg:block"><Eyebrow>{tr("Dein Programm")} · {tr("Woche {a} von {b}", { a: wk, b: activeProg.weeks })}</Eyebrow><p className="text-xl font-semibold tracking-tight">{tr(activeProg.title)}</p></div>
                      <p className="text-sm text-foreground/80">{tr(ph.note)}</p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                        <div className="flex items-center gap-1.5" role="img" aria-label={tr("{a} von {b} Pausen diese Woche", { a: done, b: activeProg.perWeek })}>
                          {Array.from({ length: activeProg.perWeek }, (_, k) => <span key={k} className={cn("h-2 w-5 rounded-full", k < done ? "bg-primary shadow-[0_0_10px_var(--primary)]" : "bg-track")} />)}
                          <span className="ml-1.5 text-xs tabular-nums text-foreground/75">{done}/{activeProg.perWeek} {tr("diese Woche")}</span>
                        </div>
                        <span className="mv-cockpit-strip flex shrink-0 -space-x-2" aria-hidden="true">
                          {thumbs.map((x, k) => x.src ? <img key={x.id} src={x.src} alt="" loading="lazy" decoding="async" className="size-8 rounded-full border-2 border-background object-cover" style={{ animationDelay: `${k * 70}ms` }} /> : null)}
                        </span>
                      </div>
                      {sess.skipped.length > 0 && <p className="text-xs text-foreground/75">{tr("Passend zu deinen Bedingungen ausgelassen: {list}", { list: sess.skipped.map((e) => exName(e)).join(", ") })}</p>}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <Button className="mv-cta h-12 rounded-xl" disabled={blockedToday || sess.routine.items.length < 2} onClick={() => setView({ kind: "player", custom: sess.routine, programId: activeProg.id })}>
                          <span className="mv-shine" aria-hidden="true" /><Play aria-hidden="true" />{tr("Pause starten")} · {fmt(sess.routine.totalSecs)}
                        </Button>
                        <Button variant="ghost" size="sm" className="h-10" onClick={() => setProgSheet(activeProg.id)}><Eye aria-hidden="true" />{tr("Ablauf")}</Button>
                        <Button variant="ghost" size="sm" className="h-10" onClick={() => setStore((s) => ({ ...s, activeProgram: null }))}>{tr("Programm beenden")}</Button>
                      </div>
                    </div>
                    <CheckinMini list={checkins} start={ap.start} onOpen={() => setCiOpen({ context: "week", progId: activeProg.id })} />
                  </div>
                </Panel>
              );
            })()}
          {(justEnded || upcoming) && (
            <div role="status" className="flex flex-wrap items-center gap-3 rounded-2xl border border-[var(--mv-warn)]/60 bg-[var(--mv-warn)]/10 px-4 py-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--mv-warn)]/20 text-warn" aria-hidden="true"><Users className="size-5" /></span>
              <p className="min-w-0 flex-1 text-sm">
                {justEnded
                  ? tr("Du hattest gerade {dur} Termine am Stück. Jetzt 3 Minuten aufstehen und den Brustkorb öffnen?", { dur: durLabel(justEnded.end - justEnded.start) })
                  : tr("Heute ab {time} Uhr: {dur} Termine am Stück. Plane direkt davor oder danach eine kurze Pause ein.", { time: new Date(upcoming!.start).toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" }), dur: durLabel(upcoming!.end - upcoming!.start) })}
              </p>
              {justEnded
                ? <Button className="mv-cta h-10" disabled={blockedToday} onClick={() => setView({ kind: "player", custom: generate({ ...input, minutes: afterMeeting.minutes, focus: afterMeeting.focus, energy: afterMeeting.energy, seed: Math.floor(Math.random() * 1e6) }) })}><span className="mv-shine" aria-hidden="true" /><Play aria-hidden="true" />{tr("3 Min starten")}</Button>
                : <Button variant="outline" className="h-10" onClick={() => { openChapter("bp", "heute"); setTab("planen"); }}><CalendarClock aria-hidden="true" />{tr("Im Planer ansehen")}</Button>}
            </div>
          )}
          {(() => {
            /* Steuerzentrale: je Bereich genau ein nächster Schritt */
            const hm = (ms: number) => new Date(ms).toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" });
            const td = weekBoard.today;
            const ev = Object.keys(store.gym?.events ?? {}).map(Number).filter((ms) => new Date(ms).toDateString() === new Date().toDateString()).sort((a, b) => a - b)[0];
            const st = td.studio > 0 ? { title: tr("Workout erledigt"), sub: tr("{m} Min im Studio – gute Erholung!", { m: td.studioMin }), cta: tr("Ansehen") }
              : ev ? { title: tr("Workout um {t}", { t: hm(ev) }), sub: tr("Im Kalender eingetragen"), cta: tr("Vorbereiten") }
                : td.kind === "studio-plan" ? { title: tr("Workout geplant"), sub: tr("Heute laut Wochenplan"), cta: tr("Workout starten") }
                  : td.kind === "studio-tipp" ? { title: tr("Heute passt ein Workout"), sub: tr("{n} von {g} diese Woche geschafft", { n: weekBoard.studioDone, g: weekBoard.studioGoal }), cta: tr("Workout starten") }
                    : { title: tr("Studio-frei"), sub: tr("Erholung – Bewegungspausen reichen heute"), cta: tr("Zum Studio") };
            return (
              <section aria-label={tr("Als Nächstes")} className="grid gap-2">
                <button type="button" onClick={() => go("tr-start")} className="mv-scope-studio mv-press flex min-h-14 items-center gap-3 rounded-2xl border px-3 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-ring">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--mv-studio-deep)] text-white" aria-hidden="true"><Dumbbell className="size-5" /></span>
                  <span className="min-w-0 flex-1"><span className="block text-[11px] font-semibold uppercase tracking-wider opacity-80">{tr("Studio")} · {tr("Heute")}</span><span className="block truncate font-semibold text-foreground">{st.title}</span><span className="block truncate text-xs text-foreground/75">{st.sub}</span></span>
                  <span className="hidden shrink-0 text-xs font-semibold sm:inline">{st.cta}</span><ChevronRight className="size-5 shrink-0 opacity-70" aria-hidden="true" />
                </button>
              </section>
            );
          })()}
          {/* Damit Kineo dich erreicht, während du in der Arbeit versunken bist – nur am Rechner sinnvoll (schwebt über Outlook/Teams) */}
          {(companion.active || (companion.supported && devKind !== "phone")) && <section aria-label={tr("Pausen-Begleiter")} className={cn("mv-scope-buero flex flex-wrap items-center gap-3 rounded-2xl border px-3 py-2.5", companion.active ? "border-line bg-glass" : "border-[var(--mv-buero)]/50 bg-[color-mix(in_oklab,var(--mv-buero)_12%,transparent)]")}>
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--mv-buero)]/15 text-[var(--mv-buero-ink)]" aria-hidden="true"><PictureInPicture2 className="size-5" /></span>
            <div className="min-w-[12rem] flex-1">
              <p className="font-semibold leading-tight">{companion.active ? tr("Begleiter ist angeheftet") : tr("Pausen-Begleiter anheften")}</p>
              <p className="text-xs text-foreground/75">{companion.active ? tr("Er bleibt über Outlook, Teams & Co. sichtbar und leuchtet, wenn es Zeit ist.") : tr("Ein kleines Fenster bleibt über allen Programmen sichtbar und meldet sich im richtigen Moment – du musst an nichts denken.")}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" aria-pressed={nudgeCfg.sound} onClick={() => { void unlockSound(); setNudgeCfg({ sound: !nudgeCfg.sound }); }} className={cn("flex h-9 items-center gap-1.5 rounded-lg border border-line px-2.5 text-xs font-medium", nudgeCfg.sound ? "bg-fill text-foreground" : "text-foreground/70")}>{nudgeCfg.sound ? <Volume2 className="size-3.5" aria-hidden="true" /> : <VolumeX className="size-3.5" aria-hidden="true" />}{tr("Ton")}</button>
              {!IS_WEB && (<button type="button" aria-pressed={nudgeCfg.teams} onClick={() => { const v = !nudgeCfg.teams; setNudgeCfg({ teams: v }); if (v) void teamsPing(tr("Ab jetzt kommt hier ein kurzer Hinweis, wenn eine Pause fällig ist."), true); }} className={cn("flex h-9 items-center gap-1.5 rounded-lg border border-line px-2.5 text-xs font-medium", nudgeCfg.teams ? "bg-fill text-foreground" : "text-foreground/70")}><Send className="size-3.5" aria-hidden="true" />{tr("Teams-Hinweis")}</button>)}
              {companion.active
                ? <Button variant="outline" className="h-9" onClick={companion.close}>{tr("Lösen")}</Button>
                : <Button className="h-9 bg-[var(--mv-buero-deep)] text-white hover:bg-[var(--mv-buero-deep)]/90" onClick={() => void openCompanion()}><PictureInPicture2 aria-hidden="true" />{tr("Anheften")}</Button>}
            </div>
          </section>}
          <section aria-labelledby="qs-h" className="rounded-3xl border border-line bg-glass">
            <h2 id="qs-h" className="m-0">
              <button type="button" aria-expanded={qsOpen} aria-controls="qs-body" onClick={() => toggleHeute("qs")}
                className="flex w-full items-center justify-between gap-3 rounded-3xl px-4 py-3.5 text-left focus-visible:outline-2 focus-visible:outline-ring">
                <span className="flex min-w-0 items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#ff7a3d]/15 text-[#ff7a3d]" aria-hidden="true"><Zap className="size-4" /></span>
                  <span className="min-w-0">
                    <span className="block font-semibold">{tr("Schnellstart")}</span>
                    <span className="block truncate text-xs font-normal text-foreground/75">{[tn(PRESETS.length, "{n} fertige Pause", "{n} fertige Pausen"), store.customRoutines.length ? tn(store.customRoutines.length, "{n} eigene", "{n} eigene") : "", tr("Ein Tipp, sofort los")].filter(Boolean).join(" · ")}</span>
                  </span>
                </span>
                <ChevronDown className={cn("size-5 shrink-0 transition-transform", qsOpen && "rotate-180")} aria-hidden="true" />
              </button>
            </h2>
            {qsOpen && <div id="qs-body" className="mv-chapter-in border-t border-line p-3 md:p-4">
            <HScroll as="ul" className="-mx-1 gap-3 px-1 pb-2">
              {PRESETS.map((pr) => (
                <li key={pr.id} className="w-[176px] shrink-0">
                  <button type="button" disabled={blockedToday} onMouseMove={tilt} onMouseLeave={untilt}
                    onClick={() => setView({ kind: "player", custom: generate({ ...input, minutes: pr.minutes, focus: pr.focus, energy: pr.energy, posMode: pr.posMode ?? input.posMode, discreet: pr.discreet, goal: pr.goal, seed: Math.floor(Math.random() * 1e6),
                      ...(pr.goal === "power" ? { intensity: 3 as const, experience: Math.min(3, input.experience + 1) as 1 | 2 | 3 } : {}) }) })}
                    className="mv-tilt mv-glow-card group relative flex h-full w-full flex-col gap-1.5 overflow-hidden rounded-2xl border border-line bg-glass p-3.5 text-left focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50">
                    <span className="absolute -right-6 -top-6 size-20 rounded-full opacity-40 blur-2xl transition-opacity group-hover:opacity-80" style={{ background: pr.glow }} aria-hidden="true" />
                    <span className="grid size-10 place-items-center rounded-xl text-white" style={{ background: pr.glow }} aria-hidden="true"><pr.icon className="size-5" /></span>
                    <span className="font-semibold leading-tight">{tr(pr.title)}</span>
                    <span className="line-clamp-2 text-xs text-foreground/80">{tr(pr.desc)}</span>
                    <span className="mt-auto text-xs font-medium tabular-nums text-primary">{pr.minutes} {tr("Min")} · {regionLabel(pr.focus)}</span>
                  </button>
                </li>
              ))}
              {store.customRoutines.map((cr) => (
                <li key={cr.id} className="w-[176px] shrink-0">
                  <button type="button" disabled={blockedToday} onMouseMove={tilt} onMouseLeave={untilt}
                    onClick={() => setView({ kind: "player", custom: buildCustomRoutine(cr.ids, posMode) })}
                    className="mv-tilt mv-glow-card relative flex h-full w-full flex-col gap-1.5 rounded-2xl border border-[var(--mv-accent2)]/40 bg-glass p-3.5 text-left focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50">
                    <span className="grid size-10 place-items-center rounded-xl bg-[var(--mv-accent2)]/20 text-[var(--mv-accent2)]" aria-hidden="true"><Heart className="size-5" /></span>
                    <span className="font-semibold leading-tight">{cr.name}</span>
                    <span className="text-xs text-foreground/80">{tr("Eigene Pause")} · {tn(cr.ids.length, "{n} Übung", "{n} Übungen")}</span>
                    <span className="mt-auto text-xs font-medium tabular-nums text-[var(--mv-accent2)]">{fmt(buildCustomRoutine(cr.ids, posMode).totalSecs)}</span>
                  </button>
                </li>
              ))}
            </HScroll>
            </div>}
          </section>
          <section aria-labelledby="own-h" className="mv-fold rounded-3xl border border-line bg-glass">
            <h2 id="own-h" className="m-0">
              <button type="button" aria-expanded={buildOpen} aria-controls="own-body" onClick={() => toggleHeute("own")}
                className="flex w-full items-center justify-between gap-3 rounded-3xl px-4 py-3.5 text-left focus-visible:outline-2 focus-visible:outline-ring">
                <span className="flex min-w-0 items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary" aria-hidden="true"><SlidersHorizontal className="size-4" /></span>
                  <span className="min-w-0">
                    <span className="block font-semibold">{tr("Eigene Pause zusammenstellen")}</span>
                    <span className="block truncate text-xs font-normal text-foreground/75">{`${minutes} ${tr("Min")} · ${regionLabel(focus)} · ${tr(POS_LABEL[posMode])} · ${tn(routine.items.length, "{n} Übung", "{n} Übungen")}`}</span>
                  </span>
                </span>
                <ChevronDown className={cn("size-5 shrink-0 transition-transform", buildOpen && "rotate-180")} aria-hidden="true" />
              </button>
            </h2>
            {buildOpen && <div id="own-body" className="border-t border-line p-3 md:p-4">
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
            <section aria-labelledby="seq-h" className="min-w-0 space-y-4">
              <div className="dark relative text-foreground">
                {pv && <Stage ex={pv.ex} seated={seatedFor(pv.ex, posMode, pv.pos)} className="h-[52vh] min-h-[380px]" />}
                {pv && (
                  <div className="pointer-events-none absolute left-5 top-5 max-w-[75%]">
                    <Eyebrow>{tr("Vorschau")} · {tr("Übung {a} von {b}", { a: Math.min(preview, routine.items.length - 1) + 1, b: routine.items.length })}</Eyebrow>
                    <p className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">{exName(pv.ex)}</p>
                    <p className="mt-2 flex flex-wrap gap-1.5">{pv.why.map((w) => <span key={w} className="rounded-full border border-line-strong bg-black/40 px-2.5 py-0.5 text-xs backdrop-blur">{genText(w)}</span>)}</p>
                  </div>
                )}
              </div>

              <div className="flex items-end justify-between gap-3">
                <h2 id="seq-h" className="mv-section-title">{tr("Ablauf")}</h2>
                <span className="text-sm tabular-nums text-foreground/80">{tn(routine.items.length, "{n} Übung", "{n} Übungen")} · {fmt(routine.totalSecs)}</span>
              </div>
              <div className="flex h-2 w-full gap-0.5 overflow-hidden rounded-full" role="img" aria-label={`${tr("Zeitleiste")}: ${routine.items.map((x) => `${exName(x.ex)} ${fmt(x.secs)}`).join(", ")}`}>
                {routine.items.map((x, k) => (
                  <div key={k} className={cn("mv-seg h-full", x.role === "haupt" ? "bg-primary" : "bg-fill", k === preview && "ring-2 ring-white")} style={{ flex: x.total }} />
                ))}
              </div>
              <HScroll as="ol" className="-mx-1 gap-3 px-1 pb-2">
                {routine.items.map((x, k) => (
                  <li key={`${x.ex.id}-${k}`} className="w-[190px] shrink-0">
                    <div onMouseMove={tilt} onMouseLeave={untilt} className={cn("mv-tilt group relative h-full rounded-2xl border p-3",
                      k === preview ? "border-primary/80 bg-primary/10 shadow-[0_0_30px_-12px_var(--primary)]" : "border-line bg-glass hover:border-line-strong")}>
                      <button type="button" onClick={() => setPreview(k)} aria-current={k === preview ? "true" : undefined}
                        className="block w-full text-left focus-visible:outline-2 focus-visible:outline-ring">
                        <span className="flex items-center justify-between text-xs tabular-nums">
                          <span className="font-semibold text-foreground/80">{String(k + 1).padStart(2, "0")}</span>
                          <span className={cn("rounded-full px-2 py-0.5 font-medium", x.role === "haupt" ? "bg-primary/20 text-foreground" : "bg-track")}>{tr(ROLE_LABEL[x.role])}</span>
                        </span>
                        <span className="mt-3 line-clamp-2 block min-h-[2.5rem] font-medium leading-tight">{exName(x.ex)}</span>
                        {effectOf(x.ex.id) && <span className="mt-1 block truncate text-[11px] font-medium text-primary">{tr(effectOf(x.ex.id)!.label)}</span>}
                        <span className="mt-2 block text-sm tabular-nums text-foreground/80">{fmt(x.secs)}{x.ex.bilateral ? ` · ${tr("beidseitig")}` : ""}</span>
                      </button>
                      <Button variant="ghost" size="sm" className="mt-2 h-8 px-2 text-xs" onClick={() => {
                        const alt = alternative(routine, k, input, false);
                        if (alt) { setSwaps((s) => ({ ...s, [k]: alt })); setPreview(k); } else toast(tr("Keine passende Alternative gefunden."));
                      }}><RotateCcw aria-hidden="true" />{tr("Tauschen")}</Button>
                    </div>
                  </li>
                ))}
              </HScroll>
            </section>

            <Panel as="section" aria-labelledby="cfg-h" className="space-y-5 self-start p-5 xl:sticky! xl:top-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Eyebrow>{tr("Deine Pause")}</Eyebrow>
                  {streak > 0 && <span className="flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-medium"><Flame className="size-3.5 text-primary" aria-hidden="true" />{tn(streak, "{n} Tag Serie", "{n} Tage Serie")}</span>}
                </div>
                {calOn && todaySlots[0] && (
                  <button type="button" onClick={() => { openChapter("bp", "heute"); setTab("planen"); }} className="mt-2 flex items-center gap-1.5 rounded-full border border-line bg-glass px-2.5 py-1 text-xs font-medium focus-visible:outline-2 focus-visible:outline-ring">
                    <CalendarClock className="size-3.5 text-[var(--mv-accent2)]" aria-hidden="true" />
                    {tr("Nächste freie Lücke {time}", { time: new Date(todaySlots[0].start).toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" }) })}
                  </button>
                )}
                <h2 id="cfg-h" className="mv-gradient-text mt-1 text-2xl font-semibold tracking-tight">{returning ? tr("Schön, dass du da bist. Starten wir leicht.") : tr("Bereit für Bewegung?")}</h2>
              </div>
              <div className="flex flex-wrap gap-1.5" aria-label={tr("Aktuelle Einstellungen")}>
                {[`${minutes} ${tr("Min")}`, regionLabel(focus), tr(POS_LABEL[posMode]), tr(INT_LABEL[intensity]), tr({ erschoepft: "Erschöpft", normal: "Normal", munter: "Munter" }[energy])].map((c) => (
                  <span key={c} className="rounded-full border border-line bg-glass px-2.5 py-1 text-xs font-medium">{c}</span>
                ))}
              </div>
              <details className="group rounded-xl border border-line bg-sunken" open={tuneOpen} onToggle={(e) => setTuneOpen((e.currentTarget as HTMLDetailsElement).open)}>
                <summary className="flex cursor-pointer list-none items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring">
                  <span className="flex items-center gap-2"><SlidersHorizontal className="size-4 text-primary" aria-hidden="true" />{tr("Anpassen")}</span>
                  <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <div className="space-y-5 px-3 pb-4 pt-1">
              <Segmented label={tr("Dauer in Minuten")} size="lg" value={minutes} onChange={setMinutes} options={DURATIONS.map((d) => ({ value: d, label: String(d) }))} />
              <ToggleGroupField label={tr("Fokus")}>
                {FOCI.map((f) => <Toggle key={f} pressed={focus === f} onClick={() => setFocus(f)}>{regionLabel(f)}</Toggle>)}
              </ToggleGroupField>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                <Segmented label={tr("Position")} value={posMode} onChange={setPosMode} options={(["sitzen", "stehen", "gemischt"] as PosMode[]).map((m) => ({ value: m, label: tr(POS_LABEL[m]) }))} />
                <Segmented label={tr("Intensität")} value={intensity} onChange={setIntensity} options={([1, 2, 3] as const).map((x) => ({ value: x, label: tr(INT_LABEL[x]) }))} />
              </div>
              <Segmented label={tr("Energie heute")} value={energy} onChange={setEnergy} options={[{ value: "erschoepft", label: tr("Erschöpft") }, { value: "normal", label: tr("Normal") }, { value: "munter", label: tr("Munter") }]} />
                </div>
              </details>

              <dl className="grid grid-cols-3 gap-3 border-y border-line py-4">
                <Stat label={tr("Dauer")} value={fmt(routine.totalSecs)} />
                <Stat label={tr("Übungen")} value={routine.items.length} />
                <Stat label={tr("Intensität")} value={tr(INT_LABEL[maxInt])} />
              </dl>
              <dl className="space-y-1.5 text-sm">
                <div className="flex gap-2"><dt className="w-24 shrink-0 text-foreground/75">{tr("Hilfsmittel")}</dt><dd>{eqNeeded.length ? eqNeeded.map((q) => equipLabel(q)).join(", ") : tr("keine")}</dd></div>
                <div className="flex gap-2"><dt className="w-24 shrink-0 text-foreground/75">{tr("Positionen")}</dt><dd>{positions.join(" → ")}</dd></div>
                <div className="flex gap-2"><dt className="w-24 shrink-0 text-foreground/75">{tr("Platz")}</dt><dd>{routine.items.some((x) => x.ex.pos.includes("B") && x.ex.pos.length === 1) ? "2 × 2 m" : posMode === "sitzen" ? tr("Sitzplatz") : tr("Armlänge zu allen Seiten")}</dd></div>
              </dl>
              <p className="flex gap-2 rounded-xl border border-line bg-sunken p-3 text-sm"><Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{hint}</p>
              {blockedToday && <p role="status" className="text-sm">{tr("Nach deiner Beschwerde schlagen wir heute keine Pausen mehr vor.")}</p>}
              {routine.notes.map((n) => <p key={n} role="status" className="text-sm">{genText(n)}</p>)}
              {Object.keys(regionCap).length > 0 && <p role="status" className="text-sm">{tr("Nach deiner Beschwerde bleiben {regions} bis zu 7 Tage bei sanften Übungen.", { regions: Object.keys(regionCap).map((g) => regionLabel(g as Region)).join(", ") })}</p>}
              {offer && store.adapt.dismissedOffer !== offer.key && (
                <div role="status" className="space-y-2 rounded-xl border border-primary/50 bg-primary/10 p-3 text-sm">
                  <p>{offer.text}</p>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => { offer.apply(); setStore((s) => ({ ...s, adapt: { ...s.adapt, dismissedOffer: offer.key } })); }}>{offer.cta}</Button>
                    <Button size="sm" variant="ghost" onClick={() => setStore((s) => ({ ...s, adapt: { ...s.adapt, dismissedOffer: offer.key } }))}>{tr("Nein, danke")}</Button>
                  </div>
                </div>
              )}
              <div className="flex gap-2">
                <Button size="lg" className="mv-cta h-14 flex-1 rounded-xl text-base font-semibold shadow-[0_0_40px_-10px_var(--primary)]" disabled={blockedToday || routine.items.length === 0} onClick={() => setView({ kind: "player" })}>
                  <span className="mv-shine" aria-hidden="true" />
                  <Play className="size-5" aria-hidden="true" />{tr("Pause starten")}
                </Button>
                <Button variant="outline" size="icon-lg" className="size-14" onClick={() => setSeed((s) => s + 1)} aria-label={tr("Neu mischen")}><Shuffle aria-hidden="true" /></Button>
              </div>
            </Panel>
          </div>
            </div>}
          </section>
          {!activeProg && (
            <section aria-labelledby="pr-h" className="mv-fold rounded-3xl border border-line bg-glass">
              <h2 id="pr-h" className="m-0">
                <button type="button" aria-expanded={progOpen} aria-controls="pr-body" onClick={() => toggleHeute("pr")}
                  className="flex w-full items-center justify-between gap-3 rounded-3xl px-4 py-3.5 text-left focus-visible:outline-2 focus-visible:outline-ring">
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--mv-accent2)]/15 text-[var(--mv-accent2)]" aria-hidden="true"><CalendarClock className="size-4" /></span>
                    <span className="min-w-0">
                      <span className="block font-semibold">{tr("Programme")}</span>
                      <span className="block truncate text-xs font-normal text-foreground/75">{tr("Mehrere Wochen, steigert sich automatisch")}</span>
                    </span>
                  </span>
                  <ChevronDown className={cn("size-5 shrink-0 transition-transform", progOpen && "rotate-180")} aria-hidden="true" />
                </button>
              </h2>
              {progOpen && <div id="pr-body" className="space-y-3 border-t border-line p-3 md:p-4">
              {/* Welle 10: Wobei soll es helfen? – Programme nach Alltagssituation */}
              <HScroll className="-mx-1 gap-1.5 px-1 py-0.5" role="group" label={tr("Programme nach Alltagssituation")}>
                {(["alle", ...CTX_ORDER.filter((c) => PROGRAMS.some((pg) => pg.ctx.includes(c)))] as (Ctx | "alle")[]).map((c) => (
                  <button key={c} type="button" aria-pressed={progCtx === c} onClick={() => setProgCtx(c)}
                    className={cn("mv-press flex h-9 shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring",
                      progCtx === c ? "border-primary bg-primary/15 text-foreground" : "border-line bg-sunken text-foreground/85")}>
                    {c === "alle" ? tr("Alle") : tr(CTX_LABEL[c])}
                  </button>
                ))}
              </HScroll>
              <HScroll as="ul" className="-mx-1 gap-3 px-1 pb-2">
                {PROGRAMS.filter((pg) => progCtx === "alle" || pg.ctx.includes(progCtx)).map((pg) => {
                  const strip = pg.phases[0].ids.slice(0, 4);
                  const isDone = (store.programsDone ?? []).includes(pg.id);
                  return (
                  <li key={pg.id} className="w-[272px] shrink-0 snap-start">
                    <div className="mv-glow-card mv-prog-card relative flex h-full flex-col gap-2 overflow-hidden rounded-2xl border border-line bg-glass p-3">
                      <span className="pointer-events-none absolute -right-8 -top-8 size-24 rounded-full opacity-40 blur-2xl" style={{ background: pg.glow }} aria-hidden="true" />
                      <button type="button" onClick={() => setProgSheet(pg.id)} aria-haspopup="dialog" aria-label={tr("{name} ansehen", { name: tr(pg.title) })}
                        className="mv-prog-strip relative grid h-24 grid-cols-4 gap-0.5 overflow-hidden rounded-xl focus-visible:outline-2 focus-visible:outline-ring">
                        {strip.map((id) => { const src = officeThumb(id); return <span key={id} className="block overflow-hidden bg-track">{src && <img src={src} alt="" loading="lazy" decoding="async" className="size-full object-cover" />}</span>; })}
                        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" aria-hidden="true" />
                        <span className="absolute bottom-1.5 left-2 text-[11px] font-semibold text-white">{tr("{w} Wochen · {n}× pro Woche", { w: pg.weeks, n: pg.perWeek })}</span>
                      </button>
                      <span className="font-semibold leading-tight">{tr(pg.title)}</span>
                      <span className="line-clamp-2 text-sm text-foreground/80">{tr(pg.desc)}</span>
                      <span className="flex flex-wrap gap-1 text-[11px] font-semibold">
                        {pg.ctx.slice(0, 2).map((c) => <span key={c} className="rounded-full border border-line px-2 py-0.5">{tr(CTX_LABEL[c])}</span>)}
                        <span className="inline-flex items-center gap-1 rounded-full bg-glass-strong px-2 py-0.5"><FlaskConical className="size-3" aria-hidden="true" />{tr(PROG_EV_LABEL[pg.ev])}</span>
                      </span>
                      {isDone && <span className="text-xs font-medium text-primary">{tr("Bereits abgeschlossen")}</span>}
                      <span className="mt-auto grid grid-cols-2 gap-2 pt-1">
                        <Button variant="outline" size="sm" className="h-10" onClick={() => setProgSheet(pg.id)}><Eye aria-hidden="true" />{tr("Ansehen")}</Button>
                        <Button size="sm" className="h-10" onClick={() => startProgram(pg.id)}><Play aria-hidden="true" />{tr("Starten")}</Button>
                      </span>
                    </div>
                  </li>
                  );
                })}
              </HScroll>
              </div>}
            </section>
          )}
          {/* Studio-Woche als vierte Karte – Erholung je Muskel, Block, nächstes Workout */}
          {(() => {
            const gs = store.gym;
            if (!gs || (!gs.sessions.length && !gs.block && !nextGymEvent(gs.events))) return null;
            const wk = gymWeek(gs.sessions);
            const tsOpen = heuteOpen === "ts";
            return (
              <section aria-labelledby="ts-h" data-tour="gym-status" className="mv-fold rounded-3xl border border-line bg-glass">
                <h2 id="ts-h" className="m-0">
                  <button type="button" aria-expanded={tsOpen} aria-controls="ts-body" onClick={() => toggleHeute("ts")}
                    className="flex w-full items-center justify-between gap-3 rounded-3xl px-4 py-3.5 text-left focus-visible:outline-2 focus-visible:outline-ring">
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--mv-studio)]/15 text-[var(--mv-studio-ink)]" aria-hidden="true"><Dumbbell className="size-4" /></span>
                      <span className="min-w-0">
                        <span className="block font-semibold">{tr("Studio-Woche")}</span>
                        <span className="block truncate text-xs font-normal text-foreground/75">{tn(wk.count, "{n} Workout · {s} Sätze diese Woche", "{n} Workouts · {s} Sätze diese Woche", { s: wk.sets })}</span>
                      </span>
                    </span>
                    <ChevronDown className={cn("size-5 shrink-0 transition-transform", tsOpen && "rotate-180")} aria-hidden="true" />
                  </button>
                </h2>
                {tsOpen && <div id="ts-body" className="mv-chapter-in border-t border-line p-3 md:p-4">
                  <TrainingStatus bare sessions={gs.sessions} block={gs.block} events={gs.events} onOpen={() => go("tr-start")} />
                </div>}
              </section>
            );
          })()}
          </div>
        </KeepAlive>
        )}

        {seen.includes("uebungen") && <KeepAlive mode={tab === "uebungen" ? "visible" : "hidden"}><Library key={`${libRegion}-${libSel}-${libNonce}`} initialRegion={libRegion} initialSel={libSel} input={input}
          draft={draft} savedCount={store.customRoutines.length} onStartDraft={() => { if (draft.length) setView({ kind: "player", custom: buildCustomRoutine(draft, posMode) }); }}
          favorites={store.favorites} onToggleFav={toggleFav}
          onStartFavs={(ids) => setView({ kind: "player", custom: buildCustomRoutine(ids, posMode) })} onDraftFavs={(ids) => setDraft(ids)}
          onAdd={(id) => { setDraft((d) => [...d, id]); toast(tr("Zur Pause hinzugefügt"), { duration: 1600 }); }}
          onRemove={(id) => { setDraft((d) => d.filter((x) => x !== id)); toast(tr("Aus der Pause genommen"), { duration: 1600 }); }}
          builder={<RoutineBuilder draft={draft} setDraft={setDraft} saved={store.customRoutines} posMode={posMode}
            onSave={(name, ids) => { setStore((s) => ({ ...s, customRoutines: [...s.customRoutines, { id: `cr-${Date.now()}`, name, ids }] })); toast.success(tr("„{name}“ gespeichert – auch unter Heute › Schnellstart", { name })); }}
            onDelete={(id) => setStore((s) => ({ ...s, customRoutines: s.customRoutines.filter((r) => r.id !== id) }))}
            onLoad={(ids) => setDraft(ids)}
            onStart={(ids) => setView({ kind: "player", custom: buildCustomRoutine(ids, posMode) })} />} posMode={posMode} onUnblock={(id) => setStore((s) => ({ ...s, blocked: s.blocked.filter((x) => x !== id) }))} /></KeepAlive>}

        {seen.includes("planen") && (
          <KeepAlive mode={tab === "planen" ? "visible" : "hidden"}>
          <section aria-labelledby="pl-h" className="mx-auto max-w-5xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 id="pl-h" className="mv-page-title">{tr("Planen")}</h1>
              <Button className="mv-cta h-11 rounded-xl" onClick={() => setDayPlanOpen("heute")} data-tour="pl-day"><span className="mv-shine" aria-hidden="true" /><CalendarClock aria-hidden="true" />{tr("Plane meinen Tag")}</Button>
            </div>
            {/* Vier Kapitel statt einer langen Seite: Tageslinie · Wochenplaner · Erinnerungen · Wege zu dir */}
            <ChapterTabs name="bp" label={tr("Kapitel in Planen")} value={bpCh} onChange={setBpCh}
              items={[{ id: "heute", label: tr("Heute"), icon: Clock }, { id: "woche", label: tr("Woche"), icon: CalendarDays }, { id: "erinnern", label: tr("Erinnern"), icon: BellRing }, { id: "wege", label: tr("Wege"), icon: Send }]} />
            {bpCh === "heute" && (
              <ChapterPanel key="heute" name="bp" label={tr("Heute")}>
                <DayLine start={dayLine.start} end={dayLine.end} now={minuteTick} lunch={dayLine.lunch} busy={dayLine.busy} planned={dayLine.planned}
                  done={dayLine.done} next={cNext} sitMin={cSit} workday={dayLine.workday} off={!!auszeit.active} blocked={blockedToday} remindersOn={store.reminders.on || (calOn && !!store.reminders.calendar)}
                  onStart={() => startNow(3)} onEdit={() => setBpCh("erinnern")} />
              </ChapterPanel>
            )}
            {bpCh === "woche" && (
              <ChapterPanel key="woche" name="bp" label={tr("Woche")}>
            <div id="planer" className="scroll-mt-4">
            <CalendarPlanner enabled={calOn} onEnable={setCalOn} from={store.reminders.from} to={store.reminders.to} max={store.reminders.max}
              smart={!!store.reminders.calendar} onSmart={(v) => setRem({ calendar: v, on: v ? true : store.reminders.on })} brand={BRAND} onOwnChange={() => setOwnVersion((v) => v + 1)} workdays={store.workdays} lunch={store.lunch} planBreak={planBreak} />
            </div>
              </ChapterPanel>
            )}
            {bpCh === "erinnern" && (
              <ChapterPanel key="erinnern" name="bp" label={tr("Erinnern")}>
            <div className="grid gap-5 lg:grid-cols-2">
              <Panel className="space-y-5 p-5">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold">{tr("Erinnerungen")}</h2>
                  <div className="flex items-center gap-2"><Label htmlFor="rem" className="text-sm">{tr("An")}</Label><Switch id="rem" checked={store.reminders.on} onCheckedChange={(v) => setRem({ on: v })} /></div>
                </div>
                <Segmented label={tr("Modus")} value={store.reminders.mode} onChange={(v) => setRem({ mode: v })} options={[{ value: "zeiten", label: tr("Feste Uhrzeiten") }, { value: "intervall", label: tr("Intervall") }]} />
                {/* Ehrlich sagen, welcher Erinnerungsweg auf diesem Gerät greift. */}
                <p className="rounded-xl border border-line bg-sunken px-3 py-2 text-xs leading-snug" role="status">
                  {explainChannel(remChannel, detectAbility())}
                  {remChannel === "nur-seite" && typeof Notification !== "undefined" && Notification.permission !== "granted" && (
                    <>
                      {" "}
                      <button type="button" className="underline underline-offset-2" onClick={async () => {
                        const p = await askPermission();
                        if (p === "granted") { setRemChannel(bestChannel(detectAbility())); void ensureWorker(); }
                      }}>{tr("Benachrichtigungen erlauben")}</button>
                    </>
                  )}
                </p>
                {store.reminders.mode === "zeiten" ? (
                  <ToggleGroupField label={tr("Uhrzeiten")}>
                    {["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"].map((t) => (
                      <Toggle key={t} pressed={store.reminders.times.includes(t)} onClick={() => setRem({ times: store.reminders.times.includes(t) ? store.reminders.times.filter((x) => x !== t) : [...store.reminders.times, t].sort() })}>{t}</Toggle>
                    ))}
                  </ToggleGroupField>
                ) : (
                  <Segmented label={tr("Alle … Minuten")} value={store.reminders.interval} onChange={(v) => setRem({ interval: v })} options={[30, 45, 60, 90].map((m) => ({ value: m, label: String(m) }))} />
                )}
                <Segmented label={tr("Höchstens pro Tag")} value={store.reminders.max} onChange={(v) => setRem({ max: v })} options={[2, 3, 4, 6].map((m) => ({ value: m, label: String(m) }))} />
                <Segmented label={tr("Aktive Zeit")} value={`${store.reminders.from}-${store.reminders.to}`} onChange={(v) => { const [a, b] = v.split("-"); setRem({ from: a, to: b }); }}
                  options={[["08:00", "17:00"], ["08:30", "17:30"], ["09:00", "18:00"]].map(([a, b]) => ({ value: `${a}-${b}`, label: `${a}–${b}` }))} />
              </Panel>
              <div className="space-y-5">
                <Panel className="space-y-3 p-5 text-sm">
                  <h2 className="text-lg font-semibold">{tr("System-Benachrichtigungen")}</h2>
                  <p>{tr("Status")}: {tr({ granted: "erlaubt", denied: "blockiert, in den Browser-Einstellungen änderbar", default: "noch nicht gefragt", unsupported: "nicht unterstützt" }[notifState] ?? notifState)}</p>
                  {notifState === "default" && (
                    <Button variant="outline" onClick={async () => { try { const r = await Notification.requestPermission(); setNotifState(r); } catch { setNotifState("unsupported"); } }}>{tr("Benachrichtigungen erlauben")}</Button>
                  )}
                </Panel>
                <Panel className="space-y-3 p-5 text-sm">
                  <h2 className="text-lg font-semibold">{tr("In den eigenen Kalender")}</h2>
                  <p>{tr("Lädt die festen Uhrzeiten als wiederkehrende Termine (Mo–Fr, 5 Minuten, als „frei“). Kineo liest dabei nichts aus deinem Kalender.")}</p>
                  <Button variant="outline" disabled={store.reminders.times.length === 0} onClick={() => {
                    const dd = new Date(); const ymd = `${dd.getFullYear()}${String(dd.getMonth() + 1).padStart(2, "0")}${String(dd.getDate()).padStart(2, "0")}`;
                    const days = (store.workdays.length ? store.workdays : [1, 2, 3, 4, 5]).map((d) => ["SU", "MO", "TU", "WE", "TH", "FR", "SA"][d]).join(",");
                    const ev = store.reminders.times.map((t) => {
                      const [hh, mm] = t.split(":").map(Number); const end = new Date(2000, 0, 1, hh, mm + 5);
                      const e = `${String(end.getHours()).padStart(2, "0")}${String(end.getMinutes()).padStart(2, "0")}00`;
                      return ["BEGIN:VEVENT", `UID:kineo-pause-${t.replace(":", "")}@kineo.app`, `DTSTAMP:${ymd}T000000Z`, `DTSTART:${ymd}T${t.replace(":", "")}00`, `DTEND:${ymd}T${e}`,
                        `RRULE:FREQ=WEEKLY;BYDAY=${days}`, `SUMMARY:${tr("▶ Bewegungspause (Kineo)")}`, `DESCRIPTION:${tr("Jetzt starten")}: ${pauseLink({ min: 3 })}`, `URL:${pauseLink({ min: 3 })}`, "TRANSP:TRANSPARENT",
                        "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${tr("Zeit für Bewegung")}`, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT"].join("\r\n");
                    });
                    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Kineo//DE", ...ev, "END:VCALENDAR"].join("\r\n");
                    const a = document.createElement("a"); a.href = `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`; a.download = "kineo-pausen.ics"; a.click();
                  }}><Download aria-hidden="true" />{tr("Kalenderdatei (.ics) laden")}</Button>
                </Panel>
              </div>
            </div>
              </ChapterPanel>
            )}
            {bpCh === "wege" && (
              <ChapterPanel key="wege" name="bp" label={tr("Wege")}>
            {/* So erreicht dich Kineo – alle Wege an einem Ort, nach Wirkung sortiert */}
            <Panel className="space-y-4 p-5">
              <div>
                <h2 className="text-lg font-semibold">{tr("So erreicht dich Kineo")}</h2>
                <p className="text-sm text-foreground/75">{tr("Wenn du in der Arbeit versunken bist, denkst du nicht an Pausen. Darum kommt Kineo zu dir – kombiniere am besten mehrere Wege.")}</p>
              </div>
              <details className="mv-reach group rounded-2xl border border-line bg-sunken/40">
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 px-3 py-2.5 text-sm [&::-webkit-details-marker]:hidden">
                  <span className="font-medium">{tr("Aktive Wege")}:</span>
                  {(() => {
                    const on = [companion.active && tr("Pausen-Begleiter"), nudgeCfg.sound && tr("Hinweiston"), !IS_WEB && nudgeCfg.teams && tr("Teams-Hinweis"), !IS_WEB && nudgeCfg.autoBook && tr("Outlook-Termine"), nudgeCfg.vibrate && tr("Vibration")].filter(Boolean) as string[];
                    return on.length ? on.map((x) => <span key={x} className="rounded-full bg-[var(--mv-buero)]/15 px-2 py-0.5 text-xs font-semibold">{x}</span>) : <span className="text-foreground/70">{tr("noch keiner")}</span>;
                  })()}
                  <span className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-primary">{tr("Einstellen")}<ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" /></span>
                </summary>
                <div className="px-3 pb-1">
              <ul className="divide-y divide-line">
                <li className="flex flex-wrap items-center gap-3 py-3">
                  <PictureInPicture2 className="size-5 shrink-0 text-[var(--mv-buero-ink)]" aria-hidden="true" />
                  <div className="min-w-[14rem] flex-1"><p className="font-medium">{tr("Pausen-Begleiter")} <span className="ml-1 rounded-full bg-[var(--mv-buero)]/15 px-2 py-0.5 text-[11px] font-semibold text-[var(--mv-buero-ink)]">{tr("empfohlen")}</span></p>
                    <p className="text-xs text-foreground/75">{tr("Kleines Fenster, das über allen Programmen bleibt und aufleuchtet, wenn es Zeit ist. Läuft, solange Kineo in einem Browser-Tab offen ist.")}</p></div>
                  {companion.active ? <Button variant="outline" className="h-10" onClick={companion.close}>{tr("Lösen")}</Button> : <Button className="h-10" onClick={() => void openCompanion()}><PictureInPicture2 aria-hidden="true" />{tr("Anheften")}</Button>}
                </li>
                <li className="flex flex-wrap items-center gap-3 py-3">
                  <Volume2 className="size-5 shrink-0 text-[var(--mv-buero-ink)]" aria-hidden="true" />
                  <div className="min-w-[14rem] flex-1"><Label htmlFor="nd-snd" className="font-medium">{tr("Hinweiston")}</Label><p className="text-xs text-foreground/75">{tr("Zwei weiche Klaviertöne, wenn eine Pause fällig ist – auch wenn Kineo im Hintergrund liegt.")}</p></div>
                  <Button variant="ghost" className="h-10" onClick={() => { void unlockSound().then(() => playNudge(true)); }}>{tr("Anhören")}</Button>
                  <Switch id="nd-snd" checked={nudgeCfg.sound} onCheckedChange={(v) => { void unlockSound(); setNudgeCfg({ sound: v }); }} />
                </li>
                {!IS_WEB && (
<li className="flex flex-wrap items-center gap-3 py-3">
                  <Send className="size-5 shrink-0 text-[var(--mv-buero-ink)]" aria-hidden="true" />
                  <div className="min-w-[14rem] flex-1"><Label htmlFor="nd-teams" className="font-medium">{tr("Teams-Hinweis")}</Label><p className="text-xs text-foreground/75">{tr("Eine kurze Nachricht vom „Workflows“-Bot mit Startlink. Teams zeigt sie als Benachrichtigung – auch wenn der Browser minimiert ist.")}</p></div>
                  <Button variant="ghost" className="h-10" onClick={() => void teamsPing(tr("So sieht dein Hinweis aus, wenn eine Pause fällig ist."), true)}>{tr("Test senden")}</Button>
                  <Switch id="nd-teams" checked={nudgeCfg.teams} onCheckedChange={(v) => setNudgeCfg({ teams: v })} />
                </li>
)}
                {!IS_WEB && (
<li className="flex flex-wrap items-center gap-3 py-3">
                  <CalendarClock className="size-5 shrink-0 text-[var(--mv-buero-ink)]" aria-hidden="true" />
                  <div className="min-w-[14rem] flex-1"><p className="font-medium">{tr("Outlook-Termine mit Startknopf")}</p><p className="text-xs text-foreground/75">{tr("Kineo legt Pausen in deine Kalenderlücken – direkt nach langen Terminen. Die Erinnerung kommt auch, wenn Kineo geschlossen ist; ein Klick auf „▶ Jetzt starten“ im Termin startet die Pause.")}</p></div>
                  <Button variant="outline" className="h-10" onClick={() => setBpCh("woche")}>{tr("Zum Wochenplaner")}</Button>
                  <div className="flex w-full items-center justify-between gap-3 rounded-xl bg-sunken/60 px-3 py-2 sm:ml-8">
                    <div><Label htmlFor="nd-auto" className="text-sm font-medium">{tr("Jeden Arbeitstag automatisch eintragen")}</Label>
                      <p className="text-xs text-foreground/75">{tr("Beim ersten Öffnen am Tag trägt Kineo die restlichen Pausen ein – passend zu deinen Terminen, mit Übungen und Startknopf.")}</p></div>
                    <Switch id="nd-auto" checked={nudgeCfg.autoBook} onCheckedChange={(v) => { setNudgeCfg({ autoBook: v }); if (v && !calOn) setCalOn(true); if (v) try { localStorage.removeItem(`kineo:autoBooked:${new Date().toDateString()}`); } catch { /* egal */ } }} />
                  </div>
                </li>
)}
                <li className="flex flex-wrap items-start gap-3 py-3">
                  <Smartphone className="mt-0.5 size-5 shrink-0 text-[var(--mv-buero-ink)]" aria-hidden="true" />
                  <div className="min-w-[14rem] flex-1">
                    <p className="font-medium">{tr("Auf Smartphone und Tablet")}</p>
                    <p className="text-xs text-foreground/75">{tr("Ein Browser lässt Kineo im Microsoft-Player nicht von selbst aufs Handy melden. Zuverlässig klappt es über die Apps, die du ohnehin hast:")}</p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-foreground/85">
                      <li>{tr("Outlook-App: Mit „Automatisch eintragen“ kommen die Pausen-Erinnerungen mit Ton und Vibration aufs Handy – auch wenn Kineo geschlossen ist. Ein Tipp auf „▶ Jetzt starten“ im Termin öffnet die Pause.")}</li>
                      <li>{tr("Teams-App: Der Teams-Hinweis erscheint als Push-Nachricht auf dem Handy, solange Kineo am Rechner offen ist.")}</li>
                      <li>{tr("Ist Kineo auf dem Handy geöffnet, vibriert es zusätzlich (Android) und spielt den Hinweiston.")}</li>
                    </ul>
                    <p className="mt-1.5 text-xs text-foreground/70">{tr("Tipp: In der Outlook-App unter Einstellungen › Benachrichtigungen › Kalender Ton und Vibration für Erinnerungen einschalten.")}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    {!IS_WEB && <Button variant="outline" className="h-10" onClick={() => void sendLinkMail()}><Mail aria-hidden="true" />{tr("Link aufs Handy")}</Button>}
                    <div className="flex items-center gap-2"><Label htmlFor="nd-vib" className="text-xs">{tr("Vibration")}</Label><Switch id="nd-vib" checked={nudgeCfg.vibrate} onCheckedChange={(v) => { setNudgeCfg({ vibrate: v }); if (v) buzz(); }} /></div>
                  </div>
                </li>
                <li className="flex flex-wrap items-start gap-3 py-3">
                  <Smartphone className="size-5 shrink-0 text-[var(--mv-buero-ink)]" aria-hidden="true" />
                  <div className="min-w-[14rem] flex-1"><p className="font-medium">{tr("Kineo mit dem Arbeitstag starten")}</p>
                    <p className="text-xs text-foreground/75">{tr("In Edge: Menü ⋯ › Apps › „Diese Website als App installieren“ (falls angeboten), dann in edge://apps bei Kineo „Beim Anmelden starten“ aktivieren. Sonst: Kineo-Tab anheften (Rechtsklick auf den Tab › „Tab anheften“).")}</p></div>
                </li>
              </ul>
                </div>
              </details>
              <p className="flex gap-2 rounded-xl bg-sunken/70 p-3 text-xs text-foreground/80"><Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />{tr("Kineo erinnert nie mitten in einem Termin. Läuft gerade einer, startet der Begleiter eine diskrete Sitz-Variante, die man in der Kamera nicht sieht.")}</p>
            </Panel>
              </ChapterPanel>
            )}
          </section>
        </KeepAlive>
        )}

        {seen.includes("fortschritt") && (
          <KeepAlive mode={tab === "fortschritt" ? "visible" : "hidden"}>
          <section aria-labelledby="rb-h" className="mx-auto max-w-6xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 id="rb-h" className="mv-page-title">{tr("Fortschritt")}</h1>
              {/* Zwei Rückblicke nebeneinander (auch auf dem Handy): Woche als Hauptknopf, Monat daneben */}
              <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
                <Button data-tour="fs-story" className="mv-cta h-11 px-3" onClick={() => setStoryOpen(true)}><span className="mv-shine" aria-hidden="true" /><Sparkles aria-hidden="true" /><span className="sm:hidden">{tr("Wochenrückblick")}</span><span className="hidden sm:inline">{tr("Wochenrückblick ansehen")}</span></Button>
                <Button variant="outline" className="h-11 px-3" onClick={() => openMonthStory()} data-tour="fs-month"><Images aria-hidden="true" />{tr("Monatsrückblick")}</Button>
              </div>
            </div>
            <WeekStory open={storyOpen} onOpenChange={setStoryOpen} data={{ ...storyData, review: { now: review.cur.vals, prev: review.prev.vals, sentence: review.sentence } }} onSendTeams={() => void sendStoryToTeams()} onSendMail={() => void sendStoryMail()} onShare={canShare ? shareStory : undefined} sending={storySending} />
            <ChapterTabs name="fs" label={tr("Kapitel im Fortschritt")} value={fsCh} onChange={setFsCh}
              items={[{ id: "woche", label: tr("Woche"), icon: CalendarDays }, { id: "balance", label: tr("Balance"), icon: Gauge }, { id: "jahr", label: tr("Jahr"), icon: Mountain }, { id: "erfolge", label: tr("Erfolge"), icon: Award }, { id: "verlauf", label: tr("Verlauf"), icon: History }]} />
            {fsCh === "woche" && (
              <ChapterPanel key="woche" name="fs" label={tr("Woche")}>
            <Panel data-tour="fs-insight" className="relative overflow-hidden p-5">
              <span className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-[var(--mv-accent3)] opacity-20 blur-3xl" aria-hidden="true" />
              <div className="flex flex-wrap items-start gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[var(--mv-accent2)] to-[var(--mv-accent3)] text-white"><Sparkles className="size-5" aria-hidden="true" /></span>
                <div className="min-w-0 flex-1 basis-56 space-y-1.5">
                  <Eyebrow>{tr("Wochen-Einblick")}</Eyebrow>
                  {insight.lines.map((l) => <p key={l} className="text-[15px] leading-snug">{l}</p>)}
                </div>
                {insight.cta && <Button className="mv-cta" onClick={insight.cta.run}><span className="mv-shine" aria-hidden="true" /><Play aria-hidden="true" />{insight.cta.label}</Button>}
              </div>
              {/* Welle 14: Woche gegen Vorwoche – Satz sofort, Radar auf Wunsch */}
              <WeekCompare review={review} onCta={runReviewCta} />
            </Panel>
            <CheckinPanel list={checkins} onOpen={() => setCiOpen({ context: "week" })}
              program={activeProg && store.activeProgram ? { start: store.activeProgram.start, title: tr(activeProg.title) } : null} />
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              <Panel className="space-y-4 p-5">
                <div className="flex items-center gap-5">
                  <RingTimer left={Math.min(week.length, store.weeklyGoal)} total={store.weeklyGoal} size={108}>
                    <CountUp value={week.length} className="text-3xl font-semibold tabular-nums" /><span className="block text-xs text-foreground/80">{tr("von {n}", { n: store.weeklyGoal })}</span>
                  </RingTimer>
                  <div className="min-w-0 space-y-1.5">
                    <Eyebrow>{tr("Pausen diese Woche")}</Eyebrow>
                    <p className="text-sm tabular-nums"><CountUp value={weekMin} /> {tr("Minuten Bewegung")}</p>
                    <p className="text-xs text-foreground/75">{tr("≈ {k} kcal mehr als im Sitzen", { k: kcalWeekNet })}{bodyW.corrected ? "" : ` · ${tr("Profil › Über dich ergänzen macht es genauer")}`}</p>
                    <button type="button" aria-expanded={goalEdit} onClick={() => setGoalEdit((v) => !v)} className="mv-hit flex min-h-8 items-center gap-1 text-xs font-semibold text-primary focus-visible:outline-2 focus-visible:outline-ring">
                      {tr("Wochenziel {n} · ändern", { n: store.weeklyGoal })}<ChevronDown className={cn("size-3.5 transition-transform", goalEdit && "rotate-180")} aria-hidden="true" />
                    </button>
                  </div>
                </div>
                {goalEdit && <Segmented label={tr("Wochenziel")} value={store.weeklyGoal} onChange={(g) => setStore((s) => ({ ...s, weeklyGoal: g }))} options={[5, 8, 10, 15].map((g) => ({ value: g, label: String(g) }))} />}
                <WeekBand dates={week.map((h) => h.at)} dayGoal={Math.max(2, Math.ceil(store.weeklyGoal / Math.max(1, store.workdays.length)))} workdays={store.workdays} />
              </Panel>
              <Panel data-tour="fs-body" className="p-5 lg:col-span-2">
                <Eyebrow>{tr("Vielfalt: {a} von {b} Körperbereichen", { a: AREA_GROUPS.filter((g) => g.regions.some((r) => weekRegions.includes(r))).length, b: AREA_GROUPS.length })}</Eyebrow>
                <div className="mt-3 grid gap-4 sm:grid-cols-[180px_minmax(0,1fr)]">
                <div className="dark relative h-[240px] overflow-hidden rounded-xl border border-line">
                  <Suspense fallback={<StageFallback />}><Mannequin3D exerciseId="EX-042" regions={weekRegions} seated={false} view="front" still label={tr("3D-Körperkarte: diese Woche bewegte Bereiche leuchten")} className="absolute inset-0" /></Suspense>
                </div>
                <ul className="grid content-start grid-cols-2 gap-2 sm:grid-cols-3">
                  {AREA_GROUPS.map((g) => {
                    const done = g.regions.some((r) => weekRegions.includes(r));
                    return (
                      <li key={g.label} className={cn("flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm", done ? "border-primary/60 bg-primary/10" : "border-line-strong")}>
                        <span className={cn("size-2 rounded-full", done ? "bg-primary shadow-[0_0_8px_var(--primary)]" : "bg-fill")} aria-hidden="true" />{areaLabel(g.label)}
                        <span className="sr-only">{done ? tr(", diese Woche bewegt") : tr(", noch offen")}</span>
                      </li>
                    );
                  })}
                </ul>
                </div>
              </Panel>
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <Panel data-tour="fs-effect" className="space-y-3 p-5">
                <Eyebrow>{tr("So wirken deine Pausen")}</Eyebrow>
                {effectN ? (
                  <>
                    <p className="text-sm"><span className="text-3xl font-semibold tabular-nums text-primary">{Math.round((effectCount.frischer / effectN) * 100)} %</span> {tr("deiner bewerteten Pausen: danach frischer")}</p>
                    <div className="flex h-3 overflow-hidden rounded-full bg-track" role="img" aria-label={tr("{a} frischer, {b} gleich, {c} müder", { a: effectCount.frischer, b: effectCount.gleich, c: effectCount.mueder })}>
                      <span className="bg-primary shadow-[0_0_10px_var(--primary)]" style={{ width: `${(effectCount.frischer / effectN) * 100}%` }} />
                      <span className="bg-fill" style={{ width: `${(effectCount.gleich / effectN) * 100}%` }} />
                      <span className="bg-[var(--mv-warn)]" style={{ width: `${(effectCount.mueder / effectN) * 100}%` }} />
                    </div>
                    <p className="flex flex-wrap gap-x-4 text-xs text-foreground/80"><span>{tr("Frischer")}: {effectCount.frischer}</span><span>{tr("Gleich")}: {effectCount.gleich}</span><span>{tr("Müder")}: {effectCount.mueder}</span></p>
                  </>
                ) : <p className="text-sm text-foreground/80">{tr("Nach jeder Pause fragt Kineo kurz, wie du dich fühlst. Hier siehst du dann, was dir die Pausen bringen.")}</p>}
                <p className="text-xs text-foreground/65">{tr("Studienlage: Kurze Pausen steigern spürbar die Energie und senken Müdigkeit (Meta-Analyse, Albulescu et al. 2022).")}</p>
              </Panel>
              <Panel className="space-y-3 p-5">
                <Eyebrow>{tr("Gewohnheit im Aufbau")}</Eyebrow>
                <p className="text-sm"><span className="text-3xl font-semibold tabular-nums">{habitDays}</span> {tn(habitDays, "Tag mit Bewegungspause", "Tage mit Bewegungspause")}</p>
                <div className="h-3 overflow-hidden rounded-full bg-track" role="progressbar" aria-valuemin={0} aria-valuemax={66} aria-valuenow={Math.min(66, habitDays)} aria-label={tr("Gewohnheit im Aufbau")}>
                  <div className="h-full rounded-full bg-gradient-to-r from-[var(--mv-accent2)] to-primary" style={{ width: `${Math.min(100, (habitDays / 66) * 100)}%` }} />
                </div>
                <p className="text-sm text-foreground/80">{habitDays >= 66 ? tr("Für viele Menschen läuft es nach rund 66 Tagen fast automatisch – du bist da.") : tr("Im Schnitt dauert es etwa 66 Tage, bis eine Gewohnheit automatisch läuft (Spanne 18–254). Ein verpasster Tag wirft dich nicht zurück.")}</p>
                <p className="text-xs text-foreground/65">{tr("Studienlage: Lally et al. 2010; Wenn-Dann-Pläne erhöhen die Umsetzung (Meta-Analyse, Silva et al. 2018).")}</p>
              </Panel>
            </div>
              </ChapterPanel>
            )}
            {fsCh === "balance" && (
              <ChapterPanel key="balance" name="fs" label={tr("Balance")}>
                <BalancePanel
                  sessions={store.gym?.sessions ?? []}
                  breaks={store.history.map((h) => ({ at: h.at, minutes: h.minutes }))}
                  readiness={store.gym?.formLog ?? []}
                  checkins={checkins}
                  external={allExternalActivities()}
                />
              </ChapterPanel>
            )}
            {fsCh === "jahr" && (
              <ChapterPanel key="jahr" name="fs" label={tr("Jahr")}>
            {/* Jahreslandschaft: das Bewegungsjahr als 3D-Relief (Büro orange, Studio violett) + teilbare Story-Karte */}
            <ProGate title={tr("Jahreslandschaft")} hint={tr("Das Bewegungsjahr als 3D-Relief mit teilbarer Story-Karte.")} onOpenLicence={() => { openProf("prof-licence"); go("profil"); }}>
            <Suspense fallback={<div className="h-[520px] animate-pulse rounded-2xl border border-line bg-glass" aria-hidden="true" />}>
              <YearLandscape days={yearDays} name={myName} weeklyGoal={store.weeklyGoal} />
            </Suspense>
            </ProGate>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              <Panel data-tour="fs-series" className="space-y-4 p-5">
                <Eyebrow>{tr("Serien")}</Eyebrow>
                <div className="flex items-center gap-4">
                  <span className="grid size-14 place-items-center rounded-2xl bg-primary/15 text-primary shadow-[0_0_28px_-10px_var(--primary)]"><Flame className="size-7" aria-hidden="true" /></span>
                  <p><CountUp value={streak} className="text-3xl font-semibold tabular-nums" /> <span className="text-sm">{tn(streak, "Arbeitstag in Folge", "Arbeitstage in Folge")}</span></p>
                </div>
                <p className="text-sm"><span className="font-semibold tabular-nums">{goalWeeks}</span> {tn(goalWeeks, "Woche in Folge Wochenziel erreicht", "Wochen in Folge Wochenziel erreicht")}</p>
                <p className="text-xs text-foreground/75">{tr("Wochenenden und freie Tage unterbrechen keine Serie. Es gibt keine Ranglisten, nur deinen eigenen Verlauf.")}</p>
              </Panel>
              <Panel className="p-5 lg:col-span-2">
                <Eyebrow>{tr("Aktivität · letzte 12 Wochen")}</Eyebrow>
                <HScroll className="mt-3" snap={false}>
                  <table className="border-separate border-spacing-1 text-xs">
                    <caption className="sr-only">{tr("Abgeschlossene Pausen pro Tag der letzten 12 Wochen")}</caption>
                    <thead><tr><th scope="col"><span className="sr-only">{tr("Wochentag")}</span></th>{act.grid.map((_, w) => {
                      const d = new Date(act.start); d.setDate(d.getDate() + w * 7);
                      return <th key={w} scope="col" className="px-0.5 text-[11px] font-normal text-foreground/70">{w % 2 === 0 ? d.toLocaleDateString(locale(), { day: "2-digit", month: "2-digit" }) : <span className="sr-only">{d.toLocaleDateString(locale())}</span>}</th>;
                    })}</tr></thead>
                    <tbody>
                      {["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map((wdDe, di) => { const wd = tr(wdDe); return (
                        <tr key={wd}>
                          <th scope="row" className="pr-1 text-left font-normal text-foreground/75">{wd}</th>
                          {act.grid.map((wk, w) => {
                            const n = wk[di];
                            return (
                              <td key={w} className={cn("size-5 rounded-[5px] border border-line", n === 0 ? "bg-glass-strong" : n === 1 ? "bg-primary/35" : n === 2 ? "bg-primary/65" : "bg-primary")}>
                                <span className="sr-only">{n} Pause{n === 1 ? "" : "n"}</span>
                              </td>
                            );
                          })}
                        </tr>
                      );})}
                    </tbody>
                  </table>
                </HScroll>
                <p className="mt-2 flex items-center gap-2 text-xs text-foreground/75">{tr("Weniger")}
                  <span className="size-3 rounded-[4px] border border-line bg-glass-strong" aria-hidden="true" /><span className="size-3 rounded-[4px] bg-primary/35" aria-hidden="true" /><span className="size-3 rounded-[4px] bg-primary/65" aria-hidden="true" /><span className="size-3 rounded-[4px] bg-primary" aria-hidden="true" />{tr("mehr (0, 1, 2, 3+ Pausen)")}</p>
              </Panel>
            </div>
              </ChapterPanel>
            )}
            {fsCh === "erfolge" && (
              <ChapterPanel key="erfolge" name="fs" label={tr("Erfolge")}>
            <div className="grid gap-3 md:grid-cols-2">
              <KnowledgeEntry onOpen={() => openKb()} />
              <button type="button" onClick={() => openKb("quiz")} aria-haspopup="dialog" data-tour="fs-quiz"
                className="mv-press mv-glow-card mv-qz-entry flex w-full items-center gap-3 rounded-2xl border border-line bg-glass p-3 text-left focus-visible:outline-2 focus-visible:outline-ring">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-primary to-[var(--mv-accent2)] text-primary-foreground" aria-hidden="true"><Sparkles className="size-5" /></span>
                <span className="min-w-0 flex-1"><span className="block font-semibold">{tr("Quiz „Stimmt das?“")}</span><span className="block truncate text-xs text-foreground/75">{tr("Fünf Aussagen, jede Auflösung mit Quelle")}</span></span>
                <Play className="size-4 shrink-0 text-foreground/60" aria-hidden="true" />
              </button>
            </div>
            {(store.programRuns ?? []).length > 0 && (
              <Panel className="p-5" data-tour="fs-programme">
                <h2 className="text-lg font-semibold">{tr("Abgeschlossene Programme")}</h2>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {[...(store.programRuns ?? [])].reverse().map((run) => {
                    const pg = PROGRAMS.find((x) => x.id === run.id);
                    return (
                      <li key={`${run.id}-${run.end}`} className="flex items-center gap-3 rounded-2xl border border-line bg-glass p-3">
                        <span className="grid size-10 shrink-0 place-items-center rounded-xl text-white" style={{ background: pg?.glow }} aria-hidden="true"><Award className="size-5" /></span>
                        <span className="min-w-0 flex-1"><span className="block truncate font-medium">{pg ? tr(pg.title) : run.id}</span>
                          <span className="block text-xs text-foreground/75">{tr("{n} Einheiten · fertig am {d}", { n: run.sessions.length, d: new Date(run.end).toLocaleDateString(locale(), { day: "numeric", month: "short" }) })}</span></span>
                        <Button size="sm" variant="outline" className="h-10" onClick={() => setProgStory(run)}><Play aria-hidden="true" />{tr("Story")}</Button>
                      </li>
                    );
                  })}
                </ul>
              </Panel>
            )}
            <Panel className="p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold">{tr("Meilensteine")}</h2>
                <span className="text-sm tabular-nums text-foreground/80">{tr("{a} von {b} erreicht", { a: miles.filter((m) => m.done).length, b: miles.length })}</span>
              </div>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {miles.map((m) => (
                  <HoloCard as="li" on={m.done} key={m.id} className={cn("flex gap-3 rounded-xl border p-3", m.done ? "border-primary/60 bg-primary/10" : "border-line bg-glass")}>
                    <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", m.done ? "bg-primary text-primary-foreground shadow-[0_0_20px_-6px_var(--primary)]" : "bg-glass-strong text-foreground/60")}>
                      <Award className="size-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium leading-tight">{tr(m.title)}<span className="sr-only">{m.done ? tr(", erreicht") : tr(", noch offen")}</span></p>
                      <p className="text-xs text-foreground/80">{tr(m.desc)}</p>
                      {!m.done && (
                        <div className="mt-2 flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-track"><div className="h-full rounded-full bg-primary" style={{ width: `${(m.progress / m.target) * 100}%` }} /></div>
                          <span className="text-[11px] tabular-nums text-foreground/75">{m.progress}/{m.target}</span>
                        </div>
                      )}
                    </div>
                  </HoloCard>
                ))}
              </ul>
            </Panel>
              </ChapterPanel>
            )}
            {fsCh === "verlauf" && (
              <ChapterPanel key="verlauf" name="fs" label={tr("Verlauf")}>
            <div className="grid items-start gap-5 lg:grid-cols-[380px_minmax(0,1fr)]">
            <Panel className="p-5 lg:sticky! lg:top-4"><BodyMap secs={recentSecs} title={tr("Bewegte Regionen · letzte 4 Wochen")} onPick={(r) => { setLibRegion(r); setTab("uebungen"); }} /></Panel>
            <Panel className="p-5">
                <h2 className="mb-3 text-lg font-semibold">{tr("Letzte Pausen")}</h2>
                {store.history.length === 0 ? <p className="text-sm">{tr("Noch keine Bewegungspause gemacht.")}</p> : (
                  <ul className="divide-y divide-line">
                    {[...store.history].reverse().slice(0, 20).map((h, k) => (
                      <li key={k} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                        <span className="flex items-center gap-3 tabular-nums">
                          {h.completed && h.ids?.length ? <SignatureArt input={sigBueroIds(h.ids, h.at, h.minutes).input} size={40} animate={false} className="rounded-lg" label={tr("Bewegungs-Signatur")} /> : <span className="size-10 shrink-0 rounded-lg bg-glass-strong" aria-hidden="true" />}
                          {new Date(h.at).toLocaleString(locale(), { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })} · {h.minutes} {tr("Min")}
                        </span>
                        <span className="flex gap-2">
                          {h.fit === "ja" && <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-emerald-800 dark:text-emerald-200">{tr("passt gut")}</span>}
                          {h.complaint && <span className="rounded-full bg-danger-bg px-2 py-0.5 text-danger-fg">{tr("Abgebrochen: Unwohlsein")}</span>}
                          {!h.completed && !h.complaint && <span className="rounded-full bg-track px-2 py-0.5">{tr("vorzeitig beendet")}</span>}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            </div>
              </ChapterPanel>
            )}
          </section>
        </KeepAlive>
        )}

        {seen.includes("training") && (
          <KeepAlive mode={tab === "training" ? "visible" : "hidden"}>
          <Suspense fallback={<div className="grid min-h-[50vh] place-items-center" role="status" aria-label={tr("Training wird geladen …")}><span className="size-10 animate-spin rounded-full border-2 border-line border-t-primary" /></div>}>
          <TrainingTab calendarOn={calOn} onCalendarEnable={setCalOn} gym={{ ...GYM_DEFAULT, ...store.gym, prefs: { ...GYM_DEFAULT.prefs, ...store.gym?.prefs } }}
            setGym={(fn) => setStore((s) => ({ ...s, gym: fn({ ...GYM_DEFAULT, ...s.gym, prefs: { ...GYM_DEFAULT.prefs, ...s.gym?.prefs } }) }))}
            exclusions={store.profile.exclusions} experience={store.profile.experience} onTour={startSectionTour}
            sync={{ on: sync.on, status: sync.state.status, at: sync.state.at, onEnable: () => { sync.setOn(true); toast.success(tr("Geräte-Sync ist an – deine Trainings landen in deiner OneDrive (Apps/Kineo).")); }, onSync: () => void sync.syncNow() }}
            sub={trainSub} onSub={(x) => go(`tr-${x}`)} favorites={store.favorites} onToggleFav={toggleFav} />
          </Suspense>
        </KeepAlive>
        )}
        {seen.includes("profil") && (
          <KeepAlive mode={tab === "profil" ? "visible" : "hidden"}>
          <section aria-labelledby="dt-h" className="mx-auto max-w-4xl space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0">
                <span className="mv-scope-both inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider"><Briefcase className="size-3.5 text-[var(--mv-buero-ink)]" aria-hidden="true" /><Dumbbell className="size-3.5 text-[var(--mv-studio-ink)]" aria-hidden="true" />{tr("Gemeinsam für Büro & Studio")}</span>
                <h1 id="dt-h" className="mv-page-title mt-2">{tr("Profil")}</h1>
                <p className="mt-1 text-sm text-foreground/75">{tr("Hier pflegst du, was beide Teile nutzen – und die Einstellungen für jeden Teil.")}</p>
              </div>
              
            </div>
            <div data-tour="pf-toc" className="flex flex-wrap items-start gap-2">
              <div className="min-w-0 flex-1 basis-64"><SettingsFinder onPick={(to) => { if (to.startsWith("prof-")) { openProf(to); window.setTimeout(() => { const el = document.getElementById(to); el?.classList.add("mv-flash"); window.setTimeout(() => el?.classList.remove("mv-flash"), 1600); }, 380); } else if (to.startsWith("planen:")) { openChapter("bp", to.slice(7)); go("planen"); } else go(to as NavId); }} /></div>
              <Button variant="ghost" className="h-11 rounded-xl text-primary" onClick={() => setProfOpenAll(profOpen.length < PROF_SECTIONS.length)}>
                <ChevronDown className={cn("transition-transform", profOpen.length >= PROF_SECTIONS.length && "rotate-180")} aria-hidden="true" />{profOpen.length < PROF_SECTIONS.length ? tr("Alle aufklappen") : tr("Alle zuklappen")}
              </Button>
            </div>
            <ProfSection id="prof-me" title={tr("Über dich")} sub={tr("Geschlecht, Alter, Größe, Gewicht und Alltag – Grundlage für Energiebedarf, Normwerte und Pulszonen")} scope="both" icon={UserRound} status={meStatus} open={profOpen.includes("prof-me")} onToggle={toggleProf}>
            <PersonProfile gym={{ ...GYM_DEFAULT, ...store.gym, prefs: { ...GYM_DEFAULT.prefs, ...store.gym?.prefs } }}
              setGym={(fn) => setStore((s) => ({ ...s, gym: fn({ ...GYM_DEFAULT, ...s.gym, prefs: { ...GYM_DEFAULT.prefs, ...s.gym?.prefs } }) }))} />
            </ProfSection>
            <ProfSection id="prof-week" title={tr("Deine Woche")} sub={tr("Büro-Pausen und Studio-Termine auf einen Blick")} scope="both" icon={CalendarDays} status={undefined} open={profOpen.includes("prof-week")} onToggle={toggleProf}>
              <WeekBoard plan={weekBoard} onBreak={startBreakFor} onStudio={() => go("tr-start")} />
            </ProfSection>
            <ProfSection id="prof-set" title={tr("Darstellung")} sub={tr("Sprache, Design, 3D-Umgebung und Barrierefreiheit")} scope="both" icon={Gauge} status={setStatus} open={profOpen.includes("prof-set")} onToggle={toggleProf}>
            <Panel className="space-y-5 p-5">
              <div>
                <h3 className="text-lg font-semibold">{tr("Sprache und Darstellung")}</h3>
                <p className="text-sm text-foreground/80">{tr("Die 3D-Umgebung wählst du unabhängig vom Design der App.")}</p>
              </div>
              <div className="flex flex-wrap gap-4">
              <Segmented label={tr("Sprache")} value={lang} onChange={(v: Lang) => setLangState(v)} options={[{ value: "de", label: "Deutsch" }, { value: "en", label: "English" }]} />
              <Segmented label={tr("3D-Umgebung")} value={envPref} onChange={changeEnv} options={[{ value: "studio", label: tr("Studio") }, { value: "buero", label: tr("Homeoffice") }, { value: "futur", label: tr("Futuristisch") }]} />
              </div>
              <AppearanceSettings world={mode} onPreviewSplash={() => setSplash(true)} value={look} onChange={setLook} theme={theme} onTheme={(v: ThemePref) => setTheme(v)} />
              <div className="grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
                <h3 className="text-lg font-semibold sm:col-span-2">{tr("Barrierefreiheit")}</h3>
                <div className="flex items-start gap-3 rounded-xl border border-line bg-sunken p-3">
                  <Switch id="a11y-motion" checked={store.a11y.reduceMotion} onCheckedChange={(v) => setStore((s) => ({ ...s, a11y: { ...s.a11y, reduceMotion: v } }))} />
                  <div><Label htmlFor="a11y-motion">{tr("Bewegung reduzieren")}</Label><p className="text-xs text-foreground/75">{tr("Schaltet Effekte und Mikrobewegungen aus; die Figur zeigt die Zielposition als Standbild.")}</p></div>
                </div>
                <div className="flex items-start gap-3 rounded-xl border border-line bg-sunken p-3">
                  <Switch id="a11y-text" checked={store.a11y.largeText} onCheckedChange={(v) => setStore((s) => ({ ...s, a11y: { ...s.a11y, largeText: v } }))} />
                  <div><Label htmlFor="a11y-text">{tr("Größere Schrift")}</Label><p className="text-xs text-foreground/75">{tr("Vergrößert alle Texte um etwa 12 %.")}</p></div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 border-t border-line pt-5">
                <Button variant="outline" onClick={() => setTourOpen(true)}><Sparkles aria-hidden="true" />{tr("Einführungstour starten")}</Button>
                <Button variant="outline" onClick={() => setKeysOpen(true)}><Keyboard aria-hidden="true" />{tr("Tastenkürzel anzeigen")}</Button>
                <Button variant="outline" onClick={() => { openChapter("bp", "erinnern"); setTab("planen"); }}><CalendarClock aria-hidden="true" />{tr("Erinnerungen einstellen")}</Button>
              </div>
            </Panel>
            </ProfSection>
            <ProfSection id="prof-coach" title={tr("Coach & Ansagen")} sub={tr("Stimme, wie viel sie spricht, Klänge und Vibration – für Büro und Studio")} scope="both" icon={Volume2} status={coachStatus} open={profOpen.includes("prof-coach")} onToggle={toggleProf}>
            <Panel className="space-y-5 p-5">
              <VoiceSettings everywhere onChange={() => setCoachTick((n) => n + 1)} />
              <SoundSettings />
              <div className="grid gap-3 border-t border-line pt-5 sm:grid-cols-2">
                {([["movelet:countdown", tr("Start-Countdown"), tr("3 · 2 · 1 vor dem Start einer Bewegungspause.")], ["movelet:haptics", tr("Vibration"), tr("Kurzes Vibrieren bei Countdown und Seitenwechsel (Smartphone).")]] as const).map(([k, label, desc]) => (
                  <div key={k} className="flex items-start gap-3 rounded-xl border border-line bg-sunken p-3">
                    <Switch id={k} checked={prefs[k] !== "0"} onCheckedChange={(v) => setPref(k, v ? "1" : "0")} />
                    <div><Label htmlFor={k}>{label}</Label><p className="text-xs text-foreground/75">{desc}</p></div>
                  </div>
                ))}
              </div>
              <p className="text-xs text-foreground/65">{tr("Dieselben Einstellungen erreichst du während eines Workouts über das Zahnrad im Player.")}</p>
            </Panel>
            </ProfSection>
            <ProfSection id="prof-day" title={tr("Mein Arbeitstag")} sub={tr("Arbeitstage, Arbeitszeit, Mittagspause und deine Bedingungen")} scope="buero" icon={CalendarClock} status={dayStatus} open={profOpen.includes("prof-day")} onToggle={toggleProf}>
            <Panel className="space-y-5 p-5">
              <ToggleGroupField label={tr("Arbeitstage")}>
                {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                  <Toggle key={d} pressed={store.workdays.includes(d)} onClick={() => { if (store.workdays.length === 1 && store.workdays.includes(d)) { toast(tr("Mindestens ein Arbeitstag bleibt ausgewählt.")); return; } setStore((s) => ({ ...s, workdays: s.workdays.includes(d) ? s.workdays.filter((x) => x !== d) : [...s.workdays, d] })); }}>
                    {tr(["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"][d])}
                  </Toggle>
                ))}
              </ToggleGroupField>
              <div className="grid gap-4 sm:grid-cols-2">
                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium">{tr("Arbeitszeit")}</legend>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="wt-from" className="sr-only">{tr("Beginn")}</Label><Input id="wt-from" type="time" value={store.reminders.from} onChange={(e) => e.target.value && setRem({ from: e.target.value })} className="h-10 w-32 bg-sunken" />
                    <span aria-hidden="true">–</span>
                    <Label htmlFor="wt-to" className="sr-only">{tr("Ende")}</Label><Input id="wt-to" type="time" value={store.reminders.to} onChange={(e) => e.target.value && setRem({ to: e.target.value })} className="h-10 w-32 bg-sunken" />
                  </div>
                  <p className="text-xs text-foreground/75">{tr("Erinnerungen und Pausenplanung nur in dieser Zeit.")}</p>
                </fieldset>
                <fieldset className="space-y-2">
                  <legend className="flex items-center gap-2 text-sm font-medium">
                    <Switch id="lunch-on" checked={store.lunch.on} onCheckedChange={(v) => setStore((s) => ({ ...s, lunch: { ...s.lunch, on: v } }))} />
                    <Label htmlFor="lunch-on">{tr("Mittagspause")}</Label>
                  </legend>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="lu-from" className="sr-only">{tr("Beginn")}</Label><Input id="lu-from" type="time" disabled={!store.lunch.on} value={store.lunch.from} onChange={(e) => e.target.value && setStore((s) => ({ ...s, lunch: { ...s.lunch, from: e.target.value } }))} className="h-10 w-32 bg-sunken" />
                    <span aria-hidden="true">–</span>
                    <Label htmlFor="lu-to" className="sr-only">{tr("Ende")}</Label><Input id="lu-to" type="time" disabled={!store.lunch.on} value={store.lunch.to} onChange={(e) => e.target.value && setStore((s) => ({ ...s, lunch: { ...s.lunch, to: e.target.value } }))} className="h-10 w-32 bg-sunken" />
                  </div>
                  <p className="text-xs text-foreground/75">{tr("Wird im Kalender freigehalten – keine Pausen, keine Erinnerungen.")}</p>
                </fieldset>
              </div>
              <Segmented label={tr("Wochenziel (Pausen)")} value={store.weeklyGoal} onChange={(g) => setStore((s) => ({ ...s, weeklyGoal: g }))} options={[5, 8, 10, 15, 20].map((g) => ({ value: g, label: String(g) }))} />
              <fieldset className="space-y-2 border-t border-line pt-4">
                <legend className="text-sm font-medium">{tr("Wenn-Dann-Pläne")}</legend>
                <p className="text-xs text-foreground/75">{tr("Feste Auslöser im Alltag machen Pausen zur Gewohnheit. Kineo erinnert dich genau dann – auch ohne feste Erinnerungszeiten.")}</p>
                <ul className="space-y-2">
                  {ANCHORS.map((a) => {
                    const on = (store.anchors ?? []).includes(a.id);
                    const needsCal = a.id === "meeting" && !calOn;
                    return (
                      <li key={a.id} className={cn("flex items-start gap-3 rounded-xl border p-3", on ? "border-primary/60 bg-primary/10" : "border-line bg-sunken")}>
                        <Switch id={`anc-${a.id}`} checked={on} onCheckedChange={(v) => setStore((s) => ({ ...s, anchors: v ? [...(s.anchors ?? []), a.id] : (s.anchors ?? []).filter((x) => x !== a.id) }))} />
                        <div className="min-w-0">
                          <Label htmlFor={`anc-${a.id}`} className="leading-snug"><span className="text-foreground/70">{tr(a.when)},</span> {tr(a.then)}.</Label>
                          {needsCal && on && <p className="mt-1 text-xs text-warn">{tr("Braucht die Kalenderverbindung (Planen).")}</p>}
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <p className="text-xs text-foreground/65">{tr("Erinnerungen erscheinen, solange Kineo geöffnet ist (auch im Hintergrund-Tab).")}</p>
              </fieldset>
            </Panel>
              <Panel className="space-y-4 p-5">
                <h2 className="text-lg font-semibold">{tr("Deine Bedingungen")}</h2>
                <dl className="grid grid-cols-[130px_minmax(0,1fr)] gap-y-2 text-sm">
                  <dt className="text-foreground/75">{tr("Position")}</dt><dd>{tr(POS_LABEL[store.profile.posMode])}</dd>
                  <dt className="text-foreground/75">{tr("Hilfsmittel")}</dt><dd>{store.profile.equipment.length ? store.profile.equipment.map((q) => equipLabel(q)).join(", ") : tr("keine")}</dd>
                  <dt className="text-foreground/75">{tr("Erfahrung")}</dt><dd>{tr(["Wenig", "Mittel", "Viel"][store.profile.experience - 1])}</dd>
                  <dt className="text-foreground/75">{tr("Vermeiden")}</dt><dd>{store.profile.exclusions.length ? store.profile.exclusions.map((t) => tagLabel(t)).join(", ") : tr("nichts")}</dd>
                </dl>
                <Button variant="outline" onClick={() => setStore((s) => ({ ...s, onboarded: false }))}>{tr("Bedingungen ändern")}</Button>
              </Panel>
            </ProfSection>
            <ProfSection id="prof-studio" title={tr("Mein Studio")} sub={tr("Vorhandene Gewichte, Ergometer-Werte und Gesundheits-Check fürs Training")} scope="studio" icon={Dumbbell} status={undefined} open={profOpen.includes("prof-studio")} onToggle={toggleProf}>
              <Panel className="flex flex-wrap items-center gap-3 p-4">
                <p className="min-w-0 flex-1 text-sm text-foreground/80">{tr("Gewichte, fehlende Geräte, Musik, Ergometer-Werte und Gesundheits-Check pflegst du direkt im Studio – dort, wo du sie brauchst.")}</p>
                <Button className="h-11 rounded-xl" onClick={() => { go("tr-start"); window.setTimeout(() => window.dispatchEvent(new Event("kineo:mein-studio")), 300); }}><Dumbbell aria-hidden="true" />{tr("Mein Studio öffnen")}</Button>
              </Panel>
            </ProfSection>
            <ProfSection id="prof-feedback" title={tr("Meine Rückmeldungen")} sub={tr("Was du gemeldet hast und was daraus geworden ist – neu, geplant, umgesetzt")} scope="both" icon={MessageSquarePlus} status={undefined} open={profOpen.includes("prof-feedback")} onToggle={toggleProf}>
              <Panel className="p-5">{profOpen.includes("prof-feedback") && <MyFeedbackList mail={me.data?.mail ?? undefined} />}</Panel>
            </ProfSection>
            <ProfSection id="prof-release" title={tr("Fassung & Neuigkeiten")} sub={tr("App-Stand, Was ist neu?, Beta-Kanal")} scope="both" icon={Sparkles} status={APP_VERSION} open={profOpen.includes("prof-release")} onToggle={toggleProf}>
              <Panel className="space-y-4 p-5">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold">{tr("App-Stand")}:</span>
                  <span className="tabular-nums">{standLabel()}</span>
                  <BetaBadge />
                </div>
                <ReleaseNotes limit={2} />
                <Button variant="outline" className="h-11" onClick={() => setWhatsNew(true)}><Sparkles aria-hidden="true" />{tr("Was ist neu?")}</Button>
              </Panel>
            </ProfSection>
            <ProfSection id="prof-licence" title={tr("Lizenz")} sub={tr("Lizenzschlüssel, Freischaltung und Konditionen")} scope="both" icon={KeyRound} status={licStatus} open={profOpen.includes("prof-licence")} onToggle={toggleProf}>
              <LicencePanel />
            </ProfSection>
            <ProfSection id="prof-data" title={tr("Daten & Datenschutz")} sub={tr("Was gespeichert wird, Export, Sicherung und Löschen")} scope="both" icon={ShieldCheck} status={dataStatus} open={profOpen.includes("prof-data")} onToggle={toggleProf}>
              <Panel className="space-y-4 p-5">
                <h2 className="text-lg font-semibold">{sync.on ? tr("Deine Daten liegen auf diesem Gerät und in deiner OneDrive") : tr("Deine Daten bleiben auf diesem Gerät")}</h2>
                <dl className="grid grid-cols-[150px_minmax(0,1fr)] gap-y-2 text-sm">
                  <dt className="text-foreground/75">{tr("Verlauf")}</dt><dd className="tabular-nums">{store.history.length} {tr("Pausen")}</dd>
                  <dt className="text-foreground/75">{tr("Gesperrte Übungen")}</dt><dd className="tabular-nums">{store.blocked.length}</dd>
                  <dt className="text-foreground/75">{tr("Kalenderzugriff")}</dt><dd className="flex flex-wrap items-center gap-2">{calOn ? tr("Outlook: nur Frei/Gebucht") : tr("nicht erteilt")}<Button variant="link" className="h-auto p-0 text-sm" onClick={() => setCalOn(!calOn)}>{calOn ? tr("Zugriff beenden") : tr("Outlook-Kalender verwenden")}</Button></dd>
                  <dt className="text-foreground/75">{tr("Favoriten")}</dt><dd className="tabular-nums">{store.favorites.length}</dd>
                  <dt className="text-foreground/75">{tr("Eigene Pausen")}</dt><dd className="tabular-nums">{store.customRoutines.length}</dd>
                  {IS_WEB && (<>
                    <dt className="text-foreground/75">{tr("Speicher im Browser")}</dt>
                    <dd>{isMemoryStorage() ? tr("nur im Arbeitsspeicher – beim Schließen weg") : persisted === true ? tr("dauerhaft geschützt") : persisted === false ? tr("Browser darf bei Platzmangel löschen – Sicherung empfohlen") : tr("keine Angabe des Browsers")}</dd>
                    <dt className="text-foreground/75">{tr("Letzte Sicherung")}</dt>
                    <dd>{backupAt ? new Date(backupAt).toLocaleString(locale(), { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : sync.on ? tr("automatisch über deine OneDrive") : tr("noch keine")}</dd>
                  </>)}
                </dl>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" onClick={() => { void saveBackup(store).then((ok) => { if (ok) { setBackupAt(lastBackup()); toast.success(tr("Sicherung gespeichert")); } }); }}><Download aria-hidden="true" />{tr("Sicherung speichern")}</Button>
                  <Button variant="outline" onClick={exportCsv} disabled={!store.history.length}><Download aria-hidden="true" />{tr("Verlauf als CSV (Excel)")}</Button>
                  <Button variant="outline" onClick={() => importRef.current?.click()}><Upload aria-hidden="true" />{tr("Sicherung einspielen")}</Button>
                  <input ref={importRef} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={async (e) => {
                    const f = e.target.files?.[0]; e.target.value = "";
                    if (!f) return;
                    try {
                      const b = parseBackup(await f.text());
                      setStore({ ...DEFAULT, ...(b.store as Partial<Store>) });
                      const n = b.settings ? applySettings(b.settings) : 0;
                      toast.success(tr("Sicherung eingespielt"), { description: n ? tr("Mit {n} Einstellungen (Stimme, Töne, Aussehen, Zeiten).", { n }) : undefined });
                    } catch { toast.error(tr("Die Datei ist keine gültige Kineo-Sicherung.")); }
                  }} />
                  <Button variant="outline" onClick={() => { setStore((s) => ({ ...s, history: [] })); toast(tr("Verlauf gelöscht")); }}><Trash2 aria-hidden="true" />{tr("Verlauf löschen")}</Button>
                  <Button variant="destructive" onClick={() => setConfirmReset(true)}><Trash2 aria-hidden="true" />{tr("Alles löschen")}</Button>
                </div>
              </Panel>
            {store.blocked.length > 0 && (
              <Panel className="p-5">
                <h2 className="mb-3 text-lg font-semibold">{tr("Gesperrte Übungen")}</h2>
                <ul className="divide-y divide-line">
                  {store.blocked.map((id) => (
                    <li key={id} className="flex items-center justify-between py-2 text-sm">
                      <span>{byId(id) ? exName(byId(id)!) : id}</span>
                      <Button variant="ghost" size="sm" onClick={() => setStore((s) => ({ ...s, blocked: s.blocked.filter((x) => x !== id) }))}><Undo2 aria-hidden="true" />{tr("Freigeben")}</Button>
                    </li>
                  ))}
                </ul>
              </Panel>
                        )}
            </ProfSection>
            <ProfSection id="prof-profiles" title={tr("Profile auf diesem Gerät")} sub={tr("Mehrere Personen oder ein Testprofil – getrennt gehalten")} scope="both" icon={Users} status={tr("Ein Profil")} open={profOpen.includes("prof-profiles")} onToggle={toggleProf}>
              <ProfilePanel />
            </ProfSection>
            <ProfSection
 id="prof-mobile" title={tr("Smartphone & Verbindungen")} sub={tr("Geräte abgleichen, aufs Handy holen, Erinnerungen")} scope="both" icon={Smartphone} status={syncStatus} open={profOpen.includes("prof-mobile")} onToggle={toggleProf}>
            <div className="grid gap-5 md:grid-cols-2">
              <Panel className="space-y-4 p-5">
                <div className="flex items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary" aria-hidden="true"><Cloud className="size-5" /></span>
                  <div className="min-w-0 flex-1">
                    <Label htmlFor="sync-sw" className="text-base font-semibold">{IS_WEB ? tr("Geräte-Sync mit Microsoft-Konto") : tr("Geräte-Sync über OneDrive")}</Label>
                    <p className="text-sm text-foreground/80">{tr("Verlauf, Favoriten, eigene Pausen, Workouts und Einstellungen auf Laptop und Smartphone gleich halten. Gespeichert als eine Datei in deiner OneDrive unter Apps/Kineo.")}</p>
                  </div>
                  <Switch id="sync-sw" checked={sync.on} onCheckedChange={(v) => { if (IS_WEB && v && !webSignedIn()) { setConnectOpen(true); return; } sync.setOn(v); }} />
                </div>
                {IS_WEB && sync.webAcc && (
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="min-w-0 flex-1 truncate text-foreground/85">{tr("Angemeldet als {n}", { n: sync.webAcc.mail || sync.webAcc.name || "" })}</span>
                    <Button variant="ghost" size="sm" onClick={sync.signOut}>{tr("Abmelden")}</Button>
                  </div>
                )}
                {IS_WEB && sync.needLogin && (
                  <div className="space-y-2 rounded-xl border border-primary/35 bg-primary/10 p-3 text-sm">
                    <p>{tr("Die Microsoft-Anmeldung muss kurz bestätigt werden – meist ohne Passwort. Deine Daten auf diesem Gerät bleiben erhalten und werden danach abgeglichen.")}</p>
                    <Button variant="outline" size="sm" onClick={() => void renewWebLogin().catch(() => setConnectOpen(true))}>{tr("Erneut anmelden")}</Button>
                  </div>
                )}
                {sync.on && (
                  <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-sunken px-3 py-2 text-sm" role="status">
                    <span className={cn("size-2 rounded-full", sync.state.status === "ok" ? "bg-primary shadow-[0_0_8px_var(--primary)]" : sync.state.status === "fehler" ? "bg-danger-fg" : "animate-pulse bg-[var(--mv-warn)]")} aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      {sync.state.status === "sync" ? tr("Gleiche ab …")
                        : sync.state.status === "fehler" ? `${tr("Abgleich fehlgeschlagen. Bitte OneDrive-Verbindung prüfen.")}${sync.state.step ? ` (${tr("Schritt")}: ${tr(sync.state.step)})` : ""}`
                          : sync.state.at ? tr("Zuletzt abgeglichen: {time}", { time: new Date(sync.state.at).toLocaleString(locale(), { weekday: "short", hour: "2-digit", minute: "2-digit" }) }) : tr("Bereit")}
                    </span>
                    <Button variant="outline" size="sm" onClick={() => void sync.syncNow()} disabled={sync.state.status === "sync"}><RotateCcw aria-hidden="true" />{tr("Jetzt abgleichen")}</Button>
                  </div>
                )}
                <p className="text-xs text-foreground/70">{tr("Kalenderdaten werden nie gespeichert oder abgeglichen.")}</p>
              </Panel>
              <Panel className="space-y-4 p-5">
                <div className="flex items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--mv-accent2)]/20 text-[var(--mv-accent2)]" aria-hidden="true"><Smartphone className="size-5" /></span>
                  <div className="min-w-0"><p className="text-base font-semibold">{tr("Auf dem Smartphone nutzen")}</p><p className="text-sm text-foreground/80">{tr("Schick dir den Link aufs Handy und lege ihn auf den Startbildschirm.")}</p></div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {!IS_WEB && <Button variant="outline" onClick={() => void sendLinkToTeams()}><Send aria-hidden="true" />{tr("Link per Teams an mich")}</Button>}
                  {!IS_WEB && <Button variant="outline" onClick={() => void sendLinkMail()}><Mail aria-hidden="true" />{tr("Link per Mail an mich")}</Button>}
                  <Button variant="ghost" onClick={() => { void navigator.clipboard?.writeText(APP_URL).then(() => toast.success(tr("Link kopiert")), () => toast.error(tr("Kopieren nicht möglich"))); }}><Copy aria-hidden="true" />{tr("Link kopieren")}</Button>
                </div>
                <ol className="list-decimal space-y-1 pl-5 text-sm text-foreground/85">
                  <li>{tr("iPhone: Link in Safari öffnen → Teilen → „Zum Home-Bildschirm“.")}</li>
                  <li>{tr("Android: Link in Chrome öffnen → Menü ⋮ → „Zum Startbildschirm hinzufügen“.")}</li>
                  {!IS_WEB && <li>{tr("Erinnerungen aufs Handy: Im Planer „Ganze Woche in Outlook eintragen“ – die Outlook-App meldet sich 1 Minute vor jeder Pause.")}</li>}
                </ol>
              </Panel>
              {IS_WEB && (
                <Panel className="space-y-4 p-5">
                  <div className="flex items-start gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary" aria-hidden="true"><Share2 className="size-5" /></span>
                    <div className="min-w-0"><p className="text-base font-semibold">{tr("Weitergeben")}</p><p className="text-sm text-foreground/80">{tr("Schick den Link an jemanden, der auch kurze Pausen braucht.")}</p></div>
                  </div>
                  <ShareApp />
                </Panel>
              )}
              {IS_WEB && (
                <Panel className="space-y-3 p-5">
                  <p className="text-base font-semibold">{tr("Bereit zum Hosten")}</p>
                  <HostingReadiness />
                </Panel>
              )}
            </div>
            <div className="mt-5">
              <p className="mb-2 text-base font-semibold">{tr("Verbindungen")}</p>
              <ProviderPanel />
            </div>
            </ProfSection>
            <p className="flex flex-wrap items-start gap-2 text-sm text-foreground/85"><Gauge className="mt-0.5 size-4 shrink-0" aria-hidden="true" /><span className="min-w-0 flex-1">{tr("Kineo ist kein Medizinprodukt und stellt keine Diagnosen. Kurze Bewegungspausen ergänzen andere Bewegung im Alltag, ersetzen sie aber nicht.")}</span><Button variant="link" size="sm" className="h-auto p-0" onClick={() => setLegalOpen(true)}>{tr("Rechtliches")}</Button></p>
            <Dialog open={confirmReset} onOpenChange={setConfirmReset}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{tr("Alle Daten löschen?")}</DialogTitle>
                  <DialogDescription>{sync.on ? tr("Profil, Verlauf, Sperrliste und Erinnerungen werden von diesem Gerät entfernt, der Geräte-Sync wird beendet und die Sync-Datei in deiner OneDrive gelöscht. Das lässt sich nicht rückgängig machen.") : tr("Profil, Verlauf, Sperrliste und Erinnerungen werden von diesem Gerät entfernt. Das lässt sich nicht rückgängig machen.")}</DialogDescription>
                </DialogHeader>
                <DialogFooter className="gap-2 sm:gap-2">
                  <Button variant="outline" onClick={() => setConfirmReset(false)}>{tr("Abbrechen")}</Button>
                  <Button variant="destructive" onClick={async () => {
                    try { await sync.wipe(); } catch { toast.error(tr("Die Sync-Datei in deiner OneDrive konnte nicht gelöscht werden. Bitte unter Apps/Kineo manuell entfernen.")); }
                    Object.keys(localStorage).filter((k) => k.startsWith("movelet:")).forEach((k) => localStorage.removeItem(k)); setStore(DEFAULT); setConfirmReset(false); setTab("heute");
                  }}>{tr("Alles löschen")}</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </section>
        </KeepAlive>
        )}
        </div>
      </div>
    </div>
  );
}
