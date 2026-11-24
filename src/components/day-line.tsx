// Tageslinie (Welle 9, Planen › Heute): dein Arbeitstag als eine Linie – erledigte Pausen, geplante Erinnerungen,
// Termine und Mittag, „Jetzt“ und wie lange du schon sitzt. Darunter dieselben Punkte als Liste (auch für Screenreader).
import { Check, CircleDot, Coffee, Moon, Play, Settings2, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { locale, t, tn } from "@/i18n";
import { cn } from "@/lib/utils";

export interface DayPlanItem { at: number; kind: "slot" | "zeit" | "takt"; len?: number }
export interface DayLineProps {
  start: number; end: number; now: number;
  lunch: { start: number; end: number } | null;
  busy: { start: number; end: number }[];
  planned: DayPlanItem[];
  done: { at: number; minutes: number }[];
  next: number | null;
  sitMin: number; workday: boolean; off: boolean; blocked: boolean; remindersOn: boolean;
  onStart: () => void; onEdit: () => void;
}

const hm = (ms: number) => new Date(ms).toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" });
/** „45 Min“, „2 Std. 48 Min.“ */
const dur = (n: number) => (n < 60 ? t("{n} Min", { n }) : n % 60 === 0 ? t("{h} Std.", { h: n / 60 }) : t("{h} Std. {m} Min.", { h: Math.floor(n / 60), m: n % 60 }));

export function DayLine({ start, end, now, lunch, busy, planned, done, next, sitMin, workday, off, blocked, remindersOn, onStart, onEdit }: DayLineProps) {
  const span = Math.max(1, end - start);
  const pct = (ms: number) => Math.max(0, Math.min(100, ((ms - start) / span) * 100));
  const inWork = workday && now >= start && now <= end;
  const lastMove = Math.max(start, ...done.map((d) => d.at + d.minutes * 60_000));
  const hours: number[] = [];
  for (let h = new Date(start).getHours() + (new Date(start).getMinutes() ? 1 : 0); ; h++) {
    const d = new Date(start); d.setHours(h, 0, 0, 0);
    if (d.getTime() > end) break; hours.push(d.getTime());
  }
  const upcoming = planned.filter((p) => p.at > now);
  const nextAt = next != null && next > now && next <= end ? next : upcoming[0]?.at ?? null;
  const status = off ? t("Auszeit – heute keine Erinnerungen.")
    : blocked ? t("Für heute pausiert – Kineo meldet sich morgen wieder.")
      : !workday ? t("Heute ist kein Arbeitstag – Kineo hält sich zurück.")
        : now < start ? t("Dein Arbeitstag beginnt um {t}.", { t: hm(start) })
          : now > end ? tn(done.length, "Feierabend – heute {n} Pause geschafft.", "Feierabend – heute {n} Pausen geschafft.")
            : nextAt ? t("Nächste Pause {t} · in {d}", { t: hm(nextAt), d: dur(Math.max(1, Math.round((nextAt - now) / 60_000))) })
              : remindersOn ? t("Für heute ist nichts mehr geplant.") : t("Erinnerungen aus – Kineo meldet sich nach 60 Minuten Sitzen.");
  const sitTone = sitMin >= 60 ? "var(--mv-rec-low)" : sitMin >= 45 ? "var(--mv-rec-mid)" : "var(--primary)";
  type Row = { at: number; end?: number; icon: LucideIcon; text: string; tone: "done" | "plan" | "busy" | "lunch" | "now" };
  const rows: Row[] = [
    ...done.map((d) => ({ at: d.at, icon: Check, text: t("Pause erledigt · {n} Min", { n: d.minutes }), tone: "done" as const })),
    ...planned.map((p) => ({ at: p.at, icon: CircleDot, text: p.kind === "slot" ? t("Lücke im Kalender · {n} Min", { n: p.len ?? 5 }) : p.kind === "takt" ? t("Erinnerung (etwa)") : t("Erinnerung"), tone: "plan" as const })),
    ...busy.map((b) => ({ at: b.start, end: b.end, icon: Users, text: t("Termin"), tone: "busy" as const })),
    ...(lunch ? [{ at: lunch.start, end: lunch.end, icon: Coffee, text: t("Mittagspause"), tone: "lunch" as const }] : []),
    ...(inWork ? [{ at: now, icon: Play, text: t("Jetzt · seit {n} Min ohne Bewegung", { n: sitMin }), tone: "now" as const }] : []),
  ].sort((a, b) => a.at - b.at);
  return (
    <section className="mv-dl space-y-4 rounded-3xl border border-line bg-glass p-5" aria-labelledby="dl-h" data-tour="pl-day">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-[13rem] flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-foreground/70">{t("Dein Tag")}</p>
          <h2 id="dl-h" className="mt-0.5 text-lg font-semibold leading-snug" aria-live="polite">{status.replace(" · ", "\u00a0· ")}</h2>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" className="h-10 rounded-xl" onClick={onEdit}><Settings2 aria-hidden="true" />{t("Erinnerungen")}</Button>
          {!off && !blocked && <Button className="mv-cta h-10 rounded-xl" onClick={onStart}><span className="mv-shine" aria-hidden="true" /><Play aria-hidden="true" />{t("Jetzt 3 Min")}</Button>}
        </div>
      </div>

      <div className="mv-dl-line relative h-[76px] select-none" role="img"
        aria-label={t("Tageslinie {a} bis {b}: {d} erledigt, {p} geplant", { a: hm(start), b: hm(end), d: done.length, p: upcoming.length })}>
        <span className="mv-dl-track absolute inset-x-0 top-[38px] h-1.5 rounded-full" />
        {lunch && <span className="mv-dl-lunch absolute top-[30px] h-[22px] rounded-md" style={{ left: `${pct(lunch.start)}%`, width: `${Math.max(1, pct(lunch.end) - pct(lunch.start))}%` }} />}
        {busy.map((b, k) => <span key={k} className="mv-dl-busy absolute top-[30px] h-[22px] rounded-md" style={{ left: `${pct(b.start)}%`, width: `${Math.max(0.8, pct(b.end) - pct(b.start))}%` }} />)}
        {inWork && <span className="mv-dl-sit absolute top-[38px] h-1.5 rounded-full" style={{ left: `${pct(lastMove)}%`, width: `${Math.max(0, pct(now) - pct(lastMove))}%`, ["--sit" as string]: sitTone }} />}
        {hours.map((h) => (
          <span key={h} className="absolute top-[52px] -translate-x-1/2 text-[10px] tabular-nums text-foreground/60" style={{ left: `${pct(h)}%` }} data-odd={new Date(h).getHours() % 2 ? "" : undefined}>
            <span className="mx-auto mb-0.5 block h-1.5 w-px bg-foreground/30" />{new Date(h).getHours()}
          </span>
        ))}
        {planned.map((p, k) => <span key={`p${k}`} className={cn("mv-dl-dot is-plan absolute top-[33px] -translate-x-1/2", p.at === nextAt && "is-next", p.at < now && "is-past")} style={{ left: `${pct(p.at)}%` }} />)}
        {done.map((d, k) => <span key={`d${k}`} className="mv-dl-dot is-done absolute top-[31px] grid -translate-x-1/2 place-items-center" style={{ left: `${pct(d.at)}%` }}><Check className="size-3" strokeWidth={3} /></span>)}
        {inWork && (
          <span className="mv-dl-now absolute top-1 -translate-x-1/2" style={{ left: `${pct(now)}%` }}>
            <span className="block whitespace-nowrap rounded-full bg-foreground px-1.5 py-0.5 text-[10px] font-semibold text-background">{t("Jetzt")}</span>
            <span className="mx-auto block h-[34px] w-0.5 bg-foreground/70" />
          </span>
        )}
        {off && <span className="absolute inset-x-0 top-[26px] flex justify-center"><span className="flex items-center gap-1.5 rounded-full bg-sunken px-2.5 py-1 text-xs font-medium"><Moon className="size-3.5" aria-hidden="true" />{t("Auszeit")}</span></span>}
      </div>

      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-foreground/75" aria-hidden="true">
        <li className="flex items-center gap-1.5"><span className="mv-dl-dot is-done grid place-items-center" style={{ position: "static" }}><Check className="size-2.5" strokeWidth={3} /></span>{t("erledigt")}</li>
        <li className="flex items-center gap-1.5"><span className="mv-dl-dot is-plan" style={{ position: "static" }} />{t("geplant")}</li>
        <li className="flex items-center gap-1.5"><span className="mv-dl-busy inline-block h-2.5 w-4 rounded-sm" />{t("Termin")}</li>
        <li className="flex items-center gap-1.5"><span className="mv-dl-lunch inline-block h-2.5 w-4 rounded-sm" />{t("Mittag")}</li>
        <li className="flex items-center gap-1.5"><span className="inline-block h-1.5 w-4 rounded-full" style={{ background: sitTone }} />{t("sitzend seit der letzten Bewegung")}</li>
      </ul>

      {rows.length > 0 && (
        <details className="group rounded-2xl border border-line bg-sunken/40">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
            {t("Heute im Überblick")}<span className="text-xs text-foreground/70">{tn(rows.length, "{n} Eintrag", "{n} Einträge")}</span>
          </summary>
          <ol className="divide-y divide-line px-3 pb-1">
            {rows.map((r, k) => (
              <li key={k} className={cn("flex items-center gap-3 py-2 text-sm", r.tone === "now" && "font-semibold")}>
                <span className="w-[4.5rem] shrink-0 tabular-nums text-foreground/75">{hm(r.at)}{r.end ? `–${hm(r.end)}` : ""}</span>
                <r.icon className={cn("size-4 shrink-0", r.tone === "done" ? "text-primary" : r.tone === "plan" ? "text-[var(--mv-accent2)]" : "text-foreground/60")} aria-hidden="true" />
                <span className="min-w-0 flex-1">{r.text}</span>
              </li>
            ))}
          </ol>
        </details>
      )}
    </section>
  );
}
