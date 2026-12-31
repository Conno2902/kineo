// Design-Review-Fototour: erzeugt echte Aufnahmen aller Hauptbereiche
// in Handy- und Desktop-Größe (plus Dunkel/Hell) für die Sichtprüfung.
import { chromium } from "@playwright/test";
import fs from "node:fs";

const OUT = "screenshots";
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();

async function shoot(viewport, tag) {
  const ctx = await browser.newContext({ viewport, locale: "de-DE" });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    localStorage.setItem("movelet:v1", JSON.stringify({
      schema: 2, onboarded: true,
      profile: { posMode: "gemischt", equipment: ["tisch", "wand"], chairStable: false, experience: 1, exclusions: [], floorOk: false },
      blocked: [], history: [], weeklyGoal: 8, adapt: { intensity: 1, regionLowUntil: {} },
      reminders: { on: false, mode: "zeiten", times: ["10:00"], interval: 60, max: 4, from: "08:30", to: "17:30" },
      workdays: [1, 2, 3, 4, 5], lunch: { on: true, from: "12:00", to: "13:00" }, favorites: [], customRoutines: [],
      a11y: { reduceMotion: true, largeText: false },
    }));
    localStorage.setItem("movelet:splash", "aus");
    localStorage.setItem("movelet:tour", "1");
    localStorage.setItem("kineo:seenVersion", "15.2.0");
    localStorage.setItem("kineo:webWelcome", new Date().toISOString());
  });

  await page.goto("http://127.0.0.1:4321/", { waitUntil: "domcontentloaded" });
  await page.getByRole("navigation", { name: "Bereiche" }).waitFor({ timeout: 30000 });
  await page.waitForTimeout(900);

  await page.screenshot({ path: `${OUT}/review-heute-${tag}.png`, fullPage: false });

  // Maße und Überlauf messen
  const m = await page.evaluate(() => ({
    vw: innerWidth, vh: innerHeight,
    sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight,
    h1: document.querySelectorAll("h1").length,
    h2: document.querySelectorAll("h2").length,
    buttons: document.querySelectorAll("button").length,
    overflow: document.documentElement.scrollWidth - innerWidth,
  }));
  console.log(tag, JSON.stringify(m));

  // Bereiche durchgehen
  for (const [name, tab] of [["uebungen", "Übungen"], ["fortschritt", "Fortschritt"], ["profil", "Profil"]]) {
    const btn = page.getByRole("button", { name: new RegExp("^" + tab) }).first();
    if (await btn.count()) {
      await btn.click();
      await page.waitForTimeout(900);
      await page.screenshot({ path: `${OUT}/review-${name}-${tag}.png`, fullPage: false });
      const o = await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth - innerWidth, sh: document.documentElement.scrollHeight }));
      console.log(tag, name, JSON.stringify(o));
    }
  }

  // Hell/Dunkel-Modus: Design umschalten (Profil -> Darstellung)
  await ctx.close();
}

await shoot({ width: 390, height: 844 }, "mobile-390");
await shoot({ width: 1280, height: 800 }, "desktop-1280");
await shoot({ width: 768, height: 1024 }, "tablet-768");

await browser.close();
console.log("fertig");
