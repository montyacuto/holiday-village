import { staticMotion } from "./rig.js?v=leap";
import { drawRigged } from "./rig-figure.js?v=leap";
import { buildings, finishedVillage, normalizeLook } from "./rules.js?v=post";
import { complexions, dyes, irises, drawHead } from "./portrait.js?v=shoulders";
import { bareFoot } from "./figure.js?v=shoulders";
import { clothes, accessoryPieces } from "./wardrobe.js?v=post";

const directory = new URL("../assets/print/", import.meta.url);
export const printURL = (key) => new URL(key + ".webp", directory).href;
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
    return `<canvas aria-hidden="true" class="outfit-sample" width="216" height="250" data-outfit="${index}"></canvas>`;
  const piece = clothes[field]?.[index];
  const key = piece?.thumbnail || piece?.art;
  if (field === "feet" && !key)
    return '<canvas aria-hidden="true" class="foot-sample" width="96" height="64"></canvas>';
  return key
    ? `<img alt="" src="${printURL(key)}">`
    : '<i class="empty-choice" aria-hidden="true">–</i>';
}

// The browser selects the same print for the transition and the full scene.
export function scenery(key) {
  return `<picture class="backdrop" aria-hidden="true"><source media="(max-aspect-ratio: 4/5)" srcset="${printURL(key + "-tall")}"><img alt="" src="${printURL(key)}" draggable="false"></picture>`;
}

// An unavailable decoration shouldn't strand the recipient behind a loading screen.
export async function waitForArt(root, painting) {
  const images = [...root.querySelectorAll("img")];
  let timer;
  try {
    await Promise.race([
      Promise.all([
        painting,
        ...images.map((image) => image.decode().catch(() => {})),
      ]),
      new Promise((resolve) => {
        timer = setTimeout(resolve, 5000);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

// The card and the interactive map share all scenery, including saved window lights.
export function town(
  rounds = {},
  { playable = false, dressed = true, fullSize = playable } = {},
) {
  const count = buildings.length;
  const hasLetter = finishedVillage({ rounds });
  const rowCount = Math.ceil(count / 2);
  const stores = buildings
    .map((b, i) => {
      const postOffice = b.id === "post-office";
      const lit = postOffice
        ? hasLetter
        : !b.counts || Boolean(rounds[b.id]?.plays);
      const locked = postOffice ? !hasLetter : !dressed && b.counts;
      const row = Math.floor(i / 2);
      // Follow the two banks of the winding path. Keep the right column
      // uphill of the pond on both the map and the printed card.
      const span = row / Math.max(1, rowCount - 1);
      const portraitY = i % 2 ? 36 + 25 * span : 48 + 31 * span;
      const pos = `--x:${(100 * (i + 0.5)) / count}%;--baseline:${[26, 37, 33, 40][i % 4]}%;--pw:${Math.min(26, 85 / count)}%;--px:${i % 2 === 0 ? 26 : 74}%;--py:${portraitY}%`;
      const picture = `<img class="facade" src="${printURL(b.facade)}" alt="" draggable="false">`;
      if (!playable)
        return `<span class="town-building ${lit ? "lit" : ""}" style="${pos}">${picture}</span>`;
      return `<button class="town-building map-door ${lit ? "lit" : ""}" data-door="${b.id}" style="${pos}" ${locked ? "disabled" : ""}>${picture}<span class="door-sign">${b.name}${b.counts && lit ? " ✓" : ""}</span></button>`;
    })
    .join("");
  const sky = fullSize ? scenery("valley") : '<span class="valley"></span>';
  return `<span class="town" ${playable ? "" : 'role="img" aria-label="An illustrated village in the snowy mountains"'}>${sky}${stores}</span>`;
}

const bitmapCache = new Map();
function bitmap(key) {
  if (!key) return Promise.resolve(null);
  if (!bitmapCache.has(key)) {
    const image = new Image();
    const ready = new Promise((resolve) => {
      // WebKit can signal load before a shared thumbnail is ready to draw.
      // Wait before caching any masks made from the print.
      image.onload = async () => {
        await image.decode().catch(() => {});
        resolve(image);
      };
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
// Add a constant side margin on both sides so wide shoes stay inside the
// frame during a kick without panning the planted foot.
export const frameWidth = 216,
  frameInset = 28;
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
  look = normalizeLook(look);
  const revision = (revisions.get(canvas) || 0) + 1;
  revisions.set(canvas, revision);
  const top = clothes.top[look.top],
    pieces = accessoryPieces(look.accessories);
  const [wig, shirt, sleeve, bottom, foot, ornaments] = await Promise.all([
    bitmap("wig-" + look.hair),
    bitmap(top.art),
    bitmap(top.sleeve),
    bitmap(clothes.bottom[look.bottom].art),
    bitmap(clothes.feet[look.feet].art),
    Promise.all(
      pieces.map(async (piece) => {
        const [image, sleeve, mate] = await Promise.all([
          bitmap(piece.sprite || piece.art),
          bitmap(piece.sleeve),
          bitmap(piece.mate),
        ]);
        return [piece.slot, { piece, image, sleeve, mate }];
      }),
    ),
  ]);
  if (!canvas.isConnected || revisions.get(canvas) !== revision) return;
  const images = {
    wig,
    shirt,
    sleeve,
    bottom,
    foot,
    ornaments: Object.fromEntries(ornaments),
  };
  const c = canvas.getContext("2d");
  // Give jumps a little sky while keeping the resting doll at the same scale.
  const headroom = canvas.classList.contains("airborne") ? 16 : 0;
  function resize() {
    const w = Math.max(
        1,
        Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1)),
      ),
      h = Math.round((w * (250 + headroom)) / frameWidth);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
  }
  resize();
  function draw(pose = "stand", portrait = false) {
    if (revisions.get(canvas) !== revision) return;
    c.resetTransform();
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.scale(canvas.width / frameWidth, canvas.height / (250 + headroom));
    c.translate(frameInset, headroom);
    c.lineJoin = "round";
    c.lineCap = "round";
    drawRigged(
      c,
      look,
      typeof pose === "string" ? staticMotion(pose) : pose,
      images,
      portrait,
    );
    canvas.dataset.painted = "true";
  }
  return { draw, resize };
}
export async function avatar(canvas, look, pose = "stand", portrait = false) {
  const figure = await prepareAvatar(canvas, look);
  figure?.draw(pose, portrait);
}
