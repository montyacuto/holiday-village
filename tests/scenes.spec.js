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
  await page.getByRole("button", { name: "Get my card" }).click();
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
  const enter = page.getByRole("button", {
    name: "Tap to enter the Christmas village",
  });
  await expect(enter).toBeVisible();
  await expect(page.locator(".letter-paper h1")).toHaveText(
    "Merry Christmas, Winter!",
  );
  await expect(page.locator(".map-door")).toHaveCount(0);
  await enter.click();
  // A wide print opens into a tall map. Each facade must scale uniformly
  // on its way to the new position, with the labels kept out of the zoom.
  await page.waitForFunction(
    () => {
      const view = document.querySelector(".village-page.arriving");
      if (!view?.getAnimations().some((a) => a.playState === "running"))
        return false;
      const shops = Array.from(view.querySelectorAll(".facade"));
      return (
        view.inert &&
        shops.length === 4 &&
        shops.every((img) => {
          const rect = img.getBoundingClientRect();
          return (
            img.naturalWidth > 0 &&
            img.getAnimations().length > 0 &&
            Math.abs(
              rect.width / img.clientWidth - rect.height / img.clientHeight,
            ) < 0.02
          );
        })
      );
    },
    null,
    { timeout: 5000 },
  );
  await fillsScreen(page, ".wardrobe");
  await expect(page.locator(".arrival,.village-page")).toHaveCount(0);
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

test("switching recipients as the village opens cancels the automatic Wardrobe visit", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await page.locator("#first-name").fill("Piper");
  for (const selector of ["form .primary", ".env-open", ".folded-card"])
    await page.locator(selector).click();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.locator("#visit").click();
  await page.waitForFunction(
    () => document.querySelector(".village-page")?.getAnimations().length,
  );
  await page.locator("#menu").dispatchEvent("click");
  await page.locator("#new-profile").click();
  await page.locator("#first-name").fill("Ash");
  await page.locator("form .primary").click();
  await page.locator(".env-open").click();
  await expect(
    page.locator(".card-view:not([inert]) .card-lettering"),
  ).toContainText("Ash!");
  await expect(page.locator(".wardrobe,.village-page")).toHaveCount(0);
});

