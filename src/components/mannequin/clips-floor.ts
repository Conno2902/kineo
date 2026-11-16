// Boden-, Matten-, Faszienrollen- und TRX-Clips für die neuen Studio-Übungen (Runde 16.11.).
// Posen per Vorwärtskinematik der Figur geprüft (Hände/Füße am Boden, nichts im Boden); Gelenkwinkel in Grad wie in clips.ts.
import type { Clip } from "./clips";
import type { PoseKey } from "./pose";

const gx10a: PoseKey = { root: { y: 0.11, rx: -90 }, j: { lHip: [-44, 0, 4], rHip: [-44, 0, -4], lKnee: [96, 0, 0], rKnee: [96, 0, 0], lAnkle: [37, 0, 0], rAnkle: [37, 0, 0], lShoulder: [-60, 0, -25], rShoulder: [-60, 0, 25], lElbow: [-95, 0, 0], rElbow: [-95, 0, 0], neck: [6, 0, 0] } };
const gx10b: PoseKey = { root: { y: 0.11, rx: -90 }, j: { lHip: [-44, 0, 4], rHip: [-44, 0, -4], lKnee: [96, 0, 0], rKnee: [96, 0, 0], lAnkle: [37, 0, 0], rAnkle: [37, 0, 0], lShoulder: [-60, 0, -25], rShoulder: [-60, 0, 25], lElbow: [-95, 0, 0], rElbow: [-95, 0, 0], spine: [22, 0, 0], chest: [14, 0, 0], neck: [18, 0, 0] } };
const gx11a: PoseKey = { root: { y: 0.11, rx: -90 }, j: { lHip: [-12, 0, 3], rHip: [-12, 0, -3], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [25, 0, 0], rAnkle: [25, 0, 0], lShoulder: [4, 0, 10], rShoulder: [4, 0, -10], lElbow: [-8, 0, 0], rElbow: [-8, 0, 0] } };
const gx11b: PoseKey = { root: { y: 0.11, rx: -90 }, j: { lHip: [-88, 0, 3], rHip: [-88, 0, -3], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [25, 0, 0], rAnkle: [25, 0, 0], lShoulder: [4, 0, 10], rShoulder: [4, 0, -10], lElbow: [-8, 0, 0], rElbow: [-8, 0, 0] } };
const gx12a: PoseKey = { root: { y: 0.11, rx: -90 }, j: { lShoulder: [4, 0, 10], rShoulder: [4, 0, -10], lElbow: [-8, 0, 0], rElbow: [-8, 0, 0], lAnkle: [30, 0, 0], rAnkle: [30, 0, 0], spine: [10, 0, 0], chest: [6, 0, 0], neck: [12, 0, 0], lHip: [-35, 0, 3], rHip: [-14, 0, -3] } };
const gx12b: PoseKey = { root: { y: 0.11, rx: -90 }, j: { lShoulder: [4, 0, 10], rShoulder: [4, 0, -10], lElbow: [-8, 0, 0], rElbow: [-8, 0, 0], lAnkle: [30, 0, 0], rAnkle: [30, 0, 0], spine: [10, 0, 0], chest: [6, 0, 0], neck: [12, 0, 0], lHip: [-14, 0, 3], rHip: [-35, 0, -3] } };
const gx13a: PoseKey = { root: { y: 0.11, rx: -90 }, j: { lHip: [-90, 0, 4], rHip: [-90, 0, -4], lKnee: [95, 0, 0], rKnee: [95, 0, 0], lAnkle: [20, 0, 0], rAnkle: [20, 0, 0], lShoulder: [4, 0, 10], rShoulder: [4, 0, -10], lElbow: [-8, 0, 0], rElbow: [-8, 0, 0] } };
const gx13b: PoseKey = { root: { y: 0.15, rx: -112 }, j: { lHip: [-112, 0, 4], rHip: [-112, 0, -4], lKnee: [105, 0, 0], rKnee: [105, 0, 0], lAnkle: [20, 0, 0], rAnkle: [20, 0, 0], lShoulder: [4, 0, 10], rShoulder: [4, 0, -10], lElbow: [-8, 0, 0], rElbow: [-8, 0, 0], spine: [20, 0, 0] } };
const gx14a: PoseKey = { root: { y: 0.11, rx: -90 }, j: { lShoulder: [-90, 0, 4], rShoulder: [-90, 0, -4], lElbow: [0, 0, 0], rElbow: [0, 0, 0], lHip: [-90, 0, 4], rHip: [-90, 0, -4], lKnee: [90, 0, 0], rKnee: [90, 0, 0], lAnkle: [10, 0, 0], rAnkle: [10, 0, 0] } };
const gx14b: PoseKey = { root: { y: 0.11, rx: -90 }, j: { lShoulder: [-90, 0, 4], rShoulder: [-172, 0, -4], lElbow: [0, 0, 0], rElbow: [0, 0, 0], lHip: [-18, 0, 4], rHip: [-90, 0, -4], lKnee: [4, 0, 0], rKnee: [90, 0, 0], lAnkle: [10, 0, 0], rAnkle: [10, 0, 0] } };
const gx15a: PoseKey = { root: { y: 0.11, rx: -90 }, j: { lHip: [-88, 0, 4], rHip: [-88, 0, -4], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [10, 0, 0], rAnkle: [10, 0, 0], lShoulder: [-90, 0, 6], rShoulder: [-90, 0, -6], lElbow: [0, 0, 0], rElbow: [0, 0, 0], neck: [6, 0, 0] } };
const gx15b: PoseKey = { root: { y: 0.11, rx: -90 }, j: { lHip: [-88, 0, 4], rHip: [-88, 0, -4], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [10, 0, 0], rAnkle: [10, 0, 0], lShoulder: [-72, 0, 6], rShoulder: [-72, 0, -6], lElbow: [0, 0, 0], rElbow: [0, 0, 0], spine: [24, 0, 0], chest: [14, 0, 0], neck: [18, 0, 0] } };
const gx16a: PoseKey = { root: { y: 0.11, rx: -90 }, j: { lHip: [-22, 0, 3], rHip: [-22, 0, -3], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [30, 0, 0], rAnkle: [30, 0, 0], lShoulder: [-168, 0, 6], rShoulder: [-168, 0, -6], lElbow: [0, 0, 0], rElbow: [0, 0, 0], spine: [12, 0, 0], chest: [8, 0, 0], neck: [12, 0, 0] } };
const gx16b: PoseKey = { root: { y: 0.11, rx: -90 }, j: { lHip: [-55, 0, 3], rHip: [-55, 0, -3], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [30, 0, 0], rAnkle: [30, 0, 0], lShoulder: [-110, 0, 6], rShoulder: [-110, 0, -6], lElbow: [0, 0, 0], rElbow: [0, 0, 0], spine: [32, 0, 0], chest: [20, 0, 0], neck: [10, 0, 0] } };
const gx17a: PoseKey = { root: { y: 0.13, rx: -38 }, j: { lHip: [-92, 0, 8], rHip: [-92, 0, -8], lKnee: [62, 0, 0], rKnee: [62, 0, 0], lAnkle: [10, 0, 0], rAnkle: [10, 0, 0], lShoulder: [-55, 0, -20], rShoulder: [-55, 0, 20], lElbow: [-70, 0, 0], rElbow: [-70, 0, 0], spine: [6, 28, 0], chest: [4, 16, 0], neck: [0, 8, 0] } };
const gx17b: PoseKey = { root: { y: 0.13, rx: -38 }, j: { lHip: [-92, 0, 8], rHip: [-92, 0, -8], lKnee: [62, 0, 0], rKnee: [62, 0, 0], lAnkle: [10, 0, 0], rAnkle: [10, 0, 0], lShoulder: [-55, 0, -20], rShoulder: [-55, 0, 20], lElbow: [-70, 0, 0], rElbow: [-70, 0, 0], spine: [6, -28, 0], chest: [4, -16, 0], neck: [0, -8, 0] } };
const gx18a: PoseKey = { root: { y: 0.13, rx: -40 }, j: { lHip: [-60, 0, 4], rHip: [-60, 0, -4], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [25, 0, 0], rAnkle: [25, 0, 0], lShoulder: [80, 0, 15], rShoulder: [80, 0, -15], lElbow: [0, 0, 0], rElbow: [0, 0, 0] } };
const gx18b: PoseKey = { root: { y: 0.13, rx: -34 }, j: { lHip: [-106, 0, 4], rHip: [-106, 0, -4], lKnee: [115, 0, 0], rKnee: [115, 0, 0], lAnkle: [25, 0, 0], rAnkle: [25, 0, 0], lShoulder: [74, 0, 15], rShoulder: [74, 0, -15], lElbow: [0, 0, 0], rElbow: [0, 0, 0] } };
const gx19a: PoseKey = { root: { y: 0.28, rx: 82, z: 0 }, j: { lShoulder: [-82, 0, 6], rShoulder: [-82, 0, -6], lElbow: [-90, 0, 0], rElbow: [-90, 0, 0], lHip: [0, 0, 3], rHip: [0, 0, -3], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [30, 0, 0], rAnkle: [30, 0, 0] } };
const gx19b: PoseKey = { root: { y: 0.29, rx: 81, z: -0.07 }, j: { lShoulder: [-93, 0, 6], rShoulder: [-93, 0, -6], lElbow: [-80, 0, 0], rElbow: [-80, 0, 0], lHip: [0, 0, 3], rHip: [0, 0, -3], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [38, 0, 0], rAnkle: [38, 0, 0] } };
const gx20a: PoseKey = { root: { y: 0.28, rx: 82, z: 0 }, j: { lShoulder: [-82, 0, 6], rShoulder: [-82, 0, -6], lElbow: [-90, 0, 0], rElbow: [-90, 0, 0], lHip: [0, 0, 3], rHip: [0, 0, -3], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [30, 0, 0], rAnkle: [30, 0, 0] } };
const gx20b: PoseKey = { root: { y: 0.28, rx: 82, rz: -4 }, j: { lShoulder: [-82, 0, 6], rShoulder: [-172, 0, -6], lElbow: [-90, 0, 0], rElbow: [0, 0, 0], lHip: [0, 0, 3], rHip: [0, 0, -3], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [30, 0, 0], rAnkle: [30, 0, 0] } };
const gx21a: PoseKey = { root: { y: 0.45, rx: 69, z: 0 }, j: { lShoulder: [-69, 0, 6], rShoulder: [-69, 0, -6], lElbow: [0, 0, 0], rElbow: [0, 0, 0], lHip: [0, 0, 3], rHip: [0, 0, -3], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [40, 0, 0], rAnkle: [40, 0, 0] } };
const gx21b: PoseKey = { root: { y: 0.55, rx: 76 }, j: { lShoulder: [-76, 0, 6], rShoulder: [-76, 0, -6], lElbow: [0, 0, 0], rElbow: [0, 0, 0], lHip: [-98, 0, 4], rHip: [-98, 0, -4], lKnee: [108, 0, 0], rKnee: [108, 0, 0], lAnkle: [20, 0, 0], rAnkle: [20, 0, 0] } };
const gx22a: PoseKey = { root: { y: 0.45, rx: 69, z: 0 }, j: { lShoulder: [-69, 0, 6], rShoulder: [-69, 0, -6], lElbow: [0, 0, 0], rElbow: [0, 0, 0], lHip: [0, 0, 3], rHip: [0, 0, -3], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [40, 0, 0], rAnkle: [40, 0, 0] } };
const gx22b: PoseKey = { root: { y: 0.46, rx: 70, rz: -5 }, j: { lShoulder: [-70, 0, 6], rShoulder: [-70, 0, -6], lElbow: [0, 0, 0], rElbow: [0, 0, 0], lAnkle: [40, 0, 0], rAnkle: [40, 0, 0], rHip: [0, 0, -3], rKnee: [0, 0, 0], lHip: [-82, 0, 48], lKnee: [112, 0, 0] } };
const gx23a: PoseKey = { root: { y: 0.45, rx: 69, z: 0 }, j: { lShoulder: [-69, 0, 6], rShoulder: [-69, 0, -6], lElbow: [0, 0, 0], rElbow: [0, 0, 0], lHip: [0, 0, 3], rHip: [0, 0, -3], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [40, 0, 0], rAnkle: [40, 0, 0] } };
const gx23b: PoseKey = { root: { y: 0.8, rx: 125 }, j: { lShoulder: [-166, 0, 6], rShoulder: [-166, 0, -6], lElbow: [0, 0, 0], rElbow: [0, 0, 0], lHip: [-90, 0, 3], rHip: [-90, 0, -3], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [-20, 0, 0], rAnkle: [-20, 0, 0], neck: [15, 0, 0] } };
const gx24a: PoseKey = { root: { y: 0.39, rz: -74.5, rx: 0 }, j: { lHip: [0, 0, 0], rHip: [0, 0, 0], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lShoulder: [0, 0, 74.5], lElbow: [-90, 0, 0], rShoulder: [12, 0, -38], rElbow: [0, 0, 100] } };
const gx24b: PoseKey = { root: { y: 0.31, rz: -72, rx: 0 }, j: { lHip: [0, 0, -8], rHip: [0, 0, 8], lKnee: [0, 0, 0], rKnee: [0, 0, 0], spine: [0, 0, 6], lShoulder: [0, 0, 72], lElbow: [-90, 0, 0], rShoulder: [12, 0, -38], rElbow: [0, 0, 100] } };
const gx25a: PoseKey = { root: { y: 0.39, rz: -74.5, rx: 0 }, j: { lHip: [0, 0, 0], rHip: [0, 0, 0], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lShoulder: [0, 0, 74.5], lElbow: [-90, 0, 0], rShoulder: [12, 0, -38], rElbow: [0, 0, 100] } };
const gx25b: PoseKey = { root: { y: 0.39, rz: -74.5, rx: 0 }, j: { lHip: [0, 0, 0], lKnee: [0, 0, 0], rHip: [0, 0, -38], rKnee: [0, 0, 0], lShoulder: [0, 0, 74.5], lElbow: [-90, 0, 0], rShoulder: [12, 0, -38], rElbow: [0, 0, 100] } };
const gx26a: PoseKey = { root: { y: 0.11, rx: -90 }, j: { lShoulder: [0, 0, 85], rShoulder: [0, 0, -85], lElbow: [0, 0, 0], rElbow: [0, 0, 0], lHip: [-90, 0, 35], rHip: [-90, 0, 35], lKnee: [0, 0, 0], rKnee: [0, 0, 0] } };
const gx26b: PoseKey = { root: { y: 0.11, rx: -90 }, j: { lShoulder: [0, 0, 85], rShoulder: [0, 0, -85], lElbow: [0, 0, 0], rElbow: [0, 0, 0], lHip: [-90, 0, -35], rHip: [-90, 0, -35], lKnee: [0, 0, 0], rKnee: [0, 0, 0] } };
const gx27a: PoseKey = { root: { y: 0.11, rx: -90 }, j: { lShoulder: [0, 0, 85], rShoulder: [0, 0, -85], lElbow: [0, 0, 0], rElbow: [0, 0, 0], lHip: [-90, 0, 40], rHip: [-90, 0, 40], lKnee: [90, 0, 0], rKnee: [90, 0, 0], head: [0, -25, 0] } };
const gx27b: PoseKey = { root: { y: 0.11, rx: -90 }, j: { lShoulder: [0, 0, 85], rShoulder: [0, 0, -85], lElbow: [0, 0, 0], rElbow: [0, 0, 0], lHip: [-90, 0, -40], rHip: [-90, 0, -40], lKnee: [90, 0, 0], rKnee: [90, 0, 0], head: [0, 25, 0] } };
const gx28a: PoseKey = {};
const gx28b: PoseKey = { root: { y: 0.4, z: -0.25, rx: 100 }, j: { lHip: [-135, 0, 4], rHip: [-135, 0, -4], lKnee: [125, 0, 0], rKnee: [125, 0, 0], lAnkle: [62, 0, 0], rAnkle: [62, 0, 0], lShoulder: [-166, 0, 8], rShoulder: [-166, 0, -8], lElbow: [0, 0, 0], rElbow: [0, 0, 0], neck: [20, 0, 0], head: [0, 0, 0] } };
const gx30a: PoseKey = { root: { y: 0.5, rx: 0, z: 0 }, j: { lShoulder: [12, 0, 38], rShoulder: [12, 0, -38], lElbow: [0, 0, -100], rElbow: [0, 0, 100], lHip: [-93.7, 0, 4], lKnee: [88, 0, 0], lAnkle: [5.6, 0, 0], rHip: [2.8, 0, -4], rKnee: [87, 0, 0], rAnkle: [62, 0, 0] } };
const gx30b: PoseKey = { root: { y: 0.45, rx: 0, z: 0.12 }, j: { lShoulder: [12, 0, 38], rShoulder: [12, 0, -38], lElbow: [0, 0, -100], rElbow: [0, 0, 100], lHip: [-99.8, 0, 4], lKnee: [110, 0, 0], lAnkle: [-10, 0, 0], rHip: [21.3, 0, -4], rKnee: [68.7, 0, 0], rAnkle: [62, 0, 0] } };
const gx31a: PoseKey = { j: { lHip: [-70, 0, 38], rHip: [-70, 0, -38], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [20, 0, 0], rAnkle: [20, 0, 0], lShoulder: [-50, 0, 20], rShoulder: [-50, 0, -20], lElbow: [-10, 0, 0], rElbow: [-10, 0, 0], spine: [10, 0, 0] } };
const gx31b: PoseKey = { root: { y: 0.13, rx: 15 }, j: { lHip: [-105, 0, 38], rHip: [-105, 0, -38], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [20, 0, 0], rAnkle: [20, 0, 0], lShoulder: [-120, 0, 15], rShoulder: [-120, 0, -15], lElbow: [0, 0, 0], rElbow: [0, 0, 0], spine: [25, 0, 0], chest: [10, 0, 0] } };
const gx32a: PoseKey = { root: { y: 0.13, rx: -5 }, j: { lHip: [191.2, -31.5, 78.5], rHip: [191.2, 31.5, -78.5], lKnee: [138.3, 0, 0], rKnee: [138.3, 0, 0], lAnkle: [10, 0, 0], rAnkle: [10, 0, 0], lShoulder: [-62, 0, -12], rShoulder: [-62, 0, 12], lElbow: [-15, 0, 0], rElbow: [-15, 0, 0], spine: [5, 0, 0] } };
const gx32b: PoseKey = { root: { y: 0.13, rx: -5 }, j: { lHip: [191.2, -31.5, 78.5], rHip: [191.2, 31.5, -78.5], lKnee: [138.3, 0, 0], rKnee: [138.3, 0, 0], lAnkle: [10, 0, 0], rAnkle: [10, 0, 0], lShoulder: [-78, 0, -12], rShoulder: [-78, 0, 12], lElbow: [-10, 0, 0], rElbow: [-10, 0, 0], spine: [22, 0, 0], chest: [10, 0, 0] } };
const gx33a: PoseKey = { root: { y: 0.11, rx: -90, rz: 6 }, j: { lHip: [-125, 0, 40], rHip: [-125, 0, -40], lKnee: [95, 0, 0], rKnee: [95, 0, 0], lAnkle: [-20, 0, 0], rAnkle: [-20, 0, 0], lShoulder: [-120, 0, 30], rShoulder: [-120, 0, -30], lElbow: [-15, 0, 0], rElbow: [-15, 0, 0] } };
const gx33b: PoseKey = { root: { y: 0.11, rx: -90, rz: -6 }, j: { lHip: [-125, 0, 40], rHip: [-125, 0, -40], lKnee: [95, 0, 0], rKnee: [95, 0, 0], lAnkle: [-20, 0, 0], rAnkle: [-20, 0, 0], lShoulder: [-120, 0, 30], rShoulder: [-120, 0, -30], lElbow: [-15, 0, 0], rElbow: [-15, 0, 0] } };
const gx34a: PoseKey = { root: { y: 0.28, rx: 84, z: 0 }, j: { lShoulder: [-84, 0, 6], rShoulder: [-84, 0, -6], lElbow: [-90, 0, 0], rElbow: [-90, 0, 0], lHip: [0, 0, 3], rHip: [0, 0, -3], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [10, 0, 0], rAnkle: [10, 0, 0] } };
const gx34b: PoseKey = { root: { y: 0.28, rx: 84, z: 0.18 }, j: { lShoulder: [-96, 0, 6], rShoulder: [-96, 0, -6], lElbow: [-78, 0, 0], rElbow: [-78, 0, 0], lHip: [0, 0, 3], rHip: [0, 0, -3], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [10, 0, 0], rAnkle: [10, 0, 0] } };
const gx35a: PoseKey = { root: { y: 0.24, rx: -35, z: 0 }, j: { lHip: [-52, 0, 4], rHip: [-52, 0, -4], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [15, 0, 0], rAnkle: [15, 0, 0], lShoulder: [45, 0, 12], rShoulder: [45, 0, -12], lElbow: [0, 0, 0], rElbow: [0, 0, 0], spine: [8, 0, 0] } };
const gx35b: PoseKey = { root: { y: 0.24, rx: -35, z: -0.14 }, j: { lHip: [-52, 0, 4], rHip: [-52, 0, -4], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [15, 0, 0], rAnkle: [15, 0, 0], lShoulder: [30, 0, 12], rShoulder: [30, 0, -12], lElbow: [0, 0, 0], rElbow: [0, 0, 0], spine: [8, 0, 0] } };
const gx36a: PoseKey = { root: { y: 0.3, rx: -98, z: 0 }, j: { lHip: [-12.2, 0, 4], rHip: [-12.2, 0, -4], lKnee: [84.6, 0, 0], rKnee: [84.6, 0, 0], lAnkle: [26, 0, 0], rAnkle: [26, 0, 0], lShoulder: [-150, 0, 40], rShoulder: [-150, 0, -40], lElbow: [-120, 0, 0], rElbow: [-120, 0, 0], neck: [15, 0, 0] } };
const gx36b: PoseKey = { root: { y: 0.3, rx: -98, z: 0.12 }, j: { lHip: [-17.2, 0, 4], rHip: [-17.2, 0, -4], lKnee: [104.7, 0, 0], rKnee: [104.7, 0, 0], lAnkle: [11, 0, 0], rAnkle: [11, 0, 0], lShoulder: [-150, 0, 40], rShoulder: [-150, 0, -40], lElbow: [-120, 0, 0], rElbow: [-120, 0, 0], neck: [15, 0, 0] } };
const gx37a: PoseKey = { root: { y: 0.11, rx: -72 }, j: { lHip: [-63, 0, 4], rHip: [-63, 0, -4], lKnee: [96, 0, 0], rKnee: [96, 0, 0], lAnkle: [39, 0, 0], rAnkle: [39, 0, 0], lShoulder: [-150, 0, 40], rShoulder: [-150, 0, -40], lElbow: [-120, 0, 0], rElbow: [-120, 0, 0], spine: [8, 0, 0], chest: [10, 0, 0], neck: [10, 0, 0] } };
const gx37b: PoseKey = { root: { y: 0.11, rx: -72 }, j: { lHip: [-63, 0, 4], rHip: [-63, 0, -4], lKnee: [96, 0, 0], rKnee: [96, 0, 0], lAnkle: [39, 0, 0], rAnkle: [39, 0, 0], lShoulder: [-150, 0, 40], rShoulder: [-150, 0, -40], lElbow: [-120, 0, 0], rElbow: [-120, 0, 0], spine: [-6, 0, 0], chest: [-9, 0, 0], neck: [-6, 0, 0] } };
const gx38a: PoseKey = { root: { y: 0.24, rx: -28, z: 0 }, j: { lHip: [-102.4, 0, 6], rHip: [-102.4, 0, -6], lKnee: [120, 0, 0], rKnee: [120, 0, 0], lAnkle: [10, 0, 0], rAnkle: [10, 0, 0], lShoulder: [42, 0, 12], rShoulder: [42, 0, -12], lElbow: [0, 0, 0], rElbow: [0, 0, 0], spine: [6, 0, 0] } };
const gx38b: PoseKey = { root: { y: 0.24, rx: -28, z: -0.08 }, j: { lHip: [-99.4, 0, 6], rHip: [-99.4, 0, -6], lKnee: [107.6, 0, 0], rKnee: [107.6, 0, 0], lAnkle: [20, 0, 0], rAnkle: [20, 0, 0], lShoulder: [36, 0, 12], rShoulder: [36, 0, -12], lElbow: [0, 0, 0], rElbow: [0, 0, 0], spine: [6, 0, 0] } };
const gx39a: PoseKey = { root: { rx: -28 }, j: { lShoulder: [-118, 0, 10], rShoulder: [-118, 0, -10], lElbow: [0, 0, 0], rElbow: [0, 0, 0], lAnkle: [-25, 0, 0], rAnkle: [-25, 0, 0] } };
const gx39b: PoseKey = { root: { rx: -14 }, j: { lShoulder: [-40, 0, 30], rShoulder: [-40, 0, -30], lElbow: [-115, 0, 0], rElbow: [-115, 0, 0], lAnkle: [-15, 0, 0], rAnkle: [-15, 0, 0] } };
const gx40a: PoseKey = { root: { rx: 30 }, j: { lShoulder: [-62, 0, 10], rShoulder: [-62, 0, -10], lElbow: [0, 0, 0], rElbow: [0, 0, 0], lAnkle: [-25, 0, 0], rAnkle: [-25, 0, 0] } };
const gx40b: PoseKey = { root: { rx: 46, z: 0.02 }, j: { lShoulder: [-35, 0, 40], rShoulder: [-35, 0, -40], lElbow: [-95, 0, 0], rElbow: [-95, 0, 0], lAnkle: [-35, 0, 0], rAnkle: [-35, 0, 0] } };
const gx41a: PoseKey = { root: { y: 0.56, rx: 83, z: 0 }, j: { lShoulder: [-83, 0, 6], rShoulder: [-83, 0, -6], lElbow: [0, 0, 0], rElbow: [0, 0, 0], lHip: [0, 0, 3], rHip: [0, 0, -3], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [10, 0, 0], rAnkle: [10, 0, 0] } };
const gx41b: PoseKey = { root: { y: 0.68, rx: 98 }, j: { lShoulder: [-98, 0, 6], rShoulder: [-98, 0, -6], lElbow: [0, 0, 0], rElbow: [0, 0, 0], lHip: [-100, 0, 4], rHip: [-100, 0, -4], lKnee: [110, 0, 0], rKnee: [110, 0, 0], lAnkle: [20, 0, 0], rAnkle: [20, 0, 0] } };
const gx42a: PoseKey = { root: { y: 0.56, rx: 83, z: 0 }, j: { lShoulder: [-83, 0, 6], rShoulder: [-83, 0, -6], lElbow: [0, 0, 0], rElbow: [0, 0, 0], lHip: [0, 0, 3], rHip: [0, 0, -3], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [10, 0, 0], rAnkle: [10, 0, 0] } };
const gx42b: PoseKey = { root: { y: 0.98, rx: 140 }, j: { lShoulder: [-172, 0, 6], rShoulder: [-172, 0, -6], lElbow: [0, 0, 0], rElbow: [0, 0, 0], lHip: [-100, 0, 3], rHip: [-100, 0, -3], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [10, 0, 0], rAnkle: [10, 0, 0], neck: [15, 0, 0] } };
const gx43a: PoseKey = { root: { y: 0.36, rx: 90, z: 0 }, j: { lShoulder: [-90, 0, 6], rShoulder: [-90, 0, -6], lElbow: [-90, 0, 0], rElbow: [-90, 0, 0], lHip: [0, 0, 3], rHip: [0, 0, -3], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [10, 0, 0], rAnkle: [10, 0, 0] } };
const gx43b: PoseKey = { root: { y: 0.37, rx: 89, z: -0.08 }, j: { lShoulder: [-102, 0, 6], rShoulder: [-102, 0, -6], lElbow: [-80, 0, 0], rElbow: [-80, 0, 0], lHip: [0, 0, 3], rHip: [0, 0, -3], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [10, 0, 0], rAnkle: [10, 0, 0] } };
const gx44a: PoseKey = { root: { y: 0.45, rx: 69, z: 0 }, j: { lShoulder: [-69, 0, 6], rShoulder: [-69, 0, -6], lElbow: [0, 0, 0], rElbow: [0, 0, 0], lHip: [0, 0, 3], rHip: [0, 0, -3], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [40, 0, 0], rAnkle: [40, 0, 0] } };
const gx44b: PoseKey = { root: { y: 0.245, rx: 80.9, z: 0.074 }, j: { lShoulder: [-2.2, 0, 14], rShoulder: [-2.2, 0, -14], lElbow: [-122.5, 0, 0], rElbow: [-122.5, 0, 0], lHip: [0, 0, 3], rHip: [0, 0, -3], lKnee: [0, 0, 0], rKnee: [0, 0, 0], lAnkle: [40, 0, 0], rAnkle: [40, 0, 0] } };

