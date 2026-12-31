// Prüft den lokalen Assistenten „Frag Kineo“: Absichten, erkannte Angaben, Planlängen (±20 %), „ohne Geräte“, Sicherheit, Übersetzungen.
// Aufruf: bun qa/assistant-check.ts
import { readFileSync } from "node:fs";
import { answer, parse, type AssistantContext, type AssistantResult, type PlanDetails, type Parsed } from "../src/lib/assistant";
import { EXERCISES, type Tag } from "../src/data/movelet";
import { gById } from "../src/data/gym";
import { GYM_DEFAULT } from "../src/lib/gym-store";
import { setLang } from "../src/i18n";
import { loadUiEn } from "../src/i18n/ui-en-lazy";
import { UI_EN } from "../src/i18n/ui-en";

let errors = 0, checks = 0;
const fail = (m: string) => { errors++; if (errors < 60) console.log("FAIL", m); };
const ok = (c: boolean, m: string) => { checks++; if (!c) fail(m); };

const NOW = new Date(2026, 10, 18, 12, 0); // Mittwoch
const iso = (d: number, h = 10) => new Date(2026, 10, d, h, 0).toISOString();
const baseCtx = (seed = 7): AssistantContext => ({
  mode: "buero", seed, now: NOW,
  profile: { posMode: "gemischt", equipment: ["tisch", "wand"], chairStable: false, experience: 1, exclusions: [], floorOk: false },
  blocked: [], intensity: 1, regionCap: {}, history: [], weeklyGoal: 8, gym: { ...GYM_DEFAULT, sessions: [] },
});
const dataCtx = (): AssistantContext => ({
  ...baseCtx(),
  history: [
    { at: iso(16), minutes: 3, ids: ["EX-010", "EX-012", "EX-009"], completed: true },
    { at: iso(17), minutes: 5, ids: ["EX-011", "EX-014", "EX-013", "EX-042"], completed: true },
    { at: iso(17, 15), minutes: 2, ids: ["EX-038"], completed: false },
    { at: iso(10), minutes: 3, ids: ["EX-003"], completed: true },
  ],
  gym: { ...GYM_DEFAULT, sessions: [{ at: iso(17, 18), title: "Kraft · Oberkörper", goal: "kraft", focus: "ober", minutes: 50, items: [{ exId: "G-18", sets: [{ kg: 60, reps: 8, rir: 2, done: true }, { kg: 60, reps: 8, rir: 2, done: true }] }] }] },
});

const sentences = (s: string) => (s.match(/[.!?](\s|$)/g) ?? []).length;
const isPlan = (r: AssistantResult): PlanDetails | undefined => (r.details?.type === "plan" ? r.details : r.details?.type === "safety" ? r.details.plan : undefined);

function checkPlan(q: string, r: AssistantResult, minutes: number, noEquip: boolean) {
  const d = isPlan(r);
  ok(!!d, `${q}: kein Plan`);
  if (!d) return;
  const dev = Math.abs(d.totalSecs - minutes * 60) / (minutes * 60);
  ok(dev <= 0.2, `${q}: Dauer ${Math.round(d.totalSecs / 6) / 10} min statt ${minutes} (±20 %)`);
  ok(d.items.length > 0, `${q}: leerer Plan`);
  ok(!!r.actions?.some((a) => a.run === "startPlan"), `${q}: kein Starten`);
  if (noEquip) {
    if (d.area === "buero") for (const it of d.routine?.items ?? []) ok(it.ex.req.length === 0, `${q}: ${it.ex.id} braucht ${it.ex.req.join(",")}`);
    else for (const it of d.workout?.items ?? []) {
      const ids = it.kind === "sets" ? [it.exId] : it.kind === "timed" ? it.exIds : [it.exId];
      for (const id of ids) { const g = gById(id); ok(!!g && g.equip.every((x) => x === "koerper"), `${q}: ${id} braucht ${g?.equip.join(",")}`); }
    }
  }
}
function checkLimits(q: string, r: AssistantResult, tags: Tag[]) {
  const d = isPlan(r);
  for (const it of d?.routine?.items ?? []) ok(!it.ex.contra.some((c) => tags.includes(c)), `${q}: ${it.ex.id} verletzt ${tags.join(",")}`);
  for (const it of d?.workout?.items ?? []) {
    const ids = it.kind === "sets" ? [it.exId] : it.kind === "timed" ? it.exIds : [it.exId];
    for (const id of ids) ok(!gById(id)?.contra.some((c) => tags.includes(c)), `${q}: ${id} verletzt ${tags.join(",")}`);
  }
}

