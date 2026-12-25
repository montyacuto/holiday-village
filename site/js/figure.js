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
export function stamp(c, image, x, y, w, h, anchorX = 0.5, anchorY = 0.5) {
  if (image) c.drawImage(image, x - w * anchorX, y - h * anchorY, w, h);
}

// The shin and the instep meet along a cross-section of the actual shin bone.
// Draw only the outside contour so moving the ankle never inks a line across it.
function drawFoot(c, [shadow, skin, light], up, bare) {
  const normal = [-up[1], up[0]];
  const edge = (sign) => [
    up[0] * 3.7 + normal[0] * sign * 2.55,
    up[1] * 3.7 + normal[1] * sign * 2.55,
  ];
  const front = edge(1),
    back = edge(-1);
  if (!bare) {
    path(
      c,
      `M${back} L${front} Q2.3 .1 7.9 1.4 L9.1 2.7 L8.3 3.7 L-2.6 3.1 Q-3.4 1.7 ${back}Z`,
      skin,
    );
    return;
  }
  const contour = `M${front} Q2.7 .25 5.1 1.85 Q7.4 2.9 9.1 3.25 Q11.5 3.65 11.55 4.9 Q11.55 6.1 9.65 6.25 L2.15 6.25 Q-.1 5.85 -1.6 6 Q-4.3 6.2 -4.4 3.95 Q-4.3 2.5 -3.2 .55 Q-2.75 -.9 ${back}`;
  path(c, contour + "Z", skin);
  path(c, contour, null, shadow, 0.75);
  path(c, "M-.6 1.6 Q1.8 3.55 5.3 4.1", null, light, 0.6);
  path(c, "M8.3 4.85 Q9.2 5.05 9.5 5.95 M6.9 5.15 l.55 .8", null, shadow, 0.45);
}
export function bareFoot(c, complexion) {
  drawFoot(c, complexion, [0, -1], true);
}

// The display prints show the inside of an empty shoe. Remove just that
// interior on the worn print, leaving the straps, binding and buckles intact.
const insteps = {
  "plum-shoes":
    "M32 7 Q51 10 99 57 L154 99 L161 129 Q117 118 66 56 Q46 35 32 7Z",
  flats:
    "M84 135 L108 119 L120 123 L145 149 Q111 144 84 135Z M123 124 Q169 139 234 147 Q215 161 194 158 Q167 155 149 151Z",
  "mary-jane":
    "M37 7 Q65 18 111 33 L98 46 Q62 36 38 16Z M144 65 L155 56 Q185 85 238 85 Q233 102 210 105 Q175 103 141 82 L132 77Z",
};
const wornPrints = new WeakMap();
function wornPrint(image, art) {
  if (!image || !insteps[art]) return image;
  if (!wornPrints.has(image)) {
    const layer = document.createElement("canvas");
    layer.width = image.width;
    layer.height = image.height;
    const g = layer.getContext("2d");
    g.drawImage(image, 0, 0);
    g.scale(image.width / 320, image.height / 220);
    g.globalCompositeOperation = "destination-out";
    g.fill(new Path2D(insteps[art]));
    wornPrints.set(image, layer);
  }
  return wornPrints.get(image);
}
export function footBase(
  c,
  piece,
  [, knee, ankle],
  side,
  complexion,
  rotation,
) {
  if (piece.art && !piece.open) return;
  const dx = knee[0] - ankle[0],
    dy = knee[1] - ankle[1],
    len = Math.hypot(dx, dy),
    mirror = side ? 1 : -1;
  const up = [
    (mirror * (dx * Math.cos(rotation) + dy * Math.sin(rotation))) / len,
    (-dx * Math.sin(rotation) + dy * Math.cos(rotation)) / len,
  ];
  c.save();
  c.translate(...ankle);
  c.rotate(rotation);
  c.scale(mirror, 1);
  drawFoot(c, complexion, up, !piece.art);
  if (insteps[piece.art]) {
    const [w, h, ax, ay] = piece.fit;
    c.translate(-w * ax, -h * ay);
    c.scale(w / 320, h / 220);
    c.fillStyle = complexion[1];
    c.fill(new Path2D(insteps[piece.art]));
  }
  c.restore();
}
export function shoe(c, image, piece, leg, side, rotation) {
  if (!image) return;
  c.save();
  c.translate(...leg[2]);
  c.rotate(rotation);
  c.scale(side ? 1 : -1, 1);
  stamp(c, wornPrint(image, piece.art), 0, 0, ...piece.fit);
  c.restore();
}
