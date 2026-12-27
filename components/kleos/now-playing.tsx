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
import { motion, useAnimationFrame, useMotionValue } from 'motion/react';
import { ArrowUpRight, Disc3, Pause, Play } from 'lucide-react';

export interface NowPlayingProps {
  /** Track title displayed prominently in the scrolling metadata line. */
  title: string;
  /** Artist or composer name. */
  artist: string;
  /** Optional album or release name. */
  album?: string;
  /** Album artwork URL. Renders a monochrome disc fallback when omitted or unavailable. */
  coverSrc?: string;
  /** Accessible alternative text for the album artwork. */
  coverAlt?: string;
  /** Optional external https:// track URL opened in a new tab via a dedicated action button. */
  href?: string;
  /** Accessible label for the optional external track link. */
  externalLinkLabel?: string;
  /** Optional eyebrow label shown beside the equalizer when playing. */
  label?: string;
  /** Optional eyebrow label shown beside the equalizer when paused. */
  pausedLabel?: string;
  /** Controlled visual playing state for the equalizer and horizontal ticker. */
  playing?: boolean;
  /** Initial visual playing state when uncontrolled. */
  defaultPlaying?: boolean;
  /** Fired when the user toggles the visual pause/resume control. */
  onPlayingChange?: (playing: boolean) => void;
  /** Horizontal ticker speed in pixels per second. */
  tickerSpeed?: number;
  /** Pause the horizontal ticker while hovered or keyboard-focused. */
  pauseOnHover?: boolean;
  /** Equalizer animation cycle duration in seconds. */
  equalizerDuration?: number;
  /** Optional custom card surface color (hex). Defaults to adaptive monochrome. */
  surfaceColor?: string;
  /** Optional custom accent color (hex) for the equalizer bars. Defaults to adaptive monochrome. */
  accentColor?: string;
  /** Additional CSS classes on the outer container. */
  className?: string;
}

const TICKER_COPIES = [0, 1, 2, 3] as const;

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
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

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return [r, g, b];
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return [r, g, b];
  }
  return null;
}

function getRelativeLuminance(hex: string): number | null {
  const rgb = parseHexRgb(hex);
  if (!rgb) return null;
  const toLinear = (channel: number) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return (
    0.2126 * toLinear(rgb[0]) +
    0.7152 * toLinear(rgb[1]) +
    0.0722 * toLinear(rgb[2])
  );
}

function parseSafeHttpsUrl(raw?: string): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return undefined;
    const host = parsed.hostname;
    if (!host || !host.includes('.') || host.startsWith('.') || host.endsWith('.')) {
      return undefined;
    }
    return parsed.toString();
  } catch {
    return undefined;
  }
}

function Equalizer({
  active,
  reducedMotion,
  duration,
  accentColor,
}: {
  active: boolean;
  reducedMotion: boolean;
  duration: number;
  accentColor?: string;
}) {
  const baseDuration = Math.max(0.45, duration);
  const scales: [number[], number[], number[]] = [
    [0.34, 0.92, 0.45, 0.78, 0.34],
    [0.52, 1, 0.38, 0.88, 0.52],
    [0.3, 0.72, 0.96, 0.42, 0.3],
  ];
  const barDurations = [
    baseDuration,
    baseDuration * 0.84,
    baseDuration * 1.08,
  ];
  const staticHeights = [0.55, 0.95, 0.42];

  return (
    <span
      aria-hidden="true"
      className="inline-flex h-3 items-end gap-[2px]"
    >
      {[0, 1, 2].map((index) => (
        <motion.span
          key={index}
          style={
            active && accentColor ? { backgroundColor: accentColor } : undefined
          }
          className={cx(
            'block h-full w-[2px] origin-bottom rounded-full transition-colors duration-200',
            active
              ? accentColor
                ? ''
                : 'bg-neutral-950 dark:bg-white'
              : 'bg-neutral-400/70 dark:bg-neutral-600',
          )}
          initial={false}
          animate={
            active
              ? reducedMotion
                ? { scaleY: staticHeights[index] }
                : { scaleY: scales[index] }
              : { scaleY: 0.24 }
          }
          transition={
            active && !reducedMotion
              ? {
                  repeat: Infinity,
                  duration: barDurations[index],
                  ease: 'easeInOut',
                  delay: index * 0.12,
                }
              : { duration: reducedMotion ? 0 : 0.22, ease: 'easeOut' }
          }
        />
      ))}
    </span>
  );
}

