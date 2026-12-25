export const smooth = (t, a, b) => {
  const u = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

export function oval(c, x, y, rx, ry, color) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
  c.fill();
}
export function star(c, x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y - r);
  for (const [dx, dy] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ])
    c.quadraticCurveTo(x, y, x + r * dx, y + r * dy);
  c.fill();
}

// Both entrances use elapsed time, so a slow frame never extends the routine.
export function playSilhouette(canvas, duration, paint) {
  const c = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const density = Math.min(devicePixelRatio, 2);
  return new Promise((resolve) => {
    let start;
    function frame(now) {
      if (!canvas.isConnected || reduced.matches) return resolve();
      start ??= now;
      const t = Math.min(1, (now - start) / duration);
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      const pixels = Math.round(w * density),
        rows = Math.round(h * density);
      if (canvas.width !== pixels || canvas.height !== rows) {
        canvas.width = pixels;
        canvas.height = rows;
      }
      c.setTransform(density, 0, 0, density, 0, 0);
      paint(c, w, h, t);
      if (t < 1) requestAnimationFrame(frame);
      else resolve();
    }
    requestAnimationFrame(frame);
  });
}
