"use client";

import { useRef, useState, useEffect } from "react";
import { motion, useReducedMotion } from "motion/react";

export interface EndlessBoardProps {
  images: readonly { src: string; alt: string }[];
  columns?: 3 | 4 | 5;
  gap?: number;
  onSelect?: (index: number) => void;
  className?: string;
}

const mod = (v: number, n: number) => ((v % n) + n) % n;
export function EndlessBoard({
  images,
  columns = 4,
  gap = 10,
  onSelect,
  className,
}: EndlessBoardProps) {
  const reduce = useReducedMotion();
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [open, setOpen] = useState<number | null>(null);
  const frame = useRef(0);
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    t: number;
    vx: number;
    vy: number;
  } | null>(null);
  const moved = useRef(false);
  const root = useRef<HTMLButtonElement>(null);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const n = images.length;
  if (!n) return null;
  const stride = Math.ceil(Math.sqrt(n));
  const index = (x: number, y: number) => mod(x + y * stride, n);
  const centerX = Math.round(-pos.x);
  const center = index(centerX, Math.round(-pos.y - mod(centerX, 2) * 0.38));
  const selected = open === null ? null : images[mod(open, n)];
  function pan(x: number, y: number) {
    setPos((p) => ({ x: p.x + x, y: p.y + y }));
  }
  function view(i: number) {
    cancelAnimationFrame(frame.current);
    setOpen(i);
    onSelect?.(i);
  }
  function stop() {
    setOpen(null);
    root.current?.focus({ preventScroll: true });
  }
  function throwBoard(vx: number, vy: number, t: number) {
    if (reduce || Math.hypot(vx, vy) < 0.0001) return;
    frame.current = requestAnimationFrame((now) => {
      const dt = Math.max(1, Math.min(40, now - t));
      const damping = Math.exp(-dt / 175);
      pan(vx * dt, vy * dt);
      throwBoard(vx * damping, vy * damping, now);
    });
  }
  const radius = Math.ceil(columns / 2) + 1;
  const tiles = [];
  for (
    let x = -Math.floor(pos.x) - radius;
    x <= -Math.floor(pos.x) + radius;
    x++
  ) {
    for (
      let y = -Math.floor(pos.y) - radius;
      y <= -Math.floor(pos.y) + radius;
      y++
    ) {
      const dx = x + pos.x,
        dy = y + pos.y + mod(x, 2) * 0.38;
      if (
        Math.abs(dx) > columns / 2 + 0.65 ||
        Math.abs(dy) > columns * 0.35 + 0.65
      )
        continue;
      const i = index(x, y);
      tiles.push(
        <img
          key={x + "," + y}
          src={images[i].src}
          alt=""
          draggable={false}
          decoding="async"
          data-cell={i}
          className="absolute aspect-square cursor-zoom-in rounded-[6%] object-cover motion-safe:transition-transform hover:scale-[1.035]"
          style={{
            width: `calc(${100 / columns}% - ${gap}px)`,
            left: `${50 + (dx * 100) / columns}%`,
            top: `calc(50% + ${(dy * 100) / columns}cqw)`,
            translate: "-50% -50%",
          }}
        />,
      );
    }
  }
  return (
    <button
      type="button"
      ref={root}
      aria-expanded={!!selected}
      aria-label={
        selected
          ? "Close " + selected.alt
          : "Photo board. Pan with arrows and press Enter to enlarge " +
            images[center].alt
      }
      className={`relative w-full cursor-grab overflow-hidden rounded-2xl select-none focus-visible:outline-2 focus-visible:outline-offset-2 active:cursor-grabbing ${className ?? ""}`}
      style={{
        containerType: "inline-size",
        aspectRatio: "1.55",
        touchAction: "pan-y pinch-zoom",
      }}
      onPointerDown={(e) => {
        if (selected || e.button !== 0 || !e.isPrimary) return;
        cancelAnimationFrame(frame.current);
        moved.current = false;
        drag.current = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          t: e.timeStamp,
          vx: 0,
          vy: 0,
        };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId || !e.buttons) return;
        const dx = e.clientX - d.x,
          dy = e.clientY - d.y;
        if (!moved.current && Math.hypot(dx, dy) < 5) return;
        moved.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        const unit = columns / e.currentTarget.clientWidth,
          dt = Math.max(8, e.timeStamp - d.t);
        pan(dx * unit, dy * unit);
        drag.current = {
          id: d.id,
          x: e.clientX,
          y: e.clientY,
          t: e.timeStamp,
          vx: (dx * unit) / dt,
          vy: (dy * unit) / dt,
        };
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
      onPointerLeave={() => {
        if (!moved.current) drag.current = null;
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        drag.current = null;
        if (moved.current && e.timeStamp - d.t < 75)
          throwBoard(d.vx, d.vy, performance.now());
      }}
      onClick={(e) => {
        if (selected) {
          stop();
          return;
        }
        if (e.detail === 0) {
          view(center);
          return;
        }
        if (moved.current) return;
        const cell = (e.target as HTMLElement).dataset.cell;
        if (cell !== undefined) view(Number(cell));
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && selected) {
          stop();
          return;
        }
        if (
          !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)
        )
          return;
        e.preventDefault();
        cancelAnimationFrame(frame.current);
        const dir = e.key === "ArrowLeft" || e.key === "ArrowUp" ? 1 : -1;
        if (open !== null) view(mod(open - dir, n));
        else if (e.key === "ArrowLeft" || e.key === "ArrowRight") pan(dir, 0);
        else pan(0, dir);
      }}
    >
      {tiles}
      {selected ? (
        <motion.span
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute inset-0 grid cursor-zoom-out place-items-center bg-black/80 p-4 text-white backdrop-blur-md"
        >
          <motion.img
            key={open}
            initial={reduce ? false : { scale: 0.82, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="absolute h-[80%] w-[90%] object-contain"
            src={selected.src}
            alt={selected.alt}
          />
          <span className="absolute top-2 right-4 text-2xl">×</span>
          <span className="absolute bottom-[1%] text-xs">{selected.alt}</span>
        </motion.span>
      ) : (
        <span className="sr-only" aria-live="polite">
          {images[center].alt}
        </span>
      )}
    </button>
  );
}
