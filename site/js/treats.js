import { sweet } from "./sweets.js?v=noel";
import { slicePath, followsLine } from "./rules.js?v=encore";

const kinds = ["cookie", "cane", "gingerbread", "mint"];
const pi = Math.PI;
const rounds = Array.from({ length: 13 }, (_, i) => i * 2.2);
function stroke(c, x1, y1, x2, y2, width, color) {
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke();
}
function glint(c, x, y, r) {
  c.save();
  c.translate(x, y);
  c.shadowBlur = 10;
  c.shadowColor = "#ffb84e";
  c.fillStyle = "#fffde7";
  c.beginPath();
  c.moveTo(0, -r);
  for (let i = 0; i < 4; i++) {
    c.quadraticCurveTo(0, 0, r, 0);
    c.rotate(pi / 2);
  }
  c.fill();
  c.restore();
}
function paint(c, item, size) {
  c.save();
  c.translate(item.x, item.y);
  c.rotate(item.spin);
  c.drawImage(item.art.image, -size / 2, -size / 2, size, size);
  c.restore();
}
function guide(c, item, size) {
  c.save();
  c.translate(item.x, item.y);
  c.rotate(item.line);
  c.shadowColor = "#ffd243";
  c.shadowBlur = 9;
  stroke(c, -size / 2, 0, size / 2, 0, 5, "#dd8022");
  stroke(c, -size / 2, 0, size / 2, 0, 2.6, "#fffbd1");
  glint(c, size / 2, 0, 12);
  glint(c, -size / 2, 0, 12);
  c.restore();
}

function burst(c, cut, age, size, reduced) {
  const { item, path } = cut;
  const x = Math.cos(path.angle),
    y = Math.sin(path.angle);
  const dt = reduced ? age * 0.28 : age;
  c.save();
  c.globalAlpha = Math.min(1, (0.72 - age) * 3);
  for (const side of [-1, 1]) {
    c.save();
    c.translate(
      path.x - side * y * 135 * dt,
      path.y + side * x * 135 * dt - 118 * dt + 650 * dt * dt,
    );
    c.rotate(path.angle + side * dt * 2.4);
    c.beginPath();
    c.rect(-size, 0, size * 2, side * size);
    c.clip();
    c.rotate(-path.angle);
    c.translate(-path.x, -path.y);
    paint(c, item, size);
    c.restore();
  }
  if (!reduced) {
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4,
        distance = dt * (80 + ((i * 43) % 161));
      c.save();
      c.translate(
        path.x + Math.cos(a) * distance,
        path.y + Math.sin(a) * distance - 75 * dt + 410 * dt * dt,
      );
      c.rotate(a + dt * 9);
      c.fillStyle = i % 3 === 0 ? "#fff9d7" : i % 2 ? "#ffcb74" : item.crumb;
      c.fillRect(-2, -2, 3 + (i % 4), 3 + (i % 3));
      c.restore();
    }
    if (age < 0.18) glint(c, path.x, path.y, 27 * (1 - age / 0.18));
  }
  c.restore();
}

function contact(a, b, item, size) {
  const nearest = slicePath(a, b, item);
  if (!nearest || Math.hypot(nearest.x - item.x, nearest.y - item.y) > size / 2)
    return null;
  const cs = Math.cos(item.spin),
    sn = Math.sin(item.spin);
  // Walk just the segment inside the bounding circle, in the print's space.
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const dx = (b.x - a.x) / length,
    dy = (b.y - a.y) / length;
  const stop = Math.min(length, nearest.along + size / 2);
  for (let i = Math.max(0, nearest.along - size / 2); i <= stop; i += 1.5) {
    const x = (a.x + dx * i - item.x) / size,
      y = (a.y + dy * i - item.y) / size;
    if (item.art.contains(cs * x + sn * y, cs * y - sn * x)) return nearest;
  }
  return null;
}

