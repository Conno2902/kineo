// Anstrengung nach dem Training (RPE 1–10) als gleichmäßiges 5×2-Raster – passt auch auf schmale Handys ohne krummen Umbruch.
import { Eyebrow } from "@/components/movelet-ui";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";

const WORD: Record<number, string> = { 1: "sehr leicht", 3: "leicht", 5: "mittel", 7: "hart", 9: "sehr hart", 10: "maximal" };

export function RpeScale({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2"><Eyebrow>{label}</Eyebrow></legend>
      <div className="grid grid-cols-5 gap-1.5">
        {Array.from({ length: 10 }, (_, k) => k + 1).map((n) => (
          <button key={n} type="button" aria-pressed={value === n} onClick={() => onChange(n)}
            className={cn("h-11 rounded-xl border text-base font-semibold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              value === n ? "border-primary bg-primary text-primary-foreground shadow-[0_0_24px_-6px_var(--primary)]" : "border-line bg-sunken text-foreground/85 hover:bg-glass-strong")}>
            {n}{WORD[n] && <span className="sr-only"> – {t(WORD[n])}</span>}
          </button>
        ))}
      </div>
      <p className="mt-1.5 flex justify-between text-[11px] text-foreground/65" aria-hidden="true"><span>{t("1 = sehr leicht")}</span><span>{t("10 = maximal")}</span></p>
    </fieldset>
  );
}
