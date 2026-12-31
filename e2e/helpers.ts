import { expect, type Page } from "@playwright/test";

/** Startort der gebauten Web-Ausgabe (tools/serve-dist.mjs). */
export const BASE = "http://127.0.0.1:4321";

/** Setzt den Speicher so, dass die App direkt in den Hauptbereich startet. */
export async function seedState(page: Page, extra: Record<string, string> = {}): Promise<void> {
  await page.addInitScript((entries) => {
    localStorage.setItem("movelet:v1", JSON.stringify({
      schema: 2,
      onboarded: true,
      profile: { posMode: "gemischt", equipment: ["tisch", "wand"], chairStable: false, experience: 1, exclusions: [], floorOk: false },
      blocked: [], history: [], weeklyGoal: 8, adapt: { intensity: 1, regionLowUntil: {} },
      reminders: { on: false, mode: "zeiten", times: ["10:00"], interval: 60, max: 4, from: "08:30", to: "17:30" },
      workdays: [1, 2, 3, 4, 5], lunch: { on: true, from: "12:00", to: "13:00" }, favorites: [], customRoutines: [], a11y: { reduceMotion: true, largeText: false },
    }));
    localStorage.setItem("movelet:splash", "aus");
    localStorage.setItem("movelet:tour", "1");
    localStorage.setItem("kineo:seenVersion", "15.2.0");
    localStorage.setItem("kineo:webWelcome", new Date().toISOString());
    for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v);
  }, extra);
}

/** Öffnet die App und wartet, bis die Hauptnavigation da ist. */
export async function openApp(page: Page): Promise<void> {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("navigation", { name: "Bereiche" })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("button", { name: /Jetzt 3 Min bewegen/ }).first()).toBeVisible({ timeout: 30_000 });
}
