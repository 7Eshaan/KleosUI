'use client';

import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';

export type ContributionLevel = 0 | 1 | 2 | 3 | 4;

export interface ContributionEntry {
  /** Calendar date in YYYY-MM-DD format. */
  date: string;
  /** Activity count for this date (non-negative integer). */
  count: number;
  /** Optional explicit intensity level (0–4); inferred from count when omitted. */
  level?: ContributionLevel;
}

export interface ContributionDay {
  date: string;
  count: number;
  level: ContributionLevel;
  formattedDate: string;
  tooltip: string;
  weekIndex: number;
  dayIndex: number;
}

export interface ContributionMapProps {
  /** Daily activity records keyed by YYYY-MM-DD dates. */
  data: readonly ContributionEntry[];
  /** Number of week columns rendered (clamped between 8 and 53). */
  weeks?: number;
  /** End date of the range in YYYY-MM-DD format (defaults to latest valid date in data). */
  endDate?: string;
  /** Custom accent color used to generate intensity levels 1–4 (defaults to neutral grayscale). */
  accentColor?: string;
  /** Custom fill color for level-0 empty cells (defaults to theme-aware neutral surface). */
  emptyColor?: string;
  /** Optional explicit 5-stop color ramp [level0, level1, level2, level3, level4]. */
  colors?: readonly [string, string, string, string, string];
  /** Corner radius of each day cell in pixels (clamped 0–6). */
  cellRadius?: number;
  /** Gap between cells in pixels (clamped 1–6). */
  cellGap?: number;
  /** Show the top summary bar with total activity count. */
  showHeader?: boolean;
  /** Show month labels above the calendar columns. */
  showMonthLabels?: boolean;
  /** Show Mon / Wed / Fri labels along the left axis. */
  showWeekdayLabels?: boolean;
  /** Show the Less / More intensity legend below the grid. */
  showLegend?: boolean;
  /** Singular unit label used in summaries and tooltips. */
  unit?: string;
  /** Plural unit label override (defaults to `${unit}s`). */
  unitPlural?: string;
  /** Trailing phrase in the summary header (e.g. "in the last year"). */
  periodLabel?: string;
  /** Optional secondary label aligned on the right side of the header. */
  caption?: React.ReactNode;
  /** Callback fired when a day cell becomes active via hover, focus, or tap. */
  onDayFocus?: (day: ContributionDay | null) => void;
  /** Callback fired when a day cell is clicked or activated with Enter/Space. */
  onDaySelect?: (day: ContributionDay) => void;
  /** Accessible label for the heatmap grid. */
  ariaLabel?: string;
  /** Additional classes applied to the root container. */
  className?: string;
}

interface MonthMarker {
  label: string;
  weekIndex: number;
}

interface ActiveCellState {
  day: ContributionDay;
  source: 'hover' | 'focus' | 'touch';
}

interface TooltipCoords {
  x: number;
  y: number;
  placement: 'top' | 'bottom';
}

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

const DAY_MS = 86_400_000;
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const FALLBACK_END_DATE = '2026-12-27';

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

const LIGHT_GRAYSCALE_RAMP: readonly [string, string, string, string, string] = [
  '#eaeaea',
  '#cccccc',
  '#969696',
  '#525252',
  '#141414',
];

const DARK_GRAYSCALE_RAMP: readonly [string, string, string, string, string] = [
  '#1d1d1d',
  '#3b3b3b',
  '#696969',
  '#a6a6a6',
  '#f2f2f2',
];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

function parseIsoUtc(dateStr: string): number | null {
  const match = ISO_DATE_RE.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = Date.UTC(year, month - 1, day);
  const check = new Date(utc);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return utc;
}

