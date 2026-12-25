import { motionPlayer } from "./rig.js?v=shoulders";
import { avatar, prepareAvatar } from "./art.js?v=pirouette";
import { balletHit, heldLongEnough, crossPad } from "./rules.js?v=shoulders";
import { chart } from "./chart.js?v=shoulders";

const duration = 30;
const arrows = { left: "←", right: "→", up: "↑", down: "↓" };
const waveDirections = [
  "right",
  "up",
  "left",
  "down",
  "right",
  "left",
  "up",
  "right",
  "down",
  "left",
  "right",
  "up",
];
export function playRound(root, id, look, muted, onFinish, onLeave) {
  const el = (s) => root.querySelector(s),
    arena = el("#arena"),
    doll = el(".doll"),
    targets = el("#targets");
  const abort = new AbortController(),
    listen = (node, type, fn) =>
      node.addEventListener(type, fn, { signal: abort.signal });
  let recording =
    id === "ballet" && !muted
      ? new Audio(new URL("../assets/ballet.mp3", import.meta.url))
      : null;
  if (recording) root.append(recording);
  let audioClock = Boolean(recording),
    paused = false,
    disposed = false,
    frame = 0,
    elapsed = 0,
    origin = performance.now(),
    points = 0,
    pose = "",
    poseUntil = 0,
    feedbackUntil = 0;
  let pressed = null,
    swipe = null,
    lastWave = -1;
  const cues = chart.map((c) => ({ ...c, used: false })),
    pads = [];
  const panel = el(".pause-panel"),
    feedback = el("#feedback");
  const time = () =>
    paused
      ? elapsed
      : audioClock
        ? recording.currentTime
        : (performance.now() - origin) / 1000;
  function speak(text, now) {
    feedback.textContent = text;
    feedbackUntil = now + 0.65;
  }
  const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches
    ? motionPlayer(id)
    : null;
  let figure,
    wasMoving = false;
  if (motion)
    prepareAvatar(doll, look).then((ready) => {
      if (disposed || !ready) return;
      figure = ready;
      figure.draw(motion.value(time()));
    });
  function poseAs(which) {
    if (motion) return;
    if (pose !== which) {
      pose = which;
      avatar(doll, look, pose);
    }
  }
  const redraw = new ResizeObserver(() => {
    if (motion) {
      figure?.resize();
      figure?.draw(motion.value(time()));
    } else avatar(doll, look, pose || "stand");
  });
  redraw.observe(arena);
  function add(amount, text, now, animate = true) {
    if (animate) motion?.trigger(now);
    points += amount;
    el("#points").textContent = points;
    speak(text, now);
    poseAs(id === "ballet" ? "dance" : "kick");
    poseUntil = now + 0.45;
  }
  function startAudio() {
    origin = performance.now() - elapsed * 1000;
    if (!recording) return;
    recording.currentTime = elapsed;
    const file = recording;
    audioClock = true;
    file
      .play()
      .then(() => {
        if (!disposed && !paused && recording === file) audioClock = true;
      })
      .catch(() => {
        if (disposed || paused) return;
        audioClock = false;
        origin = performance.now() - elapsed * 1000;
        speak("Sound unavailable. Follow the stars!", elapsed);
      });
  }
  function pause() {
    if (paused || disposed) return;
    elapsed = time();
    paused = true;
    recording?.pause();
    audioClock = false;
    pressed = null;
    swipe = null;
    el("#dance-key")?.classList.remove("holding");
    panel.hidden = false;
    el("#resume").focus();
  }
  function resume() {
    if (!paused || disposed) return;
    panel.hidden = true;
    paused = false;
    startAudio();
    (el("#dance-key") || el("#pause")).focus({ preventScroll: true });
  }
  el("#pause").onclick = pause;
  el("#resume").onclick = resume;
  el("#leave").onclick = onLeave;
  listen(document, "visibilitychange", () => {
    if (document.hidden) pause();
  });
  function tap() {
    if (paused || disposed || pressed) return;
    const now = time();
    const cue = cues
      .filter((c) => !c.used)
      .sort((a, b) => Math.abs(a.at - now) - Math.abs(b.at - now))[0];
    const score = cue ? balletHit(cue, now) : 0;
    if (!score) {
      speak("Watch the line", now);
      return;
    }
    cue.used = true;
    if (cue.hold) {
      pressed = { cue, score };
      el("#dance-key").classList.add("holding");
      speak("Hold…", now);
      motion?.trigger(now, cue.hold);
      poseAs("dance");
      poseUntil = cue.at + cue.hold;
    } else add(score, score === 100 ? "On beat!" : "Nice!", now);
  }
  function release() {
    if (!pressed) return;
    const now = time(),
      { cue, score } = pressed;
    pressed = null;
    el("#dance-key").classList.remove("holding");
    if (heldLongEnough(cue, now)) add(score + 50, "Held it!", now, false);
    else speak("A little longer", now);
  }
  if (id === "ballet") {
    const key = el("#dance-key");
    listen(key, "pointerdown", (e) => {
      if (!e.isPrimary) return;
      e.preventDefault();
      key.setPointerCapture(e.pointerId);
      tap();
    });
    listen(key, "pointerup", release);
    listen(key, "pointercancel", () => {
      pressed = null;
      key.classList.remove("holding");
    });
    listen(key, "keydown", (e) => {
      if ([" ", "Enter"].includes(e.key)) {
        e.preventDefault();
        if (!e.repeat) tap();
      }
    });
    listen(key, "keyup", (e) => {
      if ([" ", "Enter"].includes(e.key)) {
        e.preventDefault();
        release();
      }
    });
    for (const cue of cues) {
      cue.node = document.createElement("span");
      cue.node.className = "beat" + (cue.hold ? " long" : "");
      cue.node.textContent = "✦";
      cue.node.style.width = cue.hold ? cue.hold * 42 + "%" : "0px";
      el("#cues").append(cue.node);
    }
  }
  function wave(index) {
    targets.replaceChildren();
    pads.length = 0;
    const direction = waveDirections[index % waveDirections.length],
      vertical = ["up", "down"].includes(direction),
      reverse = ["up", "left"].includes(direction);
    const count = index % 3 === 0 ? 2 : 3;
    for (let i = 0; i < count; i++) {
      const slot = reverse ? count - i - 1 : i;
      const fraction = count === 2 ? 0.3 + slot * 0.4 : 0.23 + slot * 0.27;
      const pad = {
        direction,
        x: vertical ? 0.3 + (index % 3) * 0.18 : fraction,
        y: vertical ? fraction : 0.38 + (index % 3) * 0.1,
        i,
        hit: false,
      };
      const button = document.createElement("button");
      button.className = "pad";
      button.textContent = arrows[direction];
      button.setAttribute("aria-label", "Swipe " + direction);
      button.dataset.direction = direction;
      button.onkeydown = (e) => {
        if (!paused && e.key.toLowerCase() === "arrow" + direction) {
          e.preventDefault();
          hit(pad, time(), 0);
        }
      };
      pad.button = button;
      pads.push(pad);
      targets.append(button);
    }
  }
  function hit(pad, now, chain) {
    if (pad.hit) return;
    pad.hit = true;
    pad.button.classList.add("was-hit");
    pad.button.disabled = true;
    add(50 + chain * 25, chain ? "Combo ×" + (chain + 1) : "Hit!", now);
  }
  if (id === "dojang") {
    listen(arena, "pointerdown", (e) => {
      if (paused || !e.isPrimary) return;
      e.preventDefault();
      arena.setPointerCapture(e.pointerId);
      swipe = { x: e.clientX, y: e.clientY, chain: 0, id: e.pointerId };
    });
    const move = (e) => {
      if (!swipe || paused || e.pointerId !== swipe.id) return;
      const end = { x: e.clientX, y: e.clientY };
      if (Math.hypot(end.x - swipe.x, end.y - swipe.y) < 13) return;
      for (const pad of pads) {
        if (pad.hit) continue;
        const r = pad.button.getBoundingClientRect(),
          center = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        if (crossPad(swipe, end, center, r.width * 0.47, pad.direction))
          hit(pad, time(), swipe.chain++);
      }
      swipe.x = end.x;
      swipe.y = end.y;
    };
    listen(arena, "pointermove", move);
    listen(arena, "pointerup", (e) => {
      move(e);
      swipe = null;
    });
    listen(arena, "pointercancel", () => (swipe = null));
  }
  function update() {
    if (disposed) return;
    if (!paused) {
      const now = time();
      if (now >= duration - 0.035 || recording?.ended) {
        onFinish(points);
        return;
      }
      el("#clock").textContent = Math.ceil(duration - now) + "s";
      if (motion) {
        const moving = motion.active(now);
        if (moving || wasMoving) figure?.draw(motion.value(now));
        wasMoving = moving;
      } else if (now > poseUntil) poseAs("stand");
      if (now > feedbackUntil && feedback.textContent)
        feedback.textContent = "";
      if (id === "ballet") {
        for (const cue of cues) {
          const x = 22 + (cue.at - now) * 42,
            show =
              x < 106 &&
              x + cue.hold * 42 > -5 &&
              (!cue.used || pressed?.cue === cue);
          cue.node.hidden = !show;
          if (show) cue.node.style.left = x + "%";
        }
        if (pressed && now >= pressed.cue.at + pressed.cue.hold) release();
      } else {
        const ix = Math.floor(now / 2.5),
          phase = (now % 2.5) / 2.5;
        if (ix !== lastWave) {
          wave(ix);
          lastWave = ix;
          if (swipe) swipe.chain = 0;
        }
        for (const pad of pads) {
          pad.button.style.left =
            pad.x * 100 + Math.sin(phase * Math.PI * 2) * 2.3 + "%";
          pad.button.style.top =
            pad.y * 100 - Math.sin(phase * Math.PI) * 9 + "%";
        }
      }
    }
    frame = requestAnimationFrame(update);
  }
  startAudio();
  update();
  return () => {
    disposed = true;
    abort.abort();
    redraw.disconnect();
    cancelAnimationFrame(frame);
    recording?.pause();
    recording = null;
  };
}
