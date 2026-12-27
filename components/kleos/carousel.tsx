'use client';

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';

export interface CarouselProps {
  /** Arbitrary React slide elements. Null, false, and fragments are flattened automatically. */
  children: React.ReactNode;
  /** Accessible name for the carousel region. */
  label?: string;
  /** Controlled active slide index. */
  index?: number;
  /** Initial active slide index when uncontrolled. */
  defaultIndex?: number;
  /** Callback fired whenever the active slide changes. */
  onIndexChange?: (index: number) => void;
  /**
   * Active slide width as a fraction of viewport width (0.45–1, e.g. 0.78),
   * or a pixel width when > 1 (clamped to container width).
   */
  slideSize?: number;
  /** Horizontal gap between adjacent slides in pixels. */
  gap?: number;
  /** Generates accessible names for each slide and its pagination control. */
  slideLabel?: (index: number, total: number) => string;
  /** Enable automatic slide advancement (disabled automatically when reduced motion is preferred). */
  autoplay?: boolean;
  /** Autoplay interval in milliseconds (minimum 1500ms). */
  interval?: number;
  /** Show previous and next navigation arrow buttons. */
  showArrows?: boolean;
  /** Show worm/pill pagination indicators coupled to drag progress. */
  showPagination?: boolean;
  /** Show play/pause toggle with live progress ring when autoplay is enabled. */
  showPlayPause?: boolean;
  /** Optional custom color for the active worm pagination indicator and autoplay progress ring. */
  indicatorColor?: string;
  /** Additional classes for the carousel root container. */
  className?: string;
  /** Additional classes applied to each slide shell. */
  slideClassName?: string;
}

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function rubberBand(over: number, limit: number): number {
  return limit * Math.tanh(over / limit);
}

