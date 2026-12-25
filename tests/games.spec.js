import { test, expect } from "@playwright/test";
import { songs } from "../site/js/chart.js";
import { KEY, newRecipient } from "../site/js/rules.js";

async function enter(page, id, sound = false) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const person = newRecipient("Willow", "w");
  person.dressed = true;
  await page.goto("./");
  await page.evaluate(
    ({ key, person, muted }) =>
      localStorage.setItem(
        key,
        JSON.stringify({ people: [person], active: person.id, muted }),
      ),
    { key: KEY, person, muted: !sound },
  );
  await page.reload();
  await open(page, id);
  if (!sound) {
    await page.clock.install({ time: new Date("2026-12-25T12:00:00Z") });
    await page.clock.pauseAt(new Date("2026-12-25T12:00:01Z"));
  }
}
async function open(page, id) {
  await page.locator(".env-open").click();
  await page.locator(".folded-card").click();
  await page.locator("#visit").click();
  if (id !== "wardrobe") {
    await page.locator("#back").click();
    await page.locator("[data-door=" + id + "]").click();
  }
  await expect(
    page.locator(id === "wardrobe" ? "#wear" : "#start"),
  ).toBeVisible();
}
const click = (page, selector) => page.locator(selector).dispatchEvent("click");
const stats = (page) =>
  page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)).people[0].rounds,
    KEY,
  );

test("muted play, replay and zero scores persist per song, leaving does not finish a round", async ({
  page,
}) => {
  await enter(page, "ballet");
  const chooser = page.locator("#song");
  await expect(chooser.locator("option")).toHaveText(songs.map((s) => s.title));
  await chooser.selectOption("march");
  await click(page, "#start");
  await click(page, "#pause");
  await click(page, "#leave");
  expect(await stats(page)).toEqual({});
  await expect(page.locator("[data-door=post-office]")).toBeEnabled();
  await click(page, "[data-door=ballet]");
  for (const song of [songs[2], songs[1], songs[0]]) {
    await chooser.selectOption(song.id);
    await expect(page.locator("#personal")).toHaveText("30 seconds");
    await click(page, "#start");
    await expect(page.locator("audio")).toHaveCount(0);
    await expect(page.locator(".lane")).toHaveCount(4);
    await page.clock.fastForward(1530);
    if (song.id === "march") await page.keyboard.press("d");
    await page.clock.fastForward(28600);
    await expect(page.locator(".result-stats strong").last()).toHaveText(
      song.id === "march" ? "100" : "0",
    );
    if (song.id === "flowers") {
      expect((await stats(page)).ballet.plays).toBe(1);
      await click(page, "#next");
      await expect(page.locator("[data-door=post-office]")).toBeEnabled();
      await click(page, "[data-door=ballet]");
    } else {
      await click(page, "#again");
      await expect(chooser).toHaveValue(song.id);
      await expect(page.locator("#personal")).toContainText("Best score");
    }
  }
  await page.clock.resume();
  await page.reload();
  await open(page, "ballet");
  expect((await stats(page)).ballet.songs).toEqual({
    "sugar-plum": 0,
    march: 100,
    flowers: 0,
  });
  await chooser.selectOption("march");
  await expect(page.locator("#personal")).toContainText("Best score 100");
});

