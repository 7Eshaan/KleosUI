"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";

export interface TunnelHeroProps {
  images: readonly { src: string; alt: string }[];
  /** Pictures per second. Negative values reverse the track. */
  speed?: number;
  spacing?: number;
  fold?: number;
  background?: string;
  ink?: string;
  labels?: boolean;
  controls?: boolean;
  className?: string;
  style?: CSSProperties;
  eyebrow?: string;
  title?: string;
  accent?: string;
  description?: string;
  primary?: { label: string; href: string };
  secondary?: { label: string; href: string };
}

// Project narrow vertical texture strips so the picture follows the track,
// including the change of apparent height across a single card.
function paint(
  ctx: CanvasRenderingContext2D,
  photos: HTMLImageElement[],
  pos: number,
  w: number,
  h: number,
  gap: number,
  effect: number,
  velocity: number,
) {
  const center = Math.round(pos);

  const ratio = 1;
  const order = Array.from({ length: 23 }, (_, n) => n - 11);
  const bend = 0.325 * gap;
  const power = Math.sinh((w < h * 1.8 ? 5 : 7) * bend);
  function project(t: number, u: number) {
    const d = (t + u * 0.93) * bend;
    const f = Math.sinh(d) / power;
    const near = Math.min(1, Math.abs(f));
    const fold = effect * velocity * near;
    return {
      x: w * (0.5 + 0.5 * f + fold * u * 0.12),
      y: h * 0.43,
      size:
        Math.min(w * (w < h * 1.8 ? 0.08 : 0.045), h * 0.124) *
        Math.cosh(d) *
        (1 + effect * near * 0.44 + fold * 0.36),
      alpha: 1 - 0.28 * Math.pow(near, 6),
    };
  }
  for (const offset of order) {
    const photo =
      photos[
        (((center + offset) % photos.length) + photos.length) % photos.length
      ];
    if (!photo.naturalWidth) continue;
    const t = center + offset - pos;
    const sw = Math.min(photo.naturalWidth, photo.naturalHeight * ratio);
    const sh = sw / ratio;
    const left = (photo.naturalWidth - sw) / 2,
      top = (photo.naturalHeight - sh) / 2;
    const start = project(t, -0.5),
      end = project(t, 0.5);
    if (end.x < 0 || start.x > w) continue;
    const strips = Math.min(
      180,
      Math.max(18, Math.ceil(Math.abs(end.x - start.x) / 2)),
    );
    let a = start;
    for (let j = 1; j <= strips; j++) {
      const b = project(t, j / strips - 0.5);
      const x = Math.round(Math.min(a.x, b.x)),
        width = Math.abs(Math.round(a.x) - Math.round(b.x));
      if (x <= w && x + width >= 0 && width > 0.02) {
        const edge = Math.max(
          0,
          Math.min(1, (Math.abs(x / w - 0.5) - 0.399) * 10),
        );
        const smear = edge * effect * (1 + velocity * 2) * w * 0.018;
        const y = (a.y + b.y) / 2 - (a.size + b.size) / 4;
        ctx.globalAlpha = a.alpha;
        if (smear > 1) {
          ctx.globalAlpha *= 0.24;
          ctx.fillStyle = x < w / 2 ? "#327bff" : "#ff542c";
          ctx.fillRect(x + (x < w / 2 ? -1 : 1) * smear, y, width + 1, a.size);
          ctx.drawImage(
            photo,
            left + (sw * (j - 1)) / strips,
            top,
            sw / strips,
            sh,
            x - smear,
            y,
            width + 2 * smear,
            a.size,
          );
          ctx.globalAlpha = a.alpha * (1 - edge * 0.38);
        }
        ctx.drawImage(
          photo,
          left + (sw * (j - 1)) / strips,
          top,
          sw / strips,
          sh,
          x,
          y,
          width,
          (a.size + b.size) / 2,
        );
      }
      a = b;
    }
  }
  ctx.globalAlpha = 1;
}

