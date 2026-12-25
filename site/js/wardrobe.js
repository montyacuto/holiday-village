// Recipient profiles store positions in these lists. Append new pieces after the old ones.
export const clothes = {
  top: [
    { name: "Ballet wrap", art: "wrap", height: 59, color: "#b77d77" },
    { name: "Striped knit", art: "knit", height: 51, color: "#3f5145" },
    { name: "Dojo jacket", art: "jacket", height: 59, color: "#eadcc7" },
    { name: "Star tee", art: "tee", height: 53, color: "#39363c" },
    {
      name: "Frost bodice",
      art: "frost-bodice",
      height: 50.5,
      color: "#487781",
      tucked: true,
    },
    {
      name: "Amethyst bodice",
      art: "amethyst-bodice",
      height: 51,
      color: "#745287",
      tucked: true,
    },
    { name: "Moth tee", art: "moth-tee", height: 53, color: "#38313b" },
    { replacedBy: 2 }, // Old Dobok top. Keep later saved shirt numbers stable.
    {
      name: "Fern velvet bodice",
      art: "fern-bodice",
      height: 51,
      width: 40,
      color: "#354d39",
      tucked: true,
    },
    {
      name: "Parade vest",
      art: "parade-vest",
      height: 55,
      width: 39,
      color: "#39374b",
    },
    {
      name: "Berry waistcoat",
      art: "berry-vest",
      height: 54,
      width: 40,
      color: "#78394e",
    },
    {
      name: "Striped rugby shirt",
      art: "rugby-shirt",
      height: 54,
      color: "#8c433e",
    },
    {
      name: "Gothic window bodice",
      art: "gothic-bodice",
      width: 40,
      height: 52,
      color: "#35334b",
      tucked: true,
    },
    {
      name: "Sugarplum velvet top",
      art: "sugarplum-top",
      width: 40,
      height: 51,
      color: "#ca858c",
      tucked: true,
    },
    {
      name: "Electric guitar tee",
      art: "guitar-tee",
      height: 53,
      color: "#42333b",
    },
    {
      name: "Moonlace bodice",
      art: "lunar-bodice",
      width: 40,
      height: 52,
      color: "#292342",
      tucked: true,
    },
    {
      name: "Lace-up tartan vest",
      art: "tartan-vest",
      width: 40,
      height: 52,
      color: "#962837",
      tucked: true,
    },
  ],
  bottom: [
    {
      name: "Tulle skirt",
      art: "tulle",
      width: 64,
      height: 42,
      color: "#af7780",
    },
    {
      name: "Plaid skirt",
      art: "plaid",
      width: 58,
      height: 42,
      color: "#503938",
    },
    {
      name: "Wide trousers",
      art: "trousers",
      trousers: {
        waist: 68,
        width: 50,
        cuff: 10.5,
      },
      color: "#747562",
    },
    {
      name: "Frost skirt",
      art: "frost-skirt",
      width: 65,
      height: 38,
      color: "#447984",
    },
    {
      name: "Court skirt",
      art: "court-skirt",
      width: 76,
      height: 60,
      color: "#70567e",
    },
    {
      name: "Tartan pleats",
      art: "tartan-pleats",
      width: 60,
      height: 40,
      color: "#47303e",
    },
    {
      name: "Dojo trousers",
      art: "dojo-pants",
      trousers: {
        waist: 62,
        width: 38,
        cuff: 8.5,
      },
      color: "#ded8c9",
    },
    {
      name: "Fern chiffon skirt",
      art: "fern-skirt",
      width: 65,
      height: 48,
      color: "#425744",
    },
    {
      name: "Parade pleats",
      art: "parade-skirt",
      width: 57,
      height: 42,
      color: "#343449",
    },
    {
      name: "Berry cord skirt",
      art: "berry-skirt",
      width: 58,
      height: 49,
      color: "#743d50",
    },
    {
      name: "Cargo shorts",
      art: "cargo-shorts",
      width: 46,
      height: 53,
      shorts: true,
      color: "#4b4547",
    },
    {
      name: "Gothic window skirt",
      art: "window-skirt",
      width: 70,
      height: 55,
      color: "#38364e",
    },
    {
      name: "Bubble-hem skirt",
      art: "bubble-skirt",
      width: 66,
      height: 42,
      color: "#e2cabe",
    },
    {
      name: "Pink checker skirt",
      art: "pink-checks",
      width: 62,
      height: 43,
      color: "#80234b",
    },
    {
      name: "Moonlace skirt",
      art: "lunar-skirt",
      width: 68,
      height: 48,
      color: "#423048",
    },
    {
      name: "Zip-front pleats",
      art: "zip-pleats",
      width: 62,
      height: 44,
      color: "#393137",
    },
  ],
  feet: [
    {
      name: "Ribbon flats",
      art: "flats",
      fit: [21, 19, 0.31, 0.65],
      open: true,
    },
    { name: "Lace-up boots", art: "boots", fit: [23, 23, 0.3, 0.56] },
    { name: "Court shoes", art: "sneakers", fit: [23, 13, 0.31, 0.36] },
    { name: "Figure skates", art: "figure-skate", fit: [23, 23, 0.31, 0.48] },
    {
      name: "Platform Mary Janes",
      art: "mary-jane",
      fit: [22, 13, 0.28, 0.33],
      open: true,
    },
    { name: "Bare feet", art: null },
    {
      name: "Checkerboard creepers",
      art: "checker-creepers",
      fit: [23.5, 13.5, 0.28, 0.54],
    },
    {
      name: "Ribbon-laced ballet sneakers",
      art: "ribbon-sneakers",
      fit: [23.5, 14.3, 0.28, 0.56],
      open: true,
    },
    { name: "Pearl snow boots", art: "pearl-boots", fit: [23, 21, 0.29, 0.56] },
    {
      name: "Plum satin heels",
      art: "plum-shoes",
      fit: [22, 13, 0.28, 0.34],
      open: true,
    },
  ],
  accessory: [
    { name: "None", art: null },
    {
      name: "Star clips",
      art: "clips",
      slot: "pin",
    },
    { name: "Scarf", art: "scarf", slot: "neck" },
    {
      name: "Silver chain",
      art: "chain",
      slot: "hip",
    },
    {
      name: "Amethyst tiara",
      art: "tiara",
      slot: "crown",
    },
    { name: "Moon bow", art: "moon-bow", slot: "pin" },
    {
      name: "Fern headband",
      art: "fern-band",
      slot: "crown",
    },
    {
      name: "Snowflake barrette",
      art: "snow-pin",
      slot: "pin",
    },
    {
      name: "Satin rose",
      art: "satin-rose",
      slot: "pin",
    },
    {
      name: "Round glasses",
      art: "wire-glasses",
      slot: "eyes",
    },
    {
      name: "Starlight pendant",
      art: "star-pendant",
      slot: "neck",
    },
    {
      name: "Amethyst brooch",
      art: "gem-brooch",
      slot: "lapel",
    },
    {
      name: "Studded cuff",
      art: "stud-cuff",
      slot: "rightWrist",
    },
    {
      name: "Friendship beads",
      art: "friendship-beads",
      slot: "leftWrist",
    },
    {
      name: "Velvet heart purse",
      art: "heart-purse",
      slot: "hip",
    },
    {
      name: "Patchwork denim vest",
      art: "patch-vest",
      slot: "outer",
      fit: [80, 88, 43, 51],
    },
    {
      name: "Batwing cardigan",
      art: "bat-cardigan",
      thumbnail: "bat-cardigan-full",
      sleeve: "bat-sleeve",
      slot: "outer",
      fit: [80, 84, 43, 43],
    },
    {
      name: "Ribbon bolero",
      art: "ribbon-bolero",
      thumbnail: "bolero-full",
      sleeve: "bolero-sleeve",
      slot: "outer",
      fit: [80, 81.5, 42, 36],
    },
    { name: "Zipper arm warmers", art: "zipper-warmers", slot: "forearms" },
    { name: "Striped leg warmers", art: "striped-warmers", slot: "calves" },
    { name: "Spiderweb collar", art: "web-collar", slot: "neck" },
    {
      name: "Misfit earrings",
      art: "misfit-earrings",
      sprite: "lock-earring",
      mate: "key-earring",
      slot: "ears",
    },
    { name: "DIY gig pouch", art: "gig-pouch", slot: "hip" },
    { name: "Pearl bun pins", art: "pearl-pins", slot: "pin" },
    { name: "Blush earmuffs", art: "blush-earmuffs", slot: "crown" },
    { name: "Checkerboard headband", art: "check-band", slot: "crown" },
    { name: "Pop star bow", art: "pop-bow", slot: "pin" },
    { name: "Lightning earrings", art: "bolt-earring", slot: "ears" },
    { name: "Safety pin stars", art: "star-pins", slot: "pin" },
    { name: "Pink stud cuff", art: "pop-cuff", slot: "leftWrist" },
    { name: "Tartan belt bag", art: "plaid-pouch", slot: "hip" },
    { name: "Winged heart pin", art: "wing-pin", slot: "lapel" },
    { name: "Heart lock necklace", art: "heart-lock", slot: "neck" },
    { name: "Cherry cat-eye glasses", art: "cherry-glasses", slot: "eyes" },
  ],
};

