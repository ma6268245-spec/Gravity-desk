import test from "node:test";
import assert from "node:assert/strict";
import { Flight, gravity } from "../orbit.ts";
import { bodies, AU, state } from "../catalog.ts";
test("gravity includes each source and follows inverse square", () => {
  const p = { x: AU * 0.7, y: -AU * 0.2 },
    s = bodies.map((b) => state(b, 1e5)),
    a = gravity(p, s);
  const sums = [0, 0];
  for (let i = 0; i < bodies.length; i++) {
    const dx = s[i].x - p.x,
      dy = s[i].y - p.y,
      r = Math.hypot(dx, dy),
      g = bodies[i].mu / (r * r);
    sums[0] += (g * dx) / r;
    sums[1] += (g * dy) / r;
  }
  assert.ok(
    Math.hypot(a.x - sums[0], a.y - sums[1]) < Math.hypot(a.x, a.y) * 1e-10,
  );
  const sun = [bodies[0]],
    one = gravity({ x: AU, y: 0 }, s, sun),
    two = gravity({ x: 2 * AU, y: 0 }, s, sun);
  assert.equal(one.x, 4 * two.x);
  assert.ok(one.x < 0);
});
test("sun-only orbit closes after one period", () => {
  const mu = bodies[0].mu,
    period = 2 * Math.PI * Math.sqrt(AU ** 3 / mu);
  const f = new Flight({ x: AU, y: 0, vx: 0, vy: Math.sqrt(mu / AU) }, 0, [
    bodies[0],
  ]);
  let error = 0;
  while (f.t < period - 1e-6) {
    f.advance(Math.min(3600, period - f.t));
    error = Math.max(error, Math.abs(Math.hypot(f.p.x, f.p.y) / AU - 1));
  }
  assert.ok(error < 0.001);
  assert.ok(Math.hypot(f.p.x - AU, f.p.y) / AU < 0.005);
});
test("inward probe stops on physical surface", () => {
  const b = bodies[0],
    f = new Flight({ x: b.radius + 100, y: 0, vx: -50, vy: 0 }, 0, [b]);
  f.advance(10);
  assert.equal(f.hit, "Sun");
  assert.ok(Math.abs(f.p.x - b.radius) < 0.01);
});
import { jupiterSetup } from "../flyby.ts";
test("Jupiter flyby is repeatable and converges with a smaller step", () => {
  function run(step, offset = 0) {
    const s = jupiterSetup(),
      j = state(bodies[s.i], 0),
      a = ((s.heading + offset) * Math.PI) / 180,
      f = new Flight(
        {
          x: s.x,
          y: s.y,
          vx: j.vx + 20 * Math.cos(a),
          vy: j.vy + 20 * Math.sin(a),
        },
        0,
      );
    while (!f.hit && f.t < 36 * 3600)
      f.advance(Math.min(1800, 36 * 3600 - f.t), step, 1000);
    const end = state(bodies[5], f.t),
      turn =
        (Math.acos(
          Math.min(
            1,
            Math.max(
              -1,
              ((f.p.vx - end.vx) * Math.cos(a) +
                (f.p.vy - end.vy) * Math.sin(a)) /
                Math.hypot(f.p.vx - end.vx, f.p.vy - end.vy),
            ),
          ),
        ) *
          180) /
        Math.PI;
    return { closest: f.closest, turn, hit: f.hit };
  }
  const base = run(60),
    fine = run(30);
  console.log(
    "36-hour Jupiter fixture",
    base,
    "half-step closest km",
    fine.closest,
  );
  assert.equal(base.hit, "");
  assert.ok(base.closest > bodies[5].radius);
  assert.ok(base.turn >= 5);
  assert.deepEqual(base, run(60));
  assert.ok(Math.abs(base.closest - fine.closest) / fine.closest < 0.01);
  assert.ok(Math.abs(run(60, 5).closest - base.closest) > 1);
});

test("impact velocity includes the time up to first contact", () => {
  const sun = bodies[0],
    r0 = sun.radius + 100;
  const f = new Flight({ x: r0, y: 0, vx: -50, vy: 0 }, 0, [sun]);
  f.advance(10);
  const expected = Math.sqrt(50 ** 2 + 2 * sun.mu * (1 / sun.radius - 1 / r0));
  assert.equal(f.hit, "Sun");
  assert.ok(Math.abs(-f.p.vx - expected) < 1e-5);
});

test("closest approach ends at the moving surface of Jupiter", () => {
  const jupiter = bodies[5],
    start = state(jupiter, 0);
  const f = new Flight(
    {
      x: start.x + jupiter.radius + 100,
      y: start.y,
      vx: start.vx - 50,
      vy: start.vy,
    },
    0,
  );
  f.advance(60);
  const center = state(jupiter, f.t);
  assert.equal(f.hit, "Jupiter");
  assert.equal(f.closest, jupiter.radius);
  assert.ok(
    Math.abs(Math.hypot(f.p.x - center.x, f.p.y - center.y) - f.closest) <
      0.00001,
  );
});
