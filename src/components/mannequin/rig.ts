// Prozedurale 3D-Figur (three.js, anatomisch modellierte Körperabschnitte). Gelenk-Hierarchie und Posen-Anwendung.
import * as THREE from "three";

export const JOINTS = [
  "spine", "chest", "neck", "head", "lClav", "rClav", "lShoulder", "rShoulder", "lElbow", "rElbow",
  "lWrist", "rWrist", "lHip", "rHip", "lKnee", "rKnee", "lAnkle", "rAnkle",
] as const;
export type Joint = (typeof JOINTS)[number];
export type Vec3 = [number, number, number];
export interface Root { x: number; y: number; z: number; rx: number; ry: number; rz: number }
export interface Pose { root: Root; j: Record<Joint, Vec3>; chestScale: number; handScale: number }
export interface PoseKey { root?: Partial<Root>; j?: Partial<Record<Joint, Vec3>>; chestScale?: number; handScale?: number }

export type Part =
  | "pelvis" | "abdomen" | "chest" | "neck" | "head" | "shoulderL" | "shoulderR" | "upperArmL" | "upperArmR"
  | "forearmL" | "forearmR" | "handL" | "handR" | "thighL" | "thighR" | "shinL" | "shinR" | "footL" | "footR";

export interface Rig {
  root: THREE.Bone;
  joints: Record<Joint, THREE.Bone>;
  parts: Record<Part, THREE.Mesh[]>;
  footPoints: THREE.Object3D[];
  handL: THREE.Group; handR: THREE.Group;
  /** Bezugspunkt Brustkorb (Ursprung des Brust-Gelenks) */
  chestMesh: THREE.Object3D;
  skinned: THREE.SkinnedMesh[];
  eyes: THREE.Mesh[];
}

const deg = THREE.MathUtils.degToRad;

export const STAND_Y = 0.955;
export const SEAT_Y = 0.52;

export function neutralPose(): Pose {
  const j = {} as Record<Joint, Vec3>;
  for (const k of JOINTS) j[k] = [0, 0, 0];
  return { root: { x: 0, y: STAND_Y, z: 0, rx: 0, ry: 0, rz: 0 }, j, chestScale: 1, handScale: 1 };
}

export function mergePose(base: Pose, key: PoseKey): Pose {
  const j = { ...base.j };
  if (key.j) for (const k of Object.keys(key.j) as Joint[]) j[k] = key.j[k] as Vec3;
  return { root: { ...base.root, ...(key.root ?? {}) }, j, chestScale: key.chestScale ?? base.chestScale, handScale: key.handScale ?? base.handScale };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  const j = {} as Record<Joint, Vec3>;
  for (const k of JOINTS) j[k] = [lerp(a.j[k][0], b.j[k][0], t), lerp(a.j[k][1], b.j[k][1], t), lerp(a.j[k][2], b.j[k][2], t)];
  const r = {} as Root;
  for (const k of Object.keys(a.root) as (keyof Root)[]) r[k] = lerp(a.root[k], b.root[k], t);
  return { root: r, j, chestScale: lerp(a.chestScale, b.chestScale, t), handScale: lerp(a.handScale, b.handScale, t) };
}

/** Pose als Zahlenvektor (für Spline-Interpolation). */
export function poseToArr(p: Pose): number[] {
  const out = [p.root.x, p.root.y, p.root.z, p.root.rx, p.root.ry, p.root.rz, p.chestScale, p.handScale];
  for (const k of JOINTS) out.push(p.j[k][0], p.j[k][1], p.j[k][2]);
  return out;
}
export function arrToPose(a: ArrayLike<number>): Pose {
  const j = {} as Record<Joint, Vec3>;
  JOINTS.forEach((k, i) => { j[k] = [a[8 + i * 3], a[9 + i * 3], a[10 + i * 3]]; });
  return { root: { x: a[0], y: a[1], z: a[2], rx: a[3], ry: a[4], rz: a[5] }, j, chestScale: a[6], handScale: a[7] };
}
export const JOINT_INDEX = Object.fromEntries(JOINTS.map((k, i) => [k, 8 + i * 3])) as Record<Joint, number>;