test("a successful Studio tap lights the hit line in just that lane and freezes on pause", async ({
  page,
}) => {
  await enter(page, "ballet");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await click(page, "#start");
  const first = songs[0].cues[0];
  const lane = page.locator(".lane").nth(first.lane);
  const light = lane.locator(".note-light");
  const spread = () =>
    light.locator(".rays").evaluate((node) => getComputedStyle(node).transform);
  await page.clock.fastForward(Math.round(first.at * 1000));
  await page.keyboard.press("dfjk"[(first.lane + 1) % 4]);
  await expect(page.locator(".note-light:visible")).toHaveCount(0);
  await lane.dispatchEvent("pointerdown", {
    button: 0,
    pointerType: "touch",
    pointerId: 1,
  });
  await expect(page.locator(".note-light:visible")).toHaveCount(1);
  await expect(light).toBeVisible();
  await expect(light).toHaveCSS("pointer-events", "none");
  const box = await lane.boundingBox(),
    star = await light.boundingBox();
  expect(
    Math.abs(box.y + box.height * 0.8 - star.y - star.height / 2),
  ).toBeLessThan(2);
  const before = await spread();
  await page.clock.runFor(125);
  const expanding = await spread();
  expect(expanding).not.toBe(before);
  await click(page, "#pause");
  await page.clock.fastForward(800);
  expect(await spread()).toBe(expanding);
  await click(page, "#resume");
  await page.clock.runFor(350);
  await expect(light).toBeHidden();
  await expect(page.locator("#points")).toHaveText("100");
});
test("wrong lanes, misses and early releases break a streak without ending play", async ({
  page,
}) => {
  await enter(page, "ballet");
  await click(page, "#start");
  const notes = songs[0].cues;
  let pos = 0;
  async function at(i) {
    const target = Math.round(1000 * notes[i].at);
    await page.clock.fastForward(target - pos);
    pos = target;
    return "dfjk"[notes[i].lane];
  }
  await page.keyboard.press(await at(0));
  await page.keyboard.press(await at(1));
  await expect(page.locator("#combo")).toHaveText("×2");
  await at(2);
  await page.keyboard.press("k");
  await expect(page.locator("#combo")).toHaveText("");
  await page.keyboard.press(await at(3));
  await expect(page.locator("#feedback")).toHaveText("A little longer");
  await expect(page.locator(".note-light:visible")).toHaveCount(0);
  await expect(page.locator("#points")).toHaveText("200");
  await page.keyboard.press(await at(4));
  await page.keyboard.press(await at(5));
  await expect(page.locator("#combo")).toHaveText("×2");
  await at(7);
  await expect(page.locator("#combo")).toHaveText("");
  await expect(page.locator("#points")).toHaveText("400");
});

test("music drives the line through seeks, pause and resume on all three recordings", async ({
  page,
}) => {
  await enter(page, "ballet", true);
  test.setTimeout(90000);
  for (const song of songs) {
    await page.locator("#song").selectOption(song.id);
    await page.locator("#start").click();
    const file = page.locator("audio");
    await expect
      .poll(() => file.evaluate((a) => a.currentTime), { timeout: 16000 })
      .toBeGreaterThan(0.1);
    expect(await file.evaluate((a) => a.duration)).toBeCloseTo(
      song.duration,
      1,
    );
    for (const i of [
      0,
      Math.floor(song.cues.length / 2),
      song.cues.length - 1,
    ]) {
      const cue = song.cues[i];
      // Freeze the media clock independently. The game must follow audio,
      // even when wall time has moved on by several frames.
      await file.evaluate(async (a, at) => {
        a.pause();
        await new Promise((resolve) => {
          a.onseeked = resolve;
          a.currentTime = at;
        });
      }, cue.at);
      const lane = page.locator(".lane").nth(cue.lane);
      const tile = lane.locator(".tile:visible").first();
      await expect
        .poll(() =>
          tile.evaluate((node) => {
            const parent = node.parentElement.getBoundingClientRect();
            return Math.abs(
              node.getBoundingClientRect().bottom -
                (parent.top + 0.8 * parent.height),
            );
          }),
        )
        .toBeLessThan(2);
      await page.locator("#pause").click();
      const saved = await file.evaluate((a) => a.currentTime);
      await page.waitForTimeout(90);
      expect(await file.evaluate((a) => a.currentTime)).toBe(saved);
      await page.locator("#resume").click();
      await expect
        .poll(() => file.evaluate((a) => a.currentTime))
        .toBeGreaterThan(saved);
    }
    await expect(page.locator("#again")).toBeVisible();
    await page.locator("#again").click();
  }
});

async function swipe(page, points, action = "pointerup") {
  const area = page.locator("#arena");
  async function send(type, [clientX, clientY]) {
    await area.dispatchEvent(type, {
      clientX,
      clientY,
      button: 0,
      pointerId: 7,
      isPrimary: true,
      pointerType: "touch",
    });
  }
  await send("pointerdown", points[0]);
  for (const p of points.slice(1)) await send("pointermove", p);
  if (action) await send(action, points.at(-1));
}
async function center(node) {
  const { x, y, width, height } = await node.boundingBox();
  return [x + width / 2, y + height / 2, width * 0.55];
}

