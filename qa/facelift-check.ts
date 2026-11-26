// Facelift „Ruhige Energie“ (26.11.2026) – Prüfung von Gestaltungsregeln im Code:
// Sitzuhr-Logik, Design-Token, keine zwecklosen Daueranimationen, Auswahl in Tinte statt Akzentfarbe,
// Pausen-Start als Übergang aus dem Knopf (mit Schutz für langsame Geräte und „Bewegung reduzieren“), Klassen ohne Namensgleichheit.
// Aufruf: bun qa/facelift-check.ts   (Exit-Code 1 bei Fehlern)
import { readFileSync } from "node:fs";
const { dialTone, dialFrac, dialTicksOn } = await import("../src/lib/sit-dial");

let ok = 0;
const fails: string[] = [];
const check = (c: boolean, m: string) => { if (c) ok++; else fails.push(m); };
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

/* 1) Sitzuhr: Ton und Bogen */
const tones: [number, boolean, string][] = [[0, true, "calm"], [24, true, "calm"], [25, true, "due"], [44, true, "due"], [45, true, "warn"], [59, true, "warn"], [60, true, "alarm"], [130, true, "alarm"], [130, false, "idle"], [-5, true, "calm"]];
for (const [m, a, t] of tones) check(dialTone(m, a) === t, `Sitzuhr-Ton ${m} Min (${a ? "Arbeitszeit" : "frei"}) = ${t}, ist ${dialTone(m, a)}`);
check(dialFrac(30, true) === 0.5 && dialFrac(90, true) === 1 && dialFrac(30, false) === 0, "Sitzuhr-Bogen: 30 Min = halb, ab 60 voll, außerhalb der Arbeitszeit leer");
check(dialTicksOn(0, true) === 0 && dialTicksOn(5, true) === 1 && dialTicksOn(6, true) === 2 && dialTicksOn(60, true) === 12 && dialTicksOn(130, false) === 0, "Sitzuhr: leuchtende Striche je angefangene 5 Minuten");

/* 2) Design-Token und Facelift-Block */
const css = read("src/index.css");
const fl = css.slice(css.indexOf("Facelift „Ruhige Energie“"));
check(fl.length > 2000, "Facelift-Block in index.css vorhanden");
for (const tok of ["--mv-ease", "--mv-d-press", "--mv-d-hover", "--mv-d-pop", "--mv-d-sheet", "--mv-d-page", "--mv-hair", "--mv-hl", "--mv-e1", "--mv-e2", "--mv-e3", "--mv-calm"]) check(new RegExp(`${tok}:`).test(fl), `Token ${tok} definiert`);
check(/\.dark\s*\{[^}]*--mv-e1:/.test(fl), "Schatten-Token auch für Dunkel");
check(/html\.dark:not\(\.mv-studio\):not\(\[data-oled="1"\]\)\s*\{[^}]*--background: oklch\(0\.158 0\.009 262\)/.test(fl), "Dunkel im Büro: Graphit, Studio und Tiefschwarz bleiben unberührt");

/* 3) Keine zwecklosen Daueranimationen */
check(/\.mv-cta::before, \.mv-cta::after \{ content: none; \}/.test(fl), "Hauptaktion ohne umlaufende Regenbogenkante");
check(/\.mv-cta \.mv-shine \{ animation: mv-sweep [^}]*1 both; \}/.test(fl), "Glanz der Hauptaktion nur einmal (nicht endlos)");
for (const sel of [".mv-wordmark, .mv-gradient-text { animation: none", ".mv-orbit { animation: none", ".mv-world-buero::after { animation: none", ".mv-world-studio::before { animation: none", ".mv-world-studio img { animation: none"]) check(fl.includes(sel), `Daueranimation abgeschaltet: ${sel.split(" {")[0]}`);
check(!/infinite/.test(fl), "Facelift fügt keine Endlos-Animation hinzu");
check(/@keyframes mv-enter2 \{ from \{ opacity: 0; transform: translateY\(8px\); \} \}/.test(fl), "Seitenwechsel ohne Weichzeichner-Filter");

