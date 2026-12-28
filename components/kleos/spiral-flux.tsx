"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";

export interface SpiralFluxProps {
  images: readonly { src: string; alt: string }[];
  /** Pictures per second. Negative values reverse the track. */
  speed?: number;
  spacing?: number;
  pitch?: number;
  followPageScroll?: boolean;
  background?: string;
  ink?: string;
  labels?: boolean;
  controls?: boolean;
  className?: string;
  style?: CSSProperties;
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

  const radius = Math.min(w * 0.397, h * 0.53);
  const ratio = 1.67;
  const step = 0.864 * gap;
  const order = Array.from({ length: 39 }, (_, n) => n - 19).sort(
    (a, b) =>
      Math.cos((a + center - pos) * step) - Math.cos((b + center - pos) * step),
  );
  function project(t: number, u: number) {
    const angle = t * step + u * 0.82 * Math.min(1, gap);
    const depth = Math.cos(angle);
    const zoom = 1 / (1 - depth * 0.21);
    const flare = Math.pow(Math.abs(Math.sin(angle)), 12);
    return {
      x: w / 2 + radius * Math.sin(angle) * zoom,
      y:
        h / 2 +
        radius * (t * step + u * 0.32) * 0.225 * zoom * Math.max(0.65, effect),
      size: radius * 0.48 * zoom * (1 + flare * (0.1 + velocity * 0.4)),
      alpha: 0.84 + 0.16 * depth,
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
    if (
      Math.abs(t) * step * 0.225 * Math.max(0.65, effect) >
      (h * 0.61) / radius + 0.55
    )
      continue;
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
          Math.min(1, (Math.abs(x / w - 0.5) - 0.31) * 10),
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

export function SpiralFlux({
  images,
  speed = 0,
  spacing = 1,
  pitch = 1,
  followPageScroll = false,
  background = "#000000",
  ink = "#ffffff",
  labels = true,
  controls = true,
  className,
  style,
}: SpiralFluxProps) {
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
        pitch,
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
      if (e.ctrlKey || e.metaKey || count < 2) return;
      const unit =
        e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? surface.clientHeight : 1;
      const delta =
        Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      e.preventDefault();
      nudge((delta * unit) / 160);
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
      nudge((origin - e.clientX) / Math.max(65, surface.clientWidth * 0.29));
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
    if (followPageScroll) {
      // Linked previews stay inert, so follow the page without blocking navigation.
      let previousY = window.scrollY;
      window.addEventListener(
        "scroll",
        () => {
          const delta = window.scrollY - previousY;
          previousY = window.scrollY;
          if (visible && !reduce && count > 1) nudge(delta / 160);
        },
        { passive: true, signal },
      );
    } else {
      surface.addEventListener("wheel", wheel, { passive: false, signal });
    }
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
  }, [sources, count, speed, paused, reduce, spacing, pitch, followPageScroll]);

  if (!count) return null;
  const button =
    "grid size-8 place-items-center rounded-full border border-current/25 text-base hover:bg-current/10 focus-visible:outline-2";
  return (
    <section
      aria-label="Spiral Flux"
      className={className}
      style={{
        position: "relative",
        overflow: "hidden",
        background,
        color: ink,
        width: "100%",
        height: 460,
        containerType: "size",
        ...style,
      }}
    >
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
        style={{ height: "100%" }}
      />
      {labels && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 font-mono uppercase tracking-widest"
          style={{ fontSize: "clamp(8px,1.35cqw,11px)" }}
        >
          <span
            style={{ background }}
            className="absolute left-[3%] top-[5%] px-1 rounded-sm"
          >
            Studio / 01
          </span>
          <span
            style={{ background }}
            className="absolute right-[3%] top-[5%] px-1 rounded-sm"
          >
            Visual index
          </span>
          <span
            style={{ background }}
            className="absolute left-[3%] bottom-[5%] px-1 rounded-sm"
          >
            Scroll or drag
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
