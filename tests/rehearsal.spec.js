import { test, expect } from "@playwright/test";
import { KEY, newRecipient } from "../site/js/rules.js";
import { outfits } from "../site/js/wardrobe.js";
const snap = (canvas) => canvas.evaluate((c) => c.toDataURL());

const capturePixels = (canvas) =>
  canvas.evaluateHandle((c) =>
    c.getContext("2d").getImageData(0, 0, c.width, c.height),
  );
function changedFraction(canvas, reference) {
  return canvas.evaluate((c, before) => {
    if (c.width !== before.width || c.height !== before.height) return 1;
    const after = c.getContext("2d").getImageData(0, 0, c.width, c.height);
    let changed = 0;
    for (let i = 0; i < after.data.length; i += 4) {
      for (let channel = i; channel < i + 4; channel++) {
        // WebKit can round edge pixels differently when repainting the same pose.
        if (Math.abs(after.data[channel] - before.data[channel]) > 8) {
          changed++;
          break;
        }
      }
    }
    return changed / (c.width * c.height);
  }, reference);
}

test("rehearsal links can be scrubbed and replayed without creating a recipient", async ({
  page,
}) => {
  const faults = [];
  page.on("pageerror", (e) => faults.push(e.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [move, next] of [
    ["ballet", "Dojo kick"],
    ["dojang", "Ballet arm rise"],
  ]) {
    await page.goto("./?rehearsal=" + move);
    const doll = page.locator(".doll"),
      slider = page.getByRole("slider"),
      play = page.locator("#play-move");
    await expect(play).toBeEnabled();
    const resting = await capturePixels(doll);
    await slider.fill("510");
    expect(await changedFraction(doll, resting)).toBeGreaterThan(0.001);
    const middle = await capturePixels(doll);
    await slider.fill("626");
    expect(await changedFraction(doll, middle)).toBeGreaterThan(0.001);
    await slider.fill("1000");
    expect(await changedFraction(doll, resting)).toBeLessThan(0.0001);
    await middle.dispose();
    await resting.dispose();
    await expect(play).toHaveText("Replay");
    await play.click();
    await expect(play).toHaveText("Pause");
    await play.click();
    const paused = await slider.inputValue();
    await page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        ),
    );
    await expect(slider).toHaveValue(paused);
    await page.getByRole("button", { name: next }).click();
    await expect(slider).toHaveValue("0");
    expect(
      await page.evaluate((key) => localStorage.getItem(key), KEY),
    ).toBeNull();
    await page.getByRole("button", { name: "Holiday card" }).click();
    await expect(
      page.getByRole("heading", { name: "Who are you?" }),
    ).toBeVisible();
  }
  expect(faults).toEqual([]);
});
test("both combo previews can seek backwards through the jump, land and replay", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./?rehearsal=ballet-combo");
  const doll = page.locator(".rehearsal-stage canvas"),
    slider = page.getByRole("slider");
  for (const [name, peak] of [
    ["Ballet combo", "470"],
    ["Dojo combo", "563"],
  ]) {
    const button = page.getByRole("button", { name, exact: true });
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(slider).toBeEnabled();
    const idle = await capturePixels(doll);
    await slider.fill(peak);
    const airborne = await capturePixels(doll);
    expect(await changedFraction(doll, idle)).toBeGreaterThan(0.01);
    await slider.fill("1000");
    expect(await changedFraction(doll, idle)).toBeLessThan(0.0001);
    await slider.fill(peak);
    expect(await changedFraction(doll, airborne)).toBeLessThan(0.0001);
    await idle.dispose();
    await airborne.dispose();
    await page.locator("#play-move").click();
    await expect(page.locator("#play-move")).toHaveText("Pause");
    await page.locator("#play-move").click();
  }
});

