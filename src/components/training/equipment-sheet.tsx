// „Dein Studio heute“: EINE Stelle für die verfügbaren Geräte – gilt für Workouts, Spiele und Schnellstart-Formate.
// Leiste auf der Startseite (Zusammenfassung + Ändern) und Blatt mit Gruppen, Vorlagen und Schaltern.
import { CheckCheck, Dumbbell, Home, Hotel, Settings2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Toggle, ToggleGroupField } from "@/components/movelet-ui";
import { ALL_GEQUIP, GEQUIP_LABEL, type GEquip } from "@/data/gym";
import { t, getLang } from "@/i18n";
import { cn } from "@/lib/utils";

const L = () => (getLang() === "en" ? 1 : 0);
export const eqName = (q: GEquip) => GEQUIP_LABEL[q][L()];
const GROUPS: { label: string; items: GEquip[] }[] = [
  { label: "Freie Gewichte", items: ["langhantel", "kurzhantel", "kettlebell", "sandsack", "medizinball"] },
  { label: "Bank, Stangen & Box", items: ["bank", "klimmzug", "dip", "box"] },
  { label: "Maschinen & Kabel", items: ["kabel", "maschine", "schlitten"] },
  { label: "Cardio-Geräte", items: ["laufband", "rudergeraet", "skierg", "bike", "airbike", "crosstrainer", "stepper"] },
  { label: "Kleingeräte", items: ["schlinge", "band", "miniband", "pezziball", "rolle", "springseil", "battlerope"] },
];
const PRESETS: { label: string; icon: typeof Home; eq: GEquip[] }[] = [
  { label: "Großes Studio", icon: Dumbbell, eq: ALL_GEQUIP },
  { label: "Hotel-Gym", icon: Hotel, eq: ["koerper", "kurzhantel", "bank", "band", "miniband", "rolle", "laufband", "bike", "crosstrainer", "pezziball"] },
  { label: "Zuhause", icon: Home, eq: ["koerper", "kurzhantel", "kettlebell", "band", "miniband", "rolle", "springseil", "pezziball", "schlinge", "klimmzug"] },
  { label: "Nur Körpergewicht", icon: X, eq: ["koerper"] },
];
export const real = (eq: GEquip[]) => eq.filter((q) => q !== "koerper");

/** Zusammenfassung „Dein Studio heute“ mit Ändern-Knopf. */
export function EquipmentBar({ equipment, onEdit }: { equipment: GEquip[]; onEdit: () => void }) {
  const n = real(equipment).length, all = real(ALL_GEQUIP).length;
  const names = real(equipment).slice(0, 4).map(eqName);
  return (
    <button type="button" onClick={onEdit} data-tour="tr-equip"
      className="mv-press flex w-full items-center gap-3 rounded-2xl border border-line bg-sunken/70 px-3.5 py-3 text-left focus-visible:outline-2 focus-visible:outline-ring">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary" aria-hidden="true"><Dumbbell className="size-5" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{t("Dein Studio heute")}: {n === all ? t("alle Geräte") : n === 0 ? t("nur Körpergewicht") : t("{n} von {m} Geräten", { n, m: all })}</span>
        <span className="block truncate text-xs text-foreground/75">{n === 0 ? t("Workouts, Spiele und Formate ohne Geräte") : n === all ? t("Gilt für alle Workouts, Spiele und Formate") : `${names.join(" · ")}${n > 4 ? " …" : ""}`}</span>
      </span>
      <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary"><Settings2 className="size-4" aria-hidden="true" />{t("Ändern")}</span>
    </button>
  );
}

/** Geräte-Auswahl (Vorlagen + Gruppen) – im Baukasten eingebettet und im Blatt „Dein Studio heute“. */
export function EquipmentPicker({ equipment, onChange }: { equipment: GEquip[]; onChange: (eq: GEquip[]) => void }) {
  const has = (q: GEquip) => equipment.includes(q);
  const toggle = (q: GEquip) => onChange(has(q) ? equipment.filter((x) => x !== q) : [...new Set([...equipment, q, "koerper" as GEquip])]);
  const same = (a: GEquip[], b: GEquip[]) => real(a).length === real(b).length && real(a).every((q) => b.includes(q));
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label={t("Vorlagen")}>
        {PRESETS.map((p) => (
          <button key={p.label} type="button" aria-pressed={same(equipment, p.eq)} onClick={() => onChange(p.eq)}
            className={cn("mv-press flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 text-center text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring", same(equipment, p.eq) ? "border-primary bg-primary/10" : "border-line bg-sunken")}>
            <p.icon className="size-5 text-primary" aria-hidden="true" />{t(p.label)}
          </button>
        ))}
      </div>
      {GROUPS.map((g) => (
        <ToggleGroupField key={g.label} label={`${t(g.label)} · ${g.items.filter(has).length}/${g.items.length}`}>
          {g.items.map((q) => <Toggle key={q} pressed={has(q)} onClick={() => toggle(q)}>{eqName(q)}</Toggle>)}
        </ToggleGroupField>
      ))}
    </div>
  );
}

export function EquipmentSheet({ open, onOpenChange, equipment, onChange }: { open: boolean; onOpenChange: (v: boolean) => void; equipment: GEquip[]; onChange: (eq: GEquip[]) => void }) {
  const same = (a: GEquip[], b: GEquip[]) => real(a).length === real(b).length && real(a).every((q) => b.includes(q));
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="no-scrollbar mv-train flex max-h-[92dvh] flex-col gap-0 overflow-hidden rounded-t-3xl p-0 md:mx-auto md:max-w-2xl">
        <SheetHeader className="border-b border-line px-4 pb-3 pt-4">
          <SheetTitle className="text-xl">{t("Dein Studio heute")}</SheetTitle>
          <SheetDescription>{t("Was ist heute da und frei? Kineo plant Workouts, Spiele und Schnellstart-Formate nur mit diesen Geräten.")}</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4"><EquipmentPicker equipment={equipment} onChange={onChange} /></div>
        <footer className="flex items-center gap-2 border-t border-line bg-background/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
          <Button variant="outline" size="sm" className="rounded-full" disabled={same(equipment, ALL_GEQUIP)} onClick={() => onChange(ALL_GEQUIP)}><CheckCheck aria-hidden="true" />{t("Alle")}</Button>
          <span className="flex-1 text-center text-xs text-foreground/75">{t("{n} Geräte ausgewählt", { n: real(equipment).length })}</span>
          <Button className="h-11 px-5" onClick={() => onOpenChange(false)}>{t("Fertig")}</Button>
        </footer>
      </SheetContent>
    </Sheet>
  );
}
