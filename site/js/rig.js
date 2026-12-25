import { clothes } from "./wardrobe.js";

// Angles are local to their parent. Zero points down; positive opens the arm outward.
const rest = {
  shoulder: 18,
  elbow: -12,
  wrist: 0,
  thigh: 5.44,
  knee: 2.5,
  foot: 0,
  chest: 0,
  head: 0,
  skirt: 0,
  shoulderRise: 0,
};
export const clips = {
  ballet: {
    duration: 1.92,
    peak: 0.63,
    tracks: {
      shoulderRise: [
        [0, 0],
        [0.31, 0.3],
        [0.63, 3.7],
        [0.72, 3.7],
        [1, 0],
      ],
      shoulder: [
        [0, 18],
        [0.12, 29],
        [0.34, 85],
        [0.6, 158],
        [0.71, 159],
        [0.84, 119],
        [1, 18],
      ],
      elbow: [
        [0, -12],
        [0.13, -60],
        [0.31, -26],
        [0.46, 13],
        [0.63, 54],
        [0.73, 52],
        [0.86, 19],
        [1, -12],
      ],
      wrist: [
        [0, 0],
        [0.16, -22],
        [0.35, -9],
        [0.52, 8],
        [0.65, 24],
        [0.76, 17],
        [1, 0],
      ],
      chest: [
        [0, 0],
        [0.18, -1.7],
        [0.55, 1.4],
        [0.76, 1.1],
        [1, 0],
      ],
      head: [
        [0, 0],
        [0.15, -4],
        [0.53, 4],
        [0.72, 3],
        [1, 0],
      ],
      skirt: [
        [0, 0],
        [0.26, -2.4],
        [0.65, 2.6],
        [0.87, -1.2],
        [1, 0],
      ],
    },
  },
  dojang: {
    duration: 1.26,
    peak: 0.5,
    tracks: {
      shoulder: [
        [0, 18],
        [0.21, 38],
        [0.49, 50],
        [0.72, 40],
        [1, 18],
      ],
      elbow: [
        [0, -12],
        [0.24, 115],
        [0.49, 106],
        [0.75, 114],
        [1, -12],
      ],
      wrist: [
        [0, 0],
        [0.26, 14],
        [0.7, 14],
        [1, 0],
      ],
      thigh: [
        [0, 5.44],
        [0.1, 10],
        [0.31, 98],
        [0.49, 142],
        [0.57, 141],
        [0.72, 99],
        [1, 5.44],
      ],
      knee: [
        [0, 2.5],
        [0.13, -36],
        [0.33, -140],
        [0.5, -12],
        [0.56, -13],
        [0.73, -133],
        [1, 2.5],
      ],
      foot: [
        [0, 0],
        [0.29, 24],
        [0.5, -88],
        [0.57, -86],
        [0.77, 24],
        [1, 0],
      ],
      chest: [
        [0, 0],
        [0.14, -3],
        [0.5, -10],
        [0.68, -7],
        [1, 0],
      ],
      head: [
        [0, 0],
        [0.19, 2],
        [0.5, 6],
        [0.74, 3],
        [1, 0],
      ],
    },
  },
};
const radians = Math.PI / 180;
const clamp = (t) => Math.max(0, Math.min(1, t));
function tangent(a, b, c) {
  if (!a || !c) return 0;
  const incoming = (b[1] - a[1]) / (b[0] - a[0]),
    outgoing = (c[1] - b[1]) / (c[0] - b[0]);
  return incoming * outgoing <= 0
    ? 0
    : (2 * incoming * outgoing) / (incoming + outgoing);
}
// Shared tangents carry velocity across intermediate keys and ease into holds.
function sampleTrack(keys, t) {
  const i = keys.findIndex(([time]) => time > t);
  if (i < 0) return keys.at(-1)[1];
  const a = keys[i - 1],
    b = keys[i],
    dt = b[0] - a[0],
    u = (t - a[0]) / dt,
    v = 1 - u;
  return (
    a[1] * v * v * (1 + 2 * u) +
    b[1] * u * u * (3 - 2 * u) +
    dt *
      u *
      v *
      (v * tangent(keys[i - 2], a, b) - u * tangent(a, b, keys[i + 1]))
  );
}
export function sampleMotion(name, progress) {
  const controls = { ...rest };
  for (const [channel, keys] of Object.entries(clips[name].tracks))
    controls[channel] = sampleTrack(keys, clamp(progress));
  return controls;
}
export function staticMotion(pose) {
  if (pose === "bow")
    return {
      ...rest,
      shoulder: 10,
      elbow: -66,
      wrist: -12,
      chest: 5,
      head: 12,
    };
  if (pose === "dance") return sampleMotion("ballet", clips.ballet.peak);
  if (pose === "kick") return sampleMotion("dojang", clips.dojang.peak);
  return rest;
}
function joint([x, y], length, degrees, side = 1) {
  const a = degrees * radians;
  return [x + side * length * Math.sin(a), y + length * Math.cos(a)];
}
export function skeleton(m) {
  const arms = [-1, 1].map((side) => {
    const shoulder = [80 + 15 * side, 73 - m.shoulderRise];
    const elbow = joint(shoulder, 27.5, m.shoulder, side);
    const forearm = m.shoulder + m.elbow;
    return {
      bones: [shoulder, elbow, joint(elbow, 25.5, forearm, side)],
      handAngle: -side * (forearm + m.wrist) * radians,
    };
  });
  const hip = [88, 129],
    knee = joint(hip, Math.hypot(4, 45), m.thigh);
  const ankle = joint(knee, Math.hypot(6, 43), m.thigh + m.knee);
  return {
    arms,
    legs: [
      [
        [72, 132],
        [69, 175],
        [64, 217],
      ],
      [hip, knee, ankle],
    ],
    foot: m.foot * radians,
    chest: m.chest * radians,
    head: m.head * radians,
    skirt: m.skirt * radians,
  };
}
export function pilotOutfit(look) {
  const top = clothes.top[look.top].art,
    bottom = clothes.bottom[look.bottom].art;
  if (top === "frost-bodice" && bottom === "frost-skirt") return "ballet";
  if (top === "dobok" && bottom === "dobok-trousers") return "dojang";
  return null;
}
// A second hit starts from the currently displayed joint angles. Pad combos
// from the same swipe share one motion. Game time also freezes during pause.
export function motionPlayer(name) {
  const { peak } = clips[name],
    duration = name === "ballet" ? 0.87 : 0.93;
  let start = -Infinity,
    hold = 0,
    from = rest;
  function value(now) {
    const t = Math.max(0, now - start),
      p = peak * duration;
    const elapsed = t < p ? t : t < p + hold ? p : t - hold;
    const next = sampleMotion(name, elapsed / duration);
    const u = clamp(t / 0.14),
      blend = u * u * (3 - 2 * u);
    if (blend < 1)
      for (const key of Object.keys(next))
        next[key] = from[key] + (next[key] - from[key]) * blend;
    return next;
  }
  return {
    value,
    active: (now) => now < start + duration + hold,
    trigger(now, holdSeconds = 0) {
      if (now - start < 0.09) return;
      from = value(now);
      start = now;
      hold = Math.max(0, holdSeconds - duration * peak);
    },
  };
}
