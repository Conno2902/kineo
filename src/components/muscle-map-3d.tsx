// 3D-Muskelkarte: drehbare Figur, Hauptmuskeln kräftig in Markenfarbe, mitarbeitende Muskeln heller, Rest neutral.
// Optional Wochen-Ansicht (heat 0..1 je Muskelgruppe). Textliste darunter für Screenreader, reduzierte Bewegung und ohne WebGL.
import { useEffect, useMemo, useRef, useState } from "react";
import type React from "react";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import { prefersReduced } from "@/lib/motion";
import { mgLabel, MUSCLE_GROUPS, normalizeGroups, type MuscleGroup } from "@/lib/muscle-groups";
import { useAppShortcut, useShortcutScope } from "@/components/shortcut-provider";
import { applyPose } from "@/components/mannequin/rig";
import { createStage, displayPose, mixHex, orbitCamera, SECONDARY, type Stage } from "@/components/mannequin/stage";
import { useFigLook } from "@/lib/use-fig-look";

export interface MuscleMap3DProps {
  primary: string[];
  secondary?: string[];
  /** 0..1 je Muskelgruppe (z. B. Wochenansicht) */
  heat?: Record<string, number>;
  /** Höhe der 3D-Ansicht in px */
  size?: number;
  label?: string;
  className?: string;
}

type Role = "primary" | "secondary" | "heat";
interface Row { g: MuscleGroup; v: number; role: Role }

const IDLE_MS = 2500;
const TY = 0.95, DIST = 3.7;

