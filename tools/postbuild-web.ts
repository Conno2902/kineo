// Nach dem Web-Build: Sicherheitsregeln ins Paket legen und die Adresse für die
// Link-Vorschau einsetzen.
//
// Warum nicht public/? Die strengen Header (frame-ancestors 'none') dürfen NICHT in
// den Firmen-Build wandern – der läuft eingebettet im Microsoft-Player und würde
// sonst blockiert. public/ landet in beiden Builds, also kommen die Regeln hier hinein.
//
// Aufruf: npm run build:web
//   KINEO_PUBLIC_URL  optional, überschreibt die erkannte Adresse
//                     (z. B. https://kineo.example.org/)
import { copyFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

const DIST = "dist";
const SRC = "web-hosting";

if (!existsSync(join(DIST, "index.html"))) {
  console.error("postbuild-web: dist/index.html fehlt – zuerst `npm run build:web` ausführen.");
  process.exit(1);
}

/** Regeln laden, auf offensichtliche Fehler prüfen, kopieren. */
function install(name: string, src: string, required: string[]) {
  if (!existsSync(src)) {
    console.error(`postbuild-web: ${src} fehlt.`);
    process.exit(1);
  }
  const text = readFileSync(src, "utf8");
  for (const need of required) {
    if (!text.includes(need)) {
      console.error(`postbuild-web: ${src} enthält „${need}“ nicht.`);
      process.exit(1);
    }
  }
  // 'unsafe-eval' bleibt verboten. WebAssembly braucht die eigene, eng begrenzte Freigabe
  // 'wasm-unsafe-eval' (Sprach-Engine in public/voice) – die ist erlaubt und wird verlangt.
  if (/'unsafe-eval'/.test(text)) {
    console.error(`postbuild-web: ${src} enthält 'unsafe-eval'.`);
    process.exit(1);
  }
  if (!text.includes("'wasm-unsafe-eval'")) {
    console.error(`postbuild-web: ${src} erlaubt kein WebAssembly ('wasm-unsafe-eval' fehlt).`);
    process.exit(1);
  }
  copyFileSync(src, join(DIST, name));
  console.log(`postbuild-web: ${name} installiert.`);
}

install("staticwebapp.config.json", join(SRC, "staticwebapp.config.json"), [
  "frame-ancestors 'none'",
  "Content-Security-Policy",
  "X-Frame-Options",
]);
install("_headers", join(SRC, "_headers"), [
  "frame-ancestors 'none'",
  "Content-Security-Policy",
]);

if (!existsSync(join(DIST, "_redirects"))) {
  writeFileSync(join(DIST, "_redirects"), "/*    /index.html   200\n");
  console.log("postbuild-web: _redirects ergänzt.");
}

// GitHub Pages: ohne .nojekyll werden Dateien mit Unterstrich (_headers, _redirects) verschluckt
// und der Jekyll-Lauf kostet Zeit. Für andere Hoster ist die leere Datei harmlos.
writeFileSync(join(DIST, ".nojekyll"), "");

/* ───────── Offline-Hülle für den Service Worker ───────── */

/**
 * Setzt Build-Kennung und Hüllenliste in dist/sw.js ein.
 * Der Worker legt die Hülle beim Installieren in den Cache; Navigation geht immer zuerst
 * ins Netz, nur gehashte /assets/* kommen aus dem Cache (siehe public/sw.js).
 */
function injectShell() {
  const swPath = join(DIST, "sw.js");
  if (!existsSync(swPath)) {
    console.warn("postbuild-web: dist/sw.js fehlt – kein Offline-Cache.");
    return;
  }
  const assets = join(DIST, "assets");
  const files = existsSync(assets) ? readdirSync(assets) : [];
  // Hülle = alles, was der erste Start sofort braucht: Skripte, Stile, Schriften, Szenenbilder
  // (Hintergründe, Logo, Begleiter) und Icons. Übungsbilder (g-*/ox-*) sind zu viele für den
  // Install-Schritt und werden beim ersten Abruf in den Cache gelegt.
  const shell = [
    "index.html",
    ...files.filter((f) => /-(?:[A-Za-z0-9_-]{8})\.(?:js|css)$/.test(f)).map((f) => `assets/${f}`),
    ...files.filter((f) => f.endsWith(".woff2")).map((f) => `assets/${f}`),
    ...files.filter((f) => f.endsWith(".webp") && !/^(g|ox)-\d+/.test(f)).map((f) => `assets/${f}`),
    ...files.filter((f) => f.endsWith(".m4a") || f.endsWith(".mp4")).map((f) => `assets/${f}`),
    "icon-192.png",
    "icon-512.png",
    "icon-maskable-512.png",
    "favicon-32.png",
    "apple-touch-icon.png",
    "manifest.webmanifest",
  ];
  // Übungsbilder (g-*/ox-*) sind zu viele für den Install-Schritt: sie werden nach dem
  // Aktivieren im Hintergrund in den Cache geladen (fillMedia in public/sw.js).
  const media = files.filter((f) => f.endsWith(".webp") && /^(g|ox)-\d+/.test(f)).map((f) => `assets/${f}`);
  const build = `${Date.now().toString(36)}-${createHash("sha1").update(shell.join("|")).digest("hex").slice(0, 8)}`;
  const sw = readFileSync(swPath, "utf8");
  const out = sw
    .split("self.__KINEO_BUILD__ || \"\"").join(JSON.stringify(build))
    .split("Array.isArray(self.__KINEO_SHELL__) ? self.__KINEO_SHELL__ : []").join(JSON.stringify(shell))
    .split("Array.isArray(self.__KINEO_MEDIA__) ? self.__KINEO_MEDIA__ : []").join(JSON.stringify(media));
  writeFileSync(swPath, out);
  console.log(`postbuild-web: Offline-Hülle ${shell.length} Dateien, ${media.length} Übungsbilder für den Hintergrund, Cache kineo-${build}`);
}
injectShell();

/* ───────── Adresse für die Link-Vorschau ───────── */

/** Erkannte öffentliche Adresse: KINEO_PUBLIC_URL, sonst GitHub Pages (aus GITHUB_REPOSITORY), sonst Platzhalter. */
function publicUrl(): string {
  const fromEnv = (process.env.KINEO_PUBLIC_URL ?? "").trim();
  if (fromEnv) return fromEnv.endsWith("/") ? fromEnv : `${fromEnv}/`;
  const base = (process.env.VITE_KINEO_BASE ?? "/").trim() || "/";
  const withSlash = base.endsWith("/") ? base : `${base}/`;
  // In GitHub Actions: owner/repo → https://owner.github.io/repo/ (Build-Basis ist dann /repo/).
  const gh = (process.env.GITHUB_REPOSITORY ?? "").trim();
  if (gh.includes("/")) {
    const [owner, repo] = gh.split("/");
    return `https://${owner.toLowerCase()}.github.io${withSlash === "/" ? `/${repo}/` : withSlash}`;
  }
  // VITE_KINEO_BASE=/  oder /kineo/ – die Domain kennt der Build nicht.
  // Platzhalter-Domain: bewusst sichtbar, damit niemand sie für echt hält.
  return `https://kineo.invalid${withSlash === "/" ? "/" : withSlash}`;
}

const url = publicUrl();
const indexPath = join(DIST, "index.html");
const html = readFileSync(indexPath, "utf8");

if (html.includes("__KINEO_URL__")) {
  writeFileSync(indexPath, html.split("__KINEO_URL__").join(url));
  console.log(`postbuild-web: Link-Vorschau zeigt auf ${url}`);
  if (url.includes("kineo.invalid")) {
    console.warn(
      "postbuild-web: HINWEIS – keine echte Adresse bekannt. Setze KINEO_PUBLIC_URL beim Build\n" +
        "               (z. B. KINEO_PUBLIC_URL=https://kineo.example.org/ npm run build:web),\n" +
        "               damit geteilte Links eine korrekte Vorschau zeigen.",
    );
  }
}

/* 404-Fallback für Hoster ohne Rewrite-Regeln (GitHub Pages, nginx, S3, eigener Webspace).
   Gleiche Datei wie index.html: unbekannte Pfade liefern die App statt einer Fehlerseite.
   Azure/Netlify nutzen ihre eigenen Regeln (staticwebapp.config.json / _redirects). */
try {
  copyFileSync(indexPath, join(DIST, "404.html"));
  console.log("postbuild-web: 404.html ergänzt (Fallback für Hoster ohne Rewrite-Regeln).");
} catch {
  console.warn("postbuild-web: 404.html konnte nicht geschrieben werden.");
}
