// Freie Lücken im Kalender finden und gut platzierte Bewegungspausen vorschlagen. Rein rechnerisch, ohne Termininhalte.
export interface Busy { start: number; end: number }
export interface Slot { start: number; end: number; afterMeetingMin: number; gapMin: number }

const MIN = 60_000;
const at = (day: Date, hm: string) => { const [h, m] = hm.split(":").map(Number); const d = new Date(day); d.setHours(h, m, 0, 0); return d.getTime(); };

/** Belegte Zeiten zusammenführen (überlappende oder direkt aneinander grenzende Termine). */
export function mergeBusy(b: Busy[]): Busy[] {
  const s = [...b].filter((x) => x.end > x.start).sort((a, c) => a.start - c.start);
  const out: Busy[] = [];
  for (const x of s) {
    const last = out[out.length - 1];
    if (last && x.start <= last.end + MIN) last.end = Math.max(last.end, x.end);
    else out.push({ ...x });
  }
  return out;
}

/** Freie Zeitfenster zwischen `from` und `to` (HH:MM) am Tag `day`, ab `now`. */
export function freeGaps(busyIn: Busy[], day: Date, from: string, to: string, now = Date.now()) {
  const ws = Math.max(at(day, from), now), we = at(day, to);
  const busy = mergeBusy(busyIn).filter((b) => b.end > ws && b.start < we);
  const gaps: { start: number; end: number; prevEnd: number | null; prevLen: number }[] = [];
  let cur = ws, prev: Busy | null = null;
  for (const b of busy) {
    if (b.start > cur) gaps.push({ start: cur, end: b.start, prevEnd: prev?.end ?? null, prevLen: prev ? (prev.end - prev.start) / MIN : 0 });
    cur = Math.max(cur, b.end); prev = b;
  }
  if (we > cur) gaps.push({ start: cur, end: we, prevEnd: prev?.end ?? null, prevLen: prev ? (prev.end - prev.start) / MIN : 0 });
  return { gaps, busy };
}

/**
 * Pausen vorschlagen: bevorzugt direkt nach längeren Terminblöcken, mindestens `minGap` Minuten Lücke,
 * Abstand zwischen Pausen mindestens `spacing` Minuten, höchstens `max` pro Tag.
 */
export function suggestBreaks(busyIn: Busy[], day: Date, opts: { from: string; to: string; max: number; now?: number; minGap?: number; len?: number; spacing?: number }): Slot[] {
  const { from, to, max, now = Date.now(), minGap = 8, len = 5, spacing = 75 } = opts;
  const { gaps } = freeGaps(busyIn, day, from, to, now);
  const cands: (Slot & { score: number })[] = [];
  for (const g of gaps) {
    const gapMin = (g.end - g.start) / MIN;
    if (gapMin < minGap) continue;
    // 1) direkt nach einem Termin (2 Minuten Puffer)
    const s1 = g.prevEnd !== null ? g.start + 2 * MIN : g.start;
    if (s1 + len * MIN <= g.end) cands.push({ start: s1, end: s1 + len * MIN, afterMeetingMin: g.prevLen, gapMin, score: 2 + Math.min(g.prevLen, 180) / 45 + Math.min(gapMin, 60) / 60 });
    // 2) in langen freien Phasen alle ~90 Minuten
    for (let t = g.start + 90 * MIN; t + len * MIN <= g.end; t += 90 * MIN) cands.push({ start: t, end: t + len * MIN, afterMeetingMin: 0, gapMin, score: 1.2 });
  }
  const picked: Slot[] = [];
  for (const c of cands.sort((a, b) => b.score - a.score)) {
    if (picked.length >= max) break;
    if (picked.some((p) => Math.abs(p.start - c.start) < spacing * MIN)) continue;
    picked.push({ start: c.start, end: c.end, afterMeetingMin: c.afterMeetingMin, gapMin: c.gapMin });
  }
  return picked.sort((a, b) => a.start - b.start);
}

/** Welle 14: Eine Pause direkt nach der Mittagspause kommt nicht „aus einem langen Termin“ – sonst passt der Pausen-Inhalt nicht. */
export function notAfterLunch<T extends Slot>(slots: T[], lunch: Busy | null): T[] {
  if (!lunch) return slots;
  return slots.map((sl) => (sl.start >= lunch.end && sl.start - lunch.end <= 5 * MIN ? { ...sl, afterMeetingMin: 0 } : sl));
}
