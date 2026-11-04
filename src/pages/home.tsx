import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import {
  Activity, AlertTriangle, BellRing, BookOpen, CalendarClock, ChevronLeft, ChevronRight, Download, Eye, Feather, Gauge, Info,
  PictureInPicture2, Pause, Play, RotateCcw, Search, Shuffle, SkipBack, SkipForward, Trash2, Undo2, UserRound, Volume2, VolumeX, X, Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { useAppShortcut, useShortcutScope } from "@/components/shortcut-provider";
import { Mannequin3D, type View as CamView } from "@/components/mannequin/mannequin-3d";
import { clipInfo } from "@/components/mannequin/clips";
import { beep, speak, speechSupported, stopSpeaking } from "@/lib/coach";
import { Eyebrow, Panel, RingTimer, Segmented, Stat, Toggle, ToggleGroupField } from "@/components/movelet-ui";
import { cn } from "@/lib/utils";
import {
  AREA_GROUPS, DETAILS, EQUIP_LABEL, EXERCISES, REGION_LABEL, TAG_LABEL, alternative, fmt, generate, hardExclusion,
  type Equip, type Exercise, type GenInput, type Item, type PosMode, type Region, type Routine, type Tag,
} from "@/data/movelet";

/* ───────────── Lokale Speicherung (Privacy by Default: nichts verlässt das Gerät) ───────────── */

interface Profile { posMode: PosMode; equipment: Equip[]; chairStable: boolean; experience: 1 | 2 | 3; exclusions: Tag[]; floorOk: boolean }
interface Entry { at: string; minutes: number; ids: string[]; completed: boolean; fit?: "nein" | "teils" | "ja"; intensity?: "zu leicht" | "passend" | "zu viel"; complaint?: boolean }
interface Reminders { on: boolean; mode: "zeiten" | "intervall"; times: string[]; interval: number; max: number; from: string; to: string }
interface Adapt { intensity: 1 | 2 | 3; regionLowUntil: Partial<Record<Region, string>>; dismissedOffer?: string }
interface Store { onboarded: boolean; profile: Profile; blocked: string[]; history: Entry[]; reminders: Reminders; weeklyGoal: number; adapt: Adapt }

const KEY = "movelet:v1";
const DEFAULT: Store = {
  onboarded: false,
  profile: { posMode: "gemischt", equipment: ["tisch", "wand"], chairStable: false, experience: 1, exclusions: [], floorOk: false },
  blocked: [],
  history: [],
  reminders: { on: false, mode: "zeiten", times: ["10:00", "13:00", "16:00"], interval: 60, max: 4, from: "08:30", to: "17:30" },
  weeklyGoal: 8,
  adapt: { intensity: 1, regionLowUntil: {} },
};

function useStore() {
  const [store, setStore] = useState<Store>(() => {
    try { const raw = localStorage.getItem(KEY); return raw ? { ...DEFAULT, ...JSON.parse(raw) } : DEFAULT; } catch { return DEFAULT; }
  });
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* Speicher voll oder gesperrt: App läuft ohne Verlauf */ } }, [store]);
  return [store, setStore] as const;
}

const DURATIONS = [2, 3, 5, 8, 10, 15, 20];
const FOCI: Region[] = ["ganzkoerper", "nacken", "schultern", "bws", "ruecken", "handgelenke", "huefte", "beine", "sprunggelenke", "entspannung"];
const ALL_EQUIP: Equip[] = ["stuhl", "tisch", "wand", "band", "hantel", "matte", "rolle", "ball"];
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
function Stage({ ex, seated, className, speed = 1, playing = true, still = false, compact, onCycle }: {
  ex: Exercise; seated: boolean; className?: string; speed?: number; playing?: boolean; still?: boolean; compact?: boolean; onCycle?: (n: number) => void;
}) {
  const [view, setView] = useState<CamView | undefined>(undefined);
  const [ghost, setGhost] = useState(true);
  useEffect(() => { setView(undefined); }, [ex.id]);
  return (
    <div className={cn("mv-stage relative overflow-hidden rounded-2xl border border-white/10", className)}>
      <Mannequin3D exerciseId={ex.id} regions={ex.regions} seated={seated} view={view} speed={speed} playing={playing} still={still} ghost={ghost} onCycle={onCycle}
        label={`Animation: ${ex.de}. ${ex.steps.join(" ")}`} className="absolute inset-0" />
      <div className={cn("absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2", compact && "inset-x-2 bottom-2")}>
        <div className="flex gap-1 rounded-xl border border-white/10 bg-black/45 p-1 backdrop-blur" role="group" aria-label="Kameraansicht">
          {(["three", "front", "side", "high"] as CamView[]).map((v) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(view === v ? undefined : v)}
              className={cn("h-8 rounded-lg px-2.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-ring", view === v ? "bg-white/15 text-foreground" : "text-foreground/80 hover:text-foreground")}>
              {VIEW_LABEL[v]}
            </button>
          ))}
        </div>
        <button type="button" aria-pressed={ghost} onClick={() => setGhost((g) => !g)}
          className={cn("flex h-10 items-center gap-1.5 rounded-xl border border-white/10 bg-black/45 px-3 text-xs font-medium backdrop-blur focus-visible:outline-2 focus-visible:outline-ring", ghost ? "text-foreground" : "text-foreground/80")}>
          <Eye className="size-3.5" aria-hidden="true" />Zielposition
        </button>
      </div>
    </div>
  );
}

/** Körperkarte: Anteil der Bewegungszeit je Region (Farbe ist hier die Information). */
function BodyMap({ secs, title }: { secs: Partial<Record<Region, number>>; title: string }) {
  const max = Math.max(1, ...Object.values(secs).map((v) => v ?? 0));
  const op = (r: Region) => 0.1 + 0.9 * ((secs[r] ?? 0) / max);
  const shape = (r: Region, el: ReactNode) => <g key={r} style={{ opacity: op(r) }} className="fill-primary">{el}</g>;
  const rows = (Object.keys(REGION_LABEL) as Region[]).filter((r) => (secs[r] ?? 0) > 0).sort((a, b) => (secs[b] ?? 0) - (secs[a] ?? 0));
  return (
    <figure className="flex items-start gap-5">
      <svg viewBox="0 0 120 230" className="h-52 w-auto shrink-0" role="img" aria-labelledby="bm-t bm-d">
        <title id="bm-t">{title}</title>
        <desc id="bm-d">{rows.length ? rows.map((r) => `${REGION_LABEL[r]} ${fmt(secs[r] ?? 0)}`).join(", ") : "Noch keine Bewegungszeit"}</desc>
        <g className="fill-none stroke-white/20" strokeWidth="1.5">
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
        <path d="M30 48l-12 70M90 48l12 70" className="stroke-white/20" strokeWidth="6" strokeLinecap="round" />
      </svg>
      <figcaption className="min-w-0 flex-1">
        <p className="mb-2 text-sm font-medium">{title}</p>
        {rows.length === 0 ? <p className="text-sm">Noch keine Bewegungszeit.</p> : (
          <ul className="space-y-1.5 text-sm">
            {rows.map((r) => (
              <li key={r} className="flex justify-between gap-3 border-b border-white/10 pb-1.5">
                <span>{REGION_LABEL[r]}</span><span className="tabular-nums">{fmt(secs[r] ?? 0)}</span>
              </li>
            ))}
          </ul>
        )}
      </figcaption>
    </figure>
  );
}

/* ───────────── Onboarding ───────────── */

