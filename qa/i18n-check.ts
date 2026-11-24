// Prüft: jeder UI-Schlüssel hat eine englische Übersetzung, jede Übung hat englische Inhalte.
import { readFileSync } from "node:fs";
import { UI_EN } from "../src/i18n/ui-en";
import { EX_EN } from "../src/i18n/content-en";
import { EXERCISES, DETAILS } from "../src/data/movelet";
import { PROGRAMS, PROG_EV_LABEL } from "../src/data/programs";
import { CTX_LABEL, EV_PLAIN, MECH } from "../src/data/effects";
import { BITES, BITE_KIND_LABEL } from "../src/data/knowledge";
const files = ["src/pages/home.tsx", "src/components/training/workout-builder.tsx", "src/components/training/abs-options.tsx", "src/lib/gym-games.ts", "src/components/mannequin/mannequin-3d.tsx", "src/components/app-shell.tsx", "src/components/calendar-planner.tsx", "src/components/effects.tsx", "src/components/command-palette.tsx", "src/components/routine-builder.tsx", "src/components/onboarding-tour.tsx", "src/components/week-story.tsx", "src/components/training/training-tab.tsx", "src/lib/gym-gen.ts", "src/components/training/exercise-visual.tsx", "src/components/training/gym-extras.tsx", "src/components/day-rings.tsx", "src/components/spotlight-tour.tsx", "src/components/training/plan-panels.tsx", "src/lib/gym-plan.ts", "src/components/training/gym-scheduler.tsx", "src/components/training/training-status.tsx", "src/components/week-story.tsx", "src/components/appearance-settings.tsx", "src/lib/appearance.ts", "src/components/splash.tsx", "src/components/training/training-shared.ts", "src/components/training/focus-player.tsx", "src/components/training/studio-profile.tsx", "src/components/training/sixpack-panel.tsx", "src/components/training/analysis-panel.tsx", "src/lib/gym-analysis.ts", "src/components/training/assessment.tsx", "src/lib/gym-tests.ts", "src/lib/gym-coach.ts", "src/components/training/coach-panel.tsx", "src/components/training/studio-settings.tsx", "src/components/training/abs-options.tsx", "src/components/hscroll.tsx", "src/components/week-board.tsx", "src/components/audio-toggles.tsx", "src/lib/gym-why.ts", "src/components/training/deck-wizard.tsx", "src/components/training/bench-picker.tsx", "src/components/training/task-player.tsx", "src/components/training/games-hub.tsx", "src/components/training/equipment-sheet.tsx", "src/components/training/game-setup.tsx", "src/components/training/game-visuals.tsx", "src/components/training/game-wizard.tsx", "src/components/training/deathby.tsx", "src/components/training/play-card.tsx", "src/lib/gym-deck.ts", "src/lib/gym-play.ts", "src/components/training/rpe-scale.tsx", "src/components/confirm-dialog.tsx", "src/lib/gym-bench.ts", "src/components/splash.tsx", "src/components/training/music-voice-settings.tsx", "src/components/speech-caption.tsx", "src/components/training/voice-settings.tsx"];
files.push("src/lib/assistant.ts", "src/components/assistant-panel.tsx", "src/components/web-edition.tsx", "src/components/sound-settings.tsx", "src/lib/assistant-brain.ts", "src/lib/assistant-kb.ts");
files.push("src/components/year-landscape.tsx", "src/lib/year-days.ts");
files.push("src/components/training/gym-draft.tsx", "src/components/chapter-tabs.tsx");
files.push("src/components/training/technique-card.tsx", "src/components/training/workout-trailer.tsx", "src/components/signature-art.tsx", "src/components/auszeit-sheet.tsx", "src/components/holo-card.tsx", "src/components/week-band.tsx");
files.push("src/lib/recovery.ts", "src/components/training/recovery-ampel.tsx", "src/lib/month-recap.ts", "src/components/month-story.tsx", "src/components/month-teaser.tsx", "src/components/day-line.tsx");
files.push("src/components/knowledge-box.tsx", "src/components/program-sheet.tsx");
const keys = new Set<string>();
for (const f of files) {
  const s = readFileSync(f, "utf8");
  for (const m of s.matchAll(/\b(?:tr|t)\("((?:[^"\\]|\\.)*)"/g)) keys.add(m[1]);
  for (const m of s.matchAll(/\btn\([^,]+,\s*"([^"]*)",\s*"([^"]*)"/g)) { keys.add(m[1]); keys.add(m[2]); }
}
for (const p of PROGRAMS) for (const k of [p.title, p.desc, p.basis, p.expect, ...p.phases.map((x) => x.note)]) keys.add(k);
/* Welle 10: Wirkung, Alltagssituationen, Wissenshappen, Evidenz-Bezeichnungen */
for (const m of Object.values(MECH)) { keys.add(m.label); keys.add(m.text); }
for (const v of Object.values(CTX_LABEL)) keys.add(v);
for (const v of Object.values(EV_PLAIN)) keys.add(v);
for (const v of Object.values(BITE_KIND_LABEL)) keys.add(v);
for (const v of Object.values(PROG_EV_LABEL)) keys.add(v);
for (const b of BITES) { keys.add(b.text); keys.add(b.src); }
const missing = [...keys].filter((k) => !(k in UI_EN));
const exMissing = EXERCISES.filter((e) => !EX_EN[e.id]).map((e) => e.id);
const stepsMismatch = EXERCISES.filter((e) => EX_EN[e.id] && EX_EN[e.id].steps.length !== e.steps.length).map((e) => e.id);
const safetyMismatch = EXERCISES.filter((e) => !!e.safety !== !!EX_EN[e.id]?.safety).map((e) => e.id);
const errMismatch = Object.keys(DETAILS).filter((id) => EX_EN[id] && EX_EN[id].errors.length !== DETAILS[id].errors.length);
console.log(`UI-Schlüssel: ${keys.size}, fehlend: ${missing.length}`); if (missing.length) console.log(missing);
console.log(`Übungen ohne EN: ${exMissing.length}`, exMissing);
console.log(`Schritte abweichend: ${stepsMismatch.length}`, stepsMismatch, `Sicherheit abweichend: ${safetyMismatch.length}`, safetyMismatch, `Fehlerlisten abweichend: ${errMismatch.length}`, errMismatch);
