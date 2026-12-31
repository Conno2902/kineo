// „Frag Kineo“ 2.0 (Welle 11) – holografische Oberfläche für den lokalen, regelbasierten Assistenten (kein Sprachmodell):
// lebendiger Kern mit Zuständen und Status-Zeile, Startseite mit „Jetzt sinnvoll“, geführtem Weg (drei Fragen) und
// Kompetenz-Gruppen, Antworten mit „Verstanden“-Zeile und bebildertem Ablauf, Vorschläge beim Tippen, Gedächtnis mit
// Vergessen-Knopf und optional Spracheingabe des Browsers.
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { AlertTriangle, ArrowLeft, BarChart3, BatteryMedium, Brain, Check, ChevronRight, Compass, CornerDownLeft, Dumbbell, Eye, Flame, Hand, HeartPulse, House, Info, Lightbulb, Mic, MicOff, PersonStanding, Play, Radar, ScanEye, Send, ShieldAlert, SlidersHorizontal, Sparkles, Timer, TrendingUp, Waves, Wind, X, Zap } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { KineoCore, type CoreState } from "@/components/kineo-core";
import { useAppShortcut, useShortcutScope } from "@/components/shortcut-provider";
import { cn } from "@/lib/utils";
import { fmt } from "@/data/movelet";
import { gById } from "@/data/gym";
import { speak } from "@/lib/coach";
import { prefersReduced } from "@/lib/motion";
import { answerExplain, focusLabel, type Details, type PlanDetails } from "@/lib/assistant";
import { SUGGEST_BUERO, SUGGEST_STUDIO, suggestFor } from "@/lib/assistant-suggest";
import { BRAIN_START, greeting, loadMemory, saveMemory, think, type BrainAction, type BrainExtra, type BrainMemory, type BrainReply, type BrainState } from "@/lib/assistant-brain";
import { getLang, t, tagLabel } from "@/i18n";

export interface AssistantPanelProps {
  open: boolean;
  onOpenChange(v: boolean): void;
  onAction?(a: { run: string; payload: unknown }): void;
  /** Antworten vorlesen; ohne Angabe nur nach Spracheingabe */
  speakAnswer?: boolean;
  /** Vorname für eine persönliche Ansprache */
  name?: string;
  /** Vorschaubild einer Büro-Übung (Studio-Bilder kennt das Panel selbst) */
  thumb?: (id: string) => string | undefined;
  /** Einmalige Anfangsfrage (z. B. geteilter Inhalt über Web Share Target) */
  seed?: string;
}

type GuideNeed = "nacken" | "ruecken" | "haende" | "augen" | "energie" | "ruhe";
interface Guide { area: "buero" | "studio"; step: number; minutes?: number; need?: string; place?: string; done?: boolean }
interface Msg { id: number; role: "user" | "bot" | "guide"; text: string; res?: BrainReply; done?: string; hint?: string; fresh?: boolean }

/* Web Speech API (nicht in allen Browsern, nicht in den TS-DOM-Typen) */
interface SRResult { isFinal: boolean; 0: { transcript: string } }
interface SREvent { resultIndex: number; results: ArrayLike<SRResult> }
interface SR {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number;
  start(): void; abort(): void;
  onresult: ((e: SREvent) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
}
type SRCtor = new () => SR;
const getSR = (): SRCtor | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};
const MIC_NOTE_KEY = "kineo:assistMicNote";
/* Diese Aktionen führen aus dem Gespräch heraus – das Panel schließt sich danach */
const LEAVES = new Set(["startPlan", "startLast", "quickStart", "navigate", "mode", "openExercise", "openBuilder", "openPanel"]);

/* Was Kineo verstanden hat – Art der Antwort als kurze Kennung */
const KIND_LABEL: Record<string, string> = {
  plan: "Plan", quickstart: "Sofortstart", recommend: "Empfehlung", mood: "Auf dich abgestimmt", adjust: "Angepasst", start: "Start", explain: "Erklärung",
  replace: "Alternativen", show: "Übung", knowledge: "Wissen", bite: "Gewusst?", review: "Auswertung", stats: "Auswertung", navigate: "Navigation",
  setting: "Einstellung", mode: "Bereich", undo: "Rückgängig", remember: "Gemerkt", memory: "Gedächtnis", help: "Überblick", greet: "Hallo",
  thanks: "Danke", bye: "Tschüss", identity: "Über Kineo", smalltalk: "Plausch", cancel: "Abgebrochen", clarify: "Rückfrage", multi: "Mehrere Wünsche",
  unknown: "Nicht verstanden", safety: "Sicherheit", checkin: "Befinden", progeffect: "Programm-Wirkung", quiz: "Quiz", eyes: "Augen", feedback: "Rückmeldung",
};
const ACT_KINDS = new Set(["plan", "quickstart", "recommend", "mood", "adjust", "eyes"]);

/** Erkannte Angaben als kurze Marken („5 Min“, „Nacken“, „diskret“) */
function slotsOf(r: BrainReply): string[] {
  if (!ACT_KINDS.has(r.kind) || !r.parsed) return [];
  const p = r.parsed, out: string[] = [];
  const d = r.details?.type === "plan" ? r.details : undefined;
  if (d) out.push(d.area === "studio" ? t("Studio") : t("Büro"));
  if (p.minutes != null) out.push(t("{n} Min", { n: p.minutes }));
  if (p.focus && p.focus !== "ganzkoerper") out.push(focusLabel(p.focus));
  if (p.discreet) out.push(t("diskret"));
  if (p.intensity === "leicht") out.push(t("locker")); else if (p.intensity === "hart") out.push(t("fordernd"));
  for (const g of p.limitations.slice(0, 2)) out.push(tagLabel(g));
  return out.slice(0, 5);
}

