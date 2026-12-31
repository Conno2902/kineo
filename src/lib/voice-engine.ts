// Sprach-Engine im Gerät: neuronale Sprachsynthese (Piper/VITS über ONNX Runtime Web).
// Alles läuft lokal – kein Server, keine fremden CDNs. Die Laufzeitdateien liegen unter /voice/,
// die Stimm-Modelle lädt der Nutzer bewusst nach (einmalig ~60 MB) und sie bleiben im Gerät.
//
// Beide Wege werden hier gehalten:
//   • Web-Speech (Gerätestimmen) – schnell, aber klanglich vom Gerät abhängig (Rückfall).
//   • Neuronale Stimme (Piper) – gleichmäßig gut, offline, Text verlässt das Gerät nie.

import { webRoot } from "@/lib/platform";
import { getLang } from "@/i18n";

export type VoiceEngine = "neural" | "device";

export interface NeuralVoice {
  id: string;
  name: string;
  desc: string;
  /** Größe des Modells in MB (Download) */
  mb: number;
  /** Dateiname des Modells auf dem eigenen Server */
  file: string;
  /** Lizenz der Stimme (Kurzform für die Anzeige) */
  licence: string;
  lang: "de" | "en";
}

/** Verfügbare Stimmen. Alle CC0 bzw. CC-BY – siehe docs/66_Stimme.md. */
export const NEURAL_VOICES: NeuralVoice[] = [
  { id: "thorsten", name: "Thorsten", desc: "Männlich, ruhig und deutlich – der Standard für Deutsch.", mb: 60, file: "de_DE-thorsten-medium.onnx", licence: "CC0", lang: "de" },
  { id: "kerstin", name: "Kerstin", desc: "Weiblich, freundlich – etwas weicher im Klang.", mb: 60, file: "de_DE-kerstin-low.onnx", licence: "CC0", lang: "de" },
];

const ENGINE_KEY = "kineo:voiceEngine";
const NEURAL_KEY = "kineo:neuralVoice";

export function getEnginePref(): VoiceEngine {
  try { return localStorage.getItem(ENGINE_KEY) === "device" ? "device" : "neural"; } catch { return "neural"; }
}
export function setEnginePref(v: VoiceEngine) {
  try { localStorage.setItem(ENGINE_KEY, v); } catch { /* voll */ }
}
export function getNeuralVoice(): NeuralVoice {
  try {
    const id = localStorage.getItem(NEURAL_KEY);
    return NEURAL_VOICES.find((v) => v.id === id) ?? NEURAL_VOICES[0];
  } catch { return NEURAL_VOICES[0]; }
}
export function setNeuralVoice(id: string) {
  try { localStorage.setItem(NEURAL_KEY, id); } catch { /* voll */ }
}

/* ── Fähigkeiten des Geräts ─────────────────────────────────────────────── */

/** Kann dieses Gerät die neuronale Stimme laden und abspielen? */
export function neuralSupported(): boolean {
  return typeof window !== "undefined"
    && typeof fetch === "function"
    && typeof WebAssembly !== "undefined"
    && typeof Worker !== "undefined"
    && "caches" in window;
}

/** Wie viel Speicher hat das Gerät (navigator.storage.estimate)? null = unbekannt. */
export async function storageQuotaMb(): Promise<number | null> {
  try {
    const est = await navigator.storage?.estimate?.();
    return est?.quota ? Math.round(est.quota / 1024 / 1024) : null;
  } catch { return null; }
}

/* ── Modell-Speicher (Cache Storage) ────────────────────────────────────── */

const MODEL_CACHE = "kineo-voice-models";

/** Eigener Server zuerst; wenn dort nicht vorhanden, die öffentliche Quelle der Stimme. */
function modelUrls(file: string): string[] {
  return [`${webRoot()}voice/models/${file}`, `https://huggingface.co/rhasspy/piper-voices/resolve/main/de/de_DE/${HQ_PATH[file] ?? ""}`];
}

/** Pfad der Modell-Datei in der Quelle (Vergleichszeichenkette zu modelUrls). */
const HQ_PATH: Record<string, string> = {
  "de_DE-thorsten-medium.onnx": "thorsten/medium/de_DE-thorsten-medium.onnx",
  "de_DE-thorsten-medium.onnx.json": "thorsten/medium/de_DE-thorsten-medium.onnx.json",
  "de_DE-kerstin-low.onnx": "kerstin/low/de_DE-kerstin-low.onnx",
  "de_DE-kerstin-low.onnx.json": "kerstin/low/de_DE-kerstin-low.onnx.json",
};

function modelUrl(file: string): string { return modelUrls(file)[0]; }