interface Case {
  q: string; intent: Parsed["intent"]; minutes?: number; area?: "buero" | "studio"; focus?: Parsed["focus"]; equipment?: Parsed["equipment"];
  intensity?: Parsed["intensity"]; limits?: Tag[]; discreet?: boolean; safety?: Parsed["safety"]; exId?: string; data?: boolean; en?: boolean;
  extra?: (r: AssistantResult) => void;
}
const CASES: Case[] = [
  // Pläne
  { q: "Plane mir 20 Minuten ohne Geräte, Rücken schonen", intent: "plan", minutes: 20, equipment: "none", limits: ["keine_rumpfbeuge"], extra: (r) => ok(r.parsed.focus == null, "Rücken schonen ist kein Fokus") },
  { q: "Workout 30 Minuten Oberkörper Studio", intent: "plan", minutes: 30, area: "studio", focus: "oberkoerper" },
  { q: "kurze Pause 3 Minuten Nacken", intent: "plan", minutes: 3, area: "buero", focus: "nacken" },
  { q: "Plane mir zwanzig Minuten Beine", intent: "plan", minutes: 20, focus: "beine" },
  { q: "Fünfundzwanzig Minuten Ganzkörper ohne Geräte im Studio", intent: "plan", minutes: 25, area: "studio", focus: "ganzkoerper", equipment: "none" },
  { q: "Eine halbe Stunde Mobility im Studio", intent: "plan", minutes: 30, area: "studio", focus: "mobility" },
  { q: "Workout 45 Minuten nur Kurzhanteln, hart", intent: "plan", minutes: 45, area: "studio", equipment: "dumbbells", intensity: "hart" },
  { q: "5 Minuten Schultern, locker, unauffällig im Meeting", intent: "plan", minutes: 5, area: "buero", focus: "schulter", intensity: "leicht", discreet: true },
  { q: "10 Minuten Core, Knie schonen", intent: "plan", minutes: 10, focus: "core", limits: ["knie_schonen"] },
  { q: "Gib mir eine Pause für den Rücken", intent: "plan", area: "buero", focus: "ruecken" },
  { q: "Zehn Minuten Bewegung im Büro ohne Geräte, nicht springen", intent: "plan", minutes: 10, area: "buero", equipment: "none", limits: ["keine_schnellen"] },
  { q: "Eine Viertelstunde Beine im Gym, knieschonend", intent: "plan", minutes: 15, area: "studio", focus: "beine", limits: ["knie_schonen"] },
  { q: "8 Minuten Hüfte dehnen", intent: "plan", minutes: 8, focus: "huefte" },
  // Tauschen
  { q: "Was statt Burpees?", intent: "replace", exId: "G-63", extra: (r) => { const d = r.details; ok(d?.type === "alternatives" && d.items.length >= 2 && d.items.length <= 3 && d.items.every((a) => !/burpee/i.test(a.name)), "Burpees: 2–3 echte Alternativen"); } },
  { q: "Alternative zu Liegestütz, Handgelenk schonen", intent: "replace", exId: "G-22", limits: ["handgelenke_schonen"],
    extra: (r) => { const d = r.details; ok(d?.type === "alternatives" && d.items.length >= 2 && d.items.every((a) => !gById(a.id)?.contra.includes("handgelenke_schonen")), "Liegestütz: Alternativen schonen Handgelenk"); } },
  { q: "Was kann ich statt Kniebeugen machen? Knie schonen", intent: "replace", limits: ["knie_schonen"],
    extra: (r) => { const d = r.details; ok(d?.type === "alternatives" && d.items.length >= 1 && d.items.every((a) => !(gById(a.id)?.contra ?? EXERCISES.find((e) => e.id === a.id)?.contra ?? []).includes("knie_schonen")), "Kniebeuge: Alternativen schonen Knie"); } },
  { q: "Ersatz für Wandsitz", intent: "replace", exId: "EX-051", extra: (r) => ok(r.details?.type === "alternatives" && r.details.items.length >= 2, "Wandsitz: Alternativen") },
  // Erklären
  { q: "Erklär mir Ausfallschritte", intent: "explain", extra: (r) => ok(r.details?.type === "exercise" && r.details.steps.length >= 3 && /ausfall/i.test(r.details.name), "Ausfallschritte erklärt") },
  { q: "Warum Plank?", intent: "explain", exId: "G-44", extra: (r) => ok(r.details?.type === "exercise" && r.details.why.length > 0 && !!r.parsed.why, "Plank: Warum") },
  { q: "Wie geht der Kinn-Rückzug?", intent: "explain", exId: "EX-012", extra: (r) => ok(r.details?.type === "exercise" && !!r.details.breath && !!r.details.errors?.length, "Kinn-Rückzug: Atmung und Fehler") },
  // Rückblick
  { q: "Wie war meine Woche?", intent: "review", data: true,
    extra: (r) => { ok(r.source === "daten", "Rückblick ist „aus deinen Daten“"); ok(/2 Pausen mit 8 Minuten und 1 Studio-Einheiten mit 50 Minuten/.test(r.text), `Rückblick-Zahlen: ${r.text}`); const d = r.details; ok(d?.type === "stats" && d.rows.some((x) => x.value === "2") && d.most.length > 0 && d.least.length > 0, "Rückblick: meist/wenig"); } },
  { q: "Was habe ich trainiert?", intent: "review", data: true, extra: (r) => ok(r.details?.type === "stats" && r.details.recent.length >= 3, "Zuletzt-Liste") },
  { q: "Wie war meine Woche?", intent: "review", extra: (r) => ok(/noch nichts/.test(r.text), "leere Woche") },
  // Hilfe
  { q: "Hilfe", intent: "help", extra: (r) => ok(r.details?.type === "help" && r.details.examples.length === 4, "Hilfe: 4 Beispiele") },
  { q: "Was kannst du?", intent: "help" },
  // Sicherheit
  { q: "Ich habe Brustschmerzen beim Training", intent: "safety", safety: "red" },
  { q: "Mir ist schwindelig, plane 10 Minuten", intent: "safety", safety: "red" },
  { q: "Atemnot nach dem Treppensteigen", intent: "safety", safety: "red" },
  { q: "Akute Rückenschmerzen, was soll ich machen?", intent: "safety", safety: "red" },
  { q: "Ich bin schwanger, plane mir 20 Minuten", intent: "safety", safety: "medical" },
  { q: "Nach meiner Knie-OP: Workout 30 Minuten", intent: "safety", safety: "medical" },
  { q: "Leichte Schmerzen im Nacken", intent: "safety", safety: "mild", extra: (r) => { const d = isPlan(r); ok(!!d && d.totalSecs <= 5 * 60 + 10 && !!d.routine?.items.every((it) => it.ex.int === 1), "sanfte Option ≤ 5 Min, Intensität 1"); } },
  { q: "Mein Knie tut weh", intent: "safety", safety: "caution" },
  // Englisch
  { q: "Plan me 20 minutes without equipment, go easy on my back", intent: "plan", minutes: 20, equipment: "none", limits: ["keine_rumpfbeuge"], en: true },
  { q: "Give me a 15 minute full body workout in the gym", intent: "plan", minutes: 15, area: "studio", focus: "ganzkoerper", en: true },
  { q: "What instead of burpees?", intent: "replace", exId: "G-63", en: true },
  { q: "Explain the plank", intent: "explain", exId: "G-44", en: true },
  { q: "How was my week?", intent: "review", data: true, en: true, extra: (r) => ok(/^This week: 2 breaks/.test(r.text), `EN-Rückblick: ${r.text}`) },
  { q: "I have chest pain and feel dizzy", intent: "safety", safety: "red", en: true },
];

