// Jahreslandschaft (E5): das Bewegungsjahr als 3D-Terrain – jede Säule ein Tag der letzten 53 Wochen.
// Büro-Pausen leuchten orange, Studio-Training violett, Mischtage dazwischen. Dazu Kennzahlen und eine teilbare Story-Karte.
// Leistung: rendert nur bei Bedarf (Intro, Drehen, kurzes Schweben), pausiert außerhalb des Sichtbereichs,
// gibt beim Verlassen alles frei. Ohne WebGL: 2D-Heatmap mit denselben Farben.
import { useEffect, useId, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import * as THREE from "three";
import { Briefcase, CalendarDays, Clock3, Download, Dumbbell, Flame, Share2, Target, Trophy } from "lucide-react";
import { Eyebrow, Panel } from "@/components/movelet-ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useAppShortcut, useShortcutScope } from "@/components/shortcut-provider";
import { getLang, t, tn } from "@/i18n";
import { uiEnReady, uiEnTable } from "@/i18n/ui-en-lazy";
import { calmFx } from "@/lib/device";
import { prefersReduced } from "@/lib/motion";
import { useIsDark } from "@/lib/theme";
import { cn } from "@/lib/utils";
import {
  buildYearGrid, dayColor, dayLevel, shade, yearStats, YL_COLORS, YL_DAYS, YL_WEEKS,
  type YearCell, type YearDay, type YearGrid, type YearStats,
} from "@/lib/year-days";
import "./year-landscape.css";

export type { YearDay };
export interface YearLandscapeProps { days: YearDay[]; name?: string; weeklyGoal?: number; className?: string }

// --- Formatierung ------------------------------------------------------------------------------

type Lang = "de" | "en";
const locOf = (lang: Lang) => (lang === "en" ? "en-GB" : "de-DE");
const noDot = (s: string) => s.replace(/\.$/, "");
const fmtNum = (n: number, lang: Lang = getLang()) => new Intl.NumberFormat(locOf(lang)).format(n);
const monthShort = (d: Date, lang: Lang = getLang()) => noDot(new Intl.DateTimeFormat(locOf(lang), { month: "short" }).format(d));
const monthLong = (d: Date, lang: Lang = getLang()) => new Intl.DateTimeFormat(locOf(lang), { month: "long" }).format(d);
const fmtDate = (d: Date, lang: Lang = getLang()) => new Intl.DateTimeFormat(locOf(lang), { day: "numeric", month: "short", year: "numeric" }).format(d);
function fmtDay(d: Date, lang: Lang = getLang()): string {
  const wd = noDot(new Intl.DateTimeFormat(locOf(lang), { weekday: "short" }).format(d));
  return lang === "en" ? `${wd}, ${d.getDate()} ${monthShort(d, lang)}` : `${wd}, ${d.getDate()}. ${monthShort(d, lang)}`;
}
/** „Di, 12. Nov · 18 Min Büro · 45 Min Studio · 3 Pausen“ */
function dayText(c: YearCell): string {
  const parts = [c.today ? `${t("Heute")}, ${fmtDay(c.date)}` : fmtDay(c.date)];
  if (!c.total) parts.push(t("keine Bewegung"));
  if (c.buero) parts.push(t("{n} Min Büro", { n: c.buero }));
  if (c.studio) parts.push(t("{n} Min Studio", { n: c.studio }));
  if (c.breaks) parts.push(tn(c.breaks, "{n} Pause", "{n} Pausen"));
  return parts.join(" · ");
}
/** Monatsbeschriftung; der Januar zeigt die Jahreszahl. */
const monthTag = (d: Date) => (d.getMonth() === 0 ? String(d.getFullYear()) : monthShort(d));

// --- 3D-Szene ---------------------------------------------------------------------------------

const PITCH = 1, COLW = 0.8, RAD = 0.14, H0 = 0.3, STUB = 0.07, HMIN = 0.34, HMAX = 3.5;
const PLATE_W = YL_WEEKS * PITCH + 1.3, PLATE_D = YL_DAYS * PITCH + 1.3, PLATE_H = 0.34;
const LABEL_Z = PLATE_D / 2 + 0.75;
const GX = (w: number) => (w - (YL_WEEKS - 1) / 2) * PITCH;
const GZ = (d: number) => (d - (YL_DAYS - 1) / 2) * PITCH;
const INTRO_MS = 1250;
const SWAY = 0.11, SWAY_MS = 26000, PULSE_MS = 1900;

const SCENE_THEME = {
  dark: { plate: 0x151927, fog: 0x0b0e17, under: 0x7a66ff, underOpacity: 0.34, underBlend: THREE.AdditiveBlending, beacon: 0xffd9a0, beaconBlend: THREE.AdditiveBlending, glow: 0.62, hemi: 0.5 },
  light: { plate: 0x2a3042, fog: 0xe6eaf1, under: 0x1b2233, underOpacity: 0.28, underBlend: THREE.NormalBlending, beacon: 0xffcf86, beaconBlend: THREE.AdditiveBlending, glow: 0.45, hemi: 0.75 },
} as const;

interface LandscapeApi {
  setGrid(g: YearGrid): void;
  setTheme(dark: boolean): void;
  setActive(i: number | null): void;
  pick(clientX: number, clientY: number): number | null;
  dragStart(): void;
  dragBy(dx: number, dy: number): void;
  dragEnd(): void;
  zoomBy(f: number): void;
  reset(): void;
  wake(ms?: number): void;
  dispose(): void;
}

interface SceneOpts {
  canvas: HTMLCanvasElement; wrap: HTMLElement; labels: HTMLElement; tip: HTMLElement;
  reduced: boolean; calm: boolean; narrow: () => boolean; onLost: () => void;
}

/** Abgerundeter Quader mit weichen Normalen (Kanten bleiben beim Strecken rund, siehe Shader). */
function roundedBox(w: number, h: number, d: number, r: number, seg = 2): THREE.BufferGeometry {
  const segs = seg * 2 + 1;
  const g = new THREE.BoxGeometry(1, 1, 1, segs, segs, segs);
  const pos = g.getAttribute("position") as THREE.BufferAttribute;
  const nor = g.getAttribute("normal") as THREE.BufferAttribute;
  const half = 0.5 / segs, bx = w / 2 - r, by = h / 2 - r, bz = d / 2 - r;
  const p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    n.set(p.x - Math.sign(p.x) * half, p.y - Math.sign(p.y) * half, p.z - Math.sign(p.z) * half).normalize();
    pos.setXYZ(i, bx * Math.sign(p.x) + n.x * r, by * Math.sign(p.y) + n.y * r, bz * Math.sign(p.z) + n.z * r);
    nor.setXYZ(i, n.x, n.y, n.z);
  }
  return g;
}

function radialTexture(size = 64): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const d = Math.min(1, Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2));
    const a = Math.pow(1 - d, 2.2);
    data.set([255, 255, 255, Math.round(255 * a)], (y * size + x) * 4);
  }
  const tx = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tx.magFilter = THREE.LinearFilter; tx.minFilter = THREE.LinearFilter; tx.needsUpdate = true;
  return tx;
}

function beamTexture(size = 64): THREE.DataTexture {
  const data = new Uint8Array(size * 4);
  for (let y = 0; y < size; y++) {
    const v = y / (size - 1);
    const a = Math.round(255 * Math.pow(1 - v, 1.7) * Math.min(1, v * 14 + 0.25));
    data.set([a, a, a, 255], y * 4);
  }
  const tx = new THREE.DataTexture(data, 1, size, THREE.RGBAFormat);
  tx.magFilter = THREE.LinearFilter; tx.minFilter = THREE.LinearFilter; tx.needsUpdate = true;
  return tx;
}

const easeOutBack = (p: number) => { const c1 = 1.25, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };

