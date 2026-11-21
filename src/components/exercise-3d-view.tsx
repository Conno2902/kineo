// Übung in 3D: Start- und Endpose aus den vorhandenen Bewegungs-Clips der Figur, langsame Kamerafahrt
// (Seite → schräg vorn) und Wechsel bzw. Schleife zwischen beiden Posen. Beanspruchte Muskeln sind farbig.
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Pause, Play } from "lucide-react";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import { prefersReduced } from "@/lib/motion";
import { gById, visualClip } from "@/data/gym";
import { musclesForExercise, mgLabel } from "@/lib/muscle-groups";
import { applyPose, lerpPose } from "@/components/mannequin/rig";
import { clipFor, fullKeys } from "@/components/mannequin/clips";
import { createStage, orbitCamera, SECONDARY, type Stage } from "@/components/mannequin/stage";
import { useFigLook } from "@/lib/use-fig-look";

export interface Exercise3DViewProps { exerciseId: string; compact?: boolean; className?: string }

const CAM_SECS = 7;
const BLEND_SECS = 1.1;
const HOLD_MS = 2600;
const YAW_SIDE = Math.PI / 2, YAW_THREE = Math.PI / 5;
const ease = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

/** Studio-Übung („G-…“) → passender Clip; Bewegungspausen („EX-…“, „GX-…“) haben ihren Clip direkt. */
const clipIdOf = (id: string) => { const g = gById(id); return g ? visualClip(g) : id; };

