import { test, expect } from "@playwright/test";
import { KEY, newRecipient, defaultLook } from "../site/js/rules.js";

test("a returning recipient can edit four independent appearance settings", async ({
  page,
}) => {
  const river = newRecipient("River", "a"),
    ash = newRecipient("Ash", "b");
  river.dressed = true;
  river.look = { skin: 3, hair: 2, top: 2, bottom: 2, feet: 1, accessory: 3 };
  river.rounds = { dojang: { plays: 2, best: 70 } };
  await page.addInitScript(
    ({ key, people }) => {
      if (!localStorage.getItem(key))
        localStorage.setItem(
          key,
          JSON.stringify({ active: "a", people, muted: false }),
        );
    },
    { key: KEY, people: [river, ash] },
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  const button = (name) => page.getByRole("button", { name, exact: true });
  async function visitWardrobe(name) {
    for (const label of [
      "Open envelope for " + name,
      "Open holiday card",
      "Wardrobe",
    ])
      await button(label).click();
  }
  const choices = page.getByRole("group", { name: "Choices" });
  const choice = (name) => choices.getByRole("button", { name, exact: true });
  async function selected(field, value) {
    await button(field).click();
    await expect(choice(value)).toHaveAttribute("aria-pressed", "true");
  }
  await visitWardrobe("River");
  await selected("Hair style", "Cropped");
  await selected("Hair color", "Chestnut");
  for (const [field, value] of [
    ["Hair color", "Strawberry blonde"],
    ["Skin tone", "Espresso"],
    ["Eye color", "Green"],
    ["Hair style", "Coils"],
  ]) {
    await button(field).click();
    await choice(value).click();
  }
  await selected("Hair color", "Strawberry blonde");
  await choice("Blue").click();
  await choice("Teal").click();
  await selected("Top", "Dojang jacket");
  await button("Enter the village").click();
  const getPeople = () =>
    page.evaluate((key) => JSON.parse(localStorage.getItem(key)).people, KEY);
  const [updated, other] = await getPeople();
  expect(updated).toEqual({
    ...river,
    look: { ...river.look, skin: 4, eye: 2, hair: 3, hairColor: 5 },
  });
  expect(other).toEqual(ash);
  for (const [door, pose] of [
    ["ballet", "dance"],
    ["dojang", "kick"],
  ]) {
    await page.locator(`[data-door="${door}"]`).click();
    const doll = page.locator(".intro-stage .doll");
    await expect(doll).toHaveAttribute("data-painted", "true");
    const matches = await doll.evaluate(
      async (shown, { look, pose }) => {
        const { avatar } = await import(
          new URL("js/art.js?v=atelier", document.baseURI)
        );
        const expected = document.createElement("canvas");
        expected.style.cssText = `position:fixed;left:-10000px;width:${shown.clientWidth}px`;
        document.body.append(expected);
        await avatar(expected, look, pose);
        const same = shown.toDataURL() === expected.toDataURL();
        expected.remove();
        return same;
      },
      { look: updated.look, pose },
    );
    expect(matches).toBe(true);
    await page.locator("#back").click();
  }

  await page.reload();
  await visitWardrobe("River");
  await selected("Hair color", "Teal");
  await button("Recipients").click();
  await button("Ash").click();
  await visitWardrobe("Ash");
  await selected("Hair style", "Loose waves");
  await selected("Eye color", "Brown");
});

test("hair registers to one face, and clothing covers the same joints in every pose", async ({
  page,
}) => {
  await page.goto("./");
  const issues = await page.evaluate(async (start) => {
    const { avatar } = await import(
      new URL("js/art.js?v=atelier", document.baseURI)
    );
    const c = document.createElement("canvas");
    c.style.width = "160px";
    document.body.append(c);
    const ctx = c.getContext("2d", { willReadFrequently: true });
    async function paint(look, pose = "stand") {
      await avatar(c, { ...start, ...look }, pose);
      return ctx.getImageData(0, 0, c.width, c.height);
    }
    function compare(a, b, area) {
      let different = 0;
      const ratio = c.width / 160;
      for (
        let y = Math.ceil(area[1] * ratio);
        y < Math.floor(area[3] * ratio);
        y++
      )
        for (
          let x = Math.ceil(area[0] * ratio);
          x < Math.floor(area[2] * ratio);
          x++
        ) {
          const p = (y * c.width + x) * 4;
          if (
            a.data[p] !== b.data[p] ||
            a.data[p + 1] !== b.data[p + 1] ||
            a.data[p + 2] !== b.data[p + 2] ||
            a.data[p + 3] !== b.data[p + 3]
          )
            different++;
        }
      return different;
    }
    const issues = [],
      original = await paint({}),
      face = [76.5, 48, 83.5, 59];
    for (let hair = 0; hair < 4; hair++) {
      const look = await paint({ hair });
      if (compare(original, look, face))
        issues.push("face shifted under style " + hair);
      if (hair && !compare(original, look, [55, 15, 104, 41]))
        issues.push("missing hairstyle " + hair);
    }
    const green = await paint({ eye: 2 }),
      dyed = await paint({ hairColor: 5 });
    if (!compare(green, original, [70, 43, 90, 49]))
      issues.push("iris unchanged");
    if (compare(green, original, [55, 15, 105, 40]))
      issues.push("eye changed hair");
    if (!compare(dyed, original, [60, 18, 100, 40]))
      issues.push("hair dye missing");
    if (
      [[72, 45, 75, 47.5], [85, 45, 88, 47.5], face].some((area) =>
        compare(dyed, original, area),
      )
    )
      issues.push("dye changed eyes or face");
    for (const pose of ["stand", "dance", "kick", "bow"]) {
      for (let top = 0; top < 4; top++)
        for (let bottom = 0; bottom < 3; bottom++) {
          const look = { top, bottom, feet: 1 };
          const a = await paint({ ...look, skin: 0 }, pose),
            b = await paint({ ...look, skin: 4 }, pose);
          const area = pose === "bow" ? [85, 122, 88, 129] : [74, 101, 86, 130];
          if (compare(a, b, area))
            issues.push("exposed waist " + [pose, top, bottom]);
          const k = c.width / 160;
          const samples =
            pose === "bow"
              ? [
                  [86, 122],
                  [86, 128],
                ]
              : [
                  [77, 104],
                  [83, 110],
                  [80, 116],
                  [77, 123],
                  [81, 129],
                ];
          if (
            samples.some(
              ([x, y]) =>
                a.data[
                  4 * (Math.floor(y * k) * c.width + Math.floor(x * k)) + 3
                ] < 245,
            )
          )
            issues.push("open waist " + [pose, top, bottom]);
          if (bottom === 2 && compare(a, b, [20, 139, 155, 228]))
            issues.push("bare leg under trousers " + pose);
        }
    }
    c.remove();
    return issues;
  }, defaultLook);
  expect(issues).toEqual([]);
});
