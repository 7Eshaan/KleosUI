'use client';

import React, { useMemo, useState } from 'react';
import {
  ImageAccordion,
  type ImageAccordionItem,
} from '@/components/kleos/image-accordion';
import { ColorField } from '@/components/site/color-field';
import { usePlaygroundCode } from '@/lib/playground';

const SITE_ORIGIN = 'https://kleosui.vercel.app';

type CaptionVisibility = 'active' | 'always' | 'never';

const GALLERY_ITEMS: ImageAccordionItem[] = [
  {
    src: '/images/peak.jpg',
    alt: 'Alpine mountain peak rising into morning light',
    caption: 'Dolomites',
  },
  {
    src: '/images/coast.jpg',
    alt: 'Mediterranean coastline and turquoise coves',
    caption: 'Amalfi',
  },
  {
    src: '/images/dune.jpg',
    alt: 'Wind-sculpted golden desert sand dunes',
    caption: 'Erg Chebbi',
  },
  {
    src: '/images/forest.jpg',
    alt: 'Deep evergreen forest bathed in dappled light',
    caption: 'Black Forest',
  },
];

const CAPTION_MODES: { label: string; value: CaptionVisibility }[] = [
  { label: 'Active', value: 'active' },
  { label: 'Always', value: 'always' },
  { label: 'Never', value: 'never' },
];

interface AccordionConfig {
  selected: number;
  expansion: number;
  reach: number;
  gap: number;
  bounce: number;
  duration: number;
  radius: number;
  height: number;
  captionVisibility: CaptionVisibility;
  activeBorderColor: string | null;
}

const DEFAULTS: AccordionConfig = {
  selected: 0,
  expansion: 3.8,
  reach: 0.45,
  gap: 8,
  bounce: 0.18,
  duration: 0.52,
  radius: 16,
  height: 300,
  captionVisibility: 'active',
  activeBorderColor: null,
};

