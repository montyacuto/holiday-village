import { runRehearsal, rehearsalMarkup } from "./rehearsal.js?v=collection";
import {
  outfits,
  clothes,
  toggleAccessory,
  wearOutfit,
} from "./wardrobe.js?v=collection";
import {
  KEY,
  buildings,
  closet,
  newRecipient,
  normalizeLook,
  cleanName,
  finishRound,
  finishedVillage,
} from "./rules.js?v=collection";
import {
  town,
  avatar,
  choicePicture,
  paintHairSample,
  paintFootSample,
} from "./art.js?v=collection";
import { playRound } from "./games.js?v=collection";

const app = document.querySelector("#app"),
  menu = document.querySelector("#menu"),
  drawer = document.querySelector("#recipients");
let saved;
try {
  saved = JSON.parse(localStorage.getItem(KEY));
} catch {
  /* A new browser starts with an empty guest list. */
}
if (!saved || !Array.isArray(saved.people))
  saved = { people: [], active: null, muted: false };
for (const recipient of saved.people)
  recipient.look = normalizeLook(recipient.look);
let person = saved.people.find((p) => p.id === saved.active),
  stopRound,
  resizeArt,
  animationTimer;
const escape = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        ch
      ],
  );
const name = () => escape(person.name);
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    document.querySelector("#notices").textContent =
      "This browser can keep your card for this visit only.";
  }
}
function page(html, scene) {
  stopRound?.();
  stopRound = null;
  clearTimeout(animationTimer);
  resizeArt?.disconnect();
  resizeArt = null;
  const immersed = !["entry", "envelope", "greeting"].includes(scene);
  document.body.classList.toggle("immersed", immersed);
  document.body.dataset.scene = scene;
  app.dataset.scene = scene;
  app.innerHTML = html;
  menu.hidden = !person;
  app.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
function art(selector, draw) {
  resizeArt?.disconnect();
  const canvas = app.querySelector(selector);
  draw(canvas);
  let width = canvas.clientWidth;
  resizeArt = new ResizeObserver(() => {
    if (width === canvas.clientWidth) return;
    width = canvas.clientWidth;
    requestAnimationFrame(() => {
      if (canvas.isConnected) draw(canvas);
    });
  });
  resizeArt.observe(canvas);
}
function bind(selector, click) {
  app.querySelector(selector)?.addEventListener("click", click);
}
function backButton() {
  return '<button class="back" id="back">‹ &nbsp; Village</button>';
}
function postcard() {
  return `<figure class="postcard"><div class="print-frame">${town()}</div><figcaption><span>Winter Village</span><i aria-hidden="true">✶</i></figcaption></figure>`;
}
function entry() {
  page(
    `<section class="entry spread"><div class="art-side">${postcard()}</div><div class="entry-body"><p class="rubric">A holiday card</p><h1>Who are you?</h1><p class="intro">Your name goes on the envelope.</p><form><label for="first-name">Your name</label><input id="first-name" name="recipient" autocomplete="off" maxlength="40" required placeholder="First name or nickname"><button class="primary" type="submit">Address envelope <span aria-hidden="true">✉</span></button></form>${person ? '<button class="text-button" id="cancel">Back to my card</button>' : ""}</div></section>`,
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
    person = saved.people.find(
      (p) => p.name.toLocaleLowerCase() === value.toLocaleLowerCase(),
    );
    if (!person) {
      person = newRecipient(value, crypto.randomUUID());
      saved.people.push(person);
    }
    saved.active = person.id;
    save();
    envelope();
  };
}
const reducedMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;
function envelope() {
  page(
    `<section class="letter-view"><h1>Your holiday post</h1><button class="envelope" aria-label="Open envelope for ${name()}"><span class="env-back"></span><span class="env-insert" aria-hidden="true">Happy holidays</span><span class="env-pocket"></span><span class="env-flap"></span><span class="postage" aria-hidden="true">✦</span><span class="address"><small>For</small>${name()}</span><span class="seal" aria-hidden="true">✶</span></button><p>Tap the envelope to open</p></section>`,
    "envelope",
  );
  bind(".envelope", (e) => {
    e.currentTarget.disabled = true;
    e.currentTarget.classList.add("opened");
    if (reducedMotion()) greeting();
    else animationTimer = setTimeout(greeting, 740);
  });
}
function greeting() {
  page(
    `<section class="card-view"><button class="folded-card" aria-label="Open holiday card"><span class="card-inside" aria-hidden="true"><span class="inner-picture">${town(person.rounds)}</span></span><span class="card-cover"><span class="cover-art">${town(person.rounds)}</span><span class="card-lettering">Happy holidays,<br><em>${name()}!</em></span></span></button><p>Tap the card to open</p></section>`,
    "greeting",
  );
  bind(".folded-card", (e) => {
    const card = e.currentTarget;
    card.disabled = true;
    card.classList.add("unfolding");
    const enterTown = () =>
      map(
        reducedMotion()
          ? null
          : card.querySelector(".inner-picture").getBoundingClientRect(),
      );
    if (reducedMotion()) enterTown();
    else animationTimer = setTimeout(enterTown, 620);
  });
}
function map(sourceRect = null) {
  const completed = buildings.filter(
    (b) => b.counts && person.rounds[b.id],
  ).length;
  page(
    `<section class="village-page"><div class="map-picture">${town(person.rounds, { playable: true, dressed: person.dressed })}</div><div class="map-title"><p class="rubric">${name()}’s card</p><h1>Winter Village</h1></div><div class="map-foot"><p class="map-caption">${person.dressed ? `${completed} of ${buildings.filter((b) => b.counts).length} game windows lit` : "Start at the Wardrobe to create your avatar."}</p>${finishedVillage(person) ? '<button class="primary" id="wish">Read your holiday wish</button>' : ""}</div></section>`,
    "map",
  );
  const view = app.querySelector(".village-page");
  if (sourceRect instanceof DOMRect && sourceRect.width && !reducedMotion()) {
    // Match the illustration inside the physical card, then enlarge it to the viewport.
    const dest = view.getBoundingClientRect();
    const inset = [
      sourceRect.top - dest.top,
      dest.right - sourceRect.right,
      dest.bottom - sourceRect.bottom,
      sourceRect.left - dest.left,
    ]
      .map((n) => n + "px")
      .join(" ");
    view.animate(
      [
        { inset, borderRadius: "5px" },
        { inset: "0px", borderRadius: "0" },
      ],
      { duration: 730, easing: "cubic-bezier(.22,.76,.22,1)" },
    );
    for (const el of view.querySelectorAll(".map-title,.map-foot,.door-sign"))
      el.animate(
        [
          { opacity: 0, offset: 0 },
          { opacity: 0, offset: 0.48 },
          { opacity: 1 },
        ],
        { duration: 780 },
      );
  }
  app
    .querySelectorAll("[data-door]")
    .forEach(
      (b) =>
        (b.onclick = () =>
          b.dataset.door === "wardrobe"
            ? wardrobe()
            : gameIntro(b.dataset.door)),
    );
  bind("#wish", finale);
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
function wardrobe(initialLook = person.look, field = "top") {
  const draft = normalizeLook(initialLook);
  page(
    `<section class="wardrobe module">${person.dressed ? backButton() : ""}<p class="rubric">Dress up</p><div class="wardrobe-heading"><h1>The wardrobe</h1><button class="secondary" id="try-moves">Try moves</button></div><div class="closet-layout"><div class="dressing-floor"><div class="mirror"><canvas width="216" height="250" class="doll" role="img" aria-label="Your avatar in the selected outfit"></canvas></div></div><div class="closet-controls"><div class="tabs" role="group" aria-label="Avatar categories">${Object.entries(
      labels,
    )
      .map(
        ([id, label]) =>
          `<button data-field="${id}" aria-pressed="${id === field}">${label}</button>`,
      )
      .join(
        "",
      )}</div><div class="options" role="group" aria-label="Choices"></div><button class="primary" id="wear">Enter the village</button></div></div></section>`,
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
        ? Object.entries(outfits[index].pieces).every(
            ([slot, value]) => slot === "accessories" || draft[slot] === value,
          )
        : draft[field] === index;
    }
    const previousScroll = options.scrollTop;
    const cards = names.map(
      (n, i) =>
        `<button aria-pressed="${isWorn(i)}" data-choice="${i}">${choicePicture(field, i)}<span>${n}</span></button>`,
    );
    if (extras) {
      const sections = [
        ["Outer layers", ["outer"]],
        ["Hair", ["crown", "pin"]],
        ["Face & neck", ["eyes", "ears", "neck"]],
        ["Clothing", ["lapel", "hip"]],
        ["Arms & legs", ["leftWrist", "rightWrist", "forearms", "calves"]],
      ];
      options.innerHTML =
        `<div class="accessory-tools"><p>Tap to wear or remove. One piece per spot.</p><button data-choice="0">Clear all</button></div>` +
        sections
          .map(
            ([title, slots]) =>
              `<div class="accessory-section" role="group" aria-label="${title}"><h2>${title}</h2>${cards.filter((_, i) => slots.includes(clothes.accessory[i].slot)).join("")}</div>`,
          )
          .join("");
    } else options.innerHTML = cards.join("");
    options.scrollTop = previousScroll;
    options
      .querySelectorAll(".outfit-sample")
      .forEach((canvas) =>
        avatar(
          canvas,
          wearOutfit(draft, outfits[Number(canvas.dataset.outfit)]),
        ),
      );
    const foot = options.querySelector(".foot-sample");
    if (foot) paintFootSample(foot, draft.skin);
    options.querySelectorAll(".style-sample").forEach((canvas) =>
      paintHairSample(canvas, {
        ...draft,
        hair: Number(canvas.dataset.hair),
      }),
    );
    options.querySelectorAll("button").forEach(
      (b) =>
        (b.onclick = () => {
          const index = Number(b.dataset.choice);
          if (selectingOutfit)
            Object.assign(draft, wearOutfit(draft, outfits[index]));
          else if (extras)
            draft.accessories = toggleAccessory(
              draft.accessories,
              clothes.accessory[index].art,
            );
          else draft[field] = index;
          choices();
          draw();
          options
            .querySelector(`[data-choice="${index}"]`)
            .focus({ preventScroll: true });
        }),
    );
  }
  app.querySelectorAll("[data-field]").forEach(
    (b) =>
      (b.onclick = () => {
        field = b.dataset.field;
        options.scrollTop = 0;
        app
          .querySelectorAll("[data-field]")
          .forEach((tab) =>
            tab.setAttribute("aria-pressed", String(tab === b)),
          );
        choices();
        draw();
      }),
  );
  bind("#try-moves", () =>
    rehearsal(
      draft,
      clothes.top[draft.top].sleeve ? "dojang" : "ballet",
      () => wardrobe(draft, field),
      "Wardrobe",
    ),
  );
  art(".doll", draw);
  choices();
  bind("#wear", () => {
    person.look = draft;
    person.dressed = true;
    save();
    map();
  });
  bind("#back", map);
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
    kicker: "Rhythm game",
    instruction:
      "Tap as a star reaches the line. For a long ribbon, hold until its tail passes.",
    start: "Start dancing",
  },
  dojang: {
    title: "Dojang",
    kicker: "Swipe game",
    instruction:
      "Swipe across each moving pad in the direction of its arrow. Catch a row in one stroke for a combo.",
    start: "Start training",
  },
};
function gameIntro(id) {
  const g = studio[id],
    stats = person.rounds[id];
  page(
    `<section class="module game-module room-${id}">${backButton()}<p class="rubric">${g.kicker}</p><h1>${g.title}</h1><div class="intro-stage ${id}"><canvas width="216" height="250" class="doll" aria-label="Your avatar ready to play" role="img"></canvas></div><div class="game-brief"><p>${g.instruction}</p><div class="brief-actions"><button class="primary" id="start">${g.start}</button>${id === "ballet" ? '<button class="secondary" id="mute"></button>' : ""}</div><small>30 seconds${stats ? " · Personal best " + stats.best : ""}</small></div></section>`,
    "game-intro",
  );
  art(".doll", (c) =>
    avatar(c, person.look, id === "ballet" ? "dance" : "kick"),
  );
  bind("#back", map);
  const mute = app.querySelector("#mute");
  if (mute) {
    const label = () =>
      (mute.textContent = saved.muted ? "Sound off" : "Sound on");
    label();
    mute.onclick = () => {
      saved.muted = !saved.muted;
      save();
      label();
    };
  }
  bind("#start", () => game(id));
}
function game(id) {
  const g = studio[id];
  page(
    `<section class="module play-module room-${id}"><div class="game-top"><h1>${g.title}</h1><button id="pause" class="secondary">Pause</button></div><div class="scorebar"><span><b id="points">0</b> points</span><span id="clock">30s</span></div><div id="arena" class="arena ${id}" aria-label="${g.title} play area"><canvas width="216" height="250" class="doll" role="img" aria-label="Your avatar"></canvas><div id="targets"></div><output id="feedback"></output></div>${id === "ballet" ? '<div class="lane" aria-hidden="true"><div class="strike-line"></div><div id="cues"></div></div><button class="dance-key" id="dance-key">Tap / hold</button>' : '<p class="play-hint">Follow the arrows with your finger.</p>'}<div class="pause-panel" hidden><h2>Paused</h2><button id="resume" class="primary">Resume</button><button id="leave" class="text-button">Leave round</button></div></section>`,
    "round",
  );
  stopRound = playRound(
    app,
    id,
    person.look,
    saved.muted,
    (score) => {
      const wasComplete = finishedVillage(person);
      finishRound(person, id, score);
      save();
      result(id, score, !wasComplete && finishedVillage(person));
    },
    map,
  );
}
function result(id, score, unlocked) {
  page(
    `<section class="module result room-${id}"><p class="rubric">${studio[id].title}</p><h1>${id === "ballet" ? "Take a bow." : "Nice round."}</h1><div class="result-doll"><canvas width="216" height="250" class="doll" role="img" aria-label="Your avatar celebrating"></canvas></div><div class="result-stats"><div><strong>${score}</strong><span>Round score</span></div><div><strong>${person.rounds[id].best}</strong><span>Personal best</span></div></div><button class="primary" id="next">${unlocked ? "Open your holiday wish" : "Back to village"}</button><button class="text-button" id="again">Play again</button></section>`,
    "result",
  );
  art(".doll", (c) => avatar(c, person.look, id === "ballet" ? "bow" : "kick"));
  bind("#next", unlocked ? finale : map);
  bind("#again", () => gameIntro(id));
}
function finale() {
  page(
    `<article class="greeting letter-paper finale"><div class="mini-landscape">${town(person.rounds)}</div><p class="rubric">A holiday wish</p><h1>For ${name()},</h1><p>May the new year bring you a song you can dance to, a challenge worth a second try, and plenty of room to be yourself.</p><p class="signature">With love from Winter Village</p><button id="home" class="primary">Back to village</button></article>`,
    "finale",
  );
  bind("#home", map);
}
menu.onclick = () => {
  if (
    app.dataset.scene === "round" &&
    !app.querySelector(".pause-panel:not([hidden])")
  )
    app.querySelector("#pause").click();
  const list = drawer.querySelector(".profile-list");
  list.innerHTML = "";
  for (const p of saved.people) {
    const b = document.createElement("button");
    b.textContent = p.name + (p.id === person.id ? " ✓" : "");
    b.onclick = () => {
      drawer.close();
      person = p;
      saved.active = p.id;
      save();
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
if (preview === "ballet" || preview === "dojang") {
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
