'use client';

import React, {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useTransform,
  type MotionValue,
} from 'motion/react';

export interface ImageRevealItem {
  /** Stable unique identifier for the poster. */
  id: string;
  /** Artwork or editorial image URL supplied by the consumer. */
  src: string;
  /** Accessible alternative text for the poster image. */
  alt: string;
  /** Optional short title displayed subtly beneath the poster. */
  title?: string;
  /** Optional CSS object-position value (for example, 'center 30%'). */
  objectPosition?: string;
}

export interface ImageRevealHandle {
  /** Scroll the bounded stage to a specific poster index (0-based). */
  scrollToItem: (index: number, behavior?: ScrollBehavior) => void;
  /** Scroll the bounded stage to a normalized progress value between 0 and 1. */
  scrollToProgress: (progress: number, behavior?: ScrollBehavior) => void;
}

export interface ImageRevealProps {
  /** Ordered editorial posters revealed bottom-to-top as the stage scrolls. */
  items: readonly ImageRevealItem[];
  /** Height of the bounded scrollable viewport in pixels or any valid CSS length. */
  height?: number | string;
  /** Scroll runway distance in pixels allocated per poster transition. */
  scrollPerItem?: number;
  /** Fraction (0.35 to 1) of the first poster already revealed at rest so previews are never empty. */
  initialReveal?: number;
  /** Resting scale that each poster subtly shrinks to as the next poster wipes over it (0.8 to 1). */
  shrinkScale?: number;
  /** Corner radius of the centered editorial poster frame in pixels. */
  posterRadius?: number;
  /** Small uppercase scroll cue displayed above the poster at rest. */
  scrollHint?: string;
  /** Show the uppercase scroll cue and vertical hairline above the poster. */
  showHint?: boolean;
  /** Show the slim vertical progress track along the right edge. */
  showTrack?: boolean;
  /** Show subtle index and title metadata below the poster. */
  showCaption?: boolean;
  /** Optional custom hex color for the vertical progress fill. */
  accentColor?: string;
  /** Optional custom hex color for the bounded stage background. */
  backdropColor?: string;
  /** Fired whenever the dominant visible poster index changes. */
  onActiveIndexChange?: (index: number) => void;
  /** Fired whenever normalized scroll progress changes (0 to 1). */
  onProgressChange?: (progress: number) => void;
  /** Accessible label for the scrollable stage region. */
  ariaLabel?: string;
  /** Additional classes applied to the scrollable stage container. */
  className?: string;
  /** Additional inline styles applied to the scrollable stage container. */
  style?: React.CSSProperties;
}

const SCOPED_STYLES = `
.kleos-ir-scroll {
  --kir-bg: #f6f6f6;
  --kir-frame-bg: #e9e9eb;
  --kir-ink: #111111;
  --kir-muted: #737373;
  --kir-hairline: rgb(0 0 0 / 0.14);
  --kir-track: rgb(0 0 0 / 0.12);
  --kir-accent: #111111;
  --kir-border: rgb(0 0 0 / 0.08);
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}

.kleos-ir-scroll::-webkit-scrollbar {
  display: none;
}

:where(.dark, [data-theme="dark"]) .kleos-ir-scroll {
  --kir-bg: #0c0c0c;
  --kir-frame-bg: #18181b;
  --kir-ink: #f5f5f5;
  --kir-muted: #999999;
  --kir-hairline: rgb(255 255 255 / 0.18);
  --kir-track: rgb(255 255 255 / 0.16);
  --kir-accent: #ffffff;
  --kir-border: rgb(255 255 255 / 0.1);
}

@media (prefers-color-scheme: dark) {
  :root:not(.light):not([data-theme="light"]) .kleos-ir-scroll {
    --kir-bg: #0c0c0c;
    --kir-frame-bg: #18181b;
    --kir-ink: #f5f5f5;
    --kir-muted: #999999;
    --kir-hairline: rgb(255 255 255 / 0.18);
    --kir-track: rgb(255 255 255 / 0.16);
    --kir-accent: #ffffff;
    --kir-border: rgb(255 255 255 / 0.1);
  }
}

.kleos-ir-scroll:focus-visible {
  outline: 2px solid var(--kir-ink);
  outline-offset: 2px;
}
`;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function parseHexLuminance(hex: string): number | null {
  const clean = hex.trim().replace(/^#/, '');
  let r: number;
  let g: number;
  let b: number;
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    r = parseInt(clean[0] + clean[0], 16);
    g = parseInt(clean[1] + clean[1], 16);
    b = parseInt(clean[2] + clean[2], 16);
  } else if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    r = parseInt(clean.slice(0, 2), 16);
    g = parseInt(clean.slice(2, 4), 16);
    b = parseInt(clean.slice(4, 6), 16);
  } else {
    return null;
  }
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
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

