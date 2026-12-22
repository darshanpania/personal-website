import { track } from "@/lib/track";
import { flat, lay, picture, type Shape } from "./line";
import { drawings, type Point } from "./shapes";
import { onRoom, still } from "./stage";

/** The plane on its way out over the right edge, with the line trailing behind. */
const away: Shape = (line, out) => {
  const { scale, left } = line.box();
  const stroke = drawings.plane().map(([x, y]): Point => [
    left + line.width * 0.75 + x * scale * 0.7,
    line.ground * 0.35 + y * scale * 0.7,
  ]);
  lay(stroke, line, out, false);
};

onRoom("contact", (stage) => {
  const { el, signal } = stage;
  const button = el.querySelector<HTMLButtonElement>("[data-copy]")!;
  const status = el.querySelector<HTMLElement>("[data-copied]")!;
  const timers: number[] = [];
  const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));
  signal.addEventListener("abort", () => timers.forEach(clearTimeout));

  button.addEventListener(
    "click",
    async () => {
      timers.splice(0).forEach(clearTimeout);
      try {
        await navigator.clipboard.writeText(button.dataset.copy!);
      } catch {
        status.textContent = "I couldn’t copy it. The address above opens your mail app.";
        return;
      }
      status.textContent = "Copied. Off it goes.";
      track("email_copied");
      if (still) return;
      stage.show(away);
      later(() => stage.show(flat), 1500);
      later(() => stage.show(picture("plane")), 3000);
      later(() => (status.textContent = ""), 5000);
    },
    { signal },
  );
});
