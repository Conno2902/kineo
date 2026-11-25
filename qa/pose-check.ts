// Prüft die Bewegungs-Clips rechnerisch (ohne Grafik): Bodenkontakt, Handpositionen, Durchdringung.
import * as THREE from "three";
import { applyPose, buildRig, mirrorPose } from "../src/components/mannequin/rig";
import { CLIPS, clipFor, fullKeys } from "../src/components/mannequin/clips";

const m = new THREE.MeshBasicMaterial();
const scene = new THREE.Scene();
const rig = buildRig(m);
scene.add(rig.root);
const w = (o: THREE.Object3D, local = new THREE.Vector3()) => o.localToWorld(local.clone());
const issues: string[] = [];
/** Clips mit Flugphase (Sprünge): schwebende Füße sind dort gewollt. */
const AIRBORNE = new Set(["SX-15", "SX-56", "SX-57", "SX-58", "SX-60"]);
const report: string[] = [];

for (const [id, clip0] of Object.entries(CLIPS)) {
  for (const seated of [false, true]) {
    const r = clipFor(id, seated); if (!r) continue;
    if (seated && r.clip.base === clip0.base) continue;
    const keys = fullKeys(r.clip, r.base, seated && clip0.base === "stand");
    const all = r.clip.mirror ? [...keys, ...keys.map(mirrorPose)] : keys;
    all.forEach((p, k) => {
      applyPose(rig, p, !!r.clip.ground);
      const tag = `${id}${seated ? " (Sitz)" : ""} Pose ${k}`;
      const feet = rig.footPoints.map((f) => w(f));
      const minY = Math.min(...feet.map((v) => v.y));
      const handL = w(rig.handL, new THREE.Vector3(0, -0.06, 0)), handR = w(rig.handR, new THREE.Vector3(0, -0.06, 0));
      const chest = w(rig.chestMesh), head = w(rig.joints.head, new THREE.Vector3(0, 0.1, 0));
      const pelvis = w(rig.root);
      if (minY < -0.03) issues.push(`${tag}: Fuß unter dem Boden (${minY.toFixed(2)})`);
      const props = r.clip.props ?? [];
      // Stufe: Fußballen auf der Kante (Fersen dürfen darunter absinken); Füße auf dem Stuhl (Liegestütz erhöht) bzw. Hängen an der Stange
      const onStep = props.includes("step") && minY > 0.08 && minY < 0.2;
      const supported = props.includes("chairBehind") && r.clip.ground !== true || (props.includes("pullbar") && minY < 0.6 || props.includes("pullbarHigh") && minY < 0.8);
      // Welle 13: Sprünge (Flugphase), Füße auf Box/Stufe, Geräte (Rad, Crosstrainer), Handstand an der Wand, Sitzen am Boden (L-Sitz)
      const onBox = props.includes("step") && minY < 0.37;
      const device = props.some((q) => q === "bike" || q === "crosstrainer" || q === "wall" || q === "ballBack");
      const air = AIRBORNE.has(id) || id === "SX-71";
      if (r.clip.base === "stand" && !seated && minY > 0.03 && !onStep && !supported && !onBox && !device && !air) issues.push(`${tag}: Füße schweben (${minY.toFixed(2)})`);
      for (const [n, h] of [["linke Hand", handL], ["rechte Hand", handR]] as const) {
        const d = new THREE.Vector2(h.x - chest.x, h.z - chest.z).length();
        if (Math.abs(h.y - chest.y) < 0.12 && d < 0.1) issues.push(`${tag}: ${n} im Brustkorb`);
        if (h.y < -0.02) issues.push(`${tag}: ${n} unter dem Boden`);
        const dh = h.distanceTo(head);
        if (dh < 0.06) issues.push(`${tag}: ${n} im Kopf`);
      }
      if (k === (r.clip.peak ?? 1) || k === 0) report.push(`${tag}: Becken y ${pelvis.y.toFixed(2)} z ${pelvis.z.toFixed(2)} | Füße min ${minY.toFixed(2)} | Hand L (${handL.x.toFixed(2)},${handL.y.toFixed(2)},${handL.z.toFixed(2)}) R (${handR.x.toFixed(2)},${handR.y.toFixed(2)},${handR.z.toFixed(2)}) | Kopf (${head.x.toFixed(2)},${head.y.toFixed(2)},${head.z.toFixed(2)})`);
    });
  }
}
const ex = (id: string, k: number, seated = false) => { const r = clipFor(id, seated)!; const p = fullKeys(r.clip, r.base, false)[k]; applyPose(rig, p, !!r.clip.ground); };
// Zielpositionen einzelner Übungen
ex("EX-016", 0); { const h = w(rig.handL, new THREE.Vector3(0, -0.06, 0)); const hd = w(rig.joints.head, new THREE.Vector3(0, 0.1, 0)); report.push(`CHECK EX-016 Hand–Hinterkopf ${h.distanceTo(hd).toFixed(2)} (Ziel < 0.16)`); }
ex("EX-033", 1); { const h = w(rig.handL, new THREE.Vector3(0, -0.06, 0)); const f = w(rig.joints.lAnkle); report.push(`CHECK EX-033 Hand–Knöchel ${h.distanceTo(f).toFixed(2)} (Ziel < 0.15)`); }
ex("EX-034", 1); { const a = w(rig.joints.lAnkle); const k = w(rig.joints.rKnee); report.push(`CHECK EX-034 Knöchel–Knie ${a.distanceTo(k).toFixed(2)} (Ziel < 0.18)`); }
ex("EX-007", 2); { const p = w(rig.root); const f = w(rig.joints.lAnkle); report.push(`CHECK EX-007 Stand: Becken z ${p.z.toFixed(2)} Knöchel z ${f.z.toFixed(2)} y ${f.y.toFixed(2)}`); }
ex("EX-022", 1); { const h = w(rig.handL, new THREE.Vector3(0, -0.06, 0)); const s = w(rig.joints.lShoulder); report.push(`CHECK EX-022 Hand über Schulter ${(h.y - s.y).toFixed(2)}`); }
ex("EX-043", 0); { const h = w(rig.handL, new THREE.Vector3(0, -0.06, 0)); const kn = w(rig.joints.lKnee); report.push(`CHECK EX-043 Hand y ${h.y.toFixed(2)} Knie y ${kn.y.toFixed(2)} (Ziel ≈ 0.05)`); }
ex("EX-044", 0); { const h = w(rig.handL, new THREE.Vector3(0, -0.06, 0)); const p = w(rig.root); const hl = w(rig.joints.lAnkle); report.push(`CHECK EX-044 Becken y ${p.y.toFixed(2)} Hand y ${h.y.toFixed(2)} Ferse y ${hl.y.toFixed(2)}`); }
ex("EX-023", 0); { const h = w(rig.handL, new THREE.Vector3(0, -0.06, 0)); report.push(`CHECK EX-023 Wand bei z ${h.z.toFixed(2)} Hand y ${h.y.toFixed(2)}`); }
ex("EX-023", 1); { const h = w(rig.handL, new THREE.Vector3(0, -0.06, 0)); report.push(`CHECK EX-023b Hand z ${h.z.toFixed(2)} y ${h.y.toFixed(2)}`); }
ex("EX-015", 0); { const h = w(rig.handL, new THREE.Vector3(0, -0.06, 0)); const e = w(rig.joints.lElbow); report.push(`CHECK EX-015 Ellbogen (${e.x.toFixed(2)},${e.y.toFixed(2)},${e.z.toFixed(2)}) Hand (${h.x.toFixed(2)},${h.y.toFixed(2)},${h.z.toFixed(2)})`); }
for (const s of report) console.log(s);
console.log(issues.length ? `\nAUFFÄLLIG (${issues.length}):\n` + issues.join("\n") : "\nKeine Auffälligkeiten");
