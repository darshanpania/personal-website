import { previews } from "./previews";
import { onRoom } from "./stage";

onRoom("writing", (stage) => {
  previews(stage);

  const { el, signal } = stage;
  const tabs = [...el.querySelectorAll<HTMLButtonElement>("[data-filter]")];
  const rows = [...el.querySelectorAll<HTMLElement>("[data-category]")];
  const years = [...el.querySelectorAll<HTMLElement>("[data-year]")];
  for (const tab of tabs) {
    tab.addEventListener(
      "click",
      () => {
        const wanted = tab.dataset.filter;
        for (const t of tabs) t.setAttribute("aria-pressed", String(t === tab));
        for (const row of rows) row.hidden = wanted !== "all" && row.dataset.category !== wanted;
        for (const year of years) year.hidden = !year.querySelector("[data-category]:not([hidden])");
      },
      { signal },
    );
  }
});
