// Paint each biscuit or candy once. The same alpha mask is used for cuts,
// so the space inside a candy cane's hook stays empty.
const cache = new Map();
const size = 256;
const tau = 2 * Math.PI;
const cream = "#fff9dc",
  red = "#c82d42",
  dark = "#6c3427";
export function sweet(kind) {
  if (cache.has(kind)) return cache.get(kind);
  const image = document.createElement("canvas");
  image.width = image.height = size;
  const c = image.getContext("2d", { willReadFrequently: true });
  c.translate(128, 128);
  c.scale(2, 2);
  c.lineJoin = c.lineCap = "round";
  const line = (path, color, width) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke(typeof path === "string" ? new Path2D(path) : path);
  };
  const dot = (x, y, r, color) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
  };
  const glaze = (light, base, shade) => {
    const paint = c.createRadialGradient(-18, -24, 5, 0, 0, 59);
    paint.addColorStop(0, light);
    paint.addColorStop(0.76, base);
    paint.addColorStop(1, shade);
    return paint;
  };
  const candy = glaze("#ff6962", red, "#7b162a");
  const sugar = glaze("#fff", "#ffefc9", "#dca376");
  const cookie = glaze("#f7b662", "#c97235", "#9a451f");
  if (kind === "cane") {
    c.translate(-10, 1);
    const hook = new Path2D("M25 44V-21A22 22 0 0 0 -19 -21");
    line(hook, dark, 29);
    line(hook, sugar, 24);
    // Diagonal peppermint bands with a continuous glint around the bend.
    const band = new Path2D(
      "M13 42V-21A10 10 0 0 0 -7 -21 A12 12 0 0 1 -31 -21 A34 34 0 0 1 37 -21V44 A12 12 0 0 1 13 44Z",
    );
    c.save();
    c.clip(band);
    for (let y = -30; y < 70; y += 23) {
      line("M12 " + (y + 9) + " l27 -12", candy, 10);
      line("M12 " + (y + 17) + " l27 -12", red, 2);
    }
    for (let a of [0, 0.95, 1.92, 2.82]) {
      c.save();
      c.translate(3, -21);
      c.rotate(-a);
      line("M9 -2 L36 8", candy, 10);
      c.restore();
    }
    line("M20 45V-20A17 17 0 0 0 -14 -20", "#fff9dc99", 3);
    c.restore();
  } else if (kind === "mint") {
    dot(0, 2, 52, dark);
    dot(0, 0, 49, sugar);
    for (let i = 0; i < 9; i++) {
      c.rotate(tau / 9);
      c.fillStyle = candy;
      c.fill(new Path2D("M0 0 Q14 -27 46 -13 A48 48 0 0 1 48 4 Q19 -8 0 0"));
    }
    line("M-36 -18 Q-24 -39 -6 -39", "#fff9e7bf", 5);
    dot(5, -38, 2.9, cream);
  } else if (kind === "gingerbread") {
    const shape = new Path2D(
      "M-16 -19A22 22 0 1 1 16 -19L42 -21 Q56 -21 53 -7 Q52 2 23 7L37 33Q44 51 26 53Q18 55 0 32Q-18 55 -26 53Q-44 51 -37 33L-23 7Q-52 2 -53 -7Q-56 -21 -42 -21Z",
    );
    line(shape, dark, 7);
    c.fillStyle = cookie;
    c.fill(shape);
    for (const x of [-1, 1]) {
      dot(x * 8, -35, 3, dark);
      c.save();
      c.scale(x, 1);
      line("M36 -18 Q31 -14 37 -10T36 2 M19 40 Q22 33 26 34T34 29", cream, 4);
      c.restore();
    }
    line("M-8 -26Q0 -19 8 -26", cream, 3);
    for (let y of [-6, 8, 21]) {
      dot(0, y, 5, cream);
      dot(0, y, 3.8, y === 8 ? "#17735d" : red);
    }
  } else {
    for (let i = 0; i < 18; i++) {
      c.rotate(tau / 18);
      dot(42, 1, 13, dark);
    }
    for (let i = 0; i < 18; i++) {
      c.rotate(tau / 18);
      dot(42, 0, 10, cookie);
    }
    dot(0, 0, 46, cookie);
    dot(0, 0, 43, cream);
    dot(0, 0, 39, glaze("#4aa691", "#177460", "#114c42"));
    for (let i = 0; i < 6; i++) {
      c.rotate(tau / 6);
      line("M0 0V-31M-8 -22L0 -15L8 -22", cream, 4);
      dot(15, -26, 3, "#ffcf6e");
      dot(47, 0, 2, cream);
    }
    dot(0, 0, 7, cream);
    dot(0, 0, 5, red);
  }
  const data = c.getImageData(0, 0, size, size).data;
  const result = {
    image,
    contains(x, y) {
      const u = Math.floor((0.5 + x) * size),
        v = Math.floor((0.5 + y) * size);
      return (
        u >= 0 &&
        u < size &&
        v >= 0 &&
        v < size &&
        data[4 * (u + v * size) + 3] > 100
      );
    },
  };
  cache.set(kind, result);
  return result;
}
