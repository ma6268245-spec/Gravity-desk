# Gravity Desk

**An interactive physics lab in your browser.** Change the direction of gravity, explore the Solar System, and launch a probe past Jupiter. Each mode lets you make a prediction, change a setting, and watch the result.

[**Launch the live demo**](https://gravity-desk.vercel.app/) · [Open Solar System](https://gravity-desk.vercel.app/#solar)

![Gravity Room with the gravity dial, object tray, and live speed readout](screenshots/gravity-room.png)

## What you can do

| Mode | Try it |
| --- | --- |
| **Gravity Room** | Add and throw objects, change the direction or strength of gravity, and switch to wireframe to inspect collision shapes. |
| **Solar System** | Explore the Sun and eight planets, follow a body, and switch between the compressed **Overview** and linear **True Distance** views. |
| **Probe launches** | Set a heading and speed, adjust simulation time, and compare the probe trajectory with its straight-line reference. The **Jupiter flyby** preset gives you a repeatable starting point. |

## Use cases

- **Classroom demonstration.** Ask students which wall an object will reach after gravity rotates. Turn the dial and compare the result with their prediction.
- **Independent orbit exploration.** Follow Neptune, switch to True Distance, and zoom out to see the relative spacing of the inner and outer planets.
- **Flyby experiment.** Run the Jupiter preset twice. Change only the launch heading on the second run, then compare the bend in the trajectory and the closest approach.

## Screenshots

### Jupiter flyby

The solid blue trail shows the simulated trajectory. The dashed line shows where the probe would travel at its initial velocity without acceleration.

![Jupiter flyby with the probe trajectory, launch controls, and closest approach readout](screenshots/jupiter-flyby.png)

### Mobile Solar System

<img src="screenshots/solar-system-mobile.png" alt="Solar System on a phone with the orbit map and Controls shortcut" width="340">

## How it works

Gravity Room uses the Planck rigid-body solver at 120 Hz. The Solar System uses an adaptive velocity Verlet integrator for the probe and prescribed circular, coplanar orbits for the planets. Overview and True Distance render the same simulation state at different visual scales. The orbital approximation is designed for repeatable learning experiments. [NASA JPL gravitational parameters](https://ssd.jpl.nasa.gov/astro_par.html) · [NASA JPL orbital elements](https://ssd.jpl.nasa.gov/planets/approx_pos.html)

**Stack** · TypeScript · Vite · Canvas 2D · Planck · Vercel

## Run locally

Use Node.js 24 or later.

```sh
npm ci
npm run dev
```

Run the simulation tests with `npm test` and build the production site with `npm run build`. The tests cover inverse-square gravity, orbit stability, impact handling, flyby convergence, and reference-path projection.

Vercel builds the repository root as a Vite project and serves `dist/`. The simulator runs in the browser and requires no environment variables.