function formatIsoUtc(utcMs: number): string {
  const d = new Date(utcMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatReadableUtc(utcMs: number): string {
  const d = new Date(utcMs);
  const month = MONTH_NAMES[d.getUTCMonth()] ?? 'Jan';
  return `${month} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

function parseHexToRgb(raw: string): RgbColor | null {
  const value = raw.trim();
  const full = /^#([0-9a-f]{6})$/i.exec(value);
  if (full) {
    const n = Number.parseInt(full[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  const short = /^#([0-9a-f]{3})$/i.exec(value);
  if (short) {
    const [r, g, b] = short[1];
    return {
      r: Number.parseInt(r + r, 16),
      g: Number.parseInt(g + g, 16),
      b: Number.parseInt(b + b, 16),
    };
  }
  return null;
}

function mixHex(baseHex: string, targetColor: string, ratio: number): string {
  const t = clamp(ratio, 0, 1);
  const a = parseHexToRgb(baseHex);
  const b = parseHexToRgb(targetColor);
  if (!a || !b) {
    return `color-mix(in srgb, ${targetColor} ${Math.round(t * 100)}%, ${baseHex})`;
  }
  const r = Math.round(a.r + (b.r - a.r) * t);
  const g = Math.round(a.g + (b.g - a.g) * t);
  const bl = Math.round(a.b + (b.b - a.b) * t);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${bl.toString(16).padStart(2, '0')}`;
}

function resolveColorRamp(
  isDark: boolean,
  colors?: readonly [string, string, string, string, string],
  accentColor?: string,
  emptyColor?: string,
): readonly [string, string, string, string, string] {
  if (colors && colors.length === 5) {
    return colors;
  }

  const defaults = isDark ? DARK_GRAYSCALE_RAMP : LIGHT_GRAYSCALE_RAMP;
  const level0 = emptyColor ?? defaults[0];

  if (!accentColor) {
    return [level0, defaults[1], defaults[2], defaults[3], defaults[4]];
  }

  const blendAnchor = isDark ? '#181818' : '#f4f4f4';
  return [
    level0,
    mixHex(blendAnchor, accentColor, 0.28),
    mixHex(blendAnchor, accentColor, 0.52),
    mixHex(blendAnchor, accentColor, 0.76),
    accentColor,
  ];
}

function clampLevel(level: number): ContributionLevel {
  if (level <= 0) return 0;
  if (level === 1) return 1;
  if (level === 2) return 2;
  if (level === 3) return 3;
  return 4;
}

function inferLevel(count: number, maxCount: number): ContributionLevel {
  if (count <= 0) return 0;
  const scale = Math.max(4, maxCount);
  const ratio = count / scale;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

function subscribeReducedMotion(cb: () => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}

function getReducedMotionSnapshot(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
}

function useHydratedReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false,
  );
}

function subscribeDarkTheme(cb: () => void): () => void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return () => {};
  }
  const observer = new MutationObserver(cb);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme', 'class'],
  });
  const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
  mq?.addEventListener('change', cb);
  return () => {
    observer.disconnect();
    mq?.removeEventListener('change', cb);
  };
}

function getDarkThemeSnapshot(): boolean {
  if (typeof document === 'undefined') return false;
  const root = document.documentElement;
  const dataTheme = root.getAttribute('data-theme');
  if (dataTheme === 'dark') return true;
  if (dataTheme === 'light') return false;
  if (root.classList.contains('dark')) return true;
  if (root.classList.contains('light')) return false;
  return Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches);
}

function useHydratedDarkTheme(): boolean {
  return useSyncExternalStore(
    subscribeDarkTheme,
    getDarkThemeSnapshot,
    () => false,
  );
}

