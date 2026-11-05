// Posen-Daten ohne three.js (Gelenke, Grundpose, Mischen/Spiegeln) – auch außerhalb der 3D-Ansicht nutzbar.
export const JOINTS = [
  "spine", "chest", "neck", "head", "lClav", "rClav", "lShoulder", "rShoulder", "lElbow", "rElbow",
  "lWrist", "rWrist", "lHip", "rHip", "lKnee", "rKnee", "lAnkle", "rAnkle",
] as const;
export type Joint = (typeof JOINTS)[number];
export type Vec3 = [number, number, number];
export interface Root { x: number; y: number; z: number; rx: number; ry: number; rz: number }
export interface Pose { root: Root; j: Record<Joint, Vec3>; chestScale: number; handScale: number }
export interface PoseKey { root?: Partial<Root>; j?: Partial<Record<Joint, Vec3>>; chestScale?: number; handScale?: number }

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
