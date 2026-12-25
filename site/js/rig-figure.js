import { clothes } from "./wardrobe.js?v=post";
import { complexions } from "./portrait.js?v=shoulders";
import { path, stamp, shoe, footBase } from "./figure.js?v=shoulders";
import { skeleton } from "./rig.js?v=leap";
import {
  drawNeckBack,
  drawChestAccessories,
  drawDressedHead,
  drawHipAccessories,
  drawForearmAccessories,
  drawLegAccessories,
} from "./rig-accessories.js?v=shoulders";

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
  "rugby-shirt": {
    arm: "M0 0 H45 Q52 32 48 62 L46 84 L39 101 H0Z",
    neck: "M80 -2 H124 L122 13 Q117 28 102 45 Q92 35 81 16Z",
    cuff: [21, 82],
  },
  "gothic-bodice": { strapWidth: 32.5 },
  "sugarplum-top": { strapWidth: 30.5 },
  "cotton-wrap": { neck: "M74 -2 H128 Q126 13 100 53 Q81 24 74 1Z" },
  "fern-bodice": { strapWidth: 32.5 },
  "parade-vest": {
    neck: "M60 -2 H141 Q136 9 112 20 L101 34 Q91 21 78 17 Q64 12 60 1Z",
  },
  "berry-vest": { neck: "M55 -2 H144 Q140 33 102 73 Q70 40 55 1Z" },
};
const yoke = new WeakMap();

