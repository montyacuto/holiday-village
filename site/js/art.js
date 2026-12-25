import { buildings } from "./rules.js";
// The village and dolls share a small palette of flat printing inks.
const ink = "#203d3a",
  pine = "#235e51",
  mint = "#9cbcaf",
  paper = "#fff0cf",
  red = "#b64936",
  ochre = "#e7ae59",
  blue = "#467984";
function shape(c, fill, points, outline) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (outline) {
    c.lineWidth = 2;
    c.strokeStyle = outline;
    c.stroke();
  }
}
function path(c, fill, d, stroke = null, width = 2) {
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
function box(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function oval(c, x, y, rx, ry, color) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
}
function star(c, x, y, r, color) {
  shape(c, color, [
    [x, y - r],
    [x + r * 0.22, y - r * 0.22],
    [x + r, y],
    [x + r * 0.22, y + r * 0.22],
    [x, y + r],
    [x - r * 0.22, y + r * 0.22],
    [x - r, y],
    [x - r * 0.22, y - r * 0.22],
  ]);
}
function tree(c, x, y, h, col) {
  c.save();
  c.translate(x, y);
  c.scale(h / 70, h / 70);
  box(c, -2, -13, 4, 16, ink);
  shape(c, col, [
    [-19, -6],
    [-9, -24],
    [-16, -22],
    [-6, -42],
    [-11, -40],
    [0, -70],
    [11, -41],
    [6, -42],
    [16, -22],
    [9, -24],
    [20, -6],
  ]);
  path(c, null, "M-9 -40 L0 -58 M-13 -23 L-5 -35", paper, 2);
  c.restore();
}
function windowBox(c, x, y, w, h, lit) {
  box(c, x - 2, y - 2, w + 4, h + 4, ink);
  box(c, x, y, w, h, lit ? "#ffca60" : "#ddc290");
  box(c, x + w / 2 - 1, y, 2, h, ink);
  box(c, x, y + h * 0.46, w, 2, ink);
}
function shop(c, x, y, type, lit) {
  c.save();
  c.translate(x, y);
  if (type === "shop") {
    box(c, -46, -61, 92, 61, "#d78d72");
    shape(
      c,
      red,
      [
        [-55, -61],
        [-34, -95],
        [34, -95],
        [54, -61],
      ],
      ink,
    );
    shape(c, paper, [
      [-56, -60],
      [-33, -97],
      [35, -97],
      [41, -86],
      [-30, -86],
      [-46, -59],
    ]);
    box(c, -9, -85, 19, 18, paper);
    shape(c, ink, [
      [-14, -85],
      [0, -99],
      [16, -85],
    ]);
    windowBox(c, -5, -82, 10, 10, lit);
    windowBox(c, -37, -38, 33, 29, lit);
    box(c, 10, -39, 24, 39, ink);
    windowBox(c, 14, -34, 16, 15, lit);
    for (let i = 0; i < 7; i++)
      shape(c, i % 2 ? paper : red, [
        [-44 + i * 12, -54],
        [-32 + i * 12, -54],
        [-28 + i * 12, -42],
        [-41 + i * 12, -42],
      ]);
  } else if (type === "studio") {
    box(c, -54, -76, 108, 76, "#e6ba76");
    box(c, -54, -10, 108, 10, "#b06c48");
    shape(
      c,
      pine,
      [
        [-64, -75],
        [0, -124],
        [64, -75],
      ],
      ink,
    );
    shape(c, paper, [
      [-65, -74],
      [0, -126],
      [67, -76],
      [55, -78],
      [0, -115],
      [-53, -75],
    ]);
    oval(c, 0, -89, 10, 10, paper);
    star(c, 0, -89, 7, red);
    for (const dx of [-42, -12, 18]) {
      path(c, ink, `M${dx} -14 v-34 a12 12 0 0 1 24 0 v34 z`);
      path(
        c,
        lit ? "#ffd169" : "#e8cc9c",
        `M${dx + 3} -17 v-30 a9 9 0 0 1 18 0 v30 z`,
      );
      box(c, dx + 11, -54, 2, 37, ink);
      box(c, dx + 2, -39, 19, 2, ink);
    }
  } else {
    box(c, -47, -54, 94, 54, "#7ca597");
    box(c, -51, -57, 102, 6, red);
    shape(c, ink, [
      [-63, -59],
      [-35, -73],
      [-17, -89],
      [25, -89],
      [43, -71],
      [64, -59],
      [34, -62],
      [-34, -62],
    ]);
    shape(c, paper, [
      [-62, -60],
      [-36, -75],
      [-18, -91],
      [25, -91],
      [34, -81],
      [-16, -82],
      [-34, -68],
    ]);
    box(c, -29, -43, 58, 43, ink);
    for (let i = 0; i < 4; i++) windowBox(c, -25 + i * 13, -39, 10, 24, lit);
    box(c, -48, -54, 5, 54, red);
    box(c, 43, -54, 5, 54, red);
  }
  path(c, null, "M-51 1 Q0 5 51 0", ink, 2);
  c.restore();
}
function scaled(canvas, w, h) {
  const ratio = Math.min(2, window.devicePixelRatio || 1),
    width = Math.max(1, canvas.clientWidth);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round((canvas.width * h) / w);
  const c = canvas.getContext("2d");
  c.scale(canvas.width / w, canvas.height / h);
  c.lineJoin = "round";
  c.lineCap = "round";
  return c;
}
export function village(canvas, rounds = {}) {
  const c = scaled(canvas, 600, 360);
  box(c, 0, 0, 600, 360, "#244c53");
  oval(c, 455, 62, 26, 26, "#f7cb7b");
  [
    [33, 35, 5],
    [90, 60, 2],
    [125, 27, 4],
    [191, 65, 5],
    [234, 21, 3],
    [312, 41, 7],
    [388, 30, 3],
    [512, 36, 4],
    [563, 76, 6],
    [268, 73, 2],
    [47, 83, 3],
  ].forEach(([x, y, r]) => star(c, x, y, r, paper));
  shape(c, "#547c79", [
    [0, 155],
    [0, 114],
    [72, 66],
    [107, 93],
    [136, 75],
    [211, 140],
    [276, 81],
    [303, 105],
    [355, 54],
    [420, 117],
    [455, 89],
    [535, 136],
    [600, 88],
    [600, 188],
  ]);
  shape(c, "#c0cdb5", [
    [0, 115],
    [72, 66],
    [99, 88],
    [74, 78],
    [58, 93],
    [55, 88],
  ]);
  shape(c, "#c0cdb5", [
    [300, 108],
    [355, 54],
    [386, 84],
    [362, 73],
    [356, 80],
    [347, 66],
  ]);
  path(c, mint, "M0 146 Q80 104 167 133 T359 132 Q472 98 600 129 V245 H0Z");
  for (let i = 0; i < 26; i++) {
    const x = (i * 83) % 614;
    tree(
      c,
      x,
      157 + Math.sin(i) * 12,
      21 + ((i * 7) % 26),
      i % 3 ? "#63877a" : pine,
    );
  }
  path(
    c,
    "#ede3c5",
    "M0 179 Q112 151 195 169 T371 166 Q465 146 600 175 V360 H0Z",
  );
  path(c, "#c3ccb4", "M0 219 Q100 188 240 210 Q169 227 81 236 Q24 240 0 249Z");
  tree(c, 28, 209, 72, pine);
  tree(c, 186, 203, 52, "#427260");
  tree(c, 408, 192, 66, pine);
  tree(c, 573, 202, 88, pine);
  // Doors in the map use the same equal-width slots as the illustrated facades.
  const slotWidth = 600 / buildings.length;
  buildings.forEach((building, i) => {
    const x = (i + 0.5) * slotWidth;
    const y = 212 + (i % 2) * -4;
    path(c, null, `M${x} ${y} Q${x + 11} 236 297 248`, "#d3ad84", 8);
    c.save();
    c.translate(x, y);
    const scale = Math.min(1, slotWidth / 145);
    c.scale(scale, scale);
    shop(c, 0, 0, building.facade, !building.counts || Boolean(rounds[building.id]));
    c.restore();
  });
  path(c, null, "M297 248 Q238 249 187 287", "#d3ad84", 10);
  path(
    c,
    "#80a9a3",
    "M92 303 Q111 272 202 277 Q253 279 307 270 Q396 255 462 278 Q543 300 474 327 Q445 350 285 341 Q163 350 114 328 Q86 320 92 303Z",
  );
  for (const [x, y, w] of [
    [148, 297, 54],
    [201, 320, 77],
    [327, 289, 83],
    [368, 315, 53],
    [272, 304, 41],
    [180, 331, 17],
    [414, 298, 31],
  ])
    path(c, null, `M${x} ${y} q${w * 0.45} 3 ${w} -1`, paper, 2);
  for (const [x, y, h] of [
    [8, 311, 77],
    [41, 299, 60],
    [559, 308, 66],
    [590, 319, 92],
    [18, 362, 66],
    [543, 354, 47],
  ])
    tree(c, x, y, h, pine);
  // A pair of skates waiting by the pond, and a red bench.
  box(c, 382, 267, 36, 5, red);
  box(c, 385, 262, 30, 3, red);
  box(c, 386, 271, 3, 7, ink);
  box(c, 413, 271, 3, 7, ink);
  for (const [x, y] of [
    [61, 247],
    [66, 249],
    [357, 220],
    [363, 220],
    [471, 337],
    [477, 337],
    [146, 265],
    [151, 263],
  ])
    path(c, null, `M${x} ${y} l3 -2`, mint, 2);
}
const skins = ["#c78e6a", "#f1c4a3", "#d9a06c", "#a16a4f", "#784b37"];
const hairs = ["#49332d", "#312e2e", "#694735", "#342b2b"];
function limb(c, points, color, width, under = false) {
  path(c, null, points, under ? ink : color, width + (under ? 3 : 0));
}
export function avatar(canvas, look, pose = "stand") {
  const c = scaled(canvas, 160, 232);
  const skin = skins[look.skin],
    hair = hairs[look.hair],
    dance = pose === "dance",
    kick = pose === "kick",
    bow = pose === "bow";
  oval(c, 82, 218, 42, 4, "#a6a48a");
  c.save();
  if (bow) {
    c.translate(0, 8);
    c.translate(80, 125);
    c.rotate(0.12);
    c.translate(-80, -125);
  }
  const legs = kick
    ? ["M70 146 Q67 177 62 204", "M88 146 Q103 164 136 132"]
    : dance
      ? ["M72 146 Q66 175 74 205", "M89 146 Q123 162 81 184"]
      : ["M70 146 Q69 175 61 205", "M88 146 Q89 170 100 205"];
  const shoes = kick
    ? [
        [62, 204],
        [136, 132],
      ]
    : dance
      ? [
          [74, 205],
          [81, 184],
        ]
      : [
          [61, 205],
          [100, 205],
        ];
  for (const d of legs) {
    limb(c, d, skin, 11, true);
    limb(c, d, skin, 11);
  }
  const shoeColor = ["#c66f70", "#37413f", "#dfd9b9"][look.feet];
  for (const [x, y] of shoes) {
    path(
      c,
      shoeColor,
      `M${x - 6} ${y - 5} l12 1 7 8 q1 5 -8 4 l-12 -1z`,
      ink,
      1.6,
    );
    if (look.feet === 0)
      path(c, null, `M${x - 4} ${y - 6} l8 -8 m-7 1 l6 7`, "#b96562", 2);
    else box(c, x - 4, y - 7, 9, 5, shoeColor);
  }
  const arms = dance
    ? ["M65 93 Q44 85 43 55", "M92 93 Q119 75 111 46"]
    : kick
      ? ["M65 94 Q46 95 46 78", "M94 94 Q109 110 118 89"]
      : ["M64 95 Q53 111 49 129", "M93 95 Q105 111 112 124"];
  for (const d of arms) {
    limb(c, d, skin, 9, true);
    limb(c, d, skin, 9);
  }
  const top = ["#cf7e83", "#34484a", "#dedac7", "#363840"][look.top];
  path(c, skin, "M72 79 L73 87 L63 91 Q74 104 91 91 L84 86 L84 77Z", ink, 1.5);
  path(
    c,
    top,
    "M65 88 Q74 94 81 92 L88 87 L97 90 L102 101 L92 107 L90 125 L65 125 L63 107 L54 102 L58 92Z",
    ink,
    2,
  );
  if (look.top === 0)
    path(c, null, "M65 89 L87 109 L65 122 M89 90 L77 101", paper, 2);
  if (look.top === 1)
    for (let i = 0; i < 3; i++) box(c, 66, 101 + i * 7, 23, 3, "#e8b3a5");
  if (look.top === 2) {
    path(c, null, "M65 89 L82 103 L89 89 M82 103 L70 124", ink, 3);
    box(c, 65, 119, 25, 5, ink);
  }
  if (look.top === 3) star(c, 78, 104, 7, ochre);
  if (look.bottom === 2) {
    for (const d of legs) {
      limb(c, d, "#61746d", 17, true);
      limb(c, d, "#61746d", 17);
    }
    for (const [x, y] of shoes) box(c, x - 6, y - 5, 11, 3, ink);
    path(c, "#61746d", "M64 124 H92 L96 151 Q78 157 61 149Z", ink, 2);
  } else {
    const col = look.bottom === 0 ? "#c9949b" : "#8b4c46";
    path(
      c,
      col,
      "M65 124 L91 124 Q98 141 108 153 Q78 163 49 153 Q61 136 65 124Z",
      ink,
      2,
    );
    for (let i = 0; i < 5; i++)
      path(
        c,
        null,
        `M${68 + i * 4} 128 L${56 + i * 10} 152`,
        look.bottom === 0 ? "#ecc5c5" : ink,
        1.6,
      );
    if (look.bottom === 1)
      path(c, null, "M58 140 Q77 144 99 140 M54 149 Q79 153 103 148", ochre, 2);
  }
  box(c, 65, 123, 26, 3, ink);
  if (look.hair === 0 || look.hair === 3)
    path(
      c,
      hair,
      "M55 50 Q55 28 79 29 Q104 29 104 60 L108 89 Q95 94 83 83 Q64 96 50 85Z",
      ink,
      2,
    );
  path(
    c,
    skin,
    "M57 54 Q55 34 78 33 Q101 32 101 56 L98 68 Q93 83 80 84 Q63 82 58 69Z",
    ink,
    2,
  );
  oval(c, 57, 62, 3, 5, skin);
  oval(c, 101, 61, 3, 5, skin);
  path(
    c,
    hair,
    "M55 59 Q49 32 72 28 Q97 21 105 45 L103 62 Q94 56 89 43 Q76 53 59 51Z",
    ink,
    2,
  );
  if (look.hair === 1) {
    oval(c, 83, 22, 13, 12, hair);
    path(c, null, "M72 30 Q81 34 94 29", red, 3);
  }
  if (look.hair === 3)
    for (let i = 0; i < 8; i++) {
      const a = Math.PI + (i * Math.PI) / 7;
      oval(c, 79 + 25 * Math.cos(a), 52 + 22 * Math.sin(a), 8, 8, hair);
    }
  path(c, null, "M65 57 q3 -2 7 -1 M85 56 q4 -2 8 0", hair, 1.8);
  oval(c, 70, 62, 1.8, 2.4, ink);
  oval(c, 89, 61, 1.8, 2.4, ink);
  path(c, null, "M77 72 Q81 75 86 70", ink, 1.5);
  if (look.accessory === 1) {
    star(c, 60, 49, 6, ochre);
    star(c, 63, 43, 4, paper);
  }
  if (look.accessory === 2) {
    path(
      c,
      red,
      "M66 85 Q78 91 88 84 L94 91 L84 94 L92 112 L84 116 L75 94 L66 93Z",
      ink,
      1,
    );
  }
  if (look.accessory === 3)
    path(c, null, "M65 126 Q75 145 90 127", "#f1e6c6", 2);
  c.restore();
}
