import { test, expect } from "@playwright/test";

// Sample the rendered doll in rig coordinates. The wardrobe uses a wider backing
// canvas than the 160-unit figure and WebKit uses a different device scale.
test.beforeEach(async ({ page }) => {
  await page.goto("./");
  await page.evaluate(async () => {
    const version = new URL(document.querySelector("script[type=module]").src)
      .search;
    const { prepareAvatar, frameWidth, frameInset } = await import(
      "./js/art.js" + version
    );
    const { defaultLook } = await import("./js/rules.js" + version);
    const { clothes } = await import("./js/wardrobe.js" + version);
    const { sampleMotion, skeleton, motionPlayer } = await import(
      "./js/rig.js" + version
    );
    async function figure(look) {
      const canvas = document.createElement("canvas");
      canvas.style.cssText = "position:fixed;top:0;left:-2000px";
      canvas.style.width = 432 / Math.min(2, devicePixelRatio) + "px";
      document.body.append(canvas);
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      const avatar = await prepareAvatar(canvas, {
        ...defaultLook,
        hair: 2,
        ...look,
      });
      return (motion = "stand") => {
        avatar.draw(motion);
        return ctx.getImageData(0, 0, canvas.width, canvas.height);
      };
    }
    function index(slot, art) {
      const i = clothes[slot].findIndex((piece) => piece.art === art);
      if (i < 0) throw Error("Missing " + slot + " piece " + art);
      return i;
    }
    function pixel(frame, x, y) {
      const scale = frame.width / frameWidth;
      return (
        4 *
        (Math.floor(y * scale) * frame.width +
          Math.floor((x + frameInset) * scale))
      );
    }
    function delta(a, b, x, y) {
      const i = pixel(a, x, y);
      let difference = 0;
      for (let channel = 0; channel < 4; channel++) {
        difference = Math.max(
          difference,
          Math.abs(a.data[i + channel] - b.data[i + channel]),
        );
      }
      return difference;
    }
    function changed(a, b, x0, y0, x1, y1) {
      let count = 0;
      for (let y = y0; y <= y1; y += 0.5)
        for (let x = x0; x <= x1; x += 0.5) if (delta(a, b, x, y) > 15) count++;
      return count;
    }
    function chestPoint([x, y], angle) {
      return [
        80 + (x - 80) * Math.cos(angle) - (y - 110) * Math.sin(angle),
        110 + (x - 80) * Math.sin(angle) + (y - 110) * Math.cos(angle),
      ];
    }
    window.wardrobeProbe = {
      chestPoint,
      figure,
      index,
      pixel,
      delta,
      changed,
      clothes,
      sampleMotion,
      skeleton,
      motionPlayer,
    };
  });
});

test("each standing shoulder is continuous from the sleeve or upper arm to the body", async ({
  page,
}) => {
  const holes = await page.evaluate(async () => {
    const { figure, clothes, pixel } = window.wardrobeProbe;
    const result = [];
    for (let top = 0; top < clothes.top.length; top++) {
      const frame = (await figure({ top }))();
      const alpha = (x, y) => frame.data[pixel(frame, x, y) + 3];
      // Both sides are opaque but a patch of background shows between them.
      // Check above the armpit, where exposed skin and cloth form one silhouette.
      for (const side of [-1, 1]) {
        let found = false;
        for (let y = 67; y <= 73 && !found; y += 0.5) {
          for (let d = 10; d <= 21; d += 0.5) {
            const x = 80 + d * side;
            if (
              alpha(x, y) < 120 &&
              alpha(x - 3, y) > 235 &&
              alpha(x + 3, y) > 235
            ) {
              result.push([clothes.top[top].art, x, y]);
              found = true;
              break;
            }
          }
        }
      }
    }
    return result;
  });
  expect(holes).toEqual([]);
});

