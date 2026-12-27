'use client';

import React, { useMemo, useState } from 'react';
import { LiquidToggle } from '@/components/kleos/liquid-toggle';
import { usePlaygroundCode } from '@/lib/playground';

const COLOR_PRESETS = [
  { name: 'Cobalt', value: '#1D4FFF' },
  { name: 'Ultramarine', value: '#1E3A8A' },
  { name: 'Emerald', value: '#059669' },
  { name: 'Vermilion', value: '#DC2626' },
  { name: 'Obsidian', value: '#18181B' },
] as const;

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
  color: string;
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
  color: '#1D4FFF',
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
    `      color={${JSON.stringify(config.color)}}`,
    `      stretch={${Number(config.stretch.toFixed(2))}}`,
  ];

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
  propLines.push('      label="Enamel liquid switch"');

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
  const [checked, setChecked] = useState(DEFAULTS.checked);
  const [speed, setSpeed] = useState(DEFAULTS.speed);
  const [stretch, setStretch] = useState(DEFAULTS.stretch);
  const [stroke, setStroke] = useState(DEFAULTS.stroke);
  const [color, setColor] = useState<string>(DEFAULTS.color);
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
            color,
            sizeId,
            disabled,
            showLabels,
            offLabel,
            onLabel,
          }),
    [
      checked,
      color,
      compact,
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
      <div className="flex w-full min-w-0 items-center justify-center">
        <LiquidToggle
          defaultChecked
          width={100}
          height={54}
          color="#1D4FFF"
          label="Liquid enamel toggle"
        />
      </div>
    );
  }

  const activeSize =
    SIZE_PRESETS.find((preset) => preset.id === sizeId) ?? SIZE_PRESETS[1];

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 sm:gap-6">
      <div className="flex min-h-[180px] w-full min-w-0 items-center justify-center rounded-2xl border border-[#1D4FFF]/12 bg-[#EDF1FC] px-3 py-8 dark:border-white/[0.08] dark:bg-[#191d29] sm:px-6 sm:py-10">
        <LiquidToggle
          checked={checked}
          onChange={setChecked}
          speed={speed}
          stretch={stretch}
          stroke={stroke}
          color={color}
          disabled={disabled}
          showLabels={showLabels}
          offLabel={offLabel}
          onLabel={onLabel}
          width={activeSize.width}
          height={activeSize.height}
          label="Enamel liquid switch"
          className="max-w-full flex-wrap justify-center dark:[&>.text-neutral-900]:text-neutral-100"
        />
      </div>

      <div className="rounded-xl border border-[var(--hairline)] bg-[var(--panel)] p-3.5 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
            Parameters
          </span>
          <span className="rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10.5px] text-[var(--ink-muted)]">
            {checked ? onLabel || 'On' : offLabel || 'Off'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <div
            role="group"
            aria-labelledby="lt-color-label"
            className="flex min-w-0 flex-col gap-1.5 sm:col-span-2"
          >
            <span id="lt-color-label" className="text-xs text-[var(--ink-muted)]">
              Enamel color
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {COLOR_PRESETS.map((preset) => {
                const active = color === preset.value;
                return (
                  <button
                    key={preset.name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setColor(preset.value)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--cobalt)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] ${
                      active
                        ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                        : 'border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--ink)]/25 hover:text-[var(--ink)]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/15 dark:border-white/25"
                      style={{ backgroundColor: preset.value }}
                    />
                    {preset.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            role="group"
            aria-labelledby="lt-size-label"
            className="flex min-w-0 flex-col gap-1.5 sm:col-span-2"
          >
            <span id="lt-size-label" className="text-xs text-[var(--ink-muted)]">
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
                    className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--cobalt)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] ${
                      active
                        ? 'border-transparent bg-[var(--primary)] text-white'
                        : 'border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--ink)]/25 hover:text-[var(--ink)]'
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
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Stretch</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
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
              className="w-full min-w-0 cursor-pointer accent-[var(--primary)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--cobalt)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="lt-speed"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Speed</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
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
              className="w-full min-w-0 cursor-pointer accent-[var(--primary)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--cobalt)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="lt-stroke"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Rim stroke</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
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
              className="w-full min-w-0 cursor-pointer accent-[var(--primary)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--cobalt)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
            />
          </div>

          <div className="flex flex-wrap items-end gap-4 pb-1">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink)]">
              <input
                type="checkbox"
                checked={showLabels}
                onChange={(e) => setShowLabels(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-[var(--primary)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--cobalt)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
              />
              Show labels
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink)]">
              <input
                type="checkbox"
                checked={disabled}
                onChange={(e) => setDisabled(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-[var(--primary)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--cobalt)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
              />
              Disabled
            </label>
          </div>

          {showLabels ? (
            <>
              <label className="flex min-w-0 flex-col gap-1">
                <span className="text-xs text-[var(--ink-muted)]">
                  Off label
                </span>
                <input
                  type="text"
                  value={offLabel}
                  onChange={(e) => setOffLabel(e.target.value)}
                  className="h-8 w-full min-w-0 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] outline-none transition-colors focus:border-[var(--cobalt)] focus:ring-2 focus:ring-[var(--cobalt)]/25"
                />
              </label>

              <label className="flex min-w-0 flex-col gap-1">
                <span className="text-xs text-[var(--ink-muted)]">
                  On label
                </span>
                <input
                  type="text"
                  value={onLabel}
                  onChange={(e) => setOnLabel(e.target.value)}
                  className="h-8 w-full min-w-0 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] outline-none transition-colors focus:border-[var(--cobalt)] focus:ring-2 focus:ring-[var(--cobalt)]/25"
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
      description: 'Inner enamel bevel rim thickness in pixels.',
    },
    {
      name: 'color',
      type: 'string',
      default: "'#1D4FFF'",
      description: 'Active enamel track fill color.',
    },
    {
      name: 'offColor',
      type: 'string',
      default: "'#C8D2E6'",
      description: 'Inactive recessed track fill color.',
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
