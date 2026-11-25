// Trainingsplanung: Tagesform (Autoregulation), Trainingsblöcke mit Entlastungswoche,
// Hyrox-Countdown (Rückwärtsplanung), Ergometer-Zielwerte und „Workout wiederholen“.
// Grundlagen: Helms 2016/2018 (RIR-basierte Autoregulation), Bell 2023 (Deload-Praxis),
// Mujika & Padilla 2003 / Bosquet 2007 (Tapering: Umfang −40–60 %, Intensität halten),
// Seiler 2010 (Intensitätszonen im Ausdauertraining).
import { t } from "@/i18n";
import { gById } from "@/data/gym";
import { suggestKg, type GGoal, type GIntensity, type GymSession, type Workout, type WItem } from "@/lib/gym-gen";

/* ───────── Tagesform ───────── */
export type Level3 = 1 | 3 | 5;
export interface Readiness {
  day: string; sleep: Level3; muscles: Level3; mind: Level3; energy: Level3;
  /** Welle 14: Wo sitzt der Muskelkater? Bereiche der Erholungs-Ampel (beine, brust, ruecken, schultern, arme, rumpf) */
  sore?: string[];
}
export const READINESS_Q: { key: "sleep" | "muscles" | "mind" | "energy"; label: string; opts: [string, string, string] }[] = [
  { key: "sleep", label: "Schlaf", opts: ["schlecht", "okay", "gut"] },
  { key: "muscles", label: "Muskeln", opts: ["Muskelkater", "etwas müde", "frisch"] },
  { key: "mind", label: "Kopf", opts: ["gestresst", "okay", "entspannt"] },
  { key: "energy", label: "Energie", opts: ["niedrig", "mittel", "hoch"] },
];
export const todayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const readinessToday = (r?: Readiness) => (r && r.day === todayKey() ? r : undefined);
/** Welle 14: Tagesform setzen und im Verlauf merken (ein Eintrag je Tag, höchstens 70 Tage) – Grundlage für Schlaf/Stimmung im Wochenvergleich. */
export function withReadiness<G extends { readiness?: Readiness; formLog?: Readiness[] }>(g: G, r: Readiness | undefined): G {
  if (!r) return { ...g, readiness: undefined, formLog: (g.formLog ?? []).filter((x) => x.day !== todayKey()) };
  const log = [...(g.formLog ?? []).filter((x) => x.day !== r.day), r].sort((a, b) => a.day.localeCompare(b.day)).slice(-70);
  return { ...g, readiness: r, formLog: log };
}

export interface ReadinessEffect { score: number; level: "niedrig" | "mittel" | "gut"; volume: number; rirDelta: number; intensityDown: boolean; text: string }
export function readinessEffect(r?: Readiness): ReadinessEffect | null {
  if (!r) return null;
  const score = (r.sleep + r.muscles + r.mind + r.energy) / 4;
  /* Welle 14: Schlecht geschlafen wiegt mehr als der Durchschnitt – mindestens „mittel“ (weniger Umfang, mehr Reserve) */
  if (r.sleep === 1 && score > 2.2) return { score, level: "mittel", volume: 0.85, rirDelta: 1, intensityDown: false,
    text: t("Schlecht geschlafen: etwas weniger Umfang und eine Wiederholung mehr in Reserve – Technik vor Gewicht.") };
  if (score <= 2.2) return { score, level: "niedrig", volume: 0.7, rirDelta: 2, intensityDown: true,
    text: t("Tagesform niedrig: weniger Sätze, mehr Reserve, eine Stufe lockerer. Auch eine Bewegungspause oder ein Spaziergang ist heute eine gute Wahl.") };
  if (score <= 3.4) return { score, level: "mittel", volume: 0.85, rirDelta: 1, intensityDown: false,
    text: t("Tagesform mittel: etwas weniger Umfang und eine Wiederholung mehr in Reserve.") };
  return { score, level: "gut", volume: 1, rirDelta: 0, intensityDown: false, text: t("Tagesform gut: volles Programm.") };
}

/* ───────── Trainingsblock ───────── */
export interface Block { start: string; weeks: 4 | 5 | 6; goal: GGoal; race?: string }
export interface Phase { week: number; total: number; label: string; desc: string; volume: number; rirDelta: number; deload: boolean; hyroxVariant?: string; daysToRace?: number }

const DAY = 864e5;
const parseDay = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
/** Montag der Woche von d (lokale Zeit). */
export const mondayOf = (d = new Date()) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const weeksBetween = (a: Date, b: Date) => Math.floor(Math.round((mondayOf(b).getTime() - mondayOf(a).getTime()) / DAY) / 7);

