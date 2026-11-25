import { useEffect, useRef } from "react";
import * as THREE from "three";
import { cn } from "@/lib/utils";
import { t } from "@/i18n";
import { prefersReduced } from "@/lib/motion";
import type { Region } from "@/data/movelet";
import { applyPose, arrToPose, buildRig, JOINT_INDEX, mirrorPose, poseToArr, type Joint, type Part, type Pose, type Rig, type Vec3 } from "./rig";
import { CLIPS, CLIP_ALIAS, clipFor, fullKeys, type Clip, type View } from "./clips";
import { contactShadow, woodTexture } from "./textures";
import { figureMaterials, LOOK_LIGHTS } from "./look";
import { useFigLook } from "@/lib/use-fig-look";

export type { View };

const ACCENT = new THREE.Color("#f2a23a");
const REGION_PARTS: Record<Region, Part[]> = {
  nacken: ["neck", "head"],
  schultern: ["shoulderL", "shoulderR", "upperArmL", "upperArmR"],
  bws: ["chest"],
  ruecken: ["abdomen", "chest"],
  handgelenke: ["handL", "handR", "forearmL", "forearmR"],
  huefte: ["pelvis", "thighL", "thighR"],
  beine: ["thighL", "thighR", "shinL", "shinR"],
  sprunggelenke: ["footL", "footR", "shinL", "shinR"],
  ganzkoerper: [],
  entspannung: ["chest", "abdomen"],
};

/**
 * Bewegungskurve durch alle Schlüsselposen (monotone kubische Hermite-Spline):
 * fließt durch Zwischenposen, bremst weich an Umkehrpunkten und Haltephasen, schießt nie über.
 */
function tangents(keys: number[][]): number[][] {
  const n = keys.length;
  return keys.map((k, i) => {
    const prev = keys[(i - 1 + n) % n], next = keys[(i + 1) % n];
    return k.map((v, d) => {
      const a = v - prev[d], b = next[d] - v;
      if (a * b <= 0 || Math.abs(a) < 0.05 || Math.abs(b) < 0.05) return 0; // Umkehr- oder Haltepunkt
      const m = 0.5 * (a + b);
      const lim = 3 * Math.min(Math.abs(a), Math.abs(b));
      return Math.sign(m) * Math.min(Math.abs(m), lim);
    });
  });
}
function hermite(p0: number[], p1: number[], m0: number[], m1: number[], t: number, out: number[]) {
  const t2 = t * t, t3 = t2 * t;
  const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
  for (let d = 0; d < p0.length; d++) out[d] = h00 * p0[d] + h10 * m0[d] + h01 * p1[d] + h11 * m1[d];
  return out;
}
/** Gelenke, die der Bewegung leicht nachschwingen (Sekunden Verzögerung). */
const LAG: [Joint, number][] = [["lElbow", 0.07], ["rElbow", 0.07], ["lWrist", 0.13], ["rWrist", 0.13], ["neck", 0.06], ["head", 0.1], ["lAnkle", 0.05], ["rAnkle", 0.05]];

interface Props {
  exerciseId: string;
  regions: Region[];
  seated: boolean;
  view?: View;
  speed?: number;
  playing?: boolean;
  still?: boolean;
  ghost?: boolean;
  label: string;
  className?: string;
  /** Wird bei jeder abgeschlossenen Wiederholung der Animation aufgerufen. */
  onCycle?: (n: number) => void;
  /** Welle 12: feste Körperseite (l = wie im Clip, r = gespiegelt) – ersetzt den automatischen Seitenwechsel des Clips. */
  side?: "l" | "r";
  /** Welle 12: Takt aus dem Player – Anteil der laufenden Wiederholung (0…1) und Sekunden je Wiederholung. Die Figur folgt dem Zähler. */
  sync?: { frac: number; rep: number };
}

const noGlText = () => t("Die 3D-Ansicht ist auf diesem Gerät oder Browser nicht verfügbar. Die Schritt-Anleitung darunter führt dich durch die Übung.");

