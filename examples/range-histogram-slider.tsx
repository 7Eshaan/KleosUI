'use client';

import React, { useId, useMemo, useState } from 'react';
import { RangeHistogramSlider } from '@/components/kleos/range-histogram-slider';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
import { usePlaygroundCode } from '@/lib/playground';

/**
 * Deterministic dataset of 160 boutique nightly stay rates (USD) spanning $65–$540.
 * Multi-modal architectural skyline: strong core cluster around $145–$235,
 * secondary boutique tier around $305–$375, and a realistic luxury tail up to $540.
 */
const NIGHTLY_RATES: readonly number[] = [
  65, 72, 78, 84, 88, 92, 95, 98, 102, 105,
  108, 112, 115, 118, 120, 122, 125, 126, 128, 130,
  132, 134, 135, 138, 140, 142, 144, 145, 146, 148,
  150, 150, 152, 154, 155, 156, 158, 160, 160, 162,
  164, 165, 166, 168, 170, 170, 172, 174, 175, 176,
  178, 180, 180, 182, 184, 185, 185, 186, 188, 190,
  190, 192, 194, 195, 196, 198, 200, 202, 205, 208,
  210, 210, 212, 215, 216, 218, 220, 222, 225, 226,
  228, 230, 232, 235, 238, 240, 244, 248, 252, 255,
  260, 265, 268, 272, 276, 280, 284, 288, 292, 296,
  300, 304, 308, 310, 312, 315, 318, 320, 322, 325,
  326, 328, 330, 332, 335, 338, 340, 342, 345, 348,
  350, 352, 355, 358, 360, 364, 368, 372, 376, 380,
  385, 390, 395, 400, 408, 415, 420, 428, 435, 442,
  450, 458, 465, 472, 480, 488, 495, 502, 510, 518,
  524, 530, 535, 540, 168, 176, 184, 192, 316, 334,
];

const DEFAULTS = {
  range: [140, 340] as [number, number],
  bins: 24,
  step: 5,
  minStepsBetweenThumbs: 1,
  snapToBins: false,
  showLabels: true,
  accentColor: null as string | null,
  disabled: false,
};

function formatCurrency(v: number): string {
  return `$${Math.round(v)}`;
}

