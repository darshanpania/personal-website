// The list of all writing. Where there is room and a pointer, every title draws
// its own picture. On a phone the list is long and the picture is soon out of
// sight, so there the line draws one picture for each kind of writing.
import { track } from "@/lib/track";
import { previews } from "./previews";
import { onRoom } from "./stage";

const phone = matchMedia("(hover: none), (max-width: 699px)");

onRoom("writing", (stage) => {
  const show = previews(stage, () => !phone.matches);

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
        show(tab.dataset.picture);
        track("writing_filtered", { category: wanted });
        for (const year of years) year.hidden = !year.querySelector("[data-category]:not([hidden])");
      },
      { signal },
    );
  }
});
