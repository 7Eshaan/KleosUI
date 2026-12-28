'use client';

import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

export interface PageSectionNavItem {
  /** Unique identifier for the section. */
  id: string;
  /** Visible link label. */
  label: string;
  /** Optional real anchor URL (e.g. `#usage`). Renders `<a>` when provided, `<button>` otherwise. */
  href?: string;
  /** Disables selection and keyboard focus. */
  disabled?: boolean;
}

export interface PageSectionNavProps {
  /** Ordered list of sections to display. */
  items: readonly PageSectionNavItem[];
  /** Left-aligned heading above the list. Pass an empty string to omit. */
  heading?: string;
  /** Controlled active section ID. */
  activeId?: string;
  /** Initial active section ID when uncontrolled. Defaults to the first enabled item. */
  defaultActiveId?: string;
  /** Fired when a section is activated by click, tap, or keyboard. */
  onSelect?: (
    id: string,
    item: PageSectionNavItem,
    event: React.MouseEvent | React.KeyboardEvent,
  ) => void;
  /** Row pitch in pixels; text, bump geometry, and label inset scale proportionally (reference 60px pitch). */
  rowHeight?: number;
  /** Highlight color for the active curved rail segment. */
  accentColor?: string;
  /** Optional base rail stroke color. Defaults to adaptive neutral gray. */
  railColor?: string;
  /** Accessible label for the navigation landmark. */
  ariaLabel?: string;
  className?: string;
}

function subscribeReducedMotion(cb: () => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}

function getReducedMotionSnapshot(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
}

function useHydratedReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false,
  );
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function bell(y: number, center: number, halfHeight: number): number {
  const dy = Math.abs(y - center);
  if (dy >= halfHeight) return 0;
  return 0.5 * (1 + Math.cos((Math.PI * dy) / halfHeight));
}

interface RailGeometry {
  totalHeight: number;
  topY: number;
  bottomY: number;
  baseX: number;
  bumpWidth: number;
  halfBumpHeight: number;
}

function computeRailPaths(
  geom: RailGeometry,
  activeY: number,
  hoverY: number,
  hoverAmp: number,
): { basePath: string; activePath: string } {
  const { totalHeight, topY, bottomY, baseX, bumpWidth, halfBumpHeight } = geom;
  if (totalHeight <= 0 || bottomY <= topY) {
    return { basePath: '', activePath: '' };
  }

  const clampedHoverAmp = clamp(hoverAmp, 0, 1);

  const xAt = (y: number): number => {
    const bA = bell(y, activeY, halfBumpHeight);
    const bH =
      clampedHoverAmp > 0.001
        ? clampedHoverAmp * bell(y, hoverY, halfBumpHeight)
        : 0;
    // Non-doubling smooth envelope: always in [0, 1], merges cleanly when overlapping
    const combined = 1 - (1 - bA) * (1 - bH);
    return baseX + bumpWidth * combined;
  };

  // Build sorted unique y samples: dense inside active/hover bump intervals, sparse on flat segments
  const stepFlat = 8;
  const stepBump = 1.5;
  const ys: number[] = [];

  const aStart = clamp(activeY - halfBumpHeight, topY, bottomY);
  const aEnd = clamp(activeY + halfBumpHeight, topY, bottomY);
  const hStart = clamp(hoverY - halfBumpHeight, topY, bottomY);
  const hEnd = clamp(hoverY + halfBumpHeight, topY, bottomY);

  let y = topY;
  while (y < bottomY) {
    ys.push(y);
    const inActive = y >= aStart - stepBump && y <= aEnd + stepBump;
    const inHover =
      clampedHoverAmp > 0.001 &&
      y >= hStart - stepBump &&
      y <= hEnd + stepBump;
    y += inActive || inHover ? stepBump : stepFlat;
  }
  ys.push(bottomY);

  const baseParts: string[] = new Array(ys.length);
  for (let i = 0; i < ys.length; i += 1) {
    const py = ys[i];
    const px = xAt(py);
    baseParts[i] = `${i === 0 ? 'M' : 'L'}${px.toFixed(2)} ${py.toFixed(2)}`;
  }

  // Blue highlight follows ONLY the bent portion centered at activeY, using the exact same xAt(y)
  const activeParts: string[] = [];
  const activeSpan = aEnd - aStart;
  if (activeSpan > 0.5) {
    const steps = Math.max(18, Math.ceil(activeSpan / 1.25));
    for (let i = 0; i <= steps; i += 1) {
      const py = aStart + (activeSpan * i) / steps;
      const px = xAt(py);
      activeParts.push(
        `${i === 0 ? 'M' : 'L'}${px.toFixed(2)} ${py.toFixed(2)}`,
      );
    }
  }

  return {
    basePath: baseParts.join(' '),
    activePath: activeParts.join(' '),
  };
}