/** Holt die Datei: eigener Server, sonst öffentliche Quelle. Der Cache-Schlüssel ist der eigene Pfad. */
async function fetchModel(file: string): Promise<Response> {
  let last = 0;
  for (const url of modelUrls(file)) {
    const res = await fetch(url);
    if (res.ok) return res;
    last = res.status;
  }
  throw new Error(`Modell nicht erreichbar (${last})`);
}

async function cacheOpen(): Promise<Cache | null> {
  try { return await caches.open(MODEL_CACHE); } catch { return null; }
}

/** Ist die Stimme schon heruntergeladen? */
export async function isVoiceReady(id: string): Promise<boolean> {
  const v = NEURAL_VOICES.find((x) => x.id === id);
  if (!v) return false;
  const c = await cacheOpen();
  if (!c) return false;
  return !!(await c.match(modelUrl(v.file))) && !!(await c.match(modelUrl(`${v.file}.json`)));
}

/** Lädt Stimme + Konfiguration in den Cache. progress: 0..1 (-1 = unbekannt). */
export async function downloadVoice(id: string, onProgress?: (fraction: number) => void): Promise<void> {
  const v = NEURAL_VOICES.find((x) => x.id === id);
  if (!v) throw new Error("unbekannte Stimme");
  const c = await cacheOpen();
  if (!c) throw new Error("Speicher nicht verfügbar");
  for (const name of [v.file, `${v.file}.json`]) {
    const url = modelUrl(name);
    if (await c.match(url)) { onProgress?.(1); continue; }
    const res = await fetchModel(name);
    const total = Number(res.headers.get("content-length") ?? 0);
    if (total > 0 && res.body) {
      const reader = res.body.getReader();
      const parts: BlobPart[] = [];
      let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value);
        got += value.length;
        onProgress?.(Math.min(0.99, got / total));
      }
      await c.put(url, new Response(new Blob(parts, { type: "application/octet-stream" })));
    } else {
      await c.put(url, res.clone());
    }
  }
  onProgress?.(1);
}

/** Löscht eine heruntergeladene Stimme (Speicher freigeben). */
export async function removeVoice(id: string): Promise<void> {
  const v = NEURAL_VOICES.find((x) => x.id === id);
  if (!v) return;
  const c = await cacheOpen();
  if (!c) return;
  await c.delete(modelUrl(v.file));
  await c.delete(modelUrl(`${v.file}.json`));
}

/* ── Synthese ───────────────────────────────────────────────────────────── */

export interface SynthResult { wav: Blob; durationMs: number }

let pipeline: Promise<NeuralPipeline> | null = null;

interface NeuralPipeline {
  run(text: string, file: string): Promise<SynthResult>;
}

/** Startet die Synthese für den gewählten Text. Wirft, wenn die Stimme nicht bereit ist. */
export async function synthesizeNeural(text: string, id = getNeuralVoice().id): Promise<Blob> {
  if (!neuralSupported()) throw new Error("neuronale Stimme wird von diesem Gerät nicht unterstützt");
  const v = NEURAL_VOICES.find((x) => x.id === id);
  if (!v) throw new Error("unbekannte Stimme");
  if (!(await isVoiceReady(id))) throw new Error("Stimme ist noch nicht heruntergeladen");
  if (!pipeline) pipeline = createPipeline();
  const p = await pipeline;
  const { wav } = await p.run(text, v.file);
  return wav;
}

