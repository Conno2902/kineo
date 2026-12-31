// E2E: Erststart, Pause, Studio, Fortschritt, Offline, Sprache.
// Läuft gegen die gebaute Web-Ausgabe (dist/) in einem echten Browser.
import { test, expect } from "@playwright/test";
import { openApp, seedState } from "./helpers";

test.describe("Kineo – Kernabläufe", () => {
  test("Erststart zeigt die App und den Heute-Bereich", async ({ page }) => {
    await seedState(page);
    await openApp(page);
    await expect(page).toHaveTitle(/Kineo/i);
    await expect(page.getByRole("button", { name: /Jetzt 3 Min bewegen/ }).first()).toBeVisible();
    await expect(page.locator("body")).not.toContainText("Etwas ist schiefgelaufen");
  });

  test("Pause lässt sich starten und wieder verlassen", async ({ page }) => {
    await seedState(page);
    await openApp(page);
    await page.getByRole("button", { name: /Jetzt 3 Min bewegen/ }).first().click();
    await expect(page.getByRole("button", { name: "Beenden" }).first()).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: "Beenden" }).first().click();
    // Abschlussbildschirm mit Rückfrage bestätigen
    await expect(page.getByRole("heading", { name: /Bewegungspause beendet/ })).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: /Fertig/ }).click();
    await expect(page.getByRole("button", { name: /Jetzt 3 Min bewegen/ }).first()).toBeVisible({ timeout: 15_000 });
  });

  test("Studio-Bereich öffnet sich", async ({ page }) => {
    await seedState(page);
    await openApp(page);
    await page.getByRole("radio", { name: "Studio" }).first().click();
    await expect(page.getByRole("radio", { name: "Studio" })).toBeChecked();
  });

  test("Fortschritt über die Verknüpfung öffnet den Bereich", async ({ page }) => {
    await seedState(page);
    await page.goto("/?tab=fortschritt", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("button", { name: "Fortschritt" }).first()).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("heading", { name: /Fortschritt|Woche/ }).first()).toBeVisible({ timeout: 10_000 });
  });

  test("Sprachumschaltung zeigt englische Oberfläche", async ({ page }) => {
    await seedState(page, { "movelet:lang": "en" });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("radio", { name: "Office", exact: true }).first()).toBeVisible({ timeout: 30_000 });
  });

  test("Offline: die App startet aus dem Cache", async ({ page, context }) => {
    await seedState(page);
    await openApp(page);
    await page.evaluate(async () => {
      if ("serviceWorker" in navigator) await navigator.serviceWorker.ready.catch(() => undefined);
    });
    await page.waitForTimeout(1500);
    await context.setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByRole("button", { name: /Jetzt 3 Min bewegen/ }).first()).toBeVisible({ timeout: 30_000 });
    await context.setOffline(false);
  });
});
