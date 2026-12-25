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

function path(c, d, fill, stroke, width = 0.8) {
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
function limb(c, [a, b, end], widths, fill, stroke) {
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
function stamp(c, image, x, y, w, h, anchorX = 0.5, anchorY = 0.5) {
  if (image) c.drawImage(image, x - w * anchorX, y - h * anchorY, w, h);
}

const shirts = [
  {
    height: 60,
    seam: 0.265,
    underarm: 0.42,
    cuff: [0.109, 0.4],
    color: "#ae7070",
  },
  {
    height: 52,
    seam: 0.245,
    underarm: 0.51,
    cuff: [0.105, 0.47],
    color: "#314139",
  },
  {
    height: 57,
    seam: 0.29,
    underarm: 0.505,
    cuff: [0.115, 0.51],
    color: "#e7d8bc",
  },
  {
    height: 52,
    seam: 0.235,
    underarm: 0.64,
    cuff: [0.11, 0.59],
    color: "#403d40",
  },
];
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
    edge.lineTo(x(0.255), 0);
    edge.quadraticCurveTo(x(0.28), 0.28 * h, x(fit.seam), fit.underarm * h);
    edge.lineTo(x(0.215), (fit.underarm + 0.075) * h);
    edge.lineTo(x(0), (fit.underarm + 0.075) * h);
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
  const fit = shirts[look.top],
    height = fit.height,
    top = 65,
    w = 60;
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

function shoe(c, image, feet, leg, side, pose, skin) {
  const ankle = leg[2],
    active = side === 1;
  const turn =
    active && pose === "kick" ? -1.18 : active && pose === "dance" ? 0.84 : 0;
  const [w, h, ax, ay] = [
    [21, 19, 0.31, 0.65],
    [23, 23, 0.3, 0.56],
    [23, 13, 0.31, 0.36],
  ][feet];
  c.save();
  c.translate(...ankle);
  c.rotate(turn);
  c.scale(side ? 1 : -1, 1);
  // The foot stops inside the vamp. The open ribbon flat shows the instep.
  if (feet === 0)
    path(c, "M-2.45 -2 L2.5 -1 Q2.8 1.5 8 2.4 L8.2 4.7 L-2.8 4.3Z", skin);
  stamp(c, image, 0, 0, w, h, ax, ay);
  c.restore();
}
function trousers(c, image, legs) {
  if (!image) return;
  // These are the printed seam positions measured on the 185-unit-wide sprite.
  // The two panels share the rise and crotch, then follow their own knee and cuff.
  const scale = 0.28,
    waist = 108,
    seamY = 123,
    cut = 0.22;
  // The fly and seat form one opaque piece below the two articulated panels.
  path(
    c,
    "M70 111 Q80 109 90 111 L94 127 Q89 131 80 133 Q71 132 65.5 129Z",
    "#747562",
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
    const cuff = pair(between(knee, ankle, 0.99), m, 10.5);
    const rows = [
      fabricRow(
        cut,
        i ? 92.5 : 36,
        i ? 147 : 92.5,
        i ? [atWaist(92.5), atWaist(147)] : [atWaist(36), atWaist(92.5)],
      ),
      fabricRow(
        0.38,
        i ? 92.5 : 28,
        i ? 155 : 92.5,
        i ? [crotch, hipEdge] : [hipEdge, crotch],
      ),
      fabricRow(0.67, i ? 95 : 14, i ? 170 : 91, kneeEdge),
      fabricRow(1, i ? 95 : 0, i ? 185 : 90, cuff),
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
        "#747562",
      );
      const uv = [...a.uv, b.uv[1], b.uv[0]],
        dest = [...a.points, b.points[1], b.points[0]];
      textureTriangle(c, image, uv, dest, [0, 1, 2]);
      textureTriangle(c, image, uv, dest, [0, 2, 3]);
    }
  }
}
function textureTriangle(c, image, uv, points, indices) {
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
  if (look.bottom !== 2)
    for (const leg of legs) limb(c, leg, [5.9, 4, 5.3, 2.65], skin, ink);
  for (const [i, leg] of legs.entries())
    shoe(c, foot, look.feet, leg, i, pose, skin);
  function drawArm(arm, forearmOnly = false) {
    if (forearmOnly) {
      const [, elbow, wrist] = arm;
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
    "M75.4 54 Q77 63 73 66.8 L66 70 Q67 77 79.6 88 Q92 77 94 70 L86.8 66.8 Q83 63 84.6 54Z",
    skin,
    ink,
    0.75,
  );
  path(c, "M75.7 57.2 Q79 62.4 84.5 57.5 L84.2 60.2 Q80 65 76.2 61.3Z", shadow);
  path(
    c,
    "M68 88 L92 88 L91.3 109 L93 118 Q80 122 67 118 L69 108Z",
    shirts[look.top].color,
  );
  if (look.bottom === 2) trousers(c, bottom, legs);
  else {
    path(
      c,
      "M68.4 109 L92 109 Q95 123 96 135 L84 136 L80 130 L77 136 L64.4 135 Q64.6 122 68.4 109Z",
      look.bottom === 0 ? "#af7780" : "#503938",
    );
    stamp(c, bottom, 80, 108, look.bottom === 0 ? 64 : 58, 42, 0.5, 0);
  }
  wearShirt(c, look, shirt, arms, pose);
  if (pose === "bow") for (const arm of arms) drawArm(arm, true);
  if (look.accessory === 3) stamp(c, accessory, 84, 121, 24, 12);
  if (look.accessory === 2) stamp(c, accessory, 81, 81, 24, 34);
  drawHead(c, look, wig);
  if (look.accessory === 1) stamp(c, accessory, 69.5, 36.8, 9, 6.5);
  c.restore();
}
