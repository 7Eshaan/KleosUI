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
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';

export interface PerspectiveGridItem {
  id?: string;
  src: string;
  alt: string;
  title?: string;
  meta?: string;
  /** Column span in the 4-column asymmetric mosaic (1 or 2). */
  colSpan?: 1 | 2;
  /** Row span in the 3-row asymmetric mosaic (1 or 2). */
  rowSpan?: 1 | 2;
  /** Relative depth multiplier (0.6 to 1.6) scaling Z recession and parallax speed. */
  depth?: number;
  objectPosition?: string;
}

export type PerspectiveGridMode = 'container' | 'window' | 'controlled';

export interface PerspectiveGridProps {
  /** Photography tiles arranged in an asymmetric 3D perspective mosaic. */
  items: PerspectiveGridItem[];
  /**
   * Scroll driver mode:
   * - `'container'` provides a bounded scrollable viewport with a sticky 3D stage.
   * - `'window'` creates a page-scroll sticky runway driven by window scroll.
   * - `'controlled'` renders a fixed-height stage with no internal scrollbar.
   */
  mode?: PerspectiveGridMode;
  /** Controlled unfurl progress from 0 (3D folded perspective) to 1 (flush aligned mosaic). */
  progress?: number;
  /** Initial normalized progress from 0 to 1 when uncontrolled. */
  defaultProgress?: number;
  /** Callback fired whenever scroll or scrub progress changes (0 to 1). */
  onProgressChange?: (progress: number) => void;
  /** Callback fired when a user selects a tile by click or keyboard. */
  onTileSelect?: (index: number) => void;
  /** Viewport height in pixels or CSS length. */
  height?: number | string;
  /** Scroll runway travel in pixels for container or window mode. */
  scrollDistance?: number;
  /** CSS 3D perspective distance in pixels. */
  perspective?: number;
  /** Peak 3D rotateX/rotateY angle in degrees before tiles unfurl into plane. */
  tilt?: number;
  /** Peak Z-axis recession spread in pixels at folded state. */
  depthSpread?: number;
  /** Differential vertical parallax travel in pixels across depth layers. */
  parallax?: number;
  /** Wave stagger spread across tiles (0 = simultaneous, 0.68 = cascading diagonal). */
  stagger?: number;
  /** Gap between tiles in pixels. */
  gap?: number;
  /** Corner radius of each tile in pixels. */
  radius?: number;
  /** Show monochrome editorial captions on tile hover, focus, or selection. */
  showLabels?: boolean;
  /** Optional custom hex color for the recessed mosaic stage background. */
  surfaceColor?: string;
  /** Optional custom hex color for tile border framing. */
  frameColor?: string;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
}

interface TilePreset {
  colSpan: 1 | 2;
  rowSpan: 1 | 2;
  pitch: number;
  yaw: number;
  roll: number;
  depthMult: number;
  parallaxFactor: number;
  order: number;
}