test("one fast touch cuts two treats once, leaves a fading trail, and misses reset the combo", async ({
  page,
}) => {
  await enter(page, "dojang");
  await click(page, "#start");
  await page.clock.fastForward(1100);
  const [x, y, r] = await center(page.locator(".treat").first());
  const [right] = await center(page.locator(".treat").last());
  const opaque = () =>
    page.locator("#targets canvas").evaluate((node) =>
      node
        .getContext("2d")
        .getImageData(0, 0, node.width, node.height)
        .data.some((v) => v > 0),
    );
  await swipe(page, [
    [x - r, y],
    [right + r, y],
    [x - r, y],
  ]);
  await expect(page.locator("#points")).toHaveText("125");
  await expect(page.locator("#combo")).toHaveText("×2");
  await expect(page.locator(".treat")).toHaveCount(0);
  await page.clock.runFor(90);
  expect(await opaque()).toBe(true);
  await page.clock.fastForward(850);
  expect(await opaque()).toBe(false);
  await page.clock.fastForward(3000);
  await expect(page.locator("#combo")).toHaveText("");
  await expect(page.locator("#points")).toHaveText("125");
});

for (const direction of [1, -1, 0])
  test(
    "a curved swipe through the marked mint " +
      (direction === 1
        ? "follows the line"
        : direction === -1
          ? "earns the reverse bonus"
          : "scores across the line"),
    async ({ page }) => {
      await enter(page, "dojang");
      await click(page, "#start");
      await page.clock.fastForward(3400);
      const [x, y, r] = await center(page.locator(".treat[data-line='0']"));
      const dx = direction * r,
        dy = direction ? 0 : r;
      await swipe(page, [
        [x - dx + dy * 0.6, y - dy - dx * 0.6],
        [x - dx, y - dy],
        [x + dx, y + dy],
      ]);
      await expect(page.locator("#points")).toHaveText(direction ? "75" : "50");
    },
  );

test("a stationary touch, cancellation and pause cannot carry a swipe into another treat", async ({
  page,
}) => {
  await enter(page, "dojang");
  await click(page, "#start");
  await page.clock.fastForward(1100);
  const [x, y, r] = await center(page.locator(".treat").first());
  const area = page.locator("#arena");
  const move = () =>
    area.dispatchEvent("pointermove", {
      pointerId: 7,
      clientX: x + r,
      clientY: y,
    });
  await swipe(page, [
    [x, y],
    [x, y],
  ]);
  await swipe(page, [[x - r, y]], "pointercancel");
  await move();
  await swipe(page, [[x - r, y]], null);
  await click(page, "#pause");
  await click(page, "#resume");
  await move();
  await expect(page.locator("#points")).toHaveText("0");
  await swipe(page, [
    [x - r, y],
    [x + r, y],
  ]);
  await expect(page.locator("#points")).toHaveText("50");
});

test("touch holds survive a pause when the same ribbon is picked back up", async ({
  page,
}) => {
  await enter(page, "ballet");
  await click(page, "#start");
  const note = songs[0].cues.find((c) => c.hold);
  const key = page.locator(".lane").nth(note.lane);
  const down = () =>
    key.dispatchEvent("pointerdown", {
      pointerType: "touch",
      pointerId: 4,
      isPrimary: true,
      button: 0,
    });
  await page.clock.fastForward(Math.round(note.at * 1000));
  await down();
  const light = key.locator(".note-light");
  await expect(light).toBeVisible();
  const state = () => light.evaluate((el) => el.style.cssText);
  const startLight = await state();
  await page.clock.runFor(145);
  expect(await state()).toBe(startLight); // Reduced motion keeps a static glow.
  await click(page, "#pause");
  await page.clock.fastForward(4500);
  await expect(page.locator("#points")).toHaveText("0");
  await click(page, "#resume");
  await down();
  await page.clock.fastForward(365);
  await expect(light).toBeVisible();
  await expect(key).toHaveClass(/holding/);
  await page.clock.fastForward(235);
  await expect(page.locator("#points")).toHaveText("150");
  await expect(key).not.toHaveClass(/holding/);
  await expect(light).toBeVisible();
  await page.clock.fastForward(450);
  await expect(light).toBeHidden();
});

