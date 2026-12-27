'use client';

import React, { useMemo, useState } from 'react';
import { NowPlaying } from '@/components/kleos/now-playing';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
import { usePlaygroundCode } from '@/lib/playground';

const DEFAULT_COVER_URL = 'https://eshaan-dev.vercel.app/music/breathe.jpg';
const DEFAULT_SPOTIFY_URL =
  'https://open.spotify.com/track/5NAOhPAZ57eFAXr3qatS6i';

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
  label: string;
  href: string;
  marqueeDuration: number;
  equalizerDuration: number;
  pauseOnHover: boolean;
  showSpotifyIcon: boolean;
  paused: boolean;
  accentColor: string | null;
  surfaceColor: string | null;
}

const DEFAULTS: NowPlayingConfig = {
  title: 'Breathe',
  artist: 'Yeat',
  album: '2093',
  label: 'LISTENING TO',
  href: DEFAULT_SPOTIFY_URL,
  marqueeDuration: 26,
  equalizerDuration: 1.1,
  pauseOnHover: true,
  showSpotifyIcon: true,
  paused: false,
  accentColor: null,
  surfaceColor: null,
};

function buildUsageCode(cfg: NowPlayingConfig): string {
  const validHref = parseValidHttpsUrl(cfg.href);
  const props: string[] = [
    `      title={${JSON.stringify(cfg.title.trim() || DEFAULTS.title)}}`,
    `      artist={${JSON.stringify(cfg.artist.trim() || DEFAULTS.artist)}}`,
  ];

  if (cfg.album.trim()) {
    props.push(`      album={${JSON.stringify(cfg.album.trim())}}`);
  } else {
    props.push('      album=""');
  }

  props.push(`      coverSrc={${JSON.stringify(DEFAULT_COVER_URL)}}`);

  if (validHref) {
    props.push(`      href={${JSON.stringify(validHref)}}`);
  } else {
    props.push('      href=""');
  }

  if ((cfg.label.trim() || DEFAULTS.label) !== DEFAULTS.label) {
    props.push(`      label={${JSON.stringify(cfg.label.trim() || DEFAULTS.label)}}`);
  }
  if (!cfg.showSpotifyIcon) {
    props.push('      showSpotifyIcon={false}');
  }
  if (cfg.marqueeDuration !== DEFAULTS.marqueeDuration) {
    props.push(`      marqueeDuration={${cfg.marqueeDuration}}`);
  }
  if (Number(cfg.equalizerDuration.toFixed(1)) !== DEFAULTS.equalizerDuration) {
    props.push(
      `      equalizerDuration={${Number(cfg.equalizerDuration.toFixed(1))}}`,
    );
  }
  if (!cfg.pauseOnHover) {
    props.push('      pauseOnHover={false}');
  }
  if (cfg.paused) {
    props.push('      paused');
  }
  if (cfg.accentColor) {
    props.push(`      accentColor={${JSON.stringify(cfg.accentColor)}}`);
  }
  if (cfg.surfaceColor) {
    props.push(`      surfaceColor={${JSON.stringify(cfg.surfaceColor)}}`);
  }

  return `import { NowPlaying } from '@/components/kleos/now-playing';

export function ListeningWidget() {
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
  const [label, setLabel] = useState<string>(DEFAULTS.label);
  const [href, setHref] = useState<string>(DEFAULTS.href);
  const [marqueeDuration, setMarqueeDuration] = useState<number>(
    DEFAULTS.marqueeDuration,
  );
  const [equalizerDuration, setEqualizerDuration] = useState<number>(
    DEFAULTS.equalizerDuration,
  );
  const [pauseOnHover, setPauseOnHover] = useState<boolean>(
    DEFAULTS.pauseOnHover,
  );
  const [showSpotifyIcon, setShowSpotifyIcon] = useState<boolean>(
    DEFAULTS.showSpotifyIcon,
  );
  const [paused, setPaused] = useState<boolean>(DEFAULTS.paused);
  const [accentColor, setAccentColor] = useState<string | null>(
    DEFAULTS.accentColor,
  );
  const [surfaceColor, setSurfaceColor] = useState<string | null>(
    DEFAULTS.surfaceColor,
  );

  const isDark = mounted && theme === 'dark';
  const defaultAccentHex = isDark ? '#7cb87c' : '#2f7d40';
  const defaultSurfaceHex = isDark ? '#111111' : '#f7f7f8';

  const validHref = useMemo(() => parseValidHttpsUrl(href), [href]);
  const hasInvalidUrl = href.trim().length > 0 && !validHref;
  const hasCustomColors = accentColor !== null || surfaceColor !== null;

  const code = useMemo(
    () =>
      compact
        ? ''
        : buildUsageCode({
            title,
            artist,
            album,
            label,
            href,
            marqueeDuration,
            equalizerDuration,
            pauseOnHover,
            showSpotifyIcon,
            paused,
            accentColor,
            surfaceColor,
          }),
    [
      accentColor,
      album,
      artist,
      compact,
      equalizerDuration,
      href,
      label,
      marqueeDuration,
      pauseOnHover,
      paused,
      showSpotifyIcon,
      surfaceColor,
      title,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    return (
      <div className="flex h-full w-full min-w-0 items-center justify-center px-2">
        <NowPlaying />
      </div>
    );
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 text-[var(--ink,#000000)]">
      {/* Live preview stage */}
      <div className="flex min-h-[200px] w-full min-w-0 items-center justify-center rounded-2xl border border-neutral-200 bg-white px-4 py-8 dark:border-neutral-800 dark:bg-black sm:min-h-[220px] sm:px-6">
        <NowPlaying
          title={title.trim() || DEFAULTS.title}
          artist={artist.trim() || DEFAULTS.artist}
          album={album.trim()}
          coverSrc={DEFAULT_COVER_URL}
          href={validHref ?? ''}
          label={label.trim() || DEFAULTS.label}
          showSpotifyIcon={showSpotifyIcon}
          marqueeDuration={marqueeDuration}
          equalizerDuration={Number(equalizerDuration.toFixed(1))}
          pauseOnHover={pauseOnHover}
          paused={paused}
          accentColor={accentColor ?? undefined}
          surfaceColor={surfaceColor ?? undefined}
        />
      </div>

      {/* External customization controls */}
      <div className="rounded-xl border border-[var(--hairline,rgba(0,0,0,0.1))] bg-[var(--panel,#fafafa)] p-4">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase">
            Track, Motion &amp; Palette
          </span>
          {hasCustomColors ? (
            <button
              type="button"
              onClick={() => {
                setAccentColor(null);
                setSurfaceColor(null);
              }}
              className="cursor-pointer rounded-full border border-[var(--hairline,rgba(0,0,0,0.12))] bg-[var(--surface,#ffffff)] px-2.5 py-0.5 font-mono text-[10.5px] text-[var(--ink-muted,#666666)] transition-colors hover:text-[var(--ink,#000000)]"
            >
              Reset colors
            </button>
          ) : null}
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

          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="text-xs font-medium text-[var(--ink-muted,#666666)]">
              Header label
            </span>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="h-8 w-full min-w-0 rounded-lg border border-[var(--hairline,rgba(0,0,0,0.12))] bg-[var(--surface,#ffffff)] px-2.5 font-mono text-xs text-[var(--ink,#000000)] outline-none transition-colors focus:border-[var(--ink,#000000)] focus:ring-2 focus:ring-[var(--ink,#000000)]/15"
            />
          </label>

          <label className="flex min-w-0 flex-col gap-1.5 sm:col-span-2">
            <span className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--ink-muted,#666666)]">
              <span>Spotify / track URL</span>
              {hasInvalidUrl ? (
                <span className="font-mono text-[10.5px] text-[var(--ink,#000000)]">
                  Must be a valid https:// URL
                </span>
              ) : null}
            </span>
            <input
              type="url"
              inputMode="url"
              spellCheck={false}
              autoComplete="off"
              placeholder="https://open.spotify.com/track/..."
              value={href}
              aria-invalid={hasInvalidUrl || undefined}
              onChange={(e) => setHref(e.target.value)}
              className={`h-8 w-full min-w-0 rounded-lg border bg-[var(--surface,#ffffff)] px-2.5 font-mono text-xs text-[var(--ink,#000000)] outline-none transition-colors placeholder:font-sans placeholder:text-[var(--ink-muted,#666666)]/70 focus:ring-2 ${
                hasInvalidUrl
                  ? 'border-[var(--ink,#000000)] focus:border-[var(--ink,#000000)] focus:ring-[var(--ink,#000000)]/20'
                  : 'border-[var(--hairline,rgba(0,0,0,0.12))] focus:border-[var(--ink,#000000)] focus:ring-[var(--ink,#000000)]/15'
              }`}
            />
          </label>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="now-playing-marquee"
                className="text-xs font-medium text-[var(--ink-muted,#666666)]"
              >
                Marquee cycle
              </label>
              <span className="font-mono text-xs tabular-nums text-[var(--ink-muted,#666666)]">
                {marqueeDuration}s
              </span>
            </div>
            <input
              id="now-playing-marquee"
              type="range"
              min={10}
              max={45}
              step={1}
              value={marqueeDuration}
              onChange={(e) => setMarqueeDuration(Number(e.target.value))}
              className="accent-[var(--ink,#000000)]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="now-playing-eq"
                className="text-xs font-medium text-[var(--ink-muted,#666666)]"
              >
                Equalizer cycle
              </label>
              <span className="font-mono text-xs tabular-nums text-[var(--ink-muted,#666666)]">
                {equalizerDuration.toFixed(1)}s
              </span>
            </div>
            <input
              id="now-playing-eq"
              type="range"
              min={0.5}
              max={2}
              step={0.1}
              value={equalizerDuration}
              onChange={(e) => setEqualizerDuration(Number(e.target.value))}
              className="accent-[var(--ink,#000000)]"
            />
          </div>

          <div className="flex flex-col justify-center gap-2">
            <span className="text-xs font-medium text-[var(--ink-muted,#666666)]">
              Options
            </span>
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-[var(--ink,#000000)]">
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={pauseOnHover}
                  onChange={(e) => setPauseOnHover(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-[var(--ink,#000000)]"
                />
                Pause on hover
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={showSpotifyIcon}
                  onChange={(e) => setShowSpotifyIcon(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-[var(--ink,#000000)]"
                />
                Spotify icon
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={paused}
                  onChange={(e) => setPaused(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-[var(--ink,#000000)]"
                />
                Paused
              </label>
            </div>
          </div>

          <ColorField
            label="Equalizer accent"
            value={accentColor ?? defaultAccentHex}
            onChange={setAccentColor}
          />

          <ColorField
            label="Card surface"
            value={surfaceColor ?? defaultSurfaceHex}
            onChange={setSurfaceColor}
          />
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Compact listening card with an animated 3-bar equalizer header, album artwork with subtle hover tilt, seamless edge-masked marquee that pauses on hover, and a trailing Spotify link glyph. Visual display only with no audio playback.',
  dependencies: [],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'title',
      type: 'string',
      default: "'Breathe'",
      description: 'Track title displayed prominently in the marquee.',
    },
    {
      name: 'artist',
      type: 'string',
      default: "'Yeat'",
      description: 'Artist name displayed beside the track title.',
    },
    {
      name: 'album',
      type: 'string',
      default: "'2093'",
      description: 'Optional album name appended after the artist.',
    },
    {
      name: 'coverSrc',
      type: 'string',
      default: "'https://eshaan-dev.vercel.app/music/breathe.jpg'",
      description: 'Album artwork URL rendered at 42×42px.',
    },
    {
      name: 'coverAlt',
      type: 'string',
      description: 'Accessible alt text for the album artwork.',
    },
    {
      name: 'href',
      type: 'string',
      default: "'https://open.spotify.com/track/5NAOhPAZ57eFAXr3qatS6i'",
      description:
        'External https:// track URL. Renders the card as a new-tab anchor when valid.',
    },
    {
      name: 'ariaLabel',
      type: 'string',
      description: 'Accessible label for the linked card.',
    },
    {
      name: 'label',
      type: 'string',
      default: "'LISTENING TO'",
      description: 'Uppercase mono eyebrow label displayed beside the equalizer.',
    },
    {
      name: 'showSpotifyIcon',
      type: 'boolean',
      default: 'true',
      description: 'Shows or hides the trailing 16px Spotify glyph.',
    },
    {
      name: 'marqueeDuration',
      type: 'number',
      default: '26',
      description: 'Full marquee scroll cycle duration in seconds.',
    },
    {
      name: 'equalizerDuration',
      type: 'number',
      default: '1.1',
      description: 'Equalizer bar animation cycle duration in seconds.',
    },
    {
      name: 'pauseOnHover',
      type: 'boolean',
      default: 'true',
      description: 'Pauses the horizontal marquee while hovering or focusing the card.',
    },
    {
      name: 'paused',
      type: 'boolean',
      default: 'false',
      description: 'Pauses both the marquee and equalizer animations.',
    },
    {
      name: 'accentColor',
      type: 'string',
      description:
        'Custom equalizer bar color. Defaults to #2f7d40 in light mode and #7cb87c in dark mode.',
    },
    {
      name: 'surfaceColor',
      type: 'string',
      description:
        'Custom card background color. Automatically adapts border, hover fill, and ink contrast.',
    },
  ],
};