export function NowPlaying({
  title,
  artist,
  album,
  coverSrc,
  coverAlt,
  href,
  externalLinkLabel,
  label = 'Now playing',
  pausedLabel = 'Paused',
  playing,
  defaultPlaying = true,
  onPlayingChange,
  tickerSpeed = 32,
  pauseOnHover = true,
  equalizerDuration = 1.05,
  surfaceColor,
  accentColor,
  className,
}: NowPlayingProps) {
  const widgetId = useId();
  const prefersReducedMotion = useHydratedReducedMotion();
  const isControlled = playing !== undefined;

  const [uncontrolledPlaying, setUncontrolledPlaying] =
    useState<boolean>(defaultPlaying);
  const [hovered, setHovered] = useState<boolean>(false);
  const [focusedWithin, setFocusedWithin] = useState<boolean>(false);
  const [coverFailed, setCoverFailed] = useState<boolean>(false);

  const isPlaying = isControlled ? playing : uncontrolledPlaying;

  const sectionRef = useRef<HTMLElement | null>(null);
  const halfRef = useRef<HTMLDivElement | null>(null);
  const halfWidthRef = useRef<number>(0);
  const offsetRef = useRef<number>(0);
  const x = useMotionValue(0);

  useEffect(() => {
    setCoverFailed(false);
  }, [coverSrc]);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;

    const handlePointerEnter = () => setHovered(true);
    const handlePointerLeave = () => setHovered(false);
    const handleFocusIn = () => setFocusedWithin(true);
    const handleFocusOut = (event: FocusEvent) => {
      const next = event.relatedTarget as Node | null;
      if (next && node.contains(next)) return;
      setFocusedWithin(false);
    };

    node.addEventListener('pointerenter', handlePointerEnter);
    node.addEventListener('pointerleave', handlePointerLeave);
    node.addEventListener('focusin', handleFocusIn);
    node.addEventListener('focusout', handleFocusOut);
    return () => {
      node.removeEventListener('pointerenter', handlePointerEnter);
      node.removeEventListener('pointerleave', handlePointerLeave);
      node.removeEventListener('focusin', handleFocusIn);
      node.removeEventListener('focusout', handleFocusOut);
    };
  }, []);

  useLayoutEffect(() => {
    const el = halfRef.current;
    if (!el) return;

    const updateWidth = () => {
      const nextWidth = el.getBoundingClientRect().width;
      halfWidthRef.current = nextWidth;
      if (nextWidth > 0 && offsetRef.current >= nextWidth) {
        offsetRef.current %= nextWidth;
        x.set(-offsetRef.current);
      }
    };

    updateWidth();

    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, [title, artist, album, prefersReducedMotion, x]);

  useEffect(() => {
    if (prefersReducedMotion) {
      offsetRef.current = 0;
      x.set(0);
    }
  }, [prefersReducedMotion, x]);

  const isTickerPausedByInteraction =
    pauseOnHover && (hovered || focusedWithin);
  const shouldScrollTicker =
    isPlaying &&
    !prefersReducedMotion &&
    !isTickerPausedByInteraction &&
    tickerSpeed > 0;

  useAnimationFrame((_, delta) => {
    if (!shouldScrollTicker) return;
    const halfWidth = halfWidthRef.current;
    if (halfWidth <= 0) return;

    const clampedDelta = Math.min(delta, 50);
    const nextOffset =
      (offsetRef.current + (tickerSpeed * clampedDelta) / 1000) % halfWidth;
    offsetRef.current = nextOffset;
    x.set(-nextOffset);
  });

  const handleTogglePlaying = useCallback(() => {
    const next = !isPlaying;
    if (!isControlled) {
      setUncontrolledPlaying(next);
    }
    onPlayingChange?.(next);
  }, [isControlled, isPlaying, onPlayingChange]);

  const surfaceTokens = useMemo(() => {
    if (!surfaceColor) {
      return {
        isCustom: false,
        isLight: true,
        cardStyle: undefined as React.CSSProperties | undefined,
        titleColor: undefined as string | undefined,
        mutedColor: undefined as string | undefined,
        sepColor: undefined as string | undefined,
        controlStyle: undefined as React.CSSProperties | undefined,
      };
    }

    const lum = getRelativeLuminance(surfaceColor);
    const isLight = lum === null ? true : lum > 0.179;
    return {
      isCustom: true,
      isLight,
      cardStyle: {
        backgroundColor: surfaceColor,
        borderColor: isLight
          ? 'rgba(10, 10, 10, 0.12)'
          : 'rgba(255, 255, 255, 0.13)',
        color: isLight ? '#0a0a0a' : '#f5f5f5',
      } satisfies React.CSSProperties,
      titleColor: isLight ? '#0a0a0a' : '#f5f5f5',
      mutedColor: isLight
        ? 'rgba(10, 10, 10, 0.68)'
        : 'rgba(245, 245, 245, 0.68)',
      sepColor: isLight
        ? 'rgba(10, 10, 10, 0.28)'
        : 'rgba(245, 245, 245, 0.28)',
      controlStyle: {
        color: isLight
          ? 'rgba(10, 10, 10, 0.72)'
          : 'rgba(245, 245, 245, 0.76)',
        borderColor: isLight
          ? 'rgba(10, 10, 10, 0.12)'
          : 'rgba(255, 255, 255, 0.14)',
        backgroundColor: isLight
          ? 'rgba(10, 10, 10, 0.04)'
          : 'rgba(255, 255, 255, 0.06)',
      } satisfies React.CSSProperties,
    };
  }, [surfaceColor]);

  const resolvedCoverAlt =
    coverAlt ?? (album ? `${album} cover artwork` : `${title} cover artwork`);
  const resolvedHref = parseSafeHttpsUrl(href);
  const resolvedLinkLabel =
    externalLinkLabel ?? `Open ${title} by ${artist} in a new tab`;

  const renderMetadataItems = (keyPrefix: string) =>
    TICKER_COPIES.map((copy) => (
      <span
        key={`${keyPrefix}-${copy}`}
        className="inline-flex shrink-0 items-center pr-6 text-[13px] leading-[18px] whitespace-nowrap"
      >
        <span
          style={
            surfaceTokens.titleColor
              ? { color: surfaceTokens.titleColor }
              : undefined
          }
          className={cx(
            'font-medium tracking-[-0.01em]',
            !surfaceTokens.isCustom && 'text-neutral-950 dark:text-neutral-50',
          )}
        >
          {title}
        </span>
        <span
          aria-hidden="true"
          style={
            surfaceTokens.sepColor
              ? { color: surfaceTokens.sepColor }
              : undefined
          }
          className={cx(
            'px-1.5',
            !surfaceTokens.isCustom && 'text-neutral-300 dark:text-neutral-700',
          )}
        >
          ·
        </span>
        <span
          style={
            surfaceTokens.mutedColor
              ? { color: surfaceTokens.mutedColor }
              : undefined
          }
          className={cx(
            !surfaceTokens.isCustom && 'text-neutral-600 dark:text-neutral-400',
          )}
        >
          {artist}
        </span>
        {album ? (
          <>
            <span
              aria-hidden="true"
              style={
                surfaceTokens.sepColor
                  ? { color: surfaceTokens.sepColor }
                  : undefined
              }
              className={cx(
                'px-1.5',
                !surfaceTokens.isCustom &&
                  'text-neutral-300 dark:text-neutral-700',
              )}
            >
              ·
            </span>
            <span
              style={
                surfaceTokens.mutedColor
                  ? { color: surfaceTokens.mutedColor }
                  : undefined
              }
              className={cx(
                !surfaceTokens.isCustom &&
                  'text-neutral-600 dark:text-neutral-400',
              )}
            >
              {album}
            </span>
          </>
        ) : null}
      </span>
    ));

  const maskGradient =
    'linear-gradient(90deg, transparent 0%, #000 8%, #000 92%, transparent 100%)';

  return (
    <section
      ref={sectionRef}
      aria-labelledby={`${widgetId}-status`}
      data-playing={isPlaying ? 'true' : 'false'}
      data-paused-by-hover={isTickerPausedByInteraction ? 'true' : 'false'}
      className={cx('w-full max-w-[340px] min-w-0', className)}
    >
      {/* Status eyebrow with animated equalizer */}
      <div className="mb-2 flex items-center justify-between gap-2 px-0.5">
        <div className="flex min-w-0 items-center gap-2">
          <Equalizer
            active={isPlaying}
            reducedMotion={prefersReducedMotion}
            duration={equalizerDuration}
            accentColor={accentColor}
          />
          <span
            id={`${widgetId}-status`}
            className="truncate font-mono text-[10.5px] leading-none font-medium tracking-[0.12em] text-neutral-600 uppercase dark:text-neutral-400"
          >
            {isPlaying ? label : pausedLabel}
          </span>
        </div>

        {isTickerPausedByInteraction && isPlaying && !prefersReducedMotion ? (
          <span className="shrink-0 font-mono text-[10px] leading-none text-neutral-600 dark:text-neutral-400">
            holding
          </span>
        ) : null}
      </div>

      {/* Compact tactile metadata card */}
      <div
        style={surfaceTokens.cardStyle}
        className={cx(
          'group flex w-full min-w-0 items-center gap-2.5 rounded-[14px] border p-2 pr-2.5 transition-[border-color,box-shadow,background-color] duration-200',
          !surfaceTokens.isCustom &&
            'border-neutral-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_20px_-10px_rgba(0,0,0,0.08)] hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-950 dark:shadow-[0_1px_2px_rgba(0,0,0,0.45),0_10px_24px_-10px_rgba(0,0,0,0.7)] dark:hover:border-neutral-700',
          surfaceTokens.isCustom &&
            'shadow-[0_1px_2px_rgba(0,0,0,0.06),0_8px_20px_-10px_rgba(0,0,0,0.16)]',
        )}
      >
        {/* Album artwork */}
        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[9px] bg-neutral-100 ring-1 ring-black/10 dark:bg-neutral-900 dark:ring-white/12">
          {coverSrc && !coverFailed ? (
            <img
              src={coverSrc}
              alt={resolvedCoverAlt}
              draggable={false}
              onError={() => setCoverFailed(true)}
              className={cx(
                'h-full w-full object-cover transition-transform duration-300 ease-out',
                !prefersReducedMotion &&
                  'group-hover:scale-[1.05] group-hover:-rotate-1',
              )}
            />
          ) : (
            <span
              aria-hidden="true"
              className="flex h-full w-full items-center justify-center text-neutral-400 dark:text-neutral-500"
            >
              <Disc3 className="h-4.5 w-4.5" strokeWidth={1.75} />
            </span>
          )}
        </div>

        {/* Seamless horizontal masked ticker (static truncation under reduced motion) */}
        <div
          className="min-w-0 flex-1 overflow-hidden"
          style={
            prefersReducedMotion
              ? undefined
              : {
                  WebkitMaskImage: maskGradient,
                  maskImage: maskGradient,
                }
          }
        >
          <span className="sr-only">
            {album ? `${title} by ${artist}, from ${album}` : `${title} by ${artist}`}
          </span>
          {prefersReducedMotion ? (
            <div aria-hidden="true" className="truncate text-[13px] leading-[18px]">
              <span
                style={
                  surfaceTokens.titleColor
                    ? { color: surfaceTokens.titleColor }
                    : undefined
                }
                className={cx(
                  'font-medium tracking-[-0.01em]',
                  !surfaceTokens.isCustom &&
                    'text-neutral-950 dark:text-neutral-50',
                )}
              >
                {title}
              </span>
              <span
                aria-hidden="true"
                style={
                  surfaceTokens.sepColor
                    ? { color: surfaceTokens.sepColor }
                    : undefined
                }
                className={cx(
                  'px-1.5',
                  !surfaceTokens.isCustom &&
                    'text-neutral-300 dark:text-neutral-700',
                )}
              >
                ·
              </span>
              <span
                style={
                  surfaceTokens.mutedColor
                    ? { color: surfaceTokens.mutedColor }
                    : undefined
                }
                className={cx(
                  !surfaceTokens.isCustom &&
                    'text-neutral-600 dark:text-neutral-400',
                )}
              >
                {artist}
              </span>
              {album ? (
                <>
                  <span
                    aria-hidden="true"
                    style={
                      surfaceTokens.sepColor
                        ? { color: surfaceTokens.sepColor }
                        : undefined
                    }
                    className={cx(
                      'px-1.5',
                      !surfaceTokens.isCustom &&
                        'text-neutral-300 dark:text-neutral-700',
                    )}
                  >
                    ·
                  </span>
                  <span
                    style={
                      surfaceTokens.mutedColor
                        ? { color: surfaceTokens.mutedColor }
                        : undefined
                    }
                    className={cx(
                      !surfaceTokens.isCustom &&
                        'text-neutral-600 dark:text-neutral-400',
                    )}
                  >
                    {album}
                  </span>
                </>
              ) : null}
            </div>
          ) : (
            <motion.div
              aria-hidden="true"
              style={{ x }}
              className="flex w-max will-change-transform"
            >
              <div ref={halfRef} className="flex shrink-0 items-center">
                {renderMetadataItems('half-a')}
              </div>
              <div aria-hidden="true" className="flex shrink-0 items-center">
                {renderMetadataItems('half-b')}
              </div>
            </motion.div>
          )}
        </div>

        {/* User-initiated visual pause/resume + optional external link */}
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={handleTogglePlaying}
            aria-pressed={!isPlaying}
            aria-label={
              isPlaying
                ? `Pause ${title} visual ticker`
                : `Resume ${title} visual ticker`
            }
            title={isPlaying ? 'Pause' : 'Resume'}
            style={surfaceTokens.controlStyle}
            className={cx(
              'inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border transition-colors outline-none',
              'focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-1 dark:focus-visible:ring-white dark:focus-visible:ring-offset-neutral-950',
              !surfaceTokens.isCustom &&
                'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-300 hover:bg-neutral-100 hover:text-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-white',
              surfaceTokens.isCustom && 'hover:opacity-85',
            )}
          >
            {isPlaying ? (
              <Pause className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            ) : (
              <Play
                className="h-3.5 w-3.5 translate-x-[0.5px]"
                strokeWidth={2}
                aria-hidden="true"
              />
            )}
          </button>

          {resolvedHref ? (
            <a
              href={resolvedHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={resolvedLinkLabel}
              title="Open track"
              style={surfaceTokens.controlStyle}
              className={cx(
                'inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-colors outline-none',
                'focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-1 dark:focus-visible:ring-white dark:focus-visible:ring-offset-neutral-950',
                !surfaceTokens.isCustom &&
                  'border-neutral-200 bg-neutral-50 text-neutral-600 hover:border-neutral-300 hover:bg-neutral-100 hover:text-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400 dark:hover:border-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-white',
                surfaceTokens.isCustom && 'hover:opacity-85',
              )}
            >
              <ArrowUpRight
                className="h-3.5 w-3.5"
                strokeWidth={2}
                aria-hidden="true"
              />
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
}
