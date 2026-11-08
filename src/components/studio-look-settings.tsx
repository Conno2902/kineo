// Aussehen › Studio: eigene Farbwelt, Kulisse, Schriftstil und Leuchteffekte – getrennt vom Büro.
import { Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Eyebrow, Segmented } from "@/components/movelet-ui";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import { S_MOTTOS, ST_ACCENTS, STUDIO_DEFAULT, sameStudio, studioSwatch, type Appearance, type SMotto, type StScene, type StType, type StudioLook } from "@/lib/appearance";
import { MottoPicker } from "@/components/motto-picker";

const pick = (a: Appearance): StudioLook => ({ stAccent: a.stAccent, stScene: a.stScene, stType: a.stType, stGlow: a.stGlow, sMotto: a.sMotto });

export function StudioLookSettings({ value, onChange }: { value: Appearance; onChange: (p: Partial<Appearance>) => void }) {
  const cur = pick(value);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <p className="max-w-prose text-sm text-foreground/80">{t("Das Studio bleibt bewusst dunkel und sportlich, damit du immer siehst, wo du bist. Farbe, Kulisse und Effekte wählst du hier selbst.")}</p>
        {!sameStudio(cur, STUDIO_DEFAULT) && <Button variant="ghost" size="sm" onClick={() => onChange(STUDIO_DEFAULT)}><RotateCcw aria-hidden="true" />{t("Standard")}</Button>}
      </div>

      <MottoPicker label={t("Motto")} hint={t("Ein Motto setzt Hintergrund, Karten, Überschriften und eine passende Farbe. Danach kannst du alles einzeln anpassen.")}
        items={S_MOTTOS} value={value.sMotto} onPick={(id: SMotto) => onChange({ sMotto: id, ...S_MOTTOS.find((m) => m.id === id)?.set })} />

      <fieldset>
        <legend className="mb-2"><Eyebrow>{t("Studio-Farbe")}</Eyebrow></legend>
        <div role="radiogroup" aria-label={t("Studio-Farbe")} className="flex flex-wrap gap-3">
          {ST_ACCENTS.map((a) => {
            const on = value.stAccent === a.id;
            const sw = studioSwatch({ stAccent: a.id, accent: value.accent });
            return (
              <button key={a.id} type="button" role="radio" aria-checked={on} onClick={() => onChange({ stAccent: a.id })} title={t(a.desc)}
                className="group flex w-16 flex-col items-center gap-1 rounded-xl p-1 focus-visible:outline-2 focus-visible:outline-ring">
                <span className="mv-swatch grid size-9 place-items-center rounded-full" data-on={on}
                  style={{ background: a.id === "buero" ? `conic-gradient(var(--mv-buero) 0 50%, ${sw} 50% 100%)` : sw, color: sw }}>
                  {on && <Check className="size-4 text-white drop-shadow" aria-hidden="true" />}
                </span>
                <span className={cn("text-center text-[11px] leading-tight", on ? "font-semibold" : "text-foreground/75")}>{t(a.label)}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="grid gap-4 lg:grid-cols-2">
        {value.sMotto === "nachtgym" && <Segmented label={t("Kulisse")} value={value.stScene} onChange={(v: StScene) => onChange({ stScene: v })}
          options={[{ value: "foto", label: t("Studio-Foto") }, { value: "dunkel", label: t("Dunkel") }, { value: "schwarz", label: t("Schwarz") }]} />}
        <Segmented label={t("Überschriften")} value={value.stType} onChange={(v: StType) => onChange({ stType: v })}
          options={[{ value: "sport", label: t("Sportlich") }, { value: "schlicht", label: t("Schlicht") }]} />
      </div>
      <div className="flex items-start gap-3 rounded-xl border border-line bg-sunken p-3">
        <Switch id="look-st-glow" checked={value.stGlow} onCheckedChange={(v) => onChange({ stGlow: v })} />
        <div><Label htmlFor="look-st-glow">{t("Leuchteffekte")}</Label><p className="text-xs text-foreground/75">{t("LED-Kante, leuchtende Navigation und Glanz auf Karten. Aus wirkt ruhiger und spart Akku.")}</p></div>
      </div>
    </div>
  );
}
