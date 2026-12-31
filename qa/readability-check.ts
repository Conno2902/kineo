// Lesbarkeit: Zeilenbreite auf großen Bildschirmen und Mindestschriftgröße.
// Zahlen aus dem Browser gemessen (390/1280/1600 px), hier als Regel festgehalten, damit sie nicht zurückfallen.
// Start: npm run qa
import { readFileSync } from "node:fs";

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) fails++; console.log(c ? `ok   ${msg}` : `FEHLER ${msg}`); };

const home = readFileSync("src/pages/home.tsx", "utf8");
const css = readFileSync("src/index.css", "utf8");

/* 1) Der Arbeitsbereich ist auf großen Bildschirmen begrenzt (vorher 1496 px bei 1600 px Fenster) */
const areas = [...home.matchAll(/id="arbeitsbereich"[^>]*className="([^"]*)"/g)].map((m) => m[1]);
ok(areas.length >= 1, "Arbeitsbereich gefunden");
const cls = areas.find((c) => c.includes("md:max-w")) ?? areas[0] ?? "";
ok(/md:max-w-\[1180px\]/.test(cls), "Arbeitsbereich auf 1180 px begrenzt (md:max-w-[1180px])");
ok(/md:mx-auto/.test(cls), "Arbeitsbereich mittig gesetzt (md:mx-auto)");

/* 2) Keine Schrift unter 11 px mehr – außer der Wortmarke (bewusst gesperrt gesetzt) */
const lines = home.split("\n");
const small = lines.filter((l) => l.includes("text-[10px]") && !l.includes("mv-wordmark"));
ok(small.length === 0, `keine 10-px-Schrift in home.tsx (${small.length} Stellen)`);
for (const l of small) console.log("      ", l.trim().slice(0, 120));

/* 3) Überschriften-Hierarchie: der Schnellstart-Titel ist fett gesetzt */
ok(/<span className="block font-semibold">\{tr\("Schnellstart"\)\}<\/span>/.test(home), "Schnellstart-Titel hat Schriftgewicht");

/* 4) Die Ring-Legende ist mindestens 36 px hoch (Tap-Ziel) */
const rings = readFileSync("src/components/day-rings.tsx", "utf8");
ok(/min-h-9/.test(rings), "Ring-Legende mit 36 px Tap-Höhe");
ok(/min-h-7/.test(rings) === false, "keine 28-px-Zeile in der Ring-Legende");

/* 5) Der Auszeit-Knopf ist mindestens 40 px hoch */
ok(/setAuszeitOpen\(true\)\} className="mv-hit flex min-h-10/.test(home), "Auszeit-Knopf mindestens 40 px hoch");

/* 6) Bewegung: prefers-reduced-motion bleibt bedient */
ok(/prefers-reduced-motion/.test(css), "Bewegung wird bei reduzierter Bewegung abgeschaltet");

console.log(fails ? `${fails} Fehler` : "Lesbarkeit: alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
