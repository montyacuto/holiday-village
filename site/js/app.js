import { songs } from "./chart.js?v=leap";
import { runRehearsal, rehearsalMarkup } from "./rehearsal.js?v=glint";
import {
  openLetter,
  unfoldCard,
  zoomVillage,
  showMapLabels,
  enterBuilding,
} from "./transitions.js?v=glint";
import {
  outfits,
  clothes,
  toggleAccessory,
  wearOutfit,
} from "./wardrobe.js?v=encore";
import {
  KEY,
  closet,
  newRecipient,
  normalizeLook,
  cleanName,
  finishRound,
} from "./rules.js?v=glint";
import {
  town,
  scenery,
  avatar,
  choicePicture,
  paintHairSample,
  paintFootSample,
} from "./art.js?v=glint";
import { playRound } from "./games.js?v=glint";
import { restoreProfiles } from "./profiles.js?v=glint";

const app = document.querySelector("#app"),
  menu = document.querySelector("#menu"),
  drawer = document.querySelector("#recipients");
let temporary = false;
function visitOnly() {
  temporary = true;
  const notice = document.querySelector("#notices");
  drawer.querySelector(".storage-note").hidden = false;
  notice.textContent = "Your card will only be saved for this visit.";
  setTimeout(() => (notice.textContent = ""), 5000);
}
function read() {
  if (temporary) return;
  let raw;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    visitOnly();
    return;
  }
  if (!raw) return;
  try {
    return restoreProfiles(JSON.parse(raw));
  } catch {
    // A truncated save must not prevent a new card from opening.
    return;
  }
}
let saved = read() ?? restoreProfiles();
let person = saved.people.find((p) => p.id === saved.active),
  stopRound,
  resizeArt;
const escape = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        ch
      ],
  );
