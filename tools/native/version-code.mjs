// Android-versionCode aus der package.json-Version: major*10000 + minor*100 + patch.
// Vorabversionen (16.0.0-rc.2) zählen wie die Zielversion – der Code muss nur monoton steigen.
//   node tools/native/version-code.mjs           → 160000
//   node tools/native/version-code.mjs 15.2.0    → 150200
import { readFileSync } from "node:fs";

export function versionCode(version) {
  const m = /^(\d+)\.(\d+)\.(\d+)/.exec(String(version).trim());
  if (!m) throw new Error(`Keine Semver-Version: ${version}`);
  const [, major, minor, patch] = m.map(Number);
  if (minor > 99 || patch > 99) throw new Error("minor/patch müssen < 100 sein (versionCode-Schema)");
  return major * 10000 + minor * 100 + patch;
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("version-code.mjs")) {
  const v = process.argv[2] ?? JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")).version;
  process.stdout.write(String(versionCode(v)));
}