// Only the narrow strip that straddles an armscye stretches. Its torso edge
// stays sewn to the front; its other edge follows the rotated sleeve cap.
// The original painted pixels continue across the join, including stripes.
function seamRows(edge, right, width, height, y) {
  const rows = [];
  const ctx = document.createElement("canvas").getContext("2d");
  for (let v = 0; y + (v / 200) * height <= 77; v += 8) {
    if (!ctx.isPointInPath(edge, 1, v + 0.01)) break;
    let lo = 0,
      hi = 100;
    for (let j = 0; j < 9; j++) {
      const mid = (lo + hi) / 2;
      if (ctx.isPointInPath(edge, mid, v + 0.01)) lo = mid;
      else hi = mid;
    }
    const row = [-4, 0, 4].map((delta) => {
      const u = right ? 200 - lo - delta : lo + delta;
      return {
        u: u / 200,
        v: v / 200,
        x: 80 + (u / 200 - 0.5) * width,
        y: y + (v / 200) * height,
      };
    });
    rows.push(row);
  }
  return rows;
}
function texturedTriangle(c, image, a, b, d) {
  const dx = b.u - a.u,
    dy = b.v - a.v,
    ex = d.u - a.u,
    ey = d.v - a.v;
  const det = dx * ey - ex * dy;
  const ax = ((b.x - a.x) * ey - (d.x - a.x) * dy) / det;
  const ay = ((b.y - a.y) * ey - (d.y - a.y) * dy) / det;
  const bx = ((d.x - a.x) * dx - (b.x - a.x) * ex) / det;
  const by = ((d.y - a.y) * dx - (b.y - a.y) * ex) / det;
  if (Math.abs(ax * by - ay * bx) < 0.01) return;
  c.save();
  // Cover the half-pixel antialias fringe on the diagonal shared by two cells.
  const cx = (a.x + b.x + d.x) / 3,
    cy = (a.y + b.y + d.y) / 3;
  c.beginPath();
  for (const [i, p] of [a, b, d].entries()) {
    const factor = 1 + 0.26 / Math.max(0.3, Math.hypot(p.x - cx, p.y - cy));
    const x = cx + (p.x - cx) * factor,
      y = cy + (p.y - cy) * factor;
    if (i) c.lineTo(x, y);
    else c.moveTo(x, y);
  }
  c.closePath();
  c.clip();
  c.transform(
    ax,
    ay,
    bx,
    by,
    a.x - ax * a.u - bx * a.v,
    a.y - ay * a.u - by * a.v,
  );
  c.drawImage(image, 0, 0, 1, 1);
  c.restore();
}
function sewCap(c, pattern, i, shoulder, radians) {
  const rootX = i ? 95 : 65;
  radians = Math.atan2(Math.sin(radians), Math.cos(radians));
  const moving = [1, 0.5, 0].map((weight) => ({
    cos: Math.cos(radians * weight),
    sin: Math.sin(radians * weight),
    lift: (shoulder[1] - 73) * weight,
  }));
  let last;
  for (const row of pattern.joins[i]) {
    const current = row.map((p, col) => {
      const m = moving[col],
        dx = p.x - rootX,
        dy = p.y - 73;
      return {
        ...p,
        x: rootX + m.cos * dx - m.sin * dy,
        y: 73 + m.lift + m.sin * dx + m.cos * dy,
      };
    });
    if (last)
      for (let j = 0; j < 2; j++) {
        texturedTriangle(
          c,
          pattern.image,
          last[j],
          last[j + 1],
          current[j + 1],
        );
        texturedTriangle(c, pattern.image, last[j], current[j + 1], current[j]);
      }
    last = current;
  }
}
function shirtPattern(image, top) {
  if (yoke.has(image)) return yoke.get(image);
  const cut = cuts[top.art],
    width = top.width || 60,
    y = 62.4;
  // These prints already have an open neckline and a painted strap edge.
  if (cut.strapWidth) {
    const pieces = { front: image, sleeves: [], cut, width, y };
    yoke.set(image, pieces);
    return pieces;
  }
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
  const sleeves = [],
    joins = [];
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
      joins.push(seamRows(edge, right, width, top.height, y));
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
  const pieces = { image, front, back, sleeves, joins, opening, cut, width, y };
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
    const inset = outer ? bend : bend * (1 + Math.abs(cross) / (1 + dot));
    const pre = plus(u, upper, -inset),
      post = plus(v, lower, inset);
    const n = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const miter = 1 / Math.max(0.06, n[0] * n[0] + n[1] * n[1]);
    return {
      root: plus(root, a, cap * sign),
      upper: plus(mix(root, pre, 0.45), a, (muscle - bend * 0.45) * sign),
      pre,
      u,
      v,
      outer,
      corner: plus(joint, n, rad * miter),
      post,
      calf: plus(mix(post, end, 0.34), b, (belly - bend * 0.66) * sign),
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
    // Keep a full radius at the outside even at maximum flexion.
    // On the inside, round off the intersection of the two seams.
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
  // Shade just the compressed fabric on the inside of a bent joint.
  const u = unit(root, joint),
    turn = u[0] * d[1] - u[1] * d[0];
  const flex = Math.max(0, 0.95 - u[0] * d[0] - u[1] * d[1]);
  if (flex > 0) {
    const sign = -Math.sign(turn);
    const start = plus(plus(joint, n, sign * r), d, r * Math.abs(turn));
    const tip = plus(joint, n, sign * r * (0.92 - Math.min(1, flex) * 0.94));
    const mid = mix(start, tip, 0.56);
    c.globalAlpha = Math.min(0.68, flex * 0.7);
    path(
      c,
      `M${start} Q${plus(mid, d, -0.85)} ${tip} Q${plus(mid, d, 1.1)} ${start}Z`,
      crease,
    );
    c.globalAlpha = 1;
  }
  path(
    c,
    `M${plus(hem, n, -widths[4])} Q${plus(hem, d, 1.35)} ${plus(hem, n, widths[4])}`,
    null,
    crease,
    0.65,
  );
  c.restore();
}
const seats = new WeakMap();
function trousers(c, image, piece, legs, tucked) {
  const white = piece.art === "dobok-trousers",
    w = white ? 8 : 9.3;
  const colors = white
    ? ["#e8dece", "#857968", "#bbae9b"]
    : ["#80816f", "#484b43", "#606053"];
  path(
    c,
    "M68 113 Q80 112 92 113 L96 128 Q90 134 80 136 Q69 133 64 131Z",
    colors[0],
  );
  for (const [i, leg] of legs.entries()) {
    const [hip, knee, ankle] = leg,
      hem = mix(knee, ankle, tucked ? 0.37 : 0.975);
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
      [w, w * 1.05, w * 0.93, w * 1.08, tucked ? 5.5 : piece.trousers.cuff],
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
    // Match the full waistband to a tucked bodice and taper the print
    // back to the leg width before the articulated thighs take over.
    const { waist, width } = piece.trousers;
    for (let y = 0; y < seat.height; y++) {
      const span = width + (waist - width) * (1 - y / seat.height) ** 2;
      const w = (span / waist) * seat.width;
      g.drawImage(image, 0, y, image.width, 1, (seat.width - w) / 2, y, w, 1);
    }
    const fade = g.createLinearGradient(0, seat.height * 0.5, 0, seat.height);
    fade.addColorStop(0, "black");
    fade.addColorStop(1, "transparent");
    g.globalCompositeOperation = "destination-in";
    g.fillStyle = fade;
    g.fillRect(0, 0, seat.width, seat.height);
    seats.set(image, seat);
  }
  stamp(c, seats.get(image), 80, 108, piece.trousers.waist, 29, 0.5, 0);
}
// The high waist stays on the pelvis. The two cuffed panels below it pivot
// independently at the hip, carrying their pockets with them through a kick.
function shorts(c, image, piece, legs) {
  const { width, height, color } = piece;
  const top = 107.6,
    left = 80 - width / 2;
  path(
    c,
    "M68 113 Q80 112 92 113 L96 128 Q92 133 80 136 Q68 133 64 129Z",
    color,
  );
  if (!image) return;
  const rotations = legs.map(([hip, knee]) => ({
    hip,
    radians: Math.atan2(knee[1] - hip[1], knee[0] - hip[0]) - Math.PI / 2,
  }));
  function rotatePanel(point, leg, weight) {
    const { hip, radians } = rotations[leg],
      theta = radians * weight;
    const x = point[0] - hip[0],
      y = point[1] - hip[1];
    return [
      hip[0] + x * Math.cos(theta) - y * Math.sin(theta),
      hip[1] + x * Math.sin(theta) + y * Math.cos(theta),
    ];
  }
  for (const side of [0, 1]) {
    let last;
    for (const v of [0, 0.19, 0.35, 0.48, 0.59, 0.73, 1]) {
      // Both legs share the sewn rise down to the fork. Beyond it the
      // cuff and pocket move with their own thigh, including during a kick.
      const weight = Math.max(0, Math.min(1, (v - 0.16) / 0.4));
      const split = Math.max(0, Math.min(1, (v - 0.53) / 0.22));
      const row = [0, 0.5, 1].map((fraction) => {
        const u = (side + fraction) / 2,
          p = [left + width * u, top + height * v];
        const pose = rotatePanel(p, side, weight);
        const other = rotatePanel(p, 1 - side, weight);
        const center = 1 - Math.min(1, Math.abs(u - 0.5) * 4);
        const [x, y] = mix(pose, other, center * (1 - split) * 0.5);
        return { u, v, x, y };
      });
      if (last)
        for (let k = 0; k < 2; k++) {
          texturedTriangle(c, image, last[k], last[k + 1], row[k + 1]);
          texturedTriangle(c, image, last[k], row[k + 1], row[k]);
        }
      last = row;
    }
  }
}

// The inside seams leave the neckline and open front visible. The hem
// opens back out to the full shirt width below each jacket.
const outerFits = {
  "bat-cardigan": {
    cuff: 0.89,
    wing: true,
    spans: [35, 34, 32, 37],
    inside:
      "M71 48 H89 L92 68 L94 85 L98 100 L115 106 V145 H45 V106 L62 100 L66 85 L68 68Z",
  },
  "ribbon-bolero": {
    cuff: 0.68,
    spans: [36, 34, 31, 37],
    inside:
      "M70 48 H90 L92 68 L94 82 L99 94 L115 99 V145 H45 V99 L61 94 L66 82 L68 68Z",
  },
  "patch-vest": {
    spans: [35, 34, 34, 37],
    inside:
      "M74 48 H86 V63 L90 67 L94 73 L95 84 L99 92 V110 L110 116 V145 H50 V116 L61 110 V92 L65 84 L66 73 L70 67 L74 63Z",
  },
};
// The scalloped knit joins the elbow to the side seam. It folds into the
// sleeve as the arm lowers, without crossing over itself above the shoulder.
function cardiganWing(c, root, elbow, side, knit, colors) {
  const seam = [80 + side * 14, 94 - (73 - root[1]) * 3];
  const along = unit(elbow, seam);
  const point = (t, depth) =>
    plus(mix(elbow, seam, t), normal(along), side * depth);
  const wing = new Path2D(
    `M${root} L${elbow} Q${point(0.14, 8)} ${point(0.33, 4)}
     Q${point(0.5, 8)} ${point(0.67, 3)} Q${point(0.84, 7)} ${seam}Z`,
  );
  fillShape(c, wing, colors[0], colors[1], 0.7);
  c.save();
  c.clip(wing);
  c.translate(...root);
  c.scale(side, 1);
  c.drawImage(knit, -3, -30, 34, 64);
  c.restore();
}
function layerSleeve(c, layer, arm, side) {
  const fit = outerFits[layer.piece.art];
  const [root, elbow, wrist] = arm.bones,
    d = unit(root, elbow);
  const end = mix(elbow, wrist, fit.cuff),
    out = side ? 1 : -1;
  const colors = fit.wing
    ? ["#60374c", "#483043", "#855971"]
    : ["#ecdbb9", "#9b8066", "#c1a789"];
  // Keep the underarm closed as the sleeve head lifts away from the side seam.
  path(
    c,
    `M${root} L${[80 + out * 11, 66.5]} L${[80 + out * 13, 83]}
      Q${[80 + out * 17, 79]} ${plus(root, normal(d), out * 3.5)}Z`,
    colors[0],
  );
  const strip = clothStrips(
    layer.sleeve,
    "cable",
    [
      [0.28, 0.75],
      [0.32, 0.72],
    ],
    [0.045, 0.55, 0.97],
  );
  if (fit.wing) cardiganWing(c, root, elbow, out, strip[0], colors);
  clothLimb(
    c,
    [root, elbow, end],
    fit.wing ? [6.0, 7.4, 6.2, 6.8, 4.25] : [5.65, 6.65, 5.4, 6.1, 3.9],
    colors,
    strip,
  );
}
function layerBody(c, layer, rise) {
  if (!layer?.image) return;
  // Follow the shoulder up to the sleeve cap. Keep the armhole close
  // to the armpit, then flare back out below it for the pockets and hem.
  const [cap, shoulder, pit, hem] = outerFits[layer.piece.art].spans;
  const [, center, , height] = layer.piece.fit;
  const top = center - height / 2;
  fittedPanel(c, layer.image, [
    [0, cap, top, top - 1.8 - rise * 0.75],
    [
      0.19,
      shoulder,
      top + 0.19 * height,
      top + 0.19 * height - 1.6 - rise * 0.72,
    ],
    [0.5, pit, top + 0.5 * height, top + 0.5 * height - rise * 0.24],
    [1, hem, top + height, top + height],
  ]);
}
function arm(c, rig, i, skin, top, pattern, sleeve, items) {
  const bones = rig.bones,
    [a, b, z] = bones;
  const outer = items.outer;
  if (outer?.sleeve) {
    // Sleeves under a knit are tucked inside its cuff. Only draw the
    // exposed forearm so a puff sleeve cannot poke out of the knit.
    const start = mix(b, z, outerFits[outer.piece.art].cuff - 0.12);
    skinLimb(c, [start, mix(start, z, 0.5), z], [3.1, 3, 2.5, 2.3, 1.85], skin);
    layerSleeve(c, outer, rig, i);
  } else if (top.sleeve) {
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
    // Skin begins inside the printed cuff. A curved cloth underarm joins
    // the rotating cap to the side seam throughout the shoulder lift.
    const start = plus(a, d, Math.max(1, length - 3));
    skinLimb(c, [start, b, z], [3.95, 4.2, 3.05, 4, 1.85], skin);
    const inward = i ? -1 : 1;
    const inset = plus(a, d, length * 0.77);
    const seam = [rootX + inward * 1.1, 84.4];
    path(
      c,
      `M${plus(inset, n, -inward * 3.5)} Q${plus(a, n, -inward * 4.5)} ${plus(a, d, -3.5)}
      L${[rootX + inward * 5, 70]} L${seam}
      Q${plus(mix(a, inset, 0.57), n, inward * 4.4)} ${plus(inset, n, inward * 3.5)}Z`,
      top.color,
    );
    const angle =
      Math.atan2(b[1] - a[1], b[0] - a[0]) -
      Math.atan2(py - 73, px - (i ? 95 : 65));
    sewCap(c, pattern, i, a, angle);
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
  // Close the fingers into the guard as the knee chambers.
  const fist = rig.grip;
  path(
    c,
    `M-1.9 -1.6 Q${-2.6 - fist} .3 ${-2.4 - fist} 3.2
      L${-1.4 - 1.6 * fist} ${7 - 1.6 * fist} Q-.9 ${8 - 1.4 * fist} ${0.1 + 2.3 * fist} ${7.4 - 1.8 * fist}
      L${1.4 + 1.6 * fist} 3.9 Q${2.9 + fist} ${5.3 - fist} ${3 + 0.5 * fist} ${4.1 - 1.7 * fist} L2.1 .2 L1.8 -1.4Z`,
    skin[1],
    skin[0],
    0.67,
  );
  if (fist > 0) {
    c.globalAlpha *= fist;
    path(c, "M2.8 3.9 Q1.2 3.8 .2 2.1", null, skin[0], 0.5);
  }
  c.restore();
  const covered = outer?.sleeve
    ? outerFits[outer.piece.art].cuff
    : top.sleeve
      ? 0.92
      : 0;
  drawForearmAccessories(c, items, rig, i, covered);
}
// Each row registers a horizontal strip of the print to the chest.
function fittedPanel(c, image, rows) {
  let last;
  for (const [v, span, middle, edge] of rows) {
    const row = [
      { u: 0, v, x: 80 - span / 2, y: edge },
      { u: 0.5, v, x: 80, y: middle },
      { u: 1, v, x: 80 + span / 2, y: edge },
    ];
    if (last)
      for (let j = 0; j < 2; j++) {
        texturedTriangle(c, image, last[j], last[j + 1], row[j + 1]);
        texturedTriangle(c, image, last[j], row[j + 1], row[j]);
      }
    last = row;
  }
}
function neckline(c, top, pattern, skin, items, rise) {
  const { back, opening, width, y } = pattern;
  const neckShadow = "M75.7 57.3 Q80 62 84.4 57.5 L84.1 60.1 Q80 64.4 76 61.1Z";
  // Continuous shoulders run from the arm roots into the neck. Front prints
  // conceal the inner portion; open shoulders and low necks reveal the skin.
  const covered = pattern.sleeves.length || top.sleeve;
  if (pattern.cut.strapWidth) {
    drawNeckBack(c, items);
    const slope = 67.7 - rise * 0.55;
    const clavicles = `M66.8 ${slope} Q70 ${65.7 - rise * 0.28} 73.5 63.6
      Q76.7 61 75.4 54 H84.6 Q83.3 61 86.5 63.6
      Q90 ${65.7 - rise * 0.28} 93.2 ${slope}`;
    path(
      c,
      `${clavicles} Q96 ${69 - rise} 96 74 L93.4 83.3 H66.6 L64 74 Q64 ${69 - rise} 66.8 ${slope}Z`,
      skin[1],
    );
    path(c, clavicles, null, skin[0], 0.65);
    path(c, neckShadow, skin[0]);
    return;
  }
  if (covered)
    path(
      c,
      `M63.3 ${73 - rise} Q64 ${69 - rise} 68.5 68 L74 65 L86 65 L91.5 68 Q96 ${69 - rise} 96.7 ${73 - rise} Q93.3 78 92.8 83 H67.2 Q66.7 78 63.3 ${73 - rise}Z`,
      top.color,
    );
  else
    path(
      c,
      `M75.4 55 Q76.7 61 73.5 63.6
      Q70 65.7 66.8 ${67.7 - rise * 0.45} Q62.1 ${68.1 - rise} 61.7 ${73.4 - rise}
      Q64.9 76.8 66.9 83.3 L93.1 83.3 Q95.1 76.8 98.3 ${73.4 - rise}
      Q97.9 ${68.1 - rise} 93.2 ${67.7 - rise * 0.45} Q90 65.7 86.5 63.6
      Q83.3 61 84.6 55Z`,
      skin[1],
    );
  if (top.sleeve)
    path(
      c,
      `M62.4 ${71 - rise} Q64 ${66.5 - rise} 68.2 66.2 L73 64 H87 L91.8 66.2 Q96 ${66.5 - rise} 97.6 ${71 - rise} L94 78 H66Z`,
      top.color,
    );
  stamp(c, back, 80, y, width, top.height, 0.5, 0);
  drawNeckBack(c, items);
  c.save();
  c.clip(opening);
  path(
    c,
    "M75.4 54 Q76.6 62 73.6 64.5 L66.5 68.5 Q71 78 80 85 Q90 78 93.5 68.5 L86.4 64.5 Q83.4 62 84.6 54Z",
    skin[1],
    skin[0],
    0.65,
  );
  path(c, neckShadow, skin[0]);
  c.restore();
  // The undershirt extends under both lapels, including their antialiased edges.
  if (top.sleeve)
    path(c, "M72 73.8 Q80 77 88 73.8 L87 83 H73Z", "#f5eddd", "#c0b5a3", 0.48);
}
function torso(c, top, pattern, skin, rise, items) {
  if (!pattern) return;
  const { front, width, y } = pattern;
  neckline(c, top, pattern, skin, items, rise);
  if (top.art === "cotton-wrap") {
    // A separate dobok front has no sleeve cutout. Fit the armholes to
    // the sleeve roots without shrinking the knot, belt or lower vents.
    fittedPanel(c, front, [
      [0, 39, y, y - 2 - rise * 0.78],
      [0.14, 38, y + 9.1, y + 7.1 - rise * 0.7],
      [0.34, 36.5, y + 22.1, y + 22.1 - rise * 0.22],
      [0.51, 43, y + 33.15, y + 33.15],
      [0.63, width, y + 40.95, y + 40.95],
      [1, width, y + top.height, y + top.height],
    ]);
    return;
  }
  if (!top.tucked) {
    stamp(c, front, 80, y, width, top.height, 0.5, 0);
    return;
  }
  // The bodice's decorative peplum belongs below the waistband. Bring the
  // printed waist down into the band in one continuous, gently fitted contour.
  const waist = 94,
    hem = 115,
    sourceWaist = ((waist - y) / top.height) * front.height;
  c.save();
  c.clip(
    new Path2D(
      "M0 0 H160 V88 H98 Q94 90 93.2 96 Q93 102 93.5 108 L91 116 H69 L66.5 108 Q67 102 66.8 96 Q66 90 62 88 H0Z",
    ),
  );
  if (pattern.cut.strapWidth)
    fittedPanel(c, front, [
      [0, pattern.cut.strapWidth, 62.6, 66.6 - rise * 0.64],
      [0.21, 32.8, 75, 75 - rise * 0.3],
      [0.32, 31.6, 80, 80],
      [0.46, 36, 86.5, 86.5],
      [sourceWaist / front.height, width, waist, waist],
    ]);
  else
    c.drawImage(
      front,
      0,
      0,
      front.width,
      sourceWaist,
      80 - width / 2,
      y,
      width,
      waist - y + 0.1,
    );
  c.drawImage(
    front,
    0,
    sourceWaist,
    front.width,
    front.height * 0.84 - sourceWaist,
    80 - width / 2,
    waist,
    width,
    hem - waist,
  );
  c.restore();
}
function skirt(c, image, piece, rig) {
  c.save();
  turn(c, [80, 109], rig.skirt);
  stamp(c, image, 80, 108, piece.width, piece.height, 0.5, 0);
  c.restore();
}
// Short, game-clock driven accents around the working foot and hands.
// Stagger their radius and brightness so the costume stays readable.
function flourish(c, rig, phase) {
  const points = [
    ...rig.legs.filter((leg) => leg[2][1] < 209).map((leg) => leg[2]),
    ...rig.arms.map(({ bones: [, , [x, y]] }) => [
      80 + (x - 80) * Math.cos(rig.chest) - (y - 110) * Math.sin(rig.chest),
      110 + (x - 80) * Math.sin(rig.chest) + (y - 110) * Math.cos(rig.chest),
    ]),
  ];
  for (const [i, p] of points.entries()) {
    for (let j = 0; j < 5; j++) {
      const t = (phase - j * 0.035) / 0.85;
      if (t <= 0 || t >= 1) continue;
      const a = j * 2.4 + i,
        d = 9 + 22 * t;
      const x = p[0] + Math.cos(a) * d,
        y = p[1] + Math.sin(a) * d - t * 6;
      if (
        x + rig.offset[0] < -21 ||
        x + rig.offset[0] > 181 ||
        y + rig.offset[1] < 6 ||
        y > 225
      )
        continue;
      c.save();
      c.translate(x, y);
      c.globalAlpha = Math.sin(t * Math.PI);
      const size = (j % 2 ? 2.9 : 4.7) * Math.sqrt(c.globalAlpha);
      c.scale(size, size);
      path(
        c,
        "M0 -1 Q.12 -.12 .86 0 Q.12 .12 0 1 Q-.12 .12 -.86 0 Q-.12 -.12 0 -1Z",
        j % 2 ? "#ffdf81" : "#fffde8",
        "#b67b36",
        0.13,
      );
      c.restore();
    }
  }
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
    const air = Math.max(0, motion.height ?? 0);
    c.save();
    c.globalAlpha *= 1 - air / 38;
    c.fillStyle = "#30433432";
    c.beginPath();
    c.ellipse(80, 225, 34 - air * 0.48, 3.2, 0, 0, 2 * Math.PI);
    c.fill();
    c.restore();
    c.translate(...r.offset);
    if (motion.spark != null) flourish(c, r, motion.spark);
  }
  const feet = clothes.feet[look.feet];
  const looseHem = lower.trousers && !ornaments.calves;
  for (const [i, leg] of r.legs.entries()) {
    if (!lower.trousers) skinLimb(c, leg, [5.9, 7.25, 4.05, 6.35, 2.65], skin);
    const rotation = r.feet[i];
    footBase(c, feet, leg, i, skin, rotation);
    if (looseHem && foot) {
      // The foot rotates independently. Clip tall laces and ribbons at
      // the shin's moving hem so they cannot stick out beside the cuff.
      const [, knee, ankle] = leg;
      const d = unit(knee, ankle),
        n = normal(d),
        hem = mix(knee, ankle, 0.975);
      const edge = plus(hem, d, -0.55),
        out = plus(ankle, d, 30);
      c.save();
      const mask = new Path2D(
        `M${plus(edge, n, -30)} L${plus(edge, n, 30)} L${plus(out, n, 30)} L${plus(out, n, -30)}Z`,
      );
      // The toe can point up past the plane of the cuff during a windup.
      const toe = new Path2D();
      toe.rect(-22, -4, 44, 24);
      mask.addPath(
        toe,
        new DOMMatrix().translate(...ankle).rotate((rotation * 180) / Math.PI),
      );
      c.clip(mask);
      shoe(c, foot, feet, leg, i, rotation);
      c.restore();
    }
  }
  c.save();
  turn(c, [80, 110], r.chest);
  path(c, "M69 89 H91 L92 118 Q80 122 68 118Z", top.color);
  c.restore();
  // Only the shirt tucks into the waistband. Draw the outer panels
  // after every kind of bottom, in the coordinate system of the chest.
  function drawShirt() {
    c.save();
    turn(c, [80, 110], r.chest);
    r.arms.forEach((a, i) =>
      arm(c, a, i, skin, top, pattern, sleeve, ornaments),
    );
    const outerFit =
      ornaments.outer?.image && outerFits[ornaments.outer.piece.art];
    const sleeveless = !top.sleeve && !pattern?.sleeves.length;
    if (outerFit && (outerFit.cuff || sleeveless || top.art === "wrap"))
      c.clip(new Path2D(outerFit.inside));
    torso(c, top, pattern, skin, motion.shoulderRise, ornaments);
    c.restore();
  }
  if (top.tucked) drawShirt();
  const hasSkirt = !lower.trousers && !lower.shorts;
  if (lower.trousers)
    trousers(c, bottom, lower, r.legs, Boolean(ornaments.calves));
  else if (lower.shorts) shorts(c, bottom, lower, r.legs);
  else {
    path(
      c,
      "M68 113 Q80 112 92 113 Q95 120 96 135 L84 136 L80 130 L77 136 H64 Q64 120 68 113Z",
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
  }
  for (const [i, leg] of r.legs.entries()) {
    if (!looseHem) {
      drawLegAccessories(c, ornaments, leg, i, lower, feet);
      shoe(c, foot, feet, leg, i, r.feet[i]);
    }
  }
  if (hasSkirt) skirt(c, bottom, lower, r);
  if (!top.tucked) drawShirt();
  c.save();
  turn(c, [80, 110], r.chest);
  layerBody(c, ornaments.outer, motion.shoulderRise);
  drawChestAccessories(c, ornaments, top);
  c.save();
  turn(c, [80, 59], r.head);
  drawDressedHead(c, look, wig, ornaments);
  c.restore();
  c.restore();
  c.save();
  // The uniform belt moves with its jacket. Skirt waistbands follow the hips.
  if (top.sleeve || top.art === "jacket") turn(c, [80, 110], r.chest);
  else if (hasSkirt) turn(c, [80, 109], r.skirt);
  drawHipAccessories(c, ornaments, lower, top);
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
      w =
        top.sleeve || ornaments.outer?.sleeve
          ? 9
          : ornaments.forearms
            ? 6.5
            : 4.8;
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
