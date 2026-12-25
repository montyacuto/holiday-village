import { clothes, wearAccessories } from "./wardrobe.js?v=collection";
export const KEY = "winterpost:holiday-village:v1";
export const buildings = [
  {
    id: "wardrobe",
    name: "Wardrobe",
    action: "Change your look",
    facade: "shop",
    counts: false,
  },
  {
    id: "ballet",
    name: "Ballet Studio",
    action: "Dance to the beat",
    facade: "studio",
    counts: true,
  },
  {
    id: "dojang",
    name: "Dojang",
    action: "Swipe the targets",
    facade: "hall",
    counts: true,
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
  ],
  hair: ["Loose waves", "High bun", "Cropped", "Coils"],
  ...Object.fromEntries(
    Object.entries(clothes).map(([slot, pieces]) => [
      slot,
      pieces.map((piece) => piece.name),
    ]),
  ),
};
export const defaultLook = {
  skin: 0,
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
export function finishRound(person, id, score) {
  const previous = person.rounds[id] || { plays: 0, best: 0 };
  person.rounds[id] = {
    plays: previous.plays + 1,
    best: Math.max(score, previous.best),
  };
}
export function finishedVillage(person, list = buildings) {
  return list
    .filter((item) => item.counts)
    .every((item) => person.rounds[item.id]?.plays > 0);
}
export function balletHit(cue, now) {
  const error = Math.abs(now - cue.at);
  return error <= 0.13 ? 100 : error <= 0.29 ? 60 : 0;
}
export function heldLongEnough(cue, released) {
  return released >= cue.at + cue.hold - 0.18;
}
export const directions = {
  right: [1, 0],
  left: [-1, 0],
  up: [0, -1],
  down: [0, 1],
};
export function crossPad(start, end, center, radius, direction) {
  const dx = end.x - start.x,
    dy = end.y - start.y,
    squared = dx * dx + dy * dy;
  if (squared < 13 * 13) return false;
  const [wantX, wantY] = directions[direction];
  if ((dx * wantX + dy * wantY) / Math.sqrt(squared) < 0.65) return false;
  const along = Math.max(
    0,
    Math.min(
      1,
      ((center.x - start.x) * dx + (center.y - start.y) * dy) / squared,
    ),
  );
  return (
    Math.hypot(
      start.x + along * dx - center.x,
      start.y + along * dy - center.y,
    ) <= radius
  );
}
