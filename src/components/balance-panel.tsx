// Balance-Bereich: Belastung · Erholung · Schlaf als drei Ringe plus Tagesverlauf.
// Ruhig und schlank (Bevel-Idee): eine Zahl je Ring, ein Satz, ein Verlauf – keine Tabellen.
import { useMemo } from "react";
import { Panel } from "@/components/movelet-ui";
import { t } from "@/i18n";
import { balanceDays, balanceVerdict, averageOf, type BalanceScore } from "@/lib/balance";
import type { GymSession } from "@/lib/gym-gen";
import type { Readiness } from "@/lib/gym-plan";
import type { CheckIn } from "@/data/checkin";

const COLOR = { strain: "var(--primary)", recovery: "var(--mv-rec-ok)", sleep: "var(--mv-accent2)" } as const;

function Ring({ value, label, color, size = 64 }: { value: number | null; label: string; color: string; size?: number }) {
  const r = 26, c = 2 * Math.PI * r;
  const frac = value == null ? 0 : Math.max(0, Math.min(1, value / 100));
  return (
    <div className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 64 64" width={size} height={size} className="-rotate-90" role="img" aria-label={`${label}: ${value ?? "–"} von 100`}>
        <circle cx="32" cy="32" r={r} fill="none" stroke={color} strokeOpacity="0.16" strokeWidth="6" />
        <circle cx="32" cy="32" r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - frac)} />
      </svg>
      <span className="text-lg font-semibold tabular-nums leading-none">{value ?? "–"}</span>
      <span className="text-[11px] font-medium uppercase tracking-wider text-foreground/70">{label}</span>
    </div>
  );
}

function Bar({ score, label }: { score: BalanceScore; label: string }) {
  return (
    <div className="flex items-center gap-2" title={label}>
      <span className="w-24 shrink-0 truncate text-[11px] text-foreground/70">{label}</span>
      <span className="relative h-2 flex-1 overflow-hidden rounded-full bg-sunken">
        {score.value != null && <span className="absolute inset-y-0 left-0 rounded-full bg-primary/70" style={{ width: `${score.value}%` }} />}
      </span>
      <span className="w-8 shrink-0 text-right text-[11px] tabular-nums text-foreground/75">{score.value ?? "–"}</span>
    </div>
  );
}

export function BalancePanel({ sessions, breaks, readiness, checkins, external, days = 14 }: {
  sessions: GymSession[];
  breaks: { at: string; minutes: number }[];
  readiness: (Readiness | undefined)[];
  checkins?: CheckIn[];
  external?: { at: string; minutes: number; intensity?: number; name?: string; source?: string }[];
  days?: number;
}) {
  const list = useMemo(() => balanceDays({ sessions, breaks, readiness, checkins, external }, days), [sessions, breaks, readiness, checkins, external, days]);
  const today = list[0];
  const verdict = balanceVerdict(today);
  const avg = {
    strain: averageOf(list, (d) => d.strain),
    recovery: averageOf(list, (d) => d.recovery),
    sleep: averageOf(list, (d) => d.sleep),
  };
  const hasAny = avg.strain.n > 0 || avg.recovery.n > 0 || avg.sleep.n > 0;

  if (!hasAny) {
    return (
      <Panel className="space-y-2 p-5">
        <h3 className="text-base font-semibold">{t("Balance")}</h3>
        <p className="text-sm text-foreground/80">{t("Sobald du eine Pause machst, trainierst oder deine Tagesform angibst, entsteht hier dein Verlauf aus Belastung, Erholung und Schlaf.")}</p>
      </Panel>
    );
  }

  return (
    <Panel className="space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-semibold">{t("Balance")}</h3>
          <p className="text-sm text-foreground/80">{t(verdict.key)}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-around gap-4">
        <Ring value={today.strain.value} label={t("Belastung")} color={COLOR.strain} />
        <Ring value={today.recovery.value} label={t("Erholung")} color={COLOR.recovery} />
        <Ring value={today.sleep.value} label={t("Schlaf")} color={COLOR.sleep} />
      </div>

      <div className="space-y-1.5">
        {list.slice(0, 7).reverse().map((d) => (
          <div key={d.day} className="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-2">
            <span className="text-[11px] tabular-nums text-foreground/65">{d.day.slice(5)}</span>
            <div className="space-y-1">
              <Bar score={d.strain} label={t("Belastung")} />
            </div>
          </div>
        ))}
      </div>

      <p className="text-xs text-foreground/70">
        {t("Mittel über {n} Tage: Belastung {a} · Erholung {b} · Schlaf {c}", {
          n: Math.max(avg.strain.n, avg.recovery.n, avg.sleep.n),
          a: avg.strain.value ?? "–", b: avg.recovery.value ?? "–", c: avg.sleep.value ?? "–",
        })}
      </p>
      <p className="text-[11px] text-foreground/60">
        {t("Aus deinen Pausen, Einheiten, Tagesform und Check-ins – eine Orientierung, kein Messwert.")}
        {external && external.length > 0 ? ` ${t("Externe Aktivitäten (Strava/Garmin): {n}.", { n: external.length })}` : ""}
      </p>
    </Panel>
  );
}
