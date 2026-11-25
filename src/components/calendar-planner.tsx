import { useEffect, useMemo, useState, type MouseEvent } from "react";
import { toast } from "sonner";
import { CalendarPlus, CalendarCheck2, ChevronLeft, ChevronRight, RefreshCw, ShieldCheck, X, MousePointerClick, Send } from "lucide-react";
import { sendTeamsSelfNote } from "@/lib/m365";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ConnectorErrorState } from "@/components/states";
import { Panel, Segmented, Eyebrow } from "@/components/movelet-ui";
import { addBreakToOutlook, readEvents, removeBreakFromOutlook, useBusyRange, writeEvents } from "@/lib/outlook-calendar";
import { pauseLink } from "@/lib/nudge";
import { inviteHtml, inviteLocation, inviteSubject, type InvitePlan } from "@/lib/break-invite";
import { freeGaps, notAfterLunch, suggestBreaks, type Busy } from "@/lib/slots";
import { dayKey, effectiveSlots, readLen, readMode, readOwn, writeLen, writeMode, writeOwn, type OwnSlot, type SlotMode } from "@/lib/own-slots";
import { t, locale } from "@/i18n";
import { cn } from "@/lib/utils";

const dur = (min: number) => { const h = Math.floor(min / 60), m = Math.round(min % 60); return h ? `${h} h${m ? ` ${m}` : ""}` : `${m} min`; };
const hm = (ms: number) => new Date(ms).toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" });
/** Kalendertage addieren (sommerzeitsicher), Ergebnis immer 0:00 Uhr lokal. */
const addDays = (ms: number, n: number) => { const d = new Date(ms); d.setDate(d.getDate() + n); d.setHours(0, 0, 0, 0); return d.getTime(); };
const isoWeek = (ms: number) => { const x = new Date(ms); const d = new Date(Date.UTC(x.getFullYear(), x.getMonth(), x.getDate())); const n = d.getUTCDay() || 7; d.setUTCDate(d.getUTCDate() + 4 - n); const y0 = new Date(Date.UTC(d.getUTCFullYear(), 0, 1)); return Math.ceil(((d.getTime() - y0.getTime()) / 864e5 + 1) / 7); };
const midnight = (ms: number) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
const at = (dayMs: number, hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); const d = new Date(dayMs); d.setHours(h, m, 0, 0); return d.getTime(); };
const HOUR_PX = 96;
const mondayOf = (ms: number) => { const d = new Date(midnight(ms)); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };

export function CalendarPlanner({ enabled, onEnable, from, to, max, smart, onSmart, brand, onOwnChange, workdays: workdaysIn, lunch, planBreak }: {
  planBreak?: (sl: { start: number; end: number; afterMeetingMin: number }) => InvitePlan;
  enabled: boolean; onEnable: (v: boolean) => void; from: string; to: string; max: number;
  smart: boolean; onSmart: (v: boolean) => void; brand: string; onOwnChange?: () => void;
  workdays: number[]; lunch: { on: boolean; from: string; to: string };
}) {
  // Ohne ausgewählte Arbeitstage gelten Mo–Fr, damit der Planer nie leer bleibt
  const workdays = workdaysIn.length ? workdaysIn : [1, 2, 3, 4, 5];
  const today = midnight(Date.now());
  // Woche beginnt am Montag; ist heute Wochenende/kein Arbeitstag, startet die Ansicht in der nächsten Woche
  const thisMonday = mondayOf(today);
  const restOfWeek = Array.from({ length: 7 }, (_, i) => addDays(thisMonday, i)).filter((d) => d >= today && workdays.includes(new Date(d).getDay()));
  const baseOffset = restOfWeek.length ? 0 : 1;
  const [weekOffset, setWeekOffset] = useState(baseOffset);
  const first = addDays(thisMonday, weekOffset * 7);
  const firstOpen = (off: number) => Array.from({ length: 7 }, (_, i) => addDays(thisMonday, off * 7 + i)).find((d) => d >= today && workdays.includes(new Date(d).getDay())) ?? addDays(thisMonday, off * 7);
  const [sel, setSel] = useState(() => firstOpen(baseOffset));
  const range = useBusyRange(enabled, new Date(first), 7);
  const [len, setLenState] = useState(readLen);
  const setLen = (n: number) => { writeLen(n); setLenState(n); onOwnChange?.(); };
  const [own, setOwn] = useState<Record<string, OwnSlot[]>>(readOwn);
  const [mode, setModeState] = useState<SlotMode>(readMode);
  const setMode = (m: SlotMode) => { writeMode(m); setModeState(m); onOwnChange?.(); };
  const updateOwn = (k: string, arr: OwnSlot[]) => { const next = { ...own, [k]: arr.sort((a, b) => a.start - b.start) }; setOwn(next); writeOwn(next); onOwnChange?.(); };
  const [events, setEvents] = useState<Record<string, string>>(readEvents);
  useEffect(() => { const h = () => setEvents(readEvents()); window.addEventListener("kineo-events", h); return () => window.removeEventListener("kineo-events", h); }, []);
  const added = useMemo(() => Object.fromEntries(Object.keys(events).map((k) => [Number(k), true])) as Record<number, boolean>, [events]);
  const [adding, setAdding] = useState<number | null>(null);
  const [bulk, setBulk] = useState<{ done: number; total: number } | null>(null);
  const saveEvent = (start: number, id: string | null) => setEvents((ev) => { const next = { ...ev }; if (id) next[start] = id; else delete next[start]; writeEvents(next); return next; });
  const [sending, setSending] = useState(false);
  const sendDayToTeams = async () => {
    if (!day) return;
    setSending(true);
    try {
      const title = t("{brand} – Bewegungspausen am {day}", { brand, day: new Date(day.d0).toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" }) });
      const lines = day.slots.length ? day.slots.map((s) => t("{time} Uhr · {n} Min Bewegungspause", { time: hm(s.start), n: s.len })) : [t("Keine Pausen geplant.")];
      await sendTeamsSelfNote(title, lines, { href: pauseLink({ min: 3 }), label: t("Jetzt 3 Min starten") });
      toast.success(t("Tagesplan in deinem Teams-Chat „Notizen“ gespeichert."));
    } catch {
      toast.error(t("Teams-Nachricht konnte nicht gesendet werden. Bitte Verbindung prüfen."));
    } finally { setSending(false); }
  };
  /** Termintext mit Direktstart: ein Klick im Termin bzw. in der Outlook-Erinnerung öffnet Kineo und startet die Pause sofort. */
  const bodyText = (min: number) => {
    const go = pauseLink({ min }), quiet = pauseLink({ min: 2, discreet: true });
    return `<p><b>${t("Kurze Bewegungspause mit {brand}", { brand })}</b></p>`
      + `<p><a href="${go}">▶ ${t("Jetzt {n} Min starten", { n: min })}</a></p>`
      + `<p><a href="${quiet}">${t("Im Meeting? 2 Min diskret im Sitzen")}</a></p>`
      + `<p style="color:#666">${t("Der Link öffnet {brand} und startet die Pause direkt. Keine Zeit? Termin einfach verschieben.", { brand })}</p>`;
  };

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(first, i)).filter((d0) => workdays.includes(new Date(d0).getDay())).map((d0) => {
    const w0 = at(d0, from), w1 = at(d0, to);
    const meetings = range.busy.filter((b) => b.end > d0 && b.start < addDays(d0, 1));
    const lunchBlock: Busy | null = lunch.on ? { start: at(d0, lunch.from), end: at(d0, lunch.to) } : null;
    const all = lunchBlock ? [...meetings, lunchBlock] : meetings;
    const { gaps, busy: merged } = freeGaps(all, new Date(d0 + 12 * 36e5), from, to, 0);
    const { busy: mergedMeetings } = freeGaps(meetings, new Date(d0 + 12 * 36e5), from, to, 0);
    const auto = notAfterLunch(suggestBreaks(all, new Date(d0 + 12 * 36e5), { from, to, max, now: d0 === today ? Date.now() : 0, len }), lunchBlock);
    const slots = effectiveSlots(auto, own[dayKey(d0)] ?? [], mode);
    const busyMin = merged.reduce((a, b) => a + (Math.min(b.end, w1) - Math.max(b.start, w0)) / 60000, 0);
    return { d0, w0, w1, busy: mergedMeetings as Busy[], lunch: lunchBlock, gaps, slots, busyMin, spanMin: (w1 - w0) / 60000, past: d0 < today };
  }), [first, range.busy, from, to, max, own, mode, today, workdays, lunch, len]);
  const day = days.find((d) => d.d0 === sel) ?? days[0];
  const y = (ms: number) => ((ms - day.w0) / 3_600_000) * HOUR_PX;
  const hours: number[] = []; for (let h = new Date(day.w0).setMinutes(0, 0, 0); h <= day.w1; h += 3_600_000) if (h >= day.w0 - 1) hours.push(h);

  const addToOutlook = async (startMs: number, endMs: number, quiet = false, afterMeetingMin = 0) => {
    setAdding(startMs);
    try {
      const plan = planBreak?.({ start: startMs, end: endMs, afterMeetingMin });
      const ev = plan
        ? await addBreakToOutlook(range.calendar.data as string, startMs, endMs, inviteSubject(plan, brand), inviteHtml(plan, brand), { reminder: 0, location: inviteLocation(), categories: [brand] })
        : await addBreakToOutlook(range.calendar.data as string, startMs, endMs, t("▶ Bewegungspause ({brand})", { brand }), bodyText(Math.max(2, Math.round((endMs - startMs) / 60_000))), { reminder: 0 });
      saveEvent(startMs, ev?.id ?? "?");
      if (!quiet) toast.success(t("Pause um {time} in Outlook eingetragen", { time: hm(startMs) }));
      return true;
    } catch {
      if (!quiet) toast.error(t("Der Termin konnte nicht eingetragen werden. Bitte später erneut versuchen."));
      return false;
    } finally { setAdding(null); }
  };
  const removeFromOutlook = async (startMs: number) => {
    const id = events[startMs];
    if (!id) return;
    setAdding(startMs);
    try {
      if (id !== "?") await removeBreakFromOutlook(range.calendar.data as string, id);
      saveEvent(startMs, null);
      toast(t("Pause um {time} aus Outlook entfernt", { time: hm(startMs) }));
    } catch {
      toast.error(t("Der Termin konnte nicht entfernt werden. Bitte in Outlook löschen."));
    } finally { setAdding(null); }
  };
  const weekOpen = () => days.flatMap((d) => d.slots).filter((s) => s.start > Date.now() && !added[s.start]);
  const addWeek = async () => {
    const list = weekOpen();
    if (!list.length) { toast(t("Alle Pausen dieser Woche sind bereits in Outlook.")); return; }
    setBulk({ done: 0, total: list.length });
    let ok = 0;
    for (const [i, s] of list.entries()) { if (await addToOutlook(s.start, s.end, true, s.afterMeetingMin)) ok++; setBulk({ done: i + 1, total: list.length }); }
    setBulk(null);
    if (ok === list.length) toast.success(t("{n} Pausen in Outlook eingetragen – mit Erinnerung auf allen Geräten.", { n: ok }));
    else toast.error(t("{ok} von {n} Pausen eingetragen. Bitte die übrigen später erneut versuchen.", { ok, n: list.length }));
  };
  const pickInGap = (e: MouseEvent<HTMLButtonElement>, g: { start: number; end: number }) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const minute = e.detail === 0 ? 2 : Math.round((((e.clientY - rect.top) / HOUR_PX) * 60) / 5) * 5;
    let start = g.start + minute * 60_000;
    const earliest = Math.max(g.start, Math.ceil(Date.now() / 300_000) * 300_000);
    if (g.end - earliest < len * 60_000) { toast(t("Diese Lücke ist für {n} Minuten zu kurz.", { n: len })); return; }
    start = Math.min(Math.max(start, earliest), g.end - len * 60_000);
    if (start < earliest) { toast(t("Diese Lücke liegt schon in der Vergangenheit.")); return; }
    const k = dayKey(day.d0), list = own[k] ?? [];
    if (list.some((s) => start < s.start + s.len * 60_000 && s.start < start + len * 60_000)) { toast(t("Hier ist schon eine Pause geplant.")); return; }
    updateOwn(k, [...list, { start, len }]);
    if (mode === "auto") setMode("beides");
    toast.success(t("Eigene Pause um {time} geplant", { time: hm(start) }));
  };

  if (!enabled) {
    return (
      <Panel className="space-y-4 p-5 text-sm">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary"><CalendarCheck2 className="size-5" aria-hidden="true" /></span>
          <div>
            <h2 className="text-lg font-semibold">{t("Pausen passend zu deinem Outlook-Kalender")}</h2>
            <p className="mt-1">{t("Findet freie Lücken zwischen deinen Terminen und schlägt Pausen direkt nach langen Meetings vor. Erinnerungen kommen dann nicht mitten in einen Termin.")}</p>
          </div>
        </div>
        <p className="flex gap-2 rounded-xl border border-line bg-sunken p-3"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{t("Verwendet werden nur Beginn, Ende und Frei/Gebucht-Status deiner Termine. Betreff, Teilnehmende und Inhalte werden weder angezeigt noch gespeichert.")}</p>
        <Button onClick={() => onEnable(true)} className="h-11"><CalendarCheck2 aria-hidden="true" />{t("Outlook-Kalender verwenden")}</Button>
      </Panel>
    );
  }

  const isToday = day.d0 === today;
  return (
    <Panel className="space-y-5 p-5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Eyebrow>{t("Outlook-Kalender")}</Eyebrow>
          <h2 className="mt-1 text-lg font-semibold">{t("Wochenplan für deine Pausen")}</h2>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" className="size-10" disabled={weekOffset <= baseOffset} onClick={() => { setWeekOffset(weekOffset - 1); setSel(firstOpen(weekOffset - 1)); }} aria-label={t("Vorige Woche")}><ChevronLeft aria-hidden="true" /></Button>
          <span className="min-w-[7.5rem] text-center text-xs font-medium tabular-nums">{t("KW {n}", { n: isoWeek(first) })} · {new Date(first).toLocaleDateString(locale(), { day: "2-digit", month: "2-digit" })}–{new Date(addDays(first, 4)).toLocaleDateString(locale(), { day: "2-digit", month: "2-digit" })}</span>
          <Button variant="outline" size="icon" className="size-10" disabled={weekOffset >= 4} onClick={() => { setWeekOffset(weekOffset + 1); setSel(firstOpen(weekOffset + 1)); }} aria-label={t("Nächste Woche")}><ChevronRight aria-hidden="true" /></Button>
          <Button variant="outline" size="icon" className="size-10" onClick={range.retry} aria-label={t("Kalender neu laden")} disabled={range.isFetching}><RefreshCw className={cn(range.isFetching && "animate-spin")} aria-hidden="true" /></Button>
        </div>
      </div>

      {range.isPending ? (
        <div className="space-y-2" role="status" aria-live="polite"><div className="mv-shimmer h-24 rounded-xl" /><div className="mv-shimmer h-64 rounded-xl" /><span className="sr-only">{t("Kalender wird geladen …")}</span></div>
      ) : range.isError ? (
        <ConnectorErrorState error={range.error} connector="Office 365 Outlook" action={<Button variant="outline" onClick={range.retry}>{t("Erneut versuchen")}</Button>} />
      ) : (
        <>
          {/* Wochenübersicht: Auslastung und Pausen pro Tag, Klick wählt den Tag */}
          <div data-tour="pl-week" className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${Math.max(1, days.length)}, minmax(0, 1fr))` }} role="group" aria-label={t("Tage")}>
            {days.map((d) => {
              const dt = new Date(d.d0);
              const load = Math.min(1, d.busyMin / Math.max(1, d.spanMin));
              return (
                <button key={d.d0} type="button" aria-pressed={d.d0 === sel} disabled={d.past} onClick={() => setSel(d.d0)}
                  aria-label={t("{day}: {busy} belegt, {n} Pausen", { day: dt.toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" }), busy: dur(d.busyMin), n: d.slots.length })}
                  className={cn("flex flex-col items-center gap-1 rounded-xl border px-1 py-2 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                    d.d0 === sel ? "border-primary bg-primary/15 shadow-[0_0_20px_-8px_var(--primary)]" : "border-line bg-sunken hover:border-line-strong", d.past && "cursor-default opacity-40")}>
                  <span className="font-semibold">{d.d0 === today ? t("Heute") : dt.toLocaleDateString(locale(), { weekday: "short" })}</span>
                  <span className="tabular-nums text-foreground/75">{dt.toLocaleDateString(locale(), { day: "2-digit", month: "2-digit" })}</span>
                  <span className="relative h-10 w-2.5 overflow-hidden rounded-full bg-track" aria-hidden="true"><span className="mv-hatch absolute inset-x-0 bottom-0 rounded-full" style={{ height: `${load * 100}%` }} /></span>
                  <span className={cn("rounded-full px-1.5 tabular-nums", d.slots.length ? "bg-primary text-primary-foreground" : "bg-track")}>{d.slots.length}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap gap-3" data-tour="pl-controls">
              <Segmented label={t("Welche Pausen gelten?")} value={mode} onChange={setMode} options={[{ value: "auto", label: t("Vorschläge") }, { value: "eigene", label: t("Eigene Auswahl") }, { value: "beides", label: t("Beides") }]} />
              <Segmented label={t("Pausenlänge")} value={len} onChange={setLen} options={[2, 3, 5, 10, 15].map((n) => ({ value: n, label: t("{n} Min", { n }) }))} />
            </div>
            <Button data-tour="pl-bulk" className="mv-cta h-11" onClick={() => void addWeek()} disabled={!!bulk || !range.calendar.data}>
              <span className="mv-shine" aria-hidden="true" /><CalendarPlus aria-hidden="true" />
              {bulk ? t("Trage ein … {a}/{b}", { a: bulk.done, b: bulk.total }) : t("Ganze Woche in Outlook eintragen ({n})", { n: weekOpen().length })}
            </Button>
            <Button variant="outline" className="h-11" onClick={() => void sendDayToTeams()} disabled={sending || !day}>
              <Send aria-hidden="true" />{sending ? t("Sende …") : t("Tagesplan an mich in Teams")}
            </Button>
            <dl className="flex gap-2">
              <div className="rounded-xl border border-line bg-sunken px-3 py-1.5"><dt className="text-[11px] text-foreground/75">{t("Belegt")}</dt><dd className="font-semibold tabular-nums">{dur(day.busyMin)}</dd></div>
              <div className="rounded-xl border border-line bg-sunken px-3 py-1.5"><dt className="text-[11px] text-foreground/75">{t("Frei")}</dt><dd className="font-semibold tabular-nums">{dur(Math.max(0, day.spanMin - day.busyMin))}</dd></div>
              <div className="rounded-xl border border-primary/50 bg-primary/10 px-3 py-1.5"><dt className="text-[11px] text-foreground/75">{t("Pausen")}</dt><dd className="font-semibold tabular-nums">{day.slots.length}</dd></div>
            </dl>
          </div>

          <p className="flex items-center gap-2 rounded-xl border border-dashed border-[var(--mv-accent2)]/60 bg-[var(--mv-accent2)]/5 px-3 py-2 text-xs"><MousePointerClick className="size-4 shrink-0 text-[var(--mv-accent2)]" aria-hidden="true" />{t("Tippe in eine freie Lücke, um genau dort selbst eine Pause zu planen.")}</p>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground/80">
            <span className="flex items-center gap-1.5"><span className="mv-hatch size-3 rounded-sm border border-line-strong" aria-hidden="true" />{t("Termin (belegt)")}</span>
            <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm border border-dashed border-[var(--mv-accent2)]" aria-hidden="true" />{t("Freie Lücke")}</span>
            <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-primary" aria-hidden="true" />{t("Vorgeschlagene Pause")}</span>
            <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-[var(--mv-accent2)]" aria-hidden="true" />{t("Eigene Pause")}</span>
          </p>

          <h3 className="text-base font-semibold">{new Date(day.d0).toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" })}</h3>
          <ol data-tour="pl-agenda" className="relative max-h-[600px] overflow-y-auto rounded-xl border border-line bg-sunken" aria-label={t("Tagesansicht {from}–{to}", { from, to })}>
            <li aria-hidden="true" className="relative" style={{ height: hours.length * HOUR_PX }}>
              {hours.map((h, i) => (
                <div key={h} className="absolute inset-x-0 flex border-t border-line" style={{ top: i * HOUR_PX }}>
                  <span className="w-14 shrink-0 -translate-y-2 bg-sunken pl-2 text-[11px] tabular-nums text-foreground/70">{hm(h)}</span>
                </div>
              ))}
              {isToday && Date.now() > day.w0 && Date.now() < day.w1 && (
                <div className="absolute left-12 right-2 z-20 flex items-center" style={{ top: y(Date.now()) }}>
                  <span className="size-2.5 -translate-x-1 rounded-full bg-[var(--mv-accent2)] shadow-[0_0_10px_var(--mv-accent2)]" />
                  <span className="h-px flex-1 bg-[var(--mv-accent2)]" />
                  <span className="ml-1 rounded bg-[var(--mv-accent2)] px-1 text-[10px] font-semibold text-black">{t("jetzt")}</span>
                </div>
              )}
            </li>
            {day.gaps.map((g) => {
              const len = (g.end - g.start) / 60000, past = g.end <= Date.now();
              return (
                <li key={`g${g.start}`} className="absolute left-16 right-2" style={{ top: y(g.start) + 1, height: Math.max(6, y(g.end) - y(g.start) - 2) }}>
                  <button type="button" disabled={past || len < 2} onClick={(e) => pickInGap(e, g)}
                    aria-label={t("Freie Lücke {a}–{b}: hier eine Pause planen", { a: hm(g.start), b: hm(g.end) })}
                    className="group absolute inset-0 rounded-lg border border-dashed border-[var(--mv-accent2)]/50 text-left transition-colors hover:border-[var(--mv-accent2)] hover:bg-[var(--mv-accent2)]/10 focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent">
                    {len >= 20 && <span className="absolute right-2 top-1 text-[11px] font-medium text-[var(--mv-accent2)]">{t("Frei {n}", { n: dur(len) })}</span>}
                    {!past && len >= 20 && <span className="absolute bottom-1 right-2 hidden text-[11px] font-semibold text-[var(--mv-accent2)] group-hover:block">+ {t("Pause hier planen")}</span>}
                  </button>
                </li>
              );
            })}
            {day.busy.map((b) => {
              const top = y(Math.max(b.start, day.w0)), h = y(Math.min(b.end, day.w1)) - top;
              if (h <= 0) return null;
              return (
                <li key={`b${b.start}`} className="mv-hatch pointer-events-none absolute left-16 right-2 overflow-hidden rounded-lg border border-line-strong px-2" style={{ top: top + 1, height: Math.max(4, h - 2) }}>
                  {h >= 18 && <span className="text-[11px] font-medium text-foreground/85">{t("Belegt")} · {hm(b.start)}–{hm(b.end)}</span>}
                  <span className="sr-only">{t("Belegt von {a} bis {b}", { a: hm(b.start), b: hm(b.end) })}</span>
                </li>
              );
            })}
            {day.lunch && (
              <li className="pointer-events-none absolute left-16 right-2 flex items-center justify-center overflow-hidden rounded-lg border border-[var(--mv-accent3)]/50 bg-[var(--mv-accent3)]/15" style={{ top: y(day.lunch.start) + 1, height: Math.max(4, y(day.lunch.end) - y(day.lunch.start) - 2) }}>
                <span className="text-[11px] font-medium">{t("Mittagspause")} · {hm(day.lunch.start)}–{hm(day.lunch.end)}</span>
              </li>
            )}
            {day.slots.map((s) => {
              const h = Math.max(4, (s.len / 60) * HOUR_PX);
              return (
                <li key={`s${s.start}`} className="absolute left-16 right-2 z-10" style={{ top: y(s.start), height: h }}>
                  {/* Block in echter Länge der geplanten Pause */}
                  <div className={cn("mv-slot-card absolute inset-y-0 left-0 w-[38%] rounded-md", s.own ? "bg-[var(--mv-accent2)]" : "bg-primary")} aria-hidden="true" />
                  {/* Beschriftung daneben, vertikal am Block ausgerichtet */}
                  <div className="absolute left-[40%] right-0 top-1/2 flex -translate-y-1/2 flex-wrap items-center gap-1.5 rounded-lg border border-line-strong bg-background/90 px-2 py-1 shadow-lg backdrop-blur">
                    <span className={cn("size-2 shrink-0 rounded-full", s.own ? "bg-[var(--mv-accent2)]" : "bg-primary")} aria-hidden="true" />
                    <span className="text-[11px] font-semibold tabular-nums">{hm(s.start)}–{hm(s.end)}</span>
                    <span className={cn("rounded px-1 text-[10px] font-bold tabular-nums", s.own ? "bg-[var(--mv-accent2)] text-black" : "bg-primary text-primary-foreground")}>{t("{n} Min", { n: s.len })}</span>
                    <span className="min-w-0 truncate text-[11px] text-foreground/80">{s.own ? t("Eigene Pause") : s.afterMeetingMin >= 45 ? t("nach {n} Min Terminen am Stück", { n: Math.round(s.afterMeetingMin) }) : t("Vorschlag")}</span>
                    <span className="ml-auto flex gap-1">
                      <button type="button" disabled={adding === s.start || !range.calendar.data}
                        aria-label={added[s.start] ? t("Pause um {time} aus Outlook entfernen", { time: hm(s.start) }) : t("Pause um {time} in Outlook eintragen", { time: hm(s.start) })}
                        className={cn("flex h-6 items-center gap-1 rounded-md border px-1.5 text-[10px] font-semibold hover:bg-glass-strong focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60", added[s.start] ? "border-emerald-500/60 text-emerald-600 dark:text-emerald-300" : "border-line")}
                        onClick={() => void (added[s.start] ? removeFromOutlook(s.start) : addToOutlook(s.start, s.end, false, s.afterMeetingMin))}>
                        {added[s.start] ? <CalendarCheck2 className="size-3" aria-hidden="true" /> : <CalendarPlus className="size-3" aria-hidden="true" />}<span className="hidden sm:inline">{added[s.start] ? t("In Outlook") : t("Outlook")}</span>
                      </button>
                      {s.own && (
                        <button type="button" aria-label={t("Eigene Pause um {time} entfernen", { time: hm(s.start) })}
                          className="grid size-9 place-items-center rounded-md border border-line hover:bg-glass-strong focus-visible:outline-2 focus-visible:outline-ring sm:size-7"
                          onClick={() => { const k = dayKey(day.d0); updateOwn(k, (own[k] ?? []).filter((x) => x.start !== s.start)); }}>
                          <X className="size-3" aria-hidden="true" />
                        </button>
                      )}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
          {day.slots.length === 0 && (
            <p className="rounded-xl border border-line bg-sunken p-3">{mode === "eigene" ? t("Noch keine eigene Pause an diesem Tag. Tippe oben in eine freie Lücke.") : isToday ? t("Heute gibt es keine passende Lücke mehr. Eine 2-Minuten-Pause geht trotzdem fast immer.") : t("An diesem Tag gibt es keine passende Lücke im gewählten Zeitraum.")}</p>
          )}
          {range.hasMore && <Button variant="outline" onClick={range.loadMore} disabled={range.isFetching}>{t("Weitere Termine laden")}</Button>}
          <p className="text-xs text-foreground/75">{t("So entstehen die Vorschläge: Pausen liegen bevorzugt direkt nach längeren Terminblöcken, sonst etwa alle 90 Minuten in langen freien Phasen, mit mindestens 75 Minuten Abstand.")}</p>
        </>
      )}

      <div className="space-y-3 border-t border-line pt-4">
        <div className="flex items-center gap-3">
          <Switch id="cal-smart" checked={smart} onCheckedChange={onSmart} />
          <Label htmlFor="cal-smart">{t("Erinnerungen an freie Lücken anpassen")}</Label>
        </div>
        <p className="text-xs text-foreground/75">{t("Erinnert zu den geplanten Pausen (Vorschläge und/oder eigene Auswahl) statt zu festen Uhrzeiten. Während Terminen gibt es keine Erinnerung.")}</p>
        <Button variant="ghost" size="sm" onClick={() => onEnable(false)}>{t("Kalender nicht mehr verwenden")}</Button>
      </div>
    </Panel>
  );
}