export function treats({
  arena,
  targets,
  listen,
  enabled,
  time,
  add,
  miss,
  reduced,
}) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  targets.append(canvas);
  const c = canvas.getContext("2d");
  let width,
    height,
    size,
    next = 0,
    swipe = null,
    trail = [],
    items = [],
    cuts = [];
  function clear() {
    swipe = null;
    trail = [];
  }
  function resize() {
    if (width === targets.clientWidth && height === targets.clientHeight)
      return;
    clear();
    width = targets.clientWidth;
    height = targets.clientHeight;
    const ratio = Math.min(2, devicePixelRatio);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    c.scale(ratio, ratio);
    c.lineCap = "round";
    size = Math.min(138, Math.max(60, Math.min(width * 0.26, height * 0.28)));
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(targets);
  function cut(item, path, now) {
    if (item.cut) return;
    item.cut = true;
    item.node.remove();
    cuts.push({ item, path, at: now });
    const bonus = followsLine(path.angle, item.line);
    const chain = swipe ? swipe.chain++ : 0;
    add(
      50 + 25 * chain + (bonus ? 25 : 0),
      bonus ? "Perfect slice!" : chain ? "Combo ×" + (chain + 1) : "Slice!",
      now,
      true,
      chain,
    );
  }
  function launch(index) {
    const count = index % 3 === 2 ? 3 : 2;
    for (let slot = 0; slot < count; slot++) {
      const kind =
        kinds[(index * 2 + slot + Math.floor(index / 3)) % kinds.length];
      const node = document.createElement("button");
      node.className = "treat";
      node.dataset.kind = kind;
      node.setAttribute(
        "aria-label",
        "Slice " + (kind === "cane" ? "candy cane" : kind),
      );
      const line =
        index % 2 && slot === index % count
          ? [0, pi / 4, pi / 2, -pi / 4][((index - 1) / 2) % 4]
          : null;
      if (line !== null) node.dataset.line = line;
      const item = {
        node,
        art: sweet(kind),
        line,
        cut: false,
        crumb: kind === "cane" || kind === "mint" ? "#c22c43" : "#b35c24",
        at: rounds[index] + (index % 3 === 0 ? 0 : slot * 0.115),
        slot: (slot + 0.5) / count,
        arc: index === 0 ? 0.67 : 0.5 + ((index + slot * 2) % 5) * 0.076,
        drift: (slot % 2 === 0 ? 1 : -1) * (index % 2 === 0 ? 1 : -1),
      };
      node.onkeydown = (e) => {
        if (
          !enabled() ||
          e.repeat ||
          ![
            "Enter",
            " ",
            "ArrowRight",
            "ArrowLeft",
            "ArrowDown",
            "ArrowUp",
          ].includes(e.key)
        )
          return;
        e.preventDefault();
        cut(
          item,
          {
            x: item.x,
            y: item.y,
            angle: ["ArrowDown", "ArrowUp"].includes(e.key) ? pi / 2 : 0,
          },
          time(),
        );
      };
      items.push(item);
      targets.append(node);
    }
  }
  function point(e) {
    const box = targets.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top, at: time() };
  }
  listen(arena, "pointerdown", (e) => {
    if (!enabled() || !e.isPrimary || e.button !== 0 || swipe) return;
    e.preventDefault();
    if (e.isTrusted) arena.setPointerCapture(e.pointerId);
    const start = point(e);
    swipe = { id: e.pointerId, chain: 0, last: start, head: start };
    trail = [start];
  });
  function move(e) {
    if (!enabled() || !swipe || swipe.id !== e.pointerId) return;
    const samples = e.getCoalescedEvents?.();
    for (const sample of samples?.length ? samples : [e]) {
      const b = point(sample),
        a = swipe.last;
      trail.push(b);
      swipe.head = b;
      if (Math.hypot(b.x - a.x, b.y - a.y) < 4) continue;
      for (const item of items) {
        if (item.cut || item.node.hidden) continue;
        const path = contact(a, b, item, size);
        if (path) cut(item, path, b.at);
      }
      swipe.last = b;
    }
  }
  listen(arena, "pointermove", move);
  listen(arena, "pointerup", (e) => {
    if (e.pointerId === swipe?.id) {
      move(e);
      swipe = null;
    }
  });
  for (const event of ["pointercancel", "lostpointercapture"])
    listen(arena, event, (e) => {
      if (swipe?.id === e.pointerId) clear();
    });
  return {
    pause() {
      clear();
      this.update(time());
    },
    destroy() {
      observer.disconnect();
    },
    update(now) {
      c.clearRect(0, 0, width, height);
      while (next < rounds.length && now >= rounds[next]) launch(next++);
      items = items.filter((item) => {
        if (item.cut) return false;
        const t = (now - item.at) / 2.32;
        if (t >= 1) {
          item.node.remove();
          miss();
          if (swipe) swipe.chain = 0;
          return false;
        }
        item.node.hidden = t < 0;
        if (t < 0) return true;
        item.x = width * (item.slot + item.drift * (t - 0.5) * 0.17);
        item.y =
          height +
          size * 0.5 -
          (height * item.arc + size * 0.5) * 4 * t * (1 - t);
        item.spin = reduced ? 0 : item.drift * (t - 0.36) * 2.55;
        if (item.node.style.width !== size + "px")
          item.node.style.width = size + "px";
        item.node.style.transform =
          "translate3d(" +
          (item.x - size / 2) +
          "px," +
          (item.y - size / 2) +
          "px,0)";
        paint(c, item, size);
        if (item.line !== null) guide(c, item, size);
        return true;
      });
      cuts = cuts.filter((cut) => now - cut.at < 0.72);
      for (const cut of cuts) burst(c, cut, now - cut.at, size, reduced);
      trail = trail.filter((p) => now - p.at < 0.19);
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1],
          b = trail[i],
          fade = 1 - (now - b.at) / 0.19;
        c.globalAlpha = fade;
        stroke(c, a.x, a.y, b.x, b.y, 10 * fade, "#ffbf57a3");
        stroke(c, a.x, a.y, b.x, b.y, 4 * fade, "#fffde4");
      }
      c.globalAlpha = 1;
      if (swipe) glint(c, swipe.head.x, swipe.head.y, 20);
    },
  };
}
