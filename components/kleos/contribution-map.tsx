'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

export type ContributionLevel = 0 | 1 | 2 | 3 | 4;

export interface ContributionDay {
  /** Calendar date in YYYY-MM-DD format. */
  date: string;
  /** Contribution count for this date. */
  count: number;
  /** Intensity bucket from 0 (none) to 4 (highest). */
  level: ContributionLevel;
  /** Optional preformatted tooltip string (generated from date and count when omitted). */
  tooltip?: string;
}

export interface ContributionMonthLabel {
  /** Short month label such as "Jan", "Feb", "Mar". */
  label: string;
  /** Zero-based week column index where the label starts. */
  weekIndex: number;
}

export interface ContributionCalendar {
  /** Total contributions shown in the header summary. */
  total: number;
  /** Columns of 7 weekday slots (Sun–Sat), with null for out-of-range slots. */
  weeks: (ContributionDay | null)[][];
  /** Optional month markers above week columns (derived from weeks when omitted). */
  months?: ContributionMonthLabel[];
}

export interface ContributionMapProps {
  /** Contribution calendar data shaped { total, weeks, months? }, or null to render the fallback notice. */
  calendar: ContributionCalendar | null;
  /** GitHub username displayed as @handle and linked in the header (and fallback). */
  username?: string;
  /** Optional custom profile URL for the @handle link (defaults to https://github.com/{username}). */
  profileUrl?: string;
  /** Optional uppercase section heading rendered above the board (e.g. "CONTRIBUTIONS"). */
  sectionLabel?: string;
  /** Trailing phrase in the header summary after the total count. */
  periodLabel?: string;
  /** Show the header row with total count and @handle link. */
  showHeader?: boolean;
  /** Show month labels above the calendar columns. */
  showMonthLabels?: boolean;
  /** Show Mon / Wed / Fri labels along the left axis. */
  showWeekdayLabels?: boolean;
  /** Corner radius of each day cell in pixels (clamped 0–6). */
  cellRadius?: number;
  /** Gap between cells in pixels (clamped 1–6). */
  cellGap?: number;
  /** Optional level-4 peak color used to tint active levels 1–4 while preserving theme contrast. */
  accentColor?: string;
  /** Optional custom fill color for level-0 empty cells. */
  emptyColor?: string;
  /** Optional explicit 5-stop color ramp [level0, level1, level2, level3, level4]. */
  colors?: readonly [string, string, string, string, string];
  /** Callback fired when a day cell is hovered, focused, or cleared. */
  onDayHover?: (day: ContributionDay | null) => void;
  /** Callback fired when a day cell is clicked or activated with Enter/Space. */
  onDaySelect?: (day: ContributionDay) => void;
  /** Accessible label for the contribution calendar grid. */
  ariaLabel?: string;
  /** Additional class names applied to the outer container. */
  className?: string;
}

interface HoveredDay {
  day: ContributionDay;
  tooltip: string;
  weekIndex: number;
  source: 'hover' | 'focus' | 'touch';
}

