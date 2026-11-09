// Gewichtsverlauf mit Ziellinie und Wochentrend (Studio › Fortschritt).
// Tempo-Orientierung: Abnehmen etwa 0,5–1 % des Körpergewichts pro Woche erhält Muskelmasse am besten (Helms 2014, JISSN 11:20);
// Aufbau etwa 0,25–0,5 % pro Woche hält den Fettzuwachs klein (Iraki 2019, Sports 7:154).
import { useId, useMemo, useState } from "react";
import { Scale, Target, TrendingDown, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eyebrow, Panel } from "@/components/movelet-ui";
import { locale, t } from "@/i18n";
import { todayKey } from "@/lib/gym-plan";
import type { BodyEntry } from "@/lib/gym-store";

const DAY = 864e5;
const f1 = (n: number) => (Math.round(n * 10) / 10).toLocaleString(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const toDate = (d: string) => new Date(`${d}T12:00:00`);

/** Trend in kg pro Woche aus den Messungen der letzten 28 Tage (lineare Regression); null bei zu wenigen Daten. */
export function weightTrend(pts: { x: number; y: number }[]): number | null {
  const last = pts[pts.length - 1]; if (!last) return null;
  const win = pts.filter((p) => p.x >= last.x - 28 * DAY);
  if (win.length < 2 || last.x - win[0].x < 6 * DAY) return null;
  const mx = win.reduce((a, p) => a + p.x, 0) / win.length, my = win.reduce((a, p) => a + p.y, 0) / win.length;
  const num = win.reduce((a, p) => a + (p.x - mx) * (p.y - my), 0), den = win.reduce((a, p) => a + (p.x - mx) ** 2, 0);
  return den ? (num / den) * 7 * DAY : null;
}

export function WeightPanel({ body, goalKg, onBody, onGoal }: { body: BodyEntry[]; goalKg?: number; onBody: (b: BodyEntry[]) => void; onGoal: () => void }) {
  const uid = useId();
  const pts = useMemo(() => body.filter((b) => b.weight && b.weight > 30).map((b) => ({ x: toDate(b.d).getTime(), y: b.weight!, d: b.d })).sort((a, b) => a.x - b.x), [body]);
  const [val, setVal] = useState("");
  const cur = pts[pts.length - 1];
  const trend = weightTrend(pts);
  const save = () => {
    const n = parseFloat(val.replace(",", "."));
    if (!Number.isFinite(n) || n < 35 || n > 250) return;
    const day = todayKey();
    const e = { ...body.find((b) => b.d === day), d: day, weight: Math.round(n * 10) / 10 };
    onBody([...body.filter((b) => b.d !== day), e].sort((a, b) => a.d.localeCompare(b.d)).slice(-200));
    setVal("");
  };

  // Ausschnitt: letzte 120 Tage
  const shown = cur ? pts.filter((p) => p.x >= cur.x - 120 * DAY) : [];
  const W = 600, H = 180, P = { l: 40, r: 12, t: 12, b: 24 };
  const ys = [...shown.map((p) => p.y), ...(goalKg ? [goalKg] : [])];
  const y0 = Math.floor(Math.min(...ys, Infinity) - 1), y1 = Math.ceil(Math.max(...ys, -Infinity) + 1);
  const x0 = shown[0]?.x ?? 0, x1 = Math.max(cur?.x ?? 1, x0 + 7 * DAY);
  const sx = (x: number) => P.l + ((x - x0) / (x1 - x0)) * (W - P.l - P.r);
  const sy = (y: number) => P.t + (1 - (y - y0) / Math.max(1, y1 - y0)) * (H - P.t - P.b);
  const path = shown.map((p, i) => `${i ? "L" : "M"}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(" ");
  const ticks = y1 - y0 > 0 ? [y0, Math.round((y0 + y1) / 2), y1] : [];

  const toGoal = cur && goalKg ? goalKg - cur.y : null;
  const eta = toGoal != null && trend && Math.sign(trend) === Math.sign(toGoal) && Math.abs(toGoal) > 0.3 ? Math.ceil(Math.abs(toGoal / trend)) : null;
  const pct = trend && cur ? (trend / cur.y) * 100 : null;
  const pace = pct == null ? null : pct < -1 ? t("Recht schnell – über 1 % pro Woche kostet leicht Muskelmasse. Etwas mehr essen oder Eiweiß hochhalten (1,6–2,2 g/kg).")
    : pct <= -0.5 ? t("Gutes Tempo zum Abnehmen (0,5–1 % pro Woche) – so bleibt die Muskelmasse am besten erhalten.")
      : pct > 0.5 ? t("Zügige Zunahme – für sauberen Aufbau reichen 0,25–0,5 % pro Woche.")
        : null;
  const summary = cur
    ? [t("Aktuell {kg} kg", { kg: f1(cur.y) }), trend != null ? t("Trend {d} kg pro Woche", { d: `${trend > 0 ? "+" : ""}${f1(trend)}` }) : t("Trend ab 2 Messungen über mindestens eine Woche"),
      goalKg ? (Math.abs(toGoal ?? 0) <= 0.3 ? t("Ziel {g} kg erreicht", { g: f1(goalKg) }) : eta ? t("Ziel {g} kg in etwa {w} Wochen", { g: f1(goalKg), w: eta }) : t("Ziel {g} kg", { g: f1(goalKg) })) : null].filter(Boolean).join(" · ")
    : t("Noch kein Gewicht eingetragen.");

  return (
    <Panel className="space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Eyebrow>{t("Körpergewicht")}</Eyebrow>
          <h3 id={`${uid}-t`} className="mt-1 flex items-center gap-2 text-lg font-semibold"><Scale className="size-5 text-primary" aria-hidden="true" />{t("Gewichtsverlauf")}</h3>
          <p id={`${uid}-d`} className="mt-1 text-sm text-foreground/80">{summary}</p>
        </div>
        <Button variant="outline" className="h-10" onClick={onGoal}><Target aria-hidden="true" />{goalKg ? t("Ziel ändern") : t("Ziel festlegen")}</Button>
      </div>

      {shown.length >= 2 ? (
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-labelledby={`${uid}-t ${uid}-d`}>
          <title>{t("Gewichtsverlauf")}</title>
          <desc>{summary}</desc>
          {ticks.map((v) => (
            <g key={v}>
              <line x1={P.l} x2={W - P.r} y1={sy(v)} y2={sy(v)} stroke="currentColor" strokeOpacity="0.1" />
              <text x={P.l - 6} y={sy(v) + 4} textAnchor="end" fontSize="11" fill="currentColor" fillOpacity="0.6">{v}</text>
            </g>
          ))}
          {goalKg && (
            <g>
              <line x1={P.l} x2={W - P.r} y1={sy(goalKg)} y2={sy(goalKg)} stroke="var(--mv-accent2)" strokeWidth="2" strokeDasharray="6 5" />
              <text x={W - P.r} y={sy(goalKg) - 5} textAnchor="end" fontSize="11" fontWeight="600" fill="var(--mv-accent2)">{t("Ziel {g} kg", { g: f1(goalKg) })}</text>
            </g>
          )}
          <path d={path} fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          {shown.map((p) => <circle key={p.d} cx={sx(p.x)} cy={sy(p.y)} r="3.5" fill="var(--primary)" />)}
          <text x={P.l} y={H - 6} fontSize="11" fill="currentColor" fillOpacity="0.6">{toDate(shown[0].d).toLocaleDateString(locale(), { day: "numeric", month: "short" })}</text>
          <text x={W - P.r} y={H - 6} textAnchor="end" fontSize="11" fill="currentColor" fillOpacity="0.6">{toDate(shown[shown.length - 1].d).toLocaleDateString(locale(), { day: "numeric", month: "short" })}</text>
        </svg>
      ) : (
        <p className="rounded-xl border border-dashed border-line px-3 py-4 text-center text-sm text-foreground/70">{t("Ab zwei Messungen erscheint hier deine Kurve. Am besten einmal pro Woche, morgens nach dem Aufstehen wiegen.")}</p>
      )}

      {pace && <p className="flex gap-2 text-sm text-foreground/85">{trend! < 0 ? <TrendingDown className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" /> : <TrendingUp className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />}{pace}</p>}

      <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <div className="min-w-0 flex-1 sm:max-w-48">
          <Label htmlFor={`${uid}-w`} className="text-xs">{t("Gewicht heute (kg)")}</Label>
          <Input id={`${uid}-w`} inputMode="decimal" className="mt-1 h-11" placeholder={cur ? f1(cur.y) : "80"} value={val} onChange={(e) => setVal(e.target.value)} />
        </div>
        <Button type="submit" className="h-11" disabled={!val.trim()}>{t("Eintragen")}</Button>
      </form>

      {pts.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer font-medium text-foreground/80">{t("Messwerte als Liste")}</summary>
          <table className="mt-2 w-full text-left text-sm">
            <caption className="sr-only">{t("Gewichtsverlauf")}</caption>
            <thead><tr className="text-xs text-foreground/65"><th scope="col" className="py-1 font-medium">{t("Datum")}</th><th scope="col" className="py-1 text-right font-medium">{t("Gewicht")}</th></tr></thead>
            <tbody>
              {[...pts].reverse().slice(0, 12).map((p) => (
                <tr key={p.d} className="border-t border-line"><td className="py-1.5">{toDate(p.d).toLocaleDateString(locale(), { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</td><td className="py-1.5 text-right tabular-nums">{f1(p.y)} kg</td></tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
      <p className="text-[11px] text-foreground/60">{t("Tagesschwankungen von 1–2 kg sind normal (Wasser, Salz, Verdauung) – aussagekräftig ist der Trend über Wochen.")}</p>
    </Panel>
  );
}