const SWAP: Partial<Record<Joint, Joint>> = {
  lClav: "rClav", rClav: "lClav", lShoulder: "rShoulder", rShoulder: "lShoulder", lElbow: "rElbow", rElbow: "lElbow",
  lWrist: "rWrist", rWrist: "lWrist", lHip: "rHip", rHip: "lHip", lKnee: "rKnee", rKnee: "lKnee", lAnkle: "rAnkle", rAnkle: "lAnkle",
};
/** Spiegelt eine Pose an der Körpermitte (für beidseitige Übungen). */
export function mirrorPose(p: Pose): Pose {
  const j = {} as Record<Joint, Vec3>;
  for (const k of JOINTS) {
    const src = p.j[SWAP[k] ?? k];
    j[k] = [src[0], -src[1], -src[2]];
  }
  return { ...p, root: { ...p.root, x: -p.root.x, ry: -p.root.ry, rz: -p.root.rz }, j };
}

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, pos: Vec3 = [0, 0, 0], scale?: Vec3, rot?: Vec3) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos);
  if (scale) m.scale.set(...scale);
  if (rot) m.rotation.set(...rot);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
function group(parent: THREE.Object3D, pos: Vec3) {
  const g = new THREE.Bone();
  g.position.set(...pos);
  g.rotation.order = "YXZ";
  parent.add(g);
  return g;
}

/** Profilzeile: Höhe, Halbbreite (x), Halbtiefe (z), Versatz nach vorn (z). */
type Row = [number, number, number, number?];
/**
 * Organischer Körperabschnitt: Rotationskörper mit elliptischem Querschnitt, je Höhe eigener
 * Breite/Tiefe/Versatz. Zwischen den Profilzeilen wird weich interpoliert (keine Kanten).
 */
export function organic(rowsIn: Row[], seg = 30, sub = 5): THREE.BufferGeometry {
  const rows = [...rowsIn].sort((a, b) => a[0] - b[0]);
  const dense: Row[] = [];
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i], b = rows[i + 1];
    for (let k = 0; k < sub; k++) {
      const t = k / sub, s = t * t * (3 - 2 * t);
      // Radien weich (smoothstep), Enden halbkugelig abrunden
      const capA = a[1] === 0, capB = b[1] === 0;
      const shape = capA ? Math.sin((t * Math.PI) / 2) : capB ? Math.cos((t * Math.PI) / 2) : 1;
      const rx = capA || capB ? (capA ? b[1] : a[1]) * shape : a[1] + (b[1] - a[1]) * s;
      const rz = capA || capB ? (capA ? b[2] : a[2]) * shape : a[2] + (b[2] - a[2]) * s;
      dense.push([a[0] + (b[0] - a[0]) * t, rx, rz, (a[3] ?? 0) + ((b[3] ?? 0) - (a[3] ?? 0)) * s]);
    }
  }
  dense.push(rows[rows.length - 1]);
  const pts = dense.map((r) => new THREE.Vector2(r[1] > 0 ? 1 : 0.0001, r[0]));
  const g = new THREE.LatheGeometry(pts, seg);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const n = dense.length;
  for (let i = 0; i <= seg; i++) for (let j = 0; j < n; j++) {
    const idx = i * n + j, r = dense[j];
    pos.setX(idx, pos.getX(idx) * Math.max(r[1], 0.0001));
    pos.setZ(idx, pos.getZ(idx) * Math.max(r[2], 0.0001) + (r[3] ?? 0));
  }
  g.computeVertexNormals();
  // Naht schließen
  const nor = g.attributes.normal as THREE.BufferAttribute;
  const va = new THREE.Vector3(), vb = new THREE.Vector3();
  for (let j = 0; j < n; j++) {
    const a = j, b = seg * n + j;
    va.fromBufferAttribute(nor, a); vb.fromBufferAttribute(nor, b); va.add(vb).normalize();
    nor.setXYZ(a, va.x, va.y, va.z); nor.setXYZ(b, va.x, va.y, va.z);
  }
  return g;
}

