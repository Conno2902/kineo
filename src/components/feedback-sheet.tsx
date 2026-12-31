// Welle 12 – Rückmeldung in unter 10 Sekunden: 1 Tipp Kategorie → optional Detail → optional ein Satz → Senden.
// Der Kontext (Bildschirm, Übung, Phase, Seite, Wiederholung, Zeit, App-Stand, Gerät, Sprache) wird automatisch mitgeschickt.
import { useEffect, useRef, useState } from "react";
import { ArrowLeftRight, Check, Clock, HeartPulse, Image as ImageIcon, Lightbulb, ListOrdered, Mail, MessageSquarePlus, Mic, MoreHorizontal, MousePointerClick, Send, Type, WifiOff } from "lucide-react";
import { sendMailToSelf } from "@/lib/m365";
import { IS_WEB, webConfig } from "@/lib/platform";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { t, getLang, locale } from "@/i18n";
import {
  addFeedback, FB_CATEGORIES, FB_OPEN_EVENT, FB_STATUS_LABEL, feedbackContext, readFeedback, syncFeedback, weekLines, weekSummary,
  type FbCategory, type FbContext, type FbEntry,
} from "@/lib/feedback";

const ICON: Record<FbCategory, typeof ImageIcon> = { bild: ImageIcon, seite: ArrowLeftRight, tempo: Clock, ablauf: ListOrdered, ui: MousePointerClick, text: Type, idee: Lightbulb, sonst: MoreHorizontal };

interface SR { lang: string; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null; start: () => void; stop: () => void }
const getSR = (): (new () => SR) | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

