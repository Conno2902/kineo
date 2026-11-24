// Wissensbox (Welle 10): alle Wissenshappen, die in den Übergängen der Pausen aufgetaucht sind – mit Quelle und
// Einordnung. Noch nicht entdeckte Happen bleiben verdeckt (auf Wunsch aufdeckbar); neue seit dem letzten Öffnen leuchten auf.
import { useEffect, useMemo, useRef, useState } from "react";
import { bitesOn, setBitesOn, useSeenBites } from "@/lib/knowledge-prefs";
import { BookOpen, Eye, EyeOff, Lightbulb, Lock, Sparkles } from "lucide-react";
import { KnowledgeQuiz } from "@/components/knowledge-quiz";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { BITES, BITE_KIND_LABEL, type Bite, type BiteKind } from "@/data/knowledge";
import { CTX_LABEL, CTX_ORDER, type Ctx } from "@/data/effects";
import { locale, t } from "@/i18n";
import { cn } from "@/lib/utils";

const BOX_SEEN = "kineo:wissen:box";

const KIND_TONE: Record<BiteKind, string> = {
  studie: "bg-primary/15 text-primary", uebersicht: "bg-[var(--mv-accent2)]/15 text-[var(--mv-accent2)]", leitlinie: "bg-[var(--mv-rec-ok)]/15 text-[var(--mv-rec-ok)]",
  fachmeinung: "bg-[var(--mv-warn)]/15 text-warn", grundlagen: "bg-track text-foreground/80", praxis: "bg-track text-foreground/80",
};

function BiteCard({ b, at, fresh, className }: { b: Bite; at?: string; fresh?: boolean; className?: string }) {
  return (
    <article className={cn("mv-kb-card relative rounded-2xl border border-line bg-sunken/70 p-3", fresh && "mv-kb-new border-primary/60", className)}>
      <p className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
        <span className={cn("rounded-full px-2 py-0.5", KIND_TONE[b.kind])}>{t(BITE_KIND_LABEL[b.kind])}</span>
        {b.ctx.slice(0, 2).map((c) => <span key={c} className="rounded-full bg-track px-2 py-0.5 font-medium text-foreground/75">{t(CTX_LABEL[c])}</span>)}
        {fresh && <span className="ml-auto rounded-full bg-primary px-2 py-0.5 text-primary-foreground">{t("Neu")}</span>}
      </p>
      <p className="mt-2 text-sm leading-snug">{t(b.text)}</p>
      <p className="mt-1.5 text-[11px] leading-snug text-foreground/65">{t(b.src)}{at ? ` · ${t("entdeckt am {d}", { d: new Date(at).toLocaleDateString(locale(), { day: "numeric", month: "short" }) })}` : ""}</p>
    </article>
  );
}

