import test from "node:test";
import assert from "node:assert/strict";
import { AU, project } from "../catalog.ts";
import { drawReferenceLine } from "../experiment.ts";

test("the reference path follows the world line through either map projection", () => {
  for (const linear of [true, false]) {
    const points: { x: number; y: number }[] = [];
    const record = (x: number, y: number) => points.push({ x, y });
    const canvas = {
      beginPath() {},
      moveTo: record,
      lineTo: record,
      stroke() {},
    };
    function screen(p) {
      const q = project(p, linear);
      return { x: q.x * 1000, y: q.y * 1000 };
    }
    const at = (t) => ({ x: AU, y: 2 * AU * t });
    drawReferenceLine(canvas, at(0), at(1), screen, linear);
    assert.deepEqual(points[0], screen(at(0)));
    assert.deepEqual(points.at(-1), screen(at(1)));
    if (linear) assert.equal(points.length, 2);
    for (let i = 0; i <= 256; i++) {
      const p = screen(at(i / 256));
      const distance = Math.min(
        ...points.slice(1).map((b, n) => {
          const a = points[n],
            dx = b.x - a.x,
            dy = b.y - a.y;
          const u = Math.max(
            0,
            Math.min(
              1,
              ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy),
            ),
          );
          return Math.hypot(p.x - a.x - u * dx, p.y - a.y - u * dy);
        }),
      );
      assert.ok(
        distance < 0.25,
        "Reference path deviates by " + distance + " pixels",
      );
    }
  }
});