function defaultSlideLabel(index: number, total: number): string {
  return `Slide ${index + 1} of ${total}`;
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

interface SlideItemProps {
  slideIndex: number;
  isActive: boolean;
  progress: MotionValue<number>;
  slideWidth: number;
  slideSizePercent: number;
  measured: boolean;
  gap: number;
  ariaLabel: string;
  reducedMotion: boolean;
  slideClassName?: string;
  children: React.ReactNode;
}

function CarouselSlideItem({
  slideIndex,
  isActive,
  progress,
  slideWidth,
  slideSizePercent,
  measured,
  gap,
  ariaLabel,
  reducedMotion,
  slideClassName,
  children,
}: SlideItemProps) {
  const slideIndexMv = useMotionValue(slideIndex);
  useLayoutEffect(() => {
    slideIndexMv.set(slideIndex);
  }, [slideIndex, slideIndexMv]);

  const scale = useTransform([progress, slideIndexMv], ([p, idx]: number[]) => {
    const dist = clamp(Math.abs(p - idx), 0, 1.35);
    return 1 - Math.min(dist, 1) * 0.11;
  });

  const opacity = useTransform([progress, slideIndexMv], ([p, idx]: number[]) => {
    const dist = clamp(Math.abs(p - idx), 0, 1.35);
    return 1 - Math.min(dist, 1) * 0.42;
  });

  const scrimOpacity = useTransform([progress, slideIndexMv], ([p, idx]: number[]) => {
    const dist = clamp(Math.abs(p - idx), 0, 1);
    return dist * 0.24;
  });

  const zIndex = useTransform([progress, slideIndexMv], ([p, idx]: number[]) => {
    const dist = Math.abs(p - idx);
    return dist < 0.5 ? 20 : dist < 1.5 ? 10 : 1;
  });

  return (
    <motion.div
      role="group"
      aria-roledescription="slide"
      aria-label={ariaLabel}
      data-carousel-slide-index={slideIndex}
      style={{
        width: measured ? `${slideWidth}px` : `${slideSizePercent}%`,
        marginRight: `${gap}px`,
        scale: !measured
          ? isActive
            ? 1
            : 0.89
          : reducedMotion
            ? isActive
              ? 1
              : 0.94
            : scale,
        opacity: measured ? opacity : isActive ? 1 : 0.58,
        zIndex: measured ? zIndex : isActive ? 20 : 10,
      }}
      className={cx(
        'relative shrink-0 origin-center overflow-hidden rounded-[18px] transition-shadow duration-300 will-change-transform',
        isActive
          ? 'shadow-[0_20px_42px_-18px_rgba(0,0,0,0.34),0_6px_16px_-8px_rgba(0,0,0,0.16)] ring-1 ring-black/10 dark:shadow-[0_24px_50px_-16px_rgba(0,0,0,0.82)] dark:ring-white/14'
          : 'cursor-pointer shadow-[0_10px_24px_-14px_rgba(0,0,0,0.22)] ring-1 ring-black/8 dark:shadow-[0_12px_28px_-14px_rgba(0,0,0,0.65)] dark:ring-white/8',
        slideClassName,
      )}
    >
      {/* Inert inner wrapper prevents offscreen/neighbor Tab focus while outer slide stays tappable */}
      <div
        inert={!isActive}
        aria-hidden={!isActive}
        className="h-full w-full"
      >
        {children}
      </div>

      {/* Subtle continuous dimming veil on flanking neighbors */}
      <motion.div
        aria-hidden="true"
        style={{ opacity: measured ? scrimOpacity : isActive ? 0 : 0.24 }}
        className="pointer-events-none absolute inset-0 bg-black"
      />
    </motion.div>
  );
}

const DOT_SLOT = 14;
const PILL_WIDTH = 22;

interface WormPaginationProps {
  count: number;
  currentIndex: number;
  progress: MotionValue<number>;
  indicatorColor?: string;
  slideLabel: (index: number, total: number) => string;
  onSelect: (index: number) => void;
}

function WormPagination({
  count,
  currentIndex,
  progress,
  indicatorColor,
  slideLabel,
  onSelect,
}: WormPaginationProps) {
  const maxIdxMv = useMotionValue(Math.max(0, count - 1));
  useLayoutEffect(() => {
    maxIdxMv.set(Math.max(0, count - 1));
  }, [count, maxIdxMv]);

  // Smooth worm geometry coupled directly to continuous slide progress
  const wormX = useTransform([progress, maxIdxMv], ([p, maxIdx]: number[]) => {
    const clamped = clamp(p, 0, maxIdx);
    const i0 = Math.floor(clamped);
    const frac = clamped - i0;
    const tailOffset = frac <= 0.32 ? 0 : (frac - 0.32) / 0.68;
    const smoothTail =
      tailOffset * tailOffset * (3 - 2 * tailOffset);
    return (i0 + smoothTail) * DOT_SLOT;
  });

  const wormWidth = useTransform([progress, maxIdxMv], ([p, maxIdx]: number[]) => {
    const clamped = clamp(p, 0, maxIdx);
    const i0 = Math.floor(clamped);
    const frac = clamped - i0;
    const tailOffset = frac <= 0.32 ? 0 : (frac - 0.32) / 0.68;
    const headOffset = frac >= 0.68 ? 1 : frac / 0.68;
    const smoothTail =
      tailOffset * tailOffset * (3 - 2 * tailOffset);
    const smoothHead =
      headOffset * headOffset * (3 - 2 * headOffset);
    return PILL_WIDTH + (smoothHead - smoothTail) * DOT_SLOT;
  });

  const trackWidth = (count - 1) * DOT_SLOT + PILL_WIDTH;

  return (
    <div
      role="group"
      aria-label="Slide pagination"
      className="relative flex h-7 items-center"
      style={{ width: `${trackWidth}px` }}
    >
      {/* Background dot buttons */}
      {Array.from({ length: count }, (_, idx) => {
        const active = idx === currentIndex;
        const centerX = idx * DOT_SLOT + PILL_WIDTH / 2;
        return (
          <button
            key={idx}
            type="button"
            aria-label={slideLabel(idx, count)}
            aria-current={active ? 'true' : undefined}
            onClick={() => onSelect(idx)}
            style={{ left: `${centerX}px` }}
            className="group absolute top-1/2 flex h-7 w-5 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 dark:focus-visible:ring-white"
          >
            <span
              aria-hidden="true"
              className="h-[6px] w-[6px] rounded-full bg-black/22 transition-colors group-hover:bg-black/48 dark:bg-white/24 dark:group-hover:bg-white/52"
            />
          </button>
        );
      })}

      {/* Stretching worm pill overlay */}
      <motion.span
        aria-hidden="true"
        style={{
          x: wormX,
          width: wormWidth,
          ...(indicatorColor ? { backgroundColor: indicatorColor } : {}),
        }}
        className={cx(
          'pointer-events-none absolute top-1/2 left-0 h-[6px] -translate-y-1/2 rounded-full shadow-[0_1px_3px_rgba(0,0,0,0.22)]',
          !indicatorColor && 'bg-neutral-950 dark:bg-white',
        )}
      />
    </div>
  );
}

interface AutoplayControlProps {
  paused: boolean;
  disabledByReducedMotion: boolean;
  progressRatio: MotionValue<number>;
  indicatorColor?: string;
  onToggle: () => void;
}

function AutoplayControl({
  paused,
  disabledByReducedMotion,
  progressRatio,
  indicatorColor,
  onToggle,
}: AutoplayControlProps) {
  const circumference = 2 * Math.PI * 11;
  const strokeDashoffset = useTransform(
    progressRatio,
    (r) => circumference * (1 - clamp(r, 0, 1)),
  );

  return (
    <button
      type="button"
      disabled={disabledByReducedMotion}
      onClick={onToggle}
      aria-label={
        disabledByReducedMotion
          ? 'Autoplay disabled due to reduced motion preference'
          : paused
            ? 'Play autoplay'
            : 'Pause autoplay'
      }
      aria-pressed={!disabledByReducedMotion && paused}
      className="relative inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-black/10 bg-white/90 text-neutral-950 shadow-xs transition-colors hover:border-black/25 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 disabled:cursor-not-allowed disabled:opacity-45 dark:border-white/15 dark:bg-neutral-900 dark:text-white dark:hover:border-white/28 dark:focus-visible:outline-white"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 26 26"
        className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
      >
        <circle
          cx="13"
          cy="13"
          r="11"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="opacity-14"
        />
        {!disabledByReducedMotion ? (
          <motion.circle
            cx="13"
            cy="13"
            r="11"
            fill="none"
            stroke={indicatorColor ?? 'currentColor'}
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeDasharray={circumference}
            style={{ strokeDashoffset }}
            className={indicatorColor ? undefined : 'text-neutral-950 dark:text-white'}
          />
        ) : null}
      </svg>
      {paused || disabledByReducedMotion ? (
        <Play className="h-3 w-3 translate-x-[0.5px] fill-current" aria-hidden="true" />
      ) : (
        <Pause className="h-3 w-3 fill-current" aria-hidden="true" />
      )}
    </button>
  );
}

export function Carousel({
  children,
  label = 'Featured carousel',
  index,
  defaultIndex = 0,
  onIndexChange,
  slideSize = 0.78,
  gap = 14,
  slideLabel = defaultSlideLabel,
  autoplay = false,
  interval = 4500,
  showArrows = true,
  showPagination = true,
  showPlayPause = true,
  indicatorColor,
  className,
  slideClassName,
}: CarouselProps) {
  const reducedMotion = useHydratedReducedMotion();
  const slides = useMemo(() => React.Children.toArray(children), [children]);
  const count = slides.length;
  const maxIndex = Math.max(0, count - 1);

  const isControlled = index !== undefined;
  const [uncontrolledIndex, setUncontrolledIndex] = useState<number>(() =>
    count > 0 ? clamp(Math.round(defaultIndex), 0, maxIndex) : 0,
  );
  const currentIndex =
    count > 0
      ? clamp(
          Math.round(isControlled ? index : uncontrolledIndex),
          0,
          maxIndex,
        )
      : 0;

  // Keep uncontrolled index in bounds when children dynamically shrink
  useEffect(() => {
    if (!isControlled && uncontrolledIndex > maxIndex) {
      setUncontrolledIndex(maxIndex);
    }
  }, [isControlled, maxIndex, uncontrolledIndex]);

  const [viewportWidth, setViewportWidth] = useState<number>(0);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [isFocused, setIsFocused] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isDocHidden, setIsDocHidden] = useState<boolean>(false);
  const [isInView, setIsInView] = useState<boolean>(true);
  const [userPaused, setUserPaused] = useState<boolean>(false);
  const [announcement, setAnnouncement] = useState<string>('');
  const [snapRevision, setSnapRevision] = useState<number>(0);

  const rootRef = useRef<HTMLElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const safeGap = clamp(Number.isFinite(gap) ? gap : 14, 0, 48);
  const safeInterval = Math.max(
    1500,
    Number.isFinite(interval) ? interval : 4500,
  );

  const measured = viewportWidth > 0;
  const slideWidth = useMemo(() => {
    if (!measured) return 0;
    const rawSize = Number.isFinite(slideSize) ? slideSize : 0.78;
    const minSlide = Math.min(120, viewportWidth);
    if (rawSize <= 1) {
      const ratio = clamp(rawSize, 0.45, 1);
      return Math.max(minSlide, Math.round(viewportWidth * ratio));
    }
    return Math.round(clamp(rawSize, minSlide, viewportWidth));
  }, [measured, slideSize, viewportWidth]);

  const slideSizePercent = useMemo(() => {
    const rawSize = Number.isFinite(slideSize) ? slideSize : 0.78;
    return rawSize <= 1 ? clamp(rawSize, 0.45, 1) * 100 : 78;
  }, [slideSize]);

  const stride = Math.max(1, slideWidth + safeGap);
  const centerOffset = measured ? (viewportWidth - slideWidth) / 2 : 0;

  const progress = useMotionValue(currentIndex);
  const autoplayProgress = useMotionValue(0);
  const centerOffsetMv = useMotionValue(centerOffset);
  const strideMv = useMotionValue(stride);

  useLayoutEffect(() => {
    centerOffsetMv.set(centerOffset);
    strideMv.set(stride);
  }, [centerOffset, centerOffsetMv, stride, strideMv]);

  const trackX = useTransform(
    [progress, centerOffsetMv, strideMv],
    ([p, offset, step]: number[]) => offset - p * step,
  );

  const springAnimRef = useRef<ReturnType<typeof animate> | null>(null);
  const releaseVelocityRef = useRef<number>(0);
  const wheelActiveRef = useRef<boolean>(false);
  const wheelTimerRef = useRef<number | null>(null);
  const wheelCooldownUntilRef = useRef<number>(0);
  const lastWheelAbsXRef = useRef<number>(0);
  const slideLabelRef = useRef(slideLabel);
  slideLabelRef.current = slideLabel;

  const stopSpring = useCallback(() => {
    if (springAnimRef.current) {
      springAnimRef.current.stop();
      springAnimRef.current = null;
    }
  }, []);

  // Measure viewport width synchronously before paint and observe resizes
  useLayoutEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setViewportWidth(w);
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [count]);

  // Pause autoplay when tab is hidden
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibility = () => setIsDocHidden(document.hidden);
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Pause autoplay when carousel is offscreen
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsInView(entry.isIntersecting && entry.intersectionRatio >= 0.2);
        }
      },
      { threshold: [0, 0.2, 0.5] },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [count]);

  // Spring track to `currentIndex` whenever index changes or a drag/wheel gesture snaps
  useEffect(() => {
    if (isDragging || wheelActiveRef.current) return;
    stopSpring();
    const target = clamp(currentIndex, 0, maxIndex);
    if (reducedMotion) {
      progress.jump(target);
      releaseVelocityRef.current = 0;
      return;
    }
    const velocity = releaseVelocityRef.current;
    releaseVelocityRef.current = 0;
    springAnimRef.current = animate(progress, target, {
      type: 'spring',
      stiffness: 340,
      damping: 32,
      mass: 0.85,
      velocity,
    });
    return stopSpring;
  }, [
    currentIndex,
    isDragging,
    maxIndex,
    progress,
    reducedMotion,
    snapRevision,
    stopSpring,
  ]);

  const commitIndex = useCallback(
    (next: number, options: { announce?: boolean } = {}) => {
      if (count === 0) return;
      const clamped = clamp(Math.round(next), 0, maxIndex);
      if (clamped !== currentIndex) {
        if (!isControlled) {
          setUncontrolledIndex(clamped);
        }
        onIndexChange?.(clamped);
        if (options.announce) {
          setAnnouncement(slideLabelRef.current(clamped, count));
        }
      }
      autoplayProgress.jump(0);
      setSnapRevision((r) => r + 1);
    },
    [
      autoplayProgress,
      count,
      currentIndex,
      isControlled,
      maxIndex,
      onIndexChange,
    ],
  );

  // Autoplay RAF progress loop (pauses on hover, focus, drag, hidden, offscreen, user pause, or reduced motion)
  const autoplayActive =
    autoplay &&
    count > 1 &&
    !reducedMotion &&
    !userPaused &&
    !isHovered &&
    !isFocused &&
    !isDragging &&
    !isDocHidden &&
    isInView;

  useEffect(() => {
    if (!autoplay || count <= 1 || reducedMotion) {
      autoplayProgress.jump(0);
      return;
    }
    if (!autoplayActive) return;

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(100, Math.max(0, now - lastTs));
      lastTs = now;
      const nextRatio = autoplayProgress.get() + dt / safeInterval;
      if (nextRatio >= 1) {
        autoplayProgress.jump(0);
        const nextIdx = (currentIndex + 1) % count;
        // Autoplay intentionally omits manual screen-reader announcement
        commitIndex(nextIdx, { announce: false });
        return;
      }
      autoplayProgress.set(nextRatio);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    autoplay,
    autoplayActive,
    autoplayProgress,
    commitIndex,
    count,
    currentIndex,
    reducedMotion,
    safeInterval,
  ]);

  // Pointer drag / axis-locked flick / rubber edges / tap-neighbor
  const pointerRef = useRef<{
    id: number;
    startX: number;
    startY: number;
    startProgress: number;
    lastX: number;
    lastTime: number;
    vx: number;
    axis: 'undecided' | 'horizontal' | 'vertical';
    tappedSlideIndex: number | null;
    pointerType: string;
  } | null>(null);

  const finishPointer = useCallback(
    (
      cancelled: boolean,
      target: HTMLDivElement | null,
      pointerId: number,
    ) => {
      const state = pointerRef.current;
      if (!state || state.id !== pointerId) return;

      if (target?.hasPointerCapture?.(pointerId)) {
        try {
          target.releasePointerCapture(pointerId);
        } catch {
          // Ignore already released capture.
        }
      }

      pointerRef.current = null;
      const wasDragging = state.axis === 'horizontal';
      if (wasDragging) {
        setIsDragging(false);
      }

      if (cancelled) {
        releaseVelocityRef.current = 0;
        if (wasDragging || Math.abs(progress.get() - currentIndex) > 0.0005) {
          setSnapRevision((r) => r + 1);
        }
        return;
      }

      // Tap on a neighbor slide centers it
      if (!wasDragging) {
        if (
          state.tappedSlideIndex !== null &&
          state.tappedSlideIndex !== currentIndex
        ) {
          commitIndex(state.tappedSlideIndex, { announce: true });
        } else {
          setSnapRevision((r) => r + 1);
        }
        return;
      }

      const curP = progress.get();
      const slideVelocity = -state.vx / stride;
      releaseVelocityRef.current = clamp(slideVelocity, -6, 6);

      let targetIndex: number;
      if (Math.abs(slideVelocity) > 0.95) {
        const direction = slideVelocity > 0 ? 1 : -1;
        const base =
          direction > 0 ? Math.floor(curP + 0.15) : Math.ceil(curP - 0.15);
        targetIndex = clamp(base + direction, 0, maxIndex);
      } else {
        const projected = curP + clamp(slideVelocity * 0.14, -0.45, 0.45);
        targetIndex = clamp(Math.round(projected), 0, maxIndex);
      }

      commitIndex(targetIndex, { announce: true });
    },
    [commitIndex, currentIndex, maxIndex, progress, stride],
  );

  // Clear undecided pointers if released outside the viewport or window
  useEffect(() => {
    if (count <= 1 || typeof window === 'undefined') return;

    const onWindowPointerEnd = (event: PointerEvent) => {
      if (pointerRef.current?.id === event.pointerId) {
        finishPointer(true, viewportRef.current, event.pointerId);
      }
    };
    const onWindowBlur = () => {
      const state = pointerRef.current;
      if (state) {
        finishPointer(true, viewportRef.current, state.id);
      }
    };

    window.addEventListener('pointerup', onWindowPointerEnd);
    window.addEventListener('pointercancel', onWindowPointerEnd);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.removeEventListener('pointerup', onWindowPointerEnd);
      window.removeEventListener('pointercancel', onWindowPointerEnd);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [count, finishPointer]);

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (count <= 1) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;

      if (pointerRef.current !== null) {
        if (pointerRef.current.pointerType === 'mouse') {
          finishPointer(true, event.currentTarget, pointerRef.current.id);
        } else {
          return;
        }
      }

      const targetEl = event.target as HTMLElement | null;
      const slideEl = targetEl?.closest<HTMLElement>(
        '[data-carousel-slide-index]',
      );
      const tappedIndex = slideEl
        ? Number(slideEl.dataset.carouselSlideIndex)
        : null;

      // Let interactive controls inside the active slide handle their own clicks
      if (
        tappedIndex === currentIndex &&
        targetEl?.closest(
          'button, a, input, select, textarea, [role="button"], [contenteditable="true"]',
        )
      ) {
        return;
      }

      stopSpring();
      pointerRef.current = {
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startProgress: progress.get(),
        lastX: event.clientX,
        lastTime: performance.now(),
        vx: 0,
        axis: 'undecided',
        tappedSlideIndex:
          tappedIndex !== null && Number.isFinite(tappedIndex)
            ? tappedIndex
            : null,
        pointerType: event.pointerType,
      };
    },
    [count, currentIndex, finishPointer, progress, stopSpring],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const state = pointerRef.current;
      if (!state || state.id !== event.pointerId) return;

      const dx = event.clientX - state.startX;
      const dy = event.clientY - state.startY;

      if (state.axis === 'undecided') {
        if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy) * 1.1) {
          state.axis = 'horizontal';
          setIsDragging(true);
          try {
            event.currentTarget.setPointerCapture(event.pointerId);
          } catch {
            // Ignore capture errors on unsupported devices.
          }
        } else if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) {
          state.axis = 'vertical';
          finishPointer(true, event.currentTarget, event.pointerId);
          return;
        } else {
          return;
        }
      }

      if (state.axis !== 'horizontal') return;

      const now = performance.now();
      const dt = Math.max(8, now - state.lastTime);
      const instantVx = ((event.clientX - state.lastX) / dt) * 1000;
      state.vx = state.vx * 0.45 + instantVx * 0.55;
      state.lastX = event.clientX;
      state.lastTime = now;

      const rawProgress = state.startProgress - dx / stride;
      const bounded =
        rawProgress < 0
          ? -rubberBand(-rawProgress, 0.36)
          : rawProgress > maxIndex
            ? maxIndex + rubberBand(rawProgress - maxIndex, 0.36)
            : rawProgress;

      progress.set(bounded);
    },
    [finishPointer, maxIndex, progress, stride],
  );

  // Trackpad horizontal swipe keeps vertical page scrolling completely native
  useEffect(() => {
    const el = viewportRef.current;
    if (!el || count <= 1) return;

    const onWheel = (event: WheelEvent) => {
      const absX = Math.abs(event.deltaX);
      const absY = Math.abs(event.deltaY);

      // Ignore vertical scroll completely so page scroll stays untouched
      if (absX <= absY * 1.15 || absX < 1) return;

      event.preventDefault();

      const now = performance.now();
      const isFreshImpulse = absX > lastWheelAbsXRef.current * 1.45 + 6;
      lastWheelAbsXRef.current = absX;

      if (now < wheelCooldownUntilRef.current && !isFreshImpulse) {
        return;
      }

      stopSpring();
      wheelActiveRef.current = true;

      const curP = progress.get();
      const deltaSlides = event.deltaX / stride;
      const nextRaw = curP + deltaSlides;
      const bounded =
        nextRaw < 0
          ? -rubberBand(-nextRaw, 0.3)
          : nextRaw > maxIndex
            ? maxIndex + rubberBand(nextRaw - maxIndex, 0.3)
            : nextRaw;
      progress.set(bounded);

      if (wheelTimerRef.current !== null) {
        window.clearTimeout(wheelTimerRef.current);
      }
      wheelTimerRef.current = window.setTimeout(() => {
        wheelTimerRef.current = null;
        wheelActiveRef.current = false;
        const settledP = progress.get();
        const snapped = clamp(Math.round(settledP), 0, maxIndex);
        wheelCooldownUntilRef.current = performance.now() + 240;
        commitIndex(snapped, { announce: true });
      }, 110);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
      if (wheelTimerRef.current !== null) {
        window.clearTimeout(wheelTimerRef.current);
        wheelTimerRef.current = null;
      }
      wheelActiveRef.current = false;
    };
  }, [commitIndex, count, maxIndex, progress, stopSpring, stride]);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLElement>) => {
      if (count <= 1) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        commitIndex(currentIndex + 1, { announce: true });
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        commitIndex(currentIndex - 1, { announce: true });
      } else if (event.key === 'Home') {
        event.preventDefault();
        commitIndex(0, { announce: true });
      } else if (event.key === 'End') {
        event.preventDefault();
        commitIndex(maxIndex, { announce: true });
      }
    },
    [commitIndex, count, currentIndex, maxIndex],
  );

  if (count === 0) return null;

  const canPrev = currentIndex > 0;
  const canNext = currentIndex < maxIndex;

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <section
      ref={rootRef}
      aria-roledescription="carousel"
      aria-label={label}
      onKeyDown={handleKeyDown}
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
      onFocus={() => setIsFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsFocused(false);
        }
      }}
      className={cx('relative flex w-full min-w-0 flex-col select-none', className)}
    >
      {/* Manual navigation polite announcement only (silent during autoplay) */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* Main slide viewport */}
      <div className="relative w-full min-w-0">
        <div
          ref={viewportRef}
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          aria-label={`${label} track. Use left and right arrow keys to navigate slides.`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(e) => finishPointer(false, e.currentTarget, e.pointerId)}
          onPointerCancel={(e) =>
            finishPointer(true, e.currentTarget, e.pointerId)
          }
          onPointerLeave={(e) => {
            const state = pointerRef.current;
            if (
              state &&
              state.id === e.pointerId &&
              state.axis === 'undecided' &&
              state.pointerType !== 'touch'
            ) {
              finishPointer(true, e.currentTarget, e.pointerId);
            }
          }}
          onLostPointerCapture={(e) => {
            if (
              e.target === e.currentTarget &&
              pointerRef.current?.id === e.pointerId
            ) {
              finishPointer(true, e.currentTarget, e.pointerId);
            }
          }}
          style={{
            touchAction: 'pan-y',
            WebkitTapHighlightColor: 'transparent',
          }}
          className={cx(
            'relative w-full overflow-hidden rounded-[22px] py-3 outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent dark:focus-visible:ring-white',
            count > 1
              ? isDragging
                ? 'cursor-grabbing'
                : 'cursor-grab'
              : 'cursor-default',
          )}
        >
          <motion.div
            style={
              measured
                ? { x: trackX }
                : {
                    transform: `translateX(calc(50% - ${slideSizePercent / 2}% - ${currentIndex} * (${slideSizePercent}% + ${safeGap}px)))`,
                  }
            }
            className="flex w-full items-stretch will-change-transform"
          >
            {slides.map((child, idx) => (
              <CarouselSlideItem
                key={
                  React.isValidElement(child) && child.key !== null
                    ? String(child.key)
                    : `carousel-slide-${idx}`
                }
                slideIndex={idx}
                isActive={idx === currentIndex}
                progress={progress}
                slideWidth={slideWidth}
                slideSizePercent={slideSizePercent}
                measured={measured}
                gap={safeGap}
                ariaLabel={slideLabel(idx, count)}
                reducedMotion={reducedMotion}
                slideClassName={slideClassName}
              >
                {child}
              </CarouselSlideItem>
            ))}
          </motion.div>
        </div>

        {/* Floating edge navigation arrows */}
        {showArrows && count > 1 ? (
          <>
            <button
              type="button"
              disabled={!canPrev}
              aria-label="Previous slide"
              onClick={() =>
                commitIndex(currentIndex - 1, { announce: true })
              }
              className="absolute top-1/2 left-2.5 z-30 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur-md transition-[opacity,transform,background-color] hover:bg-black/65 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 disabled:pointer-events-none disabled:opacity-0 dark:border-white/20 dark:bg-black/60 dark:hover:bg-black/80 dark:focus-visible:outline-white"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={!canNext}
              aria-label="Next slide"
              onClick={() =>
                commitIndex(currentIndex + 1, { announce: true })
              }
              className="absolute top-1/2 right-2.5 z-30 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur-md transition-[opacity,transform,background-color] hover:bg-black/65 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 disabled:pointer-events-none disabled:opacity-0 dark:border-white/20 dark:bg-black/60 dark:hover:bg-black/80 dark:focus-visible:outline-white"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        ) : null}
      </div>

      {/* Bottom pagination & optional autoplay progress control */}
      {(showPagination || (autoplay && showPlayPause)) && count > 1 ? (
        <div className="mt-1.5 flex items-center justify-center gap-3 px-2">
          {showPagination ? (
            <WormPagination
              count={count}
              currentIndex={currentIndex}
              progress={progress}
              indicatorColor={indicatorColor}
              slideLabel={slideLabel}
              onSelect={(idx) => commitIndex(idx, { announce: true })}
            />
          ) : null}

          {autoplay && showPlayPause ? (
            <AutoplayControl
              paused={userPaused}
              disabledByReducedMotion={reducedMotion}
              progressRatio={autoplayProgress}
              indicatorColor={indicatorColor}
              onToggle={() => setUserPaused((p) => !p)}
            />
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
