"use client";
import { useRef, useEffect, type ReactNode } from "react";
export interface VoxelArcProps {
  height?: number;
  color?: string;
  accent?: string;
  background?: string;
  density?: number;
  size?: number;
  horizon?: number;
  curve?: number;
  amplitude?: number;
  speed?: number;
  glow?: number;
  interactive?: boolean;
  paused?: boolean;
  children?: ReactNode;
  className?: string;
}
export function VoxelArc({
  height = 440,
  color = "#00bcd9",
  accent = "#b0faff",
  background = "#02080d",
  density = 1,
  size = 0.58,
  horizon = 0.55,
  curve = 0.5,
  amplitude = 1,
  speed = 0.5,
  glow = 1,
  interactive = true,
  paused = false,
  children,
  className,
}: VoxelArcProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext("2d")!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      w = 0,
      h = 0,
      visible = false,
      time = 0,
      previous = 0;
    const waves: { x: number; y: number; time: number }[] = [];
    const mouse = { x: 0.5, y: 0.65, strength: 0, target: 0 };
    const palette = Array.from(
      { length: 64 },
      (_, i) =>
        "color-mix(in srgb," +
        color +
        "," +
        accent +
        " " +
        Math.pow(i / 63, 3) * 100 +
        "%)",
    );
    const field = document.createElement("canvas");
    const grid = field.getContext("2d")!;
    function draw(now: number) {
      const dt = Math.min(0.05, (now - previous) / 1000);
      previous = now;
      const moving = !paused && !reduced.matches;
      if (moving) time += dt;
      const t = time * speed;
      mouse.strength += (mouse.target - mouse.strength) * Math.min(1, dt * 6);
      while (waves.length && time - waves[0].time > 2.6) waves.shift();
      grid.clearRect(0, 0, w, h);
      const columns = Math.max(
        40,
        Math.round(Math.min(196, w / 4.5) * density),
      );
      const rows = Math.round(columns * 0.63);
      // Spread near rows farther apart, bending the far edge down on both sides.
      for (let j = 0; j < rows; j++) {
        const z = j / rows,
          depth = z * (0.35 + 0.65 * z),
          pitch = (w / columns) * (0.65 + 1.04 * z);
        const y = horizon + depth * (1.16 - horizon);
        const waveZ = (j / rows) * 12;
        for (let i = -Math.ceil(w / pitch / 2); i <= w / pitch / 2; i++) {
          const x = 0.5 + (i * pitch) / w;
          const a = (i / columns) * 14;
          let lift =
            0.52 * Math.sin(waveZ * 1.75 - t * 2.3 + Math.sin(a * 0.77 + t)) +
            0.32 * Math.cos(a * 1.55 + waveZ * 0.9 + t * 1.4) +
            0.18 * Math.sin(a * 2.34 - 2.1 * waveZ + t * 0.92);
          const base = y + curve * (x - 0.5) ** 2 * (1 - z);
          if (mouse.strength > 0.01)
            lift +=
              mouse.strength *
              0.86 *
              Math.exp(-48 * ((x - mouse.x) ** 2 + (base - mouse.y) ** 2));
          for (const wave of waves) {
            const age = time - wave.time;
            const d =
              Math.hypot(((x - wave.x) * w) / h, base - wave.y) - age * 0.42;
            lift += Math.cos(d * 41) * Math.exp(-d * d * 60 - age * 1.4) * 1.6;
          }
          const py = h * (base - lift * amplitude * (0.024 + 0.048 * z));
          const light = Math.min(
            1,
            Math.max(0, 0.43 + lift * 0.62 + 0.15 * (1 - z)),
          );
          grid.fillStyle = palette[Math.floor(light * 63)];
          grid.globalAlpha =
            (0.075 + 0.92 * light ** 1.7) *
            (moving ? Math.min(1, Math.max(0, (time - z * 0.55) * 2.8)) : 1);
          const side = pitch * size;
          grid.fillRect(w * x - side / 2, py, side, side * (0.34 + z * 0.32));
        }
      }
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, w, h);
      const haze = ctx.createRadialGradient(
        w * 0.5,
        h * horizon,
        0,
        w * 0.5,
        h * horizon,
        w * 0.67,
      );
      haze.addColorStop(0, color);
      haze.addColorStop(1, "transparent");
      ctx.fillStyle = haze;
      ctx.globalAlpha = 0.17 * glow;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
      ctx.drawImage(field, 0, 0, w, h);
      if (glow > 0) {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = glow * 0.62;
        ctx.filter = "blur(5px)";
        ctx.drawImage(field, 0, 0, w, h);
        ctx.globalAlpha = 1;
        ctx.filter = "none";
        ctx.globalCompositeOperation = "source-over";
      }
      if (visible && moving) frame = requestAnimationFrame(draw);
    }
    function refresh() {
      cancelAnimationFrame(frame);
      draw(performance.now());
    }
    const resize = new ResizeObserver(() => {
      const ratio = Math.min(devicePixelRatio, 1.75);
      w = el.clientWidth;
      h = el.clientHeight;
      el.width = field.width = Math.max(1, w * ratio);
      el.height = field.height = Math.max(1, h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      grid.setTransform(ratio, 0, 0, ratio, 0, 0);
      refresh();
    });
    const observer = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      refresh();
    });
    observer.observe(el);
    resize.observe(el);
    function hover(e: PointerEvent) {
      const r = el.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) / r.width;
      mouse.y = (e.clientY - r.top) / r.height;
      mouse.target = 1;
    }
    function leave() {
      mouse.target = 0;
    }
    function ripple(e: MouseEvent) {
      if (!interactive || paused || reduced.matches) return;
      const r = el.getBoundingClientRect();
      waves.push({
        x: e.detail ? (e.clientX - r.left) / r.width : 0.5,
        y: e.detail ? Math.max(horizon, (e.clientY - r.top) / r.height) : 0.7,
        time,
      });
      if (waves.length > 4) waves.shift();
    }
    if (interactive) el.addEventListener("pointermove", hover);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("click", ripple);
    reduced.addEventListener("change", refresh);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      el.removeEventListener("pointermove", hover);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("click", ripple);
      reduced.removeEventListener("change", refresh);
    };
  }, [
    color,
    accent,
    background,
    density,
    size,
    horizon,
    curve,
    amplitude,
    speed,
    glow,
    interactive,
    paused,
  ]);
  return (
    <div
      className={className}
      style={{ height, width: "100%", position: "relative", background }}
    >
      <canvas
        ref={canvas}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          outlineOffset: -4,
        }}
        tabIndex={interactive ? 0 : undefined}
        role={interactive ? "button" : undefined}
        aria-label={interactive ? "Send a ripple across the waves" : undefined}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            e.currentTarget.click();
          }
        }}
      />
      {children && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  );
}
