'use client';

import React, { useMemo, useState } from 'react';
import {
  ContributionMap,
  type ContributionCalendar,
  type ContributionDay,
} from '@/components/kleos/contribution-map';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
import { usePlaygroundCode } from '@/lib/playground';
import portfolioCalendarJson from './portfolio-calendar.json';

const PORTFOLIO_CALENDAR = portfolioCalendarJson as ContributionCalendar;
const DEFAULT_USERNAME = '7Eshaan';
const DEFAULT_SECTION_LABEL = 'CONTRIBUTIONS';

interface DemoConfig {
  username: string;
  showSectionLabel: boolean;
  showHeader: boolean;
  showMonthLabels: boolean;
  showWeekdayLabels: boolean;
  cellRadius: number;
  cellGap: number;
  accentColor: string | null;
  emptyColor: string | null;
}

const DEFAULTS: DemoConfig = {
  username: DEFAULT_USERNAME,
  showSectionLabel: true,
  showHeader: true,
  showMonthLabels: true,
  showWeekdayLabels: true,
  cellRadius: 2,
  cellGap: 2.5,
  accentColor: null,
  emptyColor: null,
};

function serializePortfolioCalendarSnippet(
  calendar: ContributionCalendar,
): string {
  let firstSlot = -1;
  let lastSlot = -1;
  let startDate = '2025-12-28';
  const activeTuples: Array<[number, number, number]> = [];

  for (let w = 0; w < calendar.weeks.length; w++) {
    const week = calendar.weeks[w];
    for (let d = 0; d < week.length; d++) {
      const day = week[d];
      const slot = w * 7 + d;
      if (!day) continue;
      if (firstSlot === -1) {
        firstSlot = slot;
        startDate = day.date;
      }
      lastSlot = slot;
      if (day.count > 0 || day.level > 0) {
        activeTuples.push([slot - firstSlot, day.count, day.level]);
      }
    }
  }

  const [year, month, dayNum] = startDate.split('-').map(Number);
  const resolvedFirstSlot = firstSlot === -1 ? 0 : firstSlot;
  const resolvedLastSlot = lastSlot === -1 ? 0 : lastSlot;

  const tupleLines: string[] = [];
  for (let i = 0; i < activeTuples.length; i += 8) {
    const chunk = activeTuples
      .slice(i, i + 8)
      .map(([offset, count, level]) => `[${offset}, ${count}, ${level}]`)
      .join(', ');
    tupleLines.push(`  ${chunk},`);
  }

  const monthLines: string[] = [];
  const months = calendar.months ?? [];
  for (let i = 0; i < months.length; i += 4) {
    const chunk = months
      .slice(i, i + 4)
      .map(
        (m) =>
          `{ label: ${JSON.stringify(m.label)}, weekIndex: ${m.weekIndex} }`,
      )
      .join(', ');
    monthLines.push(`      ${chunk},`);
  }

  const boundsCheck =
    resolvedFirstSlot > 0
      ? `slot < ${resolvedFirstSlot} || slot > ${resolvedLastSlot}`
      : `slot > ${resolvedLastSlot}`;
  const offsetExpr =
    resolvedFirstSlot > 0 ? `slot - ${resolvedFirstSlot}` : 'slot';

  const monthsBlock =
    monthLines.length > 0
      ? `,\n    months: [\n${monthLines.join('\n')}\n    ]`
      : '';

  return `// Snapshot of the preview calendar ([dayOffset, count, level] for active days).
// Replace CALENDAR with your own { total, weeks, months? } payload from GitHub.
const ACTIVE_DAYS: ReadonlyArray<readonly [number, number, ContributionLevel]> = [
${tupleLines.join('\n')}
];

const CALENDAR: ContributionCalendar = (() => {
  const startUtc = Date.UTC(${year}, ${month - 1}, ${dayNum});
  const active = new Map(
    ACTIVE_DAYS.map(([offset, count, level]) => [offset, { count, level }]),
  );

  const weeks = Array.from({ length: ${calendar.weeks.length} }, (_, weekIndex) =>
    Array.from({ length: 7 }, (_, dayIndex) => {
      const slot = weekIndex * 7 + dayIndex;
      if (${boundsCheck}) return null;
      const offset = ${offsetExpr};
      const date = new Date(startUtc + offset * 86_400_000)
        .toISOString()
        .slice(0, 10);
      const entry = active.get(offset);
      const level: ContributionLevel = entry ? entry.level : 0;
      return { date, count: entry?.count ?? 0, level };
    }),
  );

  return {
    total: ${calendar.total},
    weeks${monthsBlock},
  };
})();`;
}

const SERIALIZED_CALENDAR_SNIPPET =
  serializePortfolioCalendarSnippet(PORTFOLIO_CALENDAR);

