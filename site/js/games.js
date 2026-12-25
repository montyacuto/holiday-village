import { motionPlayer } from "./rig.js?v=leap";
import { avatar, prepareAvatar } from "./art.js?v=encore";
import { tiles } from "./tiles.js?v=encore";
import { treats } from "./treats.js?v=encore";

export function playRound(root, id, look, muted, onFinish, onLeave, song) {
  const duration = song?.duration ?? 30;
  const el = (s) => root.querySelector(s),
    arena = el("#arena"),
    doll = el(".doll"),
    targets = el("#targets");
  const clock = el("#clock");
  const abort = new AbortController(),
    listen = (node, type, fn) =>
      node.addEventListener(type, fn, { signal: abort.signal });
  const recording =
    id === "ballet" && !muted
      ? new Audio(
          new URL(`../assets/${song.id}.mp3?v=encore2`, import.meta.url),
        )
      : null;
  if (recording) root.append(recording);
  let audioClock = Boolean(recording),
    paused = false,
    disposed = false,
    frame = 0,
    elapsed = 0,
    origin = performance.now(),
    points = 0,
    combo = 0,
    pose = "",
    poseUntil = 0,
    feedbackUntil = 0;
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
  function miss() {
    combo = 0;
    motion?.breakCombo();
    el("#combo").textContent = "";
  }
  function dance(now, length) {
    motion?.trigger(now, length, combo + 1);
    poseAs("dance");
    poseUntil = now + length;
  }
  function add(amount, text, now, animate = true, chain = 0) {
    combo++;
    if (animate) motion?.trigger(now, 0, combo, chain);
    if (combo > 1) el("#combo").textContent = "×" + combo;
    points += amount;
    el("#points").textContent = points;
    speak(text, now);
    poseAs(id === "ballet" ? "dance" : "kick");
    poseUntil = now + 0.45;
  }
  let attempt = 0,
    lastPosition = 0,
    lastProgress = 0;
  function stopAudio() {
    if (!recording) return;
    recording.pause();
    recording.removeAttribute("src");
    recording.load();
  }
  function silent() {
    if (disposed || paused || !audioClock) return;
    elapsed = Math.max(time(), lastPosition);
    audioClock = false;
    stopAudio();
    origin = performance.now() - elapsed * 1000;
    speak("Music unavailable", elapsed);
  }
  if (recording) listen(recording, "error", silent);
  function startAudio() {
    origin = performance.now() - elapsed * 1000;
    if (!audioClock) return;
    lastPosition = elapsed;
    lastProgress = performance.now();
    const current = ++attempt;
    recording.play().catch(() => {
      if (current === attempt) silent();
    });
  }
  // An interrupted download can leave play() pending indefinitely without
  // an error. Give buffering a chance, then finish this round in silence.
  function checkAudio() {
    const now = performance.now();
    const position = recording.currentTime;
    if (position !== lastPosition) {
      lastPosition = position;
      lastProgress = now;
      if (feedback.textContent === "Loading music…") feedback.textContent = "";
    }
    const stalled = now - lastProgress;
    if (recording.ended || stalled >= 4000) silent();
    else if (stalled >= 700 && !feedback.textContent)
      speak("Loading music…", position);
  }
  const controls = {
    targets,
    arena,
    time,
    listen,
    speak,
    add,
    miss,
    dance,
    enabled: () => !paused && !disposed,
    reduced: !motion,
  };
  const board = song ? tiles(controls, song.cues) : treats(controls);
  function pause() {
    if (paused || disposed) return;
    elapsed = time();
    paused = true;
    cancelAnimationFrame(frame);
    recording?.pause();
    board.pause();
    arena.inert = true;
    el("#pause").disabled = true;
    panel.hidden = false;
    el("#resume").focus();
  }
  function resume() {
    if (!paused || disposed) return;
    panel.hidden = true;
    arena.inert = false;
    el("#pause").disabled = false;
    el("#pause").focus({ preventScroll: true });
    paused = false;
    startAudio();
    update();
  }
  el("#pause").onclick = pause;
  el("#resume").onclick = resume;
  el("#leave").onclick = onLeave;
  listen(window, "pagehide", pause);
  listen(document, "visibilitychange", () => {
    if (document.hidden) pause();
  });
  function update() {
    if (disposed) return;
    if (!paused) {
      if (audioClock && recording.currentTime < duration) checkAudio();
      const now = time();
      if (now >= duration) {
        onFinish(points);
        return;
      }
      const remaining = Math.ceil(duration - now) + "s";
      if (clock.textContent !== remaining) clock.textContent = remaining;
      if (motion) {
        const moving = motion.active(now);
        if (moving || wasMoving) figure?.draw(motion.value(now));
        wasMoving = moving;
      } else if (now > poseUntil) poseAs("stand");
      if (now > feedbackUntil && feedback.textContent)
        feedback.textContent = "";
      board.update(now);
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
    stopAudio();
    board.destroy?.();
  };
}
