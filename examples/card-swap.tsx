'use client';

import React, { useMemo, useState } from 'react';
import { CardSwap, type CardSwapItem } from '@/components/kleos/card-swap';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
import { usePlaygroundCode } from '@/lib/playground';

const SITE_ORIGIN = 'https://kleosui.vercel.app';

const DECK_ITEMS: CardSwapItem[] = [
  {
    id: 'dune',
    src: '/images/dune.jpg',
    alt: 'Vivid orange desert dunes glowing at golden hour',
    label: 'Erg Chebbi',
  },
  {
    id: 'coast',
    src: '/images/coast.jpg',
    alt: 'Mediterranean coastline and turquoise bay',
    label: 'Amalfi',
  },
  {
    id: 'peak',
    src: '/images/peak.jpg',
    alt: 'Alpine mountain crest under crisp sky',
    label: 'Dolomites',
  },
  {
    id: 'lake',
    src: '/images/lake.jpg',
    alt: 'Calm alpine lake mirroring surrounding hills',
    label: 'Lake Como',
  },
];

interface CardSwapConfig {
  index: number;
  autoplay: number;
  maxVisible: number;
  tilt: number;
  offsetX: number;
  offsetY: number;
  framePadding: number;
  frameColor: string | null;
  draggable: boolean;
}

const DEFAULTS: CardSwapConfig = {
  index: 0,
  autoplay: 0,
  maxVisible: 4,
  tilt: 5.5,
  offsetX: 14,
  offsetY: -10,
  framePadding: 6,
  frameColor: null,
  draggable: true,
};

