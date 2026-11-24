// Kineo-Kern (Welle 11): der lebendige Orb von „Frag Kineo“ – drei Ringe kreisen gegeneinander, der Kern atmet.
// Zustände: ruhig · denkt nach (schneller, Abtaststrahl) · hört zu (Wellen) · spricht (Puls). Rein dekorativ.
import { cn } from "@/lib/utils";

export type CoreState = "idle" | "think" | "listen" | "speak";

export function KineoCore({ state = "idle", size = 44, className }: { state?: CoreState; size?: number; className?: string }) {
  return (
    <span className={cn("mv-core", `is-${state}`, className)} style={{ width: size, height: size }} aria-hidden="true">
      <span className="mv-core-glow" />
      <svg viewBox="0 0 100 100" className="mv-core-rings">
        <circle className="mv-core-r1" cx="50" cy="50" r="47" />
        <circle className="mv-core-r2" cx="50" cy="50" r="40" />
        <circle className="mv-core-r3" cx="50" cy="50" r="33" />
      </svg>
      <span className="mv-core-ball"><span /></span>
      <span className="mv-core-scan" />
      <span className="mv-core-wave"><i /><i /><i /></span>
    </span>
  );
}
