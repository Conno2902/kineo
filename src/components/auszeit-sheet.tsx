// Auszeit nehmen (Welle 7): Grund und Dauer wählen – die Serie bleibt, Kineo erinnert in der Zeit nicht.
import { useState } from "react";
import { Moon, Palmtree, Thermometer } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { afterWorkdays, startAuszeit, type AuszeitWhy } from "@/lib/auszeit";
import { locale, t } from "@/i18n";
import { cn } from "@/lib/utils";

const WHY: { v: AuszeitWhy; label: string; icon: LucideIcon }[] = [
  { v: "urlaub", label: "Urlaub", icon: Palmtree }, { v: "krank", label: "Krank", icon: Thermometer }, { v: "pause", label: "Einfach Pause", icon: Moon },
];

/** Freitag dieser Woche (am Wochenende: der nächste). */
function thisFriday(now = new Date()) { const d = new Date(now); d.setHours(12, 0, 0, 0); const add = (5 - d.getDay() + 7) % 7; d.setDate(d.getDate() + add); return d; }

export function AuszeitSheet({ open, onOpenChange, onStarted }: { open: boolean; onOpenChange: (v: boolean) => void; onStarted?: (until: Date) => void }) {
  const [why, setWhy] = useState<AuszeitWhy>("urlaub");
  const [dur, setDur] = useState<"heute" | "fr" | "w1" | "w2">("fr");
  const until = dur === "heute" ? new Date() : dur === "fr" ? thisFriday() : afterWorkdays(dur === "w1" ? 5 : 10);
  const chip = (on: boolean) => cn("mv-press flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring",
    on ? "border-primary bg-primary/15" : "border-line bg-background/40 hover:border-primary/60");
  const fmt = (d: Date) => d.toLocaleDateString(locale(), { weekday: "short", day: "numeric", month: "numeric" });
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="mx-auto max-h-[92dvh] max-w-lg overflow-y-auto rounded-t-3xl pr-0">
        <SheetHeader className="pr-12">
          <SheetTitle>{t("Auszeit nehmen")}</SheetTitle>
          <SheetDescription>{t("Urlaub, krank oder einfach Pause: Deine Serie bleibt erhalten, und Kineo erinnert dich in der Zeit nicht. Danach geht es sanft wieder los.")}</SheetDescription>
        </SheetHeader>
        <div className="space-y-4 px-4 pb-4">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">{t("Warum?")}</legend>
            <div className="grid grid-cols-3 gap-2">
              {WHY.map(({ v, label, icon: Icon }) => (
                <button key={v} type="button" aria-pressed={why === v} onClick={() => setWhy(v)} className={cn(chip(why === v), "flex-col py-2")}>
                  <Icon className="size-5" aria-hidden="true" />{t(label)}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">{t("Wie lange?")}</legend>
            <div className="grid grid-cols-2 gap-2">
              {([["heute", t("Nur heute")], ["fr", t("Bis Freitag")], ["w1", t("1 Woche")], ["w2", t("2 Wochen")]] as const).map(([v, l]) => (
                <button key={v} type="button" aria-pressed={dur === v} onClick={() => setDur(v)} className={chip(dur === v)}>{l}</button>
              ))}
            </div>
            <p className="mt-2 text-sm text-foreground/80">{t("Bis einschließlich {d}", { d: fmt(until) })}</p>
          </fieldset>
          {why === "krank" && <p className="rounded-xl bg-primary/10 px-3 py-2 text-sm">{t("Gute Besserung! Fang erst wieder an, wenn du dich gesund fühlst – Kineo startet danach mit kurzen, leichten Pausen.")}</p>}
          <Button className="mv-cta h-12 w-full rounded-xl text-base" onClick={() => { startAuszeit(why, until); onStarted?.(until); onOpenChange(false); }}>
            <span className="mv-shine" aria-hidden="true" />{t("Auszeit starten")}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
