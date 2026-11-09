// Auswahl eines Mottos: echte Vorschau der Kulisse (Foto oder Muster) mit einer Mini-Karte in der gewählten Farbe.
import { Check } from "lucide-react";
import { Eyebrow } from "@/components/movelet-ui";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import type { MottoDef } from "@/lib/appearance";
import tTageslicht from "@/assets/motto/tageslicht-t.webp";
import tAtrium from "@/assets/motto/atrium-t.webp";
import tSkyline from "@/assets/motto/skyline-t.webp";
import tNachtgym from "@/assets/motto/nachtgym-t.webp";
import tArena from "@/assets/motto/arena-t.webp";
import tLoft from "@/assets/motto/loft-t.webp";
import tOutdoor from "@/assets/motto/outdoor-t.webp";

const THUMB: Record<string, string> = { tageslicht: tTageslicht, atrium: tAtrium, skyline: tSkyline, nachtgym: tNachtgym, arena: tArena, loft: tLoft, outdoor: tOutdoor };
const LIGHT = new Set(["tageslicht", "atrium", "klar"]);

export function MottoPicker<T extends string>({ label, hint, items, value, onPick, accent, world }: { label: string; hint?: string; items: MottoDef<T>[]; value: T; onPick: (id: T) => void; accent: string; world: "buero" | "studio" }) {
  return (
    <fieldset>
      <legend className="mb-1"><Eyebrow>{label}</Eyebrow></legend>
      {hint && <p className="mb-2 text-xs text-foreground/70">{hint}</p>}
      <div role="radiogroup" aria-label={label} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {items.map((m) => {
          const on = value === m.id;
          const img = THUMB[m.id];
          return (
            <button key={m.id} type="button" role="radio" aria-checked={on} onClick={() => onPick(m.id)}
              className={cn("mv-press flex flex-col gap-1.5 rounded-2xl border p-1.5 text-left focus-visible:outline-2 focus-visible:outline-ring",
                on ? "border-primary bg-primary/10 shadow-[0_0_0_1px_var(--primary)]" : "border-line bg-sunken hover:border-line-strong")}>
              <span className={cn("mv-mt relative block aspect-[16/9] w-full overflow-hidden rounded-xl", `mv-mt-${m.id}`, img && "mv-mt-photo", LIGHT.has(m.id) ? "mv-mt-light" : "mv-mt-dark", world === "studio" && "mv-mt-studio")}
                style={{ ["--mt-acc" as string]: accent }} aria-hidden="true">
                {img && <img src={img} alt="" loading="lazy" decoding="async" />}
                <i /><i />
                <b className="mv-mt-card" />
                <em className="mv-mt-title">{t(m.label)}</em>
              </span>
              <span className="flex items-center gap-1 px-1 text-sm font-semibold leading-tight">{on && <Check className="size-3.5 shrink-0 text-primary" aria-hidden="true" />}{t(m.label)}</span>
              <span className="px-1 pb-0.5 text-[11px] leading-snug text-foreground/70">{t(m.desc)}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
