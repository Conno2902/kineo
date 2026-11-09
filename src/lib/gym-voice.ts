// Sprechtexte des Coaches im Studio: kurze, abwechslungsreiche Sätze, damit man ohne Blick aufs Handy weiß,
// was gerade passiert und was als Nächstes kommt. Bewusst gesprochene Sprache statt Bildschirmtext.
import { t, getLang } from "@/i18n";
import { gById, MUSCLE_LABEL, type GymEx, type Pattern } from "@/data/gym";
import type { WItem } from "@/lib/gym-gen";

const last: Record<string, number> = {};
/** Zufällige Variante, aber nie zweimal hintereinander dieselbe. */
function pick(key: string, opts: string[]) {
  if (opts.length <= 1) return opts[0] ?? "";
  let k = Math.floor(Math.random() * opts.length);
  if (k === last[key]) k = (k + 1) % opts.length;
  last[key] = k;
  return opts[k];
}
/** Sprechbare Zahl: „62,5“ statt „62.5“. */
export const kgSay = (kg: number | null | undefined) => (kg == null ? "" : getLang() === "en" ? String(kg) : String(kg).replace(".", ","));
const nm = (ex?: GymEx) => (ex ? (getLang() === "en" ? ex.en : ex.de) : "");
const cue = (ex?: GymEx) => (ex ? (getLang() === "en" ? ex.cueEn : ex.cueDe) : "");
const muscles = (ex: GymEx) => {
  const ms = ex.muscles.filter((m) => m !== "ausdauer").slice(0, 2).map((m) => MUSCLE_LABEL[m][getLang() === "en" ? 1 : 0]);
  return ms.length === 2 ? `${ms[0]} ${t("und")} ${ms[1]}` : ms[0] ?? "";
};

const BREATH: Record<Pattern, string> = {
  druck_h: "Beim Drücken ausatmen, beim Ablassen einatmen.",
  druck_v: "Rumpf fest. Beim Drücken ausatmen.",
  arm_tri: "Oberarme ruhig. Beim Strecken ausatmen.",
  zug_v: "Schulterblätter runter. Beim Ziehen ausatmen.",
  zug_h: "Ellbogen nach hinten. Beim Ziehen ausatmen.",
  arm_bi: "Ohne Schwung. Langsam zurück.",
  knie: "Rumpf fest, aus dem ganzen Fuß drücken.",
  ausfall: "Oberkörper aufrecht, vorderes Knie stabil.",
  huefte: "Rücken lang, Hüfte kraftvoll nach vorn.",
  schulter: "Schultern tief, kein Schwung.",
  wade: "Oben kurz halten, unten ganz dehnen.",
  core: "Ruhig weiteratmen, Spannung halten.",
  tragen: "Aufrecht bleiben, Schultern tief.",
  kondition: "Rhythmus halten. Technik vor Tempo.",
  mobil: "Mit jedem Ausatmen etwas weiter.",
};

/** Ansage einer Übung – ausführlich (beim Wechsel in der Pause) oder knapp. */
export function describeItem(it: WItem, opts: { note?: string; withCue?: boolean } = {}) {
  if (it.kind === "sets") {
    const ex = gById(it.exId);
    const w = it.sets.filter((s) => !s.warm).length;
    const warm = it.sets.some((s) => s.warm && !s.done);
    const sek = ex?.unit === "sek";
    let s = `${nm(ex)}. ` + (sek ? t("{s} Sätze, {lo} bis {hi} Sekunden.", { s: w, lo: it.lo, hi: it.hi }) : t("{s} Sätze, {lo} bis {hi} Wiederholungen.", { s: w, lo: it.lo, hi: it.hi }));
    if (it.suggestKg) s += " " + t("Start mit {kg} Kilo.", { kg: kgSay(it.suggestKg) });
    if (warm) s += " " + t("Zuerst ein lockerer Aufwärmsatz.");
    if (opts.note) s += " " + t("Deine Notiz: {n}.", { n: opts.note.replace(/[.!]+$/, "") });
    if (opts.withCue && ex) s += " " + cue(ex);
    return s;
  }
  if (it.kind === "timed") {
    const uniq = [...new Set(it.exIds)];
    const n = Math.max(1, it.exIds.length);
    const first = nm(gById(it.exIds[0]));
    if (uniq.length > 1 && it.rounds > 1) {
      const laps = Math.ceil(it.rounds / n);
      let s = `${it.title}: ` + t("{n} Übungen, je {w} Sekunden, {p} Sekunden Wechsel.", { n: uniq.length, w: it.workSec, p: it.restSec });
      if (laps > 1) s += " " + t("{l} Runden.", { l: laps });
      if (opts.withCue) s += " " + t("Der Reihe nach: {n}.", { n: uniq.slice(0, 6).map((x) => nm(gById(x))).join(", ") });
      else if (first) s += " " + t("Zuerst: {n}.", { n: first });
      return s;
    }
    if (uniq.length > 1) return `${it.title}. ` + t("{m} Minuten am Stück.", { m: Math.round(it.workSec / 60) }) + " " + t("Der Reihe nach: {n}.", { n: uniq.slice(0, 6).map((x) => nm(gById(x))).join(", ") });
    let s = `${it.title}. ` + (it.rounds > 1 ? t("{r} Runden, {w} Sekunden Belastung, {p} Sekunden Pause.", { r: it.rounds, w: it.workSec, p: it.restSec }) : t("{m} Minuten am Stück.", { m: Math.round(it.workSec / 60) }));
    if (first && opts.withCue) s += " " + first + ".";
    return s;
  }
  const ex = gById(it.exId);
  return t("{m} Meter laufen, dann {a} {u} {e}.", { m: it.runM, a: it.amount, u: it.unit, e: nm(ex) });
}

