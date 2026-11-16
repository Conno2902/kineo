// „Warum dieses Workout?“ – Begründung aus drei Quellen:
// 1) Aufbau des Workouts (vom Generator), 2) Studienlage (mit Quellen), 3) dein Trainingskontext (letzte Tage, Erholung, Wochenvolumen).
import { gById, MUSCLE_LABEL, type Muscle } from "@/data/gym";
import { recentMuscles, weeklySets, type GymSession, type Workout } from "@/lib/gym-gen";
import { getLang, t } from "@/i18n";

export interface Evidence { text: string; src: string }
export interface WhyResult { context: string[]; evidence: Evidence[]; benefits: string[]; muscles: { m: Muscle; label: string; today: number; week: number }[] }

const mu = (m: Muscle) => MUSCLE_LABEL[m][getLang() === "en" ? 1 : 0];
const list = (a: string[]) => (a.length <= 1 ? a.join("") : `${a.slice(0, -1).join(", ")} ${t("und")} ${a[a.length - 1]}`);
const GOAL_NAME: Record<string, string> = { kraft: "Kraft", aufbau: "Muskelaufbau", fitness: "Fitness", hiit: "HIIT", hyrox: "Hyrox", core: "Sixpack & Core", mobil: "Mobility" };
const CARDIO_GOALS = new Set(["hiit", "hyrox"]);

/** Arbeitssätze je Muskel in diesem Workout (Hauptmuskel 1, Nebenmuskel 0,5 – wie im Wochenzähler). */
function todaySets(w: Workout): Record<string, number> {
  const out: Record<string, number> = {};
  for (const it of w.items) {
    if (it.kind === "sets") {
      const ex = gById(it.exId); const n = it.sets.filter((s) => !s.warm).length;
      ex?.muscles.forEach((m, k) => { out[m] = (out[m] ?? 0) + (k === 0 ? n : n * 0.5); });
    } else if (it.kind === "timed" && it.phase === "main" && !it.mob) {
      const per = it.rounds / Math.max(1, it.exIds.length);
      [...new Set(it.exIds)].forEach((id) => gById(id)?.muscles.slice(0, 2).forEach((m, k) => { out[m] = (out[m] ?? 0) + (k === 0 ? per : per * 0.5); }));
    }
  }
  return out;
}