const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const SCOPED_STYLES = `
.kleos-contrib-root {
  --kc-ink: #111111;
  --kc-muted: #595959;
  --kc-muted-light: #444444;
  --kc-rule: #e4e4e7;
  --kc-fill-ghost: #f7f7f8;
  --kc-tooltip-shadow: 0 8px 20px -4px rgb(0 0 0 / 0.14);
  --kc-contrib-0: #ebedf0;
  --kc-contrib-1: #9be9a8;
  --kc-contrib-2: #40c463;
  --kc-contrib-3: #30a14e;
  --kc-contrib-4: #216e39;
  --kc-contrib-ring: rgb(0 0 0 / 0.35);
  --kc-mix-base: #ffffff;
  --kc-cell-gap: 2.5px;
  --kc-cell-radius: 2px;
  --kc-canvas-min-width: 500px;
  width: 100%;
  min-width: 0;
  color: var(--kc-ink);
  font-family: var(--font-sans, -apple-system, BlinkMacSystemFont, sans-serif);
}

:where(.dark, [data-theme="dark"]) .kleos-contrib-root {
  --kc-ink: #f5f5f5;
  --kc-muted: #888888;
  --kc-muted-light: #aaaaaa;
  --kc-rule: #333333;
  --kc-fill-ghost: #111111;
  --kc-tooltip-shadow: 0 8px 20px -4px rgb(0 0 0 / 0.75);
  --kc-contrib-0: #161616;
  --kc-contrib-1: #0e4429;
  --kc-contrib-2: #006d32;
  --kc-contrib-3: #26a641;
  --kc-contrib-4: #39d353;
  --kc-contrib-ring: rgb(255 255 255 / 0.55);
  --kc-mix-base: #0d1117;
}

@media (prefers-color-scheme: dark) {
  :root:not(.light):not([data-theme="light"]) .kleos-contrib-root {
    --kc-ink: #f5f5f5;
    --kc-muted: #888888;
    --kc-muted-light: #aaaaaa;
    --kc-rule: #333333;
    --kc-fill-ghost: #111111;
    --kc-tooltip-shadow: 0 8px 20px -4px rgb(0 0 0 / 0.75);
    --kc-contrib-0: #161616;
    --kc-contrib-1: #0e4429;
    --kc-contrib-2: #006d32;
    --kc-contrib-3: #26a641;
    --kc-contrib-4: #39d353;
    --kc-contrib-ring: rgb(255 255 255 / 0.55);
    --kc-mix-base: #0d1117;
  }
}

.kleos-contrib-section-gutter {
  width: 100%;
  margin-bottom: 14px;
}

.kleos-contrib-section-label {
  margin: 0;
  font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 12px;
  line-height: 16px;
  font-weight: 400;
  text-transform: uppercase;
  color: var(--kc-muted);
}

.kleos-contrib-board {
  width: 100%;
  min-width: 0;
}

.kleos-contrib-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 12px;
  line-height: 16px;
}

.kleos-contrib-summary {
  margin: 0;
}

.kleos-contrib-summary-count {
  color: var(--kc-muted);
}

.kleos-contrib-handle {
  color: var(--kc-muted);
  text-decoration: none;
  transition: color 150ms ease;
  flex-shrink: 0;
}

.kleos-contrib-handle:hover,
.kleos-contrib-handle:focus-visible {
  color: var(--kc-ink);
}

.kleos-contrib-handle:focus-visible {
  outline: 1px solid var(--kc-ink);
  outline-offset: 3px;
}

.kleos-contrib-graph-shell {
  position: relative;
  margin-top: 26px;
  width: 100%;
  min-width: 0;
}

.kleos-contrib-graph-shell--no-header {
  margin-top: 24px;
}

.kleos-contrib-tooltip {
  position: absolute;
  top: -24px;
  transform: translateX(-50%);
  z-index: 10;
  pointer-events: none;
  white-space: nowrap;
  border: 1px solid var(--kc-rule);
  border-radius: 6px;
  background-color: var(--kc-fill-ghost);
  padding: 3px 8px;
  font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 11px;
  line-height: 14px;
  color: var(--kc-ink);
  box-shadow: var(--kc-tooltip-shadow);
}

.kleos-contrib-layout {
  display: flex;
  align-items: stretch;
  gap: 8px;
  width: 100%;
  min-width: 0;
}

.kleos-contrib-days {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  width: 24px;
}

.kleos-contrib-day-spacer {
  height: 18px;
  margin-bottom: 5px;
}

.kleos-contrib-day-rows {
  flex: 1;
  display: grid;
  grid-template-rows: repeat(7, minmax(0, 1fr));
  gap: var(--kc-cell-gap);
}

.kleos-contrib-day-slot {
  display: flex;
  align-items: center;
  height: 0;
  align-self: center;
  overflow: visible;
  font-size: 10.5px;
  line-height: 1;
  color: var(--kc-muted);
  user-select: none;
}

.kleos-contrib-scroll {
  flex: 1;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}

.kleos-contrib-scroll::-webkit-scrollbar {
  display: none;
}

.kleos-contrib-canvas {
  min-width: var(--kc-canvas-min-width);
}

.kleos-contrib-months {
  position: relative;
  height: 18px;
  margin-bottom: 5px;
}

.kleos-contrib-month {
  position: absolute;
  top: 0;
  font-size: 11px;
  line-height: 16px;
  color: var(--kc-muted);
  white-space: nowrap;
  user-select: none;
}

.kleos-contrib-month--end {
  text-align: right;
}

.kleos-contrib-weeks {
  display: grid;
  gap: var(--kc-cell-gap);
  -webkit-mask-image: linear-gradient(
    90deg,
    rgb(0 0 0 / 0.14) 0%,
    #000 7%,
    #000 100%
  );
  mask-image: linear-gradient(
    90deg,
    rgb(0 0 0 / 0.14) 0%,
    #000 7%,
    #000 100%
  );
}

.kleos-contrib-week {
  display: grid;
  grid-template-rows: repeat(7, 1fr);
  gap: var(--kc-cell-gap);
}

.kleos-contrib-cell,
.kleos-contrib-cell-empty {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  border-radius: var(--kc-cell-radius);
}

.kleos-contrib-cell {
  appearance: none;
  margin: 0;
  padding: 0;
  border: 0;
  cursor: pointer;
  background-color: var(--kc-contrib-0);
  transition:
    transform 120ms ease,
    outline-color 120ms ease;
}

.kleos-contrib-cell[data-level="1"] {
  background-color: var(--kc-contrib-1);
}

.kleos-contrib-cell[data-level="2"] {
  background-color: var(--kc-contrib-2);
}

.kleos-contrib-cell[data-level="3"] {
  background-color: var(--kc-contrib-3);
}

.kleos-contrib-cell[data-level="4"] {
  background-color: var(--kc-contrib-4);
}

.kleos-contrib-cell:hover,
.kleos-contrib-cell:focus-visible {
  outline: 1px solid var(--kc-contrib-ring);
  outline-offset: 0;
  transform: scale(1.18);
  position: relative;
  z-index: 2;
}

.kleos-contrib-fallback {
  margin: 0;
  font-size: 14px;
  line-height: 20px;
  color: var(--kc-muted-light);
}

.kleos-contrib-fallback-link {
  color: var(--kc-ink);
  text-decoration: underline;
  text-underline-offset: 4px;
}

.kleos-contrib-fallback-link:focus-visible {
  outline: 1px solid var(--kc-ink);
  outline-offset: 3px;
}

@media (max-width: 600px) {
  .kleos-contrib-header {
    font-size: 11px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .kleos-contrib-cell,
  .kleos-contrib-handle {
    transition: none;
  }

  .kleos-contrib-cell:hover,
  .kleos-contrib-cell:focus-visible {
    transform: none;
  }
}
`;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export function formatContributionTooltip(date: string, count: number): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  const formatted = Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      });
  if (count === 0) return `No contributions on ${formatted}`;
  return `${count} ${count === 1 ? 'contribution' : 'contributions'} on ${formatted}`;
}

