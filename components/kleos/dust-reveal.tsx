"use client";

import { useRef, useEffect, useState } from "react";

export interface DustRevealProps {
  text: string;
  label?: string;
  color?: string;
  density?: number;
  revealed?: boolean;
  onChange?: (shown: boolean) => void;
  className?: string;
}

export function DustReveal({
  text,
  label = "Reveal text",
  color = "currentColor",
  density = 1,
  revealed,
  onChange,
  className,
}: DustRevealProps) {
  const [local, setLocal] = useState(false);
  const shown = revealed ?? local;
  const canvas = useRef<HTMLCanvasElement>(null);
  const phrase = useRef<HTMLSpanElement>(null);
  const origin = useRef([0.5, 0.5]);
  const progress = useRef(shown ? 1 : 0);
  useEffect(() => {
    const el = canvas.current!,
      span = phrase.current!;
    const ctx = el.getContext("2d");
    if (!ctx) {
      span.style.opacity = shown ? "1" : "0";
      return;
    }
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      w = 0,
      h = 0,
      visible = false,
      last = 0;
    let dots: number[][] = [];
    function draw(now: number) {
      const dt = Math.min(40, now - last);
      if (dt < 30 && !motion.matches) {
        frame = requestAnimationFrame(draw);
        return;
      }
      last = now;
      const t = motion.matches ? 0 : now * 0.001;
      const p = (progress.current = motion.matches
        ? Number(shown)
        : Math.min(
            1,
            Math.max(0, progress.current + ((shown ? 1 : -1) * dt) / 540),
          ));
      const ox = w * origin.current[0],
        oy = h * origin.current[1];
      const radius = Math.hypot(Math.max(w - ox, ox), Math.max(h - oy, oy)) * p;
      span.style.opacity = p ? "1" : "0";
      span.style.clipPath =
        p === 1 ? "none" : `circle(${radius}px at ${ox}px ${oy}px)`;
      ctx!.clearRect(0, 0, w, h);
      ctx!.fillStyle = getComputedStyle(el).color;
      if (p === 1) return;
      for (const [x, y, s, phase] of dots) {
        const dx = x - ox,
          dy = y - oy;
        const d = Math.hypot(dx, dy) || 1;
        const kick = Math.max(0, radius - d);
        const alpha = Math.max(0, 1 - kick / 22) * (1 - p * p * p);
        if (!alpha) continue;
        ctx!.globalAlpha = alpha * (0.62 + 0.34 * Math.sin(t * 2 + phase));
        ctx!.fillRect(
          x + Math.cos(t + phase) * 2 + (dx / d) * kick * 1.4,
          y + Math.sin(t * 1.4 + phase) * 2 + (dy / d) * kick * 1.4,
          s,
          s,
        );
      }
      if (visible && !motion.matches) frame = requestAnimationFrame(draw);
    }
    function restart() {
      cancelAnimationFrame(frame);
      if (visible) {
        last = 0;
        draw(performance.now());
      }
    }
    const resize = new ResizeObserver(() => {
      w = el.clientWidth;
      h = el.clientHeight;
      const dpr = Math.min(devicePixelRatio, 2);
      el.width = w * dpr;
      el.height = h * dpr;
      ctx.scale(dpr, dpr);
      dots = Array.from(
        { length: Math.min(16000, w * h * 0.45 * density) },
        () => [
          Math.random() * w,
          Math.random() * h,
          Math.random() * 1.5 + 0.55,
          Math.random() * 6.28,
        ],
      );
      restart();
    });
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      restart();
    });
    resize.observe(el);
    observer.observe(el);
    motion.addEventListener("change", restart);
    return () => {
      resize.disconnect();
      observer.disconnect();
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", restart);
    };
  }, [shown, density]);
  return (
    <button
      type="button"
      aria-expanded={shown}
      aria-label={shown ? "Hide " + text : label}
      className={`relative inline-block max-w-full cursor-pointer rounded-md align-baseline break-words select-none ${className ?? ""}`}
      onClick={(e) => {
        const b = e.currentTarget.getBoundingClientRect();
        origin.current = e.detail
          ? [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]
          : [0.5, 0.5];
        if (revealed === undefined) setLocal(!shown);
        onChange?.(!shown);
      }}
    >
      <span
        ref={phrase}
        aria-hidden
        className="block rounded-md px-1.5"
        style={{ opacity: 0 }}
      >
        {text}
      </span>
      <canvas
        ref={canvas}
        aria-hidden
        className="pointer-events-none absolute inset-0 size-full rounded-md"
        style={{ color }}
      />
    </button>
  );
}
