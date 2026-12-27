'use client';

import React, { useMemo, useState } from 'react';
import { SlideToConfirm } from '@/components/kleos/slide-to-confirm';
import { usePlaygroundCode } from '@/lib/playground';

const FILL_PRESETS = [
  { name: 'Cobalt', value: '#1D4ED8' },
  { name: 'Emerald', value: '#059669' },
  { name: 'Amber', value: '#D97706' },
  { name: 'Slate', value: '#3F3F46' },
] as const;

const RADIUS_PRESETS = [
  { name: 'Pill', value: 9999 },
  { name: 'Rounded', value: 14 },
  { name: 'Sharp', value: 8 },
] as const;

interface SlideConfig {
  label: string;
  confirmedLabel: string;
  fillColor: string;
  radius: number;
  width: number;
  threshold: number;
  speed: number;
  resetDelay: number;
  disabled: boolean;
}

const DEFAULTS: SlideConfig = {
  label: 'Slide to confirm',
  confirmedLabel: 'Confirmed',
  fillColor: '#1D4ED8',
  radius: 9999,
  width: 300,
  threshold: 0.78,
  speed: 1,
  resetDelay: 2000,
  disabled: false,
};

function buildUsageCode(config: SlideConfig): string {
  const propLines: string[] = [
    `      label={${JSON.stringify(config.label)}}`,
    `      confirmedLabel={${JSON.stringify(config.confirmedLabel)}}`,
    `      width={${config.width}}`,
  ];

  if (config.fillColor !== DEFAULTS.fillColor) {
    propLines.push(`      fillColor={${JSON.stringify(config.fillColor)}}`);
  }
  if (config.radius !== DEFAULTS.radius) {
    propLines.push(`      radius={${config.radius}}`);
  }
  if (config.threshold !== DEFAULTS.threshold) {
    propLines.push(`      threshold={${Number(config.threshold.toFixed(2))}}`);
  }
  if (config.speed !== DEFAULTS.speed) {
    propLines.push(`      speed={${Number(config.speed.toFixed(1))}}`);
  }
  propLines.push(`      resetDelay={${config.resetDelay}}`);
  if (config.disabled) {
    propLines.push('      disabled');
  }

  return `'use client';

import { SlideToConfirm } from '@/components/kleos/slide-to-confirm';

export function PublishAction() {
  return (
    <SlideToConfirm
${propLines.join('\n')}
      onConfirm={() => {
        console.log('Confirmed');
      }}
    />
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [count, setCount] = useState(0);
  const [label, setLabel] = useState(DEFAULTS.label);
  const [confirmedLabel, setConfirmedLabel] = useState(DEFAULTS.confirmedLabel);
  const [fillColor, setFillColor] = useState<string>(DEFAULTS.fillColor);
  const [radius, setRadius] = useState(DEFAULTS.radius);
  const [width, setWidth] = useState(DEFAULTS.width);
  const [threshold, setThreshold] = useState(DEFAULTS.threshold);
  const [speed, setSpeed] = useState(DEFAULTS.speed);
  const [resetDelay, setResetDelay] = useState(DEFAULTS.resetDelay);
  const [disabled, setDisabled] = useState(DEFAULTS.disabled);

  const code = useMemo(
    () =>
      compact
        ? ''
        : buildUsageCode({
            label,
            confirmedLabel,
            fillColor,
            radius,
            width,
            threshold,
            speed,
            resetDelay,
            disabled,
          }),
    [
      compact,
      confirmedLabel,
      disabled,
      fillColor,
      label,
      radius,
      resetDelay,
      speed,
      threshold,
      width,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    return (
      <div className="flex w-full min-w-0 items-center justify-center px-2 sm:px-3">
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

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 sm:gap-6">
      <div className="flex min-h-[160px] w-full min-w-0 flex-col items-center justify-center gap-3 rounded-2xl border border-black/[0.06] bg-[#F5F4F0] px-3 py-8 dark:border-white/[0.08] dark:bg-[#23252b] sm:px-6 sm:py-10">
        <SlideToConfirm
          label={label}
          confirmedLabel={confirmedLabel}
          fillColor={fillColor}
          radius={radius}
          width={width}
          threshold={threshold}
          speed={speed}
          resetDelay={resetDelay}
          disabled={disabled}
          onConfirm={() => setCount((c) => c + 1)}
        />
        <span className="font-mono text-[11px] tabular-nums text-[var(--ink-muted)]">
          Confirmations: {count}
        </span>
      </div>

      <div className="rounded-xl border border-[var(--hairline)] bg-[var(--panel)] p-3.5 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
            Parameters
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <label className="flex min-w-0 flex-col gap-1">
            <span className="text-xs text-[var(--ink-muted)]">Prompt label</span>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="h-8 w-full min-w-0 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] outline-none transition-colors focus:border-[var(--cobalt)] focus:ring-2 focus:ring-[var(--cobalt)]/25"
            />
          </label>

          <label className="flex min-w-0 flex-col gap-1">
            <span className="text-xs text-[var(--ink-muted)]">
              Confirmed label
            </span>
            <input
              type="text"
              value={confirmedLabel}
              onChange={(e) => setConfirmedLabel(e.target.value)}
              className="h-8 w-full min-w-0 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] outline-none transition-colors focus:border-[var(--cobalt)] focus:ring-2 focus:ring-[var(--cobalt)]/25"
            />
          </label>

          <div
            role="group"
            aria-labelledby="stc-fill-label"
            className="flex min-w-0 flex-col gap-1.5"
          >
            <span id="stc-fill-label" className="text-xs text-[var(--ink-muted)]">
              Drag fill
            </span>
            <div className="flex flex-wrap gap-1.5">
              {FILL_PRESETS.map((preset) => {
                const active = fillColor === preset.value;
                return (
                  <button
                    key={preset.name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFillColor(preset.value)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--cobalt)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] ${
                      active
                        ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                        : 'border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--ink)]/25 hover:text-[var(--ink)]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 shrink-0 rounded-full border border-black/15 dark:border-white/25"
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
            aria-labelledby="stc-radius-label"
            className="flex min-w-0 flex-col gap-1.5"
          >
            <span id="stc-radius-label" className="text-xs text-[var(--ink-muted)]">
              Corner geometry
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {RADIUS_PRESETS.map((opt) => {
                const active = radius === opt.value;
                return (
                  <button
                    key={opt.name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRadius(opt.value)}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--cobalt)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] ${
                      active
                        ? 'border-transparent bg-[var(--primary)] text-white'
                        : 'border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--ink)]/25 hover:text-[var(--ink)]'
                    }`}
                  >
                    {opt.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="stc-width"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Track width</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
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
              className="w-full min-w-0 cursor-pointer accent-[var(--primary)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--cobalt)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="stc-threshold"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Confirm threshold</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {Math.round(threshold * 100)}%
              </span>
            </label>
            <input
              id="stc-threshold"
              type="range"
              min={0.55}
              max={0.95}
              step={0.01}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-[var(--primary)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--cobalt)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="stc-speed"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Speed</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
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
              className="w-full min-w-0 cursor-pointer accent-[var(--primary)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--cobalt)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="stc-reset"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Reset delay</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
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
              className="w-full min-w-0 cursor-pointer accent-[var(--primary)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--cobalt)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-0.5 sm:col-span-2">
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
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Drag the handle past a threshold to confirm an action. Release early to cancel, or use Enter or Space to confirm from the keyboard.',
  dependencies: ['motion', 'lucide-react'],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'onConfirm',
      type: '() => void',
      description:
        'Invoked once per confirmation cycle when dragged past threshold or triggered via keyboard.',
    },
    {
      name: 'onCancel',
      type: '() => void',
      description:
        'Invoked when an incomplete drag springs back or is cancelled with Escape.',
    },
    {
      name: 'onReset',
      type: '() => void',
      description:
        'Invoked when the track automatically resets after resetDelay.',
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
      description:
        'Shimmering instruction text displayed inside the recessed track.',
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
      description:
        'Normalized drag progress (0.5 to 0.98) required to confirm on release.',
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
      description:
        'Milliseconds before automatic spring reset in uncontrolled mode (0 disables).',
    },
  ],
};
