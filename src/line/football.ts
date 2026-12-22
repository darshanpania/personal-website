// Keepie-uppie: the drawn ball comes loose, the line goes flat under it, and
// every tap keeps the ball in the air. The ball rides and bounces off the
// line's own wave.
import { flat, isWide, type Line } from "./line";
import { drawings } from "./shapes";
import type { StringSound } from "./sound";

const GRAVITY = 0.0021;

interface Ball {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  angle: number;
  taps: number;
  best: number;
}

export class Football {
  private ball: Ball | null = null;

  constructor(
    private line: Line,
    private button: HTMLButtonElement,
    private score: HTMLElement,
    private sound: StringSound,
  ) {
    const outline = drawings.ball().map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");
    button.innerHTML = `<svg viewBox="30 -240 240 244" aria-hidden="true"><path d="M${outline}"/></svg>`;
  }

  /** Takes over from the drawn ball, in the same spot and at the same size. */
  start() {
    const { scale, left } = this.line.box();
    this.ball = {
      x: left + 150 * scale,
      y: this.line.ground - 118 * scale,
      r: 118 * scale,
      vx: 0.06,
      vy: -0.5,
      angle: 0,
      taps: 0,
      best: 0,
    };
    this.line.onFrame = this.step;
    this.button.hidden = false;
    this.say();
    this.line.show(flat);
  }

  /** Puts the ball away and returns the best run of taps. */
  stop() {
    const best = this.ball?.best ?? 0;
    this.ball = null;
    this.line.onFrame = null;
    this.button.hidden = true;
    this.say();
    return best;
  }

  /** Kicks the ball away from x. Without x it goes straight up. */
  kick(x?: number) {
    const ball = this.ball;
    if (!ball) return;
    const side = x === undefined ? 0 : (ball.x - x) / ball.r;
    ball.vy = -(1 + Math.random() * 0.16);
    ball.vx = Math.max(-0.34, Math.min(0.34, side * 0.3 + (Math.random() - 0.5) * 0.08));
    ball.taps++;
    ball.best = Math.max(ball.best, ball.taps);
    this.say();
    this.sound.play(ball.x / this.line.width, 50);
    this.line.wake();
  }

  private say() {
    const ball = this.ball;
    this.score.textContent = !ball
      ? ""
      : ball.best
        ? `In the air: ${ball.taps}. Best: ${ball.best}.`
        : "Tap the ball to keep it off the line.";
  }

  private step = (dt: number) => {
    const { line, ball } = this;
    if (!ball) return false;
    ball.r += ((isWide(line.width) ? 48 : 40) - ball.r) * Math.min(1, dt / 140);
    ball.vy += GRAVITY * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.angle += ((ball.vx * dt) / ball.r) * 57;

    if (ball.x < ball.r) {
      ball.x = ball.r;
      ball.vx = Math.abs(ball.vx) * 0.8;
    } else if (ball.x > line.width - ball.r) {
      ball.x = line.width - ball.r;
      ball.vx = -Math.abs(ball.vx) * 0.8;
    }
    if (ball.y < ball.r) {
      ball.y = ball.r;
      ball.vy = Math.abs(ball.vy) * 0.4;
    }

    const under = line.at(ball.x);
    const floor = line.ground + under.offset - ball.r;
    if (ball.y >= floor) {
      const impact = ball.vy;
      const bounces = impact > 0.14;
      ball.y = floor;
      if (bounces && !line.held) {
        line.push(ball.x, impact * 20, 46);
        this.sound.play(ball.x / line.width, impact * 24);
        if (ball.taps) {
          ball.taps = 0;
          this.say();
        }
      }
      ball.vy = Math.max(-1.35, Math.min(bounces ? -impact * 0.6 : 0, under.speed * 2.4));
      ball.vx *= 0.93;
    }

    const { style } = this.button;
    style.width = style.height = `${ball.r * 2}px`;
    style.transform = `translate(${ball.x - ball.r}px, ${ball.y - ball.r}px) rotate(${ball.angle}deg)`;
    return ball.y < floor - 1 || Math.abs(ball.vy) >= 0.02 || Math.abs(ball.vx) >= 0.004;
  };
}
