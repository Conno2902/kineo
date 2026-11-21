// Einstellungen „Aussehen“: Büro und Studio getrennt (je Motto + Farbe), dazu wenige gemeinsame Optionen und der Begrüßungsbildschirm.
import { useState } from "react";
import { Briefcase, Dumbbell, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Eyebrow, Segmented } from "@/components/movelet-ui";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import { setSplashMode, splashMode, type SplashMode } from "@/components/splash";
import { phoneStudio, setPhoneStudio } from "@/lib/phone-mode";
import { useDevice, type FxPref } from "@/lib/device";
import { setSoundPrefs, soundPrefs } from "@/lib/splash-sound";
import { figurePref, setFigLook, setFigurePref, type FigLook, type FigurePref } from "@/lib/figure";
import { useFigLook } from "@/lib/use-fig-look";
import { ACCENTS, B_MOTTOS, S_MOTTOS, ST_ACCENTS, studioSwatch, type Appearance, type Font, type Radius } from "@/lib/appearance";
import type { ThemePref } from "@/lib/theme";
import { AreaLook } from "@/components/studio-look-settings";

/** Effekte je Gerät: Automatisch (Desktop voll, Tablet/Smartphone ruhig), Voll oder Ruhig. */
function EffectsSetting() {
  const d = useDevice();
  const dev = d.kind === "phone" ? t("Smartphone") : d.kind === "tablet" ? t("Tablet") : t("Desktop");
  return (
    <div className="space-y-1.5">
      <Segmented label={t("Effekte")} value={d.pref} onChange={(v: FxPref) => d.setPref(v)}
        options={[{ value: "auto", label: t("Automatisch") }, { value: "voll", label: t("Voll") }, { value: "ruhig", label: t("Ruhig") }]} />
      <p className="text-xs text-foreground/75">{t("Erkannt: {d} · gerade {fx}.", { d: dev, fx: d.fx === "voll" ? t("alle Licht- und Bewegungseffekte") : t("ruhige Darstellung ohne Dauer-Animationen und Weichzeichner") })} {t("„Automatisch“ zeigt am Desktop alle Effekte und schont auf Tablet und Smartphone die Grafik – das verhindert Flimmern und spart Akku.")}</p>
    </div>
  );
}

