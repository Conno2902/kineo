// E2E: Der Workout-Player darf am Handy nie seitlich überlaufen, und der
// Abschluss-Knopf muss auch auf kurzen Bildschirmen sichtbar bleiben.
import { test, expect, type Page } from "@playwright/test";
import { openApp, seedState } from "./helpers";

async function startWorkout(page: Page): Promise<void> {
  await openApp(page);
  await page.getByRole("radio", { name: "Studio" }).first().click();
  await expect(page.getByRole("button", { name: "Workout starten" })).toBeVisible({ timeout: 15_000 });
  await page.getByRole("button", { name: "Workout starten" }).first().scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: "Workout starten" }).first().click();

  // Gesundheits-Check einmalig: alles „Nein“ und speichern
  const dlg = page.getByRole("dialog");
  if (await dlg.count()) {
    const nein = dlg.getByRole("button", { name: "Nein", exact: true });
    const n = await nein.count();
    for (let i = 0; i < n; i++) { await nein.nth(i).click(); await page.waitForTimeout(30); }
    await dlg.getByRole("button", { name: "Speichern" }).click();
    await page.waitForTimeout(600);
  }
  await page.getByRole("button", { name: "Workout starten" }).first().click();
  await expect(page.getByRole("button", { name: "Start", exact: true })).toBeVisible({ timeout: 20_000 });
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.locator(".mv-player")).toBeVisible({ timeout: 20_000 });
}

/** Misst echten horizontalen Überlauf: Dokument und Player gegen die Fensterbreite.
 *  Dekorative, beschnittene Elemente (z. B. der Glanz im Button) zählen nicht –
 *  entscheidend ist, ob sich der Inhalt schieben lässt oder etwas abgeschnitten ist. */
async function overflowOf(page: Page): Promise<{ vw: number; worst: number; culprits: string[] }> {
  return page.evaluate(() => {
    const vw = window.innerWidth;
    const doc = document.documentElement.scrollWidth;
    const body = document.body.scrollWidth;
    const player = document.querySelector(".mv-player");
    const psw = player ? player.scrollWidth : 0;
    const worst = Math.max(doc - vw, body - vw, psw - vw, 0);
    const culprits: string[] = [];
    if (worst > 1) {
      document.querySelectorAll(".mv-player *").forEach((el) => {
        const r = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        if (r.width <= 0 || style.position === "absolute" || style.position === "fixed") return;
        if (r.right > vw + 1 && culprits.length < 5) culprits.push((el.className || el.tagName).toString().slice(0, 60));
      });
    }
    return { vw, worst: Math.round(worst), culprits };
  });
}

test.describe("Workout-Player am Handy", () => {
  for (const vp of [{ width: 390, height: 844 }, { width: 360, height: 640 }]) {
    test(`kein seitlicher Überlauf (${vp.width}×${vp.height})`, async ({ page }) => {
      await page.setViewportSize(vp);
      await seedState(page);
      await startWorkout(page);

      for (let step = 0; step < 6; step++) {
        const o = await overflowOf(page);
        expect(o.worst, `Überlauf in Schritt ${step}: ${o.culprits.join(", ")}`).toBeLessThanOrEqual(1);
        // weiter zur nächsten Aktion
        const main = page.locator(".mv-player .mv-cta").first();
        if (await main.count()) {
          await main.click({ timeout: 1500 }).catch(() => {});
          await page.waitForTimeout(350);
        }
      }
    });
  }

  test("Abschluss-Knopf bleibt sichtbar (360×640)", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await seedState(page);
    await startWorkout(page);

    await page.getByRole("button", { name: "Workout beenden" }).first().click();
    await page.getByRole("alertdialog").getByRole("button", { name: /Beenden & speichern/ }).click();
    await page.waitForTimeout(900);
    // Feier überspringen
    if (await page.getByRole("dialog").count()) { await page.keyboard.press("Enter"); await page.waitForTimeout(900); }

    const fertig = page.locator('[data-slot="dialog-content"]').getByRole("button", { name: /Fertig/ });
    await expect(fertig).toBeVisible({ timeout: 10_000 });
    const box = await fertig.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.y + box!.height).toBeLessThanOrEqual(640);
    expect(box!.y).toBeGreaterThanOrEqual(0);
  });
});
