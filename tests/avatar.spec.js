import { test, expect } from "@playwright/test";
import { clothes } from "../site/js/wardrobe.js";
import {
  KEY,
  newRecipient,
  defaultLook,
  normalizeLook,
} from "../site/js/rules.js";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.compareAvatars = (shown, other) => {
      if (shown.width !== other.width || shown.height !== other.height)
        throw new Error("Avatar dimensions differ");
      const pixels = (canvas) =>
        canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height)
          .data;
      const actual = pixels(shown);
      const reference = pixels(other);
      let total = 0,
        excess = 0,
        painted = 0;
      // A one-level rounding difference across a textured panel can
      // accumulate over many pixels. Bound the mean on painted pixels
      // only, and retain a separate strict budget for larger errors.
      // Compare premultiplied colors. Canvas readback divides RGB by
      // opacity, amplifying rounding at nearly transparent edges.
      for (let i = 0; i < actual.length; i += 4) {
        const a = actual[i + 3],
          b = reference[i + 3];
        if (!a && !b) continue;
        painted++;
        for (let channel = i; channel <= i + 3; channel++) {
          const delta =
            channel === i + 3
              ? Math.abs(a - b)
              : Math.abs(
                  Math.round((actual[channel] * a) / 255) -
                    Math.round((reference[channel] * b) / 255),
                );
          total += delta;
          excess += Math.max(0, delta - 2);
        }
      }
      return { mean: total / (4 * painted), excess };
    };
  });
});
function expectSameAvatar(dressed, detail) {
  expect(dressed.mean, detail).toBeLessThan(0.05);
  // Across the whole frame allow less than half of one opaque pixel's
  // alpha range beyond the rounding allowance.
  expect(dressed.excess, detail).toBeLessThan(128);
}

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
      "Tap to enter the Christmas village",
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
  await selected("Top", "Dojo jacket");
  await button("Enter the village").click();
  const getPeople = () =>
    page.evaluate((key) => JSON.parse(localStorage.getItem(key)).people, KEY);
  const [updated, other] = await getPeople();
  expect(updated).toEqual({
    ...river,
    look: {
      ...normalizeLook(river.look),
      skin: 4,
      eye: 2,
      hair: 3,
      hairColor: 5,
    },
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
          new URL("js/art.js?v=glint", document.baseURI)
        );
        const expected = document.createElement("canvas");
        expected.style.cssText = `position:fixed;left:-10000px;width:${shown.clientWidth}px`;
        document.body.append(expected);
        await avatar(expected, look, pose);
        const same = window.compareAvatars(shown, expected);
        expected.remove();
        return same;
      },
      { look: updated.look, pose },
    );
    expectSameAvatar(matches, door + " " + JSON.stringify(matches));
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
    const { avatar, frameWidth, frameInset } = await import(
      new URL("js/art.js?v=glint", document.baseURI)
    );
    const c = document.createElement("canvas");
    c.style.width = "160px";
    document.body.append(c);
    const ctx = c.getContext("2d", { willReadFrequently: true });
    async function paint(look, pose = "stand") {
      await avatar(c, { ...start, ...look }, pose);
      return ctx.getImageData(0, 0, c.width, c.height);
    }
    const { clothes } = await import(
      new URL("js/wardrobe.js", document.baseURI)
    );
    function compare(a, b, area) {
      let different = 0;
      const ratio = c.width / frameWidth;
      for (
        let y = Math.ceil(area[1] * ratio);
        y < Math.floor(area[3] * ratio);
        y++
      )
        for (
          let x = Math.ceil((area[0] + frameInset) * ratio);
          x < Math.floor((area[2] + frameInset) * ratio);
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
    const { closet } = await import("./js/rules.js");
    for (let hair = 0; hair < closet.hair.length; hair++) {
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
      for (let top = 0; top < clothes.top.length; top++)
        for (let bottom = 0; bottom < clothes.bottom.length; bottom++) {
          const look = { top, bottom, feet: 1 };
          const a = await paint({ ...look, skin: 0 }, pose),
            b = await paint({ ...look, skin: 4 }, pose);
          const area = pose === "bow" ? [85, 122, 88, 129] : [74, 101, 86, 130];
          if (compare(a, b, area))
            issues.push("exposed waist " + [pose, top, bottom]);
          const k = c.width / frameWidth;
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
                  4 *
                    (Math.floor(y * k) * c.width +
                      Math.floor((x + frameInset) * k)) +
                    3
                ] < 245,
            )
          )
            issues.push("open waist " + [pose, top, bottom]);
          if (
            clothes.bottom[bottom].trousers &&
            compare(a, b, [20, 139, 155, 228])
          )
            issues.push("bare leg under trousers " + pose);
        }
    }
    c.remove();
    return issues;
  }, defaultLook);
  expect(issues).toEqual([]);
});

