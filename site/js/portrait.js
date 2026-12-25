// The face is drawn in one coordinate system. A hairstyle is registered to the
// pupils and chin of the source illustration, independent of its outer bounds.
export const complexions = [
  ["#955432", "#ce8d58", "#eeb57c"],
  ["#cc967e", "#f2c7ad", "#ffdfc7"],
  ["#aa703a", "#dfaa69", "#f5ca89"],
  ["#794532", "#ae7050", "#cd9470"],
  ["#513026", "#80503c", "#a16b53"],
];
export const irises = ["#75472b", "#9b793f", "#498469", "#568bae", "#798490"];
export const dyes = [
  ["#201720", "#493032", "#795348"],
  ["#312024", "#714328", "#b0784b"],
  ["#542c29", "#a85637", "#dc8853"],
  ["#8a5c3e", "#d99b70", "#fbd59b"],
  ["#78623e", "#c59f67", "#f4df9d"],
  ["#12343e", "#22777a", "#71c6b9"],
  ["#1e294a", "#345d9a", "#89aee1"],
  ["#443348", "#886a9d", "#ceacd7"],
  ["#53423b", "#a28b76", "#dfcbb4"],
  ["#110f1a", "#25232c", "#656374"],
  ["#85715f", "#d4bc9b", "#fff0ce"],
  ["#713529", "#ca622d", "#f9ae64"],
  ["#585264", "#abaabb", "#f9f4ef"],
  ["#842652", "#e75c96", "#ffbfd9"],
  ["#481328", "#aa193c", "#f7676e"],
  ["#311950", "#6932a8", "#c397ff"],
  ["#225058", "#59b5a3", "#c1fadd"],
];
// Print bounds in face coordinates. Long silhouettes continue *behind* the
// ears, neck and moving shoulders. Their front fringe stops at the jaw.
const registration = [
  [-4.44, 4.7, 106.67, 89.64],
  [6.98, -9.26, 81.95, 100.54],
  [5.9, 3.71, 84, 82.67],
  [-11, -0.25, 120, 93],
  [2, 0, 94, 139],
  [1, 1, 93, 94],
  [10, 2, 90, 135],
  [6, 1, 88, 112],
  [10, 1, 80, 140],
  [-21, 1, 142, 146],
  [-6, -15, 112, 103],
  [-8, -10, 92, 94],
  [-18, -7, 142, 120],
];
// Fit the complete silhouette in the 66 by 54 hairstyle thumbnail.
export function fitHairSample(c, hair) {
  const [, y, width, height] = registration[hair];
  const bottom = Math.max(86, y + height);
  const zoom = Math.min(0.98, 50 / ((bottom - y) * 0.46), 62 / (width * 0.46));
  c.translate(33, 27);
  c.scale(zoom, zoom);
  c.translate(-80, -46 - 0.46 * ((y + bottom) / 2 - 54));
}
function faceSpace(c) {
  c.translate(80, 46);
  c.scale(0.46, 0.46);
  c.translate(-50, -54);
}
export function drawBackHair(c, look, wig) {
  if (!wig || look.hair < 4) return;
  c.save();
  faceSpace(c);
  c.clip(new Path2D("M-40 38 H140 V160 H-40Z"));
  c.drawImage(coloredHair(wig, look.hairColor), ...registration[look.hair]);
  c.restore();
}
const dyeCache = new WeakMap();
function coloredHair(image, index) {
  let versions = dyeCache.get(image);
  if (!versions) dyeCache.set(image, (versions = new Map()));
  if (versions.has(index)) return versions.get(index);
  const layer = document.createElement("canvas");
  layer.width = image.naturalWidth;
  layer.height = image.naturalHeight;
  const ctx = layer.getContext("2d");
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, layer.width, layer.height);
  const stops = dyes[index].map((hex) =>
    [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)),
  );
  for (let p = 0; p < pixels.data.length; p += 4) {
    const t = (pixels.data[p] / 255) * 2,
      from = t < 1 ? 0 : 1,
      mix = t - from;
    for (let ch = 0; ch < 3; ch++)
      pixels.data[p + ch] =
        stops[from][ch] * (1 - mix) + stops[from + 1][ch] * mix;
  }
  ctx.putImageData(pixels, 0, 0);
  // Bound the number of full-resolution canvases kept while trying dyes.
  if (versions.size >= 3) versions.delete(versions.keys().next().value);
  versions.set(index, layer);
  return layer;
}
export function drawHead(c, look, wig, beforeHair, plainBun = false) {
  const [shadow, skin, light] = complexions[look.skin];
  const [root, mid] = dyes[look.hairColor];
  function path(d, fill, stroke, width = 1) {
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
  function oval(x, y, rx, ry, color) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  }
  c.save();
  faceSpace(c);
  c.lineCap = "round";
  c.lineJoin = "round";
  // A small underlayer closes the seam where the painted fringe meets the ears.
  path(
    "M20 55 Q16 15 48 12 Q81 10 81 51 L76 68 Q69 76 52 77 Q28 77 20 65Z",
    mid,
  );
  const face = c.createRadialGradient(46, 48, 8, 49, 49, 39);
  face.addColorStop(0, light);
  face.addColorStop(0.66, skin);
  face.addColorStop(1, shadow);
  for (const x of [23, 77]) {
    oval(x, 58, 5.7, 7.7, shadow);
    oval(x, 57.6, 4.3, 6.3, skin);
    path(
      x === 23 ? "M21 60 Q18 54 23 54" : "M79 60 Q82 54 77 54",
      null,
      shadow,
      1.3,
    );
  }
  path(
    "M22 51 C21 24 34 14 49 14 C68 14 79 27 78 50 Q78 67 68 75 C61 81 54 85 50 85 Q44 85 32 75 Q22 66 22 51Z",
    face,
    "#623c34",
    1.22,
  );
  const ink = "#3b2731";
  for (const x of [36, 64]) {
    c.save();
    c.translate(x, 54);
    const flip = x === 36 ? 1 : -1;
    c.scale(flip, 1);
    // Glazed irises and a wash of cheek colour, like the painted cloth.
    const blush = c.createRadialGradient(-3, 9, 0, -3, 9, 9);
    blush.addColorStop(0, "#e254535c");
    blush.addColorStop(1, "#e5656200");
    oval(-3, 9, 9, 7, blush);
    for (const [u, v] of [
      [-6, 8],
      [-3, 9.2],
      [0, 8.4],
    ])
      oval(u, v, 0.73, 0.62, shadow);
    path("M-10 -10 Q-5 -16 6 -12 Q8 -10 5 -10 Q-3 -13 -10 -10Z", root);
    const eye = "M-8 -.6 C-6 -7 5 -8 8 0 Q6.4 5.7 .2 5.7 Q-6 5.7 -8 -.6Z";
    path(eye, "#fff6e8", shadow, 0.58);
    c.save();
    c.clip(new Path2D(eye));
    const iris = c.createLinearGradient(0, -5, 0, 5);
    iris.addColorStop(0, ink);
    iris.addColorStop(0.62, irises[look.eye]);
    iris.addColorStop(1, irises[look.eye]);
    oval(0.25, -0.3, 5.25, 6.3, ink);
    oval(0.25, 0, 4.53, 5.4, iris);
    oval(0.25, -0.68, 2.59, 3.86, "#291f2c");
    path("M-2 3.1 Q-.4 4.1 1.6 3.6", null, "#ffeba07d", 0.84);
    oval(-1.4 * flip, -2.26, 1.45, 1.42, "#fffcf4");
    oval(2.3 * flip, 1.6, 0.69, 0.69, "#fff8ee");
    c.restore();
    path(
      "M-11 -4 Q-8 -2.9 -6 -4.5 C-1 -8 6 -5.9 8.4 .6 Q2 -8.3 -7 -.2 Q-8.7 .8 -11 -4Z",
      ink,
    );
    path("M-7 -2.5 Q-9 -4 -9.1 -5.6 M-5 -4 Q-6.5 -5 -6.4 -6.7", null, ink, 1);
    c.restore();
  }
  path("M49.7 58 Q49.3 61 47.6 63 Q48 64.5 51.9 64", null, shadow, 1.25);
  oval(50, 62.1, 1.45, 0.86, light);
  path(
    "M41 70 Q46 71 50 70 Q54 71 59 70 Q50 82 41 70Z",
    look.skin === 4 ? "#a34950" : "#ca6263",
  );
  path("M42 70 Q50 72.3 58 70 Q50 76.4 42 70Z", "#ffede0");
  path("M40.8 69.7 Q49.8 74 59.2 69.7", null, "#79393b", 1.15);
  path("M47.9 74.5 Q50 75.3 52 74.4", null, "#ffd6bf", 0.7);
  c.restore();
  // The temples of glasses and pierced ears sit below the painted locks.
  beforeHair?.();
  if (wig) {
    c.save();
    faceSpace(c);
    if (look.hair >= 4) {
      // The front locks skim the cheek on loose styles. Tied styles are
      // tucked behind the ear, exposing the studs and the ends of glasses.
      const loose = [4, 5, 9, 12].includes(look.hair);
      const edge = loose
        ? "M-40 -40 H140 V86 H77 Q71 66 74 44 Q70 43 63 43 Q50 50 37 43 Q30 43 26 44 Q29 66 23 86 H-40Z"
        : "M-40 -40 H140 V65 H86 Q79 52 74 46 Q50 52 26 46 Q21 52 14 65 H-40Z";
      c.clip(new Path2D(edge));
    }
    c.drawImage(coloredHair(wig, look.hairColor), ...registration[look.hair]);
    if (look.hair === 1 && !plainBun) {
      c.save();
      c.translate(59.22, 8.34);
      c.scale(28 / 82, 31 / 74);
      path("M15 5 Q28 -15 52 -12 Q42 6 17 10Z", "#667156", "#454b3c", 2.1);
      path("M18 6 Q29 -2 43 -7", null, "#b6aa77", 1.8);
      path(
        "M-23 -1 Q-25 -12 -12 -15 Q-6 -23 4 -17 Q18 -21 21 -9 Q30 2 17 11 Q8 24 -6 16 Q-18 16 -20 8 Q-28 5 -23 -1Z",
        "#ae5e60",
        "#783f49",
        2,
      );
      path(
        "M-17 0 Q-14 -12 -4 -12 M-11 6 Q-3 14 7 9 Q17 4 14 -5 M-7 0 Q-5 -6 2 -5 Q9 -5 7 1 Q3 5 0 2",
        null,
        "#d9897c",
        2,
      );
      c.restore();
    }
    c.restore();
  }
}
