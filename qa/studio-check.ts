// Welle 13 – Studio: findet falsche Zuordnungen zwischen Übung und Darstellung (wie qa/visual-check.ts fürs Büro), jetzt als Fehler.
// Prüft je Studio-Übung (alle 310): gezeigtes Bild (Foto oder 3D), Hilfsmittel ↔ Requisiten, Haltung laut Name ↔ Haltung der 3D-Figur,
// komplexe Abläufe ↔ Phasen, einseitig ↔ Seitenangabe, Vorschaubild passt zur aktuellen 3D-Bewegung, Takt plausibel.
// Aufruf: bun qa/studio-check.ts [--list]   (Exit-Code 1 bei Fehlern)
import { existsSync, readdirSync, readFileSync } from "node:fs";
import * as THREE from "three";
import { GYM, sideMode, visualClip, type GEquip, type GymEx } from "../src/data/gym";
import { GYM_ONE_SIDED, GYM_PHASES, gymRepSecs, gymTempo } from "../src/data/gym-flow";
import { clipFor, fullKeys, type Prop } from "../src/components/mannequin/clips";
import { applyPose, buildRig } from "../src/components/mannequin/rig";

const LIST = process.argv.includes("--list");
let ok = 0;
const fails: string[] = [];
const check = (cond: boolean, msg: string) => { if (cond) ok++; else fails.push(msg); };

const rig = buildRig(new THREE.MeshBasicMaterial());
new THREE.Scene().add(rig.root);
const w = (o: THREE.Object3D, local = new THREE.Vector3()) => o.localToWorld(local.clone());

/** Hilfsmittel, die in 3D sichtbar sein müssen, und die Requisiten, die sie zeigen. */
const GE_PROPS: Partial<Record<GEquip, Prop[]>> = {
  kettlebell: ["kettlebell", "kettlebellL"], klimmzug: ["pullbar", "pullbarHigh"], kurzhantel: ["dumbbells", "dumbbellL"],
  schlinge: ["strapsHands", "strapsBack", "strapsFeet", "strapsFootR", "strapsFeetFront", "strapsFeetSide", "strapHandL"],
  band: ["band", "anchorBand", "footBand", "backBand", "anchorHigh", "anchorHighL", "anchorSide", "bandFootL", "pullBand"],
  miniband: ["miniband", "minibandAnkles", "minibandFeet"], rolle: ["roller", "rollerThigh", "rollerCalf", "rollerBack", "rollerUnder"],
  box: ["step"], pezziball: ["ballArms", "ballShins", "ballBack"], bank: ["bench", "benchSide", "benchBack", "benchFront", "step"],
  bike: ["bike"], crosstrainer: ["crosstrainer"], stepper: ["step"], maschine: ["bench", "benchSide", "benchBack", "benchFront", "chair", "pullbar", "step", "anchorHigh"],
};
type Posture = "stehen" | "sitzen" | "knien" | "boden" | "haengen" | "kopfueber";
/** Haltung laut Name/Hinweis (Reihenfolge wichtig: „Kniender Crunch“ ist kniend, nicht liegend). */
const TEXT_POSTURE: [RegExp, Posture[]][] = [
  [/Handstand|Kopfstand/, ["kopfueber"]],
  [/Dragon/, ["kopfueber", "boden"]],
  [/kniend|Kniestand|Vierfüßler|Kindhaltung|Welpen|Froschhaltung|Taube|Faden einfädeln|auf den Knien|Katze|Frosch-Schaukeln|Rollout auf dem/, ["knien", "boden"]],
  [/Hängen|hängend|Hängendes|Toes to Bar|Klimmzug/, ["haengen"]],
  [/sitzend|im Sitzen|L-Sitz|Grätsche|Schmetterling|Rudergerät|BikeErg|Air Bike|Pancake/, ["sitzen"]],
  [/[Ii]m Stand\b|stehend/, ["stehen"]],
  [/Rückenlage|\bliegend|\bLiegend|im Liegen|Bauchlage|Crunch|Sit-up|Dead Bug|Glute Bridge|Hüftheben|Hollow|Superman|Scheibenwischer|Flutter|Scheren|Kobra|Clamshell|Stütz(?!e)|Plank|Bergsteiger|Jackknife|Pike|Up-Downs|Rollout|Body Saw|Beinsenken|V-Ups|Fersen-Tippen/, ["boden"]],
];
function posture(clipId: string, k: number): Posture {
  const r = clipFor(clipId, false)!; const p = fullKeys(r.clip, r.base, false)[Math.min(k, r.clip.keys.length - 1)];
  applyPose(rig, p, !!r.clip.ground);
  const pelvis = w(rig.root), head = w(rig.joints.head, new THREE.Vector3(0, 0.1, 0));
  const feet = Math.min(...rig.footPoints.map((f) => w(f).y));
  const knee = Math.min(w(rig.joints.lKnee).y, w(rig.joints.rKnee).y);
  const hand = Math.max(w(rig.handL).y, w(rig.handR).y);
  const v = head.clone().sub(pelvis); const tilt = THREE.MathUtils.radToDeg(Math.acos(Math.max(-1, Math.min(1, v.y / Math.max(1e-6, v.length())))));
  const props = r.clip.props ?? [];
  if (props.includes("bike")) return "sitzen";
  if (head.y < pelvis.y - 0.25) return "kopfueber";
  if (feet > 0.15 && hand > 1.7) return "haengen";
  if (tilt > 50) return "boden";
  if (pelvis.y < 0.25) return "sitzen";
  if (knee < 0.15) return "knien";
  if (pelvis.y < 0.62) return "sitzen";
  return "stehen";
}
const COMPLEX = /Snatch|Reißen|Clean|Umsetzen|Burpee|Man Maker|Devil Press|Squat Thrust|Atomic|Up-Downs|Thruster|Turkish|Hollow-Superman/i;