/* Geführter Weg: drei Fragen, daraus ein Satz, den Kineo versteht (und den man sich fürs nächste Mal merken kann) */
interface GOpt { id: string; label: string; sub?: string; icon: LucideIcon }
const G_MIN_B: GOpt[] = [2, 3, 5, 10].map((m) => ({ id: String(m), label: `${m}`, sub: "Minuten", icon: Timer }));
const G_NEED: GOpt[] = [
  { id: "nacken", label: "Nacken & Schultern", icon: PersonStanding }, { id: "ruecken", label: "Rücken", icon: TrendingUp },
  { id: "haende", label: "Hände & Arme", icon: Hand }, { id: "augen", label: "Augen", icon: ScanEye },
  { id: "energie", label: "Energie tanken", icon: BatteryMedium }, { id: "ruhe", label: "Runterkommen", icon: Wind },
];
const G_PLACE: GOpt[] = [
  { id: "diskret", label: "Unauffällig", sub: "im Meeting oder Großraum", icon: Eye },
  { id: "frei", label: "Egal", sub: "ich habe etwas Platz", icon: Zap },
];
const G_MIN_S: GOpt[] = [30, 45, 60].map((m) => ({ id: String(m), label: `${m}`, sub: "Minuten", icon: Timer }));
const G_GOAL: GOpt[] = [
  { id: "Kraft", label: "Kraft", icon: Dumbbell }, { id: "Muskelaufbau", label: "Muskelaufbau", icon: Flame },
  { id: "Ausdauer", label: "Ausdauer", icon: HeartPulse }, { id: "Mobility", label: "Mobility", icon: Waves },
];
const G_FEEL: GOpt[] = [
  { id: "hart", label: "Voller Energie", icon: Zap }, { id: "normal", label: "Normal", icon: Check }, { id: "locker", label: "Eher müde", icon: BatteryMedium },
];
const G_STEPS = (area: "buero" | "studio") => (area === "buero"
  ? [{ q: "Wie viel Zeit hast du?", opts: G_MIN_B }, { q: "Was brauchst du gerade?", opts: G_NEED }, { q: "Wie unauffällig soll es sein?", opts: G_PLACE }]
  : [{ q: "Wie viel Zeit hast du?", opts: G_MIN_S }, { q: "Worauf hast du Lust?", opts: G_GOAL }, { q: "Wie fühlst du dich?", opts: G_FEEL }]);

function composeGuide(g: Guide): string {
  if (g.area === "studio") {
    const feel = g.place === "hart" ? ` ${t("hart")}` : g.place === "locker" ? ` ${t("locker")}` : "";
    return t("Plane ein Studio-Workout: {m} Minuten {goal}", { m: g.minutes ?? 45, goal: t(g.need ?? "Kraft") }) + feel;
  }
  const m = g.minutes ?? 3, disc = g.place === "diskret";
  const need = g.need as GuideNeed;
  if (need === "augen") return t("Augenpause {m} Minuten", { m }) + (disc ? ` ${t("diskret")}` : "");
  if (need === "energie") return t("Ich bin müde, {m} Minuten", { m }) + (disc ? ` ${t("diskret")}` : "");
  if (need === "ruhe") return t("Ich bin gestresst, {m} Minuten", { m }) + (disc ? ` ${t("diskret")}` : "");
  const f = need === "nacken" ? t("Nacken") : need === "ruecken" ? t("Rücken") : t("Handgelenke");
  return t("Plane {n} Minuten {f}", { n: m, f }) + (disc ? ` ${t("diskret")}` : "");
}

/** Begrüßung: Tageszeit, Wochenstand, letzte Aktivität */
function helloMsg(id: number, name?: string): Msg {
  const g = greeting(undefined, { name, hour: new Date().getHours(), prefs: loadMemory() });
  return { id, role: "bot", text: g.text, res: g };
}

