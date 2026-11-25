// Welle 14 „Dein Rhythmus“ – „Plane meinen Tag“: Kineo schlägt 3–5 Pausen vor (Kalenderlücken bzw. Arbeitszeit-Raster),
// zeigt je Pause Zeit, Inhalt und Grund – und trägt erst nach deinem ausdrücklichen Ja in Outlook ein.
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { CalendarCheck2, CalendarPlus, CalendarClock, Check, Info, Loader2, Minus, Plus } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { addBreakToOutlook, readEvents, useBusyDay, writeEvents } from "@/lib/outlook-calendar";
import { inviteHtml, inviteLocation, inviteSubject, type InvitePlan } from "@/lib/break-invite";
import { clampCount, dayToPlan, planDay } from "@/lib/day-plan";
import type { Slot } from "@/lib/slots";
import { BRAND } from "@/lib/brand";
import { t, tn, locale } from "@/i18n";
import { cn } from "@/lib/utils";

const hm = (ms: number) => new Date(ms).toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" });
const NEAR = 10 * 60_000;

export interface DayPlanProps {
  open: boolean; onOpenChange: (v: boolean) => void;
  /** „Plane morgen meinen Tag“: den nächsten Arbeitstag nach heute planen */ tomorrow?: boolean;
  /** Outlook-Kalender eingebunden (Firmen-Ausgabe) */ calOn: boolean; web: boolean;
  from: string; to: string; lunch?: { on: boolean; from: string; to: string }; workdays: number[];
  defaultCount: number; len: number;
  planBreak: (sl: Slot) => InvitePlan;
  /** Kalender einbeziehen (fragt ggf. nach der Verbindung) */ onConnect: () => void;
  /** Ohne Outlook: Plan als Erinnerungen bzw. eigene Pausen in Kineo übernehmen */ onKeep: (day: Date, slots: Slot[]) => void;
}

export function DayPlanSheet(p: DayPlanProps) {
  return (
    <Sheet open={p.open} onOpenChange={p.onOpenChange}>
      <SheetContent side="bottom" className="mx-auto max-h-[92dvh] max-w-2xl overflow-y-auto rounded-t-3xl pr-0 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        {p.open && <DayPlanBody {...p} />}
      </SheetContent>
    </Sheet>
  );
}

