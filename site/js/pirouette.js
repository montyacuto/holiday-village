// A small cut-paper dancer. Distances are in stage units with the supporting
// pointe at (0,0). Project the limbs around the vertical axis of the turn.
const { sin, cos, PI } = Math;
const ink = "#412238",
  gold = "#f8ce85";
const bodice = new Path2D(
  "M-5 -187 Q-3 -176 -8 -174 Q-23 -172 -16 -159 C-12 -149 -6 -141 -11 -130 Q-21 -112 0 -109 Q21 -112 11 -130 C6 -141 12 -149 16 -159 Q23 -172 8 -174 Q3 -176 5 -187Z",
);
const smooth = (t, a, b) => {
  const u = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

function oval(c, x, y, rx, ry, color) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, 2 * PI);
  c.fill();
}
function star(c, x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y - r);
  for (const [dx, dy] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ])
    c.quadraticCurveTo(x, y, x + r * dx, y + r * dy);
  c.fill();
}

// Taper each projected bone around its rounded joint. A second control
// radius gives the calf an arch and narrows the arm down to the wrist.
function bone(c, a, b, start, middle, end, curve = 0) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    length = Math.hypot(dx, dy);
  c.save();
  c.translate(...a);
  c.rotate(Math.atan2(dy, dx));
  oval(c, 0, 0, start, start, ink);
  c.beginPath();
  c.moveTo(0, -start);
  c.bezierCurveTo(
    length * 0.38,
    curve - middle,
    length * 0.57,
    curve - middle,
    length,
    -end,
  );
  c.arc(length, 0, end, -PI / 2, PI / 2);
  c.bezierCurveTo(
    length * 0.62,
    curve + middle * 0.84,
    length * 0.25,
    curve + middle,
    0,
    start,
  );
  c.fill();
  c.restore();
}

function tutu(c, theta) {
  c.save();
  c.translate(0, -130);
  c.rotate(0.075 * sin(theta - 0.4));
  // Offset scalloped tulle layers trail the waist as it turns.
  for (const [r, h, color] of [
    [55, 25, "#88425ea8"],
    [58, 20, "#70334ee8"],
    [53, 17, ink],
  ]) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(-10, 0);
    c.quadraticCurveTo(-r * 0.5, 3, -r, h - 4);
    for (let i = 0; i <= 48; i++) {
      const a = PI * (1 - i / 48);
      c.lineTo(
        r * cos(a),
        h - 4 + 8 * sin(a) + 1.2 * cos(16 * (a - theta) + r),
      );
    }
    c.quadraticCurveTo(r * 0.55, 3, 10, 0);
    c.fill();
  }
  for (let i = 0; i < 20; i++) {
    const a = theta - 0.15 + (i * PI) / 10;
    if (sin(a) < 0) continue;
    const x = 51 * cos(a),
      y = 13 + 8 * sin(a);
    c.fillStyle = "#a0566d66";
    c.beginPath();
    c.moveTo(x * 0.13, 1);
    c.lineTo(x - 1.8, y);
    c.lineTo(x + 1.8, y);
    c.fill();
    oval(c, x, y - 2, 0.95, 0.95, gold);
  }
  c.restore();
}