function buildUsageCode(config: DemoConfig): string {
  const safeUsername = config.username.trim() || DEFAULT_USERNAME;
  const props: string[] = [
    '        calendar={CALENDAR}',
    `        username={${JSON.stringify(safeUsername)}}`,
  ];

  if (config.showSectionLabel) {
    props.push(`        sectionLabel={${JSON.stringify(DEFAULT_SECTION_LABEL)}}`);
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
  if (Number(config.cellRadius.toFixed(1)) !== DEFAULTS.cellRadius) {
    props.push(`        cellRadius={${Number(config.cellRadius.toFixed(1))}}`);
  }
  if (Number(config.cellGap.toFixed(1)) !== DEFAULTS.cellGap) {
    props.push(`        cellGap={${Number(config.cellGap.toFixed(1))}}`);
  }
  if (config.accentColor !== null) {
    props.push(`        accentColor={${JSON.stringify(config.accentColor)}}`);
  }
  if (config.emptyColor !== null) {
    props.push(`        emptyColor={${JSON.stringify(config.emptyColor)}}`);
  }

  return `'use client';

import {
  ContributionMap,
  type ContributionCalendar,
  type ContributionLevel,
} from '@/components/kleos/contribution-map';

${SERIALIZED_CALENDAR_SNIPPET}

export function ContributionsCard() {
  return (
    <div className="w-full max-w-[570px]">
      <ContributionMap
${props.join('\n')}
      />
    </div>
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const { theme, mounted } = useTheme();
  const [username, setUsername] = useState<string>(DEFAULTS.username);
  const [showSectionLabel, setShowSectionLabel] = useState<boolean>(
    DEFAULTS.showSectionLabel,
  );
  const [showHeader, setShowHeader] = useState<boolean>(DEFAULTS.showHeader);
  const [showMonthLabels, setShowMonthLabels] = useState<boolean>(
    DEFAULTS.showMonthLabels,
  );
  const [showWeekdayLabels, setShowWeekdayLabels] = useState<boolean>(
    DEFAULTS.showWeekdayLabels,
  );
  const [cellRadius, setCellRadius] = useState<number>(DEFAULTS.cellRadius);
  const [cellGap, setCellGap] = useState<number>(DEFAULTS.cellGap);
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
        username,
        showSectionLabel,
        showHeader,
        showMonthLabels,
        showWeekdayLabels,
        cellRadius,
        cellGap,
        accentColor,
        emptyColor,
      }),
    [
      accentColor,
      cellGap,
      cellRadius,
      emptyColor,
      showHeader,
      showMonthLabels,
      showSectionLabel,
      showWeekdayLabels,
      username,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    return (
      <div className="flex w-full min-w-0 items-center justify-center rounded-xl border border-black/[0.08] bg-white px-3.5 py-3.5 dark:border-white/[0.1] dark:bg-black">
        <ContributionMap
          calendar={PORTFOLIO_CALENDAR}
          username={DEFAULT_USERNAME}
          sectionLabel={DEFAULT_SECTION_LABEL}
        />
      </div>
    );
  }

  const isDark = mounted && theme === 'dark';
  const defaultAccentHex = isDark ? '#39d353' : '#216e39';
  const defaultEmptyHex = isDark ? '#161616' : '#ebedf0';

  return (
    <div className="mx-auto flex w-full max-w-[660px] min-w-0 flex-col gap-5">
      {/* Live GitHub contributions stage */}
      <div className="flex w-full min-w-0 flex-col gap-2.5">
        <div className="flex w-full justify-center rounded-2xl border border-black/[0.08] bg-white px-4 py-6 sm:px-7 sm:py-7 dark:border-white/[0.1] dark:bg-black">
          <div className="w-full max-w-[570px] min-w-0">
            <ContributionMap
              calendar={PORTFOLIO_CALENDAR}
              username={username.trim() || DEFAULT_USERNAME}
              sectionLabel={
                showSectionLabel ? DEFAULT_SECTION_LABEL : undefined
              }
              showHeader={showHeader}
              showMonthLabels={showMonthLabels}
              showWeekdayLabels={showWeekdayLabels}
              cellRadius={cellRadius}
              cellGap={cellGap}
              accentColor={accentColor ?? undefined}
              emptyColor={emptyColor ?? undefined}
              onDaySelect={setSelectedDay}
            />
          </div>
        </div>

        <span className="text-center font-mono text-[10.5px] tracking-[0.02em] text-neutral-600 dark:text-neutral-400">
          {selectedDay
            ? `Selected: ${selectedDay.tooltip ?? selectedDay.date}`
            : 'Hover, tap, or use arrow keys to inspect daily contributions · Scrolls to latest week on narrow viewports'}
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
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label
              htmlFor="cm-username"
              className="text-xs font-medium text-neutral-600 dark:text-neutral-400"
            >
              GitHub handle
            </label>
            <input
              id="cm-username"
              type="text"
              maxLength={39}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={DEFAULT_USERNAME}
              className="h-8 w-full rounded-lg border border-black/[0.12] bg-white px-2.5 font-mono text-xs text-neutral-950 transition-colors outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/15 dark:border-white/[0.12] dark:bg-neutral-950/80 dark:text-neutral-100 dark:focus:border-neutral-200 dark:focus:ring-white/15"
            />
          </div>

          <ColorField
            label="Peak activity color"
            value={accentColor ?? defaultAccentHex}
            onChange={setAccentColor}
          />

          <ColorField
            label="Empty cell"
            value={emptyColor ?? defaultEmptyHex}
            onChange={setEmptyColor}
          />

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
                {cellGap.toFixed(1)}px
              </span>
            </label>
            <input
              id="cm-gap"
              type="range"
              min={1}
              max={5}
              step={0.5}
              value={cellGap}
              onChange={(e) => setCellGap(Number(e.target.value))}
              className="accent-neutral-950 dark:accent-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-0.5 sm:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300">
              <input
                type="checkbox"
                checked={showSectionLabel}
                onChange={(e) => setShowSectionLabel(e.target.checked)}
                className="accent-neutral-950 dark:accent-white"
              />
              Section label
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300">
              <input
                type="checkbox"
                checked={showHeader}
                onChange={(e) => setShowHeader(e.target.checked)}
                className="accent-neutral-950 dark:accent-white"
              />
              Header summary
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
          </div>
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'GitHub-style 53-week contribution calendar heatmap with light and dark GitHub color scales, left-edge fade mask, Mon/Wed/Fri axis labels, month markers, hover/focus/touch day tooltips, @handle link, and auto-scroll to the most recent week.',
  dependencies: [],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'calendar',
      type: 'ContributionCalendar | null',
      description:
        'Calendar object shaped { total: number, weeks: (ContributionDay | null)[][], months?: ContributionMonthLabel[] }. Pass null to show the fallback notice.',
    },
    {
      name: 'username',
      type: 'string',
      description:
        'GitHub username rendered as @handle in the header and linked to https://github.com/{username}.',
    },
    {
      name: 'profileUrl',
      type: 'string',
      default: 'https://github.com/{username}',
      description: 'Optional custom URL override for the @handle link.',
    },
    {
      name: 'sectionLabel',
      type: 'string',
      description:
        'Optional uppercase monospace heading rendered above the board (e.g. "CONTRIBUTIONS").',
    },
    {
      name: 'periodLabel',
      type: 'string',
      default: "'in the last year'",
      description: 'Trailing phrase shown after the formatted total count.',
    },
    {
      name: 'showHeader',
      type: 'boolean',
      default: 'true',
      description: 'Shows the summary total and @handle link row.',
    },
    {
      name: 'showMonthLabels',
      type: 'boolean',
      default: 'true',
      description: 'Shows abbreviated month markers above week columns.',
    },
    {
      name: 'showWeekdayLabels',
      type: 'boolean',
      default: 'true',
      description: 'Shows Mon, Wed, and Fri labels along the left axis.',
    },
    {
      name: 'cellRadius',
      type: 'number',
      default: '2',
      description: 'Corner radius of each day cell in pixels (clamped 0–6).',
    },
    {
      name: 'cellGap',
      type: 'number',
      default: '2.5',
      description: 'Gap between day cells in pixels (clamped 1–6).',
    },
    {
      name: 'accentColor',
      type: 'string',
      default: 'GitHub green ramp',
      description:
        'Optional peak level-4 color used to derive levels 1–4 while adapting to light and dark themes.',
    },
    {
      name: 'emptyColor',
      type: 'string',
      default: '#ebedf0 / #161616',
      description: 'Optional custom fill color for level-0 zero-activity cells.',
    },
    {
      name: 'colors',
      type: 'readonly [string, string, string, string, string]',
      description:
        'Optional explicit 5-stop color ramp [level0, level1, level2, level3, level4].',
    },
    {
      name: 'onDayHover',
      type: '(day: ContributionDay | null) => void',
      description:
        'Callback fired when a day cell becomes active via hover, focus, or touch, or is cleared.',
    },
    {
      name: 'onDaySelect',
      type: '(day: ContributionDay) => void',
      description:
        'Callback fired when a day cell is clicked or activated via keyboard.',
    },
    {
      name: 'ariaLabel',
      type: 'string',
      default: "'GitHub contribution graph'",
      description: 'Accessible label for the contribution calendar grid.',
    },
  ],
};
