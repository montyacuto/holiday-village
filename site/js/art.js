import { buildings } from "./rules.js";

const directory = new URL("../assets/print/", import.meta.url);
export const printURL = (key) => new URL(key + ".webp", directory).href;
const facades = { shop: "atelier", studio: "conservatory", hall: "hall" };
const garments = {
  top: ["wrap", "knit", "jacket", "tee"],
  bottom: ["tulle", "plaid", "trousers"],
  feet: ["flats", "boots", "sneakers"],
  accessory: [null, "clips", "scarf", "chain"],
};
const skins = ["#bd8054", "#e9ac89", "#c88b57", "#9d5e3c", "#76462e"];
export function choicePicture(field, index, look) {
  if (field === "skin")
    return (
      '<i class="skin-swatch" style="background:' + skins[index] + '"></i>'
    );
  const key =
    field === "hair" ? `head-${look.skin}-${index}` : garments[field]?.[index];
  return key
    ? `<img alt="" src="${printURL(key)}">`
    : '<i class="empty-choice" aria-hidden="true">–</i>';
}

// The card and the interactive map share all scenery, including saved window lights.
export function town(rounds = {}, { playable = false, dressed = true } = {}) {
  const count = buildings.length;
  const stores = buildings
    .map((b, i) => {
      const lit = !b.counts || Boolean(rounds[b.id]?.plays);
      const pos = `--x:${(100 * (i + 0.5)) / count}%;--baseline:${[26, 28, 22][i % 3]}%;--pw:${Math.min(26, 85 / count)}%;--px:${i % 2 === 0 ? 29 : 72}%;--py:${45 + (count === 1 ? 0 : i / (count - 1)) * 39}%`;
      const picture = `<img class="facade" src="${printURL(facades[b.facade])}" alt="" draggable="false">`;
      if (!playable)
        return `<span class="town-building ${lit ? "lit" : ""}" style="${pos}">${picture}</span>`;
      return `<button class="town-building map-door ${lit ? "lit" : ""}" data-door="${b.id}" style="${pos}" ${!dressed && b.counts ? "disabled" : ""}>${picture}<span class="door-sign">${b.name}${b.counts && lit ? " ✓" : ""}</span></button>`;
    })
    .join("");
  return `<span class="town" ${playable ? "" : 'role="img" aria-label="Three illustrated buildings in a snowy mountain village"'}><span class="valley"></span>${stores}</span>`;
}

