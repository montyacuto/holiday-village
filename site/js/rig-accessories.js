import { path, stamp } from "./figure.js?v=encore";
import { drawHead } from "./portrait.js?v=encore";

// Garments have a back and a front. These paths are in the original
// fabric's coordinates (0–1) so the neck itself can hide the back edge.
const necklines = {
  scarf: {
    box: [80, 59.4, 27, 34],
    opening:
      "M.296 -.05 H.697 V.048 Q.68 .11 .581 .157 Q.499 .199 .417 .15 Q.334 .108 .302 .059Z",
  },
  "web-collar": {
    box: [80, 60.8, 32.6, 16.2],
    opening: "M.3 -.05 H.7 V.07 Q.62 .29 .505 .31 Q.383 .29 .3 .07Z",
  },
};
// Shape the tips of the flat lace pattern around the narrower back of the
// neck while keeping the scalloped shoulder panels at their painted width.
const collarPrints = new WeakMap();
function drapedCollar(image) {
  if (!collarPrints.has(image)) {
    const collar = document.createElement("canvas");
    collar.width = image.width;
    collar.height = image.height;
    const g = collar.getContext("2d");
    for (let y = 0; y < image.height; y++) {
      const u = Math.min(1, y / (image.height * 0.57));
      const width = image.width * (0.61 + 0.39 * u * (2 - u));
      g.drawImage(
        image,
        0,
        y,
        image.width,
        1,
        (image.width - width) / 2,
        y,
        width,
        1,
      );
    }
    collarPrints.set(image, collar);
  }
  return collarPrints.get(image);
}
function neckPrint(c, item, fit, behind) {
  if (!item.image) return;
  const [x, y, w, h] = fit.box;
  c.save();
  c.translate(x - w / 2, y);
  c.scale(w, h);
  const mask = new Path2D(fit.opening);
  if (!behind) mask.rect(0, 0, 1, 1);
  c.clip(mask, "evenodd");
  const print =
    item.piece.art === "web-collar" ? drapedCollar(item.image) : item.image;
  c.drawImage(print, 0, 0, 1, 1);
  c.restore();
}
const chainBack =
  "M74.8 62.5 Q74.6 59.4 77.8 59 Q80 58.5 82.2 59 Q85.4 59.4 85.2 62.5";
const chainFront =
  "M75.5 60.5 Q74.8 62 73.9 64.8 C73.7 68 78.3 75 80 76 C81.7 75 86.3 68 86.1 64.8 Q85.2 62 84.5 60.5";
