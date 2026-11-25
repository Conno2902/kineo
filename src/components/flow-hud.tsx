// Welle 12 – Anzeigen im Pausen-Player: Seite (LINKS/RECHTS), Wiederholungszähler im Takt, Phasen komplexer Abläufe.
import { Hand, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { t as tr, getLang } from "@/i18n";
import { SEG_WORD, type FlowPlan, type FlowState } from "@/data/exercise-flow";

const sideWord = (s: "links" | "rechts") => (s === "links" ? tr("LINKS") : tr("RECHTS"));

/** Große Seitenanzeige auf der Bühne: aktuelle Seite, Fortschritt je Seite, Vorwarnung vor dem Wechsel. */
export function SideBadge({ plan, st, compact }: { plan: FlowPlan; st: FlowState; compact?: boolean }) {
  if (!st.side) return null;
  const seq = plan.flow.side === "nacheinander";
  const warn = st.toSwitch != null && st.toSwitch <= 3.2 && st.toSwitch > 0;
  return (
    <div className={cn("mv-sidebadge pointer-events-none flex flex-col items-end gap-1", warn && "mv-sidebadge-warn")} data-side={st.side} role="status" aria-live="polite"
      aria-label={warn ? tr("Gleich Seitenwechsel") : tr("Seite: {side}", { side: sideWord(st.side) })}>
      <span className={cn("mv-sidebadge-word rounded-xl px-3 py-1 font-black tracking-[0.12em] text-white", compact ? "text-lg" : "text-2xl md:text-4xl")} aria-hidden="true">
        {sideWord(st.side)}
      </span>
      {seq && (
        <span className="flex w-full gap-1" aria-hidden="true">
          {[0, 1].map((k) => (
            <span key={k} className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/25">
              <span className="block h-full rounded-full bg-white" style={{ width: `${k < st.window ? 100 : k > st.window ? 0 : Math.round(st.sideProgress * 100)}%` }} />
            </span>
          ))}
        </span>
      )}
      <span className={cn("rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur", warn && "mv-sidebadge-pulse bg-primary text-primary-foreground")} aria-hidden="true">
        {warn ? <><RefreshCw className="mr-1 inline size-3" />{tr("Gleich Seitenwechsel")}</> : seq ? tr("Seite {a} von 2", { a: st.window + 1 }) : tr("im Wechsel")}
      </span>
    </div>
  );
}

/** Zähler im Takt: „3 von 8“, Bewegungswort mit Fortschritt; Antippen zählt selbst weiter. Bei Halteübungen die Haltezeit. */
export function RepCounter({ plan, st, left, onTap, compact }: { plan: FlowPlan; st: FlowState; left: number; onTap: () => void; compact?: boolean }) {
  const li = getLang() === "en" ? 1 : 0;
  const f = plan.flow;
  if (f.kind === "hold") {
    const win = plan.windows[st.window];
    const rest = Math.max(0, Math.ceil((win.to - win.from) * (1 - st.sideProgress)));
    return (
      <div className="mv-repc flex items-center justify-center gap-2 text-center" role="status" aria-live="off">
        <span className={cn("font-semibold", compact ? "text-base" : "text-xl")}>{tr("Halten")}</span>
        <span className="tabular-nums text-foreground/80">{tr("noch {n} s", { n: Math.min(rest, left) })}{st.side ? ` · ${sideWord(st.side)}` : ""}</span>
      </div>
    );
  }
  if (f.kind === "flow" || !f.rep || plan.reps === 0) {
    return <p className="mv-repc text-center text-sm font-medium text-foreground/85">{tr("Im eigenen Tempo – gleichmäßig weiter")}</p>;
  }
  const seg = f.rep[st.seg];
  const word = seg ? SEG_WORD[seg.key][li] : "";
  const unit = f.unit === "atem" ? tr("Atemzug") : f.unit === "kreis" ? tr("Kreis") : tr("Wiederholung");
  return (
    <div className="mv-repc flex items-center gap-3" data-done={st.done || undefined}>
      <button type="button" onClick={onTap} className={cn("mv-hit flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-line bg-sunken px-3 text-left focus-visible:outline-2 focus-visible:outline-ring", compact ? "py-1.5" : "py-2")}
        aria-label={tr("{unit} {a} von {b} – antippen, um selbst weiterzuzählen", { unit, a: st.rep, b: st.reps })}>
        <span className="shrink-0 tabular-nums leading-none" aria-hidden="true">
          <span key={st.rep} className={cn("mv-rep font-semibold text-foreground", compact ? "text-2xl" : "text-3xl")}>{st.rep}</span>
          <span className="text-sm text-foreground/75"> {tr("von")} {st.reps}</span>
        </span>
        <span className="min-w-0 flex-1" aria-hidden="true">
          <span className="block truncate text-xs font-medium uppercase tracking-wider text-foreground/75">{st.done ? tr("geschafft – locker nachspüren") : `${unit}${st.side && f.side === "wechsel" ? ` · ${sideWord(st.side)}` : ""}`}</span>
          {!st.done && (
            <span className="mt-0.5 flex items-center gap-2">
              <span className="truncate text-base font-semibold first-letter:uppercase">{word}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-track"><span className="block h-full rounded-full bg-primary" style={{ width: `${Math.round(st.segProgress * 100)}%` }} /></span>
            </span>
          )}
        </span>
        <Hand className="size-4 shrink-0 text-foreground/60" aria-hidden="true" />
      </button>
    </div>
  );
}

/** Phasen eines komplexen Ablaufs: nummerierte Schritte, die aktuelle hervorgehoben, darunter ihr Kurztext. */
export function PhaseStrip({ plan, st, compact }: { plan: FlowPlan; st: FlowState; compact?: boolean }) {
  const ph = plan.flow.phases;
  if (!ph?.length) return null;
  const en = getLang() === "en";
  const cur = ph[st.phase];
  return (
    <div className="mv-phase" role="group" aria-label={tr("Ablauf in {n} Phasen", { n: ph.length })}>
      <ol className="flex gap-1" aria-hidden="true">
        {ph.map((p, k) => (
          <li key={k} className={cn("h-1.5 rounded-full transition-colors", k === st.phase ? "bg-primary" : k < st.phase ? "bg-foreground/45" : "bg-foreground/15")} style={{ flex: p.share }} />
        ))}
      </ol>
      <p className={cn("mt-1.5 font-medium leading-snug", compact ? "text-sm" : "text-base")} aria-live="polite">
        <span className="mr-1.5 rounded-full bg-primary/15 px-1.5 py-0.5 text-xs font-semibold tabular-nums text-primary">{st.phase + 1}/{ph.length}</span>
        {en ? cur.en : cur.de}
      </p>
    </div>
  );
}
