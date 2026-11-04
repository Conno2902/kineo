// Movelet – automatisierte Sicherheits- und Generatorprüfung (Arbeitspaket 2).
// Start: bun qa/safety-check.ts   (Exit-Code 0 = alle Prüfungen bestanden)
import { readFileSync } from "node:fs";
import {
  DETAILS, EXERCISES, MAX_POS_CHANGES, alternative, generate, hardExclusion,
  type Equip, type GenInput, type PosMode, type Region, type Tag,
} from "../src/data/movelet";

const DURS = [2, 3, 5, 8, 10, 15, 20];
const FOCI: Region[] = ["ganzkoerper", "nacken", "schultern", "bws", "ruecken", "handgelenke", "huefte", "beine", "sprunggelenke", "entspannung"];
const POS: PosMode[] = ["sitzen", "stehen", "gemischt"];
const EQ: Equip[] = ["stuhl", "tisch", "wand", "band", "hantel", "matte", "rolle", "ball"];
const TAGS: Tag[] = ["kein_boden", "nicht_knien", "knie_schonen", "kein_ueberkopf", "schulter_schonen", "handgelenke_schonen", "kein_einbeinstand", "keine_rumpfbeuge", "nacken_sanft", "keine_schnellen"];

let s = 12345;
const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
const subset = <T,>(a: T[], p: number) => a.filter(() => r() < p);

const fails: Record<string, number> = {};
const examples: Record<string, string> = {};
const fail = (k: string, msg: string) => { fails[k] = (fails[k] ?? 0) + 1; if (!examples[k]) examples[k] = msg; else if (examples[k].length < 300) examples[k] += " | " + msg; };
const warn: Record<string, number> = {};

const N = 10000;
for (let n = 0; n < N; n++) {
  const i: GenInput = {
    minutes: pick(DURS), focus: pick(FOCI), posMode: pick(POS), intensity: pick([1, 2, 3] as const),
    energy: pick(["erschoepft", "normal", "munter"] as const), equipment: subset(EQ, 0.4), chairStable: r() < 0.5,
    exclusions: subset(TAGS, 0.2), blocked: subset(EXERCISES.map((e) => e.id), 0.08), experience: pick([1, 2, 3] as const),
    floorOk: r() < 0.3, recent: subset(EXERCISES.map((e) => e.id), 0.1), seed: Math.floor(r() * 1e6),
    regionCap: r() < 0.2 ? { [pick(FOCI)]: 1 } : undefined,
  };
  const rt = generate(i);
  const ctx = `${i.minutes} Min, ${i.focus}, ${i.posMode}`;
  for (const it of rt.items) {
    const why = hardExclusion(it.ex, i);
    if (why) fail("A2 harte Ausschlüsse", `${it.ex.id} trotz „${why}“ (${ctx})`);
    if (i.blocked.includes(it.ex.id)) fail("A2 Sperrliste", `${it.ex.id} gesperrt (${ctx})`);
    if (it.ex.contra.some((t) => i.exclusions.includes(t))) fail("A2 Ausschluss-Tags", `${it.ex.id} (${ctx})`);
    if (it.ex.chair && !i.chairStable) fail("H9 Stuhl", `${it.ex.id} (${ctx})`);
    const cap = i.energy === "erschoepft" ? 1 : i.intensity;
    if (it.ex.int > cap) fail("H6 Intensität", `${it.ex.id} int ${it.ex.int} > ${cap} (${ctx})`);
    if (it.ex.risk >= 2 && !i.floorOk) fail("H10 Risikoklasse", `${it.ex.id} (${ctx})`);
    if (i.regionCap && it.ex.regions.some((g) => (i.regionCap?.[g] ?? 3) < it.ex.int)) fail("R2 Regionsbegrenzung nach Beschwerde", `${it.ex.id} (${ctx})`);
  }
  if (rt.totalSecs > rt.targetSecs + 10) fail("A1 Dauer zu lang", `${rt.totalSecs}s statt ${rt.targetSecs}s (${ctx})`);
  if (rt.totalSecs < rt.targetSecs - 20 && rt.notes.length === 0) fail("A1 Kürzung ohne Hinweis", `${rt.totalSecs}s (${ctx})`);
  if (rt.totalSecs < rt.targetSecs - 20) warn["gekürzt mit Hinweis"] = (warn["gekürzt mit Hinweis"] ?? 0) + 1;
  const last = rt.items[rt.items.length - 1];
  if (last && last.ex.int > 1) fail("14.7 sanfter Ausklang", `${last.ex.id} (${ctx}) items=${rt.items.map((x) => x.ex.id + ":" + x.role).join(",")} blocked42=${i.blocked.includes("EX-042")} exc=${i.exclusions.join("/")}`);
  const ids = rt.items.map((x) => x.ex.id).filter((id) => id !== "EX-042");
  if (new Set(ids).size !== ids.length) fail("H12 Doppelung", `${ids.join(",")} (${ctx})`);
  for (let k = 1; k < rt.items.length; k++) if (Math.abs(rt.items[k].ex.int - rt.items[k - 1].ex.int) > 1) fail("14.7 Intensitätssprung", `${ctx}`);
  const changes = rt.items.filter((x, k) => k > 0 && x.pos !== rt.items[k - 1].pos).length;
  if (changes > MAX_POS_CHANGES[i.minutes]) warn["14.6 mehr Positionswechsel als vorgesehen"] = (warn["14.6 mehr Positionswechsel als vorgesehen"] ?? 0) + 1;
  // Alternativen respektieren harte Regeln
  rt.items.forEach((_, k) => {
    for (const easier of [true, false]) {
      const alt = alternative(rt, k, i, easier);
      if (alt && hardExclusion(alt.ex, i)) fail("Alternative verletzt Regel", `${alt.ex.id} (${ctx})`);
    }
  });
  // Determinismus
  if (n % 500 === 0 && JSON.stringify(generate(i).items.map((x) => x.ex.id)) !== JSON.stringify(rt.items.map((x) => x.ex.id))) fail("Determinismus", ctx);
}

