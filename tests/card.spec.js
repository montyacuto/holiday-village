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
  await expect(page.locator(".letter-paper h1")).toHaveText(
    "Merry Christmas, " + name + "!",
  );
  await page
    .getByRole("button", { name: "Tap to enter the Christmas village" })
    .click();
  await expect(page.locator(".wardrobe:not([inert])")).toBeVisible();
  await expect(page.locator(".options")).toHaveAttribute(
    "data-field",
    "outfits",
  );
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
  const caption = page.locator(".entry figcaption");
  await expect(caption).toHaveText("Sisters' Winter Village");
  for (const viewport of [
    { width: 568, height: 320 },
    { width: 320, height: 568 },
  ]) {
    await page.setViewportSize(viewport);
    await expect(caption).toBeInViewport({ ratio: 1 });
    const lines = await caption.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return range.getClientRects().length;
    });
    expect(lines).toBe(1);
  }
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
  await expect(page.locator(".letter-paper h1")).toHaveText(
    "Merry Christmas, Alexandra Louise Grace Winter Wonderland!",
  );
  await expect(page.locator(".letter-paper p")).toHaveText([
    "We hope you have a wonderful day and can't wait to see you.",
    "Have a great trip to Mexico!",
    "Love, Asher and Florence",
  ]);
  await expect(page.locator(".village-page")).toHaveCount(0);
  for (const viewport of [
    { width: 568, height: 320 },
    { width: 320, height: 568 },
  ]) {
    await page.setViewportSize(viewport);
    await expect(page.locator(".open-card")).toBeInViewport({ ratio: 1 });
    await expect(page.locator(".inner-picture .facade")).toHaveCount(4);
    await expect(page.locator("#visit")).toBeInViewport({ ratio: 1 });
  }
  await page.locator("#visit").click();

  // Even offscreen rows must contain the pictures and any visible labels.
  for (const tab of [
    "Top",
    "Bottoms",
    "Hair color",
    "Hair style",
    "Shoes",
    "Accessories",
    "Outfits",
  ]) {
    await page.getByRole("button", { name: tab, exact: true }).click();
    const overflow = await page
      .locator(".options button span, .options .piece > *")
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
          .map(
            (label) =>
              label.textContent ||
              label.closest("button").getAttribute("aria-label"),
          ),
      );
    expect(overflow, tab).toEqual([]);
  }
  await page.getByRole("button", { name: "Enter the village" }).click();
  await door(page, "ballet");
  await expect(page.locator(".game-module .backdrop img")).toHaveAttribute(
    "src",
    /ballet-room\.webp$/,
  );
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

test("the Studio places the dancer on the floor above the lanes in portrait", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await arrive(page);
  await page.locator("#wear").click();
  await door(page, "ballet");
  await page.locator("#mute").click();
  await page.locator("#start").click();
  const stage = page.locator(".play-module .backdrop img");
  await expect(stage).toHaveAttribute("src", /ballet-stage\.webp$/);
  await stage.evaluate((img) => img.decode());
  for (const [width, height] of [
    [320, 568],
    [390, 754],
    [430, 932],
    [768, 1024],
  ]) {
    await page.setViewportSize({ width, height });
    await expect
      .poll(() =>
        page.evaluate(() => {
          const rect = (sel) =>
            document.querySelector(sel).getBoundingClientRect();
          const stage = rect(".play-module .backdrop img");
          const doll = rect("#arena .doll");
          // The painted wall ends 41% down the image. The standing rig
          // has a floor shadow at y=225, with 16 units of headroom.
          const feet = doll.top + (doll.height * 241) / 266;
          return (
            feet > stage.top + stage.height * 0.41 &&
            feet < rect("#targets").top
          );
        }),
      )
      .toBe(true);
  }
});

