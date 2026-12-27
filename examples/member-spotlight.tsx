'use client';

import React, { useMemo, useState } from 'react';
import {
  MemberSpotlight,
  type MemberSpotlightItem,
} from '@/components/kleos/member-spotlight';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
import { usePlaygroundCode } from '@/lib/playground';

const SITE_ORIGIN = 'https://kleosui.vercel.app';

const ABSTRACT_PORTRAIT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><defs><radialGradient id="bg" cx="32%" cy="22%" r="82%"><stop offset="0%" stop-color="#3a3a40"/><stop offset="55%" stop-color="#1b1b1f"/><stop offset="100%" stop-color="#0d0d10"/></radialGradient><linearGradient id="head" x1="15%" y1="12%" x2="88%" y2="88%"><stop offset="0%" stop-color="#f4f4f5"/><stop offset="52%" stop-color="#b4b4bc"/><stop offset="100%" stop-color="#2e2e34"/></linearGradient><linearGradient id="shoulders" x1="20%" y1="0%" x2="80%" y2="100%"><stop offset="0%" stop-color="#d4d4d8"/><stop offset="45%" stop-color="#52525b"/><stop offset="100%" stop-color="#141417"/></linearGradient></defs><rect width="240" height="240" fill="url(#bg)"/><circle cx="120" cy="116" r="88" fill="none" stroke="#ffffff" stroke-opacity="0.12" stroke-width="1"/><line x1="28" y1="116" x2="212" y2="116" stroke="#ffffff" stroke-opacity="0.08" stroke-width="1"/><path d="M36 244C42 184 74 156 120 156C166 156 198 184 204 244Z" fill="url(#shoulders)"/><path d="M36 244C42 184 74 156 120 156C166 156 198 184 204 244" fill="none" stroke="#ffffff" stroke-opacity="0.22" stroke-width="1.2"/><circle cx="120" cy="96" r="42" fill="url(#head)"/><path d="M120 54A42 42 0 0 1 120 138A26 42 0 0 0 120 54Z" fill="#09090b" fill-opacity="0.42"/><circle cx="120" cy="96" r="42" fill="none" stroke="#ffffff" stroke-opacity="0.24" stroke-width="1"/></svg>`;

const SORA_AVATAR_DATA_URI = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(ABSTRACT_PORTRAIT_SVG)}`;

const STUDIO_MEMBERS: MemberSpotlightItem[] = [
  {
    id: 'ines',
    name: 'Ines Laurent',
    role: 'Design Director',
    image: '/images/ines.jpg',
    objectPosition: 'center 25%',
  },
  {
    id: 'tom',
    name: 'Tom Novak',
    role: 'Motion Engineer',
    image: '/images/tom.jpg',
    objectPosition: 'center 25%',
  },
  {
    id: 'sora',
    name: 'Sora Takahashi',
    role: 'Type Designer',
    image: SORA_AVATAR_DATA_URI,
    alt: 'Abstract monochrome editorial portrait for Sora Takahashi',
    objectPosition: 'center center',
  },
];

interface SpotlightConfig {
  selected: number | null;
  heading: string;
  allowUnpin: boolean;
  expansion: number;
  tileHeight: number;
  gap: number;
  radius: number;
  bounce: number;
  duration: number;
  accentColor: string | null;
}

const DEFAULTS: SpotlightConfig = {
  selected: 0,
  heading: 'The Studio',
  allowUnpin: true,
  expansion: 2,
  tileHeight: 112,
  gap: 8,
  radius: 14,
  bounce: 0.18,
  duration: 0.46,
  accentColor: null,
};

