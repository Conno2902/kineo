// Welle 14 „Dein Rhythmus“ – Wochenrückblick mit Befindens-Radar: diese Woche gegen die Vorwoche auf fünf Achsen
// (Energie, Nacken & Rücken, Schlaf, Stimmung, Bewegung) und EIN Satz, der die größte Veränderung mit dem eigenen Verhalten
// verbindet („Nacken & Rücken besser als letzte Woche – dazu passen 4 Pausen für Nacken und Rücken, 3 davon am Nachmittag“).
// Quellen, alle schon vorhanden: Befinden (1×/Woche, Büro), Tagesform im Studio (je Tag), Gefühl nach der Pause, Pausen- und
// Studio-Minuten. Fehlt eine Quelle, bleibt die Achse leer („–“) statt zu raten. Zusammenhang, keine Ursache – so formuliert.
import { locale, t, tn } from "@/i18n";
import { weekStart } from "@/lib/achievements";
import type { CheckIn } from "@/data/checkin";
import type { Region } from "@/data/movelet";

export type WAxis = "energie" | "nackenruecken" | "schlaf" | "stimmung" | "bewegung";
export const W_AXES: WAxis[] = ["energie", "nackenruecken", "schlaf", "stimmung", "bewegung"];
export const W_AXIS_LABEL: Record<WAxis, string> = { energie: "Energie", nackenruecken: "Nacken & Rücken", schlaf: "Schlaf", stimmung: "Stimmung", bewegung: "Bewegung" };
/** Bewegung: 150 Minuten pro Woche = volle Achse (WHO-Empfehlung für moderate Aktivität). */
export const MOVE_TARGET = 150;

export type WeekVals = Partial<Record<WAxis, number>>;
export interface WPause { at: string; minutes: number; ids: string[]; completed: boolean; effect?: "frischer" | "gleich" | "mueder" }
export interface WForm { day: string; sleep: number; mind: number; energy: number }
export interface WGym { at: string; minutes?: number }
export interface WeekReviewInput {
  history: WPause[]; checkins: CheckIn[]; gym: WGym[]; form?: WForm[];
  /** Körperbereiche einer Büro-Übung */ regionsOf: (id: string) => Region[];
  now?: Date;
}
export interface WeekSide { vals: WeekVals; minutes: number; pauses: number; studio: number; days: number; neckPauses: number; neckAfternoon: number; fresher: number; rated: number }
export type WeekCta = { kind: "region"; region: Region; minutes: number } | { kind: "befinden" } | { kind: "pause" };
export interface WeekReview {
  cur: WeekSide; prev: WeekSide;
  /** Achse mit der größten Verbesserung bzw. Verschlechterung (nur wo beide Wochen Werte haben) */
  best?: { axis: WAxis; d: number }; worst?: { axis: WAxis; d: number };
  sentence: string; cta?: WeekCta;
  /** Hat diese Woche schon einen Befindens-Eintrag? */ checkinDue: boolean;
}

const DAY = 864e5;
const NECK: Region[] = ["nacken", "schultern", "bws", "ruecken"];
const avg = (a: number[]) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : undefined);
const round1 = (x: number) => Math.round(x * 10) / 10;
const EFFECT: Record<string, number> = { frischer: 5, gleich: 3, mueder: 1 };

function side(inp: WeekReviewInput, from: number, to: number): WeekSide {
  const inW = (iso: string) => { const x = Date.parse(iso); return x >= from && x < to; };
  const pauses = inp.history.filter((h) => h.completed && inW(h.at));
  const gym = inp.gym.filter((g) => inW(g.at));
  const form = (inp.form ?? []).filter((f) => { const x = Date.parse(`${f.day}T12:00:00`); return x >= from && x < to; });
  const ci = [...inp.checkins].reverse().find((c) => inW(c.at));
  const minutes = Math.round(pauses.reduce((s, h) => s + (h.minutes || 0), 0) + gym.reduce((s, g) => s + (g.minutes ?? 0), 0));
  const neck = pauses.filter((h) => h.ids.some((id) => inp.regionsOf(id).some((r) => NECK.includes(r))));
  const rated = pauses.filter((h) => h.effect);
  const fresher = rated.filter((h) => h.effect === "frischer").length;
  const days = new Set([...pauses.map((h) => new Date(h.at).toDateString()), ...gym.map((g) => new Date(g.at).toDateString())]).size;
  const vals: WeekVals = {};
  const energy = ci ? ci.v.energie : avg(form.map((f) => f.energy));
  if (energy != null) vals.energie = round1(energy);
  if (ci) vals.nackenruecken = round1((ci.v.nacken + ci.v.ruecken) / 2);
  const sleep = avg(form.map((f) => f.sleep));
  if (sleep != null) vals.schlaf = round1(sleep);
  const mood = avg([...rated.map((h) => EFFECT[h.effect!]), ...form.map((f) => f.mind)]);
  if (mood != null) vals.stimmung = round1(mood);
  if (pauses.length || gym.length) vals.bewegung = round1(1 + 4 * Math.min(1, minutes / MOVE_TARGET));
  return { vals, minutes, pauses: pauses.length, studio: gym.length, days, neckPauses: neck.length, neckAfternoon: neck.filter((h) => new Date(h.at).getHours() >= 13).length, fresher, rated: rated.length };
}

