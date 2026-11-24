// Wochenband (Welle 8 „Klarheit“): die Woche als Bild – je Tag eine Säule mit den Pausen, die Tageszielmarke,
// heute hervorgehoben, Auszeit-Tage mit Mond. Ersetzt Zahlenkolonnen durch etwas, das man auf einen Blick liest.
import { Moon } from "lucide-react";
import { isOffDay, readAuszeiten } from "@/lib/auszeit";
import { locale, t } from "@/i18n";
import { cn } from "@/lib/utils";

export function WeekBand({ dates, dayGoal, workdays, now = new Date(), className }: {
  /** Zeitpunkte der abgeschlossenen Pausen dieser Woche */ dates: string[];
  dayGoal: number; /** Arbeitstage als JS-Wochentage (0 = So … 6 = Sa) */ workdays: number[]; now?: Date; className?: string;
}) {
  const start = new Date(now); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const off = readAuszeiten();
  const days = Array.from({ length: 7 }, (_, k) => {
    const d = new Date(start); d.setDate(start.getDate() + k);
    const n = dates.filter((x) => { const y = new Date(x); return y.getFullYear() === d.getFullYear() && y.getMonth() === d.getMonth() && y.getDate() === d.getDate(); }).length;
    return { d, n, today: d.toDateString() === now.toDateString(), future: d > now && d.toDateString() !== now.toDateString(), work: workdays.includes(d.getDay()), off: isOffDay(d, off) };
  });
  const scale = Math.max(dayGoal, ...days.map((x) => x.n), 1);
  const wd = (d: Date) => d.toLocaleDateString(locale(), { weekday: "short" }).replace(".", "");
  const summary = days.map((x) => `${wd(x.d)} ${x.n}${x.today ? ` (${t("heute")})` : ""}${x.off ? ` (${t("Auszeit")})` : ""}`).join(", ");
  return (
    <figure className={cn("mv-weekband", className)}>
      <div className="grid h-28 grid-cols-7 items-end gap-1.5" role="img" aria-label={t("Pausen je Tag diese Woche: {list}. Tagesziel {n}.", { list: summary, n: dayGoal })}>
        {days.map((x, k) => (
          <div key={k} className="flex h-full flex-col items-center justify-end gap-1">
            <span className={cn("h-4 text-[11px] font-semibold tabular-nums", x.n >= dayGoal ? "text-primary" : "text-foreground/80")}>{x.n || ""}</span>
            <div className={cn("relative w-full max-w-8 flex-1 overflow-hidden rounded-lg", x.work ? "bg-track" : "bg-track/50", x.today && "ring-2 ring-primary/70 ring-offset-1 ring-offset-background")}>
              {/* Tageszielmarke */}
              {x.work && <span className="absolute inset-x-0 border-t border-dashed border-foreground/35" style={{ bottom: `${(dayGoal / scale) * 100}%` }} aria-hidden="true" />}
              {x.n > 0 && <span className={cn("mv-col-grow absolute inset-x-0 bottom-0 rounded-lg", x.n >= dayGoal ? "bg-primary shadow-[0_0_14px_-2px_var(--primary)]" : "bg-primary/70")} style={{ height: `${(x.n / scale) * 100}%`, ["--k" as string]: k }} />}
              {x.off && x.n === 0 && <Moon className="absolute left-1/2 top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 text-[var(--mv-accent2)]" aria-hidden="true" />}
            </div>
            <span className={cn("text-[11px]", x.today ? "font-bold text-primary" : x.future ? "text-foreground/70" : "text-foreground/80")}>{wd(x.d)}</span>
          </div>
        ))}
      </div>
      <figcaption className="mt-1.5 flex items-center gap-2 text-[11px] text-foreground/70"><span className="w-4 border-t border-dashed border-foreground/50" aria-hidden="true" />{t("Tagesziel {n}", { n: dayGoal })}</figcaption>
    </figure>
  );
}
