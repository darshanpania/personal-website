// Entry for /books. The page is server-rendered as a flat shelf that works
// everywhere, and the line of the site draws its boards. When the device can
// draw it, the 3D bookcase fades in around the same books.
import { track } from "@/lib/track";
import { flat as flatLine, type Shape } from "@/line/line";
import { spread, type Point } from "@/line/shapes";
import { onRoom } from "@/line/stage";
import { arrange, casePlan, shelfLine, type Book } from "./layout";
import { decideMode, decideQuality, type DeviceFacts, type ShelfMode } from "./mode";
import type { Placement, Shelf } from "./scene";

const STORE = "books-shelf";

/** The flat shelf has the page to itself for this long, in milliseconds. */
const ALONE = 1300;
/** How long the bookcase takes to fade in or out. The same as in the CSS. */
const FADE = 600;

declare global {
  interface Window {
    __shelf?: Shelf & { ready: boolean };
  }
}

function facts(): DeviceFacts {
  let renderer = "";
  let webgl2 = false;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (gl) {
      webgl2 = true;
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      renderer = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? "");
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
  } catch {
    /* no WebGL: flat shelf */
  }
  let choice: string | null = new URLSearchParams(location.search).get("shelf");
  if (!choice) {
    try {
      choice = localStorage.getItem(STORE);
    } catch {
      /* storage blocked */
    }
  }
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return {
    choice,
    webgl2,
    renderer,
    reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
    saveData: !!nav.connection?.saveData,
    memoryGb: nav.deviceMemory,
    cores: nav.hardwareConcurrency,
    coarsePointer: matchMedia("(pointer: coarse)").matches,
    screenWidth: Math.min(screen.width, innerWidth),
  };
}

const bookProps = (b: Book) => ({
  book_id: b.id,
  title: b.title,
  author: b.author,
  genre: b.genre,
  series: b.series ?? null,
});

const meta = (b: Book) =>
  [
    b.series ? `${b.series}${b.seriesIndex ? ` #${b.seriesIndex}` : ""}` : "",
    b.year ? String(b.year) : "",
    b.pages ? `${b.pages} pages` : "",
  ]
    .filter(Boolean)
    .join(" · ");

function fill(el: HTMLElement, b: Book) {
  const set = (name: string, text: string) => {
    const node = el.querySelector<HTMLElement>(`[data-book="${name}"]`);
    if (!node) return;
    node.textContent = text;
    node.hidden = !text;
  };
  set("title", b.title);
  set("author", b.author);
  set("genre", b.genre);
  set("meta", meta(b));
  set("note", b.note ?? "");
  const stars = b.rating ? "★".repeat(b.rating) + "☆".repeat(5 - b.rating) : "";
  set("rating", stars);
  el.querySelector('[data-book="rating"]')?.setAttribute("aria-label", b.rating ? `My rating: ${b.rating} of 5` : "");
}

/** One line that runs along every board of the case, from side to side and down. */
const boards =
  (el: HTMLElement, books: Book[]): Shape =>
  (line, out) => {
    const { size, height } = arrange(books, casePlan(el.clientWidth));
    const box = el.getBoundingClientRect();
    const top = box.top + scrollY;
    const scale = box.height / height;
    const middle = box.left + box.width / 2;
    const half = (size.outer / 2) * scale;
    const turn = Math.min(26, half / 8);
    const points: Point[] = [[-4, top + shelfLine(size, 0) * scale]];
    for (let level = 0; level < size.levels; level++) {
      const y = top + shelfLine(size, level) * scale;
      const way = level % 2 ? -1 : 1;
      if (level === size.levels - 1) {
        points.push([way > 0 ? line.width + 4 : -4, y]);
        break;
      }
      const below = top + shelfLine(size, level + 1) * scale;
      const edge = middle + way * half;
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * (Math.PI / 2);
        points.push([edge - way * turn * (1 - Math.sin(a)), y + turn * (1 - Math.cos(a))]);
      }
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * (Math.PI / 2);
        points.push([edge - way * turn * (1 - Math.cos(a)), below - turn * (1 - Math.sin(a))]);
      }
    }
    spread(points, out.length / 2, out, 0);
  };

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const idle = () =>
  new Promise<unknown>((done) =>
    "requestIdleCallback" in window ? requestIdleCallback(done, { timeout: 1500 }) : setTimeout(done, 200),
  );