const name = () => escape(person.name);
// Keep this tab's recipient, but apply each change to the most recent
// records. A game left open in another tab may have finished in between.
function refresh() {
  const latest = read();
  if (!latest) return;
  if (person) {
    const current = latest.people.find((p) => p.id === person.id);
    if (current) person = current;
    else latest.people.push(person);
  }
  saved = latest;
}
function save(change) {
  refresh();
  change();
  saved.active = person.id;
  if (temporary) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    visitOnly();
  }
}
function page(html, scene) {
  stopRound?.();
  stopRound = null;
  resizeArt?.disconnect();
  resizeArt = null;
  app.innerHTML = html;
  setScene(scene);
}
function setScene(scene) {
  const immersed = !["entry", "envelope", "greeting"].includes(scene);
  document.body.classList.toggle("immersed", immersed);
  document.body.dataset.scene = scene;
  app.dataset.scene = scene;
  menu.hidden = !person;
  app.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
function art(selector, draw) {
  resizeArt?.disconnect();
  const canvas = app.querySelector(selector);
  const painted = draw(canvas);
  let width = canvas.clientWidth;
  resizeArt = new ResizeObserver(() => {
    if (width === canvas.clientWidth) return;
    width = canvas.clientWidth;
    requestAnimationFrame(() => {
      if (canvas.isConnected) draw(canvas);
    });
  });
  resizeArt.observe(canvas);
  return painted;
}
function bind(selector, click) {
  app.querySelector(selector)?.addEventListener("click", click);
}
function backButton() {
  return '<button class="back" id="back">‹ Village</button>';
}
function postcard() {
  return `<figure class="postcard"><div class="print-frame">${town()}</div><figcaption>Sisters' Winter Village</figcaption></figure>`;
}
function entry() {
  page(
    `<section class="entry stationery">
      <div class="art-side">${postcard()}</div>
      <div class="entry-body">
        <h1>Who are you?</h1>
        <form>
          <input id="first-name" name="recipient" aria-label="Your name" autocomplete="off" maxlength="40" required placeholder="Your name or nickname">
          <button class="primary" type="submit">Get my card</button>
        </form>
        ${person ? '<button class="text-button" id="cancel">Back to my card</button>' : ""}
      </div>
    </section>`,
    "entry",
  );
  bind("#cancel", envelope);
  app.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    const input = app.querySelector("input"),
      value = cleanName(input.value);
    if (!value) {
      input.setCustomValidity("Please enter a name.");
      input.reportValidity();
      input.oninput = () => input.setCustomValidity("");
      return;
    }
    save(() => {
      person = saved.people.find(
        (p) => p.name.toLocaleLowerCase() === value.toLocaleLowerCase(),
      );
      if (!person) {
        person = newRecipient(value, crypto.randomUUID());
        saved.people.push(person);
      }
    });
    envelope();
  };
}
function nameSize() {
  const length = person.name.length;
  return length > 24 ? "long-name" : length > 12 ? "medium-name" : "";
}
function envelope() {
  const size = nameSize();
  page(
    `<section class="letter-view ${size}">
      <div class="envelope">
        <span class="env-back"></span><span class="env-flap"></span>
        <span class="env-pocket"></span>
        <button class="env-open" aria-label="Open envelope for ${name()}">
          <span class="postage"></span><span class="address"><small>For</small>${name()}</span><span class="seal"></span>
        </button>
      </div>
      <p>Tap the seal</p>
    </section>
    <section class="card-view ${size}" inert>
      <button class="folded-card" aria-label="Open holiday card">
        <span class="card-front stationery"><span class="cover-art">${town(person.rounds)}</span><span class="card-lettering">Happy holidays,<em>${name()}!</em></span></span>
      </button>
      <p>Tap to open the card</p>
    </section>`,
    "envelope",
  );
  const letter = app.querySelector(".letter-view");
  const card = app.querySelector(".card-view");
  bind(".env-open", async () => {
    if (letter.inert) return;
    letter.inert = true;
    await openLetter(letter, card);
    if (!letter.isConnected) return;
    letter.remove();
    card.inert = false;
    setScene("greeting");
  });
  bind(".folded-card", async () => {
    if (card.inert) return;
    card.inert = true;
    card.insertAdjacentHTML("afterend", openCard());
    const spread = app.querySelector(".open-card");
    spread.inert = true;
    await unfoldCard(card, spread);
    if (!spread.isConnected) return;
    card.remove();
    spread.inert = false;
    bind("#visit", visit);
    app.focus({ preventScroll: true });
  });
}
function openCard(postOffice = false) {
  return `<article class="open-card ${nameSize()}">
    <section class="letter-paper">
      <h1>Merry Christmas, <span>${name()}!</span></h1>
      <p>We hope you have a wonderful day and can't wait to see you.</p>
      <p>Have a great trip to Mexico!</p>
      <p class="signature">Love, <span>Asher and Florence</span></p>
    </section>
    <div class="village-print">
      <div class="inner-picture">${town(person.rounds)}</div>
      ${postOffice ? '<button class="primary" id="home">Continue playing</button>' : '<button class="primary" id="visit">Tap to enter the Christmas village</button>'}
    </div>
  </article>`;
}

function village() {
  return `<section class="village-page">
    <div class="map-picture">${town(person.rounds, { playable: true, dressed: person.dressed })}</div>
    <div class="map-title"><h1>Winter Village</h1></div>
  </section>`;
}

async function visit() {
  const spread = app.querySelector(".open-card");
  if (spread.inert) return;
  spread.inert = true;
  app.insertAdjacentHTML("beforeend", village());
  const view = app.querySelector(".village-page");
  view.inert = true;
  await zoomVillage(spread, view);
  if (!view.isConnected) return;
  const door = view.querySelector("[data-door=wardrobe]");
  const painted = wardrobe(person.look, "outfits");
  enterBuilding(app, view, door, painted);
}

