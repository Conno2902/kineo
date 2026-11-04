import { useMemo, useState, type ReactNode } from "react";
import { Search, CornerDownLeft } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { ModalShortcutBoundary, useAppShortcut, useModalShortcutScope } from "@/components/shortcut-provider";
import { t } from "@/i18n";

export interface PaletteItem { id: string; group: string; label: string; hint?: string; icon?: ReactNode; keywords?: string; run: () => void }

/** Befehlspalette (Strg/⌘ + K): Aktionen, Bereiche, Einstellungen und Übungen per Suche. */
export function CommandPalette({ open, onOpenChange, items }: { open: boolean; onOpenChange: (v: boolean) => void; items: PaletteItem[] }) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    const f = n ? items.filter((i) => `${i.label} ${i.group} ${i.keywords ?? ""}`.toLowerCase().includes(n)) : items.filter((i) => i.group !== t("Übungen"));
    return f.slice(0, 40);
  }, [q, items]);
  const run = (i: PaletteItem) => { onOpenChange(false); setQ(""); setActive(0); i.run(); };
  let lastGroup = "";
  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) { setQ(""); setActive(0); } }}>
      <ModalShortcutBoundary active={open} name="palette">
      <PaletteKeys onDown={() => setActive((a) => Math.min(list.length - 1, a + 1))} onUp={() => setActive((a) => Math.max(0, a - 1))} onEnter={() => { if (list[active]) run(list[active]); }} />
      <DialogContent className="mv-palette top-[18%] max-w-xl translate-y-0 gap-0 overflow-hidden border-line-strong p-0 sm:max-w-xl">
        <DialogTitle className="sr-only">{t("Befehlspalette")}</DialogTitle>
        <DialogDescription className="sr-only">{t("Suche nach Aktionen, Bereichen und Übungen. Pfeiltasten wählen, Eingabe führt aus.")}</DialogDescription>
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="size-4 text-foreground/70" aria-hidden="true" />
          <input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setActive(0); }}
            role="combobox" aria-expanded="true" aria-controls="cmd-list" aria-activedescendant={list[active] ? `cmd-${list[active].id}` : undefined}
            aria-label={t("Befehl oder Übung suchen")} placeholder={t("Befehl oder Übung suchen …")}
            className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-foreground/50" />
          <kbd className="rounded border border-line px-1.5 py-0.5 text-[10px] text-foreground/70">Esc</kbd>
        </div>
        <ul id="cmd-list" role="listbox" aria-label={t("Ergebnisse")} className="max-h-[50vh] overflow-y-auto p-2">
          {list.length === 0 && <li className="px-3 py-6 text-center text-sm text-foreground/75">{t("Nichts gefunden.")}</li>}
          {list.map((i, k) => {
            const head = i.group !== lastGroup ? i.group : null; lastGroup = i.group;
            return (
              <li key={i.id} role="presentation">
                {head && <p className="px-3 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-foreground/60">{head}</p>}
                <div id={`cmd-${i.id}`} role="option" aria-selected={k === active} onMouseEnter={() => setActive(k)} onClick={() => run(i)}
                  className={cn("flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm", k === active ? "bg-primary/15 text-foreground shadow-[inset_0_0_0_1px_var(--primary)]" : "text-foreground/90")}>
                  <span className="grid size-7 place-items-center rounded-md bg-glass-strong text-primary">{i.icon}</span>
                  <span className="min-w-0 flex-1 truncate">{i.label}</span>
                  {i.hint && <span className="text-xs text-foreground/60">{i.hint}</span>}
                  {k === active && <CornerDownLeft className="size-3.5 text-foreground/60" aria-hidden="true" />}
                </div>
              </li>
            );
          })}
        </ul>
        <p className="border-t border-line px-4 py-2 text-[11px] text-foreground/60">{t("↑ ↓ wählen · Eingabe ausführen · Strg/⌘ K öffnen")}</p>
      </DialogContent>
      </ModalShortcutBoundary>
    </Dialog>
  );
}

function PaletteKeys({ onDown, onUp, onEnter }: { onDown: () => void; onUp: () => void; onEnter: () => void }) {
  const scope = useModalShortcutScope();
  useAppShortcut("arrowdown", onDown, { scope, enableOnFormTags: true, allowRepeat: true, description: t("Nächstes Ergebnis") });
  useAppShortcut("arrowup", onUp, { scope, enableOnFormTags: true, allowRepeat: true, description: t("Voriges Ergebnis") });
  useAppShortcut("enter", onEnter, { scope, enableOnFormTags: true, description: t("Ausführen") });
  return null;
}
