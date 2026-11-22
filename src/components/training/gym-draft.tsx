// Eigenes Workout aus der Studio-Bibliothek – wie die „Eigene Pause“ im Büro: Übungen sammeln (Korb),
// Reihenfolge, Ziel und Ablauf wählen, ansehen, als Favorit speichern oder starten.
import { AlertTriangle, ArrowDown, ArrowUp, Dumbbell, Eye, SlidersHorizontal, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Segmented } from "@/components/movelet-ui";
import { ExercisePhoto, gName } from "@/components/training/exercise-visual";
import { gById, type GymEx } from "@/data/gym";
import type { DraftFormat, DraftGoal } from "@/lib/gym-gen";
import { DRAFT_FORMATS, DRAFT_GOALS, type GymDraft } from "@/lib/gym-draft";
import { t, tn } from "@/i18n";

/** Leiste unten (wie im Büro): „Eigenes Workout · 4 Übungen · ca. 35 Min“ mit Bearbeiten und Ansehen. */
export function GymDraftBar({ count, minutes, onEdit, onOpen }: { count: number; minutes: number; onEdit: () => void; onOpen: () => void }) {
  return (
    <div className="mv-draft-bar sticky bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-20 md:bottom-4" data-tour="tr-draft">
      <div className="flex items-center gap-2 rounded-2xl border border-primary/50 bg-background/92 p-2 pl-3 shadow-[0_18px_50px_-18px_rgb(0_0_0/0.8)] backdrop-blur-xl sm:pl-4">
        <Dumbbell className="hidden size-5 shrink-0 text-primary min-[420px]:block" aria-hidden="true" />
        <p className="min-w-0 flex-1 text-sm leading-tight" aria-live="polite">
          <span className="block truncate font-semibold">{t("Eigenes Workout")}</span>
          <span className="block truncate text-xs tabular-nums text-foreground/75">{tn(count, "{n} Übung", "{n} Übungen")} · {t("{n} Min", { n: minutes })}</span>
        </p>
        <Button variant="outline" className="h-11 rounded-xl px-3 sm:px-4" onClick={onEdit} aria-label={t("Bearbeiten")}><SlidersHorizontal aria-hidden="true" /><span className="hidden sm:inline">{t("Bearbeiten")}</span></Button>
        <Button className="mv-cta h-11 rounded-xl" onClick={onOpen}><span className="mv-shine" aria-hidden="true" /><Eye aria-hidden="true" />{t("Ansehen")}</Button>
      </div>
    </div>
  );
}

const GOAL_TEXT: Record<DraftGoal, string> = { kraft: "Kraft · 4–6", aufbau: "Aufbau · 8–12", fitness: "Fitness · 10–15" };
const FORMAT_TEXT: Record<DraftFormat, string> = { klassisch: "Satz für Satz", supersatz: "Supersätze", zirkel: "Zirkel" };

