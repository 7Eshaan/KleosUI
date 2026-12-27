"use client";

import { useId, useRef } from "react";
import { cn } from "@/lib/cn";
import { useTheme } from "./theme-provider";

interface ThemeToggleProps {
  size?: "desktop" | "mobile";
  className?: string;
}

export function ThemeToggle({ size = "desktop", className }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const rawId = useId();
  const maskId = `kleos-eclipse-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const label =
    theme === "dark" ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={() => toggleTheme(buttonRef.current)}
      aria-label={label}
      title={label}
      className={cn(
        "group relative inline-flex shrink-0 items-center justify-center rounded-[9px] border border-ink/[0.11] text-ink transition-colors duration-200 hover:border-ink/[0.24] hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2 focus-visible:ring-offset-paper active:scale-[0.96]",
        size === "desktop"
          ? "h-[34px] w-[34px] bg-surface/80 hover:bg-panel"
          : "h-9 w-9 bg-surface hover:bg-panel",
        className,
      )}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="kleos-theme-icon h-[17px] w-[17px] overflow-visible"
      >
        <defs>
          <mask
            id={maskId}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="24"
            height="24"
          >
            <rect width="24" height="24" fill="white" />
            <circle
              className="kleos-eclipse-cut"
              cx="12"
              cy="12"
              r="6.3"
              fill="black"
            />
          </mask>
        </defs>

        {/* Sun rays — contract and rotate away during eclipse */}
        <g
          className="kleos-sun-rays"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
        >
          <line x1="12" y1="2.2" x2="12" y2="4.3" />
          <line x1="12" y1="19.7" x2="12" y2="21.8" />
          <line x1="2.2" y1="12" x2="4.3" y2="12" />
          <line x1="19.7" y1="12" x2="21.8" y2="12" />
          <line x1="5.07" y1="5.07" x2="6.56" y2="6.56" />
          <line x1="17.44" y1="17.44" x2="18.93" y2="18.93" />
          <line x1="18.93" y1="5.07" x2="17.44" y2="6.56" />
          <line x1="6.56" y1="17.44" x2="5.07" y2="18.93" />
        </g>

        {/* Solar orb masked into an eclipse crescent in dark mode */}
        <g mask={`url(#${maskId})`}>
          <circle
            className="kleos-sun-core"
            cx="12"
            cy="12"
            r="4.6"
            fill="currentColor"
          />
        </g>

        {/* Subtle 4-point Kleos star nested in the crescent hollow */}
        <path
          className="kleos-crescent-star"
          d="M17 4.9C17.22 6.35 17.85 6.98 19.3 7.2C17.85 7.42 17.22 8.05 17 9.5C16.78 8.05 16.15 7.42 14.7 7.2C16.15 6.98 16.78 6.35 17 4.9Z"
          fill="currentColor"
        />
      </svg>
    </button>
  );
}
