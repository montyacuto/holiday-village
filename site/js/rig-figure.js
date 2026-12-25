import { clothes } from "./wardrobe.js";
import { complexions, drawHead } from "./portrait.js";
import {
  limb,
  path,
  stamp,
  shoe,
  textureTriangle,
} from "./figure.js?v=rehearsal";
import { skeleton } from "./rig.js";

// Registration paths use the original print's 400-square design space.
// Rear lip, front opening and sleeves are independent even in the resting pose.
const fitting = {
  ballet: {
    y: 61.8,
    h: 50.5,
    sleeve: "M0 0 H93 L95 53 Q112 88 107 138 Q106 175 103 201 L94 209 H0Z",
    opening: "M151 -3 H257 L251 12 Q244 29 206 35 Q176 35 155 14Z",
    back: "M143 0 H261 V38 H143Z",
  },
  dojang: {
    y: 62.5,
    h: 64,
    sleeve:
      "M0 0 H89 L84 80 Q100 100 110 132 Q121 165 114 195 Q110 210 119 224 L87 310 H0Z",
    opening: "M156 -2 H245 L232 32 L222 64 Q201 72 178 64 L169 32Z",
    back: "M149 0 H249 L232 32 H169Z",
  },
};
const layers = new WeakMap();
function fittedPrint(image, style) {
  if (layers.has(image)) return layers.get(image);
  const fit = fitting[style],
    w = image.width,
    h = image.height;
  function panel(mask, reverse = false) {
    const piece = document.createElement("canvas");
    piece.width = w;
    piece.height = h;
    const c = piece.getContext("2d");
    c.drawImage(image, 0, 0);
    c.globalCompositeOperation = reverse ? "destination-out" : "destination-in";
    c.scale(w / 400, h / 400);
    c.fill(mask);
    return piece;
  }
  const left = new Path2D(fit.sleeve),
    right = new Path2D();
  right.addPath(left, new DOMMatrix([-1, 0, 0, 1, 400, 0]));
  const cut = new Path2D(fit.opening);
  // Separate cuts avoid winding cancellation where the neckline and sleeves meet.
  const body = panel(cut, true),
    c = body.getContext("2d");
  c.fill(left);
  c.fill(right);
  const exposedNeck = new Path2D();
  exposedNeck.rect(0, 0, 160, fit.y);
  exposedNeck.addPath(
    cut,
    new DOMMatrix([60 / 400, 0, 0, fit.h / 400, 50, fit.y]),
  );
  const pieces = {
    exposedNeck,
    body,
    back: panel(new Path2D(fit.back)),
    sleeves: [panel(left), panel(right)],
  };
  layers.set(image, pieces);
  return pieces;
}
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function unit(a, b) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    len = Math.hypot(dx, dy);
  return [dx / len, dy / len];
}
const plus = (p, d, r) => [p[0] + d[0] * r, p[1] + d[1] * r];
const across = (d) => [d[1], -d[0]];
// Map rings of the printed cotton sleeve onto the two fixed-length bones.
// The elbow ring bisects the bend so its two pieces always share an edge.
function cottonSleeve(c, image, bones, index) {
  const [shoulder, elbow, wrist] = bones,
    cuff = mix(elbow, wrist, 0.94);
  const upper = unit(shoulder, elbow),
    lower = unit(elbow, cuff);
  const centerNormal = across(
    unit([0, 0], [upper[0] + lower[0], upper[1] + lower[1]]),
  );
  const srcStart = [index ? 300 : 100, 88],
    srcEnd = [index ? 355 : 45, 282],
    srcSide = across(unit(srcStart, srcEnd));
  limb(c, [shoulder, elbow, cuff], [4.7, 4.8, 4.9, 4.2], "#e6dccb", null);
  const rings = [-0.2, 0, 0.4, 0.52, 0.64, 1.12].map((t) => {
    const src = mix(srcStart, srcEnd, t);
    const center =
      t < 0.52
        ? mix(shoulder, elbow, t / 0.52)
        : mix(elbow, cuff, (t - 0.52) / 0.48);
    const side = t === 0.52 ? centerNormal : across(t < 0.52 ? upper : lower);
    return {
      uv: [-70, 70].map((n) => plus(src, srcSide, n).map((v) => v / 400)),
      xy: [-10, 10].map((n) => plus(center, side, n)),
    };
  });
  for (let i = 1; i < rings.length; i++) {
    const a = rings[i - 1],
      b = rings[i],
      uv = [...a.uv, b.uv[1], b.uv[0]],
      xy = [...a.xy, b.xy[1], b.xy[0]];
    textureTriangle(c, image, uv, xy, [0, 1, 2]);
    textureTriangle(c, image, uv, xy, [0, 2, 3]);
  }
}
// Build the bent leg from overlapping cloth panels. At a deeply folded knee
// the thigh and shin keep their own cross sections and share a rounded cap.
const weaveCache = new WeakMap();
function weave(c, image) {
  if (!weaveCache.has(image)) {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 26;
    tile
      .getContext("2d")
      .drawImage(
        image,
        image.width * 0.2,
        image.height * 0.44,
        26,
        26,
        0,
        0,
        26,
        26,
      );
    const pattern = c.createPattern(tile, "repeat");
    pattern.setTransform(new DOMMatrix().scale(0.34));
    weaveCache.set(image, pattern);
  }
  return weaveCache.get(image);
}
const seatCache = new WeakMap();
function trouserSeat(image) {
  if (seatCache.has(image)) return seatCache.get(image);
  const seat = document.createElement("canvas");
  seat.width = image.width;
  seat.height = Math.round(image.height * 0.4);
  const ctx = seat.getContext("2d");
  ctx.drawImage(image, 0, 0);
  const edge = ctx.createLinearGradient(0, seat.height * 0.52, 0, seat.height);
  edge.addColorStop(0, "#000");
  edge.addColorStop(1, "transparent");
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, seat.width, seat.height);
  seatCache.set(image, seat);
  return seat;
}
function uniformTrousers(c, image, legs) {
  const cream = "#eee6d9",
    outline = "#817b70";
  path(c, "M68 110 H92 L96 127 Q89 133 80 135 Q71 134 64.5 130Z", cream);
  for (const [index, [hip, knee, ankle]] of legs.entries()) {
    const thigh = unit(hip, knee),
      shin = unit(knee, ankle),
      u = across(thigh),
      v = across(shin);
    const hem = mix(knee, ankle, 0.97);
    const panels = new Path2D();
    function panel(a, b, n, top, bottom) {
      const p = new Path2D(
        `M${plus(a, n, top)} L${plus(b, n, bottom)} L${plus(b, n, -bottom)} L${plus(a, n, -top)}Z`,
      );
      panels.addPath(p);
    }
    panel(hip, knee, u, 8.1, 8.1);
    panel(knee, hem, v, 8.1, 7.7);
    panels.moveTo(knee[0] + 8.1, knee[1]);
    panels.arc(...knee, 8.1, 0, 2 * Math.PI);
    c.save();
    c.lineWidth = 1.05;
    c.strokeStyle = outline;
    c.stroke(panels);
    c.clip(panels);
    c.fillStyle = cream;
    c.fillRect(0, 0, 160, 250);
    const material = c.createLinearGradient(
      ...plus(knee, v, -8.1),
      ...plus(knee, v, 8.1),
    );
    material.addColorStop(0, "#c8beaf");
    material.addColorStop(0.28, "#e9dfd1");
    material.addColorStop(0.55, "#f7efe3");
    material.addColorStop(1, "#ded3c2");
    c.fillStyle = material;
    c.fillRect(0, 0, 160, 250);
    if (image) {
      c.globalAlpha = 0.32;
      c.fillStyle = weave(c, image);
      c.fillRect(0, 0, 160, 250);
      c.globalAlpha = 1;
    }
    if (image) {
      // Project each printed panel perpendicular to its own bone, including
      // when a lifted thigh is nearly horizontal. Keep the rounded knee free.
      const uvRows = index
        ? [
            [0.516, 0.89],
            [0.546, 0.922],
            [0.558, 0.964],
          ]
        : [
            [0.1, 0.484],
            [0.075, 0.45],
            [0.037, 0.425],
          ];
      const segments = [
        [hip, knee, u, 8.1, 8.1, 0.38, 0.67],
        [knee, hem, v, 8.1, 7.7, 0.67, 0.963],
      ];
      for (const [j, [a, b, n, wa, wb, y1, y2]] of segments.entries()) {
        const [l1, r1] = uvRows[j],
          [l2, r2] = uvRows[j + 1];
        const uv = [
            [l1, y1],
            [r1, y1],
            [r2, y2],
            [l2, y2],
          ],
          xy = [
            plus(a, n, -wa),
            plus(a, n, wa),
            plus(b, n, wb),
            plus(b, n, -wb),
          ];
        c.globalAlpha = 0.75;
        textureTriangle(c, image, uv, xy, [0, 1, 2]);
        textureTriangle(c, image, uv, xy, [0, 2, 3]);
        c.globalAlpha = 1;
      }
    }
    const hemline = mix(knee, hem, 0.9),
      fold = plus(knee, u, 6.1);
    path(
      c,
      `M${plus(hemline, v, 8.3)} Q${plus(hemline, shin, 1.5)} ${plus(hemline, v, -8.3)}`,
      null,
      "#aca292",
      0.55,
    );
    path(
      c,
      `M${plus(mix(hip, knee, 0.16), u, -6.5)} Q${plus(mix(hip, knee, 0.59), u, -6.9)} ${plus(mix(hip, knee, 0.89), u, -5.7)}`,
      null,
      "#bfb4a4",
      0.55,
    );
    path(
      c,
      `M${fold} Q${plus(knee, shin, 1.5)} ${plus(mix(knee, hem, 0.19), v, -3)}`,
      null,
      "#b6aa99",
      0.65,
    );
    c.restore();
  }
  if (image) c.drawImage(trouserSeat(image), 58, 108, 44, 29);
}
function hand(c, arm, skin, ink) {
  c.save();
  c.translate(...arm.bones[2]);
  c.rotate(arm.handAngle);
  path(
    c,
    "M-1.9 -1.6 Q-2.6 .3 -2.4 3.2 L-1.4 7 Q-.9 8 .1 7.4 L1.4 3.9 Q2.9 5.3 3 4.1 L2.1 .2 L1.8 -1.4Z",
    skin,
    ink,
    0.6,
  );
  c.restore();
}
function turn(c, pivot, angle) {
  c.translate(...pivot);
  c.rotate(angle);
  c.translate(-pivot[0], -pivot[1]);
}
export function drawRigged(c, look, style, motion, images, portrait) {
  const r = skeleton(motion),
    { shirt, wig, bottom, foot, accessory } = images;
  const fit = fitting[style],
    parts = shirt && fittedPrint(shirt, style),
    cotton = style === "dojang";
  const complexion = complexions[look.skin],
    [shade, skin] = complexion,
    ink = "#694b3e";
  const lower = clothes.bottom[look.bottom],
    feet = clothes.feet[look.feet],
    ornament = clothes.accessory[look.accessory];
  const shirtColor = cotton ? "#e7dfce" : "#477a81";
  const shirtStamp = (img) => stamp(c, img, 80, fit.y, 60, fit.h, 0.5, 0);
  c.save();
  if (portrait) {
    c.translate(80, 119);
    c.scale(2.85, 2.85);
    c.translate(-80, -52);
  } else {
    c.fillStyle = "#30433432";
    c.beginPath();
    c.ellipse(80, 225, 34, 3.2, 0, 0, 2 * Math.PI);
    c.fill();
  }
  for (const [i, leg] of r.legs.entries()) {
    if (!lower.trousers) limb(c, leg, [5.9, 4, 5.3, 2.65], skin, ink);
    shoe(c, foot, feet, leg, i, "stand", complexion, i ? r.foot : 0);
  }
  if (lower.trousers) uniformTrousers(c, bottom, r.legs);
  else
    path(
      c,
      "M68 108 H92 Q96 122 96 135 L84 136 L80 130 L77 136 H64 Q64 120 68 108Z",
      lower.color,
    );
  c.save();
  turn(c, [80, 110], r.chest);
  for (const [i, arm] of r.arms.entries()) {
    const [a, b, z] = arm.bones;
    if (cotton) {
      const start = mix(b, z, 0.84);
      limb(
        c,
        [start, mix(start, z, 0.5), z],
        [2.6, 2.2, 2.05, 1.85],
        skin,
        ink,
      );
      if (parts) cottonSleeve(c, parts.sleeves[i], arm.bones, i);
    } else limb(c, arm.bones, [4.3, 3.1, 3.55, 1.85], skin, ink);
    hand(c, arm, skin, ink);
  }
  // Underarm gussets meet the arm caps underneath the printed shoulder seams.
  path(
    c,
    "M62.7 73 Q65 68.5 70 68.5 L90 68.5 Q95 68.5 97.3 73 L92 96 L91.5 114 L68.5 114 L68 96Z",
    shirtColor,
  );
  if (parts) shirtStamp(parts.back);
  c.save();
  if (parts) c.clip(parts.exposedNeck);
  path(
    c,
    "M75.4 54 Q76.7 61.8 74 64 L68.8 68 Q73 75 80 80 Q87 75 91.2 68 L86 64 Q83.3 61.8 84.6 54Z",
    skin,
    ink,
    0.65,
  );
  path(c, "M75.7 57.3 Q80 62 84.4 57.5 L84.1 60.1 Q80 64.4 76 61.1Z", shade);
  c.restore();
  if (parts) {
    if (!cotton)
      for (const [i, arm] of r.arms.entries()) {
        const [p, e] = arm.bones;
        // The petal sleeve rotates about the armhole, independent of the collar.
        const rest = Math.atan2(1, i ? 0.42 : -0.42);
        c.save();
        turn(c, p, Math.atan2(e[1] - p[1], e[0] - p[0]) - rest);
        shirtStamp(parts.sleeves[i]);
        c.restore();
      }
    shirtStamp(parts.body);
  }
  if (ornament.art === "scarf") stamp(c, accessory, ...ornament.fit);
  c.save();
  turn(c, [80, 59], r.head);
  drawHead(c, look, wig);
  if (ornament.onHair) stamp(c, accessory, ...ornament.fit);
  c.restore();
  c.restore();
  if (!lower.trousers) {
    c.save();
    turn(c, [80, 109], r.skirt);
    stamp(c, bottom, 80, 108, lower.width, lower.height, 0.5, 0);
    c.restore();
  }
  if (ornament.art === "chain") stamp(c, accessory, ...ornament.fit);
  // As the hands cross in front of the waist, the forearms take the front slot.
  c.save();
  turn(c, [80, 110], r.chest);
  for (const arm of r.arms) {
    const [a, b, z] = arm.bones;
    if (!cotton && ((Math.abs(z[0] - 80) < 24 && z[1] > 89) || z[1] < 36)) {
      limb(c, [b, mix(b, z, 0.35), z], [2.85, 3.15, 2.65, 1.85], skin, ink);
      hand(c, arm, skin, ink);
    }
  }
  c.restore();
  c.restore();
}
