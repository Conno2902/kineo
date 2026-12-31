// Manifest und Installierbarkeit prüfen (PWA/Store-Grundlagen).
// Start: npm run qa
import { readFileSync, existsSync } from "node:fs";

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.log("FEHLER:", msg); } };

const m = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8")) as {
  id?: string; name?: string; short_name?: string; start_url?: string; scope?: string;
  display?: string; display_override?: string[]; theme_color?: string; background_color?: string;
  icons?: { src: string; sizes: string; purpose?: string }[];
  screenshots?: { src: string; sizes: string; form_factor?: string }[];
  shortcuts?: { name?: string; url?: string }[];
  launch_handler?: { client_mode?: string };
};

// Pflichtfelder für Installierbarkeit
for (const k of ["id", "name", "short_name", "start_url", "scope", "display", "theme_color", "background_color"] as const) {
  ok(!!m[k], `Manifest: ${k} fehlt`);
}
ok(m.display === "standalone" || m.display === "minimal-ui", "Anzeige ist standalone/minimal-ui");
ok(!!m.launch_handler?.client_mode, "launch_handler gesetzt");

// Icons: 192, 512, maskable – Dateien müssen existieren
const sizes = (m.icons ?? []).map((i) => i.sizes);
ok(sizes.includes("192x192"), "Icon 192 fehlt");
ok(sizes.includes("512x512"), "Icon 512 fehlt");
ok((m.icons ?? []).some((i) => (i.purpose ?? "").includes("maskable")), "Maskable-Icon fehlt");
for (const i of m.icons ?? []) ok(existsSync(`public/${i.src}`), `Icon-Datei fehlt: ${i.src}`);

// Screenshots (Store-Installationsvorschau)
ok(Array.isArray(m.screenshots) && m.screenshots.length >= 1, "Manifest: screenshots fehlen (Installationsvorschau)");
for (const s of m.screenshots ?? []) {
  ok(existsSync(`public/${s.src}`), `Screenshot-Datei fehlt: ${s.src}`);
  ok(/^\d+x\d+$/.test(s.sizes), `Screenshot-Größe ungültig: ${s.sizes}`);
}

// Verknüpfungen
ok((m.shortcuts ?? []).length >= 3, "mindestens 3 Verknüpfungen (Shortcuts)");
for (const s of m.shortcuts ?? []) ok(!!s.url, `Shortcut ohne Adresse: ${s.name}`);

// Startseite: theme-color für hell und dunkel, OG-Tags
const html = readFileSync("index.html", "utf8");
ok(/name="theme-color"/.test(html), "index.html: theme-color fehlt");
ok((html.match(/name="theme-color"/g) ?? []).length >= 2, "index.html: theme-color für hell und dunkel");
ok(/property="og:title"/.test(html), "index.html: og:title fehlt");
ok(/property="og:image"/.test(html), "index.html: og:image fehlt");
ok(/name="viewport"[^>]*viewport-fit=cover/.test(html), "index.html: viewport-fit=cover fehlt");

// Service Worker: Offline-Grundlagen
const sw = readFileSync("public/sw.js", "utf8");
ok(/addEventListener\("fetch"/.test(sw), "sw.js: fetch-Handler fehlt");
ok(/addEventListener\("install"/.test(sw), "sw.js: install-Handler fehlt");

console.log(fails ? `${fails} Fehler` : "Manifest und Installierbarkeit (PWA/Store-Grundlagen): alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
