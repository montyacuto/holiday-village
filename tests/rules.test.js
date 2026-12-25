import {
  sampleMotion,
  skeleton,
  motionPlayer,
  staticMotion,
} from "../site/js/rig.js";
import test from "node:test";
import assert from "node:assert/strict";
import {
  newRecipient,
  normalizeLook,
  defaultLook,
  finishRound,
  finishedVillage,
  balletHit,
  heldLongEnough,
  crossPad,
  cleanName,
} from "../site/js/rules.js";
import { chart } from "../site/js/chart.js";
test("profiles, replay and configurable completion", () => {
  const a = newRecipient("River", "a"),
    b = newRecipient("Robin", "b");
  a.look.top = 2;
  assert.equal(b.look.top, 0);
  finishRound(a, "ballet", 70);
  finishRound(a, "ballet", 20);
  assert.deepEqual(a.rounds.ballet, { plays: 2, best: 70 });
  assert.equal(finishedVillage(a), false);
  assert.equal(finishedVillage(a, [{ id: "ballet", counts: true }]), true);
  finishRound(a, "dojang", 0);
  assert.ok(finishedVillage(a));
  assert.deepEqual(b.rounds, {});
  assert.equal(cleanName("  River  "), "River");
  assert.equal(cleanName("   "), "");
});
test("cue precision, hold length and recorded chart", () => {
  const note = { at: 5, hold: 0.8 };
  assert.equal(balletHit(note, 5.05), 100);
  assert.equal(balletHit(note, 4.8), 60);
  assert.equal(balletHit(note, 5.31), 0);
  assert.ok(heldLongEnough(note, 5.77));
  assert.equal(heldLongEnough(note, 5.1), false);
  assert.ok(chart.some((c) => c.hold > 0));
  for (const [i, c] of chart.entries()) {
    assert.ok(c.at + c.hold < 30);
    if (i) assert.ok(c.at > chart[i - 1].at + chart[i - 1].hold);
  }
});
test("swipe must travel through a pad in its indicated direction", () => {
  const a = { x: 0, y: 40 },
    b = { x: 100, y: 40 },
    pad = { x: 50, y: 45 };
  assert.ok(crossPad(a, b, pad, 20, "right"));
  assert.equal(crossPad(a, b, pad, 20, "left"), false);
  assert.equal(crossPad(b, b, pad, 20, "down"), false);
  assert.equal(crossPad(a, b, { x: 50, y: 100 }, 20, "right"), false);
});

test("legacy looks acquire independent color choices", () => {
  assert.deepEqual(normalizeLook(null), defaultLook);
  assert.deepEqual(normalizeLook({ hair: 2, feet: 2 }), {
    ...defaultLook,
    hair: 2,
    hairColor: 1,
    feet: 2,
  });
  assert.deepEqual(normalizeLook({ hair: 2, hairColor: 0, eye: 3, skin: 9 }), {
    ...defaultLook,
    hair: 2,
    hairColor: 0,
    eye: 3,
  });
});

test("both motion clips keep bone lengths and the support foot fixed between keys", () => {
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (const name of ["ballet", "dojang"]) {
    const initial = skeleton(sampleMotion(name, 0));
    assert.deepEqual(sampleMotion(name, 0), sampleMotion(name, 1));
    for (let step = 0; step <= 100; step++) {
      const rig = skeleton(sampleMotion(name, step / 100));
      assert.deepEqual(rig.legs[0], initial.legs[0]);
      for (const [i, arm] of rig.arms.entries())
        for (const j of [1, 2]) {
          assert.ok(
            Math.abs(
              dist(arm.bones[j - 1], arm.bones[j]) -
                dist(initial.arms[i].bones[j - 1], initial.arms[i].bones[j]),
            ) < 1e-8,
          );
          assert.ok(
            Math.abs(
              dist(rig.legs[i][j - 1], rig.legs[i][j]) -
                dist(initial.legs[i][j - 1], initial.legs[i][j]),
            ) < 1e-8,
          );
        }
    }
  }
  const high = skeleton(sampleMotion("ballet", 0.63)),
    kick = skeleton(sampleMotion("dojang", 0.5));
  assert.ok(high.arms.every((arm) => arm.bones[2][1] < 27));
  assert.ok(kick.legs[1][2][0] > 135 && kick.legs[1][2][1] < 85);
});
test("repeated hits blend from the current pose and a held ballet cue sustains its crest", () => {
  const kick = motionPlayer("dojang");
  kick.trigger(1);
  const midway = kick.value(1.32);
  kick.trigger(1.32);
  assert.deepEqual(kick.value(1.32), midway);
  assert.deepEqual(kick.value(4), staticMotion("stand"));
  const dance = motionPlayer("ballet");
  dance.trigger(0, 1.4);
  assert.deepEqual(dance.value(0.85), dance.value(1.35));
});