export function Mannequin3D({ exerciseId, regions, seated, view, speed = 1, playing = true, still = false, ghost = true, label, className, onCycle, side, sync }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useRef({ speed, playing, still, ghost, view, onCycle, side, sync });
  live.current = { speed, playing, still, ghost, view, onCycle, side, sync };
  const orbitRef = useRef<(() => void) | null>(null);
  /** Weckt die Zeichenschleife, wenn eine ruhende Figur wieder etwas zu tun hat. */
  const wakeRef = useRef<() => void>(() => undefined);
  const clipArgs = useRef({ exerciseId, regions, seated });
  clipArgs.current = { exerciseId, regions, seated };
  const sceneRef = useRef<{
    setClip: (id: string, regions: Region[], seated: boolean) => void;
  } | null>(null);
  // Premium (ohne Gesicht) oder Klassisch – beim Umschalten wird die Szene sofort neu aufgebaut
  const look = useFigLook();

  useEffect(() => {
    // Aufbau erst nach dem ersten Bild: der Bereich erscheint sofort, die Figur folgt einen Augenblick später
    const build = (): (() => void) | undefined => {
    const canvas = canvasRef.current, wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: false });
    } catch {
      // Kein WebGL: Hinweis statt leerer Fläche (per CSS aus data-nogl)
      wrap.setAttribute("data-nogl", noGlText());
      return;
    }
    // Tablet/Smartphone: etwas geringere Auflösung – spart Grafikleistung (verhindert Ruckeln und Flimmern), sichtbar kaum ein Unterschied
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, document.documentElement.dataset.device === "desktop" ? 2 : 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 50);
    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(x: T) => { disposables.push(x); return x; };

    const LL = LOOK_LIGHTS[look];
    const hemi = new THREE.HemisphereLight(0xdde6ff, 0x14171d, 0.55); scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffffff, LL.key);
    key.position.set(2.4, 4.2, 3.2); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048); key.shadow.camera.left = -2; key.shadow.camera.right = 2; key.shadow.camera.top = 2.5; key.shadow.camera.bottom = -1; key.shadow.radius = 6; key.shadow.bias = -0.0005;
    scene.add(key);
    // Gegenlicht: Premium deutlich kräftiger, damit die Silhouette vor dem dunklen Studio leuchtet
    const rim = new THREE.DirectionalLight(ACCENT, LL.rim); rim.position.set(-3, LL.rimY, -3.2); scene.add(rim);
    const rim2 = new THREE.DirectionalLight(LL.rim2Color, LL.rim2); rim2.position.set(3.2, LL.rim2Y, -2.5); scene.add(rim2);
    if (LL.top) { const top = new THREE.DirectionalLight(0xe8f0ff, LL.top); top.position.set(0.4, 5, -2.2); scene.add(top); }

    // ── Umgebungen: Studio (nahtlose Hohlkehle), Homeoffice, Futuristisch ──
    type Env = "studio" | "buero" | "futur";
    const envGroups: Record<Env, THREE.Group> = { studio: new THREE.Group(), buero: new THREE.Group(), futur: new THREE.Group() };
    for (const g of Object.values(envGroups)) scene.add(g);
    // Hohlkehle wie im Fotostudio: Boden geht ohne Kante rundum in die Wand über
    const covePts: THREE.Vector2[] = [];
    for (let i = 0; i <= 20; i++) covePts.push(new THREE.Vector2((i / 20) * 4.2, 0));
    for (let i = 1; i <= 16; i++) { const t = (i / 16) * Math.PI / 2; covePts.push(new THREE.Vector2(4.2 + Math.sin(t) * 1.5, 1.5 - Math.cos(t) * 1.5)); }
    covePts.push(new THREE.Vector2(5.7, 8));
    const coveMat = track(new THREE.MeshStandardMaterial({ color: 0x272c35, roughness: 0.93, metalness: 0, side: THREE.DoubleSide }));
    const cove = new THREE.Mesh(track(new THREE.LatheGeometry(covePts, 120)), coveMat);
    cove.receiveShadow = true; scene.add(cove);
    // Studio: dezenter Lichtring und weicher, leicht glänzender Boden um die Figur
    const studioFloor = new THREE.Mesh(track(new THREE.CircleGeometry(1.6, 96)), track(new THREE.MeshPhysicalMaterial({ color: 0x2c323d, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.5, transparent: true, opacity: 0.85 })));
    studioFloor.rotation.x = -Math.PI / 2; studioFloor.position.y = 0.001; studioFloor.receiveShadow = true; envGroups.studio.add(studioFloor);
    const studioRing = new THREE.Mesh(track(new THREE.RingGeometry(1.6, 1.612, 160)), track(new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.35 })));
    studioRing.rotation.x = -Math.PI / 2; studioRing.position.y = 0.002; envGroups.studio.add(studioRing);
    // Homeoffice: Holzboden, Teppich, Pflanze, Fensterlicht
    const wood = track(woodTexture()); wood.repeat.set(3, 3);
    const woodFloor = new THREE.Mesh(track(new THREE.CircleGeometry(4.2, 96)), track(new THREE.MeshStandardMaterial({ map: wood, roughness: 0.55, metalness: 0 })));
    woodFloor.rotation.x = -Math.PI / 2; woodFloor.position.y = 0.001; woodFloor.receiveShadow = true; envGroups.buero.add(woodFloor);
    const rug = new THREE.Mesh(track(new THREE.CircleGeometry(1.15, 72)), track(new THREE.MeshStandardMaterial({ color: 0x58697a, roughness: 1 })));
    rug.rotation.x = -Math.PI / 2; rug.position.y = 0.004; rug.receiveShadow = true; envGroups.buero.add(rug);
    const potMat = track(new THREE.MeshStandardMaterial({ color: 0xe8e2d8, roughness: 0.6 }));
    const leafMat = track(new THREE.MeshStandardMaterial({ color: 0x3f7a4a, roughness: 0.7 }));
    const plant = new THREE.Group(); plant.position.set(-1.9, 0, -1.6); envGroups.buero.add(plant);
    const pot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.2, 0.15, 0.42, 32)), potMat); pot.position.y = 0.21; pot.castShadow = true; plant.add(pot);
    const leafGeo = track(new THREE.SphereGeometry(1, 16, 12));
    for (let i = 0; i < 9; i++) {
      const lf = new THREE.Mesh(leafGeo, leafMat); const a2 = (i / 9) * Math.PI * 2;
      lf.scale.set(0.05, 0.38, 0.12); lf.position.set(Math.cos(a2) * 0.12, 0.72 + (i % 3) * 0.06, Math.sin(a2) * 0.12);
      lf.rotation.set(Math.sin(a2) * 0.6, 0, -Math.cos(a2) * 0.6); lf.castShadow = true; plant.add(lf);
    }
    const windowPane = new THREE.Mesh(track(new THREE.PlaneGeometry(2.2, 1.6)), track(new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff4e0).multiplyScalar(1.6) })));
    windowPane.position.set(-3.9, 2.2, -3.2); windowPane.lookAt(0, 2.0, 0); envGroups.buero.add(windowPane);
    const sun = new THREE.DirectionalLight(0xffe6c4, 1.6); sun.position.set(-3.6, 3.4, -2.8); envGroups.buero.add(sun);
    // Futuristisch: Hologramm-Raster, Leuchtringe, schwebende Lichtpartikel
    const grid = new THREE.GridHelper(8, 48, 0x5ee7ff, 0x5ee7ff);
    (grid.material as THREE.Material).transparent = true; (grid.material as THREE.Material).opacity = 0.08; (grid.material as THREE.Material).depthWrite = false;
    grid.position.y = 0.001; envGroups.futur.add(grid); track(grid.geometry); track(grid.material as THREE.Material);
    [0.55, 0.9, 1.35].forEach((r, i) => {
      const ring = new THREE.Mesh(track(new THREE.RingGeometry(r, r + (i === 0 ? 0.012 : 0.006), 128)),
        track(new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: i === 0 ? 0.5 : 0.14 })));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.002; envGroups.futur.add(ring);
    });
    const PN = 160, ppos = new Float32Array(PN * 3), pspd = new Float32Array(PN);
    for (let i = 0; i < PN; i++) { const a2 = Math.random() * Math.PI * 2, r = 0.7 + Math.random() * 2.2; ppos.set([Math.cos(a2) * r, Math.random() * 2.8, Math.sin(a2) * r], i * 3); pspd[i] = 0.03 + Math.random() * 0.07; }
    const pgeo = track(new THREE.BufferGeometry()); pgeo.setAttribute("position", new THREE.BufferAttribute(ppos, 3));
    const particles = new THREE.Points(pgeo, track(new THREE.PointsMaterial({ color: 0x9fe9ff, size: 0.012, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending })));
    envGroups.futur.add(particles);
    const ENV_LOOK: Record<Env, { cove: number; fog: number; hemi: number; exposure: number }> = {
      studio: { cove: 0x272c35, fog: 0x161a21, hemi: 0.55, exposure: 1.05 },
      buero: { cove: 0xd9d2c6, fog: 0xd9d2c6, hemi: 0.75, exposure: 0.95 },
      futur: { cove: 0x0b0e14, fog: 0x07090d, hemi: 0.45, exposure: 1.05 },
    };
    let env: Env = "studio";
    const setEnv = (e: Env) => {
      env = e;
      for (const [k, g] of Object.entries(envGroups)) g.visible = k === e;
      const el = ENV_LOOK[e];
      coveMat.color.setHex(el.cove);
      scene.fog = new THREE.Fog(el.fog, 5.5, 13);
      hemi.intensity = el.hemi * LL.hemi; renderer.toneMappingExposure = el.exposure;
    };
    const shadowBlob = new THREE.Mesh(track(new THREE.PlaneGeometry(1.1, 1.1)), track(new THREE.MeshBasicMaterial({ map: track(contactShadow()), transparent: true, opacity: 0.55, depthWrite: false })));
    shadowBlob.rotation.x = -Math.PI / 2; shadowBlob.position.y = 0.006; scene.add(shadowBlob);
    const readEnv = (): Env => { const v = localStorage.getItem("movelet:env"); return v === "buero" || v === "futur" ? v : "studio"; };
    setEnv(readEnv());
    const onEnv = () => { setEnv(readEnv()); wakeRef.current(); };
    window.addEventListener("kineo-env", onEnv);

    // Studio-Umgebung für realistische Reflexe (Softboxen in einem Raum, vorgefiltert)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new THREE.Scene();
    const roomGeo = new THREE.BoxGeometry(1, 1, 1);
    const roomBox = new THREE.Mesh(roomGeo, new THREE.MeshStandardMaterial({ color: 0x3a3f48, side: THREE.BackSide, roughness: 1 }));
    roomBox.scale.set(14, 8, 14); roomBox.position.y = 3; room.add(roomBox);
    room.add(new THREE.AmbientLight(0xffffff, 0.6));
    const panel = (c: number, i: number, p: Vec3, sc: Vec3) => { const m = new THREE.Mesh(roomGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) })); m.position.set(...p); m.scale.set(...sc); room.add(m); };
    panel(0xffffff, 9, [0, 6.8, 0], [5, 0.1, 3]);
    panel(0xfff1dc, 6, [-6.8, 3, 1], [0.1, 3, 4]);
    panel(0xdde9ff, 4, [6.8, 2.6, -1], [0.1, 2.5, 3]);
    panel(0xf2a23a, 3, [0, 2.4, -6.8], [5, 1.2, 0.1]);
    const envRT = pmrem.fromScene(room, 0.03);
    scene.environment = envRT.texture;
    scene.environmentIntensity = LL.envIntensity;
    room.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) (m.material as THREE.Material).dispose(); });
    roomGeo.dispose(); pmrem.dispose();
    disposables.push(envRT);

    // Premium: matter „Ton“ und Graphit-Kleidung; Klassisch: Haut mit Streulicht (Sheen), helles Shirt, Schuhe
    const faceless = look === "premium";
    const mats = figureMaterials(look, track);
    const jointMat = track(new THREE.MeshStandardMaterial({ color: 0x2b313c, roughness: 0.45, metalness: 0.45 }));
    const ghostMat = track(new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.12, depthWrite: false }));

    const rig: Rig = buildRig(mats, { faceless });
    scene.add(rig.root);
    const ghostRig: Rig = buildRig(ghostMat, { faceless });
    ghostRig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = false; });
    scene.add(ghostRig.root);
    rig.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) track(m.geometry); });
    ghostRig.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) track(m.geometry); });

    // Requisiten
    const propGroup = new THREE.Group(); scene.add(propGroup);
    const propMat = track(new THREE.MeshStandardMaterial({ color: 0x3a4250, roughness: 0.6, metalness: 0.35 }));
    const glassMat = track(new THREE.MeshPhysicalMaterial({ color: 0x8fa3c2, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.28 }));
    const matMat = track(new THREE.MeshStandardMaterial({ color: 0x1f2a3a, roughness: 0.9 }));
    const bandMat = track(new THREE.MeshStandardMaterial({ color: ACCENT, roughness: 0.4, emissive: ACCENT, emissiveIntensity: 0.25 }));
    const box = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material = propMat) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; propGroup.add(m); return m;
    };
    let bands: { mesh: THREE.Mesh; a: () => THREE.Vector3; b: () => THREE.Vector3 }[] = [];
    let followers: (() => void)[] = [];
    let handProps: THREE.Object3D[] = [];
    const handPoint = (h: THREE.Group) => () => h.localToWorld(new THREE.Vector3(0, -0.06, 0));
    /** Gespiegelte Pose (rechte Seite): Einhand-Requisiten wandern in die andere Hand bzw. an den anderen Fuß. */
    let mirNow = false;
    const workHand = () => (mirNow ? rig.handR : rig.handL);

    function buildProps(c: Clip) {
      for (const ch of [...propGroup.children]) { propGroup.remove(ch); const m = ch as THREE.Mesh; m.geometry?.dispose(); }
      for (const hp of handProps) { hp.parent?.remove(hp); (hp as THREE.Mesh).geometry?.dispose(); }
      handProps = []; bands = []; followers = [];
      const ps = new Set(c.props ?? []);
      if (ps.has("chair")) {
        box(0.46, 0.05, 0.44, 0, 0.435, -0.02); box(0.46, 0.5, 0.04, 0, 0.71, -0.25);
        for (const [x, z] of [[0.2, 0.17], [-0.2, 0.17], [0.2, -0.21], [-0.2, -0.21]]) box(0.03, 0.41, 0.03, x, 0.205, z);
      }
      if (ps.has("chairBehind") || ps.has("chairFront")) {
        // Stuhl hinter bzw. vor der Figur, Lehne jeweils auf der abgewandten Seite
        const zc = ps.has("chairBehind") ? -0.62 : 0.62, zb = ps.has("chairBehind") ? -0.85 : 0.85;
        box(0.46, 0.05, 0.44, 0, 0.435, zc); box(0.46, 0.5, 0.04, 0, 0.71, zb);
        for (const [x, dz] of [[0.2, 0.19], [-0.2, 0.19], [0.2, -0.19], [-0.2, -0.19]]) box(0.03, 0.41, 0.03, x, 0.205, zc + dz);
      }
      if (ps.has("deskLow")) { box(1.0, 0.04, 0.55, 0, 0.74, 0.72, glassMat); for (const x of [-0.46, 0.46]) box(0.04, 0.72, 0.04, x, 0.36, 0.9); }
      if (ps.has("deskSide")) { box(0.55, 0.04, 1.0, 0.78, 0.74, 0, glassMat); for (const z of [-0.45, 0.45]) box(0.04, 0.72, 0.04, 1.0, 0.36, z); }
      if (ps.has("doorSide")) { box(0.08, 2.05, 0.12, 0.42, 1.02, 0); box(0.6, 0.08, 0.12, 0.7, 2.08, 0); }
      if (ps.has("desk")) { box(0.9, 0.04, 0.5, -0.15, 1.02, 0.62, glassMat); box(0.04, 1.0, 0.04, -0.55, 0.5, 0.62); box(0.04, 1.0, 0.04, 0.25, 0.5, 0.62); }
      if (ps.has("wall")) box(1.6, 2.2, 0.06, 0, 1.1, 1.03, glassMat);
      if (ps.has("wallBack")) box(1.6, 2.2, 0.06, 0, 1.1, -0.2, glassMat);
      if (ps.has("door")) { box(0.08, 2.05, 0.12, 0.56, 1.02, 0); box(0.08, 2.05, 0.12, -0.56, 1.02, 0); box(1.2, 0.08, 0.12, 0, 2.08, 0); }
      if (ps.has("kettlebell") || ps.has("kettlebellL")) {
        const kb = new THREE.Group();
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.085, 28, 20), jointMat); ball.castShadow = true; ball.position.y = -0.08; kb.add(ball);
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 10, 28, Math.PI), jointMat); handle.position.y = -0.01; kb.add(handle);
        propGroup.add(kb);
        const one = ps.has("kettlebellL");
        followers.push(() => {
          const a = (one ? workHand() : rig.handL).localToWorld(new THREE.Vector3(0, -0.07, 0));
          if (one) kb.position.copy(a); else kb.position.copy(a.add(rig.handR.localToWorld(new THREE.Vector3(0, -0.07, 0))).multiplyScalar(0.5));
        });
      }
      if (ps.has("pullbar")) {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.0, 16), jointMat); bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.99, 0.1); bar.castShadow = true; propGroup.add(bar);
        box(0.06, 0.12, 0.06, 0.5, 1.99, 0.1); box(0.06, 0.12, 0.06, -0.5, 1.99, 0.1);
      }
      if (ps.has("step")) { box(0.7, 0.165, 0.36, 0, 0.0825, 0.32); box(0.7, 0.165, 0.36, 0, 0.0825 + 0.165, 0.68); }
      if (ps.has("mat")) { const m = box(0.62, 0.012, 1.7, 0, 0.006, 0.05, matMat); m.castShadow = false; }
      const roller = (z: number) => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.42, 32), bandMat); r.rotation.z = Math.PI / 2; r.position.set(0, 0.075, z); r.castShadow = true; propGroup.add(r); };
      if (ps.has("roller")) roller(0.42);
      if (ps.has("rollerThigh")) roller(-0.22);
      if (ps.has("rollerCalf")) roller(0.62);
      if (ps.has("rollerBack")) roller(-0.35);
      if (ps.has("rollerUnder")) roller(0);
      if (ps.has("dumbbells")) {
        for (const h of [rig.handL, rig.handR]) {
          const d = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 20), jointMat); d.rotation.x = Math.PI / 2; d.position.set(0, -0.06, 0); h.add(d); handProps.push(d);
        }
      }
      const band = (a: () => THREE.Vector3, b: () => THREE.Vector3) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1, 10), bandMat); m.castShadow = true; propGroup.add(m); bands.push({ mesh: m, a, b }); };
      if (ps.has("miniband")) {
        const knee = (j: THREE.Object3D, x: number) => () => j.localToWorld(new THREE.Vector3(x, 0.06, 0.02));
        band(knee(rig.joints.lKnee, 0.04), knee(rig.joints.rKnee, -0.04));
      }
      if (ps.has("band")) band(handPoint(rig.handL), handPoint(rig.handR));
      if (ps.has("footBand")) {
        const foot = (a: THREE.Object3D) => () => a.localToWorld(new THREE.Vector3(0, -0.06, 0.06));
        band(handPoint(rig.handL), foot(rig.joints.lAnkle)); band(handPoint(rig.handR), foot(rig.joints.rAnkle));
      }
      if (ps.has("backBand")) {
        const back = (x: number) => () => rig.chestMesh.localToWorld(new THREE.Vector3(x, 0.16, -0.13));
        band(handPoint(rig.handL), back(0.12)); band(handPoint(rig.handR), back(-0.12));
        band(back(0.12), back(-0.12));
      }
      // Schlingentrainer: Gurte vom Ankerpunkt zu Händen bzw. Füßen
      const strap = (anchor: THREE.Vector3, a: () => THREE.Vector3, b: () => THREE.Vector3) => {
        box(0.07, 0.07, 0.07, anchor.x, anchor.y, anchor.z); box(0.02, 0.4, 0.02, anchor.x, anchor.y + 0.22, anchor.z);
        band(() => anchor.clone(), a); band(() => anchor.clone(), b);
      };
      if (ps.has("strapsHands")) strap(new THREE.Vector3(0, 2.35, 1.1), handPoint(rig.handL), handPoint(rig.handR));
      if (ps.has("strapsBack")) strap(new THREE.Vector3(0, 2.35, -0.9), handPoint(rig.handL), handPoint(rig.handR));
      if (ps.has("strapsFeet")) {
        const foot = (a: THREE.Object3D) => () => a.localToWorld(new THREE.Vector3(0, -0.03, 0.02));
        strap(new THREE.Vector3(0, 2.1, -0.95), foot(rig.joints.lAnkle), foot(rig.joints.rAnkle));
      }
      if (ps.has("anchorBand")) {
        const anchor = () => new THREE.Vector3(0, 1.3, 1.25);
        box(0.06, 0.06, 0.06, 0, 1.3, 1.25); box(0.9, 2.1, 0.05, 0, 1.05, 1.3, glassMat);
        band(handPoint(rig.handL), anchor); band(handPoint(rig.handR), anchor);
      }
      // Welle 13 (Studio): weitere Anker, Bänder, Bänke, Ball und Geräte
      const ankleAt = (a: THREE.Object3D) => () => a.localToWorld(new THREE.Vector3(0, -0.03, 0.02));
      if (ps.has("strapsFootR")) { const an = new THREE.Vector3(0, 2.3, -0.8); box(0.07, 0.07, 0.07, an.x, an.y, an.z); box(0.02, 0.4, 0.02, an.x, an.y + 0.22, an.z); band(() => an.clone(), () => ankleAt(mirNow ? rig.joints.lAnkle : rig.joints.rAnkle)()); }
      if (ps.has("strapsFeetFront")) strap(new THREE.Vector3(0, 2.1, 1.0), ankleAt(rig.joints.lAnkle), ankleAt(rig.joints.rAnkle));
      if (ps.has("strapsFeetSide")) strap(new THREE.Vector3(-1.35, 2.1, 0), ankleAt(rig.joints.lAnkle), ankleAt(rig.joints.rAnkle));
      if (ps.has("strapHandL")) { const an = new THREE.Vector3(0, 2.35, 1.1); box(0.07, 0.07, 0.07, an.x, an.y, an.z); box(0.02, 0.4, 0.02, an.x, an.y + 0.22, an.z); band(() => an.clone(), () => handPoint(workHand())()); }
      const hook = (x: number, y: number, z: number) => { box(0.06, 0.06, 0.06, x, y, z); return () => new THREE.Vector3(x, y, z); };
      if (ps.has("anchorHigh")) { const a = hook(0, 2.2, 0.45); box(0.9, 0.05, 0.05, 0, 2.24, 0.45); band(handPoint(rig.handL), a); band(handPoint(rig.handR), a); }
      if (ps.has("pullbarHigh")) {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.0, 16), jointMat); bar.rotation.z = Math.PI / 2; bar.position.set(0, 2.29, 0.1); bar.castShadow = true; propGroup.add(bar);
        box(0.06, 0.12, 0.06, 0.5, 2.29, 0.1); box(0.06, 0.12, 0.06, -0.5, 2.29, 0.1); box(0.05, 2.3, 0.05, 0.53, 1.15, 0.1); box(0.05, 2.3, 0.05, -0.53, 1.15, 0.1);
      }
      if (ps.has("anchorSide")) { const a = hook(0.9, 1.22, 0.1); box(0.05, 2.1, 0.05, 0.95, 1.05, 0.1); band(handPoint(rig.handL), a); band(handPoint(rig.handR), a); }
      if (ps.has("anchorHighL")) { const a = hook(0.7, 2.1, 0.35); box(0.05, 2.1, 0.05, 0.75, 1.05, 0.35); band(handPoint(rig.handL), a); band(handPoint(rig.handR), a); }
      if (ps.has("pullBand")) {
        const knees = () => rig.joints.lKnee.localToWorld(new THREE.Vector3(0, 0, 0.05)).add(rig.joints.rKnee.localToWorld(new THREE.Vector3(0, 0, 0.05))).multiplyScalar(0.5);
        band(() => new THREE.Vector3(-0.12, 2.29, 0.1), knees); band(() => new THREE.Vector3(0.12, 2.29, 0.1), knees);
      }
      if (ps.has("minibandAnkles")) band(() => rig.joints.lAnkle.localToWorld(new THREE.Vector3(0.03, 0.04, 0)), () => rig.joints.rAnkle.localToWorld(new THREE.Vector3(-0.03, 0.04, 0)));
      if (ps.has("minibandFeet")) band(() => rig.joints.lAnkle.localToWorld(new THREE.Vector3(0, -0.04, 0.1)), () => rig.joints.rAnkle.localToWorld(new THREE.Vector3(0, -0.04, 0.1)));
      if (ps.has("bandFootL")) { const f = () => (mirNow ? rig.joints.rAnkle : rig.joints.lAnkle).localToWorld(new THREE.Vector3(0, -0.06, 0.08)); band(handPoint(rig.handL), f); band(handPoint(rig.handR), f); }
      if (ps.has("dumbbellL")) {
        const d = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 20), jointMat); d.castShadow = true; propGroup.add(d);
        const q = new THREE.Quaternion(), tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
        followers.push(() => { const h = workHand(); d.position.copy(h.localToWorld(new THREE.Vector3(0, -0.06, 0))); h.getWorldQuaternion(q); d.quaternion.copy(q).multiply(tilt); });
      }
      const BALL_R = 0.32;
      const ballAt = (zOf: () => number) => {
        const b = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 36, 24), bandMat); b.castShadow = true; propGroup.add(b);
        followers.push(() => { b.position.set(0, BALL_R, zOf()); });
      };
      const wz = (j: THREE.Object3D) => j.localToWorld(new THREE.Vector3(0, 0, 0)).z;
      if (ps.has("ballArms")) ballAt(() => (wz(rig.joints.lElbow) + wz(rig.joints.rElbow)) / 2);
      if (ps.has("ballShins")) ballAt(() => (wz(rig.joints.lAnkle) + wz(rig.joints.lKnee)) / 2);
      if (ps.has("ballBack")) ballAt(() => rig.root.localToWorld(new THREE.Vector3(0, 0, 0)).z - 0.05);
      const bench = (w: number, h: number, d: number, x: number, z: number) => { box(w, 0.06, d, x, h - 0.03, z); box(Math.min(w, 0.12), h - 0.06, Math.min(d, 0.12), x, (h - 0.06) / 2, z); };
      if (ps.has("bench")) { bench(0.32, 0.45, 1.2, 0, -0.1); box(0.3, 0.39, 0.06, 0, 0.195, -0.62); box(0.3, 0.39, 0.06, 0, 0.195, 0.42); }
      if (ps.has("benchSide")) bench(0.4, 0.45, 0.5, -0.85, 0);
      if (ps.has("benchBack")) bench(1.2, 0.42, 0.35, 0, -0.55);
      if (ps.has("benchFront")) bench(1.2, 0.45, 0.35, 0, 0.72);
      if (ps.has("bike")) {
        box(0.1, 0.05, 0.28, 0, 0.9, -0.02); box(0.04, 0.55, 0.04, 0, 0.6, 0.05); box(0.5, 0.03, 0.03, 0, 1.12, 0.5); box(0.04, 0.8, 0.04, 0, 0.72, 0.62);
        const fw = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 36), jointMat); fw.rotation.z = Math.PI / 2; fw.position.set(0, 0.3, 0.5); fw.castShadow = true; propGroup.add(fw);
        box(0.5, 0.04, 1.1, 0, 0.02, 0.2);
      }
      if (ps.has("crosstrainer")) {
        box(0.5, 0.06, 1.2, 0, 0.03, 0); box(0.08, 1.25, 0.08, 0, 0.62, 0.6); box(0.3, 0.2, 0.08, 0, 1.25, 0.6);
        band(handPoint(rig.handL), () => new THREE.Vector3(0.18, 0.2, 0.55)); band(handPoint(rig.handR), () => new THREE.Vector3(-0.18, 0.2, 0.55));
      }
    }
    const up = new THREE.Vector3(0, 1, 0);
    function updateBands() {
      for (const fn of followers) fn();
      for (const b of bands) {
        const a = b.a(), c = b.b(); const d = c.clone().sub(a); const len = Math.max(0.01, d.length());
        b.mesh.position.copy(a).add(c).multiplyScalar(0.5); b.mesh.scale.set(1, len, 1); b.mesh.quaternion.setFromUnitVectors(up, d.normalize());
      }
    }

    // Clip-Zustand
    let clip: Clip | null = null;
    let keys: Pose[] = [];
    let arrKeys: number[][] = [];
    let tans: number[][] = [];
    const scratch: number[] = [];
    const scratch2: number[] = [];
    let durs: number[] = [];
    let total = 1;
    let peak: Pose | null = null;
    let base = "stand";
    let t = 0;
    let hotMeshes: THREE.Mesh[] = [];
    let hotMats: THREE.MeshPhysicalMaterial[] = [];
    function setClip(id: string, regs: Region[], sit: boolean) {
      const r = clipFor(id, sit);
      for (const m of hotMeshes) m.material = m.userData.orig as THREE.Material;
      for (const hm of hotMats) hm.dispose();
      hotMeshes = []; hotMats = [];
      if (!r) { clip = null; return; }
      clip = r.clip; base = r.clip.base;
      keys = fullKeys(r.clip, r.base, sit && (CLIPS[id] ?? CLIPS[CLIP_ALIAS[id]])?.base === "stand" && r.clip.base === "sit");
      const n = keys.length;
      durs = Array.isArray(r.clip.dur) ? r.clip.dur : new Array(n).fill(r.clip.dur);
      total = durs.reduce((a, b) => a + b, 0);
      peak = keys[Math.min(r.clip.peak ?? 1, n - 1)] ?? keys[0];
      arrKeys = keys.map(poseToArr); tans = tangents(arrKeys);
      t = 0; cycle = 0;
      buildProps(r.clip);
      const parts = new Set(regs.flatMap((g) => REGION_PARTS[g]));
      const clones = new Map<THREE.Material, THREE.MeshPhysicalMaterial>();
      for (const p of parts) for (const m of rig.parts[p] ?? []) {
        const orig = m.material as THREE.Material;
        let c = clones.get(orig);
        if (!c) {
          c = (orig as THREE.MeshPhysicalMaterial).clone();
          c.emissive = ACCENT.clone();
          clones.set(orig, c); hotMats.push(c);
        }
        m.userData.orig = orig; m.material = c; hotMeshes.push(m);
      }
      ghostRig.root.visible = n > 1;
      if (peak) applyPose(ghostRig, peak, !!r.clip.ground);
    }
    sceneRef.current = { setClip: (id, regs, sit) => { setClip(id, regs, sit); wakeRef.current(); } };

    // Kamera
    const camPos = new THREE.Vector3(2.3, 1.4, 2.6), camTarget = new THREE.Vector3(0, 0.9, 0);
    let camInit = false;
    function camGoal(v: View): [THREE.Vector3, THREE.Vector3] {
      const ty = base === "sit" ? 0.78 : base === "quad" || base === "longsit" ? 0.38 : base === "floor" ? 0.34 : 0.98;
      const tgt = new THREE.Vector3(0, ty, base === "quad" ? 0.1 : base === "floor" ? 0 : 0.08);
      switch (v) {
        case "front": return [new THREE.Vector3(0.15, ty + 0.2, 3.6), tgt];
        case "side": return [new THREE.Vector3(3.5, ty + 0.25, 0.35), tgt];
        case "high": return [new THREE.Vector3(2.0, ty + 1.35, 2.7), tgt];
        case "close": { const c = new THREE.Vector3(0, base === "sit" ? 0.85 : 1.2, 0.35); return [new THREE.Vector3(1.0, c.y + 0.3, 1.9), c]; }
        default: return [new THREE.Vector3(2.4, ty + 0.45, 2.75), tgt];
      }
    }

    // Fenster des Canvas (kann das schwebende Bild-im-Bild-Fenster sein)
    const win = (canvas.ownerDocument.defaultView ?? window) as Window & typeof globalThis;

    /* Freies Drehen/Zoomen: Ziehen dreht, Mausrad/Zwei-Finger zoomt, Doppelklick setzt zurück */
    const orbit = { on: false, yaw: 0, pitch: 0.2, dist: 3.4 };
    const ptrs = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    const startOrbit = () => {
      if (orbit.on) return;
      const d = camPos.clone().sub(camTarget);
      orbit.dist = d.length(); orbit.yaw = Math.atan2(d.x, d.z); orbit.pitch = Math.asin(THREE.MathUtils.clamp(d.y / orbit.dist, -1, 1)); orbit.on = true;
    };
    const onDown = (e: PointerEvent) => { if (e.button > 0) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); wrap.setPointerCapture?.(e.pointerId); wakeRef.current(); };
    const onMove = (e: PointerEvent) => {
      const p = ptrs.get(e.pointerId); if (!p) return;
      wakeRef.current();
      if (ptrs.size === 2) {
        p.x = e.clientX; p.y = e.clientY;
        const [a, b] = [...ptrs.values()]; const dd = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) { startOrbit(); orbit.dist = THREE.MathUtils.clamp(orbit.dist * (pinch / dd), 1.2, 3.8); }
        pinch = dd; return;
      }
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (Math.abs(dx) + Math.abs(dy) < 0.5) return;
      startOrbit();
      orbit.yaw -= dx * 0.008;
      if (e.pointerType === "mouse") orbit.pitch = THREE.MathUtils.clamp(orbit.pitch + dy * 0.006, -0.15, 1.3);
    };
    const onUp = (e: PointerEvent) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = 0; };
    const onWheel = (e: WheelEvent) => { e.preventDefault(); wakeRef.current(); startOrbit(); orbit.dist = THREE.MathUtils.clamp(orbit.dist * (1 + Math.sign(e.deltaY) * 0.1), 1.2, 3.8); };
    const onDbl = () => { orbit.on = false; wakeRef.current(); };
    wrap.addEventListener("pointerdown", onDown); wrap.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerup", onUp); wrap.addEventListener("pointercancel", onUp);
    wrap.addEventListener("wheel", onWheel, { passive: false }); wrap.addEventListener("dblclick", onDbl);

    const ro = new win.ResizeObserver(() => {
      const w = wrap.clientWidth, h = wrap.clientHeight;
      if (w && h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
      wakeRef.current();
    });
    ro.observe(wrap);

    const reduce = { get matches() { return prefersReduced(win); } };
    let raf = 0; let last = performance.now(); let cycle = 0; let idle = 0;
    // Nur zeichnen, solange die Figur sichtbar ist (außerhalb des Bildschirms pausiert die Schleife)
    let onScreen = true;
    const io = typeof win.IntersectionObserver === "function" ? new win.IntersectionObserver((es) => {
      const v = es.some((e) => e.isIntersecting);
      if (v && !onScreen) { onScreen = true; last = performance.now(); win.cancelAnimationFrame(raf); raf = win.requestAnimationFrame(loop); }
      else if (!v) onScreen = false;
    }) : null;
    io?.observe(wrap);
    const loop = (now: number) => {
      if (!onScreen) { raf = 0; return; }
      raf = win.requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const L = live.current;
      if (clip && keys.length) {
        const still = L.still || reduce.matches;
        let pose: Pose;
        /* Seite: vom Player vorgegeben (links = wie im Clip) oder – ohne Vorgabe – automatischer Wechsel bei gespiegelten Clips */
        const mirrored = L.side ? L.side === "r" : !!clip.mirror && cycle % 2 === 1;
        mirNow = still || keys.length === 1 ? L.side === "r" : mirrored;
        if (still || keys.length === 1) pose = L.side === "r" ? mirrorPose(peak ?? keys[0]) : peak ?? keys[0];
        else {
          if (L.playing && L.sync && L.sync.rep > 0) {
            // Im Takt des Zählers: Grundgeschwindigkeit aus Sekunden je Wiederholung, Abweichung sanft bzw. bei Sprüngen sofort ausgleichen
            t += dt * (total / L.sync.rep) * L.speed;
            const target = Math.min(0.999, Math.max(0, L.sync.frac)) * total;
            let d = target - (((t % total) + total) % total);
            if (d > total / 2) d -= total; else if (d < -total / 2) d += total;
            if (L.speed === 1) t += Math.abs(d) > total * 0.2 ? d : d * 0.08;
          } else if (L.playing) t += dt * L.speed;
          if (t >= total) { t -= total; cycle++; L.onCycle?.(cycle); }
          const sample = (time: number, out: number[]) => {
            let tt = ((time % total) + total) % total, i = 0;
            while (i < durs.length - 1 && tt > durs[i]) { tt -= durs[i]; i++; }
            const nxt = (i + 1) % arrKeys.length;
            return hermite(arrKeys[i], arrKeys[nxt], tans[i], tans[nxt], Math.min(1, tt / durs[i]), out);
          };
          const cur = sample(t, scratch);
          if (!reduce.matches) for (const [jn, lag] of LAG) {
            const lagged = sample(t - lag / Math.max(0.25, L.speed), scratch2);
            const o = JOINT_INDEX[jn];
            cur[o] = lagged[o]; cur[o + 1] = lagged[o + 1]; cur[o + 2] = lagged[o + 2];
          }
          pose = arrToPose(cur);
          if (mirrored) pose = mirrorPose(pose);
        }
        if (!still) {
          // Natürliche Mikrobewegungen: Atmung, leichtes Ausbalancieren, Kopf stabilisiert
          const br = Math.sin(now / 760);
          const sway = Math.sin(now / 1900), sway2 = Math.sin(now / 1370 + 1.3);
          const j = { ...pose.j };
          j.chest = [j.chest[0] - br * 0.6, j.chest[1], j.chest[2]];
          j.neck = [j.neck[0] + br * 0.4, j.neck[1], j.neck[2] - sway * 0.25];
          j.lShoulder = [j.lShoulder[0], j.lShoulder[1], j.lShoulder[2] + br * 0.5];
          j.rShoulder = [j.rShoulder[0], j.rShoulder[1], j.rShoulder[2] - br * 0.5];
          const standing = base === "stand";
          pose = {
            ...pose, j, chestScale: pose.chestScale * (1 + br * 0.012),
            root: standing ? { ...pose.root, rz: pose.root.rz + sway * 0.35, x: pose.root.x + sway2 * 0.004 } : pose.root,
          };
        }
        applyPose(rig, pose, !!clip.ground);
        const bl = (now % 4300) / 4300;
        const lid = bl > 0.965 ? Math.abs(Math.cos(((bl - 0.965) / 0.035) * Math.PI)) : 1;
        for (const e of rig.eyes) e.scale.y = 0.008 * Math.max(0.1, lid);
        if (peak) {
          ghostRig.root.visible = L.ghost && keys.length > 1;
          const gp = mirrored ? mirrorPose(peak) : peak;
          applyPose(ghostRig, gp, !!clip.ground);
        }
        const glow = still ? 0.22 : 0.16 + 0.12 * Math.sin(now / 420);
        for (const hm of hotMats) hm.emissiveIntensity = glow;
        updateBands();
      }
      if (!reduce.matches && env === "futur") {
        const pa = pgeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < PN; i++) { let y = pa.getY(i) + pspd[i] * dt; if (y > 2.6) y = 0; pa.setY(i, y); }
        pa.needsUpdate = true; particles.rotation.y += dt * 0.03;
      }
      { const rp = new THREE.Vector3(); rig.root.getWorldPosition(rp); shadowBlob.position.x = rp.x; shadowBlob.position.z = rp.z + 0.03; const lift = Math.max(0, rp.y - 0.5); shadowBlob.scale.setScalar(base === "quad" || base === "longsit" || base === "floor" ? 1.6 : 1 + lift * 0.2); }
      const [gp, gt] = camGoal(L.view ?? clip?.view ?? "three");
      if (orbit.on) {
        const cp = Math.cos(orbit.pitch);
        gp.copy(gt).add(new THREE.Vector3(Math.sin(orbit.yaw) * cp, Math.sin(orbit.pitch), Math.cos(orbit.yaw) * cp).multiplyScalar(orbit.dist));
      }
      if (!camInit) { camPos.copy(gp); camTarget.copy(gt); camInit = true; }
      const k = orbit.on ? 0.35 : 0.08;
      camPos.lerp(gp, k); camTarget.lerp(gt, 0.08);
      camera.position.copy(camPos); camera.lookAt(camTarget);
      renderer.render(scene, camera);
      /* Ruhende Figur (Standbild oder „Bewegung reduzieren“): nach dem Einschwingen der Kamera nicht weiter zeichnen –
         spart Akku und hält die Seite flüssig. Zeiger, neue Übung, Größe oder Umgebung wecken die Schleife wieder. */
      const resting = (L.still || reduce.matches) && env !== "futur" && camPos.distanceToSquared(gp) < 1e-6 && camTarget.distanceToSquared(gt) < 1e-6;
      if (resting) { if (++idle > 2) { win.cancelAnimationFrame(raf); raf = 0; } } else idle = 0;
    };
    raf = win.requestAnimationFrame(loop);
    wakeRef.current = () => { if (!raf && onScreen) { idle = 0; last = performance.now(); raf = win.requestAnimationFrame(loop); } };
    orbitRef.current = () => { orbit.on = false; };

    return () => {
      win.cancelAnimationFrame(raf); raf = -1; wakeRef.current = () => undefined; io?.disconnect();
      window.removeEventListener("kineo-env", onEnv);
      wrap.removeEventListener("pointerdown", onDown); wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerup", onUp); wrap.removeEventListener("pointercancel", onUp);
      wrap.removeEventListener("wheel", onWheel); wrap.removeEventListener("dblclick", onDbl); ro.disconnect(); sceneRef.current = null;
      for (const ch of [...propGroup.children]) (ch as THREE.Mesh).geometry?.dispose();
      for (const d of disposables) d.dispose();
      for (const hm of hotMats) hm.dispose();
      renderer.dispose();
    };
    };
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    let tid = 0;
    const raf = window.requestAnimationFrame(() => { tid = window.setTimeout(() => { if (cancelled) return;
      cleanup = build();
      // Aktuelle Übung und Ansicht nach dem Aufbau übernehmen
      const a = clipArgs.current;
      sceneRef.current?.setClip(a.exerciseId, a.regions, a.seated);
      orbitRef.current?.();
    }, 0); });
    return () => { cancelled = true; window.cancelAnimationFrame(raf); window.clearTimeout(tid); cleanup?.(); };
  }, [look]);

  useEffect(() => { sceneRef.current?.setClip(exerciseId, regions, seated); }, [exerciseId, seated, regions]);
  // Andere Übung oder gewählte Ansicht: freie Kamera zurücksetzen
  useEffect(() => { orbitRef.current?.(); }, [exerciseId, view]);
  // Ruhende Figur wecken, wenn sich Wiedergabe oder Darstellung ändert
  useEffect(() => { wakeRef.current(); }, [still, playing, speed, ghost, view, side]);

  return (
    <div ref={wrapRef} className={cn("cursor-grab touch-pan-y select-none active:cursor-grabbing", className)} role="img" aria-label={`${label} ${t("Ziehen dreht die Ansicht, Mausrad zoomt, Doppelklick setzt zurück.")}`}>
      <canvas ref={canvasRef} data-aether-canvas-purpose="non-drawing" className="block h-full w-full" />
    </div>
  );
}
