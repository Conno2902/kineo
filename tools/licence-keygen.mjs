// Lizenzschlüssel erzeugen und prüfen – für den Betreiber (Node, nicht im Browser).
//
//   node tools/licence-keygen.mjs init
//       erzeugt ein Schlüsselpaar; publicKey für kineo-web.json, privateKey geheim halten
//   node tools/licence-keygen.mjs key --tier pro --sub name@example.org --days 365
//       erzeugt einen signierten Lizenzschlüssel
//   node tools/licence-keygen.mjs check --key KINEO-PRO-1.…
//       prüft einen Schlüssel gegen den öffentlichen Schlüssel
//
// Hinweis: Die Datei tools/licence-private.json ist geheim und gehört nicht ins Repository.
import { createPrivateKey, createPublicKey, generateKeyPairSync, sign as nodeSign } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const PUB_FILE = "tools/licence-public.json";
const PRIV_FILE = "tools/licence-private.json";
const PREFIX = "KINEO-PRO-1.";

const arg = (name, def = "") => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : def;
};
const b64url = (b) => Buffer.from(b).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64url = (s) => Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64");

const cmd = process.argv[2] ?? "";

if (cmd === "init") {
  if (existsSync(PRIV_FILE) && !process.argv.includes("--force")) {
    console.error(`${PRIV_FILE} existiert schon (--force überschreibt).`);
    process.exit(1);
  }
  const kp = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const pubDer = kp.publicKey.export({ type: "spki", format: "der" });
  const privPem = kp.privateKey.export({ type: "pkcs8", format: "pem" });
  writeFileSync(PUB_FILE, JSON.stringify({ publicKey: pubDer.toString("base64") }, null, 2) + "\n");
  writeFileSync(PRIV_FILE, JSON.stringify({ privateKey: privPem }, null, 2) + "\n");
  console.log(`Öffentlicher Schlüssel: ${PUB_FILE}  →  in kineo-web.json unter licence.publicKey eintragen`);
  console.log(`Privater Schlüssel:     ${PRIV_FILE}  →  GEHEIM halten, nicht committen`);
  process.exit(0);
}

if (cmd === "key") {
  if (!existsSync(PRIV_FILE)) { console.error("Zuerst `init` ausführen."); process.exit(1); }
  const priv = createPrivateKey(JSON.parse(readFileSync(PRIV_FILE, "utf8")).privateKey);
  const tier = arg("tier", "pro");
  const sub = arg("sub", "");
  const days = Number(arg("days", "0"));
  const exp = days > 0 ? new Date(Date.now() + days * 864e5).toISOString().slice(0, 10) : null;
  const payload = { v: 1, tier, sub, exp, iat: new Date().toISOString().slice(0, 10) };
  const text = b64url(Buffer.from(JSON.stringify(payload), "utf8"));
  const sig = nodeSign("sha256", Buffer.from(text), { key: priv, dsaEncoding: "ieee-p1363" });
  const key = PREFIX + text + "." + b64url(sig);
  console.log(key);
  console.error(`Lizenz für ${sub || "(ohne Name)"}, Stufe ${tier}, gültig bis ${exp ?? "unbefristet"}`);
  process.exit(0);
}

if (cmd === "check") {
  const pubB64 = existsSync(PUB_FILE) ? JSON.parse(readFileSync(PUB_FILE, "utf8")).publicKey : "";
  const key = arg("key", "");
  if (!pubB64 || !key) { console.error("--key angeben und zuerst `init` ausführen."); process.exit(1); }
  const parts = key.trim().replace(PREFIX, "").split(".");
  if (parts.length !== 2) { console.error("Format ungültig."); process.exit(1); }
  const pub = createPublicKey({ key: Buffer.from(pubB64, "base64"), format: "der", type: "spki" });
  const ok = nodeSign && (await import("node:crypto")).verify("sha256", Buffer.from(parts[0]), { key: pub, dsaEncoding: "ieee-p1363" }, unb64url(parts[1]));
  const payload = JSON.parse(unb64url(parts[0]).toString("utf8"));
  console.log(JSON.stringify({ ok, payload }, null, 2));
  process.exit(ok ? 0 : 1);
}

console.error("Aufruf: node tools/licence-keygen.mjs init | key --tier pro --sub x --days 365 | check --key …");
process.exit(1);
