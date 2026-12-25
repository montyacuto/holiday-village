import { waitForArt } from "./art.js?v=pirouette";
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

export async function unfoldCard(card) {
  if (reduced.matches) return;
  const frame = card.querySelector(".inner-picture");
  const picture = frame.querySelector(".town");
  const cover = card.querySelector(".card-cover");
  const bounds = frame.getBoundingClientRect();
  const view = picture.getBoundingClientRect();
  // Lay out the actual full-screen composition once. Only its transform changes,
  // so the buildings never jump through a container breakpoint during the zoom.
  const x = bounds.left + bounds.width / 2 - view.width / 2;
  const y = bounds.top + bounds.height / 2 - view.height / 2;
  const scale = Math.min(
    bounds.width / view.width,
    bounds.height / view.height,
  );
  picture.style.transform = `translate(${x}px,${y}px) scale(${scale})`;
  fadeOut([card.querySelector("p")], 140);
  await waitForArt(picture);
  if (!card.isConnected || reduced.matches) return;
  card.classList.add("unfolding");
  // Turn one paper surface and swap its faces while it is edge-on.
  move(
    cover.querySelector(".card-reverse"),
    [
      { opacity: 0 },
      { opacity: 0, offset: 0.5 },
      { opacity: 1, offset: 0.5 },
      { opacity: 1 },
    ],
    530,
    { outgoing: true },
  );
  await move(
    cover,
    {
      transform: [
        "perspective(1100px) rotateY(0deg)",
        "perspective(1100px) rotateY(-90deg)",
        "perspective(1100px) rotateY(-166deg)",
      ],
    },
    530,
    { outgoing: true },
  );
  if (!card.isConnected || reduced.matches) return;
  picture.style.zIndex = "4";
  await move(
    picture,
    { transform: [picture.style.transform, "translate(0,0) scale(1)"] },
    650,
    { outgoing: true },
  );
}

const labels = ".map-title,.map-foot,.door-sign";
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