check(/\.mv-cta\.mv-cta\.bg-foreground \{ background: var\(--foreground\)/.test(fl), "Studio-Takt: Haupt-Knopf bleibt in Tinte");
check(/\.mv-cta\.mv-cta\.bg-white \{ background:/.test(fl), "Geschichten: heller Knopf bleibt hell");

/* 4) Bewegung reduzieren / erzwungene Farben */
const rm = fl.slice(fl.indexOf("@media (prefers-reduced-motion: reduce)"));
check(/\.mv-seg-thumb[^{]*\{ transition: none; \}/.test(rm) && /\.mv-cta \.mv-shine[^{]*\{ animation: none !important; \}/.test(rm), "Bewegung reduzieren: Markierung springt, kein Glanz");
check(/html\.mv-reduce \.mv-seg-thumb/.test(fl), "App-Schalter „Bewegung reduzieren“ greift auch");
check(/@media \(forced-colors: active\)[\s\S]*\.mv-seg-thumb \{ background: Highlight/.test(fl), "Erzwungene Farben: Auswahl in Systemfarbe");

/* 5) Auswahl in Tinte statt Akzentfarbe */
const tabs = read("src/components/chapter-tabs.tsx"), ui = read("src/components/movelet-ui.tsx"), kb = read("src/components/knowledge-box.tsx");
check(tabs.includes("mv-seg-thumb") && tabs.includes('"--i"') && !/on \? "bg-primary/.test(tabs), "Kapitel-Leiste: gleitende Markierung, keine Akzentfläche");
check(ui.includes('"mv-seg-on font-semibold"') && !/on \? "bg-primary/.test(ui), "Segment-Auswahl in Tinte");
check(kb.includes('"mv-seg-on"'), "Wissensbox-Reiter in Tinte");
check(/\.mv-seg-on-text \{ color: var\(--background\); \}/.test(fl) && /\.mv-seg-thumb \{[^}]*background: var\(--foreground\)/.test(fl), "Tinte = Vordergrundfarbe, Schrift = Hintergrundfarbe (hoher Kontrast)");

/* 6) Pausen-Start aus dem Knopf */
const home = read("src/pages/home.tsx"), tt = read("src/components/training/training-tab.tsx"), mt = read("src/lib/motion-tokens.ts");
check(/const setView = useCallback\(\(v: View\) => \{\s*if \(v\.kind === "player"\) \{ viewTransition\(\(\) => setViewRaw\(v\), tapPoint\(\), "start"\); return; \}/.test(home), "Büro: jeder Pausen-Start läuft über den Übergang");
check(/viewTransition\(\(\) => \{ setActive\(\{ w: fit, idx: 0, startedAt: Date\.now\(\) \}\); setPreview\(null\); \}, tapPoint\(\), "start"\)/.test(tt), "Studio: Workout-Start läuft über den Übergang");
check(/reduced\) \{ fn\(\); return; \}/.test(mt), "Bewegung reduzieren: sofort ohne Übergang");
check(/skipTransition\?\.\(\)/.test(mt) && /, 450\)/.test(mt), "Langsames Gerät: nach 450 ms ohne Übergang weiter");
check(/addEventListener\("click"[\s\S]*capture: true/.test(mt) && !/pointerdown/.test(mt), "Tipp-Ort über Klick (Erfassungsphase), keine Zeichen-Ereignisse");
check(/html\.mv-reveal|html\.mv-vt-reveal\.mv-vt-start::view-transition-new\(root\)/.test(fl), "Start-Übergang hat eigene Dauer");

/* 7) Neue Klassen ohne Namensgleichheit mit älteren Regeln */
const before = css.slice(0, css.indexOf("Facelift „Ruhige Energie“"));
for (const c of ["mv-segbar", "mv-seg-thumb", "mv-seg-on", "mv-dial", "mv-fold", "mv-tile", "mv-askorb", "mv-chrome-btn", "mv-stage-title", "mv-sweep"]) check(!new RegExp(`\\.${c}(?![-\\w])`).test(before), `Klasse .${c} war vorher nicht belegt`);

/* 8) Sitzuhr und Gruppe im Einsatz */
check(/<SitDial minutes=\{sitMin\} active=\{inWork\}/.test(home), "Heute: Sitzuhr statt einfachem Ring");
check((home.match(/className="mv-fold /g) ?? []).length === 3, "Heute: drei aufklappbare Zeilen bilden eine Gruppe");
check(/lg:grid lg:grid-cols-\[auto_minmax\(0,1fr\)\]/.test(home), "Rechner: Heldenfläche als Raster (Uhr links, Gruß rechts)");

console.log(`Facelift: ${ok}/${ok + fails.length} Prüfungen ok`);
if (fails.length) { for (const f of fails) console.log("  ✗", f); process.exit(1); }
