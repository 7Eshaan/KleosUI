"use client";
import { useRef, useEffect, type ReactNode } from "react";
export interface GradientBarsProps {
  height?: number;
  color?: string;
  crest?: string;
  background?: string;
  bars?: number;
  speed?: number;
  spread?: number;
  power?: number;
  mirror?: boolean;
  horizontal?: boolean;
  interactive?: boolean;
  paused?: boolean;
  children?: ReactNode;
  className?: string;
}
export function GradientBars({
  height = 440,
  color = "#00cee9",
  crest = "#ceffff",
  background = "#000000",
  bars = 8,
  speed = 1,
  spread = 4,
  power = 0.26,
  mirror = true,
  horizontal = false,
  interactive = true,
  paused = false,
  children,
  className,
}: GradientBarsProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current!,
      ctx = el.getContext("2d")!,
      reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      time = 0,
      previous = 0,
      visible = false,
      px = 0.5,
      py = 0.5,
      influence = 0,
      target = 0;
    function paint(now: number) {
      const dt = Math.min((now - previous) / 1000, 0.06);
      previous = now;
      const moving = !reduced.matches && !paused;
      if (moving) time += dt * speed * 0.74;
      influence += (target - influence) * dt * 5;
      const w = horizontal ? el.height : el.width,
        h = horizontal ? el.width : el.height;
      const count = Math.max(1, Math.round(bars)) * (mirror ? 2 : 1);
      ctx.save();
      if (horizontal) ctx.transform(0, 1, 1, 0, 0, 0);
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i <= count; i++) {
        const x = i / count,
          phase = mirror ? Math.abs(x - 0.5) * 2 : x;
        const y =
          0.5 +
          0.48 * Math.cos(time - phase ** 1.7 * spread * 0.55) +
          influence * (py - 0.5) * Math.exp(-28 * (px - x) ** 2) * 0.8;
        const start = Math.round(((i - 0.5) * w) / count),
          end = Math.round(((i + 0.5) * w) / count);
        const reach = h * Math.max(0.08, power) * 2.5;
        const balance = 0.5 + 0.27 * Math.sin(time * 0.41 + phase * 2);
        const gradient = ctx.createLinearGradient(
          0,
          y * h - reach * 2 * (1 - balance),
          0,
          y * h + reach * 2 * balance,
        );
        for (const sign of [-1, 1]) {
          const shift = sign * (sign === 1 ? balance : 1 - balance);
          gradient.addColorStop(1 - balance + shift, background);
          gradient.addColorStop(
            1 - balance + shift * 0.48,
            "color-mix(in srgb," + color + " 24%," + background + ")",
          );
          gradient.addColorStop(
            1 - balance + shift * 0.16,
            "color-mix(in srgb," + color + " 65%," + background + ")",
          );
          gradient.addColorStop(1 - balance + shift * 0.025, color);
        }
        gradient.addColorStop(1 - balance, crest);
        ctx.fillStyle = gradient;
        ctx.fillRect(start, 0, end - start, h);
        const shade = ctx.createLinearGradient(start, 0, end, 0);
        shade.addColorStop(0, "#0002");
        shade.addColorStop(1, "#0000");
        ctx.fillStyle = shade;
        ctx.fillRect(start, 0, end - start, h);
      }
      ctx.restore();
      if (moving && visible) frame = requestAnimationFrame(paint);
    }
    function refresh() {
      cancelAnimationFrame(frame);
      paint(performance.now());
    }
    const resize = new ResizeObserver(() => {
      const dpr = Math.min(2, devicePixelRatio);
      el.width = el.clientWidth * dpr;
      el.height = el.clientHeight * dpr;
      refresh();
    });
    const observer = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      refresh();
    });
    function move(e: PointerEvent) {
      const r = el.getBoundingClientRect(),
        x = (e.clientX - r.left) / r.width,
        y = (e.clientY - r.top) / r.height;
      px = horizontal ? y : x;
      py = horizontal ? x : y;
      target = 1;
    }
    function leave() {
      target = 0;
    }
    resize.observe(el);
    observer.observe(el);
    if (interactive) el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    reduced.addEventListener("change", refresh);
    return () => {
      resize.disconnect();
      observer.disconnect();
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      reduced.removeEventListener("change", refresh);
    };
  }, [
    color,
    crest,
    background,
    bars,
    speed,
    spread,
    power,
    mirror,
    horizontal,
    interactive,
    paused,
  ]);
  return (
    <div
      className={className}
      style={{ height, width: "100%", position: "relative", background }}
    >
      <canvas
        aria-hidden="true"
        ref={ref}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
        }}
      />
      {children && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  );
}
