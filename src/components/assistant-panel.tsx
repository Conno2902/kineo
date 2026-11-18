// „Frag Kineo“ – Chat-Panel für den lokalen Assistenten (Texteingabe, Beispiele, optional Spracheingabe des Browsers).
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AlertTriangle, BarChart3, Eye, Info, Mic, MicOff, Play, Send, ShieldAlert, SlidersHorizontal, Sparkles } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { fmt } from "@/data/movelet";
import { speak } from "@/lib/coach";
import { answer, answerExplain, examples, type AssistantAction, type AssistantResult, type Details, type PlanDetails } from "@/lib/assistant";
import { getLang, t } from "@/i18n";

export interface AssistantPanelProps {
  open: boolean;
  onOpenChange(v: boolean): void;
  onAction?(a: { run: string; payload: unknown }): void;
  /** Antworten vorlesen; ohne Angabe nur nach Spracheingabe */
  speakAnswer?: boolean;
}

interface Msg { id: number; role: "user" | "bot"; text: string; res?: AssistantResult }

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

export function AssistantPanel({ open, onOpenChange, onAction, speakAnswer }: AssistantPanelProps) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [micNote, setMicNote] = useState(false);
  const [micError, setMicError] = useState("");
  const recRef = useRef<SR | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(1);
  const SRC = getSR();

  useEffect(() => { endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [msgs, micNote]);
  useEffect(() => { if (!open) { recRef.current?.abort(); recRef.current = null; setListening(false); setMicNote(false); } }, [open]);
  useEffect(() => () => recRef.current?.abort(), []);

  const push = (m: Omit<Msg, "id">) => setMsgs((list) => [...list, { ...m, id: nextId.current++ }]);
  const reply = (res: AssistantResult, viaVoice: boolean) => {
    push({ role: "bot", text: res.text, res });
    if (speakAnswer ?? viaVoice) speak(res.text, { mode: "interrupt", prio: 1 });
  };
  const ask = (q: string, viaVoice = false) => {
    const s = q.trim();
    if (!s) return;
    push({ role: "user", text: s });
    setText("");
    reply(answer(s), viaVoice);
  };
  const submit = (e: FormEvent) => { e.preventDefault(); ask(text); };

  const run = (a: AssistantAction) => {
    onAction?.({ run: a.run, payload: a.payload });
    onOpenChange(false);
  };
  const look = (area: "buero" | "studio", id: string) => {
    const res = answerExplain(area, id);
    if (res) { push({ role: "user", text: t("Zeig mir {name}", { name: res.parsed.query ?? "" }) }); reply(res, false); }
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

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-md" onOpenAutoFocus={(e) => { e.preventDefault(); inputRef.current?.focus(); }}>
        <SheetHeader className="border-b border-line pr-12">
          <SheetTitle className="flex items-center gap-2 text-lg"><Sparkles className="size-5 text-primary" aria-hidden="true" />{t("Frag Kineo")}</SheetTitle>
          <SheetDescription>{t("Lokaler Assistent: Pläne, Alternativen, Erklärungen und dein Wochenrückblick. Deine Fragen und Daten bleiben auf diesem Gerät.")}</SheetDescription>
        </SheetHeader>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4" role="log" aria-live="polite" aria-label={t("Unterhaltung mit Kineo")}>
          {msgs.length === 0 && (
            <div className="space-y-3">
              <p className="text-sm text-foreground/80">{t("Frag mich zum Beispiel:")}</p>
              <Chips onPick={(q) => ask(q)} />
            </div>
          )}
          {msgs.map((m) => m.role === "user"
            ? <p key={m.id} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-sm text-primary-foreground">{m.text}</p>
            : <BotMessage key={m.id} m={m} onRun={run} onLook={look} onAsk={(q) => ask(q)} />)}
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
          {msgs.length > 0 && <div className="mb-2 overflow-x-auto"><Chips compact onPick={(q) => ask(q)} /></div>}
          {micError && <p className="mb-2 text-xs text-destructive" role="alert">{micError}</p>}
          {listening && <p className="mb-2 text-xs text-primary" role="status">{t("Ich höre zu …")}</p>}
          <form onSubmit={submit} className="flex items-center gap-2">
            <Input ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} aria-label={t("Deine Frage an Kineo")} placeholder={t("Frag Kineo …")} className="h-11 flex-1" autoComplete="off" enterKeyHint="send" />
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

function Chips({ onPick, compact }: { onPick: (q: string) => void; compact?: boolean }) {
  return (
    <div className={cn("flex gap-2", compact ? "w-max" : "flex-wrap")}>
      {examples().map((q) => (
        <button key={q} type="button" onClick={() => onPick(q)}
          className={cn("rounded-full border border-line bg-glass text-left text-foreground/90 hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-ring", compact ? "whitespace-nowrap px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm")}>
          {q}
        </button>
      ))}
    </div>
  );
}

function BotMessage({ m, onRun, onLook, onAsk }: { m: Msg; onRun: (a: AssistantAction) => void; onLook: (area: "buero" | "studio", id: string) => void; onAsk: (q: string) => void }) {
  const res = m.res;
  const danger = res?.details?.type === "safety" && res.details.level === "red";
  return (
    <div className={cn("max-w-[95%] space-y-2 rounded-2xl rounded-bl-sm border bg-glass p-3", danger ? "border-destructive/70" : "border-line")}>
      {res && (
        <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
          res.source === "daten" ? "border-primary/50 text-primary" : "border-line text-foreground/70")}>
          {res.source === "daten" ? <BarChart3 className="size-3" aria-hidden="true" /> : <Info className="size-3" aria-hidden="true" />}
          {res.source === "daten" ? t("Aus deinen Daten") : t("Allgemeine Empfehlung")}
        </span>
      )}
      <p className={cn("text-sm", danger && "font-semibold")}>{danger && <ShieldAlert className="mr-1 inline size-4 text-destructive" aria-hidden="true" />}{m.text}</p>
      {res?.details && <DetailCard d={res.details} onLook={onLook} onAsk={onAsk} />}
      {!!res?.actions?.length && (
        <div className="flex flex-wrap gap-2 pt-1">
          {res.actions.map((a, k) => (
            <Button key={a.label} size="sm" variant={k === 0 ? "default" : "outline"} onClick={() => onRun(a)}>
              {a.run === "startPlan" ? <Play aria-hidden="true" /> : a.run === "openBuilder" ? <SlidersHorizontal aria-hidden="true" /> : <Eye aria-hidden="true" />}{a.label}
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
