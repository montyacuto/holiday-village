import { test, expect } from "@playwright/test";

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
  await expect(
    page.getByRole("button", { name: "Open holiday card" }),
  ).toContainText("Happy holidays,");
  await expect(page.locator(".map-door")).toHaveCount(0);
  const zoom = page.evaluate(
    () =>
      new Promise((resolve) => {
        const observer = new MutationObserver(() => {
          const scene = document.querySelector(".village-page");
          if (!scene) return;
          observer.disconnect();
          resolve(
            scene
              .getAnimations()
              .some((a) =>
                a.effect.getKeyframes().some((k) => k.inset || k.top),
              ),
          );
        });
        observer.observe(document.querySelector("#app"), {
          childList: true,
          subtree: true,
        });
      }),
  );
  await page.getByRole("button", { name: "Open holiday card" }).click();
  expect(await zoom).toBe(true);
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