/** Wert einer Achse als Text: Bewegung in Minuten, sonst „4 von 5“ bzw. „–“ */
export function axisValue(axis: WAxis, s: WeekSide): string {
  if (axis === "bewegung") return s.pauses || s.studio ? t("{n} Min", { n: s.minutes }) : "–";
  const v = s.vals[axis];
  return v == null ? "–" : t("{v} von 5", { v: v.toLocaleString(locale(), { maximumFractionDigits: 1 }) });
}

export function weekReview(inp: WeekReviewInput): WeekReview {
  const now = inp.now ?? new Date();
  const ws = weekStart(now).getTime();
  const cur = side(inp, ws, ws + 7 * DAY), prev = side(inp, ws - 7 * DAY, ws);
  const checkinDue = !inp.checkins.some((c) => { const x = Date.parse(c.at); return x >= ws && x < ws + 7 * DAY; });
  const deltas = W_AXES.filter((a) => cur.vals[a] != null && prev.vals[a] != null).map((a) => ({ axis: a, d: round1(cur.vals[a]! - prev.vals[a]!) }));
  const best = deltas.filter((x) => x.d > 0).sort((a, b) => b.d - a.d)[0];
  const worst = deltas.filter((x) => x.d < 0).sort((a, b) => a.d - b.d)[0];
  const L = (a: WAxis) => t(W_AXIS_LABEL[a]);
  let sentence: string; let cta: WeekCta | undefined;

  const why = (a: WAxis): string => {
    if (a === "nackenruecken") return cur.neckPauses
      ? (cur.neckAfternoon >= 2 ? tn(cur.neckPauses, "dazu passt {n} Pause für Nacken und Rücken, {k} davon am Nachmittag", "dazu passen {n} Pausen für Nacken und Rücken, {k} davon am Nachmittag", { k: cur.neckAfternoon })
        : tn(cur.neckPauses, "dazu passt {n} Pause für Nacken und Rücken", "dazu passen {n} Pausen für Nacken und Rücken"))
      : "";
    if (a === "stimmung" && cur.rated) return t("{a} von {b} Pausen fühlten sich danach frischer an", { a: cur.fresher, b: cur.rated });
    if (a === "bewegung") return t("{n} Minuten mehr Bewegung", { n: cur.minutes - prev.minutes });
    if (cur.days) return tn(cur.days, "bewegt an {n} Tag", "bewegt an {n} Tagen");
    return "";
  };

  if (!cur.pauses && !cur.studio && !Object.keys(cur.vals).length) {
    sentence = t("Diese Woche noch ohne Daten – eine kurze Pause oder 10 Sekunden Befinden reichen für den ersten Punkt.");
    cta = checkinDue ? { kind: "befinden" } : { kind: "pause" };
  } else if (best && (best.d >= 0.5 || (best.axis === "bewegung" && cur.minutes - prev.minutes >= 10))) {
    const w = why(best.axis);
    sentence = w ? t("{a} besser als letzte Woche – {why}.", { a: L(best.axis), why: w }) : t("{a} besser als letzte Woche.", { a: L(best.axis) });
  } else if (worst && worst.d <= -0.5) {
    if (worst.axis === "nackenruecken") {
      sentence = cur.neckPauses <= 1
        ? t("Nacken & Rücken schlechter als letzte Woche – diese Woche kaum Pausen dafür. 3 Minuten am Nachmittag sind ein guter Anfang.")
        : t("Nacken & Rücken schlechter als letzte Woche – trotz {n} Pausen dafür. Achte auch auf Bildschirmhöhe und Sitzwechsel.", { n: cur.neckPauses });
      cta = { kind: "region", region: "nacken", minutes: 3 };
    } else if (worst.axis === "bewegung") {
      sentence = t("Weniger Bewegung als letzte Woche ({a} statt {b} Minuten) – zwei kurze Pausen holen das schnell auf.", { a: cur.minutes, b: prev.minutes });
      cta = { kind: "pause" };
    } else if (worst.axis === "schlaf") {
      sentence = t("Schlaf schlechter als letzte Woche – Kineo hält das Training an solchen Tagen leichter. Eine ruhige Pause am Abend kann helfen.");
      cta = { kind: "region", region: "entspannung", minutes: 3 };
    } else {
      sentence = t("{a} schlechter als letzte Woche – kurze, aktive Pausen am Nachmittag heben die Energie oft spürbar.", { a: L(worst.axis) });
      cta = { kind: "region", region: "beine", minutes: 3 };
    }
  } else if (!deltas.length) {
    sentence = checkinDue
      ? t("Noch kein Vergleich möglich – trag dein Befinden ein (10 s), dann vergleicht Kineo Woche gegen Vorwoche.")
      : t("Erste Woche mit Befinden – ab nächster Woche vergleicht Kineo Woche gegen Vorwoche.");
    if (checkinDue) cta = { kind: "befinden" };
  } else {
    sentence = t("Ähnlich wie letzte Woche – {n} Minuten Bewegung, stabil auf allen Achsen.", { n: cur.minutes });
  }
  if (!cta && checkinDue && (cur.pauses || cur.studio)) cta = { kind: "befinden" };
  return { cur, prev, best, worst, sentence, cta, checkinDue };
}
