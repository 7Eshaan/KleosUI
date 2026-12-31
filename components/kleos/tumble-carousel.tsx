"use client";
import {
  type HTMLAttributes,
  useCallback,
  useState,
  useRef,
  useEffect,
} from "react";
import {
  animate,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from "motion/react";

export interface TumbleCarouselProps {
  items: readonly { src: string; title: string; alt?: string }[];
  initialIndex?: number;
  cardWidth?: number;
  rotation?: number;
  offset?: number;
  inactiveScale?: number;
  corner?: number;
  speed?: number;
  autoplay?: boolean;
  interval?: number;
  wheel?: boolean;
  titles?: boolean;
  controls?: boolean;
  onChange?: (index: number) => void;
  onSelect?: (index: number) => void;
  className?: string;
}
export function TumbleCarousel({
  items,
  initialIndex = 0,
  cardWidth = 200,
  rotation = 30,
  offset = 0.5,
  inactiveScale = 0.6,
  corner = 16,
  speed = 1,
  autoplay = false,
  interval = 3000,
  wheel = true,
  titles = true,
  controls = true,
  onChange,
  onSelect,
  className,
}: TumbleCarouselProps) {
  const count = items.length;
  const reduce = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [hover, setHover] = useState(false);
  const [position, setPosition] = useState(initialIndex);
  const destination = useRef(initialIndex);
  const drag = useRef<{ id: number; start: number; position: number } | null>(
    null,
  );
  const moved = useRef(false);
  const progress = useMotionValue(initialIndex);
  useMotionValueEvent(progress, "change", setPosition);
  const wrap = (n: number) => ((n % count) + count) % count;
  const current = wrap(Math.round(position));
  useEffect(() => {
    const active = root.current?.querySelector<HTMLButtonElement>(
      'button[aria-current="true"]',
    );
    if (
      root.current?.contains(document.activeElement) &&
      document.activeElement?.hasAttribute("aria-current")
    )
      active?.focus({ preventScroll: true });
  }, [current]);
  const move = useCallback(
    (n: number) => {
      if (!count) return;
      const next = Math.round(n);
      if (next !== destination.current)
        onChange?.(((next % count) + count) % count);
      destination.current = next;
      progress.stop();
      if (reduce || speed <= 0) progress.set(next);
      else
        animate(progress, next, {
          type: "spring",
          stiffness: 180 * speed * speed,
          damping: 25 * speed,
        });
    },
    [progress, count, reduce, speed, onChange],
  );
  useEffect(() => {
    const el = root.current!;
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    return () => {
      observer.disconnect();
      progress.stop();
    };
  }, [progress]);
  useEffect(() => {
    if (!autoplay || reduce || hover || count < 2) return;
    const timer = setInterval(
      () => {
        if (!drag.current && !document.hidden) move(destination.current + 1);
      },
      Math.max(900, interval),
    );
    return () => clearInterval(timer);
  }, [autoplay, reduce, hover, interval, move, count]);
  useEffect(() => {
    const el = root.current!;
    if (!wheel) return;
    let last = -Infinity;
    function scroll(e: WheelEvent) {
      if (
        e.ctrlKey ||
        (!el.contains(document.activeElement) &&
          Math.abs(e.deltaY) > Math.abs(e.deltaX))
      )
        return;
      const delta =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!delta) return;
      e.preventDefault();
      if (e.timeStamp - last > 150)
        move(destination.current + Math.sign(delta));
      last = e.timeStamp;
    }
    el.addEventListener("wheel", scroll, { passive: false });
    return () => el.removeEventListener("wheel", scroll);
  }, [wheel, move]);

  const step = Math.min(
    cardWidth,
    Math.max(width * 0.22, Math.min(126, width * 0.44)),
  );
  function distance(i: number) {
    return i - position - count * Math.round((i - position) / count);
  }
  function release(event: React.PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    drag.current = null;
    const throwDistance =
      !reduce && moved.current && event.type === "pointerup"
        ? Math.max(-1.25, Math.min(1.25, progress.getVelocity() * 0.08))
        : 0;
    move(progress.get() + throwDistance);
  }
  const events: HTMLAttributes<HTMLDivElement> = {
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => setHover(false),
    onFocus: () => setHover(true),
    onBlur: () => setHover(false),
    onKeyDown: (e) => {
      if (
        [
          "ArrowRight",
          "ArrowDown",
          "ArrowLeft",
          "ArrowUp",
          "Home",
          "End",
        ].includes(e.key)
      ) {
        e.preventDefault();
        move(
          e.key === "Home"
            ? 0
            : e.key === "End"
              ? count - 1
              : destination.current +
                (["ArrowDown", "ArrowRight"].includes(e.key) ? 1 : -1),
        );
      }
    },
    onPointerDown: (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      moved.current = false;
      progress.stop();
      const target = e.target as HTMLElement;
      (target.closest("button") ?? e.currentTarget).setPointerCapture(
        e.pointerId,
      );
      drag.current = {
        id: e.pointerId,
        start: e.clientX,
        position: progress.get(),
      };
    },
    onPointerMove: (e) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      const delta = d.start - e.clientX;
      if (!moved.current && Math.abs(delta) > 5) {
        moved.current = true;
        // The original card can be culled as the track wraps.
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      if (moved.current) progress.set(d.position + delta / step);
    },
    onPointerUp: release,
    onPointerCancel: release,
    onLostPointerCapture: (e) => {
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) release(e);
    },
    onClickCapture: (e) => {
      if (moved.current && e.detail) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
  };

  const button = {
    border: 0,
    background: "none",
    color: "inherit",
    cursor: "pointer",
    fontSize: 22,
    width: 40,
    height: 40,
  };
  return (
    <div
      className={className}
      ref={root}
      role="region"
      aria-roledescription="carousel"
      aria-label="Photo carousel"
      style={{ width: "100%", userSelect: "none" }}
    >
      <div
        {...events}
        style={{
          position: "relative",
          height: step * (1.38 + 3.45 * offset),
          overflow: "hidden",
          touchAction: "pan-y",
          cursor: "grab",
        }}
      >
        {items.map((item, i) => {
          const d = distance(i),
            t = Math.abs(d);
          if (t > 2.8) return null;
          const weight = Math.min(1, t);
          const turn = (Math.sin((d * Math.PI * 2) / 3) * rotation) / 0.866;
          return (
            <button
              type="button"
              key={i}
              aria-label={item.title}
              aria-current={i === current}
              tabIndex={i === current ? 0 : -1}
              onClick={() =>
                i !== current
                  ? move(position + d)
                  : onSelect
                    ? onSelect(i)
                    : move(position + 1)
              }
              style={{
                border: 0,
                padding: 0,
                position: "absolute",
                top: "50%",
                left: "50%",
                width: step,
                height: step,
                borderRadius: corner,
                overflow: "hidden",
                background: "#181818",
                color: "white",
                cursor: "pointer",
                boxShadow: "0 10px 25px #0002",
                opacity: Math.min(1, (2.8 - t) * 2),
                zIndex: Math.round(100 - t * 10),
                transform:
                  "translate(-50%,-50%) translate(" +
                  d * step +
                  "px," +
                  d * step * offset +
                  "px) rotate(" +
                  turn +
                  "deg) scale(" +
                  (1 - weight * (1 - inactiveScale)) +
                  ")",
              }}
            >
              <img
                src={item.src}
                alt={item.alt ?? ""}
                draggable={false}
                style={{
                  display: "block",
                  objectFit: "cover",
                  width: "100%",
                  height: "100%",
                }}
              />
              {titles && (
                <span
                  style={{
                    position: "absolute",
                    inset: "auto 0 0",
                    padding: "24% 8% 7%",
                    textAlign: "left",
                    background: "linear-gradient(transparent,#000c)",
                    fontSize: Math.max(11, step * 0.073),
                    opacity: 1 - weight,
                    filter: "blur(" + weight * 4 + "px)",
                  }}
                >
                  {item.title}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {controls && count > 0 && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            fontSize: 12,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          <button
            type="button"
            style={button}
            aria-label="Previous slide"
            onClick={() => move(destination.current - 1)}
          >
            ‹
          </button>
          <span aria-live={autoplay ? "off" : "polite"}>
            {String(current + 1).padStart(2, "0")}{" "}
            <span style={{ opacity: 0.6 }}>
              / {String(count).padStart(2, "0")}
            </span>
          </span>
          <button
            type="button"
            style={button}
            aria-label="Next slide"
            onClick={() => move(destination.current + 1)}
          >
            ›
          </button>
        </div>
      )}
    </div>
  );
}
