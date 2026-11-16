// Bildauftrag: Welche Übungen haben noch kein echtes Foto? Aufruf: bun qa/photo-list.ts [--json]
// Je Übung zwei Fotos: Startposition (<datei>.webp) und Endposition (<datei>-b.webp). Neue Fotos werden automatisch
// eingebunden (import.meta.glob) und haben Vorrang vor den 3D-Standbildern in src/assets/gym3d bzw. src/assets/office3d.
//
// Bildstil (passend zu den vorhandenen Fotos, siehe z. B. src/assets/gym/g-01.webp und src/assets/office/ox-004.webp):
// STUDIO  720 × 535 px, WebP. Fotorealistisch, dunkles, edles Fitnessstudio: schwarze Wände, schwarzes Rack, Hantelablagen,
//         warme senkrechte Lichtleisten, dunkler Gummiboden. Immer derselbe Sportler: ca. 30–35 Jahre, kurze dunkle Haare,
//         kurzer Bart, schwarzes enges T-Shirt, schwarze Shorts, schwarze Sneaker. Ganzkörper, meist seitlich, Kamera auf
//         Hüfthöhe, keine Schrift, kein Logo, keine weiteren Personen. Bodenübungen auf einer schwarzen Matte.
// BÜRO    800 × 600 px, WebP. Fotorealistisch, helles, ruhiges Büro: weiße Wände, helles Holzparkett, großes Fenster links,
//         Grünpflanzen, Sideboard aus hellem Holz. Derselbe Mann: graues T-Shirt, dunkelgraue Jogginghose, weiße Sneaker.
//         Ganzkörper, seitlich oder schräg, Stuhl/Schreibtisch/Wand nur, wenn die Übung sie braucht.
// Start- und Endbild: gleiche Kamera, gleicher Bildausschnitt, nur die Körperposition ändert sich.
import { existsSync } from "node:fs";
import { GYM, GEQUIP_LABEL, PATTERN_LABEL } from "../src/data/gym";
import { EXERCISES } from "../src/data/movelet";

const gymFile = (id: string) => id.toLowerCase();
const officeFile = (id: string) => id.toLowerCase().replace("ex-", "ox-");
const has = (dir: string, f: string) => existsSync(`src/assets/${dir}/${f}.webp`) && existsSync(`src/assets/${dir}/${f}-b.webp`);

const gym = GYM.filter((g) => !has("gym", gymFile(g.id))).map((g) => ({
  bereich: "studio", id: g.id, dateien: [`src/assets/gym/${gymFile(g.id)}.webp`, `src/assets/gym/${gymFile(g.id)}-b.webp`],
  name: g.de, en: g.en, geraete: g.equip.map((q) => GEQUIP_LABEL[q][0]).join(", "), muster: PATTERN_LABEL[g.pattern][0], hinweis: g.cueDe,
}));
const office = EXERCISES.filter((e) => !has("office", officeFile(e.id))).map((e) => ({
  bereich: "buero", id: e.id, dateien: [`src/assets/office/${officeFile(e.id)}.webp`, `src/assets/office/${officeFile(e.id)}-b.webp`],
  name: e.de, en: e.en, position: e.pos.join("/"), hilfsmittel: e.req.join(", ") || "keine", hinweis: e.cue, schritte: e.steps.join(" "),
}));

if (process.argv.includes("--json")) console.log(JSON.stringify([...gym, ...office], null, 1));
else {
  console.log(`Fehlende Fotos: Studio ${gym.length} · Büro ${office.length} Übungen (je 2 Bilder = ${2 * (gym.length + office.length)} Bilder)\n`);
  for (const x of [...gym, ...office]) console.log(`${x.id} | ${x.name} (${x.en}) | ${"geraete" in x ? x.geraete : `Position ${x.position}, ${x.hilfsmittel}`} | ${x.hinweis}${"schritte" in x ? ` | ${x.schritte}` : ""}`);
}
