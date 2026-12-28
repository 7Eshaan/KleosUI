'use client';

import React, { useMemo, useState } from 'react';
import { LiquidToggle } from '@/components/kleos/liquid-toggle';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
import { usePlaygroundCode } from '@/lib/playground';

const SIZE_PRESETS = [
  { id: 'compact', name: 'Compact', width: 80, height: 44 },
  { id: 'default', name: 'Default', width: 104, height: 56 },
  { id: 'large', name: 'Large', width: 128, height: 68 },
] as const;

type SizePresetId = (typeof SIZE_PRESETS)[number]['id'];

interface ToggleConfig {
  checked: boolean;
  speed: number;
  stretch: number;
  stroke: number;
  color: string | null;
  sizeId: SizePresetId;
  disabled: boolean;
  showLabels: boolean;
  offLabel: string;
  onLabel: string;
}

const DEFAULTS: ToggleConfig = {
  checked: true,
  speed: 1,
  stretch: 0.68,
  stroke: 1.5,
  color: null,
  sizeId: 'default',
  disabled: false,
  showLabels: false,
  offLabel: 'Off',
  onLabel: 'On',
};

function buildUsageCode(config: ToggleConfig): string {
  const size =
    SIZE_PRESETS.find((preset) => preset.id === config.sizeId) ??
    SIZE_PRESETS[1];

  const propLines: string[] = [
    '      checked={enabled}',
    '      onChange={setEnabled}',
    `      width={${size.width}}`,
    `      height={${size.height}}`,
    `      stretch={${Number(config.stretch.toFixed(2))}}`,
  ];

  if (config.color !== null) {
    propLines.push(`      color={${JSON.stringify(config.color)}}`);
  }
  if (config.speed !== DEFAULTS.speed) {
    propLines.push(`      speed={${Number(config.speed.toFixed(2))}}`);
  }
  if (config.stroke !== DEFAULTS.stroke) {
    propLines.push(`      stroke={${Number(config.stroke.toFixed(1))}}`);
  }
  if (config.showLabels) {
    propLines.push('      showLabels');
    if (config.offLabel !== DEFAULTS.offLabel) {
      propLines.push(`      offLabel={${JSON.stringify(config.offLabel)}}`);
    }
    if (config.onLabel !== DEFAULTS.onLabel) {
      propLines.push(`      onLabel={${JSON.stringify(config.onLabel)}}`);
    }
  }
  if (config.disabled) {
    propLines.push('      disabled');
  }
  propLines.push('      label="Liquid switch"');

  return `'use client';

import { useState } from 'react';
import { LiquidToggle } from '@/components/kleos/liquid-toggle';

export function PowerSwitch() {
  const [enabled, setEnabled] = useState(${config.checked});

  return (
    <LiquidToggle
${propLines.join('\n')}
    />
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const { theme, mounted } = useTheme();
  const [checked, setChecked] = useState(DEFAULTS.checked);
  const [speed, setSpeed] = useState(DEFAULTS.speed);
  const [stretch, setStretch] = useState(DEFAULTS.stretch);
  const [stroke, setStroke] = useState(DEFAULTS.stroke);
  const [customColor, setCustomColor] = useState<string | null>(DEFAULTS.color);
  const [sizeId, setSizeId] = useState<SizePresetId>(DEFAULTS.sizeId);
  const [disabled, setDisabled] = useState(DEFAULTS.disabled);
  const [showLabels, setShowLabels] = useState(DEFAULTS.showLabels);
  const [offLabel, setOffLabel] = useState(DEFAULTS.offLabel);
  const [onLabel, setOnLabel] = useState(DEFAULTS.onLabel);

  const code = useMemo(
    () =>
      compact
        ? ''
        : buildUsageCode({
            checked,
            speed,
            stretch,
            stroke,
            color: customColor,
            sizeId,
            disabled,
            showLabels,
            offLabel,
            onLabel,
          }),
    [
      checked,
      compact,
      customColor,
      disabled,
      offLabel,
      onLabel,
      showLabels,
      sizeId,
      speed,
      stretch,
      stroke,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    return (
      <div onPointerEnter={() => setChecked(false)} onPointerLeave={() => setChecked(true)} className="flex h-full w-full min-w-0 items-center justify-center">
        <LiquidToggle
          checked={checked}
          onChange={setChecked}
          width={100}
          height={54}
          label="Liquid toggle"
        />
      </div>
    );
  }

  const activeSize =
    SIZE_PRESETS.find((preset) => preset.id === sizeId) ?? SIZE_PRESETS[1];
  const resolvedDefaultColor = mounted && theme === 'dark' ? '#ffffff' : '#0a0a0a';

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 sm:gap-6">
      <div className="flex min-h-[180px] w-full min-w-0 items-center justify-center rounded-2xl border border-[var(--hairline)] bg-[var(--surface)] px-3 py-8 sm:px-6 sm:py-10">
        <LiquidToggle
          checked={checked}
          onChange={setChecked}
          speed={speed}
          stretch={stretch}
          stroke={stroke}
          color={customColor ?? undefined}
          disabled={disabled}
          showLabels={showLabels}
          offLabel={offLabel}
          onLabel={onLabel}
          width={activeSize.width}
          height={activeSize.height}
          label="Liquid switch"
          className="max-w-full flex-wrap justify-center"
        />
      </div>

      <div className="rounded-xl border border-[var(--hairline)] bg-[var(--panel)] p-3.5 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-[0.08em] text-neutral-600 dark:text-neutral-400 uppercase">
            Parameters
          </span>
          <span className="rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10.5px] text-neutral-600 dark:text-neutral-400">
            {checked ? onLabel || 'On' : offLabel || 'Off'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <div className="flex min-w-0 flex-col justify-end">
            <ColorField
              label="Active fill"
              value={customColor ?? resolvedDefaultColor}
              onChange={setCustomColor}
            />
          </div>

          <div
            role="group"
            aria-labelledby="lt-size-label"
            className="flex min-w-0 flex-col gap-1.5"
          >
            <span id="lt-size-label" className="text-xs text-neutral-600 dark:text-neutral-400">
              Size
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {SIZE_PRESETS.map((preset) => {
                const active = sizeId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSizeId(preset.id)}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] ${
                      active
                        ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                        : 'border-[var(--hairline)] bg-[var(--surface)] text-neutral-600 dark:text-neutral-400 hover:border-[var(--ink)]/25 hover:text-[var(--ink)]'
                    }`}
                  >
                    {preset.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="lt-stretch"
              className="flex items-center justify-between gap-2 text-xs text-neutral-600 dark:text-neutral-400"
            >
              <span>Stretch</span>
              <span className="shrink-0 font-mono text-[11px] text-[var(--ink)] tabular-nums">
                {stretch.toFixed(2)}
              </span>
            </label>
            <input
              id="lt-stretch"
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={stretch}
              onChange={(e) => setStretch(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="lt-speed"
              className="flex items-center justify-between gap-2 text-xs text-neutral-600 dark:text-neutral-400"
            >
              <span>Speed</span>
              <span className="shrink-0 font-mono text-[11px] text-[var(--ink)] tabular-nums">
                {speed.toFixed(2)}x
              </span>
            </label>
            <input
              id="lt-speed"
              type="range"
              min={0.5}
              max={1.8}
              step={0.1}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="lt-stroke"
              className="flex items-center justify-between gap-2 text-xs text-neutral-600 dark:text-neutral-400"
            >
              <span>Rim stroke</span>
              <span className="shrink-0 font-mono text-[11px] text-[var(--ink)] tabular-nums">
                {stroke.toFixed(1)}px
              </span>
            </label>
            <input
              id="lt-stroke"
              type="range"
              min={0}
              max={3}
              step={0.5}
              value={stroke}
              onChange={(e) => setStroke(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
            />
          </div>

          <div className="flex flex-wrap items-end gap-4 pb-1">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink)]">
              <input
                type="checkbox"
                checked={showLabels}
                onChange={(e) => setShowLabels(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
              />
              Show labels
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink)]">
              <input
                type="checkbox"
                checked={disabled}
                onChange={(e) => setDisabled(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
              />
              Disabled
            </label>
          </div>

          {showLabels ? (
            <>
              <label className="flex min-w-0 flex-col gap-1">
                <span className="text-xs text-neutral-600 dark:text-neutral-400">
                  Off label
                </span>
                <input
                  type="text"
                  value={offLabel}
                  onChange={(e) => setOffLabel(e.target.value)}
                  className="h-8 w-full min-w-0 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] outline-none transition-colors focus:border-[var(--ink)] focus:ring-2 focus:ring-[var(--ink)]/20"
                />
              </label>

              <label className="flex min-w-0 flex-col gap-1">
                <span className="text-xs text-neutral-600 dark:text-neutral-400">
                  On label
                </span>
                <input
                  type="text"
                  value={onLabel}
                  onChange={(e) => setOnLabel(e.target.value)}
                  className="h-8 w-full min-w-0 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] outline-none transition-colors focus:border-[var(--ink)] focus:ring-2 focus:ring-[var(--ink)]/20"
                />
              </label>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'A switch whose thumb stretches as you drag it and settles into place when you let go.',
  dependencies: ['motion'],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'checked',
      type: 'boolean',
      description: 'Controlled checked state of the switch.',
    },
    {
      name: 'defaultChecked',
      type: 'boolean',
      default: 'false',
      description: 'Initial checked state when uncontrolled.',
    },
    {
      name: 'onChange',
      type: '(checked: boolean) => void',
      description:
        'Callback invoked when the user toggles or drags past the midpoint.',
    },
    {
      name: 'disabled',
      type: 'boolean',
      default: 'false',
      description: 'Disables pointer, keyboard, and assistive tech activation.',
    },
    {
      name: 'speed',
      type: 'number',
      default: '1',
      description: 'Spring velocity multiplier from 0.35 to 2.2.',
    },
    {
      name: 'stretch',
      type: 'number',
      default: '0.68',
      description:
        'Organic horizontal stretch intensity from 0 (rigid) to 1 (fluid).',
    },
    {
      name: 'stroke',
      type: 'number',
      default: '1.5',
      description: 'Inner track bevel rim thickness in pixels.',
    },
    {
      name: 'color',
      type: 'string',
      default: 'adaptive monochrome',
      description:
        'Active track fill color. Adapts to light/dark monochrome when omitted and automatically contrasts the thumb and active glyph.',
    },
    {
      name: 'offColor',
      type: 'string',
      default: 'adaptive monochrome',
      description:
        'Inactive recessed track fill color. Adapts to light/dark monochrome when omitted.',
    },
    {
      name: 'width',
      type: 'number',
      default: '100',
      description:
        'Track width in pixels (automatically enforces ratio compatibility with height).',
    },
    {
      name: 'height',
      type: 'number',
      default: '54',
      description: 'Track height in pixels.',
    },
    {
      name: 'label',
      type: 'string',
      default: "'Toggle setting'",
      description: 'Accessible aria-label for the switch.',
    },
    {
      name: 'onLabel',
      type: 'string',
      default: "'On'",
      description: 'Visible label beside the right side when showLabels is true.',
    },
    {
      name: 'offLabel',
      type: 'string',
      default: "'Off'",
      description: 'Visible label beside the left side when showLabels is true.',
    },
    {
      name: 'showLabels',
      type: 'boolean',
      default: 'false',
      description: 'Displays external off/on labels alongside the switch.',
    },
  ],
};
