import { Room, drawRoom, roomGeometry } from "./room";
import { Vec2 } from "planck";
import { solarMode } from "./solarUI";
const el = (id) => document.getElementById(id),
  canvas = el("scene") as HTMLCanvasElement,
  ctx = canvas.getContext("2d");
const viewport = document.querySelector<HTMLElement>(".viewport");
const backdrop = document.createElement("canvas");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
let room = new Room(),
  mode = "",
  paused = reduced,
  last = 0,
  lastMeter = 0,
  width = 0,
  height = 0,
  helpRunning = false;
const meters = (pairs) => {
  el("meters").innerHTML = pairs
    .map(
      ([label, value]) =>
        "<div><small>" + label + "</small><b>" + value + "</b></div>",
    )
    .join("");
};
const hint = (s) => (el("hint").textContent = s);
const pause = (p) => {
  paused = p;
  el("live").dataset.paused = String(p);
  room.accum = 0;
  last = 0;
  el("pause").textContent = p ? "▶  Resume" : "Ⅱ  Pause";
  el("live").textContent = p ? "Ⅱ PAUSED" : "● LIVE";
};
const solar = solarMode({ el, canvas, hint, pause, meters });
function bind(id, event, fn) {
  el(id).addEventListener(event, fn);
}
bind("toControls", "click", () => {
  const first = el("panel").querySelector<HTMLElement>("button, input, select");
  el("panel").scrollIntoView({ block: "start" });
  first?.focus({ preventScroll: true });
});
bind("toScene", "click", () => {
  window.scrollTo(0, 0);
  el("toControls").focus({ preventScroll: true });
});
function roomPanel() {
  el("panel").innerHTML =
    '<section class="panelCard"><h2>Gravity field</h2><div class="row"><div id="dial" class="dial" aria-hidden="true"><i></i></div><label>Direction ° <input id="angle" type="number" min="0" max="360"></label></div><div class="row"><label for="force">Strength</label><output id="forceValue"></output></div><input id="force" type="range" min="0" max="2" step=".05"></section><section class="panelCard"><h2>Object tray</h2><div class="tray">' +
    ["Puck", "Block", "Wedge"]
      .map(
        (k, i) =>
          '<button id="add' +
          k +
          '"><i>' +
          ["●", "■", "◢"][i] +
          "</i>" +
          k +
          "</button>",
      )
      .join("") +
    '</div></section><section class="panelCard"><div class="row"><h2>Inspect</h2><button id="wire">Wireframe</button></div><label class="label" for="body">Selected body</label><select id="body"></select><div class="nudge">' +
    ["Left", "Up", "Down", "Right"]
      .map(
        (d, i) =>
          '<button aria-label="Nudge ' +
          d +
          '" id="n' +
          i +
          '">' +
          ["←", "↑", "↓", "→"][i] +
          "</button>",
      )
      .join("") +
    "</div></section>";
  const refresh = () => {
    (el("angle") as HTMLInputElement).value = String(room.angle);
    (el("dial").firstElementChild as HTMLElement).style.transform =
      "rotate(" + room.angle + "deg)";
    (el("force") as HTMLInputElement).value = String(room.strength);
    el("forceValue").textContent = room.strength.toFixed(2) + " g";
    el("wire").setAttribute("aria-pressed", String(room.wire));
    el("wire").classList.toggle("pressed", room.wire);
    el("body").innerHTML = room.bodies
      .map(
        (b, i) =>
          '<option value="' +
          i +
          '">' +
          b.getUserData() +
          " · " +
          (i + 1) +
          "</option>",
      )
      .join("");
    (el("body") as HTMLSelectElement).value = String(room.selected);
  };
  bind("angle", "change", (e) => {
    const n = e.target.valueAsNumber;
    if (!Number.isFinite(n) || n < 0 || n > 360)
      hint("Enter a direction from 0 to 360 degrees.");
    else {
      room.angle = n;
      room.gravity();
    }
    refresh();
  });
  const dial = (e) => {
    let r = el("dial").getBoundingClientRect();
    room.angle = Math.round(
      ((Math.atan2(
        e.clientX - r.left - r.width / 2,
        -(e.clientY - r.top - r.height / 2),
      ) *
        180) /
        Math.PI +
        360) %
        360,
    );
    room.gravity();
    refresh();
  };
  bind("dial", "pointerdown", (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dial(e);
  });
  bind("dial", "pointermove", (e) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) dial(e);
  });
  bind("force", "input", (e) => {
    room.strength = Number(e.target.value);
    room.gravity();
    refresh();
  });
  bind("wire", "click", () => {
    room.wire = !room.wire;
    refresh();
  });
  for (let k of ["Puck", "Block", "Wedge"])
    bind("add" + k, "click", () => {
      hint(room.add(k));
      refresh();
    });
  bind("body", "change", (e) => (room.selected = +e.target.value));
  [
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 0],
  ].forEach(([x, y], i) =>
    bind("n" + i, "click", () => {
      room.nudge(x, y);
      pause(false);
    }),
  );
  refresh();
}
function select() {
  let next = location.hash === "#solar" ? "solar" : "room";
  if (next === mode) return;
  room.release();
  solar.cancel();
  const returning = seen.has(next);
  seen.add(next);
  mode = next;
  document.querySelectorAll<HTMLAnchorElement>("nav a").forEach((a) => {
    a.classList.toggle("active", a.hash === "#" + mode);
    if (a.hash === "#" + mode) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  el("title").textContent = mode === "room" ? "Gravity Room" : "Solar System";
  el("sceneTitle").textContent =
    mode === "room" ? "Collision chamber" : "Orbital observatory";
  el("intro").textContent =
    mode === "room"
      ? "Throw a body. Turn gravity. Watch the room respond."
      : "Explore eight planets and trace the pull of gravity.";
  el("units").textContent =
    mode === "room" ? "12 × 8 m  /  SI UNITS" : "HELIOCENTRIC  /  2D";
  if (mode === "room") {
    roomPanel();
    hint("Drag a body to throw it, or select one and use the nudge controls.");
    el("viewTag").textContent = "PLAN VIEW";
  } else solar.panel();
  pause(returning || reduced || (mode === "solar" && solar.isAiming()));
}
const seen = new Set();
window.addEventListener("hashchange", select);
select();
bind("pause", "click", () => {
  if (mode === "solar" && solar.isAiming()) {
    hint("Choose Launch probe to start this encounter.");
    return;
  }
  pause(!paused);
});
bind("reset", "click", () => {
  if (mode === "room") {
    room.release();
    room = new Room();
    roomPanel();
  } else solar.reset();
  pause(reduced);
  hint("Experiment reset.");
});
bind("help", "click", () => {
  helpRunning = !paused;
  pause(true);
  el("guideText").innerHTML =
    mode === "room"
      ? "<p>Drag and release an object to throw it. Adjust direction and strength to change its acceleration. Select a body and use the arrow buttons for keyboard play.</p><p>Wireframe reveals collision geometry. Room physics uses Planck with a fixed 120 Hz step.</p>"
      : solar.help;
  (el("guide") as HTMLDialogElement).showModal();
});
bind("closeGuide", "click", () => (el("guide") as HTMLDialogElement).close());
bind("guide", "close", () => {
  pause(!helpRunning);
  el("help").focus();
});
function cancel() {
  room.release();
  solar.cancel();
}
window.addEventListener("blur", cancel);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    cancel();
    helpRunning = false;
    pause(true);
  }
});
function local(e) {
  let b = viewport.getBoundingClientRect();
  return { x: e.clientX - b.left, y: e.clientY - b.top };
}
function world(p) {
  let g = roomGeometry(width, height);
  return Vec2((p.x - g.x) / g.s, (g.y - p.y) / g.s);
}
viewport.onpointerdown = (e) => {
  viewport.setPointerCapture(e.pointerId);
  let p = local(e);
  if (mode === "room") {
    room.grab(world(p));
    (el("body") as HTMLSelectElement).value = String(room.selected);
  } else solar.down(p, e.pointerId);
};
viewport.onpointermove = (e) => {
  let p = local(e);
  if (mode === "room") room.move(world(p));
  else solar.move(p, e.pointerId);
};
viewport.onpointerup = (e) => {
  if (mode === "room") room.release();
  else solar.up(local(e), e.pointerId);
};
viewport.onpointercancel = cancel;
viewport.onwheel = (e) => {
  if (mode === "solar") {
    e.preventDefault();
    solar.zoom(e.deltaY < 0 ? 1.25 : 0.8, local(e));
  }
};
function paintBackdrop(surface: HTMLCanvasElement, dpr: number) {
  const c = surface.getContext("2d");
  const w = surface.width / dpr,
    h = surface.height / dpr;
  c.scale(dpr, dpr);
  const glow = c.createRadialGradient(
    w * 0.33,
    h * 0.52,
    0,
    w * 0.4,
    h * 0.48,
    Math.max(w, h) * 0.77,
  );
  glow.addColorStop(0, "#0d2c54");
  glow.addColorStop(0.52, "#081d35");
  glow.addColorStop(1, "#030b16");
  c.fillStyle = glow;
  c.fillRect(0, 0, w, h);
  let seed = 301;
  const random = () =>
    (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < Math.min(1400, (w * h) / 1400); i++) {
    const x = random() * w,
      y = random() * h,
      brightness = random();
    c.fillStyle = brightness > 0.96 ? "#b5deed" : "#5381a4";
    c.globalAlpha = 0.18 + 0.65 * brightness;
    c.fillRect(x, y, brightness > 0.93 ? 1.8 : 1, brightness > 0.93 ? 1.8 : 1);
  }
  c.globalAlpha = 1;
}
function frame(now) {
  const bounds = viewport.getBoundingClientRect();
  const surface = canvas.getBoundingClientRect();
  width = bounds.width;
  height = bounds.height;
  const dpr = Math.min(devicePixelRatio, 2);
  const cw = Math.round(surface.width * dpr),
    ch = Math.round(surface.height * dpr);
  if (!cw || !ch) {
    requestAnimationFrame(frame);
    return;
  }
  if (canvas.width !== cw || canvas.height !== ch || backdrop.width !== cw) {
    canvas.width = backdrop.width = cw;
    canvas.height = backdrop.height = ch;
    paintBackdrop(backdrop, dpr);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(backdrop, 0, 0);
  ctx.setTransform(
    dpr,
    0,
    0,
    dpr,
    (bounds.left - surface.left) * dpr,
    (bounds.top - surface.top) * dpr,
  );
  let dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
  last = now;
  if (mode === "room") {
    if (!paused) room.step(dt);
    drawRoom(ctx, width, height, room);
  } else {
    if (!paused) solar.step(dt);
    solar.draw(ctx, width, height);
  }
  if (now - lastMeter > 100) {
    lastMeter = now;
    if (mode === "room") {
      let b = room.bodies[room.selected];
      meters([
        ["BODIES", room.bodies.length],
        ["FIELD", room.strength.toFixed(2) + " g"],
        ["SPEED", b.getLinearVelocity().length().toFixed(1) + " m/s"],
      ]);
    } else solar.readout();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
