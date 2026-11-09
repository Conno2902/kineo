// Aussehen eines Bereichs – überall gleich aufgebaut: 1. Motto, 2. Farbe (Büro zusätzlich Hell/Dunkel).
// Wird im Profil (Tabs Büro | Studio) und in „Mein Studio“ genutzt, damit es nur eine Art gibt, Farben zu pflegen.
import { Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Eyebrow, Segmented } from "@/components/movelet-ui";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import { ACCENTS, APPEARANCE_DEFAULT, B_MOTTOS, S_MOTTOS, ST_ACCENTS, bueroForcesDark, studioSwatch, type Appearance, type BMotto, type SMotto } from "@/lib/appearance";
import { MottoPicker } from "@/components/motto-picker";
import type { ThemePref } from "@/lib/theme";

function Swatches<T extends string>({ label, items, value, onPick }: { label: string; items: { id: T; label: string; swatch: string }[]; value: T; onPick: (id: T) => void }) {
  return (
    <fieldset>
      <legend className="mb-2"><Eyebrow>{label}</Eyebrow></legend>
      <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
        {items.map((a) => {
          const on = value === a.id;
          return (
            <button key={a.id} type="button" role="radio" aria-checked={on} onClick={() => onPick(a.id)}
              className="group flex w-14 flex-col items-center gap-1 rounded-xl p-1 focus-visible:outline-2 focus-visible:outline-ring">
              <span className="mv-swatch grid size-9 place-items-center rounded-full" data-on={on} style={{ background: a.swatch, color: a.swatch }}>
                {on && <Check className="size-4 text-white drop-shadow" aria-hidden="true" />}
              </span>
              <span className={cn("text-center text-[11px] leading-tight", on ? "font-semibold" : "text-foreground/75")}>{t(a.label)}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function AreaLook({ world, value, onChange, theme, onTheme }: { world: "buero" | "studio"; value: Appearance; onChange: (p: Partial<Appearance>) => void; theme?: ThemePref; onTheme?: (v: ThemePref) => void }) {
  if (world === "studio") {
    const sw = studioSwatch(value.stAccent);
    const isDef = value.sMotto === APPEARANCE_DEFAULT.sMotto && value.stAccent === APPEARANCE_DEFAULT.stAccent;
    return (
      <div className="space-y-5">
        <MottoPicker label={t("1 · Motto")} hint={t("Kulisse, Flächen und Überschriften im Studio. Das Studio ist immer dunkel.")} world="studio" accent={sw}
          items={S_MOTTOS} value={value.sMotto} onPick={(id: SMotto) => onChange({ sMotto: id })} />
        <Swatches label={t("2 · Farbe")} value={value.stAccent} onPick={(id) => onChange({ stAccent: id })}
          items={ST_ACCENTS.map((a) => ({ id: a.id, label: a.label, swatch: studioSwatch(a.id) }))} />
        {!isDef && <Button variant="ghost" size="sm" onClick={() => onChange({ sMotto: APPEARANCE_DEFAULT.sMotto, stAccent: APPEARANCE_DEFAULT.stAccent })}><RotateCcw aria-hidden="true" />{t("Studio zurücksetzen")}</Button>}
      </div>
    );
  }
  const acc = ACCENTS.find((a) => a.id === value.accent)?.swatch ?? ACCENTS[0].swatch;
  const forced = bueroForcesDark(value.bMotto);
  const isDef = value.bMotto === APPEARANCE_DEFAULT.bMotto && value.accent === APPEARANCE_DEFAULT.accent;
  return (
    <div className="space-y-5">
      <MottoPicker label={t("1 · Motto")} hint={t("Kulisse, Flächen und Überschriften im Büro.")} world="buero" accent={acc}
        items={B_MOTTOS} value={value.bMotto} onPick={(id: BMotto) => onChange({ bMotto: id })} />
      <Swatches label={t("2 · Farbe")} value={value.accent} onPick={(id) => onChange({ accent: id })} items={ACCENTS} />
      {theme && onTheme && (
        <div className="space-y-1">
          <Segmented label={t("3 · Hell oder dunkel")} value={theme} onChange={onTheme}
            options={[{ value: "hell", label: t("Hell") }, { value: "dunkel", label: t("Dunkel") }, { value: "system", label: t("Wie System") }]} />
          {forced && <p className="text-xs text-foreground/70">{t("Dieses Motto ist immer dunkel.")}</p>}
        </div>
      )}
      {!isDef && <Button variant="ghost" size="sm" onClick={() => onChange({ bMotto: APPEARANCE_DEFAULT.bMotto, accent: APPEARANCE_DEFAULT.accent })}><RotateCcw aria-hidden="true" />{t("Büro zurücksetzen")}</Button>}
    </div>
  );
}
