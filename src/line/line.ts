// The line itself: one SVG path of 900 points. A picture is reached by moving
// every point to its new place, and a pluck is a wave that runs through the
// points on top of that. It only asks for frames while something moves.
import { drawings, LIFE, LIVING, spread, type Drawing, type Point } from "./shapes";

export const POINTS = 900;
/** Points kept for the flat run on each side of a picture. */
const LEAD = 60;
/** Seconds for one point to travel, and how long the last point waits. */
const TRAVEL = 0.85;
const STAGGER = 0.35;

const ease = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Fills `out` with where every point should be, in pixels. */
export interface Shape {
  (line: Line, out: Float32Array): void;
  /** It keeps moving for a while once it is there. */
  alive?: boolean;
}

export const flat: Shape = ({ width, ground }, out) =>
  spread([[-4, ground], [width + 4, ground]], POINTS, out, 0);

/** Lays a stroke out with a flat run before it, and after it unless it ends in the air. */
export function lay(stroke: Point[], line: Line, out: Float32Array, landed = true) {
  const tail = landed ? LEAD : 0;
  spread([[-4, line.ground], stroke[0]], LEAD, out, 0);
  spread(stroke, POINTS - LEAD - tail, out, LEAD);
  if (landed) spread([stroke[stroke.length - 1], [line.width + 4, line.ground]], tail, out, POINTS - tail);
}

const pictures = new Map<Drawing, Shape>();
/** The same drawing always gives the same Shape, so shapes can be compared. */
export function picture(name: Drawing): Shape {
  let shape = pictures.get(name);
  if (!shape) {
    shape = (line, out) => {
      const { scale, left } = line.box();
      const stroke = drawings[name](line.age).map(([x, y]): Point => [left + x * scale, line.ground + y * scale]);
      lay(stroke, line, out, name !== "plane");
    };
    shape.alive = LIVING.has(name);
    pictures.set(name, shape);
  }
  return shape;
}

/** True when a title and a drawing fit side by side: on a computer, or a phone on its side. */
export const isWide = ({ width, ground }: { width: number; ground: number }) => width >= 900 || width > ground * 1.9;

export class Line {
  width = 1;
  /** y of the flat line, in pixels from the top of the stage. */
  ground = 1;
  shape: Shape = flat;
  /** Seconds since the shape arrived. */
  age = 0;
  /** Runs with every frame. Return true to ask for another one. */
  onFrame: ((dt: number) => boolean) | null = null;

  private now = new Float32Array(POINTS * 2);
  private from = new Float32Array(POINTS * 2);
  private to = new Float32Array(POINTS * 2);
  private wave = new Float32Array(POINTS);
  private speed = new Float32Array(POINTS);
  private hold: { point: number; depth: number } | null = null;
  private started = -1;
  private last = 0;
  private raf = 0;

  constructor(
    private path: SVGPathElement,
    private still: boolean,
  ) {}

  /** Fits the line to a new stage. The next show() or refresh() uses it. */
  fit(width: number, ground: number) {
    this.width = width;
    this.ground = ground;
  }

  /** Eases every point into a new shape. */
  show(shape: Shape) {
    this.shape = shape;
    this.age = 0;
    this.from.set(this.now);
    shape(this, this.to);
    if (this.still) this.now.set(this.to);
    else this.started = performance.now();
    this.wake();
  }

  /** Works the current shape out again, at once unless it is still easing in. */
  refresh() {
    this.shape(this, this.to);
    if (this.started < 0) this.now.set(this.to);
    this.wake();
  }

  /** Drops any easing and wave and shows the shape as it is. */
  settle() {
    this.started = -1;
    this.wave.fill(0);
    this.speed.fill(0);
    this.refresh();
  }

  /** y of the shape at x, without the wave. Only for shapes that run left to right. */
  heightAt(x: number) {
    let i = 0;
    while (i < POINTS - 1 && this.to[i * 2] < x) i++;
    return this.to[i * 2 + 1];
  }

