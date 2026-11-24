// Bewegungs-Signatur (Welle 6 „Bühne“): Jede Pause und jedes Workout bekommt ein eigenes, unverwechselbares Bild.
// Es ist nicht zufällig, sondern codiert die Einheit: jede Körperregion bzw. jeder Muskel ist ein Lichtband in seiner Farbe,
// der Anteil an der Einheit bestimmt die Stärke, die Intensität die Bewegtheit der Linien, die Minuten die Lichtpunkte,
// die Tageszeit den Himmel. Gleiche Einheit = gleiches Bild (Startwert aus dem Zeitstempel).
import { EXERCISES, type Region } from "@/data/movelet";
import type { Muscle } from "@/data/gym";
import { getLang, t } from "@/i18n";

export interface SigPart { key: string; hue: number; weight: number }
export interface SigInput { seed: string; world: "buero" | "studio"; parts: SigPart[]; minutes: number; intensity: number; hour: number }

/** Farbe (Farbton) je Büro-Region – dieselben Farbwelten wie in der Legende. */
export const REGION_HUE: Record<Region, number> = {
  nacken: 190, schultern: 265, bws: 215, ruecken: 172, handgelenke: 42, huefte: 330, beine: 22, sprunggelenke: 54, ganzkoerper: 140, entspannung: 155,
};
/** Farbe je Studio-Muskel. */
export const MUSCLE_HUE: Record<Muscle, number> = {
  brust: 12, ruecken: 200, schultern: 265, bizeps: 300, trizeps: 325, quadrizeps: 28, beinbeuger: 44, gesaess: 345, waden: 56, rumpf: 175, ausdauer: 140,
};

