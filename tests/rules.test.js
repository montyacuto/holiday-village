import { readdir } from "node:fs/promises";
import { restoreProfiles } from "../site/js/profiles.js";
import {
  sampleMotion,
  skeleton,
  motionPlayer,
  staticMotion,
} from "../site/js/rig.js";
import test from "node:test";
import assert from "node:assert/strict";
import {
  buildings,
  closet,
  newRecipient,
  normalizeLook,
  defaultLook,
  finishRound,
  finishedVillage,
  balletHit,
  heldLongEnough,
  slicePath,
  followsLine,
  cleanName,
} from "../site/js/rules.js";
import { songs } from "../site/js/chart.js";
test("profiles, replay and configurable completion", () => {
  const a = newRecipient("River", "a"),
    b = newRecipient("Robin", "b");
  a.look.top = 2;
  assert.equal(b.look.top, 0);
  finishRound(a, "ballet", 70);
  finishRound(a, "ballet", 20);
  assert.deepEqual(a.rounds.ballet, { plays: 2, best: 70 });
  assert.equal(finishedVillage(a), true);
  assert.equal(finishedVillage(b), false);
  assert.equal(finishedVillage(a, [{ id: "wardrobe", counts: false }]), false);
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
  assert.equal(songs.length, 3);
  for (const song of songs) {
    const chart = song.cues;
    assert.ok(chart.some((c) => c.hold >= 0.5));
    assert.deepEqual(
      [...new Set(chart.map((c) => c.lane))].sort(),
      [0, 1, 2, 3],
    );
    for (const [i, c] of chart.entries()) {
      assert.ok(c.at >= 1.5 && c.at + c.hold < song.duration);
      if (i) assert.ok(c.at - chart[i - 1].at - chart[i - 1].hold >= 0.3);
    }
  }
});
test("swipe lines score in either direction and cannot extend past the fingertip", () => {
  const a = { x: 0, y: 40 },
    b = { x: 100, y: 40 },
    center = { x: 45, y: 42 };
  for (const [start, end] of [
    [a, b],
    [b, a],
  ]) {
    const path = slicePath(start, end, center);
    assert.equal(path.x, 45);
    assert.equal(path.y, 40);
    assert.ok(followsLine(path.angle, 0));
    assert.equal(followsLine(path.angle, null), false);
    assert.equal(followsLine(path.angle, Math.PI / 2), false);
  }
  assert.equal(slicePath(a, b, { x: 105, y: 45 }).x, 100);
  assert.equal(slicePath(b, b, center), null);
});
test("song records are separate from legacy scores and other recipients", () => {
  const a = newRecipient("Aspen", "one"),
    b = newRecipient("Rowan", "two");
  finishRound(a, "ballet", 1200);
  finishRound(a, "dojang", 0);
  finishRound(a, "ballet", 500, "march");
  finishRound(a, "ballet", 100, "march");
  finishRound(a, "ballet", 0, "flowers");
  assert.deepEqual(a.rounds.ballet, {
    best: 1200,
    plays: 4,
    songs: { march: 500, flowers: 0 },
  });
  assert.ok(finishedVillage(a));
  assert.deepEqual(b.rounds, {});
});

