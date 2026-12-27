'use client';

import React, { useMemo, useState } from 'react';
import {
  ContributionMap,
  type ContributionDay,
  type ContributionEntry,
} from '@/components/kleos/contribution-map';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
import { usePlaygroundCode } from '@/lib/playground';

const DEMO_END_DATE = '2026-12-27';
const DEMO_TOTAL_DAYS = 371;

function createSampleActivity(
  endIso: string,
  days: number,
): readonly ContributionEntry[] {
  const [y, m, d] = endIso.split('-').map(Number);
  const endUtc = Date.UTC(y, m - 1, d);
  const hash = (seed: number) => {
    let x = (seed * 1664525 + 1013904223) | 0;
    x = Math.imul(x ^ (x >>> 15), 2246822519);
    x = Math.imul(x ^ (x >>> 13), 3266489917);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  };

  return Array.from({ length: days }, (_, index) => {
    const dateObj = new Date(endUtc - (days - 1 - index) * 86_400_000);
    const weekend = dateObj.getUTCDay() === 0 || dateObj.getUTCDay() === 6;
    const wave = 0.5 + 0.5 * Math.sin((index + 1) / 16.5 + 0.6);
    const r1 = hash((index + 1) * 17 + 3);
    const r2 = hash((index + 1) * 31 + 11);
    const chance = weekend ? 0.24 + wave * 0.22 : 0.62 + wave * 0.28;
    const base = weekend ? 1 + r2 * 4 : 1 + r2 * 9 * (0.45 + wave * 0.8);
    const spike = !weekend && r2 > 0.91 ? 4 + Math.floor(r1 * 5) : 0;
    const count = r1 < chance ? Math.max(1, Math.round(base + spike)) : 0;
    return { date: dateObj.toISOString().slice(0, 10), count };
  });
}

const DEMO_CONTRIBUTIONS: readonly ContributionEntry[] = createSampleActivity(
  DEMO_END_DATE,
  DEMO_TOTAL_DAYS,
);

const WEEK_OPTIONS = [26, 39, 52] as const;

interface DemoConfig {
  weeks: number;
  cellRadius: number;
  cellGap: number;
  showHeader: boolean;
  showMonthLabels: boolean;
  showWeekdayLabels: boolean;
  showLegend: boolean;
  accentColor: string | null;
  emptyColor: string | null;
}

const DEFAULTS: DemoConfig = {
  weeks: 52,
  cellRadius: 2.5,
  cellGap: 3,
  showHeader: true,
  showMonthLabels: true,
  showWeekdayLabels: true,
  showLegend: true,
  accentColor: null,
  emptyColor: null,
};