test("worn accessories migrate once, share compatible spots, and stay independent", async () => {
  const { wearOutfit, toggleAccessory, outfits } =
    await import("../site/js/wardrobe.js");
  const old = normalizeLook({ top: 7, accessory: 4 });
  assert.deepEqual(old.accessories, ["tiara"]);
  assert.deepEqual(
    normalizeLook({ accessory: 4, accessories: [] }).accessories,
    [],
  );
  assert.deepEqual(
    normalizeLook({
      accessories: [
        "bad",
        "clips",
        "moon-bow",
        "wire-glasses",
        "wire-glasses",
        null,
      ],
    }).accessories,
    ["moon-bow", "wire-glasses"],
  );
  const dressed = wearOutfit(old, outfits[5]);
  assert.deepEqual(dressed.accessories, ["tiara", "stud-cuff", "satin-rose"]);
  const withBeads = toggleAccessory(dressed.accessories, "friendship-beads");
  assert.ok(
    withBeads.includes("stud-cuff") && withBeads.includes("friendship-beads"),
  );
  assert.deepEqual(toggleAccessory(withBeads, "tiara"), [
    "stud-cuff",
    "satin-rose",
    "friendship-beads",
  ]);
  assert.deepEqual(toggleAccessory(withBeads, null), []);
  assert.deepEqual(old.accessories, ["tiara"]);
});

test("the fifteen wardrobe designs can be worn as separate pieces and in coordinated outfits", async () => {
  const { clothes, outfits, wearOutfit } =
    await import("../site/js/wardrobe.js");
  const groups = {
    top: ["rugby-shirt", "gothic-bodice", "sugarplum-top"],
    bottom: ["cargo-shorts", "window-skirt", "bubble-skirt"],
    feet: ["checker-creepers", "ribbon-sneakers"],
    accessory: [
      "patch-vest",
      "bat-cardigan",
      "zipper-warmers",
      "striped-warmers",
      "web-collar",
      "misfit-earrings",
      "gig-pouch",
      "ribbon-bolero",
      "pearl-pins",
      "blush-earmuffs",
    ],
  };
  for (const [slot, ids] of Object.entries(groups)) {
    for (const id of ids) {
      const matches = clothes[slot].filter((piece) => piece.art === id);
      assert.equal(matches.length, 1, slot + " " + id);
    }
  }
  const saved = normalizeLook({
    accessories: [
      "stud-cuff",
      "striped-warmers",
      "zipper-warmers",
      "misfit-earrings",
    ],
  });
  for (const [name, top, bottom] of [
    ["After-school punk", "rugby-shirt", "cargo-shorts"],
    ["Gothic window dress", "gothic-bodice", "window-skirt"],
    ["Sugarplum party", "sugarplum-top", "bubble-skirt"],
  ]) {
    const look = wearOutfit(
      saved,
      outfits.find((o) => o.name === name),
    );
    assert.equal(clothes.top[look.top].art, top);
    assert.equal(clothes.bottom[look.bottom].art, bottom);
    assert.deepEqual(normalizeLook(look), look);
  }
});
