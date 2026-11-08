// Einstellungen „Aussehen“: Stilpakete, Akzentfarbe, Stil, Ecken, Hintergrund, Tiefschwarz, Schrift – mit Live-Vorschau.
import { useState } from "react";
import { Briefcase, Check, Dumbbell, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Eyebrow, Segmented } from "@/components/movelet-ui";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import { setSplashMode, splashMode, type SplashMode } from "@/components/splash";
import { phoneStudio, setPhoneStudio } from "@/lib/phone-mode";
import { setSplashSound, splashSoundOn } from "@/lib/splash-sound";
import { ACCENTS, B_MOTTOS, BUERO_DEFAULT, sameBuero, type BMotto, type Appearance, type Bg, type Font, type Radius, type UiStyle } from "@/lib/appearance";
import { StudioLookSettings } from "@/components/studio-look-settings";
import { MottoPicker } from "@/components/motto-picker";

export function AppearanceSettings({ value, onChange, onPreviewSplash, world: initialWorld = "buero" }: { value: Appearance; onChange: (p: Partial<Appearance>) => void; dark: boolean; onPreviewSplash?: () => void; world?: "buero" | "studio" }) {
  const isDefault = sameBuero(value, BUERO_DEFAULT);
  const [world, setWorld] = useState<"buero" | "studio">(initialWorld);
  const [splash, setSplash] = useState<SplashMode>(splashMode);
  const [phone, setPhone] = useState(phoneStudio);
  const [splashSnd, setSplashSnd] = useState(splashSoundOn);
  return (
    <div className="space-y-5 border-t border-line pt-5" data-tour="pf-look">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold">{t("Aussehen")}</h3>
          <p className="text-sm text-foreground/80">{t("Büro und Studio haben je ein eigenes Aussehen – so erkennst du sofort, wo du bist. Änderungen wirken sofort und gelten für dieses Gerät.")}</p>
        </div>
      </div>
      <div role="tablist" aria-label={t("Aussehen für")} className="grid max-w-sm grid-cols-2 gap-1 rounded-2xl border border-line bg-sunken p-1">
        {(["buero", "studio"] as const).map((w) => (
          <button key={w} type="button" role="tab" aria-selected={world === w} onClick={() => setWorld(w)}
            className={cn("mv-press flex h-10 items-center justify-center gap-1.5 rounded-xl text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring",
              world === w ? (w === "studio" ? "mv-mode-studio" : "mv-mode-buero") : "text-foreground/75 hover:text-foreground")}>
            {w === "studio" ? <Dumbbell className="size-4" aria-hidden="true" /> : <Briefcase className="size-4" aria-hidden="true" />}{t(w === "studio" ? "Studio" : "Büro")}
          </button>
        ))}
      </div>
      {world === "studio" ? <StudioLookSettings value={value} onChange={onChange} /> : (<>
      {!isDefault && <div className="-mt-2 flex justify-end"><Button variant="ghost" size="sm" onClick={() => onChange(BUERO_DEFAULT)}><RotateCcw aria-hidden="true" />{t("Büro-Standard")}</Button></div>}

      <MottoPicker label={t("Motto")} hint={t("Ein Motto setzt Hintergrund, Karten, Überschriften und eine passende Farbe. Danach kannst du alles einzeln anpassen.")}
        items={B_MOTTOS} value={value.bMotto} onPick={(id: BMotto) => onChange({ bMotto: id, ...B_MOTTOS.find((m) => m.id === id)?.set })} />

      <fieldset>
        <legend className="mb-2"><Eyebrow>{t("Akzentfarbe")}</Eyebrow></legend>
        <div role="radiogroup" aria-label={t("Akzentfarbe")} className="flex flex-wrap gap-3">
          {ACCENTS.map((a) => {
            const on = value.accent === a.id;
            return (
              <button key={a.id} type="button" role="radio" aria-checked={on} onClick={() => onChange({ accent: a.id })} title={t(a.label)}
                className="group flex w-14 flex-col items-center gap-1 rounded-xl p-1 focus-visible:outline-2 focus-visible:outline-ring">
                <span className="mv-swatch grid size-9 place-items-center rounded-full" data-on={on} style={{ background: a.swatch, color: a.swatch }}>
                  {on && <Check className="size-4 text-white drop-shadow" aria-hidden="true" />}
                </span>
                <span className={cn("text-[11px] leading-tight", on ? "font-semibold" : "text-foreground/75")}>{t(a.label)}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-1 text-xs text-foreground/65">{t("Gilt für das Büro. Die Studio-Farbe stellst du oben unter „Studio“ ein.")}</p>
      </fieldset>

      <div className="grid gap-4 lg:grid-cols-2">
        <Segmented label={t("Stil")} value={value.style} onChange={(v: UiStyle) => onChange({ style: v })}
          options={[{ value: "futur", label: t("Futuristisch") }, { value: "glas", label: t("Glas") }, { value: "klar", label: t("Klar") }, { value: "kontrast", label: t("Hoher Kontrast") }]} />
        <Segmented label={t("Hintergrund")} value={value.bg} onChange={(v: Bg) => onChange({ bg: v })}
          options={[{ value: "aurora", label: t("Lichtfelder, bewegt") }, { value: "ruhig", label: t("Lichtfelder, ruhig") }, { value: "schlicht", label: t("Schlicht") }]} />
      </div>
      <div className="flex items-start gap-3 rounded-xl border border-line bg-sunken p-3">
        <Switch id="look-oled" checked={value.oled} onCheckedChange={(v) => onChange({ oled: v })} />
        <div><Label htmlFor="look-oled">{t("Tiefschwarz im dunklen Design")}</Label><p className="text-xs text-foreground/75">{t("Echtes Schwarz statt Dunkelgrau – spart auf OLED-Handys Akku und wirkt besonders klar.")}</p></div>
      </div>
      </>)}
      <fieldset className="space-y-3 border-t border-line pt-4">
        <legend className="mb-2"><Eyebrow>{t("Für Büro und Studio")}</Eyebrow></legend>
        <div className="grid gap-4 lg:grid-cols-2">
          <Segmented label={t("Ecken")} value={value.radius} onChange={(v: Radius) => onChange({ radius: v })}
            options={[{ value: "rund", label: t("Rund") }, { value: "standard", label: t("Standard") }, { value: "kantig", label: t("Kantig") }]} />
          <Segmented label={t("Schrift")} value={value.font} onChange={(v: Font) => onChange({ font: v })}
            options={[{ value: "geist", label: t("Modern") }, { value: "system", label: t("System") }, { value: "rund", label: t("Rund") }]} />
        </div>
      </fieldset>
      <div className="space-y-1.5">
        <Segmented label={t("Begrüßungsbildschirm")} value={splash} onChange={(v: SplashMode) => { setSplash(v); setSplashMode(v); }}
          options={[{ value: "immer", label: t("Bei jedem Start") }, { value: "sitzung", label: t("Einmal pro Sitzung") }, { value: "tag", label: t("Einmal am Tag") }, { value: "aus", label: t("Aus") }]} />
        <div className="flex flex-wrap items-center gap-2">
          {onPreviewSplash && <Button variant="outline" size="sm" onClick={onPreviewSplash}><Play aria-hidden="true" />{t("Jetzt ansehen")}</Button>}
          <p className="text-xs text-foreground/70">{t("Du wählst dort Büro oder Studio. Auch über das Kineo-Logo in der Seitenleiste oder die Befehlspalette abspielbar.")}</p>
        </div>
        <div className="flex items-start justify-between gap-3 pt-2">
          <div><Label htmlFor="look-splash-snd">{t("Klänge beim Begrüßungsbildschirm")}</Label><p className="text-xs text-foreground/75">{t("Begrüßungsklang, leise Klänge beim Wechsel zwischen Büro und Studio und bei der Wahl. Browser spielen Ton erst nach dem ersten Tippen ab – am Handy auch nicht im Lautlos-Modus.")}</p></div>
          <Switch id="look-splash-snd" checked={splashSnd} onCheckedChange={(v) => { setSplashSnd(v); setSplashSound(v); }} />
        </div>
        <div className="flex items-start justify-between gap-3 pt-2">
          <div><Label htmlFor="look-phone">{t("Am Smartphone direkt ins Studio")}</Label><p className="text-xs text-foreground/75">{t("Ohne Begrüßung: Kineo öffnet am Handy sofort den Studio-Start – ideal, wenn du die App als Symbol auf dem Startbildschirm hast.")}</p></div>
          <Switch id="look-phone" checked={phone} onCheckedChange={(v) => { setPhone(v); setPhoneStudio(v); }} />
        </div>
      </div>
      <p className="text-xs text-foreground/65">{t("„Rund“ nutzt eine abgerundete Systemschrift, wo das Gerät eine hat (z. B. iPhone, Mac); sonst die normale Systemschrift.")}</p>
    </div>
  );
}
