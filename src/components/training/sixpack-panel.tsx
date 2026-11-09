// Sixpack-Check: Phase, Wochenziel, Bauch-Sätze und Taillenumfang über die Zeit – mit ehrlicher Einordnung.
import { useEffect, useMemo, useState } from "react";
import { Ruler, Shield, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eyebrow, Panel } from "@/components/movelet-ui";
import { t, locale } from "@/i18n";
import { cn } from "@/lib/utils";
import { sixpackStatus, weeklySets, type GymSession } from "@/lib/gym-gen";
import type { BodyEntry } from "@/lib/gym-store";

const num = (v: string) => { const n = parseFloat(v.replace(",", ".")); return Number.isFinite(n) && n > 0 ? n : undefined; };
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const f1 = (n: number) => n.toLocaleString(locale(), { maximumFractionDigits: 1 });

/** Taillen-Trend: Veränderung zum Eintrag vor etwa 4 Wochen (oder zum ersten). */
export function waistTrend(body: BodyEntry[]) {
  const w = body.filter((b) => b.waist != null).sort((a, b) => a.d.localeCompare(b.d));
  if (!w.length) return null;
  const last = w[w.length - 1];
  const cut = new Date(last.d).getTime() - 28 * 864e5;
  const ref = [...w].reverse().find((b) => new Date(b.d).getTime() <= cut) ?? w[0];
  return { last: last.waist!, delta: ref === last ? null : last.waist! - ref.waist!, since: ref.d, points: w.slice(-12) };
}

