import { buildings } from "./rules.js?v=atelier";
import { complexions, dyes, irises, drawHead } from "./portrait.js";
import { drawFigure } from "./figure.js";

const directory = new URL("../assets/print/", import.meta.url);
export const printURL = (key) => new URL(key + ".webp", directory).href;
const facades = { shop: "atelier", studio: "conservatory", hall: "hall" };
const garments = {
  top: ["wrap", "knit", "jacket", "tee"],
  bottom: ["tulle", "plaid", "trousers"],
  feet: ["flats", "boots", "sneakers"],
  accessory: [null, "clips", "scarf", "chain"],
};
const swatches = {
  skin: complexions.map((c) => c[1]),
  eye: irises,
  hairColor: dyes.map((c) => c[1]),
};
export function choicePicture(field, index) {
  if (swatches[field])
    return `<i aria-hidden="true" class="skin-swatch" style="background:${swatches[field][index]}"></i>`;
  if (field === "hair")
    return `<canvas aria-hidden="true" class="style-sample" data-hair="${index}" width="132" height="108"></canvas>`;
  const key = garments[field]?.[index];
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
export async function paintHairSample(canvas, look) {
  const wig = await bitmap("wig-" + look.hair);
  if (!canvas.isConnected) return;
  const c = canvas.getContext("2d");
  c.scale(2, 2);
  c.translate(33, 30);
  c.translate(-80, -41);
  drawHead(c, look, wig);
}
export async function avatar(canvas, look, pose = "stand", portrait = false) {
  const revision = (revisions.get(canvas) || 0) + 1;
  revisions.set(canvas, revision);
  const [wig, shirt, bottom, foot, accessory] = await Promise.all(
    [
      "wig-" + look.hair,
      garments.top[look.top],
      garments.bottom[look.bottom],
      garments.feet[look.feet],
      garments.accessory[look.accessory],
    ].map(bitmap),
  );
  if (!canvas.isConnected || revisions.get(canvas) !== revision) return;
  const w = Math.max(
    1,
    Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1)),
  );
  canvas.width = w;
  canvas.height = Math.round((w * 250) / 160);
  const c = canvas.getContext("2d");
  c.scale(w / 160, canvas.height / 250);
  c.lineCap = "round";
  c.lineJoin = "round";
  drawFigure(c, look, pose, { wig, shirt, bottom, foot, accessory }, portrait);
  canvas.dataset.painted = "true";
}