function buildCalendar(
  data: readonly ContributionEntry[],
  weekCount: number,
  endDateOverride: string | undefined,
  unit: string,
  unitPlural: string,
): {
  total: number;
  weeks: (ContributionDay | null)[][];
  months: MonthMarker[];
  orderedDates: string[];
} {
  const entryMap = new Map<
    string,
    { count: number; level?: ContributionLevel }
  >();
  let latestUtc: number | null = null;

  for (let i = 0; i < data.length; i++) {
    const item = data[i];
    const utc = parseIsoUtc(item.date);
    if (utc === null) continue;
    const normalized = formatIsoUtc(utc);
    const safeCount =
      Number.isFinite(item.count) && item.count > 0
        ? Math.round(item.count)
        : 0;
    const existing = entryMap.get(normalized);
    entryMap.set(normalized, {
      count: (existing?.count ?? 0) + safeCount,
      level: item.level !== undefined ? clampLevel(item.level) : existing?.level,
    });
    if (latestUtc === null || utc > latestUtc) {
      latestUtc = utc;
    }
  }

  const endUtc =
    (endDateOverride ? parseIsoUtc(endDateOverride) : null) ??
    latestUtc ??
    parseIsoUtc(FALLBACK_END_DATE) ??
    Date.UTC(2026, 11, 27);

  const endWeekday = new Date(endUtc).getUTCDay();
  const lastWeekSunday = endUtc - endWeekday * DAY_MS;
  const startSunday = lastWeekSunday - (weekCount - 1) * 7 * DAY_MS;

  let maxVisibleCount = 0;
  for (let w = 0; w < weekCount; w++) {
    for (let d = 0; d < 7; d++) {
      const utc = startSunday + (w * 7 + d) * DAY_MS;
      if (utc > endUtc) continue;
      const entry = entryMap.get(formatIsoUtc(utc));
      if (entry && entry.count > maxVisibleCount) {
        maxVisibleCount = entry.count;
      }
    }
  }

  let total = 0;
  const weeks: (ContributionDay | null)[][] = [];
  const orderedDates: string[] = [];

  for (let weekIndex = 0; weekIndex < weekCount; weekIndex++) {
    const column: (ContributionDay | null)[] = [];
    for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
      const utc = startSunday + (weekIndex * 7 + dayIndex) * DAY_MS;
      if (utc > endUtc) {
        column.push(null);
        continue;
      }
      const date = formatIsoUtc(utc);
      const entry = entryMap.get(date);
      const count = entry?.count ?? 0;
      const level =
        entry?.level !== undefined
          ? entry.level
          : inferLevel(count, maxVisibleCount);
      const formattedDate = formatReadableUtc(utc);
      const tooltip =
        count === 0
          ? `No ${unitPlural} on ${formattedDate}`
          : `${count.toLocaleString('en-US')} ${count === 1 ? unit : unitPlural} on ${formattedDate}`;

      total += count;
      orderedDates.push(date);
      column.push({
        date,
        count,
        level,
        formattedDate,
        tooltip,
        weekIndex,
        dayIndex,
      });
    }
    weeks.push(column);
  }

  const months: MonthMarker[] = [];
  const minWeekGap = weekCount <= 22 ? 2 : 3;
  let prevMonth = -1;

  for (let weekIndex = 0; weekIndex < weeks.length; weekIndex++) {
    const firstDay = weeks[weekIndex].find(
      (day): day is ContributionDay => day !== null,
    );
    if (!firstDay) continue;
    const utc = parseIsoUtc(firstDay.date);
    if (utc === null) continue;
    const month = new Date(utc).getUTCMonth();

    if (month !== prevMonth) {
      prevMonth = month;
      const previous = months[months.length - 1];
      if (previous && weekIndex - previous.weekIndex < minWeekGap) {
        if (previous.weekIndex === 0) {
          months[months.length - 1] = {
            label: MONTH_NAMES[month],
            weekIndex,
          };
        }
        continue;
      }

      if (weekIndex === 0) {
        const changesSoon = weeks
          .slice(1, Math.min(weeks.length, 3))
          .some((col) =>
            col.some((day) => {
              if (!day) return false;
              const dUtc = parseIsoUtc(day.date);
              return dUtc !== null && new Date(dUtc).getUTCMonth() !== month;
            }),
          );
        if (changesSoon) continue;
      }

      months.push({ label: MONTH_NAMES[month], weekIndex });
    }
  }

  return { total, weeks, months, orderedDates };
}

