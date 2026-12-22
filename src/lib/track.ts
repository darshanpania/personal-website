// PostHog is loaded only in production by Base.astro. In dev, and for
// visitors who block it, window.posthog is undefined and nothing is sent.
export function track(event: string, props: Record<string, unknown> = {}) {
  (window as unknown as { posthog?: { capture?: (e: string, p: unknown) => void } }).posthog?.capture?.(event, props);
}