export function MuscleMap3D({ primary, secondary = [], heat, size = 300, label, className }: MuscleMap3DProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<Stage | null>(null);
  const [noGl, setNoGl] = useState(false);
  const view = useRef({ yaw: 0.35, pitch: 0.08, lastInput: 0, drag: null as null | { id: number; x: number; y: number } });
  const idleTimer = useRef(0);

  const rows = useMemo<Row[]>(() => {
    const p = new Set(normalizeGroups(primary)), s = new Set(normalizeGroups(secondary));
    const h: Partial<Record<MuscleGroup, number>> = {};
    if (heat) for (const [k, val] of Object.entries(heat)) for (const g of normalizeGroups([k])) h[g] = Math.max(h[g] ?? 0, Math.max(0, Math.min(1, val)));
    return MUSCLE_GROUPS.map((g): Row => {
      if (p.has(g)) return { g, v: 1, role: "primary" };
      const hv = h[g] ?? 0;
      if (s.has(g) && SECONDARY >= hv) return { g, v: SECONDARY, role: "secondary" };
      return { g, v: hv, role: "heat" };
    }).filter((r) => r.v > 0.04).sort((a, b) => b.v - a.v);
  }, [primary, secondary, heat]);
  const intensity = useMemo(() => Object.fromEntries(rows.map((r) => [r.g, r.v])) as Partial<Record<MuscleGroup, number>>, [rows]);
  const intensityRef = useRef(intensity);
  intensityRef.current = intensity;
  const look = useFigLook();

  useEffect(() => {
    if (noGl) return;
    const canvas = canvasRef.current, wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const vw = view.current;
    let stage: Stage | null = null;
    const frame = (dt: number, now: number) => {
      const auto = !prefersReduced() && !vw.drag && now - vw.lastInput > IDLE_MS;
      if (auto) vw.yaw += dt * 0.35;
      if (stage) orbitCamera(stage.camera, vw.yaw, vw.pitch, DIST, TY);
      return auto;
    };
    stage = createStage(canvas, wrap, frame, { faceless: look === "premium" });
    if (!stage) { setNoGl(true); return; }
    applyPose(stage.rig, displayPose(), true);
    orbitCamera(stage.camera, vw.yaw, vw.pitch, DIST, TY);
    stageRef.current = stage;
    stage.paint(intensityRef.current);
    return () => { window.clearTimeout(idleTimer.current); stageRef.current = null; stage?.dispose(); };
  }, [noGl, look]);

  useEffect(() => { stageRef.current?.paint(intensity); }, [intensity]);

  const touched = () => {
    view.current.lastInput = performance.now();
    stageRef.current?.kick();
    window.clearTimeout(idleTimer.current);
    if (!prefersReduced()) idleTimer.current = window.setTimeout(() => stageRef.current?.kick(), IDLE_MS + 50);
  };
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button > 0) return;
    view.current.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    touched();
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = view.current.drag;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    d.x = e.clientX; d.y = e.clientY;
    view.current.yaw -= dx * 0.012;
    if (e.pointerType === "mouse") view.current.pitch = Math.max(-0.3, Math.min(0.6, view.current.pitch + dy * 0.006));
    touched();
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (view.current.drag?.id === e.pointerId) view.current.drag = null;
    touched();
  };
  // Pfeiltasten drehen (nur solange die Figur fokussiert bzw. zuletzt angetippt ist)
  const scope = useShortcutScope("muscle-map-3d");
  const turn = (dy: number, dp: number) => () => {
    const vw = view.current;
    vw.yaw += dy; vw.pitch = Math.max(-0.3, Math.min(0.6, vw.pitch + dp));
    touched();
  };
  useAppShortcut("arrowleft", turn(-0.26, 0), { scope, allowRepeat: true, preventDefault: true, description: t("Figur nach links drehen") });
  useAppShortcut("arrowright", turn(0.26, 0), { scope, allowRepeat: true, preventDefault: true, description: t("Figur nach rechts drehen") });
  useAppShortcut("arrowup", turn(0, 0.1), { scope, allowRepeat: true, preventDefault: true, description: t("Figur von oben zeigen") });
  useAppShortcut("arrowdown", turn(0, -0.1), { scope, allowRepeat: true, preventDefault: true, description: t("Figur von unten zeigen") });

  const title = label ?? t("Beanspruchte Muskeln");
  const roleText = (r: Row) => r.role === "primary" ? t("Hauptmuskel") : r.role === "secondary" ? t("mitarbeitend")
    : r.v >= 0.67 ? t("stark trainiert") : r.v >= 0.34 ? t("mittel trainiert") : t("leicht trainiert");
  const summary = rows.length ? rows.map((r) => `${mgLabel(r.g)} (${roleText(r)})`).join(", ") : t("Keine Muskelgruppen markiert.");

  return (
    <div className={cn("flex flex-col items-center gap-2", className)}>
      {!noGl && (
        <div ref={wrapRef} tabIndex={0} role="img"
          aria-label={`${title}: ${summary}. ${t("Ziehen oder Pfeiltasten drehen die Figur.")}`}
          onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} {...scope.bindings}
          className="relative w-full max-w-full cursor-grab touch-pan-y select-none rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
          style={{ height: size, maxWidth: Math.round(size * 0.85) }}>
          <canvas ref={canvasRef} data-aether-canvas-purpose="non-drawing" className="block h-full w-full" aria-hidden="true" />
        </div>
      )}
      {noGl && <p className="text-center text-xs text-foreground/70">{t("3D ist hier nicht verfügbar – die Muskeln als Liste:")}</p>}
      <div className="w-full">
        <p className={cn("mb-1 text-center text-xs font-semibold text-foreground/80", !noGl && "sr-only")}>{title}</p>
        {rows.length ? (
          <ul className="flex flex-wrap justify-center gap-1.5" aria-label={title}>
            {rows.map((r) => (
              <li key={r.g} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-sunken/60 px-2 py-0.5 text-[11px]">
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: mixHex(r.v) }} aria-hidden="true" />
                <span className="font-medium">{mgLabel(r.g)}</span>
                <span className="text-foreground/65">· {roleText(r)}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-center text-xs text-foreground/70">{t("Keine Muskelgruppen markiert.")}</p>}
        {!noGl && <p className="mt-1 text-center text-[10px] text-foreground/55" aria-hidden="true">{t("Ziehen oder Pfeiltasten drehen die Figur.")}</p>}
      </div>
    </div>
  );
}

export default MuscleMap3D;
