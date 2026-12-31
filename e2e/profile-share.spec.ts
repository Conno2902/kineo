// E2E: Profilwechsel auf einem Gerät und geteilter Inhalt (Web Share Target).
import { test, expect } from "@playwright/test";
import { openApp, seedState } from "./helpers";

test.describe("Profile & Teilen", () => {
  test("Profil anlegen und wechseln trennt die Daten", async ({ page }) => {
    await seedState(page);
    await openApp(page);
    await page.getByRole("button", { name: /^Profil/ }).first().click();
    await expect(page.getByText(/Profile auf diesem Gerät/)).toBeVisible({ timeout: 10_000 });

    await page.getByRole("button", { name: /Profile auf diesem Gerät/ }).first().click();
    const nameField = page.getByLabel("Neues Profil (Name)");
    await expect(nameField).toBeVisible({ timeout: 10_000 });
    await nameField.fill("Testprofil");
    await page.getByRole("button", { name: "Anlegen" }).click();

    // Das neue Profil erscheint in der Liste (genauer Name, nicht der Untertitel)
    await expect(page.getByText("Testprofil", { exact: true })).toBeVisible();

    // Wechseln fragt nach und lädt neu
    await page.getByRole("button", { name: "Wechseln", exact: true }).first().click();
    // Bestätigung im Dialog
    await page.getByRole("alertdialog").getByRole("button", { name: "Wechseln" }).click();

    // Nach dem Neuladen ist das neue Profil aktiv und leer (Standard war eingerichtet)
    await expect(page.getByRole("button", { name: /Jetzt 3 Min bewegen/ }).first()).toBeVisible({ timeout: 30_000 });
    const active = await page.evaluate(() => localStorage.getItem("kineo:activeProfile"));
    expect(active).not.toBe("default");
  });

  test("Geteilter Inhalt landet als Frage bei Frag Kineo", async ({ page }) => {
    await seedState(page);
    await page.goto("/?shareTitle=Kineo&shareText=Zeig%20mir%20eine%20Pause%20fuer%20den%20Nacken", {
      waitUntil: "domcontentloaded",
    });
    // Assistent öffnet sich und hat die geteilte Frage gestellt
    await expect(page.getByRole("dialog").first()).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/Nacken/i).first()).toBeVisible({ timeout: 15_000 });
    // Die Teilen-Parameter sind aus der Adresse entfernt
    expect(page.url()).not.toContain("shareText");
  });
});
