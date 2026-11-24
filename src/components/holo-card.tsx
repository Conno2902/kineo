// Holo-Karte (Welle 6): Erreichte Meilensteine und Bestleistungen glänzen wie Sammelkarten – die Folie folgt Maus oder Finger
// und neigt die Karte leicht. Nicht erreichte Karten bleiben matt. Ruhig bei „Bewegung reduzieren“ und auf Tablets/Handys
// (dort nur ein sanfter Glanz ohne Mischmodus).
import { useRef } from "react";
import type React from "react";
import { prefersReduced } from "@/lib/motion";
import { cn } from "@/lib/utils";

export function HoloCard({ on, className, children, as: Tag = "div", ...rest }: {
  on: boolean; className?: string; children: React.ReactNode; as?: "div" | "li";
} & Omit<React.HTMLAttributes<HTMLElement>, "className" | "children">) {
  const ref = useRef<HTMLElement | null>(null);
  const raf = useRef(0);
  const move = (e: React.PointerEvent<HTMLElement>) => {
    if (!on || prefersReduced()) return;
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / Math.max(1, r.width), y = (e.clientY - r.top) / Math.max(1, r.height);
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      el.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
      el.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
      el.style.setProperty("--rx", `${((x - 0.5) * 10).toFixed(2)}deg`);
      el.style.setProperty("--ry", `${((0.5 - y) * 8).toFixed(2)}deg`);
      el.dataset.live = "1";
    });
  };
  const leave = () => {
    const el = ref.current; if (!el) return;
    cancelAnimationFrame(raf.current);
    el.style.removeProperty("--rx"); el.style.removeProperty("--ry"); el.style.removeProperty("--mx"); el.style.removeProperty("--my");
    delete el.dataset.live;
  };
  return (
    <Tag ref={ref as React.Ref<never>} {...rest} data-on={on ? "1" : undefined} onPointerMove={move} onPointerLeave={leave} onPointerCancel={leave}
      className={cn("mv-holo", className)}>
      {children}
    </Tag>
  );
}
