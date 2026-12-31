// Prüft: jeder UI-Schlüssel hat eine englische Übersetzung, jede Übung hat englische Inhalte.
import { readFileSync, writeFileSync } from "node:fs";
import { UI_EN } from "../src/i18n/ui-en";
import { EX_EN } from "../src/i18n/content-en";
import { EXERCISES, DETAILS } from "../src/data/movelet";
import { PROGRAMS, PROG_EV_LABEL } from "../src/data/programs";
import { CTX_LABEL, EV_PLAIN, MECH } from "../src/data/effects";
import { BITES, BITE_KIND_LABEL } from "../src/data/knowledge";
import { DIM_LABEL, DIM_SHORT, SCALE_BODY, SCALE_ENERGY } from "../src/data/checkin";
import { QUIZ } from "../src/data/quiz";
import { GCTX_LABEL, GYM_EFFECT_BASIS, MOB_REGION_NAME, gymEffect } from "../src/data/gym-effects";
import { GYM } from "../src/data/gym";
import { SUGGEST_BUERO, SUGGEST_STUDIO } from "../src/lib/assistant-suggest";
import { FB_CATEGORIES, FB_STATUS_LABEL } from "../src/lib/feedback";
import { W_AXIS_LABEL } from "../src/lib/week-review";
import { evaluateHosting } from "../src/lib/hosting-readiness";
const files = ["src/pages/home.tsx", "src/components/training/workout-builder.tsx", "src/components/training/abs-options.tsx", "src/lib/gym-games.ts", "src/components/mannequin/mannequin-3d.tsx", "src/components/app-shell.tsx", "src/components/calendar-planner.tsx", "src/components/effects.tsx", "src/components/command-palette.tsx", "src/components/routine-builder.tsx", "src/components/onboarding-tour.tsx", "src/components/week-story.tsx", "src/components/training/training-tab.tsx", "src/lib/gym-gen.ts", "src/components/training/exercise-visual.tsx", "src/components/training/gym-extras.tsx", "src/components/day-rings.tsx", "src/components/spotlight-tour.tsx", "src/components/training/plan-panels.tsx", "src/lib/gym-plan.ts", "src/components/training/gym-scheduler.tsx", "src/components/training/training-status.tsx", "src/components/week-story.tsx", "src/components/appearance-settings.tsx", "src/lib/appearance.ts", "src/components/splash.tsx", "src/components/training/training-shared.ts", "src/components/training/focus-player.tsx", "src/components/training/studio-profile.tsx", "src/components/training/sixpack-panel.tsx", "src/components/training/analysis-panel.tsx", "src/lib/gym-analysis.ts", "src/components/training/assessment.tsx", "src/lib/gym-tests.ts", "src/lib/gym-coach.ts", "src/components/training/coach-panel.tsx", "src/components/training/studio-settings.tsx", "src/components/training/abs-options.tsx", "src/components/hscroll.tsx", "src/components/week-board.tsx", "src/components/audio-toggles.tsx", "src/lib/gym-why.ts", "src/components/training/deck-wizard.tsx", "src/components/training/bench-picker.tsx", "src/components/training/task-player.tsx", "src/components/training/games-hub.tsx", "src/components/training/equipment-sheet.tsx", "src/components/training/game-setup.tsx", "src/components/training/game-visuals.tsx", "src/components/training/game-wizard.tsx", "src/components/training/deathby.tsx", "src/components/training/play-card.tsx", "src/lib/gym-deck.ts", "src/lib/gym-play.ts", "src/components/training/rpe-scale.tsx", "src/components/confirm-dialog.tsx", "src/lib/gym-bench.ts", "src/components/splash.tsx", "src/components/training/music-voice-settings.tsx", "src/components/speech-caption.tsx", "src/components/training/voice-settings.tsx"];
files.push("src/lib/assistant.ts", "src/components/assistant-panel.tsx", "src/components/web-edition.tsx", "src/components/sound-settings.tsx", "src/lib/assistant-brain.ts", "src/lib/assistant-kb.ts");
files.push("src/components/year-landscape.tsx", "src/lib/year-days.ts");
files.push("src/components/training/gym-draft.tsx", "src/components/chapter-tabs.tsx");
files.push("src/components/training/technique-card.tsx", "src/components/training/workout-trailer.tsx", "src/components/signature-art.tsx", "src/components/auszeit-sheet.tsx", "src/components/holo-card.tsx", "src/components/week-band.tsx");
files.push("src/lib/recovery.ts", "src/components/training/recovery-ampel.tsx", "src/lib/month-recap.ts", "src/components/month-story.tsx", "src/components/month-teaser.tsx", "src/components/day-line.tsx");
files.push("src/components/knowledge-box.tsx", "src/components/program-sheet.tsx");
/* Welle 11: Befinden, Quiz, Programm-Story, Frag Kineo 2.0, Studio-Wirkung */
/* Welle 12: Übungsablauf im Player, Feedback */
files.push("src/components/flow-hud.tsx", "src/components/feedback-sheet.tsx");
/* Welle 13: Satz-Takt, Wochenblick */
files.push("src/components/training/set-pacer.tsx", "src/lib/feedback.ts");
/* Welle 14: Tagesform im Studio, Woche gegen Vorwoche, Tag planen, Lieblingsübungen */
files.push("src/components/training/felt-detail.tsx", "src/components/week-compare.tsx", "src/components/day-plan-sheet.tsx", "src/lib/week-review.ts");
files.push("src/components/checkin.tsx", "src/components/knowledge-quiz.tsx", "src/components/program-story.tsx", "src/components/kineo-core.tsx", "src/lib/assistant-suggest.ts", "src/data/gym-effects.ts");
/* Welle 15b: Hosting, Teilen, Selbsttest */
files.push("src/components/hosting-readiness.tsx");
/* Beta-/Release-Bausteine: Neuerungen, Beta-Abzeichen, eigener Name */
files.push("src/components/release-notes.tsx", "src/components/person-profile.tsx");
files.push("src/components/licence-panel.tsx", "src/components/pro-gate.tsx");
files.push("src/components/balance-panel.tsx");
files.push("src/components/provider-panel.tsx");
files.push("src/components/profile-panel.tsx");
files.push("src/components/training/neural-voice-panel.tsx");
files.push("src/lib/coach-style.ts");
const keys = new Set<string>();
for (const f of files) {
  const s = readFileSync(f, "utf8");
  for (const m of s.matchAll(/\b(?:tr|t)\("((?:[^"\\]|\\.)*)"/g)) keys.add(m[1]);
  for (const m of s.matchAll(/\btn\([^,]+,\s*"([^"]*)",\s*"([^"]*)"/g)) { keys.add(m[1]); keys.add(m[2]); }
}
for (const p of PROGRAMS) for (const k of [p.title, p.desc, p.basis, p.expect, ...p.phases.map((x) => x.note)]) keys.add(k);
/* Welle 14: Achsen des Wochen-Radars und Stufen der Tagesform */
for (const v of Object.values(W_AXIS_LABEL)) keys.add(v);
for (const v of ["schlecht", "okay", "gut", "stark", "leicht", "keiner"]) keys.add(v);
/* Welle 10: Wirkung, Alltagssituationen, Wissenshappen, Evidenz-Bezeichnungen */
for (const m of Object.values(MECH)) { keys.add(m.label); keys.add(m.text); }
for (const v of Object.values(CTX_LABEL)) keys.add(v);
for (const v of Object.values(EV_PLAIN)) keys.add(v);
for (const v of Object.values(BITE_KIND_LABEL)) keys.add(v);
for (const v of Object.values(PROG_EV_LABEL)) keys.add(v);
for (const b of BITES) { keys.add(b.text); keys.add(b.src); }
/* Welle 11 */
for (const v of Object.values(DIM_LABEL)) keys.add(v);
for (const v of Object.values(DIM_SHORT)) keys.add(v);
for (const v of [...SCALE_BODY, ...SCALE_ENERGY]) keys.add(v);
for (const q of QUIZ) keys.add(q.claim);
for (const v of Object.values(GCTX_LABEL)) keys.add(v);
for (const v of Object.values(MOB_REGION_NAME)) keys.add(v);
keys.add(GYM_EFFECT_BASIS);
for (const g of GYM) { const e = gymEffect(g); keys.add(e.label); keys.add(e.text); }
for (const s of [...SUGGEST_BUERO, ...SUGGEST_STUDIO]) keys.add(s);
{
  const panel = readFileSync("src/components/assistant-panel.tsx", "utf8");
  for (const m of panel.matchAll(/(?:label|sub|q|title): "([^"]+)"/g)) if (!/^\d+$/.test(m[1])) keys.add(m[1]);
  const kinds = panel.slice(panel.indexOf("const KIND_LABEL"), panel.indexOf("};", panel.indexOf("const KIND_LABEL")));
  for (const m of kinds.matchAll(/: "([^"]+)"/g)) keys.add(m[1]);
  for (const m of panel.matchAll(/qs: \[([^\]]+)\]/g)) for (const x of m[1].matchAll(/"([^"]+)"/g)) keys.add(x[1]);
  for (const m of panel.matchAll(/id: "(Kraft|Muskelaufbau|Ausdauer|Mobility)"/g)) keys.add(m[1]);
}
/* Welle 12: Feedback-Kategorien, Details und Status */
for (const c of FB_CATEGORIES) { keys.add(c.de); for (const d of c.details) keys.add(d); }
for (const v of Object.values(FB_STATUS_LABEL)) keys.add(v);
/* Welle 15b: Selbsttest „Bereit zum Hosten“ – Texte kommen aus dem Modul selbst,
   damit die Prüfung genau das abdeckt, was die App anzeigt. */
{
  const env = {
    hostname: "localhost", pathname: "/", protocol: "http:",
    baseUrl: "./", persisted: null, configReachable: false, config: {},
  };
  const good = { ...env, hostname: "kineo.example.org", protocol: "https:", persisted: true, configReachable: true, config: { clientId: "a", authority: "common", publisher: { name: "A", address: "B", email: "c@d" } } };
  for (const e of [env, good]) {
    for (const c of evaluateHosting(e as never)) {
      keys.add(c.label);
      keys.add(c.detail);
      if (c.fix) keys.add(c.fix);
    }
  }
}
const missing = [...keys].filter((k) => !(k in UI_EN));
const exMissing = EXERCISES.filter((e) => !EX_EN[e.id]).map((e) => e.id);
const stepsMismatch = EXERCISES.filter((e) => EX_EN[e.id] && EX_EN[e.id].steps.length !== e.steps.length).map((e) => e.id);
const safetyMismatch = EXERCISES.filter((e) => !!e.safety !== !!EX_EN[e.id]?.safety).map((e) => e.id);
const errMismatch = Object.keys(DETAILS).filter((id) => EX_EN[id] && EX_EN[id].errors.length !== DETAILS[id].errors.length);
console.log(`UI-Schlüssel: ${keys.size}, fehlend: ${missing.length}`); if (missing.length) console.log(missing);
console.log(`Übungen ohne EN: ${exMissing.length}`, exMissing);
console.log(`Schritte abweichend: ${stepsMismatch.length}`, stepsMismatch, `Sicherheit abweichend: ${safetyMismatch.length}`, safetyMismatch, `Fehlerlisten abweichend: ${errMismatch.length}`, errMismatch);
if (process.env.MISSING_JSON) writeFileSync(process.env.MISSING_JSON, JSON.stringify(missing, null, 1));
