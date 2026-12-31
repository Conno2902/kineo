// Profil › Über dich: eine Stelle für Geschlecht, Alter, Größe, Gewicht, Taille, Ruhepuls und Alltagsaktivität.
// Büro (Kalorien der Pausen), Studio (Kalorien, Normwerte im Leistungs-Check, Pulszonen) und die Bilder lesen von hier.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Activity, Check, Flame, HeartPulse, Ruler, Scale, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Panel, Segmented } from "@/components/movelet-ui";
import { locale, t } from "@/i18n";
import { cn } from "@/lib/utils";
import { todayKey } from "@/lib/gym-plan";
import type { GymStore } from "@/lib/gym-store";
import type { Sex } from "@/lib/gym-tests";
import { bmi, bmiClass, bmr, hrMax, hrZones, PAL, personOf, tdee, whtr } from "@/lib/person";
import { useLocalName } from "@/lib/local-name";

const num = (v: string) => { const n = parseFloat(v.replace(",", ".")); return Number.isFinite(n) ? n : undefined; };
const f1 = (n?: number) => (n == null ? "" : String(Math.round(n * 10) / 10).replace(".", ","));
const YEAR = new Date().getFullYear();

type Draft = { sex: Sex | "x"; year: string; height: string; weight: string; waist: string; rest: string; goal: string; activity: 1 | 2 | 3 | 4 };

