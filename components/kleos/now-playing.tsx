'use client';

import React, { useMemo, useState } from 'react';

export interface NowPlayingProps {
  /** Track title displayed prominently in the marquee. */
  title?: string;
  /** Artist name displayed beside the track title. */
  artist?: string;
  /** Optional album name appended after the artist. */
  album?: string;
  /** Album artwork URL. */
  coverSrc?: string;
  /** Accessible alt text for the album artwork. */
  coverAlt?: string;
  /** External track URL (e.g. Spotify). Renders the card as a new-tab link when valid. */
  href?: string;
  /** Accessible label for the card link or region. */
  ariaLabel?: string;
  /** Uppercase eyebrow label displayed beside the equalizer bars. */
  label?: string;
  /** Displays the Spotify glyph on the trailing edge of the card. */
  showSpotifyIcon?: boolean;
  /** Full horizontal marquee loop duration in seconds (lower scrolls faster). */
  marqueeDuration?: number;
  /** Equalizer bar animation cycle duration in seconds. */
  equalizerDuration?: number;
  /** Pauses the horizontal marquee while hovering or focusing the card. */
  pauseOnHover?: boolean;
  /** Pauses both the equalizer and marquee animations. */
  paused?: boolean;
  /** Optional custom equalizer bar color (hex or CSS color). Defaults to #2f7d40 (light) / #7cb87c (dark). */
  accentColor?: string;
  /** Optional custom card surface color (hex or CSS color). Automatically adapts borders, hover fill, and text contrast. */
  surfaceColor?: string;
  /** Additional CSS classes applied to the outer container. */
  className?: string;
  /** Additional inline styles applied to the outer container. */
  style?: React.CSSProperties;
}

const DEFAULT_TITLE = 'Breathe';
const DEFAULT_ARTIST = 'Yeat';
const DEFAULT_ALBUM = '2093';
const DEFAULT_COVER_SRC = 'https://eshaan-dev.vercel.app/music/breathe.jpg';
const DEFAULT_HREF = 'https://open.spotify.com/track/5NAOhPAZ57eFAXr3qatS6i';
const DEFAULT_LABEL = 'LISTENING TO';

const TRACK_COPIES = ['copy-1', 'copy-2', 'copy-3'] as const;