export function ContributionMap({
  data,
  weeks = 52,
  endDate,
  accentColor,
  emptyColor,
  colors,
  cellRadius = 2.5,
  cellGap = 3,
  showHeader = true,
  showMonthLabels = true,
  showWeekdayLabels = true,
  showLegend = true,
  unit = 'contribution',
  unitPlural,
  periodLabel = 'in the last year',
  caption,
  onDayFocus,
  onDaySelect,
  ariaLabel = 'Contribution activity heatmap',
  className,
}: ContributionMapProps) {
  const safeWeeks = clamp(Math.round(weeks), 8, 53);
  const safeRadius = clamp(cellRadius, 0, 6);
  const safeGap = clamp(cellGap, 1, 6);
  const resolvedPlural = unitPlural ?? `${unit}s`;

  const reducedMotion = useHydratedReducedMotion();
  const isDark = useHydratedDarkTheme();
  const tooltipId = useId();

  const rootRef = useRef<HTMLDivElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const cellRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const touchTapRef = useRef<boolean>(false);
  const onDayFocusRef = useRef(onDayFocus);
  onDayFocusRef.current = onDayFocus;

  const calendar = useMemo(
    () => buildCalendar(data, safeWeeks, endDate, unit, resolvedPlural),
    [data, endDate, resolvedPlural, safeWeeks, unit],
  );

  const ramp = useMemo(
    () => resolveColorRamp(isDark, colors, accentColor, emptyColor),
    [accentColor, colors, emptyColor, isDark],
  );

  const defaultRovingDate =
    calendar.orderedDates[calendar.orderedDates.length - 1] ?? '';
  const [rovingDate, setRovingDate] = useState<string>(defaultRovingDate);
  const [activeCell, setActiveCell] = useState<ActiveCellState | null>(null);
  const [tooltipCoords, setTooltipCoords] = useState<TooltipCoords | null>(
    null,
  );
  const [highlightedLevel, setHighlightedLevel] =
    useState<ContributionLevel | null>(null);

  const effectiveRovingDate = useMemo(() => {
    if (rovingDate && calendar.orderedDates.includes(rovingDate)) {
      return rovingDate;
    }
    return defaultRovingDate;
  }, [calendar.orderedDates, defaultRovingDate, rovingDate]);

  // Keep scroll aligned to the latest week when horizontally scrollable
  useEffect(() => {
    const el = scrollRef.current;
    if (el && el.scrollWidth > el.clientWidth) {
      el.scrollLeft = el.scrollWidth;
    }
  }, [safeWeeks]);

  const computeTooltipPosition = useCallback((date: string) => {
    const shell = shellRef.current;
    const cell = cellRefs.current.get(date);
    if (!shell || !cell) return;

    const shellRect = shell.getBoundingClientRect();
    const cellRect = cell.getBoundingClientRect();
    if (shellRect.width <= 0) return;

    const rawX = cellRect.left - shellRect.left + cellRect.width / 2;
    const edgePad = Math.min(shellRect.width * 0.44, 114);
    const clampedX = clamp(
      rawX,
      edgePad,
      Math.max(edgePad, shellRect.width - edgePad),
    );
    const cellTopRel = cellRect.top - shellRect.top;
    const cellBottomRel = cellRect.bottom - shellRect.top;

    // Flip below when cell sits near top of the shell so tooltip never clips
    const placement: 'top' | 'bottom' = cellTopRel < 34 ? 'bottom' : 'top';
    const y = placement === 'top' ? cellTopRel - 8 : cellBottomRel + 8;

    setTooltipCoords({ x: clampedX, y, placement });
  }, []);

  const activateDay = useCallback(
    (day: ContributionDay, source: ActiveCellState['source']) => {
      setActiveCell({ day, source });
      computeTooltipPosition(day.date);
      onDayFocusRef.current?.(day);
    },
    [computeTooltipPosition],
  );

  const clearActiveDay = useCallback(() => {
    setActiveCell(null);
    setTooltipCoords(null);
    onDayFocusRef.current?.(null);
  }, []);

  // Recompute tooltip coordinates on scroll or resize while open
  useEffect(() => {
    if (!activeCell) return;
    const update = () => computeTooltipPosition(activeCell.day.date);
    const scrollEl = scrollRef.current;
    scrollEl?.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      scrollEl?.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [activeCell, computeTooltipPosition]);

  // Dismiss touch-pinned tooltip when tapping outside the heatmap
  useEffect(() => {
    if (!activeCell || activeCell.source !== 'touch') return;
    const handleOutside = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        clearActiveDay();
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, [activeCell, clearActiveDay]);

  const focusDay = useCallback(
    (target: ContributionDay) => {
      setRovingDate(target.date);
      const btn = cellRefs.current.get(target.date);
      if (btn) {
        btn.focus({ preventScroll: true });
        btn.scrollIntoView({
          block: 'nearest',
          inline: 'nearest',
          behavior: reducedMotion ? 'auto' : 'smooth',
        });
      }
      activateDay(target, 'focus');
    },
    [activateDay, reducedMotion],
  );

  const findNearestDayInColumn = useCallback(
    (weekIdx: number, preferredRow: number): ContributionDay | null => {
      const col = calendar.weeks[weekIdx];
      if (!col) return null;
      if (col[preferredRow]) return col[preferredRow];
      for (let offset = 1; offset < 7; offset++) {
        if (preferredRow - offset >= 0 && col[preferredRow - offset]) {
          return col[preferredRow - offset];
        }
        if (preferredRow + offset < 7 && col[preferredRow + offset]) {
          return col[preferredRow + offset];
        }
      }
      return null;
    },
    [calendar.weeks],
  );

  const handleCellKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>, day: ContributionDay) => {
      touchTapRef.current = false;
      const { weekIndex, dayIndex } = day;
      const lastWeek = calendar.weeks.length - 1;
      let target: ContributionDay | null = null;

      switch (event.key) {
        case 'ArrowRight': {
          if (weekIndex < lastWeek) {
            target = findNearestDayInColumn(weekIndex + 1, dayIndex);
          }
          break;
        }
        case 'ArrowLeft': {
          if (weekIndex > 0) {
            target = findNearestDayInColumn(weekIndex - 1, dayIndex);
          }
          break;
        }
        case 'ArrowDown': {
          if (dayIndex < 6 && calendar.weeks[weekIndex]?.[dayIndex + 1]) {
            target = calendar.weeks[weekIndex][dayIndex + 1];
          } else if (weekIndex < lastWeek) {
            target = findNearestDayInColumn(weekIndex + 1, 0);
          }
          break;
        }
        case 'ArrowUp': {
          if (dayIndex > 0 && calendar.weeks[weekIndex]?.[dayIndex - 1]) {
            target = calendar.weeks[weekIndex][dayIndex - 1];
          } else if (weekIndex > 0) {
            target = findNearestDayInColumn(weekIndex - 1, 6);
          }
          break;
        }
        case 'PageDown': {
          const nextWeek = Math.min(lastWeek, weekIndex + 4);
          target = findNearestDayInColumn(nextWeek, dayIndex);
          break;
        }
        case 'PageUp': {
          const prevWeek = Math.max(0, weekIndex - 4);
          target = findNearestDayInColumn(prevWeek, dayIndex);
          break;
        }
        case 'Home': {
          target =
            event.ctrlKey || event.metaKey
              ? findNearestDayInColumn(0, 0)
              : findNearestDayInColumn(weekIndex, 0);
          break;
        }
        case 'End': {
          target =
            event.ctrlKey || event.metaKey
              ? findNearestDayInColumn(lastWeek, 6)
              : findNearestDayInColumn(weekIndex, 6);
          break;
        }
        case 'Escape': {
          event.preventDefault();
          clearActiveDay();
          return;
        }
        default:
          return;
      }

      if (target) {
        event.preventDefault();
        focusDay(target);
      }
    },
    [calendar.weeks, clearActiveDay, findNearestDayInColumn, focusDay],
  );

  // Only enforce a scrollable minimum width for dense multi-quarter calendars
  const minCanvasWidth =
    safeWeeks > 26 ? safeWeeks * (10 + safeGap) : undefined;
  const needsLeftFade = safeWeeks > 32;

  return (
    <motion.div
      ref={rootRef}
      initial={reducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        reducedMotion
          ? { duration: 0 }
          : { duration: 0.32, ease: [0.22, 1, 0.36, 1] }
      }
      className={cx(
        '@container w-full min-w-0 select-none text-neutral-950 dark:text-neutral-100',
        className,
      )}
    >
      {showHeader && (
        <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <p className="m-0 font-mono text-[11.5px] leading-4 tracking-[-0.01em] text-neutral-600 tabular-nums dark:text-neutral-400">
            <span className="font-medium text-neutral-950 dark:text-neutral-100">
              {calendar.total.toLocaleString('en-US')}
            </span>{' '}
            {calendar.total === 1 ? unit : resolvedPlural}
            {periodLabel ? ` ${periodLabel}` : ''}
          </p>
          {caption && (
            <div className="shrink-0 font-mono text-[11px] leading-4 text-neutral-600 dark:text-neutral-400">
              {caption}
            </div>
          )}
        </div>
      )}

      <div
        ref={shellRef}
        className="relative w-full min-w-0"
        onPointerLeave={(event) => {
          if (
            event.pointerType !== 'touch' &&
            activeCell?.source === 'hover'
          ) {
            clearActiveDay();
          }
        }}
      >
        <AnimatePresence>
          {activeCell && tooltipCoords && (
            <motion.div
              key="contribution-tooltip"
              id={tooltipId}
              role="status"
              aria-live="polite"
              initial={
                reducedMotion
                  ? { opacity: 1 }
                  : {
                      opacity: 0,
                      scale: 0.94,
                      x: tooltipCoords.x,
                      y:
                        tooltipCoords.placement === 'top'
                          ? tooltipCoords.y + 4
                          : tooltipCoords.y - 4,
                    }
              }
              animate={{
                opacity: 1,
                scale: 1,
                x: tooltipCoords.x,
                y: tooltipCoords.y,
              }}
              exit={
                reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }
              }
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : {
                      type: 'spring',
                      stiffness: 540,
                      damping: 36,
                      mass: 0.45,
                    }
              }
              style={{
                left: 0,
                top: 0,
                translateX: '-50%',
                translateY:
                  tooltipCoords.placement === 'top' ? '-100%' : '0%',
              }}
              className={cx(
                'pointer-events-none absolute z-20 rounded-md border px-2 py-1 font-mono text-[10.5px] leading-tight whitespace-nowrap shadow-sm',
                'border-black/[0.12] bg-white/95 text-neutral-900 backdrop-blur-xs',
                'dark:border-white/[0.16] dark:bg-neutral-900/95 dark:text-neutral-100',
              )}
            >
              {activeCell.day.tooltip}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex w-full min-w-0 items-stretch gap-2">
          {showWeekdayLabels && (
            <div aria-hidden="true" className="flex w-6 shrink-0 flex-col">
              {showMonthLabels && <span className="mb-1.5 h-4 shrink-0" />}
              <div
                className="grid flex-1 grid-rows-7 py-0.5"
                style={{ gap: `${safeGap}px` }}
              >
                <span className="flex h-0 items-center self-center" />
                <span className="flex h-0 items-center self-center font-mono text-[10px] leading-none text-neutral-600 dark:text-neutral-400">
                  Mon
                </span>
                <span className="flex h-0 items-center self-center" />
                <span className="flex h-0 items-center self-center font-mono text-[10px] leading-none text-neutral-600 dark:text-neutral-400">
                  Wed
                </span>
                <span className="flex h-0 items-center self-center" />
                <span className="flex h-0 items-center self-center font-mono text-[10px] leading-none text-neutral-600 dark:text-neutral-400">
                  Fri
                </span>
                <span className="flex h-0 items-center self-center" />
              </div>
            </div>
          )}

          <div
            ref={scrollRef}
            className="min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <div
              style={{
                minWidth: minCanvasWidth ? `${minCanvasWidth}px` : undefined,
              }}
            >
              {showMonthLabels && (
                <div aria-hidden="true" className="relative mb-1.5 h-4 w-full">
                  {calendar.months.map((month) => {
                    const isEdgeRight = month.weekIndex >= safeWeeks - 2;
                    return (
                      <span
                        key={`${month.label}-${month.weekIndex}`}
                        style={
                          isEdgeRight
                            ? { right: 0 }
                            : {
                                left: `${(month.weekIndex / safeWeeks) * 100}%`,
                              }
                        }
                        className="absolute top-0 font-mono text-[10px] leading-4 whitespace-nowrap text-neutral-600 dark:text-neutral-400"
                      >
                        {month.label}
                      </span>
                    );
                  })}
                </div>
              )}

              <div
                role="grid"
                aria-label={ariaLabel}
                aria-describedby={activeCell ? tooltipId : undefined}
                onBlur={(event) => {
                  if (
                    !event.currentTarget.contains(
                      event.relatedTarget as Node | null,
                    ) &&
                    activeCell?.source === 'focus'
                  ) {
                    clearActiveDay();
                  }
                }}
                style={{
                  gap: `${safeGap}px`,
                  maskImage: needsLeftFade
                    ? 'linear-gradient(90deg, rgb(0 0 0 / 0.28) 0%, #000 5%, #000 100%)'
                    : undefined,
                  WebkitMaskImage: needsLeftFade
                    ? 'linear-gradient(90deg, rgb(0 0 0 / 0.28) 0%, #000 5%, #000 100%)'
                    : undefined,
                }}
                className="flex flex-col py-0.5"
              >
                {[0, 1, 2, 3, 4, 5, 6].map((dayIndex) => (
                  <div
                    key={dayIndex}
                    role="row"
                    style={{
                      gridTemplateColumns: `repeat(${safeWeeks}, minmax(0, 1fr))`,
                      gap: `${safeGap}px`,
                    }}
                    className="grid"
                  >
                    {calendar.weeks.map((week, weekIndex) => {
                      const day = week[dayIndex];
                      if (!day) {
                        return (
                          <span
                            key={`empty-${weekIndex}-${dayIndex}`}
                            role="gridcell"
                            aria-hidden="true"
                            className="block aspect-square w-full"
                          />
                        );
                      }

                      const isActive = activeCell?.day.date === day.date;
                      const isTabStop = day.date === effectiveRovingDate;
                      const isDimmed =
                        highlightedLevel !== null &&
                        day.level !== highlightedLevel;

                      return (
                        <span
                          key={day.date}
                          role="gridcell"
                          className="block aspect-square w-full"
                        >
                          <button
                            ref={(node) => {
                              if (node) {
                                cellRefs.current.set(day.date, node);
                              } else {
                                cellRefs.current.delete(day.date);
                              }
                            }}
                            type="button"
                            tabIndex={isTabStop ? 0 : -1}
                            aria-label={day.tooltip}
                            aria-pressed={isActive}
                            data-level={day.level}
                            data-date={day.date}
                            style={{
                              backgroundColor: ramp[day.level],
                              borderRadius: `${safeRadius}px`,
                            }}
                            onPointerDown={(event) => {
                              touchTapRef.current =
                                event.pointerType === 'touch';
                            }}
                            onPointerCancel={() => {
                              touchTapRef.current = false;
                            }}
                            onPointerEnter={(event) => {
                              if (event.pointerType === 'touch') return;
                              activateDay(day, 'hover');
                            }}
                            onFocus={() => {
                              setRovingDate(day.date);
                              if (!touchTapRef.current) {
                                activateDay(day, 'focus');
                              }
                            }}
                            onClick={(event) => {
                              setRovingDate(day.date);
                              const isTouch = touchTapRef.current;
                              touchTapRef.current = false;
                              if (isTouch) {
                                if (
                                  activeCell?.day.date === day.date &&
                                  activeCell.source === 'touch'
                                ) {
                                  clearActiveDay();
                                } else {
                                  activateDay(day, 'touch');
                                }
                              } else {
                                activateDay(
                                  day,
                                  event.detail === 0 ? 'focus' : 'hover',
                                );
                              }
                              onDaySelect?.(day);
                            }}
                            onKeyDown={(event) => handleCellKeyDown(event, day)}
                            className={cx(
                              'relative block h-full w-full cursor-pointer border p-0 transition-[transform,opacity,background-color] duration-150 ease-out outline-none motion-reduce:transition-none',
                              day.level === 0
                                ? 'border-black/[0.06] dark:border-white/[0.07]'
                                : 'border-transparent',
                              isDimmed && 'opacity-20',
                              isActive &&
                                'z-10 scale-[1.2] ring-1 ring-black/40 dark:ring-white/60 motion-reduce:scale-100',
                              'focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-1 focus-visible:ring-offset-white',
                              'dark:focus-visible:ring-neutral-100 dark:focus-visible:ring-offset-neutral-950',
                            )}
                          />
                        </span>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showLegend && (
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <span className="hidden font-mono text-[10px] leading-4 text-neutral-600 @[360px]:inline dark:text-neutral-400">
            {highlightedLevel !== null
              ? `Intensity level ${highlightedLevel} of 4`
              : 'Arrow keys to inspect dates'}
          </span>

          <div
            aria-label="Activity intensity legend"
            className="ml-auto flex items-center gap-1.5 font-mono text-[10px] leading-4 text-neutral-600 dark:text-neutral-400"
          >
            <span>Less</span>
            <div className="flex items-center gap-1">
              {([0, 1, 2, 3, 4] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  aria-label={`Highlight intensity level ${level}`}
                  aria-pressed={highlightedLevel === level}
                  onMouseEnter={() => setHighlightedLevel(level)}
                  onMouseLeave={() => setHighlightedLevel(null)}
                  onFocus={() => setHighlightedLevel(level)}
                  onBlur={() => setHighlightedLevel(null)}
                  onClick={() =>
                    setHighlightedLevel((prev) =>
                      prev === level ? null : level,
                    )
                  }
                  style={{
                    backgroundColor: ramp[level],
                    borderRadius: `${safeRadius}px`,
                  }}
                  className={cx(
                    'h-2.5 w-2.5 cursor-pointer border p-0 transition-transform duration-150 outline-none motion-reduce:transition-none',
                    level === 0
                      ? 'border-black/[0.08] dark:border-white/[0.1]'
                      : 'border-transparent',
                    highlightedLevel === level && 'scale-125',
                    'focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-1 focus-visible:ring-offset-white',
                    'dark:focus-visible:ring-neutral-100 dark:focus-visible:ring-offset-neutral-950',
                  )}
                />
              ))}
            </div>
            <span>More</span>
          </div>
        </div>
      )}
    </motion.div>
  );
}
