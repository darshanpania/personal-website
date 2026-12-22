// Runs the line across the whole site. The element that holds it survives page
// changes, so there is one Line for the visit, and each page only tells it what
// to draw: `data-line` on the page's stage names a drawing, and a page with its
// own behaviour adds it with onRoom().
import { isDark, setDark } from "@/lib/theme";
import { track, trackLinks } from "@/lib/track";
import { flat, Line, picture, type Shape } from "./line";
import { isDrawing } from "./shapes";
import { StringSound } from "./sound";

export const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const sound = new StringSound();

export interface Stage {
  line: Line;
  /** The page's own section above and around the line. */
  el: HTMLElement;
  /** Ends when the visitor leaves the page. */
  signal: AbortSignal;
  /** True when the visitor came from another page of the site. */
  arrived: boolean;
  show(shape: Shape): void;
  /** Plucks the line and plays the note for that spot. */
  pluck(x: number, depth: number): void;
  /** Called after the stage has a new size. */
  onResize(fn: () => void): void;
}

type Enter = (stage: Stage) => void;
const rooms = new Map<string, Enter>();
let line: Line | null = null;
let visit: { stage: Stage; end: AbortController; entered: boolean } | null = null;

const $ = <T extends Element>(selector: string) => document.querySelector<T>(selector);
const room = () => document.documentElement.dataset.room ?? "";

export function onRoom(name: string, enter: Enter) {
  rooms.set(name, enter);
  enterRoom();
}

function enterRoom() {
  const enter = rooms.get(room());
  if (!visit || visit.entered || !enter) return;
  visit.entered = true;
  enter(visit.stage);
}

function begin(arrived: boolean) {
  const el = $<HTMLElement>(".stage");
  const above = $<HTMLElement>(".stage .above");
  const path = $<SVGPathElement>("#line path");
  const string = $<HTMLElement>("#line .string");
  if (!el || !above || !path || !string) return;

  const end = new AbortController();
  const resized: (() => void)[] = [];
  const isNew = !line;
  const theLine = (line ??= new Line(path, still));

  const measure = () => {
    theLine.fit(document.documentElement.clientWidth, above.offsetHeight);
    string.style.top = `${theLine.ground}px`;
  };

  const stage: Stage = {
    line: theLine,
    el,
    signal: end.signal,
    arrived,
    show(shape) {
      theLine.show(shape);
      string.hidden = shape !== flat;
    },
    pluck(x, depth) {
      theLine.pluck(x, depth);
      sound.play(x / theLine.width, depth);
    },
    onResize: (fn) => resized.push(fn),
  };

  measure();
  let { width, ground } = theLine;
  const watch = new ResizeObserver(() => {
    measure();
    if (theLine.width === width && theLine.ground === ground) return;
    ({ width, ground } = theLine);
    theLine.settle();
    for (const fn of resized) fn();
  });
  watch.observe(above);
  end.signal.addEventListener("abort", () => watch.disconnect());

  const drawing = el.dataset.line;
  const shape = isDrawing(drawing) ? picture(drawing) : flat;
  if (isNew) {
    stage.show(flat);
    theLine.settle();
    drawIn(path);
    if (shape !== flat) {
      const later = setTimeout(() => theLine.shape === flat && stage.show(shape), still ? 0 : 650);
      end.signal.addEventListener("abort", () => clearTimeout(later));
    }
  } else stage.show(shape);

  visit = { stage, end, entered: false };
  label();
  enterRoom();
}

/** The first line of the visit runs in from the left edge. */
function drawIn(path: SVGPathElement) {
  if (still) return;
  path.setAttribute("pathLength", "1");
  path.animate([{ strokeDasharray: "0 1" }, { strokeDasharray: "1 0" }], {
    duration: 1100,
    easing: "cubic-bezier(.6, 0, .1, 1)",
  }).onfinish = () => path.removeAttribute("pathLength");
}

/* ---- the two switches at the top ---- */

function label() {
  const button = $<HTMLButtonElement>("[data-sound]");
  if (button) {
    button.textContent = sound.on ? "Sound is on" : "Sound is off";
    button.setAttribute("aria-pressed", String(sound.on));
  }
  $("[data-dark]")?.setAttribute("aria-pressed", String(isDark()));
}

/** Where the next colour spreads from: the last tap, or the middle of the foot. */
let tap: { x: number; y: number } | null = null;

function aimFlood() {
  const x = tap?.x ?? innerWidth / 2;
  const y = tap?.y ?? innerHeight;
  const { style } = document.documentElement;
  style.setProperty("--flood-x", `${x}px`);
  style.setProperty("--flood-y", `${y}px`);
  style.setProperty("--flood-r", `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
}

function toggleDark(button: Element) {
  const dark = !isDark();
  const change = () => {
    setDark(dark);
    label();
  };
  const box = button.getBoundingClientRect();
  tap = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  aimFlood();
  track("theme_changed", { theme: dark ? "dark" : "light" });
  if (still || !document.startViewTransition) change();
  else document.startViewTransition(change);
  visit?.stage.line.pluck(innerWidth * 0.7, 40);
}

document.addEventListener("click", (e) => {
  if (!(e.target instanceof Element)) return;
  tap = e.detail ? { x: e.clientX, y: e.clientY } : null;
  const dark = e.target.closest("[data-dark]");
  if (dark) toggleDark(dark);
  if (e.target.closest("[data-sound]")) {
    const on = sound.toggle();
    label();
    track("sound_changed", { on });
    if (on) visit?.stage.pluck(innerWidth * 0.4, 60);
  }
});

trackLinks();

/* ---- pulling the line ---- */

function bindString() {
  const string = $<HTMLElement>("#line .string");
  let from: { x: number; y: number; depth: number } | null = null;
  let plucked = false;
  string?.addEventListener("pointerdown", (e) => {
    string.setPointerCapture(e.pointerId);
    from = { x: e.clientX, y: e.clientY, depth: 0 };
    line?.grab(from.x);
  });
  string?.addEventListener("pointermove", (e) => {
    if (!from || !line) return;
    const reach = Math.min(line.ground, innerHeight - line.ground) * 0.7;
    from.depth = Math.max(-reach, Math.min(reach, e.clientY - from.y));
    line.pull(from.depth);
  });
  const release = () => {
    if (!from) return;
    const { x, depth } = from;
    from = null;
    line?.release();
    // A tap without a pull still gets an answer.
    if (Math.abs(depth) < 4) visit?.stage.pluck(x, 40);
    else sound.play(x / innerWidth, depth);
    if (!plucked) track("line_plucked", { room: room() });
    plucked = true;
  };
  string?.addEventListener("pointerup", release);
  string?.addEventListener("pointercancel", release);
}

document.addEventListener("astro:before-swap", () => {
  visit?.end.abort();
  visit = null;
  if (line) line.onFrame = null;
});
document.addEventListener("astro:after-swap", () => {
  aimFlood();
  begin(true);
});
bindString();
begin(false);