test("a treat rising through a fading swipe cannot score", async ({ page }) => {
  await enter(page, "dojang");
  await click(page, "#start");
  const { x, y, width, height } = await page.locator("#arena").boundingBox();
  const line = y + height * 0.84;
  await swipe(page, [
    [x + 10, line],
    [x + width - 10, line],
  ]);
  await page.clock.fastForward(170);
  const box = await page.locator(".treat").first().boundingBox();
  expect(box.y).toBeLessThan(line);
  expect(box.y + box.height).toBeGreaterThan(line);
  await expect(page.locator("#points")).toHaveText("0");
  await expect(page.locator(".treat")).toHaveCount(2);
});

test("a zero-score Dojo round goes to results and the Post Office returns to the map", async ({
  page,
}) => {
  await enter(page, "dojang");
  await click(page, "#start");
  await page.clock.fastForward(30500);
  await expect(page.locator(".letter-paper")).toHaveCount(0);
  await expect(page.locator(".result-stats strong").first()).toHaveText("0");
  await page.getByRole("button", { name: "Return to the village" }).click();
  await expect(page.locator("[data-door=dojang]")).toHaveClass(/lit/);
  await expect(page.locator("[data-door=ballet]")).not.toHaveClass(/lit/);
  await click(page, "[data-door=post-office]");
  await expect(page.locator(".letter-paper")).toContainText(
    "Merry Christmas, Willow!",
  );
  await page.getByRole("button", { name: "Continue playing" }).click();
  await click(page, "[data-door=ballet]");
  await expect(page.locator("#song")).toBeVisible();
  await page.clock.resume();
  await page.reload();
  await page.locator(".env-open").click();
  await page.locator(".folded-card").click();
  await page.locator("#visit").click();
  await page.locator("#back").click();
  await expect(page.locator("[data-door=post-office]")).toBeEnabled();
  expect(await stats(page)).toEqual({ dojang: { plays: 1, best: 0 } });
});

test("a second thumb can tap while the first is down, without stealing a hold", async ({
  page,
}) => {
  await enter(page, "ballet");
  await click(page, "#start");
  let pos = 0;
  for (const [i, cue] of songs[0].cues.slice(0, 4).entries()) {
    const next = Math.round(cue.at * 1000);
    await page.clock.fastForward(next - pos);
    pos = next;
    await page
      .locator(".lane")
      .nth(cue.lane)
      .dispatchEvent("pointerdown", {
        pointerType: "touch",
        pointerId: i + 1,
        isPrimary: i === 0,
        button: 0,
      });
    if (i)
      await page
        .locator(".lane")
        .nth(songs[0].cues[i - 1].lane)
        .dispatchEvent("pointerup", {
          pointerType: "touch",
          pointerId: i,
        });
  }
  await page.clock.fastForward(700);
  await expect(page.locator("#points")).toHaveText("450");
  await expect(page.locator("#combo")).toHaveText("×4");
});

test("a stalled track can recover, then fall back to silent play from the same beat", async ({
  page,
}) => {
  await enter(page, "ballet", true);
  await page.clock.install({ time: new Date("2026-12-25T12:00:00Z") });
  await page.clock.pauseAt(new Date("2026-12-25T12:00:01Z"));
  // Simulate a mobile download that never rejects play() or fires error.
  await page.evaluate(() => {
    HTMLMediaElement.prototype.play = () => new Promise(() => {});
    Object.defineProperty(HTMLMediaElement.prototype, "currentTime", {
      writable: true,
      value: 0,
    });
  });
  await click(page, "#start");
  await page.clock.fastForward(900);
  await expect(page.locator("#feedback")).toHaveText("Loading music…");
  await page.locator("audio").evaluate((a) => {
    a.currentTime = 1.53;
  });
  await page.clock.fastForward(50);
  await expect(page.locator("#feedback")).toHaveText("");
  await page.keyboard.press("f");
  await click(page, "#pause");
  await page.clock.fastForward(10000);
  await click(page, "#resume");
  await expect(page.locator("audio")).toHaveAttribute("src", /sugar-plum/);
  await page.clock.fastForward(4100);
  await expect(page.locator("#feedback")).toHaveText("Music unavailable");
  await page.clock.fastForward(690);
  await page.keyboard.press("j");
  await expect(page.locator("#points")).toHaveText("200");
  await page.clock.fastForward(28000);
  await expect(page.locator(".result-stats")).toBeVisible();
  await click(page, "#again");
  await expect(page.locator("#mute")).toHaveAttribute("aria-pressed", "true");
});

