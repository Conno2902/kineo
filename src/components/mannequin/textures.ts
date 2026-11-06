// Prozedurale Oberflächenstrukturen (ohne Bilddateien): Strick-/Ripp-Normalen für Stoff, feine Hautstruktur, weicher Bodenschatten.
import * as THREE from "three";

function hash(x: number, y: number, seed: number) {
  const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
function valueNoise(size: number, cell: number, seed: number) {
  const out = new Float32Array(size * size);
  const n = size / cell;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const gx = x / cell, gy = y / cell, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const h = (a: number, b: number) => hash(((a % n) + n) % n, ((b % n) + n) % n, seed);
    const v = h(x0, y0) * (1 - sx) * (1 - sy) + h(x0 + 1, y0) * sx * (1 - sy) + h(x0, y0 + 1) * (1 - sx) * sy + h(x0 + 1, y0 + 1) * sx * sy;
    out[y * size + x] = v;
  }
  return out;
}
/** Höhenfeld → Normalentextur (kachelbar) */
function normalFromHeight(h: Float32Array, size: number, strength: number) {
  const data = new Uint8Array(size * size * 4);
  const at = (x: number, y: number) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength;
    const nx = -dx, ny = -dy, nz = 1, l = Math.hypot(nx, ny, nz);
    const i = (y * size + x) * 4;
    data[i] = ((nx / l) * 0.5 + 0.5) * 255; data[i + 1] = ((ny / l) * 0.5 + 0.5) * 255; data[i + 2] = ((nz / l) * 0.5 + 0.5) * 255; data[i + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

/** Strickstoff: feine V-Maschen in Reihen plus etwas Unregelmäßigkeit */
function knitNormalBuild() {
  const S = 128, h = new Float32Array(S * S), noise = valueNoise(S, 8, 3);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = (x / S) * 16, v = (y / S) * 16;
    const stitch = Math.abs(Math.sin(Math.PI * (u + Math.abs(((v % 1) - 0.5)) * 0.9)));
    h[y * S + x] = stitch * 0.8 + noise[y * S + x] * 0.25;
  }
  return normalFromHeight(h, S, 2.2);
}
/** Ripp-/Funktionsstoff: feine Längsrippen */
function ribNormalBuild() {
  const S = 128, h = new Float32Array(S * S), noise = valueNoise(S, 16, 7);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) h[y * S + x] = Math.sin((x / S) * Math.PI * 2 * 24) * 0.5 + noise[y * S + x] * 0.2;
  return normalFromHeight(h, S, 1.6);
}
/** Haut: feine Poren-/Unregelmäßigkeitsstruktur */
function skinNormalBuild() {
  const S = 256, a = valueNoise(S, 4, 11), b = valueNoise(S, 16, 5), h = new Float32Array(S * S);
  for (let i = 0; i < h.length; i++) h[i] = a[i] * 0.35 + b[i] * 0.65;
  return normalFromHeight(h, S, 1.2);
}
/** Weicher, runder Kontaktschatten */
function contactShadowBuild() {
  const S = 128, data = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (x / (S - 1)) * 2 - 1, dy = (y / (S - 1)) * 2 - 1, r = Math.hypot(dx, dy);
    const a = Math.max(0, 1 - r) ** 2.2;
    const i = (y * S + x) * 4; data[i] = data[i + 1] = data[i + 2] = 0; data[i + 3] = a * 255;
  }
  const tex = new THREE.DataTexture(data, S, S, THREE.RGBAFormat); tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  return tex;
}

/** Holzdielen: warme Grundfarbe, Maserung, leichte Fugen (kachelbar) */
function woodTextureBuild() {
  const S = 256, data = new Uint8Array(S * S * 4), n = valueNoise(S, 32, 21), fine = valueNoise(S, 4, 9);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const plank = Math.floor((x / S) * 4), seam = (x % (S / 4)) < 2 ? 0.55 : 1;
    const grain = 0.5 + 0.5 * Math.sin((y / S) * Math.PI * 2 * (6 + plank) + n[y * S + x] * 6 + plank * 1.7);
    const v = (0.78 + grain * 0.14 + fine[y * S + x] * 0.08 - (plank % 2) * 0.05) * seam;
    const i = (y * S + x) * 4;
    data[i] = Math.min(255, 168 * v); data[i + 1] = Math.min(255, 118 * v); data[i + 2] = Math.min(255, 78 * v); data[i + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
  return tex;
}

/* Prozedurale Texturen nur einmal berechnen: jede 3D-Ansicht bekommt eine leichte Kopie (gleiche Pixeldaten). */
function memo<T extends THREE.Texture>(build: () => T): () => T {
  let master: T | null = null;
  return () => { master ??= build(); const c = master.clone() as T; c.needsUpdate = true; return c; };
}
export const knitNormal = memo(knitNormalBuild);
export const ribNormal = memo(ribNormalBuild);
export const skinNormal = memo(skinNormalBuild);
export const contactShadow = memo(contactShadowBuild);
export const woodTexture = memo(woodTextureBuild);
