import { waitForArt } from "./art.js?v=christmas";
import { pirouette } from "./pirouette.js?v=kicks";
import { kicks } from "./kicks.js?v=kicks";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const ease = "cubic-bezier(.32,.03,.2,1)";

// Keep the outgoing layers in their final positions until the scene changes.
// Incoming layers return to their normal CSS once they settle.
function move(
  node,
  frames,
  duration,
  { delay = 0, easing = ease, outgoing = false } = {},
) {
  const animation = node.animate(frames, {
    duration,
    delay,
    easing,
    fill: outgoing ? "both" : "backwards",
  });
  return animation.finished.catch(() => {}); // The recipient can change mid-scene.
}
function fadeOut(nodes, duration) {
  for (const node of nodes)
    move(node, { opacity: [1, 0] }, duration, { outgoing: true });
}

export async function openLetter(letter, card) {
  if (reduced.matches) return;
  const envelope = letter.querySelector(".envelope");
  const folded = card.querySelector(".folded-card");
  const pocket = envelope.getBoundingClientRect();
  const sheet = folded.getBoundingClientRect();
  const scale =
    0.92 * Math.min(pocket.width / sheet.width, pocket.height / sheet.height);
  const dy = pocket.top + pocket.height / 2 - sheet.top - sheet.height / 2;
  const tucked = `translateY(${dy}px) scale(${scale})`;

  fadeOut(letter.querySelectorAll("h1, p, .env-open"), 150);
  // Switch depth exactly edge-on. The pocket stays in front of the print.
  const flap = letter.querySelector(".env-flap");
  move(
    flap,
    [
      { transform: "perspective(850px) rotateX(0deg)", zIndex: 3 },
      {
        transform: "perspective(850px) rotateX(90deg)",
        zIndex: 3,
        offset: 0.5,
      },
      {
        transform: "perspective(850px) rotateX(90deg)",
        zIndex: 0,
        offset: 0.5,
      },
      { transform: "perspective(850px) rotateX(172deg)", zIndex: 0 },
    ],
    360,
    { easing: "ease-in-out", outgoing: true },
  );
  const paper = letter.querySelectorAll(".env-back,.env-pocket,.env-flap");
  for (const layer of paper)
    move(
      layer,
      { translate: ["0 0", `0 ${pocket.height * 1.35}px`], opacity: [1, 1, 0] },
      480,
      { delay: 330, outgoing: true },
    );

  card.classList.add("revealing");
  move(card.querySelector("p"), { opacity: [0, 1] }, 220, { delay: 650 });
  await move(
    folded,
    [
      { transform: tucked },
      {
        transform: `translateY(${dy - pocket.height * 0.42}px) scale(${scale})`,
        offset: 0.42,
      },
      { transform: "translateY(0) scale(1)" },
    ],
    560,
    { delay: 310 },
  );
}

// Swing the cover to the fold, then let the written side settle flat.
// Small portrait screens open upwards so both halves remain readable.
export async function unfoldCard(card, spread) {
  if (reduced.matches) return;
  const cover = card.querySelector(".folded-card");
  const front = cover.getBoundingClientRect();
  const message = spread.querySelector(".letter-paper");
  const print = spread.querySelector(".village-print");
  const back = print.getBoundingClientRect();
  const vertical = back.top > message.getBoundingClientRect().top + 1;
  const hinge = vertical ? "center top" : "left center";
  const dx =
    back.left - front.left + (vertical ? (back.width - front.width) / 2 : 0);
  const dy =
    back.top - front.top + (vertical ? 0 : (back.height - front.height) / 2);
  const scale = (w, h) => `scale(${w},${h})`;
  const turn = vertical ? "rotateX" : "rotateY";
  const edge = vertical ? 90 : -90;
  fadeOut([card.querySelector("p")], 125);
  const across = 330;
  print.style.transformOrigin = cover.style.transformOrigin = hinge;
  message.style.transformOrigin = vertical ? "center bottom" : "right center";
  move(
    print,
    {
      transform: [
        `translate(${-dx}px,${-dy}px) ${scale(front.width / back.width, front.height / back.height)}`,
        "none",
      ],
    },
    across,
  );
  move(
    cover,
    {
      opacity: [1, 1, 1, 1, 0],
      transform: [
        `translate(0,0) scale(1,1) perspective(1200px) ${turn}(0deg)`,
        `translate(${dx}px,${dy}px) ${scale(back.width / front.width, back.height / front.height)} perspective(1200px) ${turn}(${edge}deg)`,
      ],
    },
    across,
    { outgoing: true },
  );
  await move(
    message,
    {
      opacity: [0, 1, 1, 1, 1],
      transform: [
        `perspective(1200px) ${turn}(${-edge}deg)`,
        `perspective(1200px) ${turn}(0deg)`,
      ],
    },
    390,
    { delay: across },
  );
}