export function TunnelHero({
  images,
  speed = 0.32,
  spacing = 1,
  fold = 1,
  background = "#f2f0ea",
  ink = "#181818",
  labels = true,
  controls = true,
  className,
  style,
  eyebrow = "Kleos Studio",
  title = "Design in",
  accent = "perspective.",
  description = "An independent studio for identities, images and digital experiences.",
  primary = { label: "Explore work", href: "#work" },
  secondary = { label: "Contact us", href: "#contact" },
}: TunnelHeroProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const move = useRef((_: number) => {});
  const [paused, setPaused] = useState(false);
  const [reduce, setReduce] = useState(false);
  const [index, setIndex] = useState(0);
  const position = useRef(0);
  const count = images.length;
  const sources = JSON.stringify(images.map((image) => image.src));

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(motion.matches);
    sync();
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const surface = canvas.current;
    const ctx = surface?.getContext("2d");
    if (!surface || !ctx || !count) return;
    let front = -1;
    let frame = 0,
      last = 0,
      visible = false,
      pointer: number | null = null,
      origin = 0,
      target = position.current,
      hold = 0;
    const animate = !reduce && !paused && count > 1 && speed !== 0;
    const request = () => {
      if (!frame && visible && !document.hidden)
        frame = requestAnimationFrame(draw);
    };
    const photos = (JSON.parse(sources) as string[]).map((src) => {
      const img = new Image();
      img.onload = request;
      img.src = src;
      return img;
    });
    function draw(now: number) {
      frame = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (animate && pointer === null && now > hold) target += speed * dt;
      const delta = target - position.current;
      position.current +=
        reduce || Math.abs(delta) < 0.001
          ? delta
          : delta * (1 - Math.exp(-dt * 13));
      const pos = position.current;
      const next = ((Math.round(pos) % count) + count) % count;
      if (front !== next) {
        front = next;
        setIndex(next);
      }
      const { width, height } = ctx!.canvas;
      ctx!.clearRect(0, 0, width, height);
      paint(
        ctx!,
        photos,
        pos,
        width,
        height,
        Math.max(0.75, Math.min(1.3, spacing)),
        fold,
        reduce ? 0 : Math.min(1, Math.abs(delta)),
      );
      if ((animate && pointer === null) || Math.abs(target - pos) > 0.0001)
        request();
    }
    function resize() {
      const dpr = Math.min(devicePixelRatio, 2);
      surface!.width = Math.round(surface!.clientWidth * dpr);
      surface!.height = Math.round(surface!.clientHeight * dpr);
      request();
    }
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(surface);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) request();
    });
    observer.observe(surface);
    const nudge = (amount: number) => {
      target += amount;
      hold = performance.now() + 1500;
      request();
    };
    move.current = (step) => nudge(Math.round(target) + step - target);
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || (!e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)))
        return;
      e.preventDefault();
      nudge(((e.deltaX || e.deltaY) * (e.deltaMode === 1 ? 16 : 1)) / 160);
    };
    const down = (e: PointerEvent) => {
      if (!e.isPrimary || e.button !== 0) return;
      pointer = e.pointerId;
      origin = e.clientX;
      target = position.current;
      surface.setPointerCapture(pointer);
    };
    const drag = (e: PointerEvent) => {
      if (pointer !== e.pointerId) return;
      nudge((origin - e.clientX) / Math.max(65, surface.clientWidth * 0.102));
      origin = e.clientX;
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      pointer = null;
      nudge(Math.round(target) - target);
    };
    const events = new AbortController();
    const { signal } = events;
    surface.addEventListener("pointerdown", down, { signal });
    surface.addEventListener("pointermove", drag, { signal });
    surface.addEventListener("lostpointercapture", up, { signal });
    surface.addEventListener("wheel", wheel, { passive: false, signal });
    document.addEventListener("visibilitychange", request, { signal });
    return () => {
      events.abort();
      observer.disconnect();
      resizeObserver.disconnect();
      cancelAnimationFrame(frame);
      photos.forEach((img) => {
        img.onload = null;
      });
      move.current = () => {};
    };
  }, [sources, count, speed, paused, reduce, spacing, fold]);

  if (!count) return null;
  const button =
    "grid size-8 place-items-center rounded-full border border-current/25 text-base hover:bg-current/10 focus-visible:outline-2";
  return (
    <section
      aria-label="Tunnel Hero"
      className={className}
      style={{
        position: "relative",
        overflow: "hidden",
        background,
        color: ink,
        width: "100%",
        height: "100svh",
        containerType: "size",
        ...style,
      }}
    >
      <header
        className="absolute inset-x-0 top-[25%] -translate-y-1/2 z-10 flex flex-col items-center text-center"
        style={{
          fontSize: "clamp(8px,min(3.6cqw,2.6cqh),16px)",
          gap: "min(.7em,2cqh)",
        }}
      >
        <p className="flex items-center gap-1.5 font-medium">
          <span className="size-1.5 rounded-full bg-orange-600" />
          {eyebrow}
        </p>
        <h2
          className="font-medium leading-[1] tracking-[-.055em] max-w-[94%] text-balance break-words"
          style={{ fontSize: "min(10cqw,10cqh)" }}
        >
          {title} <span className="opacity-65">{accent}</span>
        </h2>
        <p className="max-w-[min(42ch,86%)] leading-snug opacity-75">
          {description}
        </p>
        <div className="flex items-center gap-[1.4em] font-medium">
          <a
            href={primary.href}
            className="rounded-md px-[1.2em] py-[.65em] hover:opacity-80"
            style={{ background: ink, color: background }}
          >
            {primary.label} ↗
          </a>
          <a
            className="underline underline-offset-4 hover:opacity-60"
            href={secondary.href}
          >
            {secondary.label}
          </a>
        </div>
      </header>
      <canvas
        ref={canvas}
        role="img"
        aria-label={
          images[index % count].alt +
          " — use left and right arrow keys to browse"
        }
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            move.current(e.key === "ArrowLeft" ? -1 : 1);
          }
        }}
        className="absolute bottom-0 left-0 w-full cursor-grab touch-pan-y select-none outline-offset-[-3px] active:cursor-grabbing"
        style={{ height: "53%" }}
      />
      {labels && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 font-mono uppercase tracking-widest"
          style={{ fontSize: "clamp(8px,1.35cqw,11px)" }}
        >
          <span
            style={{ background }}
            className="absolute left-[3%] bottom-[5%] px-1 rounded-sm"
          >
            Drag ↔
          </span>
          <span
            style={{ background }}
            className="absolute right-[3%] bottom-[5%] px-1 rounded-sm"
          >
            {String((index % count) + 1).padStart(2, "0")} / {count}
          </span>
        </div>
      )}
      {controls && (
        <div className="absolute inset-x-0 bottom-[3%] flex justify-center gap-1">
          <button
            type="button"
            className={button}
            style={{ background }}
            aria-label="Previous image"
            onClick={() => move.current(-1)}
          >
            ←
          </button>
          {!reduce && speed !== 0 && (
            <button
              type="button"
              className={button}
              style={{ background }}
              aria-label={paused ? "Play" : "Pause"}
              onClick={() => setPaused(!paused)}
            >
              <span className="text-xs">{paused ? "▶" : "Ⅱ"}</span>
            </button>
          )}
          <button
            type="button"
            className={button}
            style={{ background }}
            aria-label="Next image"
            onClick={() => move.current(1)}
          >
            →
          </button>
        </div>
      )}
    </section>
  );
}
