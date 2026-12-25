import { clothes } from "./wardrobe.js?v=tailoring";
import { complexions, drawHead } from "./portrait.js?v=tailoring";
import { path, stamp, shoe } from "./figure.js?v=tailoring";
import { skeleton } from "./rig.js?v=tailoring";

// Fit lines are registered to each print in a 200 × 200 square. The sleeve
// edge ends outside the cuff so a bow, peplum or shirt hem stays on the torso.
const cuts = {
  wrap: {
    arm: "M0 0 H46 Q54 28 54 76 L53 89 L47 98 H0Z",
    neck: "M64 -2 H143 Q132 24 102 57 Q80 32 64 1Z",
    cuff: [22, 78],
  },
  knit: {
    arm: "M0 0 H35 Q47 21 48 52 L47 100 L40 113 H0Z",
    neck: "M67 -2 H135 Q128 21 101 24 Q76 21 67 3Z",
    cuff: [22, 97],
  },
  jacket: {
    arm: "M0 0 H34 Q50 46 56 96 L53 113 L45 125 H0Z",
    neck: "M80 -2 H120 L113 19 L101 46 L88 19Z",
    cuff: [24, 105],
  },
  tee: {
    arm: "M0 0 H37 Q47 31 48 70 L51 122 L48.7 140 L42 147 H0Z",
    neck: "M69 -2 H132 Q125 22 102 25 Q80 23 69 4Z",
    cuff: [23, 121],
  },
  "frost-bodice": {
    arm: "M0 0 H48 Q46 24 53 50 Q56 76 50 105 H0Z",
    neck: "M76 -2 H129 L125 7 Q122 17 103 18 Q86 18 78 7Z",
    cuff: [23, 82],
  },
  "amethyst-bodice": {
    arm: "M0 0 H53 Q46 21 51 61 L50 90 L40 111 H0Z",
    neck: "M60 -2 H146 L139 18 L137 36 L71 36 L67 17Z",
    cuff: [28, 85],
  },
  "moth-tee": {
    arm: "M0 0 H41 Q49 39 48 80 L49 114 L49 127 L43 135 H0Z",
    neck: "M69 -2 H131 Q126 19 102 22 Q79 22 69 3Z",
    cuff: [24, 112],
  },
  "cotton-wrap": { neck: "M74 -2 H128 Q126 13 100 53 Q81 24 74 1Z" },
  "fern-bodice": { neck: "M26 -2 H167 Q154 42 99 43 Q48 41 26 0Z" },
  "parade-vest": {
    neck: "M60 -2 H141 Q136 9 112 20 L101 34 Q91 21 78 17 Q64 12 60 1Z",
  },
  "berry-vest": { neck: "M55 -2 H144 Q140 33 102 73 Q70 40 55 1Z" },
};
const yoke = new WeakMap();
function shirtPattern(image, top) {
  if (yoke.has(image)) return yoke.get(image);
  const cut = cuts[top.art],
    width = top.width || 60,
    y = 62.4;
  function layer() {
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const g = canvas.getContext("2d");
    g.setTransform(image.width / 200, 0, 0, image.height / 200, 0, 0);
    g.drawImage(image, 0, 0, 200, 200);
    return [canvas, g];
  }
  const [front, f] = layer(),
    neck = new Path2D(cut.neck);
  f.globalCompositeOperation = "destination-out";
  f.fill(neck);
  const sleeves = [];
  if (cut.arm) {
    for (const right of [false, true]) {
      const [sleeve, g] = layer(),
        edge = new Path2D(cut.arm);
      if (right) {
        g.translate(200, 0);
        g.scale(-1, 1);
        f.save();
        f.translate(200, 0);
        f.scale(-1, 1);
      }
      g.globalCompositeOperation = "destination-in";
      g.fill(edge);
      f.fill(edge);
      if (right) f.restore();
      sleeves.push(sleeve);
    }
  }
  const [back, bg] = layer();
  bg.globalCompositeOperation = "destination-in";
  bg.fill(neck);
  const opening = new Path2D();
  opening.rect(0, 0, 160, y + 0.1);
  opening.addPath(
    neck,
    new DOMMatrix([width / 200, 0, 0, top.height / 200, 80 - width / 2, y]),
  );
  const pieces = { front, back, sleeves, opening, cut, width, y };
  yoke.set(image, pieces);
  return pieces;
}
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const plus = (p, d, t) => [p[0] + d[0] * t, p[1] + d[1] * t];
const unit = (a, b) => {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    l = Math.hypot(dx, dy);
  return [dx / l, dy / l];
};
const normal = (d) => [d[1], -d[0]];
function turn(c, p, r) {
  c.translate(...p);
  c.rotate(r);
  c.translate(-p[0], -p[1]);
}