export function AppearanceSettings({ value, onChange, onPreviewSplash, world: initialWorld = "buero", theme, onTheme }: { value: Appearance; onChange: (p: Partial<Appearance>) => void; onPreviewSplash?: () => void; world?: "buero" | "studio"; theme: ThemePref; onTheme: (v: ThemePref) => void }) {
  const [world, setWorld] = useState<"buero" | "studio">(initialWorld);
  const [splash, setSplash] = useState<SplashMode>(splashMode);
  const [phone, setPhone] = useState(phoneStudio);
  const [splashSnd, setSplashSnd] = useState(() => soundPrefs().welcome);
  const [fig, setFig] = useState<FigurePref>(figurePref);
  const figLook = useFigLook();
  const bLabel = `${t(B_MOTTOS.find((m) => m.id === value.bMotto)?.label ?? "")} · ${t(ACCENTS.find((a) => a.id === value.accent)?.label ?? "")}`;
  const sLabel = `${t(S_MOTTOS.find((m) => m.id === value.sMotto)?.label ?? "")} · ${t(ST_ACCENTS.find((a) => a.id === value.stAccent)?.label ?? "")}`;
  return (
    <div className="space-y-5 border-t border-line pt-5" data-tour="pf-look">
      <div>
        <h3 className="text-lg font-semibold">{t("Aussehen")}</h3>
        <p className="max-w-prose text-sm text-foreground/80">{t("Jeder Bereich hat genau zwei Einstellungen: ein Motto (Kulisse und Stil) und eine Farbe. Büro und Studio stellst du getrennt ein – so siehst du immer, wo du bist. Gilt für dieses Gerät.")}</p>
      </div>
      {/* Bereichswahl: zeigt gleich, was dort eingestellt ist – in der echten Farbe des Bereichs */}
      <div role="tablist" aria-label={t("Aussehen für")} className="grid max-w-md grid-cols-2 gap-1.5 rounded-2xl border border-line bg-sunken p-1.5">
        {(["buero", "studio"] as const).map((w) => {
          const sel = world === w;
          return (
            <button key={w} type="button" role="tab" aria-selected={sel} onClick={() => setWorld(w)}
              className={cn("mv-press flex min-h-14 flex-col items-start justify-center gap-0.5 rounded-xl px-3 py-1.5 text-left focus-visible:outline-2 focus-visible:outline-ring",
                sel ? (w === "studio" ? "mv-mode-studio" : "mv-mode-buero") : "text-foreground/80 hover:bg-background/50")}>
              <span className="flex items-center gap-1.5 text-sm font-semibold">
                {w === "studio" ? <Dumbbell className="size-4" aria-hidden="true" /> : <Briefcase className="size-4" aria-hidden="true" />}{t(w === "studio" ? "Studio" : "Büro")}
                {!sel && <span className="size-2.5 rounded-full" style={{ background: w === "studio" ? studioSwatch(value.stAccent) : ACCENTS.find((a) => a.id === value.accent)?.swatch }} aria-hidden="true" />}
              </span>
              <span className={cn("truncate text-[11px]", sel ? "opacity-90" : "text-foreground/65")}>{w === "studio" ? sLabel : bLabel}</span>
            </button>
          );
        })}
      </div>
      <AreaLook world={world} value={value} onChange={onChange} theme={theme} onTheme={onTheme} />

      <fieldset className="space-y-3 border-t border-line pt-4">
        <legend className="mb-2"><Eyebrow>{t("Für beide Bereiche")}</Eyebrow></legend>
        <div className="grid gap-4 lg:grid-cols-2">
          <Segmented label={t("Ecken")} value={value.radius} onChange={(v: Radius) => onChange({ radius: v })}
            options={[{ value: "rund", label: t("Rund") }, { value: "standard", label: t("Standard") }, { value: "kantig", label: t("Kantig") }]} />
          <Segmented label={t("Schrift")} value={value.font} onChange={(v: Font) => onChange({ font: v })}
            options={[{ value: "geist", label: t("Modern") }, { value: "system", label: t("System") }, { value: "rund", label: t("Rund") }]} />
        </div>
        <EffectsSetting />
        <div className="flex items-start justify-between gap-3">
          <div><Label htmlFor="look-contrast">{t("Hoher Kontrast")}</Label><p className="text-xs text-foreground/75">{t("Kräftigere Linien und Texte, keine Lichteffekte – besser lesbar, z. B. in der Sonne.")}</p></div>
          <Switch id="look-contrast" checked={value.contrast} onCheckedChange={(v) => onChange({ contrast: v })} />
        </div>
      </fieldset>
      <div className="space-y-1.5 border-t border-line pt-4">
        <Segmented label={t("Begrüßungsbildschirm")} value={splash} onChange={(v: SplashMode) => { setSplash(v); setSplashMode(v); }}
          options={[{ value: "immer", label: t("Bei jedem Start") }, { value: "sitzung", label: t("Einmal pro Sitzung") }, { value: "tag", label: t("Einmal am Tag") }, { value: "aus", label: t("Aus") }]} />
        {onPreviewSplash && <Button variant="outline" size="sm" onClick={onPreviewSplash}><Play aria-hidden="true" />{t("Jetzt ansehen")}</Button>}
        <div className="pt-2">
          <Segmented label={t("Person auf dem Begrüßungsbildschirm")} value={fig} onChange={(v: FigurePref) => { setFig(v); setFigurePref(v); }}
            options={[{ value: "auto", label: t("Wie im Profil") }, { value: "w", label: t("Frau") }, { value: "m", label: t("Mann") }]} />
          <p className="mt-1 text-xs text-foreground/70">{t("„Wie im Profil“ nutzt dein Geschlecht aus Profil › Über dich (ohne Angabe: Mann).")}</p>
        </div>
        <div className="pt-2">
          <Segmented label={t("3D-Figur")} value={figLook} onChange={(v: FigLook) => setFigLook(v)}
            options={[{ value: "premium", label: t("Premium (ohne Gesicht)") }, { value: "klassisch", label: t("Klassisch") }]} />
          <p className="mt-1 text-xs text-foreground/70">{t("Gilt für die 3D-Bewegungsbilder und Standbilder, solange kein Foto da ist.")}</p>
        </div>
        <div className="flex items-start justify-between gap-3 pt-2">
          <div><Label htmlFor="look-splash-snd">{t("Klang beim Begrüßungsbildschirm")}</Label><p className="text-xs text-foreground/75">{t("Kurzes Kineo-Motiv beim Start. Alle weiteren Klänge: Profil › Coach & Ansagen.")}</p></div>
          <Switch id="look-splash-snd" checked={splashSnd} onCheckedChange={(v) => { setSplashSnd(v); setSoundPrefs({ welcome: v }); }} />
        </div>
        <div className="flex items-start justify-between gap-3 pt-2">
          <div><Label htmlFor="look-phone">{t("Am Smartphone direkt ins Studio")}</Label><p className="text-xs text-foreground/75">{t("Ohne Begrüßung: Kineo öffnet am Handy sofort den Studio-Start – ideal, wenn du die App als Symbol auf dem Startbildschirm hast.")}</p></div>
          <Switch id="look-phone" checked={phone} onCheckedChange={(v) => { setPhone(v); setPhoneStudio(v); }} />
        </div>
      </div>
    </div>
  );
}