const NOW_PLAYING_STYLES = `
@keyframes knpEqBars {
  0%,
  100% {
    transform: scaleY(0.3);
  }
  50% {
    transform: scaleY(1);
  }
}

@keyframes knpMarqueeLeft {
  from {
    transform: translateX(0);
  }
  to {
    transform: translateX(-50%);
  }
}

@layer components {
  .kleos-now-playing {
    --knp-label: #595959;
    --knp-ink: #111111;
    --knp-muted: #595959;
    --knp-dim: #737373;
    --knp-border-subtle: #e5e5e7;
    --knp-border-tag: #c4c4c8;
    --knp-fill-ghost: #f7f7f8;
    --knp-fill-tag: #efefef;
    --knp-accent: #2f7d40;

    width: 100%;
    max-width: 242px;
    min-width: 0;
    box-sizing: border-box;
  }

  @media (prefers-color-scheme: dark) {
    :where(:root:not(.light):not([data-theme="light"])) .kleos-now-playing {
      --knp-label: #888888;
      --knp-ink: #f5f5f5;
      --knp-muted: #888888;
      --knp-dim: #777777;
      --knp-border-subtle: #222222;
      --knp-border-tag: #444444;
      --knp-fill-ghost: #111111;
      --knp-fill-tag: #151515;
      --knp-accent: #7cb87c;
    }
  }

  :where(.light, [data-theme="light"]) .kleos-now-playing,
  .kleos-now-playing:where(.light, [data-theme="light"]) {
    --knp-label: #595959;
    --knp-ink: #111111;
    --knp-muted: #595959;
    --knp-dim: #737373;
    --knp-border-subtle: #e5e5e7;
    --knp-border-tag: #c4c4c8;
    --knp-fill-ghost: #f7f7f8;
    --knp-fill-tag: #efefef;
    --knp-accent: #2f7d40;
  }

  :where(.dark, [data-theme="dark"]) .kleos-now-playing,
  .kleos-now-playing:where(.dark, [data-theme="dark"]) {
    --knp-label: #888888;
    --knp-ink: #f5f5f5;
    --knp-muted: #888888;
    --knp-dim: #777777;
    --knp-border-subtle: #222222;
    --knp-border-tag: #444444;
    --knp-fill-ghost: #111111;
    --knp-fill-tag: #151515;
    --knp-accent: #7cb87c;
  }

  .kleos-now-playing .knp-label {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0 0 9px;
    font-family: var(--font-mono, "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
    font-size: 11px;
    line-height: 15px;
    font-weight: 400;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--knp-label);
  }

  .kleos-now-playing .knp-eq {
    display: inline-flex;
    align-items: flex-end;
    gap: 2px;
    height: 12px;
    flex-shrink: 0;
  }

  .kleos-now-playing .knp-eq-bar {
    width: 2px;
    height: 100%;
    border-radius: 1px;
    background-color: var(--knp-accent);
    transform-origin: bottom;
  }

  .kleos-now-playing .knp-eq-bar:nth-child(1) {
    transform: scaleY(0.55);
  }

  .kleos-now-playing .knp-eq-bar:nth-child(2) {
    transform: scaleY(0.95);
  }

  .kleos-now-playing .knp-eq-bar:nth-child(3) {
    transform: scaleY(0.4);
  }

  .kleos-now-playing .knp-card {
    display: flex;
    align-items: center;
    gap: 11px;
    width: 100%;
    box-sizing: border-box;
    border: 1px solid var(--knp-border-subtle);
    border-radius: 13px;
    background-color: var(--knp-fill-ghost);
    padding: 8px 12px 8px 8px;
    color: inherit;
    text-decoration: none;
    transition:
      border-color 180ms ease,
      background-color 180ms ease,
      transform 180ms ease;
  }

  .kleos-now-playing .knp-card:hover,
  .kleos-now-playing .knp-card:focus-visible {
    border-color: var(--knp-border-tag);
    background-color: var(--knp-fill-tag);
    transform: translateY(-1px);
  }

  .kleos-now-playing .knp-card:focus-visible {
    outline: 1px solid var(--knp-ink);
    outline-offset: 3px;
  }

  .kleos-now-playing .knp-cover {
    width: 42px;
    height: 42px;
    border-radius: 8px;
    object-fit: cover;
    flex-shrink: 0;
    display: block;
    transition: transform 350ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .kleos-now-playing .knp-cover-fallback {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 42px;
    height: 42px;
    border-radius: 8px;
    flex-shrink: 0;
    background-color: var(--knp-border-subtle);
    color: var(--knp-muted);
    transition: transform 350ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .kleos-now-playing .knp-card:hover .knp-cover,
  .kleos-now-playing .knp-card:focus-visible .knp-cover,
  .kleos-now-playing .knp-card:hover .knp-cover-fallback,
  .kleos-now-playing .knp-card:focus-visible .knp-cover-fallback {
    transform: scale(1.05) rotate(-2deg);
  }

  .kleos-now-playing .knp-marquee {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    -webkit-mask-image: linear-gradient(
      90deg,
      transparent,
      #000 8%,
      #000 92%,
      transparent
    );
    mask-image: linear-gradient(
      90deg,
      transparent,
      #000 8%,
      #000 92%,
      transparent
    );
  }

  .kleos-now-playing .knp-marquee-track {
    display: flex;
    width: max-content;
  }

  .kleos-now-playing .knp-marquee-half {
    display: flex;
    align-items: center;
    flex-shrink: 0;
  }

  .kleos-now-playing .knp-item {
    display: inline-flex;
    align-items: center;
    font-family: var(--font-sans, "Inter", -apple-system, BlinkMacSystemFont, sans-serif);
    font-size: 13.5px;
    line-height: 18px;
    white-space: nowrap;
    padding-right: 24px;
  }

  .kleos-now-playing .knp-song {
    font-weight: 500;
    color: var(--knp-ink);
  }

  .kleos-now-playing .knp-sep {
    padding: 0 6px;
    color: var(--knp-dim);
  }

  .kleos-now-playing .knp-meta {
    color: var(--knp-muted);
  }

  .kleos-now-playing .knp-spotify {
    flex-shrink: 0;
    color: var(--knp-muted);
    transition: color 180ms ease;
  }

  .kleos-now-playing .knp-card:hover .knp-spotify,
  .kleos-now-playing .knp-card:focus-visible .knp-spotify {
    color: var(--knp-ink);
  }

  @media (prefers-reduced-motion: no-preference) {
    .kleos-now-playing[data-paused="false"] .knp-eq-bar {
      animation: knpEqBars var(--knp-eq-duration, 1.1s) ease-in-out infinite;
    }

    .kleos-now-playing[data-paused="false"] .knp-eq-bar:nth-child(2) {
      animation-delay: var(--knp-eq-delay-2, -0.45s);
    }

    .kleos-now-playing[data-paused="false"] .knp-eq-bar:nth-child(3) {
      animation-delay: var(--knp-eq-delay-3, -0.8s);
    }

    .kleos-now-playing[data-paused="false"] .knp-marquee-track {
      animation: knpMarqueeLeft var(--knp-marquee-duration, 26s) linear infinite;
    }

    .kleos-now-playing[data-pause-on-hover="true"] .knp-card:hover .knp-marquee-track,
    .kleos-now-playing[data-pause-on-hover="true"] .knp-card:focus-visible .knp-marquee-track {
      animation-play-state: paused;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .kleos-now-playing .knp-marquee {
      -webkit-mask-image: linear-gradient(90deg, #000 0%, #000 90%, transparent);
      mask-image: linear-gradient(90deg, #000 0%, #000 90%, transparent);
    }

    .kleos-now-playing .knp-card,
    .kleos-now-playing .knp-cover,
    .kleos-now-playing .knp-cover-fallback {
      transition:
        border-color 180ms ease,
        background-color 180ms ease;
    }

    .kleos-now-playing .knp-card:hover,
    .kleos-now-playing .knp-card:focus-visible,
    .kleos-now-playing .knp-card:hover .knp-cover,
    .kleos-now-playing .knp-card:focus-visible .knp-cover,
    .kleos-now-playing .knp-card:hover .knp-cover-fallback,
    .kleos-now-playing .knp-card:focus-visible .knp-cover-fallback {
      transform: none;
    }
  }

  @media (max-width: 600px) {
    .kleos-now-playing {
      max-width: 100%;
    }
  }
}
`;

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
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