/** Das Feedback-Fenster. `onBody` = Sicherheitsweg im Player (Schmerz/Unwohlsein → Übung abbrechen). */
export function FeedbackSheet({ open, onOpenChange, context, initialCat, initialText, onBody, onSent }: {
  open: boolean; onOpenChange: (o: boolean) => void; context?: Partial<FbContext>; initialCat?: FbCategory; initialText?: string;
  onBody?: () => void; onSent?: (e: FbEntry) => void;
}) {
  const [cat, setCat] = useState<FbCategory | null>(initialCat ?? null);
  const [detail, setDetail] = useState<string | undefined>();
  const [text, setText] = useState(initialText ?? "");
  const [listening, setListening] = useState(false);
  const srRef = useRef<SR | null>(null);
  const sendRef = useRef<HTMLButtonElement>(null);
  const firstRef = useRef<HTMLButtonElement>(null);
  /* Beim Öffnen frisch beginnen (Vorbelegung aus Frag Kineo bleibt) */
  useEffect(() => { if (open) { setCat(initialCat ?? null); setDetail(undefined); setText(initialText ?? ""); } }, [open, initialCat, initialText]);
  useEffect(() => () => srRef.current?.stop(), []);
  const ctx = { ...feedbackContext(), ...(context ?? {}) };
  const catInfo = FB_CATEGORIES.find((c) => c.id === cat);
  const send = () => {
    if (!cat) return;
    const e = addFeedback({ cat, detail, text, context: ctx, lang: getLang() });
    onOpenChange(false);
    onSent?.(e);
    const offline = typeof navigator !== "undefined" && navigator.onLine === false;
    toast.success(t("Danke – deine Rückmeldung ist gespeichert."), { description: offline ? t("Ohne Verbindung: wird automatisch übertragen, sobald du wieder online bist.") : t("Sie landet in deiner Kineo-Feedback-Tabelle. Den Stand siehst du unter Profil › Meine Rückmeldungen."), duration: 3500 });
    void syncFeedback();
  };
  const dictate = () => {
    const Ctor = getSR(); if (!Ctor) return;
    if (listening) { srRef.current?.stop(); return; }
    const sr = new Ctor(); sr.lang = getLang() === "en" ? "en-GB" : "de-DE"; sr.interimResults = false;
    sr.onresult = (ev) => { const r = ev.results[0]?.[0]?.transcript ?? ""; if (r) setText((x) => (x ? `${x} ${r}` : r)); };
    sr.onend = () => setListening(false); sr.onerror = () => setListening(false);
    srRef.current = sr; setListening(true); sr.start();
  };
  const where = [ctx.exName, ctx.phase, ctx.side, ctx.rep].filter(Boolean).join(" · ");
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="mv-fb mx-auto max-h-[94dvh] max-w-lg overflow-y-auto rounded-t-3xl pr-0 pb-[calc(1rem+env(safe-area-inset-bottom))]"
        onOpenAutoFocus={(e) => { e.preventDefault(); (cat ? sendRef.current : firstRef.current)?.focus(); }}>
        <SheetHeader className="pr-12">
          <SheetTitle className="flex items-center gap-2 text-xl"><MessageSquarePlus className="size-5 text-primary" aria-hidden="true" />{t("Rückmeldung")}</SheetTitle>
          <SheetDescription>{where ? t("Zu: {where}", { where }) : t("Zu: {screen}", { screen: t(ctx.screen) })}{" · "}{t("Bildschirm, Übung, Gerät und App-Stand gehen automatisch mit.")}</SheetDescription>
        </SheetHeader>
        <div className="space-y-3 px-4">
          {onBody && (
            <button type="button" onClick={() => { onOpenChange(false); onBody(); }}
              className="flex min-h-12 w-full items-center gap-3 rounded-xl border border-danger-fg/60 bg-danger-bg px-3 py-2 text-left text-danger-fg focus-visible:outline-2 focus-visible:outline-ring">
              <HeartPulse className="size-5 shrink-0" aria-hidden="true" />
              <span className="min-w-0"><span className="block font-semibold">{t("Schmerz oder Unwohlsein?")}</span><span className="block text-xs">{t("Übung sofort abbrechen – Kineo plant danach sanfter.")}</span></span>
            </button>
          )}
          <div role="radiogroup" aria-label={t("Worum geht es?")} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {FB_CATEGORIES.map((c, k) => {
              const Icon = ICON[c.id]; const on = cat === c.id;
              return (
                <button key={c.id} ref={k === 0 ? firstRef : undefined} type="button" role="radio" aria-checked={on}
                  onClick={() => { setCat(c.id); setDetail(undefined); window.setTimeout(() => sendRef.current?.focus(), 0); }}
                  className={cn("flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-center text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring",
                    on ? "border-primary bg-primary text-primary-foreground" : "border-line bg-sunken hover:border-primary/60")}>
                  <Icon className="size-5" aria-hidden="true" />{t(c.de)}
                </button>
              );
            })}
          </div>
          {catInfo && catInfo.details.length > 0 && (
            <div role="group" aria-label={t("Genauer (optional)")} className="flex flex-wrap gap-1.5">
              {catInfo.details.map((d) => (
                <button key={d} type="button" aria-pressed={detail === d} onClick={() => setDetail(detail === d ? undefined : d)}
                  className={cn("mv-hit min-h-9 rounded-full border px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring", detail === d ? "border-primary bg-primary/15 font-semibold text-foreground" : "border-line text-foreground/85")}>
                  {t(d)}
                </button>
              ))}
            </div>
          )}
          {cat && (
            <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); send(); }}>
              <label className="sr-only" htmlFor="mv-fb-text">{t("Ein Satz (optional)")}</label>
              <Input id="mv-fb-text" value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder={t("Ein Satz (optional)")} className="h-11 flex-1"
                enterKeyHint="send" />
              {getSR() && (
                <Button type="button" variant="outline" size="icon-lg" className="size-11 shrink-0" onClick={dictate} aria-pressed={listening} aria-label={listening ? t("Diktat beenden") : t("Diktieren")}>
                  <Mic className={cn(listening && "text-primary")} aria-hidden="true" />
                </Button>
              )}
            </form>
          )}
          <div className="sticky bottom-0 -mx-4 flex gap-2 border-t border-line bg-background/95 px-4 pt-3 backdrop-blur">
            <Button variant="ghost" className="h-12 rounded-xl" onClick={() => onOpenChange(false)}>{t("Abbrechen")}</Button>
            <Button ref={sendRef} className="h-12 flex-1 rounded-xl" disabled={!cat} onClick={send}><Send aria-hidden="true" />{cat ? t("Senden") : t("Erst antippen, worum es geht")}</Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** Globaler Einstieg: öffnet das Fenster, wenn irgendwo `openFeedback()` aufgerufen wird. */
export function FeedbackHost() {
  const [st, setSt] = useState<{ open: boolean; cat?: FbCategory; text?: string; context?: Partial<FbContext> }>({ open: false });
  useEffect(() => {
    const h = (e: Event) => { const d = (e as CustomEvent).detail ?? {}; setSt({ open: true, cat: d.cat, text: d.text, context: d.context }); };
    window.addEventListener("kineo:feedback-open", h);
    /* Beim Start und wenn das Netz zurückkommt: Offenes übertragen, Status holen */
    const on = () => { void syncFeedback(); };
    window.addEventListener("online", on);
    const id = window.setTimeout(on, 8000);
    return () => { window.removeEventListener("kineo:feedback-open", h); window.removeEventListener("online", on); window.clearTimeout(id); };
  }, []);
  return <FeedbackSheet open={st.open} onOpenChange={(o) => setSt((x) => ({ ...x, open: o }))} initialCat={st.cat} initialText={st.text} context={st.context} />;
}

const STATUS_STYLE: Record<FbEntry["status"], string> = { neu: "bg-sunken text-foreground/85", geplant: "bg-primary/15 text-primary", umgesetzt: "bg-primary text-primary-foreground", abgelehnt: "bg-sunken text-foreground/70" };

