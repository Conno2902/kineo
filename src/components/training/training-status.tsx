// Kompakter Trainingsstatus für „Heute“: Erholung je Muskel, Block-Phase, nächster Studio-Termin, Trainingswoche.
import { ChevronRight, Dumbbell } from "lucide-react";
import { t, tn, getLang, locale } from "@/i18n";
import { cn } from "@/lib/utils";
import { MUSCLE_LABEL, type Muscle } from "@/data/gym";
import type { GymSession } from "@/lib/gym-gen";
import { levelLabel, REC_COLOR, useRecovery } from "@/lib/recovery";
import { blockPhase, gymWeek, nextGymEvent, type Block } from "@/lib/gym-plan";

const SHOW: Muscle[] = ["brust", "ruecken", "schultern", "quadrizeps", "beinbeuger", "gesaess", "rumpf"];

export function TrainingStatus({ sessions, block, events, onOpen, bare }: { sessions: GymSession[]; block?: Block; events?: Record<string, string>; onOpen: () => void;
  /** In einer aufklappbaren Karte: ohne eigenen Rahmen und ohne Kopfzeile (die zeigt die Karte) */ bare?: boolean }) {
  const rec = useRecovery(sessions);
  const ph = blockPhase(block);
  const wk = gymWeek(sessions);
  const next = nextGymEvent(events);
  if (!sessions.length && !block && !next) return null;
  const lbl = (m: Muscle) => MUSCLE_LABEL[m][getLang() === "en" ? 1 : 0];
  return (
    <button type="button" onClick={onOpen} data-tour={bare ? undefined : "gym-status"}
      className={cn("mv-train mv-press group flex w-full flex-wrap items-center gap-x-5 gap-y-3 text-left focus-visible:outline-2 focus-visible:outline-ring",
        bare ? "rounded-2xl p-1" : "rounded-3xl border border-line bg-glass p-4 md:p-5")}>
      <span className={cn("flex min-w-0 items-center gap-3", bare && "hidden")}>
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary/15 text-primary" aria-hidden="true"><Dumbbell className="size-5" /></span>
        <span className="min-w-0">
          <span className="block text-xs uppercase tracking-wider text-foreground/65">{t("Training")}</span>
          <span className="block font-semibold">{tn(wk.count, "{n} Workout · {s} Sätze diese Woche", "{n} Workouts · {s} Sätze diese Woche", { s: wk.sets })}</span>
        </span>
      </span>
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5" aria-label={t("Erholung je Muskelgruppe")}>
        {SHOW.map((m) => {
          const r = rec.muscles[m];
          return (
            <span key={m} className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px]", r.level === "frisch" ? "border-line bg-sunken" : "border-[var(--rc)]/60 bg-[var(--rc)]/12")}
              style={{ ["--rc" as string]: REC_COLOR[r.level] }}>
              <span className="size-1.5 rounded-full" style={{ background: REC_COLOR[r.level] }} aria-hidden="true" />
              {lbl(m)}<span className="sr-only">: {levelLabel(r.level)} ({r.pct} %)</span>
            </span>
          );
        })}
      </span>
      <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground/80">
        {ph && <span><span className="text-foreground/60">{t("Block")}:</span> <span className="font-semibold">{ph.label}</span> {ph.week}/{ph.total}</span>}
        {next && <span><span className="text-foreground/60">{t("Nächstes Workout")}:</span> <span className="font-semibold">{new Date(next).toLocaleString(locale(), { weekday: "short", hour: "2-digit", minute: "2-digit" })}</span></span>}
        <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
    </button>
  );
}
