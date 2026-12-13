"use client";

import { MotionConfig, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Copy } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { Magnetic } from "./Magnetic";

const email = "me@aniekan.dev";
const recipient = encodeURIComponent(email);
const mailto = `mailto:${email}`;
const providers = [
  { label: "Gmail", href: `https://mail.google.com/mail/?view=cm&fs=1&to=${recipient}` },
  { label: "Outlook (personal)", href: `https://outlook.live.com/mail/0/deeplink/compose?to=${recipient}` },
  { label: "Outlook (work or school)", href: `https://outlook.office.com/mail/deeplink/compose?to=${recipient}` },
];

const triggerClass = "inline-block px-10 py-5 bg-ink text-white font-bold uppercase tracking-wide hover:bg-ink/80 motion-safe:transition-colors motion-safe:duration-200 motion-safe:active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4";
const actionClass = "flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm font-bold hover:bg-ink/5 focus-visible:outline-2 focus-visible:-outline-offset-2 motion-safe:transition-colors motion-safe:duration-200";

const subscribe = () => () => {};
const supportsPopover = () => "popoverTargetElement" in HTMLButtonElement.prototype;
const serverSnapshot = () => false;

export function ContactEmail() {
  const id = useId();
  const enhanced = useSyncExternalStore(subscribe, supportsPopover, serverSnapshot);
  const reducedMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const anchor = useRef<HTMLDivElement>(null);
  const popover = useRef<HTMLDivElement>(null);
  const copyRequest = useRef(0);

  useLayoutEffect(() => {
    const trigger = anchor.current;
    const panel = popover.current;
    if (!open || !trigger || !panel) return;

    const viewport = window.visualViewport;
    const update = () => {
      const width = viewport?.width ?? document.documentElement.clientWidth;
      const height = viewport?.height ?? document.documentElement.clientHeight;
      const left = viewport?.offsetLeft ?? 0;
      const top = viewport?.offsetTop ?? 0;
      const gutter = 12;
      const gap = 8;
      panel.style.maxWidth = `${width - 2 * gutter}px`;
      panel.style.maxHeight = `${height - 2 * gutter}px`;

      const bounds = trigger.getBoundingClientRect();
      const { width: panelWidth, height: panelHeight } = panel.getBoundingClientRect();
      const centered = bounds.left + (bounds.width - panelWidth) / 2;
      const below = bounds.bottom + gap;
      const above = bounds.top - gap - panelHeight;
      const bottomLimit = top + height - gutter - panelHeight;
      const desiredTop = below <= bottomLimit ? below : above;
      panel.style.left = `${Math.max(left + gutter, Math.min(centered, left + width - gutter - panelWidth))}px`;
      panel.style.top = `${Math.max(top + gutter, Math.min(desiredTop, bottomLimit))}px`;
      panel.style.visibility = "visible";
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(trigger);
    observer.observe(panel);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    viewport?.addEventListener("scroll", update);
    viewport?.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      viewport?.removeEventListener("scroll", update);
      viewport?.removeEventListener("resize", update);
      panel.style.visibility = "";
    };
  }, [open]);

  async function copyEmail() {
    const request = ++copyRequest.current;
    let feedback: string;
    try {
      await navigator.clipboard.writeText(email);
      feedback = "Email address copied.";
    } catch {
      feedback = "Couldn’t copy. Select the address to copy it manually.";
    }
    if (request === copyRequest.current) setMessage(feedback);
  }

  return (
    <>
      <div ref={anchor} className="inline-block">
        <MotionConfig reducedMotion="user">
          <Magnetic strength={reducedMotion ? 0 : undefined}>
            {enhanced ? (
              <button
                type="button"
                popoverTarget={id}
                aria-controls={id}
                aria-expanded={open}
                className={`${triggerClass} cursor-pointer`}
                onClick={(event) => event.currentTarget.focus({ preventScroll: true })}
              >
                Email me
              </button>
            ) : (
              <a href={`${mailto}?subject=Portfolio%20Inquiry&body=Hello%20Aniekan,`} className={triggerClass}>
                Email me
              </a>
            )}
          </Magnetic>
        </MotionConfig>
      </div>

      {enhanced && (
        <div
          ref={popover}
          id={id}
          popover="auto"
          role="group"
          aria-label="Email options"
          className="invisible fixed inset-auto m-0 w-72 overflow-y-auto overscroll-contain border border-ink/15 bg-white p-1 text-left text-ink shadow-lg"
          onToggle={(event) => {
            const isOpen = event.currentTarget.matches(":popover-open");
            setOpen(isOpen);
            if (!isOpen) {
              copyRequest.current++;
              setMessage("");
            }
          }}
        >
          {providers.map(({ label, href }) => (
            <a key={label} href={href} target="_blank" rel="noopener noreferrer" className={actionClass}>
              <span>{label}<span className="sr-only"> (opens in a new tab)</span></span>
              <ArrowUpRight size={16} aria-hidden="true" className="shrink-0" />
            </a>
          ))}
          <a href={mailto} className={actionClass}>Default email application</a>
          <button type="button" className={`${actionClass} cursor-pointer`} onClick={copyEmail}>
            Copy email address
            <Copy size={16} aria-hidden="true" className="shrink-0" />
          </button>
          <div className="border-t border-ink/10 px-3 py-2 text-xs text-ink/70">
            <p className="select-all wrap-anywhere">{email}</p>
            <p role="status">{message}</p>
          </div>
        </div>
      )}
    </>
  );
}