export function AssistantPanel({ open, onOpenChange, onAction, speakAnswer, name, thumb, seed }: AssistantPanelProps) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [micNote, setMicNote] = useState(false);
  const [micError, setMicError] = useState("");
  const [memOpen, setMemOpen] = useState(false);
  const [mem, setMem] = useState<BrainMemory>(() => loadMemory());
  const [guide, setGuide] = useState<Guide | null>(null);
  const [sugIdx, setSugIdx] = useState(-1);
  const [focused, setFocused] = useState(false);
  const brain = useRef<BrainState>(BRAIN_START);
  const recRef = useRef<SR | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(1);
  const SRC = getSR();
  const extra = (): BrainExtra => ({ name, hour: new Date().getHours(), prefs: loadMemory() });
  const [studio, setStudio] = useState(false);
  /* Studio-Bilder erst nach dem Öffnen nachladen (gleiches Modul wie der Trainingsbereich) – das Panel selbst bleibt leicht */
  const [gThumb, setGThumb] = useState<null | ((id: string) => string | undefined)>(null);
  useEffect(() => {
    if (!open || gThumb) return;
    let live = true;
    void import("@/components/training/exercise-visual").then((m) => { if (live) setGThumb(() => (id: string) => m.exThumb(gById(id))); }).catch(() => undefined);
    return () => { live = false; };
  }, [open, gThumb]);
  const thumbOf = (id: string) => (id.startsWith("G-") ? gThumb?.(id) : thumb?.(id));
  /* Vorschläge beim Tippen – Pfeiltasten wählen (nur solange der Fokus im Eingabebereich ist) */
  const sugs = focused && !listening ? suggestFor(text, studio ? SUGGEST_STUDIO : SUGGEST_BUERO) : [];
  const composer = useShortcutScope("ask-composer");
  useAppShortcut("arrowdown", () => setSugIdx((k) => (k + 1) % Math.max(1, sugs.length)), { scope: composer, enableOnFormTags: true, enabled: sugs.length > 0, description: t("Nächster Vorschlag") });
  useAppShortcut("arrowup", () => setSugIdx((k) => (k <= 0 ? sugs.length - 1 : k - 1)), { scope: composer, enableOnFormTags: true, enabled: sugs.length > 0, description: t("Voriger Vorschlag") });

  useEffect(() => { endRef.current?.scrollIntoView({ block: "end", behavior: prefersReduced() ? "auto" : "smooth" }); }, [msgs, micNote, thinking, guide]);
  const lastAt = useRef(0);
  /** Zur Übersicht: Gespräch leeren (das Gedächtnis bleibt) – Startseite mit „Jetzt sinnvoll“, geführtem Weg und Gruppen */
  const reset = () => { brain.current = BRAIN_START; setGuide(null); setText(""); setSugIdx(-1); setMsgs([helloMsg(nextId.current++, name)]); inputRef.current?.focus(); };
  useEffect(() => {
    if (!open) { recRef.current?.abort(); recRef.current = null; setListening(false); setMicNote(false); return; }
    /* Persönliche Begrüßung beim ersten Öffnen – nach längerer Pause (20 Minuten) beginnt Kineo wieder mit der Übersicht */
    const stale = lastAt.current > 0 && Date.now() - lastAt.current > 20 * 60_000;
    if (stale) brain.current = BRAIN_START;
    setMsgs((list) => (list.length && !stale ? list : [helloMsg(nextId.current++, name)]));
    setMem(loadMemory());
    try { setStudio(localStorage.getItem("kineo:mode") === "studio"); } catch { /* kein Speicher */ }
  }, [open, name]);
  useEffect(() => () => recRef.current?.abort(), []);

  /* Einmalige Anfangsfrage (geteilter Inhalt): genau einmal öffnen und fragen */
  const seedDone = useRef(false);
  useEffect(() => {
    if (!open || !seed || seedDone.current) return;
    seedDone.current = true;
    ask(seed);
    // ask ist bewusst nicht in den Abhängigkeiten: nur der Startwert löst einmal aus
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, seed]);

  const push = (m: Omit<Msg, "id">) => { lastAt.current = Date.now(); setMsgs((list) => [...list.map((x) => (x.fresh ? { ...x, fresh: false } : x)), { ...m, id: nextId.current++ }]); };
  const exec = (a: BrainAction): boolean => {
    onAction?.({ run: a.run, payload: a.payload });
    if (a.run === "remember") setMem(loadMemory());
    if (LEAVES.has(a.run)) { onOpenChange(false); return true; }
    return false;
  };
  const reply = (res: BrainReply, viaVoice: boolean) => {
    const parts = res.parts?.length ? res.parts : [res];
    let left = false;
    for (const part of parts) {
      push({ role: "bot", text: part.text, res: part, fresh: true, done: part.auto && !LEAVES.has(part.auto.run) ? part.auto.label : undefined });
      if (part.auto && !left) left = exec(part.auto);
    }
    if ((speakAnswer ?? viaVoice) && !left) {
      speak(parts.map((x) => x.text).join(" "), { mode: "interrupt", prio: 1 });
      setSpeaking(true); window.setTimeout(() => setSpeaking(false), Math.min(9000, 900 + parts.map((x) => x.text).join(" ").length * 55));
    }
  };
  const ask = (q: string, viaVoice = false, hint?: string) => {
    const s = q.trim();
    if (!s) return;
    push({ role: "user", text: s, hint });
    setText(""); setSugIdx(-1);
    setThinking(true);
    /* kurze Denkpause – nur Darstellung, die Antwort entsteht sofort und lokal */
    window.setTimeout(() => {
      const { reply: res, state } = think(s, brain.current, undefined, extra());
      brain.current = state;
      setThinking(false);
      reply(res, viaVoice);
    }, prefersReduced() ? 0 : 420);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (sugIdx >= 0 && sugs[sugIdx]) { ask(sugs[sugIdx]); return; }
    ask(text);
  };
  const look = (area: "buero" | "studio", id: string) => {
    const res = answerExplain(area, id);
    if (res) { push({ role: "user", text: t("Zeig mir {name}", { name: res.parsed.query ?? "" }) }); push({ role: "bot", text: res.text, fresh: true, res: { ...res, chips: [t("Alternative?"), t("Warum?")], confidence: 1 } as BrainReply }); }
  };
  const forget = (kind: "likes" | "dislikes" | "notes" | "limits", v: string) => {
    const m = loadMemory();
    const next: BrainMemory = { ...m, [kind]: ((m[kind] ?? []) as string[]).filter((x) => x !== v) };
    saveMemory(next); setMem(next);
    if (kind === "dislikes") onAction?.({ run: "remember", payload: { forget: true, dislike: v } });
  };
  /* Geführter Weg */
  const startGuide = () => { setGuide({ area: studio ? "studio" : "buero", step: 0 }); push({ role: "guide", text: "" }); };
  const pickGuide = (id: string) => {
    if (!guide) return;
    const g: Guide = { ...guide };
    if (g.step === 0) g.minutes = Number(id); else if (g.step === 1) g.need = id; else g.place = id;
    g.step += 1;
    if (g.step >= 3) { g.done = true; setGuide(g); const q = composeGuide(g); ask(q, false, q); return; }
    setGuide(g);
  };

  const startListening = () => {
    if (!SRC) return;
    setMicError("");
    const rec = new SRC();
    rec.lang = getLang() === "en" ? "en-GB" : "de-DE";
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      let said = "", final = false;
      for (let k = e.resultIndex; k < e.results.length; k++) { said += e.results[k][0].transcript; final = final || e.results[k].isFinal; }
      setText(said);
      if (final) { recRef.current = null; setListening(false); ask(said, true); }
    };
    rec.onerror = (e) => {
      setListening(false);
      if (e.error === "not-allowed" || e.error === "service-not-allowed") setMicError(t("Mikrofon nicht freigegeben. Erlaube den Zugriff in den Browser-Einstellungen."));
      else if (e.error !== "aborted" && e.error !== "no-speech") setMicError(t("Spracheingabe gerade nicht möglich. Tippe deine Frage einfach ein."));
    };
    rec.onend = () => { setListening(false); recRef.current = null; };
    recRef.current = rec;
    try { rec.start(); setListening(true); } catch { setListening(false); }
  };
  const toggleMic = () => {
    if (listening) { recRef.current?.abort(); recRef.current = null; setListening(false); return; }
    let seen = false;
    try { seen = localStorage.getItem(MIC_NOTE_KEY) === "1"; } catch { /* kein Speicher */ }
    if (!seen) { setMicNote(true); return; }
    startListening();
  };
  const acceptMicNote = () => {
    try { localStorage.setItem(MIC_NOTE_KEY, "1"); } catch { /* kein Speicher */ }
    setMicNote(false);
    startListening();
  };
  const lastBot = [...msgs].reverse().find((m) => m.role === "bot");
  /* Startseite des Assistenten, solange noch nichts gefragt wurde */
  const fresh = !msgs.some((x) => x.role !== "bot") && !micNote;
  const memCount = mem.likes.length + mem.dislikes.length + mem.notes.length + (mem.limits?.length ?? 0) + (mem.minutes ? 1 : 0);
  const core: CoreState = listening ? "listen" : thinking ? "think" : speaking ? "speak" : "idle";
  const status = listening ? t("hört zu …") : thinking ? t("denkt nach …") : speaking ? t("spricht …") : t("bereit");
  /* „Jetzt sinnvoll“: eine Empfehlung für genau diesen Moment – berechnet beim Öffnen, ohne das Gespräch zu verändern */
  const now = useMemo(() => (open ? think(t("Was soll ich jetzt machen?"), BRAIN_START, undefined, { name, hour: new Date().getHours(), prefs: loadMemory() }).reply : null), [open, name]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="mv-ask dark flex w-full flex-col gap-0 overflow-hidden p-0 text-foreground sm:max-w-[30rem]" onOpenAutoFocus={(e) => { e.preventDefault(); inputRef.current?.focus(); }}>
        <span className="mv-ask-bg" aria-hidden="true"><i /><i /><i /></span>
        <SheetHeader className="mv-ask-head relative border-b border-white/10 pr-12">
          <div className="flex items-center gap-3">
            <KineoCore state={core} size={46} />
            <div className="mv-ask-status min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <SheetTitle className="mv-ask-title text-lg leading-tight">{t("Frag Kineo")}</SheetTitle>
                <span className="mv-ask-pill inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[.06] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/90">
                  <span className={cn("mv-ask-led", core !== "idle" && "is-live")} aria-hidden="true" /><span role="status">{status}</span>
                </span>
              </div>
              <SheetDescription className="mt-0.5 text-[11px] leading-snug text-white/65">{t("lokal & regelbasiert, kein Sprachmodell")}</SheetDescription>
            </div>
            {msgs.some((x) => x.role !== "bot") && (
              <Button variant="ghost" size="icon" className="shrink-0 text-white/85 hover:bg-white/10" onClick={reset} aria-label={t("Zur Übersicht")} title={t("Zur Übersicht – neues Gespräch")}>
                <House aria-hidden="true" />
              </Button>
            )}
            <Button variant="ghost" size="sm" className="shrink-0 text-white/85 hover:bg-white/10" aria-expanded={memOpen} onClick={() => setMemOpen((v) => !v)} title={t("Was ich mir gemerkt habe")}>
              <Brain aria-hidden="true" /><span className="tabular-nums">{memCount}</span><span className="sr-only">{t("Was ich mir gemerkt habe")}</span>
            </Button>
          </div>
          {memOpen && (
            <div className="mv-msg-in mt-2 space-y-1.5 rounded-xl border border-white/12 bg-white/[.05] p-2.5 text-xs" aria-label={t("Was ich mir gemerkt habe")}>
              <p className="font-semibold">{t("Was ich mir gemerkt habe")}</p>
              {memCount === 0 && <p className="text-white/75">{t("Noch nichts. Sag zum Beispiel „Ich mag keine Burpees“ oder „Merk dir: ich habe meist 5 Minuten“.")}</p>}
              <div className="flex flex-wrap gap-1.5">
                {mem.dislikes.map((v) => <MemChip key={`d-${v}`} label={`${t("Nicht")}: ${v}`} onRemove={() => forget("dislikes", v)} />)}
                {mem.likes.map((v) => <MemChip key={`l-${v}`} label={`${t("Gern")}: ${v}`} onRemove={() => forget("likes", v)} />)}
                {(mem.limits ?? []).map((v) => <MemChip key={`x-${v}`} label={tagLabel(v)} onRemove={() => forget("limits", v)} />)}
                {mem.minutes ? <MemChip label={t("{n} Min als Standard", { n: mem.minutes })} onRemove={() => { const m = { ...loadMemory(), minutes: undefined }; saveMemory(m); setMem(m); }} /> : null}
                {mem.notes.map((v) => <MemChip key={`n-${v}`} label={v} onRemove={() => forget("notes", v)} />)}
              </div>
            </div>
          )}
        </SheetHeader>

        <div className="relative min-h-0 flex-1 space-y-3 overflow-y-auto p-4" role="log" aria-live="polite" aria-label={t("Unterhaltung mit Kineo")}>
          {msgs.map((m) => m.role === "user"
            ? <UserMessage key={m.id} m={m} />
            : m.role === "guide"
              ? <GuideCard key={m.id} g={guide} onPick={pickGuide} onBack={() => setGuide((g) => (g && g.step > 0 && !g.done ? { ...g, step: g.step - 1 } : g))} onCancel={() => { setGuide(null); setMsgs((l) => l.filter((x) => x.id !== m.id)); }} />
              : <BotMessage key={m.id} m={m} thumb={thumbOf} onRun={(a) => { if (a.run === "setting" || a.run === "remember") { exec(a); push({ role: "bot", text: a.label, done: a.label }); } else exec(a); }} onLook={look} onAsk={(q) => ask(q)} />)}
          {fresh && !thinking && <AssistHome studio={studio} now={now} thumb={thumbOf} onAsk={(q) => ask(q)} onRun={(a) => exec(a)} onGuide={startGuide} />}
          {thinking && <p className="mv-ask-think" aria-label={t("Kineo denkt nach")}><span className="mv-ask-think-bars" aria-hidden="true"><i /><i /><i /><i /><i /></span><span className="text-xs text-white/75">{t("denkt nach …")}</span></p>}
          {micNote && (
            <div className="mv-msg-in rounded-2xl border border-white/12 bg-white/[.05] p-3 text-sm" role="note">
              <p className="flex items-start gap-2"><Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{t("Hinweis zur Spracheingabe: Die Spracherkennung deines Browsers schickt die Aufnahme zur Auswertung an den Browser-Hersteller (z. B. Google, Microsoft oder Apple). Kineo selbst speichert und sendet nichts.")}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" onClick={acceptMicNote}><Mic aria-hidden="true" />{t("Verstanden, Mikrofon starten")}</Button>
                <Button size="sm" variant="outline" onClick={() => setMicNote(false)}>{t("Lieber tippen")}</Button>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="mv-ask-foot relative border-t border-white/10 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          {!fresh && !!lastBot?.res?.chips?.length && !thinking && !sugs.length && !(guide && !guide.done) && (
            <div className="mb-2">
              <p className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.18em] text-white/60"><ChevronRight className="size-3" aria-hidden="true" />{t("Als Nächstes")}</p>
              <div className="-mx-1 overflow-x-auto px-1 [scrollbar-width:none]"><Chips items={lastBot.res.chips} onPick={(q) => ask(q)} /></div>
            </div>
          )}
          {sugs.length > 0 && (
            <ul id="ask-suggest" role="listbox" aria-label={t("Vorschläge")} className="mv-ask-sugs mb-2 overflow-hidden rounded-2xl border border-white/12 bg-[#0d1020]/95">
              {sugs.map((s, k) => (
                <li key={s} id={`ask-sug-${k}`} role="option" aria-selected={sugIdx === k}
                  onMouseDown={(e) => { e.preventDefault(); ask(s); }}
                  className={cn("flex cursor-pointer items-center gap-2 px-3 py-2 text-sm", sugIdx === k ? "bg-primary/20 text-white" : "text-white/85 hover:bg-white/[.06]")}>
                  <Sparkles className="size-3.5 shrink-0 text-primary" aria-hidden="true" /><span className="min-w-0 flex-1 truncate">{s}</span>
                  {sugIdx === k && <CornerDownLeft className="size-3.5 shrink-0 text-white/60" aria-hidden="true" />}
                </li>
              ))}
            </ul>
          )}
          {micError && <p className="mb-2 text-xs text-[#ff9b9b]" role="alert">{micError}</p>}
          {listening && <p className="mv-ask-listen mb-2 flex items-center gap-2 text-xs text-primary" role="status"><span className="mv-ask-wave" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></span>{t("Ich höre zu …")}</p>}
          <form onSubmit={submit} className="flex items-center gap-2" {...composer.bindings}>
            <div className="mv-ask-input relative min-w-0 flex-1">
              <input ref={inputRef} value={text} onChange={(e) => { setText(e.target.value); setSugIdx(-1); }} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
                aria-label={t("Deine Frage an Kineo")} placeholder={t("Frag oder sag Kineo, was du brauchst …")} autoComplete="off" enterKeyHint="send"
                role="combobox" aria-expanded={sugs.length > 0} aria-controls="ask-suggest" aria-autocomplete="list" aria-activedescendant={sugIdx >= 0 ? `ask-sug-${sugIdx}` : undefined}
                className="h-12 w-full rounded-2xl border border-white/15 bg-white/[.06] px-4 text-[15px] text-white placeholder:text-white/50 focus-visible:outline-none" />
            </div>
            {SRC && (
              <Button type="button" size="icon-lg" variant="outline" onClick={toggleMic} aria-pressed={listening}
                className={cn("mv-ask-mic size-12 rounded-2xl border-white/15 bg-white/[.06] text-white hover:bg-white/10", listening && "is-on")}
                aria-label={listening ? t("Spracheingabe beenden") : t("Spracheingabe starten")} title={listening ? t("Spracheingabe beenden") : t("Spracheingabe starten")}>
                {listening ? <MicOff aria-hidden="true" /> : <Mic aria-hidden="true" />}
              </Button>
            )}
            <Button type="submit" size="icon-lg" className="mv-ask-send size-12 rounded-2xl" disabled={!text.trim() && sugIdx < 0} aria-label={t("Senden")} title={t("Senden")}><Send aria-hidden="true" /></Button>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function MemChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[.06] py-0.5 pl-2.5 pr-1">
      {label}
      <button type="button" onClick={onRemove} className="grid size-5 place-items-center rounded-full hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-ring" aria-label={t("Vergessen: {x}", { x: label })}><X className="size-3" aria-hidden="true" /></button>
    </span>
  );
}

