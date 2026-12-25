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