function buildPlaygroundCode(cfg: {
  range: [number, number];
  bins: number;
  step: number;
  minStepsBetweenThumbs: number;
  snapToBins: boolean;
  showLabels: boolean;
  accentColor: string | null;
  disabled: boolean;
}): string {
  const propsLines: string[] = [
    '        data={NIGHTLY_RATES}',
    '        value={range}',
    '        onValueChange={setRange}',
    `        bins={${cfg.bins}}`,
    `        step={${cfg.step}}`,
    `        minStepsBetweenThumbs={${cfg.minStepsBetweenThumbs}}`,
  ];

  if (cfg.accentColor !== null) {
    propsLines.push(`        accentColor={${JSON.stringify(cfg.accentColor)}}`);
  }
  if (cfg.snapToBins) {
    propsLines.push('        snapToBins');
  }
  if (!cfg.showLabels) {
    propsLines.push('        showLabels={false}');
  }
  if (cfg.disabled) {
    propsLines.push('        disabled');
  }

  propsLines.push('        formatValue={(v) => `$${Math.round(v)}`}');
  propsLines.push(
    "        thumbLabels={['Minimum nightly rate', 'Maximum nightly rate']}",
  );
  propsLines.push('        ariaLabel="Nightly rate"');
  propsLines.push("        name={['minRate', 'maxRate']}");

  return `'use client';

import { useMemo, useState } from 'react';
import { RangeHistogramSlider } from '@/components/kleos/range-histogram-slider';

const NIGHTLY_RATES = [
  65, 78, 92, 105, 118, 125, 132, 140, 148, 155, 160, 165, 170, 176, 182,
  188, 192, 198, 205, 212, 220, 228, 236, 248, 260, 276, 292, 308, 318,
  326, 334, 342, 355, 368, 385, 405, 428, 455, 488, 518, 540,
] as const;

export function NightlyRateFilter() {
  const [range, setRange] = useState<[number, number]>([${cfg.range[0]}, ${cfg.range[1]}]);

  const matchingCount = useMemo(
    () => NIGHTLY_RATES.filter((rate) => rate >= range[0] && rate <= range[1]).length,
    [range],
  );

  return (
    <div className="w-full max-w-md space-y-3">
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-medium">Nightly rate</span>
        <span className="font-mono text-xs tabular-nums opacity-70">
          {matchingCount} stays · \${Math.round(range[0])}–\${Math.round(range[1])}
        </span>
      </div>
      <RangeHistogramSlider
${propsLines.join('\n')}
      />
    </div>
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const { theme, mounted } = useTheme();
  const compactHeadingId = useId();
  const fullHeadingId = useId();
  const [compactRange, setCompactRange] = useState<[number, number]>([140, 340]);
  const [range, setRange] = useState<[number, number]>(DEFAULTS.range);
  const [committedRange, setCommittedRange] = useState<[number, number]>(
    DEFAULTS.range,
  );
  const [bins, setBins] = useState(DEFAULTS.bins);
  const [step, setStep] = useState(DEFAULTS.step);
  const [minStepsBetweenThumbs, setMinStepsBetweenThumbs] = useState(
    DEFAULTS.minStepsBetweenThumbs,
  );
  const [snapToBins, setSnapToBins] = useState(DEFAULTS.snapToBins);
  const [showLabels, setShowLabels] = useState(DEFAULTS.showLabels);
  const [customAccentColor, setCustomAccentColor] = useState<string | null>(
    DEFAULTS.accentColor,
  );
  const [disabled, setDisabled] = useState(DEFAULTS.disabled);

  const code = useMemo(
    () =>
      buildPlaygroundCode({
        range,
        bins,
        step,
        minStepsBetweenThumbs,
        snapToBins,
        showLabels,
        accentColor: customAccentColor,
        disabled,
      }),
    [
      bins,
      customAccentColor,
      disabled,
      minStepsBetweenThumbs,
      range,
      showLabels,
      snapToBins,
      step,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  const compactMatches = useMemo(
    () =>
      NIGHTLY_RATES.filter(
        (rate) => rate >= compactRange[0] && rate <= compactRange[1],
      ).length,
    [compactRange],
  );

  const stats = useMemo(() => {
    let count = 0;
    let sum = 0;
    for (let i = 0; i < NIGHTLY_RATES.length; i += 1) {
      const rate = NIGHTLY_RATES[i];
      if (rate >= range[0] && rate <= range[1]) {
        count += 1;
        sum += rate;
      }
    }
    return {
      count,
      total: NIGHTLY_RATES.length,
      average: count > 0 ? Math.round(sum / count) : null,
    };
  }, [range]);

  if (compact) {
    return (
      <div className="flex w-full max-w-[296px] flex-col justify-center px-2">
        <div className="mb-1 flex items-baseline justify-between gap-2 px-0.5">
          <span
            id={compactHeadingId}
            className="text-[11.5px] font-medium tracking-[-0.01em] text-[var(--ink)]"
          >
            Nightly rate
          </span>
          <span className="font-mono text-[10.5px] text-neutral-600 dark:text-neutral-400 tabular-nums">
            {compactMatches} stays
          </span>
        </div>
        <RangeHistogramSlider
          data={NIGHTLY_RATES}
          value={compactRange}
          onValueChange={setCompactRange}
          bins={20}
          step={5}
          height={64}
          formatValue={formatCurrency}
          thumbLabels={['Minimum nightly rate', 'Maximum nightly rate']}
          ariaLabelledBy={compactHeadingId}
        />
      </div>
    );
  }

  const resolvedDefaultAccent = mounted && theme === 'dark' ? '#ffffff' : '#0a0a0a';

  return (
    <div className="mx-auto flex w-full max-w-[540px] flex-col gap-5">
      {/* Live tactile histogram card */}
      <div className="flex w-full flex-col rounded-2xl border border-[var(--hairline)] bg-[var(--surface)] px-6 py-6 sm:px-7">
        <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <div
              id={fullHeadingId}
              className="text-[13.5px] font-medium tracking-[-0.015em] text-[var(--ink)]"
            >
              Nightly Rate
            </div>
            <div className="mt-0.5 font-mono text-[11px] text-neutral-600 dark:text-neutral-400 tabular-nums">
              {stats.average !== null
                ? `Avg $${stats.average} / night`
                : 'No stays in range'}{' '}
              · Committed {formatCurrency(committedRange[0])}–
              {formatCurrency(committedRange[1])}
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--panel)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--ink)] tabular-nums">
            <span>{stats.count}</span>
            <span className="text-neutral-600 dark:text-neutral-400">/ {stats.total} stays</span>
          </div>
        </div>

        <RangeHistogramSlider
          data={NIGHTLY_RATES}
          value={range}
          onValueChange={setRange}
          onValueCommit={setCommittedRange}
          bins={bins}
          step={step}
          minStepsBetweenThumbs={minStepsBetweenThumbs}
          snapToBins={snapToBins}
          accentColor={customAccentColor ?? undefined}
          height={96}
          showLabels={showLabels}
          disabled={disabled}
          formatValue={formatCurrency}
          thumbLabels={['Minimum nightly rate', 'Maximum nightly rate']}
          ariaLabelledBy={fullHeadingId}
          name={['minRate', 'maxRate']}
        />
      </div>

      {/* Live configuration controls */}
      <div className="rounded-2xl border border-[var(--hairline)] bg-[var(--panel)] p-4">
        <div className="mb-3.5 flex items-center justify-between">
          <span className="font-mono text-[10.5px] font-medium tracking-[0.08em] text-neutral-600 dark:text-neutral-400 uppercase">
            Controls
          </span>
          <span className="font-mono text-[10.5px] text-neutral-600 dark:text-neutral-400">
            Live code synced
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <ColorField
              label="Histogram fill"
              value={customAccentColor ?? resolvedDefaultAccent}
              onChange={setCustomAccentColor}
            />
          </div>

          <div className="flex flex-col gap-1 sm:col-span-2">
            <label
              htmlFor="rhs-bins"
              className="flex justify-between text-[12px] text-neutral-600 dark:text-neutral-400"
            >
              <span>Histogram bins</span>
              <span className="font-mono text-[11px] text-[var(--ink)] tabular-nums">
                {bins} columns
              </span>
            </label>
            <input
              id="rhs-bins"
              type="range"
              min={8}
              max={40}
              step={2}
              value={bins}
              onChange={(e) => setBins(Number(e.target.value))}
              className="accent-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-neutral-600 dark:text-neutral-400">
              Step size
            </span>
            <div className="inline-flex rounded-[9px] border border-[var(--hairline)] bg-[var(--surface)] p-0.5">
              {[5, 10, 25].map((opt) => {
                const active = step === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStep(opt)}
                    className={`flex-1 cursor-pointer rounded-[7px] px-2.5 py-1 font-mono text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
                      active
                        ? 'bg-[var(--ink)] text-[var(--paper)]'
                        : 'text-neutral-600 dark:text-neutral-400 hover:text-[var(--ink)]'
                    }`}
                  >
                    ${opt}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-neutral-600 dark:text-neutral-400">
              Min thumb gap (steps)
            </span>
            <div className="inline-flex rounded-[9px] border border-[var(--hairline)] bg-[var(--surface)] p-0.5">
              {[0, 1, 2, 4].map((opt) => {
                const active = minStepsBetweenThumbs === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setMinStepsBetweenThumbs(opt)}
                    className={`flex-1 cursor-pointer rounded-[7px] px-2 py-1 font-mono text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
                      active
                        ? 'bg-[var(--ink)] text-[var(--paper)]'
                        : 'text-neutral-600 dark:text-neutral-400 hover:text-[var(--ink)]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-0.5 sm:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] text-[var(--ink)]">
              <input
                type="checkbox"
                checked={snapToBins}
                onChange={(e) => setSnapToBins(e.target.checked)}
                className="accent-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
              />
              Snap to bin edges
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] text-[var(--ink)]">
              <input
                type="checkbox"
                checked={showLabels}
                onChange={(e) => setShowLabels(e.target.checked)}
                className="accent-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
              />
              Axis labels
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] text-[var(--ink)]">
              <input
                type="checkbox"
                checked={disabled}
                onChange={(e) => setDisabled(e.target.checked)}
                className="accent-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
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
    'Dual non-crossing range slider over a live histogram skyline with monochrome range clipping, vertical grab guides, and velocity-aware bin settling.',
  dependencies: ['motion'],
  usage: buildPlaygroundCode(DEFAULTS),
  props: [
    {
      name: 'data',
      type: 'readonly number[]',
      description:
        'Raw numeric distribution binned into the histogram skyline (filters invalid/non-finite entries and includes max in the final bin).',
    },
    {
      name: 'value',
      type: 'readonly [number, number]',
      description: 'Controlled [min, max] selected range tuple.',
    },
    {
      name: 'defaultValue',
      type: 'readonly [number, number]',
      default: '[min, max]',
      description: 'Initial [min, max] selected range when uncontrolled.',
    },
    {
      name: 'onValueChange',
      type: '(value: [number, number]) => void',
      description: 'Called live during drag, rail click, or keyboard navigation.',
    },
    {
      name: 'onValueCommit',
      type: '(value: [number, number]) => void',
      description:
        'Called once when a pointer drag finishes or a keyboard step commits.',
    },
    {
      name: 'min',
      type: 'number',
      default: 'inferred from data',
      description:
        'Optional lower bound override; defaults to the minimum finite value in data.',
    },
    {
      name: 'max',
      type: 'number',
      default: 'inferred from data',
      description:
        'Optional upper bound override; defaults to the maximum finite value in data.',
    },
    {
      name: 'bins',
      type: 'number',
      default: '24',
      description: 'Number of rounded histogram bars (clamped between 4 and 64).',
    },
    {
      name: 'step',
      type: 'number',
      default: '1',
      description:
        'Increment step for dragging and keyboard arrows (supports decimals).',
    },
    {
      name: 'minStepsBetweenThumbs',
      type: 'number',
      default: '1',
      description:
        'Minimum separation between lower and upper thumbs in multiples of step (0 allows overlap).',
    },
    {
      name: 'snapToBins',
      type: 'boolean',
      default: 'false',
      description:
        'Snaps thumbs and velocity-aware release settling to histogram bin edges.',
    },
    {
      name: 'formatValue',
      type: '(value: number) => string',
      default: 'String',
      description:
        'Formats values for dynamic grab guides, axis labels, and aria-valuetext.',
    },
    {
      name: 'thumbLabels',
      type: 'readonly [string, string]',
      default: "['Minimum value', 'Maximum value']",
      description:
        'Accessible aria-label names for the lower and upper slider thumbs.',
    },
    {
      name: 'ariaLabel',
      type: 'string',
      default: "'Range histogram slider'",
      description:
        'Accessible label for the outer slider group when ariaLabelledBy is not provided.',
    },
    {
      name: 'ariaLabelledBy',
      type: 'string',
      description:
        'References an external heading or label element for the slider group.',
    },
    {
      name: 'name',
      type: 'string | readonly [string, string]',
      description: 'Form field name(s) for synchronized hidden inputs.',
    },
    {
      name: 'height',
      type: 'number',
      default: '92',
      description: 'Height of the histogram skyline in pixels (48 to 200).',
    },
    {
      name: 'showLabels',
      type: 'boolean',
      default: 'true',
      description:
        'Displays finely spaced min, active range, and max axis labels beneath the rail.',
    },
    {
      name: 'accentColor',
      type: 'string',
      default: 'adaptive monochrome',
      description:
        'Custom fill and accent color for active histogram bars, range rail, and guide lines. Adapts to light/dark monochrome when omitted and automatically contrasts the thumbs.',
    },
    {
      name: 'disabled',
      type: 'boolean',
      default: 'false',
      description:
        'Disables pointer, keyboard, and hidden form input interaction.',
    },
  ],
};