function buildUsageCode(config: SpotlightConfig): string {
  const memberLines = STUDIO_MEMBERS.map((member) => {
    const fields = [
      `id: ${JSON.stringify(member.id)}`,
      `name: ${JSON.stringify(member.name)}`,
      `role: ${JSON.stringify(member.role)}`,
    ];
    if (member.image) {
      if (member.image.startsWith('data:')) {
        fields.push('image: ABSTRACT_PORTRAIT');
      } else {
        fields.push(`image: ${JSON.stringify(`${SITE_ORIGIN}${member.image}`)}`);
      }
    }
    if (member.alt) {
      fields.push(`alt: ${JSON.stringify(member.alt)}`);
    }
    return `  { ${fields.join(', ')} },`;
  }).join('\n');

  const resolvedHeading = config.heading.trim() || DEFAULTS.heading;
  const initialSelected = config.selected === null ? 'null' : String(config.selected);

  const propLines: string[] = [
    '      members={members}',
    `      heading={${JSON.stringify(resolvedHeading)}}`,
    '      value={selected}',
    '      onValueChange={setSelected}',
    `      expansion={${Number(config.expansion.toFixed(1))}}`,
    `      tileHeight={${config.tileHeight}}`,
    `      gap={${config.gap}}`,
    `      radius={${config.radius}}`,
    `      bounce={${Number(config.bounce.toFixed(2))}}`,
    `      duration={${Number(config.duration.toFixed(2))}}`,
  ];

  if (!config.allowUnpin) {
    propLines.push('      allowUnpin={false}');
  }

  if (config.accentColor) {
    propLines.push(`      accentColor={${JSON.stringify(config.accentColor)}}`);
  }

  return `'use client';

import { useState } from 'react';
import {
  MemberSpotlight,
  type MemberSpotlightItem,
} from '@/components/kleos/member-spotlight';

const ABSTRACT_PORTRAIT = ${JSON.stringify(SORA_AVATAR_DATA_URI)};

const members: MemberSpotlightItem[] = [
${memberLines}
];

export function TeamStrip() {
  const [selected, setSelected] = useState<number | null>(${initialSelected});

  return (
    <MemberSpotlight
${propLines.join('\n')}
    />
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const { theme, mounted } = useTheme();
  const [selected, setSelected] = useState<number | null>(DEFAULTS.selected);
  const [heading, setHeading] = useState(DEFAULTS.heading);
  const [allowUnpin, setAllowUnpin] = useState(DEFAULTS.allowUnpin);
  const [expansion, setExpansion] = useState(DEFAULTS.expansion);
  const [tileHeight, setTileHeight] = useState(DEFAULTS.tileHeight);
  const [gap, setGap] = useState(DEFAULTS.gap);
  const [radius, setRadius] = useState(DEFAULTS.radius);
  const [bounce, setBounce] = useState(DEFAULTS.bounce);
  const [duration, setDuration] = useState(DEFAULTS.duration);
  const [accentColor, setAccentColor] = useState<string | null>(
    DEFAULTS.accentColor,
  );

  const defaultAccentHex = mounted && theme === 'dark' ? '#ffffff' : '#0a0a0a';

  const code = useMemo(
    () =>
      compact
        ? ''
        : buildUsageCode({
            selected,
            heading,
            allowUnpin,
            expansion,
            tileHeight,
            gap,
            radius,
            bounce,
            duration,
            accentColor,
          }),
    [
      accentColor,
      allowUnpin,
      bounce,
      compact,
      duration,
      expansion,
      gap,
      heading,
      radius,
      selected,
      tileHeight,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    return (
      <div className="flex w-full min-w-0 items-center justify-center px-1">
        <div className="w-full max-w-[300px]">
          <MemberSpotlight
            members={STUDIO_MEMBERS}
            heading="The Studio"
            defaultValue={0}
            expansion={2}
            tileHeight={92}
            gap={8}
            radius={14}
            bounce={0.18}
            duration={0.44}
          />
        </div>
      </div>
    );
  }

  const activeMember = selected !== null ? STUDIO_MEMBERS[selected] : null;
  const resolvedHeading = heading.trim() || DEFAULTS.heading;

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 sm:gap-6">
      <div className="flex w-full min-w-0 items-center justify-center rounded-2xl border border-neutral-200 bg-white px-4 py-7 dark:border-neutral-800 dark:bg-neutral-950 sm:px-8 sm:py-10">
        <div className="w-full max-w-[460px]">
          <MemberSpotlight
            members={STUDIO_MEMBERS}
            heading={resolvedHeading}
            value={selected}
            onValueChange={setSelected}
            allowUnpin={allowUnpin}
            expansion={expansion}
            tileHeight={tileHeight}
            gap={gap}
            radius={radius}
            bounce={bounce}
            duration={duration}
            accentColor={accentColor ?? undefined}
          />
        </div>
      </div>

      <div className="rounded-xl border border-[var(--hairline)] bg-[var(--panel)] p-3.5 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
            Parameters
          </span>
          <span className="rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10.5px] tabular-nums text-[var(--ink-muted)]">
            {activeMember
              ? `Pinned · ${activeMember.name}`
              : `Unpinned · ${resolvedHeading}`}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="text-xs font-medium text-[var(--ink-muted)]">
              Default heading
            </span>
            <input
              type="text"
              value={heading}
              onChange={(e) => setHeading(e.target.value)}
              placeholder="The Studio"
              className="h-8 w-full min-w-0 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] outline-none transition-colors focus:border-[var(--ink)] focus:ring-2 focus:ring-[var(--ink)]/15"
            />
          </label>

          <ColorField
            label="Accent color"
            value={accentColor ?? defaultAccentHex}
            onChange={setAccentColor}
          />

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="ms-expansion"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Expansion</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {expansion.toFixed(1)}x
              </span>
            </label>
            <input
              id="ms-expansion"
              type="range"
              min={1.4}
              max={3.2}
              step={0.1}
              value={expansion}
              onChange={(e) => setExpansion(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="ms-height"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Tile height</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {tileHeight}px
              </span>
            </label>
            <input
              id="ms-height"
              type="range"
              min={80}
              max={156}
              step={4}
              value={tileHeight}
              onChange={(e) => setTileHeight(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="ms-gap"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Gap</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {gap}px
              </span>
            </label>
            <input
              id="ms-gap"
              type="range"
              min={4}
              max={16}
              step={1}
              value={gap}
              onChange={(e) => setGap(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="ms-radius"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Corner radius</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {radius}px
              </span>
            </label>
            <input
              id="ms-radius"
              type="range"
              min={4}
              max={24}
              step={2}
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="ms-bounce"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Spring bounce</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {bounce.toFixed(2)}
              </span>
            </label>
            <input
              id="ms-bounce"
              type="range"
              min={0}
              max={0.45}
              step={0.03}
              value={bounce}
              onChange={(e) => setBounce(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="ms-duration"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Duration</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {duration.toFixed(2)}s
              </span>
            </label>
            <input
              id="ms-duration"
              type="range"
              min={0.2}
              max={0.9}
              step={0.04}
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5 sm:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink)]">
              <input
                type="checkbox"
                checked={allowUnpin}
                onChange={(e) => {
                  const next = e.target.checked;
                  setAllowUnpin(next);
                  if (!next && selected === null) {
                    setSelected(0);
                  }
                }}
                className="h-3.5 w-3.5 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
              />
              Tap active portrait to unpin
            </label>

            <button
              type="button"
              onClick={() => setSelected(selected === null ? 0 : null)}
              disabled={!allowUnpin && selected !== null}
              className="cursor-pointer rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-3 py-1 text-[11px] font-medium text-[var(--ink-muted)] transition-colors hover:border-[var(--ink)]/30 hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {selected === null ? 'Pin first member' : 'Unpin selection'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Editorial team portrait strip where hovering, focusing, or tapping enlarges a portrait with spring physics and rolls a masked kinetic name and role into the heading. Missing portraits fall back to monochrome initial tiles.',
  dependencies: ['motion'],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'members',
      type: 'MemberSpotlightItem[]',
      description:
        'Array of team entries with id, name, role, optional portrait image URL, optional alt, optional initials, and optional objectPosition. Supply your own portrait assets or omit image to render monochrome initial tiles.',
    },
    {
      name: 'heading',
      type: 'string',
      default: "'The Studio'",
      description:
        'Default editorial heading displayed when no member is hovered, focused, or pinned.',
    },
    {
      name: 'subheading',
      type: 'string',
      description:
        'Optional subtitle shown below the default heading when idle. Defaults to the member count.',
    },
    {
      name: 'value',
      type: 'number | null',
      description:
        'Controlled index of the pinned member, or null when unpinned.',
    },
    {
      name: 'defaultValue',
      type: 'number | null',
      default: '0',
      description:
        'Initial pinned member index in uncontrolled mode. Defaults to the first member.',
    },
    {
      name: 'onValueChange',
      type: '(index: number | null) => void',
      description:
        'Callback fired once per click, tap, or keyboard navigation change when pinning or unpinning a member.',
    },
    {
      name: 'allowUnpin',
      type: 'boolean',
      default: 'true',
      description:
        'When true, tapping or clicking the currently pinned portrait (or pressing Escape) unpins it and reveals the default heading.',
    },
    {
      name: 'expansion',
      type: 'number',
      default: '2',
      description:
        'Flex width weight of the spotlighted portrait relative to inactive tiles (2 doubles its width without shifting the page).',
    },
    {
      name: 'tileHeight',
      type: 'number',
      default: '108',
      description: 'Fixed height of the portrait strip in pixels.',
    },
    {
      name: 'gap',
      type: 'number',
      default: '8',
      description: 'Horizontal gap between portrait tiles in pixels.',
    },
    {
      name: 'radius',
      type: 'number',
      default: '14',
      description: 'Corner radius of each portrait tile in pixels.',
    },
    {
      name: 'bounce',
      type: 'number',
      default: '0.18',
      description: 'Spring bounce coefficient from 0 to 0.5.',
    },
    {
      name: 'duration',
      type: 'number',
      default: '0.46',
      description: 'Visual spring settle duration in seconds.',
    },
    {
      name: 'accentColor',
      type: 'string',
      description:
        'Optional custom hex color for the active portrait border, pinned indicator dot, and active index highlight. Defaults to monochrome.',
    },
    {
      name: 'ariaLabel',
      type: 'string',
      default: "'Team member spotlight'",
      description: 'Accessible label for the spotlight region.',
    },
  ],
};
