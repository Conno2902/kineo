// Web-Ausgabe: Erneuerung der Anmeldung, Sicherung (inkl. Einstellungen), Erinnerung und Hosting-Sicherheitsregeln prüfen.
import { readFileSync } from "node:fs";
const m = new Map<string, string>();
const G = globalThis as unknown as Record<string, unknown>;
G.localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k) };
G.window = { dispatchEvent: () => true, addEventListener: () => {}, location: { hostname: "kineo-test.netlify.app", search: "", pathname: "/", origin: "https://kineo-test.netlify.app" } };
G.document = { documentElement: { setAttribute() {}, removeAttribute() {}, style: { setProperty() {} }, classList: { toggle() {} } } };
const { renewalDue, webTokenUsable, SPA_REFRESH_MS, RENEW_MARGIN_MS } = await import("../src/lib/web-account");
const { backupDue, buildBackup, parseBackup, applySettings, readSettings } = await import("../src/lib/web-care");
let fails = 0; const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.log("FEHLER:", msg); } };
const now = Date.parse("2026-11-19T08:00:00Z"), H = 3600_000, D = 24 * H;

// 1) Anmeldung: Erneuerung kurz vor Ablauf, nicht mitten im Tag
ok(SPA_REFRESH_MS === 24 * H, "Refresh-Token-Laufzeit 24 h");
ok(renewalDue(null, now), "ohne Token → erneuern");
ok(renewalDue({ rtExp: 0 }, now), "unbekannte Laufzeit (ältere Anmeldung) → erneuern");
ok(renewalDue({ rtExp: now - 1 }, now), "abgelaufen → erneuern");
ok(renewalDue({ rtExp: now + 2 * H }, now), "läuft in 2 h ab → erneuern");
ok(!renewalDue({ rtExp: now + RENEW_MARGIN_MS + 60_000 }, now), "läuft erst später ab → nicht erneuern");
ok(!renewalDue({ rtExp: now + 20 * H }, now), "frisch angemeldet → nicht erneuern");
const tok = (o: object) => m.set("kineo:webToken", JSON.stringify({ access: "a", authority: "common", ...o }));
ok(!webTokenUsable(now), "ohne Token: nicht nutzbar");
tok({ exp: now + H }); ok(webTokenUsable(now), "Zugriffs-Token gültig");
tok({ exp: now - 1, refresh: "r", rtExp: now + H }); ok(webTokenUsable(now), "abgelaufen, aber Refresh gültig");
tok({ exp: now - 1, refresh: "r", rtExp: now - 1 }); ok(!webTokenUsable(now), "beide abgelaufen → neu anmelden");
tok({ exp: now - 1 }); ok(!webTokenUsable(now), "ohne Refresh → neu anmelden");
m.delete("kineo:webToken");

// 2) Erinnerung an die Sicherung
const base = { web: true, syncOn: false, items: 5, now };
ok(!backupDue({ ...base, web: false }), "Firmen-Ausgabe: keine Erinnerung");
ok(!backupDue({ ...base, syncOn: true }), "mit Geräte-Sync: keine Erinnerung");
ok(!backupDue({ ...base, items: 2 }), "kaum Daten: noch keine Erinnerung");
ok(backupDue({ ...base, last: null }), "noch nie gesichert → erinnern");
ok(!backupDue({ ...base, last: new Date(now - 3 * D).toISOString() }), "vor 3 Tagen gesichert → Ruhe");
ok(backupDue({ ...base, last: new Date(now - 15 * D).toISOString() }), "vor 15 Tagen gesichert → erinnern");
ok(!backupDue({ ...base, snooze: new Date(now + D).toISOString() }), "„Später“ → Ruhe");
ok(backupDue({ ...base, snooze: new Date(now - D).toISOString() }), "„Später“ abgelaufen → erinnern");

