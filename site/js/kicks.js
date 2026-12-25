import { oval, star, smooth, playSilhouette } from "./silhouette.js?v=kicks";

const { sin, cos, PI } = Math;
const ink = "#173538",
  shade = "#275155",
  gold = "#ffd686";
const duration = 2490,
  step = 51,
  bone = 47,
  rad = PI / 180;
const launch = 1500,
  touchdown = 2100;

// Times are milliseconds. Angles of the thigh and shin are independent,
// measured forward from vertical. Each kick folds back before stepping down.
function sample(t, keys) {
  let [start, ...pose] = keys[0];
  for (let i = 1; i < keys.length; i++) {
    const [end, ...next] = keys[i];
    if (t <= end) {
      const u = smooth(t, start, end);
      return pose.map((v, j) => v + u * (next[j] - v));
    }
    start = end;
    pose = next;
  }
  return pose;
}

// Solve the planted leg from the floor up. Use the same joint angles at
// either end of each step so switching support feet is continuous.
function stance(x, height, direction = 1) {
  const dy = height - 7;
  const bend = Math.acos(Math.min(1, Math.hypot(x, dy) / (2 * bone)));
  const axis = Math.atan2(x, dy);
  return [(axis + bend) / rad, (axis - bend) / rad, 0, direction];
}
const behind = stance(-step / 2, 88);
const ahead = stance(step / 2, 88);
const straight = stance(0, 101);
const frontKick = [
  [0, ...behind],
  [94, 34, -63, -0.12, 1],
  [210, 114, 8, -0.36, 1],
  [325, 121, 124, -1.03, 1],
  [376, 121, 124, -1.03, 1],
  [480, 109, 12, -0.45, 1],
  [620, ...ahead],
];
const sideKick = [
  [620, ...behind],
  [705, 39, -63, -0.22, 1],
  [835, 122, -18, -1, 1],
  [955, 107, 108, -1.85, 1],
  [1020, 107, 108, -1.85, 1],
  [1120, 114, -15, -0.82, 1],
  [1250, ...ahead],
];
const spinningKick = [
  [1380, ...stance(-0.74 * step, 74)],
  [1440, 52, -55, -0.25, 1],
  [launch, 97, -12, -0.5, 1],
  [1650, 114, -3, -0.64, 1],
  [1750, 117, 43, -1, 1],
  [1870, 119, 121, -1.44, 1],
  [1930, 119, 121, -1.44, 1],
  [2050, 105, 4, -0.58, 1],
  [2140, 92, 7, -0.28, 1],
  [2190, ...stance(0.77 * step, 74)],
];
const tuckedLeg = [
  [launch, ...straight],
  [1650, 34, -77, 1.85, 1],
  [1870, 5, -108, 2.65, 1],
  [1980, 12, -66, 1.58, 1],
  [touchdown, ...straight],
];

// Root positions in steps, hip height above the mat, and torso lean.
const shifts = [
  [0, -0.5, 88, 6],
  [110, -0.31, 85, 7],
  [234, 0, 99, -4],
  [345, 0, 100, -16],
  [485, 0.08, 96, -2],
  [620, 0.5, 88, 6],
  [706, 0.77, 86, 5],
  [842, 1, 98, -14],
  [975, 1, 100, -32],
  [1040, 1, 99, -30],
  [1140, 1.12, 96, -7],
  [1250, 1.5, 88, 6],
  [1380, 1.74, 74, 16],
  [launch, 2, 101, 0],
  [1680, 2.3, 101, 4],
  [1880, 2.64, 101, -29],
  [1950, 2.75, 101, -25],
  [touchdown, 3, 101, 1],
  [2190, 3.23, 74, 15],
  [2300, 3.5, 88, 7],
  [duration, 3.5, 88, 3],
];

function pose(t) {
  let [stride, height, lean] = sample(t, shifts);
  const airborne = t >= launch && t <= touchdown;
  if (t > 1380 && t < launch)
    height = 74 + 27 * ((t - 1380) / (launch - 1380)) ** 2;
  if (t > touchdown && t < 2190)
    height = 74 + 27 * ((2190 - t) / (2190 - touchdown)) ** 2;
  if (airborne) {
    // Constant horizontal speed and a parabolic flight, independent of yaw.
    const u = (t - launch) / (touchdown - launch);
    stride = 2 + u;
    height = 101 + 4 * 57 * u * (1 - u);
  }
  const plant = (at, dir) => stance((at - stride) * step, height, dir);
  const pivot = smooth(t, 730, 906) - smooth(t, 1070, 1240);
  const spin = smooth(t, 1310, 1910);
  const yaw = 0.48 - 0.94 * pivot - 2 * PI * spin;
  const turn = 2 * PI * smooth(t, 1380, 1910);
  const first =
    t < 620
      ? sample(t, frontKick)
      : t < 1380
        ? plant(1, 1 - 2 * pivot)
        : t < 2190
          ? sample(t, spinningKick)
          : plant(4);
  const second =
    t < 620
      ? plant(0)
      : t < 1250
        ? sample(t, sideKick)
        : airborne
          ? sample(t, tuckedLeg)
          : plant(t < launch ? 2 : 3);
  return { stride, height, lean, yaw, turn, first, second, airborne };
}