onRoom("books", (room) => {
  const root = document.getElementById("bookshelf");
  if (!root) return;
  const { signal } = room;

  const books: Book[] = JSON.parse(root.dataset.books ?? "[]");
  const byId = new Map(books.map((b) => [b.id, b]));
  const stage = root.querySelector<HTMLElement>("[data-shelf-stage]")!;
  const canvas = stage.querySelector("canvas")!;
  const caption = stage.querySelector<HTMLElement>("[data-shelf-caption]")!;
  const flat = root.querySelector<HTMLElement>("[data-shelf-flat]")!;
  const dialog = root.querySelector<HTMLDialogElement>("[data-shelf-dialog]")!;
  const backdrop = root.querySelector<HTMLElement>("[data-shelf-backdrop]")!;
  const toggle = document.querySelector<HTMLButtonElement>("[data-shelf-toggle]")!;
  const device = facts();
  const line = boards(flat, books);
  let shelf: Shelf | null = null;
  let mode: ShelfMode = "flat";
  let starting = false;

  const setMode = (next: ShelfMode) => {
    mode = next;
    root.dataset.mode = next;
    toggle.hidden = !device.webgl2;
    toggle.textContent = next === "3d" ? "Flat shelf" : "3D shelf";
    // The line draws the flat boards. When the wood comes, it straightens out above the case.
    room.show(next === "3d" ? flatLine : line);
  };

  const onSelect = (book: Book | null, placement: Placement | null) => {
    if (!book || !placement) {
      caption.dataset.open = "false";
      return;
    }
    track("book_opened", { ...bookProps(book), shelf: "3d" });
    fill(caption, book);
    caption.dataset.mode = placement.mode;
    caption.style.left = `${placement.left}px`;
    caption.style.top = `${placement.top}px`;
    caption.style.width = `${placement.width}px`;
    caption.style.height = `${placement.height}px`;
    caption.dataset.open = "true";
  };

  // One event per shelf that the visitor sees: which view, and why.
  const shown = (view: ShelfMode, quality: "high" | "low" | null, reason: string) =>
    track("books_shelf_shown", { shelf: view, quality, reason, books: books.length });

  /** Resolves when no book is out of the flat shelf. */
  const putBack = () =>
    new Promise<void>((done) => {
      if (dialog.open) dialog.addEventListener("close", () => done(), { once: true });
      else done();
    });

  const start3d = async (reason: string) => {
    if (shelf || starting) return;
    starting = true;
    stage.hidden = false;
    try {
      const { createShelf, DIM } = await import("./scene");
      if (signal.aborted) return;
      const quality =
        (new URLSearchParams(location.search).get("quality") as "high" | "low" | null) ?? decideQuality(device);
      const made = await createShelf(stage, canvas, books, {
        quality,
        onSelect,
        onDim: (amount) => {
          backdrop.style.opacity = String(amount * DIM);
          root.style.setProperty("--dim", String(amount * DIM));
          root.dataset.open = amount > 0.001 ? "true" : "false";
        },
      });
      await putBack();
      if (signal.aborted) return made.dispose();
      shelf = made;
      window.__shelf = Object.assign(made, { ready: true });
      setMode("3d");
      // The wood is there before the camera moves.
      setTimeout(() => shelf === made && made.arrive(), FADE * 0.7);
      shown("3d", quality, reason);
    } catch (err) {
      console.warn("[books] 3D shelf failed, using the flat shelf", err);
      device.webgl2 = false;
      stop3d();
      shown("flat", null, "3d_failed");
    } finally {
      starting = false;
    }
  };

  const stop3d = () => {
    const old = shelf;
    shelf = null;
    delete window.__shelf;
    caption.dataset.open = "false";
    backdrop.style.opacity = "0";
    root.style.setProperty("--dim", "0");
    root.dataset.open = "false";
    setMode("flat");
    setTimeout(() => {
      old?.dispose();
      if (!shelf && !starting) stage.hidden = true;
    }, FADE);
  };

  const openFlat = (b: Book) => {
    track("book_opened", { ...bookProps(b), shelf: "flat" });
    fill(dialog, b);
    const img = dialog.querySelector<HTMLImageElement>("[data-book='cover']")!;
    const plain = dialog.querySelector<HTMLElement>("[data-book='plain']")!;
    img.hidden = !b.cover;
    plain.hidden = !!b.cover;
    if (b.cover) {
      img.src = b.cover;
      img.alt = `Cover of ${b.title}`;
    } else {
      plain.style.background = b.spine.bg;
      plain.style.color = b.spine.fg;
      plain.textContent = b.title;
    }
    dialog.showModal();
  };

  // The flat shelf stays in the page in 3D mode, out of sight and in the same
  // place, so the books are still reachable by keyboard and screen reader.
  flat.addEventListener(
    "click",
    (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>("[data-book-id]");
      const book = btn && byId.get(btn.dataset.bookId!);
      if (!book) return;
      if (shelf) shelf.select(shelf.selected() === book.id ? null : book.id);
      else openFlat(book);
    },
    { signal },
  );
  dialog.addEventListener(
    "click",
    (e) => {
      if (e.target === dialog || (e.target as HTMLElement).closest("[data-shelf-close]")) dialog.close();
    },
    { signal },
  );
  caption.addEventListener(
    "click",
    (e) => {
      if ((e.target as HTMLElement).closest("[data-shelf-close]")) shelf?.select(null);
    },
    { signal },
  );
  backdrop.addEventListener("click", () => shelf?.select(null), { signal });
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && shelf?.selected()) shelf.select(null);
    },
    { signal },
  );
  toggle.addEventListener(
    "click",
    () => {
      const next: ShelfMode = mode === "3d" ? "flat" : "3d";
      try {
        localStorage.setItem(STORE, next);
      } catch {
        /* storage blocked */
      }
      if (next === "3d") void start3d("toggle");
      else {
        stop3d();
        shown("flat", null, "toggle");
      }
    },
    { signal },
  );
  signal.addEventListener("abort", () => {
    shelf?.dispose();
    shelf = null;
    delete window.__shelf;
  });

  setMode("flat");
  if (decideMode(device) === "3d") {
    void wait(ALONE)
      .then(idle)
      .then(() => {
        if (!signal.aborted) void start3d("auto");
      });
  } else shown("flat", null, "auto");
});
