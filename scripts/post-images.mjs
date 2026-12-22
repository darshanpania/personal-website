// Makes a smaller WebP next to every picture in public/images/posts. The site
// shows the WebP (see rehypePostImages in src/lib/post-images.ts). The original
// stays: link previews and the newsletter need a JPEG or PNG.
//
//   npm run posts:images
import { readdir, stat } from "node:fs/promises";
import { join, parse } from "node:path";
import sharp from "sharp";

const DIR = "public/images/posts";
/** Twice the width of the text column. */
const WIDTH = 1360;

const mtime = (path) => stat(path).then((s) => s.mtimeMs, () => 0);

for (const file of await readdir(DIR)) {
  const { name, ext } = parse(file);
  if (![".jpg", ".jpeg", ".png"].includes(ext)) continue;
  const from = join(DIR, file);
  const to = join(DIR, `${name}.webp`);
  if ((await mtime(to)) >= (await mtime(from))) continue;
  const { size } = await sharp(from).resize({ width: WIDTH, withoutEnlargement: true }).webp({ quality: 78 }).toFile(to);
  console.log(`${file} ${Math.round((await stat(from)).size / 1024)} KB -> ${name}.webp ${Math.round(size / 1024)} KB`);
}