const bitmapCache = new Map();
function bitmap(key) {
  if (!key) return Promise.resolve(null);
  if (!bitmapCache.has(key)) {
    const image = new Image();
    const ready = new Promise((resolve) => {
      image.onload = () => resolve(image);
      image.onerror = () => {
        bitmapCache.delete(key);
        resolve(null);
      };
    });
    bitmapCache.set(key, ready);
    image.src = printURL(key);
  }
  return bitmapCache.get(key);
}
const revisions = new WeakMap();
export async function avatar(canvas, look, pose = "stand") {
  const revision = (revisions.get(canvas) || 0) + 1;
  revisions.set(canvas, revision);
  const keys = [
    `head-${look.skin}-${look.hair}`,
    ...["top", "bottom", "feet", "accessory"].map((k) => garments[k][look[k]]),
  ];
  const [head, shirt, bottom, shoe, accessory] = await Promise.all(
    keys.map(bitmap),
  );
  if (!canvas.isConnected || revisions.get(canvas) !== revision) return;
  const ratio = Math.min(2, devicePixelRatio || 1);
  const w = Math.max(1, Math.round(canvas.clientWidth * ratio));
  canvas.width = w;
  canvas.height = Math.round((w * 250) / 160);
  const c = canvas.getContext("2d");
  c.scale(canvas.width / 160, canvas.height / 250);
  c.lineCap = "round";
  c.lineJoin = "round";
  const skin = skins[look.skin],
    ink = "#66473a",
    dance = pose === "dance",
    kick = pose === "kick",
    bow = pose === "bow";
  const legs = kick
    ? [
        [
          [73, 147],
          [65, 181],
          [63, 219],
        ],
        [
          [88, 147],
          [115, 152],
          [142, 118],
        ],
      ]
    : dance
      ? [
          [
            [74, 147],
            [73, 185],
            [68, 220],
          ],
          [
            [89, 147],
            [110, 174],
            [83, 189],
          ],
        ]
      : [
          [
            [73, 147],
            [67, 184],
            [61, 218],
          ],
          [
            [87, 147],
            [91, 180],
            [99, 218],
          ],
        ];
  const arms = dance
    ? [
        [
          [54, 89],
          [32, 72],
          [44, 46],
        ],
        [
          [103, 89],
          [121, 64],
          [105, 39],
        ],
      ]
    : kick
      ? [
          [
            [54, 89],
            [42, 107],
            [34, 86],
          ],
          [
            [102, 89],
            [111, 103],
            [124, 84],
          ],
        ]
      : [
          [
            [55, 89],
            [50, 112],
            [45, 136],
          ],
          [
            [103, 89],
            [108, 112],
            [115, 129],
          ],
        ];
  function curve(d, fill, stroke, width = 1.3) {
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
  function limb([a, b, z], width) {
    const normal = (from, to) => {
      const x = to[0] - from[0],
        y = to[1] - from[1],
        l = Math.hypot(x, y);
      return [-y / l, x / l];
    };
    const n1 = normal(a, b),
      n2 = normal(b, z);
    const k = [(n1[0] + n2[0]) / 2, (n1[1] + n2[1]) / 2];
    const edge = (v, n, w) => [v[0] + n[0] * w, v[1] + n[1] * w];
    const A = edge(a, n1, width * 0.48),
      B = edge(b, k, width * 0.42),
      Z = edge(z, n2, width * 0.25);
    const A2 = edge(a, n1, -width * 0.48),
      B2 = edge(b, k, -width * 0.42),
      Z2 = edge(z, n2, -width * 0.25);
    curve(
      `M${A} Q${B} ${B} L${Z} Q${z[0] - n2[1] * 3} ${z[1] + n2[0] * 3} ${Z2} L${B2} L${A2}Z`,
      skin,
      ink,
      0.85,
    );
  }
  function stamp(image, x, y, w, h, angle = 0, flip = false) {
    if (!image) return;
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(flip ? -1 : 1, 1);
    c.drawImage(image, -w / 2, -h / 2, w, h);
    c.restore();
  }
  c.fillStyle = "#30433437";
  c.beginPath();
  c.ellipse(80, 231, 39, 4.5, 0, 0, 2 * Math.PI);
  c.fill();
  c.save();
  if (bow) {
    c.translate(79, 150);
    c.rotate(0.1);
    c.translate(-79, -146);
  }
  legs.forEach((leg) => limb(leg, 11));
  arms.forEach((arm) => {
    limb(arm, 7.5);
    const [x, y] = arm[2];
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(y - arm[1][1], x - arm[1][0]) - Math.PI / 2);
    curve(
      "M-1.8 -1 Q-3 1 -2.6 4.5 L-.5 8 Q.3 8.8 .4 7 L.8 4.5 L1.7 6 Q2.8 6 2 4 L2 .2Z",
      skin,
      ink,
      0.65,
    );
    c.restore();
  });
  curve(
    "M73 55 Q76 68 71 74 L61 78 Q64 89 65 99 L68 117 Q69 125 65 132 Q80 137 95 132 Q90 124 92 114 L96 82 L88 74 Q84 68 87 56Z",
    skin,
    ink,
    0.9,
  );
  curve(
    "M66 96 Q80 100 94 94 L91 117 L94 129 Q78 134 66 129 L69 117Z",
    "#e4cfb2",
    null,
  );
  legs.forEach((leg, i) => {
    const [x, y] = leg[2];
    const angle = kick && i === 1 ? -0.65 : dance && i === 1 ? 0.45 : 0;
    if (look.feet === 0) {
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      c.scale(i ? 1 : -1, 1);
      curve(
        "M-3 -5 Q-3 0 -6 3 L-5 7 Q2 9 10 7 Q10 5 5 3 L2 1 L2 -5Z",
        skin,
        ink,
        0.6,
      );
      c.restore();
    }
    const sizes = [
      [25, 20],
      [25, 25],
      [25, 13],
    ][look.feet];
    stamp(
      shoe,
      x + (i ? 2 : -2),
      y + (look.feet === 1 ? -2 : 2),
      ...sizes,
      angle,
      !i,
    );
  });
  if (look.bottom === 2 && bottom) {
    // The waistband stays continuous while the fabric below each hip follows the knee and ankle.
    const top = 118,
      crotch = 147,
      half = bottom.width / 2;
    const split = Math.round(bottom.height * 0.29),
      kneeY = Math.round(bottom.height * 0.66);
    c.drawImage(
      bottom,
      0,
      0,
      bottom.width,
      split,
      53,
      top,
      54,
      crotch - top + 1,
    );
    function panel(source, points) {
      for (const indices of [
        [0, 1, 2],
        [0, 2, 3],
      ]) {
        const [a, b, d] = indices.map((i) => source[i]),
          [v, w, z] = indices.map((i) => points[i]);
        const det =
          (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]);
        const xx =
          ((w[0] - v[0]) * (d[1] - a[1]) - (z[0] - v[0]) * (b[1] - a[1])) / det;
        const xy =
          ((z[0] - v[0]) * (b[0] - a[0]) - (w[0] - v[0]) * (d[0] - a[0])) / det;
        const yx =
          ((w[1] - v[1]) * (d[1] - a[1]) - (z[1] - v[1]) * (b[1] - a[1])) / det;
        const yy =
          ((z[1] - v[1]) * (b[0] - a[0]) - (w[1] - v[1]) * (d[0] - a[0])) / det;
        c.save();
        c.beginPath();
        c.moveTo(...v);
        c.lineTo(...w);
        c.lineTo(...z);
        c.closePath();
        c.clip();
        c.transform(
          xx,
          yx,
          xy,
          yy,
          v[0] - xx * a[0] - xy * a[1],
          v[1] - yx * a[0] - yy * a[1],
        );
        c.drawImage(bottom, 0, 0);
        c.restore();
      }
    }
    for (let i = 0; i < 2; i++) {
      const [, k, f] = legs[i],
        x = i * half,
        endY = bottom.height - 0.5;
      const dx = f[0] - k[0],
        dy = f[1] - k[1],
        l = Math.hypot(dx, dy);
      const hem = [f[0] - (dx / l) * 6, f[1] - (dy / l) * 6],
        normal = [dy / l, -dx / l];
      const hipLeft = [53 + i * 27, crotch],
        hipRight = [80 + i * 27, crotch];
      const kneeLeft = [k[0] - 13, k[1]],
        kneeRight = [k[0] + 13, k[1]];
      const hemLeft = [hem[0] - normal[0] * 13, hem[1] - normal[1] * 13],
        hemRight = [hem[0] + normal[0] * 13, hem[1] + normal[1] * 13];
      panel(
        [
          [x, split],
          [x + half, split],
          [x + half, kneeY],
          [x, kneeY],
        ],
        [hipLeft, hipRight, kneeRight, kneeLeft],
      );
      panel(
        [
          [x, kneeY],
          [x + half, kneeY],
          [x + half, endY],
          [x, endY],
        ],
        [kneeLeft, kneeRight, hemRight, hemLeft],
      );
    }
  } else stamp(bottom, 80, 143, look.bottom === 0 ? 67 : 59, 44);
  stamp(shirt, 80, 99, 65, 54);
  // Waist accessories sit over either skirt or trousers.
  if (look.accessory === 3) stamp(accessory, 84, 132, 30, 15, -0.08);
  if (look.accessory === 2) stamp(accessory, 82, 89, 31, 43, -0.08);
  const h = [57, 64, 53, 59][look.hair],
    wHead = head ? (h * head.width) / head.height : 54;
  stamp(head, 80, 68 - h / 2, wHead, h, dance ? -0.08 : kick ? 0.06 : 0);
  if (look.accessory === 1) stamp(accessory, 64, 37, 15, 11, -0.25);
  c.restore();
  canvas.dataset.painted = "true";
}