function SpotifyIcon() {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className="knp-spotify"
    >
      <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.503 17.308a.748.748 0 0 1-1.029.248c-2.818-1.722-6.365-2.111-10.542-1.157a.75.75 0 0 1-.334-1.462c4.571-1.044 8.493-.595 11.657 1.339a.75.75 0 0 1 .248 1.032zm1.468-3.266a.937.937 0 0 1-1.288.309c-3.225-1.982-8.141-2.556-11.955-1.398a.937.937 0 1 1-.545-1.793c4.357-1.323 9.772-.682 13.479 1.595a.937.937 0 0 1 .309 1.287zm.126-3.401c-3.868-2.297-10.248-2.509-13.941-1.388a1.124 1.124 0 1 1-.653-2.152c4.239-1.287 11.286-1.038 15.738 1.605a1.124 1.124 0 0 1-1.144 1.935z" />
    </svg>
  );
}

function DiscFallbackIcon() {
  return (
    <svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="2.5" />
    </svg>
  );
}

type CssVarStyle = React.CSSProperties & Record<`--${string}`, string>;

export function NowPlaying({
  title = DEFAULT_TITLE,
  artist = DEFAULT_ARTIST,
  album = DEFAULT_ALBUM,
  coverSrc = DEFAULT_COVER_SRC,
  coverAlt,
  href = DEFAULT_HREF,
  ariaLabel,
  label = DEFAULT_LABEL,
  showSpotifyIcon = true,
  marqueeDuration = 26,
  equalizerDuration = 1.1,
  pauseOnHover = true,
  paused = false,
  accentColor,
  surfaceColor,
  className,
  style,
}: NowPlayingProps) {
  const [failedCoverSrc, setFailedCoverSrc] = useState<string | null>(null);

  const safeMarqueeDuration = clamp(
    Number.isFinite(marqueeDuration) ? marqueeDuration : 26,
    6,
    90,
  );
  const safeEqDuration = clamp(
    Number.isFinite(equalizerDuration) ? equalizerDuration : 1.1,
    0.4,
    3,
  );

  const eqDelay2 = `${(-0.45 * (safeEqDuration / 1.1)).toFixed(3)}s`;
  const eqDelay3 = `${(-0.8 * (safeEqDuration / 1.1)).toFixed(3)}s`;

  const rootStyle = useMemo<CssVarStyle>(() => {
    const vars: CssVarStyle = {
      ...style,
      '--knp-marquee-duration': `${safeMarqueeDuration}s`,
      '--knp-eq-duration': `${safeEqDuration}s`,
      '--knp-eq-delay-2': eqDelay2,
      '--knp-eq-delay-3': eqDelay3,
    };
    if (accentColor?.trim()) {
      vars['--knp-accent'] = accentColor.trim();
    }
    return vars;
  }, [accentColor, eqDelay2, eqDelay3, safeEqDuration, safeMarqueeDuration, style]);

  const cardStyle = useMemo<CssVarStyle | undefined>(() => {
    const surface = surfaceColor?.trim();
    if (!surface) return undefined;
    const lum = getRelativeLuminance(surface);
    const isLight = lum === null ? true : lum > 0.179;
    return {
      '--knp-fill-ghost': surface,
      '--knp-fill-tag': isLight
        ? `color-mix(in srgb, ${surface} 93%, #000000)`
        : `color-mix(in srgb, ${surface} 90%, #ffffff)`,
      '--knp-border-subtle': isLight
        ? 'rgba(17, 17, 17, 0.12)'
        : 'rgba(255, 255, 255, 0.14)',
      '--knp-border-tag': isLight
        ? 'rgba(17, 17, 17, 0.28)'
        : 'rgba(255, 255, 255, 0.28)',
      '--knp-ink': isLight ? '#111111' : '#f5f5f5',
      '--knp-muted': isLight
        ? 'rgba(17, 17, 17, 0.64)'
        : 'rgba(245, 245, 245, 0.66)',
      '--knp-dim': isLight
        ? 'rgba(17, 17, 17, 0.42)'
        : 'rgba(245, 245, 245, 0.46)',
    };
  }, [surfaceColor]);

  const resolvedHref = parseSafeHttpsUrl(href);
  const trimmedCover = coverSrc?.trim();
  const showCoverImage = Boolean(trimmedCover) && failedCoverSrc !== trimmedCover;
  const trimmedAlbum = album?.trim();
  const resolvedCoverAlt =
    coverAlt ?? (trimmedAlbum ? `${trimmedAlbum} album cover` : `${title} album cover`);
  const resolvedTrackText = trimmedAlbum
    ? `${title} · ${artist} · ${trimmedAlbum}`
    : `${title} · ${artist}`;
  const resolvedLinkLabel =
    ariaLabel ?? `${resolvedTrackText} — open in Spotify`;

  const renderTrackHalf = (hidden: boolean) => (
    <div className="knp-marquee-half" aria-hidden={hidden || undefined}>
      {TRACK_COPIES.map((copyId, copyIndex) => (
        <span
          key={`${copyId}-${title}`}
          aria-hidden={hidden || copyIndex > 0 || undefined}
          className="knp-item"
        >
          <span className="knp-song">{title}</span>{' '}
          <span className="knp-sep">·</span>{' '}
          <span className="knp-meta">{artist}</span>
          {trimmedAlbum ? (
            <>
              {' '}
              <span className="knp-sep">·</span>{' '}
              <span className="knp-meta">{trimmedAlbum}</span>
            </>
          ) : null}
        </span>
      ))}
    </div>
  );

  const cardBody = (
    <>
      {showCoverImage && trimmedCover ? (
        <img
          src={trimmedCover}
          alt={resolvedCoverAlt}
          width={42}
          height={42}
          draggable={false}
          onError={() => setFailedCoverSrc(trimmedCover)}
          className="knp-cover"
        />
      ) : (
        <span aria-hidden="true" className="knp-cover-fallback">
          <DiscFallbackIcon />
        </span>
      )}
      <div className="knp-marquee">
        <div className="knp-marquee-track">
          {renderTrackHalf(false)}
          {renderTrackHalf(true)}
        </div>
      </div>
      {showSpotifyIcon ? <SpotifyIcon /> : null}
    </>
  );

  return (
    <section
      aria-label={label}
      data-paused={paused ? 'true' : 'false'}
      data-pause-on-hover={pauseOnHover ? 'true' : 'false'}
      style={rootStyle}
      className={cx('kleos-now-playing', className)}
    >
      <style>{NOW_PLAYING_STYLES}</style>
      <p className="knp-label">
        <span className="knp-eq" aria-hidden="true">
          <span className="knp-eq-bar" />
          <span className="knp-eq-bar" />
          <span className="knp-eq-bar" />
        </span>
        <span>{label}</span>
      </p>
      {resolvedHref ? (
        <a
          href={resolvedHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={resolvedLinkLabel}
          style={cardStyle}
          className="knp-card"
        >
          {cardBody}
        </a>
      ) : (
        <div style={cardStyle} className="knp-card">
          {cardBody}
        </div>
      )}
    </section>
  );
}
