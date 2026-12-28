'use client';

import React, { useMemo, useState } from 'react';
import {
  HoverMembers,
  type HoverMemberItem,
} from '@/components/kleos/hover-members';
import { ColorField } from '@/components/site/color-field';
import { usePlaygroundCode } from '@/lib/playground';

const SITE_ORIGIN = 'https://kleosui.vercel.app';

const SHOWCASE_ITEMS: readonly HoverMemberItem[] = [
  {
    id: 'sailboat',
    name: 'SAILBOAT',
    image: '/images/kleos/sailboat.webp',
    alt: 'White sailboat gliding past sunlit coastal cliffs on deep blue water',
  },
  {
    id: 'panther',
    name: 'PANTHER',
    image: '/images/kleos/panther.webp',
    alt: 'Black panther leaping across red terrain against a glowing orange sun',
  },
  {
    id: 'peaks',
    name: 'PEAKS',
    image: '/images/kleos/peaks.webp',
    alt: 'Snowy violet mountain peaks beneath rose-tinted clouds',
  },
  {
    id: 'train',
    name: 'TRAIN',
    image: '/images/kleos/train.webp',
    alt: 'Orange commuter train crossing a bridge framed by cherry blossoms and a snow-capped peak',
  },
  {
    id: 'crane',
    name: 'CRANE',
    image: '/images/kleos/crane.webp',
    alt: 'White crane soaring across an indigo sky in front of a crimson sun',
  },
  {
    id: 'portrait',
    name: 'PORTRAIT',
    image: '/images/kleos/portrait.webp',
    alt: 'Editorial profile portrait wearing reflective sunset sunglasses against a blue sky',
  },
  {
    id: 'surfer',
    name: 'SURFER',
    image: '/images/kleos/surfer.webp',
    alt: 'Surfer carving through the barrel of a curling turquoise wave',
  },
  {
    id: 'magnolia',
    name: 'MAGNOLIA',
    image: '/images/kleos/magnolia.webp',
    alt: 'Cream magnolia blossom painted against a deep vermilion ground',
  },
  {
    id: 'aurora',
    name: 'AURORA',
    image: '/images/kleos/aurora-cabin.webp',
    alt: 'Warmly lit timber cabin nestled in snowy pines beneath emerald northern lights',
  },
] as const;

interface HoverMembersConfig {
  brandText: string;
  expansion: number;
  tileRadius: number;
  showCursor: boolean;
  accentColor: string;
  headlineColor: string;
  stageColor: string;
}

const DEFAULTS: HoverMembersConfig = {
  brandText: 'KLEOSUI',
  expansion: 2.2,
  tileRadius: 9,
  showCursor: true,
  accentColor: '#fb2b38',
  headlineColor: '#ffffff',
  stageColor: '#121212',
};