async function dressedVillage(page, rounds = {}) {
  const person = newRecipient("Skye", "skye");
  person.dressed = true;
  person.rounds = rounds;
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
  for (const name of [
    "Open envelope for Skye",
    "Open holiday card",
    "Tap to enter the Christmas village",
    "Enter the village",
  ])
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

test("two planted kicks lead into a jumping spin and a controlled landing", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await dressedVillage(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.clock.install({ time: new Date("2026-12-25T12:00:00Z") });
  await page.clock.pauseAt(new Date("2026-12-25T12:00:01Z"));
  await page.locator("[data-door=dojang]").click();
  await expect(page.locator(".village-page")).toHaveCount(0);
  const canvas = page.locator(".kicks");
  await expect(canvas).toBeVisible();
  await expect(page.locator(".arrival")).toHaveText("Opening the Dojo");
  await expect(page.locator(".game-module")).toHaveAttribute("inert", "");

  // Sample just the dark cutout, ignoring the translucent shadow and gold
  // accents. Measure in canvas heights so the check works on both displays.
  let current = 0;
  async function frame(at) {
    await page.clock.runFor(at - current);
    current = at;
    return canvas.evaluate((node) => {
      const { width: w, height: h } = node;
      const data = node.getContext("2d").getImageData(0, 0, w, h).data;
      let left = w,
        right = 0,
        top = h,
        bottom = 0;
      for (let y = 0; y < h; y += 2) {
        for (let x = 0; x < w; x += 2) {
          const i = (y * w + x) * 4;
          if (data[i] > 80 || data[i + 3] < 200) continue;
          left = Math.min(left, x);
          right = Math.max(right, x);
          top = Math.min(top, y);
          bottom = Math.max(bottom, y);
        }
      }
      if (!right || !left || right >= w - 2 || !top)
        throw Error("Missing or clipped silhouette");
      return {
        width: (right - left) / h,
        right: right / h,
        bottom: bottom / h,
      };
    });
  }
  const knee = await frame(236);
  const snap = await frame(364);
  const folded = await frame(852);
  const side = await frame(1000);
  expect(snap.width).toBeGreaterThan(knee.width + 0.09);
  expect(side.width).toBeGreaterThan(folded.width + 0.1);
  expect(side.right).toBeGreaterThan(snap.right + 0.12);
  const turn = await frame(1744);
  const flying = await frame(1912);
  expect(turn.bottom).toBeLessThan(0.69);
  expect(flying.bottom).toBeLessThan(0.69);
  expect(flying.width).toBeGreaterThan(turn.width + 0.25);
  expect(flying.right).toBeGreaterThan(side.right + 0.12);
  const landed = await frame(2370);
  for (const grounded of [snap, side, landed])
    expect(grounded.bottom).toBeCloseTo(0.92, 1);
  await page.clock.resume();
  await expect(page.locator(".arrival")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Start training" }),
  ).toBeVisible();
});

for (const room of ["ballet", "dojang"]) {
  test(`reduced motion skips the ${room} entrance and a missing backdrop cannot lock the room`, async ({
    page,
  }) => {
    await dressedVillage(page);
    await page.route(`**/${room}-room*.webp`, (route) => route.abort());
    await page.locator(`[data-door=${room}]`).click();
    await expect(page.locator(".arrival canvas, .village-page")).toHaveCount(0);
    await page.getByRole("button", { name: "Village" }).click();
    await expect(page.locator(".village-page")).toBeVisible();
  });

  test(`changing recipients during the ${room} entrance cancels the old scene`, async ({
    page,
  }) => {
    await dressedVillage(page);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.locator(`[data-door=${room}]`).click();
    await expect(page.locator(".village-page")).toHaveCount(0);
    await expect(page.locator(".arrival canvas")).toBeVisible();
    await page.locator("#menu").click();
    await page.getByRole("button", { name: "New recipient" }).click();
    await expect(page.locator(".arrival, .game-module")).toHaveCount(0);
    await page.getByLabel("Your name", { exact: true }).fill("Robin");
    await page.getByRole("button", { name: "Get my card" }).click();
    await expect(
      page.getByRole("button", { name: "Open envelope for Robin" }),
    ).toBeVisible();
  });
}

test("village labels stay tappable and an existing recipient can reread the card", async ({
  page,
}) => {
  await dressedVillage(page, { dojang: { plays: 1, best: 250 } });
  const signs = page.locator(".map-door .door-sign");
  await expect(signs).toHaveText([
    "Wardrobe",
    "Ballet Studio",
    "Dojo ✓",
    "Post Office",
  ]);
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [390, 664],
    [844, 390],
    [550, 550],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    await expect
      .poll(() =>
        signs.evaluateAll((items) =>
          items.every((sign) => {
            const box = sign.getBoundingClientRect();
            // The pond begins two-thirds down the right edge of both paintings.
            const door = sign.closest("button");
            if (
              door.dataset.door === "post-office" &&
              box.bottom > (innerHeight * 2) / 3
            )
              return false;
            const atSign = document.elementFromPoint(
              box.left + box.width / 2,
              box.top + box.height * 0.4,
            );
            return (
              box.left >= 0 &&
              box.right <= innerWidth &&
              box.bottom <= innerHeight &&
              door.contains(atSign)
            );
          }),
        ),
      )
      .toBe(true);
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.locator("[data-door=post-office] .door-sign").click();
  await expect(page.locator(".arrival")).toHaveCount(0);
  await expect(page.locator(".letter-paper")).toContainText(
    "Merry Christmas, Skye!",
  );
  await expect(page.locator("#results")).toHaveCount(0);
  await page.getByRole("button", { name: "Continue playing" }).click();
  await expect(page.getByRole("button", { name: "Post Office" })).toBeEnabled();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator("[data-door=dojang] .door-sign").click();
  await expect(
    page.getByRole("heading", { name: "Dojo", exact: true }),
  ).toBeVisible();
  await expect(page.locator("#personal")).toContainText("Best score 250");
});