export function PageSectionNav({
  items,
  heading = 'On this page',
  activeId,
  defaultActiveId,
  onSelect,
  rowHeight = 36,
  accentColor = '#3b82f6',
  railColor,
  ariaLabel = 'On this page',
  className = '',
}: PageSectionNavProps) {
  const prefersReducedMotion = useHydratedReducedMotion();
  const headingId = useId();

  const clampedRowHeight = clamp(Math.round(rowHeight), 24, 64);
  const scale = clampedRowHeight / 60;
  // Reference proportions at 60px row pitch: 22px text, 10px wide x 42px high bump, 36px label inset
  const fontSize = Math.max(12, Number((22 * scale).toFixed(1)));
  const headingFontSize = Math.max(11, Number((17 * scale).toFixed(1)));
  const bumpWidth = Number((10 * scale).toFixed(2));
  const bumpHeight = Number((42 * scale).toFixed(2));
  const labelInset = Math.round(36 * scale);
  const strokeWidth = Math.max(1.5, Number((2.2 * scale).toFixed(2)));
  const activeIndent = Math.max(3, Math.round(bumpWidth * 0.85));
  const hoverIndent = Math.max(2, Math.round(bumpWidth * 0.65));

  const firstEnabledId = useMemo(
    () => items.find((item) => !item.disabled)?.id ?? items[0]?.id ?? '',
    [items],
  );

  const isControlled = activeId !== undefined;
  const [uncontrolledActiveId, setUncontrolledActiveId] = useState<string>(
    () => {
      if (
        defaultActiveId &&
        items.some((i) => i.id === defaultActiveId && !i.disabled)
      ) {
        return defaultActiveId;
      }
      return firstEnabledId;
    },
  );

  const currentActiveId = isControlled ? activeId : uncontrolledActiveId;
  const activeIndex = useMemo(() => {
    const idx = items.findIndex((item) => item.id === currentActiveId);
    if (idx >= 0) return idx;
    return items.length > 0 ? 0 : -1;
  }, [currentActiveId, items]);

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);

  const previewId = hoveredId ?? focusedId;
  const previewIndex = useMemo(() => {
    if (!previewId) return -1;
    const idx = items.findIndex((item) => item.id === previewId && !item.disabled);
    return idx;
  }, [items, previewId]);

  const itemRefs = useRef<Array<HTMLElement | null>>([]);
  const basePathRef = useRef<SVGPathElement | null>(null);
  const activePathRef = useRef<SVGPathElement | null>(null);

  const totalHeight = items.length * clampedRowHeight;
  const baseX = Math.max(2, Math.ceil(strokeWidth));
  const svgWidth = Math.ceil(baseX + bumpWidth + strokeWidth + 2);

  const geom: RailGeometry = useMemo(
    () => ({
      totalHeight,
      topY: Math.min(totalHeight, Math.max(2, clampedRowHeight * 0.14)),
      bottomY: Math.max(
        0,
        totalHeight - Math.max(2, clampedRowHeight * 0.14),
      ),
      baseX,
      bumpWidth,
      halfBumpHeight: bumpHeight / 2,
    }),
    [baseX, bumpHeight, bumpWidth, clampedRowHeight, totalHeight],
  );

  const targetActiveY =
    activeIndex >= 0
      ? activeIndex * clampedRowHeight + clampedRowHeight / 2
      : 0;
  const showSecondBump = previewIndex >= 0 && previewIndex !== activeIndex;
  const targetHoverY =
    previewIndex >= 0
      ? previewIndex * clampedRowHeight + clampedRowHeight / 2
      : targetActiveY;
  const targetHoverAmp = showSecondBump ? 1 : 0;

  // Compute deterministic initial paths for SSR & first paint
  const initialPaths = useMemo(
    () => computeRailPaths(geom, targetActiveY, targetActiveY, 0),
    // Intentionally derived cleanly on geometry change when reduced motion or initial mount
    [geom, targetActiveY],
  );

  // Physics state kept in refs for zero-re-render 60fps SVG rail animation
  const simRef = useRef({
    activeY: targetActiveY,
    activeV: 0,
    hoverY: targetActiveY,
    hoverV: 0,
    hoverAmp: 0,
    hoverAmpV: 0,
    initialized: false,
  });

  const targetRef = useRef({
    activeY: targetActiveY,
    hoverY: targetHoverY,
    hoverAmp: targetHoverAmp,
    geom,
    reducedMotion: prefersReducedMotion,
  });

  const rafRef = useRef<number | null>(null);

  const paintPaths = useCallback(
    (ay: number, hy: number, ha: number, g: RailGeometry) => {
      const { basePath, activePath } = computeRailPaths(g, ay, hy, ha);
      if (basePathRef.current) {
        basePathRef.current.setAttribute('d', basePath);
      }
      if (activePathRef.current) {
        activePathRef.current.setAttribute('d', activePath);
      }
    },
    [],
  );

  useEffect(() => {
    const prevTarget = targetRef.current;
    const sim = simRef.current;

    // On first hydration or geometry change, align activeY cleanly
    if (!sim.initialized || prevTarget.geom.totalHeight !== geom.totalHeight) {
      sim.activeY = targetActiveY;
      sim.activeV = 0;
      sim.hoverY = targetHoverY;
      sim.hoverV = 0;
      sim.hoverAmp = targetHoverAmp;
      sim.hoverAmpV = 0;
      sim.initialized = true;
    } else if (sim.hoverAmp < 0.04 && targetHoverAmp > 0.5) {
      // Entering hover/focus from idle: grow bump cleanly at the hovered row instead of sweeping from an old row
      sim.hoverY = targetHoverY;
      sim.hoverV = 0;
    }

    targetRef.current = {
      activeY: targetActiveY,
      hoverY: targetHoverY,
      hoverAmp: targetHoverAmp,
      geom,
      reducedMotion: prefersReducedMotion,
    };

    if (prefersReducedMotion) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      sim.activeY = targetActiveY;
      sim.activeV = 0;
      sim.hoverY = targetHoverY;
      sim.hoverV = 0;
      sim.hoverAmp = targetHoverAmp;
      sim.hoverAmpV = 0;
      paintPaths(sim.activeY, sim.hoverY, sim.hoverAmp, geom);
      return;
    }

    if (rafRef.current !== null) return;

    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      const t = targetRef.current;
      const s = simRef.current;

      // Damped spring integration (2 substeps for rock-solid stability)
      const subSteps = 2;
      const h = dt / subSteps;

      for (let k = 0; k < subSteps; k += 1) {
        // Active bump transfer: tactile damped spring
        const kA = 320;
        const cA = 27;
        const aA = -kA * (s.activeY - t.activeY) - cA * s.activeV;
        s.activeV += aA * h;
        s.activeY += s.activeV * h;

        // Hover/focus bump vertical tracking
        const kH = 440;
        const cH = 36;
        const aH = -kH * (s.hoverY - t.hoverY) - cH * s.hoverV;
        s.hoverV += aH * h;
        s.hoverY += s.hoverV * h;

        // Hover/focus bump emerge & settle amplitude
        const kAmp = 380;
        const cAmp = 34;
        const aAmp = -kAmp * (s.hoverAmp - t.hoverAmp) - cAmp * s.hoverAmpV;
        s.hoverAmpV += aAmp * h;
        s.hoverAmp += s.hoverAmpV * h;
      }

      paintPaths(s.activeY, s.hoverY, clamp(s.hoverAmp, 0, 1), t.geom);

      const settled =
        Math.abs(s.activeY - t.activeY) < 0.08 &&
        Math.abs(s.activeV) < 0.08 &&
        Math.abs(s.hoverY - t.hoverY) < 0.08 &&
        Math.abs(s.hoverV) < 0.08 &&
        Math.abs(s.hoverAmp - t.hoverAmp) < 0.005 &&
        Math.abs(s.hoverAmpV) < 0.01;

      if (settled) {
        s.activeY = t.activeY;
        s.activeV = 0;
        s.hoverY = t.hoverY;
        s.hoverV = 0;
        s.hoverAmp = t.hoverAmp;
        s.hoverAmpV = 0;
        paintPaths(s.activeY, s.hoverY, s.hoverAmp, t.geom);
        rafRef.current = null;
        return;
      }

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
  }, [
    geom,
    paintPaths,
    prefersReducedMotion,
    targetActiveY,
    targetHoverAmp,
    targetHoverY,
  ]);

  // Ensure RAF cleanup on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  const selectItem = useCallback(
    (
      item: PageSectionNavItem,
      event: React.MouseEvent | React.KeyboardEvent,
    ) => {
      if (item.disabled) return;
      if (!isControlled) {
        setUncontrolledActiveId(item.id);
      }
      onSelect?.(item.id, item, event);
    },
    [isControlled, onSelect],
  );

  const focusEnabledIndex = useCallback(
    (startIdx: number, direction: 1 | -1) => {
      const len = items.length;
      if (len === 0) return;
      for (let step = 0; step < len; step += 1) {
        const nextIdx = (startIdx + direction * step + len) % len;
        if (!items[nextIdx]?.disabled) {
          itemRefs.current[nextIdx]?.focus();
          return;
        }
      }
    },
    [items],
  );

  const handleKeyDown = useCallback(
    (index: number, item: PageSectionNavItem) =>
      (event: React.KeyboardEvent<HTMLElement>) => {
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          focusEnabledIndex(index + 1, 1);
          return;
        }
        if (event.key === 'ArrowUp') {
          event.preventDefault();
          focusEnabledIndex(index - 1, -1);
          return;
        }
        if (event.key === 'Home') {
          event.preventDefault();
          focusEnabledIndex(0, 1);
          return;
        }
        if (event.key === 'End') {
          event.preventDefault();
          focusEnabledIndex(items.length - 1, -1);
          return;
        }
        if (event.key === 'Escape') {
          setHoveredId(null);
          setFocusedId(null);
          return;
        }
        if (event.key === ' ' && item.href) {
          event.preventDefault();
          selectItem(item, event);
        }
      },
    [focusEnabledIndex, items.length, selectItem],
  );

  const indentTransition = prefersReducedMotion
    ? 'none'
    : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), color 180ms ease';

  return (
    <nav
      aria-label={heading ? undefined : ariaLabel}
      aria-labelledby={heading ? headingId : undefined}
      data-active-id={currentActiveId}
      className={`inline-flex flex-col select-none text-left ${className}`}
      onPointerLeave={() => setHoveredId(null)}
    >
      {heading ? (
        <div
          id={headingId}
          style={{
            fontSize: `${headingFontSize}px`,
            marginBottom: `${Math.max(6, Math.round(clampedRowHeight * 0.28))}px`,
          }}
          className="font-medium leading-none tracking-[-0.015em] text-neutral-500 dark:text-neutral-400"
        >
          {heading}
        </div>
      ) : null}

      <div className="relative" style={{ minHeight: `${totalHeight}px` }}>
        {/* Continuous vertical rail with smooth active bump + hover/focus bump */}
        <svg
          aria-hidden="true"
          width={svgWidth}
          height={totalHeight}
          viewBox={`0 0 ${svgWidth} ${totalHeight}`}
          fill="none"
          className="pointer-events-none absolute top-0 left-0 overflow-visible"
        >
          <path
            ref={basePathRef}
            data-rail="base"
            d={initialPaths.basePath}
            stroke={railColor || 'currentColor'}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            className={
              railColor ? '' : 'text-neutral-300 dark:text-neutral-700'
            }
          />
          <path
            ref={activePathRef}
            data-rail="active"
            d={initialPaths.activePath}
            stroke={accentColor}
            strokeWidth={strokeWidth + 0.35}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <ul className="m-0 list-none p-0">
          {items.map((item, index) => {
            const isActive = item.id === currentActiveId;
            const isPreview = item.id === previewId && !isActive;
            const translateX = isActive
              ? activeIndent
              : isPreview
                ? hoverIndent
                : 0;

            const sharedClassName = `group relative flex w-full items-center rounded-md pr-3 text-left leading-none tracking-[-0.015em] outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white/75 dark:focus-visible:ring-offset-neutral-950 ${
              item.disabled
                ? 'cursor-not-allowed opacity-40'
                : 'cursor-pointer'
            } ${
              isActive
                ? 'font-medium text-neutral-950 dark:text-white'
                : isPreview
                  ? 'font-normal text-neutral-800 dark:text-neutral-100'
                  : 'font-normal text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-100'
            }`;

            const sharedStyle: React.CSSProperties = {
              height: `${clampedRowHeight}px`,
              paddingLeft: `${labelInset}px`,
              fontSize: `${fontSize}px`,
            };

            const labelNode = (
              <span
                style={{
                  transform: `translate3d(${translateX}px, 0, 0)`,
                  transition: indentTransition,
                }}
                className="block truncate will-change-transform"
              >
                {item.label}
              </span>
            );

            return (
              <li key={item.id} className="m-0 p-0">
                {item.href && !item.disabled ? (
                  <a
                    ref={(el) => {
                      itemRefs.current[index] = el;
                    }}
                    href={item.href}
                    aria-current={isActive ? 'location' : undefined}
                    data-state={isActive ? 'active' : 'inactive'}
                    style={sharedStyle}
                    className={`${sharedClassName} no-underline`}
                    onClick={(event) => selectItem(item, event)}
                    onPointerEnter={() => setHoveredId(item.id)}
                    onFocus={() => setFocusedId(item.id)}
                    onBlur={() =>
                      setFocusedId((prev) => (prev === item.id ? null : prev))
                    }
                    onKeyDown={handleKeyDown(index, item)}
                  >
                    {labelNode}
                  </a>
                ) : (
                  <button
                    ref={(el) => {
                      itemRefs.current[index] = el;
                    }}
                    type="button"
                    disabled={item.disabled}
                    aria-current={isActive ? 'location' : undefined}
                    data-state={isActive ? 'active' : 'inactive'}
                    style={sharedStyle}
                    className={`${sharedClassName} border-0 bg-transparent`}
                    onClick={(event) => selectItem(item, event)}
                    onPointerEnter={() => {
                      if (!item.disabled) setHoveredId(item.id);
                    }}
                    onFocus={() => {
                      if (!item.disabled) setFocusedId(item.id);
                    }}
                    onBlur={() =>
                      setFocusedId((prev) => (prev === item.id ? null : prev))
                    }
                    onKeyDown={handleKeyDown(index, item)}
                  >
                    {labelNode}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
