"use client";
import { type ReactNode, useEffect, useState, useRef } from "react";

export interface PreloaderProps {
  children?: ReactNode;
  loading?: boolean;
  variant?: "stairs" | "curtain" | "circle" | "slide" | "percentage";
  duration?: number;
  exitDuration?: number;
  columns?: number;
  background?: string;
  color?: string;
  text?: string;
  reverse?: boolean;
  onComplete?: () => void;
  className?: string;
}
export function Preloader({
  children,
  loading,
  variant = "stairs",
  duration = 1500,
  exitDuration = 660,
  columns = 10,
  background = "#22d3ee",
  color = "#041014",
  text = "Loading",
  reverse = false,
  onComplete,
  className,
}: PreloaderProps) {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  const [elapsed, setElapsed] = useState(0);
  const callback = useRef(onComplete);
  useEffect(() => {
    callback.current = onComplete;
  }, [onComplete]);
  const exit = reduce ? 120 : Math.max(1, exitDuration);
  const hold = loading === undefined ? Math.max(0, duration) : 0;
  useEffect(() => {
    setElapsed(0);
    if (loading) return;
    let id = 0,
      start = performance.now();
    function tick(t: number) {
      const ms = Math.max(0, t - start);
      setElapsed(ms);
      if (ms < hold + exit) id = requestAnimationFrame(tick);
      else callback.current?.();
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [hold, exit, loading]);
  const t = loading ? 0 : Math.max(0, Math.min(1, (elapsed - hold) / exit));
  const covered = t < 1;
  const count = reduce
    ? 1
    : variant === "stairs"
      ? Math.max(1, Math.floor(columns))
      : variant === "curtain"
        ? 2
        : 1;
  const ease = (v: number) =>
    v < 0 ? 0 : v > 1 ? 1 : v < 0.5 ? 8 * v ** 4 : 1 - 8 * (1 - v) ** 4;
  const progress = hold ? Math.min(1, elapsed / hold) : loading ? 0 : 1;
  return (
    <div
      className={className}
      aria-busy={covered}
      style={{
        position: "relative",
        isolation: "isolate",
        overflow: "hidden",
        width: "100%",
      }}
    >
      <div inert={covered}>{children}</div>
      {covered && (
        <div
          role="status"
          aria-label={text}
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 1,
            display: "grid",
            placeItems: "center",
            opacity: reduce ? 1 - t : 1,
          }}
        >
          {Array.from({ length: count }, (_, i) => {
            const offset = (reverse ? count - i - 1 : i) / count;
            const shift =
              100 * ease(variant === "stairs" ? t * 1.55 - 0.55 * offset : t);
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  left: (i * 100) / count + "%",
                  width: "calc(" + 100 / count + "% + 1px)",
                  background,
                  clipPath:
                    !reduce && variant === "circle"
                      ? "circle(" + (75 - 0.75 * shift) + "% at center)"
                      : undefined,
                  transform:
                    reduce || variant === "circle"
                      ? undefined
                      : variant === "curtain"
                        ? "translateX(" + (i ? shift : -shift) + "%)"
                        : "translateY(" + (reverse ? shift : -shift) + "%)",
                }}
              />
            );
          })}
          <div
            style={{
              position: "relative",
              color,
              fontSize: "clamp(22px, 4vw, 48px)",
              letterSpacing: "-.055em",
              fontWeight: 600,
              fontVariantNumeric: "tabular-nums",
              opacity: Math.max(0, 1 - t * 6),
            }}
          >
            {variant === "percentage" && loading === undefined
              ? Math.round(progress * 100) + "%"
              : text.split(" ").map((word, i, words) => (
                  <span
                    key={i}
                    style={{
                      display: "inline-block",
                      whiteSpace: "pre",
                      opacity:
                        reduce || loading
                          ? 1
                          : Math.min(
                              1,
                              Math.max(0, progress * words.length * 1.8 - i),
                            ),
                      transform:
                        reduce || loading
                          ? "none"
                          : "translateY(" +
                            Math.max(0, 1 + i - progress * words.length * 1.8) *
                              12 +
                            "px)",
                    }}
                  >
                    {word + " "}
                  </span>
                ))}
          </div>
        </div>
      )}
    </div>
  );
}
