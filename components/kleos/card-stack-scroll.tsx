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
  useMotionValue,
  useTransform,
  type MotionValue,
} from 'motion/react';

export interface CardStackScrollItem {
  /** Stable unique identifier for the card. */
  id: string;
  /** Landscape artwork or photography URL supplied by the consumer. */
  src: string;
  /** Accessible alternative text describing the card artwork. */
  alt: string;
  /** Optional short title displayed in a subtle corner badge. */
  title?: string;
  /** Optional CSS object-position value (for example, 'center 35%'). */
  objectPosition?: string;
}

export interface CardStackScrollHandle {
  /** Scroll the bounded container smoothly to stack up to the given card index (0-based). */
  scrollToCard: (index: number, behavior?: ScrollBehavior) => void;
  /** Scroll the bounded container to a normalized progress value from 0 to 1. */
  scrollToProgress: (progress: number, behavior?: ScrollBehavior) => void;
}

export interface CardStackScrollProps {
  /** Ordered landscape cards stacked in 5:3 framing as the container scrolls. */
  items: readonly CardStackScrollItem[];
  /** Height of the bounded scrollable viewport in pixels or CSS length. */
  height?: number | string;
  /** Scroll runway distance in pixels per card arrival. */
  scrollPerCard?: number;
  /** Vertical stagger offset in pixels per card layer at the 500x300 reference card size (scales responsively). */
  stackOffset?: number;
  /** Progressive scale decrement applied to each covered card anchored at top center (0.1 -> 0.6/0.7/0.8/0.9/1.0 for 5 cards). */
  scaleStep?: number;
  /** Corner radius in pixels at the 500x300 reference card size (scales responsively). */
  cardRadius?: number;
  /** Small uppercase scroll cue rendered with a vertical hairline above the deck. */
  scrollHint?: string;
  /** Show the centered scroll cue and vertical hairline above the card deck. */
  showHint?: boolean;
  /** Show subtle index/title pills inside each card corner. */
  showLabels?: boolean;
  /** Optional custom hex color for the scrollable stage background. */
  stageColor?: string;
  /** Optional custom hex color for the active card border/progress accent. */
  accentColor?: string;
  /** Fired whenever the topmost stacked card index changes. */
  onActiveIndexChange?: (index: number) => void;
  /** Fired whenever normalized scroll progress updates between 0 and 1. */
  onProgressChange?: (progress: number) => void;
  /** Accessible label for the focusable scroll region. */
  ariaLabel?: string;
  /** Additional classes applied to the scrollable stage container. */
  className?: string;
  /** Additional inline styles applied to the scrollable stage container. */
  style?: React.CSSProperties;
}

const REFERENCE_CARD_WIDTH = 500;

