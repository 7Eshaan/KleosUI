"use client";

import { useEffect, useRef, useState } from "react";

export interface DitherVeilProps {
  src: string;
  alt: string;
  pixelSize?: number;
  radius?: number;
  softness?: number;
  /** Trail lifetime in milliseconds. */
  linger?: number;
  contrast?: number;
  brightness?: number;
  pattern?: "floyd" | "atkinson" | "bayer" | "noise" | "lines";
  palette?: "duotone" | "rgb";
  levels?: number;
  ink?: string;
  paper?: string;
  rimColor?: string;
  rim?: number;
  fit?: "cover" | "contain";
  scale?: number;
  reverse?: boolean;
  wander?: boolean;
  burst?: boolean;
  height?: number | string;
  transparent?: boolean;
  className?: string;
}

type Point = { x: number; y: number };
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const clamp = (v: number) => Math.max(0, Math.min(v, 1));
const smooth = (x: number) => x * x * (3 - 2 * x);

// Quantize one plane at a time. A two-cell border keeps diffusion from
// wrapping around to the opposite edge at the start or end of a row.
function dither(
  values: Float32Array,
  width: number,
  height: number,
  pattern: DitherVeilProps["pattern"],
  steps: number,
) {
  const stride = width + 4;
  const errors = new Float32Array(stride * 3);
  for (let y = 0; y < height; y++) {
    const row = (y % 3) * stride;
    const below = ((y + 1) % 3) * stride;
    const far = ((y + 2) % 3) * stride;
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const k = x + 2;
      const tone = values[i] + errors[row + k];
      let threshold = 0.5;
      if (pattern === "bayer")
        threshold = (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
      if (pattern === "lines") threshold = (((x + y) % 6) + 0.5) / 6;
      if (pattern === "noise") threshold = Math.random();
      values[i] = clamp(Math.floor(tone * steps + threshold) / steps);
      const error = tone - values[i];
      if (pattern === "floyd") {
        errors[row + k + 1] += (error * 7) / 16;
        errors[below + k - 1] += (error * 3) / 16;
        errors[below + k] += (error * 5) / 16;
        errors[below + k + 1] += error / 16;
      } else if (pattern === "atkinson") {
        const share = error / 8;
        errors[row + k + 1] += share;
        errors[row + k + 2] += share;
        errors[below + k - 1] += share;
        errors[below + k] += share;
        errors[below + k + 1] += share;
        errors[far + k] += share;
      }
    }
    errors.fill(0, row, row + stride);
  }
}

