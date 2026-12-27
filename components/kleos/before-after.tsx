'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface BeforeAfterProps {
  /** Content displayed on the left (clipped) side. */
  before: React.ReactNode;
  /** Content displayed on the right (base) side. */
  after: React.ReactNode;
  /** Controlled split position from 0 to 100. */
  value?: number;
  /** Initial split position when uncontrolled (0 to 100). */
  defaultValue?: number;
  /** Called as the split position changes. */
  onValueChange?: (value: number) => void;
  /** Optional floating label for the before layer. */
  beforeLabel?: string;
  /** Optional floating label for the after layer. */
  afterLabel?: string;
  /** Run a subtle first-view hint sweep when scrolled into view. */
  hintSweep?: boolean;
  /** Disables drag, tap, and keyboard interaction. */
  disabled?: boolean;
  /** Divider filament tip compliance / trail flexibility (0 to 1). */
  compliance?: number;
  /** Optional custom hex color for the divider line and handle. */
  dividerColor?: string;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function isDarkHexColor(color: string): boolean {
  const hex = color.trim().replace(/^#/, '');
  const normalized =
    hex.length === 3
      ? hex
          .split('')
          .map((c) => c + c)
          .join('')
      : hex.length === 6
        ? hex
        : null;
  if (!normalized || !/^[0-9a-fA-F]{6}$/.test(normalized)) return false;
  const r = parseInt(normalized.slice(0, 2), 16) / 255;
  const g = parseInt(normalized.slice(2, 4), 16) / 255;
  const b = parseInt(normalized.slice(4, 6), 16) / 255;
  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  const luminance =
    0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance < 0.179;
}

const CURVE_STEPS = 12;

function buildClipPolygon(pos: number, lag: number): string {
  const p = clamp(pos, 0, 100);
  const pts: string[] = ['0% 0%'];
  for (let i = 0; i <= CURVE_STEPS; i++) {
    const u = i / CURVE_STEPS;
    const t = 2 * u - 1;
    const x = clamp(p + lag * t * t, 0, 100);
    pts.push(`${x.toFixed(3)}% ${(u * 100).toFixed(2)}%`);
  }
  pts.push('0% 100%');
  return `polygon(${pts.join(', ')})`;
}

function buildDividerPath(pos: number, lag: number): string {
  const p = clamp(pos, 0, 100);
  const topX = clamp(p + lag, 0, 100);
  const cTopX = clamp(p + lag * 0.333, 0, 100);
  return `M ${topX.toFixed(3)} 0 C ${cTopX.toFixed(3)} 16.67, ${p.toFixed(3)} 33.33, ${p.toFixed(3)} 50 C ${p.toFixed(3)} 66.67, ${cTopX.toFixed(3)} 83.33, ${topX.toFixed(3)} 100`;
}

export function BeforeAfter({
  before,
  after,
  value,
  defaultValue = 50,
  onValueChange,
  beforeLabel,
  afterLabel,
  hintSweep = false,
  disabled = false,
  compliance = 0.72,
  dividerColor,
  className = '',
  style,
  ariaLabel = 'Before and after comparison slider',
}: BeforeAfterProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const isControlled = value !== undefined;

  const initialPos = clamp(
    Number.isFinite(isControlled ? value : defaultValue)
      ? (isControlled ? value : defaultValue)
      : 50,
    0,
    100,
  );

  const [uncontrolledPos, setUncontrolledPos] = useState<number>(initialPos);
  const [isDragging, setIsDragging] = useState(false);

  const committedPos = isControlled
    ? clamp(Number.isFinite(value) ? value : 50, 0, 100)
    : uncontrolledPos;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const interactedRef = useRef(false);
  const hintStartedRef = useRef(false);
  const glideNextRef = useRef(false);
  const activeAnimRef = useRef<ReturnType<typeof animate> | null>(null);
  const cancelHintRef = useRef<(() => void) | null>(null);

  const pos = useMotionValue<number>(initialPos);
  const complianceMV = useMotionValue<number>(
    prefersReducedMotion
      ? 0
      : clamp(Number.isFinite(compliance) ? compliance : 0.72, 0, 1),
  );

  useEffect(() => {
    complianceMV.set(
      prefersReducedMotion
        ? 0
        : clamp(Number.isFinite(compliance) ? compliance : 0.72, 0, 1),
    );
  }, [compliance, complianceMV, prefersReducedMotion]);

  const tipPos = useSpring(pos, {
    stiffness: 240,
    damping: 21,
    mass: 0.48,
  });

  const tipLag = useTransform(
    [pos, tipPos, complianceMV],
    (values: number[]) => {
      const p = clamp(values[0] ?? 50, 0, 100);
      const tp = clamp(values[1] ?? 50, 0, 100);
      const comp = values[2] ?? 0;
      if (comp <= 0.001) return 0;
      const edgeTaper = clamp(Math.min(p, 100 - p) / 8, 0, 1);
      return clamp((tp - p) * 0.42 * comp * edgeTaper, -3.6, 3.6);
    },
  );

  const clipPath = useTransform([pos, tipLag], (values: number[]) =>
    buildClipPolygon(values[0] ?? 50, values[1] ?? 0),
  );
  const dividerPath = useTransform([pos, tipLag], (values: number[]) =>
    buildDividerPath(values[0] ?? 50, values[1] ?? 0),
  );
  const handleLeft = useTransform(pos, (p: number) => `${clamp(p, 0, 100)}%`);
  const beforeLabelOpacity = useTransform(pos, [12, 26], [0, 1]);
  const afterLabelOpacity = useTransform(pos, [74, 88], [1, 0]);

  const stopActiveAnimation = useCallback(() => {
    if (activeAnimRef.current) {
      activeAnimRef.current.stop();
      activeAnimRef.current = null;
    }
  }, []);

  const cancelHint = useCallback(() => {
    interactedRef.current = true;
    cancelHintRef.current?.();
    cancelHintRef.current = null;
    stopActiveAnimation();
  }, [stopActiveAnimation]);

  // Sync controlled `value` into visual motion value only when `value` actually updates.
  useEffect(() => {
    if (!isControlled) return;
    stopActiveAnimation();
    const shouldGlide = glideNextRef.current && !prefersReducedMotion;
    glideNextRef.current = false;
    if (shouldGlide) {
      activeAnimRef.current = animate(pos, committedPos, {
        type: 'spring',
        stiffness: 340,
        damping: 30,
        mass: 0.8,
      });
    } else {
      pos.set(committedPos);
      if (prefersReducedMotion) {
        tipPos.jump(committedPos);
      }
    }
  }, [committedPos, isControlled, pos, prefersReducedMotion, stopActiveAnimation, tipPos]);

  // Optional one-time first-view hint sweep when scrolled into view.
  useEffect(() => {
    if (!hintSweep || disabled || prefersReducedMotion || hintStartedRef.current) {
      return;
    }
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    let timers: number[] = [];
    const clearTimers = () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers = [];
    };
    cancelHintRef.current = clearTimers;

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          !entries[0]?.isIntersecting ||
          hintStartedRef.current ||
          interactedRef.current
        ) {
          return;
        }
        hintStartedRef.current = true;
        observer.disconnect();

        const origin = committedPos;
        const rightTarget = clamp(origin + 11, 18, 86);
        const leftTarget = clamp(origin - 8, 14, 82);

        const scheduleSweep = (delay: number, target: number, stiffness: number) => {
          timers.push(
            window.setTimeout(() => {
              if (interactedRef.current) return;
              stopActiveAnimation();
              activeAnimRef.current = animate(pos, target, {
                type: 'spring',
                stiffness,
                damping: 22,
              });
            }, delay),
          );
        };

        scheduleSweep(360, rightTarget, 180);
        scheduleSweep(840, leftTarget, 180);
        scheduleSweep(1320, origin, 220);
      },
      { threshold: 0.45 },
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      clearTimers();
      if (cancelHintRef.current === clearTimers) {
        cancelHintRef.current = null;
      }
      stopActiveAnimation();
    };
  }, [committedPos, disabled, hintSweep, pos, prefersReducedMotion, stopActiveAnimation]);

  const commitPos = useCallback(
    (next: number, glide: boolean) => {
      const clamped = clamp(next, 0, 100);
      const rounded = Math.round(clamped * 10) / 10;

      if (isControlled) {
        glideNextRef.current = glide;
        onValueChange?.(rounded);
        return;
      }

      stopActiveAnimation();
      if (glide && !prefersReducedMotion) {
        activeAnimRef.current = animate(pos, clamped, {
          type: 'spring',
          stiffness: 340,
          damping: 30,
          mass: 0.8,
        });
      } else {
        pos.set(clamped);
        if (prefersReducedMotion) {
          tipPos.jump(clamped);
        }
      }
      setUncontrolledPos(clamped);
      onValueChange?.(rounded);
    },
    [isControlled, onValueChange, pos, prefersReducedMotion, stopActiveAnimation, tipPos],
  );

  const clientXToPercent = useCallback((clientX: number): number => {
    const el = containerRef.current;
    if (!el) return 50;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 50;
    return clamp(((clientX - rect.left) / rect.width) * 100, 0, 100);
  }, []);

  const pointerRef = useRef<{
    id: number;
    startX: number;
    startY: number;
    grabOffsetPx: number;
    grabbedHandle: boolean;
    dragging: boolean;
    pointerType: string;
  } | null>(null);

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (disabled || event.button !== 0 || pointerRef.current !== null) return;
      cancelHint();

      const targetEl = event.target as HTMLElement | null;
      const grabbedHandle = Boolean(targetEl?.closest('[data-ba-handle="true"]'));

      // Preserve grab offset on handle so grabbing off-center never jumps the divider.
      let grabOffsetPx = 0;
      if (grabbedHandle && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const handleCenterX = rect.left + (pos.get() / 100) * rect.width;
        grabOffsetPx = event.clientX - handleCenterX;
      }

      pointerRef.current = {
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        grabOffsetPx,
        grabbedHandle,
        dragging: grabbedHandle && event.pointerType !== 'touch',
        pointerType: event.pointerType,
      };

      if (event.pointerType === 'mouse') {
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Ignore if capture unavailable.
        }
        if (grabbedHandle) {
          setIsDragging(true);
        }
      }
    },
    [cancelHint, disabled, pos],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const state = pointerRef.current;
      if (!state || state.id !== event.pointerId || disabled) return;

      const dx = event.clientX - state.startX;
      const dy = event.clientY - state.startY;

      if (!state.dragging) {
        // Preserve pan-y vertical page scroll on touch until horizontal intent is clear.
        if (Math.abs(dx) > 5 && Math.abs(dx) >= Math.abs(dy)) {
          state.dragging = true;
          setIsDragging(true);
          if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
            try {
              event.currentTarget.setPointerCapture(event.pointerId);
            } catch {
              // Ignore if capture unavailable.
            }
          }
        } else if (state.pointerType === 'touch' && Math.abs(dy) > 9) {
          pointerRef.current = null;
          return;
        } else {
          return;
        }
      }

      commitPos(clientXToPercent(event.clientX - state.grabOffsetPx), false);
    },
    [clientXToPercent, commitPos, disabled],
  );

  const handlePointerUp = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const state = pointerRef.current;
      if (!state || state.id !== event.pointerId) return;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        try {
          event.currentTarget.releasePointerCapture(event.pointerId);
        } catch {
          // Ignore already released capture.
        }
      }
      const wasDragging = state.dragging;
      const wasHandleTap = state.grabbedHandle && Math.abs(event.clientX - state.startX) <= 5;
      pointerRef.current = null;
      setIsDragging(false);

      if (!wasDragging && !wasHandleTap && !disabled) {
        commitPos(clientXToPercent(event.clientX), true);
      }
    },
    [clientXToPercent, commitPos, disabled],
  );

  const handlePointerCancel = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (pointerRef.current?.id === event.pointerId) {
        pointerRef.current = null;
        setIsDragging(false);
      }
    },
    [],
  );

  const handleLostPointerCapture = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (pointerRef.current?.id === event.pointerId) {
        pointerRef.current = null;
        setIsDragging(false);
      }
    },
    [],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (disabled) return;
      const step = event.shiftKey ? 10 : 2;
      let next: number | null = null;

      switch (event.key) {
        case 'ArrowLeft':
        case 'ArrowDown':
          next = committedPos - step;
          break;
        case 'ArrowRight':
        case 'ArrowUp':
          next = committedPos + step;
          break;
        case 'PageDown':
          next = committedPos - 15;
          break;
        case 'PageUp':
          next = committedPos + 15;
          break;
        case 'Home':
          next = 0;
          break;
        case 'End':
          next = 100;
          break;
        default:
          break;
      }

      if (next !== null) {
        event.preventDefault();
        cancelHint();
        commitPos(next, true);
      }
    },
    [cancelHint, commitPos, committedPos, disabled],
  );

  const ariaValue = Math.round(committedPos);
  const hasCustomDivider = Boolean(dividerColor);
  const darkDivider = dividerColor ? isDarkHexColor(dividerColor) : false;

  return (
    /* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role */
    <div
      ref={containerRef}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={ariaValue}
      aria-valuetext={`${ariaValue}%`}
      aria-disabled={disabled}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onLostPointerCapture={handleLostPointerCapture}
      onKeyDown={handleKeyDown}
      className={`group relative overflow-hidden rounded-2xl select-none outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white dark:focus-visible:ring-offset-black ${
        disabled ? 'cursor-not-allowed opacity-70' : 'cursor-ew-resize'
      } ${className}`}
      style={{
        touchAction: 'pan-y',
        WebkitTapHighlightColor: 'transparent',
        ...style,
      }}
    >
      <div className="pointer-events-none absolute inset-0 h-full w-full">
        {after}
      </div>

      <motion.div
        className="pointer-events-none absolute inset-0 h-full w-full"
        style={{ clipPath }}
      >
        {before}
      </motion.div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit]"
        style={{ boxShadow: 'inset 0 0 0 1px rgba(255, 255, 255, 0.22)' }}
      />

      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      >
        <motion.path
          d={dividerPath}
          fill="none"
          stroke={
            hasCustomDivider && darkDivider
              ? 'rgba(255, 255, 255, 0.42)'
              : 'rgba(0, 0, 0, 0.3)'
          }
          strokeWidth="3.5"
          vectorEffect="non-scaling-stroke"
        />
        <motion.path
          d={dividerPath}
          fill="none"
          stroke={dividerColor ?? 'rgba(255, 255, 255, 0.94)'}
          strokeWidth={hasCustomDivider ? '2.25' : '1.75'}
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <motion.div
        data-ba-handle="true"
        aria-hidden="true"
        className={`absolute top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border ${
          hasCustomDivider
            ? ''
            : 'border-white/65 bg-white/25 text-white backdrop-blur-md'
        }`}
        style={{
          left: handleLeft,
          ...(hasCustomDivider
            ? {
                backgroundColor: dividerColor,
                borderColor: darkDivider
                  ? 'rgba(255, 255, 255, 0.36)'
                  : 'rgba(0, 0, 0, 0.16)',
                color: darkDivider ? '#ffffff' : '#000000',
                boxShadow: '0 6px 18px rgba(0, 0, 0, 0.28)',
              }
            : {
                boxShadow:
                  '0 6px 18px rgba(0, 0, 0, 0.28), inset 0 1px 1px rgba(255, 255, 255, 0.78)',
              }),
        }}
        animate={{ scale: isDragging ? 1.1 : 1 }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { type: 'spring', stiffness: 460, damping: 28 }
        }
      >
        <ChevronLeft
          className={`-mr-0.5 h-3.5 w-3.5 ${
            hasCustomDivider ? '' : 'drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]'
          }`}
          strokeWidth={2.4}
        />
        <ChevronRight
          className={`-ml-0.5 h-3.5 w-3.5 ${
            hasCustomDivider ? '' : 'drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]'
          }`}
          strokeWidth={2.4}
        />
      </motion.div>

      {beforeLabel ? (
        <motion.span
          aria-hidden="true"
          style={{ opacity: beforeLabelOpacity }}
          className="pointer-events-none absolute top-3 left-3 rounded-full border border-white/20 bg-black/42 px-2.5 py-0.5 text-[10.5px] font-medium tracking-[0.03em] text-white backdrop-blur-md"
        >
          {beforeLabel}
        </motion.span>
      ) : null}

      {afterLabel ? (
        <motion.span
          aria-hidden="true"
          style={{ opacity: afterLabelOpacity }}
          className="pointer-events-none absolute top-3 right-3 rounded-full border border-white/20 bg-black/42 px-2.5 py-0.5 text-[10.5px] font-medium tracking-[0.03em] text-white backdrop-blur-md"
        >
          {afterLabel}
        </motion.span>
      ) : null}
    </div>
  );
}