for (const [id, preset] of [
  ["ballet", 5],
  ["dojang", 1],
])
  test(
    id + " uses the shared rig during scored gameplay and freezes on pause",
    async ({ page }) => {
      const person = newRecipient("Aspen", "a");
      person.dressed = true;
      Object.assign(person.look, outfits[preset].pieces, {
        bottom: 2,
        accessories: ["wire-glasses", "stud-cuff"],
      });
      await page.addInitScript(
        ({ key, person }) =>
          localStorage.setItem(
            key,
            JSON.stringify({
              people: [person],
              active: person.id,
              muted: true,
            }),
          ),
        { key: KEY, person },
      );
      await page.goto("./");
      await page.emulateMedia({ reducedMotion: "reduce" });
      for (const name of [
        "Open envelope for Aspen",
        "Open holiday card",
        "Tap to enter the Christmas village",
        "Enter the village",
      ])
        await page.getByRole("button", { name, exact: true }).click();
      await page.locator("[data-door=" + id + "]").click();
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.clock.install({ time: new Date("2026-12-25T12:00:00Z") });
      await page.clock.pauseAt(new Date("2026-12-25T12:00:01Z"));
      await page.locator("#start").dispatchEvent("click");
      const doll = page.locator("#arena .doll");
      await expect(doll).toHaveAttribute("data-painted", "true");
      await page.clock.runFor(id === "ballet" ? 1530 : 1000);
      const idle = await snap(doll);
      if (id === "ballet")
        await page
          .locator(".lane")
          .nth(1)
          .dispatchEvent("keydown", { key: "Enter" });
      else
        await page
          .locator(".treat")
          .first()
          .dispatchEvent("keydown", { key: "ArrowRight" });
      await expect(page.locator("#points")).not.toHaveText("0");
      await page.clock.runFor(160);
      const mid = await snap(doll);
      expect(mid).not.toBe(idle);
      await page.clock.runFor(155);
      expect(await snap(doll)).not.toBe(mid);
      await page.locator("#pause").dispatchEvent("click");
      const still = await snap(doll);
      await page.clock.runFor(160);
      expect(await snap(doll)).toBe(still);
      await page.locator("#resume").dispatchEvent("click");
      await page.clock.runFor(110);
      expect(await snap(doll)).not.toBe(still);
    },
  );

test("each front collar covers the lower neck throughout its clip", async ({
  page,
}) => {
  await page.goto("./");
  const issues = await page.evaluate(async () => {
    const { prepareAvatar, frameWidth, frameInset } =
        await import("./js/art.js?v=encore"),
      { sampleMotion } = await import("./js/rig.js"),
      { outfits } = await import("./js/wardrobe.js"),
      { defaultLook } = await import("./js/rules.js?v=encore");
    const issues = [];
    for (const [name, id] of [
      ["ballet", 0],
      ["dojang", 2],
    ]) {
      const pairs = await Promise.all(
        [0, 4].map(async (skin) => {
          const canvas = document.createElement("canvas");
          canvas.style.width = "320px";
          document.body.append(canvas);
          return [
            canvas,
            await prepareAvatar(canvas, {
              ...defaultLook,
              ...outfits[id].pieces,
              skin,
            }),
          ];
        }),
      );
      for (const t of [0, 0.16, 0.34, 0.46, 0.61, 0.78, 0.9, 1]) {
        const m = sampleMotion(name, t),
          angle = (m.chest * Math.PI) / 180;
        const swatches = pairs.map(([canvas, figure]) => {
          figure.draw(m);
          const ctx = canvas.getContext("2d"),
            scale = canvas.width / frameWidth;
          return [64.8, 78].map((y) => {
            const px = Math.floor(
                (frameInset + 80 - Math.sin(angle) * (y - 110)) * scale,
              ),
              py = Math.floor((110 + Math.cos(angle) * (y - 110)) * scale);
            return [...ctx.getImageData(px, py, 1, 1).data];
          });
        });
        const [[skinA, clothA], [skinB, clothB]] = swatches;
        if (
          skinA[3] < 250 ||
          skinB[3] < 250 ||
          Math.abs(skinA[0] - skinB[0]) < 30
        )
          issues.push([name, t, "opening"]);
        if (clothA[3] < 245 || clothA.join() !== clothB.join())
          issues.push([name, t, "front"]);
      }
      pairs.forEach(([c]) => c.remove());
    }
    return issues;
  });
  expect(issues).toEqual([]);
});