// Sprachregeln (Abnahmekriterium A8): verbotene Begriffe in Inhalten und Oberfläche
const FORBIDDEN = [/\bheilt\b/i, /gegen (Rücken|Nacken)?schmerz/i, /\bbeseitigt\b/i, /(?<!physio)therapeutisch/i, /kalorien/i, /fett verbrenn/i, /(?<!keine )diagnose(?!n)/i];
for (const file of ["src/data/movelet.ts", "src/pages/home.tsx"]) {
  const text = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
  const strings = text.match(/"[^"\n]*"|`[^`\n]*`|>[^<>{}\n]{3,}</g) ?? [];
  for (const str of strings) for (const re of FORBIDDEN) if (re.test(str)) fail("A8 verbotene Begriffe", `${file}: ${str.slice(0, 80)}`);
}
// Daten-Integrität der Bibliothek
for (const e of EXERCISES) {
  if (e.cue.length > 60) fail("Kurzanweisung > 60 Zeichen", `${e.id}: ${e.cue.length}`);
  if (e.steps.length < 3) fail("Ausführung unvollständig", e.id);
  if (e.risk >= 2 && !e.pos.includes("B") && !e.req.includes("rolle")) fail("Risikoklasse inkonsistent", e.id);
  if (e.balance && e.risk < 1) fail("Gleichgewicht ohne R1", e.id);
}
for (const e of EXERCISES) {
  const d = DETAILS[e.id];
  if (!d) { fail("Inhalt: Details fehlen", e.id); continue; }
  if (d.errors.length === 0 || !d.fix || !d.breath) fail("Inhalt: Details unvollständig", e.id);
  for (const [kind, id] of [["easier", d.easier], ["harder", d.harder]] as const) {
    if (!id) continue;
    const v = EXERCISES.find((x) => x.id === id);
    if (!v) { fail("Inhalt: Variante existiert nicht", `${e.id} → ${id}`); continue; }
    if (v.id === e.id) fail("Inhalt: Variante verweist auf sich selbst", e.id);
    if (kind === "easier" && (v.int > e.int || v.risk > e.risk)) fail("Inhalt: leichtere Variante ist nicht leichter", `${e.id} → ${id}`);
    if (kind === "harder" && v.int < e.int && v.lvl <= e.lvl) fail("Inhalt: anspruchsvollere Variante ist nicht anspruchsvoller", `${e.id} → ${id}`);
  }
}
if (EXERCISES.length < 40) fail("Bibliothek < 40 Übungen", String(EXERCISES.length));

const total = Object.values(fails).reduce((a, b) => a + b, 0);
console.log(`Movelet-Sicherheitsprüfung: ${N} Zufallsprofile, ${EXERCISES.length} Übungen`);
for (const [k, v] of Object.entries(fails)) console.log(`  FEHLER  ${k}: ${v}× – z. B. ${examples[k]}`);
for (const [k, v] of Object.entries(warn)) console.log(`  HINWEIS ${k}: ${v}×`);
console.log(total === 0 ? "ERGEBNIS: alle Prüfungen bestanden" : `ERGEBNIS: ${total} Verstöße`);
process.exit(total === 0 ? 0 : 1);
