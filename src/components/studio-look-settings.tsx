// Aussehen › Studio: eigene Farbwelt, Kulisse, Schriftstil und Leuchteffekte – getrennt vom Büro.
import { Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Eyebrow, Segmented } from "@/components/movelet-ui";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import { ST_ACCENTS, STUDIO_DEFAULT, STUDIO_PRESETS, sameStudio, studioSwatch, studioTone, type Appearance, type StScene, type StType, type StudioLook } from "@/lib/appearance";

const pick = (a: Appearance): StudioLook => ({ stAccent: a.stAccent, stScene: a.stScene, stType: a.stType, stGlow: a.stGlow });

/** Mini-Vorschau: dunkle Studio-Fläche, Titel, Leuchtkante und Knopf in der gewählten Farbe. */
function StudioThumb({ s, accent }: { s: StudioLook; accent: Appearance["accent"] }) {
  const tn = studioTone({ stAccent: s.stAccent, accent });
  const c = `oklch(${tn.l} ${tn.c} ${tn.h})`;
  const bg = s.stScene === "schwarz" ? "#000" : `oklch(.14 .014 ${tn.h})`;
  return (
    <span className="relative block h-16 w-full overflow-hidden rounded-lg" style={{ background: bg }} aria-hidden="true">
      {s.stScene === "foto" && <span className="absolute inset-0 opacity-40" style={{ background: `repeating-linear-gradient(115deg, oklch(.3 .03 ${tn.h}) 0 6px, transparent 6px 14px)` }} />}
      {s.stGlow && <span className="absolute inset-x-0 top-0 h-[2px]" style={{ background: c, boxShadow: `0 0 10px 2px ${c}` }} />}
      <span className={cn("absolute left-2 top-2.5 text-[11px] font-extrabold leading-none text-white", s.stType === "sport" && "uppercase italic")}>{t("Training")}</span>
      <span className="absolute bottom-2 left-2 right-2 flex items-center gap-1.5">
        <span className="block h-3.5 w-10 rounded" style={{ background: c, boxShadow: s.stGlow ? `0 0 12px ${c}` : "none" }} />
        <span className="block h-1 flex-1 rounded-full bg-white/20" />
      </span>
    </span>
  );
}

export function StudioLookSettings({ value, onChange }: { value: Appearance; onChange: (p: Partial<Appearance>) => void }) {
  const cur = pick(value);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <p className="max-w-prose text-sm text-foreground/80">{t("Das Studio bleibt bewusst dunkel und sportlich, damit du immer siehst, wo du bist. Farbe, Kulisse und Effekte wählst du hier selbst.")}</p>
        {!sameStudio(cur, STUDIO_DEFAULT) && <Button variant="ghost" size="sm" onClick={() => onChange(STUDIO_DEFAULT)}><RotateCcw aria-hidden="true" />{t("Standard")}</Button>}
      </div>

      <fieldset>
        <legend className="mb-2"><Eyebrow>{t("Studio-Pakete")}</Eyebrow></legend>
        <div role="radiogroup" aria-label={t("Studio-Pakete")} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {STUDIO_PRESETS.map((p) => {
            const on = sameStudio(cur, p.s);
            return (
              <button key={p.id} type="button" role="radio" aria-checked={on} onClick={() => onChange(p.s)}
                className={cn("mv-press flex flex-col gap-2 rounded-2xl border p-2 text-left focus-visible:outline-2 focus-visible:outline-ring",
                  on ? "border-primary bg-primary/10" : "border-line bg-sunken hover:border-line-strong")}>
                <StudioThumb s={p.s} accent={value.accent} />
                <span className="flex items-center gap-1 px-0.5 text-sm font-semibold">{on && <Check className="size-3.5 text-primary" aria-hidden="true" />}{t(p.label)}</span>
                <span className="px-0.5 text-[11px] leading-snug text-foreground/70">{t(p.desc)}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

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
        <Segmented label={t("Kulisse")} value={value.stScene} onChange={(v: StScene) => onChange({ stScene: v })}
          options={[{ value: "foto", label: t("Studio-Foto") }, { value: "dunkel", label: t("Dunkel") }, { value: "schwarz", label: t("Schwarz") }]} />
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