export function buildContributionMonthLabels(
  weeks: (ContributionDay | null)[][],
): ContributionMonthLabel[] {
  const labels: ContributionMonthLabel[] = [];
  let prevMonth = -1;

  for (let weekIndex = 0; weekIndex < weeks.length; weekIndex++) {
    const firstDay = weeks[weekIndex].find(
      (day): day is ContributionDay => day !== null,
    );
    if (!firstDay) continue;

    const month = new Date(`${firstDay.date}T00:00:00Z`).getUTCMonth();
    if (Number.isNaN(month)) continue;

    if (month !== prevMonth) {
      prevMonth = month;
      const prev = labels[labels.length - 1];
      if (prev && weekIndex - prev.weekIndex < 3) {
        if (prev.weekIndex === 0) {
          labels[labels.length - 1] = {
            label: MONTH_NAMES[month],
            weekIndex,
          };
        }
        continue;
      }
      if (weekIndex === 0) {
        // Leave out partial leading month at week 0 if week 1–3 starts next month.
        const upcoming = weeks.slice(1, 4).some((col) =>
          col.some((day) => {
            if (!day) return false;
            return new Date(`${day.date}T00:00:00Z`).getUTCMonth() !== month;
          }),
        );
        if (upcoming) continue;
      }
      labels.push({ label: MONTH_NAMES[month], weekIndex });
    }
  }

  return labels;
}