export function explainWorkout(w: Workout, sessions: GymSession[]): WhyResult {
  const now = Date.now();
  const context: string[] = [];
  const evidence: Evidence[] = [];
  const benefits: string[] = [];
  const today = todaySets(w);
  const week = weeklySets(sessions);
  const todayM = (Object.keys(today) as Muscle[]).filter((m) => m !== "ausdauer" && today[m] >= 1).sort((a, b) => today[b] - today[a]);

  /* ── Kontext: letzte Tage ── */
  const last7 = sessions.filter((s) => now - new Date(s.at).getTime() < 7 * 864e5);
  const last = sessions[sessions.length - 1];
  if (last) {
    const h = (now - new Date(last.at).getTime()) / 3600_000;
    const when = h < 20 ? t("heute") : h < 44 ? t("gestern") : t("vor {d} Tagen", { d: Math.round(h / 24) });
    context.push(t("Letztes Workout {w}: {title} ({m} Min). In den letzten 7 Tagen: {n} Workouts.", { w: when, title: last.title, m: last.minutes, n: last7.length }));
    const rec = recentMuscles(sessions, 48);
    const overlap = todayM.filter((m) => rec.has(m));
    const resting = [...rec].filter((m) => m !== "ausdauer" && !todayM.includes(m));
    if (overlap.length) context.push(t("Achtung: {m} wurde in den letzten 48 h schon belastet. Muskeln brauchen nach harten Sätzen etwa 48–72 h – heute lieber 1–2 Wdh. mehr in Reserve lassen oder diese Übungen tauschen.", { m: list(overlap.map(mu)) }));
    else if (resting.length) context.push(t(resting.length > 1 ? "{m} erholen sich noch von den letzten 48 h – heute sind sie bewusst kaum dabei. So trainierst du frische Muskeln mit voller Qualität." : "{m} erholt sich noch von den letzten 48 h – heute ist dafür bewusst kaum etwas dabei. So trainierst du frische Muskeln mit voller Qualität.", { m: list(resting.map(mu)) }));
    else if (todayM.length) context.push(t("Alle heutigen Zielmuskeln sind seit mindestens 48 h erholt – gute Voraussetzung für schwere, saubere Sätze."));
    const lastCardio = CARDIO_GOALS.has(last.goal), nowCardio = CARDIO_GOALS.has(w.goal);
    if (lastCardio !== nowCardio && h < 72) context.push(lastCardio
      ? t("Nach {g} zuletzt jetzt Kraft – die Mischung aus Ausdauer und Kraft (Concurrent Training) bringt beides voran, solange zwischen den Workouts einige Stunden liegen.", { g: t(GOAL_NAME[last.goal] ?? last.goal) })
      : t("Nach Krafttraining zuletzt jetzt Ausdauer – das ergänzt sich gut und belastet die Muskulatur anders."));
    if (last7.length >= 5 && w.intensity !== "locker") context.push(t("Schon {n} Workouts diese Woche – achte auf Schlaf und Tagesform; „Locker“ ist heute eine gute Option.", { n: last7.length }));
  } else context.push(t("Dein erstes Training in Kineo – die Gewichte sind vorsichtig angesetzt. Nach diesem Workout passt der Coach sie an deine echten Werte an."));

  /* ── Wochenvolumen je Muskel ── */
  const muscles = todayM.slice(0, 5).map((m) => ({ m, label: mu(m), today: Math.round(today[m]), week: Math.round(week[m] ?? 0) }));
  if (muscles.length && (w.goal === "aufbau" || w.goal === "kraft" || w.goal === "fitness")) {
    const low = muscles.filter((x) => x.week + x.today < 10).map((x) => x.label);
    const ok = muscles.filter((x) => x.week + x.today >= 10 && x.week + x.today <= 20).map((x) => x.label);
    if (ok.length) context.push(t(ok.length > 1 ? "Mit heute kommen {m} auf 10–20 harte Sätze pro Woche – der Bereich, in dem Muskelaufbau am verlässlichsten wirkt." : "Mit heute kommt {m} auf 10–20 harte Sätze pro Woche – der Bereich, in dem Muskelaufbau am verlässlichsten wirkt.", { m: list(ok) }));
    if (low.length && sessions.length) context.push(t(low.length > 1 ? "{m} bleiben diese Woche auch mit heute unter 10 Sätzen – eine weitere Workout mit diesem Schwerpunkt lohnt sich." : "{m} bleibt diese Woche auch mit heute unter 10 Sätzen – eine weitere Workout mit diesem Schwerpunkt lohnt sich.", { m: list(low) }));
  }

  /* ── Studienlage je Ziel ── */
  const hasWarm = w.items.some((x) => x.kind === "timed" && x.phase === "warm");
  const hasMob = w.items.some((x) => x.kind === "timed" && x.mob && x.phase === "warm");
  const hasStretchCool = w.items.some((x) => x.kind === "timed" && x.mob && x.phase === "cool");
  if (hasWarm) evidence.push({ text: t("Aufwärmen verbessert die Leistung in rund 80 % der untersuchten Messgrößen – vor allem, wenn Puls und Muskeltemperatur steigen und die Bewegung danach spezifisch vorbereitet wird."), src: "Fradkin et al. 2010, J Strength Cond Res 24:140–148" });
  if (hasMob) evidence.push({ text: t("Dynamisches Mobilisieren vor dem Training erhält die Kraft; langes statisches Dehnen (> 60 s je Muskel) direkt davor kann sie kurzfristig senken – deshalb dynamisch vorher, statisch danach."), src: "Behm et al. 2016, Appl Physiol Nutr Metab 41:1–11" });
  if (w.goal === "kraft" || w.goal === "aufbau" || w.goal === "fitness") {
    if (w.goal === "kraft") evidence.push({ text: t("Für Maximalkraft sind schwere Lasten (etwa 1–6 Wdh.) leichteren überlegen; für Muskelwachstum sind schwere und leichtere Lasten gleichwertig, wenn nah genug am Muskelversagen trainiert wird."), src: "Schoenfeld et al. 2017, J Strength Cond Res 31:3508–3523" });
    else evidence.push({ text: t("Muskelaufbau gelingt über einen weiten Wiederholungsbereich – entscheidend sind genug harte Sätze nah am Muskelversagen. 8–15 Wdh. sind dabei zeiteffizient und gelenkschonend."), src: "Schoenfeld et al. 2017, J Strength Cond Res 31:3508–3523" });
    evidence.push({ text: t("Mehr wöchentliche Sätze pro Muskel bringen mehr Muskelzuwachs; etwa 10 oder mehr harte Sätze pro Woche zeigen die deutlichsten Effekte."), src: "Schoenfeld, Ogborn & Krieger 2017, J Sports Sci 35:1073–1082" });
    evidence.push({ text: t("Jeden Muskel mindestens 2× pro Woche zu trainieren ist für Muskelaufbau günstiger als 1× – deshalb verteilt Kineo die Muskelgruppen über die Woche."), src: "Schoenfeld, Ogborn & Krieger 2016, Sports Med 46:1689–1697" });
    evidence.push({ text: t("Mehrgelenkige Grundübungen zuerst: Was am Anfang steht, gelingt mit mehr Wiederholungen und Gewicht – deshalb kommen Kniebeuge, Drücken und Ziehen vor Isolationsübungen."), src: "Simão et al. 2012, Sports Med 42:251–265" });
    evidence.push({ text: t("Die Steuerung über „Wiederholungen in Reserve“ (RIR) hält die Anstrengung gezielt hoch, ohne jeden Satz bis zum Versagen zu gehen – das spart Erholung bei gleichem Wachstumsreiz."), src: "Helms et al. 2016, Strength Cond J 38:42–49; Refalo et al. 2023, Sports Med 53:649–665" });
    if (w.goal === "kraft") evidence.push({ text: t("Längere Pausen (2–3 Min) bei schweren Grundübungen bringen mehr Kraftzuwachs als kurze."), src: "Grgic et al. 2018, Sports Med 48:137–151" });
    if (w.variant === "supersatz") evidence.push({ text: t("Supersätze aus Gegenspielern (z. B. Drücken + Ziehen) sparen deutlich Zeit, ohne das Trainingsvolumen zu senken."), src: "Weakley et al. 2017, Eur J Appl Physiol 117:1877–1889" });
    if (w.variant === "triset") evidence.push({ text: t("Tri-Sätze schaffen mehr Trainingsvolumen pro Minute; sie fühlen sich intensiver an und treiben das Laktat hoch. Danach etwas mehr Erholung einplanen – die Sprungkraft war nach 24 h noch nicht ganz zurück."), src: "Weakley et al. 2017, Eur J Appl Physiol 117:1877–1889" });
  }
  if (w.goal === "hiit") {
    if (w.variant === "tabata") evidence.push({ text: t("Das Tabata-Protokoll (8 × 20 s sehr intensiv, 10 s Pause) verbesserte in 6 Wochen die VO₂max und zusätzlich die anaerobe Kapazität – moderates Dauertraining nur die VO₂max."), src: "Tabata et al. 1996, Med Sci Sports Exerc 28:1327–1330" });
    if (w.variant === "koerper") {
      evidence.push({ text: t("Schon 4 Minuten Ganzkörper-Intervalle mit Körpergewicht (z. B. Burpees, Climbers, Squat Thrusts) 4× pro Woche verbesserten die Ausdauer ähnlich wie 30 Minuten Laufen – und zusätzlich die Kraftausdauer."), src: "McRae et al. 2012, Appl Physiol Nutr Metab 37:1124–1131" });
      evidence.push({ text: t("Zirkeltraining mit dem eigenen Körpergewicht verbindet Kraft- und Ausdauerreiz und braucht weder Geräte noch viel Zeit."), src: "Klika & Jordan 2013, ACSM Health Fit J 17(3):8–13" });
    }
    if (w.variant === "trx") evidence.push({ text: t("Ein Unterarmstütz im Schlingentrainer aktiviert die Bauch- und Rumpfmuskulatur stärker als auf festem Boden – eine fortgeschrittene Variante. Bei Beschwerden im unteren Rücken vorsichtig steigern."), src: "Snarr & Esco 2014, J Strength Cond Res 28:3298–3305" });
    if (w.variant === "kettlebell") evidence.push({ text: t("Kettlebell-Training stärkte in einer randomisierten Studie mit Berufstätigen die Rückenmuskulatur und verringerte Nacken-, Schulter- und Rückenbeschwerden."), src: "Jay et al. 2011, Scand J Work Environ Health 37:196–203" });
    evidence.push({ text: t("Intervalltraining steigert die maximale Sauerstoffaufnahme (VO₂max) mindestens so stark wie lockeres Dauertraining – in deutlich weniger Zeit."), src: "Milanović, Sporiš & Weston 2015, Sports Med 45:1469–1481" });
    evidence.push({ text: t("HIIT reduziert Körperfett ähnlich wie moderates Ausdauertraining, bei rund 40 % weniger Zeitaufwand."), src: "Wewege et al. 2017, Obes Rev 18:635–646" });
  }
  if (w.goal === "hyrox") {
    evidence.push({ text: t("Hyrox verbindet Laufen mit Kraftausdauer-Stationen. Dazu gibt es noch wenige Studien – die Planung folgt dem Spezifitätsprinzip: trainiert wird, was im Wettkampf gefordert ist, inklusive Laufen mit vorermüdeten Beinen."), src: t("Trainingsprinzip Spezifität; Hyrox-Regelwerk 25/26") });
    evidence.push({ text: t("Kraft- und Ausdauertraining lassen sich gut kombinieren; Einbußen beim Kraftzuwachs entstehen vor allem durch sehr viel Lauf-Umfang direkt vor Krafteinheiten."), src: "Wilson et al. 2012, J Strength Cond Res 26:2293–2307" });
  }
  if (w.goal === "core") {
    evidence.push({ text: t("Bauchmuskeln reagieren wie jeder Muskel auf Last und Nähe zum Muskelversagen – deshalb Zusatzgewicht und schwerere Varianten statt endloser Wiederholungen."), src: "Schoenfeld et al. 2017, J Strength Cond Res 31:3508–3523" });
    evidence.push({ text: t("Bauchtraining allein verringert das Bauchfett nicht gezielt (kein „Spot Reduction“). Sichtbar wird das Sixpack über weniger Körperfett insgesamt."), src: "Vispute et al. 2011, J Strength Cond Res 25:2559–2564" });
  }
  if (w.variant === "faszien") evidence.push({ text: t("Faszienrollen vergrößert die Beweglichkeit kurzfristig ähnlich stark wie Dehnen, ohne die Kraft zu senken. Rollen und anschließend dehnen bringt nicht mehr Beweglichkeit, erhält aber die Leistungsfähigkeit besser als Dehnen allein."), src: "Wilke et al. 2020, Sports Med 50:387–402 · Konrad et al. 2021, J Sports Sci Med 20:535–545" });
  if (w.variant === "stretch") evidence.push({ text: t("Für mehr Beweglichkeit zählt die Dehnzeit pro Woche – mindestens 5 Minuten je Muskelgruppe, an möglichst vielen Tagen (ideal 5). Statisches Dehnen wirkte am stärksten; die Dauer der einzelnen Einheit spielte kaum eine Rolle."), src: "Thomas et al. 2018, Int J Sports Med 39:243–254" });
  if (w.items.some((x) => (x.kind === "sets" ? [x.exId] : x.kind === "timed" ? x.exIds : []).some((id) => gById(id)?.equip.includes("band"))))
    evidence.push({ text: t("Training mit elastischen Bändern bringt ähnliche Kraftzuwächse wie Hanteln und Maschinen – ideal für unterwegs, zum Aufwärmen und für gelenkschonende Varianten."), src: "Lopes et al. 2019, SAGE Open Med 7:2050312119831116" });
  if (w.goal === "mobil" || hasStretchCool) evidence.push({ text: t("Beweglichkeit wächst durch regelmäßiges Dehnen (2–3× pro Woche) – und genauso durch Krafttraining über den vollen Bewegungsumfang."), src: "Afonso et al. 2021, Healthcare 9:427" });

  /* ── Was bringt es dir? ── */
  const top = muscles.slice(0, 3).map((x) => x.label);
  if (w.goal === "kraft") benefits.push(t("Mehr Maximalkraft in den Grundbewegungen – spürbar beim Heben, Tragen und in jeder anderen Sportart."));
  if (w.goal === "aufbau") benefits.push(t("Muskelaufbau{m} – messbar nach etwa 6–8 Wochen regelmäßigen Trainings.", { m: top.length ? ` ${t("vor allem für {m}", { m: list(top) })}` : "" }));
  if (w.goal === "fitness") benefits.push(t("Kraftausdauer und Alltagsfitness – mehr Kraft bei gleichzeitig erhöhtem Puls."));
  if (w.goal === "hiit") benefits.push(t("Bessere Ausdauer (VO₂max) und ein stärkeres Herz-Kreislauf-System – die Ausdauerleistung gilt als einer der stärksten Marker für Gesundheit und Lebenserwartung."));
  if (w.goal === "hyrox") benefits.push(t("Wettkampfnähe: Laufen mit schweren Beinen, Griffkraft und Kraftausdauer an den Stationen."));
  if (w.goal === "core") benefits.push(t("Stärkerer Rumpf: stabiler Rücken bei schweren Übungen und sichtbarere Bauchmuskeln bei niedrigem Körperfett."));
  if (w.goal === "mobil") benefits.push(t("Mehr Bewegungsfreiheit in Hüfte, Wirbelsäule und Schultern – und spürbar lockerere Muskeln nach Training oder langem Sitzen."));
  if (w.goal !== "mobil") benefits.push(t("Regelmäßiges Krafttraining ist – unabhängig vom Ausdauertraining – mit einem geringeren Risiko für Herz-Kreislauf-Erkrankungen verbunden und stärkt Knochen und Sehnen."));
  if (hasMob || hasStretchCool) benefits.push(t("Mobilisieren und Dehnen rundet das Workout ab – du bleibst beweglich, obwohl du stärker wirst."));
  return { context, evidence, benefits, muscles };
}