  /** Size and left edge of the space a picture is drawn in. */
  box() {
    const wide = isWide(this);
    const room = this.ground - (wide ? 56 : this.width * 0.27 + 48);
    const scale = Math.min(room, this.width * (wide ? 0.36 : 0.82)) / 300;
    return { scale, left: wide ? this.width * 0.93 - 300 * scale : (this.width - 300 * scale) / 2 };
  }

  pluck(x: number, depth: number) {
    if (!this.still) this.push(x, depth, 38);
  }

  /** Adds a bump of `reach` points on each side of x to the wave. */
  push(x: number, depth: number, reach: number) {
    const at = this.pointAt(x);
    for (let i = -reach; i <= reach; i++) {
      const p = at + i;
      if (p > 0 && p < POINTS - 1) this.wave[p] += depth * Math.cos(((i / reach) * Math.PI) / 2) ** 2;
    }
    this.wake();
  }

  grab(x: number) {
    this.hold = { point: clamp(this.pointAt(x), 20, POINTS - 21), depth: 0 };
    this.wake();
  }

  pull(depth: number) {
    if (!this.hold) return;
    this.hold.depth = depth;
    this.wake();
  }

  release() {
    this.hold = null;
    this.wake();
  }

  get held() {
    return this.hold !== null;
  }

  /** How far the wave lifts the line at x, and how fast it is moving there. */
  at(x: number) {
    const p = this.pointAt(x);
    return { offset: this.wave[p], speed: this.speed[p] };
  }

  wake() {
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private pointAt(x: number) {
    return clamp(Math.round((x / this.width) * POINTS), 1, POINTS - 2);
  }

  private frame = (time: number) => {
    const dt = clamp(time - this.last, 1, 40);
    this.last = time;
    const morphing = this.stepMorph(time);
    const living = !morphing && this.stepLife(dt);
    const waving = this.stepWave(dt);
    const more = this.onFrame?.(dt) ?? false;
    this.paint();
    this.raf = morphing || living || waving || more ? requestAnimationFrame(this.frame) : 0;
  };

  private stepMorph(time: number) {
    if (this.started < 0) return false;
    const { now, from, to } = this;
    const t = Math.max(0, time - this.started) / 1000;
    for (let i = 0; i < POINTS; i++) {
      const k = ease(clamp((t - (i / POINTS) * STAGGER) / TRAVEL, 0, 1));
      now[i * 2] = from[i * 2] + (to[i * 2] - from[i * 2]) * k;
      now[i * 2 + 1] = from[i * 2 + 1] + (to[i * 2 + 1] - from[i * 2 + 1]) * k;
    }
    if (t < TRAVEL + STAGGER) return true;
    this.started = -1;
    return false;
  }

  private stepLife(dt: number) {
    if (!this.shape.alive || this.still || this.age >= LIFE) return false;
    this.age = Math.min(LIFE, this.age + dt / 1000);
    this.shape(this, this.to);
    this.now.set(this.to);
    return this.age < LIFE;
  }

  private stepWave(dt: number) {
    const { wave, speed, hold } = this;
    const end = POINTS - 1;
    if (hold) {
      for (let i = 1; i < end; i++) {
        wave[i] = hold.depth * (i < hold.point ? i / hold.point : (end - i) / (end - hold.point));
        speed[i] = 0;
      }
      return true;
    }
    for (let n = Math.round(dt * 2.8); n > 0; n--) {
      for (let i = 1; i < end; i++) speed[i] = (speed[i] + 0.8 * (wave[i - 1] + wave[i + 1] - 2 * wave[i])) * 0.9988;
      for (let i = 1; i < end; i++) wave[i] += speed[i];
    }
    let peak = 0;
    for (let i = 0; i < POINTS; i++) peak = Math.max(peak, Math.abs(wave[i]));
    if (peak >= 0.2) return true;
    wave.fill(0);
    speed.fill(0);
    return false;
  }

  private paint() {
    const { now, wave } = this;
    let d = "";
    for (let i = 0; i < POINTS; i++) {
      d += `${i ? "L" : "M"}${now[i * 2].toFixed(1)} ${(now[i * 2 + 1] + wave[i]).toFixed(1)}`;
    }
    this.path.setAttribute("d", d);
  }
}