test("selecting the current recipient keeps a paused round and its score", async ({
  page,
}) => {
  await enter(page, "ballet");
  await click(page, "#start");
  await page.clock.fastForward(1530);
  await page.keyboard.press("f");
  await click(page, "#menu");
  await page.clock.fastForward(31000);
  await click(page, ".profile-list [aria-current=true]");
  await expect(page.locator("#resume")).toBeVisible();
  await expect(page.locator("#arena")).toHaveAttribute("inert", "");
  await click(page, "#resume");
  await page.clock.fastForward(690);
  await page.keyboard.press("j");
  await expect(page.locator("#points")).toHaveText("200");
});

test("finishing a round in a stale tab keeps newer scores, outfits and recipients", async ({
  page,
  context,
}) => {
  await enter(page, "ballet");
  await click(page, "#start");
  await click(page, "#pause");
  const other = await context.newPage();
  await other.emulateMedia({ reducedMotion: "reduce" });
  await other.goto("./");
  await open(other, "wardrobe");
  await click(other, 'button[data-field="top"]');
  await other.getByRole("button", { name: "Star tee", exact: true }).click();
  await click(other, "#wear");
  await click(other, "[data-door=ballet]");
  await click(other, "#start");
  await other.clock.fastForward(1530);
  await other.keyboard.press("f");
  await other.clock.fastForward(30000);
  await click(other, "#menu");
  await click(other, "#new-profile");
  await other.locator("#first-name").fill("Ash");
  await click(other, "form .primary");
  await expect(other.locator(".address")).toContainText("Ash");
  await other.close();
  await page.bringToFront();
  await click(page, "#resume");
  await page.clock.fastForward(31000);
  await expect(page.locator(".result-stats strong").last()).toHaveText("100");
  const records = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)).people,
    KEY,
  );
  expect(records.map((p) => p.name)).toEqual(["Willow", "Ash"]);
  expect(records[0].rounds.ballet).toEqual({
    plays: 2,
    best: 100,
    songs: { "sugar-plum": 100 },
  });
  expect(records[0].look.top).toBe(3);
  expect(records[1].rounds).toEqual({});
});

test("the play area and controls stay on screen after rotating the phone", async ({
  page,
}) => {
  await enter(page, "ballet");
  await click(page, "#start");
  const lane = page.locator(".lane").nth(1);
  for (const viewport of [
    { width: 390, height: 664 },
    { width: 844, height: 390 },
    { width: 320, height: 568 },
  ]) {
    await page.setViewportSize(viewport);
    await expect
      .poll(() =>
        page.evaluate(() => {
          const inside = (node) => {
            const box = node.getBoundingClientRect();
            return (
              box.left >= -1 &&
              box.top >= -1 &&
              box.right <= innerWidth + 1 &&
              box.bottom <= innerHeight + 1
            );
          };
          return (
            [...document.querySelectorAll("#arena,#pause,.lane")].every(
              inside,
            ) &&
            [...document.querySelectorAll(".lane")].every((lane) => {
              const { x, y, width, height } = lane.getBoundingClientRect();
              return lane.contains(
                document.elementFromPoint(x + width / 2, y + height * 0.8),
              );
            })
          );
        }),
      )
      .toBe(true);
  }
  await page.clock.fastForward(1530);
  await lane.dispatchEvent("pointerdown", {
    isPrimary: true,
    pointerId: 1,
    button: 0,
  });
  await expect(page.locator("#points")).toHaveText("100");
});
