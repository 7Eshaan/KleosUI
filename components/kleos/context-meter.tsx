"use client";
import "geist/css/sans.css";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
export interface ContextMeterProps {
  items: readonly { label: string; tokens: number; color: string }[];
  limit: number;
  title?: string;
  segments?: number;
  defaultOpen?: boolean;
  showRemaining?: boolean;
  duration?: number;
  width?: number;
  radius?: number;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}
const fmt = (n: number) => n.toLocaleString("en-US");
export function ContextMeter({
  items,
  limit,
  title = "Context window",
  segments = 48,
  defaultOpen = false,
  showRemaining = true,
  duration = 340,
  width = 320,
  radius = 14,
  onOpenChange,
  className,
}: ContextMeterProps) {
  const [open, toggle] = useState(defaultOpen),
    [active, highlight] = useState(-1);
  const total = items.reduce((n, i) => n + i.tokens, 0),
    pct = Math.round((100 * total) / Math.max(1, limit)),
    over = total > limit;
  const size = Math.max(1, total, limit);
  let cursor = 0;
  const stops = items.map((i) => (cursor += i.tokens / size));
  return (
    <div
      className={className}
      style={{ width, maxWidth: "100%", fontFamily: "Geist, sans-serif" }}
    >
      <div
        className="mx-auto overflow-hidden border border-neutral-200 bg-white text-[#171717] shadow-sm motion-reduce:transition-none motion-safe:transition-[width] dark:border-[#333] dark:bg-[#0a0a0a] dark:text-[#ededed]"
        style={{
          width: open ? "100%" : 168,
          maxWidth: "100%",
          borderRadius: radius,
          transitionDuration: duration + "ms",
        }}
      >
        <button
          type="button"
          aria-expanded={open}
          onClick={() => {
            toggle(!open);
            highlight(-1);
            onOpenChange?.(!open);
          }}
          className="flex w-full cursor-pointer items-center gap-3 p-3 text-left text-sm font-medium focus-visible:-outline-offset-2"
        >
          <span
            className="relative grid shrink-0 place-items-center motion-reduce:transition-none motion-safe:transition-[width,height]"
            style={{
              width: open ? 68 : 30,
              height: open ? 68 : 30,
              transitionDuration: duration + "ms",
            }}
          >
            <svg className="size-full" viewBox="0 0 100 100" aria-hidden>
              {Array.from({ length: segments }, (_, i) => {
                const k = stops.findIndex((n) => n > (i + 0.5) / segments);
                return (
                  <path
                    key={i}
                    transform={`rotate(${(360 * i) / segments} 50 50)`}
                    d="M50 4v11"
                    stroke={items[k]?.color ?? "currentColor"}
                    opacity={
                      k < 0 ? 0.13 : active < 0 || active === k ? 1 : 0.22
                    }
                    strokeLinecap="round"
                    strokeWidth={150 / segments}
                  />
                );
              })}
            </svg>
            {open && (
              <span className="absolute text-xs tabular-nums">{pct}%</span>
            )}
          </span>
          <span className="min-w-0 flex-1 truncate">
            {open ? title : pct + "% used"}
            {open && (
              <span className="mt-1 block text-xs font-normal text-neutral-500 dark:text-neutral-400">
                {fmt(total)} / {fmt(limit)} tokens
              </span>
            )}
          </span>
          <ChevronDown size={15} className={open ? "rotate-180" : ""} />
        </button>
        <div
          inert={!open}
          className="grid motion-reduce:transition-none motion-safe:transition-[grid-template-rows]"
          style={{
            gridTemplateRows: open ? "1fr" : "0fr",
            transitionDuration: duration + "ms",
          }}
        >
          <div className="overflow-hidden">
            <div className="border-t border-current/10 p-2 text-[13px]">
              {items.map((it, i) => (
                <button
                  key={it.label}
                  type="button"
                  onMouseEnter={() => highlight(i)}
                  onMouseLeave={() => highlight(-1)}
                  onFocus={() => highlight(i)}
                  onBlur={() => highlight(-1)}
                  onClick={() => highlight(i)}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-2 hover:bg-current/5"
                >
                  <span
                    className="size-2 rounded-[2px]"
                    style={{ background: it.color }}
                  />
                  <span className="truncate">{it.label}</span>
                  <span className="ml-auto h-1 w-16 rounded bg-current/10">
                    <span
                      className="block h-full rounded"
                      style={{
                        width: (it.tokens / size) * 100 + "%",
                        background: it.color,
                      }}
                    />
                  </span>
                  <span className="w-14 text-right tabular-nums">
                    {fmt(it.tokens)}
                  </span>
                </button>
              ))}
              {(showRemaining || over) && (
                <div
                  className={
                    "mt-2 flex justify-between border-t border-current/10 px-2 pt-3 pb-1 text-xs " +
                    (over ? "text-red-500" : "opacity-70")
                  }
                >
                  <span>{over ? "Over budget" : "Available"}</span>
                  {fmt(Math.abs(limit - total))} tokens
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
