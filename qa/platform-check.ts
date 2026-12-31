// Prüft, dass die beiden Ausgaben sauber getrennt bleiben und der Web-Build
// keine Microsoft-Laufzeit enthält. Start: node --experimental-strip-types qa/platform-check.ts
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.log("FEHLER:", msg); } };

const m = new Map<string, string>();
const G = globalThis as unknown as Record<string, unknown>;
G.localStorage = {
  getItem: (k: string) => m.get(k) ?? null,
  setItem: (k: string, v: string) => void m.set(k, String(v)),
  removeItem: (k: string) => void m.delete(k),
};
G.window = {
  dispatchEvent: () => true,
  addEventListener: () => {},
  location: { hostname: "kineo.example.org", search: "", pathname: "/", origin: "https://kineo.example.org", ancestorOrigins: [] },
};
G.document = { documentElement: { lang: "de", setAttribute() {}, removeAttribute() {}, style: { setProperty() {} }, classList: { toggle() {} } } };
G.fetch = async () => ({ ok: false, json: async () => ({}) });

const { isMicrosoftHost, webRoot, IS_WEB, IS_FIRMA, IS_NATIVE, isCapacitorRuntime } = await import("../src/lib/platform");

// 0) Native Hülle (Capacitor) erkennen – orthogonal zur Ausgabe (eine Hülle ist immer Web-Ausgabe).
//    Gemessen im Emulator (Capacitor 9, Android 15): navigator.product ist "Gecko", NICHT "Capacitor".
//    Verlässlich ist allein window.Capacitor.isNativePlatform() + getPlatform().
const cap = (platform: string, native = platform !== "web") => ({ Capacitor: { getPlatform: () => platform, isNativePlatform: () => native } });
ok(isCapacitorRuntime(cap("android")) === "android", "Capacitor android → android");
ok(isCapacitorRuntime(cap("ios")) === "ios", "Capacitor ios → ios");
ok(isCapacitorRuntime(undefined) === null, "ohne window.Capacitor → nicht nativ");
ok(isCapacitorRuntime({}) === null, "window ohne Capacitor → nicht nativ");
ok(isCapacitorRuntime(cap("web", false)) === null, "Capacitor im Browser (web) → nicht nativ");
ok(isCapacitorRuntime(cap("android", false)) === null, "getPlatform=android aber isNativePlatform=false → nicht nativ (Vorschau/Attrappe)");
ok(isCapacitorRuntime({ Capacitor: { getPlatform: () => "android" } }) === "android", "älteres Capacitor ohne isNativePlatform → Plattform zählt");
ok(IS_NATIVE === false, "Testlauf ohne Capacitor → IS_NATIVE false");

// 1) Microsoft-Domänen erkennen, fremde nicht (auch keine Beinahe-Treffer).
ok(isMicrosoftHost("play.managedapps.cloud.microsoft"), "Player-Domäne → firma");
ok(isMicrosoftHost("microsoft.com"), "microsoft.com → firma");
ok(isMicrosoftHost("make.powerapps.com"), "powerapps.com → firma");
ok(!isMicrosoftHost("kineo.example.org"), "eigene Domain → nicht firma");
ok(!isMicrosoftHost("netlify.app"), "netlify → nicht firma");
ok(!isMicrosoftHost("notmicrosoft.com"), "notmicrosoft.com nicht als microsoft lesen");
ok(!isMicrosoftHost(""), "leerer Host → nicht firma");

// 2) Ohne Web-Build-Flag auf eigener Domain: Web-Ausgabe.
ok(IS_WEB && !IS_FIRMA, "eigene Domain ohne Flag → Web-Ausgabe");

// 3) webRoot() ist absolut und endet mit "/", damit `${webRoot()}kineo-web.json` passt.
const root = webRoot();
ok(root.endsWith("/"), `webRoot endet mit / (ist ${root})`);
ok(/^https:\/\//.test(root), "webRoot ist absolut");
// Im Testlauf ist die Build-Basis relativ ("./"), also wird aus dem Pfad abgeleitet:
ok(root === "https://kineo.example.org/", `webRoot an der Domain-Wurzel (ist ${root})`);

// 4) Kein statischer Wert-Import des Microsoft-Connector-Clients in src/.
//    Typ-Importe sind erlaubt (TypeScript entfernt sie), kommen hier aber nicht mehr vor.
const offenders: string[] = [];
const walk = (dir: string) => {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) { walk(p); continue; }
    if (!/\.(ts|tsx)$/.test(entry)) continue;
    for (const line of readFileSync(p, "utf8").split("\n")) {
      const m1 = /^\s*import\s+(?!type\b)([^;]*?)\s+from\s+["']([^"']+)["']/.exec(line);
      if (m1 && /^(\.\.\/)+generated(\/|$)|^@microsoft\/managed-apps(\/|$)/.test(m1[2])) {
        offenders.push(`${p}: ${line.trim()}`);
      }
    }
  }
};
walk("src");
ok(offenders.length === 0, `kein statischer Wert-Import des Connector-Clients:\n  ${offenders.join("\n  ")}`);

// 5) Die Build-Trennung ist in package.json und .env.web hinterlegt.
const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { scripts: Record<string, string> };
ok(!!pkg.scripts["build:web"], "build:web existiert");
ok(pkg.scripts["build:web"].includes("--mode web"), "build:web nutzt --mode web");
ok(!!pkg.scripts["build"], "build (Firmen-Ausgabe) existiert");
ok(!pkg.scripts["build"].includes("--mode web"), "build setzt den Web-Modus nicht");
const envWeb = readFileSync(".env.web", "utf8");
ok(/VITE_KINEO_PLATFORM=web/.test(envWeb), ".env.web setzt die Web-Ausgabe");
ok(/VITE_KINEO_BASE=\//.test(envWeb), ".env.web setzt eine absolute Basis");

// 6) Die Web-Umgebung erzwingt keinen Firmen-Modus.
ok(!/VITE_KINEO_PLATFORM=firma/.test(envWeb), ".env.web erzwingt keinen Firmen-Modus");

console.log(fails ? `${fails} Fehler` : "Ausgaben: alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
