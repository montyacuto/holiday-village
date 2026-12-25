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
  [-5.5, 4, 106.67, 88.8],
  [6.98, -9.26, 81.95, 100.54],
  [5.9, 3.71, 84, 82.67],
  [-11.5, -0.25, 120, 93],
  [-0.5, -1, 98, 132],
  [-2, 0, 94, 91],
  [10.5, 2, 92, 135],
  [2.5, 0, 94, 102],
  [8.5, 1, 83, 138],
  [-22, 1, 142, 146],
  [-6, -15, 112, 95],
  [-8, -9, 92, 86],
  [-25, -7, 147, 107],
];
// Follow each fringe from left to right above the eyes. The two side
// curves determine which locks pass over the ears or tuck behind them.
const hairlines = {
  1: "M-50 95 H28 V41 Q50 11 72 41 V95 H150",
  4: "M-50 90 H25 C30 75 23 47 25 38 Q50 42 75 38 C77 47 70 75 75 90 H150",
  5: "M-50 75 H12 C21 50 36 36 43 24 H59 C76 38 73 52 88 72 H150",
  6: "M-50 70 H11 C23 50 32 22 50 22 C68 22 77 50 89 70 H150",
  7: "M-50 72 H10 C20 54 27 33 44 26 H56 C73 33 80 54 90 72 H150",
  8: "M-50 72 H10 C19 55 28 36 38 29 H62 C72 36 81 55 90 72 H150",
  9: "M-50 90 H28 C32 65 11 48 39 31 H61 C89 48 68 65 72 90 H150",
  10: "M-50 72 H13 Q25 61 26 35 Q50 60 74 35 Q75 61 87 72 H150",
  11: "M-50 72 H12 Q19 48 44 32 Q72 12 82 60 L92 72 H150",
  12: "M-50 85 H16 Q24 73 25 34 Q50 61 75 34 Q76 73 84 85 H150",
};
const fronts = [];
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
  // A small underlayer closes the seam where the painted fringe meets the ears.
  path(
    "M20 55 Q16 15 48 12 Q81 10 81 51 L76 68 Q69 76 52 77 Q28 77 20 65Z",
    mid,
  );
  const face = c.createLinearGradient(21, 54, 76, 64);
  face.addColorStop(0, skin);
  face.addColorStop(0.43, light);
  face.addColorStop(0.88, skin);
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
    "M22 51 Q20 23 39 18 Q63 8 74 32 Q81 47 76 62 Q73 74 58 82 Q51 87 46 85 Q31 79 25 68 Q22 62 22 51Z",
    face,
    "#54372e",
    1.45,
  );
  for (const x of [36, 64]) {
    c.save();
    c.translate(x, 54);
    if (x > 50) c.scale(-1, 1);
    const eye =
      "M-8 -1.5 Q-2 -8 6.4 -2.1 Q8 -.3 8 .5 Q3 6.4 -4 3.7 Q-7 2.4 -8 -1.5Z";
    path(eye, "#fff4dc");
    c.save();
    c.clip(new Path2D(eye));
    oval(0.2, -0.15, 4.6, 5.3, "#3c3531");
    oval(0.2, -0.15, 3.9, 4.6, irises[look.eye]);
    oval(0.25, -0.7, 1.9, 3, "#292830");
    oval(-1.2, -1.9, 0.98, 1, "#fff8e9");
    c.restore();
    path("M-9 -3 Q-6 -1 -5.5 -2.5 Q1 -7.3 7 -1.8", null, "#49342f", 1.8);
    path("M-7.4 -10.2 Q-1 -14.4 6 -10.5", null, root, 2.4);
    c.restore();
  }
  path("M49 57 Q50 61 47.4 65 Q49 66.8 52 65.7", null, shadow, 1.4);
  path(
    "M41 72 Q45 71.8 48 71 Q50 72 52 71 Q55 71.8 59.1 71 Q53 78.8 47 75.6Z",
    "#ac6257",
  );
  path("M41.3 72 Q50 74.9 59 71", null, "#74483f", 1.1);
  path(
    "M32 64 l2 -.6 M35 65 l1 -.4 M64 65 l1 -.4 M67 63 l1 -.4",
    null,
    shadow,
    0.9,
  );
  // Fill the small transparent gap inside the coil above the left brow.
  if (look.hair === 3) oval(37, 35, 3.7, 4.5, mid);
  c.restore();
  // The temples of glasses and pierced ears sit below the painted locks.
  beforeHair?.();
  if (wig) {
    c.save();
    faceSpace(c);
    const edge = hairlines[look.hair];
    if (edge) {
      fronts[look.hair] ??= new Path2D(edge + " V-40 H-50Z");
      c.clip(fronts[look.hair]);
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