test("Porcelain starts new and unstarted cards without recoloring saved looks", () => {
  const people = ["New", "Unopened", "Worn", "Played", "Older"].map((name) =>
    newRecipient(name, name),
  );
  for (const p of people.slice(1)) p.look.skin = 0;
  people[2].dressed = true;
  people[3].rounds = { ballet: { plays: 1, best: 0 } };
  delete people[4].dressed;
  people[4].look.hair = 2;
  const saved = restoreProfiles({ people });
  assert.deepEqual(
    saved.people.map((p) => closet.skin[p.look.skin]),
    ["Porcelain", "Porcelain", "Honey", "Honey", "Honey"],
  );
  assert.deepEqual(restoreProfiles(saved), saved);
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

test("weight transfers keep the supporting ankle fixed, then both feet clear the ground", () => {
  const rest = skeleton(staticMotion("stand"));
  function foot(rig, i) {
    return rig.legs[i][2].map((v, j) => v + rig.offset[j]);
  }
  for (const id of ["dojang", "ballet"]) {
    const player = motionPlayer(id);
    const ballet = id === "ballet";
    for (let i = 0; i < 2; i++) {
      player.trigger(i);
      const rig = skeleton(player.value(i + (ballet ? 0.41 : 0.184)));
      assert.ok(
        Math.hypot(...foot(rig, i).map((x, j) => x - rest.legs[i][2][j])) <
          1e-6,
      );
      assert.ok(foot(rig, 1 - i)[1] < 210);
      assert.equal(Math.abs(rig.feet[i]), 0);
      assert.ok(Math.abs(rig.feet[1 - i]) > 0.7);
    }
    player.trigger(2, 0, 4);
    const peak = ballet ? 0.31 : 0.405;
    const landing = ballet ? 0.485 : 0.54;
    const air = skeleton(player.value(2 + peak));
    assert.ok(air.offset[1] < -17);
    for (const i of [0, 1]) assert.ok(foot(air, i)[1] < 190);
    // Redirect mid-flight. No discontinuity, no hanging in the air.
    player.trigger(2 + peak, 0, 5);
    assert.deepEqual(skeleton(player.value(2 + peak)), air);
    assert.ok(player.value(2 + landing - 0.03).height > 0);
    assert.ok(player.value(2 + landing + 0.03).height < 0);
    for (let n = 0; n <= 160; n++) {
      const r = skeleton(player.value(2 + peak + n / 100));
      for (const [i, leg] of r.legs.entries())
        for (const j of [1, 2]) {
          const len = (l) =>
            Math.hypot(l[j][0] - l[j - 1][0], l[j][1] - l[j - 1][1]);
          assert.ok(Math.abs(len(leg) - len(rest.legs[i])) < 1e-8);
        }
    }
    assert.deepEqual(skeleton(player.value(4)), rest);
  }
});

test("worn accessories migrate once, share compatible spots, and stay independent", async () => {
  const { wearOutfit, toggleAccessory, outfits } =
    await import("../site/js/wardrobe.js");
  const old = normalizeLook({ top: 7, bottom: 6, accessory: 4 });
  assert.equal(old.top, 2);
  assert.equal(old.bottom, 6);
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
  assert.deepEqual(dressed.accessories, ["stud-cuff", "satin-rose"]);
  const withBeads = toggleAccessory(dressed.accessories, "friendship-beads");
  assert.ok(
    withBeads.includes("stud-cuff") && withBeads.includes("friendship-beads"),
  );
  assert.deepEqual(toggleAccessory(withBeads, "stud-cuff"), [
    "satin-rose",
    "friendship-beads",
  ]);
  assert.deepEqual(toggleAccessory(withBeads, null), []);
  assert.deepEqual(old.accessories, ["tiara"]);
});

test("presets replace accessories, keep the portrait and survive a save", async () => {
  const { clothes, outfits, wearOutfit } =
    await import("../site/js/wardrobe.js");
  const { complexions, dyes } = await import("../site/js/portrait.js");
  assert.equal(closet.skin[defaultLook.skin], "Porcelain");
  assert.equal(closet.skin.length, complexions.length);
  assert.equal(closet.hairColor.length, dyes.length);
  assert.ok(closet.hair.includes("Long with bangs"));
  assert.ok(closet.hair.length >= 12);
  const look = normalizeLook({
    hair: 12,
    hairColor: 13,
    skin: 0,
    eye: 2,
    accessories: ["patch-vest", "pop-cuff", "clips", "wing-pin"],
  });
  for (const outfit of outfits) {
    const next = wearOutfit(look, outfit);
    assert.deepEqual(next, { ...look, ...outfit.pieces });
    assert.deepEqual(normalizeLook(next), next);
    assert.notEqual(next.accessories, outfit.pieces.accessories);
    for (const slot of ["top", "bottom", "feet"])
      assert.ok(clothes[slot][next[slot]]?.name);
  }
  const uniform = outfits.find((x) => x.name === "Dojo uniform").pieces;
  assert.deepEqual(uniform, { top: 2, bottom: 6, feet: 5, accessories: [] });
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

test("the Dojo alternates kicks, opens the chopping hand and chains a jumping switch kick", () => {
  const player = motionPlayer("dojang");
  player.trigger(0);
  const first = player.value(0.19);
  assert.ok(first.thigh > 110 && first.knee > -15 && first.grip === 1);
  assert.ok(player.value(0.34).knee < -100);
  assert.deepEqual(player.value(0.6), staticMotion("stand"));
  player.trigger(1);
  assert.ok(player.value(1.19).leftThigh > first.thigh + 20);
  player.trigger(2);
  const strike = skeleton(player.value(2.184));
  assert.equal(strike.arms[0].grip, 1);
  assert.equal(strike.arms[1].grip, 0);
  assert.ok(strike.arms[1].bones[2][0] > 146);
  assert.ok(strike.offset[1] > 4);
  player.trigger(3);
  assert.ok(player.value(3.19).leftThigh > 145);
  for (const t of [4, 5, 6, 7]) player.trigger(t);
  const other = skeleton(player.value(7.184));
  assert.equal(other.arms[1].grip, 1);
  assert.equal(other.arms[0].grip, 0);
  assert.ok(other.arms[0].bones[2][0] < 14);
  for (const chain of [true, false]) {
    const combo = motionPlayer("dojang");
    combo.trigger(0, 0, chain ? 1 : 4);
    if (chain) {
      const before = combo.value(0.055);
      combo.trigger(0.055, 0, 2, 1);
      assert.deepEqual(combo.value(0.055), before);
    }
    assert.ok(combo.value(0.184).knee > -16);
    assert.ok(combo.value(0.23).knee < -100);
    assert.ok(combo.value(0.326).leftKnee < -100);
    const peak = combo.value(0.41);
    assert.ok(peak.leftThigh > 120 && peak.knee < -80 && peak.spark > 0);
    assert.deepEqual(combo.value(0.88), staticMotion("stand"));
  }
});

test("ballet redirects in motion, sustains a balance and extends the working leg on a streak", () => {
  const dance = motionPlayer("ballet");
  dance.trigger(0);
  const current = dance.value(0.62);
  const left = (current.shoulder - dance.value(0.619).shoulder) * 1000;
  dance.trigger(0.62, 0, 2);
  assert.deepEqual(dance.value(0.62), current);
  const right = (dance.value(0.621).shoulder - current.shoulder) * 1000;
  assert.ok(Math.abs(left - right) < 10 && Math.abs(left) > 25);
  const second = dance.value(1.03);
  assert.ok(second.leftShoulder - second.shoulder > 60);
  assert.ok(second.leftKnee < -90);
  dance.trigger(1.12, 0.75, 3);
  assert.deepEqual(dance.value(1.63), dance.value(1.81));
  dance.trigger(2.31, 0, 4);
  assert.ok(dance.value(2.62).leftThigh > 60 && dance.value(2.62).thigh > 45);
  dance.trigger(2.75, 0, 5);
  assert.ok(dance.value(2.85).spark > 0);
  dance.breakCombo();
  assert.equal(dance.value(2.86).spark, undefined);
  assert.deepEqual(dance.value(4.5), staticMotion("stand"));
});

test("a broken recipient or score cannot hide another card or inject markup", () => {
  assert.deepEqual(restoreProfiles(null), {
    people: [],
    active: null,
    muted: false,
  });
  const legacy = newRecipient("Robin", "r");
  legacy.look = { hair: 2, accessory: 1 };
  const saved = restoreProfiles({
    people: [
      null,
      {},
      { name: 7, id: "gone" },
      legacy,
      legacy,
      {
        name: "  Kit  ",
        id: "k",
        look: null,
        rounds: {
          ballet: {
            plays: 2,
            best: "<img>",
            songs: { march: 120, flowers: 0, "sugar-plum": -5 },
          },
          dojang: { plays: "3", best: 42 },
        },
      },
    ],
    active: "gone",
    muted: "false",
  });
  assert.equal(saved.active, "r");
  assert.equal(saved.muted, false);
  assert.equal(saved.people.length, 2);
  assert.deepEqual(saved.people[0].look, normalizeLook(legacy.look));
  assert.deepEqual(saved.people[1], {
    ...newRecipient("Kit", "k"),
    dressed: true,
    rounds: {
      ballet: { plays: 2, best: 120, songs: { march: 120, flowers: 0 } },
    },
  });
  assert.deepEqual(restoreProfiles(saved), saved);
});

test("all village buildings and wardrobe pieces ship with the card", async () => {
  const { clothes } = await import("../site/js/wardrobe.js");
  // Match filenames exactly even when developing on a case-insensitive disk.
  const prints = new Set(
    await readdir(new URL("../site/assets/print/", import.meta.url)),
  );
  function check(key, name) {
    assert.ok(prints.has(key + ".webp"), `${name} is missing ${key}.webp`);
  }
  for (const { facade, name } of buildings) check(facade, name);
  for (const piece of Object.values(clothes).flat()) {
    if (piece.replacedBy !== undefined) {
      assert.ok(clothes.top[piece.replacedBy].art);
      continue;
    }
    if (piece.art === null) continue; // Bare feet and no accessory
    check(piece.thumbnail ?? piece.art, piece.name);
    check(piece.sprite ?? piece.art, piece.name);
    if (piece.sleeve) check(piece.sleeve, piece.name);
    if (piece.mate) check(piece.mate, piece.name);
  }
  closet.hair.forEach((style, i) => check("wig-" + i, style));
});
