"use client";
import { useState } from "react";
export interface ChapterRailProps {
  chapters: readonly { start: number; title: string; src: string }[];
  duration: number;
  value?: number;
  defaultValue?: number;
  onChange?: (seconds: number) => void;
  accent?: string;
  surface?: string;
  ink?: string;
  height?: number;
  gap?: number;
  thumbSize?: number;
  previewWidth?: number;
  step?: number;
  preview?: boolean;
  time?: boolean;
  snap?: boolean;
  disabled?: boolean;
  className?: string;
}
const clock = (s: number) =>
  Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
export function ChapterRail({
  chapters,
  duration,
  value,
  defaultValue = 0,
  onChange,
  accent = "#00e5df",
  surface = "#000000",
  ink = "#fafafa",
  height = 7,
  gap = 4,
  thumbSize = 14,
  previewWidth = 148,
  step = 1,
  preview = true,
  time = true,
  snap = false,
  disabled = false,
  className,
}: ChapterRailProps) {
  const [local, set] = useState(defaultValue),
    [hover, peek] = useState<number | null>(null);
  if (!chapters.length || duration <= 0) return null;
  const clamp = (v: number) => Math.max(0, Math.min(duration, v));
  const t = clamp(value ?? local),
    at = (s: number) =>
      chapters.reduce((a, c) => (c.start <= s ? c : a), chapters[0]);
  const current = at(t),
    pos = hover ?? t,
    focus = at(pos);
  function seek(v: number) {
    const next = clamp(v);
    if (value === undefined) set(next);
    if (next !== t) onChange?.(next);
  }
  function locate(x: number, box: DOMRect) {
    const v = clamp(((x - box.left) / box.width) * duration);
    const near =
      snap &&
      chapters.find((c) => (Math.abs(c.start - v) * box.width) / duration < 7);
    return near ? near.start : clamp(Math.round(v / step) * step);
  }
  return (
    <div
      className={className}
      style={{
        width: "100%",
        maxWidth: 380,
        padding: "14px 18px 6px",
        borderRadius: 19,
        background: surface,
        color: ink,
        opacity: disabled ? 0.55 : 1,
      }}
    >
      <div className="flex items-center gap-2 text-sm font-medium">
        <img
          src={current.src}
          alt=""
          className="h-8 w-11 rounded-lg object-cover"
        />
        <span className="truncate">{current.title}</span>
        {time && (
          <span className="ml-auto shrink-0 text-xs tabular-nums opacity-70">
            {clock(t)} / {clock(duration)}
          </span>
        )}
      </div>
      <div
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label="Seek by chapter"
        aria-valuemin={0}
        aria-valuemax={duration}
        aria-valuenow={t}
        aria-valuetext={current.title + " " + clock(t)}
        aria-disabled={disabled}
        className="relative flex h-11 cursor-pointer touch-pan-y items-center rounded-md select-none"
        onKeyDown={(e) => {
          if (disabled) return;
          const keys: Record<string, number> = {
            Home: 0,
            End: duration,
            ArrowRight: t + step,
            ArrowLeft: t - step,
            ArrowUp: t + step,
            ArrowDown: t - step,
            PageUp: chapters.find((c) => c.start > t)?.start ?? duration,
            PageDown: at(t - 0.01).start,
          };
          if (Object.hasOwn(keys, e.key)) {
            e.preventDefault();
            seek(keys[e.key]);
            peek(clamp(keys[e.key]));
          }
          if (e.key === "Escape") peek(null);
        }}
        onBlur={() => peek(null)}
        onPointerLeave={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) peek(null);
        }}
        onPointerCancel={() => peek(null)}
        onPointerUp={() => peek(null)}
        onPointerDown={(e) => {
          if (disabled || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const v = locate(e.clientX, e.currentTarget.getBoundingClientRect());
          peek(v);
          seek(v);
        }}
        onPointerMove={(e) => {
          if (disabled) return;
          const v = locate(e.clientX, e.currentTarget.getBoundingClientRect());
          peek(v);
          if (e.currentTarget.hasPointerCapture(e.pointerId)) seek(v);
        }}
      >
        {chapters.map((c, i) => {
          const end = chapters[i + 1]?.start ?? duration;
          return (
            <span
              key={c.start}
              className="absolute overflow-hidden rounded-full motion-safe:transition-[height]"
              style={{
                left: (c.start / duration) * 100 + "%",
                width: `max(1px,calc(${((end - c.start) / duration) * 100}% - ${i === chapters.length - 1 ? 0 : gap}px))`,
                height: height + (hover !== null && focus === c ? 4 : 0),
                background: "color-mix(in srgb,currentColor 20%,transparent)",
              }}
            >
              <span
                className="block h-full"
                style={{
                  width:
                    Math.max(
                      0,
                      Math.min(100, ((t - c.start) / (end - c.start)) * 100),
                    ) + "%",
                  background: accent,
                }}
              />
            </span>
          );
        })}
        <span
          className="absolute -translate-x-1/2 rounded-full shadow"
          style={{
            width: thumbSize,
            height: thumbSize,
            background: accent,
            left: (t / duration) * 100 + "%",
          }}
        />
        {preview && hover !== null && !disabled && (
          <span
            className="pointer-events-none absolute bottom-[calc(100%+4px)] z-10 -translate-x-1/2 rounded-xl p-1 shadow-xl"
            style={{
              background: surface,
              width: previewWidth,
              maxWidth: "100%",
              left: `clamp(${previewWidth / 2}px,${(pos / duration) * 100}%,100% - ${previewWidth / 2}px)`,
            }}
          >
            <img
              src={focus.src}
              alt=""
              className="aspect-video w-full rounded-lg object-cover"
            />
            <span className="flex justify-between gap-1 px-1 py-1 text-xs">
              <span className="truncate">{focus.title}</span>
              {clock(pos)}
            </span>
          </span>
        )}
      </div>
    </div>
  );
}
