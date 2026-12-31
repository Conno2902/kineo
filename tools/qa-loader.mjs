// Node-Loader für die QA-Skripte.
//
// Warum: Die Skripte in qa/ sind für `bun` geschrieben und importieren
//   • ohne Dateiendung   (`../src/lib/schema`)  → Node verlangt `.ts`
//   • über den TS-Alias   (`@/lib/schema`)      → Node kennt ihn nicht
// Beides löst dieser Loader auf, statt 34 Dateien umzuschreiben.
//
// Aufruf über qa/run-all.ts bzw. direkt:
//   node --experimental-strip-types --import ./tools/qa-register.mjs qa/<name>.ts
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, resolve as resolvePath } from "node:path";

// ── Minimale Browser-Attrappe ────────────────────────────────────────────────
// Einige Module (z. B. lib/device.ts) registrieren beim Laden Fenster-Ereignisse.
// Die QA-Skripte setzen `window = globalThis`; dort fehlen diese Methoden.
// Ergänzt werden nur Nebensächlichkeiten – keine Fachlogik.
const noop = () => {};
if (typeof globalThis.addEventListener !== "function") globalThis.addEventListener = noop;
if (typeof globalThis.removeEventListener !== "function") globalThis.removeEventListener = noop;
if (typeof globalThis.dispatchEvent !== "function") globalThis.dispatchEvent = () => true;
if (typeof globalThis.matchMedia !== "function") {
  globalThis.matchMedia = () => ({ matches: false, addEventListener: noop, removeEventListener: noop, addListener: noop, removeListener: noop });
}
if (typeof globalThis.clearTimeout !== "function") globalThis.clearTimeout = noop;
if (typeof globalThis.setTimeout !== "function") globalThis.setTimeout = noop;
if (typeof globalThis.requestAnimationFrame !== "function") globalThis.requestAnimationFrame = noop;

/** Muss zu `paths` in tsconfig.app.json passen (`@/*` → `./src/*`). */
const SRC_DIR = resolvePath(dirname(fileURLToPath(import.meta.url)), "..", "src");

const EXTENSIONS = [".ts", ".tsx", ".mts", ".js", ".mjs"];

function hasExtension(p) {
  return /\.[a-z0-9]+$/i.test(p);
}

/** Kandidaten in der Reihenfolge, in der TypeScript/bun sie auflösen würde. */
function candidates(base) {
  if (hasExtension(base)) return [base];
  const out = [];
  for (const ext of EXTENSIONS) out.push(base + ext);
  for (const ext of EXTENSIONS) out.push(resolvePath(base, `index${ext}`));
  return out;
}

/** Sucht die erste existierende Datei zu einem Pfad ohne Endung. */
function firstExisting(base) {
  for (const candidate of candidates(base)) {
    if (existsSync(candidate)) return candidate;
  }
  return undefined;
}

/** Dateiendungen, die Vite zu einer URL umwandelt (`assetsInclude` + Bilder/Töne). */
const ASSET_EXT =
  /\.(m4a|mp3|mp4|wav|ogg|webp|png|jpe?g|gif|svg|avif|glb|gltf|obj|stl|woff2?|ttf|otf|css)$/i;

/**
 * Lädt Quelldateien und ergänzt zwei Dinge, die Vite zur Bauzeit liefert:
 *  • `import.meta.env` (sonst wirft `platform.ts` beim Laden)
 *  • Asset-Importe (`import url from "./x.m4a"`) – Vite macht daraus eine URL,
 *    Node kennt die Endung nicht. Hier wird sie zur Datei-URL.
 */
export async function load(url, context, nextLoad) {
  // Asset-Import: als URL-Zeichenkette ausliefern, wie Vite es tut.
  if (url.startsWith("file:") && ASSET_EXT.test(url)) {
    return {
      format: "module",
      source: `export default ${JSON.stringify(url)};\n`,
      shortCircuit: true,
    };
  }
  if (url.startsWith("file:") && /\.(ts|tsx|mts|js|mjs)$/.test(url)) {
    const result = await nextLoad(url, context);
    const source = result.source;
    if (source != null) {
      const text = typeof source === "string" ? source : Buffer.from(source).toString("utf8");
      // Nur eingreifen, wenn die Datei überhaupt `import.meta.env` liest.
      if (text.includes("import.meta.env")) {
        const env = {
          DEV: false,
          PROD: true,
          MODE: "test",
          BASE_URL: "/",
          VITE_KINEO_PLATFORM: process.env.VITE_KINEO_PLATFORM ?? "web",
          VITE_KINEO_BASE: process.env.VITE_KINEO_BASE ?? "/",
        };
        // `import.meta` ist in ES-Modulen beschreibbar; ein Präfix genügt.
        const patched =
          `import.meta.env = ${JSON.stringify(env)};\n` + text;
        return { ...result, source: patched, format: result.format ?? "module" };
      }
    }
    return result;
  }
  return nextLoad(url, context);
}

export async function resolve(specifier, context, nextResolve) {
  // 1) TS-Alias `@/…` → `<projekt>/src/…`
  if (specifier === "@" || specifier.startsWith("@/")) {
    const rest = specifier === "@" ? "" : specifier.slice(2);
    const found = firstExisting(resolvePath(SRC_DIR, rest));
    if (found) return { url: pathToFileURL(found).href, shortCircuit: true };
  }

  const isPathLike =
    specifier.startsWith(".") || specifier.startsWith("/") || specifier.startsWith("file:");
  if (!isPathLike) return nextResolve(specifier, context);

  // 2) Der Standardweg trifft zu (Endung vorhanden) – nichts ändern.
  //    Auch ein Verzeichnis-Import (`../src/i18n`) landet hier als Fehler:
  //    Node kennt dort kein `index.ts`, bun/TypeScript schon.
  try {
    return await nextResolve(specifier, context);
  } catch (err) {
    const recoverable =
      err?.code === "ERR_MODULE_NOT_FOUND" || err?.code === "ERR_UNSUPPORTED_DIR_IMPORT";
    if (!recoverable) throw err;
  }

  // 3) Ausgehend vom importierenden Modul die Endung ergänzen.
  const parentUrl = context?.parentURL;
  let base;
  if (specifier.startsWith("file:")) {
    base = fileURLToPath(specifier);
  } else if (specifier.startsWith("/")) {
    base = specifier;
  } else if (parentUrl) {
    base = resolvePath(dirname(fileURLToPath(parentUrl)), specifier);
  } else {
    base = resolvePath(process.cwd(), specifier);
  }

  const found = firstExisting(base);
  if (found) return { url: pathToFileURL(found).href, shortCircuit: true };

  // Nichts gefunden: den ursprünglichen Fehler weiterreichen.
  return nextResolve(specifier, context);
}
