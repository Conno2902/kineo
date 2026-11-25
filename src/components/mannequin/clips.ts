// Bewegungs-Clips je Übung: Schlüsselposen (Grad), Dauer je Abschnitt, Kamera, Requisiten.
// Gelenkwinkel sind fachliche Entwürfe (vgl. Storyboards Rive-Test) und vor Veröffentlichung physiotherapeutisch zu prüfen.
import { SEAT_Y, STAND_Y, mergePose, neutralPose, type Pose, type PoseKey } from "./pose";
import { FLOOR_CLIPS } from "./clips-floor";
import { OFFICE_CLIPS } from "./clips-office";
import { STUDIO_CLIPS } from "./clips-studio";

export type View = "front" | "side" | "three" | "high" | "close";
export type Prop = "chair" | "chairBehind" | "chairFront" | "desk" | "deskLow" | "deskSide" | "doorSide" | "wall" | "wallBack" | "door" | "band" | "anchorBand" | "footBand" | "backBand" | "step" | "kettlebell" | "kettlebellL" | "pullbar" | "miniband" | "dumbbells" | "mat" | "roller"
  | "rollerThigh" | "rollerCalf" | "rollerBack" | "rollerUnder" | "strapsHands" | "strapsBack" | "strapsFeet"
  // Welle 13 (Studio): weitere Schlingen-Anker, Band-Varianten, Einzelhantel, Pezziball, Bänke, Geräte
  | "strapsFootR" | "strapsFeetFront" | "strapsFeetSide" | "strapHandL" | "anchorHigh" | "anchorHighL" | "pullBand" | "minibandAnkles" | "minibandFeet" | "bandFootL"
  | "dumbbellL" | "ballArms" | "ballShins" | "ballBack" | "bench" | "benchSide" | "benchBack" | "benchFront" | "bike" | "crosstrainer" | "anchorSide" | "pullbarHigh";
export type Base = "stand" | "sit" | "quad" | "longsit" | "floor";
export interface Clip {
  base: Base; keys: PoseKey[]; dur: number | number[]; view: View; props?: Prop[];
  mirror?: boolean; peak?: number; ground?: boolean;
}

const STAND: PoseKey = { j: { lShoulder: [0, 0, 7], rShoulder: [0, 0, -7], lElbow: [-10, 0, 0], rElbow: [-10, 0, 0] } };
const SIT: PoseKey = {
  root: { y: SEAT_Y },
  j: { lHip: [-90, 0, 5], rHip: [-90, 0, -5], lKnee: [92, 0, 0], rKnee: [92, 0, 0], lShoulder: [-28, 0, 8], rShoulder: [-28, 0, -8], lElbow: [-42, 0, 0], rElbow: [-42, 0, 0] },
};
const QUAD: PoseKey = {
  root: { y: 0.48, rx: 74, z: 0 },
  j: { lHip: [-74, 0, 4], rHip: [-74, 0, -4], lKnee: [90, 0, 0], rKnee: [90, 0, 0], lAnkle: [62, 0, 0], rAnkle: [62, 0, 0], lShoulder: [-74, 0, 6], rShoulder: [-74, 0, -6], neck: [-20, 0, 0], head: [-25, 0, 0] },
};
const LONGSIT: PoseKey = {
  root: { y: 0.13, rx: -20 },
  j: { lHip: [-70, 0, 4], rHip: [-70, 0, -4], lAnkle: [20, 0, 0], rAnkle: [20, 0, 0], spine: [10, 0, 0], lShoulder: [35, 0, 15], rShoulder: [35, 0, -15] },
};
/** Am Boden (Rückenlage als Grundstellung) – die Schlüsselposen setzen Lage und Höhe selbst. */
const FLOOR: PoseKey = { root: { y: 0.11, rx: -90 }, j: { lShoulder: [0, 0, 8], rShoulder: [0, 0, -8], lElbow: [-8, 0, 0], rElbow: [-8, 0, 0] } };
export function basePose(b: Base): Pose {
  return mergePose(neutralPose(), b === "sit" ? SIT : b === "quad" ? QUAD : b === "longsit" ? LONGSIT : b === "floor" ? FLOOR : STAND);
}

// Hilfen für symmetrische Werte
const arms = (sh: [number, number, number], el: [number, number, number]) => ({ lShoulder: sh, rShoulder: [sh[0], -sh[1], -sh[2]] as [number, number, number], lElbow: el, rElbow: [el[0], -el[1], -el[2]] as [number, number, number] });
const hips = (h: [number, number, number], k: number) => ({ lHip: h, rHip: [h[0], -h[1], -h[2]] as [number, number, number], lKnee: [k, 0, 0] as [number, number, number], rKnee: [k, 0, 0] as [number, number, number] });

const handsOnHips = arms([12, 0, 38], [0, 0, -100]);
const crossed = arms([-60, 0, -25], [-95, 0, 0]);
const forward = arms([-90, 0, 0], [0, 0, 0]);

