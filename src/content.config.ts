import { defineCollection, z } from "astro:content";
import { glob, file } from "astro/loaders";
import { NAMES } from "./line/shapes";

// What the line draws for an entry. Without one, writing falls back to a
// drawing for its category.
const drawing = z.enum(NAMES);

// External writing — links to posts published on Substack, Medium, etc.
const blog = defineCollection({
  loader: file("./src/content/blog.json"),
  schema: z.object({
    id: z.string(),
    title: z.string(),
    date: z.coerce.date(),
    category: z.enum(["tech", "fiction", "non-fiction"]),
    platform: z.string(),
    url: z.string().url(),
    description: z.string().optional(),
    drawing: drawing.optional(),
  }),
});

// Local MDX posts rendered at /blog/<slug>
const posts = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/posts" }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    category: z.enum(["tech", "fiction", "non-fiction"]),
    description: z.string().optional(),
    coverImage: z.string().startsWith("/images/posts/").optional(),
    drawing: drawing.optional(),
    draft: z.boolean().default(false),
  }),
});

const projects = defineCollection({
  loader: file("./src/content/projects.json"),
  schema: z.object({
    id: z.string(),
    name: z.string(),
    platform: z.enum(["android", "ios", "web", "github", "other"]),
    description: z.string(),
    link: z.string().url(),
    order: z.number().default(0),
    drawing: drawing.default("ball"),
  }),
});

// Books I've read, shown on the 3D shelf at /books. Only title, author and
// genre are required; see docs/books.md for the optional fields.
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const books = defineCollection({
  loader: file("./src/content/books.json"),
  schema: z.object({
    id: z.string(),
    title: z.string(),
    author: z.string(),
    genre: z.string(),
    series: z.string().optional(),
    seriesIndex: z.number().optional(),
    year: z.number().int().optional(),
    pages: z.number().int().positive().optional(),
    format: z.enum(["hardcover", "paperback", "mass-market"]).default("paperback"),
    isbn: z.string().optional(),
    cover: z.string().startsWith("/images/books/").optional(),
    // Overrides in millimetres for books with an unusual trim size.
    width: z.number().positive().optional(),
    height: z.number().positive().optional(),
    note: z.string().optional(),
    // My rating, in stars out of five.
    rating: z.number().int().min(1).max(5).optional(),
    spine: z
      .object({
        layout: z.enum(["classic", "band", "plain", "block", "label"]).optional(),
        font: z.enum(["serif", "sans", "wide", "condensed", "display"]).optional(),
        bg: hex.optional(),
        fg: hex.optional(),
        accent: hex.optional(),
        band: hex.optional(),
        bandFg: hex.optional(),
        bandText: z.string().optional(),
        title: z.string().optional(),
        subtitle: z.string().optional(),
        publisher: z.string().optional(),
        // A straight-on photo of the real spine. It replaces the typeset one.
        image: z.string().startsWith("/images/books/").optional(),
      })
      .default({}),
  }),
});

export const collections = { blog, posts, projects, books };