export function ContributionMap({
  calendar,
  username,
  profileUrl,
  sectionLabel,
  periodLabel = 'in the last year',
  showHeader = true,
  showMonthLabels = true,
  showWeekdayLabels = true,
  cellRadius = 2,
  cellGap = 2.5,
  accentColor,
  emptyColor,
  colors,
  onDayHover,
  onDaySelect,
  ariaLabel = 'GitHub contribution graph',
  className,
}: ContributionMapProps) {
  const [hovered, setHovered] = useState<HoveredDay | null>(null);
  const [rovingDate, setRovingDate] = useState<string>('');
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const cellRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const onDayHoverRef = useRef(onDayHover);
  onDayHoverRef.current = onDayHover;

  const weeks = useMemo(() => calendar?.weeks ?? [], [calendar]);
  const weekCount = weeks.length;

  const months = useMemo(() => {
    if (!calendar) return [];
    if (calendar.months && calendar.months.length > 0) return calendar.months;
    return buildContributionMonthLabels(weeks);
  }, [calendar, weeks]);

  const orderedDates = useMemo(() => {
    const dates: string[] = [];
    for (let w = 0; w < weeks.length; w++) {
      const col = weeks[w];
      for (let d = 0; d < col.length; d++) {
        const day = col[d];
        if (day) dates.push(day.date);
      }
    }
    return dates;
  }, [weeks]);

  const defaultRovingDate = orderedDates[orderedDates.length - 1] ?? '';
  const effectiveRovingDate = useMemo(() => {
    if (rovingDate && orderedDates.includes(rovingDate)) return rovingDate;
    return defaultRovingDate;
  }, [defaultRovingDate, orderedDates, rovingDate]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el && el.scrollWidth > el.clientWidth) {
      el.scrollLeft = el.scrollWidth;
    }
  }, [weekCount]);

  const setActiveDay = useCallback(
    (
      day: ContributionDay,
      weekIndex: number,
      source: HoveredDay['source'],
    ) => {
      const tooltip = day.tooltip ?? formatContributionTooltip(day.date, day.count);
      setHovered({ day, tooltip, weekIndex, source });
      onDayHoverRef.current?.(day);
    },
    [],
  );

  const clearActiveDay = useCallback(() => {
    setHovered(null);
    onDayHoverRef.current?.(null);
  }, []);

  useEffect(() => {
    if (!hovered || hovered.source !== 'touch') return;
    const handleOutside = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        clearActiveDay();
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, [clearActiveDay, hovered]);

  const findNearestDayInColumn = useCallback(
    (
      weekIdx: number,
      preferredRow: number,
    ): { day: ContributionDay; weekIndex: number } | null => {
      const col = weeks[weekIdx];
      if (!col) return null;
      const direct = col[preferredRow];
      if (direct) return { day: direct, weekIndex: weekIdx };
      for (let offset = 1; offset < 7; offset++) {
        const up = preferredRow - offset >= 0 ? col[preferredRow - offset] : null;
        if (up) return { day: up, weekIndex: weekIdx };
        const down = preferredRow + offset < 7 ? col[preferredRow + offset] : null;
        if (down) return { day: down, weekIndex: weekIdx };
      }
      return null;
    },
    [weeks],
  );

  const focusDay = useCallback(
    (target: { day: ContributionDay; weekIndex: number }) => {
      setRovingDate(target.day.date);
      const btn = cellRefs.current.get(target.day.date);
      if (btn) {
        const reduceMotion =
          typeof window !== 'undefined' &&
          window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        btn.focus({ preventScroll: true });
        btn.scrollIntoView({
          block: 'nearest',
          inline: 'nearest',
          behavior: reduceMotion ? 'auto' : 'smooth',
        });
      }
      setActiveDay(target.day, target.weekIndex, 'focus');
    },
    [setActiveDay],
  );

  const handleKeyDown = useCallback(
    (
      event: React.KeyboardEvent<HTMLButtonElement>,
      weekIndex: number,
      dayIndex: number,
    ) => {
      const lastWeek = weeks.length - 1;
      let target: { day: ContributionDay; weekIndex: number } | null = null;

      switch (event.key) {
        case 'ArrowRight':
          if (weekIndex < lastWeek) {
            target = findNearestDayInColumn(weekIndex + 1, dayIndex);
          }
          break;
        case 'ArrowLeft':
          if (weekIndex > 0) {
            target = findNearestDayInColumn(weekIndex - 1, dayIndex);
          }
          break;
        case 'ArrowDown':
          if (dayIndex < 6 && weeks[weekIndex]?.[dayIndex + 1]) {
            const next = weeks[weekIndex][dayIndex + 1];
            if (next) target = { day: next, weekIndex };
          } else if (weekIndex < lastWeek) {
            target = findNearestDayInColumn(weekIndex + 1, 0);
          }
          break;
        case 'ArrowUp':
          if (dayIndex > 0 && weeks[weekIndex]?.[dayIndex - 1]) {
            const prev = weeks[weekIndex][dayIndex - 1];
            if (prev) target = { day: prev, weekIndex };
          } else if (weekIndex > 0) {
            target = findNearestDayInColumn(weekIndex - 1, 6);
          }
          break;
        case 'PageDown':
          target = findNearestDayInColumn(
            Math.min(lastWeek, weekIndex + 4),
            dayIndex,
          );
          break;
        case 'PageUp':
          target = findNearestDayInColumn(Math.max(0, weekIndex - 4), dayIndex);
          break;
        case 'Home':
          target =
            event.ctrlKey || event.metaKey
              ? findNearestDayInColumn(0, 0)
              : findNearestDayInColumn(weekIndex, 0);
          break;
        case 'End':
          target =
            event.ctrlKey || event.metaKey
              ? findNearestDayInColumn(lastWeek, 6)
              : findNearestDayInColumn(weekIndex, 6);
          break;
        case 'Escape':
          event.preventDefault();
          clearActiveDay();
          return;
        default:
          return;
      }

      if (target) {
        event.preventDefault();
        focusDay(target);
      }
    },
    [clearActiveDay, findNearestDayInColumn, focusDay, weeks],
  );

  const safeRadius = clamp(cellRadius, 0, 6);
  const safeGap = clamp(cellGap, 1, 6);
  const minCanvasWidth =
    weekCount >= 52 ? 500 : Math.max(180, Math.round((weekCount / 53) * 500));

  const rootStyle = useMemo(() => {
    const vars: Record<string, string> = {
      '--kc-cell-radius': `${safeRadius}px`,
      '--kc-cell-gap': `${safeGap}px`,
      '--kc-canvas-min-width': `${minCanvasWidth}px`,
    };

    if (colors && colors.length === 5) {
      vars['--kc-contrib-0'] = colors[0];
      vars['--kc-contrib-1'] = colors[1];
      vars['--kc-contrib-2'] = colors[2];
      vars['--kc-contrib-3'] = colors[3];
      vars['--kc-contrib-4'] = colors[4];
    } else {
      if (emptyColor) {
        vars['--kc-contrib-0'] = emptyColor;
      }
      if (accentColor) {
        vars['--kc-contrib-1'] = `color-mix(in srgb, ${accentColor} 28%, var(--kc-mix-base))`;
        vars['--kc-contrib-2'] = `color-mix(in srgb, ${accentColor} 54%, var(--kc-mix-base))`;
        vars['--kc-contrib-3'] = `color-mix(in srgb, ${accentColor} 78%, var(--kc-mix-base))`;
        vars['--kc-contrib-4'] = accentColor;
      }
    }

    return vars as React.CSSProperties;
  }, [accentColor, colors, emptyColor, minCanvasWidth, safeGap, safeRadius]);

  const resolvedProfileUrl =
    profileUrl ?? (username ? `https://github.com/${username}` : undefined);

  return (
    <div
      ref={rootRef}
      style={rootStyle}
      className={cx('kleos-contrib-root', className)}
    >
      <style>{SCOPED_STYLES}</style>

      {sectionLabel && (
        <div className="kleos-contrib-section-gutter">
          <h2 className="kleos-contrib-section-label">{sectionLabel}</h2>
        </div>
      )}

      {!calendar || weekCount === 0 ? (
        <p className="kleos-contrib-fallback">
          Unable to load GitHub contributions right now
          {resolvedProfileUrl ? (
            <>
              {' '}
              —{' '}
              <a
                href={resolvedProfileUrl}
                target="_blank"
                rel="noreferrer"
                className="kleos-contrib-fallback-link"
              >
                view on GitHub
              </a>
            </>
          ) : null}
          .
        </p>
      ) : (
        <div className="kleos-contrib-board">
          {showHeader && (
            <div className="kleos-contrib-header">
              <p className="kleos-contrib-summary">
                <span className="kleos-contrib-summary-count">
                  {calendar.total.toLocaleString('en-US')}
                  {periodLabel ? ` ${periodLabel}` : ''}
                </span>
              </p>
              {username && resolvedProfileUrl ? (
                <a
                  href={resolvedProfileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="kleos-contrib-handle"
                >
                  @{username}
                </a>
              ) : null}
            </div>
          )}

          <div
            className={cx(
              'kleos-contrib-graph-shell',
              !showHeader && 'kleos-contrib-graph-shell--no-header',
            )}
          >
            {hovered && (
              <div
                role="status"
                aria-live="polite"
                className="kleos-contrib-tooltip"
                style={{
                  left: `${Math.min(86, Math.max(14, ((hovered.weekIndex + 0.5) / weekCount) * 100))}%`,
                }}
              >
                {hovered.tooltip}
              </div>
            )}

            <div className="kleos-contrib-layout">
              {showWeekdayLabels && (
                <div className="kleos-contrib-days" aria-hidden="true">
                  {showMonthLabels && <span className="kleos-contrib-day-spacer" />}
                  <div className="kleos-contrib-day-rows">
                    <span className="kleos-contrib-day-slot" />
                    <span className="kleos-contrib-day-slot">
                      <span>Mon</span>
                    </span>
                    <span className="kleos-contrib-day-slot" />
                    <span className="kleos-contrib-day-slot">
                      <span>Wed</span>
                    </span>
                    <span className="kleos-contrib-day-slot" />
                    <span className="kleos-contrib-day-slot">
                      <span>Fri</span>
                    </span>
                    <span className="kleos-contrib-day-slot" />
                  </div>
                </div>
              )}

              <div ref={scrollRef} className="kleos-contrib-scroll">
                <div className="kleos-contrib-canvas">
                  {showMonthLabels && (
                    <div className="kleos-contrib-months" aria-hidden="true">
                      {months.map((month) => {
                        const isEdgeRight = month.weekIndex >= weekCount - 2;
                        return (
                          <span
                            key={`${month.label}-${month.weekIndex}`}
                            className={
                              isEdgeRight
                                ? 'kleos-contrib-month kleos-contrib-month--end'
                                : 'kleos-contrib-month'
                            }
                            style={
                              isEdgeRight
                                ? { right: 0 }
                                : { left: `${(month.weekIndex / weekCount) * 100}%` }
                            }
                          >
                            {month.label}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  <div
                    role="group"
                    aria-label={ariaLabel}
                    className="kleos-contrib-weeks"
                    style={{
                      gridTemplateColumns: `repeat(${weekCount}, minmax(0, 1fr))`,
                    }}
                  >
                    {weeks.map((week, weekIndex) => {
                      const weekKey =
                        week.find((d) => d !== null)?.date ?? `week-${weekIndex}`;
                      return (
                        <div key={weekKey} className="kleos-contrib-week">
                          {week.map((day, dayIndex) => {
                            if (!day) {
                              return (
                                <span
                                  key={`${weekKey}-${WEEKDAYS[dayIndex]}`}
                                  className="kleos-contrib-cell-empty"
                                  aria-hidden="true"
                                />
                              );
                            }

                            const tip =
                              day.tooltip ??
                              formatContributionTooltip(day.date, day.count);

                            return (
                              <button
                                key={day.date}
                                ref={(node) => {
                                  if (node) {
                                    cellRefs.current.set(day.date, node);
                                  } else {
                                    cellRefs.current.delete(day.date);
                                  }
                                }}
                                type="button"
                                tabIndex={
                                  day.date === effectiveRovingDate ? 0 : -1
                                }
                                className="kleos-contrib-cell"
                                data-level={day.level}
                                aria-label={tip}
                                title={tip}
                                onMouseEnter={() =>
                                  setActiveDay(day, weekIndex, 'hover')
                                }
                                onMouseLeave={() => {
                                  if (hovered?.source !== 'touch') {
                                    clearActiveDay();
                                  }
                                }}
                                onFocus={() => {
                                  setRovingDate(day.date);
                                  setActiveDay(day, weekIndex, 'focus');
                                }}
                                onBlur={() => {
                                  if (hovered?.source === 'focus') {
                                    clearActiveDay();
                                  }
                                }}
                                onPointerDown={(event) => {
                                  if (event.pointerType === 'touch') {
                                    setRovingDate(day.date);
                                    setActiveDay(day, weekIndex, 'touch');
                                  }
                                }}
                                onClick={() => {
                                  setRovingDate(day.date);
                                  onDaySelect?.(day);
                                }}
                                onKeyDown={(event) =>
                                  handleKeyDown(event, weekIndex, dayIndex)
                                }
                              />
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export { ContributionMap as ContributionGraph };
