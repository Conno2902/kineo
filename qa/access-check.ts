// Zugriffsstufen, Speicherort und Konfliktschutz prüfen.
// Start: npm run qa  (oder node --experimental-strip-types --import ./tools/qa-register.mjs qa/access-check.ts)
import { scopesFor, missingTiers, tiersFromScopes, needsConsent, TIER_PURPOSE, TIER_SCOPES } from "../src/lib/access-scopes";
import { normalizePath, isValidLocation, tierForLocation, locationChanged, describeLocation, DEFAULT_LOCATION } from "../src/lib/storage-location";

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.log("FEHLER:", msg); } };

/* ───────── 1. Zugriffsstufen ───────── */

// Basis ist immer dabei – auch wenn der Aufrufer sie vergisst.
const base = scopesFor([]);
for (const s of TIER_SCOPES.basis) ok(base.includes(s), `Basis-Scope ${s} fehlt`);
ok(!base.includes("Calendars.ReadWrite"), "Kalender nicht in der Basis angefordert");
ok(!base.includes("Files.ReadWrite "), "freier Ordner nicht in der Basis angefordert");

// Kalender dazu: Basis bleibt, Kalender kommt genau einmal.
const withCal = scopesFor(["kalender"]);
ok(withCal.includes("Calendars.ReadWrite"), "Kalender-Scope fehlt");
ok(withCal.startsWith(base), "Basis bleibt erhalten");
ok(withCal.split(" ").length === withCal.split(" ").filter((x, i, a) => a.indexOf(x) === i).length, "keine doppelten Scopes");

// Ordner dazu.
const withFolder = scopesFor(["ordner"]);
ok(withFolder.includes("Files.ReadWrite"), "Ordner-Scope fehlt");
ok(withFolder.includes("Files.ReadWrite.AppFolder"), "App-Ordner-Scope bleibt"); 

// Reihenfolge stabil (Microsoft vergleicht Strings) – zweimal aufrufen ergibt dasselbe.
ok(scopesFor(["kalender", "ordner"]) === scopesFor(["ordner", "kalender"]), "Reihenfolge unabhängig von der Eingabe");

// Alles: keine Dubletten über Stufen hinweg.
const all = scopesFor(["basis", "kalender", "ordner"]).split(" ");
ok(new Set(all).size === all.length, "keine doppelten Scopes über alle Stufen");

/* ───────── 2. Erteilte Stufen lesen ───────── */
ok(tiersFromScopes(scopesFor(["basis"])).join() === "basis", "nur Basis erkannt");
ok(tiersFromScopes(scopesFor(["basis", "kalender"])).join() === "basis,kalender", "Basis+Kalender erkannt");
// Unbekannte Scopes ändern nichts.
ok(tiersFromScopes(`${scopesFor(["basis"])} Mail.Read`).join() === "basis", "unbekannter Scope ignoriert");
// Teilweise Kalender-Scopes gelten nicht als erteilte Stufe.
ok(!tiersFromScopes(`${scopesFor(["basis"])} Calendars.Read`).includes("kalender"), "halber Kalender zählt nicht");

/* ───────── 3. Fehlende Stufen / Dialogbedarf ───────── */
ok(missingTiers(["basis"], ["basis"]).length === 0, "nichts fehlt → kein Dialog");
ok(missingTiers(["basis"], ["basis", "kalender"]).join() === "kalender", "Kalender fehlt");
ok(missingTiers(undefined, ["basis"]).join() === "basis", "unbekannt → alles fehlt");
ok(!needsConsent(["basis", "kalender"], ["basis"]), "Kalender schon erteilt → kein Dialog");
ok(needsConsent(["basis"], ["basis", "kalender"]), "Erweiterung → Dialog");

