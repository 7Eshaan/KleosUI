'use client';

import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
} from 'motion/react';

export interface HoverMemberItem {
  /** Stable unique identifier for the item. */
  id: string;
  /** Short uppercase display label shown in the monumental headline when active. */
  name: string;
  /** Square artwork or portrait image URL supplied by the consumer. */
  image: string;
  /** Accessible alternative text describing the thumbnail image. */
  alt: string;
  /** Optional destination URL when the item is activated. */
  href?: string;
  /** Optional CSS object-position value (for example, 'center 20%'). */
  objectPosition?: string;
}

export interface HoverMembersProps {
  /** Ordered items rendered as a centered horizontal row of rounded square thumbnails. */
  items: readonly HoverMemberItem[];
  /** Resting monumental wordmark displayed when no tile is active. */
  brandText?: string;
  /** Scale multiplier applied to the active thumbnail relative to resting tiles. */
  expansion?: number;
  /** Resting square thumbnail size in pixels at a 1280px stage width (scales to container). */
  tileSize?: number;
  /** Resting horizontal gap in pixels between thumbnails at a 1280px stage width. */
  gap?: number;
  /** Corner radius in pixels at a 1280px stage width (scales with tile size). */
  tileRadius?: number;
  /** Vivid accent hex color used for the active headline and floating pointer badge. */
  accentColor?: string;
  /** Optional custom hex color for the resting brand wordmark. Defaults to neutral theme ink. */
  headlineColor?: string;
  /** Show the floating red disk with white northeast arrow following pointer movement. */
  showCursor?: boolean;
  /** Controlled active item index, or null when showing the resting wordmark. */
  activeIndex?: number | null;
  /** Initial active item index when uncontrolled. */
  defaultActiveIndex?: number | null;
  /** Callback fired whenever the active item index changes or resets to null. */
  onActiveIndexChange?: (index: number | null) => void;
  /** Callback fired when an item is clicked, tapped, or activated with Enter/Space. */
  onSelect?: (item: HoverMemberItem, index: number) => void;
  /** Accessible label for the showcase region. */
  ariaLabel?: string;
  /** Additional classes applied to the outer container. */
  className?: string;
  /** Additional inline styles applied to the outer container. */
  style?: React.CSSProperties;
}

const REFERENCE_STAGE_WIDTH = 1280;
const WORDMARK_VIEWBOX_WIDTH = 800;
const WORDMARK_VIEWBOX_HEIGHT = 200;

const TILE_SPRING = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 30,
  mass: 0.78,
};

const CURSOR_SPRING = {
  stiffness: 520,
  damping: 36,
  mass: 0.35,
};

const CONDENSED_FONT_STACK =
  '"Impact", "Haettenschweiler", "Arial Narrow", "Helvetica Neue Condensed", "Oswald", "Barlow Condensed", system-ui, -apple-system, sans-serif';