const MOSAIC_PRESETS: readonly TilePreset[] = [
  {
    colSpan: 2,
    rowSpan: 2,
    pitch: 1.0,
    yaw: 0.85,
    roll: -0.65,
    depthMult: 0.85,
    parallaxFactor: -0.85,
    order: 0,
  },
  {
    colSpan: 1,
    rowSpan: 1,
    pitch: 1.18,
    yaw: -0.42,
    roll: 0.85,
    depthMult: 1.25,
    parallaxFactor: 1.05,
    order: 2,
  },
  {
    colSpan: 1,
    rowSpan: 2,
    pitch: 0.94,
    yaw: -1.04,
    roll: 0.78,
    depthMult: 1.04,
    parallaxFactor: -0.58,
    order: 1,
  },
  {
    colSpan: 1,
    rowSpan: 1,
    pitch: 1.24,
    yaw: 0.56,
    roll: -0.95,
    depthMult: 1.38,
    parallaxFactor: 1.2,
    order: 4,
  },
  {
    colSpan: 2,
    rowSpan: 1,
    pitch: 1.08,
    yaw: 0.92,
    roll: -0.58,
    depthMult: 1.16,
    parallaxFactor: -1.05,
    order: 3,
  },
  {
    colSpan: 2,
    rowSpan: 1,
    pitch: 1.04,
    yaw: -0.9,
    roll: 0.72,
    depthMult: 1.32,
    parallaxFactor: 0.92,
    order: 5,
  },
];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function easeOutCubic(t: number): number {
  const inv = 1 - clamp(t, 0, 1);
  return 1 - inv * inv * inv;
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

interface MosaicTileProps {
  item: PerspectiveGridItem;
  index: number;
  preset: TilePreset;
  maxOrder: number;
  progress: MotionValue<number>;
  tilt: MotionValue<number>;
  depthSpread: MotionValue<number>;
  parallax: MotionValue<number>;
  stagger: MotionValue<number>;
  reducedMv: MotionValue<number>;
  radius: number;
  showLabels: boolean;
  frameColor?: string;
  isSelected: boolean;
  reducedMotion: boolean;
  onSelect: (index: number) => void;
}

function PerspectiveMosaicTile({
  item,
  index,
  preset,
  maxOrder,
  progress,
  tilt,
  depthSpread,
  parallax,
  stagger,
  reducedMv,
  radius,
  showLabels,
  frameColor,
  isSelected,
  reducedMotion,
  onSelect,
}: MosaicTileProps) {
  const depthWeight = clamp(
    Number.isFinite(item.depth) ? (item.depth as number) : preset.depthMult,
    0.5,
    1.7,
  );
  const colSpan = item.colSpan ?? preset.colSpan;
  const rowSpan = item.rowSpan ?? preset.rowSpan;

  const orderNorm = maxOrder > 0 ? preset.order / maxOrder : 0;

  // Remaining unfurl factor: 1 = folded in 3D space, 0 = locked flush in grid
  const remaining = useTransform([progress, stagger], ([p, st]: number[]) => {
    const start = orderNorm * st;
    const span = Math.max(0.22, 1 - st);
    const local = clamp((clamp(p, 0, 1) - start) / span, 0, 1);
    return 1 - easeOutCubic(local);
  });

  const rotateX = useTransform(
    [remaining, tilt, reducedMv],
    ([rem, t, rm]: number[]) => (rm > 0.5 ? 0 : rem * t * preset.pitch),
  );
  const rotateY = useTransform(
    [remaining, tilt, reducedMv],
    ([rem, t, rm]: number[]) => (rm > 0.5 ? 0 : rem * t * 0.72 * preset.yaw),
  );
  const rotateZ = useTransform(
    [remaining, tilt, reducedMv],
    ([rem, t, rm]: number[]) => (rm > 0.5 ? 0 : rem * t * 0.14 * preset.roll),
  );
  const z = useTransform(
    [remaining, depthSpread, reducedMv],
    ([rem, d, rm]: number[]) => (rm > 0.5 ? 0 : -rem * d * depthWeight),
  );
  const y = useTransform(
    [remaining, progress, parallax, reducedMv],
    ([rem, p, px, rm]: number[]) => {
      if (rm > 0.5) return 0;
      const unfurlLift = rem * 34 * depthWeight;
      const parallaxDrift = (0.5 - clamp(p, 0, 1)) * px * preset.parallaxFactor;
      return unfurlLift + parallaxDrift;
    },
  );
  const scale = useTransform([remaining, reducedMv], ([rem, rm]: number[]) =>
    rm > 0.5 ? 1 : 1 - rem * 0.11,
  );
  const opacity = useTransform([remaining, reducedMv], ([rem, rm]: number[]) =>
    rm > 0.5 ? 0.85 + 0.15 * (1 - rem) : 0.62 + 0.38 * Math.pow(1 - rem, 0.7),
  );
  const sheenOpacity = useTransform(
    [remaining, reducedMv],
    ([rem, rm]: number[]) => (rm > 0.5 ? 0 : clamp(rem * 0.36, 0, 0.36)),
  );

  const labelText = item.title ?? item.alt;

  return (
    <motion.button
      type="button"
      onClick={() => onSelect(index)}
      aria-pressed={isSelected}
      aria-label={item.title ? `${item.title}: ${item.alt}` : item.alt}
      style={{
        gridColumn: `span ${colSpan} / span ${colSpan}`,
        gridRow: `span ${rowSpan} / span ${rowSpan}`,
        borderRadius: `${radius}px`,
        rotateX,
        rotateY,
        rotateZ,
        z,
        y,
        scale,
        opacity,
        transformStyle: 'preserve-3d',
        boxShadow: isSelected
          ? frameColor
            ? `0 0 0 2px ${frameColor}, 0 18px 34px -16px rgba(0, 0, 0, 0.45)`
            : '0 18px 34px -16px rgba(0, 0, 0, 0.45)'
          : frameColor
            ? `inset 0 0 0 2px ${frameColor}, 0 14px 28px -16px rgba(0, 0, 0, 0.36)`
            : '0 14px 28px -16px rgba(0, 0, 0, 0.34)',
      }}
      className={`group relative min-h-0 min-w-0 cursor-pointer overflow-hidden border-0 bg-neutral-200 p-0 text-left outline-none will-change-transform focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:bg-neutral-900 dark:focus-visible:ring-white dark:focus-visible:ring-offset-black ${
        isSelected && !frameColor
          ? 'ring-2 ring-neutral-950 ring-offset-1 ring-offset-white dark:ring-white dark:ring-offset-black'
          : ''
      }`}
    >
      <img
        src={item.src}
        alt={item.alt}
        draggable={false}
        style={{ objectPosition: item.objectPosition ?? 'center' }}
        className="pointer-events-none h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
      />

      {/* Directional perspective sheen that softens as tile settles flush */}
      {!reducedMotion ? (
        <motion.div
          aria-hidden="true"
          style={{
            opacity: sheenOpacity,
            background:
              preset.yaw >= 0
                ? 'linear-gradient(125deg, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0.06) 44%, rgba(0,0,0,0.28) 100%)'
                : 'linear-gradient(235deg, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0.06) 44%, rgba(0,0,0,0.28) 100%)',
          }}
          className="pointer-events-none absolute inset-0"
        />
      ) : null}

      {/* Frame edge hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit]"
        style={{
          boxShadow: frameColor
            ? `inset 0 0 0 1.5px ${frameColor}`
            : 'inset 0 0 0 1px rgba(255, 255, 255, 0.16)',
        }}
      />

      {/* Editorial caption revealed on hover, focus, or active selection */}
      {showLabels && item.title ? (
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-0 flex flex-col justify-end bg-gradient-to-t from-black/78 via-black/32 to-transparent px-2.5 pt-6 pb-2 transition-opacity duration-200 motion-reduce:transition-none ${
            isSelected
              ? 'opacity-100'
              : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
          }`}
        >
          <span className="truncate text-[11.5px] font-medium leading-tight tracking-[-0.015em] text-white">
            {labelText}
          </span>
          {item.meta ? (
            <span className="truncate font-mono text-[9.5px] tracking-[0.06em] text-white/70 uppercase">
              {item.meta}
            </span>
          ) : null}
        </div>
      ) : null}
    </motion.button>
  );
}

export function PerspectiveGrid({
  items,
  mode = 'container',
  progress,
  defaultProgress = 0,
  onProgressChange,
  onTileSelect,
  height = 380,
  scrollDistance = 560,
  perspective = 1100,
  tilt = 26,
  depthSpread = 150,
  parallax = 34,
  stagger = 0.42,
  gap = 10,
  radius = 14,
  showLabels = true,
  surfaceColor,
  frameColor,
  className = '',
  style,
  ariaLabel = '3D perspective photo mosaic',
}: PerspectiveGridProps) {
  const reducedMotion = useHydratedReducedMotion();
  const componentId = useId();
  const count = items.length;
  const isControlled = progress !== undefined;

  const safePerspective = clamp(
    Number.isFinite(perspective) ? perspective : 1100,
    500,
    2400,
  );
  const safeTilt = clamp(Number.isFinite(tilt) ? tilt : 26, 0, 48);
  const safeDepthSpread = clamp(
    Number.isFinite(depthSpread) ? depthSpread : 150,
    0,
    300,
  );
  const safeParallax = clamp(Number.isFinite(parallax) ? parallax : 34, 0, 96);
  const safeStagger = clamp(Number.isFinite(stagger) ? stagger : 0.42, 0, 0.72);
  const safeGap = clamp(Number.isFinite(gap) ? gap : 10, 2, 24);
  const safeRadius = clamp(Number.isFinite(radius) ? radius : 14, 0, 32);
  const safeScrollDistance = clamp(
    Number.isFinite(scrollDistance) ? scrollDistance : 560,
    180,
    1800,
  );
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

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [hasScrolled, setHasScrolled] = useState<boolean>(
    initialNormalized > 0.04,
  );
  const [measuredViewportHeight, setMeasuredViewportHeight] = useState<number>(
    typeof height === 'number' ? height : 380,
  );

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const windowRunwayRef = useRef<HTMLDivElement | null>(null);
  const stickyStageRef = useRef<HTMLDivElement | null>(null);
  const lastNativeProgressRef = useRef<number>(-1);
  const syncingScrollRef = useRef<boolean>(false);
  const syncReleaseRafRef = useRef<number | null>(null);

  const targetProgress = useMotionValue<number>(initialNormalized);
  const tiltMv = useMotionValue<number>(safeTilt);
  const depthSpreadMv = useMotionValue<number>(safeDepthSpread);
  const parallaxMv = useMotionValue<number>(safeParallax);
  const staggerMv = useMotionValue<number>(safeStagger);
  const reducedMv = useMotionValue<number>(reducedMotion ? 1 : 0);

  useEffect(() => {
    tiltMv.set(safeTilt);
  }, [tiltMv, safeTilt]);

  useEffect(() => {
    depthSpreadMv.set(safeDepthSpread);
  }, [depthSpreadMv, safeDepthSpread]);

  useEffect(() => {
    parallaxMv.set(safeParallax);
  }, [parallaxMv, safeParallax]);

  useEffect(() => {
    staggerMv.set(safeStagger);
  }, [staggerMv, safeStagger]);

  useEffect(() => {
    reducedMv.set(reducedMotion ? 1 : 0);
  }, [reducedMv, reducedMotion]);

  const springConfig = useMemo(
    () =>
      reducedMotion
        ? { stiffness: 1200, damping: 80, mass: 0.2 }
        : { stiffness: 220, damping: 28, mass: 0.78 },
    [reducedMotion],
  );
  const smoothProgress = useSpring(targetProgress, springConfig);
  const activeMotionProgress = smoothProgress;

  // Macro camera pitch across the whole mosaic plane
  const stageRotateX = useTransform(
    [activeMotionProgress, tiltMv, reducedMv],
    ([p, t, rm]: number[]) =>
      rm > 0.5 ? 0 : (1 - easeOutCubic(p)) * Math.min(11, t * 0.34),
  );
  const stageScale = useTransform(
    [activeMotionProgress, reducedMv],
    ([p, rm]: number[]) => (rm > 0.5 ? 1 : 0.93 + 0.07 * easeOutCubic(p)),
  );
  const progressBarScaleX = useTransform(activeMotionProgress, (p) =>
    clamp(p, 0, 1),
  );

  const emitProgress = useCallback(
    (next: number, fromNativeScroll: boolean) => {
      const clamped = clamp(next, 0, 1);
      if (fromNativeScroll) {
        lastNativeProgressRef.current = clamped;
      }
      targetProgress.set(clamped);
      if (reducedMotion) {
        smoothProgress.jump(clamped);
      }
      if (!isControlled) {
        setUncontrolledProgress(clamped);
      }
      setHasScrolled(clamped > 0.04);
      onProgressChange?.(clamped);
    },
    [
      isControlled,
      onProgressChange,
      reducedMotion,
      smoothProgress,
      targetProgress,
    ],
  );

  // Sync external / controlled progress updates cleanly without feedback loops
  useEffect(() => {
    const clamped = clamp(currentProgress, 0, 1);
    targetProgress.set(clamped);
    if (reducedMotion) {
      smoothProgress.jump(clamped);
    }
    setHasScrolled(clamped > 0.04);

    if (mode !== 'container') return;
    const container = scrollContainerRef.current;
    if (!container) return;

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
    safeScrollDistance,
    smoothProgress,
    targetProgress,
  ]);

  // Observe bounded container height for sticky stage alignment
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

  // Container scroll listener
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

  // Window scroll listener
  useEffect(() => {
    if (mode !== 'window' || typeof window === 'undefined') return;

    let rafId: number | null = null;
    const readWindowScroll = () => {
      rafId = null;
      const runway = windowRunwayRef.current;
      const sticky = stickyStageRef.current;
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

  useEffect(() => {
    return () => {
      if (syncReleaseRafRef.current !== null) {
        cancelAnimationFrame(syncReleaseRafRef.current);
      }
    };
  }, []);

  const scrubTo = useCallback(
    (target: number) => {
      const clamped = clamp(target, 0, 1);
      if (mode === 'window' && typeof window !== 'undefined') {
        const runway = windowRunwayRef.current;
        const sticky = stickyStageRef.current;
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

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      switch (event.key) {
        case 'ArrowDown':
        case 'ArrowRight': {
          event.preventDefault();
          scrubTo(currentProgress + 0.14);
          break;
        }
        case 'ArrowUp':
        case 'ArrowLeft': {
          event.preventDefault();
          scrubTo(currentProgress - 0.14);
          break;
        }
        case 'PageDown': {
          event.preventDefault();
          scrubTo(currentProgress + 0.28);
          break;
        }
        case 'PageUp': {
          event.preventDefault();
          scrubTo(currentProgress - 0.28);
          break;
        }
        case 'Home': {
          event.preventDefault();
          scrubTo(0);
          break;
        }
        case 'End': {
          event.preventDefault();
          scrubTo(1);
          break;
        }
        case 'Escape': {
          if (selectedIndex !== null) {
            event.preventDefault();
            setSelectedIndex(null);
          }
          break;
        }
        default:
          break;
      }
    },
    [currentProgress, scrubTo, selectedIndex],
  );

  const handleTileSelect = useCallback(
    (index: number) => {
      setSelectedIndex((prev) => (prev === index ? null : index));
      onTileSelect?.(index);
    },
    [onTileSelect],
  );

  const tileConfigs = useMemo(() => {
    return items.map((_, index) => {
      const base = MOSAIC_PRESETS[index % MOSAIC_PRESETS.length];
      const cycleOffset = Math.floor(index / MOSAIC_PRESETS.length) * MOSAIC_PRESETS.length;
      return {
        ...base,
        order: base.order + cycleOffset,
      };
    });
  }, [items]);

  const maxOrder = useMemo(
    () => tileConfigs.reduce((acc, cfg) => Math.max(acc, cfg.order), 0),
    [tileConfigs],
  );

  if (count === 0) {
    return null;
  }

  const stageContent = (
    <div
      ref={stickyStageRef}
      style={{
        height:
          mode === 'container'
            ? `${measuredViewportHeight}px`
            : resolvedHeight,
        perspective: `${safePerspective}px`,
        perspectiveOrigin: '50% 48%',
        ...(surfaceColor ? { backgroundColor: surfaceColor } : {}),
        borderRadius: mode === 'window' ? `${safeRadius + 4}px` : undefined,
      }}
      className={`${
        mode === 'controlled' ? 'relative' : 'sticky top-0'
      } flex w-full items-center justify-center overflow-hidden p-3 sm:p-4 ${
        surfaceColor ? '' : 'bg-neutral-100 dark:bg-neutral-950'
      }`}
    >
      {/* 3D Perspective Mosaic Plane */}
      <motion.div
        style={{
          transformStyle: 'preserve-3d',
          rotateX: stageRotateX,
          scale: stageScale,
          gap: `${safeGap}px`,
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gridTemplateRows: 'repeat(3, minmax(0, 1fr))',
        }}
        className="grid h-full w-full will-change-transform"
      >
        {items.map((item, idx) => (
          <PerspectiveMosaicTile
            key={item.id ?? `${componentId}-tile-${idx}`}
            item={item}
            index={idx}
            preset={tileConfigs[idx]}
            maxOrder={maxOrder}
            progress={activeMotionProgress}
            tilt={tiltMv}
            depthSpread={depthSpreadMv}
            parallax={parallaxMv}
            stagger={staggerMv}
            reducedMv={reducedMv}
            radius={safeRadius}
            showLabels={showLabels}
            frameColor={frameColor}
            isSelected={selectedIndex === idx}
            reducedMotion={reducedMotion}
            onSelect={handleTileSelect}
          />
        ))}
      </motion.div>

      {/* Quiet scroll cue before interaction in scroll modes */}
      {mode !== 'controlled' && !hasScrolled ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-3 bottom-3 z-30 inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white/85 px-2.5 py-1 text-[10px] font-medium tracking-[0.08em] text-neutral-900 uppercase backdrop-blur-md dark:border-white/15 dark:bg-black/65 dark:text-white/85"
        >
          <span>Scroll to unfurl</span>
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

      {/* Minimal hairline progress rail along the bottom edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[2px] bg-black/[0.08] dark:bg-white/[0.1]"
      >
        <motion.div
          style={{
            scaleX: progressBarScaleX,
            transformOrigin: 'left center',
            ...(frameColor ? { backgroundColor: frameColor } : {}),
          }}
          className={`h-full w-full ${
            frameColor ? '' : 'bg-neutral-900 dark:bg-white'
          }`}
        />
      </div>
    </div>
  );

  if (mode === 'window') {
    return (
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
      <div
        ref={windowRunwayRef}
        role="region"
        aria-roledescription="3D perspective photo mosaic"
        aria-label={ariaLabel}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        onKeyDown={handleKeyDown}
        className={`relative w-full select-none outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white dark:focus-visible:ring-offset-black ${className}`}
        style={{
          height: `calc(${resolvedHeight} + ${safeScrollDistance}px)`,
          ...style,
        }}
      >
        {stageContent}
      </div>
    );
  }

  if (mode === 'controlled') {
    return (
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
      <div
        role="region"
        aria-roledescription="3D perspective photo mosaic"
        aria-label={ariaLabel}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        onKeyDown={handleKeyDown}
        className={`relative w-full overflow-hidden rounded-[18px] select-none ring-1 ring-black/10 outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:ring-white/12 dark:focus-visible:ring-white dark:focus-visible:ring-offset-black ${className}`}
        style={{
          height: resolvedHeight,
          touchAction: 'pan-y',
          ...style,
        }}
      >
        {stageContent}
      </div>
    );
  }

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      ref={scrollContainerRef}
      role="region"
      aria-roledescription="3D perspective photo mosaic"
      aria-label={ariaLabel}
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className={`relative w-full overflow-y-auto overscroll-y-auto rounded-[18px] select-none ring-1 ring-black/10 outline-none [scrollbar-width:thin] focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:ring-white/12 dark:focus-visible:ring-white dark:focus-visible:ring-offset-black ${className}`}
      style={{
        height: resolvedHeight,
        ...style,
      }}
    >
      <div
        className="relative w-full"
        style={{
          height: `${measuredViewportHeight + safeScrollDistance}px`,
        }}
      >
        {stageContent}
      </div>
    </div>
  );
}
