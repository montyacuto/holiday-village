import { test, expect } from "@playwright/test";
import { KEY, newRecipient } from "../site/js/rules.js";

async function fillsScreen(page, selector) {
  await expect
    .poll(() =>
      page.locator(selector).evaluate((node) => {
        const r = node.getBoundingClientRect();
        return (
          Math.abs(r.left) < 2 &&
          Math.abs(r.top) < 2 &&
          Math.abs(r.width - innerWidth) < 2 &&
          Math.abs(r.height - innerHeight) < 2
        );
      }),
    )
    .toBe(true);
}
test("the envelope reveals a folded card that expands into the playable viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("./");
  await page.getByLabel("Your name", { exact: true }).fill("Winter");
  await page.getByRole("button", { name: "Address envelope" }).click();
  await page.getByRole("button", { name: "Open envelope for Winter" }).click();
  // Inspect the actual layers while the flap is open and the card is still tucked.
  await page.waitForFunction(
    () => {
      const level = (selector) =>
        Number(getComputedStyle(document.querySelector(selector)).zIndex);
      return (
        document.querySelector(".env-flap") &&
        level(".env-flap") < level(".folded-card") &&
        level(".folded-card") < level(".env-pocket")
      );
    },
    null,
    { timeout: 3000 },
  );
  await expect(
    page.getByRole("button", { name: "Open holiday card" }),
  ).toContainText("Happy holidays,");
  await expect(page.locator(".map-door")).toHaveCount(0);
  await page.getByRole("button", { name: "Open holiday card" }).click();
  // The illustration stays the size of the viewport throughout the zoom.
  // Layout must not cross the portrait breakpoint or stretch the buildings.
  await page.waitForFunction(
    () => {
      const preview = document.querySelector(".inner-picture .town");
      const animation = preview
        ?.getAnimations()
        .find((a) => a.playState === "running");
      if (!animation) return false;
      const rect = preview.getBoundingClientRect();
      return (
        animation.effect.getKeyframes().every((frame) => frame.transform) &&
        Math.abs(preview.clientWidth - innerWidth) < 2 &&
        rect.width < innerWidth &&
        Math.abs(rect.width / rect.height - innerWidth / innerHeight) < 0.01
      );
    },
    null,
    { timeout: 5000 },
  );
  await fillsScreen(page, ".village-page");
  await expect(page.locator(".map-door[data-door=ballet]")).toBeDisabled();
  await expect
    .poll(() =>
      page
        .locator(".map-door img")
        .evaluateAll((nodes) =>
          nodes.every((i) => i.complete && i.naturalWidth > 0),
        ),
    )
    .toBeTruthy();
  await page.getByRole("button", { name: "Wardrobe", exact: true }).click();
  await fillsScreen(page, ".wardrobe");
  await expect(page.locator(".doll")).toHaveAttribute("data-painted", "true");
  await page.getByRole("button", { name: "Accessories", exact: true }).click();
  await page.getByRole("button", { name: "Star clips" }).click();
  await page.getByRole("button", { name: "Enter the village" }).click();
  await page.setViewportSize({ width: 844, height: 390 });
  await fillsScreen(page, ".village-page");
  await page.locator(".map-door[data-door=dojang]").click();
  await fillsScreen(page, ".game-module");
  await page.getByRole("button", { name: "Start training" }).click();
  await fillsScreen(page, ".play-module");
  await expect(
    page.getByRole("button", { name: "Pause", exact: true }),
  ).toBeInViewport();
  const bounds = await page.locator(".arena").boundingBox();
  expect(bounds.width).toBeGreaterThan(830);
  expect(bounds.height).toBeGreaterThan(185);
});

async function dressedVillage(page) {
  const person = newRecipient("Skye", "skye");
  person.dressed = true;
  await page.addInitScript(
    ({ key, person }) => {
      localStorage.setItem(
        key,
        JSON.stringify({ active: person.id, people: [person] }),
      );
    },
    { key: KEY, person },
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  for (const name of ["Open envelope for Skye", "Open holiday card"])
    await page.getByRole("button", { name }).click();
}

test("the dancer turns across the screen and waits for the portrait backdrop", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await dressedVillage(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  let release;
  const pending = new Promise((resolve) => {
    release = resolve;
  });
  await page.route("**/ballet-room-tall.webp", async (route) => {
    await pending;
    await route.continue();
  });
  await page.clock.install({ time: new Date("2026-12-25T12:00:00Z") });
  await page.clock.pauseAt(new Date("2026-12-25T12:00:01Z"));
  await page.locator("[data-door=ballet]").click();
  await expect(page.locator(".village-page")).toHaveCount(0);
  const canvas = page.locator(".pirouette");
  await expect(canvas).toBeVisible();
  await expect(page.locator(".game-module")).toHaveAttribute("inert", "");
  // The supporting foot travels right. The lifted knee must cross it as
  // she rotates, an effect a sliding still image cannot produce.
  const pose = () =>
    canvas.evaluate((node) => {
      const { width: w, height: h } = node;
      const data = node.getContext("2d").getImageData(0, 0, w, h).data;
      function center(top, bottom) {
        let left = w,
          right = 0;
        for (let y = Math.floor(top * h); y < bottom * h; y += 2)
          for (let x = 0; x < w; x += 2) {
            const i = 4 * (y * w + x);
            if (data[i] < 100 && data[i + 3] > 200) {
              left = Math.min(left, x);
              right = Math.max(right, x);
            }
          }
        if (right <= left) throw Error("Missing silhouette");
        return (left + right) / 2;
      }
      return { foot: center(0.86, 0.91), leg: center(0.59, 0.76) };
    });
  await page.clock.runFor(380);
  const front = await pose();
  await page.clock.runFor(240);
  const back = await pose();
  await page.clock.runFor(760);
  const exit = await pose();
  expect(front.leg).toBeLessThan(front.foot);
  expect(back.leg).toBeGreaterThan(back.foot);
  expect(exit.foot).toBeGreaterThan(front.foot + 100);
  await page.clock.runFor(800);
  await expect(page.locator(".arrival")).toBeVisible();
  release();
  await page.clock.resume();
  await expect(page.locator(".arrival")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Start dancing" }),
  ).toBeVisible();
  await expect(page.locator(".intro-stage .doll")).toHaveAttribute(
    "data-painted",
    "true",
  );
  await expect(page.locator(".backdrop img")).toHaveJSProperty(
    "complete",
    true,
  );
});

test("reduced motion skips the turns and a missing backdrop cannot lock the room", async ({
  page,
}) => {
  await dressedVillage(page);
  await page.route("**/ballet-room*.webp", (route) => route.abort());
  await page.locator("[data-door=ballet]").click();
  await expect(page.locator(".pirouette, .village-page")).toHaveCount(0);
  await page.getByRole("button", { name: "Village" }).click();
  await expect(page.locator(".village-page")).toBeVisible();
});

test("changing recipients during the studio entrance cancels the old scene", async ({
  page,
}) => {
  await dressedVillage(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.locator("[data-door=ballet]").click();
  await expect(page.locator(".village-page")).toHaveCount(0);
  await expect(page.locator(".pirouette")).toBeVisible();
  await page.locator("#menu").click();
  await page.getByRole("button", { name: "New recipient" }).click();
  await expect(page.locator(".arrival, .game-module")).toHaveCount(0);
  await page.getByLabel("Your name", { exact: true }).fill("Robin");
  await page.getByRole("button", { name: "Address envelope" }).click();
  await expect(
    page.getByRole("button", { name: "Open envelope for Robin" }),
  ).toBeVisible();
});
