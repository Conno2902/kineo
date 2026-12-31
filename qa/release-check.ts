// Beta-Reife: Fassung, Kanal, „Was ist neu?", eigener Name – reine Regeln, ohne Browser prüfbar.
// Start: npm run qa
import { readFileSync } from "node:fs";
import { APP_VERSION, RELEASES, currentRelease, standLabel, whatsNewDue, markWhatsNewSeen } from "../src/lib/release";
import { localName, setLocalName } from "../src/lib/local-name";

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.log("FEHLER:", msg); } };

// 1) Version aus package.json und aus release.ts dürfen nicht auseinanderlaufen.
const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { version: string };
ok(APP_VERSION === pkg.version, `APP_VERSION ${APP_VERSION} ≠ package.json ${pkg.version}`);

// 2) Das Protokoll nennt die aktuelle Fassung und hat keine leeren Einträge.
const cur = currentRelease();
ok(!!cur, `kein Protokolleintrag für ${APP_VERSION}`);
// Vorabfassungen (16.0.0-rc.1) finden den Eintrag ihrer Zielversion (16.0.0).
ok(currentRelease("16.0.0-rc.1")?.version === "16.0.0" || RELEASES[0].version !== "16.0.0", "Vorabfassung findet den Eintrag der Zielversion");
ok(!!currentRelease(`${APP_VERSION.split("-")[0]}-rc.9`), "beliebige rc-Kennung der aktuellen Fassung findet den Eintrag");
ok(!!cur && cur.items.length > 0 && cur.items.every((i) => i.trim().length > 0), "Protokolleintrag ohne Inhalt");
ok(RELEASES.every((r) => /^\d+\.\d+\.\d+$/.test(r.version)), "Version im Protokoll nicht x.y.z");
ok(RELEASES.every((r) => /^\d{4}-\d{2}-\d{2}$/.test(r.at)), "Datum im Protokoll nicht JJJJ-MM-TT");
// neueste zuerst
ok(RELEASES.every((r, i) => i === 0 || RELEASES[i - 1].at >= r.at), "Protokoll nicht neueste zuerst");

// 3) Stand-Label: Kanal und Fassung erkennbar.
ok(standLabel("beta").includes("Beta") && standLabel("beta").includes(APP_VERSION), "Beta-Kennzeichnung fehlt");
ok(!standLabel("stable").includes("Beta"), "Stabil-Kanal zeigt Beta");

// 4) „Was ist neu?“ erscheint einmal je Fassung (ohne Speicher: nicht aufdringlich).
const store: Record<string, string> = {};
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => (k in store ? store[k] : null),
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
ok(whatsNewDue(), "erster Aufruf: Hinweis soll erscheinen");
markWhatsNewSeen();
ok(!whatsNewDue(), "nach dem Schließen: Hinweis nicht erneut");

// 5) Eigener Name: getrimmt, begrenzt, leer entfernt.
setLocalName("  Alex  ");
ok(localName() === "Alex", "Name nicht getrimmt");
setLocalName("x".repeat(80));
ok(localName().length === 40, "Name nicht auf 40 Zeichen begrenzt");
setLocalName("");
ok(localName() === "", "leerer Name nicht entfernt");

// 6) Der Kanal in der Konfiguration ist gültig.
const cfg = JSON.parse(readFileSync("public/kineo-web.json", "utf8")) as { channel?: string };
ok(cfg.channel === undefined || cfg.channel === "beta" || cfg.channel === "stable", "channel in kineo-web.json ungültig");

console.log(fails ? `${fails} Fehler` : "Beta-Reife (Fassung, Kanal, Neuerungen, Name): alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
