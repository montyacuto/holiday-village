import { pilotOutfit, staticMotion } from "./rig.js";
import { drawRigged } from "./rig-figure.js";
import { buildings } from "./rules.js?v=rehearsal";
import { complexions, dyes, irises, drawHead } from "./portrait.js";
import { drawFigure, bareFoot } from "./figure.js?v=rehearsal";
import { clothes } from "./wardrobe.js";

const directory = new URL("../assets/print/", import.meta.url);
export const printURL = (key) => new URL(key + ".webp", directory).href;
const facades = { shop: "atelier", studio: "conservatory", hall: "hall" };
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
  if (field === "outfits")
    return `<canvas aria-hidden="true" class="outfit-sample" width="160" height="250" data-outfit="${index}"></canvas>`;
  const key = clothes[field]?.[index]?.art;
  if (field === "feet" && !key)
    return '<canvas aria-hidden="true" class="foot-sample" width="96" height="64"></canvas>';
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
export function paintFootSample(canvas, skinIndex) {
  const c = canvas.getContext("2d");
  c.translate(27, 26);
  c.scale(4.2, 4.2);
  c.lineCap = "round";
  c.lineJoin = "round";
  bareFoot(c, complexions[skinIndex]);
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
export async function prepareAvatar(canvas, look) {
  look = { ...look };
  const revision = (revisions.get(canvas) || 0) + 1;
  revisions.set(canvas, revision);
  const [wig, shirt, bottom, foot, accessory] = await Promise.all(
    [
      "wig-" + look.hair,
      clothes.top[look.top].art,
      clothes.bottom[look.bottom].art,
      clothes.feet[look.feet].art,
      clothes.accessory[look.accessory].art,
    ].map(bitmap),
  );
  if (!canvas.isConnected || revisions.get(canvas) !== revision) return;
  const images = { wig, shirt, bottom, foot, accessory },
    pilot = pilotOutfit(look);
  const c = canvas.getContext("2d");
  function resize() {
    const w = Math.max(
        1,
        Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1)),
      ),
      h = Math.round((w * 250) / 160);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
  }
  resize();
  function draw(pose = "stand", portrait = false) {
    if (revisions.get(canvas) !== revision) return;
    c.resetTransform();
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.scale(canvas.width / 160, canvas.height / 250);
    c.lineJoin = "round";
    c.lineCap = "round";
    if (pilot)
      drawRigged(
        c,
        look,
        pilot,
        typeof pose === "string" ? staticMotion(pose) : pose,
        images,
        portrait,
      );
    else drawFigure(c, look, pose, images, portrait);
    canvas.dataset.painted = "true";
  }
  return { draw, resize };
}
export async function avatar(canvas, look, pose = "stand", portrait = false) {
  const figure = await prepareAvatar(canvas, look);
  figure?.draw(pose, portrait);
}