// A continuous silhouette with a shoulder cap, a curved outside elbow/knee,
// an inside crease and tapered forearm/calf. Both sides share the same seam.
function limbShape(
  [root, joint, end],
  [cap, muscle, bend, belly, cuff],
  flatEnd = false,
) {
  const upper = unit(root, joint),
    lower = unit(joint, end),
    a = normal(upper),
    b = normal(lower);
  const cross = upper[0] * lower[1] - upper[1] * lower[0];
  const side = (sign) => {
    const outer = cross * sign >= 0,
      rad = bend * sign;
    const u = plus(joint, a, rad),
      v = plus(joint, b, rad);
    const dot = upper[0] * lower[0] + upper[1] * lower[1];
    const inset = outer
      ? bend
      : Math.max(
          bend * 1.35,
          (bend * Math.abs(cross)) / (1 + dot) + bend * 0.65,
        );
    const pre = plus(u, upper, -inset),
      post = plus(v, lower, inset);
    const n = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const miter = 1 / Math.max(0.06, n[0] * n[0] + n[1] * n[1]);
    return {
      root: plus(root, a, cap * sign),
      upper: plus(mix(root, joint, 0.45), a, muscle * sign),
      pre,
      u,
      v,
      outer,
      corner: plus(joint, n, rad * miter),
      post,
      calf: plus(mix(joint, end, 0.34), b, belly * sign),
      taper: plus(mix(joint, end, 0.79), b, (cuff + 0.35) * sign),
      end: plus(end, b, cuff * sign),
    };
  };
  const l = side(1),
    r = side(-1);
  function elbow(s, reverse) {
    const from = reverse ? s.v : s.u,
      to = reverse ? s.u : s.v,
      dest = reverse ? s.pre : s.post;
    const clockwise = cross > 0 !== reverse;
    return s.outer
      ? `L${from} A${bend} ${bend} 0 0 ${clockwise ? 1 : 0} ${to} L${dest}`
      : `Q${s.corner} ${dest}`;
  }
  return new Path2D(`M${l.root} Q${l.upper} ${l.pre} ${elbow(l, false)} Q${l.calf} ${l.taper} L${l.end}
    Q${plus(end, lower, flatEnd ? 0.7 : cuff * 0.65)} ${r.end} L${r.taper} Q${r.calf} ${r.post} ${elbow(r, true)}
    Q${r.upper} ${r.root} C${plus(r.root, upper, -cap * 1.2)} ${plus(l.root, upper, -cap * 1.2)} ${l.root}Z`);
}
function fillShape(c, shape, fill, outline, width) {
  c.fillStyle = fill;
  c.fill(shape);
  c.strokeStyle = outline;
  c.lineWidth = width;
  c.stroke(shape);
}
function skinLimb(c, bones, widths, [shadow, skin, light]) {
  const shape = limbShape(bones, widths);
  const n = normal(unit(bones[0], bones[1]));
  const wash = c.createLinearGradient(
    ...plus(bones[1], n, -widths[2]),
    ...plus(bones[1], n, widths[2]),
  );
  wash.addColorStop(0, skin);
  wash.addColorStop(0.67, skin);
  wash.addColorStop(1, light);
  fillShape(c, shape, wash, shadow, 0.72);
  c.save();
  c.clip(shape);
  // A wash along the inside of each limb picks out the calf and forearm.
  c.globalAlpha = 0.26;
  for (let i = 0; i < 2; i++) {
    const a = bones[i],
      b = bones[i + 1],
      axis = normal(unit(a, b));
    const width = i ? widths[3] : widths[1],
      end = i ? widths[4] : widths[2];
    const start = plus(mix(a, b, 0.1), axis, -width * 0.68),
      bulge = plus(mix(a, b, 0.45), axis, -width * 0.87),
      tip = plus(mix(a, b, 0.85), axis, -end * 0.77);
    path(
      c,
      `M${start} Q${bulge} ${tip} Q${plus(bulge, axis, 1.7)} ${start}Z`,
      shadow,
    );
  }
  c.restore();
}
// Mount each half of a continuous painted strip to a bone. The lower strip
// fades in at the bend, inside one outlined contour, including a folded knee.
const strips = new WeakMap();
function clothStrips(image, key, cols, rows) {
  let cache = strips.get(image);
  if (!cache) {
    cache = new Map();
    strips.set(image, cache);
  }
  if (cache.has(key)) return cache.get(key);
  const result = [0, 1].map((i) => {
    const patch = document.createElement("canvas");
    patch.width = 80;
    patch.height = 160;
    const g = patch.getContext("2d"),
      [left, right] = cols[i];
    g.drawImage(
      image,
      left * image.width,
      rows[i] * image.height,
      (right - left) * image.width,
      (rows[i + 1] - rows[i]) * image.height,
      0,
      0,
      80,
      160,
    );
    if (i) {
      const fade = g.createLinearGradient(0, 0, 0, 26);
      fade.addColorStop(0, "transparent");
      fade.addColorStop(1, "black");
      g.fillStyle = fade;
      g.globalCompositeOperation = "destination-in";
      g.fillRect(0, 0, 80, 160);
    }
    return patch;
  });
  cache.set(key, result);
  return result;
}
function clothLimb(c, bones, widths, colors, patches) {
  const [root, joint, end] = bones,
    shape = limbShape(bones, widths, true),
    [base, ink, crease] = colors;
  fillShape(c, shape, base, ink, 0.9);
  c.save();
  c.clip(shape);
  for (let i = 0; i < 2; i++) {
    const start = bones[i],
      finish = bones[i + 1],
      d = unit(start, finish),
      n = normal(d),
      len = Math.hypot(finish[0] - start[0], finish[1] - start[1]);
    const w = Math.max(...widths) + 1.3;
    c.save();
    c.transform(...n, ...d, ...start);
    if (patches)
      c.drawImage(
        patches[i],
        -w,
        i ? -widths[2] : -widths[0] * 1.2,
        2 * w,
        len + (i ? widths[2] + 1 : widths[0] * 1.2 + widths[2]),
      );
    c.restore();
  }
  const d = unit(joint, end),
    n = normal(d),
    r = widths[2],
    hem = mix(joint, end, 0.93);
  // Short curved folds give the knee/elbow volume and keep the cloth readable in profile.
  path(
    c,
    `M${plus(joint, n, -r * 0.8)} Q${plus(joint, d, 2)} ${plus(mix(joint, end, 0.15), n, r * 0.42)} M${plus(hem, n, -widths[4])} Q${plus(hem, d, 1.35)} ${plus(hem, n, widths[4])}`,
    null,
    crease,
    0.65,
  );
  c.restore();
}
const seats = new WeakMap();
function trousers(c, image, piece, legs) {
  const white = piece.art === "dobok-trousers",
    w = white ? 8 : 9.3;
  const colors = white
    ? ["#e8dece", "#857968", "#bbae9b"]
    : ["#80816f", "#484b43", "#606053"];
  path(
    c,
    "M68 109 Q80 106 92 109 L96 128 Q90 134 80 136 Q69 133 64 131Z",
    colors[0],
  );
  for (const [i, leg] of legs.entries()) {
    const [hip, knee, ankle] = leg,
      hem = mix(knee, ankle, 0.975);
    const col = i
      ? [
          [0.56, 0.84],
          [0.56, 0.89],
        ]
      : [
          [0.17, 0.45],
          [0.12, 0.43],
        ];
    clothLimb(
      c,
      [hip, knee, hem],
      [w, w * 1.05, w * 0.93, w * 1.08, piece.trousers.cuff],
      colors,
      image && clothStrips(image, i, col, [0.29, 0.65, 0.99]),
    );
  }
  if (!image) return;
  if (!seats.has(image)) {
    const seat = document.createElement("canvas");
    seat.width = image.width;
    seat.height = Math.ceil(image.height * 0.38);
    const g = seat.getContext("2d");
    g.drawImage(image, 0, 0);
    const fade = g.createLinearGradient(0, seat.height * 0.5, 0, seat.height);
    fade.addColorStop(0, "black");
    fade.addColorStop(1, "transparent");
    g.globalCompositeOperation = "destination-in";
    g.fillStyle = fade;
    g.fillRect(0, 0, seat.width, seat.height);
    seats.set(image, seat);
  }
  stamp(c, seats.get(image), 80, 108, piece.trousers.width, 29, 0.5, 0);
}
function ornament(c, items, slot) {
  const item = items[slot];
  if (item) stamp(c, item.image, ...item.piece.fit);
}
function arm(c, rig, i, skin, top, pattern, sleeve, items) {
  const bones = rig.bones,
    [a, b, z] = bones;
  if (top.sleeve) {
    const start = mix(b, z, 0.84);
    skinLimb(
      c,
      [start, mix(start, z, 0.5), z],
      [2.45, 2.5, 2.2, 2.15, 1.9],
      skin,
    );
    const fabric =
      sleeve &&
      clothStrips(
        sleeve,
        "sleeve",
        [
          [0.18, 0.82],
          [0.18, 0.82],
        ],
        [0.055, 0.53, 0.99],
      );
    clothLimb(
      c,
      [a, b, mix(b, z, 0.92)],
      [5.5, 6.9, 5.5, 7.6, 5.45],
      ["#ece1cf", "#958878", "#baab95"],
      fabric,
    );
  } else if (pattern?.sleeves.length) {
    const { cut, width, y } = pattern,
      [cx, cy] = cut.cuff,
      px = 80 + ((i ? 1 : -1) * (100 - cx) * width) / 200,
      py = y + (cy * top.height) / 200;
    const rootX = i ? 95 : 65,
      d = unit(a, b),
      n = normal(d);
    const length = Math.hypot(py - 73, px - rootX);
    const cuff = plus(a, d, length);
    // Skin begins inside the printed cuff. A curved cloth underarm joins
    // the rotating cap to the side seam throughout the shoulder lift.
    const start = plus(a, d, Math.max(1, length - 3));
    skinLimb(c, [start, b, z], [3.95, 4.2, 3.05, 4, 1.85], skin);
    const inner = i ? -1 : 1;
    const seam = [rootX + inner * 1.6, 82];
    path(
      c,
      `M${plus(cuff, n, 3.8)} Q${plus(a, n, 6)} ${plus(a, d, -4)}
        Q${[rootX + inner * 4, a[1] - 2]} ${seam}
        Q${plus(mix(a, cuff, 0.5), n, inner * 3.8)} ${plus(cuff, n, -3.8)}Z`,
      top.color,
    );
    const angle =
      Math.atan2(b[1] - a[1], b[0] - a[0]) -
      Math.atan2(py - 73, px - (i ? 95 : 65));
    c.save();
    c.translate(...a);
    c.rotate(angle);
    c.translate(-(i ? 95 : 65), -73);
    stamp(c, pattern.sleeves[i], 80, y, width, top.height, 0.5, 0);
    c.restore();
  } else skinLimb(c, bones, [4.45, 5, 3.05, 4, 1.85], skin);
  c.save();
  c.translate(...z);
  c.rotate(rig.handAngle);
  path(
    c,
    "M-1.9 -1.6 Q-2.6 .3 -2.4 3.2 L-1.4 7 Q-.9 8 .1 7.4 L1.4 3.9 Q2.9 5.3 3 4.1 L2.1 .2 L1.8 -1.4Z",
    skin[1],
    skin[0],
    0.67,
  );
  c.restore();
  c.save();
  c.translate(...z);
  c.rotate(Math.atan2(z[1] - b[1], z[0] - b[0]) - Math.PI / 2);
  ornament(c, items, i ? "leftWrist" : "rightWrist");
  c.restore();
}
function torso(c, top, pattern, skin, rig) {
  if (!pattern) return;
  const { front, back, opening, width, y } = pattern;
  // Shoulder sockets meet both the raising deltoid and the stationary collar.
  const rise = 73 - rig.arms[0].bones[0][1],
    seam = top.sleeve ? "#e7dccb" : top.color;
  path(
    c,
    `M62.6 ${73 - rise} Q64 ${69 - rise} 68.5 68 L74 65 L86 65 L91.5 68 Q96 ${69 - rise} 97.4 ${73 - rise} Q94 78 93 83 L67 83 Q66 78 62.6 ${73 - rise}Z`,
    pattern.sleeves.length || top.sleeve ? seam : skin[1],
  );
  stamp(c, back, 80, y, width, top.height, 0.5, 0);
  c.save();
  c.clip(opening);
  path(
    c,
    "M75.4 54 Q76.6 62 73.6 64.5 L66.5 68.5 Q71 78 80 85 Q90 78 93.5 68.5 L86.4 64.5 Q83.4 62 84.6 54Z",
    skin[1],
    skin[0],
    0.65,
  );
  path(c, "M75.7 57.3 Q80 62 84.4 57.5 L84.1 60.1 Q80 64.4 76 61.1Z", skin[0]);
  c.restore();
  // The undershirt extends under both lapels, including their antialiased edges.
  if (top.sleeve)
    path(c, "M72 73.8 Q80 77 88 73.8 L87 83 H73Z", "#f5eddd", "#c0b5a3", 0.48);
  c.save();
  if (top.tucked)
    c.clip(
      new Path2D(
        "M0 0 H160 V100 H99 Q95 104 92 109 L91 115 H69 L68 109 Q65 104 61 100 H0Z",
      ),
    );
  stamp(c, front, 80, y, width, top.height, 0.5, 0);
  c.restore();
}
function skirt(c, image, piece, rig) {
  c.save();
  turn(c, [80, 109], rig.skirt);
  stamp(c, image, 80, 108, piece.width, piece.height, 0.5, 0);
  c.restore();
}
export function drawRigged(c, look, motion, images, portrait) {
  const r = skeleton(motion),
    { shirt, sleeve, wig, bottom, foot, ornaments } = images;
  const top = clothes.top[look.top],
    lower = clothes.bottom[look.bottom],
    skin = complexions[look.skin];
  const pattern = shirt && shirtPattern(shirt, top);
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
    if (!lower.trousers) skinLimb(c, leg, [5.9, 7.25, 4.05, 6.35, 2.65], skin);
    shoe(c, foot, clothes.feet[look.feet], leg, i, skin, i ? r.foot : 0);
  }
  c.save();
  turn(c, [80, 110], r.chest);
  path(c, "M69 89 H91 L92 118 Q80 122 68 118Z", top.color);
  c.restore();
  if (lower.trousers) trousers(c, bottom, lower, r.legs);
  else {
    path(
      c,
      "M68 109 Q80 106 92 109 Q95 120 96 135 L84 136 L80 130 L77 136 H64 Q64 120 68 109Z",
      lower.color,
    );
    // The fitted lining follows the lifted thigh under every skirt.
    for (const [hip, knee] of r.legs) {
      const n = normal(unit(hip, knee)),
        hem = mix(hip, knee, 0.22);
      path(
        c,
        `M${plus(hip, n, 6.35)} L${plus(hem, n, 6.0)} Q${plus(hem, unit(hip, knee), 1.6)} ${plus(hem, n, -6.0)} L${plus(hip, n, -6.35)}Z`,
        lower.color,
      );
    }
    if (!top.tucked) skirt(c, bottom, lower, r);
  }
  c.save();
  turn(c, [80, 110], r.chest);
  r.arms.forEach((a, i) => arm(c, a, i, skin, top, pattern, sleeve, ornaments));
  torso(c, top, pattern, skin, r);
  ornament(c, ornaments, "neck");
  ornament(c, ornaments, "lapel");
  c.save();
  turn(c, [80, 59], r.head);
  drawHead(c, look, wig);
  for (const slot of ["eyes", "crown", "pin"]) ornament(c, ornaments, slot);
  c.restore();
  c.restore();
  if (!lower.trousers && top.tucked) skirt(c, bottom, lower, r);
  c.save();
  turn(c, [80, 109], lower.trousers ? 0 : r.skirt);
  ornament(c, ornaments, "hip");
  c.restore();
  // Reuse the actual arm surface where the forearm passes in front of clothes.
  // Clip along the forearm so the original outer contour is identical at the elbow.
  c.save();
  turn(c, [80, 110], r.chest);
  r.arms.forEach((a, i) => {
    const [, b, z] = a.bones;
    if (Math.min(b[0], z[0]) > 104 || Math.max(b[0], z[0]) < 56) return;
    const d = unit(b, z),
      n = normal(d),
      base = plus(b, d, 1.2),
      tip = plus(z, d, 10),
      w = top.sleeve ? 8 : 4.8;
    c.save();
    c.clip(
      new Path2D(
        `M${plus(base, n, w)} L${plus(tip, n, w)} L${plus(tip, n, -w)} L${plus(base, n, -w)}Z`,
      ),
    );
    arm(c, a, i, skin, top, pattern, sleeve, ornaments);
    c.restore();
  });
  c.restore();
  c.restore();
}
