// Welle 12 – Findet falsche Zuordnungen zwischen Übung und Darstellung: Foto, 3D-Bewegung, Name, Schritte, Hinweise.
// Prüft je Büro-Übung (alle 138) und Studio-Übung (alle 310, Studio nur als Bericht):
//   Position (Sitzen/Stehen/Boden), Hilfsmittel (verlangt ↔ gezeigt), Seiten (einseitig ↔ Seitenangabe ↔ gespiegelte Animation),
//   geliehene Bewegungen, Foto-Fehler, Tempo/Wiederholungen plausibel, Phasen vollständig.
// Aufruf: bun qa/visual-check.ts [--list]   (Exit-Code 1 bei Fehlern im Büro-Teil)
import { existsSync, readdirSync } from "node:fs";
import { EXERCISES, type Equip } from "../src/data/movelet";
import { GYM, type GEquip } from "../src/data/gym";
import { CLIPS, CLIP_ALIAS, SEATED_OK, clipFor, type Prop } from "../src/components/mannequin/clips";
import { PHOTO_META, photoFits } from "../src/data/visual-meta";
import { FLOW, ONE_SIDED_HINT, flowOf, planFlow, repSecs } from "../src/data/exercise-flow";

const LIST = process.argv.includes("--list");
let ok = 0;
const fails: string[] = [];
const notes: string[] = [];
const check = (cond: boolean, msg: string) => { if (cond) ok++; else fails.push(msg); };

const EQUIP_PROPS: Record<Equip, Prop[]> = {
  stuhl: ["chair", "chairBehind", "chairFront"], tisch: ["desk", "deskLow", "deskSide"], wand: ["wall", "wallBack", "door", "doorSide", "anchorBand"],
  band: ["band", "anchorBand", "footBand", "backBand"], hantel: ["dumbbells"], matte: ["mat"], rolle: ["roller", "rollerThigh", "rollerCalf", "rollerBack", "rollerUnder"],
  ball: [], treppe: ["step"], kettlebell: ["kettlebell", "kettlebellL"], klimmzug: ["pullbar"], miniband: ["miniband", "band"],
};
const TEXT_EQUIP: [RegExp, Equip[]][] = [
  [/Stuhl|Sitzfläche|Stuhlkante|Stuhllehne|Lehne/, ["stuhl"]], [/Tisch|Schreibtisch|Tischkante|Tischplatte/, ["tisch", "wand"]], [/Türrahmen|Rahmen|an die Wand|Rücken an die Wand|Wand,/, ["wand"]],
  [/Matte/, ["matte"]], [/Faszienrolle|Rolle unter/, ["rolle"]], [/Stufe|Treppe|Geländer|Stockwerk/, ["treppe"]], [/Kettlebell/, ["kettlebell"]], [/Stange|Türreck/, ["klimmzug"]],
  [/Mini-Band/, ["miniband"]], [/\bBand\b|Bandmitte/, ["band", "miniband"]], [/Hantel/, ["hantel"]],
];
const office = (id: string) => id.toLowerCase().replace("ex-", "ox-");
const photoFiles = new Set(readdirSync("src/assets/office").map((f) => f.replace(/\.webp$/, "")));
const hasPhoto = (id: string) => photoFiles.has(office(id)) && photoFiles.has(`${office(id)}-b`);
const has3dStill = (id: string) => existsSync(`src/assets/office3d-p/${office(id)}.webp`) && existsSync(`src/assets/office3d-p/${office(id)}-b.webp`);

