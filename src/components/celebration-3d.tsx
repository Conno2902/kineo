// Kurze Abschluss-Feier (≈2,5 s, überspringbar): 3D-Figur jubelt im Lichtkegel, Partikel in Markenfarben.
// Bei reduzierter Bewegung oder ohne WebGL: ruhige Karte mit Häkchen.
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";
import { CircleCheck } from "lucide-react";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import { prefersReduced } from "@/lib/motion";
import { calmFx } from "@/lib/device";
import { DUR, EASE_OUT_CSS, haptic } from "@/lib/motion-tokens";
import { ModalShortcutBoundary, useAppShortcut, useModalShortcutScope } from "@/components/shortcut-provider";
import { useBackClose } from "@/lib/back-close";
import { applyPose, buildRig, lerpPose, type Pose } from "@/components/mannequin/rig";
import { basePose, CHEER_CLIP, fullKeys } from "@/components/mannequin/clips";
import { figLook } from "@/lib/figure";

export interface Celebration3DProps {
  open: boolean;
  onDone: () => void;
  title?: string;
  subtitle?: string;
  variant?: "buero" | "studio";
}

const TOTAL_MS = 2500;
const PALETTE: Record<"buero" | "studio", string[]> = {
  buero: ["#f2a23a", "#e07a2e", "#ffd27a", "#ffffff"],
  studio: ["#f2a23a", "#ff6b3d", "#7fb6ff", "#ffffff"],
};
const SHIRT: Record<"buero" | "studio", number> = { buero: 0xf2a23a, studio: 0xe6e9ee };

export function Celebration3D(props: Celebration3DProps) {
  if (!props.open || typeof document === "undefined") return null;
  return createPortal(<CelebrationOverlay {...props} />, document.body);
}

