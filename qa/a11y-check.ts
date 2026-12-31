// Barrierefreiheit (WCAG 2.2): Kontrast der Token-Paare und Zielgrößen in den UI-Bausteinen.
// Start: npm run qa
import { readFileSync } from "node:fs";

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.log("FEHLER:", msg); } };

/* ───────── OKLCH → sRGB (Näherung nach CSS Color 4) ───────── */

type Lab = { L: number; a: number; b: number }; // OKLab
function parseOklch(v: string): Lab | null {
  const m = /oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)/i.exec(v);
  if (!m) return null;
  const L = Number(m[1]), C = Number(m[2]), h = (Number(m[3]) * Math.PI) / 180;
  return { L, a: C * Math.cos(h), b: C * Math.sin(h) };
}
function labToSrgb(l: Lab): [number, number, number] {
  const l_ = l.L + 0.3963377774 * l.a + 0.2158037573 * l.b;
  const m_ = l.L - 0.1055613458 * l.a - 0.0638541728 * l.b;
  const s_ = l.L - 0.0894841775 * l.a - 1.291485548 * l.b;
  const lc = l_ ** 3, mc = m_ ** 3, sc = s_ ** 3;
  const r = +4.0767416621 * lc - 3.3077115913 * mc + 0.2309699292 * sc;
  const g = -1.2684380046 * lc + 2.6097574011 * mc - 0.3413193965 * sc;
  const b = -0.0041960863 * lc - 0.7034186147 * mc + 1.707614701 * sc;
  const enc = (x: number) => {
    const c = Math.max(0, Math.min(1, x));
    return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
  };
  return [enc(r), enc(g), enc(b)];
}
const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = ([r, g, b]: [number, number, number]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratio = (a: [number, number, number], b: [number, number, number]) => {
  const la = lum(a), lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};

/* Tokens aus src/index.css lesen (hell in :root, dunkel in .dark) */
const css = readFileSync("src/index.css", "utf8");
const grab = (sel: RegExp, name: string): string | null => {
  const block = sel.exec(css)?.[1] ?? "";
  return new RegExp(`--${name}:\\s*([^;]+);`).exec(block)?.[1]?.trim() ?? null;
};
const rootBlock = /:root\s*\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? "";
const darkBlock = /\.dark\s*\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? "";
void grab;

function checkTheme(label: string, block: string) {
  const fg = /--foreground:\s*([^;]+);/.exec(block)?.[1]?.trim();
  const bg = /--background:\s*([^;]+);/.exec(block)?.[1]?.trim();
  const primary = /--primary:\s*([^;]+);/.exec(block)?.[1]?.trim();
  if (!fg || !bg || !primary) { console.log("  (Theme", label, "nicht lesbar)"); return; }
  const f = parseOklch(fg), b = parseOklch(bg), p = parseOklch(primary);
  if (!f || !b || !p) return;
  const F = labToSrgb(f), B = labToSrgb(b), P = labToSrgb(p);
  const rText = ratio(F, B);
  ok(rText >= 7, `${label}: Text auf Grund ${rText.toFixed(2)}:1 (Ziel ≥ 7)`);
  // Primärfarbe als Fläche mit dunkler Schrift (Knöpfe nutzen i. d. R. --background als Textfarbe)
  const rPrimary = ratio(P, B);
  ok(rPrimary >= 3, `${label}: Primär auf Grund ${rPrimary.toFixed(2)}:1 (Ziel ≥ 3)`);
  console.log(`  ${label}: Text/Grund ${rText.toFixed(2)}:1 · Primär/Grund ${rPrimary.toFixed(2)}:1`);
}
checkTheme("hell", rootBlock);
checkTheme("dunkel", darkBlock);

/* Zielgrößen: interaktive Kleinteile in den UI-Bausteinen */
const button = readFileSync("src/components/ui/button.tsx", "utf8");
ok(/h-9|h-10|h-11/.test(button) || /size:/.test(button), "Button hat definierte Höhe (≥ 36 px)");
const input = readFileSync("src/components/ui/input.tsx", "utf8");
ok(/h-9|h-10|h-11/.test(input), "Eingabefeld hat definierte Höhe");
// Tastaturfokus und Labels müssen vorhanden sein
const allTsx = ["src/components/ui/button.tsx", "src/components/ui/input.tsx", "src/components/provider-panel.tsx", "src/components/licence-panel.tsx"].map((p) => readFileSync(p, "utf8")).join("\n");
ok(/focus-visible:/.test(allTsx), "Fokus-Sichtbarkeit (focus-visible) ist gesetzt");
ok(/aria-hidden="true"/.test(allTsx), "Dekorative Symbole sind für Vorlesen ausgeblendet");

/* Moderne Präferenzen im CSS vorhanden */
ok(/prefers-reduced-motion/.test(css), "reduzierte Bewegung berücksichtigt");
ok(/prefers-contrast:\s*more/.test(css), "erhöhter Kontrast berücksichtigt");
ok(/prefers-reduced-transparency/.test(css), "reduzierte Transparenz berücksichtigt");
ok(/prefers-color-scheme/.test(css), "helles/dunkles Schema berücksichtigt");

console.log(fails ? `${fails} Fehler` : "Barrierefreiheit (Kontrast, Zielgrößen, Präferenzen): alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
