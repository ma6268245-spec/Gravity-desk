import { bodies, state } from "./catalog.ts";
export function jupiterSetup() {
  const i = 5,
    b = bodies[i],
    k = state(b, 0),
    r = b.radius,
    angle = b.phase;
  const radial = { x: Math.cos(angle), y: Math.sin(angle) },
    tangent = { x: -radial.y, y: radial.x };
  return {
    i,
    t: 0,
    x: k.x + r * (-12 * tangent.x + 4 * radial.x),
    y: k.y + r * (-12 * tangent.y + 4 * radial.y),
    heading: ((angle * 180) / Math.PI + 90 + 360) % 360,
    speed: 20,
    span: 32 * r,
    fly: true,
  };
}
