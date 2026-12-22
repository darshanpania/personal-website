// PostHog is loaded only in production by Base.astro. In dev, and for
// visitors who block it, window.posthog is undefined and nothing is sent.
export function track(event: string, props: Record<string, unknown> = {}) {
  (window as unknown as { posthog?: { capture?: (e: string, p: unknown) => void } }).posthog?.capture?.(event, props);
}

/**
 * Links that count carry their event in the markup:
 * `data-track="project_opened" data-track-props={JSON.stringify({ project })}`.
 * Every event also says which page it came from.
 */
function followed(e: MouseEvent) {
  // The middle button opens a link too; the right one doesn't.
  if (e.button > 1 || !(e.target instanceof Element)) return;
  const el = e.target.closest<HTMLElement>("[data-track]");
  if (!el) return;
  track(el.dataset.track!, { from: document.documentElement.dataset.room, ...JSON.parse(el.dataset.trackProps ?? "{}") });
}

/** Call once: it keeps working when the page changes. */
export function trackLinks() {
  document.addEventListener("click", followed);
  document.addEventListener("auxclick", followed);
}