function buildUsageCode(config: AccordionConfig): string {
  const slidesLines = GALLERY_ITEMS.map((item) => {
    const src = `${SITE_ORIGIN}${item.src}`;
    return `  { src: ${JSON.stringify(src)}, alt: ${JSON.stringify(item.alt)}, caption: ${JSON.stringify(item.caption ?? '')} },`;
  }).join('\n');

  const propLines: string[] = [
    '      items={slides}',
    '      value={selected}',
    '      onValueChange={setSelected}',
    `      height={${config.height}}`,
    `      expansion={${Number(config.expansion.toFixed(1))}}`,
    `      reach={${Number(config.reach.toFixed(2))}}`,
    `      gap={${config.gap}}`,
  ];

  if (config.bounce !== DEFAULTS.bounce) {
    propLines.push(`      bounce={${Number(config.bounce.toFixed(2))}}`);
  }
  if (config.duration !== DEFAULTS.duration) {
    propLines.push(`      duration={${Number(config.duration.toFixed(2))}}`);
  }
  if (config.radius !== DEFAULTS.radius) {
    propLines.push(`      radius={${config.radius}}`);
  }
  if (config.captionVisibility !== DEFAULTS.captionVisibility) {
    propLines.push(
      `      captionVisibility=${JSON.stringify(config.captionVisibility)}`,
    );
  }
  if (config.activeBorderColor) {
    propLines.push(
      `      activeBorderColor=${JSON.stringify(config.activeBorderColor)}`,
    );
  }

  return `'use client';

import { useState } from 'react';
import {
  ImageAccordion,
  type ImageAccordionItem,
} from '@/components/kleos/image-accordion';

const slides: ImageAccordionItem[] = [
${slidesLines}
];

export function PhotoStrip() {
  const [selected, setSelected] = useState(${config.selected});

  return (
    <ImageAccordion
${propLines.join('\n')}
    />
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [selected, setSelected] = useState(DEFAULTS.selected);
  const [expansion, setExpansion] = useState(DEFAULTS.expansion);
  const [reach, setReach] = useState(DEFAULTS.reach);
  const [gap, setGap] = useState(DEFAULTS.gap);
  const [bounce, setBounce] = useState(DEFAULTS.bounce);
  const [duration, setDuration] = useState(DEFAULTS.duration);
  const [radius, setRadius] = useState(DEFAULTS.radius);
  const [height, setHeight] = useState(DEFAULTS.height);
  const [captionVisibility, setCaptionVisibility] = useState<CaptionVisibility>(
    DEFAULTS.captionVisibility,
  );
  const [activeBorderColor, setActiveBorderColor] = useState<string | null>(
    DEFAULTS.activeBorderColor,
  );

  const code = useMemo(
    () =>
      compact
        ? ''
        : buildUsageCode({
            selected,
            expansion,
            reach,
            gap,
            bounce,
            duration,
            radius,
            height,
            captionVisibility,
            activeBorderColor,
          }),
    [
      activeBorderColor,
      bounce,
      captionVisibility,
      compact,
      duration,
      expansion,
      gap,
      height,
      radius,
      reach,
      selected,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    return (
      <div className="flex w-full min-w-0 items-center justify-center px-1">
        <div className="w-full max-w-[310px]">
          <ImageAccordion
            items={GALLERY_ITEMS}
            defaultValue={0}
            height={190}
            expansion={3.8}
            reach={0.45}
            gap={6}
            bounce={0.18}
            radius={14}
          />
        </div>
      </div>
    );
  }

  const activeCaption = GALLERY_ITEMS[selected]?.caption ?? `Panel ${selected + 1}`;

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 sm:gap-6">
      <div className="flex w-full min-w-0 items-center justify-center py-2">
        <div className="w-full max-w-[540px]">
          <ImageAccordion
            items={GALLERY_ITEMS}
            value={selected}
            onValueChange={setSelected}
            height={height}
            expansion={expansion}
            reach={reach}
            gap={gap}
            bounce={bounce}
            duration={duration}
            radius={radius}
            captionVisibility={captionVisibility}
            activeBorderColor={activeBorderColor ?? undefined}
          />
        </div>
      </div>

      <div className="rounded-xl border border-[var(--hairline)] bg-[var(--panel)] p-3.5 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
            Parameters
          </span>
          <span className="rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10.5px] tabular-nums text-[var(--ink-muted)]">
            {selected + 1} / {GALLERY_ITEMS.length} · {activeCaption}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <div
            role="group"
            aria-labelledby="ia-captions-label"
            className="flex min-w-0 flex-col gap-1.5 sm:col-span-2"
          >
            <span id="ia-captions-label" className="text-xs text-[var(--ink-muted)]">
              Captions
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {CAPTION_MODES.map((mode) => {
                const active = captionVisibility === mode.value;
                return (
                  <button
                    key={mode.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCaptionVisibility(mode.value)}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] ${
                      active
                        ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                        : 'border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--ink)]/25 hover:text-[var(--ink)]'
                    }`}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="ia-expansion"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Expansion</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {expansion.toFixed(1)}x
              </span>
            </label>
            <input
              id="ia-expansion"
              type="range"
              min={1.6}
              max={6}
              step={0.1}
              value={expansion}
              onChange={(e) => setExpansion(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="ia-reach"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Neighbor reach</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {reach.toFixed(2)}
              </span>
            </label>
            <input
              id="ia-reach"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={reach}
              onChange={(e) => setReach(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="ia-gap"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Gap</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {gap}px
              </span>
            </label>
            <input
              id="ia-gap"
              type="range"
              min={0}
              max={20}
              step={1}
              value={gap}
              onChange={(e) => setGap(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="ia-height"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Height</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {height}px
              </span>
            </label>
            <input
              id="ia-height"
              type="range"
              min={200}
              max={380}
              step={10}
              value={height}
              onChange={(e) => setHeight(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="ia-bounce"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Bounce</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {bounce.toFixed(2)}
              </span>
            </label>
            <input
              id="ia-bounce"
              type="range"
              min={0}
              max={0.5}
              step={0.02}
              value={bounce}
              onChange={(e) => setBounce(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="ia-duration"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Duration</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {duration.toFixed(2)}s
              </span>
            </label>
            <input
              id="ia-duration"
              type="range"
              min={0.2}
              max={1}
              step={0.04}
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="ia-radius"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Corner radius</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {radius}px
              </span>
            </label>
            <input
              id="ia-radius"
              type="range"
              min={0}
              max={28}
              step={1}
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <ColorField
            label="Active border"
            value={activeBorderColor ?? '#ffffff'}
            onChange={setActiveBorderColor}
          />
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Expand one photo at a time with a hover, tap, or arrow key. Adjust how much space the neighboring images keep.',
  dependencies: ['motion'],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'items',
      type: 'ImageAccordionItem[]',
      description:
        'Array of image entries with src, alt, optional caption, and optional objectPosition.',
    },
    {
      name: 'value',
      type: 'number',
      description: 'Controlled index of the persistently selected panel.',
    },
    {
      name: 'defaultValue',
      type: 'number',
      default: '0',
      description: 'Initial selected panel index in uncontrolled mode.',
    },
    {
      name: 'onValueChange',
      type: '(index: number) => void',
      description:
        'Callback fired when a panel is selected via click, tap, or keyboard.',
    },
    {
      name: 'expansion',
      type: 'number',
      default: '3.8',
      description: 'Flex weight of the active panel relative to base weight 1.',
    },
    {
      name: 'reach',
      type: 'number',
      default: '0.45',
      description:
        'Neighbor influence falloff from 0 (none) to 1 (broad swell).',
    },
    {
      name: 'gap',
      type: 'number',
      default: '8',
      description: 'Horizontal gap between strips in pixels.',
    },
    {
      name: 'bounce',
      type: 'number',
      default: '0.18',
      description: 'Spring bounce coefficient from 0 to 0.6.',
    },
    {
      name: 'duration',
      type: 'number',
      default: '0.52',
      description: 'Visual spring settle duration in seconds.',
    },
    {
      name: 'radius',
      type: 'number',
      default: '16',
      description: 'Corner radius of each panel in pixels.',
    },
    {
      name: 'height',
      type: 'number | string',
      default: '280',
      description: 'Fixed or CSS height of the accordion container.',
    },
    {
      name: 'captionVisibility',
      type: "'active' | 'always' | 'never'",
      default: "'active'",
      description:
        'Controls whether captions appear only on the expanded panel, always, or never.',
    },
    {
      name: 'activeBorderColor',
      type: 'string',
      description:
        'Optional custom hex border color highlighted on the expanded active panel.',
    },
    {
      name: 'ariaLabel',
      type: 'string',
      default: "'Interactive image accordion'",
      description: 'Accessible label for the tablist container.',
    },
  ],
};
