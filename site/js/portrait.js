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
];
const registration = [
  [122.5, 132, 63, 83],
  [126, 151, 82, 74],
  [126, 146, 80, 90],
  [122, 140, 56, 80],
];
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
  c.translate(80, 46);
  c.scale(0.46, 0.46);
  c.translate(-50, -54);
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
  c.restore();
  // The temples of glasses and pierced ears sit below the painted locks.
  beforeHair?.();
  if (wig) {
    c.save();
    c.translate(80, 46);
    c.scale(0.46, 0.46);
    c.translate(-50, -54);
    const [cx, ey, spacing, chin] = registration[look.hair];
    const sx = 28 / spacing,
      sy = 31 / chin;
    c.drawImage(
      coloredHair(wig, look.hairColor),
      50 - cx * sx,
      54 - ey * sy,
      240 * sx,
      240 * sy,
    );
    if (look.hair === 1 && !plainBun) {
      c.save();
      c.translate(50 + (153 - cx) * sx, 54 + (42 - ey) * sy);
      c.scale(sx, sy);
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