function buildUsageCode(config: CardSwapConfig): string {
  const photosLines = DECK_ITEMS.map((item) => {
    const src = `${SITE_ORIGIN}${item.src}`;
    return `  { id: ${JSON.stringify(item.id ?? '')}, src: ${JSON.stringify(src)}, alt: ${JSON.stringify(item.alt)}, label: ${JSON.stringify(item.label ?? '')} },`;
  }).join('\n');

  const propLines: string[] = [
    '      items={photos}',
    '      activeIndex={activeIndex}',
    '      onIndexChange={setActiveIndex}',
    '      width={220}',
    '      height={208}',
  ];

  if (config.maxVisible !== DEFAULTS.maxVisible) {
    propLines.push(`      maxVisible={${config.maxVisible}}`);
  }
  if (config.autoplay !== DEFAULTS.autoplay) {
    propLines.push(`      autoplay={${config.autoplay}}`);
  }
  if (config.tilt !== DEFAULTS.tilt) {
    propLines.push(`      tilt={${Number(config.tilt.toFixed(1))}}`);
  }
  if (config.offsetX !== DEFAULTS.offsetX) {
    propLines.push(`      offsetX={${config.offsetX}}`);
  }
  if (config.offsetY !== DEFAULTS.offsetY) {
    propLines.push(`      offsetY={${config.offsetY}}`);
  }
  if (config.framePadding !== DEFAULTS.framePadding) {
    propLines.push(`      framePadding={${config.framePadding}}`);
  }
  if (config.frameColor) {
    propLines.push(`      frameColor=${JSON.stringify(config.frameColor)}`);
  }
  if (!config.draggable) {
    propLines.push('      draggable={false}');
  }

  return `'use client';

import { useState } from 'react';
import { CardSwap, type CardSwapItem } from '@/components/kleos/card-swap';

const photos: CardSwapItem[] = [
${photosLines}
];

export function PhotoDeck() {
  const [activeIndex, setActiveIndex] = useState(${config.index});

  return (
    <CardSwap
${propLines.join('\n')}
    />
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const { theme, mounted } = useTheme();
  const [index, setIndex] = useState(DEFAULTS.index);
  const [autoplay, setAutoplay] = useState(DEFAULTS.autoplay);
  const [maxVisible, setMaxVisible] = useState(DEFAULTS.maxVisible);
  const [tilt, setTilt] = useState(DEFAULTS.tilt);
  const [offsetX, setOffsetX] = useState(DEFAULTS.offsetX);
  const [offsetY, setOffsetY] = useState(DEFAULTS.offsetY);
  const [framePadding, setFramePadding] = useState(DEFAULTS.framePadding);
  const [frameColor, setFrameColor] = useState<string | null>(
    DEFAULTS.frameColor,
  );
  const [draggable, setDraggable] = useState(DEFAULTS.draggable);

  const code = useMemo(
    () =>
      compact
        ? ''
        : buildUsageCode({
            index,
            autoplay,
            maxVisible,
            tilt,
            offsetX,
            offsetY,
            framePadding,
            frameColor,
            draggable,
          }),
    [
      autoplay,
      compact,
      draggable,
      frameColor,
      framePadding,
      index,
      maxVisible,
      offsetX,
      offsetY,
      tilt,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  const isDark = mounted && theme === 'dark';
  const resolvedFrameColor = frameColor ?? (isDark ? '#171717' : '#ffffff');

  if (compact) {
    return (
      <div onPointerEnter={() => setIndex((i) => (i + 1) % DECK_ITEMS.length)} className="flex h-full w-full min-w-0 items-center justify-center px-1">
        <CardSwap
          items={DECK_ITEMS}
          activeIndex={index}
          onIndexChange={setIndex}
          width={180}
          height={170}
          offsetX={14}
          offsetY={-10}
          tilt={5.5}
          framePadding={6}
        />
      </div>
    );
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 sm:gap-6">
      <div className="flex min-h-[280px] w-full min-w-0 items-center justify-center rounded-2xl border border-black/10 bg-neutral-100/80 px-3 py-6 dark:border-white/10 dark:bg-neutral-950 sm:min-h-[290px] sm:px-6 sm:py-8">
        <CardSwap
          items={DECK_ITEMS}
          activeIndex={index}
          onIndexChange={setIndex}
          width={220}
          height={208}
          maxVisible={maxVisible}
          autoplay={autoplay}
          tilt={tilt}
          offsetX={offsetX}
          offsetY={offsetY}
          framePadding={framePadding}
          frameColor={frameColor ?? undefined}
          draggable={draggable}
        />
      </div>

      <div className="rounded-xl border border-[var(--hairline)] bg-[var(--panel)] p-3.5 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
              Parameters
            </span>
            <span className="rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10.5px] tabular-nums text-[var(--ink-muted)]">
              {index + 1} / {DECK_ITEMS.length}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setIndex((i) => (i - 1 + DECK_ITEMS.length) % DECK_ITEMS.length)
              }
              className="cursor-pointer rounded-md border border-[var(--hairline)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)]/25 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
            >
              Prev
            </button>
            <button
              type="button"
              onClick={() => setIndex((i) => (i + 1) % DECK_ITEMS.length)}
              className="cursor-pointer rounded-md border border-[var(--hairline)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)]/25 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
            >
              Next
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <div
            role="group"
            aria-labelledby="cs-autoplay-label"
            className="flex min-w-0 flex-col gap-1.5"
          >
            <span id="cs-autoplay-label" className="text-xs text-[var(--ink-muted)]">
              Autoplay
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {[0, 3, 5].map((sec) => {
                const active = autoplay === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setAutoplay(sec)}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] ${
                      active
                        ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                        : 'border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--ink)]/25 hover:text-[var(--ink)]'
                    }`}
                  >
                    {sec === 0 ? 'Off' : `${sec}s`}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            role="group"
            aria-labelledby="cs-depth-label"
            className="flex min-w-0 flex-col gap-1.5"
          >
            <span id="cs-depth-label" className="text-xs text-[var(--ink-muted)]">
              Visible depth
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {[2, 3, 4].map((count) => {
                const active = maxVisible === count;
                return (
                  <button
                    key={count}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setMaxVisible(count)}
                    className={`cursor-pointer rounded-full border px-3 py-1 font-mono text-[11px] font-medium tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] ${
                      active
                        ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                        : 'border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--ink)]/25 hover:text-[var(--ink)]'
                    }`}
                  >
                    {count}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="cs-tilt"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Fan tilt</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {tilt.toFixed(1)}°
              </span>
            </label>
            <input
              id="cs-tilt"
              type="range"
              min={0}
              max={10}
              step={0.5}
              value={tilt}
              onChange={(e) => setTilt(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="cs-frame"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Frame padding</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {framePadding}px
              </span>
            </label>
            <input
              id="cs-frame"
              type="range"
              min={0}
              max={12}
              step={1}
              value={framePadding}
              onChange={(e) => setFramePadding(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="cs-offset-x"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Peek X</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {offsetX}px
              </span>
            </label>
            <input
              id="cs-offset-x"
              type="range"
              min={4}
              max={24}
              step={1}
              value={offsetX}
              onChange={(e) => setOffsetX(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="cs-offset-y"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Peek Y</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {offsetY}px
              </span>
            </label>
            <input
              id="cs-offset-y"
              type="range"
              min={-20}
              max={0}
              step={1}
              value={offsetY}
              onChange={(e) => setOffsetY(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <ColorField
            label="Frame color"
            value={resolvedFrameColor}
            onChange={setFrameColor}
          />

          <div className="flex items-end pb-1.5">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink)]">
              <input
                type="checkbox"
                checked={draggable}
                onChange={(e) => setDraggable(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
              />
              Drag to fling
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Tap or flick the top photo to send it to the back of the deck. Autoplay pauses while you interact.',
  dependencies: ['motion'],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'items',
      type: 'CardSwapItem[]',
      description:
        'Deck cards with src, alt, optional id, and optional floating location label.',
    },
    {
      name: 'activeIndex',
      type: 'number',
      description: 'Controlled index of the frontmost card.',
    },
    {
      name: 'defaultIndex',
      type: 'number',
      default: '0',
      description: 'Initial front card index in uncontrolled mode.',
    },
    {
      name: 'onIndexChange',
      type: '(index: number) => void',
      description: 'Callback fired whenever the deck cycles to a new front card.',
    },
    {
      name: 'width',
      type: 'number',
      default: '186',
      description: 'Front card width in pixels before responsive scaling.',
    },
    {
      name: 'height',
      type: 'number',
      default: '176',
      description: 'Front card height in pixels before responsive scaling.',
    },
    {
      name: 'maxVisible',
      type: 'number',
      default: '4',
      description: 'Maximum number of stacked cards rendered in depth.',
    },
    {
      name: 'autoplay',
      type: 'number',
      default: '0',
      description:
        'Auto-advance interval in seconds (0 disables; pauses on hover, focus, drag, hidden tab, or reduced motion).',
    },
    {
      name: 'tilt',
      type: 'number',
      default: '5.5',
      description: 'Rotation fan step in degrees per back layer.',
    },
    {
      name: 'offsetX',
      type: 'number',
      default: '14',
      description: 'Horizontal peek offset per back layer in pixels.',
    },
    {
      name: 'offsetY',
      type: 'number',
      default: '-10',
      description: 'Vertical peek offset per back layer in pixels.',
    },
    {
      name: 'framePadding',
      type: 'number',
      default: '6',
      description: 'Inset frame padding around each photo in pixels.',
    },
    {
      name: 'frameColor',
      type: 'string',
      description:
        'Optional custom hex color for the card frame surface (defaults to monochrome white/dark neutral).',
    },
    {
      name: 'draggable',
      type: 'boolean',
      default: 'true',
      description: 'Enables horizontal drag-and-fling gestures on the front card.',
    },
  ],
};
