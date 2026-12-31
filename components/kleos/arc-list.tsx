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

export interface ArcListProps {
  items: readonly {
    title: string;
    subtitle?: string;
    src: string;
    alt?: string;
  }[];
  initialIndex?: number;
  curve?: number;
  spacing?: number;
  activeColor?: string;
  transition?: "blur" | "slide" | "fade";
  speed?: number;
  autoplay?: boolean;
  interval?: number;
  wheel?: boolean;
  height?: number;
  onChange?: (index: number) => void;
  onSelect?: (index: number) => void;
  className?: string;
}
export function ArcList({
  items,
  initialIndex = 0,
  curve = 0.5,
  spacing = 68,
  activeColor = "#00bcd4",
  transition = "blur",
  speed = 1,
  autoplay = false,
  interval = 3500,
  wheel = true,
  height = 460,
  onChange,
  onSelect,
  className,
}: ArcListProps) {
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
  // Keep the side-by-side composition in short landscape previews.
  const vertical = width >= 490 || width >= height;
  const miniature = vertical && width < 490;
  const step = vertical
    ? Math.min(spacing, height / (miniature ? 5.8 : 5))
    : Math.min(200, width * 0.46);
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
        start: vertical ? e.clientY : e.clientX,
        position: progress.get(),
      };
    },
    onPointerMove: (e) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      const delta = d.start - (vertical ? e.clientY : e.clientX);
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

  const photoHeight = vertical
    ? Math.min(height * 0.77, width * 0.49)
    : Math.min(height * 0.64, width * 0.8);
  const font = vertical
    ? Math.min(30, width * (miniature ? 0.047 : 0.038))
    : Math.min(20, width * 0.052);
  return (
    <div
      {...events}
      role="group"
      aria-label="Project list"
      className={className}
      ref={root}
      style={{
        position: "relative",
        width: "100%",
        height,
        overflow: "hidden",
        touchAction: vertical ? "pan-x" : "pan-y",
        cursor: "grab",
        userSelect: "none",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: vertical ? "50%" : "42%",
          left: vertical ? "32%" : "50%",
          height: photoHeight,
          aspectRatio: vertical ? ".8" : "1.17",
          transform: "translate(-50%,-50%)",
          overflow: "hidden",
          borderRadius: miniature ? 8 : 14,
        }}
      >
        {items.map((item, i) => {
          const d = distance(i),
            t = Math.abs(d);
          if (t >= 1) return null;
          return (
            <img
              key={i}
              src={item.src}
              alt={item.alt ?? item.title}
              draggable={false}
              style={{
                position: "absolute",
                width: "100%",
                height: "100%",
                objectFit: "cover",
                opacity: transition === "slide" || d < 0 ? 1 : 1 - t,
                transform:
                  transition === "slide"
                    ? "translateY(" + d * 100 + "%)"
                    : "scale(" + (1 + 0.08 * t) + ")",
                filter:
                  transition === "blur" ? "blur(" + t * 26 + "px)" : "none",
                zIndex: d >= 0 ? 1 : 0,
              }}
            />
          );
        })}
      </div>
      {items.map((item, i) => {
        const d = distance(i),
          t = Math.abs(d),
          angle = d * curve * 0.42;
        if (t > 3.15) return null;
        const x = vertical ? -step * d * angle * 0.58 : d * step;
        const y = vertical ? step * d : step * d * angle * 0.36;
        const active = i === current;
        return (
          <button
            type="button"
            key={i}
            tabIndex={active ? 0 : -1}
            aria-current={active}
            onClick={() => (active ? onSelect?.(i) : move(position + d))}
            style={{
              position: "absolute",
              left: vertical ? "60%" : "50%",
              top: vertical ? "50%" : "85%",
              transformOrigin: vertical ? "left center" : "center",
              transform:
                "translate(" +
                (vertical ? "0" : "-50%") +
                ",-50%) translate(" +
                x +
                "px," +
                y +
                "px) rotate(" +
                angle +
                "rad) scale(" +
                Math.max(0.62, 1 - 0.1 * t) +
                ")",
              opacity: Math.max(0, 1 - 0.36 * t),
              color: active ? activeColor : "inherit",
              background: "transparent",
              border: 0,
              padding: 0,
              cursor: "pointer",
              textAlign: vertical ? "left" : "center",
              maxWidth: vertical ? "40%" : "45%",
              fontSize: font,
              fontWeight: 600,
              lineHeight: 1.2,
              letterSpacing: "-.045em",
              whiteSpace: "nowrap",
            }}
          >
            {active && vertical && (
              <span
                style={{ position: "absolute", left: "-.75em", opacity: 0.65 }}
              >
                ›
              </span>
            )}
            <span
              style={{
                display: "block",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {item.title}
            </span>
            {item.subtitle && (
              <small
                style={{
                  position: "absolute",
                  top: "110%",
                  left: 0,
                  width: "100%",
                  fontSize: Math.max(miniature ? 9 : 11, font * 0.48),
                  color: active ? "#888" : "inherit",
                  fontWeight: 450,
                  letterSpacing: 0,
                  opacity: Math.max(0, 0.84 - t),
                }}
              >
                {item.subtitle}
              </small>
            )}
          </button>
        );
      })}
    </div>
  );
}
