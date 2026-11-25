// Welle 14 „Dein Rhythmus“ – „Plane meinen Tag“: 3–5 Bewegungspausen über den Arbeitstag verteilt. Mit Outlook-Kalender
// in freien Lücken (bevorzugt direkt nach längeren Terminen), ohne Kalender im Arbeitszeit-Raster. Eingetragen wird erst
// nach deinem Ja – diese Datei rechnet nur.
import { freeGaps, type Busy, type Slot } from "@/lib/slots";

export interface DayPlanOpts {
  busy: Busy[]; day: Date; from: string; to: string;
  lunch?: { on: boolean; from: string; to: string };
  /** gewünschte Anzahl (3–5) */ count: number;
  /** Pausenlänge in Minuten */ len: number;
  now?: number;
}
const at = (day: Date, hm: string) => { const [h, m] = hm.split(":").map(Number); const d = new Date(day); d.setHours(h || 0, m || 0, 0, 0); return d.getTime(); };
export const clampCount = (n: number) => Math.max(3, Math.min(5, Math.round(n) || 4));

/**
 * Pausen für einen Tag, gleichmäßig über die verfügbare Zeit verteilt: je Pause ein Zielzeitpunkt (Mitte ihres Abschnitts),
 * gewählt wird die nächste freie Startzeit – direkt nach einem Termin ab 45 Minuten gilt als bis zu 25 Minuten „näher“
 * (gut platziert). Ankommen (50 Min) und Mittagspause sind belegt. Abstand zwischen Pausen erst 60, dann 45, zur Not 30 Minuten.
 */
export function planDay(o: DayPlanOpts): Slot[] {
  const count = clampCount(o.count);
  const MIN = 60_000, len = Math.max(2, o.len) * MIN;
  /* Ankommen: die ersten 50 Minuten des Arbeitstags bleiben frei; Mittagspause zählt als belegt */
  const arrive = { start: at(o.day, o.from), end: at(o.day, o.from) + 50 * MIN };
  const lunch = o.lunch?.on ? { start: at(o.day, o.lunch.from), end: at(o.day, o.lunch.to) } : null;
  const own = (end: number | null) => end != null && (Math.abs(end - arrive.end) < MIN || (!!lunch && Math.abs(end - lunch.end) < MIN));
  const { gaps } = freeGaps([...o.busy, arrive, ...(lunch ? [lunch] : [])], o.day, o.from, o.to, o.now ?? Date.now());
  const cands: (Slot & { post: boolean })[] = [];
  for (const g of gaps) {
    const s0 = g.prevEnd !== null ? g.start + 2 * MIN : g.start;
    for (let t = s0; t + len <= g.end; t += 5 * MIN) {
      const first = t === s0 && g.prevEnd !== null;
      const realMeeting = first && !own(g.prevEnd);
      cands.push({ start: t, end: t + len, afterMeetingMin: realMeeting ? g.prevLen : 0, gapMin: Math.round((g.end - g.start) / MIN), post: realMeeting && g.prevLen >= 45 });
    }
  }
  if (!cands.length) return [];
  const lo = cands[0].start, hi = cands[cands.length - 1].start, span = hi - lo;
  /* Wenig Zeit übrig (z. B. am Nachmittag): höchstens eine Pause pro Stunde statt alles zusammenzudrängen */
  const n = Math.min(count, Math.floor(span / (60 * MIN)) + 1);
  let best: Slot[] = [];
  for (const spacing of [60, 45, 30]) {
    const picked: Slot[] = [];
    for (let i = 0; i < n; i++) {
      const target = lo + (span * (i + 0.5)) / n;
      let pick: (typeof cands)[number] | null = null, pd = Infinity;
      for (const c of cands) {
        if (picked.some((p) => Math.abs(p.start - c.start) < spacing * MIN)) continue;
        const d = Math.abs(c.start - target) - (c.post ? 25 * MIN : 0);
        if (d < pd) { pd = d; pick = c; }
      }
      if (pick) picked.push({ start: pick.start, end: pick.end, afterMeetingMin: pick.afterMeetingMin, gapMin: pick.gapMin });
    }
    if (picked.length > best.length) best = picked;
    if (best.length >= n) break;
  }
  return best.sort((a, b) => a.start - b.start);
}

/** Welcher Tag wird geplant? Heute, solange noch mindestens 45 Minuten Arbeitszeit übrig sind und heute ein Arbeitstag ist – sonst der nächste Arbeitstag. */
export function dayToPlan(now: Date, workdays: number[], to: string): Date {
  const d = new Date(now); d.setHours(12, 0, 0, 0);
  const wd = workdays.length ? workdays : [1, 2, 3, 4, 5];
  if (wd.includes(now.getDay()) && at(now, to) - now.getTime() >= 45 * 60_000) return d;
  for (let k = 1; k <= 7; k++) { const n = new Date(d); n.setDate(d.getDate() + k); if (wd.includes(n.getDay())) return n; }
  return d;
}
