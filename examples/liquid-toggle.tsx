'use client';

import React, { useState } from 'react';
import { LiquidToggle } from '@/components/kleos/liquid-toggle';

const COLOR_PRESETS = [
  { name: 'Cobalt', value: '#1D4FFF' },
  { name: 'Ultramarine', value: '#1E3A8A' },
  { name: 'Emerald', value: '#059669' },
  { name: 'Vermilion', value: '#DC2626' },
  { name: 'Obsidian', value: '#18181B' },
] as const;

const DEFAULTS = {
  checked: true,
  speed: 1,
  stretch: 0.68,
  stroke: 1.5,
  color: '#1D4FFF',
  disabled: false,
  showLabels: false,
};

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [checked, setChecked] = useState(DEFAULTS.checked);
  const [speed, setSpeed] = useState(DEFAULTS.speed);
  const [stretch, setStretch] = useState(DEFAULTS.stretch);
  const [stroke, setStroke] = useState(DEFAULTS.stroke);
  const [color, setColor] = useState<string>(DEFAULTS.color);
  const [disabled, setDisabled] = useState(DEFAULTS.disabled);
  const [showLabels, setShowLabels] = useState(DEFAULTS.showLabels);

  if (compact) {
    return (
      <div className="flex w-full items-center justify-center">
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

  const reset = () => {
    setChecked(DEFAULTS.checked);
    setSpeed(DEFAULTS.speed);
    setStretch(DEFAULTS.stretch);
    setStroke(DEFAULTS.stroke);
    setColor(DEFAULTS.color);
    setDisabled(DEFAULTS.disabled);
    setShowLabels(DEFAULTS.showLabels);
  };

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex min-h-[180px] w-full items-center justify-center rounded-2xl border border-[#1D4FFF]/10 bg-[#EDF1FC] px-6 py-10">
        <LiquidToggle
          checked={checked}
          onChange={setChecked}
          speed={speed}
          stretch={stretch}
          stroke={stroke}
          color={color}
          disabled={disabled}
          showLabels={showLabels}
          width={104}
          height={56}
          label="Enamel liquid switch"
        />
      </div>

      <div className="rounded-xl border border-black/[0.08] bg-white/75 p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[11px] font-medium tracking-[0.08em] text-neutral-500 uppercase">
            Parameters
          </span>
          <button
            type="button"
            onClick={reset}
            className="cursor-pointer rounded-md px-2 py-1 text-[11px] font-medium text-[#1D4ED8] transition-colors hover:bg-[#1D4ED8]/8 outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            Reset
          </button>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-xs text-neutral-600">Enamel color</span>
            <div className="flex flex-wrap items-center gap-2">
              {COLOR_PRESETS.map((preset) => {
                const active = color === preset.value;
                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => setColor(preset.value)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                      active
                        ? 'border-neutral-900 bg-neutral-900 text-white'
                        : 'border-black/[0.08] bg-white text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-full border border-black/15"
                      style={{ backgroundColor: preset.value }}
                    />
                    {preset.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="lt-stretch"
              className="flex justify-between text-xs text-neutral-600"
            >
              <span>Stretch</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900">
                {stretch.toFixed(2)}
              </span>
            </label>
            <input
              id="lt-stretch"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={stretch}
              onChange={(e) => setStretch(Number(e.target.value))}
              className="accent-[#1D4ED8]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="lt-speed"
              className="flex justify-between text-xs text-neutral-600"
            >
              <span>Speed</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900">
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
              className="accent-[#1D4ED8]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="lt-stroke"
              className="flex justify-between text-xs text-neutral-600"
            >
              <span>Rim stroke</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900">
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
              className="accent-[#1D4ED8]"
            />
          </div>

          <div className="flex items-end gap-4 pb-1">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-neutral-700">
              <input
                type="checkbox"
                checked={showLabels}
                onChange={(e) => setShowLabels(e.target.checked)}
                className="accent-[#1D4ED8]"
              />
              Show labels
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-neutral-700">
              <input
                type="checkbox"
                checked={disabled}
                onChange={(e) => setDisabled(e.target.checked)}
                className="accent-[#1D4ED8]"
              />
              Disabled
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'A switch whose thumb stretches as you drag it and settles into place when you let go.',
  dependencies: ['motion'],
  usage: `'use client';

import { useState } from 'react';
import { LiquidToggle } from '@/components/kleos/liquid-toggle';

export function PowerSwitch() {
  const [enabled, setEnabled] = useState(true);

  return (
    <LiquidToggle
      checked={enabled}
      onChange={setEnabled}
      color="#1D4FFF"
      stretch={0.68}
      label="Enable studio mode"
    />
  );
}`,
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
      description: 'Callback invoked when the user toggles or drags past the midpoint.',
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
      description: 'Organic horizontal stretch intensity from 0 (rigid) to 1 (fluid).',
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
      description: 'Track width in pixels (automatically enforces ratio compatibility with height).',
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
