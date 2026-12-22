import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import vercel from "@astrojs/vercel";
import { rehypePostImages } from "./src/lib/post-images.ts";

export default defineConfig({
  site: "https://darshanpania.me",
  adapter: vercel(),
  integrations: [
    mdx(),
    sitemap({
      filter: (page) => !page.includes("/newsletter/"),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  markdown: {
    rehypePlugins: [rehypePostImages],
    shikiConfig: {
      theme: "github-dark-dimmed",
      wrap: true,
    },
  },
});
