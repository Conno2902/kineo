// Workout-Trailer (Welle 6 „Bühne“): ≈3,5 s Vorschau beim Start eines Workouts – Titel, die Übungen als Bildstreifen,
// Umfang und Muskeln, dann „Los geht's“. Gibt Orientierung („was kommt?“) und Vorfreude. Antippen oder jede Taste überspringt;
// bei „Bewegung reduzieren“ eine ruhige Übersicht ohne Flug. Abschaltbar (Studio › Einstellungen › Workout-Vorschau).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Dumbbell, Layers, Timer } from "lucide-react";
import { ModalShortcutBoundary, useAppShortcut, useModalShortcutScope } from "@/components/shortcut-provider";
import { ExercisePhoto } from "@/components/training/exercise-visual";
import { gName } from "@/components/training/training-shared";
import { useBackClose } from "@/lib/back-close";
import { prefersReduced } from "@/lib/motion";
import type { Workout } from "@/lib/gym-gen";
import { trailerData } from "@/lib/trailer-data";
import { t, tn } from "@/i18n";
import { cn } from "@/lib/utils";


const SKIP = ["escape", "enter", "space", "arrowright", "arrowdown"];
function Keys({ onSkip }: { onSkip: () => void }) {
  const scope = useModalShortcutScope();
  useAppShortcut(SKIP, onSkip, { scope, preventDefault: true, description: t("Vorschau überspringen") });
  useBackClose(true, onSkip);
  return null;
}

export function WorkoutTrailer({ w, onDone }: { w: Workout; onDone: () => void }) {
  const d = useMemo(() => trailerData(w), [w]);
  const reduced = prefersReduced();
  const [leaving, setLeaving] = useState(false);
  const done = useRef(false);
  const finish = useCallback(() => {
    if (done.current) return; done.current = true;
    setLeaving(true);
    window.setTimeout(onDone, reduced ? 0 : 260);
  }, [onDone, reduced]);
  useEffect(() => { const id = window.setTimeout(finish, reduced ? 2000 : 3600); return () => window.clearTimeout(id); }, [finish, reduced]);
  const words = w.title.split(/\s*·\s*/);
  /* Lange deutsche Wörter („Muskelaufbau“) nie mitten im Wort trennen: Schriftgröße nach dem längsten Wort */
  const longest = Math.max(6, ...words.map((x) => x.length));
  const titleSize = `min(11vw, ${(86 / (longest * 0.8)).toFixed(2)}vw, 5.5rem)`;
  return createPortal(
    <ModalShortcutBoundary active name="trailer">
      <Keys onSkip={finish} />
      <div role="dialog" aria-modal="true" aria-label={t("Workout-Vorschau")} onClick={finish}
        className={cn("mv-train mv-trailer fixed inset-0 z-[100] flex cursor-pointer flex-col justify-center overflow-hidden bg-[#07080b] text-white", leaving && "mv-trailer-out", reduced && "mv-trailer-calm")}>
        <span className="mv-trailer-glow" aria-hidden="true" />
        <div className="relative mx-auto w-full max-w-3xl px-6">
          <p className="mv-tr-eyebrow text-xs font-bold uppercase tracking-[0.3em] text-white/70">{t("Heute im Studio")}</p>
          <h2 className="mt-2 font-extrabold uppercase italic leading-[0.92] tracking-tight" style={{ fontSize: titleSize }}>
            {words.map((wd, k) => <span key={k} className="mv-tr-word block whitespace-nowrap" style={{ ["--k" as string]: k }}>{wd}</span>)}
          </h2>
          <ul className="mv-tr-stats mt-5 flex flex-wrap gap-2 text-sm font-semibold" aria-label={t("Umfang")}>
            <li className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5"><Timer className="size-4" aria-hidden="true" />{t("{n} Min", { n: d.minutes })}</li>
            <li className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5"><Layers className="size-4" aria-hidden="true" />{tn(d.exercises, "{n} Übung", "{n} Übungen")}</li>
            {d.sets > 0 && <li className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5"><Dumbbell className="size-4" aria-hidden="true" />{tn(d.sets, "{n} Arbeitssatz", "{n} Arbeitssätze")}</li>}
          </ul>
          {d.muscles.length > 0 && <p className="mv-tr-muscles mt-3 text-base text-white/85">{d.muscles.join(" · ")}</p>}
        </div>
        {d.strip.length > 0 && (
          <div className="mv-tr-strip relative mt-8 w-full" aria-hidden="true">
            <div className="mv-tr-track flex gap-3 px-6">
              {d.strip.map((g, k) => (
                <figure key={g.id} className="mv-tr-card relative w-[clamp(120px,30vw,220px)] shrink-0 overflow-hidden rounded-2xl border border-white/15" style={{ ["--k" as string]: k }}>
                  <ExercisePhoto ex={g} compact className="aspect-[4/3] w-full" />
                  <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-2.5 pb-2 pt-6 text-xs font-semibold leading-tight">
                    <span className="mr-1 text-white/60 tabular-nums">{k + 1}</span>{gName(g)}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        )}
        <p className="mv-tr-go relative mt-8 text-center text-[clamp(2rem,9vw,4.5rem)] font-extrabold uppercase italic tracking-tight text-[var(--primary)]" aria-hidden="true">{t("Los geht's")}</p>
        <button type="button" onClick={(e) => { e.stopPropagation(); finish(); }}
          className="absolute right-4 top-[calc(1rem+env(safe-area-inset-top))] min-h-11 rounded-full border border-white/25 bg-black/40 px-4 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
          {t("Überspringen")}
        </button>
        <span className="sr-only" role="status">{t("Heute: {title}, {n} Minuten.", { title: w.title, n: d.minutes })}</span>
      </div>
    </ModalShortcutBoundary>,
    document.body,
  );
}