const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/**
 * Wandelt starre Körperabschnitte in eine mitverformte Haut um: Jeder Scheitelpunkt wird nahe dem
 * oberen Gelenk mit dem Elternknochen und nahe dem unteren Gelenk mit dem Kindknochen gemischt.
 */
function skinRig(root: THREE.Bone, bones: THREE.Bone[], pick: (m: THREE.Mesh) => { bone: THREE.Bone; parent?: THREE.Bone; child?: THREE.Bone } | null, parts: Record<Part, THREE.Mesh[]>): THREE.SkinnedMesh[] {
  root.updateMatrixWorld(true);
  const uniq = [...new Set(bones)];
  const index = new Map(uniq.map((b, i) => [b, i]));
  const skeleton = new THREE.Skeleton(uniq);
  const rootInv = root.matrixWorld.clone().invert();
  const out: THREE.SkinnedMesh[] = [];
  const meshes: THREE.Mesh[] = [];
  root.traverse((o) => { if ((o as THREE.Mesh).isMesh && !(o as THREE.SkinnedMesh).isSkinnedMesh) meshes.push(o as THREE.Mesh); });
  const H = 0.045; // halbe Breite der Übergangszone am Gelenk (m)
  const bw = new THREE.Vector3(), pw = new THREE.Vector3(), cw = new THREE.Vector3(), v = new THREE.Vector3(), axis = new THREE.Vector3();
  for (const m of meshes) {
    const sel = pick(m);
    if (!sel) continue;
    const { bone, parent, child } = sel;
    const geo = m.geometry.clone();
    const toRoot = new THREE.Matrix4().multiplyMatrices(rootInv, m.matrixWorld);
    geo.applyMatrix4(toRoot);
    bone.getWorldPosition(bw).applyMatrix4(rootInv);
    if (child) child.getWorldPosition(cw).applyMatrix4(rootInv); else cw.copy(bw).add(new THREE.Vector3(0, -0.2, 0));
    if (parent) parent.getWorldPosition(pw).applyMatrix4(rootInv);
    axis.copy(cw).sub(bw); const L = Math.max(axis.length(), 1e-4); axis.divideScalar(L);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const si = new Uint16Array(pos.count * 4), sw = new Float32Array(pos.count * 4);
    const ib = index.get(bone) ?? 0, ip = parent ? index.get(parent) ?? ib : ib, ic = child ? index.get(child) ?? ib : ib;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).sub(bw);
      const d0 = v.dot(axis);
      const s1 = parent ? smooth((d0 + H) / (2 * H)) : 1;     // 0 = Elternknochen, 1 = eigener Knochen
      const s2 = child ? smooth((L - d0 + H) / (2 * H)) : 1;  // 0 = Kindknochen, 1 = eigener Knochen
      const wP = 1 - s1, wC = s1 * (1 - s2), wB = s1 * s2;
      si.set([ib, ip, ic, 0], i * 4); sw.set([wB, wP, wC, 0], i * 4);
    }
    geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4));
    geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
    const sm = new THREE.SkinnedMesh(geo, m.material);
    sm.castShadow = true; sm.receiveShadow = true; sm.frustumCulled = false;
    root.add(sm);
    sm.bind(skeleton, new THREE.Matrix4());
    m.parent?.remove(m); m.geometry.dispose();
    for (const k of Object.keys(parts) as Part[]) { const arr = parts[k]; const j = arr.indexOf(m); if (j >= 0) arr[j] = sm; }
    out.push(sm);
  }
  return out;
}

export interface RigMats { skin: THREE.Material; shirt: THREE.Material; pants: THREE.Material; shoe: THREE.Material; sole: THREE.Material; hair: THREE.Material; eye: THREE.Material }

