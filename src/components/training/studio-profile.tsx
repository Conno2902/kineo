// „Mein Studio“: welche Gewichte es wirklich gibt – der Coach rundet Vorschläge darauf.
import { useState } from "react";
import { Dumbbell, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eyebrow, Panel, Segmented } from "@/components/movelet-ui";
import { t } from "@/i18n";
import { dbList, dbPresetOf, STUDIO_DEFAULT, studioOf, type DbPreset, type Studio } from "@/lib/gym-studio";

const fmt = (l: number[]) => l.map((v) => String(v).replace(".", ",")).join("  ");
const parseList = (txt: string) => [...new Set(txt.split(/[;\s]+|,(?=\s)/).map((x) => parseFloat(x.replace(",", "."))).filter((n) => Number.isFinite(n) && n > 0 && n <= 200))].sort((a, b) => a - b);

export function StudioProfile({ value, onChange }: { value?: Studio; onChange: (s: Studio) => void }) {
  const s = studioOf(value);
  const preset = dbPresetOf(s.db);
  const max = s.db[s.db.length - 1] ?? 50;
  const [kbTxt, setKbTxt] = useState(fmt(s.kb));
  const set = (p: Partial<Studio>) => onChange({ ...s, ...p });
  return (
    <Panel className="p-5" data-tour="tr-studio">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <Eyebrow>{t("Mein Studio")}</Eyebrow>
          <h3 className="mt-1 flex items-center gap-2 text-lg font-semibold"><Dumbbell className="size-5 text-primary" aria-hidden="true" />{t("Welche Gewichte gibt es bei dir?")}</h3>
          <p className="mt-1 text-sm text-foreground/75">{t("Der Coach rundet Vorschläge auf diese Stufen. Passt ein Sprung nicht, passt er das Wiederholungsziel an.")}</p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => { onChange(STUDIO_DEFAULT); setKbTxt(fmt(STUDIO_DEFAULT.kb)); }}><RotateCcw aria-hidden="true" />{t("Standard")}</Button>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Segmented label={t("Kurzhanteln (je Hand)")} value={preset === "eigen" ? "standard" : preset}
            options={[{ value: "fein", label: t("1er bis 10, dann 2er") }, { value: "standard", label: t("2er bis 20, dann 2,5er") }, { value: "zweieinhalb", label: t("2,5er") }]}
            onChange={(p: DbPreset) => set({ db: dbList(p, max) })} />
          <Segmented label={t("Schwerste Kurzhantel")} value={max >= 55 ? 60 : max >= 45 ? 50 : max >= 35 ? 40 : 30}
            options={[30, 40, 50, 60].map((v) => ({ value: v, label: `${v} kg` }))} onChange={(v: number) => set({ db: dbList(preset === "eigen" ? "standard" : preset, v) })} />
        </div>
        <div className="space-y-2">
          <Segmented label={t("Langhantelstange")} value={s.bar} options={[10, 15, 20].map((v) => ({ value: v, label: `${v} kg` }))} onChange={(v: number) => set({ bar: v })} />
          <Segmented label={t("Kleinste Scheibe (je Seite)")} value={s.plate} options={[0.5, 1.25, 2.5].map((v) => ({ value: v, label: `${String(v).replace(".", ",")} kg` }))} onChange={(v: number) => set({ plate: v })} />
          <Segmented label={t("SZ-Stange")} value={s.ez ?? 10} options={[7, 8, 10, 12].map((v) => ({ value: v, label: `${v} kg` }))} onChange={(v: number) => set({ ez: v })} />
        </div>
        <Segmented label={t("Maschinen: Abstand der Gewichtsstufen")} value={s.machine} options={[1, 2.5, 5, 6.8, 10].map((v) => ({ value: v, label: v === 6.8 ? t("6,8 kg (15 lb)") : v === 1 ? t("1 kg (digital)") : `${String(v).replace(".", ",")} kg` }))} onChange={(v: number) => set({ machine: v })} />
        <Segmented label={t("Kabelzug: Abstand der Stufen")} value={s.cable} options={[1.25, 2.5, 5].map((v) => ({ value: v, label: `${String(v).replace(".", ",")} kg` }))} onChange={(v: number) => set({ cable: v })} />
        <div className="sm:col-span-2">
          <Label htmlFor="kb-list" className="text-sm">{t("Kettlebells (kg, mit Leerzeichen getrennt)")}</Label>
          <Input id="kb-list" className="mt-1.5" value={kbTxt} onChange={(e) => setKbTxt(e.target.value)}
            onBlur={() => { const l = parseList(kbTxt); if (l.length) { set({ kb: l }); setKbTxt(fmt(l)); } else setKbTxt(fmt(s.kb)); }} />
        </div>
      </div>
      <p className="mt-3 text-xs text-foreground/65">{t("Kurzhanteln")}: {fmt(s.db)}</p>
      <p className="mt-1 text-xs text-foreground/65">{t("Wozu: Vorschläge landen immer auf einem Gewicht, das es bei dir wirklich gibt. Ist der nächste Sprung zu groß (z. B. 10 → 12,5 kg beim Seitheben), passt Kineo stattdessen das Wiederholungsziel an – schwerer heißt weniger, leichter mehr Wiederholungen.")}</p>
    </Panel>
  );
}