export function Exercise3DView({ exerciseId, compact, className }: Exercise3DViewProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const resolved = useMemo(() => {
    const r = clipFor(clipIdOf(exerciseId), false);
    if (!r) return null;
    const keys = fullKeys(r.clip, r.base, false);
    const end = keys[Math.min(r.clip.peak ?? 1, keys.length - 1)] ?? keys[0];
    return { clip: r.clip, start: keys[0], end };
  }, [exerciseId]);
  const muscles = useMemo(() => musclesForExercise(exerciseId), [exerciseId]);
  const [noGl, setNoGl] = useState(false);
  const [phase, setPhase] = useState<0 | 1>(0);
  const [playing, setPlaying] = useState(() => !prefersReduced());
  const live = useRef({ phase: 0 as 0 | 1, kick: () => {} });
  const look = useFigLook();

  useEffect(() => {
    if (noGl || !resolved) return;
    const canvas = canvasRef.current, wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const { clip, start, end } = resolved;
    const base = clip.base;
    const ty = base === "sit" ? 0.72 : base === "stand" ? 0.95 : 0.42;
    const dist = base === "stand" || base === "sit" ? 3.7 : 3.3;
    const reduced = prefersReduced();
    let camT = reduced ? 1 : 0;
    let blend: number = live.current.phase;
    let stage: Stage | null = null;
    const frame = (dt: number) => {
      if (!stage) return false;
      if (!prefersReduced()) camT = Math.min(1, camT + dt / CAM_SECS); else camT = 1;
      const target = live.current.phase;
      if (prefersReduced()) blend = target;
      else if (blend !== target) blend = target > blend ? Math.min(target, blend + dt / BLEND_SECS) : Math.max(target, blend - dt / BLEND_SECS);
      applyPose(stage.rig, lerpPose(start, end, ease(blend)), !!clip.ground);
      orbitCamera(stage.camera, YAW_SIDE + (YAW_THREE - YAW_SIDE) * ease(camT), 0.14, dist, ty);
      return camT < 1 || blend !== target;
    };
    stage = createStage(canvas, wrap, frame, { faceless: look === "premium" });
    if (!stage) { setNoGl(true); return; }
    // Requisiten: nur Stuhl und Matte (andere Requisiten der Clips sind hier für die Pose nicht nötig)
    const props = new Set(clip.props ?? []);
    const propMat = stage.track(new THREE.MeshStandardMaterial({ color: 0x5a6372, roughness: 0.7 }));
    const box = (w: number, h: number, d: number, x: number, y: number, z: number) => {
      const m = new THREE.Mesh(stage!.track(new THREE.BoxGeometry(w, h, d)), propMat); m.position.set(x, y, z); stage!.scene.add(m);
    };
    if (props.has("chair") || base === "sit") {
      box(0.46, 0.05, 0.44, 0, 0.435, -0.02); box(0.46, 0.5, 0.04, 0, 0.71, -0.25);
      for (const [x, z] of [[0.2, 0.17], [-0.2, 0.17], [0.2, -0.21], [-0.2, -0.21]]) box(0.03, 0.41, 0.03, x, 0.205, z);
    }
    if (props.has("mat")) box(0.62, 0.012, 1.7, 0, 0.006, 0.05);
    const intensity: Record<string, number> = {};
    for (const g of muscles.secondary) intensity[g] = SECONDARY;
    for (const g of muscles.primary) intensity[g] = 1;
    stage.paint(intensity);
    const s = stage, l = live.current;
    l.kick = () => s.kick();
    return () => { l.kick = () => {}; s.dispose(); };
  }, [noGl, resolved, muscles, look]);

  useEffect(() => { live.current.phase = phase; live.current.kick(); }, [phase]);
  useEffect(() => { setPhase(0); }, [exerciseId]);
  useEffect(() => {
    if (!playing || !resolved) return;
    const id = window.setInterval(() => setPhase((p) => (p ? 0 : 1)), HOLD_MS);
    return () => window.clearInterval(id);
  }, [playing, resolved]);

  const names = [...muscles.primary, ...muscles.secondary].map(mgLabel).join(", ");
  if (!resolved || noGl) {
    return (
      <div className={cn("grid place-items-center rounded-3xl border border-line bg-sunken/60 p-4 text-center text-sm text-foreground/75", compact ? "min-h-32" : "min-h-48", className)}>
        <p>{!resolved ? t("Für diese Übung gibt es noch keine 3D-Pose.") : t("Die 3D-Ansicht ist auf diesem Gerät nicht verfügbar.")}</p>
        {names && <p className="mt-1 text-xs">{t("Beanspruchte Muskeln")}: {names}</p>}
      </div>
    );
  }
  const labels = [t("Start"), t("Ende")];
  return (
    <div className={cn("mv-stage dark relative overflow-hidden rounded-3xl border border-line bg-gradient-to-b from-[#1d222b] to-[#0f1217]", compact ? "h-48" : "aspect-[4/3] w-full", className)}>
      <div ref={wrapRef} className="absolute inset-0" role="img"
        aria-label={t("3D-Figur: {pose}. Beanspruchte Muskeln: {m}", { pose: phase ? t("Endposition") : t("Ausgangsposition"), m: names || "–" })}>
        <canvas ref={canvasRef} data-aether-canvas-purpose="non-drawing" className="block h-full w-full" aria-hidden="true" />
      </div>
      <div className="absolute left-3 top-3 flex gap-1 rounded-full bg-black/55 p-1 backdrop-blur" role="group" aria-label={t("Bewegungsphase")}>
        {labels.map((l, k) => (
          <button key={l} type="button" aria-pressed={phase === k} onClick={() => { setPlaying(false); setPhase(k as 0 | 1); }}
            className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white/80 transition-colors", phase === k && "bg-primary text-primary-foreground")}>{compact ? l : `${k + 1} · ${l}`}</button>
        ))}
      </div>
      <button type="button" onClick={() => setPlaying((v) => !v)} aria-label={playing ? t("Ablauf anhalten") : t("Ablauf abspielen")}
        className="absolute right-3 top-3 grid size-8 place-items-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/70">
        {playing ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
      </button>
      {!compact && <span className="absolute bottom-3 right-3 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-semibold text-white/80 backdrop-blur">{t("3D-Darstellung")}</span>}
    </div>
  );
}

export default Exercise3DView;
