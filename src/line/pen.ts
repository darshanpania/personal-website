// What the drawings are made with.
export type Point = [number, number];

export const TAU = Math.PI * 2;
/** The angle that points straight down: y grows toward the ground. */
export const DOWN = Math.PI / 2;

/** Points along an ellipse from angle a to angle b, tilted by `tilt`. */
export function arc(cx: number, cy: number, rx: number, ry: number, a: number, b: number, n = 60, tilt = 0): Point[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = a + ((b - a) * i) / n;
    const x = rx * Math.cos(t);
    const y = ry * Math.sin(t);
    return [cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt)];
  });
}

/** Points along a cubic Bezier curve. */
export function curve(p: Point, q: Point, r: Point, s: Point, n = 30): Point[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const u = 1 - t;
    const at = (k: 0 | 1) => u ** 3 * p[k] + 3 * u * u * t * q[k] + 3 * u * t * t * r[k] + t ** 3 * s[k];
    return [at(0), at(1)];
  });
}

export const reversed = (points: Point[]) => points.slice().reverse();

/** A smooth curve through all the points (Catmull-Rom). */
export function through(points: Point[], n = 12): Point[] {
  const at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))];
  const out: Point[] = [points[0]];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 1; j <= n; j++) {
      const t = j / n;
      const mix = (k: 0 | 1) =>
        0.5 *
        (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
      out.push([mix(0), mix(1)]);
    }
  }
  return out;
}

export const mirrored = (points: Point[], x = 150) => points.map(([px, y]): Point => [2 * x - px, y]);
/** Out along a stroke and back again. */
export const there = (points: Point[]) => [...points, ...reversed(points)];

/** Turns points by `angle` around (x, y). */
export const turned = (points: Point[], angle: number, x: number, y: number) =>
  points.map(([px, py]): Point => [
    x + (px - x) * Math.cos(angle) - (py - y) * Math.sin(angle),
    y + (px - x) * Math.sin(angle) + (py - y) * Math.cos(angle),
  ]);
