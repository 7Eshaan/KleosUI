"use client";
import "geist/css/sans.css";
import { useState } from "react";
import {
  ChevronUp,
  BookOpen,
  Settings2,
  Terminal,
  Palette,
  Layers,
  Type,
  Box,
  Bell,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
const icons = {
  book: BookOpen,
  settings: Settings2,
  terminal: Terminal,
  palette: Palette,
  layers: Layers,
  type: Type,
  box: Box,
  bell: Bell,
};
export type BranchItem = {
  label: string;
  value: string;
  icon?: keyof typeof icons;
  href?: string;
};
export interface BranchedMenuProps {
  items: readonly { label: string; children: readonly BranchItem[] }[];
  defaultOpen?: readonly number[];
  defaultActive?: string;
  onSelect?: (value: string) => void;
  accent?: string;
  lines?: string;
  width?: number;
  rowHeight?: number;
  indent?: number;
  trunk?: number;
  radius?: number;
  lineWidth?: number;
  fontSize?: number;
  draw?: number;
  fold?: number;
  className?: string;
}
export function BranchedMenu({
  items,
  defaultOpen = [0],
  defaultActive = "",
  onSelect,
  accent = "currentColor",
  lines = "#858585",
  width = 248,
  rowHeight = 34,
  indent = 40,
  trunk = 13,
  radius = 8,
  lineWidth = 1.5,
  fontSize = 14,
  draw = 400,
  fold = 300,
  className,
}: BranchedMenuProps) {
  const [opened, set] = useState(defaultOpen),
    [active, pick] = useState(defaultActive),
    reduce = useReducedMotion();
  return (
    <nav
      aria-label="Sections"
      className={className}
      style={{
        width,
        maxWidth: "100%",
        fontFamily: "Geist,sans-serif",
        fontSize,
      }}
    >
      {items.map(({ label, children }, j) => {
        const open = opened.includes(j);
        return (
          <div key={label} className="mb-2">
            <button
              type="button"
              className="flex w-full cursor-pointer items-center justify-between rounded-md px-2 font-medium hover:bg-current/5"
              style={{ height: rowHeight }}
              aria-expanded={open}
              onClick={() =>
                set(open ? opened.filter((v) => v !== j) : [...opened, j])
              }
            >
              {label}
              <ChevronUp size={14} className={open ? "" : "rotate-180"} />
            </button>
            <div
              inert={!open}
              className="grid overflow-hidden motion-reduce:transition-none motion-safe:transition-[grid-template-rows]"
              style={{
                gridTemplateRows: open ? "1fr" : "0fr",
                transitionDuration: fold + "ms",
              }}
            >
              <div className="relative min-h-0" style={{ paddingLeft: indent }}>
                {children.map((item, i) => {
                  const Icon = icons[item.icon ?? "book"],
                    current = item.value === active,
                    y = (i + 0.5) * rowHeight,
                    bend = Math.min(10, y, indent - trunk - 1),
                    d = `M${trunk} 0V${y - bend}q0 ${bend} ${bend} ${bend}H${indent - 4}`;
                  const Tag = item.href ? "a" : "button";
                  return (
                    <div key={item.value}>
                      <svg
                        aria-hidden
                        className="pointer-events-none absolute top-0 left-0"
                        style={{ zIndex: current ? 1 : 0 }}
                        width={indent}
                        height={y + 3}
                        fill="none"
                        strokeWidth={lineWidth}
                      >
                        <path d={d} stroke={lines} opacity=".45" />
                        {current && (
                          <motion.path
                            d={d}
                            stroke={accent}
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: open ? 1 : 0 }}
                            transition={{ duration: reduce ? 0 : draw / 1000 }}
                          />
                        )}
                      </svg>
                      <Tag
                        href={item.href}
                        type={item.href ? undefined : "button"}
                        aria-current={current ? "page" : undefined}
                        className="flex w-full cursor-pointer items-center gap-2 px-2 text-left hover:bg-current/5 focus-visible:-outline-offset-2"
                        onClick={() => {
                          pick(item.value);
                          onSelect?.(item.value);
                        }}
                        style={{
                          height: rowHeight,
                          borderRadius: radius,
                          opacity: current ? 1 : 0.72,
                          background: current
                            ? "color-mix(in srgb," +
                              accent +
                              " 11%,transparent)"
                            : undefined,
                        }}
                      >
                        <Icon size={16} color={current ? accent : undefined} />
                        {item.label}
                      </Tag>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })}
    </nav>
  );
}
