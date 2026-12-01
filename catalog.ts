// Dataset v1 · 2026-11-30. Units are km, km³/s², AU and degrees.
// JPL Table 1 J2000 semimajor axis and mean longitude, including EMB for Earth:
// https://ssd.jpl.nasa.gov/planets/approx_pos.html
// Rounded mean radii: https://ssd.jpl.nasa.gov/planets/phys_par.html
// Sun nominal radius: IAU B3 (2015). GM: https://ssd.jpl.nasa.gov/astro_par.html
// Mars and the four giant planets use system GM as a single central source.
export const AU = 149597870.7;
export const bodies = [
  ["Sun", 695700, 132712440041.27942, 0, 0, "#ffb400"],
  ["Mercury", 2439.4, 22031.868551, 0.38709927, 252.250324, "#b5a69e"],
  ["Venus", 6051.8, 324858.592, 0.72333566, 181.9791, "#f1c387"],
  ["Earth", 6371, 398600.435507, 1.00000261, 100.464572, "#00a6ed"],
  ["Mars", 3389.5, 42828.375816, 1.52371034, -4.55343, "#f6511d"],
  ["Jupiter", 69911, 126712764.1, 5.202887, 34.39644, "#dba988"],
  ["Saturn", 58232, 37940584.8418, 9.536676, 49.954244, "#e0cb93"],
  ["Uranus", 25362, 5794556.4, 19.189165, 313.2381, "#a1d9d3"],
  ["Neptune", 24622, 6836527.10058, 30.069923, -55.12003, "#8faaf6"],
].map(([name, radius, mu, a, lon, color]) => ({
  name: String(name),
  radius: Number(radius),
  mu: Number(mu),
  a: Number(a) * AU,
  phase: (Number(lon) * Math.PI) / 180,
  color: String(color),
}));
export function state(b, t) {
  if (!b.a) return { x: 0, y: 0, vx: 0, vy: 0 };
  const rate = Math.sqrt(bodies[0].mu / b.a ** 3),
    angle = b.phase + t * rate,
    x = b.a * Math.cos(angle),
    y = b.a * Math.sin(angle);
  return { x, y, vx: -rate * y, vy: rate * x };
}
export function project(p, linear) {
  let r = Math.hypot(p.x, p.y) / AU,
    k = linear || !r ? 1 : Math.log1p(r) / r;
  return { x: (p.x / AU) * k, y: (p.y / AU) * k };
}
