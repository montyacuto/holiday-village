import { clothes } from "./wardrobe.js";
import { complexions, drawHead } from "./portrait.js";

const standingLegs = [
  [
    [72, 132],
    [69, 175],
    [64, 217],
  ],
  [
    [88, 132],
    [92, 174],
    [98, 217],
  ],
];
const standingArms = [
  [
    [65, 73],
    [55, 100],
    [49, 126],
  ],
  [
    [95, 73],
    [106, 101],
    [112, 124],
  ],
];
const poses = {
  stand: { legs: standingLegs, arms: standingArms },
  bow: {
    legs: standingLegs,
    arms: [
      [
        [65, 73],
        [63, 100],
        [80, 111],
      ],
      [
        [95, 73],
        [100, 100],
        [83, 112],
      ],
    ],
  },
  dance: {
    legs: [
      [
        [72, 132],
        [72, 175],
        [69, 218],
      ],
      [
        [88, 132],
        [113, 163],
        [85, 179],
      ],
    ],
    arms: [
      [
        [65, 73],
        [43, 57],
        [51, 33],
      ],
      [
        [95, 73],
        [116, 55],
        [108, 31],
      ],
    ],
  },
  kick: {
    legs: [
      [
        [72, 132],
        [68, 174],
        [64, 217],
      ],
      [
        [88, 132],
        [118, 123],
        [144, 96],
      ],
    ],
    arms: [
      [
        [65, 73],
        [48, 94],
        [46, 69],
      ],
      [
        [95, 73],
        [110, 90],
        [118, 68],
      ],
    ],
  },
};

