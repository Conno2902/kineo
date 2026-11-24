// „Frag Kineo“ – Gesprächs-Panel für den lokalen, regelbasierten Assistenten (kein Sprachmodell): Begrüßung, Folgefragen, Vorschläge zum Antippen,
// Befehle direkt ausführen, Gedächtnis mit Vergessen-Knopf, optional Spracheingabe des Browsers.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AlertTriangle, BarChart3, Brain, CalendarClock, Check, Dumbbell, Eye, HelpCircle, Info, Mic, MicOff, Play, Send, ShieldAlert, SlidersHorizontal, Sparkles, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { fmt } from "@/data/movelet";
import { speak } from "@/lib/coach";
import { answerExplain, type Details, type PlanDetails } from "@/lib/assistant";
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
}

interface Msg { id: number; role: "user" | "bot"; text: string; res?: BrainReply; done?: string }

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
const LEAVES = new Set(["startPlan", "startLast", "quickStart", "navigate", "mode", "openExercise", "openBuilder"]);

export function AssistantPanel({ open, onOpenChange, onAction, speakAnswer, name }: AssistantPanelProps) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [micNote, setMicNote] = useState(false);
  const [micError, setMicError] = useState("");
  const [memOpen, setMemOpen] = useState(false);
  const [mem, setMem] = useState<BrainMemory>(() => loadMemory());
  const brain = useRef<BrainState>(BRAIN_START);
  const recRef = useRef<SR | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(1);
  const SRC = getSR();
  const extra = (): BrainExtra => ({ name, hour: new Date().getHours(), prefs: loadMemory() });

  useEffect(() => { endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [msgs, micNote, thinking]);
  useEffect(() => {
    if (!open) { recRef.current?.abort(); recRef.current = null; setListening(false); setMicNote(false); return; }
    /* Persönliche Begrüßung beim ersten Öffnen: Tageszeit, Wochenstand, letzte Aktivität */
    setMsgs((list) => { if (list.length) return list; const g = greeting(undefined, { name, hour: new Date().getHours(), prefs: loadMemory() }); return [{ id: nextId.current++, role: "bot", text: g.text, res: g }]; });
    setMem(loadMemory());
  }, [open, name]);
  useEffect(() => () => recRef.current?.abort(), []);

  const push = (m: Omit<Msg, "id">) => setMsgs((list) => [...list, { ...m, id: nextId.current++ }]);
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
      push({ role: "bot", text: part.text, res: part, done: part.auto && !LEAVES.has(part.auto.run) ? part.auto.label : undefined });
      if (part.auto && !left) left = exec(part.auto);
    }
    if ((speakAnswer ?? viaVoice) && !left) speak(parts.map((x) => x.text).join(" "), { mode: "interrupt", prio: 1 });
  };
  const ask = (q: string, viaVoice = false) => {
    const s = q.trim();
    if (!s) return;
    push({ role: "user", text: s });
    setText("");
    setThinking(true);
    /* kurze Denkpause – nur Darstellung, die Antwort entsteht sofort und lokal */
    window.setTimeout(() => {
      const { reply: res, state } = think(s, brain.current, undefined, extra());
      brain.current = state;
      setThinking(false);
      reply(res, viaVoice);
    }, 160);
  };
  const submit = (e: FormEvent) => { e.preventDefault(); ask(text); };
  const look = (area: "buero" | "studio", id: string) => {
    const res = answerExplain(area, id);
    if (res) { push({ role: "user", text: t("Zeig mir {name}", { name: res.parsed.query ?? "" }) }); push({ role: "bot", text: res.text, res: { ...res, chips: [t("Alternative?"), t("Warum?")], confidence: 1 } as BrainReply }); }
  };
  const forget = (kind: "likes" | "dislikes" | "notes" | "limits", v: string) => {
    const m = loadMemory();
    const next: BrainMemory = { ...m, [kind]: ((m[kind] ?? []) as string[]).filter((x) => x !== v) };
    saveMemory(next); setMem(next);
    if (kind === "dislikes") onAction?.({ run: "remember", payload: { forget: true, dislike: v } });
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
  /* Startseite des Assistenten, solange noch nichts gefragt wurde: große Kacheln statt leerer Fläche */
  const fresh = !msgs.some((x) => x.role === "user") && !micNote;
  const memCount = mem.likes.length + mem.dislikes.length + mem.notes.length + (mem.limits?.length ?? 0) + (mem.minutes ? 1 : 0);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-md" onOpenAutoFocus={(e) => { e.preventDefault(); inputRef.current?.focus(); }}>
        <SheetHeader className="mv-assist-head border-b border-line pr-12">
          <div className="flex items-center gap-3">
            <span className={cn("mv-orb", (thinking || listening) && "mv-orb-live")} aria-hidden="true"><span /></span>
            <div className="min-w-0 flex-1">
              <SheetTitle className="text-lg">{t("Frag Kineo")}</SheetTitle>
              <SheetDescription className="text-xs">{t("Regelbasiert · läuft lokal auf diesem Gerät · kein KI-Sprachmodell")}</SheetDescription>
            </div>
            <Button variant="ghost" size="sm" className="shrink-0" aria-expanded={memOpen} onClick={() => setMemOpen((v) => !v)} title={t("Was ich mir gemerkt habe")}>
              <Brain aria-hidden="true" /><span className="tabular-nums">{memCount}</span><span className="sr-only">{t("Was ich mir gemerkt habe")}</span>
            </Button>
          </div>
          {memOpen && (
            <div className="mt-2 space-y-1.5 rounded-xl border border-line bg-sunken/60 p-2.5 text-xs" aria-label={t("Was ich mir gemerkt habe")}>
              <p className="font-semibold">{t("Was ich mir gemerkt habe")}</p>
              {memCount === 0 && <p className="text-foreground/70">{t("Noch nichts. Sag zum Beispiel „Ich mag keine Burpees“ oder „Merk dir: ich habe meist 5 Minuten“.")}</p>}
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

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4" role="log" aria-live="polite" aria-label={t("Unterhaltung mit Kineo")}>
          {msgs.map((m) => m.role === "user"
            ? <p key={m.id} className="mv-msg-in ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-sm text-primary-foreground">{m.text}</p>
            : <BotMessage key={m.id} m={m} onRun={(a) => { if (a.run === "setting" || a.run === "remember") { exec(a); push({ role: "bot", text: a.label, done: a.label }); } else exec(a); }} onLook={look} onAsk={(q) => ask(q)} />)}
          {fresh && !thinking && <AssistHome onAsk={(q) => ask(q)} />}
          {thinking && <p className="mv-typing" aria-label={t("Kineo denkt nach")}><span /><span /><span /></p>}
          {micNote && (
            <div className="rounded-2xl border border-line bg-glass p-3 text-sm" role="note">
              <p className="flex items-start gap-2"><Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{t("Hinweis zur Spracheingabe: Die Spracherkennung deines Browsers schickt die Aufnahme zur Auswertung an den Browser-Hersteller (z. B. Google, Microsoft oder Apple). Kineo selbst speichert und sendet nichts.")}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" onClick={acceptMicNote}><Mic aria-hidden="true" />{t("Verstanden, Mikrofon starten")}</Button>
                <Button size="sm" variant="outline" onClick={() => setMicNote(false)}>{t("Lieber tippen")}</Button>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="border-t border-line p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          {!fresh && !!lastBot?.res?.chips?.length && !thinking && (
            <div className="-mx-1 mb-2 overflow-x-auto px-1 [scrollbar-width:none]"><Chips items={lastBot.res.chips} onPick={(q) => ask(q)} /></div>
          )}
          {micError && <p className="mb-2 text-xs text-destructive" role="alert">{micError}</p>}
          {listening && <p className="mb-2 text-xs text-primary" role="status">{t("Ich höre zu …")}</p>}
          <form onSubmit={submit} className="flex items-center gap-2">
            <Input ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} aria-label={t("Deine Frage an Kineo")} placeholder={t("Frag oder sag Kineo, was du brauchst …")} className="h-11 flex-1" autoComplete="off" enterKeyHint="send" />
            {SRC && (
              <Button type="button" size="icon-lg" variant={listening ? "default" : "outline"} onClick={toggleMic} aria-pressed={listening}
                aria-label={listening ? t("Spracheingabe beenden") : t("Spracheingabe starten")} title={listening ? t("Spracheingabe beenden") : t("Spracheingabe starten")}>
                {listening ? <MicOff aria-hidden="true" /> : <Mic aria-hidden="true" />}
              </Button>
            )}
            <Button type="submit" size="icon-lg" disabled={!text.trim()} aria-label={t("Senden")} title={t("Senden")}><Send aria-hidden="true" /></Button>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function MemChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-line bg-background/60 py-0.5 pl-2.5 pr-1">
      {label}
      <button type="button" onClick={onRemove} className="grid size-5 place-items-center rounded-full hover:bg-foreground/10 focus-visible:outline-2 focus-visible:outline-ring" aria-label={t("Vergessen: {x}", { x: label })}><X className="size-3" aria-hidden="true" /></button>
    </span>
  );
}

