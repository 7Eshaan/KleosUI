"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export interface HoverPreviewProps {
  content: string;
  targets: readonly {
    text: string;
    src: string;
    alt?: string;
    href?: string;
  }[];
  accent?: string;
  size?: number;
  rotation?: number;
  distance?: number;
  corner?: number;
  delay?: number;
  position?: "above" | "below";
  onSelect?: (index: number) => void;
  className?: string;
}

export function HoverPreview({
  content,
  targets,
  accent = "#fc0249",
  size = 200,
  rotation = 12,
  distance = 24,
  corner = 14,
  delay = 180,
  position = "above",
  onSelect,
  className,
}: HoverPreviewProps) {
  const [point, setPoint] = useState<{
    i: number;
    x: number;
    y: number;
    angle: number;
    side: number;
  } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const root = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const last = useRef(0);
  function hide() {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setPoint(null), delay);
  }
  useEffect(() => {
    function close() {
      clearTimeout(timer.current);
      setPoint(null);
    }
    function outside(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) close();
    }
    document.addEventListener("pointerdown", outside);
    window.addEventListener("scroll", close, true);
    return () => {
      clearTimeout(timer.current);
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("scroll", close, true);
    };
  }, []);
  function show(i: number, el: HTMLElement, x?: number, y?: number) {
    clearTimeout(timer.current);
    const box = el.getBoundingClientRect();
    const px = x ?? box.left + box.width / 2,
      py = y ?? box.top + box.height / 2;
    const side =
      position === "above"
        ? py < size + distance && py < innerHeight / 2
          ? 1
          : -1
        : py > innerHeight - size - distance && py > innerHeight / 2
          ? -1
          : 1;
    const margin = Math.min(size / 2, innerWidth * 0.35) + 16;
    const angle =
      reduce || !x || !last.current
        ? 0
        : Math.max(-rotation, Math.min(rotation, (px - last.current) * 0.45));
    last.current = px;
    setPoint({
      i,
      x: Math.max(margin, Math.min(innerWidth - margin, px)),
      y: py + side * distance,
      angle,
      side,
    });
  }
  const item = point && targets[point.i];
  return (
    <span ref={root} className={className}>
      {content.split(/(\{\d+\})/).map((part, k) => {
        if (k % 2 === 0) return part;
        const i = Number(part.slice(1, -1)),
          target = targets[i];
        if (!target) return part;
        const Tag = target.href ? "a" : "button";
        return (
          <Tag
            key={k}
            onKeyDown={(e) => {
              if (e.key === "Escape") setPoint(null);
            }}
            href={target.href}
            type={target.href ? undefined : "button"}
            style={{
              font: "inherit",
              fontWeight: 550,
              letterSpacing: "inherit",
              background: "none",
              border: 0,
              padding: 0,
              color: accent,
              textDecoration: "underline",
              textUnderlineOffset: ".22em",
              textDecorationThickness: ".06em",
              textDecorationColor:
                point?.i === i
                  ? accent
                  : "color-mix(in srgb, " + accent + " 40%, transparent)",
              cursor: "pointer",
            }}
            onPointerMove={(e) => {
              if (e.pointerType !== "touch" && !reduce)
                show(i, e.currentTarget, e.clientX, e.clientY);
            }}
            onPointerEnter={(e) => {
              if (e.pointerType !== "touch") show(i, e.currentTarget);
            }}
            onPointerLeave={(e) => {
              if (e.pointerType !== "touch") {
                last.current = 0;
                hide();
              }
            }}
            onFocus={(e) => show(i, e.currentTarget)}
            onBlur={hide}
            onClick={(e) => {
              show(i, e.currentTarget);
              onSelect?.(i);
            }}
          >
            {target.text}
          </Tag>
        );
      })}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {point && item && (
              <motion.img
                key={point.i}
                src={item.src}
                alt={item.alt ?? item.text}
                initial={{
                  opacity: 0,
                  scale: reduce ? 1 : 0.76,
                  x: point.x,
                  y: point.y,
                }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  x: point.x,
                  y: point.y,
                  rotate: point.angle,
                }}
                exit={{
                  opacity: 0,
                  scale: reduce ? 1 : 0.85,
                  transition: { duration: 0.14 },
                }}
                transition={
                  reduce
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 340, damping: 25 }
                }
                style={{
                  position: "fixed",
                  zIndex: 2147483646,
                  left: 0,
                  top: 0,
                  translate: point.side < 0 ? "-50% -100%" : "-50% 0",
                  transformOrigin: point.side < 0 ? "bottom" : "top",
                  width: "min(" + size + "px,70vw,40vh)",
                  aspectRatio: "1",
                  objectFit: "cover",
                  borderRadius: corner,
                  pointerEvents: "none",
                  boxShadow: "0 12px 36px #0004",
                }}
              />
            )}
          </AnimatePresence>,
          document.body,
        )}
    </span>
  );
}