const ornaments = new Map(
  clothes.accessory.slice(1).map((piece) => [piece.art, piece]),
);

// Worn items use stable art IDs. Only pieces that occupy the same spot displace each other.
export function wearAccessories(current, additions) {
  const slots = new Map();
  for (const art of [...current, ...additions]) {
    const piece = ornaments.get(art);
    if (piece) slots.set(piece.slot, art);
  }
  return [...slots.values()];
}
export function accessoryPieces(ids) {
  return ids.map((id) => ornaments.get(id)).filter(Boolean);
}
export function toggleAccessory(current, art) {
  if (!art) return [];
  return current.includes(art)
    ? current.filter((id) => id !== art)
    : wearAccessories(current, [art]);
}
function outfit(name, top, bottom, feet, ...accessories) {
  const pieces = { accessories };
  for (const [slot, art] of Object.entries({ top, bottom, feet }))
    pieces[slot] = clothes[slot].findIndex((piece) => piece.art === art);
  return { name, pieces };
}
export function wearOutfit(look, { pieces }) {
  return {
    ...look,
    ...pieces,
    accessories: [...pieces.accessories],
  };
}
export const outfits = [
  outfit(
    "Skating dress",
    "frost-bodice",
    "frost-skirt",
    "figure-skate",
    "clips",
  ),
  outfit("Winter princess", "amethyst-bodice", "court-skirt", "flats", "tiara"),
  outfit("Dojo uniform", "jacket", "dojo-pants", null),
  outfit("Midnight punk", "moth-tee", "tartan-pleats", "mary-jane", "moon-bow"),
  outfit(
    "Winter fern",
    "fern-bodice",
    "fern-skirt",
    "flats",
    "fern-band",
    "star-pendant",
  ),
  outfit(
    "Midnight parade",
    "parade-vest",
    "parade-skirt",
    "boots",
    "stud-cuff",
    "satin-rose",
  ),
  outfit(
    "Berry corduroy",
    "berry-vest",
    "berry-skirt",
    "mary-jane",
    "wire-glasses",
    "heart-purse",
  ),
  outfit(
    "After-school punk",
    "rugby-shirt",
    "cargo-shorts",
    "checker-creepers",
    "gig-pouch",
  ),
  outfit(
    "Gothic window dress",
    "gothic-bodice",
    "window-skirt",
    "mary-jane",
    "misfit-earrings",
  ),
  outfit(
    "Sugarplum party",
    "sugarplum-top",
    "bubble-skirt",
    "ribbon-sneakers",
    "pearl-pins",
  ),
  outfit(
    "Pop punk",
    "guitar-tee",
    "pink-checks",
    "checker-creepers",
    "check-band",
    "pop-cuff",
    "bolt-earring",
  ),
  outfit(
    "Moonlace",
    "lunar-bodice",
    "lunar-skirt",
    "plum-shoes",
    "heart-lock",
    "moon-bow",
  ),
  outfit(
    "Backstage pass",
    "tartan-vest",
    "zip-pleats",
    "boots",
    "star-pins",
    "plaid-pouch",
    "cherry-glasses",
  ),
];