function formatIndex(index: number): string {
  return String(index + 1).padStart(2, '0');
}

interface PosterLayerProps {
  item: ImageRevealItem;
  index: number;
  count: number;
  progress: MotionValue<number>;
  initialReveal: number;
  shrinkScale: number;
  posterRadius: number;
  reducedMotion: boolean;
  isReducedActive: boolean;
}

function PosterLayer({
  item,
  index,
  count,
  progress,
  initialReveal,
  shrinkScale,
  posterRadius,
  reducedMotion,
  isReducedActive,
}: PosterLayerProps) {
  const introSpan = initialReveal < 0.995 ? 0.45 : 0;
  const totalUnits = Math.max(0.45, introSpan + Math.max(0, count - 1));

  const clipTop = useTransform(progress, (p) => {
    if (reducedMotion) return 0;
    const u = p * totalUnits;
    if (index === 0) {
      if (introSpan <= 0) return 0;
      const t = clamp(u / introSpan, 0, 1);
      return (1 - initialReveal) * (1 - t) * 100;
    }
    const start = introSpan + (index - 1);
    const t = clamp(u - start, 0, 1);
    return (1 - t) * 100;
  });

  const layerScale = useTransform(progress, (p) => {
    if (reducedMotion || index >= count - 1) return 1;
    const u = p * totalUnits;
    const shrinkStart = introSpan + index;
    const t = clamp(u - shrinkStart, 0, 1);
    return 1 - (1 - shrinkScale) * t;
  });

  const layerOpacity = useTransform(progress, (p) => {
    if (reducedMotion) return isReducedActive ? 1 : 0;
    const u = p * totalUnits;
    if (index > 0) {
      const start = introSpan + (index - 1);
      if (u <= start + 0.001) return 0;
    }
    if (index >= count - 1) return 1;
    const shrinkStart = introSpan + index;
    const t = clamp(u - shrinkStart, 0, 1);
    return 1 - 0.35 * t;
  });

  const imageScale = useTransform(progress, (p) => {
    if (reducedMotion) return 1;
    const u = p * totalUnits;
    if (index === 0) {
      if (introSpan <= 0) return 1;
      const t = clamp(u / introSpan, 0, 1);
      return 1.04 - 0.04 * t;
    }
    const start = introSpan + (index - 1);
    const t = clamp(u - start, 0, 1);
    return 1.06 - 0.06 * t;
  });

  const clipPath = useMotionTemplate`inset(${clipTop}% 0% 0% 0% round ${posterRadius}px)`;

  if (reducedMotion) {
    return (
      <div
        aria-hidden={!isReducedActive}
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: index + 1,
          borderRadius: `${posterRadius}px`,
          overflow: 'hidden',
          opacity: isReducedActive ? 1 : 0,
          pointerEvents: 'none',
        }}
      >
        <img
          src={item.src}
          alt={item.alt}
          draggable={false}
          decoding="async"
          className="block h-full w-full object-cover"
          style={{
            objectPosition: item.objectPosition ?? 'center center',
          }}
        />
      </div>
    );
  }

  return (
    <motion.div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: index + 1,
        borderRadius: `${posterRadius}px`,
        overflow: 'hidden',
        clipPath,
        scale: layerScale,
        opacity: layerOpacity,
        transformOrigin: '50% 50%',
        willChange: 'clip-path, transform, opacity',
        pointerEvents: 'none',
      }}
    >
      <motion.img
        src={item.src}
        alt={item.alt}
        draggable={false}
        decoding="async"
        className="block h-full w-full object-cover"
        style={{
          objectPosition: item.objectPosition ?? 'center center',
          scale: imageScale,
          transformOrigin: '50% 50%',
        }}
      />
    </motion.div>
  );
}

export const ImageReveal = React.forwardRef<
  ImageRevealHandle,
  ImageRevealProps
