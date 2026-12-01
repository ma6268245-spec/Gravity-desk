import { bodies, state } from "./catalog.ts";
export type Motion = { x: number; y: number; vx: number; vy: number };
export function gravity(p, sources, model = bodies) {
  let x = 0,
    y = 0;
  for (let i = 0; i < model.length; i++) {
    const dx = sources[i].x - p.x,
      dy = sources[i].y - p.y,
      d = Math.hypot(dx, dy),
      k = model[i].mu / d ** 3;
    x += dx * k;
    y += dy * k;
  }
  return { x, y };
}
// Locate the first surface crossed by the swept relative segment.
function firstContact(p, end, old, next, model) {
  let fraction = 1;
  let body = "";
  for (let i = 0; i < old.length; i++) {
    const x = p.x - old[i].x,
      y = p.y - old[i].y;
    const dx = end.x - next[i].x - x,
      dy = end.y - next[i].y - y;
    const len = dx * dx + dy * dy,
      dot = x * dx + y * dy;
    const c = x * x + y * y - model[i].radius ** 2;
    const disc = dot * dot - len * c;
    if (len && dot < 0 && disc >= 0) {
      const root = c / (-dot + Math.sqrt(disc));
      if (root >= 0 && root <= fraction) {
        fraction = root;
        body = model[i].name;
      }
    }
  }
  return { fraction, body };
}

function drift(p, a, dt) {
  return {
    x: p.x + p.vx * dt + 0.5 * a.x * dt * dt,
    y: p.y + p.vy * dt + 0.5 * a.y * dt * dt,
  };
}
export class Flight {
  p: Motion;
  origin: Motion;
  start: number;
  t: number;
  model: typeof bodies;
  trail: { x: number; y: number }[];
  hit = "";
  closest = Infinity;
  private jupiterIndex: number;
  lastSample: number;
  limited = false;
  constructor(p: Motion, t: number, model = bodies) {
    this.origin = { ...p };
    this.p = { ...p };
    this.start = this.t = this.lastSample = t;
    this.model = model;
    this.jupiterIndex = model.findIndex((b) => b.name === "Jupiter");
    this.trail = [{ ...p }];
  }
  advance(seconds: number, maxStep = 60, budget = 64) {
    let remaining = seconds,
      n = 0;
    this.limited = false;
    while (remaining > 1e-7 && !this.hit && n++ < budget) {
      const p = this.p,
        old = this.model.map((b) => state(b, this.t));
      let dt = Math.min(maxStep, remaining);
      for (let i = 0; i < old.length; i++) {
        const s = old[i],
          b = this.model[i],
          d = Math.hypot(s.x - p.x, s.y - p.y);
        if (d <= b.radius) {
          this.hit = b.name;
          return;
        }
        const rel = Math.hypot(s.vx - p.vx, s.vy - p.vy);
        dt = Math.min(
          dt,
          0.02 * Math.sqrt(d ** 3 / b.mu),
          rel ? (0.05 * d) / rel : Infinity,
        );
      }
      const a = gravity(p, old, this.model);
      let end = drift(p, a, dt);
      let next = this.model.map((b) => state(b, this.t + dt));
      let contact = firstContact(p, end, old, next, this.model);
      // The swept chord detects fast crossings. Shorten an impact step so its
      // interpolation also agrees with the accelerated path at contact.
      while (contact.body && dt > 0.001) {
        dt *= 0.5;
        end = drift(p, a, dt);
        next = this.model.map((b) => state(b, this.t + dt));
        contact = firstContact(p, end, old, next, this.model);
      }
      if (contact.body) {
        dt *= contact.fraction;
        end = drift(p, a, dt);
        next = this.model.map((b) => state(b, this.t + dt));
        this.hit = contact.body;
      }

      const j = this.jupiterIndex;
      if (j >= 0) {
        const x = p.x - old[j].x,
          y = p.y - old[j].y;
        const dx = end.x - next[j].x - x,
          dy = end.y - next[j].y - y;
        const len = dx * dx + dy * dy;
        const u = len ? Math.max(0, Math.min(1, -(x * dx + y * dy) / len)) : 0;
        const distance =
          this.hit === "Jupiter"
            ? this.model[j].radius
            : Math.hypot(x + u * dx, y + u * dy);
        this.closest = Math.min(this.closest, distance);
      }
      const b = gravity(end, next, this.model);
      this.p = {
        ...end,
        vx: p.vx + 0.5 * (a.x + b.x) * dt,
        vy: p.vy + 0.5 * (a.y + b.y) * dt,
      };
      this.t += dt;
      remaining -= dt;
      if (
        this.hit ||
        this.t - this.lastSample >= Math.min(60, Math.max(1, seconds))
      ) {
        this.trail.push({ ...this.p });
        this.lastSample = this.t;
        if (this.trail.length > 4096) this.trail.shift();
      }
    }
    this.limited = remaining > 1e-7 && !this.hit;
  }
  reference() {
    const dt = this.t - this.start;
    return {
      x: this.origin.x + this.origin.vx * dt,
      y: this.origin.y + this.origin.vy * dt,
    };
  }
}