/** Bearbeiten: Reihenfolge, Entfernen, Ziel, Ablauf, Aufwärmen & Ausklang – dann ansehen. */
export function GymDraftSheet({ open, onOpenChange, draft, setDraft, minutes, warn, onOpen }: {
  open: boolean; onOpenChange: (v: boolean) => void; draft: GymDraft; setDraft: (fn: (d: GymDraft) => GymDraft) => void;
  minutes: number; warn: (ex: GymEx) => string | null; onOpen: () => void;
}) {
  const move = (k: number, d: number) => setDraft((o) => {
    const j = k + d; if (j < 0 || j >= o.ids.length) return o;
    const ids = [...o.ids]; [ids[k], ids[j]] = [ids[j], ids[k]]; return { ...o, ids };
  });
  const remove = (k: number) => setDraft((o) => ({ ...o, ids: o.ids.filter((_, j) => j !== k) }));
  const clear = () => {
    const prev = draft;
    setDraft((o) => ({ ...o, ids: [] })); onOpenChange(false);
    toast(t("Eigenes Workout geleert"), { action: { label: t("Rückgängig"), onClick: () => setDraft(() => prev) } });
  };
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="no-scrollbar mv-train max-h-[90dvh] overflow-y-auto rounded-t-3xl px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:mx-auto md:max-w-2xl">
        <SheetHeader className="px-0">
          <SheetTitle className="flex items-center gap-2 text-xl"><Dumbbell className="size-5 text-primary" aria-hidden="true" />{t("Eigenes Workout")}</SheetTitle>
          <SheetDescription>{t("Reihenfolge, Ziel und Ablauf wählen – danach ansehen, als Favorit speichern oder starten.")}</SheetDescription>
        </SheetHeader>
        {draft.ids.length ? (
          <ol className="space-y-2" aria-label={t("Übungen im eigenen Workout")}>
            {draft.ids.map((id, k) => {
              const ex = gById(id); if (!ex) return null;
              const w = warn(ex);
              return (
                <li key={`${id}-${k}`} className="flex items-center gap-1.5 rounded-2xl border border-line bg-sunken/60 p-1.5">
                  <span className="w-5 shrink-0 text-center text-xs font-semibold tabular-nums text-foreground/70" aria-hidden="true">{k + 1}</span>
                  <ExercisePhoto ex={ex} compact className="aspect-[4/3] w-14 shrink-0 rounded-lg" />
                  <span className="min-w-0 flex-1 pl-1">
                    <span className="block text-sm font-medium leading-tight">{gName(ex)}</span>
                    {w && <span className="mt-0.5 flex items-center gap-1 text-[11px] text-warn"><AlertTriangle className="size-3 shrink-0" aria-hidden="true" />{w}</span>}
                  </span>
                  <Button variant="ghost" size="icon" className="size-11 shrink-0" disabled={k === 0} onClick={() => move(k, -1)} aria-label={t("{n} nach oben", { n: gName(ex) })}><ArrowUp aria-hidden="true" /></Button>
                  <Button variant="ghost" size="icon" className="size-11 shrink-0" disabled={k === draft.ids.length - 1} onClick={() => move(k, 1)} aria-label={t("{n} nach unten", { n: gName(ex) })}><ArrowDown aria-hidden="true" /></Button>
                  <Button variant="ghost" size="icon" className="size-11 shrink-0 text-foreground/70" onClick={() => remove(k)} aria-label={t("{n} entfernen", { n: gName(ex) })}><Trash2 aria-hidden="true" /></Button>
                </li>
              );
            })}
          </ol>
        ) : <p className="rounded-xl border border-dashed border-line px-3 py-4 text-sm text-foreground/80">{t("Noch leer – tippe bei einer Übung auf „Zum Workout“ oder auf das Plus im Bild.")}</p>}
        {minutes > 90 && <p className="flex items-start gap-1.5 rounded-xl border border-[var(--mv-warn)]/50 bg-[var(--mv-warn)]/10 px-3 py-2 text-xs"><AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warn" aria-hidden="true" />{t("Gut {n} Minuten – für ein kürzeres Workout weniger Übungen wählen oder „Zirkel“.", { n: minutes })}</p>}
        <div className="space-y-4 pt-1">
          <Segmented label={t("Ziel")} value={draft.goal} onChange={(g) => setDraft((o) => ({ ...o, goal: g }))} options={DRAFT_GOALS.map((g) => ({ value: g, label: t(GOAL_TEXT[g]) }))} />
          <Segmented label={t("Ablauf")} value={draft.format} onChange={(f) => setDraft((o) => ({ ...o, format: f }))} options={DRAFT_FORMATS.map((f) => ({ value: f, label: t(FORMAT_TEXT[f]) }))} />
          <label className="flex min-h-12 items-center gap-3 rounded-xl border border-line bg-sunken px-3">
            <Switch checked={draft.frame} onCheckedChange={(v) => setDraft((o) => ({ ...o, frame: v }))} />
            <span className="text-sm"><span className="block font-medium">{t("Aufwärmen & Ausklang")}</span><span className="block text-xs text-foreground/70">{t("5 Min Puls hoch vorher, 3 Min locker danach")}</span></span>
          </label>
        </div>
        <div className="sticky bottom-0 -mx-4 mt-2 flex gap-2 border-t border-line bg-background/95 px-4 pt-3 backdrop-blur">
          <Button variant="ghost" className="h-12 rounded-xl" disabled={!draft.ids.length} onClick={clear}><X aria-hidden="true" />{t("Leeren")}</Button>
          <Button className="mv-cta h-12 flex-1 rounded-xl" disabled={!draft.ids.length} onClick={onOpen}><span className="mv-shine" aria-hidden="true" /><Eye aria-hidden="true" />{t("Ansehen")} · {t("ca. {n} Min", { n: minutes })}</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
