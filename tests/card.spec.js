import { test, expect } from "@playwright/test";
import { chart } from "../site/js/chart.js";
async function arrive(page, name = "River") {
  await page.goto("./");
  await page.getByLabel("Your name", { exact: true }).fill(name);
  await page.getByRole("button", { name: "Address envelope" }).click();
  await openCard(page, name);
}
async function openCard(page, name) {
  await page.getByRole("button", { name: "Open envelope for " + name }).click();
  await page.getByRole("button", { name: "Open holiday card" }).click();
  const studio = page.locator('.map-door[data-door="ballet"]');
  await expect(studio).toBeVisible();
  if (await studio.isDisabled()) await door(page, "wardrobe");
}
const menu = (page) =>
  page.getByRole("button", { name: "Recipients", exact: true }).click();
const door = (page, id) =>
  page.locator('.map-door[data-door="' + id + '"]').click();
test("wardrobe and recipients persist independently through reloads", async ({
  page,
}) => {
  await arrive(page);
  await page.getByRole("button", { name: "Star tee", exact: true }).click();
  await page.getByRole("button", { name: "Enter the village" }).click();
  await menu(page);
  await page.getByRole("button", { name: "New recipient" }).click();
  await page.getByLabel("Your name", { exact: true }).fill("Ash");
  await page.getByRole("button", { name: "Address envelope" }).click();
  await openCard(page, "Ash");
  await expect(
    page.getByRole("button", { name: "Ballet wrap" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Enter the village" }).click();
  await menu(page);
  await page.getByRole("button", { name: "River", exact: true }).click();
  await page.reload();
  await openCard(page, "River");
  await door(page, "wardrobe");
  await expect(page.getByRole("button", { name: "Star tee" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
test("both games, pause, scoring, finale and a persisted map", async ({
  page,
}) => {
  const faults = [];
  page.on("pageerror", (e) => faults.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400 && r.url().includes("/holiday-village/"))
      faults.push(String(r.status()) + " " + r.url());
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await arrive(page);
  await page.getByRole("button", { name: "Enter the village" }).click();
  await door(page, "ballet");
  await page.getByRole("button", { name: "Sound on" }).click();
  const anchor = new Date("2026-01-01T12:00:00Z");
  await page.clock.install({ time: anchor });
  await page.clock.pauseAt(new Date(+anchor + 1000));
  await page.getByRole("button", { name: "Start dancing" }).click();
  let position = 0;
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  const key = page.getByRole("button", { name: "Tap / hold" });
  for (const cue of chart.slice(0, 4)) {
    const target = Math.round(cue.at * 1000);
    await page.clock.runFor(target - position);
    position = target;
    if (!cue.hold && touch) {
      await key.tap();
      continue;
    }
    await key.dispatchEvent("keydown", { key: " " });
    if (cue.hold) {
      const wait = Math.round(cue.hold * 1000);
      await page.clock.runFor(wait);
      position += wait;
    }
    await key.dispatchEvent("keyup", { key: " " });
  }
  await expect(page.locator("#points")).toHaveText("450");
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  const remaining = await page.locator("#clock").textContent();
  await page.clock.fastForward(5000);
  await expect(page.locator("#clock")).toHaveText(remaining);
  await page.getByRole("button", { name: "Resume", exact: true }).click();
  await page.clock.fastForward(31000);
  await expect(
    page.getByRole("heading", { name: "Take a bow." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Back to village" }).click();
  await door(page, "dojang");
  await page.getByRole("button", { name: "Start training" }).click();
  const pad = await page.locator(".pad").first().boundingBox();
  const y = pad.y + pad.height / 2;
  await page.mouse.move(pad.x - 2, y);
  await page.mouse.down();
  await page.mouse.move(pad.x + pad.width + 5, y, { steps: 4 });
  await page.mouse.up();
  await expect(page.locator("#points")).toHaveText("50");
  await page.clock.fastForward(31000);
  await page.getByRole("button", { name: "Open your holiday wish" }).click();
  await expect(page.getByRole("heading", { name: "For River," })).toBeVisible();
  await page.clock.resume();
  await page.reload();
  await openCard(page, "River");
  await expect(
    page.getByRole("button", { name: "Read your holiday wish" }),
  ).toBeVisible();
  expect(faults).toEqual([]);
});
test("audio loads and begins on the dance button; mobile content fits", async ({
  page,
}) => {
  await arrive(page);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.getByRole("button", { name: "Enter the village" }).click();
  await door(page, "ballet");
  const audio = page.waitForResponse(
    (r) => r.url().endsWith("/assets/ballet.mp3") && r.ok(),
  );
  await page.getByRole("button", { name: "Start dancing" }).click();
  await audio;
  await expect
    .poll(() => page.locator("audio").evaluate((a) => a.currentTime), {
      timeout: 10000,
    })
    .toBeGreaterThan(0.25);
  await expect(page.locator("#clock")).not.toHaveText("30s", { timeout: 8000 });
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.getByRole("button", { name: "Leave round" }).click();
  await expect(page.locator(".map-door[data-door=ballet]")).toHaveText(
    "Ballet Studio",
  );
});
