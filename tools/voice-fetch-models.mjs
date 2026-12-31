// Holt die Stimm-Modelle der neuronalen Sprach-Engine (Piper) nach tools/voice-models/.
// Nur zur Bauzeit des Betreibers – im Betrieb lädt der Browser die Dateien vom eigenen Server.
// Aufruf: node tools/voice-fetch-models.mjs   (lädt nur, was fehlt)
import { createWriteStream, existsSync, mkdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { pipeline as streamPipeline } from "node:stream/promises";
import { Readable } from "node:stream";

const BASE = "https://huggingface.co/rhasspy/piper-voices/resolve/main/de/de_DE";
const OUT = join(process.cwd(), "tools", "voice-models");
const FILES = [
  "thorsten/medium/de_DE-thorsten-medium.onnx",
  "thorsten/medium/de_DE-thorsten-medium.onnx.json",
  "kerstin/low/de_DE-kerstin-low.onnx",
  "kerstin/low/de_DE-kerstin-low.onnx.json",
];

mkdirSync(OUT, { recursive: true });
for (const rel of FILES) {
  const name = rel.split("/").pop();
  const dst = join(OUT, name);
  if (existsSync(dst) && statSync(dst).size > 1000) {
    console.log(`vorhanden: ${name}`);
    continue;
  }
  const url = `${BASE}/${rel}`;
  console.log(`lade ${name} …`);
  const res = await fetch(url);
  if (!res.ok || !res.body) { console.error(`FEHLER ${name}: HTTP ${res.status}`); process.exitCode = 1; continue; }
  await streamPipeline(Readable.fromWeb(res.body), createWriteStream(dst));
  console.log(`ok ${name} (${(statSync(dst).size / 1024 / 1024).toFixed(1)} MB)`);
}
