// Lists whose rows each have a drawing: pointing at a row, or reaching it with
// the keyboard, draws it.
import { picture } from "./line";
import { isDrawing } from "./shapes";
import type { Stage } from "./stage";

/** `on` says whether the rows draw at the moment. Returns a function that shows a drawing for a row, or for no row. */
export function previews(stage: Stage, on = () => true) {
  const { el, signal } = stage;
  const rows = [...el.querySelectorAll<HTMLElement>("[data-draw]")];
  let shown = el.dataset.line;

  const show = (name: string | undefined, row?: HTMLElement) => {
    for (const r of rows) r.classList.toggle("current", r === row);
    if (name === shown || !isDrawing(name)) return;
    shown = name;
    stage.show(picture(name));
  };
  const point = (e: Event) => {
    const row = (e.target as Element).closest<HTMLElement>("[data-draw]");
    if (row && on()) show(row.dataset.draw, row);
  };

  el.addEventListener("pointerover", (e) => e.pointerType !== "touch" && point(e), { signal });
  el.addEventListener("focusin", (e) => (e.target as Element).matches(":focus-visible") && point(e), { signal });
  return show;
}