const SCOPED_STYLES = `
.kleos-css-scroll {
  --kcs-bg: #f6f6f6;
  --kcs-ink: #111111;
  --kcs-muted: #737373;
  --kcs-hairline: rgb(0 0 0 / 0.16);
  --kcs-border: rgb(0 0 0 / 0.08);
  --kcs-card-ring: rgb(0 0 0 / 0.1);
  --kcs-card-shadow: 0 20px 44px -22px rgb(0 0 0 / 0.36);
  --kcs-accent: #111111;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}

.kleos-css-scroll::-webkit-scrollbar {
  display: none;
}

:where(.dark, [data-theme="dark"]) .kleos-css-scroll {
  --kcs-bg: #0c0c0c;
  --kcs-ink: #f5f5f5;
  --kcs-muted: #999999;
  --kcs-hairline: rgb(255 255 255 / 0.2);
  --kcs-border: rgb(255 255 255 / 0.1);
  --kcs-card-ring: rgb(255 255 255 / 0.14);
  --kcs-card-shadow: 0 22px 48px -20px rgb(0 0 0 / 0.78);
  --kcs-accent: #ffffff;
}

@media (prefers-color-scheme: dark) {
  :root:not(.light):not([data-theme="light"]) .kleos-css-scroll {
    --kcs-bg: #0c0c0c;
    --kcs-ink: #f5f5f5;
    --kcs-muted: #999999;
    --kcs-hairline: rgb(255 255 255 / 0.2);
    --kcs-border: rgb(255 255 255 / 0.1);
    --kcs-card-ring: rgb(255 255 255 / 0.14);
    --kcs-card-shadow: 0 22px 48px -20px rgb(0 0 0 / 0.78);
    --kcs-accent: #ffffff;
  }
}

.kleos-css-scroll:focus-visible {
  outline: 2px solid var(--kcs-ink);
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

interface StackCardLayerProps {
  item: CardStackScrollItem;
  index: number;
  count: number;
  progress: MotionValue<number>;
  cardWidth: number;
  cardHeight: number;
  layerTop: number;
  enterDistance: number;
  scaleStep: number;
  radius: number;
  showLabels: boolean;
  accentColor?: string;
  reducedMotion: boolean;
  activeIndex: number;
}

function StackCardLayer({
  item,
  index,
  count,
  progress,
  cardWidth,
  cardHeight,
  layerTop,
  enterDistance,
  scaleStep,
  radius,
  showLabels,
  accentColor,
  reducedMotion,
  activeIndex,
}: StackCardLayerProps) {
  const transitions = Math.max(1, count - 1);

  const y = useTransform(progress, (p) => {
    if (reducedMotion || index === 0) return 0;
    const activeFloat = p * transitions;
    const enterProgress = clamp(activeFloat - (index - 1), 0, 1);
    return (1 - enterProgress) * enterDistance;
  });

  const scale = useTransform(progress, (p) => {
    if (reducedMotion) return 1;
    const activeFloat = p * transitions;
    const depth = clamp(activeFloat - index, 0, Math.max(0, count - 1 - index));
    return clamp(1 - depth * scaleStep, 0.45, 1);
  });

  const opacity = useTransform(progress, (p) => {
    if (reducedMotion) return index <= activeIndex ? 1 : 0;
    if (index === 0) return 1;
    const activeFloat = p * transitions;
    const enterProgress = clamp(activeFloat - (index - 1), 0, 1);
    if (enterProgress <= 0.001) return 0;
    return clamp(enterProgress / 0.14, 0, 1);
  });

  const isTopmost = index === activeIndex;
  const cardBoxShadow =
    isTopmost && accentColor
      ? `0 0 0 1.5px ${accentColor}, var(--kcs-card-shadow)`
      : '0 0 0 1px var(--kcs-card-ring), var(--kcs-card-shadow)';

  const content = (
    <>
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

      {showLabels && (
        <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/60 via-black/20 to-transparent px-3.5 pt-6 pb-2.5 text-white">
          <span className="truncate text-[12px] font-medium tracking-[-0.01em] drop-shadow-xs">
            {item.title ?? ''}
          </span>
          <span className="shrink-0 font-mono text-[10.5px] tabular-nums text-white/85">
            {String(index + 1).padStart(2, '0')}/
            {String(count).padStart(2, '0')}
          </span>
        </figcaption>
      )}
    </>
  );

  if (reducedMotion) {
    return (
      <figure
        aria-hidden={index > activeIndex}
        style={{
          position: 'absolute',
          top: `${layerTop}px`,
          left: '50%',
          transform: 'translateX(-50%)',
          opacity: index <= activeIndex ? 1 : 0,
          width: `${cardWidth}px`,
          height: `${cardHeight}px`,
          margin: 0,
          zIndex: index + 1,
          borderRadius: `${radius}px`,
          overflow: 'hidden',
          boxShadow: cardBoxShadow,
          pointerEvents: 'none',
        }}
      >
        {content}
      </figure>
    );
  }

  return (
    <motion.figure
      style={{
        position: 'absolute',
        top: `${layerTop}px`,
        left: '50%',
        x: '-50%',
        y,
        scale,
        opacity,
        width: `${cardWidth}px`,
        height: `${cardHeight}px`,
        margin: 0,
        zIndex: index + 1,
        borderRadius: `${radius}px`,
        overflow: 'hidden',
        transformOrigin: '50% 0%',
        boxShadow: cardBoxShadow,
        willChange: 'transform, opacity',
        pointerEvents: 'none',
      }}
    >
      {content}
    </motion.figure>
  );
}

export const CardStackScroll = React.forwardRef<
  CardStackScrollHandle,
  CardStackScrollProps
>(function CardStackScroll(
  {
    items,
    height = 460,
    scrollPerCard = 240,
    stackOffset = 20,
    scaleStep = 0.1,
    cardRadius = 18,
    scrollHint = 'Scroll to stack',
    showHint = true,
    showLabels = true,
    stageColor,
    accentColor,
    onActiveIndexChange,
    onProgressChange,
    ariaLabel = 'Stacked art deck scroll container',
    className,
    style,
  },
  ref,
) {
  const reducedMotion = useHydratedReducedMotion();
  const scrollRef = useRef<HTMLDivElement>(null);
  const progressMv = useMotionValue(0);
  const [viewportSize, setViewportSize] = useState({ width: 560, height: 460 });
  const [activeIndex, setActiveIndex] = useState(0);
  const lastIndexRef = useRef(0);

  const count = items.length;
  const transitions = Math.max(1, count - 1);
  const safeOffset = clamp(stackOffset, 6, 36);
  const safeScaleStep = clamp(scaleStep, 0.03, 0.16);
  const safeRadius = clamp(cardRadius, 0, 32);
  const safeScrollPerCard = clamp(scrollPerCard, 120, 480);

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
      const idx = clamp(Math.round(nextProgress * transitions), 0, count - 1);
      if (idx !== lastIndexRef.current) {
        lastIndexRef.current = idx;
        setActiveIndex(idx);
        onActiveIndexChange?.(idx);
      }
    }
  }, [count, onActiveIndexChange, onProgressChange, progressMv, transitions]);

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
        el.scrollTo({
          top: clamp(nextProgress, 0, 1) * maxScroll,
          behavior: behavior ?? (reducedMotion ? 'auto' : 'smooth'),
        });
      },
      scrollToCard(index: number, behavior?: ScrollBehavior) {
        const el = scrollRef.current;
        if (!el || count <= 0) return;
        const safeIdx = clamp(Math.trunc(index), 0, count - 1);
        const targetProgress = count > 1 ? safeIdx / (count - 1) : 0;
        const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
        el.scrollTo({
          top: targetProgress * maxScroll,
          behavior: behavior ?? (reducedMotion ? 'auto' : 'smooth'),
        });
      },
    }),
    [count, reducedMotion],
  );

  const metrics = useMemo(() => {
    const isTight = viewportSize.height <= 260;
    const padX = isTight ? 20 : 32;
    const cueSpace = showHint ? (isTight ? 30 : 48) : 14;
    const bottomPad = isTight ? 12 : 18;
    const availW = Math.max(180, viewportSize.width - padX);
    const availH = Math.max(120, viewportSize.height - cueSpace - bottomPad);

    const offsetRatio = safeOffset / REFERENCE_CARD_WIDTH;
    const heightPerWidth = 0.6 + Math.max(0, count - 1) * offsetRatio;

    const cardWidth = Math.round(
      clamp(
        Math.min(availW, availH / heightPerWidth, REFERENCE_CARD_WIDTH),
        170,
        REFERENCE_CARD_WIDTH,
      ),
    );
    const cardHeight = Math.round(cardWidth * 0.6);
    const scaledOffset = Math.max(
      6,
      Math.round(safeOffset * (cardWidth / REFERENCE_CARD_WIDTH)),
    );
    const scaledRadius = Math.max(
      6,
      Math.round(safeRadius * (cardWidth / REFERENCE_CARD_WIDTH)),
    );
    const deckHeight = cardHeight + Math.max(0, count - 1) * scaledOffset;
    const enterDistance = Math.round(viewportSize.height * 0.85 + cardHeight * 0.35);

    return {
      isTight,
      cardWidth,
      cardHeight,
      scaledOffset,
      scaledRadius,
      deckHeight,
      enterDistance,
    };
  }, [count, safeOffset, safeRadius, showHint, viewportSize.height, viewportSize.width]);

  const runwayHeight = useMemo(() => {
    const extraTravel = Math.max(1, count - 1) * safeScrollPerCard;
    return Math.max(viewportSize.height + 1, viewportSize.height + extraTravel);
  }, [count, safeScrollPerCard, viewportSize.height]);

  const hintOpacity = useTransform(progressMv, [0, 0.14], [1, 0.32]);

  const customVars = useMemo<React.CSSProperties>(() => {
    const vars: Record<string, string> = {};
    if (stageColor) {
      vars['--kcs-bg'] = stageColor;
      const lum = parseHexLuminance(stageColor);
      if (lum !== null) {
        const isLight = lum > 0.179;
        vars['--kcs-ink'] = isLight ? '#111111' : '#f5f5f5';
        vars['--kcs-muted'] = isLight ? '#666666' : '#a1a1a1';
        vars['--kcs-hairline'] = isLight
          ? 'rgb(0 0 0 / 0.18)'
          : 'rgb(255 255 255 / 0.22)';
        vars['--kcs-card-ring'] = isLight
          ? 'rgb(0 0 0 / 0.12)'
          : 'rgb(255 255 255 / 0.16)';
      }
    }
    if (accentColor) {
      vars['--kcs-accent'] = accentColor;
    }
    return vars as React.CSSProperties;
  }, [accentColor, stageColor]);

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
          ? `kleos-css-scroll relative w-full overflow-y-auto rounded-[18px] border ${className}`
          : 'kleos-css-scroll relative w-full overflow-y-auto rounded-[18px] border'
      }
      style={{
        height: typeof height === 'number' ? `${height}px` : height,
        backgroundColor: 'var(--kcs-bg)',
        borderColor: 'var(--kcs-border)',
        ...customVars,
        ...style,
      }}
    >
      <style href="kleos-card-stack-scroll" precedence="default">
        {SCOPED_STYLES}
      </style>

      {/* Native vertical scroll runway */}
      <div
        className="relative w-full"
        style={{ height: `${runwayHeight}px` }}
      >
        {/* Sticky centered deck stage */}
        <div
          className="sticky top-0 flex w-full flex-col items-center justify-center overflow-hidden px-3"
          style={{ height: `${viewportSize.height}px` }}
        >
          {/* Small centered scroll cue with vertical hairline */}
          {showHint &&
            (reducedMotion ? (
              <div
                aria-hidden="true"
                style={{ opacity: 0.72 }}
                className="pointer-events-none mb-2 flex flex-col items-center gap-1"
              >
                <span
                  className="font-mono text-[9.5px] uppercase tracking-[0.2em]"
                  style={{ color: 'var(--kcs-muted)' }}
                >
                  {scrollHint}
                </span>
                <span
                  className="block w-px"
                  style={{
                    height: metrics.isTight ? '8px' : '14px',
                    backgroundColor: 'var(--kcs-hairline)',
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
                  className="font-mono text-[9.5px] uppercase tracking-[0.2em]"
                  style={{ color: 'var(--kcs-muted)' }}
                >
                  {scrollHint}
                </span>
                <span
                  className="block w-px"
                  style={{
                    height: metrics.isTight ? '8px' : '14px',
                    backgroundColor: 'var(--kcs-hairline)',
                  }}
                />
              </motion.div>
            ))}

          {/* Centered landscape 5:3 staggered card stack */}
          <div
            className="relative shrink-0"
            style={{
              width: `${metrics.cardWidth}px`,
              height: `${metrics.deckHeight}px`,
            }}
          >
            {items.map((item, idx) => (
              <StackCardLayer
                key={item.id}
                item={item}
                index={idx}
                count={count}
                progress={progressMv}
                cardWidth={metrics.cardWidth}
                cardHeight={metrics.cardHeight}
                layerTop={idx * metrics.scaledOffset}
                enterDistance={metrics.enterDistance}
                scaleStep={safeScaleStep}
                radius={metrics.scaledRadius}
                showLabels={showLabels && !metrics.isTight}
                accentColor={accentColor}
                reducedMotion={reducedMotion}
                activeIndex={activeIndex}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
});
