"use client";

import { useLayoutEffect, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";

type Theme = "light" | "dark";

export interface ThemeToggleProps {
  theme?: Theme;
  onThemeChange?: (theme: Theme) => void;
  size?: number;
  iconSize?: number;
  duration?: number;
  className?: string;
}

const styles = `
@property --kleos-sweep {
  syntax: "<percentage>";
  inherits: false;
  initial-value: 1%;
}
html.theme-transitioning::view-transition-new(root),
html.theme-transitioning::view-transition-old(root) {
  animation: none;
  mix-blend-mode: normal;
  z-index: 0;
}
html.theme-transitioning::view-transition-old(root) {
  z-index: 1;
  --mask: radial-gradient(
    circle var(--kleos-radius) at var(--kleos-x) var(--kleos-y),
    transparent calc(var(--kleos-sweep) - 18%),
    #000 var(--kleos-sweep)
  );
  -webkit-mask-image: var(--mask);
  mask-image: var(--mask);
  animation: kleos-theme-sweep var(--kleos-duration) cubic-bezier(0.65, 0, 0.35, 1) both;
}
@keyframes kleos-theme-sweep {
  from { --kleos-sweep: 1%; }
  to { --kleos-sweep: 120%; }
}
.kleos-theme-toggle {
  position: relative;
  display: inline-grid;
  place-items: center;
  flex-shrink: 0;
  border-radius: 50%;
  border: 0;
  background: transparent;
  padding: 0;
  cursor: pointer;
  color: inherit;
  opacity: .65;
  transition: opacity 160ms ease, transform 160ms ease;
}
.kleos-theme-toggle:is(:hover, :focus-visible) { opacity: 1; }
.kleos-theme-toggle:active { transform: scale(.92); }
.kleos-theme-toggle svg {
  position: absolute;
  transition: transform 500ms cubic-bezier(.4, 0, .2, 1);
}
.kleos-theme-toggle[data-mode="dark"] svg:first-child { transform: rotate(-90deg) scale(0); }
.kleos-theme-toggle[data-mode="light"] svg:last-child { transform: rotate(90deg) scale(0); }
@media (prefers-reduced-motion: reduce) {
  .kleos-theme-toggle, .kleos-theme-toggle svg { transition: none; }
}
`;

export function ThemeToggle({
  theme,
  onThemeChange,
  size = 28,
  iconSize = 17,
  duration = 900,
  className = "",
}: ThemeToggleProps) {
  const [localTheme, setLocalTheme] = useState<Theme>("light");
  const mode = theme ?? localTheme;

  useLayoutEffect(() => {
    if (theme !== undefined) return;
    const root = document.documentElement;
    let dark = root.classList.contains("dark");
    try {
      const saved = localStorage.getItem("theme");
      if (saved === "light" || saved === "dark") dark = saved === "dark";
    } catch {
      // Storage may be blocked.
    }
    root.classList.toggle("dark", dark);
    const sync = () =>
      setLocalTheme(root.classList.contains("dark") ? "dark" : "light");
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, [theme]);

  function toggle(event: MouseEvent<HTMLButtonElement>) {
    const root = document.documentElement;
    const next = mode === "dark" ? "light" : "dark";
    function apply() {
      if (theme === undefined) {
        root.classList.toggle("dark", next === "dark");
        setLocalTheme(next);
        try {
          localStorage.setItem("theme", next);
        } catch {
          // Keep the preference for this page even without storage.
        }
      }
      onThemeChange?.(next);
    }

    if (
      !document.startViewTransition ||
      duration <= 0 ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      apply();
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(
      Math.max(x, innerWidth - x),
      Math.max(y, innerHeight - y),
    );
    // Overshoot the farthest corner so the soft edge clears the viewport.
    root.style.setProperty("--kleos-x", x + "px");
    root.style.setProperty("--kleos-y", y + "px");
    root.style.setProperty("--kleos-radius", Math.ceil(radius * 1.25) + "px");
    root.style.setProperty("--kleos-duration", duration + "ms");
    root.classList.add("theme-transitioning");
    const cleanup = () => {
      root.classList.remove("theme-transitioning");
      for (const key of ["x", "y", "radius", "duration"]) {
        root.style.removeProperty("--kleos-" + key);
      }
    };
    try {
      const transition = document.startViewTransition(() => flushSync(apply));
      transition.ready.catch(() => {});
      transition.finished.then(cleanup, cleanup);
    } catch {
      cleanup();
      apply();
    }
  }

  return (
    <>
      <style href="kleos-theme-toggle" precedence="default">
        {styles}
      </style>
      <button
        type="button"
        onClick={toggle}
        aria-label={
          mode === "dark" ? "Switch to light mode" : "Switch to dark mode"
        }
        data-mode={mode}
        style={{ width: size, height: size }}
        className={`kleos-theme-toggle ${className}`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          width={iconSize}
          height={iconSize}
        >
          <circle cx="12" cy="12" r="4.5" fill="currentColor" />
          <g stroke="currentColor" strokeWidth={2.2} strokeLinecap="round">
            <line x1="12" y1="2.2" x2="12" y2="4.6" />
            <line x1="12" y1="19.4" x2="12" y2="21.8" />
            <line x1="5.07" y1="5.07" x2="6.77" y2="6.77" />
            <line x1="17.23" y1="17.23" x2="18.93" y2="18.93" />
            <line x1="2.2" y1="12" x2="4.6" y2="12" />
            <line x1="19.4" y1="12" x2="21.8" y2="12" />
            <line x1="5.07" y1="18.93" x2="6.77" y2="17.23" />
            <line x1="17.23" y1="6.77" x2="18.93" y2="5.07" />
          </g>
        </svg>
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
          width={iconSize}
          height={iconSize}
        >
          <path d="M20.35 14.95A8.5 8.5 0 0 1 9.05 3.65a.55.55 0 0 0-.69-.7 9.5 9.5 0 1 0 12.69 12.69.55.55 0 0 0-.7-.69Z" />
        </svg>
      </button>
    </>
  );
}
