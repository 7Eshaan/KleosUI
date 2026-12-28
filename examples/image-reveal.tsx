'use client';

import React, { useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  ImageReveal,
  type ImageRevealHandle,
  type ImageRevealItem,
} from '@/components/kleos/image-reveal';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
import { usePlaygroundCode } from '@/lib/playground';

const SITE_ORIGIN = 'https://kleosui.vercel.app';

const POSTERS: readonly ImageRevealItem[] = [
  {
    id: 'panther',
    src: '/images/kleos/panther.webp',
    alt: 'Black panther leaping across red terrain against a glowing orange sun',
    title: 'Solar Leap',
  },
  {
    id: 'crane',
    src: '/images/kleos/crane.webp',
    alt: 'White crane in flight against an indigo night sky and crimson sun',
    title: 'Indigo Flight',
  },
  {
    id: 'magnolia',
    src: '/images/kleos/magnolia.webp',
    alt: 'Cream magnolia bloom painted over a rich vermilion backdrop',
    title: 'Vermilion Bloom',
  },
  {
    id: 'portrait',
    src: '/images/kleos/portrait.webp',
    alt: 'Editorial profile portrait wearing sunset sunglasses against cobalt blue sky',
    title: 'Cobalt Horizon',
  },
] as const;

interface ImageRevealConfig {
  initialReveal: number;
  shrinkScale: number;
  posterRadius: number;
  scrollPerItem: number;
  showHint: boolean;
  showTrack: boolean;
  showCaption: boolean;
  accentColor: string | null;
  backdropColor: string | null;
}

const DEFAULTS: ImageRevealConfig = {
  initialReveal: 0.74,
  shrinkScale: 0.91,
  posterRadius: 14,
  scrollPerItem: 260,
  showHint: true,
  showTrack: true,
  showCaption: true,
  accentColor: null,
  backdropColor: null,
};