const rows: string[] = [];
let photoShown = 0, threeShown = 0, aliasCount = 0, photoOff = 0, photoPosSwap = 0;
for (const ex of EXERCISES) {
  const text = `${ex.de} ${ex.cue} ${ex.steps.join(" ")}`;
  const flow = flowOf(ex);
  // 1) Daten in sich: Text verlangt ein Hilfsmittel → als Hilfsmittel oder Stütze (balance) hinterlegt
  for (const [re, eqs] of TEXT_EQUIP) {
    if (!re.test(text)) continue;
    const covered = eqs.some((q) => ex.req.includes(q)) || (eqs.includes("tisch") || eqs.includes("wand") ? !!ex.balance : false) || (eqs.includes("stuhl") && (!!ex.chair || ex.pos.includes("S")));
    check(covered, `${ex.id} ${ex.de}: Text nennt ${eqs[0]}, Übung verlangt es nicht (req ${ex.req.join(",") || "–"}${ex.balance ? ", Stütze" : ""})`);
  }
  // 2) Foto: Metadaten vorhanden, Position und Hilfsmittel passen, Fehler → nicht gezeigt
  if (hasPhoto(ex.id)) {
    const meta = PHOTO_META[ex.id];
    check(!!meta, `${ex.id}: Foto ohne Bildprüfung (PHOTO_META fehlt)`);
    if (meta) {
      check(ex.pos.includes(meta.pos), `${ex.id}: Foto zeigt Position ${meta.pos}, Übung erlaubt ${ex.pos.join("/")}`);
      for (const q of ex.req) check(meta.props.includes(q), `${ex.id}: Foto zeigt Hilfsmittel „${q}“ nicht`);
      if (meta.issue) { photoOff++; check(!photoFits(ex.id, meta.pos === "S"), `${ex.id}: Foto mit Fehler wird trotzdem gezeigt`); }
      if (ex.pos.includes("S") && ex.pos.includes("St")) photoPosSwap++;
    }
  }
  // 3) 3D-Bewegung: vorhanden, Grundhaltung passt zur Position, Requisiten decken Hilfsmittel, Sitz-Variante
  const own = !!CLIPS[ex.id]; const alias = CLIP_ALIAS[ex.id];
  if (alias) aliasCount++;
  const r = clipFor(ex.id, false);
  check(!!r, `${ex.id}: keine 3D-Bewegung`);
  if (r) {
    const c = r.clip; const props = c.props ?? [];
    // Grundhaltung → Position; Stütz/Knien auf der Matte zählt als Boden, Stütz am Stuhl (Dips) als Sitzposition
    const basePos = c.base === "sit" ? "S" : c.base !== "stand" || props.includes("mat") ? "B" : props.includes("chair") && !ex.pos.includes("St") ? "S" : "St";
    check(ex.pos.includes(basePos as "S"), `${ex.id} ${ex.de}: 3D-Grundhaltung ${c.base}, Übung verlangt ${ex.pos.join("/")}`);
    if (ex.pos.includes("S") && c.base === "stand") check(SEATED_OK.has(own ? ex.id : alias ?? ex.id) || !ex.pos.includes("St") , `${ex.id} ${ex.de}: im Sitzen erlaubt, 3D zeigt nur Stehen`);
    for (const q of ex.req) check(EQUIP_PROPS[q].some((p) => props.includes(p)), `${ex.id} ${ex.de}: 3D zeigt Hilfsmittel „${q}“ nicht (${props.join(",") || "keine Requisiten"})`);
    if (alias) {
      const a = CLIPS[alias];
      check(!!a && a.base === c.base, `${ex.id}: geliehene Bewegung ${alias} mit anderer Grundhaltung`);
    }
    // gespiegelte Animation ↔ Seitenmodell
    if (c.mirror) check(flow.side !== "beide", `${ex.id} ${ex.de}: 3D wechselt die Seite, Ablauf sagt „beidseitig“`);
    // Phasen zeigen auf vorhandene Schlüsselposen
    for (const ph of flow.phases ?? []) if (ph.pose != null) check(ph.pose < c.keys.length, `${ex.id}: Phase „${ph.de}“ verweist auf Pose ${ph.pose}, Clip hat ${c.keys.length}`);
  }
  // 4) Seiten: einseitige Übung braucht Seitenangabe
  const oneSided = !!ex.bilateral || ONE_SIDED_HINT.test(ex.steps.join(" "));
  check(!oneSided || flow.side !== "beide", `${ex.id} ${ex.de}: einseitig, aber ohne Seitenangabe`);
  check(!!FLOW[ex.id], `${ex.id}: kein Ablauf hinterlegt`);
  // 5) Tempo und Wiederholungen plausibel (bei der Standarddauer)
  const plan = planFlow(ex, ex.secs);
  if (flow.kind === "reps") {
    const rs = repSecs(flow);
    const [lo, hi] = flow.unit === "atem" ? [4, 18] : flow.unit === "kreis" ? [1.2, 6] : flow.phases ? [3, 20] : ex.int === 3 ? [0.8, 6] : [1.2, 14];
    check(rs >= lo && rs <= hi, `${ex.id} ${ex.de}: ${rs} s je Wiederholung unplausibel (${lo}–${hi} s)`);
    const strength = /Kräftigung/.test(ex.cat) && ex.int < 3 && flow.unit == null;
    if (strength) check(rs >= 3 || ex.motion === "march", `${ex.id} ${ex.de}: Kräftigung mit ${rs} s je Wiederholung zu schnell (kontrolliert ≥ 3 s)`);
    check(plan.reps >= 2 || flow.unit === "atem" || rs >= 8, `${ex.id} ${ex.de}: nur ${plan.reps} Wiederholung(en) in ${ex.secs} s`);
    if (flow.side === "wechsel") check(plan.reps % 2 === 0, `${ex.id}: Wechsel mit ungerader Zahl (${plan.reps})`);
  }
  if (flow.kind === "hold" && flow.side === "nacheinander") check(ex.secs / 2 >= 10, `${ex.id} ${ex.de}: nur ${ex.secs / 2} s je Seite gehalten (mind. 10 s)`);
  if (flow.phases) {
    const sum = flow.phases.reduce((a, p) => a + p.share, 0);
    check(Math.abs(sum - 1) < 0.011, `${ex.id}: Phasenanteile ergeben ${sum.toFixed(2)}`);
    check(flow.phases.length >= 2 && flow.phases.length <= 5, `${ex.id}: ${flow.phases.length} Phasen (2–5)`);
  }
  // Was wird gezeigt?
  const shown = photoFits(ex.id, ex.pos[0] === "S") && hasPhoto(ex.id) ? "Foto" : "3D";
  if (shown === "Foto") photoShown++; else threeShown++;
  if (!hasPhoto(ex.id)) check(has3dStill(ex.id), `${ex.id}: weder Foto noch 3D-Vorschaubild`);
  rows.push(`${ex.id} | ${ex.de} | ${shown}${alias ? ` (Bewegung von ${alias})` : own ? "" : ""} | ${ex.pos.join("/")}${ex.req.length ? " · " + ex.req.join(", ") : ""} | ${flow.side}${flow.kind === "reps" ? ` · ${plan.reps}× ${repSecs(flow)} s` : ` · ${flow.kind}`}`);
}

