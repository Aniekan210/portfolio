"use client";

import { Minus, Plus, RotateCcw, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import type { ContentfulMedia } from "@/lib/contentful-media";

const fit = { scale: 1, x: 0, y: 0 };
const maxZoom = 5;
const buttonClass = "inline-flex min-h-11 min-w-11 items-center justify-center rounded border border-ink/15 hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-40";

type Point = { x: number; y: number };

function constrain(viewport: HTMLElement, scale: number, x: number, y: number) {
  const surface = viewport.querySelector<HTMLElement>("img, canvas");
  if (!surface || scale === 1) return { scale, x: 0, y: 0 };
  const limitX = Math.max(0, (surface.offsetWidth * scale - viewport.clientWidth) / 2);
  const limitY = Math.max(0, (surface.offsetHeight * scale - viewport.clientHeight) / 2);
  return { scale, x: Math.max(-limitX, Math.min(limitX, x)), y: Math.max(-limitY, Math.min(limitY, y)) };
}

function gesture(points: Point[]) {
  const [first, second] = points;
  if (!second) return { ...first, distance: 0 };
  return {
    x: (first.x + second.x) / 2,
    y: (first.y + second.y) / 2,
    distance: Math.hypot(first.x - second.x, first.y - second.y),
  };
}

export function MediaViewer({ media, trigger, initialTime, onDismiss }: {
  media: ContentfulMedia;
  trigger: HTMLAnchorElement;
  initialTime: number;
  onDismiss: (time?: number) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const backdrop = useRef(false);
  const [view, setView] = useState(fit);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const isVideo = media.kind === "video";
  const showDetail = isVideo && view.scale > 1 && ready && !failed;

  useLayoutEffect(() => {
    const modal = dialog.current!;
    const player = video.current;
    const root = document.documentElement.style;
    const body = document.body.style;
    const rootOverflow = root.overflow;
    const bodyOverflow = body.overflow;
    modal.showModal();
    root.overflow = "hidden";
    body.overflow = "hidden";
    close.current?.focus({ preventScroll: true });
    return () => {
      player?.pause();
      if (modal.open) modal.close();
      root.overflow = rootOverflow;
      body.overflow = bodyOverflow;
      if (trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [trigger]);

  useEffect(() => {
    const viewport = stage.current!;
    function onWheel(event: WheelEvent) {
      if (!ready || failed || !event.deltaY) return;
      event.preventDefault();
      const step = event.deltaMode ? event.deltaY * 16 : event.deltaY;
      const scaleBy = Math.exp(-Math.max(-150, Math.min(150, step)) * 0.004);
      setView((current) => constrain(viewport, Math.max(1, Math.min(maxZoom, current.scale * scaleBy)), current.x, current.y));
    }
    const observer = new ResizeObserver(() => {
      setView((current) => {
        const next = constrain(viewport, current.scale, current.x, current.y);
        return next.x === current.x && next.y === current.y ? current : next;
      });
    });
    observer.observe(viewport);
    viewport.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      observer.disconnect();
      viewport.removeEventListener("wheel", onWheel);
    };
  }, [ready, failed]);

  useEffect(() => {
    if (!showDetail) return;
    const player = video.current!;
    const surface = canvas.current!;
    const context = surface.getContext("2d");
    if (!context) return;

    let cancelFrame: (() => void) | undefined;
    // Keep one player and leave its native controls at their original scale.
    // The canvas mirrors decoded frames only while detail mode is active.
    function draw() {
      if (player.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
      if (surface.width !== player.videoWidth || surface.height !== player.videoHeight) {
        surface.width = player.videoWidth;
        surface.height = player.videoHeight;
      }
      context!.drawImage(player, 0, 0);
    }
    function schedule() {
      cancelFrame?.();
      draw();
      if (player.paused || player.ended) return;
      if (typeof player.requestVideoFrameCallback === "function") {
        const frame = player.requestVideoFrameCallback(schedule);
        cancelFrame = () => player.cancelVideoFrameCallback(frame);
      } else {
        const frame = requestAnimationFrame(schedule);
        cancelFrame = () => cancelAnimationFrame(frame);
      }
    }
    const events = ["loadeddata", "seeked", "play", "pause", "resize"];
    for (const event of events) player.addEventListener(event, schedule);
    schedule();
    return () => {
      cancelFrame?.();
      for (const event of events) player.removeEventListener(event, schedule);
    };
  }, [showDetail]);

  function changeZoom(amount: number) {
    setView((current) => {
      const scale = Math.max(1, Math.min(maxZoom, Math.round((current.scale + amount) * 100) / 100));
      return { scale, x: 0, y: 0 };
    });
  }

  function startGesture(event: PointerEvent<HTMLDivElement>) {
    if (!ready || failed || event.button !== 0 || pointers.current.size === 2) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }

  function moveGesture(event: PointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(event.pointerId)) return;
    const before = gesture([...pointers.current.values()]);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const after = gesture([...pointers.current.values()]);
    const viewport = event.currentTarget;

    setView((current) => {
      const factor = before.distance && after.distance ? after.distance / before.distance : 1;
      const scale = Math.max(1, Math.min(maxZoom, current.scale * factor));
      return constrain(viewport, scale, current.x + after.x - before.x, current.y + after.y - before.y);
    });
  }

  function dismiss() {
    const player = video.current;
    player?.pause();
    onDismiss(player && player.readyState >= HTMLMediaElement.HAVE_METADATA ? player.currentTime : undefined);
  }

  const transform = `translate(${view.x}px, ${view.y}px) scale(${view.scale})`;
  const unavailable = failed || !ready;
  const title = media.title ? `Media viewer: ${media.title}` : `${isVideo ? "Video" : "Image"} viewer`;

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden overscroll-none bg-transparent p-2 text-ink backdrop:bg-black/75 sm:p-6"
      onClose={(event) => { if (!event.currentTarget.open) dismiss(); }}
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const first = event.currentTarget.querySelector<HTMLButtonElement>("[data-zoom-control]:enabled");
        if (event.shiftKey && event.target === first) {
          event.preventDefault();
          close.current?.focus();
        } else if (!event.shiftKey && event.target === close.current) {
          event.preventDefault();
          first?.focus();
        }
      }}
      onPointerDown={(event) => { backdrop.current = event.target === event.currentTarget; }}
      onClick={(event) => {
        if (backdrop.current && event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <div className="relative mx-auto flex h-full max-w-[100rem] flex-col overflow-hidden rounded-lg bg-white">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-ink/15 p-2 pr-16 sm:p-3 sm:pr-18">
          <div role="group" aria-label="Zoom controls" className="flex items-center gap-2 [&>button]:shrink-0">
            <button type="button" data-zoom-control className={buttonClass} aria-label="Zoom out" disabled={unavailable || view.scale === 1} onClick={() => changeZoom(-0.5)}>
              <Minus size={18} />
            </button>
            <output aria-label="Zoom level" className="min-w-12 text-center text-sm tabular-nums">
              {Math.round(view.scale * 100)}%
            </output>
            <button type="button" data-zoom-control className={buttonClass} aria-label="Zoom in" disabled={unavailable || view.scale === maxZoom} onClick={() => changeZoom(0.5)}>
              <Plus size={18} />
            </button>
            <button type="button" data-zoom-control className={buttonClass} aria-label="Reset zoom to fit" onClick={() => setView(fit)}>
              <RotateCcw size={16} />
            </button>
          </div>
          <a href={media.url} target="_blank" rel="noopener noreferrer" className="py-2 text-sm font-bold underline focus-visible:outline-2 focus-visible:outline-offset-2">
            Open original
          </a>
        </div>
        <div
          ref={stage}
          role="group"
          aria-label="Media display. Use the arrow keys to pan when zoomed."
          tabIndex={view.scale > 1 && !unavailable ? 0 : -1}
          className={`${!isVideo || showDetail ? "flex" : "hidden"} min-h-0 flex-1 touch-none select-none items-center justify-center overflow-hidden bg-ink/5 focus-visible:outline-2 focus-visible:-outline-offset-2 ${view.scale > 1 ? "cursor-grab active:cursor-grabbing" : ""}`}
          onKeyDown={(event) => {
            const steps: Record<string, Point> = {
              ArrowLeft: { x: 40, y: 0 },
              ArrowRight: { x: -40, y: 0 },
              ArrowUp: { x: 0, y: 40 },
              ArrowDown: { x: 0, y: -40 },
            };
            const step = steps[event.key];
            if (!step || view.scale === 1) return;
            event.preventDefault();
            const viewport = event.currentTarget;
            setView((current) => constrain(viewport, current.scale, current.x + step.x, current.y + step.y));
          }}
          onPointerDown={startGesture}
          onPointerMove={moveGesture}
          onLostPointerCapture={(event) => pointers.current.delete(event.pointerId)}
        >
          {showDetail && <canvas ref={canvas} aria-hidden="true" className="pointer-events-none max-h-full max-w-full object-contain" style={{ transform }} />}
          {media.kind === "image" && !failed && (
            // The viewer needs the original pixels, including when zoomed.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={media.url} alt={media.alt} draggable={false} className="pointer-events-none max-h-full max-w-full object-contain" style={{ transform }} onLoad={() => setReady(true)} onError={() => setFailed(true)} />
          )}
          {failed && <p role="status" className="p-4 text-sm">This image could not be loaded. You can open the original above.</p>}
        </div>
        {media.kind === "video" && (
          <div className={`flex min-h-0 items-center justify-center bg-ink ${showDetail ? "h-[min(24dvh,10rem)] shrink-0" : "flex-1"}`}>
            <video
              ref={video}
              aria-label={media.title || "Case study video"}
              controls
              playsInline
              preload="metadata"
              className={`block h-full max-w-full object-contain fullscreen:w-full ${showDetail ? "w-full" : ""}`}
              onLoadedMetadata={(event) => {
                const player = event.currentTarget;
                if (initialTime > 0) player.currentTime = initialTime;
                setReady(player.videoWidth > 0 && player.videoHeight > 0);
              }}
              onError={() => setFailed(true)}
            >
              <source src={media.url} type={media.mime} onError={() => setFailed(true)} />
            </video>
          </div>
        )}
        {isVideo && failed && <p role="status" className="p-4 text-sm">This video could not be played here. You can open the original above.</p>}
        <button ref={close} type="button" className={`${buttonClass} absolute top-2 right-2 sm:top-3 sm:right-3`} aria-label="Close media viewer" onClick={() => dialog.current?.close()}>
          <X size={20} />
        </button>
      </div>
    </dialog>
  );
}