function shape(c, path, color) {
  c.fillStyle = color;
  c.fill(new Path2D(path));
}

// Rounded joints and a loose cuff keep the dobok silhouette legible when
// a limb points toward the viewer.
function cloth(c, a, b, r, end, color, cuff = false) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    d = Math.hypot(dx, dy);
  c.save();
  c.translate(...a);
  c.rotate(Math.atan2(dy, dx));
  oval(c, 0, 0, r, r, color);
  c.beginPath();
  c.moveTo(0, -r);
  c.quadraticCurveTo(d * 0.42, -r * 1.1, d, -end);
  if (cuff) c.lineTo(d, end);
  else c.arc(d, 0, end, -PI / 2, PI / 2);
  c.quadraticCurveTo(d * 0.36, r * 1.18, 0, r);
  c.fill();
  c.restore();
}

function leg(c, [thigh, shin, angle, dir], turn, color) {
  // The knees are on opposite sides of the spin axis even as the athlete
  // faces the viewer and the forward motion is foreshortened.
  const axis = cos(turn),
    side = sin(turn);
  const hip = [-6 * side, 0];
  const knee = [
    axis * bone * sin(thigh * rad) - 15 * side,
    bone * cos(thigh * rad),
  ];
  const ankle = [
    knee[0] + axis * bone * sin(shin * rad) + 4 * side,
    knee[1] + bone * cos(shin * rad),
  ];
  const cuff = ankle.map((v, i) => v * 0.85 + knee[i] * 0.15);
  c.save();
  c.translate(...ankle);
  c.rotate(angle * axis);
  oval(c, 0, 1, 4.4, 6, color);
  c.scale(axis * dir, 1);
  shape(
    c,
    "M-4 -5 L4 -4 Q6 1 14 2 Q20 3 18 6 Q17 7 14 7 H-2 Q-7 6 -4 -5Z",
    color,
  );
  c.restore();
  cloth(c, knee, ankle, 5, 4, color);
  cloth(c, hip, knee, 13, 10, color);
  cloth(c, knee, cuff, 10, 9, color, true);
}

function guard(c, sign, yaw, reach, color) {
  const near = sin(yaw) * sign;
  const facing = cos(yaw);
  const shoulder = [15 * near, -51];
  const forward = sign === 1;
  const elbow = [
    near * 24 + facing * (forward ? 20 : 1 - 28 * reach),
    -33 - 4 * reach,
  ];
  const fist = [
    near * 18 + facing * (forward ? 37 : 13 - 64 * reach),
    elbow[1] - 26 + 24 * reach,
  ];
  cloth(c, shoulder, elbow, 9, 8, color);
  cloth(c, elbow, fist, 4, 3.8, color);
  cloth(
    c,
    elbow,
    fist.map((n, i) => n * 0.74 + elbow[i] * 0.26),
    8,
    6.6,
    color,
    true,
  );
  oval(c, ...fist, 6, 6.4, color);
  oval(c, fist[0] + 3 * facing, fist[1] + 2, 4, 4, color);
}

function uniform(c, yaw, t) {
  const front = sin(yaw),
    facing = cos(yaw);
  c.save();
  c.scale(0.78 + 0.22 * Math.abs(front), 1);
  shape(
    c,
    "M-7 -57 Q-24 -56 -21 -43 L-16 -13 L-24 9 L-2 13 L0 6 L3 13 L23 9 L16 -13 L21 -43 Q23 -57 7 -57Z",
    ink,
  );
  if (front > 0) {
    c.save();
    c.translate(facing * 12, -57);
    c.scale(front, 1);
    shape(c, "M-12 2 L0 24 L12 2 L7 1 L0 15 L-7 1Z", "#7cb6a4");
    c.restore();
  }
  shape(c, "M-17 -16 Q0 -13 17 -16 V-10 Q1 -7 -17 -10Z", gold);
  c.restore();
  if (front > 0) {
    c.save();
    c.translate(facing * 11, -12);
    c.rotate(0.42 * facing + 0.2 * sin(t * 0.014));
    c.scale(Math.min(1, front * 3), 1);
    shape(c, "M-4 0 L-9 27 L-5 28 L0 4 L5 22 L9 21 L4 0Z", gold);
    oval(c, 0, 0, 4, 4, "#ce904a");
    c.restore();
  }
}

