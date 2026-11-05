// Studio-Termine planen: freie Fenster der nächsten 7 Tage aus Outlook, gut verteilt (Erholung), Eintrag nur per Klick.
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { CalendarCheck2, CalendarPlus, Check, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Eyebrow, Panel, Segmented, Toggle, ToggleGroupField } from "@/components/movelet-ui";
import { t, locale } from "@/i18n";
import { cn } from "@/lib/utils";
import { addBreakToOutlook, removeBreakFromOutlook, useBusyRange } from "@/lib/outlook-calendar";
import { freeGaps } from "@/lib/slots";

type Win = "frueh" | "mittag" | "abend";
const WIN: Record<Win, [string, string]> = { frueh: ["06:00", "09:00"], mittag: ["11:30", "14:30"], abend: ["16:30", "21:00"] };
const DAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const SLOT = 15 * 60_000;
const PREF = "movelet:gymSched";
const readPref = (): { per: number; win: Win; days: number[]; buf: boolean } => {
  try { return { per: 3, win: "abend", days: [0, 2, 4], buf: true, ...JSON.parse(localStorage.getItem(PREF) ?? "{}") }; } catch { return { per: 3, win: "abend", days: [0, 2, 4], buf: true }; }
};

/** `events`: Start (ms) → Outlook-Termin-ID; liegt im synchronisierten Trainingsspeicher, damit alle Geräte ihn kennen. */
export function GymScheduler({ enabled, onEnable, minutes, title, events, onEvents }: {
  enabled: boolean; onEnable: (v: boolean) => void; minutes: number; title: string;
  events: Record<string, string>; onEvents: (fn: (e: Record<string, string>) => Record<string, string>) => void;
}) {
  const [pref, setPrefState] = useState(readPref);
  const setPref = (p: Partial<typeof pref>) => setPrefState((s) => { const n = { ...s, ...p }; try { localStorage.setItem(PREF, JSON.stringify(n)); } catch { /* voll */ } return n; });
  const [today] = useState(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; });
  const range = useBusyRange(enabled, today, 8);
  const [pick, setPick] = useState<Record<number, boolean>>({});
  const [busy, setBusy] = useState<number | null>(null);
  const dur = (minutes + (pref.buf ? 15 : 0)) * 60_000;

  const proposals = useMemo(() => {
    const now = Date.now() + 30 * 60_000;
    const cands: number[] = [];
    for (let d = 0; d < 8; d++) {
      const day = new Date(today); day.setDate(day.getDate() + d);
      if (!pref.days.includes((day.getDay() + 6) % 7)) continue;
      const [from, to] = WIN[pref.win];
      const { gaps } = freeGaps(range.busy, day, from, to, now);
      for (const g of gaps) {
        const s = Math.ceil(g.start / SLOT) * SLOT;
        if (s + dur <= g.end) { cands.push(s); break; }
      }
    }
    // gut verteilen: bevorzugt ≥ 40 h Abstand (Erholung), sonst ≥ 20 h
    const sel: number[] = [];
    for (const minGap of [40, 20]) for (const c of cands) {
      if (sel.length >= pref.per) break;
      if (!sel.includes(c) && sel.every((x) => Math.abs(x - c) >= minGap * 36e5)) sel.push(c);
    }
    return sel.sort((a, b) => a - b);
  }, [range.busy, today, pref, dur]);

  const planned = Object.keys(events).map(Number).filter((ms) => ms > Date.now()).sort((a, b) => a - b);
  const chosen = proposals.filter((p) => pick[p] !== false && !events[p]);
  const fmt = (ms: number) => new Date(ms).toLocaleString(locale(), { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  const addAll = async () => {
    const cal = range.calendar.data as string | undefined;
    if (!cal) return;
    let ok = 0;
    for (const s of chosen) {
      setBusy(s);
      try {
        const ev = await addBreakToOutlook(cal, s, s + dur, t("Training: {title}", { title }), t("Geplant mit Kineo. Workout in der App unter „Training“ erstellen – Tagesform kurz eintragen."), { showAs: "busy", reminder: 30 });
        const id = (ev as { id?: string } | undefined)?.id;
        if (id) { onEvents((e) => ({ ...e, [s]: id })); ok++; }
      } catch { toast.error(t("Termin am {d} konnte nicht eingetragen werden.", { d: fmt(s) })); }
    }
    setBusy(null);
    if (ok) toast.success(t("{n} Trainingstermine in Outlook eingetragen.", { n: ok }));
  };
  const remove = async (s: number) => {
    const cal = range.calendar.data as string | undefined;
    const id = events[s];
    if (!cal || !id) return;
    setBusy(s);
    try { await removeBreakFromOutlook(cal, id); onEvents((e) => { const next = { ...e }; delete next[s]; return next; }); toast.success(t("Termin entfernt.")); }
    catch { toast.error(t("Termin konnte nicht entfernt werden.")); }
    setBusy(null);
  };

  return (
    <Panel className="space-y-4 p-5" data-tour="tr-sched">
      <div>
        <Eyebrow>{t("Studio-Termine planen")}</Eyebrow>
        <p className="mt-1 text-sm text-foreground/80">{t("Kineo sucht in deinem Outlook-Kalender freie Fenster und verteilt die Einheiten mit Erholung dazwischen. Eingetragen wird erst nach deinem Klick – als „gebucht“ mit Erinnerung 30 Min vorher.")}</p>
      </div>
      {!enabled ? (
        <Button onClick={() => onEnable(true)}><CalendarCheck2 aria-hidden="true" />{t("Outlook-Kalender verwenden")}</Button>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            <Segmented label={t("Einheiten pro Woche")} value={pref.per} onChange={(per) => setPref({ per })} options={[1, 2, 3, 4, 5].map((n) => ({ value: n, label: String(n) }))} />
            <Segmented label={t("Tageszeit")} value={pref.win} onChange={(win) => setPref({ win })}
              options={[{ value: "frueh", label: t("Morgens") }, { value: "mittag", label: t("Mittags") }, { value: "abend", label: t("Abends") }]} />
            <Segmented label={t("Puffer für Weg & Umziehen")} value={pref.buf ? "y" : "n"} onChange={(v) => setPref({ buf: v === "y" })}
              options={[{ value: "y", label: t("+15 Min") }, { value: "n", label: t("ohne") }]} />
          </div>
          <ToggleGroupField label={t("Mögliche Tage")}>
            {DAYS.map((d, k) => (
              <Toggle key={d} pressed={pref.days.includes(k)} onClick={() => setPref({ days: pref.days.includes(k) ? pref.days.filter((x) => x !== k) : [...pref.days, k].sort() })}>{t(d)}</Toggle>
            ))}
          </ToggleGroupField>

          {range.isPending ? <p className="flex items-center gap-2 text-sm"><Loader2 className="size-4 animate-spin" aria-hidden="true" />{t("Kalender wird gelesen …")}</p>
            : range.isError ? <p className="text-sm text-warn">{t("Kalender konnte nicht gelesen werden.")} <Button variant="link" size="sm" className="h-auto p-0" onClick={range.retry}>{t("Erneut versuchen")}</Button></p>
              : (
                <div className="space-y-2">
                  <p className="text-xs text-foreground/70">{t("Vorschläge für die nächsten 7 Tage ({n} Min je Termin):", { n: Math.round(dur / 60_000) })}</p>
                  {proposals.length === 0 && <p className="text-sm">{t("Keine passenden freien Fenster gefunden – andere Tage oder Tageszeit wählen.")}</p>}
                  <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {proposals.map((p) => {
                      const done = !!events[p], on = pick[p] !== false;
                      return (
                        <li key={p}>
                          <button type="button" disabled={done} aria-pressed={done || on} onClick={() => setPick((s) => ({ ...s, [p]: !on }))}
                            className={cn("mv-press flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-ring",
                              done ? "border-primary/60 bg-primary/10" : on ? "border-primary bg-primary/10" : "border-line bg-sunken opacity-70")}>
                            <span className={cn("grid size-5 shrink-0 place-items-center rounded-md border", (done || on) ? "border-primary bg-primary text-primary-foreground" : "border-line-strong")} aria-hidden="true">{(done || on) && <Check className="size-3.5" />}</span>
                            <span className="min-w-0 flex-1 truncate font-medium">{fmt(p)}</span>
                            {done && <span className="text-[11px] text-primary">{t("eingetragen")}</span>}
                            {busy === p && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <Button className="mv-cta" disabled={!chosen.length || busy !== null} onClick={addAll}><span className="mv-shine" aria-hidden="true" /><CalendarPlus aria-hidden="true" />{t("{n} in Outlook eintragen", { n: chosen.length })}</Button>
                </div>
              )}

          {planned.length > 0 && (
            <div className="border-t border-line pt-3">
              <p className="mb-2 text-xs font-semibold text-foreground/75">{t("Bereits eingetragen")}</p>
              <ul className="flex flex-wrap gap-2">
                {planned.map((p) => (
                  <li key={p} className="inline-flex items-center overflow-hidden rounded-full border border-line bg-sunken text-sm">
                    <span className="py-1 pl-3 pr-2">{fmt(p)}</span>
                    <button type="button" disabled={busy !== null} onClick={() => remove(p)} aria-label={t("Termin am {d} entfernen", { d: fmt(p) })} className="border-l border-line px-2 py-1 text-foreground/60 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"><Trash2 className="size-3.5" /></button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </Panel>
  );
}