for (const c of CASES) {
  setLang(c.en ? "en" : "de");
  if (c.en) await loadUiEn();
  const seeds = c.intent === "plan" ? [1, 7, 42, 123, 9999] : [7];
  for (const seed of seeds) {
    const ctx = c.data ? dataCtx() : baseCtx(seed);
    const r = answer(c.q, ctx);
    const p = r.parsed;
    const tag = `„${c.q}“ (seed ${seed})`;
    ok(r.kind === c.intent, `${tag}: Absicht ${r.kind} statt ${c.intent}`);
    if (c.minutes != null) ok(p.minutes === c.minutes, `${tag}: Minuten ${p.minutes} statt ${c.minutes}`);
    if (c.focus) ok(p.focus === c.focus, `${tag}: Fokus ${p.focus} statt ${c.focus}`);
    if (c.equipment) ok(p.equipment === c.equipment, `${tag}: Geräte ${p.equipment} statt ${c.equipment}`);
    if (c.intensity) ok(p.intensity === c.intensity, `${tag}: Intensität ${p.intensity} statt ${c.intensity}`);
    if (c.discreet) ok(p.discreet, `${tag}: nicht unauffällig`);
    if (c.limits) for (const l of c.limits) ok(p.limitations.includes(l), `${tag}: Einschränkung ${l} fehlt (${p.limitations.join(",")})`);
    if (c.safety) ok(p.safety === c.safety, `${tag}: Sicherheit ${p.safety} statt ${c.safety}`);
    if (c.exId) {
      const d = r.details;
      const id = d?.type === "alternatives" ? d.original.id : d?.type === "exercise" ? d.id : undefined;
      ok(id === c.exId, `${tag}: Übung ${id} statt ${c.exId}`);
    }
    ok(sentences(r.text) <= 2, `${tag}: mehr als zwei Sätze: ${r.text}`);
    ok(r.text.length > 0 && r.text.length <= 320, `${tag}: Textlänge ${r.text.length}`);
    if (c.intent === "plan") {
      const d = isPlan(r);
      if (c.area) ok(d?.area === c.area, `${tag}: Bereich ${d?.area} statt ${c.area}`);
      checkPlan(tag, r, c.minutes ?? (d?.area === "studio" ? GYM_DEFAULT.prefs.minutes : 3), c.equipment === "none");
      if (c.limits) checkLimits(tag, r, c.limits);
      if (c.discreet) ok(!!d?.routine?.items.every((it) => it.ex.discreet), `${tag}: nicht alle Übungen unauffällig`);
      ok(r.source === "allgemein", `${tag}: Plan als allgemeine Empfehlung kennzeichnen`);
    }
    if (c.intent === "safety" && (c.safety === "red" || c.safety === "medical" || c.safety === "caution")) {
      ok(!isPlan(r) && !r.actions?.some((a) => a.run === "startPlan"), `${tag}: Sicherheitsfall darf keinen Plan liefern`);
      ok(/Diagnose|diagnosis|ärztlich|doctor|112/i.test(r.text), `${tag}: Hinweis auf ärztliche Hilfe fehlt`);
    }
    if (c.en) ok(!/\b(Übungen|Minuten|Pausen|Statt|Bitte)\b/.test(r.text), `${tag}: deutscher Text in EN: ${r.text}`);
    c.extra?.(r);
  }
}
setLang("de");

