// Große „3-2-1“-Zahlen für die letzten Sekunden einer Zeitphase (federnd; bei reduzierter Bewegung schlicht).
import { AnimatePresence, motion } from "motion/react";
import { prefersReduced } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { SPRING_SOFT, T_FAST } from "@/lib/motion-tokens";

export function CountdownOverlay({ seconds, className }: { seconds: number | null; className?: string }) {
  const show = seconds != null && seconds >= 1 && seconds <= 3;
  const reduced = prefersReduced();
  const num = show ? Math.ceil(seconds) : null;
  // Ansage übernimmt der Player (Stimme/Töne) – die Zahlen sind rein visuell
  return (
    <div className={cn("pointer-events-none fixed inset-0 z-30 grid place-items-center", className)} aria-hidden="true">
      {reduced ? (
        num != null && <span className="text-[9rem] font-bold leading-none tabular-nums text-primary/90">{num}</span>
      ) : (
        <AnimatePresence mode="popLayout" initial>
          {num != null && (
            <motion.span key={num} className="text-[9rem] font-bold leading-none tabular-nums text-primary/90 [text-shadow:0_0_40px_color-mix(in_oklch,var(--primary)_55%,transparent)]"
              initial={{ opacity: 0, scale: 1.9 }} animate={{ opacity: 1, scale: 1, transition: SPRING_SOFT }} exit={{ opacity: 0, scale: 0.6, transition: T_FAST }}>
              {num}
            </motion.span>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}
