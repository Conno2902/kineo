// Kleine Anzeige im Player: „Bildschirm bleibt an“ – antippen schaltet es aus bzw. wieder an.
import { Sun, SunDim } from "lucide-react";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";

export function WakeChip({ supported, wanted, held, toggle, className }: { supported: boolean; wanted: boolean; held: boolean; toggle: () => void; className?: string }) {
  if (!supported) return null;
  const label = wanted ? (held ? t("Bildschirm bleibt an") : t("Bildschirm an (wartet)")) : t("Bildschirm kann ausgehen");
  return (
    <button type="button" onClick={toggle} aria-pressed={wanted}
      title={wanted ? t("Antippen: Bildschirm darf ausgehen (spart Akku)") : t("Antippen: Bildschirm während des Workouts anlassen")}
      className={cn("mv-wake mv-hit inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors", wanted && held ? "mv-wake-on" : "mv-wake-off", className)}>
      {wanted ? <Sun className="size-3.5" aria-hidden="true" /> : <SunDim className="size-3.5" aria-hidden="true" />}
      <span className="mv-wake-txt">{label}</span>
    </button>
  );
}
