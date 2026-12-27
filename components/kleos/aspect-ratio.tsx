'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from 'motion/react';

export type RatioInput = number | `${number}/${number}` | `${number}:${number}` | string;

export interface AspectRatioSpringConfig {
  stiffness?: number;
  damping?: number;
  mass?: number;
  bounce?: number;
  visualDuration?: number;
}

export interface AspectRatioProps {
  /** Target aspect ratio as a number (e.g. 16 / 9) or string (e.g. '16/9', '4:3'). */
  ratio: RatioInput;
  /** Optional explicit maximum width in pixels or CSS units. */
  maxWidth?: number | string;
  /** Optional explicit maximum height in pixels so tall ratios scale proportionally inside bounds. */
  maxHeight?: number;
  /** Enable spring animation when ratio changes. */
  animate?: boolean;
  /** Custom spring transition options. */
  spring?: AspectRatioSpringConfig;
  /** Corner radius in pixels. */
  radius?: number;
  /** Optional custom border color for the frame (defaults to a subtle monochrome hairline). */
  borderColor?: string;
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export interface AspectRatioImageProps {
  src: string;
  alt: string;
  /** Focal point CSS object-position (e.g. '50% 50%', 'top', '80% 25%'). */
  objectPosition?: string;
  /** Image fit mode inside the animated frame. */
  objectFit?: 'cover' | 'contain';
  className?: string;
  style?: React.CSSProperties;
}

const MIN_RATIO = 0.2;
const MAX_RATIO = 5;

/**
 * Safely parses numeric or formatted string ratios ('16/9', '4:3', '1.5'),
 * protecting against zero, negative, NaN, Infinity, or malformed strings.
 */
export function parseAspectRatio(ratio: RatioInput, fallback = 1): number {
  const safeFallback =
    typeof fallback === 'number' && Number.isFinite(fallback) && fallback > 0
      ? Math.min(MAX_RATIO, Math.max(MIN_RATIO, fallback))
      : 1;

  if (typeof ratio === 'number') {
    if (!Number.isFinite(ratio) || ratio <= 0) return safeFallback;
    return Math.min(MAX_RATIO, Math.max(MIN_RATIO, ratio));
  }

  if (typeof ratio === 'string') {
    const trimmed = ratio.trim();
    if (!trimmed) return safeFallback;

    const parts = trimmed.split(/[/:]/);
    if (parts.length === 2) {
      const w = Number(parts[0]?.trim());
      const h = Number(parts[1]?.trim());
      if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
        return Math.min(MAX_RATIO, Math.max(MIN_RATIO, w / h));
      }
      return safeFallback;
    }

    const numeric = Number(trimmed);
    if (Number.isFinite(numeric) && numeric > 0) {
      return Math.min(MAX_RATIO, Math.max(MIN_RATIO, numeric));
    }
  }

  return safeFallback;
}

function sanitizePositiveNumber(value: number | undefined): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return undefined;
  }
  return value;
}

function computeTargetDimensions(
  availableWidth: number,
  safeRatio: number,
  safeMaxHeight: number | undefined,
): { width: number; height: number } {
  let width: number;
  let height: number;

  if (safeMaxHeight !== undefined) {
    const widthConstrainedH = availableWidth / safeRatio;
    if (widthConstrainedH <= safeMaxHeight) {
      width = availableWidth;
      height = widthConstrainedH;
    } else {
      height = safeMaxHeight;
      width = safeMaxHeight * safeRatio;
    }
  } else {
    width = availableWidth;
    height = availableWidth / safeRatio;
  }

  return {
    width: Math.round(width * 10) / 10,
    height: Math.round(height * 10) / 10,
  };
}