>(function ImageReveal(
  {
    items,
    height = 380,
    scrollPerItem = 260,
    initialReveal = 0.72,
    shrinkScale = 0.91,
    posterRadius = 14,
    scrollHint = 'Scroll',
    showHint = true,
    showTrack = true,
    showCaption = true,
    accentColor,
    backdropColor,
    onActiveIndexChange,
    onProgressChange,
    ariaLabel = 'Scroll-linked editorial image reveal',
    className,
    style,
  },
  ref,
) {
  const reducedMotion = useHydratedReducedMotion();
  const scrollRef = useRef<HTMLDivElement>(null);
  const progressMv = useMotionValue(0);
  const [viewportSize, setViewportSize] = useState({ width: 520, height: 380 });
  const [activeIndex, setActiveIndex] = useState(0);
  const lastIndexRef = useRef(0);

  const safeInitialReveal = clamp(initialReveal, 0.35, 1);
  const safeShrinkScale = clamp(shrinkScale, 0.8, 1);
  const safeRadius = clamp(posterRadius, 0, 28);
  const safeScrollPerItem = clamp(scrollPerItem, 120, 560);
  const count = items.length;
  const introSpan = safeInitialReveal < 0.995 ? 0.45 : 0;
  const totalUnits = Math.max(0.45, introSpan + Math.max(0, count - 1));

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const update = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) {
        setViewportSize({ width: w, height: h });
      }
    };

    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const syncScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
    const nextProgress =
      maxScroll > 0 ? clamp(el.scrollTop / maxScroll, 0, 1) : 0;
    progressMv.set(nextProgress);
    onProgressChange?.(nextProgress);

    if (count > 0) {
      const u = nextProgress * totalUnits;
      const computedIdx = clamp(
        Math.floor(Math.max(0, u - introSpan + 0.45)),
        0,
        count - 1,
      );
      if (computedIdx !== lastIndexRef.current) {
        lastIndexRef.current = computedIdx;
        setActiveIndex(computedIdx);
        onActiveIndexChange?.(computedIdx);
      }
    }
  }, [count, introSpan, onActiveIndexChange, onProgressChange, progressMv, totalUnits]);

  useEffect(() => {
    syncScroll();
  }, [count, syncScroll, viewportSize.height]);

  useImperativeHandle(
    ref,
    () => ({
      scrollToProgress(nextProgress: number, behavior?: ScrollBehavior) {
        const el = scrollRef.current;
        if (!el) return;
        const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
        const target = clamp(nextProgress, 0, 1) * maxScroll;
        el.scrollTo({
          top: target,
          behavior: behavior ?? (reducedMotion ? 'auto' : 'smooth'),
        });
      },
      scrollToItem(index: number, behavior?: ScrollBehavior) {
        const el = scrollRef.current;
        if (!el || count <= 0) return;
        const safeIdx = clamp(Math.trunc(index), 0, count - 1);
        const targetUnit = introSpan + safeIdx;
        const targetProgress =
          totalUnits > 0 ? clamp(targetUnit / totalUnits, 0, 1) : 0;
        const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
        el.scrollTo({
          top: targetProgress * maxScroll,
          behavior: behavior ?? (reducedMotion ? 'auto' : 'smooth'),
        });
      },
    }),
    [count, introSpan, reducedMotion, totalUnits],
  );

  const hintOpacity = useTransform(progressMv, [0, 0.14], [1, 0]);
  const trackScaleY = useTransform(progressMv, [0, 1], [0.08, 1]);

  const runwayHeight = useMemo(() => {
    const extraTravel =
      count <= 1
        ? Math.round(safeScrollPerItem * 0.7)
        : Math.round(totalUnits * safeScrollPerItem);
    return Math.max(viewportSize.height + 1, viewportSize.height + extraTravel);
  }, [count, safeScrollPerItem, totalUnits, viewportSize.height]);

  const posterSize = useMemo(() => {
    const isTight = viewportSize.height <= 250;
    const chromeAllowance =
      (showHint ? (isTight ? 36 : 54) : 16) +
      (showCaption ? (isTight ? 20 : 30) : 12);
    const maxByHeight = Math.max(110, viewportSize.height - chromeAllowance);
    const maxByWidth = Math.max(110, viewportSize.width - (showTrack ? 68 : 36));
    const side = Math.min(maxByHeight, maxByWidth, 340);
    return {
      width: Math.round(side * 0.94),
      height: Math.round(side),
      isTight,
    };
  }, [showCaption, showHint, showTrack, viewportSize.height, viewportSize.width]);

  const customVars = useMemo<React.CSSProperties>(() => {
    const vars: Record<string, string> = {};
    if (backdropColor) {
      vars['--kir-bg'] = backdropColor;
      const lum = parseHexLuminance(backdropColor);
      if (lum !== null) {
        const isLight = lum > 0.179;
        vars['--kir-ink'] = isLight ? '#111111' : '#f5f5f5';
        vars['--kir-muted'] = isLight ? '#666666' : '#a1a1a1';
        vars['--kir-hairline'] = isLight
          ? 'rgb(0 0 0 / 0.16)'
          : 'rgb(255 255 255 / 0.2)';
        vars['--kir-track'] = isLight
          ? 'rgb(0 0 0 / 0.14)'
          : 'rgb(255 255 255 / 0.18)';
        vars['--kir-frame-bg'] = isLight
          ? 'rgb(0 0 0 / 0.06)'
          : 'rgb(255 255 255 / 0.08)';
        if (!accentColor) {
          vars['--kir-accent'] = isLight ? '#111111' : '#ffffff';
        }
      }
    }
    if (accentColor) {
      vars['--kir-accent'] = accentColor;
    }
    return vars as React.CSSProperties;
  }, [accentColor, backdropColor]);

  const activeItem = items[activeIndex] ?? items[0];

  return (
    <div
      ref={scrollRef}
      role="region"
      aria-label={ariaLabel}
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Focusable native scroll stage for keyboard scrolling
      tabIndex={0}
      onScroll={syncScroll}
      className={
        className
          ? `kleos-ir-scroll relative w-full overflow-y-auto rounded-[18px] border ${className}`
          : 'kleos-ir-scroll relative w-full overflow-y-auto rounded-[18px] border'
      }
      style={{
        height: typeof height === 'number' ? `${height}px` : height,
        backgroundColor: 'var(--kir-bg)',
        borderColor: 'var(--kir-border)',
        ...customVars,
        ...style,
      }}
    >
      <style href="kleos-image-reveal" precedence="default">
        {SCOPED_STYLES}
      </style>

      {/* Native vertical scroll runway */}
      <div
        className="relative w-full"
        style={{ height: `${runwayHeight}px` }}
      >
        {/* Sticky centered editorial stage */}
        <div
          className="sticky top-0 flex w-full flex-col items-center justify-center px-5"
          style={{ height: `${viewportSize.height}px` }}
        >
          {/* Tiny uppercase muted scroll hint & vertical hairline */}
          {showHint &&
            (reducedMotion ? (
              <div
                aria-hidden="true"
                style={{ opacity: activeIndex === 0 ? 1 : 0 }}
                className="pointer-events-none mb-2 flex flex-col items-center gap-1"
              >
                <span
                  className="font-mono text-[9.5px] uppercase tracking-[0.22em]"
                  style={{ color: 'var(--kir-muted)' }}
                >
                  {scrollHint}
                </span>
                <span
                  className="block w-px"
                  style={{
                    height: posterSize.isTight ? '10px' : '16px',
                    backgroundColor: 'var(--kir-hairline)',
                  }}
                />
              </div>
            ) : (
              <motion.div
                aria-hidden="true"
                style={{ opacity: hintOpacity }}
                className="pointer-events-none mb-2 flex flex-col items-center gap-1"
              >
                <span
                  className="font-mono text-[9.5px] uppercase tracking-[0.22em]"
                  style={{ color: 'var(--kir-muted)' }}
                >
                  {scrollHint}
                </span>
                <span
                  className="block w-px"
                  style={{
                    height: posterSize.isTight ? '10px' : '16px',
                    backgroundColor: 'var(--kir-hairline)',
                  }}
                />
              </motion.div>
            ))}

          {/* Centered nearly-square editorial poster frame */}
          <div
            className="relative shrink-0"
            style={{
              width: `${posterSize.width}px`,
              height: `${posterSize.height}px`,
              borderRadius: `${safeRadius}px`,
              backgroundColor: 'var(--kir-frame-bg)',
              boxShadow: '0 18px 42px -22px rgb(0 0 0 / 0.32)',
            }}
          >
            {items.map((item, idx) => (
              <PosterLayer
                key={item.id}
                item={item}
                index={idx}
                count={count}
                progress={progressMv}
                initialReveal={safeInitialReveal}
                shrinkScale={safeShrinkScale}
                posterRadius={safeRadius}
                reducedMotion={reducedMotion}
                isReducedActive={idx === activeIndex}
              />
            ))}
          </div>

          {/* Subtle index & title caption */}
          {showCaption && activeItem && (
            <div
              className="mt-2.5 flex items-center gap-2 font-mono text-[10.5px] tracking-[0.08em] uppercase"
              style={{ color: 'var(--kir-muted)' }}
            >
              <span className="tabular-nums" style={{ color: 'var(--kir-ink)' }}>
                {formatIndex(activeIndex)}/{formatIndex(Math.max(0, count - 1))}
              </span>
              {activeItem.title && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{activeItem.title}</span>
                </>
              )}
            </div>
          )}

          {/* Slim vertical progress track along the right edge */}
          {showTrack && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-3.5 flex -translate-y-1/2 flex-col items-center gap-2 sm:right-4"
            >
              <div
                className="relative w-[2px] overflow-hidden rounded-full"
                style={{
                  height: posterSize.isTight ? '84px' : '132px',
                  backgroundColor: 'var(--kir-track)',
                }}
              >
                <motion.div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: 'var(--kir-accent)',
                    transformOrigin: '50% 0%',
                    scaleY: trackScaleY,
                    borderRadius: '9999px',
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
