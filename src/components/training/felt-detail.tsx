// Welle 14 „Dein Rhythmus“ – Tagesform im Studio genauer: Schlaf, Muskelkater und wo (6 Bereiche der Erholungs-Ampel).
// Ein Tipp je Zeile, alles optional. Fließt in die Erholungs-Ampel (Muskelkater-Bereiche gelb/rot, anderer Schwerpunkt)
// und in Umfang/Reserve (schlecht geschlafen → weniger Sätze, mehr Reserve). Bleibt auf dem Gerät bzw. in deinem Geräte-Sync.
import { useState } from "react";
import { ChevronDown, Moon, Activity } from "lucide-react";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import { todayKey, type Level3, type Readiness } from "@/lib/gym-plan";
import { areaLabel, feltSummary, REC_AREA_IDS } from "@/lib/recovery";

const SLEEP: { lv: Level3; label: string }[] = [{ lv: 1, label: "schlecht" }, { lv: 3, label: "okay" }, { lv: 5, label: "gut" }];
const SORE: { lv: Level3; label: string }[] = [{ lv: 1, label: "stark" }, { lv: 3, label: "leicht" }, { lv: 5, label: "keiner" }];

export function FeltDetail({ value, onChange }: { value?: Readiness; onChange: (r: Readiness) => void }) {
  const [open, setOpen] = useState(() => !!value && (value.sleep === 1 || !!value.sore?.length));
  const cur: Readiness = value ?? { day: todayKey(), sleep: 3, muscles: 5, mind: 3, energy: 3 };
  const set = (p: Partial<Readiness>) => onChange({ ...cur, ...p, day: todayKey() });
  const sore = cur.sore ?? [];
  const summary = feltSummary(value);
  const chip = (on: boolean, warn = false) => cn("mv-press min-h-10 min-w-0 flex-1 truncate rounded-lg border px-2 text-xs focus-visible:outline-2 focus-visible:outline-ring",
    on ? (warn ? "border-[var(--mv-warn)] bg-[var(--mv-warn)]/15 font-semibold" : "border-primary bg-primary/15 font-semibold") : "border-line bg-background/40 hover:border-line-strong");
  return (
    <div className="mt-2">
      <button type="button" aria-expanded={open} aria-controls="felt-detail" onClick={() => setOpen((v) => !v)}
        className="mv-hit flex min-h-9 w-full items-center gap-1.5 text-left text-xs font-medium text-foreground/80 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
        <Activity className="size-3.5 shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate">{summary || t("Schlaf und Muskelkater angeben · optional")}</span>
        <ChevronDown className={cn("size-3.5 shrink-0 transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>
      {open && (
        <div id="felt-detail" className="mt-1.5 max-w-xl space-y-2 rounded-2xl border border-line bg-sunken/70 p-3">
          <div role="radiogroup" aria-label={t("Schlaf")} className="sm:flex sm:items-center sm:gap-2">
            <span className="mb-1 flex shrink-0 items-center gap-1 text-xs text-foreground/80 sm:mb-0 sm:w-24"><Moon className="size-3.5" aria-hidden="true" />{t("Schlaf")}</span>
            <div className="flex min-w-0 flex-1 gap-1">
              {SLEEP.map((o) => <button key={o.lv} type="button" role="radio" aria-checked={!!value && cur.sleep === o.lv} onClick={() => set({ sleep: o.lv })} className={chip(!!value && cur.sleep === o.lv, o.lv === 1)}>{t(o.label)}</button>)}
            </div>
          </div>
          <div role="radiogroup" aria-label={t("Muskelkater")} className="sm:flex sm:items-center sm:gap-2">
            <span className="mb-1 block shrink-0 text-xs text-foreground/80 sm:mb-0 sm:w-24">{t("Muskelkater")}</span>
            <div className="flex min-w-0 flex-1 gap-1">
              {SORE.map((o) => <button key={o.lv} type="button" role="radio" aria-checked={!!value && cur.muscles === o.lv} onClick={() => set({ muscles: o.lv, ...(o.lv === 5 ? { sore: [] } : {}) })} className={chip(!!value && cur.muscles === o.lv, o.lv === 1)}>{t(o.label)}</button>)}
            </div>
          </div>
          {!!value && cur.muscles < 5 && (
            <div role="group" aria-label={t("Wo spürst du Muskelkater?")}>
              <p className="mb-1 text-xs text-foreground/80">{t("Wo? Mehrere möglich.")}</p>
              <div className="grid grid-cols-3 gap-1">
                {REC_AREA_IDS.map((a) => {
                  const on = sore.includes(a);
                  return <button key={a} type="button" aria-pressed={on} onClick={() => set({ sore: on ? sore.filter((x) => x !== a) : [...sore, a] })} className={chip(on, cur.muscles === 1)}>{areaLabel(a)}</button>;
                })}
              </div>
            </div>
          )}
          <p className="text-[11px] leading-snug text-foreground/70">{t("Fließt in die Erholungs-Ampel: Bereiche mit Muskelkater werden geschont, nach schlechtem Schlaf gibt es weniger Sätze und mehr Reserve.")}</p>
        </div>
      )}
    </div>
  );
}
