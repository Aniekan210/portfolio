import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import { BLOCKS, INLINES } from "@contentful/rich-text-types";
import type { Document, TopLevelBlock } from "@contentful/rich-text-types";
import type { Options } from "@contentful/rich-text-react-renderer";
import Link from "next/link";
import { getContentfulMedia } from "@/lib/contentful-media";
import { InlineMedia } from "./InlineMedia";

const headings = [BLOCKS.HEADING_1, BLOCKS.HEADING_2, BLOCKS.HEADING_3, BLOCKS.HEADING_4, BLOCKS.HEADING_5, BLOCKS.HEADING_6];
const nestedTags = ["h3", "h4", "h5", "h6"] as const;

function updateHeadings(content: TopLevelBlock[]): Options["renderNode"] {
  const firstLevel = headings.findIndex((heading) => content.some((node) => node.nodeType === heading));
  if (firstLevel === -1) return {};
  return Object.fromEntries(headings.map((heading, index) => {
    const Tag = nestedTags[Math.min(3, Math.max(0, index - firstLevel))];
    return [heading, (_, children) => (
      <Tag className={`mb-3 mt-6 first:mt-0 font-black tracking-tight ${Tag === "h3" ? "text-xl" : "text-base"}`}>
        {children}
      </Tag>
    )];
  }) satisfies [BLOCKS, NonNullable<Options["renderNode"]>[string]][]);
}

export function RichText({ content, nestedHeadings = false }: { content: Document; nestedHeadings?: boolean }) {
  return (
    <div className="prose prose-neutral max-w-none prose-headings:font-black prose-a:underline">
      {documentToReactComponents(content, {
        renderNode: {
          ...(nestedHeadings ? updateHeadings(content.content) : {}),
          [BLOCKS.PARAGRAPH]: (_, children) => (
            <p className="mb-6 last:mb-0">{children}</p>
          ),

          [BLOCKS.UL_LIST]: (_, children) => (
            <ul className="list-disc pl-6">{children}</ul>
          ),

          [BLOCKS.OL_LIST]: (_, children) => (
            <ol className="list-decimal pl-6">{children}</ol>
          ),

          [BLOCKS.LIST_ITEM]: (_, children) => <li>{children}</li>,

          [BLOCKS.EMBEDDED_ASSET]: (node) => {
            const media = getContentfulMedia(node.data?.target);
            if (!media) return null;
            if (media.kind === "file") {
              return (
                <p className="my-6">
                  <a href={media.url} target="_blank" rel="noopener noreferrer">
                    {media.title ? `Open ${media.title}` : "Open original attachment"}
                  </a>
                </p>
              );
            }
            return <InlineMedia media={media} />;
          },

          [INLINES.HYPERLINK]: (node, children) => (
            <Link
              href={node.data.uri}
              target="_blank"
              rel="noopener noreferrer"
            >
              {children}
            </Link>
          ),
        },
      })}
    </div>
  );
}
