// Registriert den QA-Loader und richtet die Browser-Attrappe ein.
// Aufruf:
//   node --experimental-strip-types --import ./tools/qa-register.mjs qa/<name>.ts
//
// Warum getrennt: `--import` läuft im Hauptthread, `register()` startet die
// Hooks in einem eigenen Thread. Globals, die die Module beim Laden brauchen
// (window.addEventListener & Co.), müssen deshalb hier gesetzt werden, nicht
// in qa-loader.mjs.
import { register } from "node:module";
import { pathToFileURL } from "node:url";

/* ── Minimale Browser-Attrappe (nur Nebensächliches, keine Fachlogik) ── */
const noop = () => {};
const g = globalThis;

const add = (name, value) => {
  if (typeof g[name] !== "function" && typeof g[name] !== "object") {
    try { g[name] = value; } catch { /* schreibgeschützt */ }
  }
};

add("addEventListener", noop);
add("removeEventListener", noop);
add("dispatchEvent", () => true);
add("matchMedia", () => ({
  matches: false,
  media: "",
  addEventListener: noop,
  removeEventListener: noop,
  addListener: noop,
  removeListener: noop,
}));
add("requestAnimationFrame", noop);
add("cancelAnimationFrame", noop);

// `window` selbst: Skripte setzen oft `window = globalThis`. Fehlt es, hier
// einmalig auf globalThis zeigen, damit `window.addEventListener` greift.
if (typeof g.window === "undefined") {
  try { g.window = g; } catch { /* schreibgeschützt */ }
}
// `document`-Grundgerüst, damit Module, die es beim Laden lesen, nicht werfen.
if (typeof g.document === "undefined") {
  try {
    g.document = {
      documentElement: {
        dataset: {},
        style: { setProperty: noop, fontSize: "" },
        classList: { toggle: noop, add: noop, remove: noop, contains: () => false },
        setAttribute: noop,
        removeAttribute: noop,
        lang: "de",
      },
      body: { appendChild: noop, removeChild: noop },
      addEventListener: noop,
      removeEventListener: noop,
      createElement: () => ({ style: {}, setAttribute: noop, appendChild: noop, click: noop, remove: noop }),
      querySelector: () => null,
      querySelectorAll: () => [],
      getElementById: () => null,
    };
  } catch { /* schreibgeschützt */ }
}

register("./qa-loader.mjs", pathToFileURL(import.meta.filename));