// Studio: Bericht (Hilfsmittel ↔ Requisiten der geliehenen Bewegung, Position)
const GE_PROPS: Partial<Record<GEquip, Prop[]>> = { kettlebell: ["kettlebell", "kettlebellL"], klimmzug: ["pullbar"], schlinge: ["strapsHands", "strapsBack", "strapsFeet"], band: ["band", "anchorBand", "footBand", "backBand"], miniband: ["miniband"], rolle: ["roller", "rollerThigh", "rollerCalf", "rollerBack", "rollerUnder"], box: ["step"], kurzhantel: ["dumbbells", "kettlebell", "kettlebellL"] };
const gymPhoto = new Set(readdirSync("src/assets/gym").map((f) => f.replace(/\.webp$/, "")));
const gymIssues: string[] = [];
let gymWithPhoto = 0;
for (const g of GYM) {
  const photo = gymPhoto.has(g.id.toLowerCase()) && gymPhoto.has(`${g.id.toLowerCase()}-b`);
  if (photo) { gymWithPhoto++; continue; }
  const r = g.clip ? clipFor(g.clip, false) : null;
  if (!r) { gymIssues.push(`${g.id} ${g.de}: keine Bewegung`); continue; }
  const props = r.clip.props ?? [];
  for (const q of g.equip) { const need = GE_PROPS[q]; if (need && !need.some((p) => props.includes(p))) gymIssues.push(`${g.id} ${g.de}: 3D (von ${g.clip}) zeigt „${q}“ nicht`); }
  if (/Burpee|Snatch|Reißen|Man Maker|Jack|Thruster|Clean|Umsetzen/i.test(g.de) && !/EX-110|EX-116|EX-121|EX-088/.test(g.clip ?? "")) gymIssues.push(`${g.id} ${g.de}: Ablauf mit mehreren Phasen, 3D zeigt nur ${g.clip}`);
}

console.log(`Büro: ${EXERCISES.length} Übungen · gezeigt Foto ${photoShown} / 3D ${threeShown} · Fotos mit Bildfehler (→ 3D) ${photoOff} · geliehene 3D-Bewegungen ${aliasCount} · Übungen mit Foto, die sitzend und stehend vorkommen ${photoPosSwap}`);
console.log(`Studio (Bericht): ${GYM.length} Übungen, ${gymWithPhoto} mit Foto, ${GYM.length - gymWithPhoto} mit 3D · Auffälligkeiten ${gymIssues.length}`);
if (LIST) { console.log("\nÜbersicht Büro:"); rows.forEach((r) => console.log(r)); console.log("\nStudio-Auffälligkeiten:"); gymIssues.forEach((r) => console.log(r)); }
for (const n of notes) console.log("Hinweis:", n);
console.log(fails.length ? `\nFEHLER (${fails.length}):\n${fails.join("\n")}` : `\nOK – ${ok} Prüfungen, 0 Fehler`);
process.exit(fails.length ? 1 : 0);
