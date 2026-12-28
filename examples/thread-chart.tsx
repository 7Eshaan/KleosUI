'use client';

import React, { useMemo, useState } from 'react';
import {
  ThreadChart,
  type ThreadChartPoint,
} from '@/components/kleos/thread-chart';
import { ColorField } from '@/components/site/color-field';
import { usePlaygroundCode } from '@/lib/playground';

const ACTIVITY_SERIES: readonly ThreadChartPoint[] = [
  { id: 'd1', label: 'Oct 01', value: 240 },
  { id: 'd2', label: 'Oct 03', value: 310 },
  { id: 'd3', label: 'Oct 05', value: 285 },
  { id: 'd4', label: 'Oct 07', value: 460 },
  { id: 'd5', label: 'Oct 09', value: 690 },
  { id: 'd6', label: 'Oct 11', value: 615 },
  { id: 'd7', label: 'Oct 13', value: 842 },
  { id: 'd8', label: 'Oct 15', value: 780 },
  { id: 'd9', label: 'Oct 17', value: 520 },
  { id: 'd10', label: 'Oct 19', value: 640 },
  { id: 'd11', label: 'Oct 21', value: 915 },
  { id: 'd12', label: 'Oct 23', value: 730 },
  { id: 'd13', label: 'Oct 25', value: 495 },
  { id: 'd14', label: 'Oct 27', value: 380 },
  { id: 'd15', label: 'Oct 29', value: 445 },
  { id: 'd16', label: 'Oct 31', value: 320 },
];

interface ThreadChartConfig {
  label: string;
  unit: string;
  threadCount: number;
  creamColor: string;
  inkColor: string;
  cobaltColor: string;
  vermilionColor: string;
  orangeColor: string;
}

const DEFAULTS: ThreadChartConfig = {
  label: 'Activity',
  unit: 'pts',
  threadCount: 28,
  creamColor: '#FFF0DC',
  inkColor: '#090910',
  cobaltColor: '#214AFF',
  vermilionColor: '#EB382C',
  orangeColor: '#FF8F2B',
};