test("outfits can be tried on, mixed with ballet pieces, and saved per recipient", async ({
  page,
}) => {
  const person = newRecipient("Sky", "s");
  Object.assign(person.look, { skin: 4, hair: 3, eye: 2, hairColor: 5 });
  person.dressed = true;
  person.rounds = { ballet: { plays: 3, best: 440 } };
  const other = newRecipient("Rue", "r");
  await page.addInitScript(
    ({ key, people }) => {
      if (!localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify({ people, active: "s" }));
    },
    { key: KEY, people: [person, other] },
  );
  const faults = [];
  page.on("pageerror", (e) => faults.push(e.message));
  page.on("response", (r) => {
    if (r.url().includes("/assets/print/") && r.status() >= 400)
      faults.push(r.url());
  });
  await page.setViewportSize({ width: 375, height: 667 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  const button = (name) => page.getByRole("button", { name, exact: true });
  const wear = async () => {
    for (const name of [
      "Open envelope for Sky",
      "Open holiday card",
      "Tap to enter the Christmas village",
    ])
      await button(name).click();
  };
  const parts = page.getByRole("group", { name: "Choices" });
  const choose = (name) => parts.getByRole("button", { name, exact: true });
  await wear();
  await button("Outfits").click();
  const clipped = await parts.getByRole("button").evaluateAll((cards) =>
    cards
      .filter((card) => {
        card.scrollIntoView({ block: "center" });
        const box = card.getBoundingClientRect();
        const preview = card.querySelector("canvas").getBoundingClientRect();
        const label = card.querySelector("span").getBoundingClientRect();
        const hit = document.elementFromPoint(
          box.left + box.width / 2,
          box.top + box.height / 2,
        );
        return (
          !card.contains(hit) ||
          preview.top < box.top - 1 ||
          preview.bottom > label.top + 1 ||
          label.bottom > box.bottom + 1
        );
      })
      .map((card) => card.textContent),
  );
  expect(clipped).toEqual([]);
  for (const [outfit, slot, piece] of [
    ["Skating dress", "Shoes", "Figure skates"],
    ["Winter princess", "Accessories", "Amethyst tiara"],
    ["Dojo uniform", "Bottoms", "Dojo trousers"],
    ["Midnight punk", "Top", "Moth tee"],
  ]) {
    await button("Outfits").click();
    await choose(outfit).click();
    await expect(choose(outfit)).toHaveAttribute("aria-pressed", "true");
    await button(slot).click();
    await expect(choose(piece)).toHaveAttribute("aria-pressed", "true");
  }
  await choose("Ballet wrap").click();
  await button("Try moves").click();
  await expect(
    page.getByRole("heading", { name: "Dress rehearsal" }),
  ).toBeVisible();
  await page.locator("#leave-rehearsal").click();
  await expect(choose("Ballet wrap")).toHaveAttribute("aria-pressed", "true");
  await button("Outfits").click();
  await expect(parts.locator("[aria-pressed=true]")).toHaveCount(0);
  await button("Enter the village").click();
  const [saved, untouched] = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)).people,
    KEY,
  );
  expect(saved).toEqual({
    ...person,
    look: {
      ...person.look,
      top: 0,
      bottom: 5,
      feet: 4,
      accessories: ["moon-bow"],
    },
  });
  expect(untouched).toEqual(other);
  await page.reload();
  await wear();
  for (const [slot, piece] of [
    ["Top", "Ballet wrap"],
    ["Bottoms", "Tartan pleats"],
    ["Shoes", "Platform Mary Janes"],
    ["Accessories", "Moon bow"],
  ]) {
    await button(slot).click();
    await expect(choose(piece)).toHaveAttribute("aria-pressed", "true");
    await expect
      .poll(() =>
        parts
          .locator("img")
          .evaluateAll((imgs) =>
            imgs.every((img) => img.complete && img.naturalWidth > 0),
          ),
      )
      .toBe(true);
  }
  expect(faults).toEqual([]);
});