test("every top and bottom covers its moving seams and every shoe fits inside the kick frame", async ({
  page,
}) => {
  await page.goto("./");
  const faults = await page.evaluate(async () => {
    const { prepareAvatar, frameWidth, frameInset } =
        await import("./js/art.js?v=encore"),
      { sampleMotion, skeleton } = await import("./js/rig.js?v=leap"),
      { clothes } = await import("./js/wardrobe.js?v=encore"),
      { defaultLook } = await import("./js/rules.js?v=encore");
    const canvas = document.createElement("canvas");
    canvas.style.width = "200px";
    document.body.append(canvas);
    const c = canvas.getContext("2d", { willReadFrequently: true }),
      issues = [];
    const turn = ([x, y], angle) => [
      80 + (x - 80) * Math.cos(angle) - (y - 110) * Math.sin(angle),
      110 + (x - 80) * Math.sin(angle) + (y - 110) * Math.cos(angle),
    ];
    for (let i = 0; i < clothes.top.length; i++) {
      const rig = await prepareAvatar(canvas, {
        ...defaultLook,
        top: i,
        bottom: i % clothes.bottom.length,
        feet: i % clothes.feet.length,
        skin: 4,
      });
      const k = canvas.width / frameWidth;
      for (const name of ["ballet", "dojang"]) {
        for (const t of [0, 0.13, 0.27, 0.33, 0.42, 0.51, 0.63, 0.77, 0.9]) {
          const m = sampleMotion(name, t),
            r = skeleton(m);
          rig.draw(m);
          const joints = r.arms.flatMap((arm) =>
            arm.bones.slice(0, 2).map((p) => turn(p, r.chest)),
          );
          // Cover the strip between each moving shoulder and the clavicle.
          // A pivot can remain opaque while the cloth on either side separates.
          const bridges = r.arms.flatMap(({ bones: [[sx, sy]] }) => {
            const clavicleX = sx < 80 ? 72 : 88;
            return [0.15, 0.4, 0.65, 0.8].flatMap((f) =>
              [0, 1.5].map((offset) =>
                turn(
                  [sx + (clavicleX - sx) * f, sy + (67 - sy) * f + offset],
                  r.chest,
                ),
              ),
            );
          });
          const points = [
            ...joints,
            ...bridges,
            ...r.legs.map((points) => points[1]),
            [78, 106],
            [82, 110],
            [80, 119],
          ];
          if (
            points.some(
              ([x, y]) =>
                c.getImageData(
                  Math.floor((x + frameInset) * k),
                  Math.floor(y * k),
                  1,
                  1,
                ).data[3] < 235,
            )
          )
            issues.push([name, t, i, "open seam"]);
          if (name === "dojang") {
            const edge = c.getImageData(
              canvas.width - 2,
              0,
              2,
              canvas.height,
            ).data;
            if (edge.some((alpha, n) => n % 4 === 3 && alpha > 30))
              issues.push([name, t, i, "cut-off shoe"]);
          }
        }
      }
    }
    canvas.remove();
    return issues;
  });
  expect(faults).toEqual([]);
});

test("bracelets stay visible over arm warmers and follow the moving wrists", async ({
  page,
}) => {
  await page.goto("./");
  const faults = await page.evaluate(async () => {
    const { prepareAvatar, frameWidth, frameInset } =
        await import("./js/art.js?v=encore"),
      { skeleton, sampleMotion } = await import("./js/rig.js?v=leap"),
      { defaultLook } = await import("./js/rules.js?v=encore");
    const pieces = [
      ["zipper-warmers"],
      ["zipper-warmers", "stud-cuff"],
      ["zipper-warmers", "friendship-beads"],
      ["zipper-warmers", "pop-cuff"],
    ];
    const figures = await Promise.all(
      pieces.map(async (accessories) => {
        const c = document.createElement("canvas");
        c.style.width = "324px";
        document.body.append(c);
        return {
          c,
          figure: await prepareAvatar(c, {
            ...defaultLook,
            top: 2,
            hair: 2,
            accessories,
          }),
        };
      }),
    );
    const failures = [];
    for (const name of ["ballet", "dojang"])
      for (const t of [0.15, 0.32, 0.64, 0.85]) {
        const m = sampleMotion(name, t),
          r = skeleton(m);
        const frames = figures.map(({ c, figure }) => {
          figure.draw(m);
          return c.getContext("2d").getImageData(0, 0, c.width, c.height);
        });
        const original = frames[0];
        for (const [i, frame] of frames.slice(1).entries()) {
          const [ax, ay] = r.arms[i === 0 ? 0 : 1].bones[2],
            x =
              80 +
              (ax - 80) * Math.cos(r.chest) -
              (ay - 110) * Math.sin(r.chest),
            y =
              110 +
              (ax - 80) * Math.sin(r.chest) +
              (ay - 110) * Math.cos(r.chest);
          const scale = original.width / frameWidth;
          let changed = 0,
            far = 0;
          for (let p = 0; p < original.data.length; p += 4) {
            // Compare visible color. Unpremultiplication magnifies tiny
            // rounding differences in translucent WebKit edge pixels.
            const difference = (channel) =>
              Math.abs(
                original.data[p + channel] * original.data[p + 3] -
                  frame.data[p + channel] * frame.data[p + 3],
              ) / 255;
            if (difference(0) + difference(1) + difference(2) < 18) continue;
            changed++;
            const px = (((p / 4) % original.width) + 0.5) / scale - frameInset,
              py = (Math.floor(p / 4 / original.width) + 0.5) / scale;
            if (Math.hypot(px - x, py - y) > 7) far++;
          }
          if (changed < 3 || far) failures.push([name, t, i, changed, far]);
        }
      }
    figures.forEach(({ c }) => c.remove());
    return failures;
  });
  expect(faults).toEqual([]);
});

