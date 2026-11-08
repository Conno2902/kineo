// Waagerecht scrollbare Leiste ohne sichtbaren Balken – am Smartphone wischen (mit Einrasten),
// am Rechner per Pfeil-Knopf, Ziehen mit der Maus, Trackpad oder Mausrad. Weiche Kanten zeigen, dass es weitergeht.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";

type Tag = "div" | "ul" | "ol";
export function HScroll({ as = "div", className, children, label, role, snap = true }: {
  as?: Tag; className?: string; children: ReactNode; label?: string; role?: string; snap?: boolean;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [edge, setEdge] = useState({ l: false, r: false });
  const update = useCallback(() => {
    const el = ref.current; if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setEdge((o) => { const n = { l: el.scrollLeft > 4, r: el.scrollLeft < max - 4 }; return o.l === n.l && o.r === n.r ? o : n; });
  }, []);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    update();
    const ro = new ResizeObserver(update); ro.observe(el);
    Array.from(el.children).forEach((c) => ro.observe(c));
    el.addEventListener("scroll", update, { passive: true });
    // Mausrad (senkrecht) bewegt die Leiste, solange sie noch scrollen kann – danach scrollt wieder die Seite
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const max = el.scrollWidth - el.clientWidth; if (max <= 0) return;
      const dy = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
      if ((dy > 0 && el.scrollLeft >= max - 1) || (dy < 0 && el.scrollLeft <= 0)) return;
      if (!el.matches(":hover")) return;
      e.preventDefault(); el.scrollLeft += dy;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => { ro.disconnect(); el.removeEventListener("scroll", update); el.removeEventListener("wheel", onWheel); };
  }, [update]);
  // Ziehen mit der Maus (Touch scrollt nativ)
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || !ref.current) return;
    drag.current = { x: e.clientX, left: ref.current.scrollLeft, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current, el = ref.current; if (!d || !el) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 6) { d.moved = true; el.setPointerCapture(e.pointerId); el.dataset.dragging = "1"; }
    if (d.moved) el.scrollLeft = d.left - dx;
  };
  const endDrag = (e: React.PointerEvent) => {
    const d = drag.current, el = ref.current; drag.current = null; if (!d || !el) return;
    if (d.moved) {
      delete el.dataset.dragging;
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      // Klick nach dem Ziehen nicht auslösen
      el.addEventListener("click", (ev) => { ev.preventDefault(); ev.stopPropagation(); }, { capture: true, once: true });
    }
  };
  const page = (dir: 1 | -1) => { const el = ref.current; if (el) el.scrollBy({ left: dir * Math.max(160, el.clientWidth * 0.8), behavior: "smooth" }); };
  const Tag = as;
  return (
    <div className="mv-hs group/hs relative" data-l={edge.l || undefined} data-r={edge.r || undefined}>
      <Tag ref={(n: HTMLElement | null) => { ref.current = n; }} aria-label={label} role={role}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={endDrag} onPointerCancel={endDrag}
        className={cn("mv-hscroll flex overflow-x-auto", snap && "mv-hscroll-snap", className)}>
        {children}
      </Tag>
      <button type="button" tabIndex={-1} aria-label={t("Nach links blättern")} onClick={() => page(-1)}
        className={cn("mv-hs-btn left-1", !edge.l && "pointer-events-none opacity-0")}><ChevronLeft className="size-4" aria-hidden="true" /></button>
      <button type="button" tabIndex={-1} aria-label={t("Nach rechts blättern")} onClick={() => page(1)}
        className={cn("mv-hs-btn right-1", !edge.r && "pointer-events-none opacity-0")}><ChevronRight className="size-4" aria-hidden="true" /></button>
    </div>
  );
}