function Chips({ items, onPick }: { items: string[]; onPick: (q: string) => void }) {
  return (
    <div className="flex w-max gap-2">
      {items.map((q, k) => (
        <button key={q} type="button" onClick={() => onPick(q)} style={{ animationDelay: `${k * 45}ms` }}
          className="mv-chip-in mv-ask-chip whitespace-nowrap rounded-full border border-white/15 bg-white/[.06] px-3 py-1.5 text-left text-xs font-medium text-white/90 hover:border-primary/70 focus-visible:outline-2 focus-visible:outline-ring">
          {q}
        </button>
      ))}
    </div>
  );
}

function UserMessage({ m }: { m: Msg }) {
  return (
    <div className="mv-msg-in ml-auto flex w-fit max-w-[88%] flex-col items-end gap-1">
      <p className="mv-ask-user rounded-2xl rounded-br-sm px-3.5 py-2 text-sm font-medium text-primary-foreground">{m.text}</p>
      {m.hint && <p className="flex items-center gap-1 text-[11px] text-white/60"><Lightbulb className="size-3" aria-hidden="true" />{t("Direkt sagen geht auch – genau so.")}</p>}
    </div>
  );
}

/** Text der neuesten Antwort Wort für Wort einblenden (nur Darstellung – der ganze Satz steht sofort im Dokument) */
function Reveal({ text, on }: { text: string; on: boolean }) {
  if (!on || prefersReduced()) return <>{text}</>;
  const words = text.split(/(\s+)/);
  return <>{words.map((w, k) => (/^\s+$/.test(w) ? w : <span key={k} className="mv-word" style={{ animationDelay: `${Math.min(1400, k * 22)}ms` }}>{w}</span>))}</>;
}