// Use the destination layout throughout the zoom. Move the individual
// paintings from their printed positions so a wide illustration can
// open onto a tall village without stretching any of the buildings.
export async function zoomVillage(spread, view) {
  view.classList.add("arriving");
  if (reduced.matches) return;
  view.hidden = true;
  await waitForArt(view);
  if (!view.isConnected || reduced.matches) return;
  view.hidden = false;
  const print = spread.querySelector(".inner-picture .town");
  const town = view.querySelector(".town");
  const src = print.getBoundingClientRect(),
    dest = town.getBoundingClientRect();
  const duration = 740;
  const dx = src.left + src.width / 2 - dest.width / 2;
  const dy = src.top + src.height / 2 - dest.height / 2;
  const ratio = Math.max(src.width / dest.width, src.height / dest.height);
  const sky = town.querySelector(".backdrop");
  const skyFrom = `translate(${dx}px,${dy}px) scale(${ratio})`;
  // Crossfade the wide and portrait valleys while the shop fronts travel.
  const valley = print.querySelector(".valley").cloneNode();
  valley.style.backgroundImage = getComputedStyle(
    print.querySelector(".valley"),
  ).backgroundImage;
  valley.style.width = src.width + "px";
  valley.style.height = src.height + "px";
  valley.style.transformOrigin = "top left";
  town.prepend(valley);
  const fill = Math.max(dest.width / src.width, dest.height / src.height);
  move(
    valley,
    {
      transform: [
        `translate(${src.left}px,${src.top}px) scale(1)`,
        `translate(${(dest.width - src.width * fill) / 2}px,${(dest.height - src.height * fill) / 2}px) scale(${fill})`,
      ],
    },
    duration,
    { outgoing: true },
  );
  move(sky, { opacity: [0, 1, 1], transform: [skyFrom, "none"] }, duration);
  const originals = print.querySelectorAll(".facade");
  for (const [i, node] of town.querySelectorAll(".facade").entries()) {
    const a = originals[i].getBoundingClientRect(),
      b = node.getBoundingClientRect();
    const aspect = node.naturalWidth / node.naturalHeight || 1;
    const height = (rect) => Math.min(rect.width / aspect, rect.height);
    const x = a.left + a.width / 2 - b.left - b.width / 2;
    node.style.transformOrigin = "center bottom";
    move(
      node,
      {
        transform: [
          `translate(${x}px,${a.bottom - b.bottom}px) scale(${height(a) / height(b)})`,
          "none",
        ],
      },
      duration,
    );
  }
  await move(
    view,
    {
      clipPath: [
        `inset(${src.top}px ${dest.right - src.right}px ${dest.bottom - src.bottom}px ${src.left}px)`,
        "inset(0px)",
      ],
    },
    duration,
  );
  valley.remove();
}

const labels = ".map-title,.door-sign";
export function showMapLabels(view) {
  if (reduced.matches) return;
  for (const node of view.querySelectorAll(labels))
    move(node, { opacity: [0, 1] }, 220);
}

function approach(view, door) {
  const doorBox = door.getBoundingClientRect();
  const map = view.getBoundingClientRect();
  const x =
    doorBox.left +
    doorBox.width * (door.dataset.door === "wardrobe" ? 0.32 : 0.5) -
    map.left;
  const y = doorBox.bottom - doorBox.height * 0.22 - map.top;
  const picture = view.querySelector(".map-picture");
  picture.style.transformOrigin = `${x}px ${y}px`;
  fadeOut(view.querySelectorAll(labels), 120);
  move(view, { opacity: [1, 0] }, 200, { delay: 320, outgoing: true });
  return move(
    picture,
    {
      transform: [
        "none",
        `translate(${map.width / 2 - x}px,${map.height / 2 - y}px) scale(3.8)`,
      ],
    },
    520,
    { easing: "cubic-bezier(.38,.02,.63,.96)", outgoing: true },
  );
}

const entrances = {
  ballet: { className: "pirouette", play: pirouette },
  dojang: { className: "kicks", play: kicks },
};

export async function enterBuilding(app, view, door, painted) {
  const room = app.firstElementChild;
  room.inert = true;
  const ready = waitForArt(room, painted);
  const entrance = !reduced.matches && entrances[door.dataset.door];
  const curtain = document.createElement("div");
  curtain.className = "arrival";
  curtain.setAttribute("role", "status");
  const art = document.createElement(entrance ? "canvas" : "span");
  art.setAttribute("aria-hidden", "true");
  if (entrance) art.className = entrance.className;
  else {
    art.className = "snow-star";
    art.textContent = "✶";
  }
  const caption = document.createElement("span");
  caption.textContent = "Opening the " + door.textContent.replace(" ✓", "");
  curtain.append(art, caption);
  app.append(curtain);
  // Go straight into a cached room. Give a slow request its own fade.
  const reveal = async () => {
    await ready;
    if (!curtain.isConnected) return;
    if (!reduced.matches && !view.isConnected)
      await move(curtain, { opacity: [1, 0] }, 220, { outgoing: true });
    curtain.remove();
  };
  const complete = entrance ? null : reveal();
  if (!reduced.matches) {
    // Restore the outgoing map above the room for the duration of the push in.
    app.append(view);
    await approach(view, door);
    if (!view.isConnected) return;
    view.remove();
  }
  if (entrance) {
    await entrance.play(art);
    await reveal();
  } else await complete;
  room.inert = false;
}