function CelebrationOverlay({ onDone, title, subtitle, variant = "studio" }: Celebration3DProps) {
  const [still] = useState(() => prefersReduced());
  const [noGl, setNoGl] = useState(false);
  const [shown, setShown] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const closed = useRef(false);
  const titleId = useId();
  const calm = still || noGl;
  const heading = title ?? t("Geschafft!");

  const close = useCallback(() => {
    if (closed.current) return;
    closed.current = true;
    setLeaving(true);
    window.setTimeout(() => doneRef.current(), DUR.base);
  }, []);

  // Auftritt, Haptik, automatisches Ende, Fokus
  useEffect(() => {
    haptic("done");
    const prev = document.activeElement as HTMLElement | null;
    const box = boxRef.current;
    const raf = requestAnimationFrame(() => setShown(true));
    (btnRef.current ?? boxRef.current)?.focus({ preventScroll: true });
    const id = window.setTimeout(close, TOTAL_MS);
    return () => {
      cancelAnimationFrame(raf); window.clearTimeout(id);
      if (prev && prev.isConnected && box?.contains(document.activeElement)) prev.focus({ preventScroll: true });
    };
  }, [close]);

  // 3D-Szene – nur solange die Feier offen ist; beim Schließen wird alles freigegeben
  useEffect(() => {
    if (still) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const light = calmFx();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: !light, alpha: true, powerPreference: light ? "low-power" : "high-performance" });
    } catch {
      setNoGl(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, light ? 1 : 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 40);
    const size = () => {
      const w = window.innerWidth, h = window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
      // Hochformat: weiter zurück, damit die gestreckten Arme ins Bild passen
      camera.position.set(0, 1.15, camera.aspect < 0.8 ? 6.2 : 4.6);
      camera.lookAt(0, 1.0, 0);
      camera.updateProjectionMatrix();
    };
    size();
    window.addEventListener("resize", size);

    const textures: THREE.Texture[] = [];
    const extra: { dispose: () => void }[] = [];
    const palette = PALETTE[variant];

    scene.add(new THREE.HemisphereLight(0xdde6ff, 0x14171d, 0.7));
    const spot = new THREE.SpotLight(0xfff2dd, 4, 0, Math.PI / 7, 0.85, 0);
    spot.position.set(0, 5.2, 1.6); spot.target.position.set(0, 0.9, 0);
    scene.add(spot, spot.target);
    const rim = new THREE.DirectionalLight(new THREE.Color(palette[0]), 1.6); rim.position.set(-2.5, 2.2, -2.5); scene.add(rim);

    // Weicher Lichtfleck am Boden (Verlaufs-Textur statt Schattenberechnung)
    const radial = (rgb: [number, number, number], alpha: number, px = 64) => {
      const data = new Uint8Array(px * px * 4);
      for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) {
        const d = Math.min(1, Math.hypot(x - px / 2 + 0.5, y - px / 2 + 0.5) / (px / 2));
        data.set([rgb[0], rgb[1], rgb[2], Math.round(255 * alpha * (1 - d) * (1 - d))], (y * px + x) * 4);
      }
      const tx = new THREE.DataTexture(data, px, px, THREE.RGBAFormat);
      tx.magFilter = THREE.LinearFilter; tx.colorSpace = THREE.SRGBColorSpace; tx.needsUpdate = true;
      textures.push(tx); return tx;
    };
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1.5, 48), new THREE.MeshBasicMaterial({ map: radial([255, 236, 205], 0.55), transparent: true, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.y = 0.001; scene.add(pool);
    const shade = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), new THREE.MeshBasicMaterial({ map: radial([0, 0, 0], 0.45), transparent: true, depthWrite: false }));
    shade.rotation.x = -Math.PI / 2; shade.position.y = 0.002; scene.add(shade);

    // Figur (vereinfachte Materialien – leichter als die Übungsansicht)
    const std = (color: number | THREE.Color, rough = 0.6, extraP: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extraP });
    const accent = new THREE.Color(palette[0]);
    // Premium: matte Figur ohne Gesicht (heller „Ton“, Graphit-Hose und -Schuhe) wie in der Übungsansicht
    const clay = figLook() === "premium" ? std(0xc5c8ce, 0.6) : null;
    const rig = buildRig(clay ? {
      skin: clay, shirt: std(variant === "buero" ? SHIRT.buero : 0x2b3039, 0.78), pants: std(0x1c2027, 0.72), shoe: std(0x2a2f37, 0.5),
      sole: std(accent, 0.5, { emissive: accent, emissiveIntensity: 0.3 }), hair: clay, eye: clay,
    } : {
      skin: std(0xc89474, 0.55), shirt: std(SHIRT[variant], 0.8), pants: std(0x2f3746, 0.7), shoe: std(0xf4f5f7, 0.45),
      sole: std(accent, 0.5, { emissive: accent, emissiveIntensity: 0.2 }), hair: std(0x2b211b, 0.6), eye: std(0x15171c, 0.1),
    }, { faceless: !!clay });
    scene.add(rig.root);
    for (const sm of rig.skinned) extra.push(sm.skeleton);

    const stand = basePose("stand");
    const keys = fullKeys(CHEER_CLIP, stand, false);
    const [kDip, kUp, kPump] = keys;
    const ease = (x: number) => { const v = Math.min(1, Math.max(0, x)); return v * v * (3 - 2 * v); };
    const poseAt = (s: number): { p: Pose; lift: number } => {
      if (s < 0.45) return { p: lerpPose(stand, kDip, ease(s / 0.45)), lift: 0 };
      if (s < 0.8) { const u = (s - 0.45) / 0.35; return { p: lerpPose(kDip, kUp, ease(u)), lift: Math.sin(u * Math.PI) * 0.12 }; }
      const u = (s - 0.8) / 0.35; // danach locker nachfedern
      const w = 0.5 - 0.5 * Math.cos(u * Math.PI);
      return { p: lerpPose(kUp, kPump, w), lift: 0 };
    };

    // Partikel: kleine Leuchtpunkte, die über den Händen aufsteigen und herabrieseln
    const N = light ? 120 : 300;
    const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), col = new Float32Array(N * 3);
    const tmpC = new THREE.Color();
    for (let i = 0; i < N; i++) {
      pos.set([0, -10, 0], i * 3);
      const a = Math.random() * Math.PI * 2, r = 0.4 + Math.random() * 1.1;
      vel.set([Math.cos(a) * r, 1.6 + Math.random() * 2.2, Math.sin(a) * r * 0.6], i * 3);
      tmpC.set(palette[i % palette.length]); col.set([tmpC.r, tmpC.g, tmpC.b], i * 3);
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    pGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const pMat = new THREE.PointsMaterial({ size: 0.06, map: radial([255, 255, 255], 1, 32), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    const points = new THREE.Points(pGeo, pMat);
    points.visible = false;
    scene.add(points);
    const BURST = 0.6;
    let burst = false;

    const t0 = performance.now();
    let last = t0, raf = 0;
    const frame = (nowMs: number) => {
      const s = (nowMs - t0) / 1000, dt = Math.min(0.05, (nowMs - last) / 1000); last = nowMs;
      const { p, lift } = poseAt(s);
      applyPose(rig, p, true);
      if (lift) { rig.root.position.y += lift; rig.root.updateMatrixWorld(true); }
      shade.scale.setScalar(1 - lift * 2);
      rig.root.rotation.y += Math.sin(s * 1.3) * 0.12;
      if (s >= BURST) {
        if (!burst) {
          burst = true; points.visible = true;
          for (let i = 0; i < N; i++) pos.set([(Math.random() - 0.5) * 0.5, 1.95 + Math.random() * 0.2, (Math.random() - 0.5) * 0.3], i * 3);
        }
        for (let i = 0; i < N * 3; i += 3) {
          vel[i + 1] -= 3.2 * dt; vel[i] *= 0.99; vel[i + 2] *= 0.99;
          pos[i] += vel[i] * dt; pos[i + 1] = Math.max(0.01, pos[i + 1] + vel[i + 1] * dt); pos[i + 2] += vel[i + 2] * dt;
        }
        pGeo.attributes.position.needsUpdate = true;
        pMat.opacity = Math.max(0, Math.min(1, (TOTAL_MS / 1000 - s) / 0.6));
      }
      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
        for (const mt of mats) mt.dispose();
      });
      for (const x of extra) x.dispose();
      for (const tx of textures) tx.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    };
  }, [still, variant]);

  const fade = { transition: `opacity ${DUR.slow}ms ${EASE_OUT_CSS}, transform ${DUR.slow}ms ${EASE_OUT_CSS}` };
  const visible = shown && !leaving;

  return (
    <ModalShortcutBoundary active name="celebration">
    <SkipKeys onSkip={close} />
    <div ref={boxRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
      onClick={close}
      className={cn("fixed inset-0 z-[100] flex cursor-pointer flex-col items-center outline-none",
        calm ? "justify-center bg-background/85" : "justify-end bg-[radial-gradient(ellipse_at_50%_35%,color-mix(in_oklch,var(--primary)_22%,var(--background))_0%,var(--background)_70%)]")}
      style={{ opacity: visible ? 1 : 0, transition: fade.transition }}>
      {!calm && <canvas ref={canvasRef} data-aether-canvas-purpose="non-drawing" className="pointer-events-none absolute inset-0 size-full" aria-hidden="true" />}
      <div className={cn("relative flex flex-col items-center gap-2 px-6 text-center",
        calm ? "mx-4 max-w-sm rounded-3xl border border-line bg-background p-8 shadow-xl" : "pb-[calc(2rem+env(safe-area-inset-bottom))]")}
        style={calm ? fade : { ...fade, transform: visible ? "none" : "translateY(12px)" }}>
        {calm && <CircleCheck className="size-14 text-primary" aria-hidden="true" />}
        <h2 id={titleId} className="text-3xl font-semibold tracking-tight" aria-live="assertive">{heading}</h2>
        {subtitle && <p className="text-base text-foreground/80" aria-live="polite">{subtitle}</p>}
        <button ref={btnRef} type="button" onClick={(e) => { e.stopPropagation(); close(); }}
          className="mt-3 rounded-full border border-line bg-background/80 px-5 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          {t("Weiter")}
        </button>
        <p className="text-xs text-foreground/70">{t("Tippe irgendwo oder drücke eine Taste, um fortzufahren.")}</p>
      </div>
    </div>
    </ModalShortcutBoundary>
  );
}

/** Escape schließt; Eingabe, Leertaste, Pfeile, Buchstaben und Ziffern überspringen ebenfalls. */
const SKIP_KEYS = ["escape", "enter", "space", "backspace", "arrowleft", "arrowright", "arrowup", "arrowdown",
  ..."abcdefghijklmnopqrstuvwxyz0123456789".split("")];
function SkipKeys({ onSkip }: { onSkip: () => void }) {
  const scope = useModalShortcutScope();
  useAppShortcut(SKIP_KEYS, onSkip, { scope, preventDefault: true, description: t("Weiter") });
  useBackClose(true, onSkip);
  return null;
}
