// Kleiner statischer Server nur zum lokalen Prüfen des gebauten Stands (dist/).
// Start: node tools/serve-dist.mjs [port]
// Nicht Teil der App – dient der Abnahme im Browser.
import { createServer } from "node:http";
import { existsSync, statSync, createReadStream } from "node:fs";
import { extname, join, resolve } from "node:path";

const ROOT = resolve("dist");
const PORT = Number(process.argv[2] ?? 4310);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".m4a": "audio/mp4",
  ".mp4": "video/mp4",
  ".woff2": "font/woff2",
};

if (!existsSync(join(ROOT, "index.html"))) {
  console.error(`Kein Build gefunden: ${ROOT}/index.html fehlt. Zuerst "npm run build:web".`);
  process.exit(1);
}

createServer((req, res) => {
  const path = decodeURIComponent((req.url ?? "/").split("?")[0]);
  let file = join(ROOT, path);
  if (!existsSync(file) || statSync(file).isDirectory()) file = join(ROOT, "index.html"); // SPA-Fallback
  res.writeHead(200, {
    "Content-Type": TYPES[extname(file)] ?? "application/octet-stream",
    "Cache-Control": "no-store",
  });
  createReadStream(file).pipe(res);
}).listen(PORT, "127.0.0.1", () => {
  console.log(`dist/ läuft auf http://127.0.0.1:${PORT}/`);
});