function buildUsageCode(config: ImageRevealConfig): string {
  const posterLines = POSTERS.map(
    (item) =>
      `  {\n    id: ${JSON.stringify(item.id)},\n    src: ${JSON.stringify(`${SITE_ORIGIN}${item.src}`)},\n    alt: ${JSON.stringify(item.alt)},\n    title: ${JSON.stringify(item.title ?? '')},\n  },`,
  ).join('\n');

  const propLines: string[] = ['      items={posters}', '      height={420}'];

  if (Number(config.initialReveal.toFixed(2)) !== DEFAULTS.initialReveal) {
    propLines.push(
      `      initialReveal={${Number(config.initialReveal.toFixed(2))}}`,
    );
  }
  if (Number(config.shrinkScale.toFixed(2)) !== DEFAULTS.shrinkScale) {
    propLines.push(
      `      shrinkScale={${Number(config.shrinkScale.toFixed(2))}}`,
    );
  }
  if (config.posterRadius !== DEFAULTS.posterRadius) {
    propLines.push(`      posterRadius={${config.posterRadius}}`);
  }
  if (config.scrollPerItem !== DEFAULTS.scrollPerItem) {
    propLines.push(`      scrollPerItem={${config.scrollPerItem}}`);
  }
  if (!config.showHint) {
    propLines.push('      showHint={false}');
  }
  if (!config.showTrack) {
    propLines.push('      showTrack={false}');
  }
  if (!config.showCaption) {
    propLines.push('      showCaption={false}');
  }
  if (config.accentColor) {
    propLines.push(`      accentColor={${JSON.stringify(config.accentColor)}}`);
  }
  if (config.backdropColor) {
    propLines.push(
      `      backdropColor={${JSON.stringify(config.backdropColor)}}`,
    );
  }

  return `'use client';

import {
  ImageReveal,
  type ImageRevealItem,
} from '@/components/kleos/image-reveal';

const posters: ImageRevealItem[] = [
${posterLines}
];

export function EditorialRevealStage() {
  return (
    <ImageReveal
${propLines.join('\n')}
    />
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const { theme, mounted } = useTheme();
  const revealRef = useRef<ImageRevealHandle>(null);

  const [initialReveal, setInitialReveal] = useState(DEFAULTS.initialReveal);
  const [shrinkScale, setShrinkScale] = useState(DEFAULTS.shrinkScale);
  const [posterRadius, setPosterRadius] = useState(DEFAULTS.posterRadius);
  const [scrollPerItem, setScrollPerItem] = useState(DEFAULTS.scrollPerItem);
  const [showHint, setShowHint] = useState(DEFAULTS.showHint);
  const [showTrack, setShowTrack] = useState(DEFAULTS.showTrack);
  const [showCaption, setShowCaption] = useState(DEFAULTS.showCaption);
  const [accentColor, setAccentColor] = useState<string | null>(
    DEFAULTS.accentColor,
  );
  const [backdropColor, setBackdropColor] = useState<string | null>(
    DEFAULTS.backdropColor,
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  const isDark = mounted && theme === 'dark';
  const defaultAccentHex = isDark ? '#ffffff' : '#111111';
  const defaultBackdropHex = isDark ? '#0c0c0c' : '#f6f6f6';

  const code = useMemo(
    () =>
      compact
        ? ''
        : buildUsageCode({
            initialReveal,
            shrinkScale,
            posterRadius,
            scrollPerItem,
            showHint,
            showTrack,
            showCaption,
            accentColor,
            backdropColor,
          }),
    [
      accentColor,
      backdropColor,
      compact,
      initialReveal,
      posterRadius,
      scrollPerItem,
      showCaption,
      showHint,
      showTrack,
      shrinkScale,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    return (
      <div className="flex h-full w-full min-w-0 items-center justify-center">
        <ImageReveal
          items={POSTERS}
          height={218}
          scrollPerItem={160}
          initialReveal={0.78}
          shrinkScale={0.91}
          posterRadius={12}
          showHint
          showTrack
          showCaption={false}
          ariaLabel="Image reveal gallery preview. Scroll inside to wipe through posters."
        />
      </div>
    );
  }

  const activePoster = POSTERS[activeIndex] ?? POSTERS[0];

  return (
    <div className="flex w-full min-w-0 flex-col gap-4 sm:gap-5">
      <div className="flex w-full min-w-0 flex-col items-center gap-3">
        <div className="w-full max-w-[560px]">
          <ImageReveal
            ref={revealRef}
            items={POSTERS}
            height={420}
            scrollPerItem={scrollPerItem}
            initialReveal={initialReveal}
            shrinkScale={shrinkScale}
            posterRadius={posterRadius}
            showHint={showHint}
            showTrack={showTrack}
            showCaption={showCaption}
            accentColor={accentColor ?? undefined}
            backdropColor={backdropColor ?? undefined}
            onActiveIndexChange={setActiveIndex}
            onProgressChange={setProgress}
          />
        </div>

        {/* Native scroll jump helper bar */}
        <div className="flex w-full max-w-[560px] flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--hairline)] bg-[var(--panel)] px-3 py-2">
          <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--ink-muted)]">
            <span className="tabular-nums text-[var(--ink)]">
              {Math.round(progress * 100)}%
            </span>
            <span>·</span>
            <span>Scroll inside stage or jump to poster</span>
          </div>

          <div className="flex items-center gap-1">
            {POSTERS.map((poster, idx) => (
              <button
                key={poster.id}
                type="button"
                aria-pressed={idx === activeIndex}
                onClick={() => revealRef.current?.scrollToItem(idx)}
                className={`h-6 cursor-pointer rounded-md border px-2 font-mono text-[10.5px] font-medium tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
                  idx === activeIndex
                    ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                    : 'border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--ink)]/30 hover:text-[var(--ink)]'
                }`}
              >
                {String(idx + 1).padStart(2, '0')}
              </button>
            ))}
            <button
              type="button"
              onClick={() => revealRef.current?.scrollToProgress(0)}
              aria-label="Scroll back to top"
              className="ml-1 inline-flex h-6 cursor-pointer items-center gap-1 rounded-md border border-[var(--hairline)] bg-[var(--surface)] px-2 text-[11px] font-medium text-[var(--ink-muted)] transition-colors hover:border-[var(--ink)]/30 hover:text-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Top</span>
            </button>
          </div>
        </div>
      </div>

      {/* Parameters */}
      <div className="rounded-xl border border-[var(--hairline)] bg-[var(--panel)] p-3.5 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
            Parameters
          </span>
          <span className="rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10.5px] tabular-nums text-[var(--ink-muted)]">
            {String(activeIndex + 1).padStart(2, '0')} /{' '}
            {String(POSTERS.length).padStart(2, '0')} · {activePoster.title}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="ir-initial-reveal"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Initial poster reveal</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {Math.round(initialReveal * 100)}%
              </span>
            </label>
            <input
              id="ir-initial-reveal"
              type="range"
              min={0.4}
              max={1}
              step={0.02}
              value={initialReveal}
              onChange={(e) => setInitialReveal(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="ir-shrink"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Post-reveal shrink</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {shrinkScale.toFixed(2)}x
              </span>
            </label>
            <input
              id="ir-shrink"
              type="range"
              min={0.82}
              max={1}
              step={0.01}
              value={shrinkScale}
              onChange={(e) => setShrinkScale(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="ir-radius"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Poster radius</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {posterRadius}px
              </span>
            </label>
            <input
              id="ir-radius"
              type="range"
              min={0}
              max={26}
              step={1}
              value={posterRadius}
              onChange={(e) => setPosterRadius(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="ir-distance"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Scroll per poster</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {scrollPerItem}px
              </span>
            </label>
            <input
              id="ir-distance"
              type="range"
              min={160}
              max={420}
              step={20}
              value={scrollPerItem}
              onChange={(e) => setScrollPerItem(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 dark:accent-white"
            />
          </div>

          <ColorField
            label="Progress track fill"
            value={accentColor ?? defaultAccentHex}
            onChange={setAccentColor}
          />

          <ColorField
            label="Stage backdrop"
            value={backdropColor ?? defaultBackdropHex}
            onChange={setBackdropColor}
          />

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-0.5 sm:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink)]">
              <input
                type="checkbox"
                checked={showHint}
                onChange={(e) => setShowHint(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-neutral-950 dark:accent-white"
              />
              Scroll hint &amp; hairline
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink)]">
              <input
                type="checkbox"
                checked={showTrack}
                onChange={(e) => setShowTrack(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-neutral-950 dark:accent-white"
              />
              Progress track
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink)]">
              <input
                type="checkbox"
                checked={showCaption}
                onChange={(e) => setShowCaption(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-neutral-950 dark:accent-white"
              />
              Poster caption
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Scroll-driven editorial poster stack with bottom-to-top wipe reveals, subtle depth shrink, and a vertical progress indicator.',
  dependencies: ['motion'],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'items',
      type: 'readonly ImageRevealItem[]',
      description:
        'Ordered array of editorial posters with id, consumer-provided src, alt text, and optional title or objectPosition.',
    },
    {
      name: 'height',
      type: 'number | string',
      default: '380',
      description:
        'Height of the bounded scrollable viewport in pixels or CSS units.',
    },
    {
      name: 'scrollPerItem',
      type: 'number',
      default: '260',
      description:
        'Vertical scroll runway distance in pixels allocated to each poster transition.',
    },
    {
      name: 'initialReveal',
      type: 'number',
      default: '0.72',
      description:
        'Fraction of the first poster already visible from the bottom edge at rest (0.35 to 1).',
    },
    {
      name: 'shrinkScale',
      type: 'number',
      default: '0.91',
      description:
        'Subtle resting scale each poster shrinks toward while the subsequent poster wipes over it (0.8 to 1).',
    },
    {
      name: 'posterRadius',
      type: 'number',
      default: '14',
      description: 'Corner radius of the centered editorial poster in pixels.',
    },
    {
      name: 'scrollHint',
      type: 'string',
      default: "'Scroll'",
      description:
        'Tiny uppercase muted prompt shown above the vertical hairline at scroll start.',
    },
    {
      name: 'showHint',
      type: 'boolean',
      default: 'true',
      description: 'Displays the uppercase scroll cue and vertical hairline.',
    },
    {
      name: 'showTrack',
      type: 'boolean',
      default: 'true',
      description: 'Displays the slim vertical progress track on the right edge.',
    },
    {
      name: 'showCaption',
      type: 'boolean',
      default: 'true',
      description:
        'Displays the numeric index and poster title below the centered frame.',
    },
    {
      name: 'accentColor',
      type: 'string',
      description:
        'Optional custom hex color for the slim vertical progress track indicator.',
    },
    {
      name: 'backdropColor',
      type: 'string',
      description:
        'Optional custom hex color for the bounded stage background; adapts text contrast automatically.',
    },
    {
      name: 'onActiveIndexChange',
      type: '(index: number) => void',
      description: 'Fired when the dominant visible poster index changes.',
    },
    {
      name: 'onProgressChange',
      type: '(progress: number) => void',
      description:
        'Fired whenever normalized scroll progress updates between 0 and 1.',
    },
    {
      name: 'ariaLabel',
      type: 'string',
      default: "'Scroll-linked editorial image reveal'",
      description: 'Accessible label for the focusable scroll region.',
    },
  ],
};