/** Baut die Figur. Ein einzelnes Material färbt alles gleich (Zielpose-Schatten, Prüfskripte). */
export function buildRig(matIn: THREE.Material | RigMats): Rig {
  const M: RigMats = matIn instanceof THREE.Material
    ? { skin: matIn, shirt: matIn, pants: matIn, shoe: matIn, sole: matIn, hair: matIn, eye: matIn }
    : matIn;
  const sph = (r: number) => new THREE.SphereGeometry(r, 32, 22);
  const parts = {} as Record<Part, THREE.Mesh[]>;
  const add = (p: Part, m: THREE.Mesh) => { (parts[p] ??= []).push(m); return m; };

  const root = new THREE.Bone(); root.rotation.order = "YXZ";
  // Becken mit Gesäß
  root.add(add("pelvis", mesh(organic([[0.1, 0.122, 0.088, 0.004], [0.03, 0.142, 0.097], [-0.04, 0.15, 0.1, -0.006], [-0.1, 0.13, 0.088, -0.004], [-0.14, 0, 0, 0]]), M.pants)));
  for (const sd of [1, -1]) root.add(add("pelvis", mesh(sph(1), M.pants, [0.062 * sd, -0.045, -0.045], [0.078, 0.085, 0.07])));
  const spine = group(root, [0, 0.07, 0]);
  spine.add(add("abdomen", mesh(organic([[-0.03, 0.128, 0.09], [0.06, 0.12, 0.086, 0.006], [0.14, 0.126, 0.09, 0.008], [0.22, 0.135, 0.094, 0.006]]), M.shirt)));
  const chest = group(spine, [0, 0.19, 0]);
  const chestMesh: THREE.Mesh = add("chest", mesh(organic([[-0.03, 0.135, 0.094, 0.006], [0.05, 0.148, 0.104, 0.012], [0.13, 0.163, 0.11, 0.016], [0.2, 0.172, 0.1, 0.004], [0.245, 0.158, 0.084, -0.006], [0.278, 0.085, 0.06, -0.012], [0.3, 0, 0, -0.012]]), M.shirt));
  chest.add(chestMesh);
  // Trapezmuskel / Schulterlinie
  chest.add(add("chest", mesh(organic([[-0.06, 0, 0], [-0.03, 0.05, 0.045], [0.03, 0.05, 0.045], [0.06, 0, 0]], 20, 3), M.shirt, [0, 0.255, -0.012], undefined, [0, 0, Math.PI / 2])));
  const neck = group(chest, [0, 0.28, 0]);
  neck.add(add("neck", mesh(organic([[-0.04, 0.052, 0.05], [0.02, 0.045, 0.045, 0.004], [0.085, 0.043, 0.044, 0.008], [0.11, 0, 0, 0.008]], 24, 4), M.skin)));
  const head = group(neck, [0, 0.075, 0]);
  const eyes: THREE.Mesh[] = [];
  const H = (g: THREE.BufferGeometry, mat: THREE.Material, p: Vec3, sc?: Vec3, r?: Vec3) => { const m = add("head", mesh(g, mat, p, sc, r)); head.add(m); return m; };
  H(sph(1), M.skin, [0, 0.108, 0.0], [0.09, 0.112, 0.104]); // Schädel
  H(sph(1), M.skin, [0, 0.058, 0.03], [0.068, 0.062, 0.074]); // Kiefer/Kinn
  H(sph(1), M.skin, [0, 0.096, 0.1], [0.012, 0.022, 0.016]); // Nase
  for (const sd of [1, -1]) {
    H(sph(1), M.skin, [0.088 * sd, 0.1, -0.004], [0.012, 0.026, 0.018]); // Ohr
    eyes.push(H(sph(1), M.eye, [0.031 * sd, 0.122, 0.088], [0.012, 0.008, 0.008])); // Auge
    H(sph(1), M.hair, [0.031 * sd, 0.141, 0.093], [0.02, 0.004, 0.006]); // Braue
  }
  H(new THREE.SphereGeometry(1, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.56), M.hair, [0, 0.112, -0.008], [0.096, 0.118, 0.11], [-0.32, 0, 0]); // Haar

  const arm = (side: 1 | -1) => {
    const s = side > 0;
    const clav = group(chest, [0.035 * side, 0.235, -0.005]);
    const shoulder = group(clav, [0.155 * side, 0, 0]);
    shoulder.add(add(s ? "shoulderL" : "shoulderR", mesh(sph(1), M.shirt, [0.006 * side, 0.004, 0], [0.062, 0.058, 0.06])));
    // Oberarm: Deltoideus, Bizeps/Trizeps, Verjüngung zum Ellbogen; kurzer Ärmel bis Mitte
    shoulder.add(add(s ? "upperArmL" : "upperArmR", mesh(organic([[0.02, 0.054, 0.054], [-0.06, 0.05, 0.052], [-0.13, 0.047, 0.049, 0.002]]), M.shirt)));
    shoulder.add(add(s ? "upperArmL" : "upperArmR", mesh(organic([[-0.12, 0.045, 0.047, 0.002], [-0.18, 0.043, 0.046, 0.004], [-0.25, 0.036, 0.038], [-0.31, 0, 0]]), M.skin)));
    const elbow = group(shoulder, [0, -0.29, 0]);
    elbow.add(mesh(sph(0.036), M.skin));
    elbow.add(add(s ? "forearmL" : "forearmR", mesh(organic([[0.02, 0.036, 0.034], [-0.06, 0.042, 0.037, 0.003], [-0.16, 0.032, 0.027], [-0.24, 0.025, 0.019], [-0.265, 0, 0]]), M.skin)));
    const wrist = group(elbow, [0, -0.255, 0]);
    const hand = new THREE.Group(); wrist.add(hand);
    const hp = s ? "handL" : "handR";
    hand.add(add(hp, mesh(organic([[0.005, 0.017, 0.03], [-0.03, 0.019, 0.042], [-0.075, 0.016, 0.041], [-0.085, 0, 0]], 22, 3), M.skin)));
    hand.add(add(hp, mesh(organic([[0, 0.014, 0.038], [-0.05, 0.012, 0.034], [-0.062, 0, 0]], 22, 3), M.skin, [0.002 * side, -0.075, 0.002], undefined, [0, 0, -0.08 * side])));
    hand.add(add(hp, mesh(organic([[0, 0.011, 0.011], [-0.045, 0.009, 0.009], [-0.055, 0, 0]], 14, 3), M.skin, [0.012 * side, -0.02, 0.03], undefined, [-0.35, 0, -0.45 * side])));
    return { clav, shoulder, elbow, wrist, hand };
  };
  const leg = (side: 1 | -1) => {
    const s = side > 0;
    const hip = group(root, [0.092 * side, -0.035, 0]);
    hip.add(add(s ? "thighL" : "thighR", mesh(organic([[0.03, 0.074, 0.08], [-0.05, 0.08, 0.084, 0.004], [-0.2, 0.069, 0.074, 0.008], [-0.34, 0.056, 0.06, 0.006], [-0.43, 0.05, 0.054, 0.006], [-0.47, 0, 0, 0.006]]), M.pants)));
    const knee = group(hip, [0, -0.43, 0]);
    knee.add(mesh(sph(1), M.pants, [0, 0, 0.012], [0.05, 0.052, 0.05]));
    knee.add(add(s ? "shinL" : "shinR", mesh(organic([[0.02, 0.048, 0.05], [-0.07, 0.052, 0.058, -0.012], [-0.14, 0.05, 0.054, -0.012], [-0.28, 0.036, 0.037, -0.002], [-0.39, 0.029, 0.031], [-0.43, 0, 0]]), M.pants)));
    const ankle = group(knee, [0, -0.42, 0]);
    const fp = s ? "footL" : "footR";
    ankle.add(add(fp, mesh(sph(1), M.shoe, [0, -0.035, 0.05], [0.046, 0.04, 0.125])));
    ankle.add(add(fp, mesh(sph(1), M.shoe, [0, -0.01, -0.01], [0.042, 0.05, 0.06])));
    ankle.add(add(fp, mesh(new THREE.CylinderGeometry(1, 1, 1, 28), M.sole, [0, -0.06, 0.055], [0.047, 0.018, 0.128])));
    const heel = new THREE.Object3D(); heel.position.set(0, -0.068, -0.055); ankle.add(heel);
    const toe = new THREE.Object3D(); toe.position.set(0, -0.068, 0.165); ankle.add(toe);
    return { hip, knee, ankle, heel, toe };
  };
  const L = arm(1), R = arm(-1), LL = leg(1), RL = leg(-1);
  const joints: Record<Joint, THREE.Bone> = {
    spine, chest, neck, head, lClav: L.clav, rClav: R.clav, lShoulder: L.shoulder, rShoulder: R.shoulder,
    lElbow: L.elbow, rElbow: R.elbow, lWrist: L.wrist, rWrist: R.wrist, lHip: LL.hip, rHip: RL.hip,
    lKnee: LL.knee, rKnee: RL.knee, lAnkle: LL.ankle, rAnkle: RL.ankle,
  };
  // Durchgehende Haut: Körperabschnitte werden an den Gelenken weich mitverformt (Skinning)
  const chestRef = new THREE.Object3D(); chest.add(chestRef);
  const P: Partial<Record<string, THREE.Bone>> = {};
  const parentOf = (b: THREE.Bone) => (b.parent instanceof THREE.Bone ? b.parent : undefined);
  const chain: [THREE.Bone, THREE.Bone | undefined][] = [
    [root, spine], [spine, chest], [chest, neck], [neck, head],
    [L.clav, L.shoulder], [R.clav, R.shoulder], [L.shoulder, L.elbow], [R.shoulder, R.elbow], [L.elbow, L.wrist], [R.elbow, R.wrist],
    [LL.hip, LL.knee], [RL.hip, RL.knee], [LL.knee, LL.ankle], [RL.knee, RL.ankle],
  ];
  void P;
  const childOf = new Map<THREE.Bone, THREE.Bone | undefined>(chain);
  const skinned = skinRig(root, [...Object.values(joints), root], (m) => {
    // Kopfteile, Hände und Schuhe bleiben starr; alles andere wird mitverformt
    const b = m.parent;
    if (!(b instanceof THREE.Bone)) return null;
    if (b === head) return null;
    if (b === LL.ankle || b === RL.ankle || b === L.wrist || b === R.wrist) return null;
    return { bone: b, parent: parentOf(b), child: childOf.get(b) };
  }, parts);
  return { root, joints, parts, footPoints: [LL.heel, LL.toe, RL.heel, RL.toe], handL: L.hand, handR: R.hand, chestMesh: chestRef, eyes, skinned };
}

