// Auswahl eines Mottos mit kleiner, lebendiger Vorschau der jeweiligen Szene.
import { Check } from "lucide-react";
import { Eyebrow } from "@/components/movelet-ui";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";

export function MottoPicker<T extends string>({ label, hint, items, value, onPick }: { label: string; hint?: string; items: { id: T; label: string; desc: string }[]; value: T; onPick: (id: T) => void }) {
  return (
    <fieldset>
      <legend className="mb-1"><Eyebrow>{label}</Eyebrow></legend>
      {hint && <p className="mb-2 text-xs text-foreground/70">{hint}</p>}
      <div role="radiogroup" aria-label={label} className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {items.map((m) => {
          const on = value === m.id;
          return (
            <button key={m.id} type="button" role="radio" aria-checked={on} onClick={() => onPick(m.id)}
              className={cn("mv-press flex flex-col gap-2 rounded-2xl border p-2 text-left focus-visible:outline-2 focus-visible:outline-ring",
                on ? "border-primary bg-primary/10 shadow-[0_0_0_1px_var(--primary)]" : "border-line bg-sunken hover:border-line-strong")}>
              <span className={cn("mv-mt relative block h-20 w-full overflow-hidden rounded-xl", `mv-mt-${m.id}`)} aria-hidden="true">
                <i /><i /><i />
                <b className="mv-mt-card" />
                <em className="mv-mt-title">{t(m.label)}</em>
              </span>
              <span className="flex items-center gap-1 px-0.5 text-sm font-semibold">{on && <Check className="size-3.5 text-primary" aria-hidden="true" />}{t(m.label)}</span>
              <span className="px-0.5 text-[11px] leading-snug text-foreground/70">{t(m.desc)}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