export const CLIPS: Record<string, Clip> = {
  // Gehen auf der Stelle
  "EX-001": { base: "stand", view: "three", dur: 0.55, ground: true, keys: [
    { j: { lHip: [-28, 0, 0], lKnee: [35, 0, 0], rHip: [12, 0, 0], rKnee: [8, 0, 0], ...arms([22, 0, 7], [-25, 0, 0]), rShoulder: [-22, 0, -7] } },
    { j: { rHip: [-28, 0, 0], rKnee: [35, 0, 0], lHip: [12, 0, 0], lKnee: [8, 0, 0], ...arms([-22, 0, 7], [-25, 0, 0]), rShoulder: [22, 0, -7] } },
  ] },
  "EX-002": { base: "stand", view: "three", dur: 0.6, ground: true, keys: [
    { j: { lHip: [-62, 0, 0], lKnee: [80, 0, 0], lAnkle: [15, 0, 0], ...arms([28, 0, 7], [-35, 0, 0]), rShoulder: [-28, 0, -7] } },
    { j: { rHip: [-62, 0, 0], rKnee: [80, 0, 0], rAnkle: [15, 0, 0], ...arms([-28, 0, 7], [-35, 0, 0]), rShoulder: [28, 0, -7] } },
  ] },
  "EX-003": { base: "stand", view: "side", dur: [1.0, 0.6, 1.2, 0.4], ground: true, props: ["desk"], keys: [
    { j: { ...arms([-38, 0, 6], [-25, 0, 0]) } },
    { j: { ...arms([-38, 0, 6], [-25, 0, 0]), lAnkle: [38, 0, 0], rAnkle: [38, 0, 0] } },
    { j: { ...arms([-38, 0, 6], [-25, 0, 0]), lAnkle: [38, 0, 0], rAnkle: [38, 0, 0] } },
    { j: { ...arms([-38, 0, 6], [-25, 0, 0]) } },
  ] },
  "EX-004": { base: "stand", view: "side", dur: [1.5, 0.3, 1.5, 0.3], ground: true, keys: [
    { j: { ...arms([-15, 0, 6], [-20, 0, 0]) } },
    { root: { z: -0.24 }, j: { ...hips([-55, 0, 6], 62), lAnkle: [-8, 0, 0], rAnkle: [-8, 0, 0], spine: [18, 0, 0], chest: [8, 0, 0], ...arms([-80, 0, 6], [-5, 0, 0]) } },
    { root: { z: -0.24 }, j: { ...hips([-55, 0, 6], 62), lAnkle: [-8, 0, 0], rAnkle: [-8, 0, 0], spine: [18, 0, 0], chest: [8, 0, 0], ...arms([-80, 0, 6], [-5, 0, 0]) } },
    { j: { ...arms([-15, 0, 6], [-20, 0, 0]) } },
  ], peak: 1 },
  "EX-005": { base: "stand", view: "three", dur: [0.9, 0.6, 0.9, 0.3], ground: true, mirror: true, props: ["desk"], keys: [
    { j: { rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
    { j: { lHip: [-88, 0, 0], lKnee: [92, 0, 0], lAnkle: [10, 0, 0], rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
    { j: { lHip: [-88, 0, 0], lKnee: [92, 0, 0], lAnkle: [10, 0, 0], rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
    { j: { rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
  ] },
  "EX-006": { base: "stand", view: "three", dur: [1.2, 1.5, 1.2], ground: true, keys: [
    {}, { root: { rx: -5 }, j: { lHip: [5, 0, -2], rHip: [5, 0, 2] } }, {},
  ] },
  "EX-007": { base: "sit", view: "side", dur: [1.0, 1.4, 1.4, 1.0], props: ["chair"], keys: [
    { j: { ...crossed } },
    { root: { rx: 32, z: 0.04 }, j: { ...crossed, lHip: [-122, 0, 5], rHip: [-122, 0, -5], lKnee: [100, 0, 0], rKnee: [100, 0, 0], lAnkle: [-10, 0, 0], rAnkle: [-10, 0, 0] } },
    { root: { y: 0.955, z: 0.36 }, j: { ...crossed, lHip: [0, 0, 3], rHip: [0, 0, -3], lKnee: [0, 0, 0], rKnee: [0, 0, 0] } },
    { root: { rx: 32, z: 0.04 }, j: { ...crossed, lHip: [-122, 0, 5], rHip: [-122, 0, -5], lKnee: [100, 0, 0], rKnee: [100, 0, 0], lAnkle: [-10, 0, 0], rAnkle: [-10, 0, 0] } },
  ], peak: 2 },
  "EX-008": { base: "stand", view: "front", dur: 0.55, ground: true, keys: [
    { root: { x: 0.14 }, j: { ...arms([0, 0, 18], [-30, 0, 0]) } },
    { root: { x: 0 }, j: { ...hips([0, 0, 14], 6), ...arms([0, 0, 28], [-30, 0, 0]) } },
    { root: { x: -0.14 }, j: { ...arms([0, 0, 18], [-30, 0, 0]) } },
    { root: { x: 0 }, j: { ...hips([0, 0, 14], 6), ...arms([0, 0, 28], [-30, 0, 0]) } },
  ] },
  "EX-009": { base: "stand", view: "three", dur: 0.6, keys: [
    { j: {} }, { j: { lClav: [0, -14, 4], rClav: [0, 14, -4] } }, { j: { lClav: [0, 0, 16], rClav: [0, 0, -16] } }, { j: { lClav: [0, 16, 4], rClav: [0, -16, -4], chest: [-4, 0, 0] } },
  ], peak: 2 },
  "EX-010": { base: "stand", view: "front", dur: [1.6, 2.2, 1.6, 0.6], mirror: true, keys: [
    {}, { j: { neck: [0, 0, -12], head: [0, 0, -26], rClav: [0, 0, 4] } }, { j: { neck: [0, 0, -12], head: [0, 0, -26], rClav: [0, 0, 4] } }, {},
  ] },
  "EX-011": { base: "stand", view: "front", dur: 1.2, keys: [
    {}, { j: { neck: [0, 18, 0], head: [0, 45, 0] } }, {}, { j: { neck: [0, -18, 0], head: [0, -45, 0] } },
  ] },
  "EX-012": { base: "stand", view: "side", dur: [1.0, 1.0, 1.0, 0.5], keys: [
    {}, { j: { neck: [-14, 0, 0], head: [14, 0, 0] } }, { j: { neck: [-14, 0, 0], head: [14, 0, 0] } }, {},
  ] },
  "EX-013": { base: "stand", view: "three", dur: [1.0, 1.0, 1.0, 0.4], keys: [
    { j: { ...arms([-8, 0, 12], [-90, 0, 0]) } },
    { j: { ...arms([12, 0, 16], [-90, 0, 0]), lClav: [0, 16, -2], rClav: [0, -16, 2], chest: [-5, 0, 0] } },
    { j: { ...arms([12, 0, 16], [-90, 0, 0]), lClav: [0, 16, -2], rClav: [0, -16, 2], chest: [-5, 0, 0] } },
    { j: { ...arms([-8, 0, 12], [-90, 0, 0]) } },
  ] },
  "EX-014": { base: "stand", view: "front", dur: [1.0, 0.8, 0.6, 0.8], keys: [
    {}, { j: { lClav: [0, 0, 18], rClav: [0, 0, -18] } }, { j: { lClav: [0, 0, 18], rClav: [0, 0, -18] } }, { j: { lClav: [0, 0, -3], rClav: [0, 0, 3] } },
  ] },
  "EX-015": { base: "stand", view: "high", dur: [1.4, 2.2, 1.4], mirror: true, props: ["door"], ground: true, keys: [
    { j: { lShoulder: [0, 0, 88], lElbow: [0, 0, 92], lHip: [-12, 0, 0], lKnee: [8, 0, 0] } },
    { j: { lShoulder: [0, 22, 88], lElbow: [0, 0, 92], chest: [0, -24, 0], spine: [0, -10, 0], head: [0, -10, 0], lHip: [-12, 0, 0], lKnee: [8, 0, 0] } },
    { j: { lShoulder: [0, 0, 88], lElbow: [0, 0, 92], lHip: [-12, 0, 0], lKnee: [8, 0, 0] } },
  ], peak: 1 },
  "EX-016": { base: "stand", view: "high", dur: [1.2, 1.2], keys: [
    { j: { ...arms([20, -60, 140], [0, 0, 130]), head: [6, 0, 0] } },
    { j: { ...arms([-20, 0, 140], [0, 0, 130]), chest: [-8, 0, 0] } },
  ], peak: 1 },
  "EX-017": { base: "stand", view: "high", dur: [2.0, 1.6, 2.0, 0.5], mirror: true, ground: true, keys: [
    { j: { ...forward, lKnee: [10, 0, 0], rKnee: [10, 0, 0], lHip: [-8, 0, 0], rHip: [-8, 0, 0] } },
    { j: { ...forward, lShoulder: [-90, 95, 0], chest: [0, 38, 0], spine: [0, 12, 0], head: [0, 32, 0], lKnee: [10, 0, 0], rKnee: [10, 0, 0], lHip: [-8, 0, 0], rHip: [-8, 0, 0] } },
    { j: { ...forward, lShoulder: [-90, 95, 0], chest: [0, 38, 0], spine: [0, 12, 0], head: [0, 32, 0], lKnee: [10, 0, 0], rKnee: [10, 0, 0], lHip: [-8, 0, 0], rHip: [-8, 0, 0] } },
    { j: { ...forward, lKnee: [10, 0, 0], rKnee: [10, 0, 0], lHip: [-8, 0, 0], rHip: [-8, 0, 0] } },
  ], peak: 1 },
  "EX-018": { base: "sit", view: "high", dur: [1.6, 1.6, 1.6, 0.5], mirror: true, props: ["chair"], keys: [
    { j: { ...crossed } }, { j: { ...crossed, chest: [0, 34, 0], spine: [0, 14, 0], head: [0, 22, 0] } }, { j: { ...crossed, chest: [0, 34, 0], spine: [0, 14, 0], head: [0, 22, 0] } }, { j: { ...crossed } },
  ], peak: 1 },
  "EX-019": { base: "sit", view: "side", dur: [2.2, 2.2], props: ["chair"], keys: [
    { j: { spine: [22, 0, 0], chest: [20, 0, 0], neck: [18, 0, 0], head: [12, 0, 0] } },
    { j: { spine: [-8, 0, 0], chest: [-14, 0, 0], neck: [-6, 0, 0], head: [-10, 0, 0] } },
  ] },
  "EX-020": { base: "stand", view: "three", dur: [1.4, 1.2, 1.4, 0.4], keys: [
    {}, { j: { ...arms([-172, 0, 8], [0, 0, 0]), chest: [-6, 0, 0] } }, { j: { ...arms([-172, 0, 8], [0, 0, 0]), chest: [-6, 0, 0] } }, {},
  ], peak: 1 },
  "EX-021": { base: "stand", view: "front", dur: [1.4, 1.6, 1.4, 0.4], mirror: true, ground: true, keys: [
    { j: { ...hips([0, 0, 6], 0) } },
    { j: { ...hips([0, 0, 6], 0), lShoulder: [0, 0, 165], lElbow: [0, 0, 10], spine: [0, 0, 14], chest: [0, 0, 16], head: [0, 0, 6] } },
    { j: { ...hips([0, 0, 6], 0), lShoulder: [0, 0, 165], lElbow: [0, 0, 10], spine: [0, 0, 14], chest: [0, 0, 16], head: [0, 0, 6] } },
    { j: { ...hips([0, 0, 6], 0) } },
  ], peak: 1 },
  "EX-022": { base: "stand", view: "front", dur: [1.6, 1.6], props: ["wallBack"], keys: [
    { j: { ...arms([0, 0, 82], [0, 0, 88]) } },
    { j: { ...arms([0, 0, 150], [0, 0, 28]) } },
  ], peak: 1 },
  "EX-023": { base: "stand", view: "side", dur: [1.4, 1.4], props: ["wall"], ground: true, keys: [
    { root: { rx: 18, z: 0.36 }, j: { ...arms([-72, 0, 10], [0, 0, 0]), lAnkle: [-18, 0, 0], rAnkle: [-18, 0, 0] } },
    { root: { rx: 26, z: 0.42 }, j: { ...arms([-38, 0, 30], [-95, 0, 0]), lAnkle: [-26, 0, 0], rAnkle: [-26, 0, 0] } },
  ], peak: 1 },
  "EX-024": { base: "stand", view: "high", dur: [1.3, 1.3], props: ["band"], keys: [
    { j: { ...forward } }, { j: { ...arms([-90, 72, 0], [0, 0, 0]), chest: [-4, 0, 0] } },
  ], peak: 1 },
  "EX-025": { base: "stand", view: "side", dur: [1.3, 1.3], props: ["anchorBand"], ground: true, keys: [
    { j: { ...arms([-80, 0, 8], [0, 0, 0]), lKnee: [12, 0, 0], rKnee: [12, 0, 0], lHip: [-10, 0, 0], rHip: [-10, 0, 0] } },
    { j: { ...arms([18, 0, 12], [-100, 0, 0]), lKnee: [12, 0, 0], rKnee: [12, 0, 0], lHip: [-10, 0, 0], rHip: [-10, 0, 0], chest: [-4, 0, 0] } },
  ], peak: 1 },
  "EX-026": { base: "stand", view: "high", dur: [1.2, 1.2], props: ["band"], keys: [
    { j: { ...arms([0, 0, 4], [-90, 0, 0]) } }, { j: { ...arms([0, 58, 4], [-90, 0, 0]) } },
  ], peak: 1 },
  "EX-027": { base: "stand", view: "front", dur: [1.0, 0.6, 1.0, 0.4], props: ["dumbbells"], keys: [
    { j: { ...arms([0, 0, 6], [0, 0, 0]) } }, { j: { ...arms([0, 0, 6], [0, 0, 0]), lClav: [0, 0, 18], rClav: [0, 0, -18] } }, { j: { ...arms([0, 0, 6], [0, 0, 0]), lClav: [0, 0, 18], rClav: [0, 0, -18] } }, { j: { ...arms([0, 0, 6], [0, 0, 0]) } },
  ] },
  "EX-028": { base: "stand", view: "front", dur: [1.4, 1.6], props: ["dumbbells"], keys: [
    { j: { ...arms([-10, 0, 8], [-10, 0, 0]) } }, { j: { ...arms([-10, 0, 84], [-10, 0, 0]) } },
  ], peak: 1 },
  "EX-029": { base: "stand", view: "side", dur: [1.6, 2.4, 1.6], mirror: true, ground: true, props: ["desk"], keys: [
    { j: { lHip: [-25, 0, 2], lKnee: [22, 0, 0], rHip: [14, 0, -2], rKnee: [6, 0, 0], rAnkle: [-6, 0, 0], ...arms([-30, 0, 8], [-25, 0, 0]) } },
    { root: { rx: -6 }, j: { lHip: [-62, 0, 2], lKnee: [78, 0, 0], lAnkle: [-14, 0, 0], rHip: [34, 0, -2], rKnee: [32, 0, 0], rAnkle: [30, 0, 0], spine: [-4, 0, 0], ...arms([-30, 0, 8], [-25, 0, 0]) } },
    { j: { lHip: [-25, 0, 2], lKnee: [22, 0, 0], rHip: [14, 0, -2], rKnee: [6, 0, 0], rAnkle: [-6, 0, 0], ...arms([-30, 0, 8], [-25, 0, 0]) } },
  ], peak: 1 },
  "EX-030": { base: "sit", view: "side", dur: [1.6, 2.4, 1.6], mirror: true, props: ["chair"], keys: [
    {}, { root: { rx: -6 }, j: { rHip: [-5, 0, -5], rKnee: [100, 0, 0], rAnkle: [50, 0, 0], spine: [-4, 0, 0] } }, {},
  ], peak: 1 },
  "EX-031": { base: "stand", view: "side", dur: [1.6, 0.6, 1.6, 0.4], ground: true, keys: [
    { j: { ...handsOnHips } },
    { root: { rx: 42, z: -0.12 }, j: { ...handsOnHips, lHip: [-46, 0, 3], rHip: [-46, 0, -3], lKnee: [12, 0, 0], rKnee: [12, 0, 0], lAnkle: [-6, 0, 0], rAnkle: [-6, 0, 0], neck: [-12, 0, 0] } },
    { root: { rx: 42, z: -0.12 }, j: { ...handsOnHips, lHip: [-46, 0, 3], rHip: [-46, 0, -3], lKnee: [12, 0, 0], rKnee: [12, 0, 0], lAnkle: [-6, 0, 0], rAnkle: [-6, 0, 0], neck: [-12, 0, 0] } },
    { j: { ...handsOnHips } },
  ], peak: 1 },
  "EX-032": { base: "sit", view: "side", dur: [1.6, 2.4, 1.6], mirror: true, props: ["chair"], keys: [
    {}, { root: { rx: 26 }, j: { lHip: [-86, 0, 5], lKnee: [2, 0, 0], lAnkle: [-22, 0, 0], rHip: [-116, 0, -5], rKnee: [96, 0, 0], rAnkle: [-5, 0, 0], ...arms([-55, 0, 8], [-15, 0, 0]) } }, {},
  ], peak: 1 },
  "EX-033": { base: "stand", view: "side", dur: [1.4, 2.4, 1.4], mirror: true, ground: true, props: ["desk"], keys: [
    { j: { rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
    { j: { lHip: [8, 0, 0], lKnee: [138, 0, 0], lAnkle: [30, 0, 0], lShoulder: [25, 40, 10], lElbow: [0, 0, 0], rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
    { j: { rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
  ], peak: 1 },
  "EX-034": { base: "sit", view: "high", dur: [1.6, 2.4, 1.6], mirror: true, props: ["chair"], keys: [
    {}, { j: { spine: [12, 0, 0], lHip: [-140, -30, 5], lKnee: [100, 0, 0], lAnkle: [0, 0, -15], ...arms([-45, 0, 10], [-40, 0, 0]) } }, {},
  ], peak: 1 },
  "EX-035": { base: "stand", view: "three", dur: 0.9, ground: true, keys: [
    { root: { x: 0.05 }, j: { ...handsOnHips, ...hips([0, 0, 6], 6), spine: [0, 0, 4] } },
    { root: { z: 0.05, rx: -5 }, j: { ...handsOnHips, ...hips([5, 0, 6], 6), spine: [4, 0, 0] } },
    { root: { x: -0.05 }, j: { ...handsOnHips, ...hips([0, 0, 6], 6), spine: [0, 0, -4] } },
    { root: { z: -0.05, rx: 5 }, j: { ...handsOnHips, ...hips([-5, 0, 6], 6), spine: [-4, 0, 0] } },
  ] },
  "EX-036": { base: "sit", view: "three", dur: 0.6, mirror: true, props: ["chair"], keys: [
    { j: { lKnee: [55, 0, 0], lAnkle: [25, 0, 0] } }, { j: { lKnee: [55, 0, 0], lAnkle: [0, 0, 25] } }, { j: { lKnee: [55, 0, 0], lAnkle: [-25, 0, 0] } }, { j: { lKnee: [55, 0, 0], lAnkle: [0, 0, -25] } },
  ] },
  "EX-037": { base: "sit", view: "side", dur: [0.7, 0.7], props: ["chair"], keys: [
    { j: { lAnkle: [-22, 0, 0], rAnkle: [-22, 0, 0] } }, { j: { lAnkle: [28, 0, 0], rAnkle: [28, 0, 0], lKnee: [70, 0, 0], rKnee: [70, 0, 0] } },
  ] },
  "EX-038": { base: "stand", view: "close", dur: 0.55, keys: [
    { j: { ...arms([-55, 0, 12], [-60, 0, 0]), lWrist: [35, 0, 0], rWrist: [35, 0, 0] } },
    { j: { ...arms([-55, 0, 12], [-60, 0, 0]), lWrist: [0, 0, 35], rWrist: [0, 0, -35] } },
    { j: { ...arms([-55, 0, 12], [-60, 0, 0]), lWrist: [-35, 0, 0], rWrist: [-35, 0, 0] } },
    { j: { ...arms([-55, 0, 12], [-60, 0, 0]), lWrist: [0, 0, -35], rWrist: [0, 0, 35] } },
  ] },
  "EX-039": { base: "stand", view: "side", dur: [1.4, 2.2, 1.4], mirror: true, keys: [
    { j: { lShoulder: [-88, 0, 0], lElbow: [0, 0, 0], lWrist: [0, 0, 0], rShoulder: [-70, -28, -6], rElbow: [-55, 0, 0] } },
    { j: { lShoulder: [-88, 0, 0], lElbow: [0, 0, 0], lWrist: [-62, 0, 0], rShoulder: [-70, -28, -6], rElbow: [-55, 0, 0] } },
    { j: { lShoulder: [-88, 0, 0], lElbow: [0, 0, 0], lWrist: [0, 0, 0], rShoulder: [-70, -28, -6], rElbow: [-55, 0, 0] } },
  ], peak: 1 },
  "EX-040": { base: "stand", view: "close", dur: [0.6, 0.6], keys: [
    { j: { ...arms([-55, 0, 12], [-60, 0, 0]) }, handScale: 0.78 }, { j: { ...arms([-55, 0, 12], [-60, 0, 0]) }, handScale: 1.25 },
  ] },
  "EX-041": { base: "stand", view: "three", dur: [1.0, 2.0, 1.0, 0.4], mirror: true, ground: true, props: ["desk"], keys: [
    { j: { rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
    { root: { x: -0.03 }, j: { lHip: [-22, 0, 0], lKnee: [62, 0, 0], lAnkle: [10, 0, 0], rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
    { root: { x: -0.03 }, j: { lHip: [-22, 0, 0], lKnee: [62, 0, 0], lAnkle: [10, 0, 0], rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
    { j: { rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
  ], peak: 1 },
  "EX-042": { base: "stand", view: "front", dur: [4, 6], keys: [
    { chestScale: 1 }, { chestScale: 1.07, j: { lClav: [0, 0, 5], rClav: [0, 0, -5], ...arms([-6, 0, 18], [-14, 0, 0]), head: [-4, 0, 0] } },
  ], peak: 1 },
  "EX-043": { base: "quad", view: "side", dur: [2.0, 2.0], props: ["mat"], keys: [
    { j: { spine: [14, 0, 0], chest: [12, 0, 0], neck: [6, 0, 0], head: [8, 0, 0], lShoulder: [-58, 0, 6], rShoulder: [-58, 0, -6] } },
    { j: { spine: [-4, 0, 0], chest: [-6, 0, 0], neck: [-32, 0, 0], head: [-30, 0, 0], lShoulder: [-76, 0, 6], rShoulder: [-76, 0, -6] } },
  ] },
  "EX-044": { base: "longsit", view: "side", dur: [1.8, 1.8], props: ["mat", "roller"], keys: [
    { root: { z: 0.1 } }, { root: { z: -0.12 } },
  ] },
  // ── Paket 1 ──
  "EX-045": { base: "stand", view: "front", dur: [1.3, 0.5, 1.9, 0.4], props: ["footBand"], keys: [
    { j: { ...arms([-8, 0, 9], [-10, 0, 0]) } }, { j: { ...arms([-8, 0, 84], [-10, 0, 0]) } }, { j: { ...arms([-8, 0, 84], [-10, 0, 0]) } }, { j: { ...arms([-8, 0, 9], [-10, 0, 0]) } },
  ], peak: 1 },
  "EX-046": { base: "stand", view: "side", dur: [1.3, 0.5, 1.7, 0.4], props: ["footBand"], keys: [
    { j: { ...arms([-6, 0, 8], [-8, 0, 0]) } }, { j: { ...arms([-88, 0, 8], [-8, 0, 0]) } }, { j: { ...arms([-88, 0, 8], [-8, 0, 0]) } }, { j: { ...arms([-6, 0, 8], [-8, 0, 0]) } },
  ], peak: 1 },
  "EX-047": { base: "stand", view: "three", dur: [1.3, 0.8, 1.6], props: ["anchorBand"], ground: true, keys: [
    { j: { ...arms([-84, 0, 8], [0, 0, 0]), lKnee: [10, 0, 0], rKnee: [10, 0, 0], lHip: [-8, 0, 0], rHip: [-8, 0, 0] } },
    { j: { ...arms([20, 0, 78], [0, 0, 98]), chest: [-5, 0, 0], lKnee: [10, 0, 0], rKnee: [10, 0, 0], lHip: [-8, 0, 0], rHip: [-8, 0, 0] } },
    { j: { ...arms([20, 0, 78], [0, 0, 98]), chest: [-5, 0, 0], lKnee: [10, 0, 0], rKnee: [10, 0, 0], lHip: [-8, 0, 0], rHip: [-8, 0, 0] } },
  ], peak: 1 },
  "EX-048": { base: "stand", view: "three", dur: [1.3, 1.5], props: ["backBand"], keys: [
    { j: { ...arms([0, 0, 65], [-90, 0, 0]) } }, { j: { ...arms([-86, 0, 12], [-6, 0, 0]), chest: [3, 0, 0] } },
  ], peak: 1 },
  "EX-049": { base: "stand", view: "front", dur: [1.3, 1.6], props: ["footBand"], keys: [
    { j: { ...arms([0, 0, 82], [0, 0, 92]) } }, { j: { ...arms([0, 0, 166], [0, 0, 8]) } },
  ], peak: 1 },
  "EX-050": { base: "stand", view: "side", dur: [1.2, 1.6], props: ["footBand"], keys: [
    { j: { ...arms([-4, 0, 8], [-6, 0, 0]) } }, { j: { ...arms([-10, 0, 8], [-130, 0, 0]) } },
  ], peak: 1 },
  "EX-051": { base: "stand", view: "side", dur: [1.6, 3.0, 1.4, 0.6], props: ["wallBack"], ground: true, keys: [
    { root: { z: -0.04 }, j: { ...arms([-4, 0, 8], [-10, 0, 0]) } },
    { root: { z: -0.05 }, j: { ...hips([-82, 0, 6], 86), lAnkle: [4, 0, 0], rAnkle: [4, 0, 0], ...arms([-6, 0, 10], [-12, 0, 0]) } },
    { root: { z: -0.05 }, j: { ...hips([-82, 0, 6], 86), lAnkle: [4, 0, 0], rAnkle: [4, 0, 0], ...arms([-6, 0, 10], [-12, 0, 0]) } },
    { root: { z: -0.04 }, j: { ...arms([-4, 0, 8], [-10, 0, 0]) } },
  ], peak: 1 },
  "EX-052": { base: "stand", view: "side", dur: [0.9, 1.3, 0.6, 1.3, 0.6], mirror: true, ground: true, props: ["desk"], keys: [
    { j: { rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
    { j: { lHip: [24, 0, 2], lKnee: [10, 0, 0], lAnkle: [24, 0, 0], rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
    { j: { rHip: [-80, 0, -2], rKnee: [100, 0, 0], rAnkle: [-10, 0, 0], lHip: [0, 0, 2], lKnee: [90, 0, 0], lAnkle: [20, 0, 0], rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
    { j: { lHip: [24, 0, 2], lKnee: [10, 0, 0], lAnkle: [24, 0, 0], rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
    { j: { rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
  ], peak: 2 },
  "EX-053": { base: "stand", view: "side", dur: [1.2, 1.0, 1.2, 0.4], mirror: true, ground: true, props: ["desk"], keys: [
    { root: { rx: 14, z: 0.04 }, j: { ...arms([-62, 0, 10], [-20, 0, 0]), lHip: [-14, 0, 2], rHip: [-14, 0, -2] } },
    { root: { rx: 14, z: 0.04 }, j: { ...arms([-62, 0, 10], [-20, 0, 0]), lHip: [16, 0, 2], lKnee: [6, 0, 0], rHip: [-14, 0, -2], rKnee: [6, 0, 0] } },
    { root: { rx: 14, z: 0.04 }, j: { ...arms([-62, 0, 10], [-20, 0, 0]), lHip: [16, 0, 2], lKnee: [6, 0, 0], rHip: [-14, 0, -2], rKnee: [6, 0, 0] } },
    { root: { rx: 14, z: 0.04 }, j: { ...arms([-62, 0, 10], [-20, 0, 0]), lHip: [-14, 0, 2], rHip: [-14, 0, -2] } },
  ], peak: 1 },
  "EX-054": { base: "stand", view: "side", dur: [2.2, 2.2], props: ["wall"], ground: true, keys: [
    { root: { rx: 22, z: 0.52 }, j: { ...arms([-90, 0, 10], [-110, 0, 0]), lAnkle: [-20, 0, 0], rAnkle: [-20, 0, 0] } },
    { root: { rx: 22, z: 0.52 }, chestScale: 1.03, j: { ...arms([-90, 0, 10], [-110, 0, 0]), lAnkle: [-20, 0, 0], rAnkle: [-20, 0, 0] } },
  ] },
  "EX-055": { base: "stand", view: "side", dur: [1.5, 0.3, 1.5, 0.3], ground: true, props: ["dumbbells"], keys: [
    { j: { ...arms([0, 0, 8], [-4, 0, 0]) } },
    { root: { z: -0.24 }, j: { ...hips([-55, 0, 6], 62), lAnkle: [-8, 0, 0], rAnkle: [-8, 0, 0], spine: [18, 0, 0], chest: [8, 0, 0], ...arms([-18, 0, 10], [-4, 0, 0]) } },
    { root: { z: -0.24 }, j: { ...hips([-55, 0, 6], 62), lAnkle: [-8, 0, 0], rAnkle: [-8, 0, 0], spine: [18, 0, 0], chest: [8, 0, 0], ...arms([-18, 0, 10], [-4, 0, 0]) } },
    { j: { ...arms([0, 0, 8], [-4, 0, 0]) } },
  ], peak: 1 },
  "EX-056": { base: "stand", view: "three", dur: [0.9, 1.2, 1.4, 1.2, 0.4], mirror: true, ground: true, props: ["desk"], keys: [
    { j: { rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
    { root: { x: -0.03 }, j: { lHip: [-20, 0, 0], lKnee: [60, 0, 0], lAnkle: [10, 0, 0], rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
    { root: { x: -0.03 }, j: { lHip: [-20, 0, 0], lKnee: [60, 0, 0], lAnkle: [10, 0, 0], rAnkle: [36, 0, 0], rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
    { root: { x: -0.03 }, j: { lHip: [-20, 0, 0], lKnee: [60, 0, 0], lAnkle: [10, 0, 0], rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
    { j: { rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
  ], peak: 2 },
  "EX-057": { base: "sit", view: "front", dur: [1.0, 2.5, 1.0, 0.6], props: ["chair"], keys: [
    { j: { ...arms([-48, -30, 18], [-98, 0, 0]) } }, { j: { ...arms([-50, -38, 16], [-100, 0, 0]), chest: [-3, 0, 0] } }, { j: { ...arms([-50, -38, 16], [-100, 0, 0]), chest: [-3, 0, 0] } }, { j: { ...arms([-48, -30, 18], [-98, 0, 0]) } },
  ], peak: 1 },
  "EX-058": { base: "sit", view: "side", dur: [1.2, 1.6, 1.2, 0.4], mirror: true, props: ["chair"], keys: [
    {}, { j: { lKnee: [8, 0, 0], lAnkle: [-18, 0, 0] } }, { j: { lKnee: [8, 0, 0], lAnkle: [-18, 0, 0] } }, {},
  ], peak: 1 },
  "EX-059": { base: "sit", view: "side", dur: [2.0, 3.0, 1.5], props: ["chair"], keys: [
    {}, { chestScale: 0.97, j: { spine: [-5, 0, 0], chest: [-4, 0, 0], neck: [-4, 0, 0] } }, { chestScale: 0.98, j: { spine: [-5, 0, 0], chest: [-4, 0, 0], neck: [-4, 0, 0] } },
  ], peak: 1 },
  "EX-060": { base: "sit", view: "front", dur: [1.2, 2.0, 1.2, 0.4], props: ["chair"], keys: [
    {}, { j: { lClav: [0, 0, -7], rClav: [0, 0, 7], neck: [-6, 0, 0], head: [-4, 0, 0] } }, { j: { lClav: [0, 0, -7], rClav: [0, 0, 7], neck: [-6, 0, 0], head: [-4, 0, 0] } }, {},
  ], peak: 1 },
  "EX-061": { base: "sit", view: "three", dur: [1.5, 4.0, 1.5, 3.0], props: ["chair"], keys: [
    { j: { neck: [8, 0, 0], head: [10, 0, 0] } }, { j: { neck: [-2, 12, 0], head: [-6, 18, 0] } }, { j: { neck: [-2, 12, 0], head: [-6, 18, 0] } }, { j: { neck: [8, 0, 0], head: [10, 0, 0] } },
  ], peak: 1 },
  "EX-062": { base: "sit", view: "close", dur: [0.35, 0.35], props: ["chair"], keys: [
    { j: { ...arms([-50, 0, 12], [-62, 0, 0]) }, handScale: 1.05 }, { j: { ...arms([-50, 0, 12], [-62, 0, 0]), lWrist: [8, 0, 0], rWrist: [8, 0, 0] }, handScale: 0.86 },
  ] },
  "EX-063": { base: "sit", view: "three", dur: 0.7, props: ["chair"], keys: [
    { j: { lHip: [-104, 0, 5], lAnkle: [12, 0, 0] } }, { j: { rHip: [-104, 0, -5], rAnkle: [12, 0, 0] } },
  ] },
  "EX-064": { base: "sit", view: "front", dur: [4, 4, 4, 4], props: ["chair"], keys: [
    { chestScale: 1 },
    { chestScale: 1.07, j: { lClav: [0, 0, 5], rClav: [0, 0, -5], head: [-4, 0, 0] } },
    { chestScale: 1.07, j: { lClav: [0, 0, 5], rClav: [0, 0, -5], head: [-4, 0, 0] } },
    { chestScale: 1 },
  ], peak: 1 },
  // ── Paket 2 ──
  "EX-065": { base: "stand", view: "high", dur: [1.6, 1.4, 1.6, 0.5], mirror: true, ground: true, keys: [
    { j: { ...crossed, ...hips([-6, 0, 6], 8) } }, { j: { ...crossed, ...hips([-6, 0, 6], 8), chest: [0, 34, 0], spine: [0, 14, 0], head: [0, 20, 0] } }, { j: { ...crossed, ...hips([-6, 0, 6], 8), chest: [0, 34, 0], spine: [0, 14, 0], head: [0, 20, 0] } }, { j: { ...crossed, ...hips([-6, 0, 6], 8) } },
  ], peak: 1 },
  "EX-066": { base: "sit", view: "front", dur: [1.4, 2.0, 1.4, 0.4], mirror: true, props: ["chair"], keys: [
    {}, { j: { lShoulder: [0, 0, 165], lElbow: [0, 0, 10], spine: [0, 0, 12], chest: [0, 0, 14], head: [0, 0, 6] } }, { j: { lShoulder: [0, 0, 165], lElbow: [0, 0, 10], spine: [0, 0, 12], chest: [0, 0, 14], head: [0, 0, 6] } }, {},
  ], peak: 1 },
  "EX-067": { base: "stand", view: "side", dur: 0.75, mirror: true, ground: true, props: ["desk"], keys: [
    { j: { lHip: [-38, 0, 2], lKnee: [12, 0, 0], rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } }, { j: { lHip: [16, 0, 2], lKnee: [12, 0, 0], lAnkle: [12, 0, 0], rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
  ] },
  "EX-068": { base: "stand", view: "front", dur: 0.75, mirror: true, ground: true, props: ["desk"], keys: [
    { j: { lHip: [-10, 0, 26], lKnee: [6, 0, 0], ...arms([-40, 0, 10], [-30, 0, 0]) } }, { j: { lHip: [-14, 0, -14], lKnee: [6, 0, 0], ...arms([-40, 0, 10], [-30, 0, 0]) } },
  ] },
  "EX-069": { base: "stand", view: "side", dur: [1.6, 2.4, 1.2], mirror: true, ground: true, props: ["wall"], keys: [
    { root: { rx: 6, z: 0.38 }, j: { ...arms([-72, 0, 10], [-12, 0, 0]), rHip: [-32, 0, -2], rKnee: [36, 0, 0], rAnkle: [-12, 0, 0], lHip: [14, 0, 2], lKnee: [0, 0, 0], lAnkle: [-26, 0, 0] } },
    { root: { rx: 6, z: 0.38 }, j: { ...arms([-72, 0, 10], [-4, 0, 0]), rHip: [-36, 0, -2], rKnee: [44, 0, 0], rAnkle: [-16, 0, 0], lHip: [16, 0, 2], lKnee: [0, 0, 0], lAnkle: [-30, 0, 0] } },
    { root: { rx: 6, z: 0.38 }, j: { ...arms([-72, 0, 10], [-12, 0, 0]), rHip: [-32, 0, -2], rKnee: [36, 0, 0], rAnkle: [-12, 0, 0], lHip: [14, 0, 2], lKnee: [0, 0, 0], lAnkle: [-26, 0, 0] } },
  ], peak: 1 },
  "EX-070": { base: "stand", view: "front", dur: 0.35, keys: [
    { j: { ...arms([-16, 0, 84], [0, 0, 0]) } }, { j: { ...arms([0, 0, 96], [0, 0, 0]) } }, { j: { ...arms([16, 0, 84], [0, 0, 0]) } }, { j: { ...arms([0, 0, 72], [0, 0, 0]) } },
  ], peak: 1 },
  "EX-071": { base: "stand", view: "three", dur: [1.6, 2.4, 1.6, 0.6], mirror: true, keys: [
    {}, { j: { neck: [16, -8, -10], head: [22, -26, -10], rClav: [0, 0, 4] } }, { j: { neck: [16, -8, -10], head: [22, -26, -10], rClav: [0, 0, 4] } }, {},
  ] },
  "EX-072": { base: "stand", view: "side", dur: [1.4, 2.0, 1.4, 0.4], keys: [
    { j: { ...arms([10, 0, 8], [-10, 0, 0]) } }, { j: { ...arms([34, 0, -14], [-10, 0, 0]), lClav: [0, 14, -2], rClav: [0, -14, 2], chest: [-10, 0, 0], head: [-4, 0, 0] } }, { j: { ...arms([34, 0, -14], [-10, 0, 0]), lClav: [0, 14, -2], rClav: [0, -14, 2], chest: [-10, 0, 0], head: [-4, 0, 0] } }, { j: { ...arms([10, 0, 8], [-10, 0, 0]) } },
  ], peak: 1 },
  "EX-073": { base: "stand", view: "side", dur: [1.4, 1.2, 1.4, 0.4], ground: true, keys: [
    { j: { ...handsOnHips } }, { root: { z: 0.03 }, j: { ...handsOnHips, spine: [-12, 0, 0], chest: [-10, 0, 0], neck: [-4, 0, 0], ...hips([6, 0, 6], 4) } }, { root: { z: 0.03 }, j: { ...handsOnHips, spine: [-12, 0, 0], chest: [-10, 0, 0], neck: [-4, 0, 0], ...hips([6, 0, 6], 4) } }, { j: { ...handsOnHips } },
  ], peak: 1 },
  "EX-074": { base: "stand", view: "front", dur: [2.2, 2.2], ground: true, props: ["desk"], keys: [
    { root: { x: 0.01 }, j: { lHip: [-12, 0, -5], rHip: [8, 0, 5], lAnkle: [10, 0, 0], rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } }, { root: { x: -0.01, rz: 1 }, j: { lHip: [-12, 0, -5], rHip: [8, 0, 5], lAnkle: [10, 0, 0], rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
  ] },
  "EX-075": { base: "stand", view: "three", dur: [1.0, 1.6, 1.6, 1.0, 0.4], mirror: true, ground: true, props: ["desk"], keys: [
    { j: { rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
    { root: { x: -0.03 }, j: { lHip: [-20, 0, 0], lKnee: [60, 0, 0], lAnkle: [10, 0, 0], neck: [0, 16, 0], head: [0, 34, 0], rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
    { root: { x: -0.03 }, j: { lHip: [-20, 0, 0], lKnee: [60, 0, 0], lAnkle: [10, 0, 0], neck: [0, -16, 0], head: [0, -34, 0], rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
    { root: { x: -0.03 }, j: { lHip: [-20, 0, 0], lKnee: [60, 0, 0], lAnkle: [10, 0, 0], rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
    { j: { rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
  ], peak: 1 },
  "EX-076": { base: "stand", view: "front", dur: [1.2, 1.0, 1.4, 0.4], mirror: true, ground: true, props: ["desk"], keys: [
    { j: { ...arms([-40, 0, 10], [-30, 0, 0]) } }, { root: { x: -0.03 }, j: { lHip: [0, 0, 30], ...arms([-40, 0, 10], [-30, 0, 0]), spine: [0, 0, -3] } }, { root: { x: -0.03 }, j: { lHip: [0, 0, 30], ...arms([-40, 0, 10], [-30, 0, 0]), spine: [0, 0, -3] } }, { j: { ...arms([-40, 0, 10], [-30, 0, 0]) } },
  ], peak: 1 },
  "EX-077": { base: "stand", view: "three", dur: 0.8, ground: true, keys: [
    { j: { lHip: [-95, 0, -6], lKnee: [90, 0, 0], ...arms([-10, 0, 120], [0, 0, 120]), rShoulder: [-60, 0, -40], rElbow: [0, 0, -120], chest: [40, 35, 0], spine: [20, 18, 0] } },
    { j: { rHip: [-95, 0, 6], rKnee: [90, 0, 0], ...arms([-10, 0, 120], [0, 0, 120]), lShoulder: [-60, 0, 40], lElbow: [0, 0, 120], chest: [40, -35, 0], spine: [20, -18, 0] } },
  ] },
  "EX-078": { base: "stand", view: "side", dur: [1.4, 1.4], ground: true, props: ["desk"], keys: [
    { root: { z: 0.05 }, j: { lAnkle: [-6, 0, 0], rAnkle: [-6, 0, 0], rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } }, { root: { z: -0.04 }, j: { lAnkle: [5, 0, 0], rAnkle: [5, 0, 0], rShoulder: [-35, 0, -10], rElbow: [-30, 0, 0] } },
  ] },
  "EX-079": { base: "stand", view: "three", dur: 0.8, ground: true, keys: [
    { j: { lHip: [-20, 0, -3], lKnee: [24, 0, 0], rHip: [8, 0, 3], rKnee: [6, 0, 0], ...arms([12, 0, 22], [-15, 0, 0]) } },
    { j: { rHip: [-20, 0, 3], rKnee: [24, 0, 0], lHip: [8, 0, -3], lKnee: [6, 0, 0], ...arms([12, 0, 22], [-15, 0, 0]) } },
  ] },
  "EX-080": { base: "stand", view: "close", dur: [1.4, 2.2, 1.4], keys: [
    { j: { ...arms([-50, -38, 16], [-100, 0, 0]) } }, { j: { ...arms([-28, -50, 30], [-118, 0, 0]), lWrist: [-30, 0, 0], rWrist: [-30, 0, 0] } }, { j: { ...arms([-50, -38, 16], [-100, 0, 0]) } },
  ], peak: 1 },
  "EX-081": { base: "stand", view: "close", dur: [0.7, 0.7, 0.7], keys: [
    { j: { ...arms([-50, 0, 12], [-62, 0, 0]) }, handScale: 1.18 }, { j: { ...arms([-50, 0, 12], [-62, 0, 0]), lWrist: [6, 0, 0], rWrist: [6, 0, 0] }, handScale: 0.95 }, { j: { ...arms([-50, 0, 12], [-62, 0, 0]) }, handScale: 0.8 },
  ] },
  "EX-082": { base: "stand", view: "close", dur: 0.9, keys: [
    { j: { ...arms([-6, 0, 8], [-90, 0, 0]), lWrist: [0, 70, 0], rWrist: [0, -70, 0] } }, { j: { ...arms([-6, 0, 8], [-90, 0, 0]), lWrist: [0, -70, 0], rWrist: [0, 70, 0] } },
  ] },
  "EX-083": { base: "sit", view: "side", dur: [1.0, 1.2], props: ["chair", "dumbbells"], keys: [
    { j: { lWrist: [-35, 0, 0], rWrist: [-35, 0, 0] } }, { j: { lWrist: [40, 0, 0], rWrist: [40, 0, 0] } },
  ] },
  "EX-084": { base: "stand", view: "front", dur: 0.18, keys: [
    { j: { ...arms([-22, 0, 12], [-35, 0, 0]), lWrist: [28, 0, 0], rWrist: [28, 0, 0] } }, { j: { ...arms([-24, 0, 12], [-35, 0, 0]), lWrist: [-28, 0, 0], rWrist: [-28, 0, 0] } },
  ] },
  // ── Paket 3 ──
  "EX-085": { base: "stand", view: "side", dur: [0.5, 0.5, 0.5, 0.5], mirror: true, props: ["step"], keys: [
    { root: { y: STAND_Y }, j: { ...arms([-6, 0, 8], [-25, 0, 0]) } },
    { root: { y: STAND_Y }, j: { lHip: [-50, 0, 2], lKnee: [60, 0, 0], lAnkle: [-10, 0, 0], ...arms([24, 0, 8], [-35, 0, 0]), rShoulder: [-30, 0, -8] } },
    { root: { y: STAND_Y + 0.165, z: 0.26 }, j: { rHip: [-40, 0, -2], rKnee: [70, 0, 0], ...arms([-24, 0, 8], [-35, 0, 0]), rShoulder: [24, 0, -8] } },
    { root: { y: STAND_Y }, j: { lHip: [-50, 0, 2], lKnee: [60, 0, 0], lAnkle: [-10, 0, 0], ...arms([24, 0, 8], [-35, 0, 0]), rShoulder: [-30, 0, -8] } },
  ], peak: 2 },
  "EX-086": { base: "stand", view: "side", dur: [0.9, 0.9, 0.7, 0.9], mirror: true, props: ["step"], keys: [
    { root: { y: STAND_Y }, j: { ...arms([-6, 0, 8], [-20, 0, 0]) } },
    { root: { y: STAND_Y }, j: { lHip: [-50, 0, 2], lKnee: [60, 0, 0], lAnkle: [-10, 0, 0], spine: [10, 0, 0], ...arms([-10, 0, 8], [-20, 0, 0]) } },
    { root: { y: STAND_Y + 0.165, z: 0.26 }, j: { rHip: [-10, 0, -2], rKnee: [40, 0, 0], ...arms([-6, 0, 8], [-20, 0, 0]) } },
    { root: { y: STAND_Y }, j: { lHip: [-50, 0, 2], lKnee: [60, 0, 0], lAnkle: [-10, 0, 0], spine: [10, 0, 0], ...arms([-10, 0, 8], [-20, 0, 0]) } },
  ], peak: 2 },
  "EX-087": { base: "stand", view: "three", dur: 0.42, ground: true, keys: [
    { j: { lHip: [-75, 0, 0], lKnee: [90, 0, 0], lAnkle: [15, 0, 0], ...arms([40, 0, 8], [-80, 0, 0]), rShoulder: [-55, 0, -8], rElbow: [-80, 0, 0] } },
    { j: { rHip: [-75, 0, 0], rKnee: [90, 0, 0], rAnkle: [15, 0, 0], ...arms([-55, 0, 8], [-80, 0, 0]), rShoulder: [40, 0, -8], rElbow: [-80, 0, 0] } },
  ] },
  "EX-088": { base: "stand", view: "front", dur: 0.45, ground: true, keys: [
    { j: { ...arms([0, 0, 8], [-10, 0, 0]) } }, { root: { x: -0.08 }, j: { lHip: [0, 0, 20], ...arms([0, 0, 150], [0, 0, 10]) } },
    { j: { ...arms([0, 0, 8], [-10, 0, 0]) } }, { root: { x: 0.08 }, j: { rHip: [0, 0, -20], ...arms([0, 0, 150], [0, 0, 10]) } },
  ] },
  "EX-089": { base: "stand", view: "three", dur: 0.35, ground: true, keys: [
    { j: { ...arms([-70, 0, 22], [-120, 0, 0]), ...hips([-10, 0, 6], 14), lHip: [-22, 0, 6], rHip: [10, 0, -6] } },
    { j: { ...arms([-70, 0, 22], [-120, 0, 0]), lShoulder: [-88, 0, 8], lElbow: [-10, 0, 0], chest: [0, -16, 0], ...hips([-10, 0, 6], 14), lHip: [-22, 0, 6], rHip: [10, 0, -6] } },
    { j: { ...arms([-70, 0, 22], [-120, 0, 0]), ...hips([-10, 0, 6], 14), lHip: [-22, 0, 6], rHip: [10, 0, -6] } },
    { j: { ...arms([-70, 0, 22], [-120, 0, 0]), rShoulder: [-88, 0, -8], rElbow: [-10, 0, 0], chest: [0, 16, 0], ...hips([-10, 0, 6], 14), lHip: [-22, 0, 6], rHip: [10, 0, -6] } },
  ] },
  "EX-090": { base: "stand", view: "side", dur: [0.75, 0.1, 0.75, 0.1], ground: true, keys: [
    { j: { ...arms([-80, 0, 6], [-5, 0, 0]) } },
    { root: { z: -0.24 }, j: { ...hips([-55, 0, 6], 62), lAnkle: [-8, 0, 0], rAnkle: [-8, 0, 0], spine: [18, 0, 0], chest: [8, 0, 0], ...arms([-80, 0, 6], [-5, 0, 0]) } },
    { root: { z: -0.24 }, j: { ...hips([-55, 0, 6], 62), lAnkle: [-8, 0, 0], rAnkle: [-8, 0, 0], spine: [18, 0, 0], chest: [8, 0, 0], ...arms([-80, 0, 6], [-5, 0, 0]) } },
    { j: { ...arms([-80, 0, 6], [-5, 0, 0]) } },
  ], peak: 1 },
  "EX-091": { base: "sit", view: "front", dur: [1.0, 4.0, 1.5, 5.0], props: ["chair"], keys: [
    {}, { handScale: 0.78, j: { lClav: [0, 0, 16], rClav: [0, 0, -16], ...arms([-30, 0, 10], [-80, 0, 0]) } }, { handScale: 0.78, j: { lClav: [0, 0, 16], rClav: [0, 0, -16], ...arms([-30, 0, 10], [-80, 0, 0]) } }, { chestScale: 0.98, j: { lClav: [0, 0, -3], rClav: [0, 0, 3], head: [4, 0, 0] } },
  ], peak: 1 },
  "EX-092": { base: "sit", view: "front", dur: [5, 5], props: ["chair"], keys: [
    { chestScale: 1, j: { head: [8, 0, 0], neck: [4, 0, 0] } }, { chestScale: 1.04, j: { head: [6, 0, 0], neck: [3, 0, 0], lClav: [0, 0, 2], rClav: [0, 0, -2] } },
  ] },
  "EX-093": { base: "sit", view: "front", dur: [2.0, 0.8, 5.5], props: ["chair"], keys: [
    { chestScale: 1 }, { chestScale: 1.05, j: { lClav: [0, 0, 4], rClav: [0, 0, -4] } }, { chestScale: 1.09, j: { lClav: [0, 0, 6], rClav: [0, 0, -6], head: [-4, 0, 0] } },
  ], peak: 2 },
  "EX-094": { base: "stand", view: "front", dur: 0.2, ground: true, keys: [
    { j: { ...hips([-10, 0, 6], 14), ...arms([-6, 0, 14], [-20, 0, 0]), lWrist: [20, 0, 0], rWrist: [20, 0, 0] } },
    { j: { ...hips([-4, 0, 6], 5), ...arms([-10, 0, 10], [-28, 0, 0]), lWrist: [-20, 0, 0], rWrist: [-20, 0, 0] } },
  ] },
  // ── Paket 4 ──
  "EX-095": { base: "stand", view: "side", dur: [1.5, 0.3, 1.5, 0.3], ground: true, props: ["kettlebell"], keys: [
    { j: { ...arms([-40, -35, 6], [-125, 0, 0]) } }, { root: { z: -0.24 }, j: { ...hips([-55, 0, 6], 62), lAnkle: [-8, 0, 0], rAnkle: [-8, 0, 0], spine: [18, 0, 0], chest: [8, 0, 0], ...arms([-40, -35, 6], [-125, 0, 0]) } }, { root: { z: -0.24 }, j: { ...hips([-55, 0, 6], 62), lAnkle: [-8, 0, 0], rAnkle: [-8, 0, 0], spine: [18, 0, 0], chest: [8, 0, 0], ...arms([-40, -35, 6], [-125, 0, 0]) } }, { j: { ...arms([-40, -35, 6], [-125, 0, 0]) } },
  ], peak: 1 },
  "EX-096": { base: "stand", view: "side", dur: [1.6, 0.5, 1.6, 0.4], ground: true, props: ["kettlebell"], keys: [
    { j: { ...arms([-6, 0, -6], [0, 0, 0]) } },
    { root: { rx: 42, z: -0.12 }, j: { ...arms([-42, 0, -6], [0, 0, 0]), lHip: [-46, 0, 3], rHip: [-46, 0, -3], lKnee: [18, 0, 0], rKnee: [18, 0, 0], lAnkle: [-8, 0, 0], rAnkle: [-8, 0, 0], neck: [-12, 0, 0] } },
    { root: { rx: 42, z: -0.12 }, j: { ...arms([-42, 0, -6], [0, 0, 0]), lHip: [-46, 0, 3], rHip: [-46, 0, -3], lKnee: [18, 0, 0], rKnee: [18, 0, 0], lAnkle: [-8, 0, 0], rAnkle: [-8, 0, 0], neck: [-12, 0, 0] } },
    { j: { ...arms([-6, 0, -6], [0, 0, 0]) } },
  ], peak: 1 },
  "EX-097": { base: "stand", view: "three", dur: 0.6, ground: true, mirror: true, props: ["kettlebellL"], keys: [
    { j: { lHip: [-26, 0, 0], lKnee: [32, 0, 0], rHip: [12, 0, 0], rKnee: [8, 0, 0], lShoulder: [0, 0, 10], lElbow: [0, 0, 0], rShoulder: [22, 0, -7], rElbow: [-25, 0, 0] } },
    { j: { rHip: [-26, 0, 0], rKnee: [32, 0, 0], lHip: [12, 0, 0], lKnee: [8, 0, 0], lShoulder: [0, 0, 10], lElbow: [0, 0, 0], rShoulder: [-22, 0, -7], rElbow: [-25, 0, 0] } },
  ] },
  "EX-098": { base: "stand", view: "side", dur: [2.4, 2.4], ground: true, props: ["pullbar"], keys: [
    { j: { ...arms([-170, 0, 12], [0, 0, 0]), lHip: [-25, 0, 4], rHip: [-25, 0, -4], lKnee: [40, 0, 0], rKnee: [40, 0, 0], lAnkle: [-20, 0, 0], rAnkle: [-20, 0, 0] } }, { chestScale: 1.04, j: { ...arms([-170, 0, 12], [0, 0, 0]), lHip: [-25, 0, 4], rHip: [-25, 0, -4], lKnee: [40, 0, 0], rKnee: [40, 0, 0], lAnkle: [-20, 0, 0], rAnkle: [-20, 0, 0] } },
  ] },
  "EX-099": { base: "stand", view: "three", dur: [1.0, 0.6, 1.0, 0.4], ground: true, props: ["pullbar"], keys: [
    { j: { ...arms([-170, 0, 12], [0, 0, 0]), lHip: [-25, 0, 4], rHip: [-25, 0, -4], lKnee: [40, 0, 0], rKnee: [40, 0, 0], lAnkle: [-20, 0, 0], rAnkle: [-20, 0, 0] } }, { j: { ...arms([-166, 0, 4], [0, 0, 0]), lHip: [-17.5, 0, 4], rHip: [-17.5, 0, -4], lKnee: [28, 0, 0], rKnee: [28, 0, 0], lAnkle: [-14, 0, 0], rAnkle: [-14, 0, 0], lClav: [0, 0, -8], rClav: [0, 0, 8], chest: [-4, 0, 0] } }, { j: { ...arms([-166, 0, 4], [0, 0, 0]), lHip: [-17.5, 0, 4], rHip: [-17.5, 0, -4], lKnee: [28, 0, 0], rKnee: [28, 0, 0], lAnkle: [-14, 0, 0], rAnkle: [-14, 0, 0], lClav: [0, 0, -8], rClav: [0, 0, 8], chest: [-4, 0, 0] } }, { j: { ...arms([-170, 0, 12], [0, 0, 0]), lHip: [-25, 0, 4], rHip: [-25, 0, -4], lKnee: [40, 0, 0], rKnee: [40, 0, 0], lAnkle: [-20, 0, 0], rAnkle: [-20, 0, 0] } },
  ], peak: 1 },
  "EX-100": { base: "stand", view: "front", dur: 0.6, ground: true, props: ["miniband"], keys: [
    { root: { x: 0.05 }, j: { lHip: [-22, 0, 16], rHip: [-22, 0, -6], lKnee: [26, 0, 0], rKnee: [26, 0, 0], ...arms([-30, 0, 10], [-40, 0, 0]), spine: [8, 0, 0] } },
    { root: { x: -0.02 }, j: { lHip: [-22, 0, 6], rHip: [-22, 0, -6], lKnee: [26, 0, 0], rKnee: [26, 0, 0], ...arms([-30, 0, 10], [-40, 0, 0]), spine: [8, 0, 0] } },
  ] },
  "EX-101": { base: "sit", view: "front", dur: [1.2, 1.0, 1.2, 0.4], props: ["chair", "miniband"], keys: [
    {}, { j: { lHip: [-90, 0, 20], rHip: [-90, 0, -20] } }, { j: { lHip: [-90, 0, 20], rHip: [-90, 0, -20] } }, {},
  ], peak: 1 },
  "EX-102": { base: "stand", view: "high", dur: [1.2, 1.2], props: ["band"], keys: [
    { j: { ...arms([0, 0, 4], [-90, 0, 0]) } }, { j: { ...arms([0, 45, 4], [-90, 0, 0]) } },
  ], peak: 1 },
  // ── Trainingsmodus (Studio) ──
  "GX-01": { base: "stand", view: "side", dur: [1.0, 0.3, 1.2, 0.3], ground: true, keys: [
    { j: { ...arms([-12, 0, 6], [-100, 0, 0]), spine: [6, 0, 0] } }, { j: { ...arms([-6, 0, 6], [-4, 0, 0]), spine: [6, 0, 0] } }, { j: { ...arms([-6, 0, 6], [-4, 0, 0]), spine: [6, 0, 0] } }, { j: { ...arms([-12, 0, 6], [-100, 0, 0]), spine: [6, 0, 0] } },
  ], peak: 1 },
  "GX-02": { base: "stand", view: "side", dur: [1.0, 0.4, 1.3, 0.3], ground: true, props: ["dumbbells"], keys: [
    { root: { rx: 38, z: -0.1 }, j: { ...arms([-38, 0, -6], [0, 0, 0]), lHip: [-40, 0, 3], rHip: [-40, 0, -3], lKnee: [20, 0, 0], rKnee: [20, 0, 0], lAnkle: [-8, 0, 0], rAnkle: [-8, 0, 0], neck: [-14, 0, 0] } },
    { root: { rx: 38, z: -0.1 }, j: { ...arms([12, 0, -10], [-95, 0, 0]), lHip: [-40, 0, 3], rHip: [-40, 0, -3], lKnee: [20, 0, 0], rKnee: [20, 0, 0], lAnkle: [-8, 0, 0], rAnkle: [-8, 0, 0], neck: [-14, 0, 0], chest: [-4, 0, 0] } },
    { root: { rx: 38, z: -0.1 }, j: { ...arms([12, 0, -10], [-95, 0, 0]), lHip: [-40, 0, 3], rHip: [-40, 0, -3], lKnee: [20, 0, 0], rKnee: [20, 0, 0], lAnkle: [-8, 0, 0], rAnkle: [-8, 0, 0], neck: [-14, 0, 0], chest: [-4, 0, 0] } },
    { root: { rx: 38, z: -0.1 }, j: { ...arms([-38, 0, -6], [0, 0, 0]), lHip: [-40, 0, 3], rHip: [-40, 0, -3], lKnee: [20, 0, 0], rKnee: [20, 0, 0], lAnkle: [-8, 0, 0], rAnkle: [-8, 0, 0], neck: [-14, 0, 0] } },
  ], peak: 1 },
  "GX-03": { base: "stand", view: "side", dur: [1.0, 0.4, 1.2, 0.3], ground: true, mirror: true, keys: [
    { j: { ...arms([-60, 0, 6], [-20, 0, 0]), lHip: [4, 0, 0], lKnee: [6, 0, 0] } },
    { j: { ...arms([-60, 0, 6], [-20, 0, 0]), lHip: [6, 0, 0], lKnee: [105, 0, 0], lAnkle: [10, 0, 0] } },
    { j: { ...arms([-60, 0, 6], [-20, 0, 0]), lHip: [6, 0, 0], lKnee: [105, 0, 0], lAnkle: [10, 0, 0] } },
    { j: { ...arms([-60, 0, 6], [-20, 0, 0]), lHip: [4, 0, 0], lKnee: [6, 0, 0] } },
  ], peak: 1 },
  "GX-05": { base: "stand", view: "side", dur: [0.7, 0.5, 0.6], ground: true, keys: [
    { j: { ...arms([-160, 0, 10], [-12, 0, 0]), spine: [-6, 0, 0] } },
    { root: { rx: 34, z: -0.1 }, j: { ...arms([22, 0, -8], [-8, 0, 0]), lHip: [-46, 0, 3], rHip: [-46, 0, -3], lKnee: [34, 0, 0], rKnee: [34, 0, 0], lAnkle: [-14, 0, 0], rAnkle: [-14, 0, 0], neck: [-10, 0, 0] } },
    { j: { ...arms([-90, 0, 8], [-30, 0, 0]) } },
  ], peak: 1 },
  "GX-06": { base: "stand", view: "side", dur: 0.55, ground: true, keys: [
    { root: { rx: 32, z: -0.08 }, j: { ...arms([-62, 0, 6], [-24, 0, 0]), lHip: [-70, 0, 0], lKnee: [80, 0, 0], lAnkle: [10, 0, 0], rHip: [-10, 0, 0], rKnee: [24, 0, 0], rAnkle: [-22, 0, 0], neck: [-18, 0, 0] } },
    { root: { rx: 32, z: -0.08 }, j: { ...arms([-62, 0, 6], [-24, 0, 0]), rHip: [-70, 0, 0], rKnee: [80, 0, 0], rAnkle: [10, 0, 0], lHip: [-10, 0, 0], lKnee: [24, 0, 0], lAnkle: [-22, 0, 0], neck: [-18, 0, 0] } },
  ] },
};

Object.assign(CLIPS, FLOOR_CLIPS, OFFICE_CLIPS, STUDIO_CLIPS);

/** Jubel zum Abschluss (keine Übung): Anlauf mit leichtem Wippen, dann Arme in V-Form nach oben, kurz nachfedern. */
export const CHEER_CLIP: Clip = { base: "stand", view: "front", dur: [0.45, 0.35, 0.35], ground: true, keys: [
  { j: { ...hips([-14, 0, 4], 26), lAnkle: [12, 0, 0], rAnkle: [12, 0, 0], ...arms([-20, 0, 24], [-60, 0, 0]), spine: [8, 0, 0] } },
  { j: { ...arms([-12, 0, 152], [0, 0, 22]), chest: [-8, 0, 0], neck: [-6, 0, 0], head: [-12, 0, 0] } },
  { j: { ...hips([-8, 0, 4], 14), lAnkle: [6, 0, 0], rAnkle: [6, 0, 0], ...arms([-8, 0, 140], [0, 0, 34]), chest: [-5, 0, 0], head: [-8, 0, 0] } },
] };

/** Sitzend ausführbare Übungen, die als Steh-Clip definiert sind, im Sitz-Modus auf den Stuhl setzen. */
export const SEATED_OK = new Set(["EX-102", "EX-089", "EX-070", "EX-071", "EX-072", "EX-080", "EX-081", "EX-082", "EX-084", "EX-045", "EX-046", "EX-048", "EX-049", "EX-050", "EX-006", "EX-009", "EX-010", "EX-011", "EX-012", "EX-013", "EX-014", "EX-016", "EX-020", "EX-024", "EX-025", "EX-026", "EX-038", "EX-039", "EX-040", "EX-042"]);

/** Übungen ohne eigenen Clip nutzen die Bewegung einer verwandten Übung (gleiches Grundmuster). Welle 12: nur noch, wo Haltung, Hilfsmittel und Bewegung wirklich gleich sind – geprüft von qa/visual-check.ts. */
export const CLIP_ALIAS: Record<string, string> = { "EX-109": "EX-090", "EX-112": "EX-051", "EX-114": "GX-19", "EX-120": "EX-085", "EX-121": "EX-088", "EX-123": "EX-004", "EX-132": "EX-011", "EX-135": "EX-031" };
const clipId = (id: string) => (CLIPS[id] ? id : CLIP_ALIAS[id] ?? id);

export function clipFor(id0: string, seated: boolean): { clip: Clip; base: Pose } | null {
  const id = clipId(id0);
  const clip = CLIPS[id];
  if (!clip) return null;
  if (seated && clip.base === "stand" && SEATED_OK.has(id)) {
    const sit: Clip = { ...clip, base: "sit", ground: false, props: [...(clip.props ?? []), "chair"] };
    return { clip: sit, base: basePose("sit") };
  }
  return { clip, base: basePose(clip.base) };
}

const LEG_JOINTS = new Set(["lHip", "rHip", "lKnee", "rKnee", "lAnkle", "rAnkle"]);
/** Erzeugt die vollständigen Schlüsselposen; im Sitz werden Beinwerte aus Steh-Clips ignoriert. */
export function fullKeys(clip: Clip, base: Pose, seatedFromStand: boolean): Pose[] {
  return clip.keys.map((k) => {
    if (!seatedFromStand) return mergePose(base, k);
    const j = Object.fromEntries(Object.entries(k.j ?? {}).filter(([n]) => !LEG_JOINTS.has(n)));
    const { root: _root, ...rest } = k;
    void _root;
    return mergePose(base, { ...rest, j });
  });
}

/** Kurzinfo für den Player: zählbare Wiederholungen? Wechselt die Animation selbst die Seite? */
export function clipInfo(id: string): { reps: boolean; mirror: boolean } {
  const c = CLIPS[clipId(id)];
  return { reps: !!c && c.keys.length > 1, mirror: !!c?.mirror };
}
