"use client";
import { useId, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
export interface SimpleGraphProps {
  data: readonly { value: number; label?: string }[];
  color?: string;
  height?: number;
  stroke?: number;
  dotSize?: number;
  fill?: number;
  duration?: number;
  curved?: boolean;
  grid?: boolean;
  percent?: boolean;
  labels?: boolean;
  onChange?: (index: number) => void;
  className?: string;
}
export function SimpleGraph({
  data,
  color = "#00bfd8",
  height = 360,
  stroke = 3,
  dotSize = 8,
  fill = 0.18,
  duration = 1.4,
  curved = true,
  grid = true,
  percent = true,
  labels = true,
  onChange,
  className,
}: SimpleGraphProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [active, setActive] = useState<number | null>(null);
  const samples = data.filter((p) => Number.isFinite(p.value));
  const values = samples.map((s) => s.value);
  const low = Math.min(...values),
    high = Math.max(...values);
  const points = samples.map((p, i) => ({
    ...p,
    x: samples.length === 1 ? 50 : (100 * i) / (samples.length - 1),
    y: high === low ? 50 : 92 - (84 * (p.value - low)) / (high - low),
  }));
  const path = points
    .map(({ x, y }, i) => {
      if (!i) return "M" + x + " " + y;
      const prev = points[i - 1],
        mid = (x + prev.x) / 2;
      return curved
        ? "C" + [mid, prev.y, mid, y, x, y].join(" ")
        : "L" + x + " " + y;
    })
    .join(" ");
  const index = active ?? 0,
    p = points[index],
    prev = values[index - 1];
  const delta = p && prev ? ((p.value - prev) / Math.abs(prev)) * 100 : null;
  const showPercent = percent && delta !== null;
  function choose(i: number) {
    if (active !== i) {
      setActive(i);
      onChange?.(i);
    }
  }
  if (!points.length) return <div className={className}>No data</div>;
  return (
    <div
      className={className}
      style={{
        height,
        width: "100%",
        boxSizing: "border-box",
        padding: "48px 10% 36px",
      }}
    >
      <div
        role="slider"
        tabIndex={0}
        aria-label="Data series"
        aria-valuemin={1}
        aria-valuemax={points.length}
        aria-valuenow={p ? index + 1 : 1}
        aria-valuetext={p ? [p.label, p.value].join(" ") : undefined}
        onFocus={() => {
          if (active === null) choose(0);
        }}
        onBlur={() => setActive(null)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setActive(null);
          if (
            [
              "ArrowRight",
              "ArrowLeft",
              "ArrowUp",
              "ArrowDown",
              "Home",
              "End",
            ].includes(e.key)
          ) {
            e.preventDefault();
            choose(
              e.key === "Home"
                ? 0
                : e.key === "End"
                  ? points.length - 1
                  : Math.max(
                      0,
                      Math.min(
                        points.length - 1,
                        index +
                          (["ArrowUp", "ArrowRight"].includes(e.key) ? 1 : -1),
                      ),
                    ),
            );
          }
        }}
        onPointerMove={inspect}
        onPointerDown={inspect}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") setActive(null);
        }}
        style={{
          position: "relative",
          height: "100%",
          cursor: "crosshair",
          outlineOffset: 14,
          touchAction: "pan-y",
        }}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{ width: "100%", height: "100%", overflow: "visible" }}
        >
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor={color} stopOpacity={fill} />
              <stop offset="1" stopColor={color} stopOpacity={0} />
            </linearGradient>
            <clipPath id={id + "clip"}>
              <motion.rect
                x="-2"
                y="-2"
                height="104"
                initial={{ width: reduce ? 104 : 0 }}
                whileInView={{ width: 104 }}
                viewport={{ once: true }}
                transition={{
                  duration: reduce ? 0 : duration,
                  ease: "easeInOut",
                }}
              />
            </clipPath>
          </defs>
          {grid &&
            [0, 25, 50, 75, 100].map((y) => (
              <line
                key={y}
                x2={100}
                y1={y}
                y2={y}
                stroke="currentColor"
                strokeOpacity=".17"
                strokeDasharray="4 5"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          <g clipPath={"url(#" + id + "clip)"}>
            <path d={path + "L100 100L0 100Z"} fill={"url(#" + id + ")"} />
            <path
              d={path}
              stroke={color}
              strokeWidth={stroke}
              fill="none"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        </svg>
        {points.map(({ x, y, label }, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x + "%",
              top: 0,
              height: "100%",
              pointerEvents: "none",
            }}
          >
            <motion.span
              initial={{ scale: reduce ? 1 : 0 }}
              whileInView={{ scale: 1 }}
              viewport={{ once: true }}
              transition={{
                delay: reduce ? 0 : (duration * x) / 100,
                duration: reduce ? 0 : 0.22,
              }}
              style={{
                position: "absolute",
                top: y + "%",
                translate: "-50% -50%",
              }}
            >
              <span
                style={{
                  display: "block",
                  width: dotSize * 2,
                  height: dotSize * 2,
                  borderRadius: "50%",
                  background: color,
                  border: "2px solid white",
                  transform: active === i ? "scale(1.5)" : "none",
                  transition: reduce ? "none" : "transform .18s",
                  boxShadow:
                    active === i ? "0 0 12px " + color : "0 1px 4px #0002",
                }}
              />
            </motion.span>
            {labels && (
              <span
                style={{
                  position: "absolute",
                  top: "calc(100% + 12px)",
                  transform: "translateX(-50%)",
                  fontSize: 12,
                  opacity: 0.76,
                }}
              >
                {label}
              </span>
            )}
          </div>
        ))}
        {active !== null && p && (
          <motion.div
            key={index}
            initial={
              reduce
                ? false
                : { scale: 0.7, opacity: 0, rotate: index % 2 ? -9 : 9 }
            }
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 270, damping: 17 }}
            style={{
              position: "absolute",
              top: p.y + "%",
              left: "clamp(16px," + p.x + "%,100% - 16px)",
              translate: "-50% calc(-100% - 20px)",
              padding: "8px 12px",
              borderRadius: 12,
              background: "#15191f",
              color: "white",
              border: "1px solid #ffffff20",
              boxShadow: "0 4px 16px #0002",
              lineHeight: 1.35,
              fontSize: 13,
              pointerEvents: "none",
              whiteSpace: "nowrap",
            }}
          >
            <strong
              style={{
                color: showPercent
                  ? delta < 0
                    ? "#ff8989"
                    : "#41edaa"
                  : color,
              }}
            >
              {showPercent
                ? (delta < 0 ? "↘ " : "↗ +") + delta.toFixed(1) + "%"
                : p.value}
            </strong>
            <div style={{ opacity: 0.7, fontSize: 11 }}>
              {p.label}
              {showPercent ? " · " + p.value : ""}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
  function inspect(e: React.PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    choose(
      Math.max(
        0,
        Math.min(
          points.length - 1,
          Math.round(
            ((e.clientX - box.left) / box.width) * (points.length - 1),
          ),
        ),
      ),
    );
  }
}