test("bodice straps sit on both shoulders and rise with the arms", async ({
  page,
}) => {
  const faults = await page.evaluate(async () => {
    const { figure, index, delta, pixel, sampleMotion, skeleton, chestPoint } =
      window.wardrobeProbe;
    const result = [];
    for (const art of [
      "fern-bodice",
      "gothic-bodice",
      "sugarplum-top",
      "lunar-bodice",
      "tartan-vest",
    ]) {
      const top = index("top", art);
      const light = await figure({ top, skin: 1 });
      const dark = await figure({ top, skin: 4 });
      for (const motion of [
        sampleMotion("ballet", 0),
        sampleMotion("ballet", 0.34),
        sampleMotion("ballet", 0.63),
        sampleMotion("dojang", 0.5),
      ]) {
        const a = light(motion),
          b = dark(motion);
        const { chest } = skeleton(motion);
        for (const side of [-1, 1]) {
          // Find the painted strap by excluding exposed skin, even when the
          // raised arm sits directly behind the top of the strap.
          const x = 80 + side * 12;
          let edge = 61;
          while (edge < 73) {
            const p = chestPoint([x, edge], chest);
            if (a.data[pixel(a, ...p) + 3] > 235 && delta(a, b, ...p) < 8)
              break;
            edge += 0.5;
          }
          const shoulder = 67 - motion.shoulderRise * 0.55;
          if (Math.abs(edge - shoulder) > 1.5)
            result.push([art, side, edge, shoulder]);
          const cap = chestPoint(
            [80 + side * 16.5, 72 - motion.shoulderRise],
            chest,
          );
          if (delta(a, b, ...cap) < 30) result.push([art, side, "hidden arm"]);
        }
      }
    }
    return result;
  });
  expect(faults).toEqual([]);
});

test("the denim hem covers both sides of every waistband on a tucked top", async ({
  page,
}) => {
  const faults = await page.evaluate(async () => {
    const {
      figure,
      clothes,
      index,
      delta,
      sampleMotion,
      skeleton,
      chestPoint,
    } = window.wardrobeProbe;
    const result = [];
    const top = index("top", "sugarplum-top");
    const worn = await Promise.all(
      clothes.bottom.map((_, bottom) =>
        figure({ top, bottom, accessories: ["patch-vest"] }),
      ),
    );
    for (const motion of [
      sampleMotion("ballet", 0),
      sampleMotion("ballet", 0.63),
      sampleMotion("dojang", 0.5),
    ]) {
      const frames = worn.map((draw) => draw(motion));
      const { chest } = skeleton(motion);
      for (const side of [-1, 1]) {
        const hem = chestPoint([80 + side * 10, 110.5], chest);
        for (const [i, frame] of frames.entries()) {
          if (delta(frames[0], frame, ...hem) > 10)
            result.push([clothes.bottom[i].art, side, "covered vest"]);
        }
      }
      // Inside the opening, changing bottoms must still change the waistband.
      if (
        delta(
          frames[index("bottom", "cargo-shorts")],
          frames[index("bottom", "dojo-pants")],
          80,
          112,
        ) < 40
      )
        result.push("hidden waistband");
    }
    return result;
  });
  expect(faults).toEqual([]);
});

test("changing the shirt cannot expose its sleeves through either knit", async ({
  page,
}) => {
  const faults = await page.evaluate(async () => {
    const {
      figure,
      index,
      pixel,
      changed,
      sampleMotion,
      chestPoint,
      skeleton,
    } = window.wardrobeProbe;
    const result = [];
    for (const outer of ["bat-cardigan", "ribbon-bolero"]) {
      const render = (art) =>
        figure({ top: index("top", art), accessories: [outer] });
      const base = await render("fern-bodice");
      const tops = [
        "wrap",
        "amethyst-bodice",
        "moth-tee",
        "guitar-tee",
        "jacket",
      ];
      const shirts = await Promise.all(tops.map(render));
      for (const pose of [
        "stand",
        sampleMotion("ballet", 0.34),
        "dance",
        "kick",
      ]) {
        const ref = base(pose);
        for (const [i, draw] of shirts.entries()) {
          const worn = draw(pose);
          if (
            changed(ref, worn, 37, 46, 55, 91) ||
            changed(ref, worn, 105, 46, 123, 91)
          )
            result.push([outer, tops[i], "protruding sleeve"]);
        }
        if (outer === "bat-cardigan" && typeof pose === "object") {
          for (const side of [-1, 1]) {
            for (let d = 16; d <= 23; d += 0.5) {
              const point = chestPoint(
                [80 + side * d, 83],
                skeleton(pose).chest,
              );
              if (ref.data[pixel(ref, ...point) + 3] < 220)
                result.push([side, d, "open underarm"]);
            }
          }
        }
      }
    }
    return result;
  });
  expect(faults).toEqual([]);
});