function chain(c, d, silver) {
  c.save();
  path(c, d, null, silver ? "#3b3749" : "#81592a", 0.73);
  c.setLineDash([0.42, 0.64]);
  path(c, d, null, silver ? "#faf8ff" : "#f8d68a", 0.52);
  c.restore();
}
export function drawNeckBack(c, items) {
  const neck = items.neck;
  if (!neck) return;
  if (neck.piece.art === "star-pendant" || neck.piece.art === "heart-lock")
    chain(c, chainBack, neck.piece.art === "heart-lock");
  else if (necklines[neck.piece.art]) {
    if (neck.piece.art === "web-collar")
      path(
        c,
        "M75 61.5 Q75 59.7 80 59.7 Q85 59.7 85 61.5",
        null,
        "#423b43",
        0.78,
      );
    neckPrint(c, neck, necklines[neck.piece.art], true);
  }
}
export function drawChestAccessories(c, items) {
  const neck = items.neck;
  if (neck?.image) {
    if (neck.piece.art === "heart-lock") {
      chain(c, chainFront, true);
      stamp(c, neck.image, 80, 75.4, 5.3, 7.5, 0.5, 0);
    } else if (neck.piece.art === "star-pendant") {
      // Reuse the painted star and its bail. The chain's sides turn around
      // the neck; the display loop and clasp belong behind the wearer.
      chain(c, chainFront, false);
      const { width: w, height: h } = neck.image;
      c.drawImage(
        neck.image,
        w * 0.283,
        h * 0.738,
        w * 0.431,
        h * 0.262,
        77.5,
        75.7,
        5,
        5.9,
      );
    } else if (necklines[neck.piece.art]) {
      neckPrint(c, neck, necklines[neck.piece.art], false);
    }
  }
  const pin = items.lapel;
  if (pin?.image) {
    const x = items.outer ? 90.9 : 89.1;
    if (pin.piece.art === "wing-pin") stamp(c, pin.image, x, 79.8, 8.5, 4.6);
    else stamp(c, pin.image, x, 79.8, 5.1, 6.5);
  }
}
// Register each headpiece to the crown and the exposed temple of each hair
// drawing. The bun sits above the hairline, while coils are wider at the sides.
// Outside radius at temples, crown height, pin inset from center.
const crownFit = [
  [16.3, 24.3, 13.4],
  [14.9, 28.2, 13.6],
  [15.35, 24.8, 13.2],
  [17.2, 23.2, 16.2],
  [16, 23, 14.3],
  [16.9, 24, 14.4],
  [15.4, 24, 13.4],
  [17.9, 23, 15.1],
  [15.7, 23.6, 13.5],
  [17.4, 23, 15.1],
  [16.5, 25.5, 14.3],
  [16, 24, 14.2],
  [16, 24.5, 14.1],
];
function headband(c, image, radius, top) {
  // Carry the arch around the temples and tuck both ends into the locks
  // just above the ears. Only the forward-facing part of the band is visible.
  const r = radius + 1.1;
  c.save();
  c.clip(
    new Path2D(
      `M50 15 H110 V47 L${80 + r} 46 Q${80 + r - 2} 42 ${80 + r - 6} 40 H${80 - r + 6} Q${80 - r + 2} 42 ${80 - r} 46 H50Z`,
    ),
  );
  stamp(c, image, 80, top, 2 * r, 51 - top, 0.5, 0);
  c.restore();
}
// An earmuff band and its pads have different attachment points. Fit the
// band to the crown, then fit each pad to the ear rather than scaling the
// entire product drawing to the hairline.
function earmuffs(c, image, hair) {
  const [w, h] = [image.width, image.height];
  const [outer, top] = crownFit[hair];
  const span = (outer * 2) / 0.675;
  c.drawImage(image, 0, 0, w, h * 0.454, 80 - span / 2, top, span, 46.5 - top);
  c.drawImage(
    image,
    0,
    h * 0.451,
    w * 0.389,
    h * 0.549,
    80 - outer - 4.5,
    43.3,
    9.5,
    12.2,
  );
  c.drawImage(
    image,
    w * 0.585,
    h * 0.433,
    w * 0.415,
    h * 0.567,
    80 + outer - 4.7,
    43.1,
    10.3,
    12.5,
  );
}

