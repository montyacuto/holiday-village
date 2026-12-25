import { clothes, wearAccessories } from "./wardrobe.js?v=encore";
export const KEY = "winterpost:holiday-village:v1";
export const buildings = [
  {
    id: "wardrobe",
    name: "Wardrobe",
    action: "Change your look",
    facade: "atelier",
    counts: false,
  },
  {
    id: "ballet",
    name: "Ballet Studio",
    action: "Dance to the beat",
    facade: "conservatory",
    counts: true,
  },
  {
    // Keep the original key for saved scores, art and rehearsal links.
    id: "dojang",
    name: "Dojo",
    action: "Slice the treats",
    facade: "hall",
    counts: true,
  },
  {
    id: "post-office",
    name: "Post Office",
    action: "Read your holiday note",
    facade: "post-office",
    counts: false,
  },
];
export const closet = {
  skin: ["Honey", "Porcelain", "Golden", "Umber", "Espresso"],
  eye: ["Brown", "Hazel", "Green", "Blue", "Grey"],
  hairColor: [
    "Espresso",
    "Chestnut",
    "Auburn",
    "Strawberry blonde",
    "Golden blonde",
    "Teal",
    "Blue",
    "Lilac",
    "Light mousy brown",
    "Black",
    "Ash blonde",
    "Copper",
    "Silver",
    "Pink",
    "Cherry red",
    "Violet",
    "Mint",
  ],
  hair: [
    "Loose waves",
    "High bun",
    "Cropped",
    "Coils",
    "Long with bangs",
    "Side-part bob",
    "Low ponytail",
    "Braided crown",
    "Twin braids",
    "Princess curls",
    "Space buns",
    "Side shave",
    "High pigtails",
  ],
  ...Object.fromEntries(
    Object.entries(clothes).map(([slot, pieces]) => [
      slot,
      pieces.map((piece) => piece.name),
    ]),
  ),
};
export const defaultLook = {
  skin: closet.skin.indexOf("Porcelain"),
  eye: 0,
  hairColor: 0,
  hair: 0,
  top: 0,
  bottom: 0,
  feet: 0,
  accessories: [],
};
export function normalizeLook(look = {}) {
  const defaults = { ...defaultLook, hairColor: look?.hair === 2 ? 1 : 0 };
  const normalized = Object.fromEntries(
    Object.entries(closet)
      .filter(([key]) => key !== "accessory")
      .map(([key, choices]) => {
        const value = look?.[key];
        return [
          key,
          Number.isInteger(value) && value >= 0 && value < choices.length
            ? value
            : defaults[key],
        ];
      }),
  );
  normalized.top = clothes.top[normalized.top].replacedBy ?? normalized.top;
  const legacy = clothes.accessory[look?.accessory]?.art;
  normalized.accessories = wearAccessories(
    [],
    Array.isArray(look?.accessories) ? look.accessories : [legacy],
  );
  return normalized;
}
export function newRecipient(name, id) {
  return { id, name, look: normalizeLook(), dressed: false, rounds: {} };
}
export function cleanName(value) {
  return value.trim().slice(0, 40);
}
export function finishRound(person, id, score, song) {
  const previous = person.rounds[id] || { plays: 0, best: 0 };
  person.rounds[id] = {
    ...previous,
    plays: previous.plays + 1,
    best: Math.max(score, previous.best),
  };
  if (song) {
    const scores = (person.rounds[id].songs ??= {});
    scores[song] = Math.max(scores[song] ?? 0, score);
  }
}
export function finishedVillage(person, list = buildings) {
  return list.some((item) => item.counts && person.rounds[item.id]?.plays > 0);
}
export const hitWindow = 0.21;
export function balletHit(cue, now) {
  const error = Math.abs(now - cue.at);
  return error <= 0.13 ? 100 : error <= hitWindow ? 60 : 0;
}
export function heldLongEnough(cue, released) {
  return released >= cue.at + cue.hold - 0.095;
}

// Return the swipe's closest approach to a target, including fast crossings
// where both sampled points fall outside the artwork.
export function slicePath(start, end, center) {
  const dx = end.x - start.x,
    dy = end.y - start.y;
  const distance = Math.hypot(dx, dy);
  if (!distance) return null;
  const x = dx / distance,
    y = dy / distance;
  const along = Math.min(
    distance,
    Math.max(0, (center.x - start.x) * x + (center.y - start.y) * y),
  );
  return {
    x: start.x + along * x,
    y: start.y + along * y,
    angle: Math.atan2(dy, dx),
    along,
  };
}
export function followsLine(angle, line) {
  return (
    line != null && Math.abs(Math.cos(angle - line)) >= Math.cos(Math.PI / 7)
  );
}
