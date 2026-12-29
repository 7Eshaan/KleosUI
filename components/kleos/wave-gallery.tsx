"use client";

import { useState, useId, useRef, useEffect } from "react";
import { useReducedMotion } from "motion/react";

export interface WaveGalleryProps {
  images: readonly { src: string; alt: string }[];
  duration?: number;
  amplitude?: number;
  tint?: string;
  onChange?: (index: number) => void;
  className?: string;
}

export function WaveGallery({
  images,
  duration = 950,
  amplitude = 1,
  tint = "#ffb36a",
  onChange,
  className,
}: WaveGalleryProps) {
  const [backward, setBackward] = useState(false);
  const [index, setIndex] = useState(0);
  const [from, setFrom] = useState<number | null>(null);
  const front = useRef<SVGPathElement>(null);
  const crest = useRef<SVGPathElement>(null);
  const band = useRef<SVGPathElement>(null);
  const frame = useRef(0);
  const wave = useRef<{
    direction: number;
    progress: number;
    backward: boolean;
  } | null>(null);
  const id = useId();
  const reduce = useReducedMotion();
  const n = images.length;
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  // Warm the two adjacent images before starting a wipe.
  useEffect(() => {
    if (n <= 1) return;
    for (const i of new Set([(index + 1) % n, (index + n - 1) % n])) {
      const img = new Image();
      img.src = images[i].src;
    }
  }, [images, index, n]);
  if (!n) return null;
  const active = index % n;
  function advance(direction: number, origin = 0.5) {
    if (n < 2) return;
    // Reverse the current front in place instead of starting another wipe on top.
    if (wave.current && from !== null) {
      const state = wave.current;
      if (direction === state.direction * (state.backward ? -1 : 1)) return;
      state.backward = !state.backward;
      setBackward(state.backward);
      onChange?.(state.backward ? from % n : active);
      return;
    }
    const next = (active + direction + n) % n;
    if (!reduce && duration > 0) {
      const state = { direction, progress: 0, backward: false };
      wave.current = state;
      setFrom(active);
      let last = performance.now();
      function draw(now: number) {
        const elapsed = Math.max(0, now - last);
        last = now;
        const p = Math.min(
          1,
          Math.max(
            0,
            state.progress + (elapsed / duration) * (state.backward ? -1 : 1),
          ),
        );
        state.progress = p;
        const swell = Math.sin(p * Math.PI);
        const top = 650 - 700 * (0.5 - 0.5 * Math.cos(p * Math.PI));
        function line(offset: number) {
          const points = [];
          for (let step = 0; step <= 64; step++) {
            const x = step / 64;
            const distance = x - origin;
            const ripple =
              Math.cos(distance * 7 + p * 5 + offset * 0.04) * 27 +
              Math.sin(x * 12 - p * 7) * 10;
            const y =
              top +
              swell *
                (offset +
                  amplitude *
                    (ripple -
                      100 * Math.exp(-distance * distance * 8) +
                      distance * 60));
            points.push(`${x * 1000},${direction > 0 ? y : 600 - y}`);
          }
          return "M" + points.join("L");
        }
        const end = direction > 0 ? 610 : -10;
        const ridge = line(0);
        front.current?.setAttribute("d", ridge + `L1000 ${end}H0Z`);
        crest.current?.setAttribute("d", ridge);
        band.current?.setAttribute("d", line(-19) + `L1000 ${end}H0Z`);
        if (state.backward ? p > 0 : p < 1)
          frame.current = requestAnimationFrame(draw);
        else {
          setFrom(null);
          setBackward(false);
          if (state.backward) setIndex(active);
          wave.current = null;
        }
      }
      draw(last);
    }
    setIndex(next);
    onChange?.(next);
  }
  const caption = backward && from !== null ? from % n : active;
  return (
    <div
      className={`relative isolate w-full overflow-hidden rounded-2xl bg-neutral-900 text-white select-none ${className ?? ""}`}
    >
      <button
        type="button"
        disabled={n < 2}
        aria-label="Next image"
        className="block aspect-[5/3] w-full cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4"
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            advance(e.key === "ArrowLeft" ? -1 : 1);
          }
        }}
        onClick={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          advance(1, e.detail ? (e.clientX - b.left) / b.width : 0.5);
        }}
      >
        <svg aria-hidden className="size-full" viewBox="0 0 1000 600">
          <defs>
            <clipPath id={id + "clip"}>
              <path ref={front} />
            </clipPath>
            <clipPath id={id + "band"}>
              <path ref={band} />
            </clipPath>
          </defs>
          {from !== null && (
            <image
              href={images[from % n].src}
              width="1000"
              height="600"
              preserveAspectRatio="xMidYMid slice"
            />
          )}
          {from !== null && (
            <g clipPath={`url(#${id}band)`}>
              <image
                href={images[active].src}
                x="-30"
                y="-42"
                width="1060"
                height="680"
                preserveAspectRatio="xMidYMid slice"
              />
              <rect width="1000" height="600" fill={tint} opacity=".55" />
            </g>
          )}
          <image
            href={images[active].src}
            width="1000"
            height="600"
            preserveAspectRatio="xMidYMid slice"
            clipPath={from === null ? undefined : `url(#${id}clip)`}
          />
          <path
            ref={crest}
            fill="none"
            stroke="white"
            opacity={from === null ? 0 : 0.85}
            strokeWidth="3"
          />
        </svg>
      </button>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/65 to-transparent px-[5%] pt-[12%] pb-[4%]">
        <span aria-live="polite" className="truncate font-medium">
          {images[caption].alt}
        </span>
        <span className="shrink-0 font-mono text-xs">
          {String(caption + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
        </span>
      </div>
      {n > 1 && (
        <button
          type="button"
          aria-label="Previous image"
          onClick={() => advance(-1, 0.1)}
          className="absolute top-3 left-3 grid size-9 cursor-pointer place-items-center rounded-full border border-white/40 bg-black/25 backdrop-blur hover:bg-black/50"
        >
          <svg aria-hidden width="18" height="18" viewBox="0 0 18 18">
            <path
              d="M10 3 4 9l6 6M4 9h11"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            />
          </svg>
        </button>
      )}
    </div>
  );
}
