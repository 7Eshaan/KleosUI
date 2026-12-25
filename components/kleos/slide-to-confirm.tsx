'use client';

import React, {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
} from 'motion/react';
import { ArrowRight, ChevronRight } from 'lucide-react';

export interface SlideToConfirmProps {
  /** Fired once per confirmation cycle when the slide completes. */
  onConfirm?: () => void;
  /** Fired when an incomplete drag is released or cancelled via Escape. */
  onCancel?: () => void;
  /** Fired when the track automatically resets after confirmation. */
  onReset?: () => void;
  /** Controlled confirmed state. */
  confirmed?: boolean;
  /** Initial confirmed state when uncontrolled. */
  defaultConfirmed?: boolean;
  /** Disables sliding and keyboard confirmation. */
  disabled?: boolean;
  /** Prompt text inside the recessed pill track. */
  label?: string;
  /** Status text shown once confirmed. */
  confirmedLabel?: string;
  /** Fill color swept behind the grip while sliding. */
  fillColor?: string;
  /** Full-track emerald color applied upon confirmation. */
  successColor?: string;
  /** Dark recessed track base color. */
  trackColor?: string;
  /** Track border stroke color. */
  strokeColor?: string;
  /** Track border stroke thickness in pixels. */
  strokeWidth?: number;
  /** Track width (px number or CSS string). */
  width?: number | string;
  /** Track height in pixels. */
  height?: number;
  /** Corner radius in pixels (default full pill). */
  radius?: number;
  /** Normalized drag threshold (0.5 to 0.98) to trigger confirmation on release. */
  threshold?: number;
  /** Motion speed multiplier (0.5 to 2.0). */
  speed?: number;
  /** Delay in ms before auto spring-reset (0 disables auto reset). */
  resetDelay?: number;
  className?: string;
  ariaLabel?: string;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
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

export function SlideToConfirm({
  onConfirm,
  onCancel,
  onReset,
  confirmed,
  defaultConfirmed = false,
  disabled = false,
  label = 'Slide to confirm',
  confirmedLabel = 'Confirmed',
  fillColor = '#1D4ED8',
  successColor = '#059669',
  trackColor = '#14161B',
  strokeColor = 'rgba(255, 255, 255, 0.09)',
  strokeWidth = 1,
  width = 280,
  height = 54,
  radius = 9999,
  threshold = 0.78,
  speed = 1,
  resetDelay = 2000,
  className = '',
  ariaLabel,
}: SlideToConfirmProps) {
  const prefersReducedMotion = useHydratedReducedMotion();
  const controlId = useId();
  const isControlled = confirmed !== undefined;

  const [uncontrolledConfirmed, setUncontrolledConfirmed] =
    useState(defaultConfirmed);
  const isConfirmed = isControlled ? confirmed : uncontrolledConfirmed;

  const [isDragging, setIsDragging] = useState(false);
  const [trackWidth, setTrackWidth] = useState<number>(
    typeof width === 'number' && Number.isFinite(width) ? width : 280,
  );
  const [liveProgressPct, setLiveProgressPct] = useState(
    defaultConfirmed ? 100 : 0,
  );

  const trackRef = useRef<HTMLDivElement | null>(null);
  const resetTimerRef = useRef<number | null>(null);
  const confirmFiredRef = useRef<boolean>(defaultConfirmed);
  const activeAnimRef = useRef<ReturnType<typeof animate> | null>(null);

  const safeHeight = clamp(Number.isFinite(height) ? height : 54, 42, 76);
  const safeThreshold = clamp(
    Number.isFinite(threshold) ? threshold : 0.78,
    0.5,
    0.98,
  );
  const safeSpeed = clamp(Number.isFinite(speed) ? speed : 1, 0.4, 2.2);
  const safeRadius = clamp(Number.isFinite(radius) ? radius : 9999, 6, 9999);
  const safeStroke = clamp(
    Number.isFinite(strokeWidth) ? strokeWidth : 1,
    0,
    4,
  );

  const pad = 4;
  const thumbSize = safeHeight - pad * 2;
  const maxTravel = Math.max(1, trackWidth - thumbSize - pad * 2);

  const progress = useMotionValue(isConfirmed ? 1 : 0);
  const maxTravelMV = useMotionValue(maxTravel);
  const maxTravelRef = useRef(maxTravel);

  useEffect(() => {
    maxTravelRef.current = maxTravel;
    maxTravelMV.set(maxTravel);
  }, [maxTravel, maxTravelMV]);

  const thumbX = useTransform(
    [progress, maxTravelMV],
    (values: number[]) => clamp(values[0] ?? 0, 0, 1) * (values[1] ?? 0),
  );
  const fillWidth = useTransform(
    [progress, maxTravelMV],
    (values: number[]) =>
      pad + clamp(values[0] ?? 0, 0, 1) * (values[1] ?? 0) + thumbSize,
  );
  const fillOpacity = useTransform(progress, [0, 0.04, 1], [0, 0.92, 1]);
  const promptOpacity = useTransform(progress, [0, 0.42], [1, 0]);
  const chevronOpacity = useTransform(progress, [0, 0.65, 0.85], [0.55, 0.85, 0]);

  const pointerRef = useRef<{
    id: number;
    startX: number;
    startProgress: number;
    hasDragged: boolean;
  } | null>(null);

  const stopAnim = useCallback(() => {
    if (activeAnimRef.current) {
      activeAnimRef.current.stop();
      activeAnimRef.current = null;
    }
  }, []);

  const animateProgress = useCallback(
    (target: number, stiffness = 380) => {
      stopAnim();
      if (prefersReducedMotion) {
        progress.jump(target);
        return;
      }
      activeAnimRef.current = animate(progress, target, {
        type: 'spring',
        stiffness: stiffness * safeSpeed,
        damping: 30,
        mass: 0.85,
      });
    },
    [prefersReducedMotion, progress, safeSpeed, stopAnim],
  );

  useEffect(() => {
    const el = trackRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 0) setTrackWidth(w);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isControlled) return;
    confirmFiredRef.current = Boolean(confirmed);
    animateProgress(confirmed ? 1 : 0, 380);
  }, [animateProgress, confirmed, isControlled]);

  useEffect(() => {
    return () => {
      stopAnim();
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, [stopAnim]);

  const springToStart = useCallback(
    (notifyCancel: boolean) => {
      setLiveProgressPct(0);
      animateProgress(0, 420);
      if (notifyCancel) {
        onCancel?.();
      }
    },
    [animateProgress, onCancel],
  );

  const triggerConfirm = useCallback(() => {
    if (disabled || isConfirmed) return;

    if (isControlled) {
      // Do not permanently lock if parent keeps confirmed=false: spring back unless parent accepts.
      setLiveProgressPct(0);
      animateProgress(0, 400);
      onConfirm?.();
      return;
    }

    if (confirmFiredRef.current) return;
    confirmFiredRef.current = true;
    setLiveProgressPct(100);
    animateProgress(1, 360);
    setUncontrolledConfirmed(true);
    onConfirm?.();

    if (resetDelay > 0) {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
      resetTimerRef.current = window.setTimeout(() => {
        resetTimerRef.current = null;
        confirmFiredRef.current = false;
        setUncontrolledConfirmed(false);
        setLiveProgressPct(0);
        animateProgress(0, 340);
        onReset?.();
      }, resetDelay);
    }
  }, [
    animateProgress,
    disabled,
    isConfirmed,
    isControlled,
    onConfirm,
    onReset,
    resetDelay,
  ]);

  const handleThumbPointerDown = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      if (
        disabled ||
        isConfirmed ||
        event.button !== 0 ||
        pointerRef.current !== null
      ) {
        return;
      }
      stopAnim();
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore if capture unavailable.
      }
      setIsDragging(true);
      pointerRef.current = {
        id: event.pointerId,
        startX: event.clientX,
        startProgress: progress.get(),
        hasDragged: false,
      };
    },
    [disabled, isConfirmed, progress, stopAnim],
  );

  const handleThumbPointerMove = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      const state = pointerRef.current;
      if (!state || state.id !== event.pointerId) return;
      const dx = event.clientX - state.startX;
      if (Math.abs(dx) > 4) {
        state.hasDragged = true;
      }
      if (!state.hasDragged) return;
      const next = clamp(state.startProgress + dx / maxTravelRef.current, 0, 1);
      progress.set(next);
      setLiveProgressPct(Math.round(next * 100));
    },
    [progress],
  );

  const finishDrag = useCallback(
    (cancelled: boolean, target: HTMLButtonElement, pointerId: number) => {
      const state = pointerRef.current;
      if (!state || state.id !== pointerId) return;
      if (target.hasPointerCapture(pointerId)) {
        try {
          target.releasePointerCapture(pointerId);
        } catch {
          // Ignore already released capture.
        }
      }
      pointerRef.current = null;
      setIsDragging(false);

      if (cancelled) {
        springToStart(state.hasDragged);
        return;
      }

      if (!state.hasDragged) {
        springToStart(false);
        return;
      }

      if (progress.get() >= safeThreshold) {
        triggerConfirm();
      } else {
        springToStart(true);
      }
    },
    [progress, safeThreshold, springToStart, triggerConfirm],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (disabled) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (event.repeat) return;
        if (!isConfirmed) {
          stopAnim();
          triggerConfirm();
        }
      } else if (event.key === 'Escape' && !isConfirmed && progress.get() > 0) {
        event.preventDefault();
        if (event.repeat) return;
        pointerRef.current = null;
        setIsDragging(false);
        springToStart(true);
      }
    },
    [disabled, isConfirmed, progress, springToStart, stopAnim, triggerConfirm],
  );

  const effectiveThumbRadius = Math.min(
    Math.max(4, safeRadius - pad),
    thumbSize / 2,
  );
  const resolvedWidth =
    typeof width === 'number' ? `${clamp(width, 180, 640)}px` : width;

  return (
    <div
      ref={trackRef}
      className={`relative overflow-hidden select-none ${
        disabled ? 'opacity-55' : ''
      } ${className}`}
      style={{
        width: resolvedWidth,
        maxWidth: '100%',
        height: `${safeHeight}px`,
        borderRadius: `${safeRadius}px`,
        backgroundColor: trackColor,
        boxShadow: `
          inset 0 2px 6px rgba(0, 0, 0, 0.58),
          inset 0 -1px 0 rgba(255, 255, 255, 0.08),
          0 1px 0 rgba(255, 255, 255, 0.7)
        `,
        border: `${safeStroke}px solid ${strokeColor}`,
        touchAction: 'pan-y',
      }}
    >
      {/* Dynamic Drag Fill */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0"
        style={{
          width: isConfirmed ? '100%' : fillWidth,
          opacity: isConfirmed ? 1 : fillOpacity,
          borderRadius: `${safeRadius}px`,
          backgroundColor: isConfirmed ? successColor : fillColor,
          transition: prefersReducedMotion
            ? 'none'
            : 'background-color 280ms cubic-bezier(0.22, 1, 0.36, 1)',
          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.22)',
        }}
      />

      {/* Emerald Success Bloom Layer */}
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{ opacity: isConfirmed ? 1 : 0 }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 0.32 / safeSpeed, ease: [0.22, 1, 0.36, 1] }
        }
        className="pointer-events-none absolute inset-0"
        style={{
          borderRadius: `${safeRadius}px`,
          backgroundColor: successColor,
          boxShadow:
            'inset 0 1px 1px rgba(255, 255, 255, 0.28), inset 0 -2px 6px rgba(0, 0, 0, 0.18)',
        }}
      />

      {/* Instruction Shimmer Label */}
      {!isConfirmed ? (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center pr-6 pl-12"
          style={{ opacity: promptOpacity }}
        >
          <span className="relative truncate text-[13px] font-medium tracking-[0.015em] text-white/55">
            {label}
            {!prefersReducedMotion && !disabled ? (
              <motion.span
                aria-hidden="true"
                initial={{ backgroundPositionX: '180%' }}
                animate={{ backgroundPositionX: '-80%' }}
                transition={{
                  repeat: Infinity,
                  repeatDelay: 0.9,
                  duration: 2.1 / safeSpeed,
                  ease: 'easeInOut',
                }}
                className="pointer-events-none absolute inset-0 bg-clip-text text-transparent motion-reduce:hidden"
                style={{
                  backgroundImage:
                    'linear-gradient(105deg, transparent 25%, rgba(255,255,255,0.92) 50%, transparent 75%)',
                  backgroundSize: '220% 100%',
                }}
              >
                {label}
              </motion.span>
            ) : null}
          </span>
        </motion.div>
      ) : null}

      {/* Destination Chevrons */}
      {!isConfirmed ? (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-4 flex -translate-y-1/2 items-center -space-x-2 text-white"
          style={{ opacity: chevronOpacity }}
        >
          {[0, 1, 2].map((idx) => (
            <motion.span
              key={`${controlId}-chev-${idx}`}
              animate={
                prefersReducedMotion || disabled
                  ? { opacity: 0.4 }
                  : { opacity: [0.22, 0.78, 0.22] }
              }
              transition={
                prefersReducedMotion || disabled
                  ? { duration: 0 }
                  : {
                      repeat: Infinity,
                      duration: 1.5 / safeSpeed,
                      delay: idx * (0.18 / safeSpeed),
                      ease: 'easeInOut',
                    }
              }
              className="inline-flex"
            >
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.2} />
            </motion.span>
          ))}
        </motion.div>
      ) : null}

      {/* Confirmed Drawn Check & Label */}
      <AnimatePresence>
        {isConfirmed ? (
          <motion.div
            key="confirmed-state"
            role="status"
            aria-live="polite"
            aria-atomic="true"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.26 / safeSpeed, ease: [0.22, 1, 0.36, 1] }
            }
            className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 text-white"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 20 20"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <motion.path
                d="M4.5 10.5L8.3 14.3L15.8 6.3"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: prefersReducedMotion ? 1 : 0 }}
                animate={{ pathLength: 1 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : {
                        duration: 0.34 / safeSpeed,
                        delay: 0.06,
                        ease: [0.22, 1, 0.36, 1],
                      }
                }
              />
            </svg>
            <span className="text-[13px] font-semibold tracking-[0.01em]">
              {confirmedLabel}
            </span>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Tactile Raised Directional Grip */}
      {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role */}
      <motion.button
        type="button"
        role="slider"
        aria-label={ariaLabel ?? label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={isConfirmed ? 100 : liveProgressPct}
        aria-valuetext={isConfirmed ? confirmedLabel : label}
        aria-disabled={disabled}
        disabled={disabled}
        onPointerDown={handleThumbPointerDown}
        onPointerMove={handleThumbPointerMove}
        onPointerUp={(e) => finishDrag(false, e.currentTarget, e.pointerId)}
        onPointerCancel={(e) => finishDrag(true, e.currentTarget, e.pointerId)}
        onLostPointerCapture={(e) => {
          if (pointerRef.current?.id === e.pointerId) {
            finishDrag(true, e.currentTarget, e.pointerId);
          }
        }}
        onKeyDown={handleKeyDown}
        initial={false}
        animate={{
          opacity: isConfirmed ? 0 : 1,
          scale: isConfirmed ? 0.85 : isDragging ? 0.97 : 1,
        }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 0.22 / safeSpeed, ease: [0.22, 1, 0.36, 1] }
        }
        className={`absolute top-1 left-1 flex items-center justify-center border-0 p-0 text-neutral-900 outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] focus-visible:ring-offset-1 focus-visible:ring-offset-[#14161B] ${
          disabled || isConfirmed
            ? 'cursor-default'
            : isDragging
              ? 'cursor-grabbing'
              : 'cursor-grab'
        }`}
        style={{
          x: thumbX,
          width: `${thumbSize}px`,
          height: `${thumbSize}px`,
          borderRadius: `${effectiveThumbRadius}px`,
          background:
            'linear-gradient(180deg, #FFFFFF 0%, #F1F3F8 58%, #E2E6EF 100%)',
          boxShadow: `
            0 3px 10px rgba(0, 0, 0, 0.42),
            0 1px 2px rgba(0, 0, 0, 0.28),
            inset 0 1.5px 1px rgba(255, 255, 255, 0.96),
            inset 0 -1.5px 2px rgba(15, 23, 42, 0.12)
          `,
          touchAction: 'none',
          pointerEvents: isConfirmed ? 'none' : 'auto',
          WebkitTapHighlightColor: 'transparent',
        }}
      >
        <ArrowRight aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={2.2} />
      </motion.button>
    </div>
  );
}
