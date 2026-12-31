"use client";
import { useState, useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";

export interface CircleGalleryProps {
  images: readonly { src: string; alt: string }[];
  radius?: number;
  size?: number;
  spin?: number;
  blur?: number;
  numbers?: boolean;
  pauseOnHover?: boolean;
  corner?: number;
  onChange?: (index: number | null) => void;
  className?: string;
}
export function CircleGallery({
  images,
  radius = 22,
  size = 26,
  spin = 5,
  blur = 5,
  numbers = true,
  pauseOnHover = true,
  corner = 14,
  onChange,
  className,
}: CircleGalleryProps) {
  const root = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const angle = useRef(0),
    velocity = useRef(0),
    drag = useRef<{ id: number; angle: number; time: number } | null>(null),
    moved = useRef(false);
  const reduce = useReducedMotion();
  const open = selected !== null && selected < images.length;
  const paused = open || (pauseOnHover && hover !== null);
  function select(i: number | null) {
    setSelected(i);
    onChange?.(i);
  }
  useEffect(() => {
    const node = root.current!;
    if (reduce || open) return;
    let frame = 0,
      last = 0;
    function tick(t: number) {
      const dt = Math.min((t - last) / 1000, 0.05);
      last = t;
      if (!drag.current) {
        velocity.current *= Math.exp(-dt * 3);
        angle.current += dt * ((paused ? 0 : spin) + velocity.current);
        node.style.setProperty("--orbit", angle.current + "deg");
      }
      frame = requestAnimationFrame(tick);
    }
    const obs = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) frame = requestAnimationFrame(tick);
    });
    obs.observe(node);
    return () => {
      obs.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [paused, open, spin, reduce]);
  function bearing(x: number, y: number) {
    const r = root.current!.getBoundingClientRect();
    return (
      (Math.atan2(y - r.top - r.height / 2, x - r.left - r.width / 2) * 180) /
      Math.PI
    );
  }
  return (
    <div
      className={className}
      ref={root}
      role="group"
      aria-label="Circular gallery"
      style={{
        width: "100%",
        aspectRatio: "1",
        position: "relative",
        touchAction: "pan-y",
        userSelect: "none",
        containerType: "inline-size",
      }}

      onPointerDown={(e) => {
        moved.current = false;
        if (open || !e.isPrimary) return;
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        drag.current = {
          angle: bearing(e.clientX, e.clientY),
          time: e.timeStamp,
          id: e.pointerId,
        };
        velocity.current = 0;
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        const a = bearing(e.clientX, e.clientY);
        const step = ((a - d.angle + 540) % 360) - 180;
        if (!moved.current && Math.abs(step) < 2) return;
        if (!moved.current) setDragging(true);
        moved.current = true;
        velocity.current = reduce
          ? 0
          : Math.max(
              -320,
              Math.min(320, (step * 1000) / Math.max(8, e.timeStamp - d.time)),
            );
        angle.current += step;
        d.angle = a;
        d.time = e.timeStamp;
        e.currentTarget.style.setProperty("--orbit", angle.current + "deg");
      }}
      onLostPointerCapture={() => {
        drag.current = null;
        setDragging(false);
      }}
      onPointerCancel={() => {
        velocity.current = 0;
        drag.current = null;
        setDragging(false);
      }}
    >
      {open && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Close photo"
          onClick={() => select(null)}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            background: "transparent",
            border: 0,
          }}
        />
      )}
      {images.map(({ src, alt }, i) => {
        const focus = i === selected,
          highlight = !open && hover === i;
        const turn =
          "calc(var(--orbit,0deg) + " + (i * 360) / images.length + "deg)";
        const scale = focus
          ? Math.min(1.8, 68 / size)
          : open
            ? 0.86
            : highlight
              ? 1.1
              : 1;
        const distance = focus ? 0 : Math.min(radius, 48 - size * 0.625);
        return (
          <button
            type="button"
            key={i}
            aria-label={alt}
            onKeyDown={(e) => {
              if (e.key === "Escape" && open) {
                select(null);
                const cards = root.current?.querySelectorAll<HTMLButtonElement>(
                  "button[aria-pressed]",
                );
                cards?.[selected]?.focus();
              }
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                e.preventDefault();
                const buttons = Array.from(
                  root.current!.querySelectorAll<HTMLButtonElement>(
                    "button[aria-pressed]",
                  ),
                );
                const next =
                  (buttons.indexOf(e.target as HTMLButtonElement) +
                    (e.key === "ArrowRight" ? 1 : -1) +
                    buttons.length) %
                  buttons.length;
                if (open) select(next);
                buttons[next]?.focus();
              }
            }}
            aria-pressed={focus}
            onClick={(e) => {
              if (!moved.current || e.detail === 0) select(focus ? null : i);
            }}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse" && !drag.current) setHover(i);
            }}
            onPointerLeave={() => setHover(null)}
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              width: size + "%",
              aspectRatio: "4/5",
              padding: 0,
              border: 0,
              background: "transparent",
              borderRadius: corner,
              overflow: "hidden",
              cursor: focus ? "zoom-out" : "grab",
              zIndex: focus || highlight ? images.length + 1 : i,
              boxShadow: "0 2cqw 5cqw #0005",
              filter:
                open && !focus
                  ? "blur(" + blur + "px) brightness(.76)"
                  : "none",
              transform:
                "translate(-50%,-50%) rotate(" +
                turn +
                ") translateX(" +
                distance +
                "cqw) rotate(calc(-1 * " +
                turn +
                ")) scale(" +
                scale +
                ")",
              transition:
                reduce || dragging
                  ? "none"
                  : "transform " +
                    (open ? ".65s" : ".32s") +
                    " cubic-bezier(.2,.8,.2,1), filter .45s",
            }}
          >
            <img
              draggable={false}
              src={src}
              alt=""
              style={{
                objectFit: "cover",
                width: "100%",
                height: "100%",
                display: "block",
                pointerEvents: "none",
              }}
            />
            {numbers && (
              <span
                style={{
                  position: "absolute",
                  top: "5%",
                  left: "7%",
                  fontSize: "clamp(8px,1.8cqw,13px)",
                  fontWeight: 600,
                  color: "white",
                  textShadow: "0 1px 3px #0009",
                  pointerEvents: "none",
                }}
              >
                {String(i + 1).padStart(3, "0")}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
