// Kopiert die Laufzeit-Teile der Sprach-Engine aus node_modules nach public/voice/.
// Sie werden mitgehostet, damit die Synthese ohne fremde Server und offline läuft.
import { copyFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";

const OUT = join(process.cwd(), "public", "voice");
const SOURCES = [
  ["node_modules/onnxruntime-web/dist/esm/ort.wasm.min.js", "ort.wasm.min.js"],
  ["node_modules/onnxruntime-web/dist/ort-wasm-simd.wasm", "ort-wasm-simd.wasm"],
  ["node_modules/@diffusionstudio/piper-wasm/build/piper_phonemize.js", "piper_phonemize.js"],
  ["node_modules/@diffusionstudio/piper-wasm/build/piper_phonemize.wasm", "piper_phonemize.wasm"],
  ["node_modules/@diffusionstudio/piper-wasm/build/piper_phonemize.data", "piper_phonemize.data"],
];

mkdirSync(OUT, { recursive: true });
let total = 0;
for (const [from, to] of SOURCES) {
  const src = join(process.cwd(), from);
  const dst = join(OUT, to);
  if (!existsSync(src)) {
    console.error(`voice-assets: FEHLT ${from} – bitte npm install ausführen`);
    process.exit(1);
  }
  mkdirSync(dirname(dst), { recursive: true });
  copyFileSync(src, dst);
  total += statSync(dst).size;
}
console.log(`voice-assets: ${SOURCES.length} Dateien nach public/voice (${(total / 1024 / 1024).toFixed(1)} MB)`);

/* Stimm-Modelle: standardmäßig NICHT mitgebaut (das wären 123 MB). Der Browser lädt
   sie beim Aktivieren – zuerst vom eigenen Server, sonst von HuggingFace (siehe voice-engine.ts).
   Wer sie selbst hosten will: KINEO_VOICE_MODELS=1 setzen. */
const MODELS = join(OUT, "models");
const MODELS_SRC = join(process.cwd(), "tools", "voice-models");
if (process.env.KINEO_VOICE_MODELS === "1" && existsSync(MODELS_SRC)) {
  mkdirSync(MODELS, { recursive: true });
  let m = 0;
  for (const [from, to] of [
    ["de_DE-thorsten-medium.onnx", "de_DE-thorsten-medium.onnx"],
    ["de_DE-thorsten-medium.onnx.json", "de_DE-thorsten-medium.onnx.json"],
    ["de_DE-kerstin-low.onnx", "de_DE-kerstin-low.onnx"],
    ["de_DE-kerstin-low.onnx.json", "de_DE-kerstin-low.onnx.json"],
  ]) {
    const src = join(MODELS_SRC, from);
    if (!existsSync(src)) continue;
    copyFileSync(src, join(MODELS, to));
    m += statSync(join(MODELS, to)).size;
  }
  console.log(`voice-assets: Stimm-Modelle nach public/voice/models (${(m / 1024 / 1024).toFixed(1)} MB)`);
} else {
  console.log("voice-assets: keine Stimm-Modelle unter tools/voice-models – Engine läuft, Stimme fehlt bis zum Nachladen.");
}
