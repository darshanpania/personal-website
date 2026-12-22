import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const PICTURE = /^\/images\/posts\/(.+)\.(?:jpe?g|png)$/;

export interface Picture {
  src: string;
  width: number;
  height: number;
}

/**
 * The WebP made by scripts/post-images.mjs for a picture in public/images/posts,
 * with its size, so the page can keep its place while it loads. Undefined if
 * there is none.
 */
export function smallPicture(src: string): Picture | undefined {
  const name = PICTURE.exec(src)?.[1];
  const file = name && join(process.cwd(), "public/images/posts", `${name}.webp`);
  if (!file || !existsSync(file)) return;
  const size = webpSize(readFileSync(file));
  return size && { src: `/images/posts/${name}.webp`, ...size };
}

/** Reads the size from a WebP header: lossy, lossless or extended. */
export function webpSize(data: Buffer): { width: number; height: number } | undefined {
  const kind = data.toString("latin1", 12, 16);
  if (kind === "VP8 ") return { width: data.readUInt16LE(26) & 0x3fff, height: data.readUInt16LE(28) & 0x3fff };
  if (kind === "VP8L") {
    const bits = data.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (kind === "VP8X") return { width: data.readUIntLE(24, 3) + 1, height: data.readUIntLE(27, 3) + 1 };
}

interface Node {
  type: string;
  name?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  attributes?: { type: string; name?: string; value?: unknown }[];
  children?: Node[];
}

/** Points the pictures in a post, written as Markdown or as <img>, to their WebP. */
export function rehypePostImages() {
  const visit = (node: Node) => {
    if (node.tagName === "img" && node.properties) {
      const small = smallPicture(String(node.properties.src));
      if (small) Object.assign(node.properties, small, { loading: "lazy", decoding: "async" });
    } else if (node.name === "img" && node.attributes) {
      const src = node.attributes.find((a) => a.name === "src");
      const small = smallPicture(String(src?.value));
      if (src && small) {
        src.value = small.src;
        const rest = { width: small.width, height: small.height, loading: "lazy", decoding: "async" };
        for (const [name, value] of Object.entries(rest)) {
          node.attributes.push({ type: "mdxJsxAttribute", name, value: String(value) });
        }
      }
    }
    node.children?.forEach(visit);
  };
  return visit;
}