export function blockPhase(b: Block | undefined, now = new Date()): Phase | null {
  if (!b) return null;
  const k = weeksBetween(parseDay(b.start), now) + 1;
  if (b.race) {
    const race = parseDay(b.race);
    const days = Math.ceil((race.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / DAY);
    if (days < 0) return null;
    const wk = Math.ceil(days / 7);
    const total = Math.max(1, weeksBetween(parseDay(b.start), race) + 1);
    const week = Math.min(total, Math.max(1, k));
    const base = { week, total, daysToRace: days };
    // Alle 4 Wochen eine Entlastungswoche – außer in den letzten 3 Wochen vor dem Wettkampf
    if (wk > 3 && k % 4 === 0) return { ...base, label: t("Entlastungswoche"), desc: t("Umfang runter, Technik sauber – der Körper verarbeitet die letzten Wochen."), volume: 0.6, rirDelta: 2, deload: true, hyroxVariant: "engine" };
    if (wk <= 1) return { ...base, label: t("Wettkampfwoche"), desc: t("Tapering: wenig Umfang, kurze zügige Reize, viel Erholung. Nichts Neues ausprobieren."), volume: 0.5, rirDelta: 2, deload: true, hyroxVariant: "compromised" };
    if (wk === 2) return { ...base, label: t("Formaufbau"), desc: t("Umfang sinkt, das Tempo bleibt – so kommst du frisch an den Start."), volume: 0.75, rirDelta: 1, deload: false, hyroxVariant: "compromised" };
    if (wk <= 4) return { ...base, label: t("Wettkampfnah"), desc: t("Simulationen und Läufe im Renntempo – Wechsel und Pacing üben."), volume: 1, rirDelta: 0, deload: false, hyroxVariant: k % 2 ? "simulation" : "compromised" };
    if (wk <= 8) return { ...base, label: t("Spezifisch"), desc: t("Stationen unter Vorermüdung: Laufen und Stationen kombinieren."), volume: 1.05, rirDelta: 0, deload: false, hyroxVariant: k % 2 ? "compromised" : "stationen" };
    return { ...base, label: t("Grundlage"), desc: t("Motor und Kraft aufbauen: lange Intervalle und Krafttraining für Beine, Rücken und Griff."), volume: 1, rirDelta: 0, deload: false, hyroxVariant: k % 2 ? "engine" : "kraft" };
  }
  if (k > b.weeks) return null;
  if (k === b.weeks) return { week: k, total: b.weeks, label: t("Entlastungswoche"), desc: t("Etwa 40 % weniger Sätze und mehr Reserve – danach bist du stärker als vorher."), volume: 0.6, rirDelta: 2, deload: true };
  const load = b.weeks - 1;
  const f = load <= 1 ? 1 : (k - 1) / (load - 1);
  const label = k === 1 ? t("Einstieg") : k === load ? t("Höhepunkt") : t("Steigerung");
  const desc = k === 1 ? t("Gewichte finden, 1–2 Wiederholungen mehr in Reserve als üblich.") : k === load ? t("Härteste Woche des Blocks: letzter Satz nah an der Grenze.") : t("Von Woche zu Woche etwas mehr Gewicht oder Wiederholungen.");
  return { week: k, total: b.weeks, label, desc, volume: Math.round((0.9 + 0.2 * f) * 100) / 100, rirDelta: k === 1 ? 1 : k === load ? -1 : 0, deload: false };
}

/* ───────── Ergometer-Zielwerte ───────── */
export interface ErgBench { row2k?: number; ski1k?: number; bike2k?: number; run5k?: number }
type Zone = "locker" | "schwelle" | "vo2" | "sprint" | "rennen";
/** Abstand zum Bestzeit-Tempo in Sekunden je Bezugsstrecke (positiv = langsamer). */
const ZONE: Record<"row" | "bike" | "run", Record<Zone, [number, number]>> = {
  // Rudern/SkiErg je 500 m (2000 m bzw. 1000 m Bestzeit)
  row: { locker: [18, 26], schwelle: [5, 9], rennen: [2, 6], vo2: [-2, 3], sprint: [-7, -2] },
  // BikeErg je 1000 m (2000 m Bestzeit)
  bike: { locker: [30, 45], schwelle: [8, 15], rennen: [4, 10], vo2: [-3, 4], sprint: [-12, -4] },
  // Laufen je km (5-km-Bestzeit); Hyrox-Renntempo liegt etwas langsamer als das 5-km-Tempo
  run: { locker: [50, 80], schwelle: [10, 20], rennen: [15, 35], vo2: [-5, 5], sprint: [-25, -10] },
};
const ZONE_LABEL: Record<Zone, string> = { locker: "locker", schwelle: "Schwelle", rennen: "Renntempo", vo2: "hart", sprint: "Sprint" };
const split = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
/** Zielwerte je Gerät und Zone aus der Bestzeit (Rudern 2000 m, SkiErg 1000 m, BikeErg 2000 m, Laufen 5 km). */
export function ergTarget(exId: string, zone: Zone, b?: ErgBench): string | null {
  const ex = gById(exId);
  if (!ex || !b) return null;
  const q = ex.equip[0];
  const spec = q === "rudergeraet" && b.row2k ? { base: b.row2k / 4, z: ZONE.row, name: t("Rudern"), per: "/500 m" }
    : q === "skierg" && b.ski1k ? { base: b.ski1k / 2, z: ZONE.row, name: t("SkiErg"), per: "/500 m" }
      : q === "bike" && b.bike2k ? { base: b.bike2k / 2, z: ZONE.bike, name: t("BikeErg"), per: "/1000 m" }
        : q === "laufband" && b.run5k ? { base: b.run5k / 5, z: ZONE.run, name: t("Laufen"), per: "/km" } : null;
  if (!spec) return null;
  const [a, c] = spec.z[zone];
  return t("{geraet} {zone}: {a}–{b} {per}", { geraet: spec.name, zone: t(ZONE_LABEL[zone]), a: split(spec.base + a), b: split(spec.base + c), per: spec.per });
}
/** Lauftempo für Hyrox-Läufe zwischen den Stationen. */
export function runTarget(zone: Zone, b?: ErgBench): string | null {
  if (!b?.run5k) return null;
  const [a, c] = ZONE.run[zone];
  const base = b.run5k / 5;
  return t("Laufen {a}–{b} /km", { a: split(base + a), b: split(base + c) });
}

/* ───────── Anpassen ───────── */
const INT_DOWN: Record<GIntensity, GIntensity> = { hart: "normal", normal: "locker", locker: "locker" };
export const intensityFor = (want: GIntensity, ph: Phase | null, re: ReadinessEffect | null): GIntensity =>
  ph?.deload ? "locker" : re?.intensityDown ? INT_DOWN[want] : want;

/** Passt Umfang, Reserve und Zielwerte eines erzeugten Workouts an Block-Phase und Tagesform an. */
export function adjustWorkout(w: Workout, opts: { phase: Phase | null; readiness: ReadinessEffect | null; erg?: ErgBench; sessions: GymSession[] }): Workout {
  const vol = Math.max(0.45, Math.min(1.15, (opts.phase?.volume ?? 1) * (opts.readiness?.volume ?? 1)));
  const rirD = Math.max(-1, Math.min(3, (opts.phase?.rirDelta ?? 0) + (opts.readiness?.rirDelta ?? 0)));
  const items: WItem[] = w.items.map((it) => {
    if (it.kind === "sets") {
      const warm = it.sets.filter((s) => s.warm), work = it.sets.filter((s) => !s.warm);
      const n = Math.max(work.length >= 2 ? 2 : 1, Math.min(work.length + 1, Math.round(work.length * vol)));
      const list = [...warm, ...Array.from({ length: n }, (_, k) => ({ ...(work[k] ?? work[work.length - 1]) }))];
      const rir = Math.max(0, Math.min(4, it.rir + rirD));
      const ex = gById(it.exId);
      let { note, suggestKg: kg } = it;
      if (ex && rir !== it.rir && ex.unit === "kg") { const s = suggestKg(ex, it.lo, it.hi, rir, opts.sessions); kg = s.kg; note = s.note; list.forEach((x) => { if (!x.warm) x.kg = s.kg; }); }
      const erg = ex?.unit === "m" ? ergTarget(it.exId, "rennen", opts.erg) : null;
      return { ...it, sets: list, rir, suggestKg: kg, note: erg ? `${note ?? ""}${note ? " · " : ""}${erg}` : note };
    }
    if (it.kind === "timed" && it.mob) return it;
    if (it.kind === "timed") {
      const zone: Zone = it.phase !== "main" ? "locker" : it.workSec >= 150 ? (it.restSec >= 120 ? "vo2" : "schwelle") : it.workSec <= 20 ? "sprint" : "vo2";
      const rounds = it.phase === "main" && it.rounds > 1 ? Math.max(Math.min(it.rounds, it.exIds.length || 1), Math.round(it.rounds * vol)) : it.rounds;
      const targets = [...new Set(it.exIds.map((e) => ergTarget(e, zone, opts.erg)).filter((x): x is string => !!x))];
      return { ...it, rounds, note: targets.length ? `${it.note} ${targets.join(" · ")}` : it.note };
    }
    if (it.kind === "station") { const erg = [ergTarget(it.exId, "rennen", opts.erg), it.runM ? runTarget("rennen", opts.erg) : null].filter(Boolean).join(" · "); return erg ? { ...it, load: it.load ? `${it.load} · ${erg}` : erg } : it; }
    return it;
  });
  const why = [...w.why];
  if (opts.phase) why.unshift(t("Trainingsblock Woche {a}/{b} – {p}: {d}", { a: opts.phase.week, b: opts.phase.total, p: opts.phase.label, d: opts.phase.desc }));
  if (opts.readiness && opts.readiness.level !== "gut") why.unshift(opts.readiness.text);
  return { ...w, items, why };
}

/* ───────── Gespeicherte Workouts / Wiederholen ───────── */
export interface SavedWorkout { id: string; name: string; at: string; w: Workout }
/** Frische Kopie: neue ID, Sätze zurückgesetzt, Gewichtsvorschläge nach aktuellem Verlauf. */
export function refreshWorkout(w: Workout, sessions: GymSession[]): Workout {
  const items: WItem[] = w.items.map((it) => {
    if (it.kind === "sets") {
      const ex = gById(it.exId);
      const s = ex && ex.unit === "kg" ? suggestKg(ex, it.lo, it.hi, it.rir, sessions) : null;
      const work = it.sets.find((x) => !x.warm)?.kg ?? null;
      const ratio = (x: number | null) => (s?.kg && work && x ? Math.round((x / work) * s.kg / (ex?.step || 1)) * (ex?.step || 1) : x);
      return { ...it, suggestKg: s?.kg ?? it.suggestKg, note: s?.note ?? it.note, sets: it.sets.map((x) => ({ ...x, done: false, rir: null, reps: x.warm ? x.reps : null, kg: x.warm ? ratio(x.kg) : (s?.kg ?? x.kg) })) };
    }
    if (it.kind === "station") return { ...it, done: false, splitSec: undefined };
    return { ...it };
  });
  return { ...w, id: `W-${Date.now().toString(36)}`, items };
}

/* ───────── Brücke zu den Bewegungspausen ───────── */
const LOWER = new Set(["quadrizeps", "beinbeuger", "gesaess", "waden"]);
const UPPER = new Set(["brust", "schultern", "trizeps", "ruecken", "bizeps"]);
/** Nach einem Studio-Training (≤ 36 h) passende, sanfte Pausen-Region vorschlagen – aktive Erholung statt zusätzlicher Belastung. */
export function afterGymBreak(sessions: GymSession[], now = Date.now()): { region: "huefte" | "schultern"; text: string } | null {
  const recent = sessions.filter((s) => now - new Date(s.at).getTime() < 36 * 36e5 && now >= new Date(s.at).getTime());
  if (!recent.length) return null;
  let lo = 0, up = 0;
  recent.forEach((s) => s.items.forEach((it) => { const ex = gById(it.exId); const n = it.sets.filter((x) => !x.warm).length || 1; ex?.muscles.forEach((m) => { if (LOWER.has(m)) lo += n; if (UPPER.has(m)) up += n; }); }));
  if (!lo && !up) return null;
  return lo >= up
    ? { region: "huefte", text: t("Nach deinem Beintraining: sanfte Hüft- und Beinmobilität hilft beim Erholen.") }
    : { region: "schultern", text: t("Nach deinem Oberkörpertraining: lockere Schultern und Brustwirbelsäule.") };
}

/** Trainingswoche (ab Montag): Einheiten, Minuten, Arbeitssätze. */
export function gymWeek(sessions: GymSession[], now = new Date()) {
  const from = mondayOf(now).getTime();
  const wk = sessions.filter((s) => new Date(s.at).getTime() >= from);
  return { count: wk.length, minutes: wk.reduce((a, s) => a + s.minutes, 0), sets: wk.reduce((a, s) => a + s.items.reduce((b, it) => b + it.sets.filter((x) => !x.warm && x.done !== false).length, 0), 0) };
}

/* ───────── Studio-Termine in Outlook ───────── */
const GEV = "movelet:gymEvents";
export const readGymEvents = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(GEV) ?? "{}"); } catch { return {}; } };
export const writeGymEvents = (v: Record<string, string>) => { try { localStorage.setItem(GEV, JSON.stringify(v)); } catch { /* voll */ } };
/** Nächster eingetragener Studio-Termin (Start in ms). */
export const nextGymEvent = (events: Record<string, string> = {}, now = Date.now()) => Object.keys(events).map(Number).filter((ms) => ms > now).sort((a, b) => a - b)[0];
