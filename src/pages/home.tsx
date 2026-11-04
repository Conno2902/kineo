import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  AlertTriangle, Download, Feather, Info, Pause, Play, RotateCcw, Shuffle, SkipBack, SkipForward, Square, Trash2, Undo2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { useAppShortcut, useShortcutScope } from "@/components/shortcut-provider";
import { cn } from "@/lib/utils";
import {
  AREA_GROUPS, EQUIP_LABEL, EXERCISES, REGION_LABEL, TAG_LABEL, alternative, fmt, generate, hardExclusion,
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
const INT_LABEL = { 1: "sanft", 2: "moderat", 3: "zügig" } as const;
const POS_LABEL: Record<PosMode, string> = { sitzen: "Sitzen", stehen: "Stehen", gemischt: "Gemischt" };
const ROLE_LABEL = { ein: "Einstieg", haupt: "Hauptteil", aus: "Ausklang" } as const;
const EV_LABEL = { E1: "direkt untersucht", E2: "aus Leitlinien/Prinzipien abgeleitet", E3: "nicht separat untersucht" } as const;
const byId = (id: string) => EXERCISES.find((e) => e.id === id);

/* ───────────── Kleine Bausteine ───────────── */

function Chip({ pressed, onClick, children, disabled }: { pressed: boolean; onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "min-h-9 rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50",
        pressed ? "border-primary bg-primary text-primary-foreground" : "border-neutral-500 bg-background text-foreground hover:bg-muted",
      )}
    >
      {children}
    </button>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-foreground">{label}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

/** Bewegungsfigur – Platzhalter bis zum Rive-Spike. Respektiert prefers-reduced-motion. */
function Figure({ ex, seated, speed, still, size = 220 }: { ex: Exercise; seated: boolean; speed: number; still: boolean; size?: number }) {
  const id = `fig-${ex.id}`;
  return (
    <svg
      viewBox="0 0 160 220" width={size} height={size * 1.375} role="img" aria-labelledby={`${id}-t ${id}-d`}
      className={cn("mv-fig", `mv-${ex.motion}`, still && "mv-still")} style={{ ["--mv-speed" as string]: speed }}
    >
      <title id={`${id}-t`}>{ex.de}</title>
      <desc id={`${id}-d`}>{ex.steps.join(" ")}</desc>
      <ellipse cx="80" cy="208" rx="52" ry="5" className="fill-muted" />
      {seated && (
        <g aria-hidden="true" className="stroke-muted-foreground" strokeWidth="4" strokeLinecap="round" fill="none">
          <path d="M48 140h52M98 140v66M52 140v66M48 140V92" />
        </g>
      )}
      <g className="body">
        <g className="torso">
          <path d="M80 62v70" className="stroke-foreground" strokeWidth="9" strokeLinecap="round" />
        </g>
        <g className="head"><circle cx="80" cy="44" r="15" className="fill-foreground" /></g>
        <g className="arm-l"><path d="M76 70l-22 34 -4 26" className="stroke-primary" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none" /></g>
        <g className="arm-r"><path d="M84 70l22 34 4 26" className="stroke-primary" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none" /></g>
        {seated ? (
          <g className="stroke-foreground" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path className="leg-l" d="M76 134l-22 2v66" />
            <path className="leg-r" d="M84 134l20 2v66" />
          </g>
        ) : (
          <g className="stroke-foreground" strokeWidth="8" strokeLinecap="round" fill="none">
            <path className="leg-l" d="M76 132l-10 72" />
            <path className="leg-r" d="M84 132l10 72" />
          </g>
        )}
      </g>
    </svg>
  );
}

/** Körperkarte: Anteil der Bewegungszeit je Region (Farbe ist hier die Information). */
function BodyMap({ secs, title }: { secs: Partial<Record<Region, number>>; title: string }) {
  const max = Math.max(1, ...Object.values(secs).map((v) => v ?? 0));
  const op = (r: Region) => 0.08 + 0.92 * ((secs[r] ?? 0) / max);
  const shape = (r: Region, el: ReactNode) => <g key={r} style={{ opacity: op(r) }} className="fill-primary">{el}</g>;
  const rows = (Object.keys(REGION_LABEL) as Region[]).filter((r) => (secs[r] ?? 0) > 0).sort((a, b) => (secs[b] ?? 0) - (secs[a] ?? 0));
  return (
    <figure className="flex items-start gap-4">
      <svg viewBox="0 0 120 230" className="h-56 w-auto shrink-0" role="img" aria-labelledby="bm-t bm-d">
        <title id="bm-t">{title}</title>
        <desc id="bm-d">{rows.length ? rows.map((r) => `${REGION_LABEL[r]} ${fmt(secs[r] ?? 0)}`).join(", ") : "Noch keine Bewegungszeit"}</desc>
        <g className="fill-none stroke-border" strokeWidth="1.5">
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
        {shape("ganzkoerper", <circle cx="60" cy="22" r="10" />)}
        {shape("entspannung", <circle cx="60" cy="76" r="5" />)}
        <path d="M30 48l-12 70M90 48l12 70" className="stroke-border" strokeWidth="6" strokeLinecap="round" />
      </svg>
      <figcaption className="min-w-0 flex-1">
        <p className="mb-2 text-sm font-medium">{title}</p>
        {rows.length === 0 ? <p className="text-sm text-foreground">Noch keine Bewegungszeit.</p> : (
          <ul className="space-y-1 text-sm">
            {rows.map((r) => (
              <li key={r} className="flex justify-between gap-3 border-b border-border/60 pb-1">
                <span>{REGION_LABEL[r]}</span><span className="tabular-nums">{fmt(secs[r] ?? 0)}</span>
              </li>
            ))}
          </ul>
        )}
      </figcaption>
    </figure>
  );
}

function regionSecs(items: { ex: Exercise; secs: number }[]) {
  const out: Partial<Record<Region, number>> = {};
  for (const it of items) for (const r of it.ex.regions) out[r] = (out[r] ?? 0) + Math.round(it.secs / it.ex.regions.length);
  return out;
}

/* ───────────── Onboarding ───────────── */

function Onboarding({ initial, onDone }: { initial: Profile; onDone: (p: Profile, tryNow: boolean) => void }) {
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Profile>(initial);
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const headRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => { headRef.current?.focus(); }, [step]);
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8">
      <ol className="mb-6 flex gap-2" aria-label="Fortschritt">
        {["Sicherheit", "Deine Bedingungen", "Vermeiden"].map((s, k) => (
          <li key={s} aria-current={k === step ? "step" : undefined} className={cn("h-1.5 flex-1 rounded-full", k <= step ? "bg-primary" : "bg-muted")}>
            <span className="sr-only">{s}</span>
          </li>
        ))}
      </ol>
      {step === 0 && (
        <section className="space-y-5">
          <h1 ref={headRef} tabIndex={-1} className="text-2xl font-semibold outline-none">Kurze Bewegungspausen für deinen Arbeitstag</h1>
          <div className="rounded-xl border border-border bg-card p-5 text-[15px] leading-relaxed">
            <p className="mb-3 flex items-center gap-2 font-medium"><Info className="size-4" aria-hidden="true" />Bevor du startest</p>
            <p>Movelet bietet sanfte Bewegungspausen für gesunde Erwachsene. Es ersetzt keine ärztliche oder physiotherapeutische Beratung.</p>
            <p className="mt-2">Starte keine Routine bei akuten Schmerzen, Fieber, frischen Verletzungen oder wenn dir ärztlich von Bewegung abgeraten wurde.</p>
            <p className="mt-2">Brich sofort ab bei Schmerz, Schwindel, Atemnot, Druck in der Brust, Taubheit oder Kribbeln. Lass anhaltende Beschwerden ärztlich abklären.</p>
          </div>
          <Button size="lg" onClick={() => setStep(1)}>Verstanden</Button>
        </section>
      )}
      {step === 1 && (
        <section className="space-y-6">
          <h1 ref={headRef} tabIndex={-1} className="text-2xl font-semibold outline-none">Wo und womit bewegst du dich?</h1>
          <Field label="Meistens im …">
            {(["sitzen", "stehen", "gemischt"] as PosMode[]).map((m) => <Chip key={m} pressed={p.posMode === m} onClick={() => setP({ ...p, posMode: m })}>{POS_LABEL[m]}</Chip>)}
          </Field>
          <Field label="Griffbereit">
            {ALL_EQUIP.map((e) => <Chip key={e} pressed={p.equipment.includes(e)} onClick={() => setP({ ...p, equipment: toggle(p.equipment, e) })}>{EQUIP_LABEL[e]}</Chip>)}
          </Field>
          <div className="flex items-center gap-3">
            <Switch id="chair" checked={p.chairStable} onCheckedChange={(v) => setP({ ...p, chairStable: v, equipment: v && !p.equipment.includes("stuhl") ? [...p.equipment, "stuhl"] : p.equipment })} />
            <Label htmlFor="chair">Mein Stuhl ist standfest und hat keine Rollen</Label>
          </div>
          <Field label="Bewegungserfahrung">
            {([1, 2, 3] as const).map((x) => <Chip key={x} pressed={p.experience === x} onClick={() => setP({ ...p, experience: x })}>{["wenig", "mittel", "viel"][x - 1]}</Chip>)}
          </Field>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setStep(0)}>Zurück</Button>
            <Button onClick={() => setStep(2)}>Weiter</Button>
          </div>
        </section>
      )}
      {step === 2 && (
        <section className="space-y-6">
          <h1 ref={headRef} tabIndex={-1} className="text-2xl font-semibold outline-none">Gibt es Bewegungen, die du vermeiden möchtest?</h1>
          <Field label="Freiwillig – jederzeit änderbar">
            {ALL_TAGS.map((t) => <Chip key={t} pressed={p.exclusions.includes(t)} onClick={() => setP({ ...p, exclusions: toggle(p.exclusions, t) })}>{TAG_LABEL[t]}</Chip>)}
          </Field>
          <div className="flex items-center gap-3">
            <Switch id="floor" checked={p.floorOk} disabled={p.exclusions.includes("kein_boden")} onCheckedChange={(v) => setP({ ...p, floorOk: v })} />
            <Label htmlFor="floor">Bodenübungen auf der Matte sind für mich in Ordnung</Label>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setStep(1)}>Zurück</Button>
            <Button onClick={() => onDone(p, true)}>3-Minuten-Routine ausprobieren</Button>
            <Button variant="ghost" onClick={() => onDone(p, false)}>Später</Button>
          </div>
        </section>
      )}
    </div>
  );
}