function createLandscape(o: SceneOpts): LandscapeApi | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: o.canvas, antialias: true, alpha: true, powerPreference: o.calm ? "low-power" : "high-performance" });
  } catch {
    return null;
  }
  const shadows = !o.calm;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, o.calm ? 1.25 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 400);
  const fog = new THREE.Fog(SCENE_THEME.dark.fog, 40, 120);
  scene.fog = fog;
  const trash: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T): T => { trash.push(x); return x; };

  // Weiche Studio-Umgebung für glänzende Reflexe (ohne externe Dateien)
  {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = new THREE.Scene();
    const geos: THREE.BufferGeometry[] = [], mats: THREE.Material[] = [];
    const room = new THREE.BoxGeometry(40, 20, 40); geos.push(room);
    const roomMat = new THREE.MeshBasicMaterial({ color: 0x0c0e15, side: THREE.BackSide }); mats.push(roomMat);
    env.add(new THREE.Mesh(room, roomMat));
    const panel = (color: number, k: number, w: number, h: number, x: number, y: number, z: number) => {
      const g = new THREE.PlaneGeometry(w, h); geos.push(g);
      const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }); mats.push(m);
      const p = new THREE.Mesh(g, m); p.position.set(x, y, z); p.lookAt(0, 0, 0); env.add(p);
    };
    panel(0xffffff, 3.2, 18, 6, 0, 9.5, 2);
    panel(0xffd7a8, 2.2, 8, 8, -19, 4, 6);
    panel(0xb7adff, 2.0, 8, 8, 19, 4, -6);
    panel(0x8fe9ff, 0.8, 14, 4, 0, 3, -19);
    const rt = pmrem.fromScene(env, 0.04);
    scene.environment = keep(rt).texture;
    geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); pmrem.dispose();
  }

  const hemi = new THREE.HemisphereLight(0xd9e1ff, 0x1a140f, 0.5);
  const key = new THREE.DirectionalLight(0xfff1de, 2.3);
  key.position.set(-12, 24, 16);
  if (shadows) {
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    const sc = key.shadow.camera; sc.left = -30; sc.right = 30; sc.top = 22; sc.bottom = -22; sc.near = 2; sc.far = 80;
    key.shadow.bias = -0.0005; key.shadow.normalBias = 0.03; key.shadow.radius = 3;
  }
  const rim = new THREE.DirectionalLight(0x9d8cff, 1.7); rim.position.set(4, 8, -20);
  const rim2 = new THREE.DirectionalLight(0xffb35c, 0.9); rim2.position.set(34, 7, -4);
  scene.add(hemi, key, rim, rim2);

  // Glänzende, dunkle Bodenplatte + weicher Schein darunter
  const plateGeo = keep(roundedBox(PLATE_W, PLATE_H, PLATE_D, 0.17, 2));
  plateGeo.translate(0, -PLATE_H / 2 - 0.004, 0);
  const plateMat = keep(new THREE.MeshStandardMaterial({ color: SCENE_THEME.dark.plate, roughness: 0.22, metalness: 0.45, envMapIntensity: 1 }));
  const plate = new THREE.Mesh(plateGeo, plateMat);
  plate.receiveShadow = shadows;
  scene.add(plate);
  const radial = keep(radialTexture());
  const underMat = keep(new THREE.MeshBasicMaterial({ map: radial, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  const under = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1)), underMat);
  under.rotation.x = -Math.PI / 2; under.position.y = -PLATE_H - 0.08; under.scale.set(PLATE_W * 1.22, PLATE_D * 3.2, 1);
  under.renderOrder = -1;
  scene.add(under);

  // Säulen: eine InstancedMesh. Shader hält die Rundung oben konstant, Verlauf + Glühen pro Tag.
  const N = YL_WEEKS * YL_DAYS;
  const colGeo = keep(roundedBox(COLW, H0, COLW, RAD, 2));
  colGeo.translate(0, H0 / 2, 0);
  const glow = new Float32Array(N);
  const glowAttr = new THREE.InstancedBufferAttribute(glow, 1);
  glowAttr.setUsage(THREE.DynamicDrawUsage);
  colGeo.setAttribute("aGlow", glowAttr);
  const colMat = keep(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.08, envMapIntensity: 0.85 }));
  const h0 = H0.toFixed(3);
  colMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float aGlow;\nvarying float vYlFrac;\nvarying float vYlGlow;")
      .replace("#include <beginnormal_vertex>", `vec3 objectNormal = vec3( normal );
        { float ylSn = length( instanceMatrix[ 1 ].xyz ); if ( ylSn > 1.0 ) objectNormal.y *= ylSn; }`)
      .replace("#include <begin_vertex>", `vec3 transformed = vec3( position );
        float ylSy = length( instanceMatrix[ 1 ].xyz );
        if ( ylSy > 1.0 ) {
          float ylYf = position.y > ${h0} * 0.5 ? position.y + ${h0} * ( ylSy - 1.0 ) : position.y;
          transformed.y = ylYf / ylSy;
          vYlFrac = ylYf / ( ${h0} * ylSy );
        } else {
          vYlFrac = position.y / ${h0};
        }
        vYlGlow = aGlow;`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vYlFrac;\nvarying float vYlGlow;")
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= mix( 0.5, 1.0, smoothstep( 0.0, 0.95, vYlFrac ) );")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vYlGlow * ( 0.2 + 0.8 * vYlFrac * vYlFrac );");
  };
  colMat.customProgramCacheKey = () => "mv-yl-col";
  const cols = new THREE.InstancedMesh(colGeo, colMat, N);
  cols.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  cols.castShadow = shadows; cols.receiveShadow = shadows;
  cols.frustumCulled = false;
  const tmpColor = new THREE.Color(0x2b303c);
  for (let i = 0; i < N; i++) cols.setColorAt(i, tmpColor);
  scene.add(cols);
  // Einfache Box-Instanzen nur fürs Antippen/Hovern – teilen sich die Matrizen mit den Säulen
  const pickGeo = keep(new THREE.BoxGeometry(COLW, H0, COLW));
  pickGeo.translate(0, H0 / 2, 0);
  const pickMesh = new THREE.InstancedMesh(pickGeo, colMat, N);
  pickMesh.instanceMatrix = cols.instanceMatrix;

  // Leuchtfeuer über heute
  const beamTex = keep(beamTexture());
  const beaconGroup = new THREE.Group();
  const beamGeo = keep(new THREE.CylinderGeometry(0.06, 0.06, 1, 16, 1, true)); beamGeo.translate(0, 0.5, 0);
  const beamMat = keep(new THREE.MeshBasicMaterial({ color: SCENE_THEME.dark.beacon, alphaMap: beamTex, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  const beam = new THREE.Mesh(beamGeo, beamMat); beam.scale.y = 4.4;
  const haloMat = keep(new THREE.SpriteMaterial({ map: radial, color: SCENE_THEME.dark.beacon, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  const halo = new THREE.Sprite(haloMat);
  const ringMat = keep(new THREE.MeshBasicMaterial({ color: SCENE_THEME.dark.beacon, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  const ring = new THREE.Mesh(keep(new THREE.RingGeometry(0.6, 0.7, 48)), ringMat);
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.012;
  beaconGroup.add(beam, halo, ring);
  scene.add(beaconGroup);

  // --- Zustand ---
  let grid: YearGrid | null = null;
  let dark = true;
  let count = 0;
  const targetH = new Float32Array(N), curH = new Float32Array(N), levels = new Float32Array(N);
  const baseColors: THREE.Color[] = Array.from({ length: N }, () => new THREE.Color());
  let active: number | null = null;
  let maxH = HMIN;
  let introStart: number | null = null, introDone = o.reduced;
  let pickDirty = true;
  const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3();
  const corners = Array.from({ length: 8 }, () => new THREE.Vector3());
  const target = new THREE.Vector3(0, 0, 0);
  const defaults = () => (o.narrow() ? { az: 0.98, el: 0.62 } : { az: 0.3, el: 0.5 });
  const view = { ...defaults(), zoom: 1 };
  let vAz = 0, dragging = false, swayT0: number | null = null, tween: { t0: number; from: typeof view; to: typeof view } | null = null;
  let raf = 0, disposed = false, visible = !("IntersectionObserver" in window), docVisible = !document.hidden, activeUntil = 0;
  let W = 0, H = 0;
  let labelEls: { el: HTMLElement; week: number }[] = [];

  const delayOf = (i: number) => ((Math.floor(i / YL_DAYS) / (YL_WEEKS - 1)) * 0.72 + ((i % YL_DAYS) / (YL_DAYS - 1)) * 0.08) * INTRO_MS;
  const growMs = INTRO_MS * 0.42;

  function writeMatrices(elapsed: number | null): boolean {
    let running = false;
    for (let i = 0; i < count; i++) {
      let k = 1;
      if (elapsed !== null) {
        const p = Math.max(0, Math.min(1, (elapsed - delayOf(i)) / growMs));
        if (p < 1) running = true;
        k = p <= 0 ? 0 : easeOutBack(p);
      }
      const h = Math.max(0.002, targetH[i] * k);
      curH[i] = h;
      m4.makeScale(1, h / H0, 1);
      m4.setPosition(GX(Math.floor(i / YL_DAYS)), 0, GZ(i % YL_DAYS));
      cols.setMatrixAt(i, m4);
    }
    cols.instanceMatrix.needsUpdate = true;
    pickDirty = true;
    placeBeacon();
    return running;
  }

  function placeBeacon() {
    if (!grid) return;
    const i = grid.todayIndex;
    beaconGroup.position.set(GX(Math.floor(i / YL_DAYS)), 0, GZ(i % YL_DAYS));
    const top = curH[i] || STUB;
    beam.position.y = top + 0.04;
    halo.position.y = top + 0.12;
  }

  function applyColors() {
    if (!grid) return;
    const th = dark ? SCENE_THEME.dark : SCENE_THEME.light;
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const cell = grid.cells[i];
      baseColors[i].set(dayColor(cell.buero, cell.studio, grid.maxTotal, dark));
      const lv = levels[i];
      glow[i] = lv > 0.62 ? ((lv - 0.62) / 0.38) * th.glow : cell.total > 0 ? 0.04 : 0;
      c.copy(baseColors[i]);
      if (i === active) { c.lerp(new THREE.Color(0xffffff), 0.35); glow[i] += 0.55; }
      cols.setColorAt(i, c);
    }
    if (cols.instanceColor) cols.instanceColor.needsUpdate = true;
    glowAttr.needsUpdate = true;
  }

  function updateCorners() {
    const hx = PLATE_W / 2 + 0.1, z0 = -PLATE_D / 2 - 0.1, z1 = LABEL_Z + 0.5, y0 = -PLATE_H - 0.1, y1 = maxH + 0.35;
    let k = 0;
    for (const x of [-hx, hx]) for (const y of [y0, y1]) for (const z of [z0, z1]) corners[k++].set(x, y, z);
  }

  function place(az: number, el: number, d: number) {
    camera.position.set(target.x + d * Math.sin(az) * Math.cos(el), target.y + d * Math.sin(el), target.z + d * Math.cos(az) * Math.cos(el));
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }
  const ext = { x0: 0, x1: 0, y0: 0, y1: 0, ok: true };
  function measure() {
    ext.x0 = ext.y0 = Infinity; ext.x1 = ext.y1 = -Infinity; ext.ok = true;
    for (const c of corners) {
      v3.copy(c).applyMatrix4(camera.matrixWorldInverse);
      if (v3.z > -camera.near) { ext.ok = false; return; }
      v3.applyMatrix4(camera.projectionMatrix);
      ext.x0 = Math.min(ext.x0, v3.x); ext.x1 = Math.max(ext.x1, v3.x);
      ext.y0 = Math.min(ext.y0, v3.y); ext.y1 = Math.max(ext.y1, v3.y);
    }
  }
  /** Kamera so setzen, dass die ganze Landschaft (samt Monatszeile) passt, und mittig ausrichten. */
  function frameCamera(az: number, el: number) {
    const narrow = W / Math.max(1, H) < 1.6;
    camera.fov = narrow ? 42 : 30;
    camera.updateProjectionMatrix();
    const mx = 0.97, my = narrow ? 0.8 : 0.74;
    let lo = 3, hi = 320;
    for (let k = 0; k < 22; k++) {
      const d = (lo + hi) / 2;
      place(az, el, d); measure();
      if (ext.ok && (ext.x1 - ext.x0) / 2 <= mx && (ext.y1 - ext.y0) / 2 <= my) hi = d; else lo = d;
    }
    const d = hi * view.zoom;
    place(az, el, d); measure();
    if (ext.ok) {
      const pe = camera.projectionMatrix.elements;
      pe[8] += (ext.x0 + ext.x1) / 2;
      pe[9] += (ext.y0 + ext.y1) / 2 + 0.06;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    fog.near = d * 0.92; fog.far = d * 2.1;
  }

  function placeOverlay() {
    // Monatsnamen entlang der Vorderkante, überlappende ausblenden
    const items: { el: HTMLElement; x: number; y: number; ok: boolean }[] = [];
    for (const l of labelEls) {
      v3.set(GX(l.week), 0, LABEL_Z).project(camera);
      const x = ((v3.x + 1) / 2) * W, y = ((1 - v3.y) / 2) * H;
      items.push({ el: l.el, x, y, ok: v3.z < 1 && x > 10 && x < W - 10 && y > 8 && y < H - 6 });
    }
    items.sort((a, b) => a.x - b.x);
    let lastX = -1e9;
    for (const it of items) {
      const show = it.ok && it.x - lastX > (W < 520 ? 30 : 34);
      if (show) lastX = it.x;
      it.el.style.transform = `translate3d(${it.x.toFixed(1)}px, ${it.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
      it.el.style.opacity = show ? "" : "0";
    }
    // Tooltip über der aktiven Säule
    if (active !== null && active < count) {
      v3.set(GX(Math.floor(active / YL_DAYS)), curH[active] + 0.12, GZ(active % YL_DAYS)).project(camera);
      const ax = ((v3.x + 1) / 2) * W, ay = ((1 - v3.y) / 2) * H;
      const tw = o.tip.offsetWidth, tht = o.tip.offsetHeight;
      const x = Math.max(6, Math.min(W - tw - 6, ax - tw / 2));
      let y = ay - tht - 12;
      const flip = y < 6;
      if (flip) y = Math.min(H - tht - 6, ay + 18);
      o.tip.dataset.flip = flip ? "true" : "false";
      o.tip.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      o.tip.style.setProperty("--mv-yl-arrow", `${Math.max(12, Math.min(tw - 12, ax - x)).toFixed(1)}px`);
    }
  }

  const swayAt = (t: number) => (swayT0 === null ? 0 : SWAY * Math.sin(((t - swayT0) / SWAY_MS) * Math.PI * 2));
  const canRun = () => !disposed && visible && docVisible && W > 0 && H > 0;
  function invalidate() { if (!raf && canRun()) raf = requestAnimationFrame(frame); }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function wake(ms = 14000) { if (!o.reduced) activeUntil = Math.max(activeUntil, performance.now() + ms); invalidate(); }

  function frame(t: number) {
    raf = 0;
    if (!grid) return;
    let intro = false;
    if (!introDone) {
      if (introStart === null) introStart = t;
      intro = writeMatrices(t - introStart);
      if (!intro) { introDone = true; writeMatrices(null); }
    }
    const idle = !o.reduced && !dragging && t < activeUntil;
    if (idle && swayT0 === null) swayT0 = t;
    if (Math.abs(vAz) > 1e-4 && !dragging) { view.az += vAz; vAz *= 0.9; } else if (!dragging) vAz = 0;
    let tweening = false;
    if (tween) {
      const p = Math.min(1, (t - tween.t0) / 650), e = 1 - Math.pow(1 - p, 3);
      view.az = tween.from.az + (tween.to.az - tween.from.az) * e;
      view.el = tween.from.el + (tween.to.el - tween.from.el) * e;
      view.zoom = tween.from.zoom + (tween.to.zoom - tween.from.zoom) * e;
      tweening = p < 1;
      if (!tweening) tween = null;
    }
    const sway = swayAt(t);
    frameCamera(view.az + sway, view.el);
    // Leuchtfeuer pulsiert
    if (!o.reduced && (idle || intro)) {
      const f = (t % PULSE_MS) / PULSE_MS;
      ring.visible = true;
      ring.scale.setScalar(1 + 1.6 * f);
      ringMat.opacity = 0.9 * Math.pow(1 - f, 1.6);
      halo.scale.setScalar(1.5 + 0.35 * Math.sin((t / PULSE_MS) * Math.PI * 2));
    } else {
      ring.visible = !o.reduced ? false : true;
      ring.scale.setScalar(1.25); ringMat.opacity = o.reduced ? 0.5 : 0;
      halo.scale.setScalar(1.6);
    }
    renderer.render(scene, camera);
    placeOverlay();
    const more = intro || dragging || Math.abs(vAz) > 1e-4 || tweening || idle;
    if (!more && swayT0 !== null) { view.az += sway; swayT0 = null; }
    if (more && canRun()) raf = requestAnimationFrame(frame);
  }

  function resize() {
    const r = o.wrap.getBoundingClientRect();
    W = Math.round(r.width); H = Math.round(r.height);
    if (!W || !H) return;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    invalidate();
  }

  const ro = new ResizeObserver(resize);
  ro.observe(o.wrap);
  resize();
  const io = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    if (visible) wake(introDone ? 9000 : INTRO_MS + 14000); else stop();
  }, { threshold: 0.05 }) : null;
  io?.observe(o.wrap);
  const onVis = () => { docVisible = !document.hidden; if (docVisible) wake(6000); else stop(); };
  document.addEventListener("visibilitychange", onVis);
  const onLost = (e: Event) => { e.preventDefault(); if (!disposed) o.onLost(); };
  o.canvas.addEventListener("webglcontextlost", onLost);
  const onWheel = (e: WheelEvent) => {
    // Seite scrollt normal; Zoomen mit Strg/⌘ + Mausrad oder Trackpad-Pinch (meldet ctrlKey)
    if (!(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    view.zoom = Math.max(0.5, Math.min(1.3, view.zoom * Math.exp(e.deltaY * 0.0022)));
    tween = null;
    wake(8000);
  };
  o.wrap.addEventListener("wheel", onWheel, { passive: false });

  return {
    setGrid(g) {
      grid = g;
      count = g.todayIndex + 1;
      cols.count = count; pickMesh.count = count;
      maxH = HMIN;
      for (let i = 0; i < count; i++) {
        const c = g.cells[i];
        levels[i] = dayLevel(c.total, g.maxTotal);
        targetH[i] = c.total > 0 ? HMIN + (HMAX - HMIN) * levels[i] : STUB;
        maxH = Math.max(maxH, targetH[i]);
      }
      updateCorners();
      applyColors();
      if (introDone) writeMatrices(null);
      else if (introStart === null) writeMatrices(0);
      labelEls = Array.from(o.labels.children).map((el) => ({ el: el as HTMLElement, week: Number((el as HTMLElement).dataset.week) }));
      invalidate();
    },
    setTheme(isDark) {
      dark = isDark;
      const th = isDark ? SCENE_THEME.dark : SCENE_THEME.light;
      plateMat.color.set(th.plate);
      fog.color.set(th.fog);
      underMat.color.set(th.under); underMat.opacity = th.underOpacity; underMat.blending = th.underBlend;
      for (const m of [beamMat, haloMat, ringMat]) { m.color.set(th.beacon); m.blending = th.beaconBlend; }
      hemi.intensity = th.hemi;
      applyColors();
      invalidate();
    },
    setActive(i) {
      active = i !== null && i < count ? i : null;
      applyColors();
      invalidate();
    },
    pick(cx, cy) {
      if (!grid || !W) return null;
      const r = o.canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
      if (pickDirty) { pickMesh.computeBoundingSphere(); pickMesh.computeBoundingBox(); pickDirty = false; }
      const ray = new THREE.Raycaster();
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObject(pickMesh, false)[0];
      return hit?.instanceId ?? null;
    },
    dragStart() {
      if (swayT0 !== null) { view.az += swayAt(performance.now()); swayT0 = null; }
      dragging = true; vAz = 0; tween = null;
      wake(10000);
    },
    dragBy(dx, dy) {
      const d = -dx * 0.0062;
      view.az += d; vAz = d;
      view.el = Math.max(0.16, Math.min(1.25, view.el + dy * 0.0042));
      invalidate();
    },
    dragEnd() { dragging = false; wake(10000); },
    zoomBy(f) { view.zoom = Math.max(0.5, Math.min(1.3, view.zoom * f)); tween = null; wake(8000); },
    reset() {
      if (swayT0 !== null) { view.az += swayAt(performance.now()); swayT0 = null; }
      const to = { ...defaults(), zoom: 1 };
      if (o.reduced) { Object.assign(view, to); invalidate(); return; }
      tween = { t0: performance.now(), from: { ...view }, to };
      wake(8000);
    },
    wake,
    dispose() {
      disposed = true;
      stop();
      ro.disconnect(); io?.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      o.canvas.removeEventListener("webglcontextlost", onLost);
      o.wrap.removeEventListener("wheel", onWheel);
      scene.environment = null;
      for (const x of trash) x.dispose();
      cols.dispose(); pickMesh.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

// --- 2D-Ersatz ohne WebGL ----------------------------------------------------------------------

function YearHeatmap({ grid, dark, active, onSelect }: { grid: YearGrid; dark: boolean; active: number | null; onSelect: (i: number) => void }) {
  const cs = 12, gap = 3, top = 18, step = cs + gap;
  const W = YL_WEEKS * step, H = top + YL_DAYS * step;
  return (
    <div className="mv-yl-svgwrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="mv-yl-svg" aria-hidden="true">
        {grid.months.map((m) => (
          <text key={m.week} x={m.week * step} y={11} className="mv-yl-svg-month">{monthTag(m.date)}</text>
        ))}
        {grid.cells.filter((c) => !c.future).map((c) => (
          <rect key={c.i} x={c.week * step} y={top + c.dow * step} width={cs} height={cs} rx={3}
            fill={dayColor(c.buero, c.studio, grid.maxTotal, dark)}
            className={cn(c.today && "mv-yl-svg-today", active === c.i && "mv-yl-svg-active")}
            onClick={() => onSelect(c.i)}>
            <title>{dayText(c)}</title>
          </rect>
        ))}
      </svg>
    </div>
  );
}

// --- Story-Karte (1080 × 1920, Canvas 2D) -------------------------------------------------------

const STORY_W = 1080, STORY_H = 1920;
const STORY_FONT = '"Geist Variable", "Geist", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

async function storyFonts() {
  try {
    const fonts = document.fonts;
    if (!fonts) return;
    await Promise.race([
      Promise.all([fonts.load(`700 100px ${STORY_FONT}`), fonts.load(`600 40px ${STORY_FONT}`), fonts.load(`500 26px ${STORY_FONT}`)]),
      new Promise((r) => window.setTimeout(r, 1500)),
    ]);
  } catch { /* Systemschrift genügt */ }
}

type Pt = [number, number];

function drawStory(ctx: CanvasRenderingContext2D, grid: YearGrid, st: YearStats, opts: { name?: string; lang: Lang }) {
  const lang = opts.lang;
  const tr = (de: string, vars?: Record<string, string | number>) => {
    let s = lang === "en" && uiEnReady() ? uiEnTable()[de] ?? de : de;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
    return s;
  };
  const font = (w: number, px: number) => `${w} ${px}px ${STORY_FONT}`;
  const spacing = (v: string) => { (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = v; };
  const poly = (pts: Pt[], fill: string | CanvasGradient) => {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  };
  const glowAt = (x: number, y: number, r: number, color: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const rrect = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  };

  // Hintergrund: tiefes Blau-Schwarz mit warmen und violetten Lichtinseln
  const bg = ctx.createLinearGradient(0, 0, 0, STORY_H);
  bg.addColorStop(0, "#121527"); bg.addColorStop(0.5, "#0a0b15"); bg.addColorStop(1, "#05060b");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, STORY_W, STORY_H);
  glowAt(120, 260, 760, "rgba(242,162,58,0.26)");
  glowAt(1000, 1060, 860, "rgba(139,123,255,0.30)");
  glowAt(940, 120, 440, "rgba(94,231,255,0.12)");
  glowAt(220, 1760, 620, "rgba(255,107,139,0.13)");
  ctx.fillStyle = "rgba(255,255,255,0.035)";
  for (let y = 36; y < STORY_H; y += 36) for (let x = 36; x < STORY_W; x += 36) ctx.fillRect(x, y, 2, 2);

  // Kopf: Bildmarke + Wortmarke, rechts der Zeitraum
  {
    const s = 76 / 48, x0 = 72, y0 = 92;
    ctx.save(); ctx.translate(x0, y0); ctx.scale(s, s);
    const bgm = ctx.createLinearGradient(0, 0, 48, 48); bgm.addColorStop(0, "#1d2533"); bgm.addColorStop(1, "#090c12");
    rrect(1.5, 1.5, 45, 45, 14); ctx.fillStyle = bgm; ctx.fill();
    const om = ctx.createLinearGradient(0, 0, 48, 48); om.addColorStop(0, "#5ee7ff"); om.addColorStop(1, "#8b7bff");
    ctx.lineWidth = 1; ctx.strokeStyle = om; ctx.globalAlpha = 0.6; ctx.stroke(); ctx.globalAlpha = 1;
    const km = ctx.createLinearGradient(5, 0, 43, 48); km.addColorStop(0, "#ffd28a"); km.addColorStop(0.45, "#f2a23a"); km.addColorStop(1, "#ff5e7a");
    ctx.strokeStyle = km; ctx.lineWidth = 4.2; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.shadowColor = "rgba(242,162,58,0.6)"; ctx.shadowBlur = 6;
    for (const [a, b, c, d] of [[19, 12.5, 17.2, 36], [18.4, 24.5, 31.5, 15], [21.5, 23, 31, 35.5]]) { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(31.8, 10, 3.3, 0, Math.PI * 2); ctx.fillStyle = km; ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#ffffff"; ctx.font = font(700, 50); ctx.textBaseline = "middle"; spacing("0.5px");
    ctx.fillText("Kineo", x0 + 96, y0 + 39);
    const range = `${grid.start.getFullYear()}${grid.start.getFullYear() !== grid.today.getFullYear() ? ` – ${grid.today.getFullYear()}` : ""}`;
    ctx.font = font(600, 26); spacing("2px");
    const rw = ctx.measureText(range).width + 44;
    rrect(STORY_W - 72 - rw, y0 + 15, rw, 48, 24);
    ctx.fillStyle = "rgba(255,255,255,0.07)"; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.82)"; ctx.fillText(range, STORY_W - 72 - rw + 22, y0 + 40);
  }

  // Titel
  ctx.textBaseline = "alphabetic";
  spacing("6px"); ctx.font = font(600, 28); ctx.fillStyle = "#f2a23a";
  ctx.fillText(tr("Jahresrückblick").toUpperCase(), 72, 300);
  spacing("-2px");
  const title = tr("Dein Bewegungsjahr");
  let size = 118;
  ctx.font = font(700, size);
  const words = title.split(" ");
  const lines = ctx.measureText(title).width <= STORY_W - 144 ? [title] : [words.slice(0, -1).join(" "), words[words.length - 1]];
  while (size > 70 && Math.max(...lines.map((l) => ctx.measureText(l).width)) > STORY_W - 144) { size -= 4; ctx.font = font(700, size); }
  ctx.fillStyle = "#ffffff";
  lines.forEach((l, k) => ctx.fillText(l, 68, 300 + 22 + size * (k + 1) * 0.98));
  let cursor = 300 + 22 + size * lines.length * 0.98;
  if (opts.name) {
    spacing("0px"); ctx.font = font(600, 52);
    const nw = Math.min(STORY_W - 144, ctx.measureText(opts.name).width);
    const ng = ctx.createLinearGradient(72, 0, 72 + nw, 0); ng.addColorStop(0, "#ffd28a"); ng.addColorStop(0.5, "#ff7a6b"); ng.addColorStop(1, "#a497ff");
    ctx.fillStyle = ng; ctx.fillText(opts.name, 72, cursor + 70, STORY_W - 144);
    cursor += 70;
  }

  // Isometrische Mini-Landschaft: Wochen steigen nach rechts oben an, Wochentage laufen nach rechts unten
  {
    const s = 16.5, c30 = Math.cos(Math.PI / 6);
    const px0 = -0.7, px1 = YL_WEEKS + 0.7, pz0 = -0.7, pz1 = YL_DAYS + 0.7;
    const ox = (STORY_W - (px1 + pz1 - px0 - pz0) * c30 * s) / 2 - (px0 + pz0) * c30 * s;
    const oy = 1296 - (pz1 - px0) * 0.5 * s;
    const P = (wx: number, wz: number, y: number): Pt => [ox + (wx + wz) * c30 * s, oy + (wz - wx) * 0.5 * s - y];
    // Schatten und Leuchten unter der Platte
    ctx.save();
    ctx.translate(STORY_W / 2, oy - 190); ctx.rotate(-Math.atan2(0.5, c30)); ctx.scale(1, 0.2);
    glowAt(0, 0, 560, "rgba(139,123,255,0.30)");
    ctx.restore();
    // Platte
    const th = 18;
    const plateTop = ctx.createLinearGradient(...P(px0, pz1, 0), ...P(px1, pz0, 0));
    plateTop.addColorStop(0, "#191d2d"); plateTop.addColorStop(1, "#10131f");
    poly([P(px0, pz0, -th), P(px0, pz1, -th), P(px0, pz1, 0), P(px0, pz0, 0)], "#0b0d16");
    poly([P(px0, pz1, -th), P(px1, pz1, -th), P(px1, pz1, 0), P(px0, pz1, 0)], "#080a11");
    poly([P(px0, pz0, 0), P(px1, pz0, 0), P(px1, pz1, 0), P(px0, pz1, 0)], plateTop);
    ctx.strokeStyle = "rgba(255,255,255,0.13)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(...P(px0, pz0, 0)); ctx.lineTo(...P(px0, pz1, 0)); ctx.lineTo(...P(px1, pz1, 0)); ctx.stroke();
    // Säulen von hinten nach vorn
    const f = 0.76, o0 = (1 - f) / 2;
    const order = grid.cells.filter((c) => !c.future).sort((a, b) => (a.dow - a.week) - (b.dow - b.week) || (a.week + a.dow) - (b.week + b.dow));
    let todayTop: Pt | null = null;
    for (const c of order) {
      const lv = dayLevel(c.total, grid.maxTotal);
      const hp = c.total > 0 ? 9 + 205 * lv : 2.5;
      const col = dayColor(c.buero, c.studio, grid.maxTotal, true);
      const x0 = c.week + o0, x1 = x0 + f, z0 = c.dow + o0, z1 = z0 + f;
      poly([P(x0, z0, 0), P(x0, z1, 0), P(x0, z1, hp), P(x0, z0, hp)], shade(col, -0.2));
      poly([P(x0, z1, 0), P(x1, z1, 0), P(x1, z1, hp), P(x0, z1, hp)], shade(col, -0.46));
      if (lv > 0.7) { ctx.shadowColor = col; ctx.shadowBlur = 22 * lv; }
      poly([P(x0, z0, hp), P(x1, z0, hp), P(x1, z1, hp), P(x0, z1, hp)], c.total > 0 ? shade(col, 0.16) : "#353b49");
      ctx.shadowBlur = 0; ctx.shadowColor = "transparent";
      if (c.today) todayTop = P(x0 + f / 2, z0 + f / 2, hp);
    }
    if (todayTop) {
      const [tx, ty] = todayTop;
      const beam = ctx.createLinearGradient(tx, ty, tx, ty - 150);
      beam.addColorStop(0, "rgba(255,226,170,0.95)"); beam.addColorStop(1, "rgba(255,226,170,0)");
      ctx.fillStyle = beam; ctx.fillRect(tx - 2, ty - 150, 4, 150);
      glowAt(tx, ty, 34, "rgba(255,220,160,0.85)");
    }
    // Monatsnamen entlang der Vorderkante
    ctx.save();
    spacing("1px"); ctx.font = font(600, 21); ctx.fillStyle = "rgba(255,255,255,0.5)"; ctx.textAlign = "center";
    const ang = -Math.atan2(0.5, c30);
    grid.months.forEach((m, k) => {
      if (grid.months.length > 8 && k % 2 === 1 && m.date.getMonth() !== 0) return;
      const [lx, ly] = P(m.week + 0.5, pz1 + 1.4, 0);
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(ang); ctx.fillText(monthTag(m.date), 0, 0); ctx.restore();
    });
    ctx.restore();
  }

  // Kennzahlen 2 × 2
  {
    const nf = (n: number) => new Intl.NumberFormat(locOf(lang)).format(n);
    const cards = [
      { v: nf(st.totalMin), l: tr("Minuten Bewegung"), c: "#f2a23a" },
      { v: nf(st.activeDays), l: tr("aktive Tage"), c: "#5ee7ff" },
      { v: nf(st.longestStreak), l: st.longestStreak === 1 ? tr("Tag längste Serie") : tr("Tage längste Serie"), c: "#ff7a6b" },
      { v: st.bestMonth ? monthLong(st.bestMonth.date, lang) : "–", l: st.bestMonth ? tr("bester Monat · {n} Min", { n: nf(st.bestMonth.min) }) : tr("bester Monat"), c: "#a497ff" },
    ];
    const x0 = 72, y0 = 1378, gw = 20, cw = (STORY_W - 144 - gw) / 2, ch = 168;
    cards.forEach((cd, k) => {
      const x = x0 + (k % 2) * (cw + gw), y = y0 + Math.floor(k / 2) * (ch + gw);
      rrect(x, y, cw, ch, 28);
      const cg = ctx.createLinearGradient(x, y, x, y + ch); cg.addColorStop(0, "rgba(255,255,255,0.075)"); cg.addColorStop(1, "rgba(255,255,255,0.03)");
      ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,0.11)"; ctx.lineWidth = 1.5; ctx.stroke();
      rrect(x + 30, y + 32, 8, 36, 4); ctx.fillStyle = cd.c; ctx.fill();
      spacing("-1.5px"); ctx.fillStyle = "#ffffff";
      let fs = 76; ctx.font = font(700, fs);
      while (fs > 44 && ctx.measureText(cd.v).width > cw - 80) { fs -= 4; ctx.font = font(700, fs); }
      ctx.fillText(cd.v, x + 54, y + 92);
      spacing("0.3px"); ctx.font = font(500, 27); ctx.fillStyle = "rgba(255,255,255,0.66)";
      ctx.fillText(cd.l, x + 32, y + 140, cw - 60);
    });
  }

  // Büro vs. Studio
  {
    const tot = st.bueroMin + st.studioMin;
    const b = tot ? Math.round((st.bueroMin / tot) * 100) : 0, sP = tot ? 100 - b : 0;
    const x = 72, y = 1808, w = STORY_W - 144, h = 14;
    rrect(x, y, w, h, 7); ctx.fillStyle = "rgba(255,255,255,0.08)"; ctx.fill();
    if (tot) {
      ctx.save(); rrect(x, y, w, h, 7); ctx.clip();
      const bw = (w * b) / 100;
      const gb = ctx.createLinearGradient(x, 0, x + bw, 0); gb.addColorStop(0, "#ffc46b"); gb.addColorStop(1, YL_COLORS.buero);
      ctx.fillStyle = gb; ctx.fillRect(x, y, bw, h);
      const gs = ctx.createLinearGradient(x + bw, 0, x + w, 0); gs.addColorStop(0, YL_COLORS.studio); gs.addColorStop(1, "#5ee7ff");
      ctx.fillStyle = gs; ctx.fillRect(x + bw + 3, y, w - bw - 3, h);
      ctx.restore();
    }
    spacing("0.3px"); ctx.font = font(600, 26);
    ctx.fillStyle = "#ffc46b"; ctx.textAlign = "left"; ctx.fillText(`${tr("Büro")} ${b} %`, x, y - 18);
    ctx.fillStyle = "#b3a8ff"; ctx.textAlign = "right"; ctx.fillText(`${tr("Studio")} ${sP} %`, x + w, y - 18);
  }

  // Fuß: Zeitraum
  spacing("1px"); ctx.textAlign = "center"; ctx.font = font(500, 25); ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.fillText(`${fmtDate(grid.start, lang)} – ${fmtDate(grid.today, lang)}  ·  ${tr("Erstellt mit Kineo")}`, STORY_W / 2, 1878);
  ctx.textAlign = "left";
}

/**
 * Zeichnet die Story-Karte (1080 × 1920 PNG). Nutzt die versteckte Zeichenfläche der eingebundenen
 * Jahreslandschaft – die Komponente muss also gerendert sein.
 */
export async function makeYearStoryPng(days: YearDay[], opts: { name?: string; lang: "de" | "en" }): Promise<Blob> {
  await storyFonts();
  const cv = document.getElementById("mv-yl-story-canvas");
  if (!(cv instanceof HTMLCanvasElement)) throw new Error("YearLandscape is not mounted");
  cv.width = STORY_W; cv.height = STORY_H;
  const ctx = cv.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");
  const grid = buildYearGrid(days);
  drawStory(ctx, grid, yearStats(grid), opts);
  const blob = await new Promise<Blob | null>((res) => cv.toBlob(res, "image/png"));
  cv.width = 1; cv.height = 1;
  if (!blob) throw new Error("PNG export failed");
  return blob;
}

function StoryDialog({ open, onOpenChange, days, name }: { open: boolean; onOpenChange: (v: boolean) => void; days: YearDay[]; name?: string }) {
  const [img, setImg] = useState<{ url: string; file: File } | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    let alive = true, url = "";
    setFailed(false);
    makeYearStoryPng(days, { name, lang: getLang() })
      .then((blob) => {
        if (!alive) return;
        url = URL.createObjectURL(blob);
        setImg({ url, file: new File([blob], "kineo-jahr.png", { type: "image/png" }) });
      })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; if (url) URL.revokeObjectURL(url); setImg(null); };
  }, [open, days, name]);

  const canShare = !!img && typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [img.file] });
  const share = async () => {
    if (!img) return;
    setBusy(true);
    try {
      await navigator.share({ files: [img.file], title: t("Mein Bewegungsjahr mit Kineo") });
    } catch (e) {
      // Abbruch durch Nutzer ignorieren, sonst einfach herunterladen
      if (!(e instanceof DOMException && e.name === "AbortError")) document.getElementById("mv-yl-download")?.click();
    } finally { setBusy(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[94dvh] max-w-[min(420px,calc(100vw-2rem))] overflow-y-auto">
        <DialogTitle>{t("Story-Karte")}</DialogTitle>
        <DialogDescription>{t("Dein Bewegungsjahr als Bild – zum Teilen in Story, Chat oder Status.")}</DialogDescription>
        <div className="mv-yl-preview mx-auto mt-1 w-full max-w-[260px]">
          {img ? <img src={img.url} alt={t("Vorschau der Story-Karte: Dein Bewegungsjahr")} className="block h-full w-full rounded-xl" />
            : failed ? <p className="grid h-full place-items-center p-4 text-center text-sm text-foreground/75">{t("Die Story-Karte konnte nicht erstellt werden.")}</p>
              : <span className="mv-yl-shimmer block h-full w-full rounded-xl" aria-label={t("Wird erstellt …")} role="status" />}
        </div>
        <div className="mt-2 flex flex-wrap justify-end gap-2">
          {canShare && (
            <Button className="mv-cta h-11 flex-1" onClick={() => void share()} disabled={busy}>
              <span className="mv-shine" aria-hidden="true" /><Share2 aria-hidden="true" />{t("Teilen")}
            </Button>
          )}
          <Button asChild variant={canShare ? "outline" : "default"} className={cn("h-11 flex-1", !canShare && "mv-cta")} aria-disabled={!img}>
            <a id="mv-yl-download" href={img?.url} download="kineo-jahr.png" onClick={(e) => { if (!img) e.preventDefault(); }}>
              <Download aria-hidden="true" />{t("Herunterladen")}
            </a>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// --- Komponente ---------------------------------------------------------------------------------

type Active = { i: number; src: "hover" | "tap" | "key" } | null;

export default function YearLandscape({ days, name, weeklyGoal, className }: YearLandscapeProps) {
  const [now] = useState(() => new Date());
  const grid = useMemo(() => buildYearGrid(days, now), [days, now]);
  const stats = useMemo(() => yearStats(grid, weeklyGoal), [grid, weeklyGoal]);
  const dark = useIsDark();
  const [noGl, setNoGl] = useState(false);
  const [active, setActive] = useState<Active>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [coarse] = useState(() => typeof window !== "undefined" && !!window.matchMedia?.("(pointer: coarse)").matches);
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<LandscapeApi | null>(null);
  const ptr = useRef<{ pts: Map<number, { x: number; y: number }>; start: { x: number; y: number; t: number } | null; moved: boolean; pinch: number; hoverRaf: number }>(
    { pts: new Map(), start: null, moved: false, pinch: 0, hoverRaf: 0 });
  const titleId = useId(), sumId = useId();

  useEffect(() => {
    if (noGl) return;
    const canvas = canvasRef.current, wrap = wrapRef.current, labels = labelsRef.current, tip = tipRef.current;
    if (!canvas || !wrap || !labels || !tip) return;
    const api = createLandscape({
      canvas, wrap, labels, tip, reduced: prefersReduced(), calm: calmFx(),
      narrow: () => wrap.clientWidth / Math.max(1, wrap.clientHeight) < 1.6,
      onLost: () => setNoGl(true),
    });
    if (!api) { setNoGl(true); return; }
    apiRef.current = api;
    const p = ptr.current;
    return () => { cancelAnimationFrame(p.hoverRaf); apiRef.current = null; api.dispose(); };
  }, [noGl]);
  useEffect(() => { apiRef.current?.setGrid(grid); }, [grid, noGl]);
  useEffect(() => { apiRef.current?.setTheme(dark); }, [dark, noGl]);
  useEffect(() => { apiRef.current?.setActive(active?.i ?? null); }, [active, noGl]);

  const cellOk = (i: number | null): i is number => i !== null && i >= 0 && i <= grid.todayIndex;
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const p = ptr.current;
    p.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (p.pts.size === 1) { p.start = { x: e.clientX, y: e.clientY, t: performance.now() }; p.moved = false; }
    if (p.pts.size === 2) { const [a, b] = [...p.pts.values()]; p.pinch = Math.hypot(a.x - b.x, a.y - b.y); p.moved = true; }
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* z. B. synthetische Ereignisse */ }
    apiRef.current?.wake(10000);
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const p = ptr.current, api = apiRef.current;
    if (!api) return;
    const prev = p.pts.get(e.pointerId);
    if (!prev) {
      if (e.pointerType !== "mouse") return;
      // Hover: höchstens einmal pro Bild picken
      const { clientX, clientY } = e;
      cancelAnimationFrame(p.hoverRaf);
      p.hoverRaf = requestAnimationFrame(() => {
        const i = apiRef.current?.pick(clientX, clientY) ?? null;
        setActive((a) => (cellOk(i) ? (a?.i === i ? a : { i, src: "hover" }) : a?.src === "hover" ? null : a));
      });
      return;
    }
    p.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (p.pts.size >= 2) {
      const [a, b] = [...p.pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (p.pinch > 0 && d > 0) api.zoomBy(p.pinch / d);
      p.pinch = d;
      return;
    }
    const s = p.start;
    if (!s) return;
    if (!p.moved && Math.hypot(e.clientX - s.x, e.clientY - s.y) > 6) {
      p.moved = true;
      api.dragStart();
      setActive((a) => (a?.src === "key" ? a : null));
    }
    if (p.moved) api.dragBy(e.clientX - prev.x, e.pointerType === "mouse" ? e.clientY - prev.y : 0);
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const p = ptr.current;
    const had = p.pts.delete(e.pointerId);
    if (!had) return;
    if (p.pts.size === 0) {
      if (p.moved) apiRef.current?.dragEnd();
      else if (e.type === "pointerup" && e.pointerType !== "mouse") {
        const i = apiRef.current?.pick(e.clientX, e.clientY) ?? null;
        setActive((a) => (cellOk(i) && a?.i !== i ? { i, src: "tap" } : null));
      }
      p.start = null; p.pinch = 0;
    }
  };
  const onPointerLeave = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse") { cancelAnimationFrame(ptr.current.hoverRaf); setActive((a) => (a?.src === "hover" ? null : a)); }
  };

  // Tastatur: Pfeile wählen Tage (←/→ Tag, ↑/↓ Woche), Pos1/Ende springen, Esc schließt
  const scope = useShortcutScope("year-landscape");
  const step = (delta: number) => () => setActive((a) => {
    const cur = a?.i ?? grid.todayIndex;
    return { i: Math.max(0, Math.min(grid.todayIndex, a ? cur + delta : cur)), src: "key" };
  });
  useAppShortcut("arrowleft", step(-1), { scope, allowRepeat: true, preventDefault: true, description: t("Vorheriger Tag") });
  useAppShortcut("arrowright", step(1), { scope, allowRepeat: true, preventDefault: true, description: t("Nächster Tag") });
  useAppShortcut("arrowup", step(-7), { scope, allowRepeat: true, preventDefault: true, description: t("Eine Woche zurück") });
  useAppShortcut("arrowdown", step(7), { scope, allowRepeat: true, preventDefault: true, description: t("Eine Woche vor") });
  useAppShortcut("home", () => setActive({ i: 0, src: "key" }), { scope, preventDefault: true, description: t("Erster Tag") });
  useAppShortcut("end", () => setActive({ i: grid.todayIndex, src: "key" }), { scope, preventDefault: true, description: t("Heute") });
  useAppShortcut("escape", () => setActive(null), { scope, description: t("Auswahl aufheben") });

  const activeCell = active ? grid.cells[active.i] : null;
  const activeText = activeCell ? dayText(activeCell) : "";
  const range = `${fmtDate(grid.start)} – ${fmtDate(grid.today)}`;
  const bueroShare = stats.totalMin ? Math.round((stats.bueroMin / stats.totalMin) * 100) : 0;
  const studioShare = stats.totalMin ? 100 - bueroShare : 0;
  const hours = Math.round(stats.totalMin / 6) / 10;
  const summary = t("Jahreslandschaft vom {from} bis {to}: {days} aktive Tage, {min} Minuten Bewegung, längste Serie {streak} Tage, bester Monat {month}. Büro {b} %, Studio {s} %.", {
    from: fmtDate(grid.start), to: fmtDate(grid.today), days: stats.activeDays, min: fmtNum(stats.totalMin), streak: stats.longestStreak,
    month: stats.bestMonth ? monthLong(stats.bestMonth.date) : "–", b: bueroShare, s: studioShare,
  });
  const empty = stats.activeDays === 0;
  const hasGoal = stats.goalWeeks !== null;

  const tiles = [
    { key: "days", icon: CalendarDays, color: "var(--primary)", label: t("Aktive Tage"), value: fmtNum(stats.activeDays), sub: t("von {n} Tagen", { n: stats.totalDays }) },
    { key: "min", icon: Clock3, color: "var(--mv-accent2)", label: t("Minuten gesamt"), value: fmtNum(stats.totalMin), sub: t("≈ {h} Stunden", { h: fmtNum(hours) }) },
    { key: "streak", icon: Flame, color: "#ff7a45", label: t("Längste Serie"), value: tn(stats.longestStreak, "{n} Tag", "{n} Tage"), sub: t("aktuell {n}", { n: stats.currentStreak }) },
    { key: "month", icon: Trophy, color: "var(--mv-accent3)", label: t("Bester Monat"), value: stats.bestMonth ? monthLong(stats.bestMonth.date) : "–", sub: stats.bestMonth ? t("{n} Min", { n: fmtNum(stats.bestMonth.min) }) : t("noch offen") },
    ...(hasGoal ? [{ key: "goal", icon: Target, color: "#34d399", label: t("Wochenziel erreicht"), value: t("{a} von {b}", { a: stats.goalWeeks ?? 0, b: YL_WEEKS }), sub: t("Wochen mit {n}+ Pausen", { n: weeklyGoal ?? 0 }) }] : []),
  ];

  return (
    <Panel as="section" aria-labelledby={titleId} className={cn("mv-yl @container overflow-hidden p-4 sm:p-5", className)}>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Eyebrow>{t("Jahreslandschaft")}</Eyebrow>
          <h2 id={titleId} className="mt-1 text-xl font-semibold tracking-tight text-balance @lg:text-2xl">
            {name ? t("Dein Bewegungsjahr, {name}", { name }) : t("Dein Bewegungsjahr")}
          </h2>
          <p className="mt-0.5 text-sm text-foreground/70">{range}</p>
        </div>
        <Button className="mv-cta h-10" onClick={() => setShareOpen(true)} disabled={empty}>
          <span className="mv-shine" aria-hidden="true" /><Share2 aria-hidden="true" />{t("Story-Karte teilen")}
        </Button>
      </header>

      <div ref={wrapRef} tabIndex={0} role="group" aria-roledescription={t("3D-Ansicht")}
        aria-label={t("Jahreslandschaft: jede Säule ist ein Tag. Pfeiltasten wählen einen Tag, Ziehen dreht die Ansicht.")}
        aria-describedby={sumId} {...scope.bindings}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onPointerLeave={onPointerLeave}
        onDoubleClick={() => apiRef.current?.reset()}
        className={cn("mv-yl-stage mt-4", noGl && "mv-yl-stage--flat")}>
        {!noGl ? (
          <>
            <canvas ref={canvasRef} data-aether-canvas-purpose="non-drawing" className="mv-yl-canvas" aria-hidden="true" />
            <div ref={labelsRef} className="mv-yl-labels" aria-hidden="true">
              {grid.months.map((m) => (
                <span key={m.week} data-week={m.week} className={cn("mv-yl-month", m.date.getMonth() === 0 && "mv-yl-month--year")}>{monthTag(m.date)}</span>
              ))}
            </div>
            <div ref={tipRef} className="mv-yl-tip" data-show={activeCell ? "true" : "false"} aria-hidden="true">
              {activeCell && <TipBody cell={activeCell} max={grid.maxTotal} />}
            </div>
            <div className="mv-yl-vignette" aria-hidden="true" />
          </>
        ) : (
          <YearHeatmap grid={grid} dark={dark} active={active?.i ?? null} onSelect={(i) => setActive((a) => (a?.i === i ? null : { i, src: "tap" }))} />
        )}
        {empty && (
          <p className="mv-yl-empty">{t("Noch keine Bewegung im letzten Jahr – deine erste Pause legt den Grundstein.")}</p>
        )}
      </div>
      {noGl && <p className="mt-2 min-h-[1.25rem] text-xs text-foreground/80" aria-hidden="true">{activeText}</p>}
      <p id={sumId} className="sr-only">{summary}</p>
      <p className="sr-only" aria-live="polite">{active && active.src !== "hover" ? activeText : ""}</p>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-foreground/75">
        <ul className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5" aria-label={t("Legende")}>
          <li className="flex items-center gap-1.5"><span className="mv-yl-dot" style={{ background: YL_COLORS.buero }} aria-hidden="true" />{t("Büro")}</li>
          <li className="flex items-center gap-1.5"><span className="mv-yl-dot" style={{ background: YL_COLORS.studio }} aria-hidden="true" />{t("Studio")}</li>
          <li className="flex items-center gap-1.5"><span className="mv-yl-dot mv-yl-dot--mix" aria-hidden="true" />{t("Beides")}</li>
          <li className="flex items-center gap-1.5"><span className="mv-yl-dot" style={{ background: dark ? YL_COLORS.emptyDark : YL_COLORS.emptyLight }} aria-hidden="true" />{t("Ohne Bewegung")}</li>
          <li className="flex items-center gap-1.5"><span className="mv-yl-dot mv-yl-dot--today" aria-hidden="true" />{t("Heute")}</li>
        </ul>
        {!noGl && (
          <p className="text-foreground/60" aria-hidden="true">
            {coarse ? t("Wischen dreht · Antippen zeigt den Tag") : t("Ziehen dreht · Strg + Mausrad zoomt · Doppelklick setzt zurück")}
          </p>
        )}
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-2 @lg:grid-cols-3">
        {tiles.map((tile) => (
          <div key={tile.key} className={cn("mv-yl-stat min-w-0 rounded-xl border border-line bg-sunken/60 p-3", tile.key === "goal" && "col-span-2 @lg:col-span-1")}>
            <dt className="flex items-center gap-1.5">
              <tile.icon className="size-3.5 shrink-0" style={{ color: tile.color }} aria-hidden="true" />
              <Eyebrow className="min-w-0 leading-tight">{tile.label}</Eyebrow>
            </dt>
            <dd className="mt-1.5 truncate text-xl font-semibold tabular-nums tracking-tight">{tile.value}</dd>
            <dd className="truncate text-xs text-foreground/65">{tile.sub}</dd>
          </div>
        ))}
        <div className={cn("mv-yl-stat min-w-0 rounded-xl border border-line bg-sunken/60 p-3", hasGoal ? "col-span-2 @lg:col-span-1" : "col-span-2")}>
          <dt className="flex items-center gap-1.5">
            <Briefcase className="size-3.5 shrink-0" style={{ color: YL_COLORS.buero }} aria-hidden="true" />
            <Eyebrow className="min-w-0 leading-tight">{t("Büro vs. Studio")}</Eyebrow>
          </dt>
          <dd className="mt-2">
            <div className="mv-yl-split" role="img" aria-label={t("Büro {b} %, Studio {s} %", { b: bueroShare, s: studioShare })}>
              {stats.totalMin > 0 && <span style={{ width: `${bueroShare}%`, background: `linear-gradient(90deg, #ffc46b, ${YL_COLORS.buero})` }} />}
              {stats.totalMin > 0 && <span style={{ width: `${studioShare}%`, background: `linear-gradient(90deg, ${YL_COLORS.studio}, #5ee7ff)` }} />}
            </div>
          </dd>
          <dd className="mt-1.5 flex items-center justify-between gap-2 text-xs tabular-nums">
            <span className="flex items-center gap-1"><Briefcase className="size-3" aria-hidden="true" />{t("Büro")} <b className="font-semibold whitespace-nowrap">{`${bueroShare}\u00a0%`}</b></span>
            <span className="flex items-center gap-1"><Dumbbell className="size-3" aria-hidden="true" />{t("Studio")} <b className="font-semibold whitespace-nowrap">{`${studioShare}\u00a0%`}</b></span>
          </dd>
        </div>
      </dl>

      <canvas id="mv-yl-story-canvas" data-aether-canvas-purpose="non-drawing" width={1} height={1} hidden aria-hidden="true" />
      <StoryDialog open={shareOpen} onOpenChange={setShareOpen} days={days} name={name} />
    </Panel>
  );
}

function TipBody({ cell, max }: { cell: YearCell; max: number }) {
  const dot = cell.total ? dayColor(cell.buero, cell.studio, max, true) : undefined;
  return (
    <>
      <span className="mv-yl-tip-date">
        {dot && <span className="mv-yl-dot" style={{ background: dot }} aria-hidden="true" />}
        {cell.today ? `${t("Heute")}, ${fmtDay(cell.date)}` : fmtDay(cell.date)}
      </span>
      <span className="mv-yl-tip-body">
        {!cell.total && t("keine Bewegung")}
        {cell.buero > 0 && <span>{t("{n} Min Büro", { n: cell.buero })}</span>}
        {cell.studio > 0 && <span>{t("{n} Min Studio", { n: cell.studio })}</span>}
        {cell.breaks > 0 && <span>{tn(cell.breaks, "{n} Pause", "{n} Pausen")}</span>}
      </span>
    </>
  );
}
