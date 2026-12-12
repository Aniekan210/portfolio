"use client";

import Image from "next/image";
import { Maximize2 } from "lucide-react";
import { useRef, useState, type MouseEvent } from "react";
import type { ContentfulMedia } from "@/lib/contentful-media";
import type { MediaViewer as Viewer } from "./MediaViewer";

const expandClass = "inline-flex min-h-11 items-center gap-2 rounded border border-ink/15 bg-white px-3 text-sm font-bold text-ink hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2";

export function InlineMedia({ media }: { media: ContentfulMedia }) {
  const video = useRef<HTMLVideoElement>(null);
  const loading = useRef(false);
  const [failed, setFailed] = useState(false);
  const [viewer, setViewer] = useState<{
    Component: typeof Viewer;
    trigger: HTMLAnchorElement;
    position: number;
  }>();
  const { url, dimensions } = media;

  async function expand(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        typeof HTMLDialogElement === "undefined" || !HTMLDialogElement.prototype.showModal) return;

    event.preventDefault();
    if (loading.current) return;
    loading.current = true;
    const trigger = event.currentTarget;
    try {
      const { MediaViewer } = await import("./MediaViewer");
      if (!trigger.isConnected) return;
      for (const player of trigger.closest("main")?.querySelectorAll<HTMLVideoElement>("video[data-case-study-video]") ?? []) {
        player.pause();
      }
      setViewer({ Component: MediaViewer, trigger, position: video.current?.currentTime ?? 0 });
    } catch {
      if (trigger.isConnected) window.location.assign(url);
    } finally {
      loading.current = false;
    }
  }

  return (
    <figure className="my-6">
      {media.kind === "image" ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={expand}
          aria-label={media.alt ? `Expand image: ${media.alt}` : "Expand image"}
          className="group relative inline-block max-w-full cursor-zoom-in rounded-lg align-top focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          {failed ? (
            <span className="inline-block rounded-lg border border-ink/15 py-3 pl-3 pr-17 text-sm">
              {media.alt ? `Image unavailable: ${media.alt}` : "Image unavailable"}
            </span>
          ) : (
            <Image
              src={url}
              alt={media.alt}
              width={dimensions?.width ?? 1200}
              height={dimensions?.height ?? 800}
              sizes={`auto, (min-width: 768px) min(${Math.min(dimensions?.width ?? 672, 672)}px, calc(100vw - 408px)), min(${dimensions?.width ?? 1200}px, calc(100vw - 48px))`}
              quality={90}
              unoptimized={!media.optimize}
              className="m-0 block h-auto max-w-full rounded-lg"
              onError={() => setFailed(true)}
            />
          )}
          <span aria-hidden="true" className={`${expandClass} absolute bottom-2 right-2 !p-3 group-hover:border-ink`}>
            <Maximize2 size={16} />
          </span>
        </a>
      ) : (
        <>
          <video
            ref={video}
            data-case-study-video
            aria-label={media.title || "Case study video"}
            controls
            playsInline
            preload="none"
            width={dimensions?.width}
            height={dimensions?.height}
            className="block h-auto w-full rounded-lg bg-ink object-contain"
            style={{ aspectRatio: `auto ${dimensions ? `${dimensions.width} / ${dimensions.height}` : "16 / 9"}` }}
            onError={() => setFailed(true)}
          >
            <source src={url} type={media.mime} onError={() => setFailed(true)} />
          </video>
          {failed && <p role="status" className="mt-2 text-sm">This video could not be played here.</p>}
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={expand}
              aria-label={media.title ? `Expand video: ${media.title}` : undefined}
              className={expandClass}
            >
              <Maximize2 size={16} aria-hidden="true" />
              Expand video
            </a>
            <a href={url} target="_blank" rel="noopener noreferrer" className="text-sm underline">
              Open original video
            </a>
          </div>
        </>
      )}
      {viewer && (
        <viewer.Component
          media={media}
          trigger={viewer.trigger}
          initialTime={viewer.position}
          onDismiss={(time) => {
            if (video.current && time !== undefined) video.current.currentTime = time;
            setViewer(undefined);
          }}
        />
      )}
    </figure>
  );
}