export const FLOOR_CLIPS: Record<string, Clip> = {
  // Crunch
  "GX-10": { base: "floor", view: "side", dur: [0.9, 0.5, 0.9, 0.4], peak: 1, props: ["mat"], keys: [gx10a, gx10b, gx10b, gx10a] },
  // Beinheben liegend
  "GX-11": { base: "floor", view: "side", dur: [1.1, 0.3, 1.2, 0.3], peak: 1, props: ["mat"], keys: [gx11a, gx11b, gx11b, gx11a] },
  // Flutter Kicks / Scheren
  "GX-12": { base: "floor", view: "side", dur: 0.45, peak: 0, props: ["mat"], keys: [gx12a, gx12b] },
  // Reverse Crunch
  "GX-13": { base: "floor", view: "side", dur: [0.9, 0.4, 1, 0.4], peak: 1, props: ["mat"], keys: [gx13a, gx13b, gx13b, gx13a] },
  // Dead Bug (Seiten im Wechsel)
  "GX-14": { base: "floor", view: "three", dur: [1, 0.4, 1, 0.3], peak: 1, mirror: true, props: ["mat"], keys: [gx14a, gx14b, gx14b, gx14a] },
  // Crunch mit senkrechten Beinen
  "GX-15": { base: "floor", view: "side", dur: [0.8, 0.3, 0.8, 0.3], peak: 1, props: ["mat"], keys: [gx15a, gx15b, gx15b, gx15a] },
  // Hollow → V-Up
  "GX-16": { base: "floor", view: "side", dur: [0.8, 0.3, 0.8, 0.4], peak: 1, props: ["mat"], keys: [gx16a, gx16b, gx16b, gx16a] },
  // Russian Twist
  "GX-17": { base: "floor", view: "three", dur: 0.7, peak: 0, props: ["mat"], keys: [gx17a, gx17b] },
  // Knie-Tucks im Sitzen / L-Sitz
  "GX-18": { base: "floor", view: "side", dur: [0.7, 0.7], peak: 1, props: ["mat"], keys: [gx18a, gx18b] },
  // Unterarmstütz mit Body Saw
  "GX-19": { base: "floor", view: "side", dur: 1.2, peak: 1, props: ["mat"], keys: [gx19a, gx19b] },
  // Unterarmstütz mit Armstrecken
  "GX-20": { base: "floor", view: "three", dur: [0.8, 0.5, 0.8, 0.3], peak: 1, mirror: true, props: ["mat"], keys: [gx20a, gx20b, gx20b, gx20a] },
  // Hoher Stütz: Knie zur Brust
  "GX-21": { base: "floor", view: "side", dur: [0.7, 0.3, 0.7, 0.3], peak: 1, props: ["mat"], keys: [gx21a, gx21b, gx21b, gx21a] },
  // Spiderman-Stütz
  "GX-22": { base: "floor", view: "three", dur: [0.6, 0.3, 0.6, 0.3], peak: 1, mirror: true, props: ["mat"], keys: [gx22a, gx22b, gx22b, gx22a] },
  // Hoher Stütz → Pike / Herabschauender Hund
  "GX-23": { base: "floor", view: "side", dur: [1, 0.4, 1, 0.4], peak: 1, props: ["mat"], keys: [gx23a, gx23b, gx23b, gx23a] },
  // Seitstütz mit Hüftheben
  "GX-24": { base: "floor", view: "front", dur: [1, 0.3, 1, 0.3], peak: 1, keys: [gx24a, gx24b, gx24b, gx24a] },
  // Seitstütz mit Beinheben
  "GX-25": { base: "floor", view: "front", dur: [0.9, 0.4, 0.9, 0.3], peak: 1, keys: [gx25a, gx25b, gx25b, gx25a] },
  // Scheibenwischer
  "GX-26": { base: "floor", view: "high", dur: 1.3, peak: 0, props: ["mat"], keys: [gx26a, gx26b] },
  // Liegende Drehdehnung
  "GX-27": { base: "floor", view: "high", dur: [2, 1.2, 2, 1.2], peak: 0, props: ["mat"], keys: [gx27a, gx27a, gx27b, gx27b] },
  // Vierfüßler → Kindhaltung
  "GX-28": { base: "quad", view: "side", dur: [1.4, 1, 1.4, 0.6], peak: 1, props: ["mat"], keys: [gx28a, gx28b, gx28b, gx28a] },
  // Kniender Ausfallschritt (Hüftbeuger)
  "GX-30": { base: "floor", view: "side", dur: [1.4, 1.4, 1.2, 0.6], peak: 1, mirror: true, props: ["mat"], keys: [gx30a, gx30b, gx30b, gx30a] },
  // Grätsche & Pancake
  "GX-31": { base: "longsit", view: "three", dur: [1.6, 1.4, 1.4, 0.8], peak: 1, props: ["mat"], keys: [gx31a, gx31b, gx31b, gx31a] },
  // Schmetterling
  "GX-32": { base: "longsit", view: "front", dur: [1.4, 1.2, 1.4, 0.6], peak: 1, props: ["mat"], keys: [gx32a, gx32b, gx32b, gx32a] },
  // Happy Baby
  "GX-33": { base: "floor", view: "three", dur: 1.2, peak: 0, props: ["mat"], keys: [gx33a, gx33b] },
  // Faszienrolle Oberschenkel
  "GX-34": { base: "floor", view: "side", dur: 1.5, peak: 1, props: ["mat", "rollerThigh"], keys: [gx34a, gx34b] },
  // Faszienrolle Waden
  "GX-35": { base: "longsit", view: "side", dur: 1.5, peak: 1, props: ["mat", "rollerCalf"], keys: [gx35a, gx35b] },
  // Faszienrolle oberer Rücken
  "GX-36": { base: "floor", view: "side", dur: 1.6, peak: 1, props: ["mat", "rollerBack"], keys: [gx36a, gx36b] },
  // Brustwirbelsäule über die Rolle
  "GX-37": { base: "floor", view: "side", dur: [1.4, 1.2, 1.4, 0.6], peak: 1, props: ["mat", "rollerBack"], keys: [gx37a, gx37b, gx37b, gx37a] },
  // Faszienrolle Gesäß
  "GX-38": { base: "floor", view: "side", dur: 1.4, peak: 1, props: ["mat", "rollerUnder"], keys: [gx38a, gx38b] },
  // TRX-Rudern
  "GX-39": { base: "stand", view: "side", dur: [0.9, 0.4, 1, 0.4], peak: 1, ground: true, props: ["strapsHands"], keys: [gx39a, gx39b, gx39b, gx39a] },
  // TRX-Brustdrücken
  "GX-40": { base: "stand", view: "side", dur: [0.9, 0.4, 1, 0.4], peak: 1, ground: true, props: ["strapsBack"], keys: [gx40a, gx40b, gx40b, gx40a] },
  // TRX: Knie zur Brust (Füße in den Schlaufen)
  "GX-41": { base: "floor", view: "side", dur: [0.7, 0.3, 0.7, 0.3], peak: 1, props: ["mat", "strapsFeet"], keys: [gx41a, gx41b, gx41b, gx41a] },
  // TRX-Pike
  "GX-42": { base: "floor", view: "side", dur: [1, 0.4, 1, 0.4], peak: 1, props: ["mat", "strapsFeet"], keys: [gx42a, gx42b, gx42b, gx42a] },
  // TRX-Unterarmstütz
  "GX-43": { base: "floor", view: "side", dur: 1.2, peak: 1, props: ["mat", "strapsFeet"], keys: [gx43a, gx43b] },
  // Liegestütz
  "GX-44": { base: "floor", view: "side", dur: [0.9, 0.2, 0.9, 0.3], peak: 1, props: ["mat"], keys: [gx44a, gx44b, gx44b, gx44a] },
};
