// Erholungs-Ampel (Welle 9): Wie erholt ist jeder Muskel? Nach dem Vorbild von Fitbods „Recovery“-Karte, aber nachvollziehbar:
// Jede Einheit hinterlässt je Muskel eine Ermüdung, die mit der Zeit linear abklingt. Größe der Ermüdung = Arbeitssätze
// (Hauptmuskel 1, mitarbeitend 0,5 – wie in der Wochenanalyse), gewichtet mit der Anstrengung (Wdh. in Reserve).
// Abklingzeit: große Muskeln ≈ 2,5–3 Tage, kleine ≈ 2 Tage, je nach Menge kürzer oder länger
// (Orientierung: ACSM – dieselbe Muskelgruppe frühestens nach 48 h wieder fordernd belasten; Schoenfeld 2016/2019 zu Frequenz und Volumen).
import { useMemo } from "react";
import { t, getLang, locale } from "@/i18n";
import { gById, MUSCLE_LABEL, type Muscle } from "@/data/gym";
import type { GFocus, GymSession } from "@/lib/gym-gen";
import type { Readiness } from "@/lib/gym-plan";

export type RecLevel = "frisch" | "fast" | "muede";
export interface MuscleRec { m: Muscle; pct: number; level: RecLevel; hoursLeft: number; lastAt: number | null; daysSince: number | null; /** Welle 14: Muskelkater selbst angegeben */ felt?: boolean }
export type RecArea = "beine" | "brust" | "ruecken" | "schultern" | "arme" | "rumpf";
export interface AreaRec { id: RecArea; muscles: Muscle[]; pct: number; level: RecLevel; hoursLeft: number; daysSince: number | null; /** Welle 14: Muskelkater selbst angegeben */ felt?: boolean }
export interface Recovery { muscles: Record<Muscle, MuscleRec>; areas: AreaRec[]; trained: boolean; focus: GFocus; reason: string; easy: boolean; /** Welle 14: Tagesform floss ein (Muskelkater-Bereiche, Schlaf) */ felt?: { sore: RecArea[]; strong: boolean; sleepBad: boolean } }
/** Welle 14: Tagesform aus dem Studio-Start – Muskelkater (1 = stark, 3 = leicht, 5 = keiner), wo, und Schlaf (1 = schlecht). */
export interface Felt { muscles?: 1 | 3 | 5; sore?: string[]; sleep?: 1 | 3 | 5 }
export const REC_AREA_IDS: RecArea[] = ["beine", "brust", "ruecken", "schultern", "arme", "rumpf"];
/** Muskelkater deckelt die Erholung: stark → höchstens 45 % (rot), leicht → höchstens 75 % (gelb). Mindest-Reststunden wie typischer Muskelkater (24–72 h). */
const FELT_CAP = { strong: 45, light: 75 } as const;
const FELT_HOURS = { strong: 36, light: 18 } as const;

export const REC_MUSCLES: Muscle[] = ["brust", "ruecken", "schultern", "bizeps", "trizeps", "rumpf", "quadrizeps", "beinbeuger", "gesaess", "waden"];
/** Abklingzeit (h) bei einer vollen Dosis von 6 harten Sätzen */
const BASE_H: Record<Muscle, number> = { brust: 60, ruecken: 60, quadrizeps: 66, beinbeuger: 66, gesaess: 60, schultern: 48, bizeps: 44, trizeps: 44, waden: 40, rumpf: 36, ausdauer: 0 };
export const AREAS: { id: RecArea; muscles: Muscle[] }[] = [
  { id: "beine", muscles: ["quadrizeps", "beinbeuger", "gesaess"] },
  { id: "brust", muscles: ["brust"] },
  { id: "ruecken", muscles: ["ruecken"] },
  { id: "schultern", muscles: ["schultern"] },
  { id: "arme", muscles: ["bizeps", "trizeps"] },
  { id: "rumpf", muscles: ["rumpf"] },
];
/** Ohne Satzdaten (HIIT, Spiele, Hyrox): Ermüdung nach Schwerpunkt verteilen */
const FOCUS_MUSCLES: Record<GFocus, Muscle[]> = {
  ganz: ["quadrizeps", "gesaess", "beinbeuger", "brust", "ruecken", "schultern", "rumpf"],
  ober: ["brust", "ruecken", "schultern", "bizeps", "trizeps"],
  unter: ["quadrizeps", "beinbeuger", "gesaess", "waden"],
  push: ["brust", "schultern", "trizeps"],
  pull: ["ruecken", "bizeps"],
};
/** Muskeln, die für einen Schwerpunkt wirklich zählen (Haupt-Arbeit) */
const FOCUS_KEY: Record<GFocus, Muscle[]> = {
  ganz: ["quadrizeps", "gesaess", "brust", "ruecken"],
  ober: ["brust", "ruecken", "schultern"],
  unter: ["quadrizeps", "beinbeuger", "gesaess"],
  push: ["brust", "schultern", "trizeps"],
  pull: ["ruecken", "bizeps"],
};