const photos = new Set(readdirSync("src/assets/gym").map((f) => f.replace(/\.webp$/, "")));
const hasPhoto = (g: GymEx) => photos.has(g.id.toLowerCase()) && photos.has(`${g.id.toLowerCase()}-b`);
const STILLS: Record<string, string> = existsSync("qa/gym-stills.json") ? JSON.parse(readFileSync("qa/gym-stills.json", "utf8")) : {};
/** Bewegungsgate wie im Büro (tools/photo-motion-gym.py): stärkste Zelle des 8x6-Rasters. */
const MOTION: Record<string, { mean: number; cell: number; moving: boolean }> =
  existsSync("qa/photo-motion-gym.json") ? JSON.parse(readFileSync("qa/photo-motion-gym.json", "utf8")) : {};
const rows: string[] = [];
let shown3d = 0, shownPhoto = 0;
for (const g of GYM) {
  const text = `${g.de} ${g.cueDe}`;
  const tempo = gymTempo(g);
  // Takt plausibel
  if (tempo.kind === "reps") {
    const rs = gymRepSecs(tempo);
    check(rs >= 1.5 && rs <= 8, `${g.id} ${g.de}: ${rs} s je Wiederholung unplausibel (1,5–8 s)`);
    check(g.unit !== "sek" && g.unit !== "m", `${g.id} ${g.de}: Wiederholungs-Takt, aber Einheit ${g.unit}`);
  }
  if (tempo.kind === "hold") check(g.unit === "sek", `${g.id} ${g.de}: Halten ohne Sekunden-Einheit`);
  // Seiten
  if (GYM_ONE_SIDED.test(g.de)) check(sideMode(g.id) != null, `${g.id} ${g.de}: einseitig, aber ohne Seitenangabe`);
  // Komplexe Abläufe brauchen Phasen
  if (COMPLEX.test(g.de)) {
    const ph = GYM_PHASES[g.id];
    check(!!ph && ph.length >= 2 && Math.abs(ph.reduce((a, x) => a + x.share, 0) - 1) < 0.011, `${g.id} ${g.de}: komplexer Ablauf ohne vollständige Phasen`);
  }
  if (hasPhoto(g)) {
    const mo = MOTION[g.id];
    if (mo) check(mo.moving, `${g.id} ${g.de}: Bildpaar ohne sichtbare Bewegung (stärkste Zelle ${mo.cell})`);
    shownPhoto++; rows.push(`${g.id} | ${g.de} | Foto`); continue;
  }
  shown3d++;
  const cid = visualClip(g); const r = clipFor(cid, false);
  check(!!r, `${g.id} ${g.de}: keine 3D-Bewegung (${cid})`);
  if (!r) continue;
  const props = r.clip.props ?? [];
  for (const q of g.equip) { const need = GE_PROPS[q]; if (need) check(need.some((p) => props.includes(p)), `${g.id} ${g.de}: 3D (${cid}) zeigt Hilfsmittel „${q}“ nicht`); }
  // Haltung: Ausgangspose der Figur ↔ Name
  const exp = TEXT_POSTURE.find(([re]) => re.test(text))?.[1];
  const pos0 = posture(cid, 0);
  const all = r.clip.keys.map((_, k) => posture(cid, k));
  if (exp) check(all.some((p) => exp.includes(p)), `${g.id} ${g.de}: 3D (${cid}) zeigt „${[...new Set(all)].join("/")}“, verlangt ${exp.join("/")}`);
  if (COMPLEX.test(g.de)) check(new Set(r.clip.keys.map((k) => JSON.stringify(k))).size >= 3, `${g.id} ${g.de}: 3D zeigt nur eine Einzelbewegung (${cid})`);
  // Einseitig: die Figur muss eine Seite zeigen können (gespiegelte bzw. asymmetrische Bewegung)
  if (sideMode(g.id)) {
    const mir = (v?: number[]) => (v ? [v[0], -v[1], -v[2]] : [0, 0, 0]);
    const same = (a?: number[], b?: number[]) => JSON.stringify(a ?? [0, 0, 0]) === JSON.stringify(b ?? [0, 0, 0]);
    const asym = r.clip.keys.some((k) => {
      const j = (k.j ?? {}) as Record<string, number[] | undefined>; const rt = k.root ?? {};
      if ((rt.x ?? 0) !== 0 || (rt.ry ?? 0) !== 0 || (rt.rz ?? 0) !== 0) return true;
      if (["spine", "chest", "neck", "head"].some((n) => (j[n]?.[1] ?? 0) !== 0 || (j[n]?.[2] ?? 0) !== 0)) return true;
      return ["Hip", "Knee", "Ankle", "Shoulder", "Elbow", "Wrist", "Clav"].some((n) => !same(j["l" + n], mir(j["r" + n])) && !(j["l" + n] == null && j["r" + n] == null));
    });
    check(!!r.clip.mirror || asym || !!(r.clip.props ?? []).some((p) => p.endsWith("L") || p.endsWith("R")), `${g.id} ${g.de}: einseitig, 3D-Bewegung ist beidseitig gleich (${cid})`);
  }
  // Vorschaubild: die 3D-Standbilder sind entfernt (alle Studio-Übungen haben Fotos) – kein
  // Studio-Vorschaubild mehr nötig. Die Herkunftsprüfung gilt nur noch, solange es Bilder gibt.
  const id = g.id.toLowerCase();
  if (existsSync(`src/assets/gym3d-p/${id}.webp`)) {
    if (STILLS[g.id]) check(STILLS[g.id] === cid, `${g.id} ${g.de}: Vorschaubild zeigt ${STILLS[g.id]}, Bewegung ist ${cid} – neu rendern`);
  }
  rows.push(`${g.id} | ${g.de} | 3D ${cid} (${pos0}) | ${props.join(",") || "–"}`);
}
console.log(`Studio: ${GYM.length} Übungen · Foto ${shownPhoto} · 3D ${shown3d}`);
if (LIST) rows.forEach((r) => console.log(r));
if (fails.length) { console.log(`\nFEHLER (${fails.length}):\n` + fails.join("\n")); console.log(`\n${ok} Prüfungen bestanden, ${fails.length} Fehler`); process.exit(1); }
console.log(`OK – ${ok} Prüfungen, 0 Fehler`);
