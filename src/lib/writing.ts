import { getCollection } from "astro:content";
import type { Drawing } from "@/line/shapes";

export interface Entry {
  id: string;
  title: string;
  description?: string;
  date: Date;
  category: "tech" | "fiction" | "non-fiction";
  href: string;
  /** Where it lives, for writing that is not on this site. */
  platform?: string;
  external: boolean;
  drawing: Drawing;
}

/** What the line draws for a kind of writing, and for an entry without a drawing of its own. */
export const byCategory: Record<Entry["category"], Drawing> = {
  tech: "laptop",
  fiction: "planet",
  "non-fiction": "glasses",
};

/** What PostHog gets to know about a story that somebody opens. */
export const storyProps = ({ title, category, platform }: Entry) => ({ title, category, platform: platform ?? "this site" });

/** Everything I have written, here and elsewhere, newest first. */
export async function latestWriting(): Promise<Entry[]> {
  const elsewhere = await getCollection("blog");
  const here = await getCollection("posts", ({ data }) => !data.draft);
  return [
    ...elsewhere.map(({ data }) => ({
      ...data,
      href: data.url,
      external: true,
      drawing: data.drawing ?? byCategory[data.category],
    })),
    ...here.map(({ id, data }) => ({
      ...data,
      id,
      href: `/blog/${id}`,
      external: false,
      drawing: data.drawing ?? byCategory[data.category],
    })),
  ].sort((a, b) => b.date.getTime() - a.date.getTime());
}
