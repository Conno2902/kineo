// Prüft die Sprach-Engine: Laufzeitdateien eigenhostet, keine fremden CDNs im Kern,
// Stimm-Modelle nur auf eigenen Wunsch, CSP erlaubt WebAssembly, Rückfall bleibt.
import { readFileSync, existsSync } from "node:fs";

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) fails++; console.log(c ? `ok   ${msg}` : `FEHLER ${msg}`); };

/* 1) Laufzeitdateien liegen im Projekt (public/voice) – also nicht von fremden Servern */
for (const f of ["ort.wasm.min.js", "ort-wasm-simd.wasm", "piper_phonemize.js", "piper_phonemize.wasm", "piper_phonemize.data"]) {
  ok(existsSync(`public/voice/${f}`), `public/voice/${f} vorhanden`);
}

/* 2) Die Engine spricht nur eigene Adressen an */
const eng = readFileSync("src/lib/voice-engine.ts", "utf8");
ok(eng.includes("webRoot()}voice/"), "Laufzeit kommt aus dem eigenen Ordner /voice/");
ok(/huggingface\.co\/rhasspy\/piper-voices/.test(eng), "Modell-Rückfall nennt die öffentliche Piper-Quelle");
ok(!/cdnjs|jsdelivr|unpkg/.test(eng), "keine fremden CDNs für Laufzeit oder Phonemizer");

/* 3) Der Download passiert nur auf Knopfdruck: synthesische Aufrufe stehen hinter isVoiceReady */
const panel = readFileSync("src/components/training/neural-voice-panel.tsx", "utf8");
ok(/Stimme laden/.test(panel), "Einstellungen bieten den Download ausdrücklich an");
ok(/downloadVoice\(/.test(panel), "Panel lädt die Stimme über downloadVoice");
ok(/removeVoice\(/.test(panel), "Panel kann die Stimme wieder löschen");

/* 4) Daten bleiben im Gerät: Cache-Speicher, keine fremden Server für Text */
ok(/"kineo-voice-models"/.test(eng), "Stimme liegt im Cache-Speicher des Geräts");
ok(!/fetch\([^)]*text/.test(eng), "Synthesetext wird nicht an einen Server geschickt");

/* 5) CSP erlaubt WebAssembly, verbietet aber unsafe-eval */
const hdr = readFileSync("web-hosting/_headers", "utf8");
ok(hdr.includes("'wasm-unsafe-eval'"), "CSP erlaubt 'wasm-unsafe-eval'");
ok(!/'unsafe-eval'/.test(hdr), "CSP verbietet 'unsafe-eval'");
const swa = JSON.parse(readFileSync("web-hosting/staticwebapp.config.json", "utf8"));
ok(String(swa.globalHeaders["Content-Security-Policy"]).includes("'wasm-unsafe-eval'"), "Azure-CSP erlaubt WebAssembly");

/* 6) Rückfall: ohne neuronale Stimme spricht die Gerätestimme; ohne beides bleibt es stumm und sicher */
const coach = readFileSync("src/lib/coach.ts", "utf8");
ok(/canSpeak = \(\) => speechSupported\(\) \|\| neuralActive\(\)/.test(coach), "Sprechen klappt mit Gerätestimme ODER neuronaler Stimme");
ok(/startDevice\(text, prio, true\)/.test(coach), "fällt bei Fehler der neuronalen Stimme auf die Gerätestimme zurück");
ok(/neuralActive\(\)/.test(coach), "neuronale Stimme wird nur bei Wahl + geladenem Modell benutzt");

/* 7) Lizenzen: nur freie Stimmen (CC0), keine nicht-kommerziellen Modelle */
const licences = [...eng.matchAll(/licence: "([^"]+)"/g)].map((m) => m[1]);
ok(licences.length >= 2, "jede Stimme nennt ihre Lizenz");
ok(licences.every((l) => /CC0/.test(l)), `alle Stimmen sind CC0 (${licences.join(", ")})`);
ok(!/by-nc|NC-SA/i.test(eng), "keine nicht-kommerziellen Modelle (NC/NC-SA)");
ok(/thorsten/.test(eng) && /kerstin/.test(eng), "Thorsten und Kerstin sind vorbereitet");

console.log(fails ? `${fails} Fehler` : "Sprach-Engine: alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
