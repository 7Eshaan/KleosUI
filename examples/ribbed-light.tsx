'use client';

import React, { useMemo, useState } from 'react';
import { RibbedLight } from '@/components/kleos/ribbed-light';
import { ColorField } from '@/components/site/color-field';
import { usePlaygroundCode } from '@/lib/playground';

interface RibbedLightConfig {
  value: number;
  ribs: number;
  height: number;
  inkColor: string;
  cobaltColor: string;
  creamColor: string;
  orangeColor: string;
  vermilionColor: string;
}

const DEFAULTS: RibbedLightConfig = {
  value: 68,
  ribs: 36,
  height: 104,
  inkColor: '#090910',
  cobaltColor: '#214AFF',
  creamColor: '#FFF0DC',
  orangeColor: '#FF8F2B',
  vermilionColor: '#EB382C',
};

function buildUsageCode(config: RibbedLightConfig): string {
  const propLines = [
    '      value={level}',
    '      onValueChange={setLevel}',
  ];

  if (config.ribs !== DEFAULTS.ribs) {
    propLines.push(`      ribs={${config.ribs}}`);
  }
  if (config.height !== DEFAULTS.height) {
    propLines.push(`      height={${config.height}}`);
  }
  if (config.inkColor.toLowerCase() !== DEFAULTS.inkColor.toLowerCase()) {
    propLines.push(`      inkColor={${JSON.stringify(config.inkColor)}}`);
  }
  if (config.cobaltColor.toLowerCase() !== DEFAULTS.cobaltColor.toLowerCase()) {
    propLines.push(`      cobaltColor={${JSON.stringify(config.cobaltColor)}}`);
  }
  if (config.creamColor.toLowerCase() !== DEFAULTS.creamColor.toLowerCase()) {
    propLines.push(`      creamColor={${JSON.stringify(config.creamColor)}}`);
  }
  if (config.orangeColor.toLowerCase() !== DEFAULTS.orangeColor.toLowerCase()) {
    propLines.push(`      orangeColor={${JSON.stringify(config.orangeColor)}}`);
  }
  if (
    config.vermilionColor.toLowerCase() !==
    DEFAULTS.vermilionColor.toLowerCase()
  ) {
    propLines.push(
      `      vermilionColor={${JSON.stringify(config.vermilionColor)}}`,
    );
  }

  return `'use client';

import { useState } from 'react';
import { RibbedLight } from '@/components/kleos/ribbed-light';

export function StudioDimmer() {
  const [level, setLevel] = useState(${config.value});

  return (
    <RibbedLight
${propLines.join('\n')}
    />
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [value, setValue] = useState(DEFAULTS.value);
  const [ribs, setRibs] = useState(DEFAULTS.ribs);
  const [height, setHeight] = useState(DEFAULTS.height);
  const [inkColor, setInkColor] = useState(DEFAULTS.inkColor);
  const [cobaltColor, setCobaltColor] = useState(DEFAULTS.cobaltColor);
  const [creamColor, setCreamColor] = useState(DEFAULTS.creamColor);
  const [orangeColor, setOrangeColor] = useState(DEFAULTS.orangeColor);
  const [vermilionColor, setVermilionColor] = useState(DEFAULTS.vermilionColor);

  const code = useMemo(
    () =>
      compact
        ? ''
        : buildUsageCode({
            value,
            ribs,
            height,
            inkColor,
            cobaltColor,
            creamColor,
            orangeColor,
            vermilionColor,
          }),
    [
      cobaltColor,
      compact,
      creamColor,
      height,
      inkColor,
      orangeColor,
      ribs,
      value,
      vermilionColor,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    return (
      <div className="flex h-full w-full min-w-0 items-center justify-center px-2">
        <RibbedLight
          defaultValue={68}
          ribs={36}
          height={88}
          label="Compact light dimmer"
          className="max-w-[300px]"
        />
      </div>
    );
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 sm:gap-6">
      <div className="flex min-h-[240px] w-full min-w-0 items-center justify-center rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-10 dark:border-neutral-800 dark:bg-neutral-900/60 sm:min-h-[260px] sm:px-8">
        <RibbedLight
          value={value}
          onValueChange={setValue}
          ribs={ribs}
          height={height}
          inkColor={inkColor}
          cobaltColor={cobaltColor}
          creamColor={creamColor}
          orangeColor={orangeColor}
          vermilionColor={vermilionColor}
        />
      </div>

      <div className="rounded-xl border border-[var(--hairline)] bg-[var(--panel)] p-3.5 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
            Parameters
          </span>
          <span className="rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10.5px] tabular-nums text-[var(--ink-muted)]">
            Output · {value}%
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="rl-ribs"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Lenticular ribs</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {ribs}
              </span>
            </label>
            <input
              id="rl-ribs"
              type="range"
              min={18}
              max={54}
              step={2}
              value={ribs}
              onChange={(e) => setRibs(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="rl-height"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Track height</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {height}px
              </span>
            </label>
            <input
              id="rl-height"
              type="range"
              min={76}
              max={136}
              step={4}
              value={height}
              onChange={(e) => setHeight(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <ColorField label="Core cream" value={creamColor} onChange={setCreamColor} />
          <ColorField label="Warm orange" value={orangeColor} onChange={setOrangeColor} />
          <ColorField label="Vermilion band" value={vermilionColor} onChange={setVermilionColor} />
          <ColorField label="Cobalt aura" value={cobaltColor} onChange={setCobaltColor} />
          <ColorField label="Shadow ink" value={inkColor} onChange={setInkColor} />
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Fluted lenticular glass light dimmer with 36 procedural vertical ribs refracting an undulating cream, orange, vermilion, and cobalt horizon into near-black.',
  dependencies: [],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'value',
      type: 'number',
      description: 'Controlled brightness value.',
    },
    {
      name: 'defaultValue',
      type: 'number',
      default: '68',
      description: 'Initial brightness value in uncontrolled mode.',
    },
    {
      name: 'min',
      type: 'number',
      default: '0',
      description: 'Minimum slider value.',
    },
    {
      name: 'max',
      type: 'number',
      default: '100',
      description: 'Maximum slider value.',
    },
    {
      name: 'step',
      type: 'number',
      default: '1',
      description: 'Step increment for keyboard and pointer updates.',
    },
    {
      name: 'ribs',
      type: 'number',
      default: '36',
      description: 'Number of vertical lenticular glass ribs across the track.',
    },
    {
      name: 'height',
      type: 'number',
      default: '104',
      description: 'Track height in pixels (68–160).',
    },
    {
      name: 'label',
      type: 'string',
      default: "'Light intensity'",
      description: 'Accessible label for the range slider.',
    },
    {
      name: 'disabled',
      type: 'boolean',
      default: 'false',
      description: 'Disables pointer and keyboard interaction.',
    },
    {
      name: 'onValueChange',
      type: '(value: number) => void',
      description: 'Fired continuously while dragging or pressing keys.',
    },
    {
      name: 'onValueCommit',
      type: '(value: number) => void',
      description: 'Fired when a pointer drag finishes or a key commits.',
    },
    {
      name: 'inkColor',
      type: 'string',
      default: "'#090910'",
      description: 'Deep shadow ink color.',
    },
    {
      name: 'cobaltColor',
      type: 'string',
      default: "'#214AFF'",
      description: 'Cobalt chromatic refraction band color.',
    },
    {
      name: 'creamColor',
      type: 'string',
      default: "'#FFF0DC'",
      description: 'Luminous cream core color.',
    },
    {
      name: 'orangeColor',
      type: 'string',
      default: "'#FF8F2B'",
      description: 'Warm orange mid-glow color.',
    },
    {
      name: 'vermilionColor',
      type: 'string',
      default: "'#EB382C'",
      description: 'Vermilion transition band color.',
    },
  ],
};
