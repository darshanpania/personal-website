// The resume's climb: one step per job, spaced by real dates. The marker rides
// the line from job to job, and each dot leads to that job in the text below.
import { track } from "@/lib/track";
import { spread, type Point } from "./shapes";
import { isWide, POINTS, type Shape } from "./line";
import { onRoom, still } from "./stage";

interface Step {
  year: number;
  title: string;
  text: string;
  /** id of the job in the full text. */
  to: string;
}

const SVG = "http://www.w3.org/2000/svg";

onRoom("resume", (stage) => {
  const { line, el, signal } = stage;
  const steps: Step[] = JSON.parse(el.querySelector<HTMLElement>("[data-steps]")!.dataset.steps!);
  const title = el.querySelector<HTMLElement>("[data-title]")!;
  const text = el.querySelector<HTMLElement>("[data-text]")!;
  const [earlier, later, read] = ["earlier", "later", "read"].map(
    (name) => el.querySelector<HTMLButtonElement>(`[data-${name}]`)!,
  );
  const last = steps.length - 1;
  let at = last;
  let marker = 0;
  let dots: Point[] = [];

  const climb: Shape = ({ width, ground }, out) => {
    const margin = Math.max(width * 0.05, 24);
    const top = isWide({ width, ground }) ? 122 : width * 0.27 + 62;
    const span = steps[last].year + 0.15 - steps[0].year;
    dots = steps.map((s, i) => [
      margin + ((s.year - steps[0].year) / span) * (width - 2 * margin),
      ground - ((ground - top) * i) / last,
    ]);
    const points: Point[] = [[-4, ground], dots[0]];
    for (let i = 1; i <= last; i++) {
      const [x, y] = dots[i];
      const [px, py] = dots[i - 1];
      const rise = Math.min(x - px, 60);
      for (let j = 0; j <= 16; j++) {
        const t = j / 16;
        points.push([x - rise + rise * t, py + (y - py) * t * t * (3 - 2 * t)]);
      }
    }
    points.push([width + 4, dots[last][1]]);
    spread(points, POINTS, out, 0);
  };

  const group = document.createElementNS(SVG, "g");
  group.setAttribute("class", "dots");
  const circles = [...steps, null].map((step) => {
    const c = document.createElementNS(SVG, "circle");
    c.setAttribute("r", step ? "6" : "10");
    if (!step) c.setAttribute("class", "marker");
    group.append(c);
    return c;
  });
  document.querySelector("#line svg")!.append(group);
  signal.addEventListener("abort", () => group.remove());

  const place = () => {
    dots.forEach(([x, y], i) => {
      circles[i].setAttribute("cx", String(x));
      circles[i].setAttribute("cy", String(y));
    });
  };
  const ride = (dt: number) => {
    marker += (at - marker) * (still ? 1 : Math.min(1, dt / 130));
    const moving = Math.abs(at - marker) > 0.002;
    if (!moving) marker = at;
    const from = dots[Math.floor(marker)];
    const to = dots[Math.ceil(marker)];
    const x = from[0] + (to[0] - from[0]) * (marker % 1);
    const c = circles[steps.length];
    c.setAttribute("cx", String(x));
    c.setAttribute("cy", String(moving ? line.heightAt(x) : from[1]));
    return moving;
  };

  const choose = (i: number) => {
    at = i;
    title.textContent = steps[i].title;
    text.textContent = steps[i].text;
    earlier.disabled = i === 0;
    later.disabled = i === last;
    line.wake();
  };
  const step = (by: number) => {
    choose(at + by);
    track("resume_stepped", { job: steps[at].title });
  };
  const open = () => {
    track("resume_read", { job: steps[at].title });
    const job = document.getElementById(steps[at].to)!;
    document.querySelector(".here")?.classList.remove("here");
    job.classList.add("here");
    job.tabIndex = -1;
    job.focus({ preventScroll: true });
    // The first job sits right under the introduction, so there the text starts from its top.
    const from = job.matches("h2:first-of-type + article") ? job.parentElement! : job;
    from.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
  };

  stage.show(climb);
  place();
  line.onFrame = ride;
  stage.onResize(() => {
    place();
    line.wake();
  });
  choose(last);

  earlier.addEventListener("click", () => step(-1), { signal });
  later.addEventListener("click", () => step(1), { signal });
  read.addEventListener("click", open, { signal });

  const above = el.querySelector<HTMLElement>(".above")!;
  /** The dot under the pointer. Neighbours can be closer than a fingertip, so take the nearest. */
  const near = (e: MouseEvent) => {
    const away = dots.map(([x, y]) => Math.hypot(x - e.clientX, y - e.clientY - scrollY));
    const least = Math.min(...away);
    return least < 26 ? away.indexOf(least) : -1;
  };
  above.addEventListener("pointermove", (e) => (above.style.cursor = near(e) < 0 ? "" : "pointer"), { signal });
  above.addEventListener(
    "click",
    (e) => {
      const i = near(e);
      if (i < 0) return;
      choose(i);
      open();
    },
    { signal },
  );
  document
    .querySelector("[data-print]")
    ?.addEventListener("click", () => window.print(), { signal });
  // Also when somebody prints from the browser's own menu.
  window.addEventListener("beforeprint", () => track("resume_printed"), { signal });
});
