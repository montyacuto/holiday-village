import { balletHit, hitWindow, heldLongEnough } from "./rules.js?v=encore";

const keys = ["d", "f", "j", "k"];
const lead = 1.55;
export function tiles(
  { targets, listen, time, enabled, speak, dance, add, miss },
  chart,
) {
  const lanes = keys.map((key, i) => {
    const node = document.createElement("button");
    node.className = "lane";
    node.setAttribute("aria-label", "Lane " + (i + 1));
    node.setAttribute("aria-keyshortcuts", key);
    node.innerHTML =
      '<span class="keycap" aria-hidden="true">' +
      key.toUpperCase() +
      "</span>";
    targets.append(node);
    return node;
  });
  let held = null,
    height = targets.clientHeight;
  const resize = new ResizeObserver(() => (height = targets.clientHeight));
  resize.observe(targets);
  const cues = chart.map((c) => {
    const node = document.createElement("span");
    node.className = "tile" + (c.hold ? " ribbon" : "");
    node.setAttribute("aria-hidden", "true");
    node.hidden = true;
    if (c.hold) node.style.height = (80 * c.hold) / lead + "%";
    lanes[c.lane].append(node);
    return { ...c, node, used: false };
  });
  function tap(lane, source) {
    if (!enabled()) return;
    const now = time();
    if (held && held.source !== null && now >= held.cue.at + held.cue.hold)
      release(held.source);
    if (held) {
      if (held.source == null && lane === held.cue.lane) held.source = source;
      return;
    }
    const cue = cues.find(
      (c) => !c.used && c.lane === lane && balletHit(c, now),
    );
    if (!cue) {
      miss();
      speak("Watch the line", now);
      return;
    }
    cue.used = true;
    const score = balletHit(cue, now);
    if (cue.hold) {
      held = { cue, score, source };
      lanes[lane].classList.add("holding");
      dance(now, cue.at + cue.hold - now);
      speak("Hold…", now);
    } else {
      cue.node.hidden = true;
      add(score, score === 100 ? "On beat!" : "Nice!", now);
    }
  }
  function release(source, cancelled = false) {
    if (!held || source !== held.source || !enabled()) return;
    const { cue, score } = held,
      now = time();
    held = null;
    lanes[cue.lane].classList.remove("holding");
    cue.node.hidden = true;
    if (!cancelled && heldLongEnough(cue, now))
      add(score + 50, "Held it!", now, false);
    else {
      miss();
      speak("A little longer", now);
    }
  }
  lanes.forEach((node, lane) => {
    listen(node, "pointerdown", (e) => {
      // Two thumbs may overlap between beats. A ribbon still belongs
      // exclusively to the pointer that started it.
      if (!enabled() || e.button !== 0) return;
      e.preventDefault();
      if (e.isTrusted) node.setPointerCapture(e.pointerId);
      tap(lane, e.pointerId);
    });
    listen(node, "pointerup", (e) => release(e.pointerId));
    listen(node, "pointercancel", (e) => release(e.pointerId, true));
    listen(node, "lostpointercapture", (e) => release(e.pointerId, true));
  });
  function keyboard(e) {
    const key = e.key.toLowerCase();
    const lane = [" ", "enter"].includes(key)
      ? lanes.indexOf(e.target)
      : keys.indexOf(key);
    if (lane < 0 || !enabled() || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    if (e.type === "keyup") release(key);
    else if (!e.repeat) tap(lane, key);
  }
  listen(document, "keydown", keyboard);
  listen(document, "keyup", keyboard);
  return {
    pause() {
      if (held) {
        held.source = null;
        held.regrabUntil = time() + 0.35;
      }
    },
    destroy() {
      resize.disconnect();
    },
    update(now) {
      if (held) {
        if (held.source === null) {
          if (now > held.regrabUntil) release(null, true);
        } else if (now >= held.cue.at + held.cue.hold) release(held.source);
      }
      for (const cue of cues) {
        if (cue.used && held?.cue !== cue) continue;
        const delta = cue.at - now;
        if (delta > lead) break;
        if (!cue.used && delta < -hitWindow) {
          cue.node.hidden = true;
          cue.used = true;
          miss();
          continue;
        }
        if (cue.node.hidden) cue.node.hidden = false;
        // The bottom edge and the end of the tail cross the same 80% line.
        const y = height * 0.8 * (1 - delta / lead);
        cue.node.style.transform =
          "translate3d(0," + y + "px,0) translateY(-100%)";
      }
    },
  };
}
