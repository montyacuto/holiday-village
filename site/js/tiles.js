import { balletHit, hitWindow, heldLongEnough } from "./rules.js?v=glint";

const keys = ["d", "f", "j", "k"];
const lead = 1.55;
// One reusable ornament per lane. Drive the expansion from the song clock
// so a pause freezes it with the ribbon, with no extra timers or frame loop.
function noteLight(lane, reduced) {
  const light = document.createElement("span");
  light.className = "note-light";
  light.setAttribute("aria-hidden", "true");
  light.hidden = true;
  light.innerHTML = `<svg viewBox="-50 -50 100 100" fill="currentColor">
    <g class="rays">
      <circle r="29" stroke="currentColor" fill="none" stroke-width="1.8"/>
      <path d="M-30 -32 Q-29 -24 -23 -23 Q-29 -22 -30 -14 Q-31 -22 -37 -23 Q-31 -24 -30 -32
               M19 -44 Q20 -34 27 -33 Q20 -32 19 -23 Q18 -32 11 -33 Q18 -34 19 -44
               M38 3 Q39 11 45 12 Q39 13 38 21 Q37 13 31 12 Q37 11 38 3
               M-34 11 Q-33 18 -28 19 Q-33 20 -34 27 Q-35 20 -40 19 Q-35 18 -34 11"/>
      <circle cx="-7" cy="-40" r="2.2"/><circle cx="35" cy="-15" r="2"/>
      <circle cx="-43" cy="-4" r="1.8"/><circle cx="19" cy="31" r="1.8"/>
    </g>
    <path fill="white" d="M0 -23 Q2 -3 19 0 Q2 2 0 23 Q-2 2 -19 0 Q-2 -3 0 -23"/>
  </svg>`;
  lane.append(light);
  let start;
  function update(now) {
    if (light.hidden) return;
    const age = now - start;
    const progress = Math.min(1, Math.max(0, age / 0.42));
    const holding = lane.classList.contains("holding");
    if (!holding && progress === 1) {
      light.hidden = true;
      return;
    }
    if (reduced) return;
    const spread = 1 - (1 - progress) ** 3;
    const glow = holding
      ? 0.85 + 0.15 * Math.cos(age * 12)
      : Math.min(1, (1 - progress) * 1.65);
    light.style.setProperty("--spread", 0.35 + 0.75 * spread);
    light.style.opacity = glow;
  }
  return {
    update,
    flash(now) {
      start = now;
      light.hidden = false;
      update(now);
    },
    clear() {
      light.hidden = true;
    },
  };
}
export function tiles(
  { targets, listen, time, enabled, speak, dance, add, miss, reduced },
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
  const lights = lanes.map((lane) => noteLight(lane, reduced));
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
    lights[lane].flash(now);
  }
  function release(source, cancelled = false) {
    if (!held || source !== held.source || !enabled()) return;
    const { cue, score } = held,
      now = time();
    held = null;
    lanes[cue.lane].classList.remove("holding");
    cue.node.hidden = true;
    if (!cancelled && heldLongEnough(cue, now)) {
      lights[cue.lane].flash(now);
      add(score + 50, "Held it!", now, false);
    } else {
      lights[cue.lane].clear();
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
      for (const light of lights) light.update(now);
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