/* ───────────── Player ───────────── */

type Symptom = "atemnot" | "schwindel" | "schmerz" | "taub" | "sonst";

function Player({
  routine, input, seated, onFinish, onBlock,
}: {
  routine: Routine; input: GenInput; seated: boolean;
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
  const scope = useShortcutScope("player");
  const rootRef = useRef<HTMLDivElement>(null);
  const item = r.items[idx];
  const next = r.items[idx + 1];
  const elapsed = r.items.slice(0, idx).reduce((a, b) => a + b.total, 0) + (phase === "work" ? item.transition + item.secs - left : item.transition - left);

  useEffect(() => { rootRef.current?.focus(); }, []);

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

  const pickSymptom = (s: Symptom) => {
    if (s === "atemnot" || s === "schwindel") { setComplaintOpen(false); onFinish(r, false, { symptom: s, ex: item.ex }); return; }
    onBlock(item.ex.id);
    setAfterComplaint(s);
  };

  const total = r.totalSecs;
  const pct = Math.min(100, Math.round((elapsed / total) * 100));
  return (
    <div ref={rootRef} tabIndex={-1} {...scope.bindings} className="mx-auto w-full max-w-5xl px-4 py-6 outline-none" aria-label="Routine-Player">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-xl font-semibold" aria-live="polite">Übung {idx + 1} von {r.items.length} · {item.ex.de}</h1>
        <span className="text-sm tabular-nums">Gesamt {fmt(Math.max(0, elapsed))} / {fmt(total)}</span>
      </div>
      <div className="mb-6 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Fortschritt der Routine" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <div className="h-full bg-primary transition-[width] duration-1000 ease-linear" style={{ width: `${pct}%` }} />
      </div>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="relative flex flex-col items-center rounded-2xl border border-border bg-card p-4">
          {phase === "transition" ? (
            <div className="flex h-[300px] flex-col items-center justify-center gap-3 text-center">
              <p className="text-sm">Gleich geht es weiter mit</p>
              <p className="text-2xl font-semibold">{item.ex.de}</p>
              <p className="text-sm">{item.ex.pos.includes("S") && seated ? "Im Sitzen" : "Im Stehen"}{item.ex.req.length ? ` · ${item.ex.req.map((q) => EQUIP_LABEL[q]).join(", ")}` : ""}</p>
            </div>
          ) : (
            <Figure ex={item.ex} seated={seated && item.ex.pos.includes("S")} speed={speed} still={still || !running} />
          )}
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {[1, 0.75, 0.5].map((s) => <Chip key={s} pressed={speed === s} onClick={() => setSpeed(s)}>{s === 1 ? "Normal" : `${String(s).replace(".", ",")}×`}</Chip>)}
            <Chip pressed={still} onClick={() => setStill((v) => !v)}>Standbild</Chip>
          </div>
        </div>

        <div className="flex flex-col">
          <p className="text-[clamp(3rem,8vw,5rem)] font-semibold leading-none tabular-nums"><span aria-hidden="true">{fmt(Math.max(0, left))}</span><span className="sr-only">Noch {Math.max(0, left)} Sekunden</span></p>
          <p className="mt-1 text-sm">{phase === "transition" ? "Übergang" : `${ROLE_LABEL[item.role]}${item.ex.bilateral ? " · beide Seiten" : ""}`}</p>
          <p className="mt-5 text-lg font-medium leading-snug" aria-live="polite">{item.ex.cue}</p>
          {item.ex.safety && <p className="mt-2 flex gap-2 text-sm"><Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{item.ex.safety}</p>}
          {next && <p className="mt-4 text-sm">Danach: {next.ex.de}</p>}

          <div className="mt-auto grid grid-cols-3 gap-2 pt-6">
            <Button variant="outline" size="lg" className="h-11" onClick={() => goto(idx - 1)} disabled={idx === 0} aria-keyshortcuts="ArrowLeft"><SkipBack aria-hidden="true" />Zurück</Button>
            <Button size="lg" className="h-11" onClick={() => setRunning((v) => !v)} aria-keyshortcuts="Space">{running ? <><Pause aria-hidden="true" />Pause</> : <><Play aria-hidden="true" />Weiter</>}</Button>
            <Button variant="outline" size="lg" className="h-11" onClick={() => goto(idx + 1)} aria-keyshortcuts="ArrowRight"><SkipForward aria-hidden="true" />Überspringen</Button>
            <Button variant="outline" className="h-11" onClick={() => replace(true)} aria-keyshortcuts="L"><Feather aria-hidden="true" />Leichter</Button>
            <Button variant="outline" className="h-11" onClick={() => replace(false)} aria-keyshortcuts="T"><Shuffle aria-hidden="true" />Tauschen</Button>
            <Button variant="outline" onClick={complain} aria-keyshortcuts="B" className="h-11 border-red-700 text-red-800 hover:bg-red-50 dark:border-red-400 dark:text-red-300 dark:hover:bg-red-950"><AlertTriangle aria-hidden="true" />Beschwerde</Button>
          </div>
          <Button variant="ghost" className="mt-2 h-11 self-start" onClick={() => onFinish(r, false)} aria-keyshortcuts="Escape"><Square aria-hidden="true" />Routine beenden</Button>
        </div>
      </div>

      <Dialog open={complaintOpen} onOpenChange={(o) => { if (!o) { setComplaintOpen(false); setAfterComplaint(null); } }}>
        <DialogContent>
          {afterComplaint === null ? (
            <>
              <DialogHeader>
                <DialogTitle>Brich die Übung ab. Was spürst du?</DialogTitle>
                <DialogDescription>Die Routine ist pausiert.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-2">
                <Button variant="outline" className="justify-start" onClick={() => pickSymptom("atemnot")}>Atemnot oder Druck in der Brust</Button>
                <Button variant="outline" className="justify-start" onClick={() => pickSymptom("schwindel")}>Starker Schwindel</Button>
                <Button variant="outline" className="justify-start" onClick={() => pickSymptom("schmerz")}>Schmerz</Button>
                <Button variant="outline" className="justify-start" onClick={() => pickSymptom("taub")}>Taubheit oder Kribbeln</Button>
                <Button variant="outline" className="justify-start" onClick={() => pickSymptom("sonst")}>Etwas anderes</Button>
              </div>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>„{item.ex.de}" ist vorsorglich gesperrt</DialogTitle>
                <DialogDescription>Du kannst sie unter Daten wieder freigeben.</DialogDescription>
              </DialogHeader>
              <p className="text-sm">Wenn Beschwerden anhalten oder wiederkehren, lass sie ärztlich oder physiotherapeutisch abklären.</p>
              <DialogFooter className="gap-2 sm:gap-2">
                <Button variant="outline" onClick={() => { setComplaintOpen(false); onFinish(r, false, { symptom: afterComplaint, ex: item.ex }); }}>Routine beenden</Button>
                <Button onClick={() => {
                  const alt = alternative(r, idx, { ...input, blocked: [...input.blocked, item.ex.id], exclusions: input.exclusions }, true);
                  const other = alt && !alt.ex.regions.some((g) => item.ex.regions.includes(g)) ? alt : alt;
                  setComplaintOpen(false); setAfterComplaint(null);
                  if (other) { const items = r.items.map((x, k) => (k === idx ? other : x)); setR({ ...r, items }); setPhase("work"); setLeft(other.secs); setRunning(true); }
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

/* ───────────── Feedback ───────────── */

function Feedback({ routine, completed, complaint, onSave }: {
  routine: Routine; completed: boolean; complaint?: { symptom: Symptom; ex: Exercise };
  onSave: (e: Partial<Entry>, lessIds: string[]) => void;
}) {
  const [fit, setFit] = useState<Entry["fit"]>();
  const [intensity, setIntensity] = useState<Entry["intensity"]>();
  const [less, setLess] = useState<string[]>([]);
  const urgent = complaint && (complaint.symptom === "atemnot" || complaint.symptom === "schwindel");
  const h = useRef<HTMLHeadingElement>(null);
  useEffect(() => { h.current?.focus(); }, []);
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 px-4 py-8">
      {urgent ? (
        <div role="alert" className="rounded-xl border-2 border-red-700 bg-background p-5 dark:border-red-400">
          <h1 ref={h} tabIndex={-1} className="flex items-center gap-2 text-xl font-semibold outline-none"><AlertTriangle className="size-5" aria-hidden="true" />Routine beendet</h1>
          <p className="mt-2">Setz oder leg dich hin und atme ruhig. Wenn die Beschwerden stark sind oder nicht nachlassen, ruf <strong>112</strong> oder hol ärztliche Hilfe.</p>
          <p className="mt-2 text-sm">Heute schlagen wir dir keine weiteren Routinen vor.</p>
        </div>
      ) : (
        <h1 ref={h} tabIndex={-1} className="text-2xl font-semibold outline-none">
          {completed ? `Geschafft. ${Math.round(routine.totalSecs / 60)} Minuten Bewegung.` : "Routine beendet"}
        </h1>
      )}
      {complaint && !urgent && <p className="text-sm">„{complaint.ex.de}" ist vorsorglich gesperrt. Bei anhaltenden Beschwerden lass sie ärztlich abklären.</p>}
      {!urgent && (
        <>
          <Field label="Wie passend war die Routine?">
            {(["nein", "teils", "ja"] as const).map((v) => <Chip key={v} pressed={fit === v} onClick={() => setFit(v)}>{{ nein: "nicht passend", teils: "teils", ja: "passend" }[v]}</Chip>)}
          </Field>
          <Field label="Wie war die Intensität?">
            {(["zu leicht", "passend", "zu viel"] as const).map((v) => <Chip key={v} pressed={intensity === v} onClick={() => setIntensity(v)}>{v}</Chip>)}
          </Field>
          <Field label="Eine Übung künftig seltener zeigen?">
            {routine.items.filter((x, k, a) => a.findIndex((y) => y.ex.id === x.ex.id) === k).map((x) => (
              <Chip key={x.ex.id} pressed={less.includes(x.ex.id)} onClick={() => setLess((l) => (l.includes(x.ex.id) ? l.filter((y) => y !== x.ex.id) : [...l, x.ex.id]))}>{x.ex.de}</Chip>
            ))}
          </Field>
        </>
      )}
      <Button size="lg" onClick={() => onSave({ fit, intensity, complaint: !!complaint, completed }, less)}>Fertig</Button>
    </div>
  );
}

/* ───────────── Übungsbibliothek ───────────── */

const SOURCES: Record<string, string> = {
  "SRC-01": "WHO 2020, Leitlinie zu Bewegung und sitzendem Verhalten (Bull et al., Br J Sports Med 2020)",
  "SRC-03": "Dunstan et al. 2012, Diabetes Care – Unterbrechen langen Sitzens (RCT-Crossover)",
  "SRC-05": "Dempsey et al. 2016, Diabetes Care – Gehen oder einfache Übungen als Sitzunterbrechung (RCT-Crossover)",
  "SRC-11": "Konrad et al. 2024, J Sport Health Sci – Dehnen und Beweglichkeit (Metaanalyse)",
  "SRC-14": "Chen et al. 2018, Phys Ther – Übungen am Arbeitsplatz bei Nackenbeschwerden (Metaanalyse)",
  "SRC-20": "BAuA – Mehr Gesundheit im Büro durch Sitz-Steh-Dynamik (Praxisleitfaden)",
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

type ReviewStatus = "ausstehend" | "freigegeben" | "änderung";
interface Review { status: ReviewStatus; role: string; note: string; date: string }
const REVIEW_KEY = "movelet:reviews:v1";
const REVIEW_LABEL: Record<ReviewStatus, string> = { ausstehend: "Prüfung ausstehend", freigegeben: "Fachlich freigegeben", "änderung": "Änderung nötig" };
const REVIEW_TONE: Record<ReviewStatus, string> = {
  ausstehend: "bg-muted text-foreground",
  freigegeben: "bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200",
  "änderung": "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
};
function useReviews() {
  const [rv, setRv] = useState<Record<string, Review>>(() => { try { return JSON.parse(localStorage.getItem(REVIEW_KEY) ?? "{}"); } catch { return {}; } });
  useEffect(() => { try { localStorage.setItem(REVIEW_KEY, JSON.stringify(rv)); } catch { /* ignorieren */ } }, [rv]);
  return [rv, setRv] as const;
}

function ReviewPanel({ ex, review, onSave }: { ex: Exercise; review?: Review; onSave: (r: Review) => void }) {
  const [status, setStatus] = useState<ReviewStatus>(review?.status ?? "ausstehend");
  const [role, setRole] = useState(review?.role ?? "Physiotherapie");
  const [note, setNote] = useState(review?.note ?? "");
  useEffect(() => { setStatus(review?.status ?? "ausstehend"); setRole(review?.role ?? "Physiotherapie"); setNote(review?.note ?? ""); }, [ex.id, review]);
  return (
    <div className="space-y-3 rounded-lg border border-border p-3">
      <h3 className="font-medium">Fachliche Prüfung</h3>
      <Field label="Status">{(["ausstehend", "freigegeben", "änderung"] as ReviewStatus[]).map((st) => <Chip key={st} pressed={status === st} onClick={() => setStatus(st)}>{REVIEW_LABEL[st]}</Chip>)}</Field>
      <Field label="Rolle">{["Physiotherapie", "Sportwissenschaft", "Arbeitsmedizin"].map((r) => <Chip key={r} pressed={role === r} onClick={() => setRole(r)}>{r}</Chip>)}</Field>
      <div className="space-y-1.5">
        <Label htmlFor={`note-${ex.id}`}>Anmerkung (z. B. Gelenkwinkel, Dosierung, Ausschlüsse)</Label>
        <Textarea id={`note-${ex.id}`} value={note} onChange={(e) => setNote(e.target.value)} rows={3} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" disabled={status === "änderung" && note.trim() === ""} onClick={() => { onSave({ status, role, note: note.trim(), date: new Date().toISOString() }); toast("Prüfung gespeichert"); }}>Prüfung speichern</Button>
        {status === "änderung" && note.trim() === "" && <span className="text-sm">Bitte beschreibe die nötige Änderung.</span>}
        {review && <span className="text-sm">Zuletzt: {REVIEW_LABEL[review.status]}, {review.role}, {new Date(review.date).toLocaleDateString("de-DE")}</span>}
      </div>
    </div>
  );
}

function Library({ input, onUnblock }: { input: GenInput; onUnblock: (id: string) => void }) {
  const [reviews, setReviews] = useReviews();
  const [reviewMode, setReviewMode] = useState(false);
  const [q, setQ] = useState("");
  const [region, setRegion] = useState<Region | "alle">("alle");
  const [sel, setSel] = useState<string>(EXERCISES[0].id);
  const list = EXERCISES.filter((e) => (region === "alle" || e.regions.includes(region))
    && (q.trim() === "" || `${e.de} ${e.en} ${e.cat}`.toLowerCase().includes(q.trim().toLowerCase())));
  const ex = EXERCISES.find((e) => e.id === sel) ?? list[0];
  const reason = ex ? hardExclusion(ex, input) : null;
  return (
    <section aria-labelledby="lib-h" className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
      <div className="space-y-4">
        <h1 id="lib-h" className="text-xl font-semibold">Übungsbibliothek</h1>
        <div className="space-y-1.5">
          <Label htmlFor="lib-q">Suche</Label>
          <Input id="lib-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="z. B. Nacken, Band, Dehnung" />
        </div>
        <Field label="Region">
          <Chip pressed={region === "alle"} onClick={() => setRegion("alle")}>Alle</Chip>
          {FOCI.filter((f) => f !== "ganzkoerper").map((f) => <Chip key={f} pressed={region === f} onClick={() => setRegion(f)}>{REGION_LABEL[f]}</Chip>)}
        </Field>
        <div className="flex items-center gap-3">
          <Switch id="review-mode" checked={reviewMode} onCheckedChange={setReviewMode} />
          <Label htmlFor="review-mode">Prüfmodus für Fachleute</Label>
        </div>
        {reviewMode && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="tabular-nums">{Object.values(reviews).filter((r) => r.status === "freigegeben").length} von {EXERCISES.length} freigegeben</span>
            <Button size="sm" variant="outline" onClick={() => {
              const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
              const rows = [["ID", "Übung", "Evidenz", "Risiko", "Status", "Rolle", "Datum", "Anmerkung"].join(";"),
                ...EXERCISES.map((e) => { const r = reviews[e.id]; return [e.id, esc(e.de), e.ev, `R${e.risk}`, REVIEW_LABEL[r?.status ?? "ausstehend"], r?.role ?? "", r ? new Date(r.date).toLocaleDateString("de-DE") : "", esc(r?.note ?? "")].join(";"); })];
              const a = document.createElement("a"); a.href = `data:text/csv;charset=utf-8,${encodeURIComponent("\uFEFF" + rows.join("\r\n"))}`; a.download = "movelet-pruefprotokoll.csv"; a.click();
            }}><Download aria-hidden="true" />Prüfprotokoll (CSV)</Button>
          </div>
        )}
        <p className="text-sm tabular-nums" role="status">{list.length} Übungen</p>
        <ul className="max-h-[60vh] divide-y divide-border overflow-auto rounded-xl border border-border">
          {list.map((e) => (
            <li key={e.id}>
              <button type="button" aria-current={ex?.id === e.id ? "true" : undefined} onClick={() => setSel(e.id)}
                className={cn("flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm focus-visible:outline-2 focus-visible:outline-ring", ex?.id === e.id ? "bg-muted font-medium" : "hover:bg-muted")}>
                <span>{e.de}</span>
                <span className="flex shrink-0 items-center gap-2">
                  {reviewMode && <span className={cn("rounded-full px-2 py-0.5 text-xs", REVIEW_TONE[reviews[e.id]?.status ?? "ausstehend"])}>{REVIEW_LABEL[reviews[e.id]?.status ?? "ausstehend"]}</span>}
                  <span className="tabular-nums">{e.id}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {ex && (
        <article aria-labelledby="ex-h" className="grid gap-6 rounded-xl border border-border bg-card p-5 md:grid-cols-[220px_minmax(0,1fr)]">
          <div className="flex flex-col items-center gap-2">
            <Figure ex={ex} seated={!ex.pos.includes("St")} speed={1} still={false} size={180} />
            <p className="text-center text-xs">{ex.anim ? "Animation im MVP vorgesehen" : "Im MVP als Standbild mit Text"}</p>
          </div>
          <div className="min-w-0 space-y-4">
            <div>
              <h2 id="ex-h" className="text-xl font-semibold">{ex.de}</h2>
              <p className="text-sm">{ex.en} · {ex.id} · {ex.cat}</p>
            </div>
            {reason ? (
              <p className="rounded-md bg-muted p-2.5 text-sm" role="status">Passt gerade nicht zu deinen Einstellungen: {reason}.{" "}
                {reason === "Gesperrt" && <Button variant="link" className="h-auto p-0" onClick={() => onUnblock(ex.id)}>Wieder freigeben</Button>}
              </p>
            ) : <p className="text-sm" role="status">Passt zu deinen Einstellungen.</p>}
            <div>
              <h3 className="mb-1 font-medium">Ausführung</h3>
              <ol className="list-decimal space-y-1 pl-5 text-sm">{ex.steps.map((st) => <li key={st}>{st}</li>)}</ol>
              <p className="mt-2 text-sm">Kurzanweisung: „{ex.cue}"</p>
            </div>
            <dl className="grid grid-cols-[140px_minmax(0,1fr)] gap-y-1.5 text-sm">
              <dt className="font-medium">Regionen</dt><dd>{ex.regions.map((r) => REGION_LABEL[r]).join(", ")}</dd>
              <dt className="font-medium">Positionen</dt><dd>{ex.pos.map((p) => ({ S: "Sitzen", St: "Stehen", B: "Boden" }[p])).join(", ")}</dd>
              <dt className="font-medium">Hilfsmittel</dt><dd>{ex.req.length ? ex.req.map((r) => EQUIP_LABEL[r]).join(", ") : "keine"}</dd>
              <dt className="font-medium">Dosierung</dt><dd>{ex.secs} s{ex.bilateral ? " je Seite" : ""}</dd>
              <dt className="font-medium">Stufe / Intensität</dt><dd>{ex.lvl} / {INT_LABEL[ex.int]}</dd>
              <dt className="font-medium">Risikoklasse</dt><dd>R{ex.risk}{ex.risk === 2 ? " – nur mit ausdrücklicher Freigabe" : ""}</dd>
              <dt className="font-medium">Nicht bei</dt><dd>{ex.contra.length ? ex.contra.map((t) => TAG_LABEL[t]).join(", ") : "–"}</dd>
            </dl>
            <div className="flex gap-2 text-sm"><Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" /><p>{ex.safety ?? "Bewege dich schmerzfrei. Brich ab bei Schmerz, Schwindel oder Taubheit."}</p></div>
            <div>
              <h3 className="mb-1 font-medium">Evidenz {ex.ev}</h3>
              <p className="text-sm">{EV_LABEL[ex.ev]}.{ex.ev === "E3" ? " Für diese Übung wird keine spezifische Wirkung behauptet." : ""}</p>
              <ul className="mt-1.5 space-y-1 text-sm">{sourcesFor(ex).map((s) => <li key={s}>{s}: {SOURCES[s]}</li>)}</ul>
              <p className="mt-2 text-sm">{REVIEW_LABEL[reviews[ex.id]?.status ?? "ausstehend"]}{reviews[ex.id] ? ` (${reviews[ex.id].role}, ${new Date(reviews[ex.id].date).toLocaleDateString("de-DE")})` : ""}</p>
            </div>
            {reviewMode && <ReviewPanel ex={ex} review={reviews[ex.id]} onSave={(r) => setReviews((m) => ({ ...m, [ex.id]: r }))} />}
          </div>
        </article>
      )}
    </section>
  );
}

/* ───────────── Hauptansicht ───────────── */

type Tab = "jetzt" | "planen" | "rueckblick" | "bibliothek" | "daten";
type View = { kind: "home" } | { kind: "player" } | { kind: "feedback"; routine: Routine; completed: boolean; complaint?: { symptom: Symptom; ex: Exercise } };

export function HomePage() {
  const [store, setStore] = useStore();
  // Inhalte sind deutsch: Sprache für Screenreader und Silbentrennung setzen
  useEffect(() => { document.documentElement.lang = "de"; }, []);
  const [tab, setTab] = useState<Tab>("jetzt");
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
  const [openWhy, setOpenWhy] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [stopToday, setStopToday] = useState<string | null>(null);
  const [notifState, setNotifState] = useState<string>(() => (typeof Notification === "undefined" ? "nicht unterstützt" : Notification.permission));

  const weekRegions = useMemo(() => [...new Set(store.history.filter((h) => h.completed && Date.now() - new Date(h.at).getTime() < 7 * 864e5)
    .flatMap((h) => h.ids.flatMap((id) => byId(id)?.regions ?? [])))], [store.history]);
  const recent = useMemo(() => store.history.filter((h) => Date.now() - new Date(h.at).getTime() < 3 * 864e5).flatMap((h) => h.ids), [store.history]);
  const input: GenInput = useMemo(() => ({
    minutes, focus, posMode, intensity, energy, equipment: store.profile.equipment, chairStable: store.profile.chairStable,
    exclusions: store.profile.exclusions, blocked: store.blocked, experience: store.profile.experience, floorOk: store.profile.floorOk, recent, seed, regionCap, weekRegions: focus === "ganzkoerper" ? weekRegions : undefined,
  }), [minutes, focus, posMode, intensity, energy, store.profile, store.blocked, recent, seed, regionCap, weekRegions]);
  const base = useMemo(() => generate(input), [input]);
  useEffect(() => { setSwaps({}); }, [base]);
  const routine: Routine = useMemo(() => {
    const items = base.items.map((it, k) => swaps[k] ?? it);
    return { ...base, items, totalSecs: items.reduce((a, b) => a + b.total, 0) };
  }, [base, swaps]);

  const today = new Date().toDateString();
  const blockedToday = stopToday === today;

  /* In-App-Erinnerungen (nur solange Movelet geöffnet ist) */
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
      <div id="arbeitsbereich" tabIndex={-1} className="outline-none">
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
        <Player routine={routine} input={input} seated={posMode !== "stehen"}
          onBlock={(id) => setStore((s) => ({ ...s, blocked: s.blocked.includes(id) ? s.blocked : [...s.blocked, id] }))}
          onFinish={(r, completed, complaint) => {
            if (complaint && (complaint.symptom === "atemnot" || complaint.symptom === "schwindel")) setStopToday(today);
            if (complaint) setStore((s) => {
              const until = new Date(Date.now() + 7 * 864e5).toISOString();
              const low = { ...s.adapt.regionLowUntil };
              complaint.ex.regions.forEach((r) => { low[r] = until; });
              return { ...s, blocked: s.blocked.includes(complaint.ex.id) ? s.blocked : [...s.blocked, complaint.ex.id], adapt: { ...s.adapt, intensity: 1, regionLowUntil: low } };
            });
            setView({ kind: "feedback", routine: r, completed, complaint });
          }} />
      </div>
    );
  }

  if (view.kind === "feedback") {
    return (
      <div id="arbeitsbereich" tabIndex={-1} className="outline-none">
        <Feedback routine={view.routine} completed={view.completed} complaint={view.complaint} onSave={(e, less) => {
          setStore((s) => ({
            ...s,
            history: [...s.history, { at: new Date().toISOString(), minutes: Math.round(view.routine.totalSecs / 60), ids: view.routine.items.map((x) => x.ex.id), completed: !!e.completed, fit: e.fit, intensity: e.intensity, complaint: e.complaint }],
            blocked: [...new Set([...s.blocked, ...less])],
          }));
          if (e.intensity === "zu viel") setIntensity(Math.max(1, intensity - 1) as 1 | 2 | 3);
          setSeed((x) => x + 1); setView({ kind: "home" }); setTab("rueckblick");
        }} />
      </div>
    );
  }

  /* Regel P1: Steigerung nur anbieten, nie automatisch; Regel H7: Stufe 2 nach 5 Routinen ohne Beschwerde anbieten */
  const last3 = store.history.slice(-3);
  const noComplaint = !store.history.some((h) => h.complaint);
  const offer: { key: string; text: string; cta: string; apply: () => void } | null =
    last3.length === 3 && last3.every((h) => h.intensity === "zu leicht") && !last3.some((h) => h.complaint) && intensity < 3
      ? { key: `int-${store.history.length}`, text: `Deine letzten drei Routinen waren dir zu leicht. Möchtest du es mit „${INT_LABEL[(intensity + 1) as 1 | 2 | 3]}“ versuchen?`, cta: "Ja, etwas mehr", apply: () => setIntensity((intensity + 1) as 1 | 2 | 3) }
      : store.profile.experience === 1 && noComplaint && store.history.filter((h) => h.completed).length >= 5
        ? { key: "lvl2", text: "Du hast fünf Routinen ohne Beschwerden gemacht. Sollen auch Übungen der Stufe 2 vorkommen?", cta: "Ja, Stufe 2 freischalten", apply: () => setStore((s) => ({ ...s, profile: { ...s.profile, experience: 2 } })) }
        : null;

  /* Ableitungen für die Vorbereitung */
  const eqNeeded = [...new Set(routine.items.flatMap((x) => x.ex.req))];
  const positions = routine.items.map((x) => ({ S: "Sitzen", St: "Stehen", B: "Boden" }[x.pos ?? "S"])).filter((p, k, a) => k === 0 || a[k - 1] !== p);
  const maxInt = Math.max(...routine.items.map((x) => x.ex.int), 1) as 1 | 2 | 3;
  const hint = routine.items.some((x) => x.ex.balance) ? "Halte für Gleichgewichtsübungen eine Stütze in Griffweite."
    : eqNeeded.includes("band") ? "Prüfe das Band vor dem Start auf Risse."
      : routine.items.find((x) => x.ex.safety)?.ex.safety ?? "Bewege dich schmerzfrei. Brich ab bei Schmerz, Schwindel oder Taubheit.";

  const weekAgo = Date.now() - 7 * 864e5;
  const week = store.history.filter((h) => new Date(h.at).getTime() >= weekAgo && h.completed);
  const weekSecs = regionSecs(week.flatMap((h) => h.ids.map((id) => byId(id)).filter(Boolean).map((ex) => ({ ex: ex as Exercise, secs: (ex as Exercise).secs }))));

  const TabBtn = ({ id, children }: { id: Tab; children: ReactNode }) => (
    <button type="button" onClick={() => setTab(id)} aria-current={tab === id ? "page" : undefined}
      className={cn("relative h-11 px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring", tab === id ? "text-foreground after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:bg-primary" : "text-foreground/80 hover:text-foreground")}>
      {children}
    </button>
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-12">
      <nav aria-label="Bereiche" className="mb-5 flex gap-1 border-b border-border">
        <TabBtn id="jetzt">Jetzt</TabBtn><TabBtn id="planen">Planen</TabBtn><TabBtn id="rueckblick">Rückblick</TabBtn><TabBtn id="bibliothek">Bibliothek</TabBtn><TabBtn id="daten">Daten</TabBtn>
      </nav>
      <div id="arbeitsbereich" tabIndex={-1} className="outline-none">
        {tab === "jetzt" && (
          <div className="grid gap-8 lg:grid-cols-[320px_minmax(0,1fr)]">
            <section aria-labelledby="cfg-h" className="space-y-5">
              <h1 id="cfg-h" className="text-xl font-semibold">{returning ? "Schön, dass du da bist. Starten wir leicht." : "Bewegungspause"}</h1>
              <Field label="Dauer in Minuten">{DURATIONS.map((d) => <Chip key={d} pressed={minutes === d} onClick={() => setMinutes(d)}>{d}</Chip>)}</Field>
              <Field label="Fokus">{FOCI.map((f) => <Chip key={f} pressed={focus === f} onClick={() => setFocus(f)}>{REGION_LABEL[f]}</Chip>)}</Field>
              <Field label="Position">{(["sitzen", "stehen", "gemischt"] as PosMode[]).map((m) => <Chip key={m} pressed={posMode === m} onClick={() => setPosMode(m)}>{POS_LABEL[m]}</Chip>)}</Field>
              <Field label="Intensität">{([1, 2, 3] as const).map((x) => <Chip key={x} pressed={intensity === x} onClick={() => setIntensity(x)}>{INT_LABEL[x]}</Chip>)}</Field>
              <Field label="Energie heute">{(["erschoepft", "normal", "munter"] as const).map((x) => <Chip key={x} pressed={energy === x} onClick={() => setEnergy(x)}>{{ erschoepft: "erschöpft", normal: "normal", munter: "munter" }[x]}</Chip>)}</Field>
            </section>

            <section aria-labelledby="rt-h" className="min-w-0">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 id="rt-h" className="text-xl font-semibold">{minutes} Minuten · {REGION_LABEL[focus]}</h2>
                  <p className="mt-1 text-sm tabular-nums">{routine.items.length} Übungen · {fmt(routine.totalSecs)} · Intensität {INT_LABEL[maxInt]}</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setSeed((s) => s + 1)}><Shuffle aria-hidden="true" />Neu mischen</Button>
                  <Button size="lg" disabled={blockedToday || routine.items.length === 0} onClick={() => setView({ kind: "player" })}><Play aria-hidden="true" />Start</Button>
                </div>
              </div>
              {blockedToday && <p role="status" className="mt-3 text-sm">Nach deiner Beschwerde schlagen wir heute keine Routinen mehr vor.</p>}
              {routine.notes.map((n) => <p key={n} role="status" className="mt-3 text-sm">{n}</p>)}
              {offer && store.adapt.dismissedOffer !== offer.key && (
                <div role="status" className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-border p-3 text-sm">
                  <span className="min-w-0 flex-1">{offer.text}</span>
                  <Button size="sm" onClick={() => { offer.apply(); setStore((s) => ({ ...s, adapt: { ...s.adapt, dismissedOffer: offer.key } })); }}>{offer.cta}</Button>
                  <Button size="sm" variant="ghost" onClick={() => setStore((s) => ({ ...s, adapt: { ...s.adapt, dismissedOffer: offer.key } }))}>Nein, danke</Button>
                </div>
              )}
              {Object.keys(regionCap).length > 0 && <p role="status" className="mt-3 text-sm">Nach deiner Beschwerde bleiben {Object.keys(regionCap).map((r) => REGION_LABEL[r as Region]).join(", ")} bis zu 7 Tage bei sanften Übungen.</p>}

              {/* Zeitleiste der Routine */}
              <div className="mt-5">
                <div className="flex h-12 w-full overflow-hidden rounded-lg border border-border" role="img" aria-label={`Zeitleiste: ${routine.items.map((x) => `${x.ex.de} ${fmt(x.secs)}`).join(", ")}`}>
                  {routine.items.map((x, k) => (
                    <div key={k} className={cn("mv-seg flex items-center justify-center border-r border-background text-xs font-semibold last:border-r-0",
                      x.role === "haupt" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground")}
                      style={{ width: `${(x.total / routine.totalSecs) * 100}%` }}>
                      {x.total / routine.totalSecs > 0.05 ? k + 1 : ""}
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex gap-4 text-xs">
                  <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-muted ring-1 ring-border" aria-hidden="true" />Einstieg / Ausklang</span>
                  <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-primary" aria-hidden="true" />Hauptteil</span>
                </div>
              </div>

              <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_260px]">
                <ol className="divide-y divide-border rounded-xl border border-border bg-card">
                  {routine.items.map((x, k) => (
                    <li key={`${x.ex.id}-${k}`} className="p-3">
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold tabular-nums">{k + 1}</span>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium">{x.ex.de}</p>
                          <p className="text-sm">{ROLE_LABEL[x.role]} · {fmt(x.secs)}{x.ex.bilateral ? " · beide Seiten" : ""}</p>
                          {openWhy === `${k}` && (
                            <div id={`why-${k}`} className="mt-2 rounded-md bg-muted p-2.5 text-sm">
                              <p>{x.why.join(" · ")}</p>
                              <p className="mt-1">Evidenz {x.ex.ev}: {EV_LABEL[x.ex.ev]}</p>
                            </div>
                          )}
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <Button variant="ghost" size="sm" aria-expanded={openWhy === `${k}`} aria-controls={`why-${k}`} onClick={() => setOpenWhy(openWhy === `${k}` ? null : `${k}`)}>Warum?</Button>
                          <Button variant="ghost" size="sm" onClick={() => {
                            const alt = alternative(routine, k, input, false);
                            if (alt) setSwaps((s) => ({ ...s, [k]: alt })); else toast("Keine passende Alternative gefunden.");
                          }}><RotateCcw aria-hidden="true" />Tauschen</Button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
                <div className="space-y-4">
                  <BodyMap secs={regionSecs(routine.items)} title="Bewegte Regionen" />
                  <dl className="space-y-2 rounded-xl border border-border p-3 text-sm">
                    <div><dt className="font-medium">Du brauchst</dt><dd>{eqNeeded.length ? eqNeeded.map((q) => EQUIP_LABEL[q]).join(", ") : "keine Hilfsmittel"}</dd></div>
                    <div><dt className="font-medium">Positionen</dt><dd>{positions.join(" → ")}</dd></div>
                    <div><dt className="font-medium">Platz</dt><dd>{routine.items.some((x) => x.ex.pos.includes("B") && x.ex.pos.length === 1) ? "2 × 2 m" : posMode === "sitzen" ? "Sitzplatz" : "Armlänge zu allen Seiten"}</dd></div>
                    <div className="flex gap-2 pt-1"><Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" /><dd>{hint}</dd></div>
                  </dl>
                </div>
              </div>
              <p className="mt-4 text-sm">{routine.excludedCount} von {EXERCISES.length} Übungen passen gerade nicht zu deinen Einstellungen.</p>
            </section>
          </div>
        )}

        {tab === "planen" && (
          <section aria-labelledby="pl-h" className="max-w-2xl space-y-6">
            <h1 id="pl-h" className="text-xl font-semibold">Erinnerungen</h1>
            <div className="flex items-center gap-3">
              <Switch id="rem" checked={store.reminders.on} onCheckedChange={(v) => setStore((s) => ({ ...s, reminders: { ...s.reminders, on: v } }))} />
              <Label htmlFor="rem">Erinnerungen, solange Movelet geöffnet ist</Label>
            </div>
            <Field label="Modus">
              <Chip pressed={store.reminders.mode === "zeiten"} onClick={() => setStore((s) => ({ ...s, reminders: { ...s.reminders, mode: "zeiten" } }))}>Feste Uhrzeiten</Chip>
              <Chip pressed={store.reminders.mode === "intervall"} onClick={() => setStore((s) => ({ ...s, reminders: { ...s.reminders, mode: "intervall" } }))}>Intervall</Chip>
            </Field>
            {store.reminders.mode === "zeiten" ? (
              <Field label="Uhrzeiten">
                {["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"].map((t) => (
                  <Chip key={t} pressed={store.reminders.times.includes(t)} onClick={() => setStore((s) => ({ ...s, reminders: { ...s.reminders, times: s.reminders.times.includes(t) ? s.reminders.times.filter((x) => x !== t) : [...s.reminders.times, t].sort() } }))}>{t}</Chip>
                ))}
              </Field>
            ) : (
              <Field label="Alle … Minuten">{[30, 45, 60, 90].map((m) => <Chip key={m} pressed={store.reminders.interval === m} onClick={() => setStore((s) => ({ ...s, reminders: { ...s.reminders, interval: m } }))}>{m}</Chip>)}</Field>
            )}
            <Field label="Höchstens pro Tag">{[2, 3, 4, 6].map((m) => <Chip key={m} pressed={store.reminders.max === m} onClick={() => setStore((s) => ({ ...s, reminders: { ...s.reminders, max: m } }))}>{m}</Chip>)}</Field>
            <Field label="Aktive Zeit">
              {[["08:00", "17:00"], ["08:30", "17:30"], ["09:00", "18:00"]].map(([a, b]) => (
                <Chip key={a} pressed={store.reminders.from === a && store.reminders.to === b} onClick={() => setStore((s) => ({ ...s, reminders: { ...s.reminders, from: a, to: b } }))}>{a}–{b}</Chip>
              ))}
            </Field>
            <div className="space-y-3 rounded-xl border border-border p-4 text-sm">
              <p className="font-medium">System-Benachrichtigungen</p>
              <p>Status: {{ granted: "erlaubt", denied: "blockiert – in den Browser-Einstellungen änderbar", default: "noch nicht gefragt" }[notifState] ?? notifState}</p>
              {notifState === "default" && (
                <Button variant="outline" onClick={async () => {
                  try { const r = await Notification.requestPermission(); setNotifState(r); } catch { setNotifState("nicht unterstützt"); }
                }}>Benachrichtigungen erlauben</Button>
              )}
            </div>
            <div className="space-y-3 rounded-xl border border-border p-4 text-sm">
              <p className="font-medium">Pausen in den eigenen Kalender übernehmen</p>
              <p>Lädt die festen Uhrzeiten als wiederkehrende Termine (Mo–Fr, 5 Minuten, als „frei“) herunter. Movelet liest dabei nichts aus deinem Kalender.</p>
              <Button variant="outline" disabled={store.reminders.times.length === 0} onClick={() => {
                const d = new Date(); const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
                const ev = store.reminders.times.map((t, k) => {
                  const [h, m] = t.split(":").map(Number); const end = new Date(2000, 0, 1, h, m + 5);
                  const e = `${String(end.getHours()).padStart(2, "0")}${String(end.getMinutes()).padStart(2, "0")}00`;
                  return ["BEGIN:VEVENT", `UID:movelet-${ymd}-${k}@movelet.local`, `DTSTAMP:${ymd}T000000Z`, `DTSTART:${ymd}T${t.replace(":", "")}00`, `DTEND:${ymd}T${e}`,
                    "RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR", "SUMMARY:Bewegungspause (Movelet)", "TRANSP:TRANSPARENT", "END:VEVENT"].join("\r\n");
                });
                const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Movelet//DE", ...ev, "END:VCALENDAR"].join("\r\n");
                const a = document.createElement("a"); a.href = `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`; a.download = "movelet-pausen.ics"; a.click();
              }}><Download aria-hidden="true" />Als Kalenderdatei (.ics) laden</Button>
            </div>
            <div className="rounded-xl border border-border p-4 text-sm">
              <p className="font-medium">Kalender verbinden</p>
              <p className="mt-1">Freie Zeitfenster aus Outlook vorschlagen (nur Frei/Gebucht). Folgt nach dem MVP.</p>
            </div>
          </section>
        )}

        {tab === "rueckblick" && (
          <section aria-labelledby="rb-h" className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="space-y-5">
              <h1 id="rb-h" className="text-xl font-semibold">Diese Woche</h1>
              <div>
                <p className="text-sm font-medium">Bewegungspausen: <span className="tabular-nums">{week.length}</span> von {store.weeklyGoal}</p>
                <div className="mt-2 flex gap-1" aria-hidden="true">
                  {Array.from({ length: store.weeklyGoal }).map((_, k) => <span key={k} className={cn("h-3 flex-1 rounded-sm", k < week.length ? "bg-primary" : "bg-muted")} />)}
                </div>
              </div>
              <Field label="Persönliches Wochenziel">{[5, 8, 10, 15].map((g) => <Chip key={g} pressed={store.weeklyGoal === g} onClick={() => setStore((s) => ({ ...s, weeklyGoal: g }))}>{g}</Chip>)}</Field>
              <div>
                <p className="text-sm font-medium">Vielfalt: {AREA_GROUPS.filter((g) => g.regions.some((r) => weekRegions.includes(r))).length} von {AREA_GROUPS.length} Körperbereichen</p>
                <ul className="mt-2 flex flex-wrap gap-2 text-sm">
                  {AREA_GROUPS.map((g) => {
                    const done = g.regions.some((r) => weekRegions.includes(r));
                    return <li key={g.label} className={cn("rounded-full border px-2.5 py-0.5", done ? "border-primary" : "border-neutral-500")}>{done ? "✓ " : ""}{g.label}<span className="sr-only">{done ? " – diese Woche bewegt" : " – noch offen"}</span></li>;
                  })}
                </ul>
              </div>
              <BodyMap secs={weekSecs} title="Bewegte Regionen diese Woche" />
            </div>
            <div className="space-y-3">
              <h2 className="text-lg font-semibold">Letzte Routinen</h2>
              {store.history.length === 0 ? <p className="text-sm">Noch keine Routine absolviert.</p> : (
                <ul className="divide-y divide-border rounded-xl border border-border">
                  {[...store.history].reverse().slice(0, 8).map((h, k) => (
                    <li key={k} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                      <span>{new Date(h.at).toLocaleString("de-DE", { weekday: "short", hour: "2-digit", minute: "2-digit" })} · {h.minutes} Min</span>
                      <span className="flex gap-2">
                        {h.fit === "ja" && <span className="rounded-full bg-green-100 px-2 py-0.5 text-green-900 dark:bg-green-950 dark:text-green-200">passt gut</span>}
                        {h.complaint && <span className="rounded-full bg-red-100 px-2 py-0.5 text-red-900 dark:bg-red-950 dark:text-red-200">Beschwerde</span>}
                        {!h.completed && !h.complaint && <span className="rounded-full bg-muted px-2 py-0.5">vorzeitig beendet</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}

        {tab === "bibliothek" && <Library input={input} onUnblock={(id) => setStore((s) => ({ ...s, blocked: s.blocked.filter((x) => x !== id) }))} />}

        {tab === "daten" && (
          <section aria-labelledby="dt-h" className="max-w-2xl space-y-6">
            <h1 id="dt-h" className="text-xl font-semibold">Deine Daten liegen nur auf diesem Gerät</h1>
            <dl className="grid grid-cols-2 gap-y-2 rounded-xl border border-border p-4 text-sm">
              <dt>Verlauf</dt><dd className="tabular-nums">{store.history.length} Routinen</dd>
              <dt>Gesperrte Übungen</dt><dd className="tabular-nums">{store.blocked.length}</dd>
              <dt>Ausschlüsse</dt><dd>{store.profile.exclusions.length ? store.profile.exclusions.map((t) => TAG_LABEL[t]).join(", ") : "keine"}</dd>
              <dt>Kalenderzugriff</dt><dd>nicht erteilt</dd>
            </dl>
            {store.blocked.length > 0 && (
              <div>
                <h2 className="mb-2 text-lg font-semibold">Gesperrte Übungen</h2>
                <ul className="divide-y divide-border rounded-xl border border-border">
                  {store.blocked.map((id) => (
                    <li key={id} className="flex items-center justify-between p-3 text-sm">
                      <span>{byId(id)?.de ?? id}</span>
                      <Button variant="ghost" size="sm" onClick={() => setStore((s) => ({ ...s, blocked: s.blocked.filter((x) => x !== id) }))}><Undo2 aria-hidden="true" />Freigeben</Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setStore((s) => ({ ...s, onboarded: false }))}>Bedingungen ändern</Button>
              <Button variant="outline" onClick={() => {
                const a = document.createElement("a");
                a.href = `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(store, null, 2))}`;
                a.download = "movelet-daten.json"; a.click();
              }}><Download aria-hidden="true" />Exportieren (JSON)</Button>
              <Button variant="outline" onClick={() => { setStore((s) => ({ ...s, history: [] })); toast("Verlauf gelöscht"); }}><Trash2 aria-hidden="true" />Verlauf löschen</Button>
              <Button variant="destructive" onClick={() => setConfirmReset(true)}><Trash2 aria-hidden="true" />Alles löschen</Button>
            </div>
            <Dialog open={confirmReset} onOpenChange={setConfirmReset}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Alle Daten löschen?</DialogTitle>
                  <DialogDescription>Profil, Verlauf, Sperrliste, Erinnerungen und Prüfvermerke werden von diesem Gerät entfernt. Das lässt sich nicht rückgängig machen.</DialogDescription>
                </DialogHeader>
                <DialogFooter className="gap-2 sm:gap-2">
                  <Button variant="outline" onClick={() => setConfirmReset(false)}>Abbrechen</Button>
                  <Button variant="destructive" onClick={() => { Object.keys(localStorage).filter((k) => k.startsWith("movelet:")).forEach((k) => localStorage.removeItem(k)); setStore(DEFAULT); setConfirmReset(false); setTab("jetzt"); }}>Alles löschen</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <p className="text-sm">Movelet ist kein Medizinprodukt und stellt keine Diagnosen. Kurze Bewegungspausen ergänzen andere Bewegung im Alltag, ersetzen sie aber nicht.</p>
          </section>
        )}
      </div>
    </div>
  );
}