function Onboarding({ initial, onDone }: { initial: Profile; onDone: (p: Profile, tryNow: boolean) => void }) {
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Profile>(initial);
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const headRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => { headRef.current?.focus(); }, [step]);
  const preview = EXERCISES.find((e) => e.id === (step === 0 ? "EX-017" : step === 1 ? "EX-004" : "EX-042"))!;
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:py-14">
      <div className="flex flex-col">
        <div className="mb-8 flex items-center gap-3"><Logo /><span className="text-lg font-semibold tracking-tight">Movelet</span></div>
        <ol className="mb-8 flex gap-2" aria-label="Fortschritt">
          {["Sicherheit", "Deine Bedingungen", "Vermeiden"].map((s, k) => (
            <li key={s} aria-current={k === step ? "step" : undefined} className={cn("h-1 flex-1 rounded-full transition-colors", k <= step ? "bg-primary shadow-[0_0_12px_var(--primary)]" : "bg-white/10")}>
              <span className="sr-only">{s}</span>
            </li>
          ))}
        </ol>
        {step === 0 && (
          <section className="space-y-6">
            <h1 ref={headRef} tabIndex={-1} className="text-3xl font-semibold tracking-tight outline-none md:text-4xl">Bewegungspausen, die in deinen Arbeitstag passen</h1>
            <Panel className="p-5 text-[15px] leading-relaxed">
              <p className="mb-3 flex items-center gap-2 font-medium"><Info className="size-4 text-primary" aria-hidden="true" />Bevor du startest</p>
              <p>Movelet bietet sanfte Bewegungspausen für gesunde Erwachsene. Es ersetzt keine ärztliche oder physiotherapeutische Beratung.</p>
              <p className="mt-2">Starte keine Routine bei akuten Schmerzen, Fieber, frischen Verletzungen oder wenn dir ärztlich von Bewegung abgeraten wurde.</p>
              <p className="mt-2">Brich sofort ab bei Schmerz, Schwindel, Atemnot, Druck in der Brust, Taubheit oder Kribbeln. Lass anhaltende Beschwerden ärztlich abklären.</p>
            </Panel>
            <Button size="lg" className="h-12 px-6 text-base" onClick={() => setStep(1)}>Verstanden</Button>
          </section>
        )}
        {step === 1 && (
          <section className="space-y-6">
            <h1 ref={headRef} tabIndex={-1} className="text-3xl font-semibold tracking-tight outline-none">Wo und womit bewegst du dich?</h1>
            <Segmented label="Meistens im" value={p.posMode} onChange={(v) => setP({ ...p, posMode: v })}
              options={(["sitzen", "stehen", "gemischt"] as PosMode[]).map((m) => ({ value: m, label: POS_LABEL[m] }))} />
            <ToggleGroupField label="Griffbereit">
              {ALL_EQUIP.map((e) => <Toggle key={e} pressed={p.equipment.includes(e)} onClick={() => setP({ ...p, equipment: toggle(p.equipment, e) })}>{EQUIP_LABEL[e]}</Toggle>)}
            </ToggleGroupField>
            <div className="flex items-center gap-3">
              <Switch id="chair" checked={p.chairStable} onCheckedChange={(v) => setP({ ...p, chairStable: v, equipment: v && !p.equipment.includes("stuhl") ? [...p.equipment, "stuhl"] : p.equipment })} />
              <Label htmlFor="chair">Mein Stuhl ist standfest und hat keine Rollen</Label>
            </div>
            <Segmented label="Bewegungserfahrung" value={p.experience} onChange={(v) => setP({ ...p, experience: v })}
              options={([1, 2, 3] as const).map((x) => ({ value: x, label: ["Wenig", "Mittel", "Viel"][x - 1] }))} />
            <div className="flex gap-2">
              <Button variant="outline" size="lg" onClick={() => setStep(0)}>Zurück</Button>
              <Button size="lg" onClick={() => setStep(2)}>Weiter</Button>
            </div>
          </section>
        )}
        {step === 2 && (
          <section className="space-y-6">
            <h1 ref={headRef} tabIndex={-1} className="text-3xl font-semibold tracking-tight outline-none">Gibt es Bewegungen, die du vermeiden möchtest?</h1>
            <ToggleGroupField label="Freiwillig, jederzeit änderbar">
              {ALL_TAGS.map((t) => <Toggle key={t} pressed={p.exclusions.includes(t)} onClick={() => setP({ ...p, exclusions: toggle(p.exclusions, t) })}>{TAG_LABEL[t]}</Toggle>)}
            </ToggleGroupField>
            <div className="flex items-center gap-3">
              <Switch id="floor" checked={p.floorOk} disabled={p.exclusions.includes("kein_boden")} onCheckedChange={(v) => setP({ ...p, floorOk: v })} />
              <Label htmlFor="floor">Bodenübungen auf der Matte sind für mich in Ordnung</Label>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="lg" onClick={() => setStep(1)}>Zurück</Button>
              <Button size="lg" onClick={() => onDone(p, true)}><Play aria-hidden="true" />3-Minuten-Routine starten</Button>
              <Button variant="ghost" size="lg" onClick={() => onDone(p, false)}>Später</Button>
            </div>
          </section>
        )}
      </div>
      <Stage ex={preview} seated={false} className="min-h-[420px] lg:min-h-[620px]" />
    </div>
  );
}

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-9" aria-hidden="true">
      <defs><linearGradient id="mvg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="var(--primary)" /><stop offset="1" stopColor="oklch(0.62 0.14 40)" /></linearGradient></defs>
      <rect x="1" y="1" width="30" height="30" rx="9" fill="url(#mvg)" />
      <circle cx="16" cy="9" r="2.8" className="fill-primary-foreground" />
      <path d="M8.5 15.5c3.5-2 11.5-2 15 0M16 13.5v6.5l-4.5 6M16 20l4.5 6" className="stroke-primary-foreground" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/* ───────────── Player ───────────── */

type Symptom = "atemnot" | "schwindel" | "schmerz" | "taub" | "sonst";

