// Alle QA-Skripte nacheinander ausführen und am Ende zusammenfassen.
// Start: npm run qa
//
// Die Skripte prüfen Fachlogik (Generator, Sicherheit, Assistent, Sync, i18n,
// Posen, Schema, Hosting …). Sie sind kein Ersatz für `npm run check`.
//
// Die Skripte sind für `bun` geschrieben (endungslose Importe). Unter Node
// ergänzt `tools/qa-loader.mjs` die Endung; registriert wird er hier.
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const files = readdirSync(join(root, "qa"))
  .filter((f) => f.endsWith(".ts") && f !== "run-all.ts")
  .sort();

const failed: string[] = [];
const missing: string[] = [];

for (const file of files) {
  const r = spawnSync(
    process.execPath,
    ["--experimental-strip-types", "--import", "./tools/qa-register.mjs", join("qa", file)],
    { cwd: root, stdio: "inherit", encoding: "utf8", env: process.env },
  );
  if (r.status !== 0) {
    // Ein fehlendes Modul ist ein Umgebungsproblem, kein Fachfehler – getrennt melden.
    if ((r.stderr ?? "").includes("ERR_MODULE_NOT_FOUND")) missing.push(file);
    else failed.push(file);
  }
}

console.log("");
if (missing.length) {
  console.log(`${missing.length} Skript(e) nicht lauffähig (Modul nicht gefunden):`);
  for (const f of missing) console.log(`  - ${f}`);
}
if (failed.length) {
  console.log(`${failed.length} von ${files.length} Prüfungen fehlgeschlagen:`);
  for (const f of failed) console.log(`  - ${f}`);
  process.exit(1);
}
console.log(`Alle ${files.length - missing.length} lauffähigen Prüfungen bestanden.`);
if (missing.length) process.exit(1);
