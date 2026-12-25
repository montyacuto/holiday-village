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
      grip: m.grip ?? 0,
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
};
const low = [34, -39, -19],
  side = [84, 16, -12],
  crown = [157, 54, 20];
const tendu = [27, -6, 52],
  passe = [44, -112, 55];
const open = pose(side, side, tendu, -2, 6, -3, 0.5);
const gather = pose(low, low, [16, -7, 18], 1, -2, 1);
const dances = [
  open,
  pose(crown, side, passe, -4, 8, -5, 2),
  pose([62, -24, -15], crown, tendu, 4, -9, 4, 2),
  pose([114, 17, 12], low, [37, -48, 48], -4, -5, -3, 1),
];
const balance = pose(crown, crown, passe, 0, -3, -2, 3.6);
const extensions = [
  pose([136, 18, 6], [82, -19, -16], [58, -5, 35], -7, 11, -8, 1.8),
  pose([79, 20, -9], crown, [52, -8, 39], -5, -6, -6, 2),
];

function danceFrames(from, index, hold, special) {
  const peak = hold ? Math.min(0.48, hold * 0.82) : 0.41;
  const target = special
    ? extensions[index % 2]
    : hold
      ? balance
      : dances[index % dances.length];
  const end = Math.max(peak, hold);
  const frames = [[0, from]];
  // Lift the knee before unfolding the leg. Ordinary steps let the
  // wrists trail behind the elbows instead of moving as a rigid line.
  if (special)
    frames.push([peak * 0.44, pose([114, 14, -18], side, passe, -3, 3, -3, 1)]);
  else if (from.shoulder < 30 && (from.leftShoulder ?? from.shoulder) < 30)
    frames.push([
      peak * 0.27,
      pose([34, -22, -19], [34, -22, -19], [12, -9, 10], -1, 2, -1),
    ]);
  frames.push([peak, target]);
  if (end > peak) frames.push([end, target]);
  // Recover slowly. The next beat can redirect the movement before
  // the arms close, without first passing through the standing pose.
  frames.push(
    [end + 0.42, target === open ? gather : open],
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
function kickFrames(from, index, double) {
  // The quick chamber and the first impact are identical for a single
  // and a chained cut. A second target can add a kick mid-swipe.
  const strike = [snapKick, highKick, axeKick][index % 3];
  const frames = [
    [0, from],
    [0.095, chamber],
    [0.184, strike],
  ];
  if (double)
    frames.push(
      [0.284, pose(block, guard, [100, -112, 12], -6, 4, -6)],
      [0.392, strike === highKick ? snapKick : highKick],
      [0.455, strike === highKick ? snapKick : highKick],
    );
  else if (strike === axeKick) frames.push([0.285, snapKick]);
  else frames.push([0.232, strike]);
  const hit = frames.at(-1)[0];
  frames.push([hit + 0.112, recover], [hit + 0.35, standing]);
  return frames;
}

function tracksFor(frames) {
  return Object.entries(standing).map(([key, base]) => [
    key,
    frames.map(([time, p]) => [time, p[key] ?? base]),
  ]);
}

export function motionPlayer(name) {
  const ballet = name === "ballet";
  let start = -Infinity,
    duration = 0,
    tracks = [],
    serial = 0,
    index = 0,
    special = false,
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
        index = serial;
        if (!ballet || (!hold && !enhance)) serial++;
        start = now;
      }
      special = enhance;
      const frames = ballet
        ? danceFrames(
            from,
            special ? Math.floor(combo / 4) - 1 : index,
            hold,
            special,
          )
        : kickFrames(from, index, special);
      if (special) sparkleAt = start + (ballet ? hold || 0.34 : 0.33);
      tracks = tracksFor(frames);
      duration = frames.at(-1)[0];
    },
  };
}
