import { outfits, clothes } from "./wardrobe.js?v=shoulders";
import { normalizeLook } from "./rules.js?v=shoulders";
import { prepareAvatar, scenery, waitForArt } from "./art.js?v=pirouette";
import { clips, sampleMotion } from "./rig.js?v=shoulders";

export const rehearsalMarkup = `<section class="module rehearsal room-ballet">
  <header class="rehearsal-heading"><button class="back" id="leave-rehearsal"></button><h1>Dress rehearsal</h1></header>
  <div class="rehearsal-stage"><canvas class="doll" width="216" height="250" role="img" aria-label="Your avatar rehearsing"></canvas></div>
  <div class="rehearsal-desk stationery">
    <div class="rehearsal-moves" role="group" aria-label="Movement">
      <button data-move="ballet">Ballet arm rise</button><button data-move="dojang">Dojang kick</button>
    </div>
    <div class="rehearsal-transport"><button class="primary" id="play-move" disabled>Play</button>
      <input id="motion-position" type="range" min="0" max="1000" value="0" aria-label="Scrub movement" disabled></div>
  </div></section>`;
export function runRehearsal(root, appearance, initial) {
  const stage = root.querySelector(".rehearsal"),
    canvas = stage.querySelector("canvas"),
    play = stage.querySelector("#play-move"),
    position = stage.querySelector("input"),
    buttons = [...stage.querySelectorAll("[data-move]")];
  let name,
    figure,
    frame = 0,
    progress = 0,
    origin = 0,
    playing = false,
    version = 0;
  function paint() {
    figure?.draw(sampleMotion(name, progress));
    position.value = String(Math.round(progress * 1000));
    position.setAttribute(
      "aria-valuetext",
      Math.round(progress * 100) + " percent",
    );
  }
  function stop() {
    cancelAnimationFrame(frame);
    playing = false;
    play.textContent = progress >= 1 ? "Replay" : "Play";
  }
  function tick(timestamp) {
    progress = Math.min(
      1,
      Math.max(0, (timestamp - origin) / (clips[name].duration * 1000)),
    );
    paint();
    if (progress >= 1) stop();
    else frame = requestAnimationFrame(tick);
  }
  function start() {
    if (!figure) return;
    if (progress >= 1) progress = 0;
    origin = performance.now() - progress * clips[name].duration * 1000;
    playing = true;
    play.textContent = "Pause";
    frame = requestAnimationFrame(tick);
  }
  async function select(next) {
    const generation = ++version;
    stop();
    name = next;
    progress = 0;
    figure = null;
    play.disabled = position.disabled = true;
    // Keep the previous set in place while the next one is decoded.
    stage.insertAdjacentHTML("afterbegin", scenery(name + "-room"));
    const backdrop = stage.firstElementChild;
    buttons.forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.move === name)),
    );
    const outfit = outfits[name === "ballet" ? 0 : 2];
    const look = appearance ?? { ...normalizeLook(), ...outfit.pieces };
    const label = appearance
      ? clothes.top[look.top].name + " and " + clothes.bottom[look.bottom].name
      : outfit.name;
    canvas.setAttribute("aria-label", label + " movement preview");
    const [prepared] = await Promise.all([
      prepareAvatar(canvas, look),
      waitForArt(backdrop),
    ]);
    if (!prepared || generation !== version) {
      backdrop.remove();
      return;
    }
    stage.querySelectorAll(".backdrop").forEach((el) => {
      if (el !== backdrop) el.remove();
    });
    stage.classList.toggle("room-ballet", name === "ballet");
    stage.classList.toggle("room-dojang", name === "dojang");
    figure = prepared;
    play.disabled = position.disabled = false;
    stop();
    paint();
    if (
      !document.hidden &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      start();
  }
  buttons.forEach((b) => (b.onclick = () => select(b.dataset.move)));
  play.onclick = () => (playing ? stop() : start());
  position.oninput = () => {
    progress = Number(position.value) / 1000;
    stop();
    paint();
  };
  const resize = new ResizeObserver(() => {
    if (figure) {
      figure.resize();
      paint();
    }
  });
  resize.observe(stage.querySelector(".rehearsal-stage"));
  const visibility = () => {
    if (document.hidden) stop();
  };
  document.addEventListener("visibilitychange", visibility);
  select(initial);
  return () => {
    version++;
    stop();
    resize.disconnect();
    document.removeEventListener("visibilitychange", visibility);
  };
}
