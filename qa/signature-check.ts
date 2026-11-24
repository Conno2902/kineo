// Welle 6: Bewegungs-Signatur – gleiche Einheit = gleiches Bild, verschiedene Einheiten = verschiedene Bilder, keine ungültigen Werte;
// Volumen-Vergleich. Aufruf: bun qa/signature-check.ts
import { buildSignature, MUSCLE_HUE, REGION_HUE, sigBuero, sigBueroIds, sigStudio } from "../src/lib/signature";
import { EXERCISES } from "../src/data/movelet";
import { GYM } from "../src/data/gym";
import { volumeLike } from "../src/lib/volume-fun";
import { setLang } from "../src/i18n";

let err = 0, n = 0;
const bad = (m: string) => { err++; if (err <= 20) console.log("FEHLER", m); };
let seedNo = 0;
const rnd = (k: number) => { seedNo = (seedNo * 1103515245 + 12345 + k) % 2147483648; return seedNo / 2147483648; };
const at = (k: number) => new Date(Date.UTC(2026, 0, 1) + k * 3_600_000 * 7).toISOString();
const sigs = new Set<string>();
for (let k = 0; k < 400; k++) {
  const ids = Array.from({ length: 2 + Math.floor(rnd(k) * 5) }, (_, j) => EXERCISES[Math.floor(rnd(k + j) * EXERCISES.length)].id);
  const a = sigBueroIds(ids, at(k), 3), b = sigBueroIds(ids, at(k), 3);
  const ma = buildSignature(a.input), mb = buildSignature(b.input);
  n++;
  if (JSON.stringify(ma) !== JSON.stringify(mb)) bad(`Büro ${k}: nicht deterministisch`);
  for (const st of ma.strands) for (const [x, y] of st.pts) if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 1.3 || Math.abs(y) > 1.3) { bad(`Büro ${k}: Punkt außerhalb`); break; }
  for (const l of a.legend) if (REGION_HUE[l.key] !== l.hue) bad(`Büro ${k}: Farbe falsch`);
  for (let j = 1; j < a.legend.length; j++) if (a.legend[j].weight > a.legend[j - 1].weight) bad(`Büro ${k}: Legende nicht sortiert`);
  if (a.input.intensity < 0 || a.input.intensity > 1) bad(`Büro ${k}: Intensität ${a.input.intensity}`);
  sigs.add(JSON.stringify(ma.strands.slice(0, 2).map((s) => s.pts[10])));
  const items = Array.from({ length: 3 + Math.floor(rnd(k) * 5) }, (_, j) => { const g = GYM[Math.floor(rnd(k * 7 + j) * GYM.length)]; return { muscles: g.muscles, sets: 1 + Math.floor(rnd(j) * 4) }; });
  const s1 = sigStudio(items, at(k), 45), s2 = sigStudio(items, at(k), 45);
  n++;
  if (JSON.stringify(buildSignature(s1.input)) !== JSON.stringify(buildSignature(s2.input))) bad(`Studio ${k}: nicht deterministisch`);
  for (const l of s1.legend) if (MUSCLE_HUE[l.key] !== l.hue) bad(`Studio ${k}: Farbe falsch`);
  if (s1.input.intensity < 0 || s1.input.intensity > 1) bad(`Studio ${k}: Intensität`);
}
if (sigs.size < 390) bad(`zu wenige verschiedene Bilder: ${sigs.size} von 400`);
// Abschluss und Verlauf zeigen dasselbe Bild (gleiche Daten)
const ids = ["EX-009", "EX-010", "EX-018"];
const fin = sigBueroIds(ids, at(1), 2), hist = sigBueroIds(ids, at(1), 2);
if (JSON.stringify(fin) !== JSON.stringify(hist)) bad("Abschluss ≠ Verlauf");
if (sigBuero([], at(1)).legend.length !== 0) bad("leere Pause mit Legende");
// Volumen greifbar
setLang("de");
const v = [[50, null], [70, "so viel wie 1 Waschmaschine"], [4320, "so viel wie 1,9 Nashörner"], [1500, "so viel wie 1,5 Kleinwagen"], [5000, "so viel wie 1 Elefant"], [26000, "so viel wie 2,2 Linienbusse"]] as const;
for (const [kg, want] of v) { const got = volumeLike(kg); if (got !== want) bad(`Volumen ${kg}: ${got} statt ${want}`); }
setLang("en"); if (volumeLike(2300) !== "as much as 1 rhino") bad(`EN Volumen: ${volumeLike(2300)}`); setLang("de");
console.log(`Signaturen geprüft: ${n} · verschiedene Bilder: ${sigs.size} von 400`);
console.log(err ? `${err} Fehler` : "Bewegungs-Signatur: alle Prüfungen bestanden");
process.exit(err ? 1 : 0);
