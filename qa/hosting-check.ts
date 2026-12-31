// Selbsttest „Bereit zum Hosten" prüfen.
// Start: node --experimental-strip-types qa/hosting-check.ts
import { evaluateHosting, summarize, urlLook, publisherLook, clientLook, httpsLook, storageLook, baseLook, type HostingEnv } from "../src/lib/hosting-readiness";

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.log("FEHLER:", msg); } };

// 1) Adresse
ok(urlLook("kineo.example.org") === "ok", "echte Domain → ok");
ok(urlLook("localhost") === "warn", "localhost → Hinweis");
ok(urlLook("127.0.0.1") === "warn", "127.0.0.1 → Hinweis");
ok(urlLook("kineo.invalid") === "fail", "Platzhalter-Domain → Fehler");
ok(urlLook("") === "fail", "leere Adresse → Fehler");

// 2) HTTPS
ok(httpsLook("https:") === "ok", "HTTPS → ok");
ok(httpsLook("http:") === "warn", "HTTP → Hinweis");

// 3) Impressum
ok(publisherLook({ name: "A", address: "B", email: "c@d" }) === "ok", "vollständig → ok");
ok(publisherLook({ name: "A" }) === "warn", "teilweise → Hinweis");
ok(publisherLook({ name: " ", address: "", email: "" }) === "fail", "leer → Fehler");
ok(publisherLook(undefined) === "fail", "fehlend → Fehler");

// 4) Geräte-Sync ist optional
ok(clientLook("abc", "common") === "ok", "Client-ID → ok");
ok(clientLook("", "common") === "warn", "kein Client → Hinweis (App läuft trotzdem)");
ok(clientLook("abc", "weird") === "warn", "unbekannter Mandant → Hinweis");

// 5) Speicher
ok(storageLook(true) === "ok", "dauerhaft → ok");
ok(storageLook(false) === "warn", "nicht dauerhaft → Hinweis");
ok(storageLook(null) === "warn", "unbekannt → Hinweis");

// 6) Pfad
ok(baseLook("/", "/") === "ok", "Wurzel → ok");
ok(baseLook("/kineo/", "/kineo/") === "ok", "Unterordner passend → ok");
ok(baseLook("/kineo/", "/") === "warn", "Unterordner-Basis an der Wurzel → Hinweis");
ok(baseLook("./", "/beliebig") === "ok", "relative Basis → ok (wird aus dem Pfad abgeleitet)");

// 7) Gesamtbild: eine vollständig eingerichtete Seite ist bereit.
const good: HostingEnv = {
  hostname: "kineo.example.org", pathname: "/", protocol: "https:",
  baseUrl: "/", persisted: true, configReachable: true,
  config: { clientId: "abc", authority: "common", publisher: { name: "A", address: "B", email: "c@d" } },
};
const g = evaluateHosting(good);
const gs = summarize(g);
ok(gs.ready === true, "vollständig eingerichtet → bereit");
ok(gs.fail === 0 && gs.warn === 0, `keine offenen Punkte (ist ${gs.fail}/${gs.warn})`);
ok(g.length === 7, `sieben Prüfungen (sind ${g.length})`);

// 8) Eine nackte Veröffentlichung zeigt die echten Lücken.
const bare: HostingEnv = {
  hostname: "localhost", pathname: "/", protocol: "http:",
  baseUrl: "./", persisted: null, configReachable: false, config: {},
};
const bs = summarize(evaluateHosting(bare));
ok(bs.ready === false, "unfertige Veröffentlichung → nicht bereit");
ok(bs.fail >= 1, "fehlendes Impressum wird als Fehler gemeldet");
ok(bs.warn >= 2, "localhost/HTTP als Hinweis gemeldet");

// 9) Jede Prüfung hat Label und Detail; jeder Platzhalter wird gefüllt; offene Punkte nennen einen Schritt.
for (const c of evaluateHosting(bare)) {
  ok(c.label.length > 0 && c.detail.length > 0, `Prüfung ${c.id} hat Label und Detail`);
  const holders = [...c.detail.matchAll(/\{([a-z]+)\}/gi)].map((m) => m[1]);
  for (const h of holders) {
    ok(!!c.values && h in c.values, `Prüfung ${c.id}: Platzhalter „${h}“ hat einen Wert`);
  }
  if (c.state !== "ok") ok(!!c.fix, `Prüfung ${c.id} nennt einen nächsten Schritt`);
}

// 10) Kein eingesetzter Wert im Detail: sonst wäre der Text nicht übersetzbar.
const templates = evaluateHosting(bare).filter((c) => /\{host\}|\{scheme\}|\{base\}/.test(c.detail));
ok(templates.length >= 2, "Detail-Texte sind Vorlagen mit Platzhaltern");

console.log(fails ? `${fails} Fehler` : "Bereit zum Hosten: alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
