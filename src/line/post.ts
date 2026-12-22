// The reading page. The post's drawing sits above its title, and scrolling
// unwinds it from the left until the line is the reading progress bar.
import { lay, POINTS, type Shape } from "./line";
import { drawings, isDrawing, type Point } from "./shapes";
import { onRoom, still } from "./stage";

const clamp = (v: number) => Math.max(0, Math.min(1, v));

onRoom("post", (stage) => {
  const { line, el, signal } = stage;
  const name = isDrawing(el.dataset.line) ? el.dataset.line : "bulb";
  const bar = document.querySelector<HTMLElement>(".post-bar")!;
  const article = document.querySelector<HTMLElement>("article")!;
  const page = document.documentElement;
  const drawn = new Float32Array(POINTS * 2);
  let top = 0;
  let rang = false;

  const place = () => {
    top = bar.offsetHeight;
    const room = line.ground - top - 18;
    const scale = Math.min(room, line.width * (line.width >= 900 ? 0.36 : 0.8)) / 300;
    const left = (line.width - 300 * scale) / 2;
    const stroke = drawings[name]().map(([x, y]): Point => [left + x * scale, line.ground + y * scale]);
    lay(stroke, line, drawn, name !== "plane");
  };

  const unwinding: Shape = ({ width, ground }, out) => {
    const end = article.offsetTop + article.offsetHeight - innerHeight;
    const read = end > 0 ? clamp(scrollY / end) : 0;
    const level = Math.max(top, ground - scrollY);
    let k = clamp(scrollY / (ground - top));
    if (still) k = k > 0.5 ? 1 : 0;
    for (let i = 0; i < POINTS; i++) {
      const along = i / (POINTS - 1);
      // The left end lets go first.
      const t = clamp(k * 1.8 - along * 0.8);
      const flat = t * t * (3 - 2 * t);
      const x = width / 2 + (drawn[i * 2] - width / 2) * (1 - k * 0.6);
      out[i * 2] = x + (along * width * read - x) * flat;
      out[i * 2 + 1] = level - (ground - drawn[i * 2 + 1]) * (1 - k) * (1 - flat);
    }
    page.style.setProperty("--unwound", k.toFixed(3));
    if (read > 0.995 && !rang) {
      rang = true;
      stage.pluck(width / 2, 20);
    } else if (read < 0.9) rang = false;
  };

  place();
  stage.show(unwinding);
  stage.onResize(() => {
    place();
    line.settle();
  });
  addEventListener("scroll", () => line.refresh(), { passive: true, signal });
});
