// Jahreslandschaft: Tagesdaten (Büro-Pausen + Studio-Training) für die letzten 53 Wochen – ohne three.js,
// damit Seiten die Daten bauen können, ohne die 3D-Ansicht sofort zu laden.

export interface YearDay {
  /** YYYY-MM-DD in lokaler Zeit */
  date: string;
  /** Minuten Bewegungspausen im Büro */
  buero: number;
  /** Minuten Training im Studio */
  studio: number;
  /** Anzahl abgeschlossener Pausen */
  breaks: number;
}

export const YL_WEEKS = 53;
export const YL_DAYS = 7;
export const YL_COLORS = { buero: "#f2a23a", studio: "#8b7bff", mix: "#ff6b8b", emptyDark: "#2b303c", emptyLight: "#c4cad4" } as const;

const pad = (n: number) => String(n).padStart(2, "0");
/** Lokaler Tagesschlüssel YYYY-MM-DD */
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/**
 * Baut die (lückenhafte) Tagesliste aus Büro-Historie und Studio-Einheiten.
 * Zählt nur abgeschlossene Pausen und nur die letzten 53 Wochen.
 */
export function buildYearDays(
  history: readonly { at: string; minutes: number; completed: boolean }[],
  gymSessions: readonly { at: string; minutes: number }[] = [],
  now: Date = new Date(),
): YearDay[] {
  const from = dayKey(addDays(startOfDay(now), -(YL_WEEKS * 7 + 7)));
  const to = dayKey(now);
  const map = new Map<string, YearDay>();
  const get = (at: string) => {
    const d = new Date(at);
    if (Number.isNaN(d.getTime())) return null;
    const k = dayKey(d);
    if (k < from || k > to) return null;
    let e = map.get(k);
    if (!e) { e = { date: k, buero: 0, studio: 0, breaks: 0 }; map.set(k, e); }
    return e;
  };
  for (const h of history) {
    if (!h.completed) continue;
    const e = get(h.at);
    if (e) { e.buero += Math.max(0, Math.round(h.minutes || 0)); e.breaks += 1; }
  }
  for (const s of gymSessions) {
    const e = get(s.at);
    if (e) e.studio += Math.max(0, Math.round(s.minutes || 0));
  }
  return [...map.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
}

export interface YearCell {
  /** Index = Woche * 7 + Wochentag (Montag = 0) */
  i: number;
  week: number;
  dow: number;
  date: Date;
  key: string;
  buero: number;
  studio: number;
  breaks: number;
  total: number;
  future: boolean;
  today: boolean;
}

export interface YearGrid {
  cells: YearCell[];
  start: Date;
  today: Date;
  todayIndex: number;
  /** Woche, in der ein Monat beginnt (für Beschriftungen) */
  months: { week: number; date: Date }[];
  maxTotal: number;
}

/** Volles Raster der letzten 53 Wochen (Spalten = Wochen ab Montag, 7 Zeilen), endet mit der Woche von heute. */
export function buildYearGrid(days: readonly YearDay[], now: Date = new Date()): YearGrid {
  const today = startOfDay(now);
  const dow = (today.getDay() + 6) % 7;
  const start = addDays(today, -dow - (YL_WEEKS - 1) * 7);
  const byKey = new Map(days.map((d) => [d.date, d]));
  const todayKey = dayKey(today);
  const cells: YearCell[] = [];
  const months: { week: number; date: Date }[] = [];
  let maxTotal = 0;
  for (let w = 0; w < YL_WEEKS; w++) {
    for (let d = 0; d < YL_DAYS; d++) {
      const date = addDays(start, w * 7 + d);
      const key = dayKey(date);
      const future = key > todayKey;
      const src = future ? undefined : byKey.get(key);
      const buero = Math.max(0, src?.buero ?? 0), studio = Math.max(0, src?.studio ?? 0);
      const total = buero + studio;
      if (total > maxTotal) maxTotal = total;
      if (date.getDate() === 1 && !future) months.push({ week: w, date });
      cells.push({ i: w * 7 + d, week: w, dow: d, date, key, buero, studio, breaks: Math.max(0, src?.breaks ?? 0), total, future, today: key === todayKey });
    }
  }
  return { cells, start, today, todayIndex: (YL_WEEKS - 1) * 7 + dow, months, maxTotal };
}

export interface YearStats {
  activeDays: number;
  totalDays: number;
  totalMin: number;
  bueroMin: number;
  studioMin: number;
  breaks: number;
  longestStreak: number;
  currentStreak: number;
  bestMonth: { date: Date; min: number } | null;
  /** Wochen mit erreichtem Pausen-Wochenziel (nur wenn ein Ziel gesetzt ist) */
  goalWeeks: number | null;
  weeks: number;
}

export function yearStats(grid: YearGrid, weeklyGoal?: number): YearStats {
  let activeDays = 0, totalDays = 0, totalMin = 0, bueroMin = 0, studioMin = 0, breaks = 0, run = 0, longest = 0;
  const monthly = new Map<string, { date: Date; min: number }>();
  const weekBreaks = new Array<number>(YL_WEEKS).fill(0);
  for (const c of grid.cells) {
    if (c.future) continue;
    totalDays++;
    totalMin += c.total; bueroMin += c.buero; studioMin += c.studio; breaks += c.breaks;
    weekBreaks[c.week] += c.breaks;
    if (c.total > 0) { activeDays++; run++; if (run > longest) longest = run; } else run = 0;
    if (c.total > 0) {
      const mk = `${c.date.getFullYear()}-${c.date.getMonth()}`;
      const m = monthly.get(mk) ?? { date: new Date(c.date.getFullYear(), c.date.getMonth(), 1), min: 0 };
      m.min += c.total; monthly.set(mk, m);
    }
  }
  // Aktuelle Serie: heute zählt mit, ein noch leerer heutiger Tag unterbricht sie nicht
  let current = 0;
  for (let i = grid.todayIndex; i >= 0; i--) {
    const c = grid.cells[i];
    if (c.total > 0) current++;
    else if (i === grid.todayIndex) continue;
    else break;
  }
  let bestMonth: YearStats["bestMonth"] = null;
  for (const m of monthly.values()) if (!bestMonth || m.min > bestMonth.min) bestMonth = m;
  const goalWeeks = weeklyGoal && weeklyGoal > 0 ? weekBreaks.filter((b) => b >= weeklyGoal).length : null;
  return { activeDays, totalDays, totalMin, bueroMin, studioMin, breaks, longestStreak: longest, currentStreak: current, bestMonth, goalWeeks, weeks: YL_WEEKS };
}

// --- Farben -------------------------------------------------------------------------------------

const hexToRgb = (h: string): [number, number, number] => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rgbToHex = (r: number, g: number, b: number) =>
  `#${[r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("")}`;
function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}
function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t: number) => {
    t = ((t % 1) + 1) % 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
}
const B_HSL = rgbToHsl(...hexToRgb(YL_COLORS.buero));
const S_HSL = rgbToHsl(...hexToRgb(YL_COLORS.studio));

