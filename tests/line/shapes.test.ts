import { describe, expect, it } from "vitest";
import { drawings, LIFE, NAMES, spread, type Point } from "../../src/line/shapes";

describe("drawings", () => {
  it.each(NAMES)("%s starts on the ground and stays about inside its 300 px box", (name) => {
    for (const t of [0, 1, LIFE]) {
      const points = drawings[name](t);
      expect(points[0][1]).toBeCloseTo(0, 0);
      for (const [x, y] of points) {
        expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
        // The plane's trail comes in from the left; the sound wave dips under the ground.
        expect(x).toBeGreaterThan(name === "plane" ? -61 : -1);
        expect(x).toBeLessThan(320);
        expect(y).toBeGreaterThan(-330);
        expect(y).toBeLessThan(20);
      }
    }
  });

  it.each(NAMES.filter((n) => n !== "plane"))("%s lands on the ground again", (name) => {
    const points = drawings[name]();
    expect(points[points.length - 1][1]).toBeCloseTo(0, 0);
  });
});

describe("spread", () => {
  it("keeps the ends and puts the points at even distances", () => {
    const path: Point[] = [[0, 0], [10, 0], [10, 30]];
    const out = new Float32Array(10);
    spread(path, 5, out, 0);
    expect([...out]).toEqual([0, 0, 10, 0, 10, 10, 10, 20, 10, 30]);
  });

  it("writes only its own part of the array", () => {
    const out = new Float32Array(8).fill(7);
    spread([[0, 0], [1, 0]], 2, out, 1);
    expect([...out]).toEqual([7, 7, 0, 0, 1, 0, 7, 7]);
  });
});