export const levelOf = (pct: number): RecLevel => (pct >= 90 ? "frisch" : pct >= 60 ? "fast" : "muede");
const H = 3600_000;

interface Dose { at: number; dose: Partial<Record<Muscle, number>> }
/** Ermüdungs-Dosen je Einheit (nur die letzten 6 Tage zählen). */
function doses(sessions: GymSession[], now: number): Dose[] {
  const out: Dose[] = [];
  for (const s of sessions) {
    const at = new Date(s.at).getTime();
    if (!Number.isFinite(at) || at > now + 5 * 60_000 || now - at > 6 * 24 * H) continue;
    const dose: Partial<Record<Muscle, number>> = {};
    let any = false;
    for (const it of s.items ?? []) {
      const ex = gById(it.exId); if (!ex) continue;
      for (const q of it.sets ?? []) {
        if (!q.done || q.warm) continue;
        /* Anstrengung: 0–1 Wdh. in Reserve zählt mehr, ≥ 4 weniger */
        const eff = q.rir == null ? 1 : q.rir <= 1 ? 1.15 : q.rir >= 4 ? 0.8 : 1;
        ex.muscles.forEach((m, k) => { if (m !== "ausdauer") { dose[m] = (dose[m] ?? 0) + (k === 0 ? 1 : 0.5) * eff; any = true; } });
      }
    }
    if (!any && !(s.items ?? []).length && s.goal !== "mobil" && (s.minutes ?? 0) >= 8) {
      /* Workout ohne Satzdaten: grobe Ermüdung nach Schwerpunkt und Dauer, harte Einheiten (RPE ≥ 8) etwas mehr */
      const amount = Math.min(5, (s.minutes ?? 0) / 9) * ((s.rpe ?? 7) >= 8 ? 1.2 : 1);
      for (const m of FOCUS_MUSCLES[s.focus] ?? FOCUS_MUSCLES.ganz) dose[m] = (dose[m] ?? 0) + amount * 0.7;
    }
    if (Object.keys(dose).length) out.push({ at, dose });
  }
  return out;
}

function fatigueAt(m: Muscle, list: Dose[], t0: number): number {
  let f = 0;
  for (const d of list) {
    const dose = d.dose[m]; if (!dose) continue;
    const age = (t0 - d.at) / H; if (age < 0) continue;
    const sev = Math.min(1, dose / 6);
    const hours = BASE_H[m] * (0.55 + 0.45 * Math.min(1.6, dose / 6));
    f += sev * Math.max(0, 1 - age / hours);
  }
  return Math.min(1, f);
}

