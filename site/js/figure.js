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
export function shoe(c, image, piece, leg, side, complexion, rotation) {
  const ankle = leg[2];
  c.save();
  c.translate(...ankle);
  c.rotate(rotation);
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
