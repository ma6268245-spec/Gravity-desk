import { AU, bodies, state, project } from "./catalog.ts";
import { experiment } from "./experiment.ts";
export function solarMode({ el, hint, pause, meters, canvas }) {
  let t = 0,
    idx = 3,
    rate = 86400,
    linear = false,
    follow = false,
    span = 8,
    center = { x: 0, y: 0 },
    W = 700,
    H = 450,
    pointers = new Map(),
    start = null,
    moved = false,
    pinch = 0;
  const pos = () => state(bodies[idx], t),
    scale = () => Math.min(W, H) / span;
  function screen(p) {
    let v = project(p, linear);
    return {
      x: W / 2 + (v.x - center.x) * scale(),
      y: H / 2 - (v.y - center.y) * scale(),
    };
  }
  function fit() {
    follow = false;
    span = linear ? 72 : 8;
    center = { x: 0, y: 0 };
    sync();
  }
  function zoom(f, p = { x: W / 2, y: H / 2 }) {
    let old = scale();
    span = Math.min(180, Math.max(1e-6, span / f));
    if (!follow) {
      center.x += (p.x - W / 2) * (1 / old - 1 / scale());
      center.y -= (p.y - H / 2) * (1 / old - 1 / scale());
    }
  }
  function select(i) {
    idx = i;
    follow = true;
    center = project(pos(), linear);
    sync();
  }
  function closeup(i, km) {
    idx = i;
    linear = true;
    follow = true;
    span = km / AU;
    center = project(pos(), true);
    sync();
  }
  const exp = experiment({
    el,
    hint,
    pause,
    screen,
    closeup,
    time: () => t,
    setTime: (v) => (t = v),
    index: () => idx,
    rate: (v) => {
      rate = v;
      sync();
    },
    linear: () => linear,
    scale: () => scale(),
    sync: () => sync(),
  });
  function sync() {
    if (!el("projection")) return;
    el("projection").value = linear ? "linear" : "overview";
    el("planet").value = idx;
    el("rate").value = rate;
    el("viewTag").textContent = linear
      ? "TRUE DISTANCE · MARKERS ENLARGED"
      : "COMPRESSED DISTANCE · MARKERS ENLARGED";
    el("follow").setAttribute("aria-pressed", String(follow));
    el("follow").classList.toggle("pressed", follow);
    el("radius").textContent = bodies[idx].radius.toLocaleString() + " km";
  }
  function panel() {
    el("panel").innerHTML =
      '<section class="panelCard"><h2>Orbit map</h2><label class="label" for="projection">Distance scale</label><select id="projection"><option value="overview">Overview</option><option value="linear">True Distance</option></select><div class="actions row"><button id="out" aria-label="Zoom out">−</button><button id="in" aria-label="Zoom in">+</button><button id="fit">Fit system</button></div></section><section class="panelCard"><h2>Body inspector</h2><label class="label" for="planet">Celestial body</label><select id="planet">' +
      bodies
        .map((b, i) => '<option value="' + i + '">' + b.name + "</option>")
        .join("") +
      '</select><div class="row"><span>Mean radius</span><output id="radius"></output></div><button id="follow">Follow body</button></section><section class="panelCard"><label for="rate">Simulation speed</label><select id="rate"><option value="60">1 minute / second</option><option value="3600">1 hour / second</option><option value="86400">1 day / second</option></select></section>' +
      exp.html;
    el("projection").onchange = (e) => {
      linear = e.target.value === "linear";
      fit();
    };
    el("planet").onchange = (e) => select(+e.target.value);
    el("follow").onclick = () => {
      follow = !follow;
      sync();
    };
    el("fit").onclick = fit;
    el("out").onclick = () => zoom(0.67);
    el("in").onclick = () => zoom(1.5);
    el("rate").onchange = (e) => (rate = +e.target.value);
    exp.bind();
    sync();
    hint("Select a planet to follow it. Drag the map to pan.");
  }
  function draw(c, w, h) {
    W = w;
    H = h;
    if (follow) center = project(pos(), linear);
    const sun = screen({ x: 0, y: 0 });
    c.strokeStyle = "#70bcdc52";
    c.lineWidth = 1;
    for (const b of bodies.slice(1)) {
      let r = (linear ? b.a / AU : Math.log1p(b.a / AU)) * scale();
      if (r > 1e5) continue;
      c.beginPath();
      c.arc(sun.x, sun.y, r, 0, Math.PI * 2);
      c.stroke();
    }
    const labels = [];
    for (const [i, b] of bodies.entries()) {
      const k = screen(state(b, t)),
        r = Math.max(
          i === 0 ? (linear ? 9 : 14) : i === 5 ? 8 : 4.5,
          linear ? (b.radius / AU) * scale() : 0,
        );
      if (k.x + r < 0 || k.x - r > w || k.y + r < 0 || k.y - r > h) continue;
      const light = c.createRadialGradient(
        k.x - r * 0.36,
        k.y - r * 0.42,
        0,
        k.x,
        k.y,
        r * 1.15,
      );
      light.addColorStop(0, i === 0 ? "#fff6c5" : b.color);
      light.addColorStop(0.55, b.color);
      light.addColorStop(1, i === 0 ? "#f6511d" : "#08192d");
      c.fillStyle = light;
      if (i === 0) {
        c.shadowColor = "#ffb400";
        c.shadowBlur = 24;
      }
      c.beginPath();
      c.arc(k.x, k.y, r, 0, 2 * Math.PI);
      c.fill();
      c.shadowBlur = 0;
      if (i === 0) {
        const halo = c.createRadialGradient(k.x, k.y, r, k.x, k.y, r * 3.2);
        halo.addColorStop(0, "#ffb40073");
        halo.addColorStop(0.3, "#f6511d28");
        halo.addColorStop(1, "#f6511d00");
        c.fillStyle = halo;
        c.beginPath();
        c.arc(k.x, k.y, r * 3.2, 0, Math.PI * 2);
        c.arc(k.x, k.y, r, 0, Math.PI * 2, true);
        c.fill();
      }
      if (b.name === "Jupiter") {
        c.save();
        c.beginPath();
        c.arc(k.x, k.y, r, 0, Math.PI * 2);
        c.clip();
        c.translate(k.x, k.y);
        c.rotate(0.12);
        for (const latitude of [-0.58, -0.22, 0.25, 0.62]) {
          c.fillStyle = latitude > 0 ? "#78482f80" : "#ffe1aa66";
          c.fillRect(-r, latitude * r, 2 * r, 0.14 * r);
        }
        c.restore();
      }
      if (b.name === "Saturn") {
        c.beginPath();
        c.ellipse(k.x, k.y, r * 1.7, r * 0.45, -0.36, 0, 2 * Math.PI);
        c.strokeStyle = "#ffcc77";
        c.stroke();
      }
      if (i === idx) {
        c.strokeStyle = "#00a6ed";
        c.beginPath();
        c.arc(k.x, k.y, r + 4, 0, 2 * Math.PI);
        c.stroke();
      }
      c.fillStyle = "#d4e9f8";
      c.font = "12px system-ui";
      const lx = k.x + r + 5;
      let ly = k.y - 5;
      while (
        labels.some((l) => Math.abs(l.x - lx) < 60 && Math.abs(l.y - ly) < 14)
      )
        ly += 15;
      labels.push({ x: lx, y: ly });
      if (ly > k.y + 9) {
        c.strokeStyle = "#777d8d";
        c.beginPath();
        c.moveTo(k.x + 3, k.y + 2);
        c.lineTo(lx, ly - 4);
        c.stroke();
      }
      c.fillText(b.name, lx, ly);
    }
    if (linear) {
      const km = (100 / scale()) * AU,
        unit = 10 ** Math.floor(Math.log10(km)),
        len = Math.floor(km / unit) * unit,
        px = (len / AU) * scale();
      c.fillStyle = "#ddd";
      c.fillRect(16, h - 18, px, 1.5);
      c.font = "11px Consolas";
      c.fillText(
        len > AU * 0.05
          ? (len / AU).toPrecision(2) + " AU"
          : Math.round(len).toLocaleString() + " km",
        16,
        h - 24,
      );
    }
    exp.draw(c);
  }
  function down(p, id) {
    pointers.set(id, p);
    start = p;
    moved = false;
    if (pointers.size === 2) {
      let [a, b] = [...pointers.values()];
      pinch = Math.hypot(a.x - b.x, a.y - b.y);
    }
  }
  function move(p, id) {
    let old = pointers.get(id);
    if (!old) return;
    pointers.set(id, p);
    if (pointers.size === 2) {
      let [a, b] = [...pointers.values()],
        d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d && pinch) zoom(d / pinch);
      pinch = d;
      moved = true;
      return;
    }
    if (start && Math.hypot(p.x - start.x, p.y - start.y) > 3) moved = true;
    if (!moved || exp.aiming()) return;
    follow = false;
    center.x -= (p.x - old.x) / scale();
    center.y += (p.y - old.y) / scale();
    sync();
  }
  return {
    panel,
    draw,
    down,
    move,
    zoom,
    cancel() {
      pointers.clear();
      start = null;
    },
    up(p, id) {
      pointers.delete(id);
      if (start && moved && exp.gesture(start, p)) {
        start = null;
        return;
      }
      if (!moved) {
        let hit = bodies
          .map((b, i) => {
            let q = screen(state(b, t));
            return { i, d: Math.hypot(q.x - p.x, q.y - p.y) };
          })
          .sort((a, b) => a.d - b.d)[0];
        if (hit.d < 16) select(hit.i);
      }
      start = null;
    },
    reset() {
      t = 0;
      idx = 3;
      rate = 86400;
      linear = false;
      exp.reset();
      fit();
      panel();
    },
    isAiming: () => exp.aiming(),
    step(dt) {
      exp.advance(dt * rate);
    },
    readout() {
      meters([
        ["SIM TIME", (t / 86400).toFixed(3) + " d"],
        ["SUN DISTANCE", (bodies[idx].a / AU).toFixed(2) + " AU"],
        ["TARGET", bodies[idx].name],
      ]);
      exp.info();
    },
    help: '<p>Overview compresses distance. True Distance uses a linear scale. Orbit paths use circular, coplanar approximations. Markers enlarge small bodies for visibility.</p><p>The probe feels the gravity of the Sun and eight planets. Times are simulation elapsed time. Moons and atmospheric drag are omitted.</p><p>Data from <a href="https://ssd.jpl.nasa.gov/astro_par.html">NASA JPL Solar System Dynamics</a>.</p>',
  };
}