function Player({
  routine, input, posMode, onFinish, onBlock,
}: {
  routine: Routine; input: GenInput; posMode: PosMode;
  onFinish: (r: Routine, completed: boolean, complaint?: { symptom: Symptom; ex: Exercise }) => void;
  onBlock: (id: string) => void;
}) {
  const [r, setR] = useState(routine);
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<"transition" | "work">("work");
  const [left, setLeft] = useState(routine.items[0]?.secs ?? 0);
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [still, setStill] = useState(false);
  const [complaintOpen, setComplaintOpen] = useState(false);
  const [afterComplaint, setAfterComplaint] = useState<Symptom | null>(null);
  const [voiceOn, setVoiceOn] = useState(() => localStorage.getItem("movelet:voice") !== "0" && speechSupported());
  const [soundOn, setSoundOn] = useState(() => localStorage.getItem("movelet:sound") !== "0");
  const [reps, setReps] = useState(0);
  useEffect(() => { localStorage.setItem("movelet:voice", voiceOn ? "1" : "0"); if (!voiceOn) stopSpeaking(); }, [voiceOn]);
  useEffect(() => { localStorage.setItem("movelet:sound", soundOn ? "1" : "0"); }, [soundOn]);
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
        w.document.title = "Movelet";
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
        toast("Die Figur läuft im schwebenden Fenster. Timer und Ansagen laufen hier weiter.");
        return;
      } catch { /* nicht erlaubt */ }
    }
    toast("Dein Browser erlaubt hier kein schwebendes Fenster. Am besten klappt es in Edge oder Chrome.");
  };
  useEffect(() => () => {
    pipWin?.close();
    if (document.pictureInPictureElement) void document.exitPictureInPicture().catch(() => undefined);
  }, [pipWin]);
  const rootRef = useRef<HTMLDivElement>(null);
  const item = r.items[idx];
  const next = r.items[idx + 1];
  const elapsed = r.items.slice(0, idx).reduce((a, b) => a + b.total, 0) + (phase === "work" ? item.transition + item.secs - left : item.transition - left);

  useEffect(() => { rootRef.current?.focus(); return () => stopSpeaking(); }, []);

  /* Coach: Ansagen beim Start jeder Phase, Signaltöne im Countdown, Seitenwechsel zur Halbzeit */
  const info = clipInfo(item.ex.id);
  useEffect(() => { setReps(0); }, [idx, item.ex.id]);
  useEffect(() => {
    if (!voiceOn) return;
    if (phase === "transition") speak(`Als Nächstes: ${item.ex.de}.`);
    else speak(`${item.ex.de}. ${item.ex.cue}`);
  }, [phase, idx, item.ex.id, item.ex.de, item.ex.cue, voiceOn]);
  useEffect(() => { if (!running) stopSpeaking(); }, [running]);
  const coach = useRef({ running, complaintOpen, soundOn, voiceOn, phase, bilateral: item.ex.bilateral, mirror: info.mirror, secs: item.secs });
  coach.current = { running, complaintOpen, soundOn, voiceOn, phase, bilateral: item.ex.bilateral, mirror: info.mirror, secs: item.secs };
  useEffect(() => {
    const c = coach.current;
    if (!c.running || c.complaintOpen) return;
    if (c.soundOn && left >= 1 && left <= 3) beep(left === 1 ? 990 : 740, 120);
    if (c.phase === "work" && c.bilateral && !c.mirror && c.secs >= 20 && left === Math.floor(c.secs / 2)) {
      if (c.soundOn) beep(620, 220);
      if (c.voiceOn) speak("Seite wechseln.");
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
    if (!running || complaintOpen) return;
    const t = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [running, complaintOpen]);

  useEffect(() => {
    if (left > 0) return;
    if (phase === "transition") { setPhase("work"); setLeft(item.secs); }
    else goto(idx + 1);
  }, [left, phase, item, idx, goto]);

  const replace = (easier: boolean) => {
    const alt = alternative(r, idx, { ...input, blocked: [...input.blocked] }, easier);
    if (!alt) { toast("Keine passende Alternative gefunden."); return; }
    const items = r.items.map((x, k) => (k === idx ? alt : x));
    setR({ ...r, items, totalSecs: items.reduce((a, b) => a + b.total, 0) });
    setPhase("work"); setLeft(alt.secs);
    toast(`${easier ? "Leichter" : "Getauscht"}: ${alt.ex.de}`);
  };
  const complain = () => { setRunning(false); setComplaintOpen(true); };

  useAppShortcut("space", () => setRunning((v) => !v), { scope, description: "Pause / Weiter" });
  useAppShortcut("arrowright", () => goto(idx + 1), { scope, description: "Nächste Übung" });
  useAppShortcut("arrowleft", () => goto(idx - 1), { scope, description: "Vorige Übung" });
  useAppShortcut("l", () => replace(true), { scope, description: "Leichter" });
  useAppShortcut("t", () => replace(false), { scope, description: "Tauschen" });
  useAppShortcut("b", complain, { scope, description: "Beschwerde" });
  useAppShortcut("escape", () => onFinish(r, false), { scope, description: "Beenden", enabled: !complaintOpen });
  useAppShortcut("s", () => setStill((v) => !v), { scope, description: "Standbild" });
  useAppShortcut("v", () => setVoiceOn((v) => !v), { scope, description: "Sprachansage an/aus" });
  useAppShortcut("m", () => setSoundOn((v) => !v), { scope, description: "Töne an/aus" });
  useAppShortcut("p", () => (pipWin ? pipWin.close() : void openPip()), { scope, description: "Schwebendes Fenster" });

  const pickSymptom = (s: Symptom) => {
    if (s === "atemnot" || s === "schwindel") { setComplaintOpen(false); onFinish(r, false, { symptom: s, ex: item.ex }); return; }
    onBlock(item.ex.id);
    setAfterComplaint(s);
  };

  const total = r.totalSecs;
  const seated = seatedFor(item.ex, posMode, item.pos);
  const phaseTotal = phase === "work" ? item.secs : item.transition;
  return (
    <div ref={rootRef} tabIndex={-1} {...scope.bindings} className="flex min-h-screen flex-col outline-none" aria-label="Routine-Player">
      {/* Kopfleiste */}
      <header className="flex flex-wrap items-center gap-4 px-4 pt-4 md:px-6">
        <Button variant="ghost" className="h-11" onClick={() => onFinish(r, false)} aria-keyshortcuts="Escape"><X aria-hidden="true" />Beenden</Button>
        <div className="min-w-0 flex-1">
          <div className="flex gap-1" role="progressbar" aria-label="Fortschritt der Routine" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((Math.max(0, elapsed) / total) * 100)}>
            {r.items.map((x, k) => {
              const fill = k < idx ? 1 : k > idx ? 0 : phase === "transition" ? 0 : Math.min(1, (x.secs - left) / x.secs);
              return (
                <div key={k} className="h-1.5 overflow-hidden rounded-full bg-white/10" style={{ flex: x.total }}>
                  <div className="h-full rounded-full bg-primary shadow-[0_0_10px_var(--primary)] transition-[width] duration-1000 ease-linear" style={{ width: `${fill * 100}%` }} />
                </div>
              );
            })}
          </div>
        </div>
        <span className="text-sm tabular-nums text-foreground/85">{fmt(Math.max(0, elapsed))} / {fmt(total)}</span>
        <Button variant="outline" className="h-11" onClick={() => (pipWin ? pipWin.close() : void openPip())} aria-pressed={!!pipWin} aria-keyshortcuts="P">
          <PictureInPicture2 aria-hidden="true" /><span className="hidden sm:inline">{pipWin ? "Fenster schließen" : "Schwebendes Fenster"}</span><span className="sm:hidden">PiP</span>
        </Button>
      </header>
      <video ref={videoRef} className="sr-only" muted playsInline aria-hidden="true" tabIndex={-1} />
      {pipWin && createPortal(
        <div className="dark flex h-screen flex-col gap-2 bg-background p-3 text-foreground" lang="de">
          <div className="flex items-baseline justify-between gap-2">
            <p className="min-w-0 truncate text-base font-semibold">{phase === "transition" ? `Gleich: ${item.ex.de}` : item.ex.de}</p>
            <span className="text-2xl font-semibold tabular-nums">{fmt(Math.max(0, left))}</span>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-primary" style={{ width: `${Math.min(100, (Math.max(0, elapsed) / total) * 100)}%` }} /></div>
          <div className="relative min-h-0 flex-1">
            <Stage ex={item.ex} seated={seated} speed={speed} playing={running && phase === "work"} still={still} className="absolute inset-0" onCycle={setReps} compact />
          </div>
          <p className="line-clamp-2 text-sm">{item.ex.cue}</p>
          <div className="flex items-center justify-center gap-2">
            <Button variant="outline" size="icon-lg" className="size-11 rounded-full" onClick={() => goto(idx - 1)} disabled={idx === 0} aria-label="Zurück"><SkipBack aria-hidden="true" /></Button>
            <Button size="icon-lg" className="size-12 rounded-full" onClick={() => setRunning((v) => !v)} aria-label={running ? "Pause" : "Weiter"}>{running ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}</Button>
            <Button variant="outline" size="icon-lg" className="size-11 rounded-full" onClick={() => goto(idx + 1)} aria-label="Überspringen"><SkipForward aria-hidden="true" /></Button>
            <Button variant="outline" className="h-11 border-red-400/70 text-red-300" onClick={() => { pipWin.close(); complain(); }}><AlertTriangle aria-hidden="true" />Beschwerde</Button>
          </div>
        </div>,
        pipWin.document.body,
      )}

      <div className="grid flex-1 gap-4 p-4 md:p-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="relative min-h-[48vh] lg:min-h-0">
          {pipWin ? (
            <div className="mv-stage absolute inset-0 grid place-items-center rounded-2xl border border-white/10 p-6 text-center">
              <div>
                <PictureInPicture2 className="mx-auto size-10 text-primary" aria-hidden="true" />
                <p className="mt-3 text-lg font-semibold">Die Übung läuft im schwebenden Fenster</p>
                <p className="mt-1 text-sm text-foreground/80">Du kannst nebenbei in Teams oder Outlook weiterarbeiten.</p>
                <Button variant="outline" className="mt-4 h-11" onClick={() => pipWin.close()}>Zurück in die App holen</Button>
              </div>
            </div>
          ) : (
            <Stage ex={item.ex} seated={seated} speed={speed} playing={running && phase === "work"} still={still} className="absolute inset-0" onCycle={setReps} />
          )}
          <div className="pointer-events-none absolute left-4 top-4 max-w-[70%]">
            <Eyebrow>Übung {idx + 1} von {r.items.length} · {ROLE_LABEL[item.role]}</Eyebrow>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl" aria-live="polite">{item.ex.de}</h1>
          </div>
          {phase === "transition" && (
            <div className="absolute inset-0 grid place-items-center rounded-2xl bg-black/55 backdrop-blur-sm">
              <div className="text-center">
                <Eyebrow>Gleich geht es weiter mit</Eyebrow>
                <p className="mt-2 text-3xl font-semibold">{item.ex.de}</p>
                <p className="mt-2 text-sm">{seated ? "Im Sitzen" : item.ex.pos.includes("B") && item.ex.pos.length === 1 ? "Auf der Matte" : "Im Stehen"}{item.ex.req.length ? ` · ${item.ex.req.map((q) => EQUIP_LABEL[q]).join(", ")}` : ""}</p>
              </div>
            </div>
          )}
        </div>

        <Panel as="aside" className="flex flex-col p-5" aria-label="Anleitung und Steuerung"
          onTouchStart={(e) => { const t = e.touches[0]; touch.current = { x: t.clientX, y: t.clientY }; }}
          onTouchEnd={(e) => {
            const s0 = touch.current; touch.current = null; if (!s0) return;
            const t = e.changedTouches[0]; const dx = t.clientX - s0.x, dy = t.clientY - s0.y;
            if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) goto(dx < 0 ? idx + 1 : idx - 1);
          }}>
          <div className="flex justify-center">
            <RingTimer left={Math.max(0, left)} total={phaseTotal} size={210}>
              <span aria-hidden="true" className="block text-5xl font-semibold tabular-nums tracking-tight">{fmt(Math.max(0, left))}</span>
              <span className="sr-only">Noch {Math.max(0, left)} Sekunden</span>
              <span className="mt-1 block text-xs font-medium uppercase tracking-[0.16em] text-foreground/75">{phase === "transition" ? "Übergang" : item.ex.bilateral ? "beide Seiten" : running ? "läuft" : "pausiert"}</span>
            </RingTimer>
          </div>
          {phase === "work" && info.reps && !still && (
            <p className="mt-4 text-center text-sm tabular-nums text-foreground/85">
              <span className="text-2xl font-semibold text-foreground">{reps + 1}</span> · Wiederholung{info.mirror ? (reps % 2 === 0 ? " · erste Seite" : " · zweite Seite") : ""}
            </p>
          )}
          <p className="mt-4 text-lg font-medium leading-snug" aria-live="polite">{item.ex.cue}</p>
          {DETAILS[item.ex.id] && phase === "work" && <p className="mt-3 text-sm"><span className="font-semibold text-primary">Achte auf </span>{DETAILS[item.ex.id].fix}</p>}
          {item.ex.safety && <p className="mt-3 flex gap-2 text-sm"><Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{item.ex.safety}</p>}
          {next && (
            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm">
              <span className="min-w-0 truncate"><span className="text-foreground/75">Danach </span>{next.ex.de}</span>
              <span className="tabular-nums text-foreground/75">{fmt(next.secs)}</span>
            </div>
          )}

          <div className="mt-auto space-y-3 pt-6">
            <div className="flex items-center justify-center gap-3">
              <Button variant="outline" size="icon-lg" className="size-12 rounded-full" onClick={() => goto(idx - 1)} disabled={idx === 0} aria-label="Zurück" aria-keyshortcuts="ArrowLeft"><SkipBack aria-hidden="true" /></Button>
              <Button size="icon-lg" className="size-16 rounded-full shadow-[0_0_32px_-6px_var(--primary)]" onClick={() => setRunning((v) => !v)} aria-label={running ? "Pause" : "Weiter"} aria-keyshortcuts="Space">
                {running ? <Pause className="size-6" aria-hidden="true" /> : <Play className="size-6" aria-hidden="true" />}
              </Button>
              <Button variant="outline" size="icon-lg" className="size-12 rounded-full" onClick={() => goto(idx + 1)} aria-label="Überspringen" aria-keyshortcuts="ArrowRight"><SkipForward aria-hidden="true" /></Button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Button variant="outline" className="h-11" onClick={() => replace(true)} aria-keyshortcuts="L"><Feather aria-hidden="true" />Leichter</Button>
              <Button variant="outline" className="h-11" onClick={() => replace(false)} aria-keyshortcuts="T"><Shuffle aria-hidden="true" />Tauschen</Button>
              <Button variant="outline" onClick={complain} aria-keyshortcuts="B" className="h-11 border-red-400/70 text-red-300 hover:bg-red-950/60 hover:text-red-200"><AlertTriangle aria-hidden="true" />Beschwerde</Button>
            </div>
            <div className="grid grid-cols-[1fr_auto] items-end gap-2">
              <Segmented label="Tempo der Animation" hideLabel value={speed} onChange={setSpeed} options={[{ value: 1, label: "1×" }, { value: 0.75, label: "0,75×" }, { value: 0.5, label: "0,5×" }]} />
              <Button variant="outline" className="h-11" aria-pressed={still} onClick={() => setStill((v) => !v)} aria-keyshortcuts="S">Standbild</Button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" className={cn("h-11", voiceOn && "border-primary/70 bg-primary/10")} aria-pressed={voiceOn} disabled={!speechSupported()} onClick={() => setVoiceOn((v) => !v)} aria-keyshortcuts="V">
                {voiceOn ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}Sprachansage
              </Button>
              <Button variant="outline" className={cn("h-11", soundOn && "border-primary/70 bg-primary/10")} aria-pressed={soundOn} onClick={() => setSoundOn((v) => !v)} aria-keyshortcuts="M">
                <BellRing aria-hidden="true" />Signaltöne
              </Button>
            </div>
            <p className="hidden text-center text-xs text-foreground/70 md:block">Tastatur: Leertaste Pause · ← → Übung · L leichter · T tauschen · S Standbild · V Sprache · M Töne · P Fenster · Esc beenden</p>
            <p className="text-center text-xs text-foreground/70 md:hidden">Wische hier im Steuerbereich für nächste oder vorige Übung. Auf der Figur drehst du die Ansicht.</p>
          </div>
        </Panel>
      </div>

      <Dialog open={complaintOpen} onOpenChange={(o) => { if (!o) { setComplaintOpen(false); setAfterComplaint(null); } }}>
        <DialogContent className="dark">
          {afterComplaint === null ? (
            <>
              <DialogHeader>
                <DialogTitle>Brich die Übung ab. Was spürst du?</DialogTitle>
                <DialogDescription>Die Routine ist pausiert.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-2">
                <Button variant="outline" className="h-11 justify-start" onClick={() => pickSymptom("atemnot")}>Atemnot oder Druck in der Brust</Button>
                <Button variant="outline" className="h-11 justify-start" onClick={() => pickSymptom("schwindel")}>Starker Schwindel</Button>
                <Button variant="outline" className="h-11 justify-start" onClick={() => pickSymptom("schmerz")}>Schmerz</Button>
                <Button variant="outline" className="h-11 justify-start" onClick={() => pickSymptom("taub")}>Taubheit oder Kribbeln</Button>
                <Button variant="outline" className="h-11 justify-start" onClick={() => pickSymptom("sonst")}>Etwas anderes</Button>
              </div>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>„{item.ex.de}" ist vorsorglich gesperrt</DialogTitle>
                <DialogDescription>Du kannst sie im Profil wieder freigeben.</DialogDescription>
              </DialogHeader>
              <p className="text-sm">Wenn Beschwerden anhalten oder wiederkehren, lass sie ärztlich oder physiotherapeutisch abklären.</p>
              <DialogFooter className="gap-2 sm:gap-2">
                <Button variant="outline" onClick={() => { setComplaintOpen(false); onFinish(r, false, { symptom: afterComplaint, ex: item.ex }); }}>Routine beenden</Button>
                <Button onClick={() => {
                  const alt = alternative(r, idx, { ...input, blocked: [...input.blocked, item.ex.id] }, true);
                  setComplaintOpen(false); setAfterComplaint(null);
                  if (alt) { const items = r.items.map((x, k) => (k === idx ? alt : x)); setR({ ...r, items }); setPhase("work"); setLeft(alt.secs); setRunning(true); }
                  else goto(idx + 1);
                }}>Mit leichterer Übung weiter</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ───────────── Abschluss ───────────── */

function Feedback({ routine, completed, complaint, onSave }: {
  routine: Routine; completed: boolean; complaint?: { symptom: Symptom; ex: Exercise };
  onSave: (e: Partial<Entry>, lessIds: string[]) => void;
}) {
  const [fit, setFit] = useState<NonNullable<Entry["fit"]> | "">("");
  const [intensity, setIntensity] = useState<NonNullable<Entry["intensity"]> | "">("");
  const [less, setLess] = useState<string[]>([]);
  const urgent = complaint && (complaint.symptom === "atemnot" || complaint.symptom === "schwindel");
  const h = useRef<HTMLHeadingElement>(null);
  useEffect(() => { h.current?.focus(); }, []);
  const mins = Math.round(routine.totalSecs / 60);
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12">
      <Panel className="space-y-7 p-6 md:p-8">
        {urgent ? (
          <div role="alert" className="rounded-xl border border-red-400/70 bg-red-950/40 p-5">
            <h1 ref={h} tabIndex={-1} className="flex items-center gap-2 text-xl font-semibold outline-none"><AlertTriangle className="size-5" aria-hidden="true" />Routine beendet</h1>
            <p className="mt-2">Setz oder leg dich hin und atme ruhig. Wenn die Beschwerden stark sind oder nicht nachlassen, ruf <strong>112</strong> oder hol ärztliche Hilfe.</p>
            <p className="mt-2 text-sm">Heute schlagen wir dir keine weiteren Routinen vor.</p>
          </div>
        ) : (
          <div className="flex items-center gap-5">
            <RingTimer left={completed ? 1 : 0.5} total={1} size={96}><span className="text-2xl font-semibold tabular-nums">{mins}</span><span className="block text-[10px] uppercase tracking-[0.16em]">Min</span></RingTimer>
            <h1 ref={h} tabIndex={-1} className="text-3xl font-semibold tracking-tight outline-none">{completed ? "Geschafft." : "Routine beendet"}</h1>
          </div>
        )}
        {complaint && !urgent && <p className="text-sm">„{complaint.ex.de}" ist vorsorglich gesperrt. Bei anhaltenden Beschwerden lass sie ärztlich abklären.</p>}
        {!urgent && (
          <>
            <Segmented label="Wie passend war die Routine?" value={fit} onChange={setFit}
              options={[{ value: "nein", label: "Nicht passend" }, { value: "teils", label: "Teils" }, { value: "ja", label: "Passend" }]} />
            <Segmented label="Wie war die Intensität?" value={intensity} onChange={setIntensity}
              options={[{ value: "zu leicht", label: "Zu leicht" }, { value: "passend", label: "Passend" }, { value: "zu viel", label: "Zu viel" }]} />
            <ToggleGroupField label="Eine Übung künftig seltener zeigen?">
              {routine.items.filter((x, k, a) => a.findIndex((y) => y.ex.id === x.ex.id) === k).map((x) => (
                <Toggle key={x.ex.id} pressed={less.includes(x.ex.id)} onClick={() => setLess((l) => (l.includes(x.ex.id) ? l.filter((y) => y !== x.ex.id) : [...l, x.ex.id]))}>{x.ex.de}</Toggle>
              ))}
            </ToggleGroupField>
          </>
        )}
        <Button size="lg" className="h-12 w-full text-base" onClick={() => onSave({ fit: fit || undefined, intensity: intensity || undefined, complaint: !!complaint, completed }, less)}>Fertig</Button>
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
};
const DIRECT_E1 = new Set(["EX-001", "EX-003", "EX-004", "EX-005", "EX-006"]);
function sourcesFor(ex: Exercise): string[] {
  const out = ["SRC-01"];
  if (DIRECT_E1.has(ex.id)) out.push(ex.id === "EX-001" ? "SRC-03" : "SRC-05");
  if (ex.cat === "Dehnung") out.push("SRC-11");
  if (ex.cat === "leichte Kräftigung" && ex.regions.some((r) => r === "schultern" || r === "nacken")) out.push("SRC-14");
  if (ex.cat === "Haltungswechsel") out.push("SRC-20");
  return out;
}

function Library({ input, posMode, onUnblock }: { input: GenInput; posMode: PosMode; onUnblock: (id: string) => void }) {
  const [q, setQ] = useState("");
  const [region, setRegion] = useState<Region | "alle">("alle");
  const [sel, setSel] = useState<string>("EX-017");
  const list = EXERCISES.filter((e) => (region === "alle" || e.regions.includes(region))
    && (q.trim() === "" || `${e.de} ${e.en} ${e.cat}`.toLowerCase().includes(q.trim().toLowerCase())));
  const ex = EXERCISES.find((e) => e.id === sel) ?? list[0];
  const reason = ex ? hardExclusion(ex, input) : null;
  const d = ex ? DETAILS[ex.id] : undefined;
  return (
    <section aria-labelledby="lib-h" className="grid gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
      <Panel className="flex max-h-[calc(100vh-7rem)] flex-col p-4">
        <h1 id="lib-h" className="text-xl font-semibold tracking-tight">Übungen</h1>
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground/70" aria-hidden="true" />
          <Label htmlFor="lib-q" className="sr-only">Suche</Label>
          <Input id="lib-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Suchen" className="h-10 border-white/15 bg-black/20 pl-9" />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Region">
          <Toggle pressed={region === "alle"} onClick={() => setRegion("alle")}>Alle</Toggle>
          {FOCI.filter((f) => f !== "ganzkoerper").map((f) => <Toggle key={f} pressed={region === f} onClick={() => setRegion(f)}>{REGION_LABEL[f]}</Toggle>)}
        </div>
        <p className="mt-3 text-xs tabular-nums text-foreground/75" role="status">{list.length} Übungen</p>
        <ul className="-mx-1 mt-2 flex-1 space-y-1 overflow-auto px-1">
          {list.map((e) => {
            const blocked = !!hardExclusion(e, input);
            return (
              <li key={e.id}>
                <button type="button" aria-current={ex?.id === e.id ? "true" : undefined} onClick={() => setSel(e.id)}
                  className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                    ex?.id === e.id ? "bg-primary/15 shadow-[inset_0_0_0_1px_var(--primary)]" : "hover:bg-white/[0.05]")}>
                  <span className={cn("size-2 shrink-0 rounded-full", blocked ? "bg-white/25" : "bg-primary")} aria-hidden="true" />
                  <span className="min-w-0 flex-1"><span className="block truncate font-medium">{e.de}</span><span className="block truncate text-xs text-foreground/75">{e.cat} · {e.regions.map((r) => REGION_LABEL[r]).join(", ")}</span></span>
                  <span className="sr-only">{blocked ? "passt gerade nicht" : "passt"}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </Panel>
      {ex && (
        <article aria-labelledby="ex-h" className="grid gap-5 2xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className="space-y-3">
            <Stage ex={ex} seated={seatedFor(ex, posMode)} className="h-[460px] xl:h-[560px]" />
          </div>
          <Panel className="space-y-5 p-5">
            <div>
              <Eyebrow>{ex.cat} · {ex.id}</Eyebrow>
              <h2 id="ex-h" className="mt-1 text-2xl font-semibold tracking-tight">{ex.de}</h2>
              <p className="text-sm text-foreground/80">{ex.en}</p>
            </div>
            <p className={cn("rounded-xl border px-3 py-2 text-sm", reason ? "border-white/15 bg-white/[0.04]" : "border-primary/50 bg-primary/10")} role="status">
              {reason ? <>Passt gerade nicht zu deinen Einstellungen: {reason}.{" "}{reason === "Gesperrt" && <Button variant="link" className="h-auto p-0" onClick={() => onUnblock(ex.id)}>Wieder freigeben</Button>}</> : "Passt zu deinen Einstellungen."}
            </p>
            <dl className="grid grid-cols-3 gap-4">
              <Stat label="Dauer" value={`${ex.secs} s${ex.bilateral ? " × 2" : ""}`} />
              <Stat label="Intensität" value={INT_LABEL[ex.int]} />
              <Stat label="Stufe" value={ex.lvl} />
            </dl>
            <div>
              <Eyebrow>Ausführung</Eyebrow>
              <ol className="mt-2 space-y-2 text-sm">{ex.steps.map((st, k) => <li key={st} className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-white/[0.08] text-xs font-semibold tabular-nums">{k + 1}</span><span className="pt-0.5">{st}</span></li>)}</ol>
            </div>
            {d && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div><Eyebrow>Atmung</Eyebrow><p className="mt-1.5 text-sm">{d.breath}</p></div>
                <div><Eyebrow>So geht es richtig</Eyebrow><p className="mt-1.5 text-sm">{d.fix}</p></div>
                <div className="sm:col-span-2"><Eyebrow>Typische Fehler</Eyebrow><ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-sm">{d.errors.map((e) => <li key={e}>{e}</li>)}</ul></div>
              </div>
            )}
            {d && (d.easier || d.harder) && (
              <div className="flex flex-wrap gap-2">
                {d.easier && <Button size="sm" variant="outline" onClick={() => setSel(d.easier!)}><ChevronLeft aria-hidden="true" />Leichter: {byId(d.easier)?.de}</Button>}
                {d.harder && <Button size="sm" variant="outline" onClick={() => setSel(d.harder!)}>Anspruchsvoller: {byId(d.harder)?.de}<ChevronRight aria-hidden="true" /></Button>}
              </div>
            )}
            <dl className="grid grid-cols-[120px_minmax(0,1fr)] gap-x-3 gap-y-1.5 border-t border-white/10 pt-4 text-sm">
              <dt className="text-foreground/75">Positionen</dt><dd>{ex.pos.map((p) => ({ S: "Sitzen", St: "Stehen", B: "Boden" }[p])).join(", ")}</dd>
              <dt className="text-foreground/75">Hilfsmittel</dt><dd>{ex.req.length ? ex.req.map((r) => EQUIP_LABEL[r]).join(", ") : "keine"}</dd>
              <dt className="text-foreground/75">Risikoklasse</dt><dd>R{ex.risk}{ex.risk === 2 ? ", nur mit ausdrücklicher Freigabe" : ""}</dd>
              <dt className="text-foreground/75">Nicht bei</dt><dd>{ex.contra.length ? ex.contra.map((t) => TAG_LABEL[t]).join(", ") : "keine Angabe"}</dd>
            </dl>
            <p className="flex gap-2 text-sm"><Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{ex.safety ?? "Bewege dich schmerzfrei. Brich ab bei Schmerz, Schwindel oder Taubheit."}</p>
            <details className="group rounded-xl border border-white/10 bg-black/20 p-3 text-sm">
              <summary className="cursor-pointer font-medium">Evidenz {ex.ev}: {EV_LABEL[ex.ev]}</summary>
              {ex.ev === "E3" && <p className="mt-2">Für diese Übung wird keine spezifische Wirkung behauptet.</p>}
              <ul className="mt-2 space-y-1">{sourcesFor(ex).map((s) => <li key={s}>{SOURCES[s]}</li>)}</ul>
            </details>
          </Panel>
        </article>
      )}
    </section>
  );
}

/* ───────────── Hauptansicht ───────────── */

type Tab = "heute" | "uebungen" | "planen" | "fortschritt" | "profil";
type View = { kind: "home" } | { kind: "player" } | { kind: "feedback"; routine: Routine; completed: boolean; complaint?: { symptom: Symptom; ex: Exercise } };
const NAV: { id: Tab; label: string; icon: typeof Zap }[] = [
  { id: "heute", label: "Heute", icon: Zap },
  { id: "uebungen", label: "Übungen", icon: BookOpen },
  { id: "planen", label: "Planen", icon: CalendarClock },
  { id: "fortschritt", label: "Fortschritt", icon: Activity },
  { id: "profil", label: "Profil", icon: UserRound },
];

export function HomePage() {
  const [store, setStore] = useStore();
  useEffect(() => { document.documentElement.lang = "de"; document.documentElement.classList.add("dark"); }, []);
  const [tab, setTab] = useState<Tab>("heute");
  const [view, setView] = useState<View>({ kind: "home" });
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
  const [stopToday, setStopToday] = useState<string | null>(null);
  const [notifState, setNotifState] = useState<string>(() => (typeof Notification === "undefined" ? "nicht unterstützt" : Notification.permission));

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

  /* Erinnerungen, solange Movelet geöffnet ist */
  useEffect(() => {
    const rem = store.reminders;
    if (!rem.on || view.kind !== "home") return;
    const tick = () => {
      const now = new Date(); const hm = now.toTimeString().slice(0, 5);
      if (hm < rem.from || hm > rem.to) return;
      const shownKey = `movelet:shown:${now.toDateString()}`;
      const shown: string[] = JSON.parse(localStorage.getItem(shownKey) ?? "[]");
      if (shown.length >= rem.max) return;
      const due = rem.mode === "zeiten" ? rem.times.includes(hm) && !shown.includes(hm)
        : !shown.length || (now.getTime() - Number(shown[shown.length - 1].split("@")[1] ?? 0)) / 60000 >= rem.interval;
      if (!due) return;
      localStorage.setItem(shownKey, JSON.stringify([...shown, rem.mode === "zeiten" ? hm : `i@${now.getTime()}`]));
      if (typeof Notification !== "undefined" && Notification.permission === "granted" && document.visibilityState !== "visible") {
        try { const n = new Notification("Movelet", { body: "Zeit für eine kurze Bewegungspause.", tag: "movelet-pause" }); n.onclick = () => { window.focus(); n.close(); }; } catch { /* Browser blockiert Benachrichtigungen im eingebetteten Fenster */ }
      }
      toast("Zeit für eine kurze Bewegungspause", { action: { label: "3 Min starten", onClick: () => { setMinutes(3); setView({ kind: "player" }); } }, duration: 30000 });
    };
    const t = setInterval(tick, 30000); tick();
    return () => clearInterval(t);
  }, [store.reminders, view.kind]);

  if (!store.onboarded) {
    return (
      <div id="arbeitsbereich" tabIndex={-1} className="mv-grid flex-1 outline-none">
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
        <Player routine={routine} input={input} posMode={posMode}
          onBlock={(id) => setStore((s) => ({ ...s, blocked: s.blocked.includes(id) ? s.blocked : [...s.blocked, id] }))}
          onFinish={(r, completed, complaint) => {
            if (complaint && (complaint.symptom === "atemnot" || complaint.symptom === "schwindel")) setStopToday(today);
            if (complaint) setStore((s) => {
              const until = new Date(Date.now() + 7 * 864e5).toISOString();
              const low = { ...s.adapt.regionLowUntil };
              complaint.ex.regions.forEach((g) => { low[g] = until; });
              return { ...s, blocked: s.blocked.includes(complaint.ex.id) ? s.blocked : [...s.blocked, complaint.ex.id], adapt: { ...s.adapt, intensity: 1, regionLowUntil: low } };
            });
            setView({ kind: "feedback", routine: r, completed, complaint });
          }} />
      </div>
    );
  }

  if (view.kind === "feedback") {
    return (
      <div id="arbeitsbereich" tabIndex={-1} className="mv-grid flex-1 outline-none">
        <Feedback routine={view.routine} completed={view.completed} complaint={view.complaint} onSave={(e, less) => {
          setStore((s) => ({
            ...s,
            history: [...s.history, { at: new Date().toISOString(), minutes: Math.round(view.routine.totalSecs / 60), ids: view.routine.items.map((x) => x.ex.id), completed: !!e.completed, fit: e.fit, intensity: e.intensity, complaint: e.complaint }],
            blocked: [...new Set([...s.blocked, ...less])],
          }));
          if (e.intensity === "zu viel") setIntensity(Math.max(1, intensity - 1) as 1 | 2 | 3);
          setSeed((x) => x + 1); setView({ kind: "home" }); setTab("fortschritt");
        }} />
      </div>
    );
  }

  /* Angebote: Steigerung nur anbieten, nie automatisch */
  const last3 = store.history.slice(-3);
  const noComplaint = !store.history.some((h) => h.complaint);
  const offer: { key: string; text: string; cta: string; apply: () => void } | null =
    last3.length === 3 && last3.every((h) => h.intensity === "zu leicht") && !last3.some((h) => h.complaint) && intensity < 3
      ? { key: `int-${store.history.length}`, text: `Deine letzten drei Routinen waren dir zu leicht. Möchtest du es mit „${INT_LABEL[(intensity + 1) as 1 | 2 | 3]}“ versuchen?`, cta: "Ja, etwas mehr", apply: () => setIntensity((intensity + 1) as 1 | 2 | 3) }
      : store.profile.experience === 1 && noComplaint && store.history.filter((h) => h.completed).length >= 5
        ? { key: "lvl2", text: "Fünf Routinen ohne Beschwerden. Sollen auch Übungen der Stufe 2 vorkommen?", cta: "Stufe 2 freischalten", apply: () => setStore((s) => ({ ...s, profile: { ...s.profile, experience: 2 } })) }
        : null;

  const eqNeeded = [...new Set(routine.items.flatMap((x) => x.ex.req))];
  const positions = routine.items.map((x) => ({ S: "Sitzen", St: "Stehen", B: "Boden" }[x.pos ?? "S"])).filter((p, k, a) => k === 0 || a[k - 1] !== p);
  const maxInt = Math.max(...routine.items.map((x) => x.ex.int), 1) as 1 | 2 | 3;
  const hint = routine.items.some((x) => x.ex.balance) ? "Halte für Gleichgewichtsübungen eine Stütze in Griffweite."
    : eqNeeded.includes("band") ? "Prüfe das Band vor dem Start auf Risse."
      : routine.items.find((x) => x.ex.safety)?.ex.safety ?? "Bewege dich schmerzfrei. Brich ab bei Schmerz, Schwindel oder Taubheit.";
  const pv = routine.items[Math.min(preview, routine.items.length - 1)];

  const week = store.history.filter((h) => new Date(h.at).getTime() >= Date.now() - 7 * 864e5 && h.completed);
  /* Sofortstart: 3 Minuten, Fokus auf eine diese Woche noch nicht bewegte Hauptregion */
  const quickFocus: Region = (["nacken", "schultern", "ruecken", "huefte", "beine"] as Region[]).find((g) => FOCI.includes(g) && !weekRegions.includes(g)) ?? "ganzkoerper";
  const quickStart = () => { setMinutes(3); setFocus(quickFocus); setEnergy("normal"); setView({ kind: "player" }); };
  const weekSecs = regionSecs(week.flatMap((h) => h.ids.map((id) => byId(id)).filter(Boolean).map((ex) => ({ ex: ex as Exercise, secs: (ex as Exercise).secs }))));
  const weekMin = week.reduce((a, h) => a + h.minutes, 0);
  const setRem = (p: Partial<Reminders>) => setStore((s) => ({ ...s, reminders: { ...s.reminders, ...p } }));

  return (
    <div className="flex min-h-screen">
      {/* Navigation: Seitenleiste (Desktop) / Leiste unten (mobil) */}
      <nav aria-label="Bereiche" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-white/10 bg-background/85 backdrop-blur-xl md:sticky md:top-0 md:h-screen md:w-[92px] md:flex-col md:items-center md:gap-1 md:border-r md:border-t-0 md:py-5">
        <div className="mb-6 hidden md:block"><Logo /><span className="sr-only">Movelet</span></div>
        <button type="button" onClick={quickStart} disabled={blockedToday} aria-describedby="quick-desc"
          className="group relative flex flex-1 flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold text-primary focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 md:mb-4 md:w-[76px] md:flex-none md:rounded-xl md:py-3">
          <span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground shadow-[0_0_28px_-4px_var(--primary)] transition-transform group-hover:scale-105">
            <Zap className="size-5" aria-hidden="true" />
          </span>
          Jetzt
          <span id="quick-desc" className="sr-only">Startet sofort eine 3-Minuten-Pause{quickFocus !== "ganzkoerper" ? ` mit Fokus ${REGION_LABEL[quickFocus]}` : ""}.</span>
        </button>
        {NAV.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" onClick={() => setTab(id)} aria-current={tab === id ? "page" : undefined}
            className={cn("group relative flex flex-1 flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium focus-visible:outline-2 focus-visible:outline-ring md:w-[76px] md:flex-none md:rounded-xl md:py-3",
              tab === id ? "text-foreground" : "text-foreground/75 hover:text-foreground")}>
            <span className={cn("grid size-10 place-items-center rounded-xl transition-all", tab === id ? "bg-primary/20 text-primary shadow-[0_0_24px_-6px_var(--primary)]" : "group-hover:bg-white/[0.06]")}>
              <Icon className="size-5" aria-hidden="true" />
            </span>
            {label}
          </button>
        ))}
      </nav>

      <div id="arbeitsbereich" tabIndex={-1} className="mv-grid min-w-0 flex-1 px-4 pb-28 pt-5 outline-none md:px-6 md:pb-8">
        {tab === "heute" && (
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
            <section aria-labelledby="seq-h" className="min-w-0 space-y-4">
              <div className="relative">
                {pv && <Stage ex={pv.ex} seated={seatedFor(pv.ex, posMode, pv.pos)} className="h-[52vh] min-h-[380px]" />}
                {pv && (
                  <div className="pointer-events-none absolute left-5 top-5 max-w-[75%]">
                    <Eyebrow>Vorschau · Übung {Math.min(preview, routine.items.length - 1) + 1} von {routine.items.length}</Eyebrow>
                    <p className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">{pv.ex.de}</p>
                    <p className="mt-2 flex flex-wrap gap-1.5">{pv.why.map((w) => <span key={w} className="rounded-full border border-white/15 bg-black/40 px-2.5 py-0.5 text-xs backdrop-blur">{w}</span>)}</p>
                  </div>
                )}
              </div>

              <div className="flex items-end justify-between gap-3">
                <h2 id="seq-h" className="text-lg font-semibold tracking-tight">Ablauf</h2>
                <span className="text-sm tabular-nums text-foreground/80">{routine.items.length} Übungen · {fmt(routine.totalSecs)}</span>
              </div>
              <div className="flex h-2 w-full gap-0.5 overflow-hidden rounded-full" role="img" aria-label={`Zeitleiste: ${routine.items.map((x) => `${x.ex.de} ${fmt(x.secs)}`).join(", ")}`}>
                {routine.items.map((x, k) => (
                  <div key={k} className={cn("mv-seg h-full", x.role === "haupt" ? "bg-primary" : "bg-white/25", k === preview && "ring-2 ring-white")} style={{ flex: x.total }} />
                ))}
              </div>
              <ol className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-2">
                {routine.items.map((x, k) => (
                  <li key={`${x.ex.id}-${k}`} className="w-[190px] shrink-0">
                    <div className={cn("group relative h-full rounded-2xl border p-3 transition-all",
                      k === preview ? "border-primary/80 bg-primary/10 shadow-[0_0_30px_-12px_var(--primary)]" : "border-white/10 bg-white/[0.035] hover:border-white/25")}>
                      <button type="button" onClick={() => setPreview(k)} aria-current={k === preview ? "true" : undefined}
                        className="block w-full text-left focus-visible:outline-2 focus-visible:outline-ring">
                        <span className="flex items-center justify-between text-xs tabular-nums">
                          <span className="font-semibold text-foreground/80">{String(k + 1).padStart(2, "0")}</span>
                          <span className={cn("rounded-full px-2 py-0.5 font-medium", x.role === "haupt" ? "bg-primary/20 text-foreground" : "bg-white/10")}>{ROLE_LABEL[x.role]}</span>
                        </span>
                        <span className="mt-3 line-clamp-2 block min-h-[2.5rem] font-medium leading-tight">{x.ex.de}</span>
                        <span className="mt-2 block text-sm tabular-nums text-foreground/80">{fmt(x.secs)}{x.ex.bilateral ? " · beidseitig" : ""}</span>
                      </button>
                      <Button variant="ghost" size="sm" className="mt-2 h-8 px-2 text-xs" onClick={() => {
                        const alt = alternative(routine, k, input, false);
                        if (alt) { setSwaps((s) => ({ ...s, [k]: alt })); setPreview(k); } else toast("Keine passende Alternative gefunden.");
                      }}><RotateCcw aria-hidden="true" />Tauschen</Button>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <Panel as="section" aria-labelledby="cfg-h" className="space-y-5 self-start p-5 xl:sticky xl:top-5">
              <div>
                <Eyebrow>Deine Pause</Eyebrow>
                <h1 id="cfg-h" className="mt-1 text-2xl font-semibold tracking-tight">{returning ? "Schön, dass du da bist. Starten wir leicht." : "Bereit für Bewegung?"}</h1>
              </div>
              <Segmented label="Dauer in Minuten" size="lg" value={minutes} onChange={setMinutes} options={DURATIONS.map((d) => ({ value: d, label: String(d) }))} />
              <ToggleGroupField label="Fokus">
                {FOCI.map((f) => <Toggle key={f} pressed={focus === f} onClick={() => setFocus(f)}>{REGION_LABEL[f]}</Toggle>)}
              </ToggleGroupField>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                <Segmented label="Position" value={posMode} onChange={setPosMode} options={(["sitzen", "stehen", "gemischt"] as PosMode[]).map((m) => ({ value: m, label: POS_LABEL[m] }))} />
                <Segmented label="Intensität" value={intensity} onChange={setIntensity} options={([1, 2, 3] as const).map((x) => ({ value: x, label: INT_LABEL[x] }))} />
              </div>
              <Segmented label="Energie heute" value={energy} onChange={setEnergy} options={[{ value: "erschoepft", label: "Erschöpft" }, { value: "normal", label: "Normal" }, { value: "munter", label: "Munter" }]} />

              <dl className="grid grid-cols-3 gap-3 border-y border-white/10 py-4">
                <Stat label="Dauer" value={fmt(routine.totalSecs)} />
                <Stat label="Übungen" value={routine.items.length} />
                <Stat label="Intensität" value={INT_LABEL[maxInt]} />
              </dl>
              <dl className="space-y-1.5 text-sm">
                <div className="flex gap-2"><dt className="w-24 shrink-0 text-foreground/75">Hilfsmittel</dt><dd>{eqNeeded.length ? eqNeeded.map((q) => EQUIP_LABEL[q]).join(", ") : "keine"}</dd></div>
                <div className="flex gap-2"><dt className="w-24 shrink-0 text-foreground/75">Positionen</dt><dd>{positions.join(" → ")}</dd></div>
                <div className="flex gap-2"><dt className="w-24 shrink-0 text-foreground/75">Platz</dt><dd>{routine.items.some((x) => x.ex.pos.includes("B") && x.ex.pos.length === 1) ? "2 × 2 m" : posMode === "sitzen" ? "Sitzplatz" : "Armlänge zu allen Seiten"}</dd></div>
              </dl>
              <p className="flex gap-2 rounded-xl border border-white/10 bg-black/20 p-3 text-sm"><Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{hint}</p>
              {blockedToday && <p role="status" className="text-sm">Nach deiner Beschwerde schlagen wir heute keine Routinen mehr vor.</p>}
              {routine.notes.map((n) => <p key={n} role="status" className="text-sm">{n}</p>)}
              {Object.keys(regionCap).length > 0 && <p role="status" className="text-sm">Nach deiner Beschwerde bleiben {Object.keys(regionCap).map((g) => REGION_LABEL[g as Region]).join(", ")} bis zu 7 Tage bei sanften Übungen.</p>}
              {offer && store.adapt.dismissedOffer !== offer.key && (
                <div role="status" className="space-y-2 rounded-xl border border-primary/50 bg-primary/10 p-3 text-sm">
                  <p>{offer.text}</p>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => { offer.apply(); setStore((s) => ({ ...s, adapt: { ...s.adapt, dismissedOffer: offer.key } })); }}>{offer.cta}</Button>
                    <Button size="sm" variant="ghost" onClick={() => setStore((s) => ({ ...s, adapt: { ...s.adapt, dismissedOffer: offer.key } }))}>Nein, danke</Button>
                  </div>
                </div>
              )}
              <div className="flex gap-2">
                <Button size="lg" className="h-14 flex-1 text-base font-semibold shadow-[0_0_40px_-10px_var(--primary)]" disabled={blockedToday || routine.items.length === 0} onClick={() => setView({ kind: "player" })}>
                  <Play className="size-5" aria-hidden="true" />Routine starten
                </Button>
                <Button variant="outline" size="icon-lg" className="size-14" onClick={() => setSeed((s) => s + 1)} aria-label="Neu mischen"><Shuffle aria-hidden="true" /></Button>
              </div>
            </Panel>
          </div>
        )}

        {tab === "uebungen" && <Library input={input} posMode={posMode} onUnblock={(id) => setStore((s) => ({ ...s, blocked: s.blocked.filter((x) => x !== id) }))} />}

        {tab === "planen" && (
          <section aria-labelledby="pl-h" className="mx-auto max-w-5xl space-y-5">
            <h1 id="pl-h" className="text-2xl font-semibold tracking-tight">Planen</h1>
            <div className="grid gap-5 lg:grid-cols-2">
              <Panel className="space-y-5 p-5">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold">Erinnerungen</h2>
                  <div className="flex items-center gap-2"><Label htmlFor="rem" className="text-sm">An</Label><Switch id="rem" checked={store.reminders.on} onCheckedChange={(v) => setRem({ on: v })} /></div>
                </div>
                <Segmented label="Modus" value={store.reminders.mode} onChange={(v) => setRem({ mode: v })} options={[{ value: "zeiten", label: "Feste Uhrzeiten" }, { value: "intervall", label: "Intervall" }]} />
                {store.reminders.mode === "zeiten" ? (
                  <ToggleGroupField label="Uhrzeiten">
                    {["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"].map((t) => (
                      <Toggle key={t} pressed={store.reminders.times.includes(t)} onClick={() => setRem({ times: store.reminders.times.includes(t) ? store.reminders.times.filter((x) => x !== t) : [...store.reminders.times, t].sort() })}>{t}</Toggle>
                    ))}
                  </ToggleGroupField>
                ) : (
                  <Segmented label="Alle … Minuten" value={store.reminders.interval} onChange={(v) => setRem({ interval: v })} options={[30, 45, 60, 90].map((m) => ({ value: m, label: String(m) }))} />
                )}
                <Segmented label="Höchstens pro Tag" value={store.reminders.max} onChange={(v) => setRem({ max: v })} options={[2, 3, 4, 6].map((m) => ({ value: m, label: String(m) }))} />
                <Segmented label="Aktive Zeit" value={`${store.reminders.from}-${store.reminders.to}`} onChange={(v) => { const [a, b] = v.split("-"); setRem({ from: a, to: b }); }}
                  options={[["08:00", "17:00"], ["08:30", "17:30"], ["09:00", "18:00"]].map(([a, b]) => ({ value: `${a}-${b}`, label: `${a}–${b}` }))} />
              </Panel>
              <div className="space-y-5">
                <Panel className="space-y-3 p-5 text-sm">
                  <h2 className="text-lg font-semibold">System-Benachrichtigungen</h2>
                  <p>Status: {{ granted: "erlaubt", denied: "blockiert, in den Browser-Einstellungen änderbar", default: "noch nicht gefragt" }[notifState] ?? notifState}</p>
                  {notifState === "default" && (
                    <Button variant="outline" onClick={async () => { try { const r = await Notification.requestPermission(); setNotifState(r); } catch { setNotifState("nicht unterstützt"); } }}>Benachrichtigungen erlauben</Button>
                  )}
                </Panel>
                <Panel className="space-y-3 p-5 text-sm">
                  <h2 className="text-lg font-semibold">In den eigenen Kalender</h2>
                  <p>Lädt die festen Uhrzeiten als wiederkehrende Termine (Mo–Fr, 5 Minuten, als „frei“). Movelet liest dabei nichts aus deinem Kalender.</p>
                  <Button variant="outline" disabled={store.reminders.times.length === 0} onClick={() => {
                    const dd = new Date(); const ymd = `${dd.getFullYear()}${String(dd.getMonth() + 1).padStart(2, "0")}${String(dd.getDate()).padStart(2, "0")}`;
                    const ev = store.reminders.times.map((t, k) => {
                      const [hh, mm] = t.split(":").map(Number); const end = new Date(2000, 0, 1, hh, mm + 5);
                      const e = `${String(end.getHours()).padStart(2, "0")}${String(end.getMinutes()).padStart(2, "0")}00`;
                      return ["BEGIN:VEVENT", `UID:movelet-${ymd}-${k}@movelet.local`, `DTSTAMP:${ymd}T000000Z`, `DTSTART:${ymd}T${t.replace(":", "")}00`, `DTEND:${ymd}T${e}`,
                        "RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR", "SUMMARY:Bewegungspause (Movelet)", "TRANSP:TRANSPARENT", "END:VEVENT"].join("\r\n");
                    });
                    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Movelet//DE", ...ev, "END:VCALENDAR"].join("\r\n");
                    const a = document.createElement("a"); a.href = `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`; a.download = "movelet-pausen.ics"; a.click();
                  }}><Download aria-hidden="true" />Kalenderdatei (.ics) laden</Button>
                </Panel>
                <Panel className="space-y-2 p-5 text-sm">
                  <h2 className="text-lg font-semibold">Outlook-Kalender verbinden</h2>
                  <p>Freie Zeitfenster vorschlagen, nur anhand von Frei/Gebucht. Folgt in einer späteren Version.</p>
                </Panel>
              </div>
            </div>
          </section>
        )}

        {tab === "fortschritt" && (
          <section aria-labelledby="rb-h" className="mx-auto max-w-6xl space-y-5">
            <h1 id="rb-h" className="text-2xl font-semibold tracking-tight">Fortschritt</h1>
            <div className="grid gap-5 lg:grid-cols-3">
              <Panel className="flex items-center gap-5 p-5">
                <RingTimer left={Math.min(week.length, store.weeklyGoal)} total={store.weeklyGoal} size={120}>
                  <span className="text-3xl font-semibold tabular-nums">{week.length}</span><span className="block text-xs text-foreground/80">von {store.weeklyGoal}</span>
                </RingTimer>
                <div className="space-y-3">
                  <Eyebrow>Pausen diese Woche</Eyebrow>
                  <p className="text-sm tabular-nums">{weekMin} Minuten Bewegung</p>
                  <Segmented label="Wochenziel" value={store.weeklyGoal} onChange={(g) => setStore((s) => ({ ...s, weeklyGoal: g }))} options={[5, 8, 10, 15].map((g) => ({ value: g, label: String(g) }))} />
                </div>
              </Panel>
              <Panel className="p-5 lg:col-span-2">
                <Eyebrow>Vielfalt: {AREA_GROUPS.filter((g) => g.regions.some((r) => weekRegions.includes(r))).length} von {AREA_GROUPS.length} Körperbereichen</Eyebrow>
                <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {AREA_GROUPS.map((g) => {
                    const done = g.regions.some((r) => weekRegions.includes(r));
                    return (
                      <li key={g.label} className={cn("flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm", done ? "border-primary/60 bg-primary/10" : "border-white/15")}>
                        <span className={cn("size-2 rounded-full", done ? "bg-primary shadow-[0_0_8px_var(--primary)]" : "bg-white/25")} aria-hidden="true" />{g.label}
                        <span className="sr-only">{done ? ", diese Woche bewegt" : ", noch offen"}</span>
                      </li>
                    );
                  })}
                </ul>
              </Panel>
            </div>
            <div className="grid gap-5 lg:grid-cols-2">
              <Panel className="p-5"><BodyMap secs={weekSecs} title="Bewegte Regionen diese Woche" /></Panel>
              <Panel className="p-5">
                <h2 className="mb-3 text-lg font-semibold">Letzte Routinen</h2>
                {store.history.length === 0 ? <p className="text-sm">Noch keine Routine absolviert.</p> : (
                  <ul className="divide-y divide-white/10">
                    {[...store.history].reverse().slice(0, 8).map((h, k) => (
                      <li key={k} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                        <span className="tabular-nums">{new Date(h.at).toLocaleString("de-DE", { weekday: "short", hour: "2-digit", minute: "2-digit" })} · {h.minutes} Min</span>
                        <span className="flex gap-2">
                          {h.fit === "ja" && <span className="rounded-full bg-green-950 px-2 py-0.5 text-green-200">passt gut</span>}
                          {h.complaint && <span className="rounded-full bg-red-950 px-2 py-0.5 text-red-200">Beschwerde</span>}
                          {!h.completed && !h.complaint && <span className="rounded-full bg-white/10 px-2 py-0.5">vorzeitig beendet</span>}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            </div>
          </section>
        )}

        {tab === "profil" && (
          <section aria-labelledby="dt-h" className="mx-auto max-w-4xl space-y-5">
            <h1 id="dt-h" className="text-2xl font-semibold tracking-tight">Profil und Daten</h1>
            <div className="grid gap-5 md:grid-cols-2">
              <Panel className="space-y-4 p-5">
                <h2 className="text-lg font-semibold">Deine Bedingungen</h2>
                <dl className="grid grid-cols-[130px_minmax(0,1fr)] gap-y-2 text-sm">
                  <dt className="text-foreground/75">Position</dt><dd>{POS_LABEL[store.profile.posMode]}</dd>
                  <dt className="text-foreground/75">Hilfsmittel</dt><dd>{store.profile.equipment.length ? store.profile.equipment.map((q) => EQUIP_LABEL[q]).join(", ") : "keine"}</dd>
                  <dt className="text-foreground/75">Erfahrung</dt><dd>{["Wenig", "Mittel", "Viel"][store.profile.experience - 1]}</dd>
                  <dt className="text-foreground/75">Vermeiden</dt><dd>{store.profile.exclusions.length ? store.profile.exclusions.map((t) => TAG_LABEL[t]).join(", ") : "nichts"}</dd>
                </dl>
                <Button variant="outline" onClick={() => setStore((s) => ({ ...s, onboarded: false }))}>Bedingungen ändern</Button>
              </Panel>
              <Panel className="space-y-4 p-5">
                <h2 className="text-lg font-semibold">Deine Daten bleiben auf diesem Gerät</h2>
                <dl className="grid grid-cols-[150px_minmax(0,1fr)] gap-y-2 text-sm">
                  <dt className="text-foreground/75">Verlauf</dt><dd className="tabular-nums">{store.history.length} Routinen</dd>
                  <dt className="text-foreground/75">Gesperrte Übungen</dt><dd className="tabular-nums">{store.blocked.length}</dd>
                  <dt className="text-foreground/75">Kalenderzugriff</dt><dd>nicht erteilt</dd>
                </dl>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" onClick={() => {
                    const a = document.createElement("a");
                    a.href = `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(store, null, 2))}`;
                    a.download = "movelet-daten.json"; a.click();
                  }}><Download aria-hidden="true" />Exportieren</Button>
                  <Button variant="outline" onClick={() => { setStore((s) => ({ ...s, history: [] })); toast("Verlauf gelöscht"); }}><Trash2 aria-hidden="true" />Verlauf löschen</Button>
                  <Button variant="destructive" onClick={() => setConfirmReset(true)}><Trash2 aria-hidden="true" />Alles löschen</Button>
                </div>
              </Panel>
            </div>
            {store.blocked.length > 0 && (
              <Panel className="p-5">
                <h2 className="mb-3 text-lg font-semibold">Gesperrte Übungen</h2>
                <ul className="divide-y divide-white/10">
                  {store.blocked.map((id) => (
                    <li key={id} className="flex items-center justify-between py-2 text-sm">
                      <span>{byId(id)?.de ?? id}</span>
                      <Button variant="ghost" size="sm" onClick={() => setStore((s) => ({ ...s, blocked: s.blocked.filter((x) => x !== id) }))}><Undo2 aria-hidden="true" />Freigeben</Button>
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
            <p className="flex items-start gap-2 text-sm text-foreground/85"><Gauge className="mt-0.5 size-4 shrink-0" aria-hidden="true" />Movelet ist kein Medizinprodukt und stellt keine Diagnosen. Kurze Bewegungspausen ergänzen andere Bewegung im Alltag, ersetzen sie aber nicht.</p>
            <Dialog open={confirmReset} onOpenChange={setConfirmReset}>
              <DialogContent className="dark">
                <DialogHeader>
                  <DialogTitle>Alle Daten löschen?</DialogTitle>
                  <DialogDescription>Profil, Verlauf, Sperrliste und Erinnerungen werden von diesem Gerät entfernt. Das lässt sich nicht rückgängig machen.</DialogDescription>
                </DialogHeader>
                <DialogFooter className="gap-2 sm:gap-2">
                  <Button variant="outline" onClick={() => setConfirmReset(false)}>Abbrechen</Button>
                  <Button variant="destructive" onClick={() => { Object.keys(localStorage).filter((k) => k.startsWith("movelet:")).forEach((k) => localStorage.removeItem(k)); setStore(DEFAULT); setConfirmReset(false); setTab("heute"); }}>Alles löschen</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </section>
        )}
      </div>
    </div>
  );
}


