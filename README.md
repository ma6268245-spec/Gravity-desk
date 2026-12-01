# Gravity Desk

Gravity Desk is an interactive physics lab in the browser. Gravity Room lets you change the direction and strength of gravity. Solar System lets you explore eight planets, launch probes, and compare a simulated Jupiter flyby with straight-line motion.

## Run locally

Use Node.js 24 or later.

```sh
npm ci
npm run dev
npm test
npm run build
```

## Deploy

Import the repository in Vercel as a Vite project. Use the repository root, `npm run build` as the build command, and `dist` as the output directory. The simulator runs in the browser and requires no environment variables.