export function path(c, d, fill, stroke, width = 0.8) {
  const p = new Path2D(d);
  if (fill) {
    c.fillStyle = fill;
    c.fill(p);
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke(p);
  }
}
const angle = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
function normal(a, b) {
  const t = angle(a, b);
  return [-Math.sin(t), Math.cos(t)];
}
function offset(p, n, r) {
  return [p[0] + n[0] * r, p[1] + n[1] * r];
}
function between(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
// A single contour spans both bones; the elbow or knee stays closed as it bends.
export function limb(c, [a, b, end], widths, fill, stroke) {
  const n = normal(a, b),
    m = normal(b, end);
  const bisector = [n[0] + m[0], n[1] + m[1]];
  const length = Math.max(0.01, Math.hypot(...bisector));
  const k = bisector.map((v) => v / length);
  const [upper, joint, lower, tip] = widths;
  function side(sign) {
    const p = (at, axis, width) => offset(at, axis, width * sign);
    return [
      p(a, n, upper),
      p(between(a, b, 0.42), n, upper * 1.08),
      p(b, k, joint),
      p(between(b, end, 0.27), m, lower),
      p(between(b, end, 0.7), m, tip * 1.2),
      p(end, m, tip),
    ];
  }
  const [a0, a1, a2, a3, a4, a5] = side(1),
    [b0, b1, b2, b3, b4, b5] = side(-1);
  path(
    c,
    `M${a0} Q${a1} ${a2} Q${a3} ${a4} L${a5} L${b5} L${b4} Q${b3} ${b2} Q${b1} ${b0}Z`,
    fill,
    stroke,
  );
}
export function stamp(c, image, x, y, w, h, anchorX = 0.5, anchorY = 0.5) {
  if (image) c.drawImage(image, x - w * anchorX, y - h * anchorY, w, h);
}

const shirtLayers = new WeakMap();
function cutShirt(image, fit) {
  if (shirtLayers.has(image)) return shirtLayers.get(image);
  const w = image.naturalWidth,
    h = image.naturalHeight;
  function plane() {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    return canvas;
  }
  const torso = plane(),
    tc = torso.getContext("2d");
  tc.drawImage(image, 0, 0);
  const sleeves = [0, 1].map((side) => {
    const sleeve = plane(),
      sc = sleeve.getContext("2d");
    const x = (t) => (side ? 1 - t : t) * w;
    const edge = new Path2D();
    edge.moveTo(x(0), 0);
    if (fit.longSleeves) {
      // Follow the printed armscye from the shoulder seam to the underarm.
      edge.lineTo(x(0.225), 0);
      edge.lineTo(x(0.209), 0.2 * h);
      edge.bezierCurveTo(
        x(0.252),
        0.274 * h,
        x(0.303),
        0.39 * h,
        x(0.283),
        0.47 * h,
      );
      edge.quadraticCurveTo(x(0.27), 0.53 * h, x(0.297), 0.56 * h);
      edge.lineTo(x(0.224), 0.78 * h);
      edge.lineTo(x(0), 0.78 * h);
    } else {
      edge.lineTo(x(0.255), 0);
      edge.quadraticCurveTo(x(0.28), 0.28 * h, x(fit.seam), fit.underarm * h);
      edge.lineTo(x(0.215), (fit.sleeveEnd ?? fit.underarm + 0.075) * h);
      edge.lineTo(x(0), (fit.sleeveEnd ?? fit.underarm + 0.075) * h);
    }
    edge.closePath();
    sc.save();
    sc.clip(edge);
    sc.drawImage(image, 0, 0);
    sc.restore();
    tc.globalCompositeOperation = "destination-out";
    tc.fill(edge);
    return sleeve;
  });
  const layers = { torso, sleeves };
  shirtLayers.set(image, layers);
  return layers;
}
function wearShirt(c, look, image, arms, pose) {
  if (!image) return;
  const fit = clothes.top[look.top],
    height = fit.height,
    top = fit.longSleeves ? 63 : 65,
    w = 60;
  if (fit.longSleeves) {
    // The dobok sleeves extend to the wrists, so their entire length follows the arms.
    stamp(c, cutShirt(image, fit).torso, 80, top, w, height, 0.5, 0);
    return;
  }
  if (pose === "stand" || pose === "bow") {
    stamp(c, image, 80, top, w, height, 0.5, 0);
    return;
  }
  const layers = cutShirt(image, fit);
  for (let i = 0; i < 2; i++) {
    const [pivot, elbow] = arms[i],
      [cx, cy] = fit.cuff;
    const rest = [50 + w * (i ? 1 - cx : cx), top + height * cy];
    const turn = angle(pivot, elbow) - angle(pivot, rest);
    const side = i ? 1 : -1;
    const seamX = 80 + side * (0.5 - fit.seam) * w;
    const armpit = [seamX, top + height * fit.underarm];
    const rotate = ([x, y]) => [
      pivot[0] +
        Math.cos(turn) * (x - pivot[0]) -
        Math.sin(turn) * (y - pivot[1]),
      pivot[1] +
        Math.sin(turn) * (x - pivot[0]) +
        Math.cos(turn) * (y - pivot[1]),
    ];
    const edge = rotate(armpit);
    path(
      c,
      `M${pivot[0] - side * 3} ${pivot[1] - 4} Q${pivot[0] + side * 5} ${pivot[1] - 8} ${edge} Q${pivot} ${armpit} L${seamX - side * 3} ${armpit[1] + 2}Z`,
      fit.color,
    );
    c.save();
    c.translate(...pivot);
    c.rotate(turn);
    c.translate(-pivot[0], -pivot[1]);
    // Cloth from the sleeve cap continues into the bodice around the shoulder joint.
    c.fillStyle = fit.color;
    c.beginPath();
    c.ellipse(...pivot, 6.3, 6.6, 0, 0, Math.PI * 2);
    c.fill();
    stamp(c, layers.sleeves[i], 80, top, w, height, 0.5, 0);
    c.restore();
  }
  stamp(c, layers.torso, 80, top, w, height, 0.5, 0);
}

export function bareFoot(c, [shadow, skin, light]) {
  path(
    c,
    "M-2.5 -3.1 Q-.2 -2.4 2.4 -2.7 L3.3 .3 Q4.4 2.3 8.8 3.3 Q11.3 3.5 11.5 4.8 Q11.6 6 9.8 6.3 L1.7 6.3 Q-1.8 6.5 -3.7 5.5 Q-4.9 4.5 -3.7 2.3Z",
    skin,
    shadow,
    0.78,
  );
  path(c, "M-.8 1.7 Q1.9 3.7 5.6 4.1", null, light, 0.65);
  path(c, "M8.2 4.8 Q9.4 4.9 9.6 5.9 M6.7 5.1 l.6 .9", null, shadow, 0.46);
}
export function shoe(c, image, piece, leg, side, pose, complexion, rotation) {
  const ankle = leg[2],
    active = side === 1;
  const turn =
    rotation ??
    (active && pose === "kick" ? -1.18 : active && pose === "dance" ? 0.84 : 0);
  c.save();
  c.translate(...ankle);
  c.rotate(turn);
  c.scale(side ? 1 : -1, 1);
  // The foot stops inside the vamp. The open ribbon flat shows the instep.
  if (!piece.art) {
    bareFoot(c, complexion);
    c.restore();
    return;
  }
  if (piece.open)
    path(
      c,
      "M-2.45 -2 L2.5 -1 Q2.8 1.5 8 2.4 L8.2 4.7 L-2.8 4.3Z",
      complexion[1],
    );
  stamp(c, image, 0, 0, ...piece.fit);
  c.restore();
}
export function trousers(c, image, legs, piece) {
  if (!image) return;
  // Each print registers its seams on the same 185-unit pattern.
  // The two panels share the rise and crotch, then follow their own knee and cuff.
  const pattern = piece.trousers;
  const scale = pattern.width / 185,
    waist = 108,
    seamY = 123,
    cut = 0.22;
  // The fly and seat form one opaque piece below the two articulated panels.
  path(
    c,
    "M70 111 Q80 109 90 111 L94 127 Q89 131 80 133 Q71 132 65.5 129Z",
    piece.color,
  );
  c.drawImage(
    image,
    0,
    0,
    image.width,
    image.height * cut,
    80 - 92.5 * scale,
    waist,
    185 * scale,
    seamY - waist + 0.15,
  );
  for (const [i, [hip, knee, ankle]] of legs.entries()) {
    const n = normal(hip, knee),
      m = normal(knee, ankle);
    const sum = [n[0] + m[0], n[1] + m[1]],
      len = Math.hypot(...sum),
      bisector = sum.map((v) => v / len);
    const pair = (center, axis, w) => [
      offset(center, axis, w),
      offset(center, axis, -w),
    ];
    const atWaist = (x) => [80 + (x - 92.5) * scale, seamY];
    const fabricRow = (y, left, right, points) => ({
      uv: [
        [left / 185, y],
        [right / 185, y],
      ],
      points,
    });
    const hipEdge = offset(hip, n, i ? -8.5 : 8.5),
      crotch = [80, 133];
    const kneeEdge = pair(knee, bisector, 9.2);
    const cuff = pair(between(knee, ankle, 0.99), m, pattern.cuff);
    const rows = [
      fabricRow(
        cut,
        i ? 92.5 : pattern.hip[0],
        i ? pattern.hip[1] : 92.5,
        i
          ? [atWaist(92.5), atWaist(pattern.hip[1])]
          : [atWaist(pattern.hip[0]), atWaist(92.5)],
      ),
      fabricRow(
        0.38,
        i ? 92.5 : pattern.rise[0],
        i ? pattern.rise[1] : 92.5,
        i ? [crotch, hipEdge] : [hipEdge, crotch],
      ),
      fabricRow(0.67, pattern.knee[i * 2], pattern.knee[i * 2 + 1], kneeEdge),
      fabricRow(1, pattern.hem[i * 2], pattern.hem[i * 2 + 1], cuff),
    ];
    for (let j = 0; j < rows.length - 1; j++) {
      const a = rows[j],
        b = rows[j + 1];
      // Back just the inside of the seam; the painted outer edges and hems keep their transparency.
      const center = (pair) => between(pair[0], pair[1], 0.5);
      const inset = (pair, t) => pair.map((p) => between(p, center(pair), t));
      const lastRow = j === rows.length - 2;
      const margin = lastRow ? 0.18 : 0.13,
        length = lastRow ? 0.91 : 1;
      const [left, right] = inset(a.points, margin),
        [nextLeft, nextRight] = inset(b.points, margin);
      path(
        c,
        `M${left} L${right} L${between(right, nextRight, length)} L${between(left, nextLeft, length)}Z`,
        piece.color,
      );
      const uv = [...a.uv, b.uv[1], b.uv[0]],
        dest = [...a.points, b.points[1], b.points[0]];
      textureTriangle(c, image, uv, dest, [0, 1, 2]);
      textureTriangle(c, image, uv, dest, [0, 2, 3]);
    }
  }
}
export function textureTriangle(c, image, uv, points, indices) {
  const [a, b, d] = indices.map((i) => [
    uv[i][0] * image.width,
    uv[i][1] * image.height,
  ]);
  const [v, w, z] = indices.map((i) => points[i]);
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    ex = d[0] - a[0],
    ey = d[1] - a[1],
    det = dx * ey - dy * ex;
  const horiz = v.map((p, k) => ((w[k] - p) * ey - (z[k] - p) * dy) / det);
  const vert = v.map((p, k) => ((z[k] - p) * dx - (w[k] - p) * ex) / det);
  c.save();
  const clip = new Path2D(`M${v} L${w} L${z}Z`);
  c.clip(clip);
  c.transform(
    ...horiz,
    ...vert,
    v[0] - horiz[0] * a[0] - vert[0] * a[1],
    v[1] - horiz[1] * a[0] - vert[1] * a[1],
  );
  c.drawImage(image, 0, 0);
  c.restore();
}

export function drawFigure(
  c,
  look,
  pose,
  { wig, shirt, bottom, foot, accessory },
  portrait = false,
) {
  const { arms, legs } = poses[pose] || poses.stand;
  const [shadow, skin] = complexions[look.skin],
    ink = "#694b3e";
  c.save();
  if (portrait) {
    c.translate(80, 119);
    c.scale(2.85, 2.85);
    c.translate(-80, -52);
  } else {
    c.fillStyle = "#30433432";
    c.beginPath();
    c.ellipse(80, 225, 34, 3.2, 0, 0, Math.PI * 2);
    c.fill();
  }
  if (pose === "bow") {
    c.translate(80, 217);
    c.rotate(0.075);
    c.translate(-80, -217);
  }
  const lower = clothes.bottom[look.bottom],
    upper = clothes.top[look.top],
    ornament = clothes.accessory[look.accessory];
  if (!lower.trousers)
    for (const leg of legs) limb(c, leg, [5.9, 4, 5.3, 2.65], skin, ink);
  for (const [i, leg] of legs.entries())
    shoe(
      c,
      foot,
      clothes.feet[look.feet],
      leg,
      i,
      pose,
      complexions[look.skin],
    );
  function drawArm(arm, forearmOnly = false) {
    const [shoulder, elbow, wrist] = arm;
    if (upper.longSleeves) {
      const start = between(elbow, wrist, 0.86);
      limb(
        c,
        [start, between(start, wrist, 0.5), wrist],
        [2.4, 2.2, 2.05, 1.85],
        skin,
        ink,
      );
      const pivot = [shoulder[0], shoulder[1] + 2],
        cuff = between(elbow, wrist, 0.92);
      const bones = forearmOnly
        ? [elbow, between(elbow, cuff, 0.45), cuff]
        : [pivot, elbow, cuff];
      const axis = normal(elbow, wrist);
      const shade = c.createLinearGradient(
        ...offset(elbow, axis, 5.8),
        ...offset(elbow, axis, -5.8),
      );
      shade.addColorStop(0, "#d7d0bf");
      shade.addColorStop(0.36, "#f5ecde");
      shade.addColorStop(0.71, "#f1e7d6");
      shade.addColorStop(1, "#d9d1bf");
      if (!forearmOnly) {
        c.fillStyle = shade;
        c.beginPath();
        c.ellipse(...pivot, 5.5, 5.1, 0, 0, Math.PI * 2);
        c.fill();
      }
      limb(c, bones, [5.55, 5.7, 6, 5.1], shade, "#91877a");
      const fold = between(elbow, cuff, 0.87);
      path(
        c,
        `M${offset(fold, axis, 4.8)} L${offset(fold, axis, -4.8)}`,
        null,
        "#b4a998",
        0.62,
      );
      path(
        c,
        `M${offset(elbow, axis, 4.5)} Q${between(elbow, cuff, 0.18)} ${offset(between(elbow, cuff, 0.32), axis, -1)}`,
        null,
        "#c7bcaa",
        0.7,
      );
    } else if (forearmOnly) {
      limb(
        c,
        [elbow, between(elbow, wrist, 0.38), wrist],
        [2.85, 3.15, 2.65, 1.85],
        skin,
        ink,
      );
    } else limb(c, arm, [4.3, 3.1, 3.55, 1.85], skin, ink);
    c.save();
    c.translate(...arm[2]);
    c.rotate(angle(arm[1], arm[2]) - Math.PI / 2);
    path(
      c,
      "M-1.8 -1 Q-2.8 .5 -2.5 4 L-.8 7.2 Q.5 8.5 1 6 L1.4 3.8 Q3.3 6.4 3 4.3 L2.1 .4 L1.8 -1Z",
      skin,
      ink,
      0.6,
    );
    c.restore();
  }
  for (const arm of arms) drawArm(arm);
  // Exposed skin ends inside the neckline. A fitted lining connects every hem to the waistband.
  path(
    c,
    upper.longSleeves
      ? "M75.4 54 Q77 63 74 66 L80 80 L86 66 Q83 63 84.6 54Z"
      : "M75.4 54 Q77 63 73 66.8 L66 70 Q67 77 79.6 88 Q92 77 94 70 L86.8 66.8 Q83 63 84.6 54Z",
    skin,
    ink,
    0.75,
  );
  path(c, "M75.7 57.2 Q79 62.4 84.5 57.5 L84.2 60.2 Q80 65 76.2 61.3Z", shadow);
  path(
    c,
    "M68 88 L92 88 L91.3 109 L93 118 Q80 122 67 118 L69 108Z",
    clothes.top[look.top].color,
  );
  const skatingDress =
    upper.art === "frost-bodice" && lower.art === "frost-skirt";
  if (skatingDress) {
    // Tuck the matching bodice into the skirt to give the dress one continuous waist.
    c.save();
    c.clip(
      new Path2D("M0 0 H160 V101 H98 Q95 104 93 112 H67 Q65 105 62 101 H0Z"),
    );
    wearShirt(c, look, shirt, arms, pose);
    c.restore();
  }
  if (lower.trousers) trousers(c, bottom, legs, lower);
  else {
    path(
      c,
      "M68.4 109 L92 109 Q95 123 96 135 L84 136 L80 130 L77 136 L64.4 135 Q64.6 122 68.4 109Z",
      lower.color,
    );
    stamp(c, bottom, 80, 108, lower.width, lower.height, 0.5, 0);
  }
  if (!skatingDress) wearShirt(c, look, shirt, arms, pose);
  if (pose === "bow") for (const arm of arms) drawArm(arm, true);
  if (accessory && !ornament.onHair) stamp(c, accessory, ...ornament.fit);
  drawHead(c, look, wig);
  if (accessory && ornament.onHair) stamp(c, accessory, ...ornament.fit);
  c.restore();
}