function head(c, t, face) {
  const flutter = sin(t * 0.015);
  c.save();
  c.translate(1, -76);
  // Tie the ponytail to the back of the head and let its tip swing.
  c.save();
  c.translate(-face * 10, -9);
  c.scale(face, 1);
  c.rotate(0.28 * flutter);
  shape(c, "M1 -2 Q-13 -13 -23 0 Q-31 11 -39 5 Q-30 21 -15 9 Q-7 1 0 5Z", ink);
  c.restore();
  oval(c, -face * 10, -9, 3, 4, gold);
  oval(c, 0, -1, 12, 13, ink);
  shape(
    c,
    `M-10 3 Q${face * 6 - 6} 16 ${face * 7} 14 Q${face * 6 + 6} 14 10 2Z`,
    ink,
  );
  shape(c, `M${face * 9} -3 L${face * 15} 3 L${face * 9} 5Z`, ink);
  c.restore();
}

function athlete(c, t, p) {
  c.save();
  c.translate(0, -p.height);
  leg(c, p.second, p.airborne ? -p.turn : 0, shade);
  leg(c, p.first, p.turn, ink);
  c.rotate(rad * p.lean);
  const action = Math.min(1, Math.max(0, (-p.lean - 8) / 21));
  guard(c, 1, p.yaw, 0, shade);
  uniform(c, p.yaw, t);
  shape(c, "M-5 -55 L-5 -71 H6 L7 -54Z", ink);
  c.save();
  c.translate(0, -62);
  c.rotate(-rad * p.lean * 0.8);
  c.translate(0, 62);
  head(c, t, cos(0.25 - 2 * PI * smooth(t, 1270, 1810)));
  c.restore();
  guard(c, -1, p.yaw, action, "#123033");
  c.restore();
}

function position(ms, stride, extra) {
  // Leave room for the extended foot. On wide stages pan between kicks,
  // keeping the supporting foot still through each full extension.
  const travel =
    (smooth(ms, 420, 814) + smooth(ms, 1080, 1500) + smooth(ms, 1500, 2160)) /
    3;
  return (stride - 1.72) * step + extra * 0.8 * (travel - 0.5);
}

// A short arc of gold dust follows each extension. Leave the sparks where
// the foot reached, even as the athlete steps away from them.
function glints(c, ms, x, extra) {
  for (const [peak, side, spin] of [
    [325, false, false],
    [955, true, false],
    [1890, false, true],
  ]) {
    const age = ms - peak;
    if (age < -95 || age > 236) continue;
    const p = pose(peak);
    const [a, b, angle] = side ? p.second : p.first;
    const tip = bone * (sin(a * rad) + sin(b * rad)) + 16 * cos(angle);
    const y =
      -p.height + bone * (cos(a * rad) + cos(b * rad)) + 16 * sin(angle);
    c.save();
    c.translate(position(peak, p.stride, extra) - x + tip, y);
    const flash = smooth(age, -45, 32) * (1 - smooth(age, 65, 236));
    c.globalAlpha = smooth(age, -95, -22) * (1 - smooth(age, 18, 150));
    c.save();
    c.scale(spin ? 1.75 : 1, spin ? 0.73 : 1);
    shape(c, "M-44 103 Q22 64 1 2 Q31 63 -44 103Z", "#d59242b5");
    shape(c, "M-20 95 Q19 69 13 31 Q25 69 -20 95Z", "#f5ba68ce");
    c.restore();
    c.globalAlpha = flash;
    for (let i = 0; i < 8; i++) {
      const a = -2.4 + i * 0.54,
        radius = 12 + (i % 3) * 6 + Math.max(age, 0) * 0.095;
      star(
        c,
        radius * cos(a),
        radius * sin(a),
        i % 3 === 0 ? 5.4 : 2.7,
        i % 2 ? "#c67138" : "#e0a24b",
      );
    }
    c.restore();
  }
}

function paint(c, width, height, t) {
  const ms = t * duration;
  const p = pose(ms);
  const scale = height / 284;
  const extra = Math.max(0, width / scale - 385);
  const x = position(ms, p.stride, extra);
  c.clearRect(0, 0, width, height);
  c.save();
  c.translate(width / 2 + scale * x, height * 0.92);
  c.scale(scale, scale);
  const lift = Math.max(0, (p.height - 101) / 57);
  oval(c, 0, 0, 53 - 18 * lift, 3, "#22594c2b");
  glints(c, ms, x, extra);
  athlete(c, ms, p);
  c.restore();
}

export function kicks(canvas) {
  return playSilhouette(canvas, duration, paint);
}
