'use client';

import React, { useCallback, useId, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export interface ImageAccordionItem {
  src: string;
  alt: string;
  caption?: string;
  objectPosition?: string;
}

export interface ImageAccordionProps {
  items: ImageAccordionItem[];
  value?: number;
  defaultValue?: number;
  onValueChange?: (index: number) => void;
  /** Flex weight of the expanded active panel relative to base weight 1. */
  expansion?: number;
  /** Neighbor influence factor from 0 (none) to 1 (broad organic falloff). */
  reach?: number;
  /** Gap between panels in pixels. */
  gap?: number;
  /** Spring bounce from 0 (critically damped) to 0.6 (lively). */
  bounce?: number;
  /** Visual duration of the spring settle in seconds. */
  duration?: number;
  /** Corner radius of each panel in pixels. */
  radius?: number;
  /** Height of the accordion stage. */
  height?: number | string;
  /** Controls when item captions are visible. */
  captionVisibility?: 'active' | 'always' | 'never';
  /** Optional custom border color applied to the expanded active panel. */
  activeBorderColor?: string;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function computeWeight(
  distance: number,
  expansion: number,
  reach: number,
): number {
  const safeExpansion = clamp(Number.isFinite(expansion) ? expansion : 3.6, 1, 8);
  const safeReach = clamp(Number.isFinite(reach) ? reach : 0.45, 0, 1);
  if (distance === 0) return safeExpansion;
  if (safeReach <= 0.01) return 1;
  const boost = safeExpansion - 1;
  const falloff = Math.pow(safeReach * 0.72, distance) * 0.55;
  return 1 + boost * falloff;
}

export function ImageAccordion({
  items,
  value,
  defaultValue = 0,
  onValueChange,
  expansion = 3.8,
  reach = 0.45,
  gap = 8,
  bounce = 0.18,
  duration = 0.52,
  radius = 16,
  height = 280,
  captionVisibility = 'active',
  activeBorderColor,
  className = '',
  style,
  ariaLabel = 'Interactive image accordion',
}: ImageAccordionProps) {
  const prefersReducedMotion = useReducedMotion();
  const baseId = useId();
  const isControlled = value !== undefined;

  const [uncontrolledIndex, setUncontrolledIndex] = useState<number>(() =>
    items.length > 0 ? clamp(defaultValue, 0, items.length - 1) : 0,
  );
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const maxIndex = Math.max(0, items.length - 1);
  const selectedIndex = clamp(
    isControlled ? value : uncontrolledIndex,
    0,
    maxIndex,
  );
  const activeIndex = clamp(
    hoveredIndex ?? focusedIndex ?? selectedIndex,
    0,
    maxIndex,
  );

  const selectIndex = useCallback(
    (next: number) => {
      const clamped = clamp(next, 0, maxIndex);
      if (!isControlled) {
        setUncontrolledIndex(clamped);
      }
      onValueChange?.(clamped);
    },
    [isControlled, maxIndex, onValueChange],
  );

  const focusAndSelect = useCallback(
    (next: number) => {
      const clamped = clamp(next, 0, maxIndex);
      setHoveredIndex(null);
      selectIndex(clamped);
      setFocusedIndex(clamped);
      buttonRefs.current[clamped]?.focus();
    },
    [maxIndex, selectIndex],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
      if (items.length === 0) return;
      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowDown': {
          event.preventDefault();
          const next = (index + 1) % items.length;
          focusAndSelect(next);
          break;
        }
        case 'ArrowLeft':
        case 'ArrowUp': {
          event.preventDefault();
          const prev = (index - 1 + items.length) % items.length;
          focusAndSelect(prev);
          break;
        }
        case 'Home': {
          event.preventDefault();
          focusAndSelect(0);
          break;
        }
        case 'End': {
          event.preventDefault();
          focusAndSelect(items.length - 1);
          break;
        }
        case 'Enter':
        case ' ': {
          event.preventDefault();
          selectIndex(index);
          break;
        }
        default:
          break;
      }
    },
    [focusAndSelect, items.length, selectIndex],
  );

  const handleContainerPointerLeave = useCallback(() => {
    setHoveredIndex(null);
  }, []);

  const handleContainerBlur = useCallback(
    (event: React.FocusEvent<HTMLDivElement>) => {
      if (!containerRef.current?.contains(event.relatedTarget as Node | null)) {
        setFocusedIndex(null);
      }
    },
    [],
  );

  if (items.length === 0) {
    return null;
  }

  const safeGap = clamp(Number.isFinite(gap) ? gap : 8, 0, 32);
  const safeRadius = clamp(Number.isFinite(radius) ? radius : 16, 0, 48);
  const safeBounce = clamp(Number.isFinite(bounce) ? bounce : 0.18, 0, 0.6);
  const safeDuration = clamp(Number.isFinite(duration) ? duration : 0.52, 0.15, 1.5);

  const springTransition = prefersReducedMotion
    ? { duration: 0 }
    : {
        type: 'spring' as const,
        bounce: safeBounce,
        visualDuration: safeDuration,
      };

  const rovingIndex = focusedIndex ?? selectedIndex;

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      aria-orientation="horizontal"
      onPointerLeave={handleContainerPointerLeave}
      onBlur={handleContainerBlur}
      className={`flex w-full items-stretch select-none ${className}`}
      style={{
        height: typeof height === 'number' ? `${height}px` : height,
        gap: `${safeGap}px`,
        ...style,
      }}
    >
      {items.map((item, index) => {
        const isExpanded = index === activeIndex;
        const isSelected = index === selectedIndex;
        const distance = Math.abs(index - activeIndex);
        const weight = computeWeight(distance, expansion, reach);
        const showCaption =
          Boolean(item.caption) &&
          (captionVisibility === 'always' ||
            (captionVisibility === 'active' && isExpanded));

        return (
          <motion.button
            key={`${baseId}-${index}`}
            ref={(el) => {
              buttonRefs.current[index] = el;
            }}
            type="button"
            role="tab"
            id={`${baseId}-panel-${index}`}
            aria-selected={isSelected}
            aria-label={item.caption ? `${item.caption}: ${item.alt}` : item.alt}
            tabIndex={index === rovingIndex ? 0 : -1}
            initial={false}
            animate={{
              flexGrow: weight,
            }}
            transition={springTransition}
            onPointerEnter={(event) => {
              if (event.pointerType !== 'touch') {
                setHoveredIndex(index);
              }
            }}
            onClick={() => {
              selectIndex(index);
            }}
            onFocus={() => {
              setHoveredIndex(null);
              setFocusedIndex(index);
            }}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className="group relative min-w-0 cursor-pointer overflow-hidden border-0 bg-neutral-900 p-0 text-left outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white dark:focus-visible:ring-offset-black"
            style={{
              flexBasis: 0,
              flexShrink: 1,
              borderRadius: `${safeRadius}px`,
              WebkitTapHighlightColor: 'transparent',
            }}
          >
            <motion.img
              src={item.src}
              alt={item.alt}
              draggable={false}
              initial={false}
              animate={{
                scale: isExpanded ? 1 : 1.07,
                filter: isExpanded
                  ? 'brightness(1) saturate(1.03)'
                  : 'brightness(0.84) saturate(0.9)',
              }}
              transition={springTransition}
              className="pointer-events-none h-full w-full object-cover"
              style={{
                objectPosition: item.objectPosition ?? 'center',
              }}
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 transition-shadow duration-200"
              style={{
                borderRadius: `${safeRadius}px`,
                boxShadow:
                  isExpanded && activeBorderColor
                    ? `inset 0 0 0 2.5px ${activeBorderColor}`
                    : 'inset 0 0 0 1px rgba(255, 255, 255, 0.14)',
              }}
            />

            {item.caption ? (
              <motion.div
                aria-hidden={!showCaption}
                initial={false}
                animate={{
                  opacity: showCaption ? 1 : 0,
                  y: showCaption ? 0 : 6,
                }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : {
                        duration: showCaption ? 0.28 : 0.16,
                        delay: showCaption ? 0.08 : 0,
                        ease: [0.22, 1, 0.36, 1],
                      }
                }
                className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end bg-gradient-to-t from-black/60 via-black/20 to-transparent px-3 pt-7 pb-2.5"
              >
                <span className="truncate text-[11px] font-medium tracking-[0.03em] text-white/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
                  {item.caption}
                </span>
              </motion.div>
            ) : null}
          </motion.button>
        );
      })}
    </div>
  );
}