export function introText(it: WItem, idx: number, total: number, o: { first: boolean; title: string; minutes: number; note?: string; known: boolean; talk: "knapp" | "normal" | "viel"; pre: boolean; blocks?: boolean }) {
  const parts: string[] = [];
  if (o.first) parts.push(t("Los geht's. Heute: {w}, etwa {m} Minuten.", { w: o.title, m: o.minutes }));
  if (o.pre) {
    // schon in der Pause angekündigt – jetzt nur noch kurz
    parts.push(it.kind === "timed" ? t("Tippe auf Start, wenn du bereit bist.") : pick("go", [t("Los geht's."), t("Auf geht's."), t("Dann mal los.")]));
    return parts.join(" ");
  }
  if (!o.first && idx === total - 1 && total >= 3) parts.push(pick("lastEx", [t("Letzte Übung. Nochmal alles geben."), t("Endspurt – die letzte Übung.")]));
  else if (!o.first && total >= 5 && idx === Math.floor(total / 2)) parts.push(pick("half", [t("Halbzeit im Training – läuft richtig gut."), t("Die Hälfte ist geschafft.")]));
  parts.push((o.blocks ? t("Block {a} von {b}:", { a: idx + 1, b: total }) : t("Übung {a} von {b}:", { a: idx + 1, b: total })) + " " + describeItem(it, { note: o.note, withCue: o.talk !== "knapp" && !o.known }));
  if (it.kind === "timed") parts.push(t("Tippe auf Start, wenn du bereit bist."));
  return parts.join(" ");
}

/** Mitten im Satz: Technik und Atmung. */
export function midSetCue(ex: GymEx | undefined) {
  if (!ex) return "";
  return pick("mid", [t(BREATH[ex.pattern]), cue(ex), t(BREATH[ex.pattern])]);
}
/** Gegen Ende des Satzes – da, wo es wehtut. */
export function pushCue(lastSet: boolean) {
  if (lastSet) return pick("pushLast", [t("Letzter Satz – hol dir die letzten sauberen Wiederholungen."), t("Letzter Satz. Alles rein, was sauber geht!"), t("Das ist der letzte. Jetzt nochmal alles!")]);
  return pick("push", [t("Jetzt wird's schwer – genau diese Wiederholungen bringen dich weiter."), t("Noch zwei, drei saubere. Du schaffst das!"), t("Bleib dran. Technik sauber, Kopf ruhig."), t("Das ist der Teil, der zählt. Weiter!"), t("Nicht nachlassen – sauber zu Ende bringen.")]);
}
export function holdCue(left: number) {
  return left <= 10 ? pick("hold10", [t("Noch zehn Sekunden halten!"), t("Zehn Sekunden noch – durchhalten!")]) : t("Halbzeit. Ruhig weiteratmen.");
}

export function praise() {
  return pick("praise", [t("Sauber."), t("Gut gemacht."), t("Stark."), t("Starker Satz."), t("Richtig gut.")]);
}
export function restStart(sec: number, wechsel: boolean) {
  if (wechsel) return pick("ex-done", [t("Übung geschafft!"), t("Übung erledigt. Stark!")]) + " " + t("{s} Sekunden bis zur nächsten.", { s: sec });
  return `${praise()} ${t("{s} Sekunden Pause.", { s: sec })}`;
}

/** Was der Coach in der Satzpause erzählt, wenn es bei derselben Übung weitergeht. */
export function restTip(o: { ex?: GymEx; done: number; total: number; lastKg?: number | null; lastReps?: number | null; askRir: boolean; talk: "knapp" | "normal" | "viel" }) {
  const opts: string[] = [];
  if (o.askRir) return t("Trag kurz ein, wie viele noch gegangen wären – dann passt der Coach das nächste Gewicht an.");
  if (o.ex) opts.push(t("Bei {e} arbeiten vor allem {m}.", { e: nm(o.ex), m: muscles(o.ex) }));
  opts.push(t("Tief durch die Nase einatmen, lang ausatmen – so kommt der Puls schneller runter."));
  if (o.total > 2) opts.push(t("{d} von {n} Sätzen geschafft.", { d: o.done, n: o.total }));
  if (o.lastKg && o.lastReps) opts.push(t("Letztes Mal: {kg} Kilo mal {r}. Vielleicht geht heute eine mehr.", { kg: kgSay(o.lastKg), r: o.lastReps }));
  if (o.talk === "viel") {
    opts.push(t("Guter Moment für einen Schluck Wasser."));
    if (o.ex) opts.push(cue(o.ex));
    opts.push(t("Locker die Arme ausschütteln, Schultern kreisen."));
  }
  return pick("tip", opts);
}
export function tenSeconds(o: { wechsel: boolean; name?: string; kg?: number | null }) {
  if (o.wechsel && o.name) return t("Noch zehn Sekunden. Mach dich bereit für {n}.", { n: o.name });
  if (o.kg) return t("Noch zehn Sekunden. Gleich {kg} Kilo.", { kg: kgSay(o.kg) });
  return t("Noch zehn Sekunden.");
}
export function intervalLast10() {
  return pick("int10", [t("Noch zehn Sekunden!"), t("Letzte zehn – alles raus!"), t("Zehn Sekunden, durchziehen!")]);
}
export function intervalMid() {
  return pick("intMid", [t("Halbzeit. Atmung kontrollieren."), t("Gut so, Rhythmus halten."), t("Weiter so – gleichmäßig bleiben.")]);
}