// 3) Sicherung: Rundlauf mit Einstellungen, ältere Dateien, fremde Dateien
m.set("movelet:voice", "0"); m.set("movelet:slotLen", "10"); m.set("fremd:key", "x");
const store = { profile: { name: "Test" }, history: [{ at: "2026-11-01T08:00:00Z" }], favorites: ["a"], gym: { sessions: [{ at: "x" }], body: [{ d: "2026-11-01", weight: 80 }] } };
const txt = buildBackup(store, readSettings(), new Date(now));
const b = parseBackup(txt);
ok(JSON.stringify(b.store) === JSON.stringify(store), "Daten unverändert zurück (ohne Zusatzfeld)");
ok(b.settings?.["movelet:voice"] === "0" && b.settings?.["movelet:slotLen"] === "10", "Einstellungen gesichert");
ok(!("fremd:key" in (b.settings ?? {})), "nur Kineo-Einstellungen");
ok(b.at === new Date(now).toISOString(), "Zeitpunkt gesichert");
const old = parseBackup(JSON.stringify(store));
ok(!old.settings && Array.isArray(old.store.history), "ältere Sicherung ohne Einstellungen lesbar");
let threw = false; try { parseBackup('{"foo":1}'); } catch { threw = true; } ok(threw, "fremde Datei abgelehnt");
threw = false; try { parseBackup("[1,2]"); } catch { threw = true; } ok(threw, "Liste abgelehnt");
m.delete("movelet:voice"); m.set("movelet:slotLen", "5");
const n = applySettings({ ...b.settings!, "fremd:evil": "1" } as Record<string, string | null>);
ok(m.get("movelet:voice") === "0" && m.get("movelet:slotLen") === "10", "Einstellungen eingespielt");
ok(!m.has("fremd:evil"), "fremde Schlüssel ignoriert");
ok(n === 2, `2 Einstellungen geändert (ist ${n})`);

// 4) Hosting: die verbindlichen strengen Regeln liegen in web-hosting/ und werden nur
//    in den Web-Build kopiert (tools/postbuild-web.ts). Der Firmen-Build läuft im
//    Microsoft-Player eingebettet und darf kein frame-ancestors bekommen.
const hdr = readFileSync("web-hosting/_headers", "utf8");
for (const need of ["script-src 'self'", "frame-ancestors 'none'", "object-src 'none'", "X-Frame-Options: DENY", "X-Content-Type-Options: nosniff", "Strict-Transport-Security"]) ok(hdr.includes(need), `_headers enthält ${need}`);
ok(!/'unsafe-eval'/.test(hdr), "_headers ohne unsafe-eval (JS-Strings werden nicht ausgeführt)");
// WebAssembly braucht die eigene, eng begrenzte Freigabe – ohne sie bleibt die Sprach-Engine stumm.
ok(hdr.includes("'wasm-unsafe-eval'"), "_headers erlaubt WebAssembly (wasm-unsafe-eval) für die Sprach-Engine in public/voice");
const swa = JSON.parse(readFileSync("web-hosting/staticwebapp.config.json", "utf8"));
ok(String(swa.globalHeaders?.["Content-Security-Policy"]).includes("frame-ancestors 'none'"), "Azure-Regeln mit frame-ancestors");

// Diese Datei wendet Azure im Firmen-Build an: sie muss einbettbar bleiben.
const pub = JSON.parse(readFileSync("public/staticwebapp.config.json", "utf8"));
ok(!JSON.stringify(pub).includes("frame-ancestors"), "Firmen-Build bleibt einbettbar (Microsoft-Player)");
ok(!JSON.stringify(pub).includes("Content-Security-Policy"), "Firmen-Build setzt keine CSP (der Player liefert eigene Header)");

// public/_headers wird ausschließlich von Netlify gelesen; der Microsoft-Player wertet
// die Datei nicht aus. Sie darf deshalb streng sein, muss aber als Netlify-Datei
// gekennzeichnet sein, damit niemand sie für die Firmen-Header hält.
let pubHeaders = "";
try { pubHeaders = readFileSync("public/_headers", "utf8"); } catch { /* nicht vorhanden: unkritisch */ }
if (pubHeaders) ok(/Netlify/.test(pubHeaders), "public/_headers ist als Netlify-Datei gekennzeichnet");

// Der Web-Build installiert die strengen Regeln aus web-hosting/.
const pkg = readFileSync("package.json", "utf8");
ok(pkg.includes("tools/postbuild-web.ts"), "build:web ruft postbuild-web auf (Header landen in dist/)");

console.log(fails ? `${fails} Fehler` : "Web-Ausgabe: alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