const SCOPED_STYLES = `
.kleos-hm-root {
  --khm-ink: #111111;
  --khm-muted: #666666;
  --khm-tile-bg: #e5e5e5;
  --khm-tile-ring: rgb(0 0 0 / 0.12);
  --khm-focus: #111111;
  --khm-accent: #ef232a;
}

:where(.dark, [data-theme="dark"]) .kleos-hm-root {
  --khm-ink: #f5f5f5;
  --khm-muted: #a1a1a1;
  --khm-tile-bg: #1c1c1c;
  --khm-tile-ring: rgb(255 255 255 / 0.16);
  --khm-focus: #ffffff;
}

@media (prefers-color-scheme: dark) {
  :root:not(.light):not([data-theme="light"]) .kleos-hm-root {
    --khm-ink: #f5f5f5;
    --khm-muted: #a1a1a1;
    --khm-tile-bg: #1c1c1c;
    --khm-tile-ring: rgb(255 255 255 / 0.16);
    --khm-focus: #ffffff;
  }
}

.kleos-hm-tile:focus-visible {
  outline: 2px solid var(--khm-focus);
  outline-offset: 2px;
}
`;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function subscribeReducedMotion(callback: () => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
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

function computeWordmarkTextLength(label: string): number {
  const len = Math.max(1, label.trim().length);
  if (len >= 7) return 776;
  return clamp(Math.round(len * 112), 360, 776);
}

function WordmarkSvg({
  text,
  color,
  className,
}: {
  text: string;
  color: string;
  className?: string;
}) {
  const upper = text.trim().toUpperCase() || 'KLEOSUI';
  const textLength = computeWordmarkTextLength(upper);
  const strokeWidth = upper.length <= 5 ? 4.5 : 3.5;

  return (
    <svg
      viewBox={`0 0 ${WORDMARK_VIEWBOX_WIDTH} ${WORDMARK_VIEWBOX_HEIGHT}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      className={className}
      style={{
        display: 'block',
        width: '100%',
        height: '100%',
        overflow: 'visible',
      }}
    >
      <text
        x={WORDMARK_VIEWBOX_WIDTH / 2}
        y={174}
        textAnchor="middle"
        textLength={textLength}
        lengthAdjust="spacingAndGlyphs"
        fill={color}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        paintOrder="stroke fill"
        style={{
          fontFamily: CONDENSED_FONT_STACK,
          fontWeight: 900,
          fontSize: '198px',
          letterSpacing: '-0.03em',
          textTransform: 'uppercase',
          userSelect: 'none',
        }}
      >
        {upper}
      </text>
    </svg>
  );
}

export function HoverMembers({
  items,
  brandText = 'KLEOSUI',
  expansion = 2.2,
  tileSize = 50,
  gap = 10,
  tileRadius = 10,
  accentColor = '#ef232a',
  headlineColor,
  showCursor = true,
  activeIndex: controlledActiveIndex,
  defaultActiveIndex = null,
  onActiveIndexChange,
  onSelect,
  ariaLabel = 'Interactive member showcase',
  className,
  style,
}: HoverMembersProps) {
  const instanceId = useId();
  const reducedMotion = useHydratedReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const isControlled = controlledActiveIndex !== undefined;
  const initialPinned =
    defaultActiveIndex !== null &&
    defaultActiveIndex >= 0 &&
    defaultActiveIndex < items.length
      ? defaultActiveIndex
      : null;

  const [stageWidth, setStageWidth] = useState<number>(720);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [pinnedIndex, setPinnedIndex] = useState<number | null>(initialPinned);
  const [pointerActive, setPointerActive] = useState(false);

  const hoveredRef = useRef<number | null>(null);
  const focusedRef = useRef<number | null>(null);
  const pinnedRef = useRef<number | null>(initialPinned);
  const pointerActiveRef = useRef(false);
  const pointerFocusingTileRef = useRef<number | null>(null);
  const pointerFocusTimerRef = useRef<number | null>(null);

  const cursorX = useMotionValue(0);
  const cursorY = useMotionValue(0);
  const smoothCursorX = useSpring(cursorX, CURSOR_SPRING);
  const smoothCursorY = useSpring(cursorY, CURSOR_SPRING);

  const safeExpansion = clamp(expansion, 1.3, 3.0);
  const safeBaseTile = clamp(tileSize, 24, 96);
  const safeBaseGap = clamp(gap, 2, 28);
  const safeBaseRadius = clamp(tileRadius, 0, 32);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const update = () => {
      const nextWidth = el.clientWidth;
      if (nextWidth > 0) {
        setStageWidth(nextWidth);
      }
    };

    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const validIndex = useCallback(
    (idx: number | null | undefined): number | null => {
      if (idx === null || idx === undefined || items.length === 0) return null;
      if (!Number.isFinite(idx)) return null;
      const truncated = Math.trunc(idx);
      return truncated >= 0 && truncated < items.length ? truncated : null;
    },
    [items.length],
  );

  const resolvedIndex = isControlled
    ? validIndex(controlledActiveIndex)
    : validIndex(hoveredIndex ?? focusedIndex ?? pinnedIndex);

  const resolvedIndexRef = useRef<number | null>(resolvedIndex);
  useLayoutEffect(() => {
    resolvedIndexRef.current = resolvedIndex;
  }, [resolvedIndex]);

  const clearPointerFocusGuard = useCallback(() => {
    if (pointerFocusTimerRef.current !== null) {
      window.clearTimeout(pointerFocusTimerRef.current);
      pointerFocusTimerRef.current = null;
    }
    pointerFocusingTileRef.current = null;
  }, []);

  const schedulePointerFocusGuardClear = useCallback(() => {
    if (pointerFocusTimerRef.current !== null) {
      window.clearTimeout(pointerFocusTimerRef.current);
    }
    pointerFocusTimerRef.current = window.setTimeout(() => {
      pointerFocusTimerRef.current = null;
      pointerFocusingTileRef.current = null;
    }, 350);
  }, []);

  useEffect(() => {
    const onPointerEnd = () => {
      if (pointerFocusingTileRef.current !== null) {
        schedulePointerFocusGuardClear();
      }
    };
    const onKeyDown = () => {
      if (pointerFocusingTileRef.current !== null) {
        clearPointerFocusGuard();
      }
    };
    window.addEventListener('pointerup', onPointerEnd);
    window.addEventListener('pointercancel', onPointerEnd);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('pointerup', onPointerEnd);
      window.removeEventListener('pointercancel', onPointerEnd);
      window.removeEventListener('keydown', onKeyDown, true);
      clearPointerFocusGuard();
    };
  }, [clearPointerFocusGuard, schedulePointerFocusGuardClear]);

  const requestControlled = useCallback(
    (nextIndex: number | null) => {
      const normalized = validIndex(nextIndex);
      if (normalized !== resolvedIndexRef.current) {
        onActiveIndexChange?.(normalized);
      }
    },
    [onActiveIndexChange, validIndex],
  );

  const updateUncontrolled = useCallback(
    (patch: {
      hovered?: number | null;
      focused?: number | null;
      pinned?: number | null;
    }) => {
      const prevResolved = validIndex(
        hoveredRef.current ?? focusedRef.current ?? pinnedRef.current,
      );
      const nextHovered =
        patch.hovered !== undefined ? patch.hovered : hoveredRef.current;
      const nextFocused =
        patch.focused !== undefined ? patch.focused : focusedRef.current;
      const nextPinned =
        patch.pinned !== undefined ? patch.pinned : pinnedRef.current;

      if (nextHovered !== hoveredRef.current) {
        hoveredRef.current = nextHovered;
        setHoveredIndex(nextHovered);
      }
      if (nextFocused !== focusedRef.current) {
        focusedRef.current = nextFocused;
        setFocusedIndex(nextFocused);
      }
      if (nextPinned !== pinnedRef.current) {
        pinnedRef.current = nextPinned;
        setPinnedIndex(nextPinned);
      }

      const nextResolved = validIndex(
        nextHovered ?? nextFocused ?? nextPinned,
      );
      if (nextResolved !== prevResolved) {
        onActiveIndexChange?.(nextResolved);
      }
    },
    [onActiveIndexChange, validIndex],
  );

  const metrics = useMemo(() => {
    const count = Math.max(1, items.length);
    const widthRatio = stageWidth / REFERENCE_STAGE_WIDTH;
    const targetScale =
      stageWidth >= REFERENCE_STAGE_WIDTH
        ? clamp(widthRatio, 1, 1.15)
        : clamp(Math.max(widthRatio, 0.74), 0.45, 1);

    let scaledTile = safeBaseTile * targetScale;
    let scaledGap = safeBaseGap * targetScale;

    const expandedRowWidth =
      (count - 1 + safeExpansion) * scaledTile + (count - 1) * scaledGap;
    const maxAllowedWidth = Math.max(180, stageWidth * 0.92);

    if (expandedRowWidth > maxAllowedWidth) {
      const shrink = maxAllowedWidth / expandedRowWidth;
      scaledTile *= shrink;
      scaledGap *= shrink;
    }

    const activeTile = scaledTile * safeExpansion;
    const radiusScale = scaledTile / safeBaseTile;
    const scaledRadius = clamp(
      safeBaseRadius * radiusScale,
      3,
      scaledTile * 0.42,
    );
    const activeRadius = clamp(
      scaledRadius * 1.15,
      4,
      activeTile * 0.28,
    );
    const cursorSize = clamp(Math.round(activeTile * 0.86), 36, 92);
    const cursorOffset = clamp(Math.round(cursorSize * 0.28), 10, 24);
    const stackGap = clamp(Math.round(stageWidth * 0.028), 10, 28);

    return {
      tile: scaledTile,
      activeTile,
      gap: scaledGap,
      radius: scaledRadius,
      activeRadius,
      rowHeight: Math.ceil(activeTile) + 4,
      cursorSize,
      cursorOffset,
      stackGap,
    };
  }, [items.length, safeBaseGap, safeBaseRadius, safeBaseTile, safeExpansion, stageWidth]);

  const updateCursorFromClientPoint = useCallback(
    (clientX: number, clientY: number, immediate: boolean) => {
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return;
      const pad = 8;
      const maxX = Math.max(pad, rect.width - metrics.cursorSize - pad);
      const maxY = Math.max(pad, rect.height - metrics.cursorSize - pad);
      const x = clamp(clientX - rect.left + metrics.cursorOffset, pad, maxX);
      const y = clamp(clientY - rect.top + metrics.cursorOffset, pad, maxY);
      if (reducedMotion || immediate) {
        cursorX.jump(x);
        cursorY.jump(y);
        smoothCursorX.jump(x);
        smoothCursorY.jump(y);
      } else {
        cursorX.set(x);
        cursorY.set(y);
      }
    },
    [
      cursorX,
      cursorY,
      metrics.cursorOffset,
      metrics.cursorSize,
      reducedMotion,
      smoothCursorX,
      smoothCursorY,
    ],
  );

  const clearAll = useCallback(() => {
    pointerActiveRef.current = false;
    setPointerActive(false);
    if (isControlled) {
      hoveredRef.current = null;
      focusedRef.current = null;
      setHoveredIndex(null);
      requestControlled(null);
    } else {
      updateUncontrolled({ hovered: null, focused: null, pinned: null });
    }
  }, [isControlled, requestControlled, updateUncontrolled]);

  useEffect(() => {
    const stageEl = stageRef.current;
    const stripEl = stripRef.current;
    if (!stageEl || !stripEl) return;

    const handleStagePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      updateCursorFromClientPoint(event.clientX, event.clientY, false);
    };

    const handleLeave = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      pointerActiveRef.current = false;
      setPointerActive(false);
      const prevHovered = hoveredRef.current;
      if (prevHovered === null) return;
      if (isControlled) {
        hoveredRef.current = null;
        setHoveredIndex(null);
        if (
          focusedRef.current === null &&
          prevHovered === resolvedIndexRef.current
        ) {
          requestControlled(null);
        }
      } else {
        updateUncontrolled({ hovered: null });
      }
    };

    stageEl.addEventListener('pointermove', handleStagePointerMove);
    stageEl.addEventListener('pointerleave', handleLeave);
    stripEl.addEventListener('pointerleave', handleLeave);

    return () => {
      stageEl.removeEventListener('pointermove', handleStagePointerMove);
      stageEl.removeEventListener('pointerleave', handleLeave);
      stripEl.removeEventListener('pointerleave', handleLeave);
    };
  }, [
    isControlled,
    requestControlled,
    updateCursorFromClientPoint,
    updateUncontrolled,
  ]);

  useEffect(() => {
    if (
      resolvedIndex === null &&
      pinnedIndex === null &&
      hoveredIndex === null &&
      focusedIndex === null
    ) {
      return;
    }

    const handleOutsidePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (stripRef.current && target && !stripRef.current.contains(target)) {
        clearAll();
      }
    };

    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const target = event.target as Node | null;
      if (target && stripRef.current?.contains(target)) {
        return;
      }
      clearAll();
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    document.addEventListener('keydown', handleGlobalKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown);
      document.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, [clearAll, focusedIndex, hoveredIndex, pinnedIndex, resolvedIndex]);

  const handleTileKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
      if (items.length === 0) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        clearAll();
        return;
      }

      let nextIndex: number | null = null;
      if (event.key === 'ArrowRight') {
        nextIndex = (index + 1) % items.length;
      } else if (event.key === 'ArrowLeft') {
        nextIndex = (index - 1 + items.length) % items.length;
      } else if (event.key === 'Home') {
        nextIndex = 0;
      } else if (event.key === 'End') {
        nextIndex = items.length - 1;
      }

      if (nextIndex !== null) {
        event.preventDefault();
        clearPointerFocusGuard();
        if (nextIndex !== index) {
          buttonRefs.current[nextIndex]?.focus();
        } else if (resolvedIndexRef.current !== nextIndex) {
          if (isControlled) {
            focusedRef.current = nextIndex;
            requestControlled(nextIndex);
          } else {
            updateUncontrolled({ focused: nextIndex });
          }
        }
      }
    },
    [
      clearAll,
      clearPointerFocusGuard,
      isControlled,
      items.length,
      requestControlled,
      updateUncontrolled,
    ],
  );

  const handleTileClick = useCallback(
    (item: HoverMemberItem, index: number) => {
      clearPointerFocusGuard();
      if (isControlled) {
        focusedRef.current = null;
        const nextIndex = resolvedIndexRef.current === index ? null : index;
        requestControlled(nextIndex);
      } else {
        const nextPinned = pinnedRef.current === index ? null : index;
        updateUncontrolled({ focused: null, pinned: nextPinned });
      }
      onSelect?.(item, index);
    },
    [
      clearPointerFocusGuard,
      isControlled,
      onSelect,
      requestControlled,
      updateUncontrolled,
    ],
  );

  const activeItem = resolvedIndex !== null ? items[resolvedIndex] ?? null : null;
  const headlineText = activeItem ? activeItem.name : brandText;
  const isAccentHeadline = activeItem !== null;
  const resolvedRestingColor = headlineColor ?? 'var(--khm-ink)';
  const resolvedWordmarkColor = isAccentHeadline
    ? accentColor
    : resolvedRestingColor;

  const showFloatingDisk =
    showCursor &&
    pointerActive &&
    hoveredIndex !== null &&
    activeItem !== null &&
    hoveredIndex === resolvedIndex;

  return (
    <div
      ref={stageRef}
      role="region"
      aria-label={ariaLabel}
      className={
        className
          ? `kleos-hm-root relative flex w-full min-w-0 select-none flex-col items-center justify-center overflow-hidden ${className}`
          : 'kleos-hm-root relative flex w-full min-w-0 select-none flex-col items-center justify-center overflow-hidden'
      }
      style={{
        gap: `${metrics.stackGap}px`,
        ...style,
      }}
    >
      <style href="kleos-hover-members" precedence="default">
        {SCOPED_STYLES}
      </style>

      {/* Centered horizontal row of square thumbnails */}
      <div
        ref={stripRef}
        role="group"
        aria-label="Member thumbnails"
        className="flex w-full items-center justify-center"
        style={{
          height: `${metrics.rowHeight}px`,
          gap: `${metrics.gap}px`,
        }}
      >
        {items.map((item, index) => {
          const isActive = resolvedIndex === index;
          const isPressed = isControlled ? isActive : pinnedIndex === index;
          const dim = isActive ? metrics.activeTile : metrics.tile;
          const borderRadius = isActive ? metrics.activeRadius : metrics.radius;

          return (
            <motion.button
              key={item.id}
              ref={(node) => {
                buttonRefs.current[index] = node;
              }}
              id={`${instanceId}-item-${index}`}
              type="button"
              aria-label={item.name}
              aria-pressed={isPressed}
              data-active={isActive ? 'true' : 'false'}
              initial={false}
              animate={{
                width: dim,
                height: dim,
                borderRadius,
              }}
              transition={reducedMotion ? { duration: 0 } : TILE_SPRING}
              onPointerDown={() => {
                if (pointerFocusTimerRef.current !== null) {
                  window.clearTimeout(pointerFocusTimerRef.current);
                  pointerFocusTimerRef.current = null;
                }
                pointerFocusingTileRef.current = index;
              }}
              onPointerEnter={(event) => {
                if (event.pointerType === 'touch') return;
                const wasActive = pointerActiveRef.current;
                pointerActiveRef.current = true;
                setPointerActive(true);
                updateCursorFromClientPoint(
                  event.clientX,
                  event.clientY,
                  !wasActive,
                );
                if (isControlled) {
                  hoveredRef.current = index;
                  setHoveredIndex(index);
                  requestControlled(index);
                } else {
                  updateUncontrolled({ hovered: index });
                }
              }}
              onPointerMove={(event) => {
                if (event.pointerType === 'touch') return;
                const wasActive = pointerActiveRef.current;
                if (!wasActive) {
                  pointerActiveRef.current = true;
                  setPointerActive(true);
                }
                updateCursorFromClientPoint(
                  event.clientX,
                  event.clientY,
                  !wasActive,
                );
                if (hoveredRef.current !== index) {
                  if (isControlled) {
                    hoveredRef.current = index;
                    setHoveredIndex(index);
                    requestControlled(index);
                  } else {
                    updateUncontrolled({ hovered: index });
                  }
                }
              }}
              onFocus={() => {
                if (pointerFocusingTileRef.current === index) {
                  return;
                }
                if (isControlled) {
                  focusedRef.current = index;
                  requestControlled(index);
                } else {
                  updateUncontrolled({ focused: index });
                }
              }}
              onBlur={(event) => {
                const nextFocused = event.relatedTarget as Node | null;
                if (!stripRef.current?.contains(nextFocused)) {
                  if (isControlled) {
                    if (focusedRef.current !== null) {
                      focusedRef.current = null;
                      if (hoveredRef.current === null) {
                        requestControlled(null);
                      }
                    }
                  } else {
                    updateUncontrolled({ focused: null });
                  }
                }
              }}
              onClick={() => handleTileClick(item, index)}
              onKeyDown={(event) => handleTileKeyDown(event, index)}
              className="kleos-hm-tile relative shrink-0 cursor-pointer overflow-hidden border-0 p-0"
              style={{
                backgroundColor: 'var(--khm-tile-bg)',
                boxShadow: isActive
                  ? `0 12px 26px -10px rgb(0 0 0 / 0.34), 0 0 0 1px ${accentColor}`
                  : '0 0 0 1px var(--khm-tile-ring)',
                zIndex: isActive ? 2 : 1,
                WebkitTapHighlightColor: 'transparent',
              }}
            >
              <img
                src={item.image}
                alt={item.alt}
                draggable={false}
                decoding="async"
                className="pointer-events-none block h-full w-full object-cover"
                style={{
                  objectPosition: item.objectPosition ?? 'center center',
                  transform:
                    isActive && !reducedMotion ? 'scale(1.04)' : 'scale(1)',
                  transition: reducedMotion
                    ? 'none'
                    : 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
            </motion.button>
          );
        })}
      </div>

      {/* Enormous heavy condensed uppercase wordmark (~80% stage width, 4:1 aspect) */}
      <div
        className="relative w-[82%] max-w-[1040px] overflow-hidden"
        style={{ aspectRatio: '4 / 1' }}
      >
        <span className="sr-only" aria-live="polite">
          {headlineText}
        </span>

        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={activeItem ? `item-${activeItem.id}` : `brand-${brandText}`}
            initial={
              reducedMotion
                ? { opacity: 1 }
                : { y: '68%', opacity: 0, scale: 0.96 }
            }
            animate={{ y: '0%', opacity: 1, scale: 1 }}
            exit={
              reducedMotion
                ? { opacity: 0 }
                : { y: '-68%', opacity: 0, scale: 0.96 }
            }
            transition={
              reducedMotion
                ? { duration: 0 }
                : {
                    duration: 0.24,
                    ease: [0.22, 1, 0.36, 1],
                  }
            }
            className="absolute inset-0 flex items-center justify-center"
          >
            <WordmarkSvg
              text={headlineText}
              color={resolvedWordmarkColor}
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Matching vivid red floating disk with white NE arrow following pointer */}
      {showCursor && (
        <motion.div
          aria-hidden="true"
          data-floating-cursor={showFloatingDisk ? 'visible' : 'hidden'}
          initial={false}
          animate={{
            opacity: showFloatingDisk ? 1 : 0,
            scale: showFloatingDisk ? 1 : 0.45,
          }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { type: 'spring', stiffness: 460, damping: 28 }
          }
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            x: reducedMotion ? cursorX : smoothCursorX,
            y: reducedMotion ? cursorY : smoothCursorY,
            width: `${metrics.cursorSize}px`,
            height: `${metrics.cursorSize}px`,
            borderRadius: '9999px',
            backgroundColor: accentColor,
            pointerEvents: 'none',
            zIndex: 30,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 10px 24px -6px rgb(0 0 0 / 0.28)',
            willChange: 'transform, opacity',
          }}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="#ffffff"
            strokeWidth={2.25}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
              width: `${Math.round(metrics.cursorSize * 0.48)}px`,
              height: `${Math.round(metrics.cursorSize * 0.48)}px`,
            }}
          >
            <path d="M7 17L17 7" />
            <path d="M8 7h9v9" />
          </svg>
        </motion.div>
      )}
    </div>
  );
}
