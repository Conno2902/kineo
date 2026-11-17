// Workout-Baukasten: Ziel ist durch die angetippte Kachel gesetzt – EINE Seite mit genau den Fragen, die das Workout verändern.
// Reihenfolge: 1 Zeit → 2 Härte → 3 Geräte → 4 Aufbau (Kineo wählt) → Mehr Optionen (zugeklappt). Alles vorbelegt, jede Angabe genau einmal.
// Smartphone: Blatt von unten mit fester Aktion unten. Tablet/Desktop: zentriertes Fenster, gleiche Reihenfolge.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ChevronDown, Dumbbell, Footprints, Layers, Pencil, Repeat, Sparkles, Square, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Segmented, Toggle } from "@/components/movelet-ui";
import { AbsOptions } from "@/components/training/abs-options";
import { EquipmentPicker, eqName, real } from "@/components/training/equipment-sheet";
import { ALL_GEQUIP, GEQUIP_LABEL, MAT_TOOLS, type GEquip } from "@/data/gym";
import { CORE_FORMATS, FOCUS_LABEL, GOAL_LABEL, HIIT_FORMATS, HYROX_MODES, MOB_FORMATS, STRENGTH_FORMATS, VARIANT_LABEL, type GFocus, type GGoal } from "@/lib/gym-gen";
import type { AbsPrefs, GymPrefs } from "@/lib/gym-store";
import { t, getLang } from "@/i18n";
import { cn } from "@/lib/utils";

export interface GoalDef { id: GGoal; icon: LucideIcon; desc: string; glow: string }
/** Kurzbeschreibung je Format – damit klar ist, was man wählt. */
const FORMAT_DESC: Record<string, string> = {
  auto: "Kineo wählt passend zu deiner Woche",
  klassisch: "Sätze mit Pause, Übung für Übung", supersatz: "2 Übungen im Wechsel – spart Zeit", triset: "3 Übungen am Stück", zirkel: "Alle Übungen als Runde", emomkraft: "Jede Minute ein schwerer Satz",
  "10x1": "10 × 1 Min hart, 1 Min locker", "4x4": "4 × 4 Min, stärkster Ausdauerreiz", "30-30": "30 s hart, 30 s locker", "40-20": "40 s hart, 20 s Pause", pyramide: "Intervalle auf- und absteigend",
  amrap: "So viele Runden wie möglich", emom: "Jede Minute eine Aufgabe", tabata: "20 s Vollgas · 10 s Pause", koerper: "Ohne Geräte", trx: "Am Schlingentrainer", kettlebell: "Swings, Cleans & Co.",
  stationen: "Hyrox-Stationen einzeln", compromised: "Laufen + Stationen im Wechsel", engine: "Ausdauerbasis", kraft: "Kraft für die Stationen", simulation: "Wettkampf durchspielen",
  sixpack: "Strukturiertes Bauchprogramm", saetze: "Rumpfübungen in Sätzen",
  flow: "Fließende Ganzkörper-Mobility", huefte: "Hüfte, Beine, Rücken", oberkoerper: "Schultern, Brustwirbelsäule", regeneration: "Sanft, für Ruhetage", stretch: "Lange Dehnungen", faszien: "Rolle + Dehnen",
};
/** Formate, die ein bestimmtes Gerät brauchen – wird beim Wählen automatisch ergänzt. */
const FORMAT_NEEDS: Record<string, GEquip[]> = { trx: ["schlinge"], kettlebell: ["kettlebell"], faszien: ["rolle"] };
const formatsOf = (g: GGoal) => (g === "hiit" ? HIIT_FORMATS : g === "hyrox" ? HYROX_MODES : g === "core" ? CORE_FORMATS : g === "mobil" ? MOB_FORMATS : STRENGTH_FORMATS) as readonly string[];
const INT_LABEL = { locker: "Locker", normal: "Normal", hart: "Hart" } as const;
const HARD_LABEL = { sanft: "Sanft", fordernd: "Fordernd", hart: "Hart", extrem: "Extrem" } as const;