function Chips({ items, onPick }: { items: string[]; onPick: (q: string) => void }) {
  return (
    <div className="flex w-max gap-2">
      {items.map((q) => (
        <button key={q} type="button" onClick={() => onPick(q)}
          className="mv-chip-in whitespace-nowrap rounded-full border border-line bg-glass px-3 py-1.5 text-left text-xs font-medium text-foreground/90 hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-ring">
          {q}
        </button>
      ))}
    </div>
  );
}

function BotMessage({ m, onRun, onLook, onAsk }: { m: Msg; onRun: (a: BrainAction) => void; onLook: (area: "buero" | "studio", id: string) => void; onAsk: (q: string) => void }) {
  const res = m.res;
  const danger = res?.details?.type === "safety" && res.details.level === "red";
  if (!res && m.done) return <p className="mv-msg-in flex w-fit items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-semibold"><Check className="size-3.5 text-primary" aria-hidden="true" />{m.done}</p>;
  return (
    <div className={cn("mv-msg-in max-w-[95%] space-y-2 rounded-2xl rounded-bl-sm border bg-glass p-3", danger ? "border-destructive/70" : "border-line")}>
      {res && (res.source === "daten" || !!res.answer || !!res.details) && (
        <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
          res.source === "daten" ? "border-primary/50 text-primary" : "border-line text-foreground/70")}>
          {res.source === "daten" ? <BarChart3 className="size-3" aria-hidden="true" /> : <Info className="size-3" aria-hidden="true" />}
          {res.source === "daten" ? t("Aus deinen Daten") : t("Allgemeine Empfehlung")}
        </span>
      )}
      <p className={cn("text-sm", danger && "font-semibold")}>{danger && <ShieldAlert className="mr-1 inline size-4 text-destructive" aria-hidden="true" />}{m.text}</p>
      {m.done && <p className="flex w-fit items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold"><Check className="size-3 text-primary" aria-hidden="true" />{t("Erledigt")}</p>}
      {res?.answer && (() => {
        /* Was schon im Antwortsatz steht, wiederholt die Karte nicht (Titel bzw. erster Punkt). */
        const a = res.answer; const showTitle = !m.text.includes(a.title); const rest = a.bullets.filter((b) => !m.text.includes(b));
        if (!showTitle && !rest.length && !a.note) return null;
        return (
          <div className="rounded-xl border border-line bg-background/40 p-2.5 text-xs">
            {showTitle && <p className="text-sm font-semibold">{a.title}</p>}
            {!!rest.length && <ul className={cn("list-disc space-y-0.5 pl-4", showTitle && "mt-1")}>{rest.map((b) => <li key={b}>{b}</li>)}</ul>}
            {a.note && <p className="mt-1.5 flex items-start gap-1.5 text-foreground/75"><Info className="mt-0.5 size-3 shrink-0" aria-hidden="true" />{a.note}</p>}
          </div>
        );
      })()}
      {res?.details && <DetailCard d={res.details} onLook={onLook} onAsk={onAsk} />}
      {!!res?.actions?.length && (
        <div className="flex flex-wrap gap-2 pt-1">
          {res.actions.map((a, k) => (
            <Button key={a.label} size="sm" variant={k === 0 ? "default" : "outline"} onClick={() => onRun(a)}>
              {a.run === "startPlan" || a.run === "startLast" || a.run === "quickStart" ? <Play aria-hidden="true" /> : a.run === "openBuilder" || a.run === "setting" ? <SlidersHorizontal aria-hidden="true" /> : <Eye aria-hidden="true" />}{a.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}

function PlanCard({ d }: { d: PlanDetails }) {
  return (
    <div className="rounded-xl border border-line bg-background/40 p-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <p className="min-w-0 truncate text-sm font-semibold">{d.title}</p>
        <span className="shrink-0 text-xs font-medium tabular-nums text-primary">{t("Gesamt {t}", { t: fmt(d.totalSecs) })}</span>
      </div>
      <ol className="mt-2 space-y-1">
        {d.items.map((it, k) => (
          <li key={`${it.id}-${k}`} className="flex items-baseline gap-2 text-xs">
            <span className="w-5 shrink-0 text-right tabular-nums text-foreground/60">{k + 1}.</span>
            <span className="min-w-0 flex-1">{it.name}</span>
            <span className="shrink-0 tabular-nums text-foreground/70">{it.detail}</span>
          </li>
        ))}
      </ol>
      {d.notes.length > 0 && <ul className="mt-2 space-y-0.5 text-[11px] text-foreground/70">{d.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
    </div>
  );
}

function DetailCard({ d, onLook, onAsk }: { d: Details; onLook: (area: "buero" | "studio", id: string) => void; onAsk: (q: string) => void }) {
  if (d.type === "plan") return <PlanCard d={d} />;
  if (d.type === "alternatives") {
    return (
      <ul className="space-y-1.5">
        {d.items.map((a) => (
          <li key={a.id} className="flex items-center gap-2 rounded-xl border border-line bg-background/40 p-2">
            <span className="min-w-0 flex-1"><span className="block text-sm font-medium">{a.name}</span>{a.why && <span className="block text-[11px] text-foreground/70">{a.why}</span>}</span>
            <Button size="sm" variant="outline" onClick={() => onLook(a.area, a.id)}><Eye aria-hidden="true" />{t("Ansehen")}</Button>
          </li>
        ))}
      </ul>
    );
  }
  if (d.type === "exercise") {
    return (
      <div className="space-y-2 rounded-xl border border-line bg-background/40 p-2.5 text-xs">
        <p className="text-sm font-semibold">{d.name}</p>
        <ol className="list-decimal space-y-0.5 pl-4">{d.steps.map((s) => <li key={s}>{s}</li>)}</ol>
        {d.breath && <p><span className="font-semibold">{t("Atmung")}: </span>{d.breath}</p>}
        {!!d.errors?.length && <p><span className="font-semibold">{t("Typische Fehler")}: </span>{d.errors.join(" · ")}</p>}
        {d.fix && <p><span className="font-semibold">{t("So geht's richtig")}: </span>{d.fix}</p>}
        {d.why.map((w) => <p key={w} className="text-foreground/80">{w}</p>)}
        {d.safety.map((s) => <p key={s} className="flex items-start gap-1.5 text-amber-600 dark:text-amber-400"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />{s}</p>)}
      </div>
    );
  }
  if (d.type === "stats") {
    return (
      <div className="space-y-2 rounded-xl border border-line bg-background/40 p-2.5 text-xs">
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1">
          {d.rows.map((r) => <div key={r.label} className="contents"><dt className="text-foreground/70">{r.label}</dt><dd className="text-right font-semibold tabular-nums">{r.value}</dd></div>)}
        </dl>
        {d.most.length > 0 && <p><span className="font-semibold">{t("Am meisten")}: </span>{d.most.join(", ")}</p>}
        {d.least.length > 0 && <p><span className="font-semibold">{t("Zu kurz")}: </span>{d.least.join(", ")}</p>}
        {d.recent.length > 0 && (
          <div>
            <p className="font-semibold">{t("Zuletzt")}</p>
            <ul className="space-y-0.5">{d.recent.map((r, k) => <li key={k} className="flex justify-between gap-2"><span className="min-w-0 truncate">{r.when} · {r.title}</span><span className="tabular-nums text-foreground/70">{r.minutes} {t("Min")}</span></li>)}</ul>
          </div>
        )}
      </div>
    );
  }
  if (d.type === "help") {
    return (
      <div className="space-y-2 text-xs">
        <ul className="list-disc space-y-0.5 pl-4">{d.capabilities.map((c) => <li key={c}>{c}</li>)}</ul>
        <div className="flex flex-wrap gap-1.5">
          {d.examples.map((q) => <button key={q} type="button" onClick={() => onAsk(q)} className="rounded-full border border-line px-2.5 py-1 hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-ring">{q}</button>)}
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <ul className={cn("space-y-0.5 text-xs", d.level === "red" ? "text-destructive" : "text-foreground/80")}>{d.points.map((p) => <li key={p}>{p}</li>)}</ul>
      {d.plan && <PlanCard d={d.plan} />}
    </div>
  );
}

/** Startseite: lebendiger Orb und sechs Kacheln mit den häufigsten Anliegen – jede ist ein Satz, den Kineo sicher versteht. */
function AssistHome({ onAsk }: { onAsk: (q: string) => void }) {
  const tiles: { q: string; title: string; sub: string; icon: LucideIcon }[] = [
    { q: t("Was soll ich jetzt machen?"), title: t("Was jetzt?"), sub: t("Vorschlag passend zu deinem Tag"), icon: Sparkles },
    { q: t("Starte 3 Minuten"), title: t("Sofort bewegen"), sub: t("3 Minuten, direkt los"), icon: Play },
    { q: t("Plane 5 Minuten Nacken"), title: t("Pause planen"), sub: t("Dauer und Körperbereich nennen"), icon: CalendarClock },
    { q: t("Wie war meine Woche?"), title: t("Meine Woche"), sub: t("Zahlen und ein Tipp"), icon: BarChart3 },
    { q: t("Plane ein Studio-Workout"), title: t("Studio-Workout"), sub: t("Passend zu Ziel und Erholung"), icon: Dumbbell },
    { q: t("Was kannst du?"), title: t("Was kannst du?"), sub: t("Alles im Überblick"), icon: HelpCircle },
  ];
  return (
    <div className="mv-assist-home pt-2">
      <div className="flex flex-col items-center gap-2 py-2 text-center">
        <span className="mv-orb mv-orb-hero" aria-hidden="true"><span /></span>
        <p className="text-sm font-semibold">{t("Wobei kann ich helfen?")}</p>
        <p className="text-xs text-foreground/80">{t("Antippen – oder frei fragen, auch per Sprache.")}</p>
      </div>
      <ul className="mt-2 grid grid-cols-2 gap-2">
        {tiles.map(({ q, title, sub, icon: Icon }, k) => (
          <li key={q} className="mv-chip-in" style={{ animationDelay: `${k * 50}ms` }}>
            <button type="button" onClick={() => onAsk(q)}
              className="mv-press flex h-full min-h-[4.75rem] w-full flex-col items-start gap-1 rounded-2xl border border-line bg-glass p-3 text-left hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-ring">
              <Icon className="size-4 text-primary" aria-hidden="true" />
              <span className="text-sm font-semibold leading-tight">{title}</span>
              <span className="text-[11px] leading-snug text-foreground/80">{sub}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
