import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import blog from "../../src/content/blog.json";

const POSTS = "src/content/posts";
const field = (text: string, name: string) => new RegExp(`^${name}: "?(.*?)"?$`, "m").exec(text)?.[1];
const posts = readdirSync(POSTS)
  .map((file) => readFileSync(`${POSTS}/${file}`, "utf8"))
  .filter((text) => field(text, "draft") !== "true")
  .map((text) => ({ title: field(text, "title")!, drawing: field(text, "drawing") }));

/** The name of the story without its part: "The Library IV" is "The Library". */
const story = (title: string) => title.replace(/(:| —).*$/, "").replace(/ [IVX]+$/, "");

describe("drawings for the writing", () => {
  const all = [...blog.map(({ title, drawing }) => ({ title, drawing })), ...posts];

  it("gives every title one", () => {
    expect(all.filter((e) => !e.drawing).map((e) => e.title)).toEqual([]);
  });

  it("shares one only between the parts of a story", () => {
    const stories = new Map<string, Set<string>>();
    for (const { title, drawing } of all) stories.set(drawing!, (stories.get(drawing!) ?? new Set()).add(story(title)));
    expect([...stories.values()].filter((s) => s.size > 1).map((s) => [...s])).toEqual([]);
    expect(stories.size).toBe(new Set(all.map((e) => story(e.title))).size);
  });
});