function DayPlanBody({ onOpenChange, tomorrow, calOn, web, from, to, lunch, workdays, defaultCount, len, planBreak, onConnect, onKeep }: DayPlanProps) {
  const [day] = useState(() => dayToPlan(tomorrow ? new Date(new Date().setHours(23, 59, 0, 0)) : new Date(), workdays, to));
  const isToday = day.toDateString() === new Date().toDateString();
  const useCal = calOn && !web;
  const cal = useBusyDay(useCal, day);
  const [count, setCount] = useState(() => clampCount(defaultCount));
  const [off, setOff] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [booked, setBooked] = useState(() => readEvents());
  const waiting = useCal && cal.isPending;
  const slots = useMemo(() => (waiting ? [] : planDay({ busy: useCal ? cal.busy : [], day, from, to, lunch, count, len, now: Date.now() + 2 * 60_000 })), [waiting, useCal, cal.busy, day, from, to, lunch, count, len]);
  const plans = useMemo(() => slots.map((sl) => planBreak(sl)), [slots, planBreak]);
  const isBooked = (start: number) => Object.keys(booked).some((k) => Math.abs(Number(k) - start) < NEAR);
  const chosen = slots.filter((sl) => !off.includes(sl.start) && !isBooked(sl.start));
  const calId = cal.calendar.data as string | undefined;
  const dayName = isToday ? t("heute") : day.toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" });

  const book = async () => {
    if (!calId || !chosen.length) return;
    setBusy(true);
    let ok = 0;
    for (const sl of chosen) {
      try {
        const plan = planBreak(sl);
        const r = await addBreakToOutlook(calId, sl.start, sl.end, inviteSubject(plan, BRAND), inviteHtml(plan, BRAND), { reminder: 0, location: inviteLocation(), categories: [BRAND] });
        const cur = readEvents(); cur[sl.start] = r?.id ?? "?"; writeEvents(cur); ok++;
      } catch { /* einzelne Pause übersprungen */ }
    }
    try { window.dispatchEvent(new Event("kineo-events")); } catch { /* ohne Fenster */ }
    setBooked(readEvents());
    setBusy(false);
    if (ok) { toast.success(tn(ok, "{n} Pause in Outlook eingetragen – mit Startknopf im Termin.", "{n} Pausen in Outlook eingetragen – mit Startknopf im Termin.")); onOpenChange(false); }
    else toast.error(t("Die Pausen konnten nicht in Outlook eingetragen werden. Bitte später erneut versuchen."));
  };
  const keep = () => { if (!chosen.length) return; onKeep(day, chosen); onOpenChange(false); };

  return (
    <>
      <SheetHeader className="pr-12">
        <SheetTitle className="flex items-center gap-2"><CalendarClock className="size-5 text-primary" aria-hidden="true" />{isToday ? t("Dein Tag mit Bewegung") : t("Dein {d} mit Bewegung", { d: dayName })}</SheetTitle>
        <SheetDescription>
          {useCal ? t("{n} Pausen in freien Lücken deines Kalenders – bevorzugt nach längeren Terminen. Eingetragen wird erst, wenn du es bestätigst.", { n: slots.length || count })
            : t("{n} Pausen im Raster deiner Arbeitszeit ({a}–{b}). Ohne Kalender: Kineo erinnert dich zu diesen Zeiten.", { n: slots.length || count, a: from, b: to })}
        </SheetDescription>
      </SheetHeader>
      <div className="space-y-3 px-4">
        <div className="flex items-center justify-between gap-3 rounded-xl bg-sunken/70 px-3 py-2">
          <span className="text-sm font-medium" id="dp-count">{t("Anzahl Pausen")}</span>
          <div className="flex items-center gap-1" role="group" aria-labelledby="dp-count">
            <Button variant="outline" size="icon" className="size-10 rounded-full" onClick={() => setCount((c) => clampCount(c - 1))} disabled={count <= 3} aria-label={t("Eine Pause weniger")}><Minus aria-hidden="true" /></Button>
            <span className="w-8 text-center text-lg font-semibold tabular-nums" aria-live="polite">{count}</span>
            <Button variant="outline" size="icon" className="size-10 rounded-full" onClick={() => setCount((c) => clampCount(c + 1))} disabled={count >= 5} aria-label={t("Eine Pause mehr")}><Plus aria-hidden="true" /></Button>
          </div>
        </div>

        {!waiting && slots.length > 0 && slots.length < count && <p className="text-xs text-foreground/75">{tn(slots.length, "Bis Feierabend passt noch {n} Pause mit genug Abstand.", "Bis Feierabend passen noch {n} Pausen mit genug Abstand.")}</p>}
        {waiting ? (
          <p className="flex items-center gap-2 py-6 text-sm text-foreground/80"><Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />{t("Kineo liest die freien Zeiten in deinem Kalender …")}</p>
        ) : slots.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line px-3 py-4 text-sm text-foreground/80">{t("Für {d} findet Kineo keine freien Lücken mehr. Eine kurze Pause zwischendurch geht trotzdem – zwei Minuten reichen.", { d: dayName })}</p>
        ) : (
          <ol className="space-y-2" aria-label={t("Vorgeschlagene Pausen")}>
            {slots.map((sl, k) => {
              const plan = plans[k]; const done = isBooked(sl.start); const on = !off.includes(sl.start) && !done;
              return (
                <li key={sl.start} className={cn("rounded-2xl border p-3 transition-colors", on ? "border-primary/50 bg-primary/5" : "border-line bg-sunken/50")}>
                  <div className="flex items-start gap-3">
                    <span className="w-14 shrink-0 pt-0.5 text-sm font-semibold tabular-nums">{hm(sl.start)}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold leading-snug">{plan.title} · {t("{n} Min", { n: plan.min })}</p>
                      <p className="mt-0.5 text-xs leading-snug text-foreground/80">{plan.why}</p>
                      <p className="mt-1 text-[11px] text-foreground/70">{plan.setting} · {plan.items.slice(0, 3).map((x) => x.name).join(", ")}{plan.items.length > 3 ? " …" : ""}</p>
                    </div>
                    {done ? (
                      <span className="flex shrink-0 items-center gap-1 rounded-full bg-primary/15 px-2 py-1 text-[11px] font-semibold text-primary"><CalendarCheck2 className="size-3.5" aria-hidden="true" />{t("schon eingetragen")}</span>
                    ) : (
                      <button type="button" role="switch" aria-checked={on} aria-label={t("Pause um {time} übernehmen", { time: hm(sl.start) })}
                        onClick={() => setOff((o) => (o.includes(sl.start) ? o.filter((x) => x !== sl.start) : [...o, sl.start]))}
                        className={cn("mv-press grid size-10 shrink-0 place-items-center rounded-full border focus-visible:outline-2 focus-visible:outline-ring", on ? "border-primary bg-primary text-primary-foreground" : "border-line-strong bg-background/40 text-foreground/50")}>
                        <Check className="size-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        {!useCal && !web && (
          <p className="flex items-start gap-2 rounded-xl bg-sunken/70 px-3 py-2 text-xs text-foreground/80">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1">{t("Mit deinem Outlook-Kalender legt Kineo die Pausen in echte Lücken und trägt sie auf Wunsch mit Startknopf ein.")}</span>
            <Button variant="outline" size="sm" className="h-9 shrink-0" onClick={onConnect}>{t("Kalender einbeziehen")}</Button>
          </p>
        )}
        {useCal && cal.isError && <p className="rounded-xl bg-[var(--mv-warn)]/10 px-3 py-2 text-xs">{t("Der Kalender ist gerade nicht erreichbar – der Vorschlag nutzt das Arbeitszeit-Raster.")}</p>}

        <div className="flex flex-col gap-2 pt-1 sm:flex-row">
          {useCal && !cal.isError && (
            <Button className="mv-cta h-12 flex-1 rounded-xl" onClick={() => void book()} disabled={busy || !calId || !chosen.length}>
              <span className="mv-shine" aria-hidden="true" />{busy ? <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <CalendarPlus aria-hidden="true" />}
              {chosen.length ? tn(chosen.length, "Ja, {n} Pause in Outlook eintragen", "Ja, {n} Pausen in Outlook eintragen") : t("Nichts ausgewählt")}
            </Button>
          )}
          <Button variant={useCal && !cal.isError ? "outline" : "default"} className={cn("h-12 flex-1 rounded-xl", !(useCal && !cal.isError) && "mv-cta")} onClick={keep} disabled={!chosen.length || busy}>
            {useCal ? t("Nur in Kineo merken") : tn(chosen.length, "{n} Erinnerung übernehmen", "{n} Erinnerungen übernehmen")}
          </Button>
        </div>
        <p className="text-[11px] leading-snug text-foreground/65">
          {useCal ? t("Termine werden als „frei“ und privat eingetragen, mit Übungen und Startknopf. Kineo speichert keine Kalenderinhalte.")
            : t("Die Zeiten ersetzen deine bisherigen Erinnerungszeiten. Ändern jederzeit unter Planen › Erinnerungen.")}
        </p>
      </div>
    </>
  );
}
