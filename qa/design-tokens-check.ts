// Design-Prüfung: Farbtinten und Flächen, auf denen weiße Schrift steht, müssen lesbar sein.
// Geprüft wird gegen WCAG 2.2 (4,5:1 für Text, 3:1 für große Schrift) – rein rechnerisch, ohne Browser.
// Start: npm run qa
import { readFileSync } from "node:fs";

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) fails++; console.log(c ? `ok   ${msg}` : `FEHLER ${msg}`); };

/* OKLCH → sRGB (Näherung wie in CSS Color 4) */
function oklchToRgb(L: number, C: number, hDeg: number): [number, number, number] {
  const h = (hDeg * Math.PI) / 180;
  const a = C * Math.cos(h), b = C * Math.sin(h);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3, m = m_ ** 3, s = s_ ** 3;
  const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bl = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
  const f = (x: number) => {
    const c = Math.max(0, Math.min(1, x));
    return Math.round((c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055) * 255);
  };
  return [f(r), f(g), f(bl)];
}
const lum = ([r, g, b]: [number, number, number]) => {
  const f = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const contrast = (a: [number, number, number], b: [number, number, number]) => {
  const l1 = lum(a), l2 = lum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};
const WHITE: [number, number, number] = [255, 255, 255];
const PAGE_DARK: [number, number, number] = [9, 10, 14];
const PAGE_LIGHT: [number, number, number] = [246, 247, 249];

/* 1) Die Tinten müssen in src/index.css definiert sein (hell und dunkel) */
const css = readFileSync("src/index.css", "utf8");
for (const name of ["--mv-buero-ink", "--mv-buero-deep", "--mv-studio-ink", "--mv-studio-deep"]) {
  ok(css.includes(`${name}:`), `${name} ist definiert`);
}
ok(/html\.dark \{[\s\S]{0,200}--mv-buero-ink/.test(css), "helle Tinte für dunkles Design gesetzt");
ok(/html\.dark \{[\s\S]{0,300}--mv-studio-ink/.test(css), "helle Studio-Tinte für dunkles Design gesetzt");

/* 2) Kontraste der Tinten (Büro-Farbton 65, Studio-Farbton 42 – Vorgabewerte) */
const bueroInkLight = oklchToRgb(0.46, 0.11, 65);
ok(contrast(bueroInkLight, PAGE_LIGHT) >= 4.5, `Büro-Tinte hell auf heller Seite (${contrast(bueroInkLight, PAGE_LIGHT).toFixed(2)}:1 ≥ 4,5)`);
const bueroInkDark = oklchToRgb(0.78, 0.13, 65);
ok(contrast(bueroInkDark, PAGE_DARK) >= 4.5, `Büro-Tinte dunkel auf dunkler Seite (${contrast(bueroInkDark, PAGE_DARK).toFixed(2)}:1 ≥ 4,5)`);
const studioInkLight = oklchToRgb(0.46, 0.19 * 0.6, 42);
ok(contrast(studioInkLight, PAGE_LIGHT) >= 4.5, `Studio-Tinte hell auf heller Seite (${contrast(studioInkLight, PAGE_LIGHT).toFixed(2)}:1 ≥ 4,5)`);
const studioInkDark = oklchToRgb(0.79, 0.19 * 0.8, 42);
ok(contrast(studioInkDark, PAGE_DARK) >= 4.5, `Studio-Tinte dunkel auf dunkler Seite (${contrast(studioInkDark, PAGE_DARK).toFixed(2)}:1 ≥ 4,5)`);

/* 3) Flächen mit weißer Schrift: die alte Farbe (0,7/0,14 Büro bzw. 0,69/0,19 Studio) war zu hell */
const altBuero = oklchToRgb(0.7, 0.14, 65);
ok(contrast(WHITE, altBuero) < 3, `alte Büro-Fläche war zu hell für Weiß (${contrast(WHITE, altBuero).toFixed(2)}:1)`);
const deepBuero = oklchToRgb(0.42, 0.12, 65);
ok(contrast(WHITE, deepBuero) >= 4.5, `Büro-Fläche mit weißer Schrift (${contrast(WHITE, deepBuero).toFixed(2)}:1 ≥ 4,5)`);
const altStudio = oklchToRgb(0.69, 0.19, 42);
ok(contrast(WHITE, altStudio) < 3, `alte Studio-Fläche war zu hell für Weiß (${contrast(WHITE, altStudio).toFixed(2)}:1)`);
const deepStudio = oklchToRgb(0.42, 0.19 * 0.8, 42);
ok(contrast(WHITE, deepStudio) >= 4.5, `Studio-Fläche mit weißer Schrift (${contrast(WHITE, deepStudio).toFixed(2)}:1 ≥ 4,5)`);

/* 4) Kein Text auf der hellen Weltfarbe mehr: die Quelltexte dürfen die alte Farbe nicht als Schriftfarbe nutzen */
const src = ["src/pages/home.tsx", "src/components/day-rings.tsx", "src/components/week-board.tsx", "src/components/pause-companion.tsx"]
  .map((f) => readFileSync(f, "utf8")).join("\n");
const oldAsText = (src.match(/text-\[var\(--mv-(buero|studio)\)\]/g) ?? []).length;
ok(oldAsText === 0, `keine Schrift in der hellen Weltfarbe mehr (${oldAsText} Stellen)`);

console.log(fails ? `${fails} Fehler` : "Design-Tokens: alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
