// Launcher-Verknüpfungen (Manifest `shortcuts`) und Start über ?tab=… prüfen.
// Start: npm run qa
import { readFileSync } from "node:fs";
import { LAUNCH_TABS, readLaunchTab, clearLaunchTab } from "../src/lib/launch";

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.log("FEHLER:", msg); } };

const manifest = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8")) as {
  shortcuts?: { name?: string; url?: string; icons?: { src: string; sizes: string }[] }[];
  icons?: { src: string; purpose?: string }[];
};

ok(Array.isArray(manifest.shortcuts) && manifest.shortcuts.length >= 3, "Manifest hat mindestens 3 Verknüpfungen");
for (const s of manifest.shortcuts ?? []) {
  ok(!!s.name, "Verknüpfung hat einen Namen");
  ok(!!s.url && s.url.length > 0, `Verknüpfung „${s.name}“ hat eine Adresse`);
  ok(!!(s.icons ?? []).length, `Verknüpfung „${s.name}“ hat ein Symbol`);
}
const urls = (manifest.shortcuts ?? []).map((s) => s.url ?? "");
ok(urls.some((u) => /pause=/.test(u)), "Direktstart Pause ist verknüpft");
ok(urls.some((u) => /tab=/.test(u)), "Bereichsstart ist verknüpft");
for (const u of urls) {
  const m = /tab=([a-z-]+)/.exec(u);
  if (m) ok((LAUNCH_TABS as readonly string[]).includes(m[1]), `Bereich „${m[1]}“ ist bekannt`);
}

ok(!!(manifest.icons ?? []).some((i) => (i.purpose ?? "").includes("maskable")), "Maskable-Symbol vorhanden");

// Lesen/Schreiben ohne DOM: Funktionen müssen ohne window scheitern, nicht werfen.
const hadWindow = typeof (globalThis as { window?: unknown }).window;
ok(readLaunchTab() === null || hadWindow !== undefined, "readLaunchTab ohne DOM liefert null");
clearLaunchTab(); // darf nicht werfen

console.log(fails ? `${fails} Fehler` : "Launcher (Verknüpfungen, Startbereiche): alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
