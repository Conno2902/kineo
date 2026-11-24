// Welle 7: Technik-Karte für alle Studio-Übungen – Atmung, ≥ 2 typische Fehler mit Korrektur (DE + EN), Tipp, Dosierung,
// leichtere/schwerere Alternativen im selben Bewegungsmuster. Aufruf: bun qa/technique-check.ts
import { GYM } from "../src/data/gym";
import { alternatives, doseHint, techTip, technique, TECH_SPECIFIC_IDS } from "../src/lib/gym-technique";
import { setLang } from "../src/i18n";

let err = 0;
const bad = (m: string) => { err++; if (err <= 30) console.log("FEHLER", m); };
const ids = new Set(GYM.map((g) => g.id));
for (const id of TECH_SPECIFIC_IDS) if (!ids.has(id)) bad(`übungsgenauer Eintrag ohne Übung: ${id}`);
for (const lang of ["de", "en"] as const) {
  setLang(lang);
  for (const g of GYM) {
    const tq = technique(g);
    if (!tq.breath || tq.breath.length < 12) bad(`${lang} ${g.id} Atmung fehlt`);
    if (tq.fixes.length < 2) bad(`${lang} ${g.id} weniger als 2 Fehler`);
    for (const f of tq.fixes) {
      if (!f.wrong || !f.right) bad(`${lang} ${g.id} leerer Fehler/Korrektur`);
      if (f.wrong === f.right) bad(`${lang} ${g.id} Fehler = Korrektur`);
      if (lang === "en" && /[äöüßÄÖÜ]/.test(f.wrong + f.right + tq.breath + (tq.tip ?? ""))) bad(`en ${g.id} deutsche Zeichen im Englischen`);
    }
    if (!doseHint(g)) bad(`${lang} ${g.id} Dosierung fehlt`);
    for (let k = 0; k < 6; k++) if (!techTip(g, k)) bad(`${lang} ${g.id} Tipp ${k} leer`);
  }
}
setLang("de");
let withEasier = 0, withHarder = 0;
for (const g of GYM) {
  const a = alternatives(g);
  if (a.easier.length) withEasier++; if (a.harder.length) withHarder++;
  for (const e of a.easier) { if (e.pattern !== g.pattern || e.lvl >= g.lvl || e.id === g.id) bad(`${g.id} leichter ungültig: ${e.id}`); }
  for (const h of a.harder) { if (h.pattern !== g.pattern || h.lvl <= g.lvl || h.id === g.id) bad(`${g.id} schwerer ungültig: ${h.id}`); }
  /* mit eingeschränkter Ausstattung: nur machbare Alternativen */
  const eq = ["kurzhantel", "bank", "koerper"] as const;
  for (const x of [...alternatives(g, [...eq]).easier, ...alternatives(g, [...eq]).harder]) if (!x.equip.every((q) => q === "koerper" || (eq as readonly string[]).includes(q))) bad(`${g.id} Alternative nicht machbar: ${x.id}`);
}
console.log(`Übungen: ${GYM.length} · übungsgenau: ${TECH_SPECIFIC_IDS.length} · mit leichterer Alternative: ${withEasier} · mit schwererer: ${withHarder}`);
console.log(err ? `${err} Fehler` : "Technik-Karte: alle Prüfungen bestanden");
process.exit(err ? 1 : 0);