function dancer(c, t) {
  // Two travelling turns. The free leg draws in to retiré, opens for
  // the connecting step, then lengthens behind the dancer on the exit.
  const turn = smooth(t, 0.09, 0.5) + smooth(t, 0.5, 0.91);
  const theta = 0.7 - 2 * PI * turn;
  const lift = smooth(t, 0.02, 0.24) * (1 - smooth(t, 0.76, 0.96));
  const step = Math.exp(-(((t - 0.5) / 0.063) ** 2));
  const fold = lift * (1 - 0.65 * step);
  const side = cos(theta),
    forward = sin(theta);
  const project = (x, y, z = 0) => [x * side + z * forward, y];
  const point = (joint, angle, length, depth = 0) => [
    joint[0] + side * sin(angle) * length + forward * depth,
    joint[1] + cos(angle) * length,
  ];
  const hip = project(-7, -117);
  const knee = point(hip, -0.76 - 0.49 * fold, 50, 7);
  const ankle = point(knee, -0.78 + 1.7 * fold, 49, -3);
  const toe = point(ankle, -0.99 + 2.12 * fold, 18, -2);
  bone(c, hip, knee, 8, 7, 4);
  bone(c, knee, ankle, 4, 6, 2.5);
  bone(c, ankle, toe, 2.6, 3, 0.9);
  const heel = project(2, -15);
  const support = project(3, -63);
  bone(c, project(7, -117), support, 8, 7, 4);
  bone(c, support, heel, 4, 6.3, 2.35);
  bone(c, heel, [0, -1], 2.55, 3.3, 1.4);
  c.strokeStyle = "#e5a375";
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(heel[0] - 2, -15);
  c.lineTo(heel[0] + 2, -10);
  c.moveTo(heel[0] + 2, -15);
  c.lineTo(heel[0] - 2, -10);
  c.stroke();

  // Rounded fifth position above the head, opening into a diagonal reach.
  const rise = lift * (1 - 0.18 * step);
  const shoulder = 9 + 6 * side * side;
  for (const sign of [-1, 1]) {
    const high = sign === 1 ? 0.6 + 0.4 * rise : rise;
    const upper = -0.06 + 1.13 * high;
    const lower = -0.3 + 2.73 * rise + (sign === 1 ? 0.75 * (1 - rise) : 0);
    const start = [sign * side * 14, -168];
    const elbow = project(
      sign * (14 + 31 * cos(upper)),
      -168 - 31 * sin(upper),
      12 + sign * 3,
    );
    const wrist = point(elbow, sign * (PI / 2 + lower), 29, 9 - sign * 3);
    const fingers = point(
      wrist,
      sign * (PI / 2 + lower + 0.32 * rise - 0.25),
      10,
      1,
    );
    const arch = sign * side * rise;
    bone(c, start, elbow, 4.8, 4.4, 3, 2.8 * arch);
    bone(c, elbow, wrist, 3.1, 3.1, 1.75, 5 * arch);
    bone(c, wrist, fingers, 1.8, 2.55, 0.48, 0.5 * arch);
  }
  c.save();
  c.scale(shoulder / 15, 1);
  c.fillStyle = ink;
  c.fill(bodice);
  c.restore();
  tutu(c, theta);
  oval(c, 0, -130, 10.8, 1.4, gold);
  star(c, 8 * forward, -130, 3, gold);

  // Spot toward the direction of travel, then catch up with the shoulders.
  const face = sin(theta - 0.84 * sin(theta - 1.15));
  c.save();
  c.translate(2 * face, -191);
  c.rotate(0.1 * face);
  oval(c, -8 * face, -11, 6.8, 6.8, ink);
  oval(c, 0, -2, 10.9, 11.6, ink);
  c.fill(
    new Path2D(
      `M-9 2 Q${5 * face - 6} 13 ${6 * face} 12 Q${5 * face + 6} 13 9 2Z`,
    ),
  );
  c.beginPath();
  c.moveTo(9 * face, -3);
  c.lineTo(13 * face, 2);
  c.lineTo(7 * face, 3);
  c.fill();
  star(c, -6 * face, -10, 3.7, gold);
  oval(c, -6 * face + 3, -11, 1.1, 1.1, gold);
  oval(c, -6 * face - 3, -10, 1.1, 1.1, gold);
  c.restore();
}

function paint(c, width, height, t) {
  const scale = height / 273;
  // Slow the travel over the supporting toe and accelerate between turns.
  const travel = t + 0.047 * sin(4 * PI * t);
  const x =
    (width + 86 * scale) * travel -
    43 * scale +
    50 * scale * smooth(t, 0.89, 1);
  const floor = height * 0.92;
  c.clearRect(0, 0, width, height);
  c.save();
  c.translate(x, floor);
  c.scale(scale, scale);
  oval(c, 0, 0, 44, 3, "#99424a28");
  for (let i = 0; i < 38; i++) {
    const u = (t * 1.3 + i / 38) % 1;
    const y = -24 - (101 + 61 * sin(i * 17)) * sin(u * PI);
    const size = (3.1 + 2.4 * cos(i * 13)) * sin(u * PI);
    star(c, -u * 192 + 9, y, size, i % 3 ? "#cd874ac9" : "#a0465eae");
  }
  dancer(c, t);
  c.restore();
}

export function pirouette(canvas) {
  const c = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const density = Math.min(devicePixelRatio, 2);
  return new Promise((resolve) => {
    let start;
    function frame(now) {
      if (!canvas.isConnected || reduced.matches) return resolve();
      start ??= now;
      const t = Math.min(1, (now - start) / 1840);
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      const pixels = Math.round(w * density),
        rows = Math.round(h * density);
      if (canvas.width !== pixels || canvas.height !== rows) {
        canvas.width = pixels;
        canvas.height = rows;
      }
      c.setTransform(density, 0, 0, density, 0, 0);
      paint(c, w, h, t);
      if (t < 1) requestAnimationFrame(frame);
      else resolve();
    }
    requestAnimationFrame(frame);
  });
}
