import { World, Vec2, Box, Circle, Polygon, MouseJoint } from "planck";

const profiles = {
  Puck: {
    shape: () => new Circle(0.4),
    friction: 0.2,
    bounce: 0.65,
    colors: ["#aeeeff", "#00a6ed", "#075981"],
  },
  Block: {
    shape: () => new Box(0.45, 0.45),
    friction: 0.55,
    bounce: 0.15,
    colors: ["#fff1b8", "#ffb400", "#88530a"],
  },
  Wedge: {
    shape: () =>
      new Polygon([Vec2(-0.4, -0.267), Vec2(0.8, -0.267), Vec2(-0.4, 0.533)]),
    friction: 0.65,
    bounce: 0.1,
    colors: ["#ffd1a2", "#f6511d", "#762b1c"],
  },
};
export class Room {
  world = new World(Vec2(0, -9.81));
  ground = this.world.createBody();
  bodies = [];
  angle = 180;
  strength = 1;
  wire = false;
  selected = 0;
  joint = null;
  time = 0;
  accum = 0;
  constructor() {
    for (const [x, y, hx, hy] of [
      [6, -0.1, 6.2, 0.1],
      [6, 8.1, 6.2, 0.1],
      [-0.1, 4, 0.1, 4],
      [12.1, 4, 0.1, 4],
    ])
      this.ground.createFixture(new Box(hx, hy, Vec2(x, y), 0));
    this.add("Puck", 2.6, 4);
    this.add("Block", 5.9, 3.6);
    this.add("Wedge", 9.4, 4);
    this.selected = 0;
  }
  add(kind, x?, y?) {
    if (this.bodies.length >= 30) return "The chamber holds 30 bodies.";
    if (x === undefined) {
      outer: for (let yy = 6.7; yy >= 1; yy -= 1.4)
        for (let xx = 1; xx <= 11; xx += 1.6) {
          if (
            this.bodies.every(
              (b) => Vec2.distance(b.getPosition(), Vec2(xx, yy)) > 1.8,
            )
          ) {
            x = xx;
            y = yy;
            break outer;
          }
        }
    }
    if (x === undefined) return "No free space for another body.";
    const p = profiles[kind],
      b = this.world.createDynamicBody({
        position: Vec2(x, y),
        bullet: true,
        userData: kind,
      });
    b.createFixture(p.shape(), {
      density: 1,
      friction: p.friction,
      restitution: p.bounce,
    });
    this.selected = this.bodies.push(b) - 1;
    return kind + " added.";
  }
  gravity() {
    let a = (this.angle * Math.PI) / 180;
    this.world.setGravity(
      Vec2(
        Math.sin(a) * 9.81 * this.strength,
        Math.cos(a) * 9.81 * this.strength,
      ),
    );
    this.bodies.forEach((b) => b.setAwake(true));
  }
  step(dt) {
    this.accum = Math.min(8 / 120, this.accum + dt);
    while (this.accum >= 1 / 120) {
      this.world.step(1 / 120);
      this.accum -= 1 / 120;
      this.time += 1 / 120;
    }
  }
  grab(p) {
    this.release();
    let i = this.bodies.findLastIndex((b) => b.getFixtureList().testPoint(p));
    if (i < 0) return;
    this.selected = i;
    const b = this.bodies[i];
    b.setAwake(true);
    this.joint = this.world.createJoint(
      new MouseJoint({ maxForce: b.getMass() * 1100 }, this.ground, b, p),
    );
  }
  move(p) {
    this.joint?.setTarget(p);
  }
  release() {
    if (this.joint) {
      let b = this.bodies[this.selected],
        v = b.getLinearVelocity(),
        speed = v.length();
      if (speed > 12) b.setLinearVelocity(Vec2.mul(12 / speed, v));
      this.world.destroyJoint(this.joint);
      this.joint = null;
    }
  }
  nudge(x, y) {
    let b = this.bodies[this.selected];
    b.applyLinearImpulse(
      Vec2(x * b.getMass() * 2.2, y * b.getMass() * 2.2),
      b.getWorldCenter(),
      true,
    );
  }
}
function path(c, kind, s) {
  c.beginPath();
  if (kind === "Puck") c.arc(0, 0, 0.4 * s, 0, 2 * Math.PI);
  else if (kind === "Block") c.rect(-0.45 * s, -0.45 * s, 0.9 * s, 0.9 * s);
  else {
    c.moveTo(-0.4 * s, 0.267 * s);
    c.lineTo(0.8 * s, 0.267 * s);
    c.lineTo(-0.4 * s, -0.533 * s);
    c.closePath();
  }
}
export function roomGeometry(w, h) {
  let s = Math.min((w - 32) / 12, (h - 42) / 8);
  return { s, x: (w - 12 * s) / 2, y: (h + 8 * s) / 2 };
}
export function drawRoom(c, w, h, r) {
  const { s, x, y } = roomGeometry(w, h);
  const right = x + 12 * s,
    top = y - 8 * s;
  let bg = c.createLinearGradient(0, top, w, y);
  bg.addColorStop(0, "#103459b3");
  bg.addColorStop(0.6, "#081e34a8");
  bg.addColorStop(1, "#0d2c54bb");
  c.fillStyle = bg;
  c.fillRect(x, top, 12 * s, 8 * s);
  c.strokeStyle = "#00a6ed48";
  c.lineWidth = 0.65;
  c.beginPath();
  for (let i = 0; i <= 12; i++) {
    c.moveTo(x + i * s, top);
    c.lineTo(x + i * s, y);
  }
  for (let i = 0; i <= 8; i++) {
    c.moveTo(x, top + i * s);
    c.lineTo(right, top + i * s);
  }
  c.stroke();
  c.fillStyle = "#8cceeb77";
  for (let i = 0.5; i < 12; i++)
    for (let j = 0.5; j < 8; j++) c.fillRect(x + i * s, y - j * s, 1.4, 1.4);
  c.strokeStyle = "#00a6ed77";
  c.strokeRect(x, top, 12 * s, 8 * s);
  c.lineWidth = 2;
  c.strokeStyle = "#00a6ed";
  for (let [px, py, dx, dy] of [
    [x, y, 1, -1],
    [right, y, -1, -1],
    [x, top, 1, 1],
    [right, top, -1, 1],
  ]) {
    c.beginPath();
    c.moveTo(px + dx * 12, py);
    c.lineTo(px, py);
    c.lineTo(px, py + dy * 12);
    c.stroke();
  }
  c.strokeStyle = "#5fbcea99";
  c.lineWidth = 1;
  c.beginPath();
  for (let quarter = 1; quarter < 48; quarter++) {
    const tickX = x + (quarter * s) / 4;
    const tickLength = quarter % 4 === 0 ? 7 : 3;
    c.moveTo(tickX, top);
    c.lineTo(tickX, top + tickLength);
    c.moveTo(tickX, y);
    c.lineTo(tickX, y - tickLength);
  }
  c.stroke();
  const arrowX = right - 34,
    arrowY = top + 38;
  c.save();
  c.translate(arrowX, arrowY);
  c.rotate((r.angle * Math.PI) / 180);
  c.strokeStyle = "#7fb800";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, 12);
  c.lineTo(0, -12);
  c.lineTo(-5, -6);
  c.moveTo(0, -12);
  c.lineTo(5, -6);
  c.stroke();
  c.restore();
  r.bodies.forEach((b, i) => {
    let p = b.getPosition(),
      kind = b.getUserData(),
      color = profiles[kind].colors;
    c.save();
    c.translate(x + p.x * s, y - p.y * s);
    c.rotate(-b.getAngle());
    path(c, kind, s);
    if (!r.wire) {
      let g = c.createLinearGradient(-s * 0.4, -s * 0.5, s * 0.4, s * 0.5);
      color.forEach((v, k) => g.addColorStop(k * 0.5, v));
      c.fillStyle = g;
      c.shadowColor = "#0009";
      c.shadowBlur = 9;
      c.shadowOffsetY = 4;
      c.fill();
      c.shadowBlur = 0;
      c.shadowOffsetY = 0;
      c.strokeStyle = color[0];
      c.lineWidth = 1.4;
      c.stroke();
      c.scale(0.8, 0.8);
      path(c, kind, s);
      c.strokeStyle = "#ffffff59";
      c.lineWidth = 1;
      c.stroke();
    } else {
      c.strokeStyle = color[0];
      c.stroke();
      c.fillStyle = "#fff";
      c.fillRect(-2, -2, 4, 4);
    }
    c.restore();
    if (i === r.selected) {
      c.fillStyle = "#b6e7ff";
      c.font = "11px Consolas,monospace";
      c.textAlign = "center";
      c.fillText(
        kind.toUpperCase(),
        Math.min(right - 24, Math.max(x + 24, x + p.x * s)),
        Math.max(top + 16, y - p.y * s - 0.72 * s),
      );
      c.textAlign = "left";
    }
  });
}