test("layered accessories stay on the mixed outfit in both rehearsals and after reload", async ({
  page,
}) => {
  const returning = newRecipient("Piper", "p");
  returning.dressed = true;
  returning.look = {
    top: 1,
    bottom: 2,
    feet: 1,
    accessory: 3,
    skin: 3,
    hair: 2,
  };
  await page.addInitScript(
    ({ key, returning }) => {
      if (!localStorage.getItem(key))
        localStorage.setItem(
          key,
          JSON.stringify({ people: [returning], active: "p" }),
        );
    },
    { key: KEY, returning },
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  const button = (name) => page.getByRole("button", { name, exact: true });
  const enter = async () => {
    for (const name of [
      "Open envelope for Piper",
      "Open holiday card",
      "Tap to enter the Christmas village",
    ])
      await button(name).click();
  };
  await enter();
  const mirror = await page.locator(".mirror").boundingBox();
  const figure = await page.locator(".mirror canvas").boundingBox();
  expect(figure.y).toBeGreaterThanOrEqual(mirror.y);
  expect(figure.y + figure.height).toBeLessThanOrEqual(
    mirror.y + mirror.height + 1,
  );

  const top = clothes.top.findIndex((piece) => piece.art === "sugarplum-top");
  const bottom = clothes.bottom.findIndex(
    (piece) => piece.art === "cargo-shorts",
  );
  const feet = clothes.feet.findIndex(
    (piece) => piece.art === "checker-creepers",
  );
  for (const [category, piece] of [
    ["Top", clothes.top[top]],
    ["Bottoms", clothes.bottom[bottom]],
    ["Shoes", clothes.feet[feet]],
  ]) {
    await button(category).click();
    await button(piece.name).click();
  }
  await button("Accessories").click();
  await expect(button("Silver chain")).toHaveAttribute("aria-pressed", "true");
  for (const name of [
    "Amethyst tiara",
    "Moon bow",
    "Round glasses",
    "Studded cuff",
    "Friendship beads",
    "Amethyst brooch",
    "Starlight pendant",
    "Patchwork denim vest",
    "Zipper arm warmers",
    "Striped leg warmers",
    "Misfit earrings",
  ])
    await button(name).click();
  await button("Satin rose").click();
  await expect(button("Moon bow")).toHaveAttribute("aria-pressed", "false");
  await button("Amethyst brooch").click();
  await expect(button("Amethyst brooch")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await button("DIY gig pouch").click();
  await expect(button("Silver chain")).toHaveAttribute("aria-pressed", "false");
  const worn = [
    "gig-pouch",
    "tiara",
    "satin-rose",
    "wire-glasses",
    "stud-cuff",
    "friendship-beads",
    "star-pendant",
    "patch-vest",
    "zipper-warmers",
    "striped-warmers",
    "misfit-earrings",
  ];
  const look = {
    ...normalizeLook(returning.look),
    top,
    bottom,
    feet,
    accessories: worn,
  };
  await button("Try moves").click();
  for (const [title, id] of [
    ["Ballet arm rise", "ballet"],
    ["Dojo kick", "dojang"],
  ]) {
    await button(title).click();
    await page.getByRole("slider").fill("420");
    const comparison = await page.locator(".rehearsal .doll").evaluate(
      async (shown, { look, id }) => {
        const { prepareAvatar } = await import("./js/art.js?v=glint"),
          { sampleMotion } = await import("./js/rig.js?v=leap");
        const other = document.createElement("canvas");
        other.style.cssText = `position:absolute;left:-2000px;width:${shown.clientWidth}px`;
        document.body.append(other);
        const expected = await prepareAvatar(other, look);
        // Reproduce the initial pose and the scrub on the reference canvas.
        // WebKit can round a first paint differently from a repaint.
        expected.draw(sampleMotion(id, 0));
        expected.draw(sampleMotion(id, 0.42));
        const difference = () => window.compareAvatars(shown, other);
        const dressed = difference();
        // Control for sensitivity with one of the smallest accessories.
        const missing = await prepareAvatar(other, {
          ...look,
          accessories: look.accessories.filter((id) => id !== "stud-cuff"),
        });
        missing.draw(sampleMotion(id, 0.42));
        const noCuff = difference();
        other.remove();
        return {
          dressed,
          noCuff,
        };
      },
      { look, id },
    );
    const { dressed, noCuff } = comparison;
    const detail = id + " " + JSON.stringify(comparison);
    expectSameAvatar(dressed, detail);
    expect(noCuff.excess, detail).toBeGreaterThan(255);
  }
  await page.locator("#leave-rehearsal").click();
  await button("Enter the village").click();
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)).people[0].look.accessories,
      KEY,
    ),
  ).toEqual(worn);
  await page.reload();
  await enter();
  await button("Accessories").click();
  await expect(
    page.locator(".accessory-section [aria-pressed=true]"),
  ).toHaveCount(worn.length);
  await button("Clear all").click();
  await expect(
    page.locator(".accessory-section [aria-pressed=true]"),
  ).toHaveCount(0);
});

