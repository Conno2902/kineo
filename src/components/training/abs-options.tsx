// Sixpack-Einstellungen: Ort (Matte oder Studio-Geräte), Hilfsmittel, Härte und Stufe – groß und daumenfreundlich fürs Smartphone.
import { Dumbbell, Flame, Layers, Square } from "lucide-react";
import { Toggle } from "@/components/movelet-ui";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import { GEQUIP_LABEL, MAT_TOOLS, type GEquip } from "@/data/gym";
import { getLang } from "@/i18n";
import type { AbsHard, AbsPrefs } from "@/lib/gym-store";

const HARD: { v: AbsHard; label: string; desc: string; heat: number }[] = [
  { v: "sanft", label: "Sanft", desc: "3 Wdh. Reserve · 75 s Pause", heat: 1 },
  { v: "fordernd", label: "Fordernd", desc: "2 Wdh. Reserve · 60 s Pause", heat: 2 },
  { v: "hart", label: "Hart", desc: "1 Wdh. Reserve · 45 s · Puls-Finisher", heat: 3 },
  { v: "extrem", label: "Extrem", desc: "bis zum Versagen · 30 s · Drop-Satz", heat: 4 },
];
const LEVEL: { v: 0 | 1 | 2 | 3; label: string; desc: string }[] = [
  { v: 0, label: "Automatisch", desc: "wächst mit deinen Workouts" },
  { v: 1, label: "Einsteiger", desc: "Crunch, Dead Bug, Unterarmstütz" },
  { v: 2, label: "Fortgeschritten", desc: "Beinsenken, Gewicht, Hollow" },
  { v: 3, label: "Profi", desc: "V-Ups, Hollow Rocks, Toes to Bar" },
];
const TOOL_SHORT: Partial<Record<GEquip, [string, string]>> = { kurzhantel: ["Kurzhantel", "Dumbbell"], kettlebell: ["Kettlebell", "Kettlebell"], medizinball: ["Wall Ball", "Wall ball"], sandsack: ["Core-Bag", "Core bag"] };

export function AbsOptions({ value, onChange, restricted, hideMat }: { value: AbsPrefs; onChange: (p: Partial<AbsPrefs>) => void; restricted?: boolean; hideMat?: boolean }) {
  const mat = value.mat !== false;
  const tools = value.tools ?? ["kurzhantel"];
  const hard = value.hard ?? "fordernd";
  const level = value.level ?? 0;
  const L = getLang() === "en" ? 1 : 0;
  return (
    <div className={cn("space-y-4", !hideMat && "mt-3 rounded-2xl border border-line bg-sunken/60 p-3")} data-tour="tr-abs">
      {!hideMat && <div className="grid grid-cols-2 gap-2" role="group" aria-label={t("Wo trainierst du?")}>
        {[{ on: true, icon: Square, label: "Auf der Matte", desc: "alles an einem Platz" }, { on: false, icon: Dumbbell, label: "Mit Studio-Geräten", desc: "Kabel, Maschine, Stange" }].map((o) => (
          <button key={String(o.on)} type="button" aria-pressed={mat === o.on} onClick={() => onChange({ mat: o.on })}
            className={cn("mv-press flex min-h-16 items-center gap-2.5 rounded-xl border px-3 py-2 text-left focus-visible:outline-2 focus-visible:outline-ring",
              mat === o.on ? "border-primary bg-primary/12 shadow-[0_0_20px_-10px_var(--primary)]" : "border-line bg-background/40")}>
            <o.icon className={cn("size-6 shrink-0", mat === o.on ? "text-primary" : "text-foreground/60")} aria-hidden="true" />
            <span className="min-w-0"><span className="block text-sm font-semibold leading-tight">{t(o.label)}</span><span className="block text-[11px] leading-tight text-foreground/65">{t(o.desc)}</span></span>
          </button>
        ))}
      </div>}

      {mat && !hideMat && (
        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold"><Layers className="size-3.5" aria-hidden="true" />{t("Hilfsmittel an der Matte")}</p>
          <div className="flex flex-wrap gap-1.5">
            {MAT_TOOLS.map((q) => (
              <Toggle key={q} pressed={tools.includes(q)} onClick={() => onChange({ tools: tools.includes(q) ? tools.filter((x) => x !== q) : [...tools, q] })}>{TOOL_SHORT[q]?.[L] ?? GEQUIP_LABEL[q][L]}</Toggle>
            ))}
          </div>
          <p className="mt-1 text-[11px] text-foreground/60">{tools.length ? t("Körpergewicht ist immer dabei.") : t("Nur Körpergewicht – geht überall.")}</p>
        </div>
      )}

      <div>
        <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold"><Flame className="size-3.5" aria-hidden="true" />{t("Wie hart?")}</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {HARD.map((h) => {
            const on = hard === h.v;
            const dis = restricted && h.v !== "sanft";
            return (
              <button key={h.v} type="button" aria-pressed={on} disabled={dis} onClick={() => onChange({ hard: h.v })}
                className={cn("mv-press relative overflow-hidden rounded-xl border px-3 py-2 text-left focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-40",
                  on ? "border-primary bg-primary/12" : "border-line bg-background/40")}>
                <span className="flex items-center gap-1" aria-hidden="true">
                  {[1, 2, 3, 4].map((k) => <span key={k} className={cn("h-1.5 w-3 rounded-full", k <= h.heat ? (h.heat === 4 ? "bg-[var(--mv-warn)]" : "bg-primary") : "bg-line")} />)}
                </span>
                <span className="mt-1 block text-sm font-semibold">{t(h.label)}</span>
                <span className="block text-[11px] leading-tight text-foreground/65">{t(h.desc)}</span>
              </button>
            );
          })}
        </div>
        {restricted && <p className="mt-1 text-[11px] text-warn">{t("Nach dem Gesundheits-Check vorerst nur sanft.")}</p>}
        {hard === "extrem" && !restricted && <p className="mt-1 text-[11px] text-foreground/70">{t("Extrem höchstens 1× pro Woche – danach 48 h Pause für den Bauch.")}</p>}
      </div>

      <div>
        <p className="mb-1.5 text-xs font-semibold">{t("Übungsstufe")}</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {LEVEL.map((l) => (
            <button key={l.v} type="button" aria-pressed={level === l.v} onClick={() => onChange({ level: l.v })}
              className={cn("mv-press rounded-xl border px-3 py-2 text-left focus-visible:outline-2 focus-visible:outline-ring", level === l.v ? "border-primary bg-primary/12" : "border-line bg-background/40")}>
              <span className="block text-sm font-semibold">{t(l.label)}</span>
              <span className="block text-[11px] leading-tight text-foreground/65">{t(l.desc)}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