function headPin(c, item, hair) {
  const id = item.piece.art;
  if (id === "pearl-pins" && hair === 1) {
    c.save();
    c.translate(79.8, 25.6);
    c.rotate(-0.18);
    stamp(c, item.image, 0, 0, 16.4, 8.4);
    c.restore();
    return;
  }
  const x = 80 - crownFit[hair][2],
    y = 38;
  const mirrored = id === "satin-rose";
  const sizes = {
    clips: [9.5, 6.7],
    "pop-bow": [12.2, 11.2],
    "star-pins": [10, 6],
    "moon-bow": [12.5, 10.3],
    "snow-pin": [9.3, 7.7],
    "satin-rose": [10.4, 10.3],
    "pearl-pins": [11, 7.5],
  };
  c.save();
  c.translate(mirrored ? 160 - x : x, y);
  c.rotate(mirrored ? 0.36 : -0.42);
  stamp(c, item.image, 0, 0, ...sizes[id]);
  c.restore();
}
export function drawDressedHead(c, look, wig, items) {
  const ears = items.ears,
    glasses = items.eyes;
  function underHair() {
    if (ears?.image) {
      // Studs lie at the painted earlobes. Long side locks can cover them.
      if (ears.piece.art === "bolt-earring") {
        stamp(c, ears.image, 67.3, 50.6, 3.4, 9.8, 0.5, 0.1);
        stamp(c, ears.image, 92.7, 50.6, 3.4, 9.8, 0.5, 0.1);
      } else {
        stamp(c, ears.image, 67.3, 50.6, 4.5, 8, 0.5, 0.1);
        stamp(c, ears.mate, 92.7, 50.6, 3.9, 9, 0.5, 0.1);
      }
    }
    if (glasses?.image) {
      path(
        c,
        "M67.8 45.3 Q66.8 44.5 65.6 45.4 M92.2 45.3 Q93.2 44.5 94.4 45.4",
        null,
        glasses.piece.art === "cherry-glasses" ? "#91203a" : "#a57d39",
        0.74,
      );
      // The bridge is registered between the pupils; side arms pass under hair.
      if (glasses.piece.art === "cherry-glasses")
        stamp(c, glasses.image, 80, 45.9, 26, 10.5);
      else stamp(c, glasses.image, 80, 45.9, 26, 10.1);
    }
  }
  drawHead(c, look, wig, underHair, Boolean(items.pin));
  const crown = items.crown;
  if (crown?.image) {
    const [radius, top] = crownFit[look.hair];
    if (crown.piece.art === "blush-earmuffs")
      earmuffs(c, crown.image, look.hair);
    else if (crown.piece.art === "tiara")
      stamp(c, crown.image, 80, top + 2.8, radius * 1.86, radius * 0.84);
    else headband(c, crown.image, radius, top);
  }
  if (items.pin?.image) headPin(c, items.pin, look.hair);
}
export function drawHipAccessories(c, items, lower, top) {
  const item = items.hip;
  if (!item?.image) return;
  const belt = top.art === "jacket" ? 101.7 : lower.trousers ? 109.8 : 110.6;
  if (item.piece.art === "chain") {
    stamp(c, item.image, 84.5, belt - 0.35, 20.6, 11.4, 0.5, 0);
  } else if (item.piece.art === "heart-purse") {
    path(
      c,
      `M91.4 ${belt} Q95.3 ${belt + 1.2} 94.2 ${belt + 4.5} L96.3 ${belt + 8.4}`,
      null,
      "#805927",
      0.9,
    );
    path(
      c,
      `M91.6 ${belt - 0.1} Q94.6 ${belt + 1.4} 93.9 ${belt + 3.8}`,
      null,
      "#f5cf79",
      0.41,
    );
    stamp(c, item.image, 90.8, belt + 8.8, 13.4, 13.3);
  } else if (item.piece.art === "plaid-pouch") {
    stamp(c, item.image, 91.4, belt - 0.85, 14.3, 15.7, 0.5, 0);
  } else if (item.piece.art === "gig-pouch") {
    stamp(c, item.image, 91.4, belt - 0.9, 14.5, 16.2, 0.5, 0);
  }
}
function onBone(c, a, b) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    len = Math.hypot(dx, dy);
  c.transform(dy / len, -dx / len, dx / len, dy / len, a[0], a[1]);
  return len;
}
// The visible face of a cuff dips at the middle and hides its rear rim.
function bracelet(c, item, wearingGlove) {
  if (!item?.image) return;
  const beads = item.piece.art === "friendship-beads";
  const w = (wearingGlove ? 6.65 : 5.75) + (beads ? 0.5 : 0),
    h = beads ? 3 : 3.4;
  const y = -1.35,
    w2 = w / 2;
  const shape = new Path2D(
    `M${-w2} ${y - h / 2 - 0.1} Q0 ${y - h / 2 + 1.15} ${w2} ${y - h / 2 - 0.1} V${y + h / 2 + 1} H${-w2}Z`,
  );
  const trim = beads ? 0.28 : 0.24;
  c.save();
  c.clip(shape);
  c.drawImage(
    item.image,
    0,
    item.image.height * trim,
    item.image.width,
    item.image.height * (1 - trim),
    -w2,
    y - h / 2 - 0.2,
    w,
    h + 0.35,
  );
  c.restore();
}
export function drawForearmAccessories(c, items, arm, i, coveredTo = 0) {
  const warmer = items.forearms,
    band = items[i ? "leftWrist" : "rightWrist"];
  if (!warmer?.image && !band?.image) return;
  const [, elbow, wrist] = arm.bones;
  c.save();
  const len = onBone(c, elbow, wrist);
  if (warmer?.image) {
    const start = len * 0.14,
      end = len + 0.65;
    c.save();
    // A long coat cuff can cover the upper gauntlet.
    c.beginPath();
    c.rect(-8, Math.max(start, len * coveredTo - 0.2), 16, end - start + 1);
    c.clip();
    c.scale(i ? -1 : 1, 1);
    const cloth = new Path2D(
      `M-4.4 ${start} Q0 ${start + 1.7} 4.4 ${start} Q4.65 ${start + 6} 2.6 ${end} Q0 ${end + 1.4} -2.55 ${end} Q-4.45 ${start + 8} -4.4 ${start}Z`,
    );
    c.clip(cloth);
    // A narrow backing keeps the center seam covered without filling the
    // garment's inked outer silhouette or thumbhole.
    path(
      c,
      `M-3.8 ${start + 0.8} Q0 ${start + 1.7} 3.8 ${start + 0.8} L2.2 ${end} H-2.2Z`,
      "#39343b",
    );
    stamp(c, warmer.image, 0, start - 1, 9.7, end - start + 2, 0.5, 0);
    c.restore();
    c.save();
    c.translate(0, len);
    const foreAngle =
      Math.atan2(wrist[1] - elbow[1], wrist[0] - elbow[0]) - Math.PI / 2;
    c.rotate(arm.handAngle - foreAngle);
    path(
      c,
      "M-2.4 -1.3 Q-.1 -.25 2.1 -1.3 L2.3 .8 Q1.2 1.4 1.3 2.9 L.2 4.4 Q-1.2 4.8 -2.4 3.3Z",
      "#38363f",
      "#26242c",
      0.45,
    );
    path(c, "M-1.75 2.85 Q-1 3.7 -.1 3.7", null, "#a94c51", 0.35);
    c.restore();
  }
  c.translate(0, len);
  bracelet(c, band, Boolean(warmer?.image));
  c.restore();
}
export function drawLegAccessories(c, items, leg, i, lower, feet) {
  const item = items.calves;
  if (!item?.image) return;
  const [, knee, ankle] = leg;
  c.save();
  const len = onBone(c, knee, ankle);
  c.scale(i ? -1 : 1, 1);
  const boots = ["boots", "figure-skate", "pearl-boots"].includes(feet.art),
    start = len * 0.285,
    end = len - (boots ? 5.4 : 0.1);
  // The trouser cuff is tucked at mid-calf, where it meets the top ribbing.
  const top = lower.trousers ? 6.8 : 6.5,
    bottom = 5.7;
  // Keep the painted scallops of the slouchy knit. Clip only the top's
  // rear lip so skin (or the trouser fabric) continues into the opening.
  const width = Math.max(top / 0.81, bottom / 0.73) * 2;
  const mask = new Path2D(
    `M${-width / 2} ${start} L${-top} ${start} Q0 ${start + 2.1} ${top} ${start} H${width / 2} V${end + 3} H${-width / 2}Z`,
  );
  c.clip(mask);
  stamp(c, item.image, 0, start - 0.7, width, end - start + 1.5, 0.5, 0);
  c.restore();
}