function BotMessage({ m, thumb, onRun, onLook, onAsk }: { m: Msg; thumb: (id: string) => string | undefined; onRun: (a: BrainAction) => void; onLook: (area: "buero" | "studio", id: string) => void; onAsk: (q: string) => void }) {
  const res = m.res;
  const danger = res?.details?.type === "safety" && res.details.level === "red";
  if (!res && m.done) return <p className="mv-msg-in flex w-fit items-center gap-1.5 rounded-full border border-primary/50 bg-primary/15 px-3 py-1 text-xs font-semibold"><Check className="size-3.5 text-primary" aria-hidden="true" />{m.done}</p>;
  const slots = res ? slotsOf(res) : [];
  const kind = res ? KIND_LABEL[res.kind] : undefined;
  return (
    <div className={cn("mv-msg-in mv-ask-card max-w-[96%] space-y-2 rounded-2xl rounded-bl-sm p-3", m.fresh && "is-fresh", danger && "is-danger")}>
      {res && (kind || res.source) && res.kind !== "greet" && (
        <p className="mv-ask-hud flex flex-wrap items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.14em]">
          {kind && <span className="mv-ask-tag is-kind">{t(kind)}</span>}
          {slots.map((x) => <span key={x} className="mv-ask-tag">{x}</span>)}
          <span className={cn("ml-auto inline-flex items-center gap-1 normal-case tracking-normal", res.source === "daten" ? "text-primary" : "text-white/60")}>
            {res.source === "daten" ? <BarChart3 className="size-3" aria-hidden="true" /> : <Info className="size-3" aria-hidden="true" />}
            {res.source === "daten" ? t("Aus deinen Daten") : t("Allgemeine Empfehlung")}
          </span>
        </p>
      )}
      <p className={cn("text-[15px] leading-snug", danger && "font-semibold")}>{danger && <ShieldAlert className="mr-1 inline size-4 text-[#ff8a8a]" aria-hidden="true" />}<Reveal text={m.text} on={!!m.fresh} /></p>
      {m.done && <p className="flex w-fit items-center gap-1.5 rounded-full border border-primary/50 bg-primary/15 px-2.5 py-0.5 text-[11px] font-semibold"><Check className="size-3 text-primary" aria-hidden="true" />{t("Erledigt")}</p>}
      {res?.answer && (() => {
        /* Was schon im Antwortsatz steht, wiederholt die Karte nicht (Titel bzw. erster Punkt). */
        const a = res.answer; const showTitle = !m.text.includes(a.title); const rest = a.bullets.filter((b) => !m.text.includes(b));
        if (!showTitle && !rest.length && !a.note) return null;
        return (
          <div className="rounded-xl border border-white/10 bg-white/[.04] p-2.5 text-xs">
            {showTitle && <p className="text-sm font-semibold">{a.title}</p>}
            {!!rest.length && <ul className={cn("space-y-1", showTitle && "mt-1.5")}>{rest.map((b) => <li key={b} className="flex gap-2"><span className="mt-1.5 size-1 shrink-0 rounded-full bg-primary" aria-hidden="true" /><span>{b}</span></li>)}</ul>}
            {a.note && <p className="mt-1.5 flex items-start gap-1.5 text-white/70"><Info className="mt-0.5 size-3 shrink-0" aria-hidden="true" />{a.note}</p>}
          </div>
        );
      })()}
      {res?.details && <DetailCard d={res.details} thumb={thumb} onLook={onLook} onAsk={onAsk} />}
      {!!res?.actions?.length && (
        <div className="flex flex-wrap gap-2 pt-1">
          {res.actions.map((a, k) => (
            <Button key={a.label} size="sm" variant={k === 0 ? "default" : "outline"} onClick={() => onRun(a)}
              className={cn("h-10 rounded-xl", k === 0 ? "mv-ask-cta" : "border-white/15 bg-white/[.05] text-white hover:bg-white/10")}>
              {k === 0 && <span className="mv-shine" aria-hidden="true" />}
              {a.run === "startPlan" || a.run === "startLast" || a.run === "quickStart" ? <Play aria-hidden="true" /> : a.run === "openBuilder" || a.run === "setting" ? <SlidersHorizontal aria-hidden="true" /> : a.run === "openPanel" && (a.payload as { panel?: string })?.panel === "befinden" ? <Radar aria-hidden="true" /> : <Eye aria-hidden="true" />}{a.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Ablauf als bebilderte Zeitleiste: Bild, Name, Dauer-Balken */
function PlanCard({ d, thumb, compact }: { d: PlanDetails; thumb: (id: string) => string | undefined; compact?: boolean }) {
  const max = Math.max(1, ...d.items.map((it) => it.secs || 0));
  const items = compact ? d.items.slice(0, 4) : d.items;
  return (
    <div className="mv-ask-plan rounded-2xl border border-white/10 bg-white/[.04] p-3">
      <div className="flex items-baseline justify-between gap-2">
        <p className="min-w-0 truncate text-sm font-semibold">{d.title}</p>
        <span className="shrink-0 rounded-full bg-primary/20 px-2 py-0.5 text-xs font-semibold tabular-nums text-primary">{fmt(d.totalSecs)}</span>
      </div>
      <ol className="mt-2.5 space-y-1.5">
        {items.map((it, k) => {
          const src = thumb(it.id);
          return (
            <li key={`${it.id}-${k}`} className="mv-ask-step flex items-center gap-2.5" style={{ animationDelay: `${k * 55}ms` }}>
              <span className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-white/[.07] text-[11px] font-bold text-white/70">
                {src ? <img src={src} alt="" loading="lazy" decoding="async" className="size-full object-cover" /> : k + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-medium">{it.name}</span>
                {it.secs > 0 && <span className="mt-1 block h-1 overflow-hidden rounded-full bg-white/10"><span className="mv-ask-bar block h-full rounded-full bg-gradient-to-r from-primary to-[var(--mv-accent2)]" style={{ width: `${Math.max(10, (it.secs / max) * 100)}%`, animationDelay: `${k * 55 + 120}ms` }} /></span>}
              </span>
              <span className="shrink-0 text-[11px] tabular-nums text-white/70">{it.detail}</span>
            </li>
          );
        })}
      </ol>
      {compact && d.items.length > items.length && <p className="mt-1.5 text-[11px] text-white/60">{t("+ {n} weitere", { n: d.items.length - items.length })}</p>}
      {!compact && d.notes.length > 0 && <ul className="mt-2 space-y-0.5 text-[11px] text-white/70">{d.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
    </div>
  );
}

function DetailCard({ d, thumb, onLook, onAsk }: { d: Details; thumb: (id: string) => string | undefined; onLook: (area: "buero" | "studio", id: string) => void; onAsk: (q: string) => void }) {
  if (d.type === "plan") return <PlanCard d={d} thumb={thumb} />;
  if (d.type === "alternatives") {
    return (
      <ul className="space-y-1.5">
        {d.items.map((a) => {
          const src = thumb(a.id);
          return (
            <li key={a.id} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] p-2">
              {src && <img src={src} alt="" loading="lazy" decoding="async" className="size-10 shrink-0 rounded-lg object-cover" />}
              <span className="min-w-0 flex-1"><span className="block text-sm font-medium">{a.name}</span>{a.why && <span className="block text-[11px] text-white/70">{a.why}</span>}</span>
              <Button size="sm" variant="outline" className="border-white/15 bg-white/[.05] text-white hover:bg-white/10" onClick={() => onLook(a.area, a.id)}><Eye aria-hidden="true" />{t("Ansehen")}</Button>
            </li>
          );
        })}
      </ul>
    );
  }
  if (d.type === "exercise") {
    const src = thumb(d.id);
    return (
      <div className="space-y-2 rounded-xl border border-white/10 bg-white/[.04] p-2.5 text-xs">
        <p className="flex items-center gap-2 text-sm font-semibold">{src && <img src={src} alt="" loading="lazy" decoding="async" className="size-10 rounded-lg object-cover" />}{d.name}</p>
        <ol className="list-decimal space-y-0.5 pl-4">{d.steps.map((s) => <li key={s}>{s}</li>)}</ol>
        {d.breath && <p><span className="font-semibold">{t("Atmung")}: </span>{d.breath}</p>}
        {!!d.errors?.length && <p><span className="font-semibold">{t("Typische Fehler")}: </span>{d.errors.join(" · ")}</p>}
        {d.fix && <p><span className="font-semibold">{t("So geht's richtig")}: </span>{d.fix}</p>}
        {d.why.map((w) => <p key={w} className="text-white/80">{w}</p>)}
        {d.safety.map((s) => <p key={s} className="flex items-start gap-1.5 text-amber-300"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />{s}</p>)}
      </div>
    );
  }
  if (d.type === "stats") {
    return (
      <div className="space-y-2 rounded-xl border border-white/10 bg-white/[.04] p-2.5 text-xs">
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1">
          {d.rows.map((r) => <div key={r.label} className="contents"><dt className="text-white/70">{r.label}</dt><dd className="text-right font-semibold tabular-nums">{r.value}</dd></div>)}
        </dl>
        {d.most.length > 0 && <p><span className="font-semibold">{t("Am meisten")}: </span>{d.most.join(", ")}</p>}
        {d.least.length > 0 && <p><span className="font-semibold">{t("Zu kurz")}: </span>{d.least.join(", ")}</p>}
        {d.recent.length > 0 && (
          <div>
            <p className="font-semibold">{t("Zuletzt")}</p>
            <ul className="space-y-0.5">{d.recent.map((r, k) => <li key={k} className="flex justify-between gap-2"><span className="min-w-0 truncate">{r.when} · {r.title}</span><span className="tabular-nums text-white/70">{r.minutes} {t("Min")}</span></li>)}</ul>
          </div>
        )}
      </div>
    );
  }
  if (d.type === "help") {
    return (
      <div className="space-y-2 text-xs">
        <ul className="space-y-1">{d.capabilities.map((c) => <li key={c} className="flex gap-2"><span className="mt-1.5 size-1 shrink-0 rounded-full bg-primary" aria-hidden="true" /><span>{c}</span></li>)}</ul>
        <div className="flex flex-wrap gap-1.5">
          {d.examples.map((q) => <button key={q} type="button" onClick={() => onAsk(q)} className="mv-ask-chip rounded-full border border-white/15 px-2.5 py-1 hover:border-primary/70 focus-visible:outline-2 focus-visible:outline-ring">{q}</button>)}
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <ul className={cn("space-y-0.5 text-xs", d.level === "red" ? "text-[#ff9b9b]" : "text-white/80")}>{d.points.map((p) => <li key={p}>{p}</li>)}</ul>
      {d.plan && <PlanCard d={d.plan} thumb={thumb} />}
    </div>
  );
}

/** Geführter Weg: Schritt-Anzeige, Frage, große Antwort-Kacheln; am Ende eine Zusammenfassung */
function GuideCard({ g, onPick, onBack, onCancel }: { g: Guide | null; onPick: (id: string) => void; onBack: () => void; onCancel: () => void }) {
  const qRef = useRef<HTMLParagraphElement>(null);
  const step = g?.step ?? 0;
  useEffect(() => { if (g && !g.done) qRef.current?.focus({ preventScroll: true }); }, [step, g]);
  if (!g) return null;
  const steps = G_STEPS(g.area);
  if (g.done) {
    const parts = [g.minutes ? t("{n} Min", { n: g.minutes }) : "", t(steps[1].opts.find((o) => o.id === g.need)?.label ?? ""), t(steps[2].opts.find((o) => o.id === g.place)?.label ?? "")].filter(Boolean);
    return (
      <div className="mv-msg-in mv-ask-card flex flex-wrap items-center gap-1.5 rounded-2xl p-2.5 text-xs">
        <Compass className="size-4 text-primary" aria-hidden="true" /><span className="font-semibold">{t("Geführt")}:</span>
        {parts.map((x) => <span key={x} className="mv-ask-tag">{x}</span>)}
      </div>
    );
  }
  const cur = steps[step];
  return (
    <section className="mv-msg-in mv-ask-card mv-guide is-fresh space-y-3 rounded-2xl p-3.5" aria-label={t("Geführt zur passenden Pause")}>
      <div className="flex items-center gap-2">
        <Compass className="size-4 text-primary" aria-hidden="true" />
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/70">{t("Geführt · Schritt {a} von {b}", { a: step + 1, b: steps.length })}</p>
        <span className="ml-auto flex gap-1" aria-hidden="true">{steps.map((_, k) => <span key={k} className={cn("h-1.5 w-6 rounded-full", k < step ? "bg-primary" : k === step ? "bg-primary/60" : "bg-white/15")} />)}</span>
      </div>
      <p ref={qRef} tabIndex={-1} className="text-lg font-semibold tracking-tight outline-none">{t(cur.q)}</p>
      <div key={step} className={cn("grid gap-2", cur.opts.length > 4 ? "grid-cols-2 sm:grid-cols-3" : cur.opts.length === 2 ? "grid-cols-2" : cur.opts.length === 3 ? "grid-cols-3" : "grid-cols-4")}>
        {cur.opts.map((o, k) => (
          <button key={o.id} type="button" onClick={() => onPick(o.id)} style={{ animationDelay: `${k * 50}ms` }}
            className="mv-chip-in mv-guide-opt mv-press flex min-h-[4.25rem] flex-col items-start justify-center gap-1 rounded-2xl border border-white/12 bg-white/[.05] p-2.5 text-left focus-visible:outline-2 focus-visible:outline-ring">
            <o.icon className="size-4 text-primary" aria-hidden="true" />
            <span className={cn("font-semibold leading-tight", /^\d+$/.test(o.label) ? "text-xl tabular-nums" : "text-sm")}>{/^\d+$/.test(o.label) ? o.label : t(o.label)}</span>
            {o.sub && <span className="text-[11px] leading-tight text-white/65">{t(o.sub)}</span>}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <button type="button" onClick={onBack} disabled={step === 0} className="mv-hit flex min-h-9 items-center gap-1 text-xs font-medium text-white/75 hover:text-white disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-ring"><ArrowLeft className="size-3.5" aria-hidden="true" />{t("Zurück")}</button>
        <button type="button" onClick={onCancel} className="mv-hit flex min-h-9 items-center gap-1 text-xs font-medium text-white/75 hover:text-white focus-visible:outline-2 focus-visible:outline-ring"><X className="size-3.5" aria-hidden="true" />{t("Abbrechen")}</button>
      </div>
    </section>
  );
}

/** Startseite: Kern, Begrüßung, „Jetzt sinnvoll“, geführter Weg und vier Kompetenz-Gruppen – jede Zeile ist ein Satz, den Kineo sicher versteht. */
function AssistHome({ studio, now, thumb, onAsk, onRun, onGuide }: { studio: boolean; now: BrainReply | null; thumb: (id: string) => string | undefined; onAsk: (q: string) => void; onRun: (a: BrainAction) => void; onGuide: () => void }) {
  const groups: { title: string; icon: LucideIcon; qs: string[] }[] = studio ? [
    { title: "Trainieren", icon: Dumbbell, qs: ["Plane ein Studio-Workout", "Plane 45 Minuten Kraft", "Ich bin müde"] },
    { title: "Verstehen", icon: Lightbulb, qs: ["Erkläre Kreuzheben", "Was ist ein Deload?", "Starte das Quiz"] },
    { title: "Fortschritt", icon: BarChart3, qs: ["Was fehlt mir?", "Meine Bestleistungen", "Wie war meine Woche?"] },
    { title: "Einstellen", icon: SlidersHorizontal, qs: ["Stimme aus", "Wechsel ins Büro", "Was kannst du?"] },
  ] : [
    { title: "Bewegen", icon: Play, qs: ["Starte 3 Minuten", "Plane 5 Minuten Nacken", "Augenpause 2 Minuten"] },
    { title: "Verstehen", icon: Lightbulb, qs: ["Was hilft gegen langes Sitzen?", "Starte das Quiz", "Erzähl mir was Spannendes"] },
    { title: "Fortschritt", icon: BarChart3, qs: ["Wie war meine Woche?", "Befinden eintragen", "Wirkt mein Programm?"] },
    { title: "Einstellen", icon: SlidersHorizontal, qs: ["Stimme aus", "Wochenziel 8", "Was kannst du?"] },
  ];
  const plan = now?.details?.type === "plan" ? now.details : undefined;
  const lead = now ? now.text.split(/(?<=[.!?])\s/)[0] : "";
  const act = now?.actions?.[0];
  return (
    <div className="mv-assist-home space-y-4 pt-1">
      {now && act && (
        <section className="mv-ask-card mv-ask-now is-fresh rounded-2xl p-3.5" aria-label={t("Jetzt sinnvoll")} data-tour="ask-now">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-primary"><Sparkles className="size-3.5" aria-hidden="true" />{t("Jetzt sinnvoll")}</p>
          <p className="mt-1.5 text-[15px] font-medium leading-snug">{lead}</p>
          {plan && (
            <div className="mt-2.5 flex items-center gap-2">
              <span className="flex shrink-0 -space-x-2" aria-hidden="true">{plan.items.slice(0, 5).map((it, k) => { const src = thumb(it.id); return src ? <img key={`${it.id}-${k}`} src={src} alt="" className="size-8 rounded-full border-2 border-[#0b0e1a] object-cover" /> : null; })}</span>
              <span className="min-w-0 truncate text-xs text-white/75">{plan.title} · {fmt(plan.totalSecs)}</span>
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button className="mv-ask-cta h-11 rounded-xl" onClick={() => onRun(act)}><span className="mv-shine" aria-hidden="true" /><Play aria-hidden="true" />{act.label}</Button>
            <Button variant="outline" className="h-11 rounded-xl border-white/15 bg-white/[.05] text-white hover:bg-white/10" onClick={() => onAsk(t("Was soll ich jetzt machen?"))}><SlidersHorizontal aria-hidden="true" />{t("Anpassen")}</Button>
          </div>
        </section>
      )}
      <button type="button" onClick={onGuide} data-tour="ask-guide"
        className="mv-ask-guide mv-press group flex w-full items-center gap-3 rounded-2xl p-3.5 text-left focus-visible:outline-2 focus-visible:outline-ring">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/10" aria-hidden="true"><Compass className="size-5" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold">{studio ? t("Führ mich zum passenden Workout") : t("Führ mich zur passenden Pause")}</span>
          <span className="block text-xs opacity-85">{t("Drei kurze Fragen – ich stelle alles zusammen.")}</span>
        </span>
        <ChevronRight className="size-5 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </button>
      <div className="grid grid-cols-2 gap-2">
        {groups.map((g, k) => (
          <section key={g.title} className="mv-chip-in mv-ask-group rounded-2xl border border-white/10 bg-white/[.04] p-2.5" style={{ animationDelay: `${k * 60}ms` }} aria-label={t(g.title)}>
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold"><g.icon className="size-3.5 text-primary" aria-hidden="true" />{t(g.title)}</p>
            <ul className="space-y-1">
              {g.qs.map((q) => (
                <li key={q}><button type="button" onClick={() => onAsk(t(q))} className="mv-ask-q flex w-full items-center gap-1 rounded-lg px-1.5 py-1 text-left text-[12px] leading-tight text-white/85 hover:bg-white/[.07] hover:text-white focus-visible:outline-2 focus-visible:outline-ring">
                  <ChevronRight className="size-3 shrink-0 text-white/40" aria-hidden="true" /><span className="min-w-0">{t(q)}</span>
                </button></li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="flex items-start gap-2 rounded-xl border border-dashed border-white/12 px-3 py-2 text-[11px] leading-snug text-white/70">
        <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
        {studio ? t("Profi-Tipp: Mehrere Wünsche in einem Satz – „45 Minuten Kraft ohne Langhantel, Knie schonen“.") : t("Profi-Tipp: Mehrere Wünsche in einem Satz – „5 Minuten Rücken ohne Boden, dann Stimme aus“.")}
      </p>
    </div>
  );
}
