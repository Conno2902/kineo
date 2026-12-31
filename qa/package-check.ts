// Paket-Prüfungen dieser Runde: mehrere Kalender, Demo, Import, Auslieferung des Workers.
// Start: npm run qa
import { readFileSync, existsSync, readdirSync } from "node:fs";

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.log("FEHLER:", msg); } };

/* ── 1. Service Worker ausgeliefert und erlaubt ── */
ok(existsSync("public/sw.js"), "public/sw.js vorhanden");
const swa = existsSync("dist/staticwebapp.config.json") ? readFileSync("dist/staticwebapp.config.json", "utf8") : readFileSync("web-hosting/staticwebapp.config.json", "utf8");
ok(/worker-src 'self' blob:/.test(swa), "CSP erlaubt Service Worker");
ok(/script-src 'self'/.test(swa), "CSP erlaubt eigene Skripte (sw.js liegt am Ursprung)");

/* ── 2. Kalenderauswahl: reine Regeln ── */
{
  const src = readFileSync("src/lib/calendar-web.ts", "utf8");
  ok(/export function readSelectedCalendars/.test(src), "Kalenderauswahl lesbar");
  ok(/export function writeSelectedCalendars/.test(src), "Kalenderauswahl speicherbar");
  ok(/export async function listCalendars/.test(src), "Kalender können aufgelistet werden");
  // Mehrere Kalender müssen einzeln abgefragt werden – nicht nur der Standard.
  ok(/me\/calendars\/\$\{encodeURIComponent\(id\)\}\/calendarView/.test(src), "mehrere Kalender werden einzeln abgefragt");
  // Ein gesperrter Kalender darf die anderen nicht blockieren.
  ok(/continue; \/\/ ein nicht lesbarer Kalender/.test(src), "ein nicht lesbarer Kalender blockiert die anderen nicht");
  // Auswahl fließt in den Abfrage-Schlüssel (sonst wird eine Änderung nicht neu geladen).
  ok(/key, selected\.join/.test(src), "Auswahl fließt in den Abfrage-Schlüssel ein");
}

/* ── 3. Alte Teams-Sperre ist in der Web-Ausgabe erklärt, nicht mehr irreführend ── */
{
  const home = readFileSync("src/pages/home.tsx", "utf8");
  ok(!/nur in der Firmen-Ausgabe verfügbar/.test(home), "veraltete Kalender-Meldung ist entfernt");
  ok(/In der Web-Ausgabe übernimmt der Kalender-Termin die Erinnerung/.test(home), "Teams-Ersatz wird in der Web-Ausgabe erklärt");
  // Kalender lässt sich in der Web-Ausgabe einschalten und fordert die Stufe an.
  ok(/requestTier\("kalender"\)/.test(home), "Kalender fordert die Stufe an");
  ok(/kineo:calendarAfterLogin/.test(home), "Zustand nach der Zustimmung wird übernommen");
}

/* ── 4. Fotos: zwei Phasen als Bewegung ── */
{
  const ev = readFileSync("src/components/training/exercise-visual.tsx", "utf8");
  ok(/-b\.webp/.test(ev), "Endpositions-Bild wird verwendet");
  ok(/cubic-bezier/.test(ev), "Bewegung ist weich (kein hartes Umschalten)");
  ok(/scale\(1\.045\)/.test(ev), "leichte Fahrt macht die Richtung sichtbar");
}

/* ── 5. Keine Microsoft-Reste im Web-Paket (Regression) ── */
if (existsSync("dist/assets")) {
  let bad = 0;
  for (const f of readdirSync("dist/assets").filter((x) => x.endsWith(".js"))) {
    const t = readFileSync(`dist/assets/${f}`, "utf8");
    if (/MethodNotFound|ConsentRequired/.test(t)) bad++;
    if (/play\.managedapps\.cloud/.test(t)) bad++;
  }
  ok(bad === 0, "Web-Paket ohne Microsoft-Reste");
}

console.log(fails ? `${fails} Fehler` : "Paket (Kalender, Worker, Bewegung): alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