test("a new wardrobe sorts choices, clears old extras and restores a custom look", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  const button = (name) => page.getByRole("button", { name, exact: true });
  await page.locator("#first-name").fill("Winter");
  for (const sel of ["form .primary", ".env-open", ".folded-card", "#visit"])
    await page.locator(sel).click();
  const choices = page.getByRole("group", { name: "Choices" });
  for (const tab of ["Outfits", "Top", "Bottoms", "Shoes", "Accessories"]) {
    await button(tab).click();
    const groups =
      tab === "Accessories"
        ? await choices.getByRole("group").all()
        : [choices];
    expect(groups.length).toBeGreaterThan(0);
    for (const group of groups) {
      const cards = await group.locator("button").evaluateAll((buttons) =>
        buttons.map((button) => ({
          text: button.textContent,
          label: button.getAttribute("aria-label"),
          picture: !!button.querySelector("img,canvas"),
          height: button.offsetHeight,
          width: button.offsetWidth,
        })),
      );
      expect(cards.length).toBeGreaterThan(0);
      for (const item of cards) {
        expect(item.picture).toBe(true);
        expect(Math.min(item.width, item.height)).toBeGreaterThanOrEqual(44);
        if (tab === "Outfits") expect(item.text).toBeTruthy();
        else {
          expect(item.text).toBe("");
          expect(item.label).toBeTruthy();
        }
      }
      const names = cards.map((item) => item.label ?? item.text);
      expect(names).toEqual(
        [...names].sort((a, b) => a.localeCompare(b, "en")),
      );
      expect(names.join(" ")).not.toMatch(/Dobok|Taekwondo|undefined/);
      expect(new Set(names).size).toBe(names.length);
    }
  }
  await button("Skin tone").click();
  await expect(choices.locator("button span")).toHaveText([
    "Porcelain",
    "Golden",
    "Honey",
    "Umber",
    "Espresso",
  ]);
  await expect(button("Porcelain")).toHaveAttribute("aria-pressed", "true");
  for (const name of [
    "Hair color",
    "Light mousy brown",
    "Pink",
    "Hair style",
    "Long with bangs",
    "Outfits",
    "Pop punk",
    "Accessories",
    "Winged heart pin",
    "Outfits",
    "Dojo uniform",
    "Accessories",
  ])
    await button(name).click();
  await expect(choices.locator("[aria-pressed=true]")).toHaveCount(0);
  for (const name of [
    "Outfits",
    "Moonlace",
    "Accessories",
    "Pop star bow",
    "Cherry cat-eye glasses",
    "Tartan belt bag",
    "Shoes",
    "Pearl snow boots",
    "Enter the village",
  ])
    await button(name).click();
  const look = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)).people[0].look,
    KEY,
  );
  expect(look.accessories).toEqual([
    "heart-lock",
    "pop-bow",
    "cherry-glasses",
    "plaid-pouch",
  ]);
  expect(clothes.feet[look.feet].art).toBe("pearl-boots");
  await page.reload();
  for (const sel of [".env-open", ".folded-card", "#visit"])
    await page.locator(sel).click();
  for (const [tab, choice] of [
    ["Hair style", "Long with bangs"],
    ["Hair color", "Pink"],
    ["Accessories", "Tartan belt bag"],
    ["Shoes", "Pearl snow boots"],
  ]) {
    await button(tab).click();
    await expect(button(choice)).toHaveAttribute("aria-pressed", "true");
  }
});