export function AspectRatio({
  ratio,
  maxWidth = '100%',
  maxHeight,
  animate: enableAnimate = true,
  spring,
  radius = 16,
  borderColor,
  children,
  className = '',
  style,
}: AspectRatioProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const safeRatio = parseAspectRatio(ratio, 1);
  const safeMaxHeight = sanitizePositiveNumber(maxHeight);
  const safeRadius = Math.max(0, Number.isFinite(radius) ? radius : 16);

  const boundsRef = useRef<HTMLDivElement | null>(null);
  const [availableWidth, setAvailableWidth] = useState<number | null>(null);

  const frameWidth = useMotionValue<number>(0);
  const frameHeight = useMotionValue<number>(0);
  const hasMeasuredRef = useRef(false);
  const prevRatioRef = useRef(safeRatio);
  const prevMaxHeightRef = useRef(safeMaxHeight);
  const animsRef = useRef<ReturnType<typeof animate>[]>([]);

  const stopAnims = useCallback(() => {
    for (const ctrl of animsRef.current) ctrl.stop();
    animsRef.current = [];
  }, []);

  useEffect(() => {
    const el = boundsRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      const w = el.clientWidth;
      if (Number.isFinite(w) && w > 0) {
        setAvailableWidth(w);
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const shouldAnimate = enableAnimate && !prefersReducedMotion;
  const springVisualDuration = spring?.visualDuration;
  const springBounce = spring?.bounce;
  const springStiffness = spring?.stiffness;
  const springDamping = spring?.damping;
  const springMass = spring?.mass;

  // Drive actual CSS width & height via MotionValues (never CSS scale transforms)
  // so images and overlays never distort and Motion v15 always applies pixel updates.
  useEffect(() => {
    if (availableWidth === null || availableWidth <= 0) return;

    const target = computeTargetDimensions(
      availableWidth,
      safeRatio,
      safeMaxHeight,
    );

    const ratioOrHeightChanged =
      prevRatioRef.current !== safeRatio ||
      prevMaxHeightRef.current !== safeMaxHeight;
    prevRatioRef.current = safeRatio;
    prevMaxHeightRef.current = safeMaxHeight;

    stopAnims();

    if (!hasMeasuredRef.current || !shouldAnimate || !ratioOrHeightChanged) {
      hasMeasuredRef.current = true;
      frameWidth.jump(target.width);
      frameHeight.jump(target.height);
      return;
    }

    const opts =
      springVisualDuration !== undefined
        ? {
            type: 'spring' as const,
            visualDuration: springVisualDuration,
            bounce: springBounce ?? 0.16,
          }
        : {
            type: 'spring' as const,
            stiffness: springStiffness ?? 320,
            damping: springDamping ?? 30,
            mass: springMass ?? 0.85,
          };

    animsRef.current = [
      animate(frameWidth, target.width, opts),
      animate(frameHeight, target.height, opts),
    ];

    return stopAnims;
  }, [
    availableWidth,
    frameHeight,
    frameWidth,
    safeMaxHeight,
    safeRatio,
    shouldAnimate,
    springBounce,
    springDamping,
    springMass,
    springStiffness,
    springVisualDuration,
    stopAnims,
  ]);

  const resolvedMaxWidth =
    typeof maxWidth === 'number'
      ? Number.isFinite(maxWidth) && maxWidth > 0
        ? `${maxWidth}px`
        : '100%'
      : maxWidth;

  const isMeasured = availableWidth !== null && availableWidth > 0;
  const fallbackWidth =
    safeMaxHeight !== undefined
      ? `min(100%, ${Math.round(safeMaxHeight * safeRatio * 100) / 100}px)`
      : '100%';

  return (
    <div
      ref={boundsRef}
      className="flex w-full shrink-0 items-center justify-center"
      style={{
        maxWidth: resolvedMaxWidth,
        ...(safeMaxHeight !== undefined ? { height: `${safeMaxHeight}px` } : {}),
      }}
    >
      <motion.div
        className={`relative shrink-0 overflow-hidden bg-neutral-100 dark:bg-neutral-900 ${className}`}
        style={{
          borderRadius: `${safeRadius}px`,
          boxShadow: borderColor
            ? `0 0 0 1px ${borderColor}, 0 12px 28px -12px rgba(0, 0, 0, 0.24)`
            : '0 1px 2px rgba(0, 0, 0, 0.06), 0 12px 28px -12px rgba(0, 0, 0, 0.22)',
          ...style,
          ...(isMeasured
            ? {
                width: frameWidth,
                height: frameHeight,
              }
            : {
                width: fallbackWidth,
                aspectRatio: `${safeRatio}`,
              }),
        }}
      >
        <div className="absolute inset-0 h-full w-full">{children}</div>
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${
            borderColor ? '' : 'ring-1 ring-inset ring-black/10 dark:ring-white/15'
          }`}
          style={{
            borderRadius: `${safeRadius}px`,
            ...(borderColor
              ? { boxShadow: `inset 0 0 0 2.5px ${borderColor}` }
              : {}),
          }}
        />
      </motion.div>
    </div>
  );
}

export function AspectRatioImage({
  src,
  alt,
  objectPosition = '50% 50%',
  objectFit = 'cover',
  className = '',
  style,
}: AspectRatioImageProps) {
  return (
    /* oxlint-disable-next-line nextjs/no-img-element */
    <img
      src={src}
      alt={alt}
      draggable={false}
      className={`block h-full w-full select-none transition-[object-position] duration-[360ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        objectFit === 'contain' ? 'object-contain' : 'object-cover'
      } ${className}`}
      style={{
        objectPosition,
        ...style,
      }}
    />
  );
}
