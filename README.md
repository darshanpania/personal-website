# darshanpania.me

A personal site for [Darshan Pania](https://darshanpania.me), drawn with one line. The line is flat under the name on Home and turns into something else in every room: a pen over the writing, a career that climbs, a paper plane, the boards of a bookshelf. It is one SVG path that stays on the page while the rest changes.

## Tech stack

- **[Astro 5](https://astro.build)** with static output
- **[Tailwind CSS v4](https://tailwindcss.com/blog/tailwindcss-v4)** via `@tailwindcss/vite`, configured through CSS `@theme` and a small set of root CSS variables
- **[MDX](https://mdxjs.com)** for local long-form posts
- **Geist** (variable) for text, **Newsreader** for everything about writing, **Geist Mono** for code, all via `@fontsource`
- **TypeScript** end-to-end
- **[Kalos](https://github.com/dk-marketplace/kalos)** checks the colours of Home, day and night, declared in `.kalos.yaml`
- Deployed on **Vercel**

## Getting started

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # static output in dist/
npm run preview  # preview the built site
```

## Project layout

```text
src/
  layouts/Base.astro          HTML shell: the persistent line, the switches at the top, the nav, page transitions
  components/                 RoomNav, Footer, ThemeToggle, SocialIcon, newsletter forms
  line/                       the line, see below
  books/                      the bookshelf on /books, see docs/books.md
  pages/                      one file per page, with its own styles
  content/
    blog.json                 link-out entries for posts published on Substack, Medium, etc.
    posts/*.mdx               local MDX posts rendered at /blog/<slug>
    projects.json             projects shown on /projects
  content.config.ts           Astro content collection schemas (Zod)
  styles/global.css           the colours of each room, the stage, the page transition
```

### The line

- `src/line/shapes.ts` holds the drawings, and `src/line/stories.ts` the ones for the writing. Each one is a list of points, 300 px wide, that starts and ends on the ground (y = 0).
- `src/line/line.ts` moves 900 points from one shape to the next and runs the plucked-string wave on top. It asks for frames only while something moves.
- `src/line/stage.ts` runs for the whole visit. It keeps the line across page changes, handles pulling, sound and dark mode, and opens the next page as a circle from the tap.
- `src/line/<page>.ts` holds what is special about a page. Each registers with `onRoom("<room>", …)` and gets an `AbortSignal` that ends when the visitor leaves.

To add a drawing, write it in `stories.ts` and add its name to `NAMES` in `shapes.ts`. Posts, links and projects can then use it as `drawing`. Visitors who ask for reduced motion get the finished drawings without the movement.

## Writing a new post

There are two paths.

### Linking out to a post that lives elsewhere

Add an entry to `src/content/blog.json`:

```json
{
  "id": "my-post-slug",
  "title": "My Post",
  "date": "2026-05-15",
  "category": "fiction",
  "platform": "Substack",
  "url": "https://lostmeanderingthoughts.substack.com/p/my-post",
  "description": "Optional one-liner used for metadata.",
  "drawing": "planet"
}
```

`category` must be exactly `tech`, `fiction`, or `non-fiction`. The entry shows up on `/blog`, sorted by date, with "On Substack" beside it. `drawing` is what the line draws for it, one of the names in `src/line/shapes.ts`; without it the line draws the one for the category. Parts of one story share a drawing; every other title has its own (`tests/line/writing.test.ts` checks this).

### Posting locally on darshanpania.me

Create a file in `src/content/posts/`:

```mdx
---
title: "My Post"
date: 2026-05-15
category: tech
description: "Used for metadata + social cards."
coverImage: "/images/posts/my-post-cover.jpg"
drawing: wave
draft: false
---

Markdown / MDX body goes here. Code blocks, headings, links, lists all pick up
the prose styles in `src/pages/blog/[...slug].astro`.
```

The filename becomes the URL slug — `my-post.mdx` renders at `/blog/my-post`. `draft: true` keeps a post out of the listings while you work on it.

`drawing` stands above the title and unwinds into the reading progress bar. Pictures go in `public/images/posts`; run `npm run posts:images` after adding one, which makes the small WebP that the page shows.

`npm run build` validates every entry against the Zod schemas in `content.config.ts`, so a malformed date or unknown category fails the build rather than shipping silently.

## Newsletter signup (double opt-in)

Nobody receives a campaign until they click a link in their inbox. Two
AutoSend lists enforce it:

| List | Env var | Role |
|---|---|---|
| Website Blog — Pending Confirmation | `AUTOSEND_PENDING_LIST_ID` | Where every signup lands. Never targeted by a campaign. |
| Website Blog | `AUTOSEND_LIST_ID` | Confirmed subscribers. The only list campaigns send to. |

The flow:

1. `POST /api/subscribe` validates the address, adds it to the **pending**
   list, and emails a confirmation link.
2. The link carries a token — base64url JSON (`email` + expiry) signed with
   HMAC-SHA256 under `NEWSLETTER_CONFIRM_SECRET`. Nothing is stored
   server-side; the signature is what makes the link unforgeable, so a
   stranger can't confirm someone else's address by guessing an id. Valid for
   48 hours.
3. `GET /confirm?token=…` verifies the signature and expiry and renders a
   button. It does **not** subscribe anyone — mail scanners and link
   prefetchers issue GETs, so confirming there would let a security appliance
   opt someone in on their behalf, which is the exact consent this feature
   exists to obtain.
4. The button `POST`s JSON to `/api/confirm`, which re-verifies the token (the
   route is reachable directly), adds the contact to the **confirmed** list,
   removes them from the pending list, and returns `{ state }`. The page then
   sends the reader to `/subscribed?state=…`.

The body is JSON, not a form encoding, and that is load-bearing. Astro's
`security.checkOrigin` is on by default and rejects cross-origin POSTs whose
content type is form-like, comparing the `Origin` header against the origin it
derives from the request. Behind the Cloudflare → Vercel proxy those never
agree, so a plain `<form>` submission 403s for every real visitor. JSON is not
a form-like type, so it passes — the same reason `/api/subscribe` has always
worked.

The pending-list removal is best-effort: once the confirmed membership lands
the reader is subscribed, and failing them over a leftover row on a list
nothing sends to would be the wrong call. `removeFromList` refuses to act on
`GLOBAL_CONTACT_LIST`, where a removal deletes the contact outright instead of
dropping one membership.

Because `scripts/newsletter-draft.mjs` targets `AUTOSEND_LIST_ID`, an
unconfirmed address is unreachable by construction — there's no rule to
remember and no way to accidentally mail the pending list.

Rotating `NEWSLETTER_CONFIRM_SECRET` invalidates every unclicked link still in
flight. Those readers just sign up again.

`/subscribed` renders four states — `confirmed`, `expired`, `invalid`,
`error` — and anything unrecognised falls back to `invalid`.

## Colours

Every page is a room: `Base.astro` takes a `room`, and `src/styles/global.css` gives it four colours, `--bg`, `--ink`, `--line` and `--soft`. Home, Resume, Contact and the small pages also have a night version. Writing, Projects and Books are dark already and look the same day and night.

The night version follows the device until the visitor uses the moon at the top. The inline script in `Base.astro` sets the `.dark` class before the first paint.

## Deploy

`vercel.com` autodetects Astro from `astro.config.mjs` and `package.json`. No special build command needed.

## Analytics

PostHog loads from `Base.astro` in production only. It records page views and clicks by itself. These are the events the site sends on top:

| Event | When | Properties |
| --- | --- | --- |
| `story_opened` | A title in Writing, or the latest post on Home, is opened. | `title`, `category`, `platform`, `from` |
| `blog_post_view` | A post on this site is shown. | `slug`, `title`, `category` |
| `post_shared` | A share button under a post is used. | `slug`, `to`, `from` |
| `writing_filtered` | A filter in Writing is pressed. | `category` |
| `project_opened` | A project is opened. | `project`, `from` |
| `contact_opened` | Email, calendar or a social link is opened. | `to`, `from` |
| `email_copied` | The address on Contact is copied. | |
| `resume_stepped` | Earlier or Later is pressed. | `job` |
| `resume_read` | "Read in full", or a dot on the climb, is pressed. | `job` |
| `resume_printed` | The resume is printed or saved as a PDF. | |
| `drawing_opened` | A word on Home draws its picture. | `drawing` |
| `football_played` | A game of keepy-uppy ends. | `best` |
| `line_plucked` | The line is pulled, once per page load. | `room` |
| `theme_changed`, `sound_changed` | A switch at the top is used. | `theme`, `on` |

`from` is the page (`data-room`). To count a link, give it `data-track` and `data-track-props`; for anything else call `track()` (both in `src/lib/track.ts`). The events of Books are in [docs/books.md](docs/books.md), and those of the newsletter in `src/scripts/newsletter.ts`.