function buildUsageCode(config: DemoConfig): string {
  const props: string[] = [
    '        data={ACTIVITY}',
    `        weeks={${config.weeks}}`,
    `        endDate={${JSON.stringify(DEMO_END_DATE)}}`,
  ];

  if (config.weeks !== DEFAULTS.weeks) {
    props.push(
      `        periodLabel={${JSON.stringify(`in the last ${config.weeks} weeks`)}}`,
    );
  }
  if (config.accentColor !== null) {
    props.push(`        accentColor={${JSON.stringify(config.accentColor)}}`);
  }
  if (config.emptyColor !== null) {
    props.push(`        emptyColor={${JSON.stringify(config.emptyColor)}}`);
  }
  if (config.cellRadius !== DEFAULTS.cellRadius) {
    props.push(`        cellRadius={${Number(config.cellRadius.toFixed(1))}}`);
  }
  if (config.cellGap !== DEFAULTS.cellGap) {
    props.push(`        cellGap={${config.cellGap}}`);
  }
  if (!config.showHeader) {
    props.push('        showHeader={false}');
  }
  if (!config.showMonthLabels) {
    props.push('        showMonthLabels={false}');
  }
  if (!config.showWeekdayLabels) {
    props.push('        showWeekdayLabels={false}');
  }
  if (!config.showLegend) {
    props.push('        showLegend={false}');
  }

  return `'use client';

import {
  ContributionMap,
  type ContributionEntry,
} from '@/components/kleos/contribution-map';

const END_DATE = ${JSON.stringify(DEMO_END_DATE)};

function createSampleActivity(
  endIso: string,
  days: number,
): readonly ContributionEntry[] {
  const [y, m, d] = endIso.split('-').map(Number);
  const endUtc = Date.UTC(y, m - 1, d);
  const hash = (seed: number) => {
    let x = (seed * 1664525 + 1013904223) | 0;
    x = Math.imul(x ^ (x >>> 15), 2246822519);
    x = Math.imul(x ^ (x >>> 13), 3266489917);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  };

  return Array.from({ length: days }, (_, index) => {
    const dateObj = new Date(endUtc - (days - 1 - index) * 86_400_000);
    const weekend = dateObj.getUTCDay() === 0 || dateObj.getUTCDay() === 6;
    const wave = 0.5 + 0.5 * Math.sin((index + 1) / 16.5 + 0.6);
    const r1 = hash((index + 1) * 17 + 3);
    const r2 = hash((index + 1) * 31 + 11);
    const chance = weekend ? 0.24 + wave * 0.22 : 0.62 + wave * 0.28;
    const base = weekend ? 1 + r2 * 4 : 1 + r2 * 9 * (0.45 + wave * 0.8);
    const spike = !weekend && r2 > 0.91 ? 4 + Math.floor(r1 * 5) : 0;
    const count = r1 < chance ? Math.max(1, Math.round(base + spike)) : 0;
    return { date: dateObj.toISOString().slice(0, 10), count };
  });
}

const ACTIVITY = createSampleActivity(END_DATE, ${DEMO_TOTAL_DAYS});

export function ActivityHeatmap() {
  return (
    <div className="w-full max-w-3xl">
      <ContributionMap
${props.join('\n')}
      />
    </div>
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const { theme, mounted } = useTheme();
  const [weeks, setWeeks] = useState<number>(DEFAULTS.weeks);
  const [cellRadius, setCellRadius] = useState<number>(DEFAULTS.cellRadius);
  const [cellGap, setCellGap] = useState<number>(DEFAULTS.cellGap);
  const [showHeader, setShowHeader] = useState<boolean>(DEFAULTS.showHeader);
  const [showMonthLabels, setShowMonthLabels] = useState<boolean>(
    DEFAULTS.showMonthLabels,
  );
  const [showWeekdayLabels, setShowWeekdayLabels] = useState<boolean>(
    DEFAULTS.showWeekdayLabels,
  );
  const [showLegend, setShowLegend] = useState<boolean>(DEFAULTS.showLegend);
  const [accentColor, setAccentColor] = useState<string | null>(
    DEFAULTS.accentColor,
  );
  const [emptyColor, setEmptyColor] = useState<string | null>(
    DEFAULTS.emptyColor,
  );
  const [selectedDay, setSelectedDay] = useState<ContributionDay | null>(null);

  const code = useMemo(
    () =>
      buildUsageCode({
        weeks,
        cellRadius,
        cellGap,
        showHeader,
        showMonthLabels,
        showWeekdayLabels,
        showLegend,
        accentColor,
        emptyColor,
      }),
    [
      accentColor,
      cellGap,
      cellRadius,
      emptyColor,
      showHeader,
      showLegend,
      showMonthLabels,
      showWeekdayLabels,
      weeks,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    return (
      <div className="flex w-full max-w-[330px] items-center justify-center px-1">
        <ContributionMap
          data={DEMO_CONTRIBUTIONS}
          weeks={18}
          endDate={DEMO_END_DATE}
          cellGap={3}
          cellRadius={2.5}
          periodLabel="in the last 18 weeks"
        />
      </div>
    );
  }

  const defaultAccentHex = mounted && theme === 'dark' ? '#f2f2f2' : '#141414';
  const defaultEmptyHex = mounted && theme === 'dark' ? '#1d1d1d' : '#eaeaea';
  const periodLabel =
    weeks === 52 ? 'in the last year' : `in the last ${weeks} weeks`;

  return (
    <div className="mx-auto flex w-full max-w-[740px] min-w-0 flex-col gap-5">
      {/* Live heatmap card */}
      <div className="flex w-full min-w-0 flex-col gap-2.5">
        <div className="w-full rounded-2xl border border-black/[0.08] bg-white px-4 py-5 sm:px-6 sm:py-6 dark:border-white/[0.1] dark:bg-neutral-950">
          <ContributionMap
            data={DEMO_CONTRIBUTIONS}
            weeks={weeks}
            endDate={DEMO_END_DATE}
            accentColor={accentColor ?? undefined}
            emptyColor={emptyColor ?? undefined}
            cellRadius={cellRadius}
            cellGap={cellGap}
            showHeader={showHeader}
            showMonthLabels={showMonthLabels}
            showWeekdayLabels={showWeekdayLabels}
            showLegend={showLegend}
            periodLabel={periodLabel}
            caption={
              selectedDay ? selectedDay.formattedDate : 'Sample activity'
            }
            onDaySelect={setSelectedDay}
          />
        </div>

        <span className="text-center font-mono text-[10.5px] tracking-[0.02em] text-neutral-600 dark:text-neutral-400">
          {selectedDay
            ? `Selected: ${selectedDay.tooltip}`
            : 'Hover, tap, or use arrow keys to inspect daily activity · Hover legend swatches to isolate levels'}
        </span>
      </div>

      {/* Live configuration controls */}
      <div className="rounded-xl border border-black/[0.08] bg-white p-4 dark:border-white/[0.1] dark:bg-neutral-950">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[11px] font-medium tracking-[0.08em] text-neutral-600 uppercase dark:text-neutral-400">
            Parameters
          </span>
          <span className="font-mono text-[10.5px] text-neutral-600 dark:text-neutral-400">
            Live code synced
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
          <ColorField
            label="Activity fill"
            value={accentColor ?? defaultAccentHex}
            onChange={setAccentColor}
          />

          <ColorField
            label="Empty cell"
            value={emptyColor ?? defaultEmptyHex}
            onChange={setEmptyColor}
          />

          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-xs text-neutral-600 dark:text-neutral-400">
              Time window
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {WEEK_OPTIONS.map((option) => {
                const active = weeks === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setWeeks(option)}
                    className={`cursor-pointer rounded-full border px-3 py-1 font-mono text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 dark:focus-visible:ring-white ${
                      active
                        ? 'border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-black'
                        : 'border-black/[0.1] bg-white text-neutral-700 hover:bg-neutral-100 dark:border-white/[0.12] dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800'
                    }`}
                  >
                    {option === 52 ? '52 weeks (1y)' : `${option} weeks`}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="cm-radius"
              className="flex justify-between text-xs text-neutral-600 dark:text-neutral-300"
            >
              <span>Cell radius</span>
              <span className="font-mono text-[11px] text-neutral-950 tabular-nums dark:text-neutral-100">
                {cellRadius.toFixed(1)}px
              </span>
            </label>
            <input
              id="cm-radius"
              type="range"
              min={0}
              max={5}
              step={0.5}
              value={cellRadius}
              onChange={(e) => setCellRadius(Number(e.target.value))}
              className="accent-neutral-950 dark:accent-white"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="cm-gap"
              className="flex justify-between text-xs text-neutral-600 dark:text-neutral-300"
            >
              <span>Cell gap</span>
              <span className="font-mono text-[11px] text-neutral-950 tabular-nums dark:text-neutral-100">
                {cellGap}px
              </span>
            </label>
            <input
              id="cm-gap"
              type="range"
              min={2}
              max={5}
              step={1}
              value={cellGap}
              onChange={(e) => setCellGap(Number(e.target.value))}
              className="accent-neutral-950 dark:accent-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-0.5 sm:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300">
              <input
                type="checkbox"
                checked={showHeader}
                onChange={(e) => setShowHeader(e.target.checked)}
                className="accent-neutral-950 dark:accent-white"
              />
              Header total
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300">
              <input
                type="checkbox"
                checked={showMonthLabels}
                onChange={(e) => setShowMonthLabels(e.target.checked)}
                className="accent-neutral-950 dark:accent-white"
              />
              Month labels
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300">
              <input
                type="checkbox"
                checked={showWeekdayLabels}
                onChange={(e) => setShowWeekdayLabels(e.target.checked)}
                className="accent-neutral-950 dark:accent-white"
              />
              Weekday labels
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300">
              <input
                type="checkbox"
                checked={showLegend}
                onChange={(e) => setShowLegend(e.target.checked)}
                className="accent-neutral-950 dark:accent-white"
              />
              Intensity legend
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Date-aligned 7-row contribution calendar heatmap with spring-gliding day tooltips for mouse, focus, and touch, roving arrow-key navigation, interactive intensity legend, and theme-aware neutral grayscale defaults.',
  dependencies: ['motion'],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'data',
      type: 'readonly ContributionEntry[]',
      description:
        'Array of { date: "YYYY-MM-DD", count: number, level?: 0 | 1 | 2 | 3 | 4 } daily activity records.',
    },
    {
      name: 'weeks',
      type: 'number',
      default: '52',
      description:
        'Number of week columns rendered in the calendar window (clamped between 8 and 53).',
    },
    {
      name: 'endDate',
      type: 'string',
      default: 'latest date in data',
      description:
        'ISO YYYY-MM-DD date ending the calendar range (defaults to the most recent valid entry in data).',
    },
    {
      name: 'accentColor',
      type: 'string',
      default: 'adaptive monochrome',
      description:
        'Custom peak activity color used to derive levels 1–4. Defaults to readable light/dark neutral grayscale.',
    },
    {
      name: 'emptyColor',
      type: 'string',
      default: 'adaptive neutral surface',
      description:
        'Custom fill color for level-0 zero-activity cells in both themes.',
    },
    {
      name: 'colors',
      type: 'readonly [string, string, string, string, string]',
      description:
        'Optional explicit 5-stop color ramp [level0, level1, level2, level3, level4] overriding accentColor and emptyColor.',
    },
    {
      name: 'cellRadius',
      type: 'number',
      default: '2.5',
      description:
        'Border radius applied to each day cell and legend swatch in pixels (clamped 0–6).',
    },
    {
      name: 'cellGap',
      type: 'number',
      default: '3',
      description: 'Spacing between day cells in pixels (clamped 1–6).',
    },
    {
      name: 'showHeader',
      type: 'boolean',
      default: 'true',
      description: 'Displays the summary bar with total count and period label.',
    },
    {
      name: 'showMonthLabels',
      type: 'boolean',
      default: 'true',
      description: 'Displays abbreviated month markers above week columns.',
    },
    {
      name: 'showWeekdayLabels',
      type: 'boolean',
      default: 'true',
      description: 'Displays Mon, Wed, and Fri labels along the left axis.',
    },
    {
      name: 'showLegend',
      type: 'boolean',
      default: 'true',
      description:
        'Displays the interactive Less / More intensity legend below the grid.',
    },
    {
      name: 'unit',
      type: 'string',
      default: "'contribution'",
      description: 'Singular activity unit label used in summaries and tooltips.',
    },
    {
      name: 'unitPlural',
      type: 'string',
      default: "'contributions'",
      description: 'Plural activity unit override (defaults to `${unit}s`).',
    },
    {
      name: 'periodLabel',
      type: 'string',
      default: "'in the last year'",
      description: 'Trailing timeframe phrase shown after the total count.',
    },
    {
      name: 'caption',
      type: 'React.ReactNode',
      description:
        'Optional secondary text or metadata aligned on the right side of the header.',
    },
    {
      name: 'onDayFocus',
      type: '(day: ContributionDay | null) => void',
      description:
        'Callback invoked when a day cell is hovered, focused, tapped, or cleared.',
    },
    {
      name: 'onDaySelect',
      type: '(day: ContributionDay) => void',
      description:
        'Callback invoked when a day cell is clicked or activated with Enter/Space.',
    },
    {
      name: 'ariaLabel',
      type: 'string',
      default: "'Contribution activity heatmap'",
      description: 'Accessible label announced for the heatmap grid.',
    },
  ],
};
