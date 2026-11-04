import { useState } from "react";
import { Activity, BookOpen, CalendarClock, Command, Sparkles, Zap, Heart } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { t } from "@/i18n";
import { BrandMark } from "@/components/brand-logo";

type Tab = "heute" | "uebungen" | "planen" | "fortschritt" | "profil";
const STEPS: { icon: typeof Zap; title: string; text: string; tab?: Tab }[] = [
  { icon: Sparkles, title: "Willkommen bei {brand}", text: "Kurze, geführte Bewegungspausen für deinen Arbeitstag – mit 3D-Anleitung, Sprachansage und Erinnerungen. In 60 Sekunden zeigen wir dir das Wichtigste." },
  { icon: Zap, title: "Sofort los mit „Jetzt“", text: "Der leuchtende Button in der Navigation startet ohne Einstellungen eine 3-Minuten-Pause – passend zu dem, was du diese Woche noch nicht bewegt hast.", tab: "heute" },
  { icon: Activity, title: "Schnellstart und Anpassen", text: "Unter „Heute“ findest du fertige Pausen wie „Nacken-Reset“ oder „Nach dem Meeting“. Über „Anpassen“ stellst du Dauer, Fokus, Position und Intensität selbst ein.", tab: "heute" },
  { icon: Heart, title: "Favoriten und eigene Routinen", text: "In „Übungen“ merkst du dir Lieblingsübungen und baust eigene Abfolgen. Gespeicherte Routinen erscheinen danach im Schnellstart.", tab: "uebungen" },
  { icon: CalendarClock, title: "Pausen im Kalender", text: "Unter „Planen“ zeigt dir die Tagesansicht deine freien Lücken. Wähle selbst eine Lücke aus oder nutze die Vorschläge – auf Wunsch direkt als Termin in Outlook.", tab: "planen" },
  { icon: BookOpen, title: "Fortschritt ohne Druck", text: "Serien, Meilensteine und ein Wochen-Einblick zeigen, was du geschafft hast und welche Körperbereiche zu kurz kamen.", tab: "fortschritt" },
  { icon: Command, title: "Schneller mit der Tastatur", text: "Strg/⌘ + K öffnet die Befehlspalette, Strg/⌘ + / zeigt alle Tastenkürzel. Im Player steuerst du alles mit Leertaste und Pfeiltasten." },
];

export function OnboardingTour({ open, onClose, onShowTab, brand }: { open: boolean; onClose: () => void; onShowTab: (tab: Tab) => void; brand: string }) {
  const [i, setI] = useState(0);
  const step = STEPS[i];
  const go = (k: number) => { setI(k); const tab = STEPS[k].tab; if (tab) onShowTab(tab); };
  const close = () => { onClose(); setI(0); };
  const Icon = step.icon;
  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) close(); }}>
      <DialogContent className="overflow-hidden sm:max-w-md">
        <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-primary opacity-25 blur-3xl" aria-hidden="true" />
        <DialogHeader>
          <div className="mb-2 flex items-center gap-3">
            {i === 0 ? <BrandMark className="size-12" /> : <span className="grid size-12 place-items-center rounded-2xl bg-primary/15 text-primary"><Icon className="size-6" aria-hidden="true" /></span>}
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-foreground/70">{t("Schritt {a} von {b}", { a: i + 1, b: STEPS.length })}</span>
          </div>
          <DialogTitle className="text-xl">{t(step.title, { brand })}</DialogTitle>
          <DialogDescription className="text-[15px] leading-relaxed text-foreground/85">{t(step.text)}</DialogDescription>
        </DialogHeader>
        <div className="flex justify-center gap-1.5" aria-hidden="true">
          {STEPS.map((_, k) => <span key={k} className={cn("h-1.5 rounded-full transition-all", k === i ? "w-6 bg-primary" : "w-1.5 bg-fill")} />)}
        </div>
        <DialogFooter className="gap-2 sm:justify-between sm:gap-2">
          <Button variant="ghost" onClick={close}>{t("Überspringen")}</Button>
          <div className="flex gap-2">
            {i > 0 && <Button variant="outline" onClick={() => go(i - 1)}>{t("Zurück")}</Button>}
            {i < STEPS.length - 1 ? <Button onClick={() => go(i + 1)}>{t("Weiter")}</Button> : <Button onClick={close}>{t("Los geht’s")}</Button>}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const KEYS: { group: string; items: [string, string][] }[] = [
  { group: "Überall", items: [["Strg/⌘ + K", "Befehlspalette"], ["Strg/⌘ + /", "Tastenkürzel anzeigen"]] },
  { group: "Im Player", items: [["Leertaste", "Pause / Weiter"], ["← / →", "Vorige / nächste Übung"], ["L", "Leichter"], ["T", "Tauschen"], ["B", "Beschwerde melden"], ["S", "Standbild"], ["V", "Sprachansage an/aus"], ["M", "Töne an/aus"], ["P", "Schwebendes Fenster"], ["Esc", "Beenden"]] },
  { group: "Befehlspalette", items: [["↑ / ↓", "Ergebnis wählen"], ["Eingabe", "Ausführen"]] },
];
export function ShortcutHelp({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("Tastenkürzel")}</DialogTitle>
          <DialogDescription>{t("Alles in Kineo lässt sich auch mit der Tastatur bedienen.")}</DialogDescription>
        </DialogHeader>
        <div className="max-h-[60vh] space-y-4 overflow-y-auto">
          {KEYS.map((g) => (
            <section key={g.group}>
              <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-foreground/70">{t(g.group)}</h3>
              <dl className="divide-y divide-line rounded-xl border border-line">
                {g.items.map(([k, d]) => (
                  <div key={k} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                    <dt>{t(d)}</dt><dd><kbd className="rounded-md border border-line-strong bg-glass px-2 py-0.5 font-sans text-xs">{t(k)}</kbd></dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