/* ───────── 4. Erklärungen vorhanden ───────── */
for (const t of ["basis", "kalender", "ordner"] as const) {
  const p = TIER_PURPOSE[t];
  ok(!!p.title && !!p.why && !!p.right, `Erklärung für ${t} unvollständig`);
  ok(p.right.length > 20, `Rechte-Hinweis für ${t} zu knapp`);
}
// Der Datenschutz-Versprechen muss im Text stehen, nicht nur im Code.
ok(/Betreff/.test(TIER_PURPOSE.kalender.right), "Kalender-Recht nennt den Verzicht auf Betreff/Inhalte");
ok(/Kineo-Ordner/.test(TIER_PURPOSE.basis.right), "Basis-Recht nennt die Ordner-Beschränkung");

/* ───────── 5. Speicherort ───────── */
ok(normalizePath("/Kineo") === "/Kineo", "einfacher Pfad bleibt");
ok(normalizePath("Kineo") === "/Kineo", "fehlender Schrägstrich ergänzt");
ok(normalizePath("/Kineo/") === "/Kineo", "abschließender Schrägstrich entfernt");
ok(normalizePath("  /Mein/Kineo  ") === "/Mein/Kineo", "Leerzeichen entfernt");
ok(normalizePath("") === null, "leer → ungültig");
ok(normalizePath("/") === null, "Wurzel → ungültig");
ok(normalizePath("/a/../b") === null, "Pfad-Ausbruch abgelehnt");
ok(normalizePath("C:\\Kineo") === null, "Windows-Pfad abgelehnt");
ok(normalizePath("https://example.org/x") === null, "URL abgelehnt");
ok(normalizePath("/Kineo/sync.json") === null, "Dateiname statt Ordner abgelehnt");
ok(normalizePath("/Mein Kineo") === "/Mein Kineo", "Leerzeichen im Namen erlaubt");

ok(isValidLocation(DEFAULT_LOCATION), "Vorgabe gültig");
ok(isValidLocation({ kind: "custom", path: "/X" }), "eigener Ordner gültig");
ok(!isValidLocation({ kind: "custom", path: ".." }), "ungültiger Ordner erkannt");

ok(tierForLocation(DEFAULT_LOCATION) === null, "App-Ordner braucht keine Zusatzstufe");
ok(tierForLocation({ kind: "custom", path: "/X" }) === "ordner", "eigener Ordner braucht die Stufe");

ok(locationChanged(DEFAULT_LOCATION, { kind: "custom", path: "/X" }), "Wechsel erkannt");
ok(!locationChanged({ kind: "custom", path: "/X" }, { kind: "custom", path: "/X" }), "gleicher Ort");
ok(locationChanged({ kind: "custom", path: "/X" }, { kind: "custom", path: "/Y" }), "anderer Pfad erkannt");

ok(/Apps\/Kineo/.test(describeLocation(DEFAULT_LOCATION)), "App-Ordner wird benannt");
ok(describeLocation({ kind: "custom", path: "/X" }).includes("/X"), "eigener Ordner wird benannt");

/* ───────── 6. Kalender-Zeitzone (Regression) ───────── */
// Vorher wurde hart UTC geschrieben. Prüfen, dass die reine Regel die Ortszeit nimmt.
{
  const { parseLocal, blocksTime, localTimeZone } = await import("../src/lib/calendar-web");
  const tz = localTimeZone();
  ok(typeof tz === "string" && tz.length > 0, "Zeitzone ermittelbar");
  // Graph liefert 7-stellige Bruchteile – muss trotzdem parsebar sein.
  const t = parseLocal("2026-12-05T09:00:00.0000000");
  ok(t !== null, "Zeit mit 7-stelliger Bruchsekunde lesbar");
  ok(blocksTime({ showAs: "busy" }), "belegter Termin blockiert");
  ok(!blocksTime({ showAs: "free" }), "freier Termin blockiert nicht");
  ok(!blocksTime({ isAllDay: true }), "ganztägiger Termin blockiert nicht");
  ok(!blocksTime({ responseStatus: { response: "declined" } }), "abgelehnter Termin blockiert nicht");
}

console.log(fails ? `${fails} Fehler` : "Zugriff, Speicherort, Kalender: alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
