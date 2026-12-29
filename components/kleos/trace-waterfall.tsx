"use client";

import { useState, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";

export interface TraceSpan {
  label: string;
  start: number;
  duration: number;
  color?: string;
  detail?: string;
}
export interface TraceWaterfallProps {
  title: string;
  spans: readonly TraceSpan[];
  accent?: string;
  onSelect?: (index: number) => void;
  className?: string;
}
function ms(n: number) {
  return n >= 1000 ? (n / 1000).toFixed(2) + "s" : Math.round(n) + "ms";
}

export function TraceWaterfall({
  title,
  spans,
  accent = "#466ce5",
  onSelect,
  className,
}: TraceWaterfallProps) {
  const [selected, setSelected] = useState(0);
  const [cursor, setCursor] = useState<number | null>(null);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const reduce = useReducedMotion();
  if (!spans.length) return null;
  const total = Math.max(1, ...spans.map((s) => s.start + s.duration));
  const index = spans[selected] ? selected : 0;
  const current = spans[index];
  function choose(i: number) {
    if (index === i) return;
    setSelected(i);
    onSelect?.(i);
  }
  return (
    <div
      className={className}
      style={{ containerType: "inline-size", width: "100%", maxWidth: 570 }}
    >
      <div
        className="overflow-hidden rounded-2xl border border-current/10 bg-white text-neutral-900 shadow-sm dark:bg-neutral-900 dark:text-neutral-100"
        style={{ padding: "4cqw", fontSize: "clamp(10px,3.25cqw,15px)" }}
      >
        <div className="flex items-center justify-between gap-3 font-semibold tracking-tight">
          <span className="truncate">{title}</span>
          <span className="font-mono font-normal">{ms(total)}</span>
        </div>
        <div
          className="relative mt-[3cqw]"
          onPointerLeave={() => setCursor(null)}
          onPointerCancel={() => setCursor(null)}
          onPointerUp={(e) => {
            if (e.pointerType === "touch") setCursor(null);
          }}
          onPointerMove={(e) => {
            const b = e.currentTarget.getBoundingClientRect();
            const x = ((e.clientX - b.left) / b.width - 0.34) / 0.66;
            setCursor(x >= 0 && x <= 1 ? x : null);
          }}
        >
          <div className="relative ml-[34%] h-[2em] font-mono text-[.82em] opacity-60">
            {[0, 0.25, 0.5, 0.75, 1].map((x) => (
              <span
                className="absolute"
                style={{
                  left: x * 100 + "%",
                  transform:
                    x === 0
                      ? "none"
                      : x === 1
                        ? "translateX(-100%)"
                        : "translateX(-50%)",
                }}
                key={x}
              >
                {ms(total * x)}
              </span>
            ))}
          </div>
          {spans.map(({ label, start, duration, color = accent }, i) => {
            const dim =
              cursor !== null &&
              (cursor * total < start || cursor * total > start + duration);
            return (
              <button
                key={label + i}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                type="button"
                aria-label={`${label}, start ${ms(start)}, duration ${ms(duration)}`}
                aria-pressed={index === i}
                className="flex w-full cursor-pointer items-center rounded-md text-left hover:bg-current/5 aria-pressed:bg-current/5 focus-visible:outline-2"
                onClick={() => choose(i)}
                onKeyDown={(e) => {
                  if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key))
                    return;
                  e.preventDefault();
                  const next =
                    e.key === "Home"
                      ? 0
                      : e.key === "End"
                        ? spans.length - 1
                        : (i + spans.length + (e.key === "ArrowUp" ? -1 : 1)) %
                          spans.length;
                  refs.current[next]?.focus();
                  choose(next);
                }}
              >
                <span className="w-[34%] truncate px-[1.3cqw] font-medium">
                  {label}
                </span>
                <span
                  className="relative flex w-[66%] items-center border-r border-current/10"
                  style={{
                    height: "clamp(23px,7.2cqw,38px)",
                    backgroundImage:
                      "linear-gradient(to right,color-mix(in srgb,currentColor 12%,transparent) 1px,transparent 1px)",
                    backgroundSize: "25% 100%",
                  }}
                >
                  <motion.span
                    initial={reduce ? false : { scaleX: 0 }}
                    animate={{ scaleX: 1, opacity: dim ? 0.24 : 1 }}
                    transition={
                      reduce
                        ? { duration: 0 }
                        : {
                            scaleX: {
                              duration: 0.45,
                              delay: (start / total) * 0.4,
                            },
                            opacity: { duration: 0.12 },
                          }
                    }
                    className="absolute h-[48%] origin-left rounded-[.8cqw]"
                    style={{
                      left: (start / total) * 100 + "%",
                      width: (duration / total) * 100 + "%",
                      minWidth: 2,
                      backgroundColor: color,
                      backgroundImage:
                        i === index
                          ? "repeating-linear-gradient(-55deg,#fff4 0 1px,transparent 1px 4px)"
                          : undefined,
                    }}
                  />
                </span>
              </button>
            );
          })}
          {cursor !== null && (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 w-px bg-current"
              style={{ left: 34 + cursor * 66 + "%" }}
            >
              <span
                className="absolute top-0 rounded bg-neutral-950 px-1 font-mono text-[.83em] text-white"
                style={{
                  transform:
                    cursor > 0.8 ? "translateX(-100%)" : "translateX(-50%)",
                }}
              >
                {ms(total * cursor)}
              </span>
            </div>
          )}
        </div>
        <div
          aria-live="polite"
          className="mt-[2cqw] flex items-center gap-[1.4cqw] border-t border-current/10 pt-[2.4cqw]"
        >
          <span
            className="size-[2.2cqw] shrink-0 rounded-full"
            style={{ background: current.color ?? accent }}
          />
          <span className="min-w-0 truncate">
            {current.detail ?? current.label}
          </span>
          <span className="ml-auto font-mono">{ms(current.duration)}</span>
        </div>
      </div>
    </div>
  );
}