function buildUsageCode(config: ThreadChartConfig): string {
  const dataLines = ACTIVITY_SERIES.map(
    (pt) =>
      `  { label: ${JSON.stringify(pt.label)}, value: ${pt.value} },`,
  ).join('\n');

  const propLines: string[] = ['      data={activityData}'];
  const resolvedLabel = config.label.trim() || DEFAULTS.label;
  if (resolvedLabel !== DEFAULTS.label) {
    propLines.push(`      label={${JSON.stringify(resolvedLabel)}}`);
  }
  if (config.unit.trim() !== '') {
    propLines.push(`      unit={${JSON.stringify(config.unit.trim())}}`);
  }
  if (config.threadCount !== DEFAULTS.threadCount) {
    propLines.push(`      threadCount={${config.threadCount}}`);
  }
  if (config.creamColor.toLowerCase() !== DEFAULTS.creamColor.toLowerCase()) {
    propLines.push(`      creamColor={${JSON.stringify(config.creamColor)}}`);
  }
  if (config.inkColor.toLowerCase() !== DEFAULTS.inkColor.toLowerCase()) {
    propLines.push(`      inkColor={${JSON.stringify(config.inkColor)}}`);
  }
  if (config.cobaltColor.toLowerCase() !== DEFAULTS.cobaltColor.toLowerCase()) {
    propLines.push(`      cobaltColor={${JSON.stringify(config.cobaltColor)}}`);
  }
  if (
    config.vermilionColor.toLowerCase() !==
    DEFAULTS.vermilionColor.toLowerCase()
  ) {
    propLines.push(
      `      vermilionColor={${JSON.stringify(config.vermilionColor)}}`,
    );
  }
  if (config.orangeColor.toLowerCase() !== DEFAULTS.orangeColor.toLowerCase()) {
    propLines.push(`      orangeColor={${JSON.stringify(config.orangeColor)}}`);
  }

  return `'use client';

import {
  ThreadChart,
  type ThreadChartPoint,
} from '@/components/kleos/thread-chart';

const activityData: ThreadChartPoint[] = [
${dataLines}
];

export function ActivityThreads() {
  return (
    <ThreadChart
${propLines.join('\n')}
    />
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [label, setLabel] = useState(DEFAULTS.label);
  const [unit, setUnit] = useState(DEFAULTS.unit);
  const [threadCount, setThreadCount] = useState(DEFAULTS.threadCount);
  const [creamColor, setCreamColor] = useState(DEFAULTS.creamColor);
  const [inkColor, setInkColor] = useState(DEFAULTS.inkColor);
  const [cobaltColor, setCobaltColor] = useState(DEFAULTS.cobaltColor);
  const [vermilionColor, setVermilionColor] = useState(DEFAULTS.vermilionColor);
  const [orangeColor, setOrangeColor] = useState(DEFAULTS.orangeColor);
  const [activeIndex, setActiveIndex] = useState(10);

  const code = useMemo(
    () =>
      compact
        ? ''
        : buildUsageCode({
            label,
            unit,
            threadCount,
            creamColor,
            inkColor,
            cobaltColor,
            vermilionColor,
            orangeColor,
          }),
    [
      cobaltColor,
      compact,
      creamColor,
      inkColor,
      label,
      orangeColor,
      threadCount,
      unit,
      vermilionColor,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    return (
      <div className="flex h-full w-full min-w-0 items-center justify-center px-1.5">
        <ThreadChart
          data={ACTIVITY_SERIES}
          label="Activity"
          unit="pts"
          defaultActiveIndex={10}
          threadCount={24}
          compact
        />
      </div>
    );
  }

  const activePoint = ACTIVITY_SERIES[activeIndex] ?? ACTIVITY_SERIES[0];

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 sm:gap-6">
      <div className="flex min-h-[340px] w-full min-w-0 items-center justify-center rounded-2xl border border-neutral-200 bg-neutral-50 px-3 py-8 dark:border-neutral-800 dark:bg-neutral-900/60 sm:min-h-[360px] sm:px-6">
        <ThreadChart
          data={ACTIVITY_SERIES}
          label={label.trim() || DEFAULTS.label}
          unit={unit.trim()}
          activeIndex={activeIndex}
          onActiveIndexChange={(idx) => setActiveIndex(idx)}
          threadCount={threadCount}
          creamColor={creamColor}
          inkColor={inkColor}
          cobaltColor={cobaltColor}
          vermilionColor={vermilionColor}
          orangeColor={orangeColor}
        />
      </div>

      <div className="rounded-xl border border-[var(--hairline)] bg-[var(--panel)] p-3.5 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
            Parameters
          </span>
          <span className="rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10.5px] tabular-nums text-[var(--ink-muted)]">
            {activePoint.label} · {activePoint.value}
            {unit.trim() ? ` ${unit.trim()}` : ''}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="text-xs font-medium text-[var(--ink-muted)]">
              Series label
            </span>
            <input
              type="text"
              maxLength={24}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="h-8 w-full min-w-0 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] outline-none transition-colors focus:border-[var(--ink)] focus:ring-2 focus:ring-[var(--ink)]/15"
            />
          </label>

          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="text-xs font-medium text-[var(--ink-muted)]">
              Unit suffix
            </span>
            <input
              type="text"
              maxLength={10}
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="pts"
              className="h-8 w-full min-w-0 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 font-mono text-xs text-[var(--ink)] outline-none transition-colors focus:border-[var(--ink)] focus:ring-2 focus:ring-[var(--ink)]/15"
            />
          </label>

          <div className="flex min-w-0 flex-col gap-1 sm:col-span-2">
            <label
              htmlFor="tc-threads"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Parallel threads</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {threadCount}
              </span>
            </label>
            <input
              id="tc-threads"
              type="range"
              min={16}
              max={40}
              step={2}
              value={threadCount}
              onChange={(e) => setThreadCount(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <ColorField label="Paper cream" value={creamColor} onChange={setCreamColor} />
          <ColorField label="Ridge cobalt" value={cobaltColor} onChange={setCobaltColor} />
          <ColorField label="Mid ink" value={inkColor} onChange={setInkColor} />
          <ColorField label="Vermilion band" value={vermilionColor} onChange={setVermilionColor} />
          <ColorField label="Base orange" value={orangeColor} onChange={setOrangeColor} />
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Editorial cream chart rendered with dozens of fine parallel flowing thread curves contouring a mountain-like data series across cobalt, ink, vermilion, and orange bands.',
  dependencies: [],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'data',
      type: 'readonly ThreadChartPoint[]',
      description:
        'Ordered array of data points with label and numeric value plotted directly on the primary ridge curve.',
    },
    {
      name: 'label',
      type: 'string',
      default: "'Activity'",
      description: 'Editorial kicker heading displayed above the bold readout.',
    },
    {
      name: 'unit',
      type: 'string',
      default: "''",
      description: 'Optional unit suffix appended to the displayed value.',
    },
    {
      name: 'activeIndex',
      type: 'number',
      description: 'Controlled index of the currently inspected point.',
    },
    {
      name: 'defaultActiveIndex',
      type: 'number',
      description:
        'Initial inspected index when uncontrolled. Defaults to the highest peak.',
    },
    {
      name: 'onActiveIndexChange',
      type: '(index: number, point: ThreadChartPoint) => void',
      description:
        'Fired when scrubbing via pointer hover, touch drag, or keyboard arrow keys.',
    },
    {
      name: 'threadCount',
      type: 'number',
      default: '28',
      description: 'Number of fine parallel flowing thread contours (14–44).',
    },
    {
      name: 'creamColor',
      type: 'string',
      default: "'#FFF0DC'",
      description: 'Warm paper background color.',
    },
    {
      name: 'inkColor',
      type: 'string',
      default: "'#090910'",
      description: 'Typography, crosshair, and mid-depth ink color.',
    },
    {
      name: 'cobaltColor',
      type: 'string',
      default: "'#214AFF'",
      description: 'Upper ridge cobalt thread color.',
    },
    {
      name: 'vermilionColor',
      type: 'string',
      default: "'#EB382C'",
      description: 'Lower-mid vermilion thread color.',
    },
    {
      name: 'orangeColor',
      type: 'string',
      default: "'#FF8F2B'",
      description: 'Deep base orange thread color.',
    },
    {
      name: 'compact',
      type: 'boolean',
      default: 'false',
      description: 'Compact proportions suited to gallery cards.',
    },
  ],
};