export function PersonProfile({ gym, setGym }: { gym: GymStore; setGym: (fn: (g: GymStore) => GymStore) => void }) {
  const [ownName, setOwnName] = useLocalName();
  const me = useMemo(() => personOf(gym), [gym]);
  const fromGym = (): Draft => ({
    sex: me.sex ?? "x", year: gym.profile?.birthYear ? String(gym.profile.birthYear) : me.age ? String(YEAR - me.age) : "",
    height: me.heightCm ? String(me.heightCm) : "", weight: f1(me.kg), waist: f1(me.waist), rest: me.restHr ? String(me.restHr) : "",
    goal: f1(me.goalKg), activity: me.activity ?? 1,
  });
  const [d, setD] = useState<Draft>(fromGym);
  const [saved, setSaved] = useState(false);
  // Änderungen von anderer Stelle (Leistungs-Check, Sixpack-Messung, Geräte-Sync) übernehmen
  const sig = JSON.stringify(fromGym());
  useEffect(() => { setD(JSON.parse(sig) as Draft); }, [sig]);
  const set = (p: Partial<Draft>) => { setD((x) => ({ ...x, ...p })); setSaved(false); };

  const errs: Partial<Record<keyof Draft, string>> = {};
  const y = num(d.year), h = num(d.height), w = num(d.weight), wa = num(d.waist), r = num(d.rest), g = num(d.goal);
  if (d.year && (!y || y < YEAR - 100 || y > YEAR - 14)) errs.year = t("Bitte ein Jahr zwischen {a} und {b}.", { a: YEAR - 100, b: YEAR - 14 });
  if (d.height && (!h || h < 120 || h > 230)) errs.height = t("Bitte 120–230 cm.");
  if (d.weight && (!w || w < 35 || w > 250)) errs.weight = t("Bitte 35–250 kg.");
  if (d.waist && (!wa || wa < 50 || wa > 180)) errs.waist = t("Bitte 50–180 cm.");
  if (d.rest && (!r || r < 35 || r > 110)) errs.rest = t("Bitte 35–110 Schläge/Min.");
  if (d.goal && (!g || g < 35 || g > 250)) errs.goal = t("Bitte 35–250 kg.");
  const dirty = JSON.stringify(d) !== sig;
  const ok = Object.keys(errs).length === 0;

  const save = () => {
    if (!ok) return;
    setGym((x) => {
      const prevW = personOf(x).kg, prevWaist = personOf(x).waist;
      let body = x.body ?? [];
      const wChanged = w != null && Math.abs(w - (prevW ?? 0)) > 0.05;
      const waChanged = wa != null && Math.abs(wa - (prevWaist ?? 0)) > 0.05;
      if (wChanged || waChanged) {
        const day = todayKey();
        const cur = body.find((b) => b.d === day) ?? { d: day };
        const e = { ...cur, ...(wChanged ? { weight: w } : {}), ...(waChanged ? { waist: wa } : {}) };
        body = [...body.filter((b) => b.d !== day), e].sort((a, b) => a.d.localeCompare(b.d)).slice(-200);
      }
      return {
        ...x, body, heightCm: h ? Math.round(h) : undefined,
        profile: { ...x.profile, sex: d.sex === "x" ? undefined : d.sex, birthYear: y ? Math.round(y) : undefined, age: y ? YEAR - Math.round(y) : undefined,
          weight: w ?? x.profile?.weight, restHr: r ? Math.round(r) : undefined, goalKg: g, activity: d.activity },
      };
    });
    setSaved(true);
  };

  // Vorschau der Kennzahlen aus dem Entwurf (live beim Tippen)
  const live = { ...me, sex: d.sex === "x" ? undefined : d.sex, age: y && !errs.year ? YEAR - y : undefined, heightCm: !errs.height ? h : undefined,
    kg: !errs.weight ? w : undefined, waist: !errs.waist ? wa : undefined, restHr: !errs.rest ? r : undefined, activity: d.activity };
  const b = bmr(live), td = tdee(live), bm = bmi(live), wh = whtr(live), mx = hrMax(live), zones = hrZones(live);
  const count = [live.sex, live.age, live.heightCm, live.kg].filter(Boolean).length;

  const field = (id: keyof Draft, label: string, unit: string, ph: string, mode: "numeric" | "decimal", hint?: string) => (
    <div className="min-w-0">
      <Label htmlFor={`me-${id}`} className="text-sm">{label}</Label>
      <div className="relative mt-1.5">
        <Input id={`me-${id}`} inputMode={mode} value={d[id] as string} placeholder={ph} aria-invalid={!!errs[id]} aria-describedby={errs[id] ? `me-${id}-err` : hint ? `me-${id}-hint` : undefined}
          onChange={(e) => set({ [id]: e.target.value } as Partial<Draft>)} className={cn("h-11 bg-sunken pr-14 text-base tabular-nums", errs[id] && "border-danger-fg")} />
        <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-sm text-foreground/60">{unit}</span>
      </div>
      {errs[id] ? <p id={`me-${id}-err`} className="mt-1 text-xs text-danger-fg">{errs[id]}</p> : hint ? <p id={`me-${id}-hint`} className="mt-1 text-xs text-foreground/65">{hint}</p> : null}
    </div>
  );

  return (
    <Panel className="p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary/15 text-primary" aria-hidden="true"><UserRound className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-semibold">{t("Deine Körperdaten")}</h3>
          <p className="text-sm text-foreground/75">{t("Einmal eintragen – Büro und Studio rechnen damit: Kalorien, Normwerte im Leistungs-Check, Pulszonen und die Person auf den Bildern.")}</p>
        </div>
        <div className="flex items-center gap-2" role="status" aria-label={t("{n} von 4 Grundangaben", { n: count })}>
          <span className="flex gap-1" aria-hidden="true">{[0, 1, 2, 3].map((i) => <span key={i} className={cn("h-2 w-5 rounded-full", i < count ? "bg-primary" : "bg-track")} />)}</span>
          <span className="text-xs font-semibold tabular-nums text-foreground/75">{count}/4</span>
        </div>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="pp-name">{t("Dein Name (optional)")}</Label>
            <Input id="pp-name" value={ownName} onChange={(e) => setOwnName(e.target.value)} placeholder={t("Wie soll Kineo dich ansprechen?")} autoComplete="given-name" maxLength={40} />
            <p className="text-xs text-foreground/70">{t("Nur für die Begrüßung, bleibt auf diesem Gerät, wird nicht abgeglichen.")}</p>
          </div>
          <Segmented label={t("Geschlecht")} value={d.sex} onChange={(v) => set({ sex: v })}
            options={[{ value: "w", label: t("Frau") }, { value: "m", label: t("Mann") }, { value: "x", label: t("Keine Angabe") }]} />
          <div className="grid grid-cols-2 gap-3">
            {field("year", t("Geburtsjahr"), y && !errs.year ? `${YEAR - y} J.` : "", "1988", "numeric")}
            {field("height", t("Größe"), "cm", "180", "numeric")}
            {field("weight", t("Gewicht"), "kg", "80", "decimal", me.kgAt ? t("Zuletzt am {d}", { d: new Date(me.kgAt).toLocaleDateString(locale(), { day: "numeric", month: "short" }) }) : undefined)}
            {field("waist", t("Taille (optional)"), "cm", "86", "decimal", t("Auf Nabelhöhe, entspannt ausatmen"))}
            {field("rest", t("Ruhepuls (optional)"), "/min", "60", "numeric", t("Morgens im Liegen messen"))}
            {field("goal", t("Zielgewicht (optional)"), "kg", "", "decimal")}
          </div>
          <fieldset className="min-w-0">
            <legend className="mb-2 text-sm font-medium">{t("Alltag außerhalb des Trainings")}</legend>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {([1, 2, 3, 4] as const).map((k) => (
                <button key={k} type="button" aria-pressed={d.activity === k} onClick={() => set({ activity: k })}
                  className={cn("mv-press min-h-11 rounded-xl border px-3 py-2 text-left text-sm", d.activity === k ? "border-primary bg-primary/10" : "border-line bg-sunken")}>
                  <span className="block font-semibold">{t(PAL[k].label)}</span><span className="block text-xs text-foreground/70">{t(PAL[k].hint)}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <div className="flex flex-wrap items-center gap-3">
            <Button className="h-11 rounded-xl" disabled={!dirty || !ok} onClick={save}><Check aria-hidden="true" />{t("Speichern")}</Button>
            {dirty && <Button variant="ghost" className="h-11" onClick={() => { setD(JSON.parse(sig) as Draft); }}>{t("Verwerfen")}</Button>}
            <span role="status" className="text-sm text-foreground/70">{saved && !dirty ? t("Gespeichert – gilt jetzt in Büro und Studio.") : dirty ? t("Nicht gespeichert") : ""}</span>
          </div>
          <p className="text-xs text-foreground/65">{t("Gewicht und Taille landen zusätzlich als Messung von heute im Verlauf (Studio › Fortschritt). Die Daten bleiben auf deinem Gerät bzw. in deiner OneDrive-Sync-Datei.")}</p>
        </div>

        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-foreground/80">{t("Was Kineo daraus berechnet")}</h4>
          <dl className="grid grid-cols-2 gap-2">
            <Stat icon={<Flame className="size-4" />} k={t("Grundumsatz")} v={b ? `${b.toLocaleString(locale())} kcal` : "–"} s={b ? t("pro Tag in Ruhe") : t("braucht Alter, Größe, Gewicht")} />
            <Stat icon={<Activity className="size-4" />} k={t("Tagesbedarf")} v={td ? `≈ ${td.toLocaleString(locale())} kcal` : "–"} s={td ? t("ohne Training, mit deinem Alltag") : t("braucht Alter, Größe, Gewicht")} />
            <Stat icon={<Scale className="size-4" />} k="BMI" v={bm ? f1(bm) : "–"} s={bm ? t(bmiClass(bm)) : t("braucht Größe und Gewicht")} />
            <Stat icon={<Ruler className="size-4" />} k={t("Taille/Größe")} v={wh ? wh.toFixed(2).replace(".", ",") : "–"} s={wh ? (wh < 0.5 ? t("unter 0,5 – günstig") : t("ab 0,5 erhöhtes Risiko")) : t("braucht Taille und Größe")} />
          </dl>
          {zones && mx && (
            <div className="rounded-2xl border border-line bg-sunken p-3">
              <p className="flex items-center gap-2 text-sm font-semibold"><HeartPulse className="size-4 text-primary" aria-hidden="true" />{t("Pulszonen")} <span className="font-normal text-foreground/70">· {t("max. ≈ {n}/min", { n: mx })}{live.restHr ? ` · ${t("Ruhe {n}/min", { n: live.restHr })}` : ""}</span></p>
              <ul className="mt-2 space-y-1">
                {zones.map((z) => (
                  <li key={z.z} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-2 text-xs">
                    <span className="grid size-6 place-items-center rounded-md bg-primary text-[11px] font-bold text-primary-foreground" style={{ opacity: 0.35 + z.z * 0.13 }}>{z.z}</span>
                    <span className="min-w-0"><b className="font-semibold">{t(z.label)}</b> <span className="text-foreground/65">· {t(z.use)}</span></span>
                    <span className="font-semibold tabular-nums">{z.lo}–{z.hi}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[11px] text-foreground/60">{live.restHr ? t("Nach Karvonen (Herzfrequenzreserve), Maximalpuls nach Tanaka 2001.") : t("In % vom Maximalpuls (Tanaka 2001). Mit Ruhepuls werden die Zonen persönlicher.")}</p>
            </div>
          )}
          <p className="text-[11px] leading-snug text-foreground/60">
            {count === 4 ? t("Kalorien rechnet Kineo jetzt mit deinem Grundumsatz statt pauschal mit dem Körpergewicht (korrigierte MET-Werte, Byrne 2005; Compendium 2024) – Spanne etwa ±15 %.") : t("Mit allen vier Grundangaben rechnet Kineo Kalorien mit deinem Grundumsatz (Mifflin-St Jeor) statt pauschal – genauer, Spanne etwa ±15 % statt ±20 %.")}
            {" "}{t("Orientierungswerte, keine Diagnose.")}
          </p>
        </div>
      </div>
    </Panel>
  );
}

function Stat({ icon, k, v, s }: { icon: ReactNode; k: string; v: string; s: string }) {
  return (
    <div className="min-w-0 rounded-2xl border border-line bg-sunken p-3">
      <dt className="flex items-center gap-1.5 text-xs text-foreground/70"><span className="text-primary" aria-hidden="true">{icon}</span>{k}</dt>
      <dd className="mt-1 text-lg font-semibold tabular-nums">{v}</dd>
      <dd className="text-[11px] leading-snug text-foreground/65">{s}</dd>
    </div>
  );
}