export function WorkoutBuilder({ open, onClose, goals, prefs, setPrefs, abs, setAbs, restricted, readyNote, mobWeek, six, onCreate, estimate }: {
  open: boolean; onClose: () => void; goals: GoalDef[];
  prefs: GymPrefs; setPrefs: (p: Partial<GymPrefs>) => void; abs: AbsPrefs; setAbs: (p: Partial<AbsPrefs>) => void;
  restricted: boolean; readyNote: boolean; mobWeek: number; six: { phase: number; week: number; hoursSince: number | null }; onCreate: () => void;
  /** Geschätzte Dauer (Min) des Workouts mit den aktuellen Einstellungen bei m gewählten Minuten. */
  estimate: (m: number) => number;
}) {
  const [goalOpen, setGoalOpen] = useState(false);
  const [eqOpen, setEqOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  useEffect(() => { if (open) { setGoalOpen(false); setEqOpen(false); setMoreOpen(false); } }, [open]);
  const goal: GGoal = restricted && (prefs.goal === "hiit" || prefs.goal === "hyrox") ? "fitness" : prefs.goal;
  const variant = prefs.variants?.[goal] ?? "auto";
  const isAbs = goal === "core" && (variant === "auto" || variant === "sixpack");
  const mat = isAbs && abs.mat !== false;
  // Sixpack & Core: mehr als 45 Min reiner Rumpf ist nicht sinnvoll – daher kürzere Zeitauswahl
  const minutes = isAbs ? abs.minutes ?? 20 : goal === "core" ? Math.min(45, prefs.minutes) : prefs.minutes;
  const strength = goal === "kraft" || goal === "aufbau" || goal === "fitness";
  const L = getLang() === "en" ? 1 : 0;
  const eqReal = real(prefs.equipment); const nEq = eqReal.length, allEq = real(ALL_GEQUIP).length;
  const g = goals.find((x) => x.id === goal) ?? goals[0];
  const [added, setAdded] = useState<GEquip[]>([]);
  const pickFormat = (v: string) => {
    const need = (FORMAT_NEEDS[v] ?? []).filter((q) => !prefs.equipment.includes(q));
    setAdded(need);
    setPrefs({ variants: { ...prefs.variants, [goal]: v }, ...(need.length ? { equipment: [...new Set([...prefs.equipment, ...need])] } : {}) });
  };
  const eqText = nEq >= allEq ? t("Alle Geräte") : nEq === 0 ? t("Nur Körpergewicht") : t("{n} Geräte", { n: nEq });
  const fmtText = variant === "auto" ? t("Kineo wählt") : t(VARIANT_LABEL[variant] ?? variant);
  const hardText = isAbs ? t(HARD_LABEL[abs.hard ?? "fordernd"]) : t(INT_LABEL[restricted ? "locker" : prefs.intensity]);
  const extras = [strength && prefs.focus !== "auto" ? t(FOCUS_LABEL[prefs.focus as GFocus]) : "", strength && prefs.absFinisher ? t("Bauch-Finisher") : "", goal !== "mobil" && prefs.mobPrep !== false ? t("Mobility vor/nach") : "", goal === "hyrox" ? t("Division") : ""].filter(Boolean);
  // Zeit plausibel: je Option die tatsächlich erreichbare Dauer – weicht sie deutlich ab, steht „≈ X Min“ direkt am Knopf
  const all = goal === "core" ? [10, 15, 20, 30, 45] : [20, 30, 45, 60, 75, 90, 120];
  const sig = JSON.stringify([goal, variant, prefs.intensity, prefs.equipment, prefs.focus, prefs.absFinisher, prefs.mobPrep, abs, open]);
  const est = useMemo(() => (open ? Object.fromEntries(all.map((m) => [m, estimate(m)])) as Record<number, number> : {} as Record<number, number>), [sig]);
  const times = all;
  const maxEst = Math.max(0, ...Object.values(est));
  const short = est[minutes] != null && est[minutes] < minutes * 0.8;
  const summary = [`${est[minutes] && Math.abs(est[minutes] - minutes) > minutes * 0.15 ? `≈ ${est[minutes]}` : minutes} ${t("Min")}`, hardText, mat ? t("Matte") : eqText, fmtText].join(" · ");
  const card = (on: boolean) => cn("mv-press rounded-2xl border text-left focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-40", on ? "border-primary bg-primary/10 shadow-[0_0_24px_-12px_var(--primary)]" : "border-line bg-sunken hover:border-line-strong");
  const q = (n: number, title: string, text?: ReactNode, right?: ReactNode) => (
    <div className="mb-2.5 flex items-start gap-2.5">
      <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-primary/15 text-xs font-bold text-primary" aria-hidden="true">{n}</span>
      <div className="min-w-0 flex-1">
        <h3 className="text-base font-semibold leading-tight">{title}</h3>
        {text && <p className="mt-0.5 text-xs text-foreground/70">{text}</p>}
      </div>
      {right}
    </div>
  );
  const formats = ["auto", ...formatsOf(goal)];
  const hasMore = goal !== "mobil";

  return (
    <Sheet open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <SheetContent side="bottom" className="no-scrollbar mv-train flex max-h-[94dvh] flex-col gap-0 overflow-hidden rounded-t-3xl p-0 md:mx-auto md:mb-4 md:max-h-[min(92dvh,56rem)] md:max-w-2xl md:rounded-3xl">
        <SheetHeader className="border-b border-line px-4 pb-3 pt-4 md:px-6">
          <div className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl text-white" style={{ background: g.glow }} aria-hidden="true"><g.icon className="size-5" /></span>
            <div className="min-w-0 flex-1">
              <SheetTitle className="text-xl leading-tight">{t(GOAL_LABEL[goal])}</SheetTitle>
              <SheetDescription className="text-sm">{t(g.desc)}</SheetDescription>
            </div>
            <Button variant="ghost" size="sm" className="mr-8 h-9 shrink-0" aria-expanded={goalOpen} onClick={() => setGoalOpen((v) => !v)}><Repeat aria-hidden="true" /><span className="max-sm:sr-only">{t("Ziel wechseln")}</span></Button>
          </div>
          {goalOpen && (
            <div className="no-scrollbar -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label={t("Ziel")}>
              {goals.map((x) => {
                const dis = restricted && (x.id === "hiit" || x.id === "hyrox");
                return (
                  <button key={x.id} type="button" disabled={dis} aria-pressed={goal === x.id} onClick={() => { setPrefs({ goal: x.id }); setGoalOpen(false); setAdded([]); }}
                    className={cn("mv-press flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold disabled:opacity-40", goal === x.id ? "border-primary bg-primary/12" : "border-line bg-sunken")}>
                    <x.icon className="size-4" aria-hidden="true" />{t(GOAL_LABEL[x.id])}
                  </button>
                );
              })}
            </div>
          )}
        </SheetHeader>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-4 py-4 md:px-6 md:py-5">
          {/* 1 Zeit */}
          <section aria-label={t("Zeit")}>
            {q(1, t("Wie viel Zeit hast du?"), t("Inklusive Aufwärmen und Abwärmen."))}
            <div className={cn("grid gap-1.5", times.length <= 5 ? "grid-cols-5" : "grid-cols-4 sm:grid-cols-7")}>
              {times.map((m) => (
                <button key={m} type="button" aria-pressed={minutes === m} onClick={() => (isAbs ? setAbs({ minutes: m }) : setPrefs({ minutes: m }))}
                  className={cn("mv-press flex h-12 flex-col items-center justify-center rounded-xl border text-base font-semibold tabular-nums focus-visible:outline-2 focus-visible:outline-ring", minutes === m ? "border-primary bg-primary text-primary-foreground" : "border-line bg-sunken")}>
                  {m}<span className={cn("text-[10px] font-normal", minutes === m ? "text-primary-foreground/80" : "text-foreground/60")}>{est[m] && Math.abs(est[m] - m) > m * 0.15 ? `≈ ${est[m]} ${t("Min")}` : t("Min")}</span>
                </button>
              ))}
            </div>
            {short && <p className="mt-2 rounded-xl bg-sunken px-3 py-2 text-xs text-foreground/80">{t("Dieses Format ist nach etwa {n} Min sinnvoll ausgereizt – für mehr Zeit „Kineo wählt“ oder ein anderes Format nehmen.", { n: maxEst })}</p>}
          </section>

          {/* 2 Härte */}
          <section aria-label={t("Härte")}>
            {q(2, t("Wie hart?"), readyNote ? t("Deine Tagesform fließt automatisch mit ein.") : undefined)}
            {isAbs ? <AbsOptions value={abs} onChange={setAbs} restricted={restricted} hideMat /> : (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {(["locker", "normal", "hart"] as const).map((v) => {
                    const dis = restricted && v !== "locker";
                    const on = (restricted ? "locker" : prefs.intensity) === v;
                    return (
                      <button key={v} type="button" disabled={dis} aria-pressed={on} onClick={() => setPrefs({ intensity: v })} className={cn(card(on), "px-3 py-2.5")}>
                        <span className="block text-sm font-semibold">{t(INT_LABEL[v])}</span>
                        <span className="block text-[11px] leading-snug text-foreground/70">{t(v === "locker" ? "Mehr Reserve, längere Pausen – gut an müden Tagen." : v === "hart" ? "Nah an der Grenze, kürzere Pausen." : "Fordernd mit 1–3 Wiederholungen Reserve.")}</span>
                      </button>
                    );
                  })}
                </div>
                {restricted && <p className="mt-1 text-xs text-warn">{t("Laut Gesundheits-Check: nur lockere Workouts, kein HIIT und keine Hyrox-Simulation – bitte vorher ärztlich abklären.")}</p>}
              </>
            )}
          </section>

          {/* 3 Geräte */}
          <section aria-label={t("Geräte")}>
            {isAbs ? (
              <>
                {q(3, t("Wo trainierst du?"))}
                <div className="grid grid-cols-2 gap-2">
                  {[{ on: true, icon: Square, label: "Auf der Matte", desc: "alles an einem Platz" }, { on: false, icon: Dumbbell, label: "Mit Studio-Geräten", desc: "Kabel, Maschine, Stange" }].map((o) => (
                    <button key={String(o.on)} type="button" aria-pressed={mat === o.on} onClick={() => setAbs({ mat: o.on })} className={cn(card(mat === o.on), "flex items-center gap-2.5 px-3 py-3")}>
                      <o.icon className="size-6 shrink-0 text-primary" aria-hidden="true" />
                      <span className="min-w-0"><span className="block text-sm font-semibold">{t(o.label)}</span><span className="block text-[11px] text-foreground/70">{t(o.desc)}</span></span>
                    </button>
                  ))}
                </div>
                {mat && (
                  <div className="mt-3">
                    <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold"><Layers className="size-3.5" aria-hidden="true" />{t("Hilfsmittel an der Matte")} <span className="font-normal text-foreground/60">· {t("Körpergewicht ist immer dabei.")}</span></p>
                    <div className="flex flex-wrap gap-1.5">
                      {MAT_TOOLS.map((x) => { const tools = abs.tools ?? ["kurzhantel"]; return <Toggle key={x} pressed={tools.includes(x)} onClick={() => setAbs({ tools: tools.includes(x) ? tools.filter((y) => y !== x) : [...tools, x] })}>{GEQUIP_LABEL[x][L]}</Toggle>; })}
                    </div>
                  </div>
                )}
              </>
            ) : null}
            {!mat && (
              <>
                {q(isAbs ? 4 : 3, t("Welche Geräte sind frei?"), t("Gespeichert für alle Workouts und Spiele – meist nur kurz bestätigen."))}
                <div className="rounded-2xl border border-line bg-sunken/70">
                  <button type="button" aria-expanded={eqOpen} onClick={() => setEqOpen((v) => !v)} className="mv-press flex w-full items-center gap-3 px-3 py-3 text-left focus-visible:outline-2 focus-visible:outline-ring">
                    <Dumbbell className="size-5 shrink-0 text-primary" aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{eqText}</span>
                      <span className="block truncate text-xs text-foreground/70">{nEq === 0 ? t("Kineo plant nur Körpergewichtsübungen.") : eqReal.slice(0, 6).map(eqName).join(", ") + (nEq > 6 ? ` +${nEq - 6}` : "")}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1 rounded-full border border-line px-2.5 py-1 text-xs font-semibold">{eqOpen ? t("Fertig") : <><Pencil className="size-3" aria-hidden="true" />{t("Ändern")}</>}</span>
                  </button>
                  {eqOpen && <div className="border-t border-line p-3"><EquipmentPicker equipment={prefs.equipment} onChange={(eq) => { setPrefs({ equipment: eq }); setAdded([]); }} /></div>}
                </div>
                {added.length > 0 && <p className="mt-1.5 text-xs font-semibold text-primary">{t("{q} für dieses Format ergänzt.", { q: added.map(eqName).join(", ") })}</p>}
              </>
            )}
          </section>

          {/* 4 Aufbau */}
          <section aria-label={t("Aufbau")}>
            {q(isAbs && !mat ? 5 : 4, t("Wie soll es aufgebaut sein?"), t("Ohne Wahl stellt Kineo passend zu deinen letzten Workouts zusammen."))}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {formats.map((v) => {
                const need = (FORMAT_NEEDS[v] ?? []).filter((x) => !prefs.equipment.includes(x));
                const on = variant === v;
                return (
                  <button key={v} type="button" aria-pressed={on} onClick={() => pickFormat(v)} className={cn(card(on), "px-3 py-2.5", v === "auto" && "col-span-2 sm:col-span-3 flex items-center gap-2.5")}>
                    {v === "auto" && <Sparkles className="size-5 shrink-0 text-primary" aria-hidden="true" />}
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold leading-tight">{v === "auto" ? t("Kineo wählt (empfohlen)") : t(VARIANT_LABEL[v] ?? v)}</span>
                      <span className="block text-[11px] leading-snug text-foreground/70">{t(FORMAT_DESC[v] ?? "")}</span>
                      {need.length > 0 && <span className="mt-1 block text-[10px] font-semibold text-primary">{t("+ {q} wird ergänzt", { q: need.map(eqName).join(", ") })}</span>}
                    </span>
                  </button>
                );
              })}
            </div>
            {goal === "mobil" && <p className="mt-2 text-xs text-foreground/75">{t("Mobility diese Woche: {n} · Ziel 2–3×. Fortschritte zeigen sich nach etwa 4–6 Wochen.", { n: mobWeek })}</p>}
            {goal === "core" && <p className="mt-2 text-xs text-foreground/75">{t("Sixpack · Phase {p}/3 · diese Woche {w} von 2–3 Workouts", { p: six.phase, w: six.week })}{six.hoursSince != null && six.hoursSince < 44 ? ` · ${t("letzte vor {h} h", { h: Math.round(six.hoursSince) })}` : ""}</p>}
          </section>

          {/* Mehr Optionen (zugeklappt) */}
          {hasMore && (
            <section aria-label={t("Mehr Optionen")} className="rounded-2xl border border-line">
              <button type="button" aria-expanded={moreOpen} onClick={() => setMoreOpen((v) => !v)} className="mv-press flex w-full items-center gap-3 px-3 py-3 text-left focus-visible:outline-2 focus-visible:outline-ring">
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{t("Mehr Optionen")}</span>
                  <span className="block truncate text-xs text-foreground/70">{extras.length ? extras.join(" · ") : t("Schwerpunkt, Bauch-Finisher, Mobility")}</span></span>
                <ChevronDown className={cn("size-5 shrink-0 transition-transform", moreOpen && "rotate-180")} aria-hidden="true" />
              </button>
              {moreOpen && (
                <div className="space-y-3 border-t border-line p-3">
                  {strength && (
                    <Segmented label={t("Schwerpunkt")} value={prefs.focus} onChange={(f) => setPrefs({ focus: f })}
                      options={[{ value: "auto", label: t("Automatisch") }, ...(["ganz", "ober", "unter", "push", "pull"] as GFocus[]).map((f) => ({ value: f, label: t(FOCUS_LABEL[f]) }))]} />
                  )}
                  {strength && (
                    <div className="flex items-center justify-between gap-3 rounded-xl bg-sunken px-3 py-2.5">
                      <Label htmlFor="wb-absfin" className="min-w-0 text-sm"><Layers className="mr-1.5 inline size-4 text-primary" aria-hidden="true" />{t("Bauch-Finisher anhängen")}<span className="block text-xs font-normal text-foreground/65">{t("2 Bauch-Supersätze am Ende, etwa 7 Min – zählt fürs Sixpack-Ziel")}</span></Label>
                      <Switch id="wb-absfin" checked={!!prefs.absFinisher} onCheckedChange={(v) => setPrefs({ absFinisher: v })} />
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-sunken px-3 py-2.5">
                      <Label htmlFor="wb-mobprep" className="min-w-0 text-sm"><Footprints className="mr-1.5 inline size-4 text-primary" aria-hidden="true" />{t("Mobilisieren & Dehnen einbauen")}<span className="block text-xs font-normal text-foreground/65">{t("Vorher 3 dynamische Übungen, nachher gezielte Dehnungen – ab 30 Min")}</span></Label>
                      <Switch id="wb-mobprep" checked={prefs.mobPrep !== false} onCheckedChange={(v) => setPrefs({ mobPrep: v })} />
                    </div>
                  {goal === "hyrox" && (
                    <Segmented label={t("Hyrox-Division (Gewichte)")} value={prefs.hyroxDiv} onChange={(d) => setPrefs({ hyroxDiv: d })}
                      options={[{ value: "open_w", label: t("Open Frauen") }, { value: "open_m", label: t("Open Männer") }, { value: "pro_w", label: t("Pro Frauen") }, { value: "pro_m", label: t("Pro Männer") }]} />
                  )}
                </div>
              )}
            </section>
          )}
        </div>

        <footer className="flex items-center gap-3 border-t border-line bg-background/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 md:px-6">
          <span className="min-w-0 flex-1 text-sm"><span className="block text-[11px] font-semibold uppercase tracking-wider text-foreground/60">{t(GOAL_LABEL[goal])}</span><span className="block truncate font-medium tabular-nums">{summary}</span></span>
          <Button className="mv-cta h-12 shrink-0 px-5 text-base" onClick={onCreate}><span className="mv-shine" aria-hidden="true" /><Sparkles aria-hidden="true" />{t("Erstellen")}</Button>
        </footer>
      </SheetContent>
    </Sheet>
  );
}
