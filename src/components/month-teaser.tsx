// Hinweis am Monatsanfang (Welle 9): „Dein November ist fertig“ – öffnet den Monatsrückblick, lässt sich ausblenden.
import { Play, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { locale, t } from "@/i18n";

export function MonthTeaser({ ym, onOpen, onDismiss }: { ym: [number, number]; onOpen: () => void; onDismiss: () => void }) {
  const name = new Date(ym[0], ym[1], 1).toLocaleDateString(locale(), { month: "long" });
  return (
    <div className="mv-ms-teaser relative flex items-center gap-3 overflow-hidden rounded-2xl border border-line bg-glass px-3 py-2.5" role="region" aria-label={t("Monatsrückblick")}>
      <span className="mv-ms-teaser-orb grid size-10 shrink-0 place-items-center rounded-xl text-[11px] font-bold uppercase text-white" aria-hidden="true">{name.slice(0, 3)}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{t("Dein {m} ist fertig", { m: name })}</span>
        <span className="block truncate text-xs text-foreground/75">{t("Ein Monat Bewegung als Story – in einer halben Minute.")}</span>
      </span>
      <Button size="sm" className="mv-cta h-10 shrink-0 rounded-xl" onClick={onOpen}><span className="mv-shine" aria-hidden="true" /><Play aria-hidden="true" />{t("Ansehen")}</Button>
      <button type="button" onClick={onDismiss} className="mv-hit grid size-9 shrink-0 place-items-center rounded-full text-foreground/60 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring" aria-label={t("Hinweis ausblenden")}>
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