test("combo gestures keep the costume, moving limbs and footwear inside the frame", async ({
  page,
}) => {
  await page.goto("./");
  const issues = await page.evaluate(async () => {
    const { prepareAvatar, frameInset, frameWidth } =
      await import("./js/art.js?v=encore");
    const { motionPlayer, skeleton } = await import("./js/rig.js?v=leap");
    const canvas = document.createElement("canvas");
    canvas.className = "airborne";
    canvas.style.width = 288 / Math.min(2, devicePixelRatio) + "px";
    document.body.append(canvas);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const issues = [];
    for (const [name, top, bottom, feet, outer, hair = 1] of [
      ["ballet", 13, 12, 0, "ribbon-bolero"],
      ["ballet", 8, 3, 3, "bat-cardigan"],
      ["dojang", 2, 6, 1, "patch-vest"],
      ["dojang", 2, 2, 6, null],
      ["ballet", 15, 14, 9, "bat-cardigan", 9],
      ["dojang", 14, 13, 8, "patch-vest", 12],
      ["dojang", 16, 15, 9, "ribbon-bolero", 10],
    ]) {
      const avatar = await prepareAvatar(canvas, {
        top,
        bottom,
        feet,
        hair,
        skin: 4,
        accessories: ["tiara", "star-pendant", "stud-cuff", outer].filter(
          Boolean,
        ),
      });
      const scale = canvas.width / frameWidth;
      const anim = motionPlayer(name);
      const step = name === "ballet" ? 0.51 : 0.8;
      for (let i = 0; i < 8; i++) {
        const start = i * step;
        anim.trigger(start, 0, i + 1);
        for (let j = 1; j <= 14; j++) {
          const motion = anim.value(start + (j * step) / 14);
          avatar.draw(motion);
          const rig = skeleton(motion);
          const joints = rig.arms.flatMap(({ bones }) =>
            bones
              .slice(0, 2)
              .map(([x, y]) => [
                80 +
                  (x - 80) * Math.cos(rig.chest) -
                  (y - 110) * Math.sin(rig.chest),
                110 +
                  (x - 80) * Math.sin(rig.chest) +
                  (y - 110) * Math.cos(rig.chest),
              ]),
          );
          joints.push(...rig.legs.map((leg) => leg[1]));
          const alpha = (x, y) =>
            ctx.getImageData(
              Math.floor((x + frameInset + rig.offset[0]) * scale),
              Math.floor((y + 16 + rig.offset[1]) * scale),
              1,
              1,
            ).data[3];
          if (joints.some(([x, y]) => alpha(x, y) < 215))
            issues.push([name, top, i, j, "joint"]);
          for (const [side, x, y, w, h] of [
            ["left", 0, 0, 2, canvas.height],
            ["right", canvas.width - 2, 0, 2, canvas.height],
            ["top", 0, 0, canvas.width, 2],
            ["bottom", 0, canvas.height - 2, canvas.width, 2],
          ]) {
            const edge = ctx.getImageData(x, y, w, h).data;
            if (edge.some((v, k) => k % 4 === 3 && v > 30))
              issues.push([name, top, i, j, side]);
          }
        }
      }
    }
    canvas.remove();
    return issues;
  });
  expect(issues).toEqual([]);
});