test("wardrobe and recipients persist independently through reloads", async ({
  page,
}) => {
  await arrive(page);
  await page.locator('[data-field="top"]').click();
  await page.getByRole("button", { name: "Star tee", exact: true }).click();
  await page.getByRole("button", { name: "Enter the village" }).click();
  await menu(page);
  await page.getByRole("button", { name: "New recipient" }).click();
  await page.getByLabel("Your name", { exact: true }).fill("Ash");
  await page.getByRole("button", { name: "Get my card" }).click();
  await openCard(page, "Ash");
  await page.locator('button[data-field="top"]').click();
  await expect(
    page.getByRole("button", { name: "Ballet wrap" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Enter the village" }).click();
  await menu(page);
  await page.getByRole("button", { name: "River", exact: true }).click();
  await page.reload();
  await openCard(page, "River");
  await page.locator('button[data-field="top"]').click();
  await expect(page.getByRole("button", { name: "Star tee" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
test("the Christmas letter is always available and both games lead directly to results", async ({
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
  await door(page, "post-office");
  await expect(page.locator(".letter-paper h1")).toHaveText(
    "Merry Christmas, River!",
  );
  await page.locator("#home").click();
  await door(page, "ballet");
  const music = page.getByRole("button", { name: "Music", exact: true });
  await expect(music).toHaveAttribute("aria-pressed", "true");
  await expect(music.locator(".waves")).toBeVisible();
  await expect(music.locator(".slash")).toBeHidden();
  await music.click();
  await expect(music).toHaveAttribute("aria-pressed", "false");
  await expect(music.locator(".waves")).toBeHidden();
  await expect(music.locator(".slash")).toBeVisible();
  await page.locator("#back").click();
  await door(page, "ballet");
  await expect(music).toHaveAttribute("aria-pressed", "false");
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
  await expect(page.locator(".letter-paper")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Take a bow!" }),
  ).toBeVisible();
  await expect(page.locator(".result-stats strong").first()).toHaveText("450");
  await expect(page.getByText("Continue playing")).toHaveCount(0);
  await page.getByRole("button", { name: "Return to the village" }).click();
  await expect(page.getByRole("button", { name: "Post Office" })).toBeEnabled();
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
  await expect(page.getByRole("heading", { name: "Time’s up!" })).toBeVisible();
  await expect(page.getByText("Continue playing")).toHaveCount(0);
  await expect(page.getByText("Merry Christmas!")).toHaveCount(0);
  await page.getByRole("button", { name: "Return to the village" }).click();
  await page.getByRole("button", { name: "Post Office" }).click();
  await expect(page.locator("#results")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Merry Christmas, River!" }),
  ).toBeVisible();
  await page.clock.resume();
  await page.reload();
  await openCard(page, "River");
  await page.locator("#back").click();
  await expect(page.getByRole("button", { name: "Post Office" })).toBeEnabled();
  await door(page, "ballet");
  await expect(music).toHaveAttribute("aria-pressed", "false");
  await music.click();
  await expect(music).toHaveAttribute("aria-pressed", "true");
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

test("a full storage quota keeps the current visit playable across recipient switches", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("Quota exceeded", "QuotaExceededError");
    };
  });
  await arrive(page);
  await expect(page.locator("#notices")).toContainText("this visit");
  await page.locator("#wear").click();
  await menu(page);
  await expect(page.locator(".storage-note")).toBeVisible();
  await page.locator("#new-profile").click();
  await page.locator("#first-name").fill("Ash");
  await page.locator("form .primary").click();
  await menu(page);
  await page.getByRole("button", { name: "River", exact: true }).click();
  await openCard(page, "River");
  await page.locator("#back").click();
  await expect(page.locator("[data-door=ballet]")).toBeEnabled();
});

test("accessories keep focus and scroll through changes, tabs and Try moves", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await arrive(page);
  const choices = page.locator(".options");
  const button = (name) => page.getByRole("button", { name, exact: true });
  const scroll = () => choices.evaluate((el) => el.scrollTop);
  await button("Outfits").click();
  await button("Winter princess").click();
  await button("Accessories").click();
  await button("Amethyst tiara").click();
  await button("Outfits").click();
  await expect(button("Winter princess")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await button("Accessories").click();
  const item = choices.locator(".accessory-section button").last();
  await item.scrollIntoViewIfNeeded();
  await item.focus();
  const start = await scroll();
  expect(start).toBeGreaterThan(0);
  const handle = await item.elementHandle();
  await page.keyboard.press("Space");
  expect(await handle.evaluate((node) => node === document.activeElement)).toBe(
    true,
  );
  await expect(item).toHaveAttribute("aria-pressed", "true");
  await button("Shoes").click();
  await button("Accessories").click();
  expect(await scroll()).toBeCloseTo(start, 0);
  await button("Try moves").click();
  await page.locator("#leave-rehearsal").click();
  await expect(item).toHaveAttribute("aria-pressed", "true");
  expect(await scroll()).toBeCloseTo(start, 0);
});