test("neck accessories wrap around the neck while the back edge stays behind skin", async ({
  page,
}) => {
  const layers = await page.evaluate(async () => {
    const { figure, index, changed } = window.wardrobeProbe;
    const look = { top: index("top", "fern-bodice") };
    const base = (await figure(look))();
    const counts = [];
    for (const art of ["star-pendant", "heart-lock", "web-collar", "scarf"]) {
      const worn = (await figure({ ...look, accessories: [art] }))();
      counts.push({
        art,
        left: changed(base, worn, 71, 61, 77.5, 68),
        right: changed(base, worn, 82.5, 61, 89, 68),
        nape: changed(base, worn, 79, 61.5, 81, 64),
        front: changed(base, worn, 74, 68, 85, 82),
      });
    }
    return counts;
  });
  for (const { art, left, right, nape, front } of layers) {
    expect(left, art).toBeGreaterThan(2);
    expect(right, art).toBeGreaterThan(2);
    expect(nape, art).toBe(0);
    expect(front, art).toBeGreaterThan(10);
  }
});

test("each open layer keeps the underlying top visible through the center front", async ({
  page,
}) => {
  const faults = await page.evaluate(async () => {
    const {
      figure,
      index,
      delta,
      changed,
      sampleMotion,
      skeleton,
      chestPoint,
    } = window.wardrobeProbe;
    const result = [];
    const lighter = { top: index("top", "frost-bodice") };
    const darker = { top: index("top", "moth-tee") };
    const base = await figure(darker);
    const otherBase = await figure(lighter);
    for (const art of ["patch-vest", "bat-cardigan", "ribbon-bolero"]) {
      const worn = await figure({ ...darker, accessories: [art] });
      const other = await figure({ ...lighter, accessories: [art] });
      for (const pose of [
        "stand",
        sampleMotion("ballet", 0.64),
        sampleMotion("dojang", 0.4),
      ]) {
        const plain = base(pose),
          under = otherBase(pose),
          front = worn(pose),
          alternate = other(pose);
        let showsBase = 0;
        for (let x = 74; x <= 85; x += 0.5)
          for (let y = 78; y <= 94; y += 0.5)
            if (
              delta(plain, under, x, y) > 35 &&
              delta(plain, front, x, y) < 6 &&
              delta(under, alternate, x, y) < 6
            )
              showsBase++;
        if (showsBase < 18 || changed(front, plain, 60, 68, 100, 96) < 50)
          result.push([art, showsBase]);
        if (pose !== "stand" && art !== "patch-vest") {
          const rig = skeleton(pose);
          for (const {
            bones: [shoulder, elbow],
          } of rig.arms) {
            const halfArm = shoulder.map((v, i) => (v + elbow[i]) / 2);
            const [x, y] = chestPoint(halfArm, rig.chest);
            if (changed(plain, front, x - 2, y - 2, x + 2, y + 2) < 7)
              result.push([art, "missing sleeve", x, y]);
          }
        }
      }
    }
    return result;
  });
  expect(faults).toEqual([]);
});