const tmp = new THREE.Vector3();
/** Wendet eine Pose an. `ground`: Dummy so anheben/absenken, dass der tiefste Fußpunkt den Boden berührt. */
export function applyPose(rig: Rig, p: Pose, ground: boolean) {
  for (const k of JOINTS) { const v = p.j[k]; rig.joints[k].rotation.set(deg(v[0]), deg(v[1]), deg(v[2])); }
  rig.root.position.set(p.root.x, p.root.y, p.root.z);
  rig.root.rotation.set(deg(p.root.rx), deg(p.root.ry), deg(p.root.rz));
  const cs = p.chestScale, csy = 1 + (cs - 1) * 0.6;
  rig.joints.chest.scale.set(cs, csy, cs);
  for (const k of ["neck", "lClav", "rClav"] as const) rig.joints[k].scale.set(1 / cs, 1 / csy, 1 / cs);
  rig.handL.scale.setScalar(p.handScale); rig.handR.scale.setScalar(p.handScale);
  if (ground) {
    rig.root.updateMatrixWorld(true);
    let min = Infinity;
    for (const f of rig.footPoints) { f.getWorldPosition(tmp); min = Math.min(min, tmp.y); }
    rig.root.position.y -= min;
  }
  rig.root.updateMatrixWorld(true);
}