function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed: number) { let a = seed || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

interface Strand { pts: [number, number][]; hue: number; alpha: number; width: number; delay: number }
export interface SigModel { strands: Strand[]; stars: { x: number; y: number; r: number; a: number; d: number }[]; sky: [string, string]; core: number }

const SKY = (world: SigInput["world"], hour: number): [string, string] => {
  const night = hour < 6 || hour >= 21, morning = hour >= 6 && hour < 11, evening = hour >= 17 && hour < 21;
  if (world === "studio") return night ? ["#120b14", "#040306"] : evening ? ["#1d0d0a", "#060304"] : ["#1a0f08", "#050404"];
  return night ? ["#0b1026", "#03040b"] : morning ? ["#10213a", "#050a14"] : evening ? ["#1c1233", "#06040e"] : ["#0d2430", "#040b10"];
};

/** Baut das Bild als Modell (Einheitskoordinaten −1…1) – deterministisch aus der Eingabe. */
export function buildSignature(inp: SigInput): SigModel {
  const R = rng(hash(`${inp.seed}|${inp.world}`));
  const total = inp.parts.reduce((a, p) => a + p.weight, 0) || 1;
  const parts = [...inp.parts].sort((a, b) => b.weight - a.weight).slice(0, 7);
  const energy = 0.35 + Math.min(1, Math.max(0, inp.intensity)) * 0.65;
  const strands: Strand[] = [];
  parts.forEach((p, i) => {
    const share = p.weight / total;
    const base = 0.3 + (i / Math.max(1, parts.length)) * 0.42 + R() * 0.06;
    const harm = Array.from({ length: 4 }, (_, k) => ({ k: k + 2 + Math.floor(R() * 3), a: (0.025 + R() * 0.11) * energy / (k + 1) ** 0.4, ph: R() * Math.PI * 2 }));
    const n = 3 + Math.round(share * 9);
    const tilt = R() * Math.PI * 2;
    for (let s = 0; s < n; s++) {
      const off = (s - n / 2) * (0.012 + 0.018 * share);
      const twist = (s / n) * 0.9;
      const pts: [number, number][] = [];
      const steps = 220;
      for (let j = 0; j <= steps; j++) {
        const th = (j / steps) * Math.PI * 2;
        let r = base + off;
        for (const h of harm) r += h.a * Math.sin(h.k * th + h.ph + twist);
        pts.push([Math.cos(th + tilt) * r, Math.sin(th + tilt) * r * 0.94]);
      }
      strands.push({ pts, hue: p.hue + (R() - 0.5) * 14, alpha: 0.16 + share * 0.5, width: 0.6 + share * 1.6, delay: i * 0.09 + s * 0.012 });
    }
  });
  const nStars = Math.max(6, Math.min(60, Math.round(inp.minutes * (inp.world === "studio" ? 1 : 3))));
  const stars = Array.from({ length: nStars }, () => {
    const a = R() * Math.PI * 2, d = 0.78 + R() * 0.2;
    return { x: Math.cos(a) * d, y: Math.sin(a) * d, r: 0.004 + R() * 0.008, a: 0.35 + R() * 0.6, d: R() * 0.5 };
  });
  return { strands, stars, sky: SKY(inp.world, inp.hour), core: parts[0]?.hue ?? 30 };
}

/** Zeichnet das Modell; `p` (0…1) zeichnet die Bänder nach und nach (Aufbau-Animation). */
export function drawSignature(ctx: CanvasRenderingContext2D, w: number, h: number, m: SigModel, p = 1) {
  const s = Math.min(w, h) / 2, cx = w / 2, cy = h / 2;
  ctx.save();
  ctx.globalCompositeOperation = "source-over";
  const bg = ctx.createRadialGradient(cx, cy * 0.9, 0, cx, cy, s * 1.45);
  bg.addColorStop(0, m.sky[0]); bg.addColorStop(1, m.sky[1]);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  // weicher Kern
  const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, s * 0.55);
  core.addColorStop(0, `hsla(${m.core}, 90%, 62%, ${0.22 * Math.min(1, p * 2)})`); core.addColorStop(1, "hsla(0,0%,0%,0)");
  ctx.fillStyle = core; ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  /* Kleine Vorschaubilder: Linien kräftiger und heller, sonst verschwinden sie */
  const small = s < 60, boost = small ? 1.7 : 1;
  for (const st of m.strands) {
    const local = Math.max(0, Math.min(1, (p - st.delay) / Math.max(0.2, 1 - st.delay)));
    if (local <= 0) continue;
    const upto = Math.max(2, Math.floor(st.pts.length * local));
    ctx.beginPath();
    for (let j = 0; j < upto; j++) { const [x, y] = st.pts[j]; const X = cx + x * s, Y = cy + y * s; if (j) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); }
    ctx.strokeStyle = `hsla(${st.hue}, 88%, ${small ? 66 : 62}%, ${Math.min(1, st.alpha * boost)})`;
    ctx.lineWidth = Math.max(small ? 0.9 : 0.5, st.width * (s / 160));
    ctx.stroke();
  }
  for (const d of m.stars) {
    const a = Math.max(0, Math.min(1, (p - d.d) * 2)) * d.a;
    if (a <= 0) continue;
    ctx.fillStyle = `hsla(${m.core}, 70%, 88%, ${a})`;
    ctx.beginPath(); ctx.arc(cx + d.x * s, cy + d.y * s, d.r * s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

/** Büro-Pause → Signatur: Gewicht je Region aus der Übungszeit (erste Region voll, weitere halb). */
export function sigBuero(items: { regions: Region[]; secs: number; int?: number }[], at: string, minutes?: number): { input: SigInput; legend: { key: Region; hue: number; weight: number }[] } {
  const w: Partial<Record<Region, number>> = {};
  let secs = 0, intSum = 0;
  for (const it of items) {
    secs += it.secs; intSum += (it.int ?? 1) * it.secs;
    it.regions.forEach((r, k) => { w[r] = (w[r] ?? 0) + it.secs * (k === 0 ? 1 : 0.5); });
  }
  const legend = (Object.entries(w) as [Region, number][]).sort((a, b) => b[1] - a[1]).map(([key, weight]) => ({ key, hue: REGION_HUE[key], weight }));
  const d = new Date(at);
  return { legend, input: { seed: at, world: "buero", parts: legend.map((l) => ({ key: l.key, hue: l.hue, weight: l.weight })), minutes: Math.max(1, minutes ?? Math.round(secs / 60)), intensity: secs ? (intSum / secs - 1) / 2 : 0.3, hour: Number.isNaN(d.getTime()) ? 12 : d.getHours() } };
}

/** Studio-Workout → Signatur: Gewicht je Muskel aus den Arbeitssätzen (Hauptmuskel voll, weitere halb). */
export function sigStudio(items: { muscles: Muscle[]; sets: number }[], at: string, minutes: number): { input: SigInput; legend: { key: Muscle; hue: number; weight: number }[] } {
  const w: Partial<Record<Muscle, number>> = {};
  let sets = 0;
  for (const it of items) { sets += it.sets; it.muscles.forEach((m, k) => { w[m] = (w[m] ?? 0) + it.sets * (k === 0 ? 1 : 0.5); }); }
  /* Dichte (Arbeitssätze pro Minute) als Bewegtheit – unabhängig von der späteren Anstrengungs-Angabe, damit das Bild gleich bleibt */
  const intensity = sets ? Math.min(1, Math.max(0, (sets / Math.max(1, minutes) - 0.15) / 0.35)) : 0.7;
  const legend = (Object.entries(w) as [Muscle, number][]).sort((a, b) => b[1] - a[1]).map(([key, weight]) => ({ key, hue: MUSCLE_HUE[key], weight }));
  const d = new Date(at);
  return { legend, input: { seed: at, world: "studio", parts: legend.map((l) => ({ key: l.key, hue: l.hue, weight: l.weight })), minutes: Math.max(1, Math.round(minutes)), intensity, hour: Number.isNaN(d.getTime()) ? 18 : d.getHours() } };
}

/** Büro-Pause aus dem gespeicherten Eintrag (Übungs-IDs) – Abschluss und Verlauf zeigen dasselbe Bild. */
export function sigBueroIds(ids: string[], at: string, minutes: number) {
  const items = ids.map((id) => EXERCISES.find((e) => e.id === id)).filter((e): e is (typeof EXERCISES)[number] => !!e).map((e) => ({ regions: e.regions, secs: e.secs, int: e.int }));
  return sigBuero(items, at, minutes);
}

/** Unterzeile für das PNG, z. B. „Di 24.11. · 3 Min · Nacken, Schultern“. */
export function sigCaption(at: string, minutes: number, labels: string[]) {
  const d = new Date(at);
  const day = Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString(getLang() === "en" ? "en-GB" : "de-DE", { weekday: "short", day: "numeric", month: "numeric" });
  return [day, t("{n} Min", { n: minutes }), labels.slice(0, 3).join(", ")].filter(Boolean).join(" · ");
}
