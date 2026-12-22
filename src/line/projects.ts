import { previews } from "./previews";
import { onRoom, still } from "./stage";

onRoom("projects", (stage) => {
  const show = previews(stage);

  // A finger can't point. On touch screens the line goes through the list once
  // by itself, and stops as soon as somebody touches the page.
  if (still || !matchMedia("(hover: none)").matches) return;
  const rows = [...stage.el.querySelectorAll<HTMLElement>("[data-draw]")];
  let at = 0;
  const timer = setInterval(() => {
    const row = rows[++at % rows.length];
    show(row.dataset.draw, row);
    if (at === rows.length) clearInterval(timer);
  }, 2600);
  const stop = () => clearInterval(timer);
  document.addEventListener("pointerdown", stop, { signal: stage.signal });
  stage.signal.addEventListener("abort", stop);
});