/** 0…1: Höhe/Leuchtkraft eines Tages, wurzelskaliert (kleine Dosen bleiben sichtbar). */
export function dayLevel(total: number, maxTotal: number): number {
  if (total <= 0) return 0;
  return Math.min(1, Math.sqrt(total) / Math.sqrt(Math.max(45, maxTotal)));
}

/**
 * Farbe eines Tages: Büro = warmes Orange, Studio = Violett, beides = Verlauf über Koralle/Rosa.
 * Mehr Minuten = heller und satter. Leere Tage = Graphit (je nach Design).
 */
export function dayColor(buero: number, studio: number, maxTotal: number, dark = true): string {
  const total = buero + studio;
  if (total <= 0) return dark ? YL_COLORS.emptyDark : YL_COLORS.emptyLight;
  const share = studio / total;
  // Farbton auf dem kurzen Weg (über Rot/Magenta) interpolieren
  let dh = S_HSL[0] - B_HSL[0];
  if (dh > 0.5) dh -= 1; else if (dh < -0.5) dh += 1;
  const h = B_HSL[0] + dh * share;
  // Mischtage leicht satter, damit sie als eigene Klasse lesbar sind
  const s = Math.min(1, B_HSL[1] + (S_HSL[1] - B_HSL[1]) * share + Math.sin(Math.PI * share) * 0.08);
  const baseL = B_HSL[2] + (S_HSL[2] - B_HSL[2]) * share;
  const lv = dayLevel(total, maxTotal);
  const l = Math.max(0.28, Math.min(0.8, baseL * (0.66 + 0.42 * lv) + (lv > 0.85 ? (lv - 0.85) * 0.5 : 0)));
  return rgbToHex(...hslToRgb(h, s * (0.78 + 0.22 * lv), l));
}

/** Hex-Farbe aufhellen (amt > 0) oder abdunkeln (amt < 0). */
export function shade(hex: string, amt: number): string {
  const [r, g, b] = hexToRgb(hex);
  const f = (v: number) => (amt >= 0 ? v + (255 - v) * amt : v * (1 + amt));
  return rgbToHex(f(r), f(g), f(b));
}
