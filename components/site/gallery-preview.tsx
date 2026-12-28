"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { ComponentSlug } from "@/lib/catalog";
import { LiveComponentDemo } from "./component-demos";

// Keep each demo's own hover, drag, wheel and touch handling. A stationary
// activation belongs to the caption link, which is also the keyboard entry.
export function GalleryPreview({
  slug,
  link,
}: {
  slug: ComponentSlug;
  link: RefObject<HTMLAnchorElement | null>;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const press = useRef<{ x: number; y: number; dragged: boolean } | null>(null);

  useEffect(() => {
    const root = frame.current!;
    const removeTabStops = () => {
      for (const el of root.querySelectorAll<HTMLElement>(
        "a,button,input,select,textarea,[tabindex],[contenteditable]",
      )) {
        if (el.tabIndex !== -1) el.tabIndex = -1;
      }
    };
    removeTabStops();
    const observer = new MutationObserver(removeTabStops);
    observer.observe(root, {
      subtree: true,
      childList: true,
      attributeFilter: ["tabindex"],
    });

    // Include the card padding in the scroll target. At either boundary
    // the document resumes scrolling normally.
    const scrollable = [
      "image-reveal",
      "card-stack-scroll",
      "scroll-reveal",
      "perspective-grid",
    ].includes(slug);
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey || !event.deltaY) return;
      const viewport = root.querySelector<HTMLElement>(".overflow-y-auto");
      if (!viewport || viewport.contains(event.target as Node)) return;
      const before = viewport.scrollTop;
      viewport.scrollTop +=
        event.deltaY *
        (event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? viewport.clientHeight
            : 1);
      if (viewport.scrollTop !== before) event.preventDefault();
    };
    if (scrollable) root.addEventListener("wheel", wheel, { passive: false });
    return () => {
      observer.disconnect();
      root.removeEventListener("wheel", wheel);
    };
  }, [slug]);

  return (
    <div
      ref={frame}
      data-gallery-preview
      aria-hidden="true"
      className="flex h-full w-full cursor-pointer items-center justify-center p-5"
      onDragStartCapture={(e) => e.preventDefault()}
      onPointerDownCapture={(e) => {
        press.current = { x: e.clientX, y: e.clientY, dragged: !e.isPrimary };
      }}
      onPointerMoveCapture={(e) => {
        const start = press.current;
        if (
          start &&
          e.buttons &&
          Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6
        )
          start.dragged = true;
      }}
      onPointerCancelCapture={() => {
        press.current = null;
      }}
      onClickCapture={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const start = press.current;
        press.current = null;
        if (
          !start ||
          start.dragged ||
          Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6
        )
          return;
        if (e.metaKey || e.ctrlKey || e.shiftKey)
          window.open(link.current?.href, "_blank", "noopener");
        else link.current?.click();
      }}
      onAuxClickCapture={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.button === 1)
          window.open(link.current?.href, "_blank", "noopener");
      }}
    >
      <LiveComponentDemo slug={slug} compact />
    </div>
  );
}