/** Erholung je Muskel (0–100 %), Ampel, Stunden bis „frisch“ (≥ 90 %), letzte Belastung. */
export function recoveryOf(sessions: GymSession[], now = Date.now(), felt?: Felt): Recovery {
  const list = doses(sessions, now);
  const lastAll: Partial<Record<Muscle, number>> = {};
  for (const s of sessions) {
    const at = new Date(s.at).getTime(); if (!Number.isFinite(at) || at > now + 5 * 60_000) continue;
    for (const it of s.items ?? []) {
      const ex = gById(it.exId); if (!ex || !it.sets?.some((q) => q.done && !q.warm)) continue;
      ex.muscles.slice(0, 2).forEach((m) => { if ((lastAll[m] ?? 0) < at) lastAll[m] = at; });
    }
  }
  const muscles = {} as Record<Muscle, MuscleRec>;
  for (const m of [...REC_MUSCLES, "ausdauer" as Muscle]) {
    const f = fatigueAt(m, list, now);
    const pct = Math.round(100 * (1 - f));
    let hoursLeft = 0;
    if (pct < 90) { for (let h = 1; h <= 168; h++) { if (fatigueAt(m, list, now + h * H) <= 0.1) { hoursLeft = h; break; } } }
    const lastAt = lastAll[m] ?? null;
    muscles[m] = { m, pct, level: levelOf(pct), hoursLeft, lastAt, daysSince: lastAt == null ? null : Math.floor((now - lastAt) / (24 * H)) };
  }
  /* Welle 14: selbst angegebener Muskelkater – das Körpergefühl hat Vorrang vor der Rechnung */
  const sore = felt && felt.muscles && felt.muscles < 5 ? REC_AREA_IDS.filter((a) => felt.sore?.includes(a)) : [];
  const strong = felt?.muscles === 1;
  for (const a of sore) {
    for (const m of AREAS.find((x) => x.id === a)!.muscles) {
      const r = muscles[m];
      const pct = Math.min(r.pct, strong ? FELT_CAP.strong : FELT_CAP.light);
      muscles[m] = { ...r, pct, level: levelOf(pct), hoursLeft: Math.max(r.hoursLeft, strong ? FELT_HOURS.strong : FELT_HOURS.light), felt: true };
    }
  }
  const areas: AreaRec[] = AREAS.map((a) => {
    const rs = a.muscles.map((m) => muscles[m]);
    const pct = Math.min(...rs.map((r) => r.pct));
    const ds = rs.map((r) => r.daysSince).filter((x): x is number => x != null);
    return { id: a.id, muscles: a.muscles, pct, level: levelOf(pct), hoursLeft: Math.max(...rs.map((r) => r.hoursLeft)), daysSince: ds.length ? Math.min(...ds) : null, ...(sore.includes(a.id) ? { felt: true } : {}) };
  });
  const trained = list.length > 0 || sore.length > 0;
  const sleepBad = felt?.sleep === 1;
  const pf = pickFocus(muscles, areas);
  let { reason } = pf;
  if (sore.length) reason = `${t("Muskelkater: {a}.", { a: sore.map(areaLabel).join(", ") })} ${reason}`;
  if (sleepBad) reason = `${reason} ${t("Schlecht geschlafen – heute weniger Sätze und mehr Reserve.")}`;
  return { muscles, areas, trained, focus: pf.focus, reason, easy: pf.easy, ...(sore.length || sleepBad ? { felt: { sore, strong, sleepBad } } : {}) };
}

const keyPct = (f: GFocus, ms: Record<Muscle, MuscleRec>) => Math.min(...FOCUS_KEY[f].map((m) => ms[m].pct));

/** Schwerpunkt, der zur Erholung passt – mit Begründung in einem Satz. */
function pickFocus(ms: Record<Muscle, MuscleRec>, areas: AreaRec[]): { focus: GFocus; reason: string; easy: boolean } {
  const legs = areas.find((a) => a.id === "beine")!;
  const upper = Math.min(ms.brust.pct, ms.ruecken.pct, ms.schultern.pct);
  if (legs.pct >= 90 && upper >= 90) return { focus: "ganz", reason: t("Alles erholt – Ganzkörper ist ideal."), easy: false };
  const order: GFocus[] = ["unter", "ober", "pull", "push"];
  const best = order.map((f) => ({ f, p: keyPct(f, ms) })).sort((a, b) => b.p - a.p)[0];
  if (best.p < 60) return { focus: "ganz", reason: t("Viel trainiert – heute locker oder Mobility, damit sich alles erholt."), easy: true };
  const tired = areas.filter((a) => a.level !== "frisch").sort((a, b) => a.pct - b.pct)[0];
  const a = tired ? areaPhrase(tired.id, tired.level) : t("Einiges erholt sich");
  if (best.f === "unter") return { focus: "unter", reason: t("{a} – die Beine sind frisch: heute Unterkörper.", { a }), easy: false };
  if (best.f === "ober") return { focus: "ober", reason: t("{a} – der Oberkörper ist frisch: heute Oberkörper.", { a }), easy: false };
  if (best.f === "pull") return { focus: "pull", reason: t("{a} – Rücken und Bizeps sind frisch: heute Ziehen.", { a }), easy: false };
  return { focus: "push", reason: t("{a} – Brust und Schultern sind frisch: heute Drücken.", { a }), easy: false };
}

/** Wie gut passt ein geplanter Schwerpunkt? Liefert die müdeste Hauptgruppe, wenn sie sich noch deutlich erholt (< 60 %). */
export function focusConflict(focus: GFocus, rec: Recovery): { area: RecArea; pct: number; hoursLeft: number } | null {
  const key = FOCUS_KEY[focus] ?? FOCUS_KEY.ganz;
  const worst = key.map((m) => rec.muscles[m]).sort((a, b) => a.pct - b.pct)[0];
  if (!worst || worst.pct >= 60) return null;
  const area = AREAS.find((a) => a.muscles.includes(worst.m))?.id ?? "beine";
  return { area, pct: worst.pct, hoursLeft: worst.hoursLeft };
}

