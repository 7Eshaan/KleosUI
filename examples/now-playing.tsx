'use client';

import React, { useMemo, useState } from 'react';
import { NowPlaying } from '@/components/kleos/now-playing';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
import { usePlaygroundCode } from '@/lib/playground';

const SITE_ORIGIN = 'https://kleosui.vercel.app';
const COVER_PATH = '/images/dune.jpg';

type TempoKey = 'calm' | 'balanced' | 'brisk';

const TEMPO_PRESETS: Record<TempoKey, { label: string; duration: number }> = {
  calm: { label: 'Calm', duration: 1.35 },
  balanced: { label: 'Balanced', duration: 1.05 },
  brisk: { label: 'Brisk', duration: 0.72 },
};

function parseValidHttpsUrl(raw: string): string | undefined {
  const trimmed = raw.trim();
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

interface NowPlayingConfig {
  title: string;
  artist: string;
  album: string;
  playing: boolean;
  externalUrl: string;
  tickerSpeed: number;
  tempoKey: TempoKey;
  pauseOnHover: boolean;
  surfaceColor: string | null;
  accentColor: string | null;
}

const DEFAULTS: NowPlayingConfig = {
  title: 'Glass Meridian',
  artist: 'Nora Halvorsen',
  album: 'Ochre Studies',
  playing: true,
  externalUrl: '',
  tickerSpeed: 32,
  tempoKey: 'balanced',
  pauseOnHover: true,
  surfaceColor: null,
  accentColor: null,
};

function buildUsageCode(cfg: NowPlayingConfig): string {
  const eqDuration = TEMPO_PRESETS[cfg.tempoKey].duration;
  const validHref = parseValidHttpsUrl(cfg.externalUrl);
  const props: string[] = [
    `      title={${JSON.stringify(cfg.title.trim() || DEFAULTS.title)}}`,
    `      artist={${JSON.stringify(cfg.artist.trim() || DEFAULTS.artist)}}`,
  ];

  if (cfg.album.trim()) {
    props.push(`      album={${JSON.stringify(cfg.album.trim())}}`);
  }

  props.push(`      coverSrc={${JSON.stringify(`${SITE_ORIGIN}${COVER_PATH}`)}}`);

  if (validHref) {
    props.push(`      href={${JSON.stringify(validHref)}}`);
  }

  props.push('      playing={playing}');
  props.push('      onPlayingChange={setPlaying}');

  if (cfg.tickerSpeed !== DEFAULTS.tickerSpeed) {
    props.push(`      tickerSpeed={${cfg.tickerSpeed}}`);
  }
  if (!cfg.pauseOnHover) {
    props.push('      pauseOnHover={false}');
  }
  if (cfg.tempoKey !== DEFAULTS.tempoKey) {
    props.push(`      equalizerDuration={${eqDuration}}`);
  }
  if (cfg.surfaceColor) {
    props.push(`      surfaceColor={${JSON.stringify(cfg.surfaceColor)}}`);
  }
  if (cfg.accentColor) {
    props.push(`      accentColor={${JSON.stringify(cfg.accentColor)}}`);
  }

  return `'use client';

import { useState } from 'react';
import { NowPlaying } from '@/components/kleos/now-playing';

export function TrackCard() {
  const [playing, setPlaying] = useState(${cfg.playing});

  return (
    <NowPlaying
${props.join('\n')}
    />
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const { theme, mounted } = useTheme();
  const [title, setTitle] = useState<string>(DEFAULTS.title);
  const [artist, setArtist] = useState<string>(DEFAULTS.artist);
  const [album, setAlbum] = useState<string>(DEFAULTS.album);
  const [playing, setPlaying] = useState<boolean>(DEFAULTS.playing);
  const [externalUrl, setExternalUrl] = useState<string>(DEFAULTS.externalUrl);
  const [tickerSpeed, setTickerSpeed] = useState<number>(DEFAULTS.tickerSpeed);
  const [tempoKey, setTempoKey] = useState<TempoKey>(DEFAULTS.tempoKey);
  const [pauseOnHover, setPauseOnHover] = useState<boolean>(
    DEFAULTS.pauseOnHover,
  );
  const [surfaceColor, setSurfaceColor] = useState<string | null>(
    DEFAULTS.surfaceColor,
  );
  const [accentColor, setAccentColor] = useState<string | null>(
    DEFAULTS.accentColor,
  );

  const isDark = mounted && theme === 'dark';
  const defaultSurfaceHex = isDark ? '#0a0a0a' : '#ffffff';
  const defaultAccentHex = isDark ? '#ffffff' : '#0a0a0a';

  const validHref = useMemo(
    () => parseValidHttpsUrl(externalUrl),
    [externalUrl],
  );
  const hasInvalidUrl = externalUrl.trim().length > 0 && !validHref;

  const code = useMemo(
    () =>
      compact
        ? ''
        : buildUsageCode({
            title,
            artist,
            album,
            playing,
            externalUrl,
            tickerSpeed,
            tempoKey,
            pauseOnHover,
            surfaceColor,
            accentColor,
          }),
    [
      accentColor,
      album,
      artist,
      compact,
      externalUrl,
      pauseOnHover,
      playing,
      surfaceColor,
      tempoKey,
      tickerSpeed,
      title,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    return (
      <div className="flex h-full w-full min-w-0 items-center justify-center px-1">
        <NowPlaying
          title={DEFAULTS.title}
          artist={DEFAULTS.artist}
          album={DEFAULTS.album}
          coverSrc={COVER_PATH}
          className="max-w-[290px]"
        />
      </div>
    );
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 text-[var(--ink,#000000)]">
      {/* Preview stage */}
      <div className="flex min-h-[200px] w-full min-w-0 flex-col items-center justify-center gap-4 rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-8 dark:border-neutral-800 dark:bg-neutral-900/60 sm:min-h-[220px] sm:px-6">
        <NowPlaying
          title={title.trim() || DEFAULTS.title}
          artist={artist.trim() || DEFAULTS.artist}
          album={album.trim() || undefined}
          coverSrc={COVER_PATH}
          href={validHref}
          playing={playing}
          onPlayingChange={setPlaying}
          tickerSpeed={tickerSpeed}
          pauseOnHover={pauseOnHover}
          equalizerDuration={TEMPO_PRESETS[tempoKey].duration}
          surfaceColor={surfaceColor ?? undefined}
          accentColor={accentColor ?? undefined}
        />
        <span className="text-center font-mono text-[11px] text-[var(--ink-muted,#666666)]">
          {playing
            ? 'Visual ticker active · hover or focus card to hold'
            : 'Visual ticker paused by user'}
        </span>
      </div>

      {/* Controls */}
      <div className="rounded-xl border border-[var(--hairline,rgba(0,0,0,0.1))] bg-[var(--panel,#fafafa)] p-4">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase">
            Display &amp; Motion Controls
          </span>
          <span className="rounded-full border border-[var(--hairline,rgba(0,0,0,0.1))] bg-[var(--surface,#ffffff)] px-2 py-0.5 font-mono text-[10.5px] text-[var(--ink-muted,#666666)]">
            {playing ? 'Playing' : 'Paused'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="text-xs font-medium text-[var(--ink-muted,#666666)]">
              Track title
            </span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-8 w-full min-w-0 rounded-lg border border-[var(--hairline,rgba(0,0,0,0.12))] bg-[var(--surface,#ffffff)] px-2.5 text-xs text-[var(--ink,#000000)] outline-none transition-colors focus:border-[var(--ink,#000000)] focus:ring-2 focus:ring-[var(--ink,#000000)]/15"
            />
          </label>

          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="text-xs font-medium text-[var(--ink-muted,#666666)]">
              Artist
            </span>
            <input
              type="text"
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              className="h-8 w-full min-w-0 rounded-lg border border-[var(--hairline,rgba(0,0,0,0.12))] bg-[var(--surface,#ffffff)] px-2.5 text-xs text-[var(--ink,#000000)] outline-none transition-colors focus:border-[var(--ink,#000000)] focus:ring-2 focus:ring-[var(--ink,#000000)]/15"
            />
          </label>

          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="text-xs font-medium text-[var(--ink-muted,#666666)]">
              Album
            </span>
            <input
              type="text"
              value={album}
              onChange={(e) => setAlbum(e.target.value)}
              className="h-8 w-full min-w-0 rounded-lg border border-[var(--hairline,rgba(0,0,0,0.12))] bg-[var(--surface,#ffffff)] px-2.5 text-xs text-[var(--ink,#000000)] outline-none transition-colors focus:border-[var(--ink,#000000)] focus:ring-2 focus:ring-[var(--ink,#000000)]/15"
            />
          </label>

          <label className="flex min-w-0 flex-col gap-1.5 sm:col-span-2 lg:col-span-3">
            <span className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--ink-muted,#666666)]">
              <span>External track URL (optional)</span>
              {hasInvalidUrl ? (
                <span className="font-mono text-[10.5px] text-[var(--ink,#000000)]">
                  Must be a valid https:// link
                </span>
              ) : validHref ? (
                <span className="font-mono text-[10.5px] text-[var(--ink-muted,#666666)]">
                  Link button enabled
                </span>
              ) : null}
            </span>
            <input
              type="url"
              inputMode="url"
              spellCheck={false}
              autoComplete="off"
              placeholder="https://... (leave empty to hide external link)"
              value={externalUrl}
              aria-invalid={hasInvalidUrl || undefined}
              onChange={(e) => setExternalUrl(e.target.value)}
              className={`h-8 w-full min-w-0 rounded-lg border bg-[var(--surface,#ffffff)] px-2.5 font-mono text-xs text-[var(--ink,#000000)] outline-none transition-colors placeholder:font-sans placeholder:text-[var(--ink-muted,#666666)]/70 focus:ring-2 ${
                hasInvalidUrl
                  ? 'border-[var(--ink,#000000)] focus:border-[var(--ink,#000000)] focus:ring-[var(--ink,#000000)]/20'
                  : 'border-[var(--hairline,rgba(0,0,0,0.12))] focus:border-[var(--ink,#000000)] focus:ring-[var(--ink,#000000)]/15'
              }`}
            />
          </label>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="now-playing-speed"
                className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase"
              >
                Ticker Speed
              </label>
              <span className="font-mono text-xs tabular-nums text-[var(--ink-muted,#666666)]">
                {tickerSpeed} px/s
              </span>
            </div>
            <input
              id="now-playing-speed"
              type="range"
              min={12}
              max={72}
              step={4}
              value={tickerSpeed}
              onChange={(e) => setTickerSpeed(Number(e.target.value))}
              className="accent-[var(--ink,#000000)]"
            />
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase">
              Equalizer Pace
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(['calm', 'balanced', 'brisk'] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={tempoKey === key}
                  onClick={() => setTempoKey(key)}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink,#000000)] ${
                    tempoKey === key
                      ? 'bg-[var(--ink,#000000)] text-[var(--paper,#ffffff)]'
                      : 'bg-[var(--surface,#ffffff)] text-[var(--ink-muted,#666666)] ring-1 ring-[var(--hairline,rgba(0,0,0,0.1))] hover:text-[var(--ink,#000000)] dark:hover:bg-white/[0.06]'
                  }`}
                >
                  {TEMPO_PRESETS[key].label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase">
              Behavior
            </span>
            <div className="flex flex-wrap items-center gap-3 pt-0.5 text-xs font-medium text-[var(--ink,#000000)]">
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={pauseOnHover}
                  onChange={(e) => setPauseOnHover(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-[var(--ink,#000000)]"
                />
                Pause on hover
              </label>
            </div>
          </div>

          <ColorField
            label="Card surface"
            value={surfaceColor ?? defaultSurfaceHex}
            onChange={setSurfaceColor}
          />

          <ColorField
            label="Equalizer accent"
            value={accentColor ?? defaultAccentHex}
            onChange={setAccentColor}
          />
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'A compact monochrome music metadata display with album artwork, a seamless masked horizontal ticker that pauses on hover or focus, an animated equalizer, visual pause/resume controls, and an optional https:// external link. Displays metadata only with no audio playback.',
  dependencies: ['lucide-react', 'motion'],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'title',
      type: 'string',
      description: 'Track title displayed prominently in the metadata ticker.',
    },
    {
      name: 'artist',
      type: 'string',
      description: 'Artist or composer name.',
    },
    {
      name: 'album',
      type: 'string',
      description: 'Optional album or release name appended to the metadata line.',
    },
    {
      name: 'coverSrc',
      type: 'string',
      description:
        'Album artwork URL supplied by the consumer. Falls back to a monochrome disc icon when omitted or unavailable.',
    },
    {
      name: 'coverAlt',
      type: 'string',
      description:
        'Accessible alt text for the artwork. Defaults to the album or track title.',
    },
    {
      name: 'href',
      type: 'string',
      description:
        'Optional valid https:// track URL rendered as a separate new-tab action button. Invalid or non-HTTPS URLs are ignored.',
    },
    {
      name: 'externalLinkLabel',
      type: 'string',
      description: 'Accessible label for the optional external track link.',
    },
    {
      name: 'label',
      type: 'string',
      default: "'Now playing'",
      description: 'Eyebrow status label displayed beside the equalizer when playing.',
    },
    {
      name: 'pausedLabel',
      type: 'string',
      default: "'Paused'",
      description: 'Eyebrow status label displayed when paused by the user.',
    },
    {
      name: 'playing',
      type: 'boolean',
      description:
        'Controlled visual playing state for both the equalizer and scrolling ticker.',
    },
    {
      name: 'defaultPlaying',
      type: 'boolean',
      default: 'true',
      description: 'Initial visual playing state when uncontrolled.',
    },
    {
      name: 'onPlayingChange',
      type: '(playing: boolean) => void',
      description:
        'Fired when the user activates the visual pause/resume button.',
    },
    {
      name: 'tickerSpeed',
      type: 'number',
      default: '32',
      description: 'Horizontal marquee scroll speed in pixels per second.',
    },
    {
      name: 'pauseOnHover',
      type: 'boolean',
      default: 'true',
      description:
        'Temporarily pauses the horizontal ticker while the card is hovered or focused.',
    },
    {
      name: 'equalizerDuration',
      type: 'number',
      default: '1.05',
      description: 'Equalizer bar cycle duration in seconds.',
    },
    {
      name: 'surfaceColor',
      type: 'string',
      description:
        'Optional hex surface color for the card; automatically adapts foreground ink and borders.',
    },
    {
      name: 'accentColor',
      type: 'string',
      description:
        'Optional hex color applied to the active equalizer bars.',
    },
  ],
};