function map() {
  page(village(), "map");
  const view = app.querySelector(".village-page");
  showMapLabels(view);
  for (const door of view.querySelectorAll("[data-door]")) {
    door.onclick = () => {
      if (view.inert || door.disabled) return;
      view.inert = true;
      const id = door.dataset.door;
      let painted;
      if (id === "post-office") {
        page(`<div class="finale">${openCard(true)}</div>`, "finale");
        bind("#home", map);
      } else painted = id === "wardrobe" ? wardrobe() : gameIntro(id);
      enterBuilding(app, view, door, painted);
    };
  }
}
const labels = {
  outfits: "Outfits",
  skin: "Skin tone",
  eye: "Eye color",
  hair: "Hair style",
  hairColor: "Hair color",
  top: "Top",
  bottom: "Bottoms",
  feet: "Shoes",
  accessory: "Accessories",
};
function wardrobe(initialLook = person.look, field = "top", scroll = {}) {
  const draft = normalizeLook(initialLook);
  page(
    `<section class="wardrobe module">
      ${person.dressed ? backButton() : ""}
      <div class="wardrobe-heading">
        <h1>Wardrobe</h1><button class="secondary" id="try-moves">Try moves</button>
      </div>
      <div class="closet-layout">
        <div class="dressing-floor"><div class="mirror">
          <canvas width="216" height="250" class="doll" role="img" aria-label="Your avatar in the selected outfit"></canvas>
        </div></div>
        <div class="closet-controls stationery">
          <div class="tabs" role="group" aria-label="Avatar categories">
            ${Object.entries(labels)
              .map(
                ([id, label]) =>
                  `<button data-field="${id}" aria-pressed="${id === field}">${label}</button>`,
              )
              .join("")}
          </div>
          <div class="options" role="group" aria-label="Choices"></div>
          <button class="primary" id="wear">Enter the village</button>
        </div>
      </div>
    </section>`,
    "wardrobe",
  );
  const options = app.querySelector(".options");
  const draw = () =>
    avatar(
      app.querySelector(".doll"),
      draft,
      "stand",
      ["skin", "eye", "hair", "hairColor"].includes(field),
    );
  function choices() {
    options.dataset.field = field;
    const selectingOutfit = field === "outfits";
    const names = selectingOutfit ? outfits.map((o) => o.name) : closet[field];
    const extras = field === "accessory";
    function isWorn(index) {
      if (extras)
        return index
          ? draft.accessories.includes(clothes.accessory[index].art)
          : !draft.accessories.length;
      return selectingOutfit
        ? Object.entries(outfits[index].pieces).every(([slot, value]) =>
            slot === "accessories"
              ? value.length === draft.accessories.length &&
                value.every((id) => draft.accessories.includes(id))
              : draft[slot] === value,
          )
        : draft[field] === index;
    }
    // Data attributes always hold the saved index, independent of display order.
    const order =
      field === "skin"
        ? [1, 2, 0, 3, 4]
        : names.map((_, i) => i).filter((i) => names[i]);
    if (selectingOutfit || clothes[field])
      order.sort((a, b) => names[a].localeCompare(names[b], "en"));
    const card = (i) => {
      const name = escape(names[i]);
      const picture = choicePicture(field, i);
      const attrs = `aria-pressed="${isWorn(i)}" data-choice="${i}"`;
      return clothes[field]
        ? `<button ${attrs} class="piece" aria-label="${name}">${picture}</button>`
        : `<button ${attrs}>${picture}<span>${name}</span></button>`;
    };
    if (extras) {
      const sections = [
        ["Outer layers", ["outer"]],
        ["Hair", ["crown", "pin"]],
        ["Face & neck", ["eyes", "ears", "neck"]],
        ["Clothing", ["lapel", "hip"]],
        ["Arms & legs", ["leftWrist", "rightWrist", "forearms", "calves"]],
      ];
      options.innerHTML =
        `<div class="accessory-tools"><p>Tap again to remove.</p><button data-choice="0">Clear all</button></div>` +
        sections
          .map(
            ([title, slots]) =>
              `<div class="accessory-section" role="group" aria-label="${title}"><h2>${title}</h2>${order
                .filter((i) => slots.includes(clothes.accessory[i].slot))
                .map(card)
                .join("")}</div>`,
          )
          .join("");
    } else options.innerHTML = order.map(card).join("");
    options.scrollTop = scroll[field] ?? 0;
    function paintOutfits() {
      options
        .querySelectorAll(".outfit-sample")
        .forEach((canvas) =>
          avatar(
            canvas,
            wearOutfit(draft, outfits[Number(canvas.dataset.outfit)]),
          ),
        );
    }
    if (selectingOutfit) paintOutfits();
    const foot = options.querySelector(".foot-sample");
    if (foot) paintFootSample(foot, draft.skin);
    options.querySelectorAll(".style-sample").forEach((canvas) =>
      paintHairSample(canvas, {
        ...draft,
        hair: Number(canvas.dataset.hair),
      }),
    );
    const toggles = options.querySelectorAll("[aria-pressed]");
    // Keep the live buttons, focus and scroll position as selections change.
    options.onclick = (event) => {
      const choice = event.target.closest("[data-choice]");
      if (!choice) return;
      const index = Number(choice.dataset.choice);
      if (selectingOutfit) {
        Object.assign(draft, wearOutfit(draft, outfits[index]));
      } else if (extras) {
        draft.accessories = toggleAccessory(
          draft.accessories,
          clothes.accessory[index].art,
        );
      } else draft[field] = index;
      for (const button of toggles)
        button.setAttribute(
          "aria-pressed",
          String(isWorn(Number(button.dataset.choice))),
        );
      draw();
      choice.focus({ preventScroll: true });
    };
  }
  const tabs = app.querySelectorAll(".tabs [data-field]");
  for (const tab of tabs) {
    tab.onclick = () => {
      if (tab.dataset.field === field) return;
      scroll[field] = options.scrollTop;
      field = tab.dataset.field;
      for (const other of tabs)
        other.setAttribute("aria-pressed", String(other === tab));
      choices();
      draw();
    };
  }
  bind("#try-moves", () => {
    scroll[field] = options.scrollTop;
    rehearsal(
      draft,
      clothes.top[draft.top].art === "jacket" ? "dojang" : "ballet",
      () => wardrobe(draft, field, scroll),
      "Wardrobe",
    );
  });
  const painted = art(".doll", draw);
  choices();
  bind("#wear", () => {
    save(() => {
      person.look = draft;
      person.dressed = true;
    });
    map();
  });
  bind("#back", map);
  return painted;
}
function rehearsal(look, move, onLeave, label) {
  page(rehearsalMarkup, "rehearsal");
  document.querySelector("#leave-rehearsal").textContent = "‹ " + label;
  bind("#leave-rehearsal", onLeave);
  stopRound = runRehearsal(app, look, move);
}
const studio = {
  ballet: {
    title: "Ballet Studio",
    instruction:
      "Tap the lane when a tile hits the gold line. Hold pink ribbons to the end.",
    start: "Start dancing",
  },
  dojang: {
    title: "Dojo",
    instruction:
      "Slice the treats any way you like. Follow the glowing lines for bonus points!",
    start: "Start training",
  },
};
function gameIntro(id, song = songs[0]) {
  const g = studio[id],
    stats = person.rounds[id];
  page(
    `<section class="module game-module room-${id}">
      ${scenery(id + "-room")}${backButton()}
      <h1>${g.title}</h1>
      <div class="intro-stage ${id}"><canvas width="216" height="250" class="doll" aria-label="Your avatar ready to play" role="img"></canvas></div>
      <div class="game-brief stationery">
        ${id === "ballet" ? `<div class="music"><select aria-label="Choose music" id="song">${songs.map((s) => `<option value="${s.id}">${s.title}</option>`).join("")}</select></div>` : ""}
        <p>${g.instruction}</p>
        <small id="personal">30 seconds${stats ? " · Best score " + stats.best : ""}</small>
        <div class="brief-actions">
          <button class="primary" id="start">${g.start}</button>
          ${
            id === "ballet"
              ? `<button class="secondary" id="mute" aria-label="Music">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/>
              <path class="waves" d="M15.6 8.6a5 5 0 0 1 0 6.8M18.2 5.7a9 9 0 0 1 0 12.6"/>
              <path class="slash" d="M3.2 3.2l17.6 17.6"/>
            </svg>
          </button>`
              : ""
          }
        </div>
      </div>
    </section>`,
    "game-intro",
  );
  const painted = art(".doll", (c) =>
    avatar(c, person.look, id === "ballet" ? "dance" : "kick"),
  );
  bind("#back", map);
  const mute = app.querySelector("#mute");
  if (mute) {
    const select = app.querySelector("#song");
    select.value = song.id;
    select.onchange = () => {
      song = songs.find((s) => s.id === select.value);
      const best = stats?.songs?.[song.id];
      app.querySelector("#personal").textContent =
        song.duration +
        " seconds" +
        (best == null ? "" : " · Best score " + best);
    };
    select.onchange();
    const label = () => {
      mute.setAttribute("aria-pressed", String(!saved.muted));
      mute.title = saved.muted ? "Unmute music" : "Mute music";
    };
    label();
    mute.onclick = () => {
      const muted = !saved.muted;
      save(() => {
        saved.muted = muted;
      });
      label();
    };
  }
  bind("#start", () => game(id, mute ? song : null));
  return painted;
}
function game(id, song) {
  const g = studio[id];
  page(
    `<section class="module play-module room-${id}" aria-label="${g.title}">
      ${id === "ballet" ? scenery("ballet-stage", { portrait: false }) : scenery(id + "-room")}
      <button id="pause" class="back">Pause</button>
      <div class="scorebar"><span><b id="points">0</b> points</span><span id="combo"></span><output id="feedback"></output><span id="clock">30s</span></div>
      <div id="arena" class="arena ${id}" aria-label="${g.title} play area">
        <canvas width="216" height="266" class="doll airborne" role="img" aria-label="Your avatar"></canvas>
        <div id="targets"></div>
      </div>
      <div class="pause-panel" hidden>
        <div class="pause-note stationery">
          <h2>Paused</h2>
          <button id="resume" class="primary">Resume</button>
          <button id="leave" class="text-button">Leave round</button>
        </div>
      </div>
    </section>`,
    "round",
  );
  stopRound = playRound(
    app,
    id,
    person.look,
    saved.muted,
    (score) => {
      save(() => finishRound(person, id, score, song?.id));
      result(id, score, song);
    },
    map,
    song,
  );
}
function result(id, score, song) {
  page(
    `<section class="module result room-${id}">
      ${scenery(id + "-room")}
      <h1>${id === "ballet" ? "Take a bow!" : "Time’s up!"}</h1>
      <div class="result-doll"><canvas width="216" height="250" class="doll" role="img" aria-label="Your avatar celebrating"></canvas></div>
      <div class="result-note stationery">
        <div class="result-stats">
          <div><strong>${score}</strong><span>Score</span></div>
          <div><strong>${song ? person.rounds[id].songs[song.id] : person.rounds[id].best}</strong><span>Personal best</span></div>
        </div>
        <button class="primary" id="next">Return to the village</button>
        <button class="text-button" id="again">Play again</button>
      </div>
    </section>`,
    "result",
  );
  art(".doll", (c) => avatar(c, person.look, id === "ballet" ? "bow" : "kick"));
  bind("#next", map);
  bind("#again", () => gameIntro(id, song));
}
menu.onclick = () => {
  if (
    app.dataset.scene === "round" &&
    !app.querySelector(".pause-panel:not([hidden])")
  )
    app.querySelector("#pause").click();
  refresh();
  const list = drawer.querySelector(".profile-list");
  list.innerHTML = "";
  for (const p of saved.people) {
    const b = document.createElement("button");
    const selected = p.id === person.id;
    b.textContent = p.name + (selected ? " ✓" : "");
    if (selected) b.setAttribute("aria-current", "true");
    b.onclick = () => {
      drawer.close();
      if (selected && app.dataset.scene !== "entry") return;
      save(() => {
        person = saved.people.find(({ id }) => id === p.id) ?? person;
      });
      envelope();
    };
    list.append(b);
  }
  drawer.showModal();
};
drawer.querySelector(".round-close").onclick = () => drawer.close();
drawer.querySelector("#new-profile").onclick = () => {
  drawer.close();
  entry();
};
drawer.onclick = (e) => {
  if (e.target === drawer) {
    const r = drawer.getBoundingClientRect();
    if (e.clientX > r.right || e.clientY > r.bottom) drawer.close();
  }
};
const preview = new URL(location.href).searchParams.get("rehearsal");
if (["ballet", "dojang", "ballet-combo", "dojang-combo"].includes(preview)) {
  rehearsal(
    person?.look,
    preview,
    () => {
      const url = new URL(location.href);
      url.searchParams.delete("rehearsal");
      history.replaceState(null, "", url);
      if (person) envelope();
      else entry();
    },
    "Holiday card",
  );
} else if (person) envelope();
else entry();
