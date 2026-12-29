"use client";
import { useState, useRef, useLayoutEffect } from "react";
import { motion, useReducedMotion } from "motion/react";
export interface RubberSegmentProps {
  items: readonly string[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string, index: number) => void;
  track?: string;
  thumb?: string;
  ink?: string;
  activeInk?: string;
  radius?: number;
  inset?: number;
  equal?: boolean;
  stretch?: number;
  squash?: number;
  speed?: number;
  glide?: number;
  draggable?: boolean;
  disabled?: boolean;
  size?: "Small" | "Medium" | "Large";
  className?: string;
}
export function RubberSegment({
  items,
  value,
  defaultValue,
  onChange,
  track = "#202023",
  thumb = "#fafafa",
  ink = "#d4d4d8",
  activeInk = "#111111",
  radius = 13,
  inset = 4,
  equal = true,
  stretch = 100,
  squash = 3,
  speed = 1,
  glide = 75,
  draggable = true,
  disabled = false,
  size = "Medium",
  className,
}: RubberSegmentProps) {
  const [local, set] = useState(defaultValue),
    [over, preview] = useState<number | null>(null),
    root = useRef<HTMLDivElement>(null),
    reduce = useReducedMotion();
  const active = Math.max(0, items.indexOf(value ?? local ?? "")),
    idx = over ?? active;
  const [bounds, measure] = useState({ x: 0, w: 0, from: 0, old: 0 });
  useLayoutEffect(() => {
    const el = root.current?.querySelectorAll("button")[idx];
    if (!el) return;
    function update() {
      if (!el) return;
      const x = el.offsetLeft,
        w = el.offsetWidth;
      measure((b) =>
        b.x === x && b.w === w
          ? b
          : { x, w, from: b.w ? b.x : x, old: b.w || w },
      );
    }
    update();
    const obs = new ResizeObserver(update);
    obs.observe(el);
    return () => obs.disconnect();
  }, [idx, items, inset, equal, size]);
  function choose(i: number) {
    preview(null);
    if (disabled || active === i || !items[i]) return;
    if (value === undefined) set(items[i]);
    onChange?.(items[i], i);
  }
  const { x, w, from, old } = bounds,
    extra = (Math.abs(x - from) * stretch) / 200;
  const drag = useRef<number | null>(null);
  return (
    <div
      role="radiogroup"
      aria-label="Selection"
      ref={root}
      className={
        "relative inline-flex max-w-full touch-pan-y select-none " +
        (className ?? "")
      }
      style={{
        display: equal ? "inline-grid" : "inline-flex",
        gridTemplateColumns: equal
          ? `repeat(${items.length}, minmax(0, 1fr))`
          : undefined,
        width: equal
          ? `min(100%, ${items.length * (size === "Large" ? 86 : size === "Medium" ? 75 : 67) + inset * 2}px)`
          : undefined,
        background: track,
        borderRadius: radius,
        padding: inset,
        opacity: disabled ? 0.5 : 1,
      }}
      onPointerMove={(e) => {
        if (
          drag.current === null ||
          !e.buttons ||
          (Math.abs(e.clientX - drag.current) < 3 && over === null)
        )
          return;
        const buttons = Array.from(e.currentTarget.querySelectorAll("button"));
        let i = buttons.findIndex(
          (b) => e.clientX < b.getBoundingClientRect().right,
        );
        preview(i < 0 ? items.length - 1 : i);
      }}
      onPointerCancel={() => {
        preview(null);
        drag.current = null;
      }}
      onPointerUp={(e) => {
        drag.current = null;
        if (over !== null) {
          choose(over);
          e.currentTarget
            .querySelectorAll("button")
            .item(over)
            ?.focus({ preventScroll: true });
        }
      }}
    >
      {w > 0 && (
        <motion.span
          key={x}
          aria-hidden
          className="pointer-events-none absolute left-0 shadow-sm"
          initial={{ x: from, width: old }}
          style={{
            background: thumb,
            borderRadius: Math.max(0, radius - inset),
            top: inset,
            bottom: inset,
          }}
          animate={
            reduce
              ? { x, width: w }
              : {
                  x: [
                    from,
                    (from + x - extra) / 2,
                    x + (Math.sign(x - from) * glide) / 28,
                    x,
                  ],
                  width: [old, (old + w) / 2 + extra, w - squash, w],
                  scaleY: [1, 0.92, 1 + squash / 48, 1],
                }
          }
          transition={{
            duration: reduce ? 0 : 0.38 / speed,
            times: [0, 0.43, 0.76, 1],
          }}
        />
      )}
      {items.map((item, i) => (
        <button
          type="button"
          role="radio"
          aria-checked={active === i}
          disabled={disabled}
          key={item}
          tabIndex={active === i ? 0 : -1}
          className="relative min-w-0 cursor-pointer truncate rounded-lg px-2 font-medium motion-safe:transition-colors"
          style={{
            height: { Small: 28, Medium: 34, Large: 42 }[size],
            fontSize: size === "Large" ? 15 : 13,
            color: i === idx ? activeInk : ink,
            minWidth: 0,
          }}
          onPointerDown={(e) => {
            if (draggable && e.isPrimary && e.button === 0) {
              drag.current = e.clientX;
              e.currentTarget.parentElement?.setPointerCapture(e.pointerId);
              preview(i);
            }
          }}
          onClick={(e) => {
            if (!draggable || !e.detail) choose(i);
          }}
          onKeyDown={(e) => {
            const keys: Record<string, number> = {
              ArrowRight: i + 1,
              ArrowLeft: i - 1,
              Home: 0,
              End: items.length - 1,
            };
            if (Object.hasOwn(keys, e.key)) {
              e.preventDefault();
              const next = (keys[e.key] + items.length) % items.length;
              choose(next);
              root.current?.querySelectorAll("button")[next]?.focus();
            }
          }}
        >
          {item}
        </button>
      ))}
    </div>
  );
}
