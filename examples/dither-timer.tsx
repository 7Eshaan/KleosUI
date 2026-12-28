'use client';

import React, { useMemo, useState } from 'react';
import { DitherTimer } from '@/components/kleos/dither-timer';
import { ColorField } from '@/components/site/color-field';
import { usePlaygroundCode } from '@/lib/playground';

interface DitherTimerConfig {
  durationSeconds: number;
  label: string;
  pixelColumns: number;
  inkColor: string;
  cobaltColor: string;
  creamColor: string;
  orangeColor: string;
  vermilionColor: string;
}

const DEFAULTS: DitherTimerConfig = {
  durationSeconds: 1500,
  label: 'FOCUS',
  pixelColumns: 84,
  inkColor: '#090910',
  cobaltColor: '#214AFF',
  creamColor: '#FFF0DC',
  orangeColor: '#FF8F2B',
  vermilionColor: '#EB382C',
};

const DURATION_PRESETS = [
  { label: '5s', seconds: 5 },
  { label: '1m', seconds: 60 },
  { label: '5m', seconds: 300 },
  { label: '25m', seconds: 1500 },
] as const;

function buildUsageCode(config: DitherTimerConfig): string {
  const propLines: string[] = [];
  if (config.durationSeconds !== DEFAULTS.durationSeconds) {
    propLines.push(`      durationSeconds={${config.durationSeconds}}`);
  }
  const trimmedLabel = config.label.trim() || DEFAULTS.label;
  if (trimmedLabel !== DEFAULTS.label) {
    propLines.push(`      label={${JSON.stringify(trimmedLabel)}}`);
  }
  if (config.pixelColumns !== DEFAULTS.pixelColumns) {
    propLines.push(`      pixelColumns={${config.pixelColumns}}`);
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
  propLines.push(`      onComplete={() => console.log('Session complete')}`);

  return `'use client';

import { DitherTimer } from '@/components/kleos/dither-timer';

export function FocusSession() {
  return (
    <DitherTimer
${propLines.join('\n')}
    />
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [durationSeconds, setDurationSeconds] = useState(
    DEFAULTS.durationSeconds,
  );
  const [label, setLabel] = useState(DEFAULTS.label);
  const [pixelColumns, setPixelColumns] = useState(DEFAULTS.pixelColumns);
  const [inkColor, setInkColor] = useState(DEFAULTS.inkColor);
  const [cobaltColor, setCobaltColor] = useState(DEFAULTS.cobaltColor);
  const [creamColor, setCreamColor] = useState(DEFAULTS.creamColor);
  const [orangeColor, setOrangeColor] = useState(DEFAULTS.orangeColor);
  const [vermilionColor, setVermilionColor] = useState(DEFAULTS.vermilionColor);
  const [completions, setCompletions] = useState(0);

  const code = useMemo(
    () =>
      compact
        ? ''
        : buildUsageCode({
            durationSeconds,
            label,
            pixelColumns,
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
      durationSeconds,
      inkColor,
      label,
      orangeColor,
      pixelColumns,
      vermilionColor,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    return (
      <div className="flex h-full w-full min-w-0 items-center justify-center">
        <DitherTimer durationSeconds={1500} label="FOCUS" autoStart compact />
      </div>
    );
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 sm:gap-6">
      <div className="flex min-h-[340px] w-full min-w-0 items-center justify-center rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-8 dark:border-neutral-800 dark:bg-neutral-900/60 sm:min-h-[360px]">
        <DitherTimer
          durationSeconds={durationSeconds}
          label={label.trim() || DEFAULTS.label}
          pixelColumns={pixelColumns}
          inkColor={inkColor}
          cobaltColor={cobaltColor}
          creamColor={creamColor}
          orangeColor={orangeColor}
          vermilionColor={vermilionColor}
          onComplete={() => setCompletions((c) => c + 1)}
        />
      </div>

      <div className="rounded-xl border border-[var(--hairline)] bg-[var(--panel)] p-3.5 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
            Parameters
          </span>
          <span
            data-timer-completions={completions}
            className="rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10.5px] tabular-nums text-[var(--ink-muted)]"
          >
            Completed · {completions}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="text-xs font-medium text-[var(--ink-muted)]">
              Duration preset
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {DURATION_PRESETS.map((preset) => {
                const active = durationSeconds === preset.seconds;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDurationSeconds(preset.seconds)}
                    className={`cursor-pointer rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] ${
                      active
                        ? 'border-transparent bg-[var(--ink)] text-[var(--paper)]'
                        : 'border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--ink)]/30 hover:text-[var(--ink)]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="text-xs font-medium text-[var(--ink-muted)]">
              Duration (seconds)
            </span>
            <input
              type="number"
              min={1}
              max={5999}
              value={durationSeconds}
              onChange={(e) => {
                const next = Math.max(1, Math.min(5999, Number(e.target.value) || 1));
                setDurationSeconds(next);
              }}
              className="h-8 w-full min-w-0 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 font-mono text-xs tabular-nums text-[var(--ink)] outline-none transition-colors focus:border-[var(--ink)] focus:ring-2 focus:ring-[var(--ink)]/15"
            />
          </label>

          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="text-xs font-medium text-[var(--ink-muted)]">
              Header label
            </span>
            <input
              type="text"
              maxLength={16}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="h-8 w-full min-w-0 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 font-mono text-xs uppercase text-[var(--ink)] outline-none transition-colors focus:border-[var(--ink)] focus:ring-2 focus:ring-[var(--ink)]/15"
            />
          </label>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="dt-pixels"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Dither grid columns</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {pixelColumns}px
              </span>
            </label>
            <input
              id="dt-pixels"
              type="range"
              min={48}
              max={120}
              step={4}
              value={pixelColumns}
              onChange={(e) => setPixelColumns(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <ColorField label="Cream display" value={creamColor} onChange={setCreamColor} />
          <ColorField label="Orange sun" value={orangeColor} onChange={setOrangeColor} />
          <ColorField label="Vermilion band" value={vermilionColor} onChange={setVermilionColor} />
          <ColorField label="Cobalt dusk" value={cobaltColor} onChange={setCobaltColor} />
          <ColorField label="Ink ground" value={inkColor} onChange={setInkColor} />
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Square dark print countdown timer pairing large tabular cream digits with an ordered-dither Bayer pixel sunset that visibly drains to deadline without interval drift.',
  dependencies: [],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'durationSeconds',
      type: 'number',
      default: '1500',
      description: 'Countdown length in seconds (defaults to 25:00).',
    },
    {
      name: 'label',
      type: 'string',
      default: "'FOCUS'",
      description: 'Small uppercase caption in the top-left corner.',
    },
    {
      name: 'autoStart',
      type: 'boolean',
      default: 'false',
      description: 'Begin counting down immediately when mounted.',
    },
    {
      name: 'onComplete',
      type: '() => void',
      description: 'Fired exactly once each time the timer reaches 00:00.',
    },
    {
      name: 'onRunningChange',
      type: '(running: boolean) => void',
      description: 'Fired when the timer starts, pauses, resets, or finishes.',
    },
    {
      name: 'onReset',
      type: '() => void',
      description: 'Fired when the reset control restores the full duration.',
    },
    {
      name: 'pixelColumns',
      type: 'number',
      default: '84',
      description: 'Horizontal pixel resolution of the ordered-dither sunset canvas (44–128).',
    },
    {
      name: 'inkColor',
      type: 'string',
      default: "'#090910'",
      description: 'Dark print surface and darkest dither stop.',
    },
    {
      name: 'cobaltColor',
      type: 'string',
      default: "'#214AFF'",
      description: 'Cobalt sky/reflection dither stop.',
    },
    {
      name: 'creamColor',
      type: 'string',
      default: "'#FFF0DC'",
      description: 'Cream highlight stop and countdown numeral color.',
    },
    {
      name: 'orangeColor',
      type: 'string',
      default: "'#FF8F2B'",
      description: 'Warm orange sun midtone dither stop.',
    },
    {
      name: 'vermilionColor',
      type: 'string',
      default: "'#EB382C'",
      description: 'Vermilion sunset dither stop.',
    },
    {
      name: 'compact',
      type: 'boolean',
      default: 'false',
      description: 'Compact square proportions suited to gallery cards.',
    },
  ],
};