test("the arm and leg warmers follow both moving bones", async ({ page }) => {
  const faults = await page.evaluate(async () => {
    const { figure, index, delta, sampleMotion, skeleton, chestPoint } =
      window.wardrobeProbe;
    const look = {
      top: index("top", "fern-bodice"),
      bottom: index("bottom", "tulle"),
    };
    const bare = await figure(look);
    const equipped = await Promise.all(
      ["zipper-warmers", "striped-warmers"].map((art) =>
        figure({ ...look, accessories: [art] }),
      ),
    );
    const result = [];
    function nearSegment(x, y, [[ax, ay], [bx, by]]) {
      const dx = bx - ax,
        dy = by - ay;
      const t = Math.max(
        0,
        Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)),
      );
      return Math.hypot(x - ax - t * dx, y - ay - t * dy);
    }
    for (const clip of ["ballet", "dojang"])
      for (const t of [0, 0.34, 0.63, 0.81]) {
        const pose = sampleMotion(clip, t),
          rig = skeleton(pose);
        const arms = rig.arms.map(({ bones }) =>
          bones.slice(1).map((p) => chestPoint(p, rig.chest)),
        );
        const legs = rig.legs.map((bones) => bones.slice(1));
        const before = bare(pose);
        for (const [i, segments] of [arms, legs].entries()) {
          const after = equipped[i](pose);
          const on = [0, 0];
          let stray = 0;
          for (let y = 10; y <= 230; y++)
            for (let x = 0; x <= 184; x++) {
              if (delta(before, after, x, y) <= 24) continue;
              const distances = segments.map((line) => nearSegment(x, y, line));
              const nearest = distances[0] <= distances[1] ? 0 : 1;
              if (distances[nearest] <= 12) on[nearest]++;
              else stray++;
            }
          if (Math.min(...on) < 12 || stray > 2)
            result.push([clip, t, i, on, stray]);
        }
      }
    return result;
  });
  expect(faults).toEqual([]);
});

test("cargo hems cover the moving thighs and leave both shins bare", async ({
  page,
}) => {
  const failures = await page.evaluate(async () => {
    const { figure, index, delta, pixel, sampleMotion, skeleton } =
      window.wardrobeProbe;
    const bottom = index("bottom", "cargo-shorts");
    const compare = await Promise.all(
      [0, 4].map((skin) => figure({ bottom, skin })),
    );
    const result = [];
    for (const t of [0, 0.27, 0.34, 0.5, 0.71, 0.94]) {
      const pose = sampleMotion("dojang", t),
        rig = skeleton(pose);
      const [light, dark] = compare.map((draw) => draw(pose));
      for (const [i, [hip, knee, ankle]] of rig.legs.entries()) {
        const thigh = hip.map((v, j) => v + (knee[j] - v) * 0.35);
        const shin = knee.map((v, j) => v + (ankle[j] - v) * 0.5);
        if (
          light.data[pixel(light, ...thigh) + 3] < 240 ||
          delta(light, dark, ...thigh) > 10
        )
          result.push([t, i, "thigh"]);
        if (delta(light, dark, ...shin) < 20) result.push([t, i, "shin"]);
      }
    }
    return result;
  });
  expect(failures).toEqual([]);
});

test("earrings sit under long hair and the pearl pins move to the bun", async ({
  page,
}) => {
  const counts = await page.evaluate(async () => {
    const { figure, changed } = window.wardrobeProbe;
    const count = {};
    for (const [style, hair] of [
      ["waves", 0],
      ["bun", 1],
      ["crop", 2],
    ]) {
      const base = (await figure({ hair }))();
      const pins = (await figure({ hair, accessories: ["pearl-pins"] }))();
      const ears = (await figure({ hair, accessories: ["misfit-earrings"] }))();
      count[style] = {
        left: changed(base, ears, 63, 49, 72, 60),
        right: changed(base, ears, 88, 49, 97, 60),
        bun: changed(base, pins, 69, 18, 91, 31),
        temple: changed(base, pins, 58, 32, 75, 44),
      };
    }
    return count;
  });
  expect(counts.crop.left).toBeGreaterThan(6);
  expect(counts.crop.right).toBeGreaterThan(6);
  expect(counts.waves.left + counts.waves.right).toBeLessThan(
    counts.crop.left + counts.crop.right,
  );
  expect(counts.bun.bun).toBeGreaterThan(6);
  expect(counts.crop.temple).toBeGreaterThan(6);
});

