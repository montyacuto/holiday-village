import { test, expect } from "@playwright/test";
import { KEY, newRecipient } from "../site/js/rules.js";
import { outfits } from "../site/js/wardrobe.js";
const snap = (canvas) => canvas.evaluate((c) => c.toDataURL());

test("rehearsal links can be scrubbed and replayed without creating a recipient", async ({
  page,
}) => {
  const faults = [];
  page.on("pageerror", (e) => faults.push(e.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [move, next] of [
    ["ballet", "Dojang kick"],
    ["dojang", "Ballet arm rise"],
  ]) {
    await page.goto("./?rehearsal=" + move);
    const doll = page.locator(".doll"),
      slider = page.getByRole("slider"),
      play = page.locator("#play-move");
    await expect(play).toBeEnabled();
    const resting = await snap(doll);
    await slider.fill("510");
    const middle = await snap(doll);
    expect(middle).not.toBe(resting);
    await slider.fill("626");
    expect(await snap(doll)).not.toBe(middle);
    await slider.fill("1000");
    expect(await snap(doll)).toBe(resting);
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
for (const [id, preset] of [
  ["ballet", 0],
  ["dojang", 2],
])
  test(
    id + " uses the shared rig during scored gameplay and freezes on pause",
    async ({ page }) => {
      const person = newRecipient("Aspen", "a");
      person.dressed = true;
      Object.assign(person.look, outfits[preset].pieces);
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
      for (const name of ["Open envelope for Aspen", "Open holiday card"])
        await page.getByRole("button", { name, exact: true }).click();
      await page.locator("[data-door=" + id + "]").click();
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.clock.install({ time: new Date("2026-12-25T12:00:00Z") });
      await page.clock.pauseAt(new Date("2026-12-25T12:00:01Z"));
      await page.locator("#start").dispatchEvent("click");
      const doll = page.locator("#arena canvas");
      await expect(doll).toHaveAttribute("data-painted", "true");
      await page.clock.runFor(id === "ballet" ? 1530 : 30);
      const idle = await snap(doll);
      if (id === "ballet")
        await page
          .locator("#dance-key")
          .dispatchEvent("keydown", { key: "Enter" });
      else
        await page
          .locator(".pad")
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
    const { prepareAvatar } = await import("./js/art.js?v=rehearsal"),
      { sampleMotion } = await import("./js/rig.js"),
      { outfits } = await import("./js/wardrobe.js"),
      { defaultLook } = await import("./js/rules.js?v=rehearsal");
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
            scale = canvas.width / 160;
          return [64.8, 78].map((y) => {
            const px = Math.floor((80 - Math.sin(angle) * (y - 110)) * scale),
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
