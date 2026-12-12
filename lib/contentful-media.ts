import { BLOCKS, type Document } from "@contentful/rich-text-types";

type AssetSource = { url: string; title: string };
type Dimensions = { width: number; height: number };

export type ContentfulMedia = AssetSource & (
  | { kind: "image"; alt: string; dimensions?: Dimensions; optimize: boolean }
  | { kind: "video"; mime: "video/mp4" | "video/webm"; dimensions?: Dimensions }
);

const assetHosts = new Set([
  "images.ctfassets.net",
  "videos.ctfassets.net",
  "assets.ctfassets.net",
  "downloads.ctfassets.net",
]);

const rasterTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif", "image/bmp"]);

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function dimensions(value?: { width?: unknown; height?: unknown }): Dimensions | undefined {
  const { width, height } = value ?? {};
  if (typeof width === "number" && Number.isSafeInteger(width) && width > 0 &&
      typeof height === "number" && Number.isSafeInteger(height) && height > 0) {
    return { width, height };
  }
}

export function getContentfulMedia(target: unknown): ContentfulMedia | (AssetSource & { kind: "file" }) | undefined {
  const asset = target as {
    fields?: {
      title?: unknown;
      description?: unknown;
      file?: {
        url?: unknown;
        contentType?: unknown;
        details?: {
          image?: { width?: unknown; height?: unknown };
          video?: { width?: unknown; height?: unknown };
        };
      };
    };
  } | undefined;
  const file = asset?.fields?.file;
  const rawUrl = text(file?.url);
  if (!/^(?:https:)?\/\/[^/]/i.test(rawUrl) || /[\s\\\u0000-\u001f\u007f]/u.test(rawUrl)) return;

  let url: URL;
  try {
    url = new URL(rawUrl.startsWith("//") ? `https:${rawUrl}` : rawUrl);
  } catch {
    return;
  }
  if (!assetHosts.has(url.hostname) || url.port || url.username || url.password ||
      url.pathname.split("/").filter(Boolean).length < 4) return;

  const description = text(asset?.fields?.description);
  const title = text(asset?.fields?.title);
  const mime = text(file?.contentType).toLowerCase();
  if (rasterTypes.has(mime)) {
    return {
      kind: "image",
      url: url.href,
      title: title || description,
      alt: description || title,
      dimensions: dimensions(file?.details?.image),
      optimize: url.hostname === "images.ctfassets.net",
    };
  }
  if (mime === "video/mp4" || mime === "video/webm") {
    return { kind: "video", url: url.href, title: title || description, mime, dimensions: dimensions(file?.details?.video) };
  }
  return { kind: "file", url: url.href, title };
}

export function meaningfulUpdates(value: unknown): Document | undefined {
  const document = value as Document | undefined;
  if (document?.nodeType !== BLOCKS.DOCUMENT || !Array.isArray(document.content)) return;

  function hasContent(value: unknown): boolean {
    const node = value as { nodeType?: unknown; value?: unknown; data?: { target?: unknown }; content?: unknown };
    if (node?.nodeType === "text") return Boolean(text(node.value));
    if (node?.nodeType === BLOCKS.EMBEDDED_ASSET) return Boolean(getContentfulMedia(node.data?.target));
    return Array.isArray(node?.content) && node.content.some(hasContent);
  }

  if (document.content.some(hasContent)) return document;
}