export function DitherVeil({
  src,
  alt,
  pixelSize = 2,
  radius = 200,
  softness = 0.6,
  linger = 1000,
  contrast = 1.15,
  brightness = 0,
  pattern = "floyd",
  palette = "duotone",
  levels = 2,
  ink = "#0b0b0c",
  paper = "#f4f1ea",
  rimColor = "#a78bfa",
  rim = 0,
  fit = "contain",
  scale = 1,
  reverse: startInColor = false,
  wander = false,
  burst = true,
  height: stageHeight = 520,
  transparent = false,
  className,
}: DitherVeilProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [reveal, setReveal] = useState(false);
  const reverse = startInColor !== reveal;
  const [ready, setReady] = useState("");
  const zoom = fit === "contain" ? Math.max(0.01, scale) : 1;
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    const photo = new Image();
    photo.crossOrigin = "anonymous";
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0,
      height = 0,
      cellX = 1,
      cellY = 1;
    let base: ImageData | undefined, output: ImageData;
    let field = new Float32Array(),
      order = new Float32Array();
    const edgeColor = new Uint8ClampedArray(4);
    let cursor: Point | null = null,
      last: Point | null = null;
    let releaseTimer = 0,
      frame = 0,
      previous = 0,
      visible = true;
    const pulses: (Point & { start: number; reach: number })[] = [];

    function requestDraw() {
      if (!frame && visible && base) frame = requestAnimationFrame(draw);
    }
    function build() {
      if (
        !ctx ||
        !photo.naturalWidth ||
        !canvas.clientWidth ||
        !canvas.clientHeight
      )
        return;
      const size = Math.max(1, pixelSize);
      width = canvas.width = Math.ceil(canvas.clientWidth / size);
      height = canvas.height = Math.ceil(canvas.clientHeight / size);
      cellX = canvas.clientWidth / width;
      cellY = canvas.clientHeight / height;
      const ratio =
        (fit === "cover" ? Math.max : Math.min)(
          canvas.clientWidth / photo.naturalWidth,
          canvas.clientHeight / photo.naturalHeight,
        ) * zoom;
      const w = (photo.naturalWidth * ratio) / cellX;
      const h = (photo.naturalHeight * ratio) / cellY;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(photo, (width - w) / 2, (height - h) / 2, w, h);
      base = ctx.getImageData(0, 0, width, height);
      output = ctx.createImageData(width, height);
      const data = base.data;
      const rgb = (value: string) => {
        ctx.fillStyle = value;
        ctx.fillRect(0, 0, 1, 1);
        return ctx.getImageData(0, 0, 1, 1).data;
      };
      const dark = rgb(ink),
        light = rgb(paper);
      edgeColor.set(rgb(rimColor));
      field = new Float32Array(width * height);
      order = new Float32Array(width * height);
      const planes = Array.from(
        { length: palette === "rgb" ? 3 : 1 },
        () => new Float32Array(width * height),
      );
      const tone = (v: number) =>
        clamp((v / 255 - 0.5) * contrast + 0.5 + brightness);
      for (let i = 0; i < field.length; i++) {
        const k = i * 4;
        if (planes.length === 1) {
          planes[0][i] = tone(
            data[k] * 0.2126 + data[k + 1] * 0.7152 + data[k + 2] * 0.0722,
          );
        } else {
          for (let c = 0; c < 3; c++) planes[c][i] = tone(data[k + c]);
        }
        // Stable, ordered thresholds make the same cells close in reverse.
        order[i] =
          data[k + 3] < 128
            ? -1
            : (bayer[(Math.floor(i / width) % 4) * 4 + ((i % width) % 4)] +
                0.5) /
              16;
      }
      for (const plane of planes)
        dither(
          plane,
          width,
          height,
          pattern,
          Math.max(1, Math.round(levels) - 1),
        );
      for (let i = 0; i < field.length; i++) {
        const k = i * 4;
        if (transparent && order[i] < 0) {
          data[k + 3] = 0;
          continue;
        }
        for (let c = 0; c < 3; c++) {
          data[k + c] =
            data[k + 3] < 128
              ? dark[c]
              : planes.length === 1
                ? dark[c] + (light[c] - dark[c]) * planes[0][i]
                : planes[c][i] * 255;
        }
        data[k + 3] = 255;
      }
      ctx.putImageData(reverse ? output : base, 0, 0);
      setReady(src);
      last = null;
      requestDraw();
    }

    function draw(now: number) {
      frame = 0;
      if (!ctx || !base) return;
      const moving = !motion.matches;
      const drifting = moving && wander && !cursor;
      const point = drifting
        ? {
            x: canvas.clientWidth * (0.5 + 0.2 * Math.sin(now * 0.00087)),
            y:
              canvas.clientHeight *
              (0.5 + 0.23 * Math.sin(now * 0.00123 + 0.9)),
          }
        : cursor;
      const fade =
        moving && linger > 0 ? Math.max(0, now - previous) / linger : 1;
      previous = now;
      const r = Math.max(1, radius);
      const dx = point && last ? point.x - last.x : 0,
        dy = point && last ? point.y - last.y : 0;
      const length2 = dx * dx + dy * dy;
      const soft = clamp(softness);
      const pixels = output.data;
      pixels.set(base.data);
      let settling = false;
      const duration = 780;
      if (!moving) pulses.length = 0;
      while (pulses.length && now - pulses[0].start >= duration) pulses.shift();
      const rings = pulses.map((p) => {
        const t = clamp((now - p.start) / duration);
        return {
          ...p,
          distance: p.reach * (1 - (1 - t) ** 2),
          strength: 1 - smooth(clamp((t - 0.32) / 0.68)),
        };
      });
      for (let i = 0; i < field.length; i++) {
        if (order[i] < 0) continue;
        const x = ((i % width) + 0.5) * cellX;
        const y = (Math.floor(i / width) + 0.5) * cellY;
        let strength = 0;
        if (point) {
          const px = point.x - x,
            py = point.y - y;
          // Sweep a capsule between samples so quick flicks leave no gaps.
          const t =
            length2 && moving && linger > 0
              ? clamp((px * dx + py * dy) / length2)
              : 0;
          const distance = Math.sqrt((px - t * dx) ** 2 + (py - t * dy) ** 2);
          strength = soft
            ? smooth(clamp((r - distance) / (soft * r)))
            : Number(distance < r);
          if (t > 0 && strength > 0) settling = true;
        }
        if (field[i] - fade > strength) {
          strength = field[i] - fade;
          settling = true;
        }
        field[i] = strength;
        for (const ring of rings) {
          const distance = Math.abs(
            Math.sqrt((ring.x - x) ** 2 + (ring.y - y) ** 2) - ring.distance,
          );
          strength = Math.max(
            strength,
            ring.strength * smooth(clamp(1 - distance / (r * 0.75))),
          );
        }
        const k = i * 4;
        if (reverse ? strength < order[i] : strength >= order[i])
          pixels[k + 3] = 0;
        if (
          rim > 0 &&
          strength > 0 &&
          strength < 1 &&
          Math.abs(strength - order[i]) < rim * strength * (1 - strength) * 2
        ) {
          pixels.set(edgeColor, k);
        }
      }
      ctx.putImageData(output, 0, 0);
      last = point;
      if (settling || drifting || rings.length) requestDraw();
    }

    function track(e: PointerEvent) {
      clearTimeout(releaseTimer);
      const rect = canvas.getBoundingClientRect();
      cursor = {
        x: ((e.clientX - rect.left) * canvas.clientWidth) / rect.width,
        y: ((e.clientY - rect.top) * canvas.clientHeight) / rect.height,
      };
      if (!frame) previous = performance.now();
      requestDraw();
    }
    function press(e: PointerEvent) {
      track(e);
      if (!cursor || !burst || motion.matches) return;
      const { x, y } = cursor;
      const reach = Math.hypot(
        Math.max(x, canvas.clientWidth - x),
        Math.max(y, canvas.clientHeight - y),
      );
      pulses.push({ x, y, reach, start: performance.now() });
      if (pulses.length > 4) pulses.shift();
    }
    function leave() {
      clearTimeout(releaseTimer);
      cursor = null;
      last = null;
      if (!frame) previous = performance.now();
      requestDraw();
    }
    function release(e: PointerEvent) {
      if (e.pointerType !== "mouse") {
        // A tap can end before the first paint. Hold the window briefly.
        clearTimeout(releaseTimer);
        releaseTimer = window.setTimeout(leave, motion.matches ? 800 : 150);
      }
    }
    function exit(e: PointerEvent) {
      if (e.pointerType === "mouse" || e.buttons) leave();
    }
    const resize = new ResizeObserver(build);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) requestDraw();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
        leave();
      }
    });
    intersection.observe(canvas);
    resize.observe(canvas);
    photo.onload = build;
    photo.onerror = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setReady(src);
    };
    photo.src = src;
    motion.addEventListener("change", requestDraw);
    canvas.addEventListener("pointermove", track);
    canvas.addEventListener("pointerdown", press);
    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("pointercancel", leave);
    canvas.addEventListener("pointerleave", exit);
    return () => {
      clearTimeout(releaseTimer);
      cancelAnimationFrame(frame);
      resize.disconnect();
      intersection.disconnect();
      photo.onload = photo.onerror = null;
      motion.removeEventListener("change", requestDraw);
      canvas.removeEventListener("pointermove", track);
      canvas.removeEventListener("pointerdown", press);
      canvas.removeEventListener("pointerup", release);
      canvas.removeEventListener("pointercancel", leave);
      canvas.removeEventListener("pointerleave", exit);
    };
  }, [
    src,
    zoom,
    fit,
    pixelSize,
    radius,
    softness,
    linger,
    contrast,
    brightness,
    pattern,
    palette,
    levels,
    transparent,
    ink,
    paper,
    rimColor,
    rim,
    reverse,
    wander,
    burst,
  ]);

  return (
    <button
      type="button"
      className={className}
      aria-label={alt}
      aria-pressed={reveal}
      onClick={(e) => {
        if (!e.detail) setReveal((v) => !v);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") setReveal(false);
      }}
      onBlur={() => setReveal(false)}
      style={{
        display: "block",
        position: "relative",
        overflow: "hidden",
        width: "100%",
        height: stageHeight,
        padding: 0,
        border: 0,
        background: transparent ? "transparent" : ink,
        cursor: "crosshair",
        touchAction: "pan-y",
        outlineOffset: -4,
      }}
    >
      <img
        src={src}
        alt=""
        draggable={false}
        style={{
          display: "block",
          width: "100%",
          height: "100%",
          objectFit: fit,
          transform: "scale(" + zoom + ")",
          opacity: ready === src ? 1 : 0,
        }}
      />
      <canvas
        ref={ref}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          imageRendering: "pixelated",
        }}
      />
    </button>
  );
}