/** Meine Rückmeldungen mit Status (neu · geplant · umgesetzt). */
export function MyFeedbackList({ mail }: { mail?: string }) {
  const [list, setList] = useState<FbEntry[]>(readFeedback);
  const [sending, setSending] = useState(false);
  const week = weekSummary(list);
  const lines = weekLines(week, t);
  const subject = t("Kineo – Rückmeldungen der Woche");
  /* Ziel des Wochenversands: Firmen-Ausgabe die eigene Adresse, Web-Ausgabe die im Impressum
     hinterlegte Kontaktadresse (Beta-Rückmeldung an den Betreiber). Ohne beides: kein Versand. */
  const [to, setTo] = useState<string | undefined>(mail);
  useEffect(() => {
    if (!IS_WEB) { setTo(mail); return; }
    let alive = true;
    void webConfig().then((c) => { if (alive) setTo(c.publisher?.email?.trim() || undefined); }).catch(() => undefined);
    return () => { alive = false; };
  }, [mail]);
  const sendWeek = async () => {
    if (!to) { toast.error(t("Keine Empfängeradresse hinterlegt. Bitte in kineo-web.json unter publisher.email eintragen.")); return; }
    if (IS_WEB) { window.open(`mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener"); return; }
    setSending(true);
    try { await sendMailToSelf(to, subject, lines); toast.success(t("Wochenblick an {mail} gesendet.", { mail: to })); }
    catch { toast.error(t("E-Mail konnte nicht gesendet werden. Bitte Verbindung prüfen.")); } finally { setSending(false); }
  };
  const [state, setState] = useState<"" | "ok" | "offline" | "error">("");
  useEffect(() => {
    const h = () => setList(readFeedback());
    window.addEventListener("kineo:feedback-changed", h);
    void syncFeedback().then(setState);
    return () => window.removeEventListener("kineo:feedback-changed", h);
  }, []);
  const open = list.filter((e) => !e.synced).length;
  const fmt = (iso: string) => new Date(iso).toLocaleDateString(locale(), { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-foreground/85">{list.length ? t("{n} Rückmeldungen · {o} noch nicht übertragen", { n: list.length, o: open }) : t("Noch keine Rückmeldungen. Im Player, an jeder Übung und in Frag Kineo kannst du in wenigen Sekunden etwas melden.")}</p>
        <Button variant="outline" className="h-10" onClick={() => { const ev = new CustomEvent(FB_OPEN_EVENT, { detail: {} }); window.dispatchEvent(ev); }}><MessageSquarePlus aria-hidden="true" />{t("Rückmeldung geben")}</Button>
      </div>
      {list.length > 0 && (
        <section className="rounded-2xl border border-line bg-sunken/50 p-3" aria-labelledby="fb-week">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id="fb-week" className="text-sm font-semibold">{t("Diese Woche")}</h3>
            <Button variant="ghost" className="h-10" disabled={sending || !to} onClick={() => void sendWeek()}><Mail aria-hidden="true" />{IS_WEB ? t("Als Mail senden") : t("Als Mail an mich")}</Button>
          </div>
          <dl className="mt-1 grid grid-cols-3 gap-2 text-center">
            {([[t("gemeldet"), week.total], [t("neu"), week.neu], [t("umgesetzt (30 Tage)"), week.umgesetzt]] as [string, number][]).map(([l, n]) => (
              <div key={l} className="rounded-xl bg-background/60 px-2 py-1.5"><dt className="text-[11px] text-foreground/75">{l}</dt><dd className="text-lg font-semibold tabular-nums">{n}</dd></div>
            ))}
          </dl>
          {lines.slice(2, -1).map((l) => <p key={l} className="mt-1.5 text-xs text-foreground/85">{l}</p>)}
        </section>
      )}
      {state === "offline" && <p className="flex items-center gap-1.5 text-xs text-foreground/75" role="status"><WifiOff className="size-3.5" aria-hidden="true" />{t("Offline – wird später übertragen.")}</p>}
      {state === "error" && open > 0 && <p className="text-xs text-foreground/75" role="status">{t("Übertragung gerade nicht möglich – Kineo versucht es später erneut.")}</p>}
      <ul className="space-y-2">
        {[...list].reverse().slice(0, 30).map((e) => {
          const c = FB_CATEGORIES.find((x) => x.id === e.cat);
          return (
            <li key={e.id} className="rounded-xl border border-line bg-sunken/50 px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <span className="min-w-0 truncate text-sm font-semibold">{t(c?.de ?? "Sonstiges")}{e.detail ? ` · ${t(e.detail)}` : ""}</span>
                <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold", STATUS_STYLE[e.status])}>
                  {e.status === "umgesetzt" && <Check className="mr-0.5 inline size-3" aria-hidden="true" />}{t(FB_STATUS_LABEL[e.status])}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-foreground/75">{fmt(e.at)} · {[e.exName, e.screen].filter(Boolean).join(" · ")}{!e.synced ? ` · ${t("wartet auf Übertragung")}` : ""}</p>
              {e.text && <p className="mt-1 text-sm">„{e.text}“</p>}
              {e.doneIn && <p className="mt-1 text-xs font-medium text-primary">{t("Umgesetzt in {v}", { v: e.doneIn })}</p>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
