// Schlanke 3D-Bühne für Muskelkarte und Übungs-3D: ein Renderer je Komponente, Pixeldichte ≤ 1,5,
// Zeichnen nur bei Sichtbarkeit und nur solange etwas animiert, vollständiges Aufräumen beim Entfernen.
import * as THREE from "three";
import { MUSCLE_GROUPS, type MuscleGroup } from "@/lib/muscle-groups";
import { buildRig, mergePose, neutralPose, type Part, type Pose, type Rig } from "./rig";

export const BRAND_HEX = "#f2a23a";
export const NEUTRAL_HEX = "#a7afbb";
/** Mischfarbe neutral → Marke als CSS-Hex (für die Farb-Chips der Textliste). */
export function mixHex(v: number): string {
  return "#" + new THREE.Color(NEUTRAL_HEX).lerp(new THREE.Color(BRAND_HEX), Math.max(0, Math.min(1, v))).getHexString();
}
/** Intensität „mitarbeitend“: hellere Tönung der Markenfarbe. */
export const SECONDARY = 0.42;

/** Neutrale Grundhaltung mit leicht abgespreizten Armen (Arme verdecken den Rumpf nicht). */
export function displayPose(): Pose {
  return mergePose(neutralPose(), { j: { lShoulder: [0, 0, 16], rShoulder: [0, 0, -16], lElbow: [-8, 0, 0], rElbow: [-8, 0, 0], lHip: [0, 0, 3], rHip: [0, 0, -3] } });
}

const G = MUSCLE_GROUPS.length;
const GI = Object.fromEntries(MUSCLE_GROUPS.map((g, i) => [g, i])) as Record<MuscleGroup, number>;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * Gewichte je Scheitelpunkt und Muskelgruppe aus der Ruheposition der Figur.
 * Annäherung: Die Figur besteht aus Körperabschnitten (keine echten Muskeln). Innerhalb eines Abschnitts trennen wir
 * vorn/hinten über die Tiefe (z relativ zur Abschnittsmitte, weich überblendet) und oben/unten über die Höhe zu den Gelenken:
 * Brustkorb vorn = Brust, hinten = Rücken; Bauch vorn = Rumpf, hinten = unterer Rücken; Becken hinten = Gesäß;
 * Oberarm oben = Schulter (Deltamuskel), vorn = Bizeps, hinten = Trizeps; Oberschenkel vorn/hinten = Quadrizeps/Beinbeuger;
 * Unterschenkel hinten (obere zwei Drittel) = Waden. Kopf, Hände und Füße bleiben neutral.
 */
function weightsFor(part: Part, p: THREE.Vector3, cz: number, J: Record<string, THREE.Vector3>, w: Float32Array, o: number) {
  const f = ss(-0.02, 0.02, p.z - cz); // 1 = vorn, 0 = hinten
  const b = 1 - f;
  const set = (g: MuscleGroup, v: number) => { const k = o + GI[g]; if (v > w[k]) w[k] = v; };
  switch (part) {
    case "neck": set("nacken", 1); break;
    case "chest": {
      const top = ss(J.neck.y - 0.06, J.neck.y - 0.01, p.y); // Trapez-Ansatz am Nacken
      set("brust", f * (1 - top)); set("ruecken", b); set("nacken", top * 0.8); break;
    }
    case "abdomen": set("rumpf", Math.max(f, 0.45)); set("ruecken", b * 0.85); break;
    case "pelvis": set("gesaess", Math.max(b, 0.3)); set("rumpf", f * 0.35); break;
    case "shoulderL": case "shoulderR": set("schultern", 1); break;
    case "upperArmL": case "upperArmR": {
      const sy = (part === "upperArmL" ? J.lShoulder : J.rShoulder).y;
      const delt = ss(sy - 0.1, sy - 0.04, p.y); // 1 = oberes Stück (Deltamuskel)
      set("schultern", delt);
      set("bizeps", f * (1 - delt)); set("trizeps", b * (1 - delt)); break;
    }
    case "forearmL": case "forearmR": set("unterarme", 1); break;
    case "thighL": case "thighR": {
      const hy = (part === "thighL" ? J.lHip : J.rHip).y;
      set("quadrizeps", f); set("beinbeuger", b); set("gesaess", b * ss(hy - 0.1, hy - 0.02, p.y)); break;
    }
    case "shinL": case "shinR": {
      const ay = (part === "shinL" ? J.lAnkle : J.rAnkle).y;
      set("waden", (b + f * 0.25) * ss(ay + 0.06, ay + 0.16, p.y)); break;
    }
    default: break;
  }
}

export interface Stage {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  rig: Rig;
  /** Startet die Zeichenschleife (falls sichtbar); sie endet von selbst, sobald `frame` false liefert. */
  kick: () => void;
  /** Färbt die Figur: Intensität 0..1 je Muskelgruppe. */
  paint: (intensity: Partial<Record<MuscleGroup, number>>) => void;
  /** Eigene Geometrie/Materialien, die beim Aufräumen mit entsorgt werden. */
  track: <T extends { dispose: () => void }>(x: T) => T;
  dispose: () => void;
}

