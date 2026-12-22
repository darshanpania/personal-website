// Home: the words that draw, the name that types itself once, the football.
import { track } from "@/lib/track";
import { Football } from "./football";
import { flat, picture } from "./line";
import { isDrawing } from "./shapes";
import { onRoom, sound, still, type Stage } from "./stage";

const TYPED = "typed";

onRoom("home", (stage) => {
  const { line, el, signal } = stage;
  const words = [...el.querySelectorAll<HTMLButtonElement>("[data-draw]")];
  const button = document.querySelector<HTMLButtonElement>("#line .ball")!;
  const score = el.querySelector<HTMLElement>("[data-score]")!;
  const football = new Football(line, button, score, sound);
  let open: string | null = null;
  let kickoff = 0;

  const putAway = () => {
    clearTimeout(kickoff);
    const best = football.stop();
    if (best) track("football_played", { best });
  };
  const show = (drawing: string | undefined) => {
    putAway();
    open = drawing && drawing !== open ? drawing : null;
    for (const w of words) w.setAttribute("aria-pressed", String(w.dataset.draw === open));
    stage.show(open && isDrawing(open) ? picture(open) : flat);
    if (open) track("drawing_opened", { drawing: open });
    if (open === "ball" && !still) {
      kickoff = window.setTimeout(() => {
        stage.show(flat);
        football.start();
      }, 1900);
    }
  };

  for (const w of words) w.addEventListener("click", () => show(w.dataset.draw), { signal });
  button.addEventListener(
    "pointerdown",
    (e) => {
      e.preventDefault();
      football.kick(e.clientX);
    },
    { signal },
  );
  button.addEventListener(
    "keydown",
    (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      football.kick();
    },
    { signal },
  );
  stage.onResize(() => {
    if (open === "ball") show(undefined);
  });
  signal.addEventListener("abort", putAway);

  typeName(stage, () => open === null);
});

/**
 * Types the name once per visit, then lets the cursor fall and ripple the line.
 * The heading holds the full name all along, so nothing on the page moves.
 */
function typeName({ el, line, signal, pluck }: Stage, isFree: () => boolean) {
  const name = el.querySelector<HTMLElement>(".name");
  // The script beside the heading decides, before the first paint.
  if (!name?.classList.contains("waiting")) return;
  try {
    sessionStorage.setItem(TYPED, "1");
  } catch {
    /* storage blocked: it types again on the next visit to Home */
  }
  const text = name.innerText.trim();
  const caret = document.createElement("span");
  caret.className = "caret";
  const typed = document.createTextNode("");
  const rest = document.createElement("span");
  rest.className = "rest";
  const whole = [...name.childNodes];
  let n = 0;
  let timer = 0;

  const put = () => {
    typed.data = text.slice(0, n);
    rest.textContent = text.slice(n);
  };
  const finish = () => {
    clearTimeout(timer);
    name.replaceChildren(...whole);
    name.classList.remove("typing");
  };
  const key = () => {
    n++;
    put();
    sound.play(0.2 + 0.03 * n, 7);
    if (n === text.length) timer = window.setTimeout(fall, 420);
    else timer = window.setTimeout(key, text[n] === "\n" ? 260 : 70 + Math.random() * 75);
  };
  const fall = () => {
    const at = caret.getBoundingClientRect();
    const top = at.top + scrollY;
    finish();
    if (!isFree()) return;
    const drop = document.createElement("i");
    drop.className = "drop";
    drop.style.cssText = `left:${at.left}px;top:${top}px;width:${at.width}px;height:${at.height}px`;
    el.append(drop);
    const land = line.ground - top - at.height;
    drop.animate(
      [
        { transform: "none", easing: "cubic-bezier(.3, 0, .7, .4)" },
        { transform: `translateY(${land}px)`, offset: 0.72, easing: "ease-out" },
        { transform: `translateY(${land + at.height / 2}px) scaleY(0)` },
      ],
      { duration: 520, fill: "forwards" },
    ).onfinish = () => drop.remove();
    timer = window.setTimeout(() => isFree() && pluck(at.left, 62), 375);
  };

  name.setAttribute("aria-label", text.replace(/\s+/g, " "));
  name.classList.replace("waiting", "typing");
  name.replaceChildren(typed, caret, rest);
  put();
  timer = window.setTimeout(key, 450);
  signal.addEventListener("abort", finish);
}
