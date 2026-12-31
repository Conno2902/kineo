// Lizenzmodell prüfen: Signatur, Ablauf, Manipulation, Gate-Zustand.
// Start: npm run qa
import { generateKeyPairSync, sign as nodeSign } from "node:crypto";
import { readFileSync } from "node:fs";
import { verifyKey, readPayload, encodeKey, getLicence, setStoredKey, getLicence as lic, refreshLicence, storedKey } from "../src/lib/licence";

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.log("FEHLER:", msg); } };

const kp = generateKeyPairSync("ec", { namedCurve: "P-256" });
const pubB64 = kp.publicKey.export({ type: "spki", format: "der" }).toString("base64");
const mk = (payload: Record<string, unknown>) =>
  encodeKey(payload as never, (data) => {
    const s = nodeSign("sha256", Buffer.from(data), { key: kp.privateKey, dsaEncoding: "ieee-p1363" });
    return new Uint8Array(s);
  });

// 1) Gültiger Schlüssel → pro
const good = mk({ v: 1, tier: "pro", sub: "a@b.de", exp: null, iat: "2026-01-01" });
const s1 = await verifyKey(good, pubB64, new Date("2026-06-01"));
ok(s1.tier === "pro" && s1.source === "key" && s1.sub === "a@b.de", "gültiger Schlüssel ergibt pro");

// 2) Ablaufdatum wirkt
const exp = mk({ v: 1, tier: "pro", sub: "a@b.de", exp: "2026-03-01", iat: "2026-01-01" });
ok((await verifyKey(exp, pubB64, new Date("2026-02-01"))).tier === "pro", "vor Ablauf gültig");
const after = await verifyKey(exp, pubB64, new Date("2026-04-01"));
ok(after.tier === "free" && after.reason === "expired", "nach Ablauf frei (expired)");

// 3) Manipulation wird erkannt (in der Mitte ändern – das letzte Zeichen trägt nur Füllbits)
const mid = good.slice(0, 24) + (good[24] === "A" ? "B" : "A") + good.slice(25);
const st = await verifyKey(mid, pubB64);
ok(st.tier === "free" && (st.reason === "signature" || st.reason === "format"), "manipulierter Schlüssel wird abgelehnt");

// 4) Fremder Schlüssel (andere Signatur) wird abgelehnt
const kp2 = generateKeyPairSync("ec", { namedCurve: "P-256" });
const other = encodeKey({ v: 1, tier: "pro", exp: null } as never, (data) => new Uint8Array(nodeSign("sha256", Buffer.from(data), { key: kp2.privateKey, dsaEncoding: "ieee-p1363" })));
ok((await verifyKey(other, pubB64)).tier === "free", "mit anderem Schlüssel signiert → abgelehnt");

// 5) Müll/leer → frei, ohne Absturz
ok((await verifyKey("", pubB64)).tier === "free", "leerer Schlüssel → frei");
ok((await verifyKey("KINEO-PRO-1.kaputt", pubB64)).tier === "free", "kaputter Schlüssel → frei");
ok((await verifyKey(good, "kein-schluessel")).tier === "free", "unbrauchbarer publicKey → frei");

// 6) Payload lesbar (Form), Stufe validiert
ok(readPayload(good)?.payload.tier === "pro", "Payload lesbar");
ok(readPayload("KINEO-PRO-1.abc.def") === null, "Kurzform abgelehnt");

// 7) Speicherung und Laden
const store: Record<string, string> = {};
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => (k in store ? store[k] : null),
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
setStoredKey(good);
ok(storedKey() === good, "Schlüssel gespeichert");
const loaded = await refreshLicence(pubB64);
ok(loaded.tier === "pro" && lic().tier === "pro", "geladener Schlüssel schaltet frei");
setStoredKey("");
ok(lic().tier === "free", "leerer Schlüssel → frei");
await refreshLicence(pubB64);
ok(getLicence().tier === "free", "Zustand bleibt frei");

// 8) Kein öffentlicher Schlüssel in der ausgelieferten Konfiguration → Modell bleibt aus
const cfg = JSON.parse(readFileSync("public/kineo-web.json", "utf8")) as { licence?: { publicKey?: string } };
ok(!cfg.licence || !cfg.licence.publicKey, "Standard: kein Lizenzschlüssel eingetragen (alles frei)");

console.log(fails ? `${fails} Fehler` : "Lizenzmodell (Signatur, Ablauf, Gate): alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
