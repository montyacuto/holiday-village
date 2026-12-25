// Recipient profiles store positions in these lists. Append new pieces after the old ones.
export const clothes = {
  top: [
    {
      name: "Ballet wrap",
      art: "wrap",
      height: 60,
      seam: 0.265,
      underarm: 0.42,
      cuff: [0.109, 0.4],
      color: "#ae7070",
    },
    {
      name: "Striped knit",
      art: "knit",
      height: 52,
      seam: 0.245,
      underarm: 0.51,
      cuff: [0.105, 0.47],
      color: "#314139",
    },
    {
      name: "Dojang jacket",
      art: "jacket",
      height: 57,
      seam: 0.29,
      underarm: 0.505,
      cuff: [0.115, 0.51],
      color: "#e7d8bc",
    },
    {
      name: "Star tee",
      art: "tee",
      height: 52,
      seam: 0.235,
      underarm: 0.64,
      cuff: [0.11, 0.59],
      color: "#403d40",
    },
    {
      name: "Frost bodice",
      art: "frost-bodice",
      height: 49,
      seam: 0.25,
      underarm: 0.41,
      sleeveEnd: 0.545,
      cuff: [0.11, 0.36],
      color: "#427b85",
    },
    {
      name: "Amethyst bodice",
      art: "amethyst-bodice",
      height: 51,
      seam: 0.25,
      underarm: 0.41,
      cuff: [0.12, 0.34],
      color: "#745287",
    },
    {
      name: "Moth tee",
      art: "moth-tee",
      height: 52,
      seam: 0.225,
      underarm: 0.61,
      cuff: [0.12, 0.54],
      color: "#39323c",
    },
    {
      name: "Dobok top",
      art: "dobok",
      height: 64,
      color: "#eae3d3",
      longSleeves: true,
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
        width: 51.8,
        hip: [36, 147],
        rise: [28, 155],
        knee: [14, 91, 95, 170],
        hem: [0, 90, 95, 185],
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
      name: "Dobok trousers",
      art: "dobok-trousers",
      trousers: {
        width: 44,
        hip: [20, 165],
        rise: [14, 170],
        knee: [9, 86, 98, 177],
        hem: [1, 84, 99, 184],
        cuff: 8.5,
      },
      color: "#ded8c9",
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
  ],
  accessory: [
    { name: "None", art: null },
    {
      name: "Star clips",
      art: "clips",
      onHair: true,
      fit: [69.5, 36.8, 9, 6.5],
    },
    { name: "Scarf", art: "scarf", fit: [81, 81, 24, 34] },
    { name: "Silver chain", art: "chain", fit: [84, 121, 24, 12] },
    {
      name: "Amethyst tiara",
      art: "tiara",
      onHair: true,
      fit: [80, 27.9, 27.5, 13.4],
    },
    {
      name: "Moon bow",
      art: "moon-bow",
      onHair: true,
      fit: [68.5, 34, 13, 10],
    },
  ],
};

// A complete outfit writes the same four slots as picking pieces individually.
function outfit(name, top, bottom, feet, accessory) {
  const pieces = {};
  for (const [slot, art] of Object.entries({ top, bottom, feet, accessory })) {
    pieces[slot] = clothes[slot].findIndex((piece) => piece.art === art);
  }
  return { name, pieces };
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
  outfit("Taekwondo uniform", "dobok", "dobok-trousers", null, null),
  outfit("Midnight punk", "moth-tee", "tartan-pleats", "mary-jane", "moon-bow"),
];
