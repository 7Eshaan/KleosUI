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
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';

export interface ScrollRevealItem {
  id?: string;
  src: string;
  alt: string;
  title: string;
  caption?: string;
  eyebrow?: string;
  objectPosition?: string;
}

export type ScrollRevealMode = 'container' | 'window' | 'controlled';

export interface ScrollRevealProps {
  /** Ordered sequence of landscape scenes scrubbed bottom-up as progress advances. */
  items: ScrollRevealItem[];
  /**
   * Scroll driver mode:
   * - `'container'` renders a bounded scrollable viewport with a sticky cinema frame.
   * - `'window'` creates a page-height sticky runway driven by window scroll.
   * - `'controlled'` renders a fixed-height viewport without an internal scrollbar.
   */
  mode?: ScrollRevealMode;
  /** Controlled normalized progress from 0 (first scene) to 1 (last scene). */
  progress?: number;
  /** Initial normalized progress from 0 to 1 when uncontrolled. */
  defaultProgress?: number;
  /** Fired whenever normalized scroll or scrub progress changes (0 to 1). */
  onProgressChange?: (progress: number) => void;
  /** Fired when the active scene index crosses into a new scene. */
  onActiveIndexChange?: (index: number) => void;
  /** Viewport height in pixels or any valid CSS length. */
  height?: number | string;
  /** Scroll distance in pixels per scene transition in container or window mode. */
  scrollPerScene?: number;
  /** Highlight and exposure bloom intensity on entering scenes (0 to 1). */
  bloom?: number;
  /** Depth recession intensity on outgoing scenes (0 to 1). */
  depth?: number;
  /** Spring smoothing for scrub response (0 = immediate, 1 = soft cinematic glide). */
  smoothing?: number;
  /** Corner radius of the viewport frame in pixels. */
  radius?: number;
  /** Show slim vertical progress ticks along the right edge. */
  showTicks?: boolean;
  /** Show editorial caption and numeric index overlay. */
  showCaptions?: boolean;
  /** Optional custom hex color for the active progress tick and rising seam highlight. */
  accentColor?: string;
  /** Optional custom hex color for the recessed stage backdrop behind receding scenes. */
  backdropColor?: string;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function formatSceneNumber(index: number): string {
  return String(index + 1).padStart(2, '0');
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

interface SceneLayerProps {
  item: ScrollRevealItem;
  index: number;
  count: number;
  progress: MotionValue<number>;
  bloom: MotionValue<number>;
  depth: MotionValue<number>;
  reducedMv: MotionValue<number>;
  accentColor: string;
  reducedMotion: boolean;
}

function ScrollRevealSceneLayer({
  item,
  index,
  count,
  progress,
  bloom,
  depth,
  reducedMv,
  accentColor,
  reducedMotion,
}: SceneLayerProps) {
  const transitions = Math.max(1, count - 1);
  const isFirst = index === 0;
  const isLast = index === count - 1;

  // Local entering progress t in [0, 1] for scenes after the first
  const enterT = useTransform(progress, (p) => {
    if (isFirst) return 1;
    const scaled = clamp(p, 0, 1) * transitions;
    return clamp(scaled - (index - 1), 0, 1);
  });

  // Local outgoing progress u in [0, 1] for scenes before the last
  const exitU = useTransform(progress, (p) => {
    if (isLast) return 0;
    const scaled = clamp(p, 0, 1) * transitions;
    return clamp(scaled - index, 0, 1);
  });

  // Bottom-up clip inset: 100% (clipped away) -> 0% (fully revealed); 'none' clears any stale SSR clip
  const topClipPct = useTransform([enterT, reducedMv], ([t, rm]: number[]) => {
    if (isFirst || rm > 0.5) return 0;
    return (1 - t) * 100;
  });
  const clipPath = useTransform([topClipPct, reducedMv], ([pct, rm]: number[]) => {
    if (isFirst || rm > 0.5) return 'none';
    return `inset(${pct}% 0% 0% 0%)`;
  });

  // Layer opacity: keep off-stage scenes hidden; crossfade cleanly under reduced motion
  const layerOpacity = useTransform(
    [enterT, exitU, reducedMv],
    ([t, u, rm]: number[]) => {
      if (rm > 0.5) {
        if (!isFirst && t <= 0.001) return 0;
        if (!isLast && u >= 0.999) return 0;
        return isFirst ? 1 : t;
      }
      if (!isFirst && t <= 0.001) return 0;
      if (!isLast && u >= 0.999) return 0;
      return 1;
    },
  );

  // Image scale: subtle entrance settle + receding depth sink on exit
  const imageScale = useTransform(
    [enterT, exitU, depth, reducedMv],
    ([t, u, d, rm]: number[]) => {
      if (rm > 0.5) return 1;
      const enterBoost = isFirst ? 0 : (1 - t) * 0.048;
      const exitSink = isLast ? 0 : u * d * 0.095;
      return 1 + enterBoost - exitSink;
    },
  );

  // Vertical parallax: gentle rise on enter + sink into background on exit
  const imageY = useTransform(
    [enterT, exitU, depth, reducedMv],
    ([t, u, d, rm]: number[]) => {
      if (rm > 0.5) return 0;
      const enterShift = isFirst ? 0 : (1 - t) * 18;
      const exitShift = isLast ? 0 : -u * d * 18;
      return enterShift + exitShift;
    },
  );

  // Slight exposure/highlight bloom on entering image, soft darkening as outgoing recedes
  const brightness = useTransform(
    [enterT, exitU, bloom, depth, reducedMv],
    ([t, u, b, d, rm]: number[]) => {
      if (rm > 0.5) return 1;
      const flare =
        isFirst || t <= 0.001 || t >= 0.999
          ? 0
          : Math.sin(t * Math.PI) * (1 - t * 0.24);
      const dim = isLast ? 0 : u * d * 0.42;
      return clamp(1 + flare * b * 0.34 - dim, 0.45, 1.45);
    },
  );

  const contrast = useTransform(
    [enterT, bloom, reducedMv],
    ([t, b, rm]: number[]) => {
      if (rm > 0.5 || isFirst || t <= 0.001 || t >= 0.999) return 1;
      const flare = Math.sin(t * Math.PI) * (1 - t * 0.24);
      return 1 + flare * b * 0.08;
    },
  );

  const saturate = useTransform(
    [enterT, exitU, bloom, depth, reducedMv],
    ([t, u, b, d, rm]: number[]) => {
      if (rm > 0.5) return 1;
      const flare =
        isFirst || t <= 0.001 || t >= 0.999
          ? 0
          : Math.sin(t * Math.PI) * (1 - t * 0.24);
      const desat = isLast ? 0 : u * d * 0.16;
      return clamp(1 + flare * b * 0.12 - desat, 0.75, 1.25);
    },
  );

  const imageFilter = useTransform(
    [brightness, contrast, saturate, reducedMv],
    ([b, c, s, rm]: number[]) => {
      if (rm > 0.5) return 'none';
      return `brightness(${b}) contrast(${c}) saturate(${s})`;
    },
  );

  // Depth shadow veil that deepens over the outgoing frame
  const exitScrimOpacity = useTransform(
    [exitU, depth, reducedMv],
    ([u, d, rm]: number[]) => {
      if (rm > 0.5 || isLast) return 0;
      return u * d * 0.54;
    },
  );

  // Soft exposure halo riding along the rising bottom-up clip boundary
  const seamOpacity = useTransform(
    [enterT, bloom, reducedMv],
    ([t, b, rm]: number[]) => {
      if (rm > 0.5 || isFirst || b <= 0.01) return 0;
      if (t <= 0.015 || t >= 0.985) return 0;
      return Math.sin(t * Math.PI) * b * 0.72;
    },
  );

  const seamTop = useMotionTemplate`${topClipPct}%`;

  return (
    <motion.div
      aria-hidden="true"
      style={{
        zIndex: index + 1,
        clipPath,
        opacity: layerOpacity,
      }}
      className="pointer-events-none absolute inset-0 overflow-hidden will-change-[clip-path,opacity]"
    >
      <motion.img
        src={item.src}
        alt={item.alt}
        draggable={false}
        style={{
          scale: imageScale,
          y: imageY,
          filter: imageFilter,
          objectPosition: item.objectPosition ?? 'center',
        }}
        className="h-full w-full object-cover will-change-transform"
      />

      {/* Outgoing depth darkening veil */}
      {!isLast ? (
        <motion.div
          style={{ opacity: exitScrimOpacity }}
          className="pointer-events-none absolute inset-0 bg-black"
        />
      ) : null}

      {/* Luminous exposure bloom along the rising bottom-up clip edge */}
      {!isFirst && !reducedMotion ? (
        <motion.div
          style={{
            top: seamTop,
            opacity: seamOpacity,
          }}
          className="pointer-events-none absolute inset-x-0"
        >
          <div
            className="h-[1px] w-full"
            style={{
              backgroundColor: accentColor,
              boxShadow: `0 0 14px 1px ${accentColor}`,
            }}
          />
          <div
            className="h-10 w-full opacity-35"
            style={{
              backgroundColor: accentColor,
              WebkitMaskImage:
                'linear-gradient(to bottom, rgba(0, 0, 0, 1) 0%, rgba(0, 0, 0, 0) 100%)',
              maskImage:
                'linear-gradient(to bottom, rgba(0, 0, 0, 1) 0%, rgba(0, 0, 0, 0) 100%)',
              mixBlendMode: 'screen',
            }}
          />
        </motion.div>
      ) : null}
    </motion.div>
  );
}

interface SubTickProps {
  position: number;
  progress: MotionValue<number>;
  accentColor: string;
}

function ProgressSubTick({ position, progress, accentColor }: SubTickProps) {
  const opacity = useTransform(progress, (p) => {
    const dist = Math.abs(p - position);
    return dist < 0.08 ? 0.9 : dist < 0.18 ? 0.5 : 0.24;
  });

  const scaleX = useTransform(progress, (p) => {
    const dist = Math.abs(p - position);
    return dist < 0.08 ? 1.45 : 1;
  });

  return (
    <motion.span
      aria-hidden="true"
      style={{
        opacity,
        scaleX,
        backgroundColor: accentColor,
        transformOrigin: 'right center',
      }}
      className="block h-[1px] w-[6px] rounded-full"
    />
  );
}

export function ScrollReveal({
  items,
  mode = 'container',
  progress,
  defaultProgress = 0,
  onProgressChange,
  onActiveIndexChange,
  height = 360,
  scrollPerScene = 300,
  bloom = 0.5,
  depth = 0.68,
  smoothing = 0.55,
  radius = 18,
  showTicks = true,
  showCaptions = true,
  accentColor,
  backdropColor,
  className = '',
  style,
  ariaLabel = 'Cinematic scroll reveal gallery',
}: ScrollRevealProps) {
  const reducedMotion = useHydratedReducedMotion();
  const componentId = useId();
  const count = items.length;
  const transitions = Math.max(1, count - 1);
  const isControlled = progress !== undefined;

  const safeBloom = clamp(Number.isFinite(bloom) ? bloom : 0.5, 0, 1);
  const safeDepth = clamp(Number.isFinite(depth) ? depth : 0.68, 0, 1);
  const safeSmoothing = clamp(
    Number.isFinite(smoothing) ? smoothing : 0.55,
    0,
    1,
  );
  const safeRadius = clamp(Number.isFinite(radius) ? radius : 18, 0, 40);
  const safeScrollPerScene = clamp(
    Number.isFinite(scrollPerScene) ? scrollPerScene : 300,
    120,
    900,
  );
  const resolvedAccent = accentColor ?? '#ffffff';
  const resolvedBackdrop = backdropColor ?? '#0a0a0a';
  const resolvedHeight = typeof height === 'number' ? `${height}px` : height;

  const initialNormalized = clamp(
    Number.isFinite(isControlled ? progress : defaultProgress)
      ? (isControlled ? progress : defaultProgress)
      : 0,
    0,
    1,
  );

  const [uncontrolledProgress, setUncontrolledProgress] =
    useState<number>(initialNormalized);
  const currentProgress = clamp(
    isControlled ? progress : uncontrolledProgress,
    0,
    1,
  );

  const [activeIndex, setActiveIndex] = useState<number>(() =>
    count > 1 ? Math.round(initialNormalized * (count - 1)) : 0,
  );
  const [hasScrolled, setHasScrolled] = useState<boolean>(
    initialNormalized > 0.03,
  );
  const [measuredViewportHeight, setMeasuredViewportHeight] = useState<number>(
    typeof height === 'number' ? height : 360,
  );

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const windowRunwayRef = useRef<HTMLDivElement | null>(null);
  const stickyFrameRef = useRef<HTMLDivElement | null>(null);
  const lastActiveIndexRef = useRef<number>(activeIndex);
  const lastNativeProgressRef = useRef<number>(-1);
  const syncingScrollRef = useRef<boolean>(false);
  const syncReleaseRafRef = useRef<number | null>(null);

  const targetProgress = useMotionValue<number>(initialNormalized);
  const bloomMv = useMotionValue<number>(safeBloom);
  const depthMv = useMotionValue<number>(safeDepth);
  const reducedMv = useMotionValue<number>(reducedMotion ? 1 : 0);

  useEffect(() => {
    bloomMv.set(safeBloom);
  }, [bloomMv, safeBloom]);

  useEffect(() => {
    depthMv.set(safeDepth);
  }, [depthMv, safeDepth]);

  useEffect(() => {
    reducedMv.set(reducedMotion ? 1 : 0);
  }, [reducedMv, reducedMotion]);

  const springConfig = useMemo(() => {
    if (reducedMotion || safeSmoothing <= 0.02) {
      return { stiffness: 1200, damping: 80, mass: 0.2 };
    }
    return {
      stiffness: lerp(520, 145, safeSmoothing),
      damping: lerp(42, 24, safeSmoothing),
      mass: lerp(0.45, 0.92, safeSmoothing),
    };
  }, [reducedMotion, safeSmoothing]);

  const smoothProgress = useSpring(targetProgress, springConfig);
  const activeMotionProgress = smoothProgress;

  // Keep active index & scroll hint synchronized with progress changes
  const updateDerivedState = useCallback(
    (nextProgress: number) => {
      if (count <= 0) return;
      const nextIdx =
        count > 1 ? clamp(Math.round(nextProgress * (count - 1)), 0, count - 1) : 0;
      if (nextIdx !== lastActiveIndexRef.current) {
        lastActiveIndexRef.current = nextIdx;
        setActiveIndex(nextIdx);
        onActiveIndexChange?.(nextIdx);
      }
      setHasScrolled(nextProgress > 0.03);
    },
    [count, onActiveIndexChange],
  );

  const emitProgress = useCallback(
    (next: number, fromNativeScroll: boolean) => {
      const clamped = clamp(next, 0, 1);
      if (fromNativeScroll) {
        lastNativeProgressRef.current = clamped;
      }
      targetProgress.set(clamped);
      if (reducedMotion || safeSmoothing <= 0.02) {
        smoothProgress.jump(clamped);
      }
      if (!isControlled) {
        setUncontrolledProgress(clamped);
      }
      updateDerivedState(clamped);
      onProgressChange?.(clamped);
    },
    [
      isControlled,
      onProgressChange,
      reducedMotion,
      safeSmoothing,
      smoothProgress,
      targetProgress,
      updateDerivedState,
    ],
  );

  // Sync programmatic / controlled progress updates to motion value and scroll position
  useEffect(() => {
    const clamped = clamp(currentProgress, 0, 1);
    targetProgress.set(clamped);
    if (reducedMotion || safeSmoothing <= 0.02) {
      smoothProgress.jump(clamped);
    }
    updateDerivedState(clamped);

    if (mode !== 'container') return;
    const container = scrollContainerRef.current;
    if (!container) return;

    // Avoid echoing back scrollTop if this progress just arrived from native scrolling
    if (Math.abs(clamped - lastNativeProgressRef.current) < 0.0008) {
      return;
    }

    const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
    if (maxScroll <= 0) return;

    const desiredTop = clamped * maxScroll;
    if (Math.abs(container.scrollTop - desiredTop) > 1) {
      syncingScrollRef.current = true;
      lastNativeProgressRef.current = clamped;
      container.scrollTop = desiredTop;
      if (syncReleaseRafRef.current !== null) {
        cancelAnimationFrame(syncReleaseRafRef.current);
      }
      syncReleaseRafRef.current = requestAnimationFrame(() => {
        syncingScrollRef.current = false;
        syncReleaseRafRef.current = null;
      });
    }
  }, [
    currentProgress,
    measuredViewportHeight,
    mode,
    reducedMotion,
    safeScrollPerScene,
    safeSmoothing,
    smoothProgress,
    targetProgress,
    updateDerivedState,
  ]);

  // Measure bounded scroll container height for sticky viewport accuracy
  useEffect(() => {
    if (mode !== 'container') return;
    const el = scrollContainerRef.current;
    if (!el) return;

    const updateSize = () => {
      const h = el.clientHeight;
      if (h > 0) setMeasuredViewportHeight(h);
    };
    updateSize();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [mode, height]);

  // Native scroll listener for bounded container mode
  useEffect(() => {
    if (mode !== 'container') return;
    const el = scrollContainerRef.current;
    if (!el) return;

    let rafId: number | null = null;
    const readScroll = () => {
      rafId = null;
      if (syncingScrollRef.current) return;
      const maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
      const next = clamp(el.scrollTop / maxScroll, 0, 1);
      emitProgress(next, true);
    };

    const handleScroll = () => {
      if (syncingScrollRef.current) return;
      if (rafId === null) {
        rafId = requestAnimationFrame(readScroll);
      }
    };

    el.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', handleScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [emitProgress, mode]);

  // Native scroll listener for full-page sticky window mode
  useEffect(() => {
    if (mode !== 'window' || typeof window === 'undefined') return;

    let rafId: number | null = null;
    const readWindowScroll = () => {
      rafId = null;
      const runway = windowRunwayRef.current;
      const sticky = stickyFrameRef.current;
      if (!runway || !sticky) return;

      const rect = runway.getBoundingClientRect();
      const scrollable = Math.max(1, runway.offsetHeight - sticky.offsetHeight);
      const next = clamp(-rect.top / scrollable, 0, 1);
      emitProgress(next, true);
    };

    const handleScrollOrResize = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(readWindowScroll);
      }
    };

    readWindowScroll();
    window.addEventListener('scroll', handleScrollOrResize, { passive: true });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize);
      window.removeEventListener('resize', handleScrollOrResize);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [emitProgress, mode]);

  // Clean up any pending sync release frame on unmount
  useEffect(() => {
    return () => {
      if (syncReleaseRafRef.current !== null) {
        cancelAnimationFrame(syncReleaseRafRef.current);
      }
    };
  }, []);

  const jumpToProgress = useCallback(
    (target: number) => {
      const clamped = clamp(target, 0, 1);
      if (mode === 'window' && typeof window !== 'undefined') {
        const runway = windowRunwayRef.current;
        const sticky = stickyFrameRef.current;
        if (runway && sticky) {
          const runwayTop = runway.getBoundingClientRect().top + window.scrollY;
          const scrollable = Math.max(
            1,
            runway.offsetHeight - sticky.offsetHeight,
          );
          window.scrollTo({
            top: runwayTop + clamped * scrollable,
            behavior: reducedMotion ? 'auto' : 'smooth',
          });
        }
        emitProgress(clamped, false);
        return;
      }

      if (mode === 'container') {
        const el = scrollContainerRef.current;
        if (el) {
          const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
          syncingScrollRef.current = true;
          lastNativeProgressRef.current = clamped;
          el.scrollTop = clamped * maxScroll;
          if (syncReleaseRafRef.current !== null) {
            cancelAnimationFrame(syncReleaseRafRef.current);
          }
          syncReleaseRafRef.current = requestAnimationFrame(() => {
            syncingScrollRef.current = false;
            syncReleaseRafRef.current = null;
          });
        }
      }

      emitProgress(clamped, false);
    },
    [emitProgress, mode, reducedMotion],
  );

  const jumpToScene = useCallback(
    (index: number) => {
      if (count <= 1) return;
      const clampedIdx = clamp(index, 0, count - 1);
      jumpToProgress(clampedIdx / (count - 1));
    },
    [count, jumpToProgress],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (count <= 1) return;
      const step = 1 / (count - 1);
      switch (event.key) {
        case 'ArrowDown':
        case 'ArrowRight':
        case 'PageDown': {
          event.preventDefault();
          const nextScene = Math.min(count - 1, activeIndex + 1);
          jumpToScene(nextScene);
          break;
        }
        case 'ArrowUp':
        case 'ArrowLeft':
        case 'PageUp': {
          event.preventDefault();
          const prevScene = Math.max(0, activeIndex - 1);
          jumpToScene(prevScene);
          break;
        }
        case 'Home': {
          event.preventDefault();
          jumpToProgress(0);
          break;
        }
        case 'End': {
          event.preventDefault();
          jumpToProgress(1);
          break;
        }
        case '+':
        case '=': {
          event.preventDefault();
          jumpToProgress(currentProgress + step * 0.35);
          break;
        }
        case '-': {
          event.preventDefault();
          jumpToProgress(currentProgress - step * 0.35);
          break;
        }
        default:
          break;
      }
    },
    [activeIndex, count, currentProgress, jumpToProgress, jumpToScene],
  );

  // Continuous hairline progress indicator height for the top-left index badge
  const railScaleY = useTransform(activeMotionProgress, (p) =>
    clamp(p, 0, 1),
  );

  if (count === 0) {
    return null;
  }

  const activeItem = items[activeIndex] ?? items[0];
  const scrollTravel = Math.max(0, count - 1) * safeScrollPerScene;

  const viewportContent = (
    <div
      ref={stickyFrameRef}
      style={{
        height:
          mode === 'container'
            ? `${measuredViewportHeight}px`
            : resolvedHeight,
        backgroundColor: resolvedBackdrop,
        borderRadius: mode === 'window' ? `${safeRadius}px` : undefined,
      }}
      className={
        mode === 'controlled'
          ? 'relative w-full overflow-hidden'
          : 'sticky top-0 w-full overflow-hidden'
      }
    >
      {/* Stacked bottom-up clipping photographic scenes */}
      {items.map((item, idx) => (
        <ScrollRevealSceneLayer
          key={item.id ?? `${componentId}-scene-${idx}`}
          item={item}
          index={idx}
          count={count}
          progress={activeMotionProgress}
          bloom={bloomMv}
          depth={depthMv}
          reducedMv={reducedMv}
          accentColor={resolvedAccent}
          reducedMotion={reducedMotion}
        />
      ))}

      {/* Subtle architectural vignette & editorial readability gradient */}
      {showCaptions ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[46%] bg-gradient-to-t from-black/78 via-black/32 to-transparent"
        />
      ) : null}

      {/* Top-left numeric scene index & miniature progress filament */}
      {showCaptions ? (
        <div className="pointer-events-none absolute top-3 left-3 z-30 flex items-center gap-2 rounded-full border border-white/15 bg-black/45 px-2.5 py-1 backdrop-blur-md sm:top-3.5 sm:left-3.5">
          <span
            aria-hidden="true"
            className="relative h-2.5 w-[2px] overflow-hidden rounded-full bg-white/25"
          >
            <motion.span
              style={{
                scaleY: railScaleY,
                transformOrigin: 'top center',
                backgroundColor: resolvedAccent,
              }}
              className="absolute inset-0 rounded-full"
            />
          </span>
          <span className="font-mono text-[10.5px] font-medium tracking-[0.12em] tabular-nums text-white">
            {formatSceneNumber(activeIndex)}
            <span className="mx-1 text-white/45">/</span>
            <span className="text-white/70">
              {String(count).padStart(2, '0')}
            </span>
          </span>
        </div>
      ) : null}

      {/* Bottom-left small editorial caption */}
      {showCaptions ? (
        <div className="pointer-events-none absolute right-11 bottom-3 left-3 z-30 min-w-0 sm:right-14 sm:bottom-3.5 sm:left-4">
          <motion.div
            key={`${componentId}-caption-${activeIndex}`}
            initial={reducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
            }
            className="flex min-w-0 flex-col gap-0.5"
          >
            {activeItem.eyebrow ? (
              <span className="font-mono text-[9.5px] font-medium leading-tight tracking-[0.12em] text-white/70 uppercase">
                {activeItem.eyebrow}
              </span>
            ) : null}
            <span className="text-[13.5px] font-medium leading-tight tracking-[-0.02em] text-white sm:text-[15px]">
              {activeItem.title}
            </span>
            {activeItem.caption ? (
              <span className="text-[11px] leading-snug text-white/80 sm:text-[12px]">
                {activeItem.caption}
              </span>
            ) : null}
          </motion.div>
        </div>
      ) : null}

      {/* Quiet scroll cue in scroll modes before interaction */}
      {mode !== 'controlled' && !hasScrolled && count > 1 ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-3 right-3 z-30 hidden items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-2.5 py-1 text-[10px] font-medium tracking-[0.08em] text-white/85 uppercase backdrop-blur-md sm:top-3.5 sm:right-3.5 sm:inline-flex"
        >
          <span>Scroll</span>
          <svg
            width="10"
            height="10"
            viewBox="0 0 10 10"
            fill="none"
            className="shrink-0"
          >
            <path
              d="M5 2v6m0 0L2.5 5.5M5 8l2.5-2.5"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      ) : null}

      {/* Slim vertical vernier progress ticks on the right edge */}
      {showTicks && count > 1 ? (
        <nav
          aria-label="Scene navigation"
          className="absolute top-1/2 right-2.5 z-30 flex -translate-y-1/2 flex-col items-end gap-1 rounded-full border border-white/12 bg-black/35 px-1.5 py-2 backdrop-blur-md sm:right-3"
        >
          {items.map((item, idx) => {
            const isCurrent = idx === activeIndex;
            const scenePos = idx / transitions;
            return (
              <React.Fragment key={item.id ?? `${componentId}-tick-${idx}`}>
                <button
                  type="button"
                  onClick={() => jumpToScene(idx)}
                  aria-label={`Scene ${idx + 1} of ${count}: ${item.title}`}
                  aria-current={isCurrent ? 'step' : undefined}
                  className="group flex h-3.5 cursor-pointer items-center justify-end px-0.5 outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-1 focus-visible:ring-offset-black"
                >
                  <span
                    className="block rounded-full transition-all duration-200 motion-reduce:transition-none"
                    style={{
                      width: isCurrent ? '18px' : '9px',
                      height: isCurrent ? '2.5px' : '1.5px',
                      backgroundColor: isCurrent
                        ? resolvedAccent
                        : 'rgba(255, 255, 255, 0.45)',
                      opacity: isCurrent ? 1 : 0.78,
                    }}
                  />
                </button>
                {idx < count - 1 ? (
                  <div className="flex flex-col items-end gap-1 pr-0.5">
                    <ProgressSubTick
                      position={scenePos + 1 / (transitions * 3)}
                      progress={activeMotionProgress}
                      accentColor={resolvedAccent}
                    />
                    <ProgressSubTick
                      position={scenePos + 2 / (transitions * 3)}
                      progress={activeMotionProgress}
                      accentColor={resolvedAccent}
                    />
                  </div>
                ) : null}
              </React.Fragment>
            );
          })}
        </nav>
      ) : null}

      {/* Inner hairline border */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-40 rounded-[inherit]"
        style={{
          boxShadow: 'inset 0 0 0 1px rgba(255, 255, 255, 0.14)',
        }}
      />

      <output className="sr-only" aria-live="polite">
        Scene {activeIndex + 1} of {count}: {activeItem.title}
      </output>
    </div>
  );

  if (mode === 'window') {
    return (
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
      <div
        ref={windowRunwayRef}
        role="region"
        aria-roledescription="scroll reveal stack"
        aria-label={ariaLabel}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        onKeyDown={handleKeyDown}
        className={`relative w-full select-none outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white dark:focus-visible:ring-offset-black ${className}`}
        style={{
          height: `calc(${resolvedHeight} + ${scrollTravel}px)`,
          ...style,
        }}
      >
        {viewportContent}
      </div>
    );
  }

  if (mode === 'controlled') {
    return (
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
      <div
        role="region"
        aria-roledescription="scroll reveal stack"
        aria-label={ariaLabel}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        onKeyDown={handleKeyDown}
        className={`relative w-full overflow-hidden select-none shadow-[0_14px_34px_-16px_rgba(0,0,0,0.34)] ring-1 ring-black/10 outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:shadow-[0_18px_42px_-16px_rgba(0,0,0,0.72)] dark:ring-white/14 dark:focus-visible:ring-white dark:focus-visible:ring-offset-black ${className}`}
        style={{
          height: resolvedHeight,
          borderRadius: `${safeRadius}px`,
          backgroundColor: resolvedBackdrop,
          touchAction: 'pan-y',
          ...style,
        }}
      >
        {viewportContent}
      </div>
    );
  }

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      ref={scrollContainerRef}
      role="region"
      aria-roledescription="scroll reveal stack"
      aria-label={ariaLabel}
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className={`relative w-full overflow-y-auto overscroll-y-auto select-none shadow-[0_14px_34px_-16px_rgba(0,0,0,0.34)] ring-1 ring-black/10 outline-none [scrollbar-width:thin] focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:shadow-[0_18px_42px_-16px_rgba(0,0,0,0.72)] dark:ring-white/14 dark:focus-visible:ring-white dark:focus-visible:ring-offset-black ${className}`}
      style={{
        height: resolvedHeight,
        borderRadius: `${safeRadius}px`,
        backgroundColor: resolvedBackdrop,
        ...style,
      }}
    >
      <div
        className="relative w-full"
        style={{
          height: `${measuredViewportHeight + scrollTravel}px`,
        }}
      >
        {viewportContent}
      </div>
    </div>
  );
}