function buildUsageCode(config: HoverMembersConfig): string {
  const itemLines = SHOWCASE_ITEMS.map(
    (item) =>
      `  {\n    id: ${JSON.stringify(item.id)},\n    name: ${JSON.stringify(item.name)},\n    image: ${JSON.stringify(`${SITE_ORIGIN}${item.image}`)},\n    alt: ${JSON.stringify(item.alt)},\n  },`,
  ).join('\n');

  const resolvedBrand = config.brandText.trim() || DEFAULTS.brandText;
  const propLines: string[] = ['      items={items}'];

  if (resolvedBrand !== DEFAULTS.brandText) {
    propLines.push(`      brandText={${JSON.stringify(resolvedBrand)}}`);
  }
  if (Number(config.expansion.toFixed(1)) !== DEFAULTS.expansion) {
    propLines.push(`      expansion={${Number(config.expansion.toFixed(1))}}`);
  }
  if (config.tileRadius !== DEFAULTS.tileRadius) {
    propLines.push(`      tileRadius={${config.tileRadius}}`);
  }
  if (!config.showCursor) {
    propLines.push('      showCursor={false}');
  }
  if (config.accentColor.toLowerCase() !== DEFAULTS.accentColor) {
    propLines.push(`      accentColor={${JSON.stringify(config.accentColor)}}`);
  }
  if (config.headlineColor.toLowerCase() !== DEFAULTS.headlineColor) {
    propLines.push(
      `      headlineColor={${JSON.stringify(config.headlineColor)}}`,
    );
  }
  if (config.stageColor.toLowerCase() !== DEFAULTS.stageColor) {
    propLines.push(`      stageColor={${JSON.stringify(config.stageColor)}}`);
  }

  return `'use client';

import {
  HoverMembers,
  type HoverMemberItem,
} from '@/components/kleos/hover-members';

const items: HoverMemberItem[] = [
${itemLines}
];

export function ShowcaseStrip() {
  return (
    <HoverMembers
${propLines.join('\n')}
    />
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [brandText, setBrandText] = useState(DEFAULTS.brandText);
  const [expansion, setExpansion] = useState(DEFAULTS.expansion);
  const [tileRadius, setTileRadius] = useState(DEFAULTS.tileRadius);
  const [showCursor, setShowCursor] = useState(DEFAULTS.showCursor);
  const [accentColor, setAccentColor] = useState(DEFAULTS.accentColor);
  const [headlineColor, setHeadlineColor] = useState(DEFAULTS.headlineColor);
  const [stageColor, setStageColor] = useState(DEFAULTS.stageColor);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const code = useMemo(
    () =>
      compact
        ? ''
        : buildUsageCode({
            brandText,
            expansion,
            tileRadius,
            showCursor,
            accentColor,
            headlineColor,
            stageColor,
          }),
    [
      accentColor,
      brandText,
      compact,
      expansion,
      headlineColor,
      showCursor,
      stageColor,
      tileRadius,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    return (
      <div className="flex h-full w-full min-h-[180px] min-w-0 items-center justify-center overflow-hidden rounded-[14px] bg-[#121212]">
        <HoverMembers
          items={SHOWCASE_ITEMS}
          brandText={DEFAULTS.brandText}
          expansion={DEFAULTS.expansion}
          tileRadius={DEFAULTS.tileRadius}
          accentColor={DEFAULTS.accentColor}
          headlineColor={DEFAULTS.headlineColor}
          stageColor={DEFAULTS.stageColor}
          showCursor
          ariaLabel="Hover members gallery preview"
          className="h-full justify-center"
        />
      </div>
    );
  }

  const resolvedBrand = brandText.trim() || DEFAULTS.brandText;
  const activeItem =
    activeIndex !== null ? SHOWCASE_ITEMS[activeIndex] ?? null : null;

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 sm:gap-6">
      <div
        className="w-full min-w-0 overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800"
        style={{ backgroundColor: stageColor }}
      >
        <HoverMembers
          items={SHOWCASE_ITEMS}
          brandText={resolvedBrand}
          expansion={expansion}
          tileRadius={tileRadius}
          showCursor={showCursor}
          accentColor={accentColor}
          headlineColor={headlineColor}
          stageColor={stageColor}
          onActiveIndexChange={setActiveIndex}
        />
      </div>

      <div className="rounded-xl border border-[var(--hairline)] bg-[var(--panel)] p-3.5 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
            Parameters
          </span>
          <span className="rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10.5px] tabular-nums text-[var(--ink-muted)]">
            {activeItem
              ? `Active · ${activeItem.name}`
              : `Resting · ${resolvedBrand.toUpperCase()} · Hover, focus, or tap`}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="text-xs font-medium text-[var(--ink-muted)]">
              Resting wordmark
            </span>
            <input
              type="text"
              maxLength={14}
              value={brandText}
              onChange={(e) => setBrandText(e.target.value)}
              placeholder="KLEOSUI"
              className="h-8 w-full min-w-0 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 font-mono text-xs uppercase text-[var(--ink)] outline-none transition-colors focus:border-[var(--ink)] focus:ring-2 focus:ring-[var(--ink)]/15"
            />
          </label>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="hm-expansion"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Active expansion</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {expansion.toFixed(1)}x
              </span>
            </label>
            <input
              id="hm-expansion"
              type="range"
              min={1.6}
              max={2.6}
              step={0.1}
              value={expansion}
              onChange={(e) => setExpansion(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="hm-radius"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Tile corner radius</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {tileRadius}px
              </span>
            </label>
            <input
              id="hm-radius"
              type="range"
              min={0}
              max={20}
              step={1}
              value={tileRadius}
              onChange={(e) => setTileRadius(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex items-end pb-1">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink)]">
              <input
                type="checkbox"
                checked={showCursor}
                onChange={(e) => setShowCursor(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
              />
              Floating arrow badge
            </label>
          </div>

          <ColorField
            label="Active accent"
            value={accentColor}
            onChange={setAccentColor}
          />

          <ColorField
            label="Resting wordmark"
            value={headlineColor}
            onChange={setHeadlineColor}
          />

          <ColorField
            label="Stage background"
            value={stageColor}
            onChange={setStageColor}
          />
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Interactive thumbnail strip paired with a monumental ultra-condensed block wordmark. Hover, focus, or tap a tile to expand it, roll individual letters vertically from center outward through a clipped band, and reveal a lagging pointer-following crimson disk.',
  dependencies: ['motion'],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'items',
      type: 'readonly HoverMemberItem[]',
      description:
        'Ordered array of items with id, short uppercase name, consumer-provided image URL, alt text, and optional href or objectPosition.',
    },
    {
      name: 'brandText',
      type: 'string',
      default: "'KLEOSUI'",
      description:
        'Resting ultra-condensed block wordmark rendered when no thumbnail is hovered, focused, or pinned.',
    },
    {
      name: 'expansion',
      type: 'number',
      default: '2.2',
      description:
        'Scale multiplier applied to the active thumbnail relative to resting tiles (clamped 1.3 to 3.0).',
    },
    {
      name: 'tileSize',
      type: 'number',
      default: '50',
      description:
        'Resting square thumbnail size in pixels at a 1280px stage width; scales smoothly to fit narrower containers.',
    },
    {
      name: 'gap',
      type: 'number',
      default: '10',
      description:
        'Resting horizontal spacing between thumbnails in pixels at a 1280px stage width.',
    },
    {
      name: 'tileRadius',
      type: 'number',
      default: '9',
      description:
        'Corner radius of each thumbnail in pixels at a 1280px stage width.',
    },
    {
      name: 'accentColor',
      type: 'string',
      default: "'#fb2b38'",
      description:
        'Vivid crimson accent color applied to the active headline glyphs and floating pointer disk.',
    },
    {
      name: 'headlineColor',
      type: 'string',
      default: "'#ffffff'",
      description: 'Color for the resting brand wordmark.',
    },
    {
      name: 'stageColor',
      type: 'string',
      default: "'#121212'",
      description: 'Background color of the showcase stage.',
    },
    {
      name: 'showCursor',
      type: 'boolean',
      default: 'true',
      description:
        'Displays a pointer-following circular badge with a solid white northeast arrow centered down and right while hovering a tile.',
    },
    {
      name: 'activeIndex',
      type: 'number | null',
      description:
        'Controlled index of the active item, or null to show the resting wordmark.',
    },
    {
      name: 'defaultActiveIndex',
      type: 'number | null',
      default: 'null',
      description: 'Initial pinned item index when uncontrolled.',
    },
    {
      name: 'onActiveIndexChange',
      type: '(index: number | null) => void',
      description:
        'Fired whenever the active item changes via hover, focus, tap, or Escape reset.',
    },
    {
      name: 'onSelect',
      type: '(item: HoverMemberItem, index: number) => void',
      description:
        'Fired when a thumbnail is clicked, tapped, or activated with Enter or Space.',
    },
    {
      name: 'ariaLabel',
      type: 'string',
      default: "'Interactive member showcase'",
      description: 'Accessible label for the showcase region.',
    },
  ],
};
