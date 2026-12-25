'use client';

import React, { useState } from 'react';
import { SlideToConfirm } from '@/components/kleos/slide-to-confirm';

const FILL_PRESETS = [
  { name: 'Cobalt', value: '#1D4ED8' },
  { name: 'Emerald', value: '#059669' },
  { name: 'Amber', value: '#D97706' },
  { name: 'Slate', value: '#3F3F46' },
] as const;

const DEFAULTS = {
  label: 'Slide to confirm',
  confirmedLabel: 'Confirmed',
  fillColor: '#1D4ED8',
  radius: 9999,
  width: 300,
  speed: 1,
  resetDelay: 2000,
  disabled: false,
};

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [count, setCount] = useState(0);
  const [label, setLabel] = useState(DEFAULTS.label);
  const [fillColor, setFillColor] = useState<string>(DEFAULTS.fillColor);
  const [radius, setRadius] = useState(DEFAULTS.radius);
  const [width, setWidth] = useState(DEFAULTS.width);
  const [speed, setSpeed] = useState(DEFAULTS.speed);
  const [resetDelay, setResetDelay] = useState(DEFAULTS.resetDelay);
  const [disabled, setDisabled] = useState(DEFAULTS.disabled);

  if (compact) {
    return (
      <div className="flex w-full items-center justify-center px-3">
        <SlideToConfirm
          width={264}
          height={52}
          label="Slide to confirm"
          confirmedLabel="Confirmed"
          resetDelay={1800}
        />
      </div>
    );
  }

  const reset = () => {
    setCount(0);
    setLabel(DEFAULTS.label);
    setFillColor(DEFAULTS.fillColor);
    setRadius(DEFAULTS.radius);
    setWidth(DEFAULTS.width);
    setSpeed(DEFAULTS.speed);
    setResetDelay(DEFAULTS.resetDelay);
    setDisabled(DEFAULTS.disabled);
  };

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex min-h-[160px] w-full flex-col items-center justify-center gap-3 rounded-2xl border border-black/[0.06] bg-[#F5F4F0] px-6 py-10">
        <SlideToConfirm
          label={label}
          confirmedLabel={DEFAULTS.confirmedLabel}
          fillColor={fillColor}
          radius={radius}
          width={width}
          speed={speed}
          resetDelay={resetDelay}
          disabled={disabled}
          onConfirm={() => setCount((c) => c + 1)}
        />
        <span className="font-mono text-[11px] tabular-nums text-neutral-500">
          Confirmations: {count}
        </span>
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
          <label className="flex flex-col gap-1">
            <span className="text-xs text-neutral-600">Prompt label</span>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="h-8 rounded-lg border border-black/[0.1] bg-white px-2.5 text-xs text-neutral-900 outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </label>

          <div className="flex flex-col gap-1">
            <span className="text-xs text-neutral-600">Drag fill</span>
            <div className="flex flex-wrap gap-1.5">
              {FILL_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => setFillColor(preset.value)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                    fillColor === preset.value
                      ? 'border-neutral-900 bg-neutral-900 text-white'
                      : 'border-black/[0.08] bg-white text-neutral-700 hover:bg-neutral-50'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: preset.value }}
                  />
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-xs text-neutral-600">Corner geometry</span>
            <div className="flex items-center gap-1.5">
              {[
                { name: 'Pill', value: 9999 },
                { name: 'Rounded', value: 14 },
                { name: 'Sharp', value: 8 },
              ].map((opt) => (
                <button
                  key={opt.name}
                  type="button"
                  onClick={() => setRadius(opt.value)}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                    radius === opt.value
                      ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                      : 'border-black/[0.08] bg-white text-neutral-700 hover:bg-neutral-50'
                  }`}
                >
                  {opt.name}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="stc-width"
              className="flex justify-between text-xs text-neutral-600"
            >
              <span>Track width</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900">
                {width}px
              </span>
            </label>
            <input
              id="stc-width"
              type="range"
              min={220}
              max={380}
              step={10}
              value={width}
              onChange={(e) => setWidth(Number(e.target.value))}
              className="accent-[#1D4ED8]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="stc-speed"
              className="flex justify-between text-xs text-neutral-600"
            >
              <span>Speed</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900">
                {speed.toFixed(1)}x
              </span>
            </label>
            <input
              id="stc-speed"
              type="range"
              min={0.6}
              max={1.8}
              step={0.1}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="accent-[#1D4ED8]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="stc-reset"
              className="flex justify-between text-xs text-neutral-600"
            >
              <span>Reset delay</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900">
                {(resetDelay / 1000).toFixed(1)}s
              </span>
            </label>
            <input
              id="stc-reset"
              type="range"
              min={800}
              max={4000}
              step={200}
              value={resetDelay}
              onChange={(e) => setResetDelay(Number(e.target.value))}
              className="accent-[#1D4ED8]"
            />
          </div>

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
  );
}

export const meta = {
  description:
    'Drag the handle past a threshold to confirm an action. Release early to cancel, or use Enter or Space to confirm from the keyboard.',
  dependencies: ['motion', 'lucide-react'],
  usage: `'use client';

import { SlideToConfirm } from '@/components/kleos/slide-to-confirm';

export function PublishAction() {
  return (
    <SlideToConfirm
      label="Slide to deploy"
      confirmedLabel="Deployed"
      resetDelay={2200}
      onConfirm={() => {
        console.log('Deployment triggered');
      }}
    />
  );
}`,
  props: [
    {
      name: 'onConfirm',
      type: '() => void',
      description: 'Invoked once per confirmation cycle when dragged past threshold or triggered via keyboard.',
    },
    {
      name: 'onCancel',
      type: '() => void',
      description: 'Invoked when an incomplete drag springs back or is cancelled with Escape.',
    },
    {
      name: 'onReset',
      type: '() => void',
      description: 'Invoked when the track automatically resets after resetDelay.',
    },
    {
      name: 'confirmed',
      type: 'boolean',
      description: 'Controlled confirmation state.',
    },
    {
      name: 'defaultConfirmed',
      type: 'boolean',
      default: 'false',
      description: 'Initial confirmation state in uncontrolled mode.',
    },
    {
      name: 'disabled',
      type: 'boolean',
      default: 'false',
      description: 'Disables drag and keyboard interaction.',
    },
    {
      name: 'label',
      type: 'string',
      default: "'Slide to confirm'",
      description: 'Shimmering instruction text displayed inside the recessed track.',
    },
    {
      name: 'confirmedLabel',
      type: 'string',
      default: "'Confirmed'",
      description: 'Success label displayed beside the drawn checkmark.',
    },
    {
      name: 'fillColor',
      type: 'string',
      default: "'#1D4ED8'",
      description: 'Progress fill color swept behind the grip during drag.',
    },
    {
      name: 'successColor',
      type: 'string',
      default: "'#059669'",
      description: 'Full-track emerald confirmation color.',
    },
    {
      name: 'trackColor',
      type: 'string',
      default: "'#14161B'",
      description: 'Background color of the recessed pill track.',
    },
    {
      name: 'strokeColor',
      type: 'string',
      default: "'rgba(255, 255, 255, 0.09)'",
      description: 'Outer hairline border color of the track.',
    },
    {
      name: 'strokeWidth',
      type: 'number',
      default: '1',
      description: 'Track border width in pixels.',
    },
    {
      name: 'width',
      type: 'number | string',
      default: '280',
      description: 'Track width in pixels or CSS units.',
    },
    {
      name: 'height',
      type: 'number',
      default: '54',
      description: 'Track height in pixels.',
    },
    {
      name: 'radius',
      type: 'number',
      default: '9999',
      description: 'Corner radius in pixels (9999 renders a full pill).',
    },
    {
      name: 'threshold',
      type: 'number',
      default: '0.78',
      description: 'Normalized drag progress (0.5 to 0.98) required to confirm on release.',
    },
    {
      name: 'speed',
      type: 'number',
      default: '1',
      description: 'Animation speed multiplier.',
    },
    {
      name: 'resetDelay',
      type: 'number',
      default: '2000',
      description: 'Milliseconds before automatic spring reset in uncontrolled mode (0 disables).',
    },
  ],
};