export function areaLabel(a: RecArea): string {
  switch (a) {
    case "beine": return t("Beine");
    case "brust": return t("Brust");
    case "ruecken": return t("Rücken");
    case "schultern": return t("Schultern");
    case "arme": return t("Arme");
    case "rumpf": return t("Rumpf");
  }
}
export const muscleLabel = (m: Muscle) => MUSCLE_LABEL[m][getLang() === "en" ? 1 : 0];
export function levelLabel(l: RecLevel): string {
  return l === "frisch" ? t("frisch") : l === "fast" ? t("fast erholt") : t("erholt sich");
}
const PLURAL: RecArea[] = ["beine", "schultern", "arme"];
/** „Brust erholt sich“, „Beine erholen sich“, „Rücken fast erholt“, „Arme frisch“ */
export function areaPhrase(a: RecArea, l: RecLevel): string {
  const n = areaLabel(a);
  if (l === "frisch") return t("{a} frisch", { a: n });
  if (l === "fast") return t("{a} fast erholt", { a: n });
  return PLURAL.includes(a) ? t("{a} erholen sich", { a: n }) : t("{a} erholt sich", { a: n });
}
/** „~20 h“ bzw. „~2 Tage“ */
export function hoursText(h: number): string {
  if (h <= 0) return "";
  if (h < 36) return t("~{n} h", { n: Math.max(1, Math.round(h)) });
  return t("~{n} Tage", { n: (Math.round(h / 24 * 2) / 2).toLocaleString(locale()) });
}

/** Ein Satz für die Startseite, z. B. „Brust erholt sich (~20 h) · Rest frisch“ – Müdes zuerst, höchstens drei Teile. */
export function recoverySentence(rec: Recovery): string {
  if (!rec.trained) return rec.felt?.sleepBad ? t("Alles frisch – aber schlecht geschlafen: heute etwas lockerer.") : t("Alles frisch – in den letzten Tagen kein Krafttraining.");
  const tired = rec.areas.filter((a) => a.level !== "frisch").sort((a, b) => a.pct - b.pct);
  const fresh = rec.areas.filter((a) => a.level === "frisch");
  if (!tired.length) return t("Alles frisch – volle Auswahl.");
  const parts = tired.slice(0, 2).map((a) => (a.felt ? t("{a}: Muskelkater", { a: areaLabel(a.id) }) : `${areaPhrase(a.id, a.level)}${a.level === "muede" && a.hoursLeft ? ` (${hoursText(a.hoursLeft)})` : ""}`));
  if (fresh.length) parts.push(fresh.length >= 3 || tired.length > 2 ? t("Rest frisch") : t("{a} frisch", { a: fresh.map((x) => areaLabel(x.id)).join(" & ") }));
  return parts.join(" · ");
}

/** Ampelfarben (Tokens in index.css, hell/dunkel abgestimmt) */
export const REC_COLOR: Record<RecLevel, string> = { frisch: "var(--mv-rec-ok)", fast: "var(--mv-rec-mid)", muede: "var(--mv-rec-low)" };

/** Ampel aus den Studio-Einheiten – minütlich neu genügt, die Werte ändern sich in Stunden. */
export function useRecovery(sessions: GymSession[], felt?: Felt): Recovery {
  const minute = Math.floor(Date.now() / 60_000);
  /* Nur der Inhalt der Tagesform zählt – ein neues Objekt mit gleichem Inhalt rechnet nicht neu */
  const fm = felt?.muscles, fs = felt?.sleep, so = (felt?.sore ?? []).join(",");
  return useMemo(() => recoveryOf(sessions, minute * 60_000, fm || fs || so ? { muscles: fm, sleep: fs, sore: so ? so.split(",") : [] } : undefined), [sessions, minute, fm, fs, so]);
}

/** Welle 14: Kurzfassung der Tagesform, z. B. „Schlaf schlecht · Muskelkater: Beine“ */
export function feltSummary(r?: Readiness): string {
  if (!r) return "";
  const parts: string[] = [];
  if (r.sleep === 1) parts.push(t("Schlaf schlecht"));
  const sore = REC_AREA_IDS.filter((a) => r.sore?.includes(a));
  if (r.muscles < 5 && sore.length) parts.push(t("Muskelkater: {a}", { a: sore.map(areaLabel).join(", ") }));
  return parts.join(" · ");
}
/** Welle 14: Tagesform → Eingabe für die Erholungs-Ampel */
export const feltOf = (r?: Readiness): Felt | undefined => (r ? { muscles: r.muscles, sleep: r.sleep, sore: r.sore ?? [] } : undefined);
