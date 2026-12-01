import { jupiterSetup } from "./flyby.ts";
import { bodies, state } from "./catalog.ts";
import { Flight, gravity } from "./orbit.ts";
type Setup = {
  i: number;
  t: number;
  x: number;
  y: number;
  heading: number;
  speed: number;
  span: number;
  fly?: boolean;
};
export function drawReferenceLine(c, a, b, screen, linear: boolean) {
  const p = screen(a),
    q = screen(b);
  c.beginPath();
  c.moveTo(p.x, p.y);
  if (linear) c.lineTo(q.x, q.y);
  else {
    // Sample in world coordinates, then project. Two initial halves also
    // catch segments whose projected midpoint happens to lie on the chord.
    function segment(start, end, left, right, depth) {
      const mid = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
      const m = screen(mid);
      const error = Math.hypot(
        m.x - (left.x + right.x) / 2,
        m.y - (left.y + right.y) / 2,
      );
      if (depth < 12 && (depth === 0 || error > 0.25)) {
        segment(start, mid, left, m, depth + 1);
        segment(mid, end, m, right, depth + 1);
      } else c.lineTo(right.x, right.y);
    }
    segment(a, b, p, q, 0);
  }
  c.stroke();
}

export function experiment(env) {
  const { el, pause, hint } = env;
  let setup: Setup | null = null,
    flight: Flight | null = null,
    aim = false;
  function stage(s: Setup) {
    setup = s;
    flight = null;
    aim = true;
    env.setTime(s.t);
    env.closeup(s.i, s.span);
    env.rate(3600);
    pause(true);
    update();
    hint(
      "Drag across the map to set launch velocity, or enter heading and speed.",
    );
  }
  function prepare() {
    const i = env.index(),
      b = bodies[i],
      t = env.time(),
      k = state(b, t),
      a = b.phase + (b.a ? Math.sqrt(bodies[0].mu / b.a ** 3) * t : 0);
    stage({
      i,
      t,
      x: k.x + 3 * b.radius * Math.cos(a),
      y: k.y + 3 * b.radius * Math.sin(a),
      heading: ((a * 180) / Math.PI + 90 + 360) % 360,
      speed: Math.sqrt(b.mu / (3 * b.radius)),
      span: b.radius * 12,
    });
  }
  function update() {
    if (!el("aim")) return;
    el("aim").hidden = !aim;
    el("retry").hidden = !setup || aim;
    el("launchReport").classList.remove("impact");
    el("launchReport").textContent = "";
    if (aim && setup) {
      el("heading").value = String(setup.heading);
      el("speed").value = String(setup.speed);
    }
  }
  function launch() {
    const heading = el("heading").valueAsNumber,
      speed = el("speed").valueAsNumber;
    if (
      !Number.isFinite(heading) ||
      heading < 0 ||
      heading > 360 ||
      !Number.isFinite(speed) ||
      speed < 0 ||
      speed > 700
    ) {
      hint("Enter a heading from 0–360° and a speed from 0–700 km/s.");
      return;
    }
    const k = state(bodies[setup.i], setup.t),
      a = (heading * Math.PI) / 180;
    flight = new Flight(
      {
        x: setup.x,
        y: setup.y,
        vx: k.vx + speed * Math.cos(a),
        vy: k.vy + speed * Math.sin(a),
      },
      setup.t,
    );
    aim = false;
    pause(false);
    update();
    document.getElementById("scene").scrollIntoView({ block: "nearest" });
    hint(
      "Probe launched. Solid blue shows the flight path. Dashes show straight-line motion.",
    );
  }
  function draw(c) {
    if (!setup) return;
    let p = flight?.p || setup,
      q = env.screen(p);
    c.save();
    if (flight) {
      c.strokeStyle = "#a7c2d6";
      c.setLineDash([4, 5]);
      drawReferenceLine(
        c,
        flight.origin,
        flight.reference(),
        env.screen,
        env.linear(),
      );
      c.setLineDash([]);
      c.strokeStyle = "#00a6ed";
      c.lineWidth = 2;
      c.beginPath();
      for (let i = 0; i < flight.trail.length; i++) {
        let a = env.screen(flight.trail[i]);
        if (!i) c.moveTo(a.x, a.y);
        else c.lineTo(a.x, a.y);
      }
      c.lineTo(q.x, q.y);
      c.stroke();
      if (!flight.hit) {
        let a = gravity(
            p,
            bodies.map((b) => state(b, flight.t)),
          ),
          end = env.screen({ x: p.x + a.x * 1000, y: p.y + a.y * 1000 }),
          angle = Math.atan2(end.y - q.y, end.x - q.x);
        c.save();
        c.translate(q.x, q.y);
        c.rotate(angle);
        c.strokeStyle = "#ffb400";
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(24, 0);
        c.lineTo(19, -3);
        c.moveTo(24, 0);
        c.lineTo(19, 3);
        c.stroke();
        c.restore();
      }
    } else if (aim) {
      let angle = (Number(el("heading")?.value ?? 0) * Math.PI) / 180;
      c.strokeStyle = "#a5ebce";
      c.beginPath();
      c.moveTo(q.x, q.y);
      c.lineTo(q.x + 32 * Math.cos(angle), q.y - 32 * Math.sin(angle));
      c.stroke();
    }
    c.fillStyle = "#c4e98b";
    c.fillRect(q.x - 3, q.y - 3, 6, 6);
    c.font = "12px system-ui";
    c.fillText("Probe", q.x + 7, q.y + 14);
    c.restore();
  }
  const html =
    '<section class="panelCard"><h2>Probe launch</h2><div class="actions"><button class="primary" id="prepare">Prepare launch</button><button id="flyby">Jupiter flyby</button></div><div id="aim"><label class="row">Heading ° <input type="number" id="heading" min="0" max="360" step="any"></label><label class="row">Speed km/s <input type="number" id="speed" min="0" max="700" step="any"></label><button class="primary" id="launch">Launch probe</button></div><button id="retry">Retry launch</button><div id="launchReport" class="label"></div></section>';
  return {
    html,
    bind() {
      el("prepare").onclick = prepare;
      el("flyby").onclick = () => stage(jupiterSetup());
      el("launch").onclick = launch;
      el("retry").onclick = () => stage({ ...setup });
      update();
    },
    draw,
    reset() {
      flight = null;
      setup = null;
      aim = false;
    },
    aiming: () => aim,
    gesture(a, b) {
      if (!aim) return false;
      if (!env.linear()) env.closeup(setup.i, setup.span);
      let dx = b.x - a.x,
        dy = a.y - b.y;
      el("heading").value = (
        ((Math.atan2(dy, dx) * 180) / Math.PI + 360) %
        360
      ).toFixed(2);
      el("speed").value = Math.min(700, Math.hypot(dx, dy) * 0.2).toFixed(2);
      return true;
    },
    advance(s) {
      if (aim) return;
      if (!flight) {
        env.setTime(env.time() + s);
        return;
      }
      if (flight.hit) return;
      flight.advance(s);
      env.setTime(flight.t);
      if (flight.hit) {
        pause(true);
        hint("Impact with " + flight.hit + ". Retry to adjust the approach.");
      }
    },
    info() {
      if (!flight || !el("launchReport")) return;
      el("launchReport").classList.toggle("impact", Boolean(flight.hit));
      el("launchReport").textContent =
        (flight.hit ? "Impact · " + flight.hit : "In flight") +
        " · " +
        Math.hypot(flight.p.vx, flight.p.vy).toFixed(2) +
        " km/s" +
        (setup?.fly && Number.isFinite(flight.closest)
          ? " · closest " +
            Math.round(flight.closest).toLocaleString() +
            " km from Jupiter’s center"
          : "") +
        (flight.limited ? " · reduced simulation speed" : "");
    },
  };
}
