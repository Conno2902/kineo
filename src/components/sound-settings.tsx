// Klänge: ein Hauptschalter, Lautstärke und drei Klangarten – mit „Anhören“. Gilt für Büro und Studio.
import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/movelet-ui";
import { playNudge, playSignal, previewWelcome, setSoundPrefs, soundPrefs, unlockSound, type SoundPrefs } from "@/lib/splash-sound";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";

export function SoundSettings() {
  const [p, setP] = useState<SoundPrefs>(soundPrefs);
  useEffect(() => { const h = () => setP(soundPrefs()); window.addEventListener("kineo-sound", h); return () => window.removeEventListener("kineo-sound", h); }, []);
  const set = (x: Partial<SoundPrefs>) => setP(setSoundPrefs(x));
  const listen = (fn: () => void) => { void unlockSound().then(fn); };
  const rows: [keyof SoundPrefs, string, string, () => void][] = [
    ["welcome", t("Begrüßung & Wechsel"), p.style === "real"
      ? t("Echte Raumklänge im Begrüßungsbildschirm (Büro: Tastaturen, Tasse, Lüftung · Studio: Hantelscheiben, Laufband, Musik durch die Wand) und ein „Whoosh“ mit Ortsklang beim Wechsel zwischen Büro und Studio.")
      : t("Kurzes Kineo-Motiv beim Start und bei der Wahl oder dem Wechsel von Büro und Studio."), () => previewWelcome()],
    ["nudge", t("Pausen-Hinweis"), t("Sanftes „Ding-Dong“, wenn eine Pause fällig ist – nur wenn du gerade in einem anderen Programm arbeitest."), () => playNudge(true)],
    ["signals", t("Timer-Signale"), t("Leise Holz- und Klaviertöne für Countdown, Seitenwechsel und Ende im Player."), () => { playSignal("tick"); window.setTimeout(() => playSignal("go"), 420); window.setTimeout(() => playSignal("done"), 1100); }],
  ];
  return (
    <section className="space-y-4 border-t border-line pt-5" aria-labelledby="snd-h">
      <div className="flex items-start justify-between gap-3">
        <div><h3 id="snd-h" className="font-semibold">{t("Klänge")}</h3><p className="text-xs text-foreground/75">{t("Warm und leise statt Pieptöne. Der Hauptschalter gilt für die ganze App – auch der Lautsprecher im Begrüßungsbildschirm.")}</p></div>
        <div className="flex items-center gap-2"><Label htmlFor="snd-on" className="text-sm">{p.on ? t("An") : t("Aus")}</Label><Switch id="snd-on" checked={p.on} onCheckedChange={(v) => { set({ on: v }); if (v) void unlockSound(); }} /></div>
      </div>
      <div className={cn("space-y-3", !p.on && "pointer-events-none opacity-50")} aria-disabled={!p.on}>
        <Segmented label={t("Lautstärke")} value={p.vol} onChange={(v: 1 | 2 | 3) => { set({ vol: v }); listen(() => playSignal("go")); }}
          options={[{ value: 1, label: t("Leise") }, { value: 2, label: t("Mittel") }, { value: 3, label: t("Laut") }]} />
        <Segmented label={t("Klangstil für Begrüßung & Wechsel")} value={p.style} onChange={(v: "real" | "motif") => set({ style: v })}
          options={[{ value: "real", label: t("Atmosphäre (realistisch)") }, { value: "motif", label: t("Motiv (Klavier)") }]} />
        <ul className="grid gap-2 sm:grid-cols-3">
          {rows.map(([k, label, desc, demo]) => (
            <li key={k} className="flex flex-col gap-2 rounded-xl border border-line bg-sunken p-3">
              <div className="flex items-center justify-between gap-2"><Label htmlFor={`snd-${k}`}>{label}</Label><Switch id={`snd-${k}`} checked={!!p[k]} onCheckedChange={(v) => set({ [k]: v } as Partial<SoundPrefs>)} /></div>
              <p className="flex-1 text-xs text-foreground/75">{desc}</p>
              <Button variant="ghost" size="sm" className="h-9 self-start" onClick={() => listen(demo)}><Play aria-hidden="true" />{t("Anhören")}</Button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