export function SixpackPanel({ sessions, body, heightCm, onBody, onHeight, onStart }: {
  sessions: GymSession[]; body: BodyEntry[]; heightCm?: number; onBody: (b: BodyEntry[]) => void; onHeight: (h?: number) => void; onStart: () => void;
}) {
  const st = useMemo(() => sixpackStatus(sessions), [sessions]);
  const sets = Math.round(weeklySets(sessions).rumpf);
  const trend = useMemo(() => waistTrend(body), [body]);
  const today = body.find((b) => b.d === dayKey());
  const [waist, setWaist] = useState(today?.waist ? String(today.waist).replace(".", ",") : "");
  const [weight, setWeight] = useState(today?.weight ? String(today.weight).replace(".", ",") : "");
  const [h, setH] = useState(heightCm ? String(heightCm) : "");
  // Größe ist dieselbe wie in Profil › Über dich – Änderungen dort hier übernehmen
  useEffect(() => { setH(heightCm ? String(heightCm) : ""); }, [heightCm]);
  const save = () => {
    const e: BodyEntry = { d: dayKey(), waist: num(waist), weight: num(weight) };
    if (e.waist == null && e.weight == null) return;
    onBody([...body.filter((b) => b.d !== e.d), e].sort((a, b) => a.d.localeCompare(b.d)).slice(-200));
  };
  const whtr = trend && heightCm ? trend.last / heightCm : null;
  const pts = trend?.points ?? [];
  const lo = Math.min(...pts.map((p) => p.waist!)), hi = Math.max(...pts.map((p) => p.waist!));
  const path = pts.length > 1 ? pts.map((p, k) => `${k ? "L" : "M"}${(k / (pts.length - 1)) * 200},${hi === lo ? 30 : 6 + ((hi - p.waist!) / (hi - lo)) * 48}`).join(" ") : "";
  const weekOk = st.week >= 2;
  return (
    <Panel className="p-5" data-tour="tr-sixpack">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Eyebrow>{t("Sixpack-Check")}</Eyebrow>
          <h3 className="mt-1 flex items-center gap-2 text-lg font-semibold"><Shield className="size-5 text-primary" aria-hidden="true" />{t("Phase {p} von 3", { p: st.phase })}</h3>
          <p className="mt-1 text-sm text-foreground/75">{st.phase < 3 ? t("Noch {n} Bauch-Einheiten bis Phase {p} – dann schwerere Varianten und mehr Sätze.", { n: st.toNext, p: st.phase + 1 }) : t("Höchste Phase: schwere Varianten, Zusatzgewicht, 4 Sätze.")}</p>
        </div>
        <Button onClick={onStart}>{t("Sixpack-Einheit erstellen")}</Button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-line bg-sunken p-3">
          <p className="text-xs text-foreground/70">{t("Bauch-Einheiten (7 Tage)")}</p>
          <p className={cn("text-2xl font-semibold tabular-nums", weekOk && "text-primary")}>{st.week}<span className="text-sm font-normal text-foreground/60"> / 2–3</span></p>
          <p className="text-[11px] text-foreground/65">{st.hoursSince != null && st.hoursSince < 44 ? t("Erholung: nächste Einheit in {h} h", { h: Math.ceil(48 - st.hoursSince) }) : t("Bereit für die nächste Einheit")}</p>
        </div>
        <div className="rounded-2xl border border-line bg-sunken p-3">
          <p className="text-xs text-foreground/70">{t("Harte Rumpf-Sätze (7 Tage)")}</p>
          <p className={cn("text-2xl font-semibold tabular-nums", sets >= 10 && "text-primary")}>{sets}<span className="text-sm font-normal text-foreground/60"> / 10–16</span></p>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (sets / 16) * 100)}%` }} /></div>
        </div>
        <div className="rounded-2xl border border-line bg-sunken p-3">
          <p className="text-xs text-foreground/70">{t("Taillenumfang")}</p>
          <p className="text-2xl font-semibold tabular-nums">{trend ? `${f1(trend.last)} cm` : "–"}</p>
          <p className="text-[11px] text-foreground/65">{trend?.delta != null ? t("{d} cm seit {s}", { d: `${trend.delta > 0 ? "+" : ""}${f1(trend.delta)}`, s: new Date(trend.since).toLocaleDateString(locale(), { day: "numeric", month: "short" }) }) : t("Wöchentlich messen zeigt den Trend")}</p>
        </div>
      </div>

      {path && (
        <svg viewBox="0 0 200 60" className="mt-3 h-16 w-full" role="img" aria-label={t("Verlauf Taillenumfang, letzte {n} Messungen", { n: pts.length })} preserveAspectRatio="none">
          <path d={path} fill="none" stroke="var(--primary)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
      )}

      <div className="mt-4 rounded-2xl border border-line p-3">
        <p className="flex items-center gap-2 text-sm font-semibold"><Ruler className="size-4" aria-hidden="true" />{t("Heute messen")}</p>
        <p className="mt-0.5 text-xs text-foreground/70">{t("Morgens vor dem Frühstück, auf Höhe des Bauchnabels, nach entspanntem Ausatmen. Einmal pro Woche reicht.")}</p>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
          <div><Label htmlFor="sp-waist" className="text-xs">{t("Taille (cm)")}</Label><Input id="sp-waist" inputMode="decimal" value={waist} onChange={(e) => setWaist(e.target.value)} placeholder="84,5" /></div>
          <div><Label htmlFor="sp-weight" className="text-xs">{t("Gewicht (kg, optional)")}</Label><Input id="sp-weight" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="78" /></div>
          <div><Label htmlFor="sp-height" className="text-xs">{t("Größe (cm, wie im Profil)")}</Label><Input id="sp-height" inputMode="numeric" value={h} onChange={(e) => setH(e.target.value)} onBlur={() => { const n = num(h); onHeight(n && n > 120 && n < 230 ? n : undefined); }} placeholder="180" /></div>
          <Button className="col-span-2 sm:col-span-1" onClick={save} disabled={num(waist) == null && num(weight) == null}>{today ? t("Aktualisieren") : t("Eintragen")}</Button>
        </div>
        {whtr != null && (
          <p className="mt-2 text-xs">
            {t("Taille-zu-Größe: {r}", { r: whtr.toFixed(2).replace(".", locale().startsWith("de") ? "," : ".") })} · <span className={whtr < 0.5 ? "text-primary" : "text-warn"}>{whtr < 0.5 ? t("im empfohlenen Bereich (unter 0,5)") : t("Empfehlung: unter 0,5")}</span>
          </p>
        )}
        {body.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-1.5" aria-label={t("Letzte Messungen")}>
            {body.slice(-6).reverse().map((b) => (
              <li key={b.d} className="flex items-center gap-1 rounded-full border border-line bg-sunken py-0.5 pl-2.5 pr-0.5 text-xs tabular-nums">
                {new Date(b.d).toLocaleDateString(locale(), { day: "numeric", month: "short" })}: {b.waist != null ? `${f1(b.waist)} cm` : ""}{b.waist != null && b.weight != null ? " · " : ""}{b.weight != null ? `${f1(b.weight)} kg` : ""}
                <Button variant="ghost" size="icon" className="size-9" aria-label={t("Messung löschen")} onClick={() => onBody(body.filter((x) => x.d !== b.d))}><Trash2 className="size-3" aria-hidden="true" /></Button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="mt-3 text-xs text-foreground/70">{t("Ehrlich eingeordnet: Bauchübungen machen die Muskeln stärker und dicker, verbrennen aber kein Fett gezielt am Bauch (Vispute 2011). Sichtbar wird das Sixpack meist erst bei niedrigem Körperfett – dafür zählen ein leichtes Kaloriendefizit, viel Eiweiß, Schlaf und Ganzkörpertraining. Der Taillenumfang zeigt den Fortschritt besser als die Waage.")}</p>
    </Panel>
  );
}