/** Lädt die Laufzeit einmalig (Phonemizer + ONNX) und hält sie. */
async function createPipeline(): Promise<NeuralPipeline> {
  const root = `${webRoot()}voice/`;
  const ort = await import(/* @vite-ignore */ `${root}ort.wasm.min.js`);
  ort.env.wasm.wasmPaths = root;
  ort.env.wasm.numThreads = 1;

  await loadScript(`${root}piper_phonemize.js`);
  const createPhonemize = (window as unknown as { createPiperPhonemize?: (opts: unknown) => Promise<{ callMain(args: string[]): void }> }).createPiperPhonemize;
  if (typeof createPhonemize !== "function") throw new Error("Phonemizer fehlt");

  const cache = await cacheOpen();
  if (!cache) throw new Error("Speicher nicht verfügbar");

  const models = new Map<string, unknown>();
  const configs = new Map<string, { espeak: { voice: string }; audio: { sample_rate: number }; inference: { noise_scale: number; length_scale: number; noise_w: number } }>();

  async function sessionFor(file: string) {
    let s = models.get(file) as { run: (o: unknown) => Promise<{ output: { data: Float32Array } }> } | undefined;
    if (s) return s;
    const hit = await cache!.match(modelUrl(file));
    if (!hit) throw new Error("Modell fehlt im Speicher");
    const buf = new Uint8Array(await hit.arrayBuffer());
    s = await ort.InferenceSession.create(buf) as { run: (o: unknown) => Promise<{ output: { data: Float32Array } }> };
    models.set(file, s);
    return s;
  }
  async function configFor(file: string) {
    let cfg = configs.get(file);
    if (cfg) return cfg;
    const hit = await cache!.match(modelUrl(`${file}.json`));
    if (!hit) throw new Error("Stimm-Konfiguration fehlt");
    cfg = await hit.json();
    configs.set(file, cfg!);
    return cfg!;
  }

  return {
    async run(text: string, file: string): Promise<SynthResult> {
      const cfg = await configFor(file);
      const ids = await new Promise<number[]>((resolve, reject) => {
        void createPhonemize({
          print: (line: string) => { try { resolve(JSON.parse(line).phoneme_ids as number[]); } catch { /* andere Ausgabe */ } },
          printErr: (line: string) => { if (!/Missing phoneme/i.test(line)) reject(new Error(line.slice(0, 200))); },
          locateFile: (f: string) => (f.endsWith(".wasm") ? `${root}piper_phonemize.wasm` : f.endsWith(".data") ? `${root}piper_phonemize.data` : f),
        }).then((m) => {
          try {
            m.callMain(["-l", cfg.espeak.voice, "--input", JSON.stringify([{ text }]), "--espeak_data", "/espeak-ng-data"]);
          } catch (e) { reject(e as Error); }
        }).catch(reject);
      });
      const s = await sessionFor(file);
      const out = await s.run({
        input: new ort.Tensor("int64", ids, [1, ids.length]),
        input_lengths: new ort.Tensor("int64", [ids.length]),
        scales: new ort.Tensor("float32", [cfg.inference.noise_scale, cfg.inference.length_scale, cfg.inference.noise_w]),
      });
      return { wav: wavFrom(out.output.data, 1, cfg.audio.sample_rate), durationMs: 0 };
    },
  };
}

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[data-kineo-voice="${src}"]`);
    if (existing) { resolve(); return; }
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.dataset.kineoVoice = src;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Skript nicht erreichbar: ${src}`));
    document.head.append(s);
  });
}

/** Float32-PCM → WAV-Blob (16 Bit, mono). */
function wavFrom(samples: Float32Array, channels: number, sampleRate: number): Blob {
  const bytes = samples.length * channels * 2;
  const buf = new ArrayBuffer(44 + bytes);
  const dv = new DataView(buf);
  const writeStr = (off: number, s: string) => { for (let i = 0; i < s.length; i++) dv.setUint8(off + i, s.charCodeAt(i)); };
  writeStr(0, "RIFF"); dv.setUint32(4, 36 + bytes, true); writeStr(8, "WAVE"); writeStr(12, "fmt ");
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, channels, true);
  dv.setUint32(24, sampleRate, true); dv.setUint32(28, sampleRate * channels * 2, true);
  dv.setUint16(32, channels * 2, true); dv.setUint16(34, 16, true); writeStr(36, "data"); dv.setUint32(40, bytes, true);
  let off = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    dv.setInt16(off, s >= 1 ? 32767 : s <= -1 ? -32768 : Math.trunc(s * 32768), true);
    off += 2;
  }
  return new Blob([buf], { type: "audio/wav" });
}

/** Kann dieses Gerät mit der neuronalen Stimme in dieser Sprache? */
export function neuralVoiceForLang(lang: "de" | "en" = getLang()): NeuralVoice | null {
  return NEURAL_VOICES.find((v) => v.lang === lang) ?? null;
}

/* ── Schneller Status (synchron abfragbar) ──────────────────────────────── */

let readyNow: { id: string; ready: boolean } | null = null;

/** Synchron: ist die gewählte Stimme startklar? Wird per refreshNeuralReady gesetzt. */
export function neuralReadySync(): boolean {
  const v = getNeuralVoice();
  return readyNow?.id === v.id && readyNow.ready === true;
}

/** Prüft den Speicherstand (nach Start, nach Download, nach Löschen aufrufen). */
export async function refreshNeuralReady(): Promise<boolean> {
  const v = getNeuralVoice();
  if (!neuralSupported()) { readyNow = { id: v.id, ready: false }; return false; }
  const ready = await isVoiceReady(v.id);
  readyNow = { id: v.id, ready };
  return ready;
}

/** Meldet eine Änderung an Zuhörer (z. B. Einstellungen). */
const NEURAL_EVENT = "kineo-neuralvoice";
export function notifyNeuralChange() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(NEURAL_EVENT));
}
export function onNeuralChange(fn: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener(NEURAL_EVENT, fn);
  return () => window.removeEventListener(NEURAL_EVENT, fn);
}

/** Soll die neuronale Stimme gerade benutzt werden (Wahl + startklar + Sprache verfügbar)? */
export function neuralActive(): boolean {
  if (getEnginePref() !== "neural") return false;
  if (getLang() !== "de") return false;
  return neuralReadySync();
}