test("the open vest leaves the moving sleeves intact just past each armhole", async ({
  page,
}) => {
  const issues = await page.evaluate(async () => {
    const { figure, index, delta, skeleton, sampleMotion, chestPoint, pixel } =
      window.wardrobeProbe;
    const issues = [];
    for (const art of ["guitar-tee", "jacket", "amethyst-bodice", "moth-tee"]) {
      const top = index("top", art);
      const normal = await figure({ top, skin: 4 });
      const vest = await figure({ top, skin: 4, accessories: ["patch-vest"] });
      for (const pose of [
        sampleMotion("ballet", 0),
        sampleMotion("ballet", 0.32),
        sampleMotion("ballet", 0.63),
        sampleMotion("dojang", 0.37),
      ]) {
        const plain = normal(pose),
          dressed = vest(pose);
        const rig = skeleton(pose);
        for (const {
          bones: [root, elbow],
        } of rig.arms) {
          const mid = chestPoint(
            root.map((v, i) => v + (elbow[i] - v) * 0.54),
            rig.chest,
          );
          if (
            delta(plain, dressed, ...mid) > 12 ||
            dressed.data[pixel(dressed, ...mid) + 3] < 200
          )
            issues.push([art, mid]);
        }
      }
    }
    return issues;
  });
  expect(issues).toEqual([]);
});

test("both long hems cover shoe uppers while toes stay visible kicking to either side", async ({
  page,
}) => {
  const issues = await page.evaluate(async () => {
    const {
      figure,
      index,
      clothes,
      delta,
      skeleton,
      sampleMotion,
      motionPlayer,
      pixel,
    } = window.wardrobeProbe;
    const kick = motionPlayer("dojang");
    kick.trigger(0);
    kick.trigger(1);
    const issues = [];
    for (const art of ["trousers", "dojo-pants"]) {
      const bottom = index("bottom", art);
      for (const warm of [false, true]) {
        const wardrobe = await Promise.all(
          clothes.feet.map((_, feet) =>
            figure({
              bottom,
              feet,
              skin: 4,
              accessories: warm ? ["striped-warmers"] : [],
            }),
          ),
        );
        for (const side of [0, 1]) {
          for (const t of side
            ? [0, 0.26, 0.36, 0.5, 0.86]
            : [0.09, 0.16, 0.19, 0.34]) {
            const motion = side ? sampleMotion("dojang", t) : kick.value(1 + t);
            const rig = skeleton(motion);
            const angle = rig.feet[side];
            const frames = wardrobe.map((render) => render(motion));
            const base = frames[index("feet", null)];
            const [, knee, ankle] = rig.legs[side].map((p) =>
              p.map((x, i) => x + rig.offset[i]),
            );
            const dir = Math.atan2(ankle[1] - knee[1], ankle[0] - knee[0]);
            for (const [i, frame] of frames.entries()) {
              const name = clothes.feet[i].name;
              // Boots and skates tuck the warmer higher. Compare the
              // same knit length so that the stripe phase also matches.
              const ref =
                warm &&
                ["boots", "figure-skate", "pearl-boots"].includes(
                  clothes.feet[i].art,
                )
                  ? frames[index("feet", "boots")]
                  : base;
              for (const dist of warm ? [16, 20] : [3, 5, 7, 9]) {
                const at = [
                  ankle[0] - Math.cos(dir) * dist,
                  ankle[1] - Math.sin(dir) * dist,
                ];
                if (delta(ref, frame, ...at) > 8)
                  issues.push([art, name, warm, side, t, "upper", dist]);
              }
              // A visible area near the toe changes with footwear. Rotation
              // here is the shoe angle, independent of the shin/cuff angle.
              let visible = 0;
              for (let u = 7; u < 16; u += 0.5)
                for (let v = 0; v < 11; v += 0.5) {
                  const x =
                    ankle[0] +
                    (side ? u : -u) * Math.cos(angle) -
                    v * Math.sin(angle);
                  const y =
                    ankle[1] +
                    (side ? u : -u) * Math.sin(angle) +
                    v * Math.cos(angle);
                  if (
                    frame.data[pixel(frame, x, y) + 3] > 160 &&
                    (frame === base || delta(base, frame, x, y) > 15)
                  )
                    visible++;
                }
              if (visible < 9)
                issues.push([art, name, warm, side, t, "toe", visible]);
            }
          }
        }
      }
    }
    return issues;
  });
  expect(issues).toEqual([]);
});