/** `faceless`: Premium-Figur mit glattem Kopf ohne Gesicht (Farbgebung über Scheitelpunktfarben bleibt gleich). */
export function createStage(canvas: HTMLCanvasElement, wrap: HTMLElement, frame: (dt: number, now: number) => boolean, opts: { faceless?: boolean } = {}): Stage | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  } catch { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(x: T) => { disposables.push(x); return x; };
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 30);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x3a4252, 1.5));
  const key = new THREE.DirectionalLight(0xffffff, 1.9); key.position.set(2, 4, 3); scene.add(key);
  const back = new THREE.DirectionalLight(0x9fc3ff, 0.9); back.position.set(-3, 2.5, -3); scene.add(back);
  const floor = new THREE.Mesh(track(new THREE.CircleGeometry(0.75, 48)), track(new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.14, depthWrite: false })));
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.002; scene.add(floor);

  const mat = track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.04 }));
  const rig = buildRig(mat, { faceless: opts.faceless });
  scene.add(rig.root);

  // Ruheposition (vor jeder Pose): Gelenkpositionen im Figurenraum
  rig.root.updateMatrixWorld(true);
  const J: Record<string, THREE.Vector3> = {};
  for (const [k, b] of Object.entries(rig.joints)) J[k] = b.getWorldPosition(new THREE.Vector3());
  const partOf = new Map<THREE.Mesh, Part>();
  for (const [k, arr] of Object.entries(rig.parts) as [Part, THREE.Mesh[]][]) for (const m of arr) partOf.set(m, k);
  const weighted: { attr: THREE.BufferAttribute; w: Float32Array }[] = [];
  const neutral = new THREE.Color(NEUTRAL_HEX), brand = new THREE.Color(BRAND_HEX);
  const seen = new Set<THREE.BufferGeometry>();
  const v = new THREE.Vector3();
  rig.root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || seen.has(m.geometry)) return;
    seen.add(m.geometry); track(m.geometry);
    const pos = m.geometry.attributes.position as THREE.BufferAttribute;
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) col.set([neutral.r, neutral.g, neutral.b], i * 3);
    const attr = new THREE.BufferAttribute(col, 3);
    m.geometry.setAttribute("color", attr);
    const part = partOf.get(m);
    if (!part || !(m as THREE.SkinnedMesh).isSkinnedMesh) return;
    m.geometry.computeBoundingBox();
    const bb = m.geometry.boundingBox!;
    const cz = (bb.min.z + bb.max.z) / 2;
    const w = new Float32Array(pos.count * G);
    for (let i = 0; i < pos.count; i++) weightsFor(part, v.fromBufferAttribute(pos, i), cz, J, w, i * G);
    weighted.push({ attr, w });
  });

  const tmp = new THREE.Color();
  const paint = (intensity: Partial<Record<MuscleGroup, number>>) => {
    const I = MUSCLE_GROUPS.map((g) => intensity[g] ?? 0);
    for (const { attr, w } of weighted) {
      const arr = attr.array as Float32Array;
      for (let i = 0; i < attr.count; i++) {
        let val = 0;
        for (let g = 0; g < G; g++) { const x = w[i * G + g] * I[g]; if (x > val) val = x; }
        tmp.copy(neutral).lerp(brand, val);
        arr[i * 3] = tmp.r; arr[i * 3 + 1] = tmp.g; arr[i * 3 + 2] = tmp.b;
      }
      attr.needsUpdate = true;
    }
    kick();
  };

  let raf = 0, last = 0, visible = true;
  const tick = (now: number) => {
    raf = 0;
    if (!visible) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    const more = frame(dt, now);
    renderer.render(scene, camera);
    if (more) raf = requestAnimationFrame(tick); else last = 0;
  };
  const kick = () => { if (!raf && visible) raf = requestAnimationFrame(tick); };
  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; };

  const io = typeof IntersectionObserver === "function" ? new IntersectionObserver((es) => {
    visible = es.some((e) => e.isIntersecting);
    if (visible) kick(); else stop();
  }) : null;
  io?.observe(wrap);
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => {
    const w = wrap.clientWidth, h = wrap.clientHeight;
    if (w && h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); kick(); }
  }) : null;
  ro?.observe(wrap);
  if (!ro) { renderer.setSize(wrap.clientWidth || 240, wrap.clientHeight || 320, false); camera.aspect = (wrap.clientWidth || 240) / (wrap.clientHeight || 320); camera.updateProjectionMatrix(); }

  const dispose = () => {
    stop(); io?.disconnect(); ro?.disconnect();
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry?.dispose();
      const ms = Array.isArray(m.material) ? m.material : [m.material];
      for (const x of ms) x?.dispose();
    });
    for (const d of disposables) d.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };

  return { scene, camera, rig, kick, paint, track, dispose };
}

/** Kamera auf Kugelbahn um ein Ziel (yaw 0 = von vorn, π/2 = von der Seite). */
export function orbitCamera(cam: THREE.PerspectiveCamera, yaw: number, pitch: number, dist: number, ty: number) {
  const cp = Math.cos(pitch);
  cam.position.set(Math.sin(yaw) * cp * dist, ty + Math.sin(pitch) * dist, Math.cos(yaw) * cp * dist);
  cam.lookAt(0, ty, 0);
}
