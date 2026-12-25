// Angles are local to their parent. Zero points down; positive opens the arm outward.
const rest = {
  shoulder: 18,
  elbow: -12,
  wrist: 0,
  thigh: 5.44,
  knee: 2.5,
  foot: 0,
  leftThigh: 5.44,
  leftKnee: 2.5,
  leftFoot: 0,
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
      skirt: [
        [0, 0],
        [0.31, -4],
        [0.5, -9],
        [0.71, -5],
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
  if (a[1] === b[1]) return a[1];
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
// Match the original, slightly staggered stance of the two drawn legs.
// All angles are measured outwards, so the same steps can lead on either side.
const legs = [
  {
    hip: [72, 132],
    upper: Math.hypot(3, 43),
    lower: Math.hypot(5, 42),
    thigh: Math.atan2(3, 43) / radians,
    shin: Math.atan2(5, 42) / radians,
  },
  {
    hip: [88, 129],
    upper: Math.hypot(4, 45),
    lower: Math.hypot(6, 43),
    thigh: rest.thigh,
    shin: rest.thigh + rest.knee,
  },
];
function legBones(i, thigh, knee, pressure, shift, dip) {
  const { hip, upper, lower, thigh: neutral, shin } = legs[i],
    side = i ? 1 : -1;
  let upperAngle = neutral + (thigh - rest.thigh);
  let lowerAngle = shin + (thigh - rest.thigh) + (knee - rest.knee);
  // Solve the supporting knee outwards as the hips move over the foot.
  // Fade that correction out as soon as the foot leaves the floor.
  if (pressure > 0 && (dip > 0 || shift * side > 0)) {
    const [x, y] = joint(joint([0, 0], upper, neutral), lower, shin);
    const dx = x - Math.max(0, shift * side),
      dy = y - dip;
    const length = Math.hypot(dx, dy);
    const axis = Math.atan2(dx, dy) / radians;
    const bend = (a, b) =>
      Math.acos(
        Math.min(1, (a * a + length * length - b * b) / (2 * a * length)),
      ) / radians;
    const weight = pressure * clamp((y - dy + x - dx) * 4);
    upperAngle += weight * (axis + bend(upper, lower) - neutral);
    lowerAngle += weight * (axis - bend(lower, upper) - shin);
  }
  const mid = joint(hip, upper, upperAngle, side);
  return [hip, mid, joint(mid, lower, lowerAngle, side)];
}

export function skeleton(m) {
  const arms = [-1, 1].map((side) => {
    const shoulder = [80 + 15 * side, 73 - m.shoulderRise];
    const left = side < 0;
    const angle = left ? (m.leftShoulder ?? m.shoulder) : m.shoulder;
    const elbow = joint(shoulder, 27.5, angle, side);
    const forearm = angle + (left ? (m.leftElbow ?? m.elbow) : m.elbow);
    const wrist = left ? (m.leftWrist ?? m.wrist) : m.wrist;
    return {
      bones: [shoulder, elbow, joint(elbow, 25.5, forearm, side)],
      handAngle: -side * (forearm + wrist) * radians,
      grip: (m.grip ?? 0) * (1 - ((left ? m.leftOpen : m.open) ?? 0)),
    };
  });
  const lift = m.height ?? 0;
  const dip = (m.bend ?? 0) + Math.max(0, -lift);
  const activity = (thigh, knee) =>
    clamp(Math.hypot(thigh - rest.thigh, knee - rest.knee) / 32);
  const left = activity(m.leftThigh, m.leftKnee),
    right = activity(m.thigh, m.knee);
  const shift = m.shift ?? 0;
  return {
    arms,
    offset: [shift, dip - Math.max(0, lift)],
    legs: [
      legBones(0, m.leftThigh, m.leftKnee, 1 - left, shift, dip),
      legBones(1, m.thigh, m.knee, 1 - right, shift, dip),
    ],
    feet: [-m.leftFoot * radians, m.foot * radians],
    chest: m.chest * radians,
    head: m.head * radians,
    skirt: m.skirt * radians,
  };
}

// Gameplay poses share the rehearsal skeleton. Each arm is a shoulder,
// elbow and wrist angle. The free leg is thigh, knee and pointed foot.
function pose(left, right, leg, chest, head, skirt, shoulderRise = 0) {
  const [leftShoulder, leftElbow, leftWrist] = left;
  const [shoulder, elbow, wrist] = right;
  const [thigh, knee, foot] = leg;
  return {
    leftShoulder,
    leftElbow,
    leftWrist,
    shoulder,
    elbow,
    wrist,
    thigh,
    knee,
    foot,
    chest,
    head,
    skirt,
    shoulderRise,
  };
}
const standing = {
  ...rest,
  leftShoulder: rest.shoulder,
  leftElbow: rest.elbow,
  leftWrist: rest.wrist,
  bend: 0,
  shift: 0,
  open: 0,
  leftOpen: 0,
};
const planted = [rest.thigh, rest.knee, rest.foot];
// Swap the working limbs, not the artwork. This keeps hair, badges,
// bags and individual bracelets on their original side.
function lead(p, left) {
  const shift = p.thigh === rest.thigh || p.leftThigh != null ? 0 : 5;
  if (!left) return { ...p, shift: -shift };
  return {
    ...p,
    shift,
    leftShoulder: p.shoulder,
    leftElbow: p.elbow,
    leftWrist: p.wrist,
    shoulder: p.leftShoulder,
    elbow: p.leftElbow,
    wrist: p.leftWrist,
    leftThigh: p.thigh,
    leftKnee: p.knee,
    leftFoot: p.foot,
    thigh: p.leftThigh ?? rest.thigh,
    knee: p.leftKnee ?? rest.knee,
    foot: p.leftFoot ?? rest.foot,
    chest: -p.chest,
    head: -p.head,
    skirt: -p.skirt,
    leftOpen: p.open,
    open: p.leftOpen,
  };
}
const low = [34, -39, -19],
  side = [84, 16, -12],
  crown = [157, 54, 20];
const tendu = [30, -5, 47],
  passe = [44, -112, 55];
const open = pose(side, side, tendu, -2, 6, -3, 0.5);
const gather = pose(low, low, planted, 1, -2, 1);
const dances = [
  open,
  pose(side, crown, passe, 4, -8, 4, 2),
  pose([62, -24, -15], crown, tendu, 4, -9, 4, 2),
  pose([114, 17, 12], low, [37, -48, 48], -4, -5, -3, 1),
];
const balance = pose(crown, crown, passe, 0, -3, -2, 3.6);
const extension = pose(
  [136, 18, 6],
  [82, -19, -16],
  [58, -5, 35],
  -7,
  11,
  -8,
  1.8,
);
const leap = {
  ...pose([118, 9, 4], [94, 12, -6], [67, -4, 19], -3, 7, -6, 1.2),
  leftThigh: 52,
  leftKnee: -13,
  leftFoot: 32,
};

function danceFrames(index, hold, special, jump) {
  const left = index % 2 === 1;
  if (jump)
    return [
      [0.105, gather],
      [
        0.205,
        lead(pose([80, 4, -14], [67, 7, -12], [43, -51, 43], -1, 4, -2), left),
      ],
      [0.31, lead(leap, left)],
      [0.49, lead(open, left)],
      [0.64, lead({ ...gather, shoulder: 65, leftShoulder: 65 }, left)],
      [1.1, standing],
    ];
  const peak = hold ? Math.min(0.48, hold * 0.82) : 0.41;
  const target = hold
    ? special
      ? extension
      : balance
    : dances[index % dances.length];
  const end = Math.max(peak, hold);
  const frames = [];
  if (special)
    frames.push([
      peak * 0.46,
      lead(pose([114, 14, -18], side, passe, -3, 3, -3, 1), left),
    ]);
  frames.push([peak, lead(target, left)]);
  if (end > peak) frames.push([end, lead(target, left)]);
  frames.push(
    [end + 0.42, lead(target === open ? gather : open, left)],
    [end + 0.95, standing],
  );
  return frames;
}

const guard = [38, 116, 14],
  block = [65, 77, 5];
const chamber = pose(guard, guard, [91, -127, 28], -4, 3, -4);
const highKick = pose(guard, [28, 125, 11], [142, -11, -87], -10, 6, -9);
const snapKick = pose(block, guard, [114, -8, -73], -7, 4, -7);
const axeKick = pose([67, 29, 5], guard, [152, -7, -96], -9, 5, -10);
const recover = pose(guard, [47, 98, 8], [81, -116, 29], -4, 3, -4);
const windup = {
  ...pose(guard, [58, 126, 6], planted, -6, 9, -3),
  bend: 2,
  open: 0.55,
};
const chop = {
  ...pose([29, 130, 8], [81, 4, -3], planted, 7, -5, 3),
  bend: 5,
  open: 1,
};
const followThrough = {
  ...pose(guard, [56, 6, -7], planted, 5, -3, 2),
  bend: 4,
  open: 1,
};
const ready = { ...pose(guard, guard, planted, 0, 0, 0), bend: 1.6 };
const flyingKick = {
  ...pose(block, guard, [124, -6, -80], -9, 6, -7),
  leftThigh: 49,
  leftKnee: -92,
  leftFoot: 22,
};
const strikes = [
  snapKick,
  highKick,
  chop,
  axeKick,
  highKick,
  chop,
  snapKick,
  chop,
];
function dojoFrames(index, double) {
  const strike = strikes[index % strikes.length];
  const left = index % 2 === 1;
  const hand = strike === chop;
  const frames = [
    [0.091, lead(hand ? windup : chamber, left)],
    [0.184, lead(strike, left)],
  ];
  if (double) {
    // Pull the first foot under the hip before pushing off to the other side.
    if (!hand) frames.push([0.23, lead(recover, left)]);
    frames.push(
      [0.27, { ...ready, bend: 0 }],
      [0.326, lead(chamber, !left)],
      [0.396, lead(flyingKick, !left)],
      [0.431, lead(flyingKick, !left)],
      [0.527, lead(recover, !left)],
      [0.598, ready],
      [0.806, standing],
    );
  } else if (hand) {
    frames.push(
      [0.244, lead(followThrough, left)],
      [0.38, ready],
      [0.57, standing],
    );
  } else {
    const axe = strike === axeKick;
    frames.push(
      [axe ? 0.285 : 0.232, lead(axe ? snapKick : strike, left)],
      [axe ? 0.39 : 0.344, lead(recover, left)],
      [axe ? 0.646 : 0.582, standing],
    );
  }
  return frames;
}

// The flight clock is independent of limb transitions. A new note can
// change the arms and legs in midair without cancelling the landing.
const jumps = {
  ballet: { launch: 0.135, flight: 0.35, height: 18, spring: 0.135 },
  dojang: { launch: 0.27, flight: 0.27, height: 20, spring: 0.086 },
};
function elevation(t, { flight, height, spring }) {
  if (t >= 0 && t <= flight) {
    const u = t / flight;
    return 4 * height * u * (1 - u);
  }
  // Compress the knees before takeoff and absorb the landing. Match
  // the vertical speed on either side of the instant of floor contact.
  const u = 1 - (t < 0 ? -t : t - flight) / spring;
  return u > 0 ? -((4 * height * spring) / flight) * u * u * (1 - u) : 0;
}

const legChannels = [
  "thigh",
  "knee",
  "foot",
  "leftThigh",
  "leftKnee",
  "leftFoot",
];
function tracksFor(from, frames) {
  return Object.entries(standing).map(([key, base]) => {
    const keys = [
      [0, from[key] ?? base],
      ...frames.map(([time, p]) => [time, p[key] ?? base]),
    ];
    // Transfer weight through two planted feet between opposite steps.
    // Keep the arms flowing through the change of support.
    if (key === "shift" && keys[1][0] > 0.2 && keys[0][1] * keys[1][1] < 0)
      keys.splice(1, 0, [keys[1][0] * 0.34, 0]);
    if (legChannels.includes(key) && keys[1][0] > 0.2) {
      if (keys[1][1] === base) keys[1][0] *= 0.34;
      else if (keys[0][1] === base)
        keys.splice(1, 0, [keys[1][0] * 0.34, base]);
    }
    return [key, keys];
  });
}
export function motionPlayer(name) {
  const ballet = name === "ballet";
  const arc = jumps[name];
  let start = -Infinity,
    duration = 0,
    tracks = [],
    serial = 0,
    index = 0,
    special = false,
    takeoff = -Infinity,
    sparkleAt = -Infinity;
  let from = standing,
    velocity = {};
  function value(now) {
    const t = Math.max(0, now - start);
    if (t >= duration) return rest;
    if (!t) return from;
    const next = {};
    for (const [key, keys] of tracks) {
      const v = sampleTrack(keys, t);
      // Match the incoming velocity at a redirection. The correction
      // disappears with zero slope before the first keyed pose.
      const span = Math.min(0.16, keys[1][0]);
      next[key] = v + (velocity[key] ?? 0) * t * (1 - clamp(t / span)) ** 2;
    }
    next.height = elevation(now - takeoff, arc);
    if (!ballet) {
      const close = clamp(t / 0.085);
      next.grip =
        ((from.grip ?? 0) * (1 - close) + close) * clamp((duration - t) / 0.16);
    }
    // Allow a flourish to finish across a fast run of notes.
    const age = now - sparkleAt;
    if (age >= 0 && age < 0.38) next.spark = age / 0.38;
    return next;
  }
  return {
    value,
    active: (now) => now < start + duration,
    breakCombo() {
      sparkleAt = -Infinity;
    },
    trigger(now, hold = 0, combo = 1, chain = 0) {
      const enhance = combo % 4 === 0 || chain > 0;
      const followup = !ballet && now - start < 0.184;
      if (followup && (!enhance || special)) return;
      if (!followup) {
        const current = value(now);
        const prev = value(now - 0.004);
        velocity = {};
        if (ballet && now < start + duration) {
          for (const key of Object.keys(standing)) {
            const speed = (current[key] - prev[key]) / 0.004;
            velocity[key] = Math.max(-320, Math.min(320, speed || 0));
          }
        }
        from = current;
        index = serial++;
        start = now;
      }
      special = enhance;
      // A leap is also possible when a player is still learning the beat.
      const wantsJump = ballet
        ? !hold && (special || (combo < 4 && index % 8 === 5))
        : special;
      const jump = wantsJump && start - takeoff > arc.flight + arc.spring;
      if (jump) takeoff = start + arc.launch;
      const frames = ballet
        ? danceFrames(index, hold, special, jump)
        : dojoFrames(index, jump);
      if (special) sparkleAt = start + (ballet ? hold || 0.26 : 0.33);
      tracks = tracksFor(from, frames);
      duration = frames.at(-1)[0];
    },
  };
}
