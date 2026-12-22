// Lists whose rows each have a drawing: pointing at a row, or reaching it with
// the keyboard, draws it.
import { picture } from "./line";
import { isDrawing } from "./shapes";
import { still, type Stage } from "./stage";

export function previews(stage: Stage, { tour = false } = {}) {
  const { el, signal } = stage;
  const rows = [...el.querySelectorAll<HTMLElement>("[data-draw]")];
  let shown = el.dataset.line;

  const show = (row: HTMLElement) => {
    for (const r of rows) r.classList.toggle("current", r === row);
    const name = row.dataset.draw;
    if (name === shown || !isDrawing(name)) return;
    shown = name;
    stage.show(picture(name));
  };
  const rowOf = (e: Event) => (e.target as Element).closest<HTMLElement>("[data-draw]");

  el.addEventListener(
    "pointerover",
    (e) => {
      const row = rowOf(e);
      if (row && e.pointerType !== "touch") show(row);
    },
    { signal },
  );
  el.addEventListener(
    "focusin",
    (e) => {
      const row = rowOf(e);
      if (row?.matches(":focus-visible")) show(row);
    },
    { signal },
  );

  // A finger can't point. On touch screens the line goes through the list once
  // by itself, and stops as soon as somebody touches the page.
  if (!tour || still || !matchMedia("(hover: none)").matches) return;
  let at = 0;
  const timer = setInterval(() => {
    at++;
    show(rows[at % rows.length]);
    if (at === rows.length) clearInterval(timer);
  }, 2600);
  const stop = () => clearInterval(timer);
  document.addEventListener("pointerdown", stop, { signal });
  signal.addEventListener("abort", stop);
}