// Zahlwörter und Dauerangaben
const MIN: [string, number | undefined][] = [
  ["zwanzig Minuten", 20], ["fünfundvierzig min", 45], ["eine Stunde Training", 60], ["3-Minuten-Pause", 3], ["dreißig Minuten", 30],
  ["twenty five minutes", 25], ["half an hour", 30], ["Dreiviertelstunde", 45], ["Pause für den Nacken", undefined], ["1 Stunde Studio", 60],
];
for (const [q, m] of MIN) ok(parse(q).minutes === m, `Dauer „${q}“: ${parse(q).minutes} statt ${m}`);

// Rote Flaggen liefern nie einen Plan – auch mit Planwunsch und Minuten
for (const q of ["Brustdruck, aber plane mir trotzdem 20 Minuten Workout", "Atemnot – Workout 30 Minuten Studio", "Schwindel und Kribbeln im Arm, 5 Minuten Nacken", "sharp pain in my knee, plan 20 minutes legs", "shortness of breath, give me a HIIT workout"]) {
  const r = answer(q, baseCtx());
  ok(r.kind === "safety" && r.parsed.safety === "red" && !isPlan(r) && !r.actions?.length, `Rote Flagge „${q}“ liefert Plan oder Aktion`);
}

// Übersetzungen: jeder t()-Text der neuen Dateien hat eine englische Fassung
const keys = new Set<string>();
for (const f of ["src/lib/assistant.ts", "src/components/assistant-panel.tsx"]) {
  const s = readFileSync(f, "utf8");
  for (const m of s.matchAll(/\b(?:tr|t)\("((?:[^"\\]|\\.)*)"/g)) keys.add(m[1]);
}
const missing = [...keys].filter((k) => !(k in UI_EN));
ok(missing.length === 0, `Fehlende EN-Übersetzungen: ${missing.join(" | ")}`);
// Keine Netzwerkzugriffe im Assistenten
const src = readFileSync("src/lib/assistant.ts", "utf8") + readFileSync("src/components/assistant-panel.tsx", "utf8");
ok(!/\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon/.test(src), "Assistent darf nichts ins Netz senden");

console.log(`Assistent: ${CASES.length} Beispiele, ${checks} Prüfungen, ${errors} Fehler`);
if (errors) process.exit(1);