test("headbands reach both temples and leave both eyes clear with every hairstyle", async ({
  page,
}) => {
  const issues = await page.evaluate(async () => {
    const { changed, figure } = window.wardrobeProbe;
    const { closet } = await import("./js/rules.js");
    const issues = [];
    for (let hair = 0; hair < closet.hair.length; hair++) {
      const base = (await figure({ hair }))();
      for (const id of ["fern-band", "check-band"]) {
        const band = (await figure({ hair, accessories: [id] }))();
        if (
          changed(base, band, 60, 36, 69, 44) < 4 ||
          changed(base, band, 91, 36, 100, 44) < 4 ||
          changed(base, band, 74, 21, 86, 36) < 20 ||
          changed(base, band, 70, 44, 90, 49)
        )
          issues.push([id, hair]);
      }
    }
    return issues;
  });
  expect(issues).toEqual([]);
});
test("each new accessory is visible at its mounting point on a mixed look", async ({
  page,
}) => {
  const issues = await page.evaluate(async () => {
    const { figure, changed, index } = window.wardrobeProbe;
    const look = {
      top: index("top", "guitar-tee"),
      bottom: index("bottom", "zip-pleats"),
      hair: 2,
    };
    const areas = {
      "star-pins": [59, 32, 72, 42],
      "pop-bow": [59, 32, 72, 42],
      "cherry-glasses": [65, 40, 95, 52],
      "bolt-earring": [64, 50, 71, 61],
      "heart-lock": [76, 74, 84, 84],
      "plaid-pouch": [85, 109, 99, 126],
      "wing-pin": [84, 76, 95, 84],
    };
    const issues = [];
    for (const [art, box] of Object.entries(areas)) {
      const rest = [
        "check-band",
        "patch-vest",
        ...Object.keys(areas).filter(
          (id) => id !== art && !(id === "pop-bow" || id === "star-pins"),
        ),
      ];
      const base = (await figure({ ...look, accessories: rest }))();
      const worn = (await figure({ ...look, accessories: [...rest, art] }))();
      if (changed(base, worn, ...box) < 7) issues.push(art);
    }
    return issues;
  });
  expect(issues).toEqual([]);
});

test("hairlines frame both eyes without cutting through brows or cheeks", async ({
  page,
}) => {
  const issues = await page.evaluate(async () => {
    const { figure, changed, pixel } = window.wardrobeProbe;
    const { closet } = await import("./js/rules.js");
    const issues = [];
    const reference = (await figure({ hair: 2 }))();
    for (const [hair, name] of closet.hair.entries()) {
      const head = (await figure({ hair }))();
      for (const x of [73.5, 86.5]) {
        if (changed(reference, head, x - 3, 44, x + 3, 48))
          issues.push([name, x, "eye"]);
        if (changed(reference, head, x - 1, 40.5, x + 1, 42))
          issues.push([name, x, "brow"]);
        if (changed(reference, head, x - 1, 49, x + 1, 53))
          issues.push([name, x, "cheek"]);
      }
      for (let x = 70; x <= 90; x += 0.5)
        for (let y = 32; y <= 51; y += 0.5)
          if (head.data[pixel(head, x, y) + 3] < 230)
            issues.push([name, x, y, "gap"]);
    }
    return issues;
  });
  expect(issues).toEqual([]);
});
