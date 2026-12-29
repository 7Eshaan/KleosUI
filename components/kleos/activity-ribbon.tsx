"use client";
import "geist/css/sans.css";
import { useState, useId } from "react";
import {
  ChartNoAxesColumnIncreasing,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
export type ActivityPoint = { label: string; value: number };
export interface ActivityRibbonProps {
  data: readonly ActivityPoint[];
  label?: string;
  unit?: string;
  color?: string;
  width?: number;
  height?: number;
  stroke?: number;
  rounded?: boolean;
  grid?: boolean;
  delta?: boolean;
  range?: boolean;
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (i: number, point: ActivityPoint) => void;
  className?: string;
}
export function ActivityRibbon({
  data,
  label = "Token usage",
  unit = "tokens",
  color = "#0070f3",
  width = 388,
  height = 115,
  stroke = 2.25,
  rounded = true,
  grid = true,
  delta = true,
  range = true,
  index,
  defaultIndex,
  onIndexChange,
  className,
}: ActivityRibbonProps) {
  const [local, set] = useState(defaultIndex ?? data.length - 1),
    id = useId();
  if (!data.length) return null;
  const last = data.length - 1,
    clamp = (v: number) => Math.min(last, Math.max(0, Math.round(v))),
    i = clamp(index ?? local),
    point = data[i],
    prev = data[i - 1]?.value;
  const diff = prev ? (100 * (point.value - prev)) / prev : 0,
    peak = Math.max(1, ...data.map((d) => d.value)),
    step = 10 ** Math.floor(Math.log10(peak)),
    max = Math.ceil(peak / step) * step;
  const x = (j: number) => (300 * j) / (last || 1),
    y = (j: number) => height * (1 - data[j].value / max);
  const path = data
    .map((_, j) =>
      j === 0
        ? "M0 " + y(0)
        : rounded
          ? `C${x(j - 0.5)} ${y(j - 1)} ${x(j - 0.5)} ${y(j)} ${x(j)} ${y(j)}`
          : `L${x(j)} ${y(j)}`,
    )
    .join(" ");
  function pick(v: number) {
    const n = clamp(v);
    if (n === i) return;
    if (index === undefined) set(n);
    onIndexChange?.(n, data[n]);
  }
  const Trend = diff < 0 ? TrendingDown : TrendingUp;
  return (
    <div
      className={className}
      style={{ width, maxWidth: "100%", fontFamily: "Geist,sans-serif" }}
    >
      <div className="rounded-2xl border border-[#eaeaea] bg-white p-5 text-[#171717] shadow-sm dark:border-[#333] dark:bg-[#0a0a0a] dark:text-[#ededed]">
        <div className="flex items-center gap-2 text-sm font-medium">
          <ChartNoAxesColumnIncreasing size={16} />
          {label}
          {delta && (
            <span
              className={
                "ml-auto flex items-center gap-1 rounded-full px-2 py-1 text-xs " +
                (diff < 0
                  ? "bg-red-500/10 text-red-500"
                  : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400")
              }
            >
              <Trend size={14} />
              {diff > 0 ? "+" : ""}
              {diff.toFixed(1)}%
            </span>
          )}
        </div>
        <div className="mt-1 text-[32px] font-medium tracking-tight tabular-nums">
          {point.value.toLocaleString("en-US")}{" "}
          <span className="text-xs tracking-normal opacity-60">{unit}</span>
        </div>
        <div
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={last}
          aria-valuenow={i}
          aria-valuetext={point.label + " " + point.value + " " + unit}
          className="relative mt-5 mb-7 cursor-crosshair touch-pan-y select-none focus-visible:outline-offset-4"
          style={{ height, marginRight: range ? 44 : 0 }}
          onKeyDown={(e) => {
            const keys: Record<string, number> = {
              Home: 0,
              End: last,
              ArrowLeft: i - 1,
              ArrowRight: i + 1,
              ArrowUp: i + 1,
              ArrowDown: i - 1,
            };
            if (Object.hasOwn(keys, e.key)) {
              e.preventDefault();
              pick(keys[e.key]);
            }
          }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            pick((e.nativeEvent.offsetX / e.currentTarget.clientWidth) * last);
          }}
          onPointerMove={(e) => {
            const b = e.currentTarget.getBoundingClientRect();
            pick(((e.clientX - b.left) / b.width) * last);
          }}
        >
          <svg
            aria-hidden
            className="pointer-events-none size-full overflow-visible"
            viewBox={`0 0 300 ${height}`}
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <stop stopColor={color} stopOpacity=".32" />
                <stop offset="1" stopColor={color} stopOpacity="0" />
              </linearGradient>
              <clipPath id={id + "c"}>
                <rect x="-3" y="-4" width={x(i) + 3} height={height + 8} />
              </clipPath>
            </defs>
            {grid &&
              [0, 0.5, 1].map((j) => (
                <path
                  key={j}
                  d={"M0 " + height * j + "h300"}
                  stroke="currentColor"
                  opacity=".16"
                  strokeDasharray="3 4"
                />
              ))}
            <path
              d={path}
              stroke="currentColor"
              opacity=".22"
              fill="none"
              strokeWidth={stroke}
            />
            <g clipPath={`url(#${id}c)`}>
              <path d={path + "V" + height + "H0Z"} fill={`url(#${id})`} />
              <path d={path} stroke={color} fill="none" strokeWidth={stroke} />
            </g>
          </svg>
          {range &&
            [0, 0.5, 1].map((j) => (
              <span
                key={j}
                className="pointer-events-none absolute -right-11 -translate-y-1/2 text-[11px] opacity-60"
                style={{ top: j * 100 + "%" }}
              >
                {(max * (1 - j)).toLocaleString("en", { notation: "compact" })}
              </span>
            ))}
          <div
            className="pointer-events-none absolute bottom-0 w-px"
            style={{ left: x(i) / 3 + "%", top: y(i), background: color }}
          >
            <span
              className="absolute size-3 -translate-1/2 rounded-full border-2 border-white"
              style={{
                background: color,
                boxShadow: "0 0 0 5px " + color + "30",
              }}
            />
          </div>
          <div className="pointer-events-none absolute inset-x-0 top-full mt-3 flex justify-between text-[11px]">
            <span className={range && x(i) > 85 ? "opacity-55" : "invisible"}>
              {data[0].label}
            </span>
            <span className={range && x(i) < 215 ? "opacity-55" : "invisible"}>
              {data[last].label}
            </span>
            <span
              className="absolute -top-1 max-w-[48%] truncate whitespace-nowrap -translate-x-1/2 rounded-md bg-black px-2 py-1 text-white dark:bg-white dark:text-black"
              style={{ left: `clamp(32px,${x(i) / 3}%,100% - 32px)` }}
            >
              {point.label}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
