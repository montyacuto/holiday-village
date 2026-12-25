import { test, expect } from "@playwright/test";
import { songs } from "../site/js/chart.js";
async function arrive(page, name = "River") {
  await page.goto("./");
  await page.getByLabel("Your name", { exact: true }).fill(name);
  await page.getByRole("button", { name: "Get my card" }).click();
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

test("card lettering, wardrobe labels and game directions fit a small phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await expect(
    page.getByRole("heading", { name: "Who are you?" }),
  ).toBeVisible();
  const font = await page.evaluate(async () => {
    const faces = await document.fonts.load('32px "Berkshire Swash"');
    return faces.some((face) => face.status === "loaded");
  });
  expect(font).toBe(true);
  await page
    .getByLabel("Your name", { exact: true })
    .fill("Alexandra Louise Grace Winter Wonderland");
  await page.getByRole("button", { name: "Get my card" }).click();
  const address = await page.locator(".address").boundingBox();
  const seal = await page.locator(".seal").boundingBox();
  expect(address.y + address.height).toBeLessThan(seal.y);
  await page.getByRole("button", { name: /Open envelope/ }).click();
  await expect(page.locator(".card-lettering em")).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "Open holiday card" }).click();
  await expect(page.locator(".map-caption")).toContainText("Wardrobe");
  await door(page, "wardrobe");

  // Even offscreen rows must contain their labels when the tray scrolls.
  for (const tab of [
    "Top",
    "Bottoms",
    "Hair color",
    "Accessories",
    "Outfits",
  ]) {
    await page.getByRole("button", { name: tab, exact: true }).click();
    const overflow = await page
      .locator(".options button span")
      .evaluateAll((labels) =>
        labels
          .filter((label) => {
            const text = label.getBoundingClientRect();
            const tile = label.closest("button").getBoundingClientRect();
            return (
              text.bottom > tile.bottom ||
              text.right > tile.right ||
              label.scrollWidth > label.clientWidth + 1
            );
          })
          .map((label) => label.textContent),
      );
    expect(overflow, tab).toEqual([]);
  }
  await page.getByRole("button", { name: "Enter the village" }).click();
  await door(page, "ballet");
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 568, height: 320 },
  ]) {
    await page.setViewportSize(viewport);
    const note = page.locator(".game-brief");
    await expect(note).toBeInViewport({ ratio: 1 });
    const box = await note.boundingBox();
    const stage = await page.locator(".intro-stage").boundingBox();
    expect(
      stage.y + stage.height <= box.y || stage.x + stage.width <= box.x,
    ).toBe(true);
    await expect(
      page.getByRole("button", { name: "Start dancing" }),
    ).toBeInViewport({ ratio: 1 });
  }
});

test("wardrobe and recipients persist independently through reloads", async ({
  page,
}) => {
  await arrive(page);
  await page.getByRole("button", { name: "Star tee", exact: true }).click();
  await page.getByRole("button", { name: "Enter the village" }).click();
  await menu(page);
  await page.getByRole("button", { name: "New recipient" }).click();
  await page.getByLabel("Your name", { exact: true }).fill("Ash");
  await page.getByRole("button", { name: "Get my card" }).click();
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
  for (const cue of songs[0].cues.slice(0, 4)) {
    const key = page.locator(".lane").nth(cue.lane);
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
    page.getByRole("heading", { name: "Take a bow!" }),
  ).toBeVisible();
  await expect(page.locator(".round-wish")).toContainText("Merry Christmas!");
  await page.getByRole("button", { name: "Continue playing" }).click();
  await expect(page.locator("#wish")).toBeVisible();
  await expect(page.locator("[data-door=dojang]")).not.toHaveClass(/lit/);
  await door(page, "dojang");
  await page.getByRole("button", { name: "Start training" }).click();
  await page.clock.fastForward(1100);
  const pad = await page.locator(".treat").first().boundingBox();
  const y = pad.y + pad.height / 2;
  await page.mouse.move(pad.x - 2, y);
  await page.mouse.down();
  await page.mouse.move(pad.x + pad.width + 5, y, { steps: 4 });
  await page.mouse.up();
  await expect(page.locator("#points")).toHaveText("50");
  await page.clock.fastForward(31000);
  await expect(page.locator(".round-wish")).toContainText("Merry Christmas!");
  await page.getByRole("button", { name: "Continue playing" }).click();
  await page.locator("#wish").click();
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
    (r) =>
      new URL(r.url()).pathname.endsWith("/assets/sugar-plum.mp3") && r.ok(),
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