export function KnowledgeBox({ open, onOpenChange, tab }: { open: boolean; onOpenChange: (v: boolean) => void; /** Beim Öffnen direkt zum Quiz */ tab?: "sammlung" | "quiz" }) {
  const seen = useSeenBites();
  const [view, setView] = useState<"sammlung" | "quiz">(tab ?? "sammlung");
  useEffect(() => { if (open) setView(tab ?? "sammlung"); }, [open, tab]);
  const [filter, setFilter] = useState<Ctx | "alle">("alle");
  const [reveal, setReveal] = useState(false);
  const [on, setOn] = useState(bitesOn);
  /* Zeitpunkt des letzten Öffnens – alles danach Entdeckte gilt als „neu“ */
  const [since, setSince] = useState<number>(() => { try { return Number(localStorage.getItem(BOX_SEEN) ?? 0); } catch { return 0; } });
  /* Erst beim Schließen (nach dem Ansehen) gilt alles Bisherige als gesehen */
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open) { wasOpen.current = true; return; }
    if (!wasOpen.current) return;
    wasOpen.current = false;
    try { const now = Date.now(); localStorage.setItem(BOX_SEEN, String(now)); setSince(now); } catch { /* ohne Speicher */ }
  }, [open]);
  const total = BITES.length, n = BITES.filter((b) => seen[b.id]).length;
  const ctxs = useMemo(() => CTX_ORDER.filter((c) => BITES.some((b) => b.ctx.includes(c))), []);
  const list = useMemo(() => {
    const l = BITES.filter((b) => filter === "alle" || b.ctx.includes(filter));
    return [...l.filter((b) => seen[b.id]).sort((a, b) => seen[b.id].localeCompare(seen[a.id])), ...l.filter((b) => !seen[b.id])];
  }, [filter, seen]);
  const pct = total ? n / total : 0;
  const R = 26, C = 2 * Math.PI * R;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="mx-auto max-h-[92dvh] max-w-3xl overflow-y-auto rounded-t-3xl pr-0 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <SheetHeader className="pr-12">
          <SheetTitle className="flex items-center gap-2"><BookOpen className="size-5 text-primary" aria-hidden="true" />{t("Wissensbox")}</SheetTitle>
          <SheetDescription>{t("{n} von {total} Wissenshappen entdeckt – in den Übergängen deiner Pausen und im Quiz.", { n, total })}</SheetDescription>
        </SheetHeader>
        <div className="space-y-4 px-4">
          <div role="tablist" aria-label={t("Wissensbox")} className="grid grid-cols-2 gap-1 rounded-2xl border border-line bg-sunken/70 p-1">
            {([["sammlung", t("Sammlung"), BookOpen], ["quiz", t("Quiz"), Sparkles]] as const).map(([id, label, Icon]) => (
              <button key={id} type="button" role="tab" id={`kb-tab-${id}`} aria-selected={view === id} aria-controls={`kb-panel-${id}`} onClick={() => setView(id)}
                className={cn("mv-press flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring",
                  view === id ? "bg-primary text-primary-foreground shadow-[0_0_24px_-8px_var(--primary)]" : "text-foreground/80 hover:bg-glass-strong")}>
                <Icon className="size-4" aria-hidden="true" />{label}
              </button>
            ))}
          </div>
          {view === "quiz" ? (
            <div role="tabpanel" id="kb-panel-quiz" aria-labelledby="kb-tab-quiz" data-tour="kb-quiz"><KnowledgeQuiz onCollection={() => setView("sammlung")} /></div>
          ) : (
          <div role="tabpanel" id="kb-panel-sammlung" aria-labelledby="kb-tab-sammlung" className="space-y-4">
          <div className="flex items-center gap-4 rounded-2xl border border-line bg-glass p-3">
            <svg viewBox="0 0 64 64" className="size-16 shrink-0 -rotate-90" role="img" aria-label={t("{n} von {total} entdeckt", { n, total })}>
              <circle cx="32" cy="32" r={R} fill="none" stroke="var(--mv-track)" strokeWidth="7" />
              <circle className="mv-kb-ring" cx="32" cy="32" r={R} fill="none" stroke="var(--primary)" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${C * pct} ${C}`} />
            </svg>
            <div className="min-w-0 flex-1">
              <p className="text-2xl font-semibold tabular-nums">{n}<span className="text-base font-medium text-foreground/70"> / {total}</span></p>
              <p className="text-xs text-foreground/75">{n === total ? t("Alles entdeckt – stark!") : t("Jeder Happen ist ein Satz mit Quelle: Studie, Leitlinie oder Praxis – ehrlich eingeordnet.")}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <Switch checked={on} onCheckedChange={(v) => { setOn(v); setBitesOn(v); }} aria-label={t("Wissenshappen in Pausen zeigen")} />
              {t("In Pausen zeigen")}
            </label>
            <button type="button" aria-pressed={reveal} onClick={() => setReveal((v) => !v)}
              className="mv-press inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring">
              {reveal ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}{reveal ? t("Verdeckte wieder verbergen") : t("Alle aufdecken")}
            </button>
          </div>
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label={t("Nach Alltagssituation filtern")}>
            {(["alle", ...ctxs] as (Ctx | "alle")[]).map((c) => {
              const cnt = c === "alle" ? n : BITES.filter((b) => b.ctx.includes(c) && seen[b.id]).length;
              const all = c === "alle" ? total : BITES.filter((b) => b.ctx.includes(c)).length;
              return (
                <button key={c} type="button" aria-pressed={filter === c} onClick={() => setFilter(c)}
                  className={cn("mv-press shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-ring",
                    filter === c ? "border-primary bg-primary text-primary-foreground" : "border-line bg-sunken text-foreground/80")}>
                  {c === "alle" ? t("Alle") : t(CTX_LABEL[c])} <span className="tabular-nums opacity-75">{cnt}/{all}</span>
                </button>
              );
            })}
          </div>
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {list.map((b) => {
              const at = seen[b.id];
              if (at || reveal) return <li key={b.id}><BiteCard b={b} at={at} fresh={!!at && Date.parse(at) > since} className={!at ? "opacity-75" : undefined} /></li>;
              return (
                <li key={b.id}>
                  <div className="mv-kb-lock relative flex h-full min-h-[6.5rem] flex-col justify-between overflow-hidden rounded-2xl border border-dashed border-line p-3">
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground/70"><Lock className="size-3.5" aria-hidden="true" />{t("Noch verborgen")} · {t(CTX_LABEL[b.ctx[0]])}</span>
                    <span className="mv-kb-blur select-none text-sm leading-snug text-foreground/40" aria-hidden="true">{"▆▆▆ ▆▆▆▆ ▆▆ ▆▆▆▆▆ ▆▆▆ ▆▆▆▆ ▆▆▆▆▆▆ ▆▆"}</span>
                    <span className="sr-only">{t("Wird in einer Pause entdeckt")}</span>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="flex items-start gap-2 text-xs text-foreground/70"><Lightbulb className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />{t("Einordnung: Eine einzelne Studie ist ein Hinweis, kein Beweis. Übersichtsarbeiten und Leitlinien fassen viele Studien zusammen.")}</p>
          </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** Einstieg in die Wissensbox (Fortschritt › Erfolge, Rückmeldung nach der Pause): Fortschritt plus zuletzt Entdecktes. */
export function KnowledgeEntry({ onOpen, className, compact }: { onOpen: () => void; className?: string; compact?: boolean }) {
  const seen = useSeenBites();
  const total = BITES.length, n = BITES.filter((b) => seen[b.id]).length;
  const last = BITES.filter((b) => seen[b.id]).sort((a, b) => seen[b.id].localeCompare(seen[a.id]))[0];
  const R = 15, C = 2 * Math.PI * R;
  return (
    <button type="button" onClick={onOpen} aria-haspopup="dialog" data-tour="fs-wissen"
      className={cn("mv-press mv-glow-card flex w-full items-center gap-3 rounded-2xl border border-line bg-glass p-3 text-left focus-visible:outline-2 focus-visible:outline-ring", className)}>
      <span className="relative grid size-12 shrink-0 place-items-center" aria-hidden="true">
        <svg viewBox="0 0 36 36" className="absolute inset-0 size-full -rotate-90">
          <circle cx="18" cy="18" r={R} fill="none" stroke="var(--mv-track)" strokeWidth="3.5" />
          <circle cx="18" cy="18" r={R} fill="none" stroke="var(--primary)" strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${C * (total ? n / total : 0)} ${C}`} />
        </svg>
        <Lightbulb className="size-5 text-primary" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{t("Wissensbox")} <span className="text-sm font-medium tabular-nums text-foreground/70">{n}/{total}</span></span>
        <span className={cn("block text-xs text-foreground/75", compact ? "truncate" : "line-clamp-2")}>{last ? t(last.text) : t("Wissenshappen sammeln sich hier – sie tauchen in den Übergängen deiner Pausen auf.")}</span>
      </span>
      <BookOpen className="size-4 shrink-0 text-foreground/60" aria-hidden="true" />
    </button>
  );
}
