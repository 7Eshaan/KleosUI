'use client';

import React, {
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

export interface ThreadChartPoint {
  /** Optional unique identifier. */
  id?: string;
  /** Date or category label shown when inspecting this point. */
  label: string;
  /** Numeric datum plotted on the primary ridge curve. */
  value: number;
}

export interface ThreadChartProps {
  /** Ordered data series plotted as the smooth ridge and echoed across parallel threads. */
  data: readonly ThreadChartPoint[];
  /** Editorial kicker label shown above the active value. */
  label?: string;
  /** Optional unit suffix appended to the displayed value (e.g. "pts", "ms", "km"). */
  unit?: string;
  /** Controlled inspected data index. */
  activeIndex?: number;
  /** Initial inspected index when uncontrolled. Defaults to the peak datum. */
  defaultActiveIndex?: number;
  /** Fired when scrubbing via hover, drag, touch, or keyboard changes the active point. */
  onActiveIndexChange?: (index: number, point: ThreadChartPoint) => void;
  /** Number of fine parallel flowing thread curves contouring the series (14–44). */
  threadCount?: number;
  /** Warm paper card background color. */
  creamColor?: string;
  /** Primary typography and dark mid-band ink color. */
  inkColor?: string;
  /** Upper ridge cobalt thread color. */
  cobaltColor?: string;
  /** Lower-mid vermilion thread band color. */
  vermilionColor?: string;
  /** Deep base orange thread band color. */
  orangeColor?: string;
  /** Compact proportions for tight gallery tiles. */
  compact?: boolean;
  className?: string;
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

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function formatNumber(val: number): string {
  if (!Number.isFinite(val)) return '0';
  return Math.abs(val) >= 1000
    ? val.toLocaleString('en-US', { maximumFractionDigits: 1 })
    : Number.isInteger(val)
      ? String(val)
      : val.toFixed(1);
}

interface Coord {
  x: number;
  y: number;
}

/**
 * Monotone-safe Catmull-Rom to cubic Bezier path through exact data coordinates.
 * Guarantees the plotted curve passes directly through every actual (x, y) datum.
 */
function buildSmoothPath(points: readonly Coord[]): string {
  const n = points.length;
  if (n === 0) return '';
  if (n === 1) return `M${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;

  const parts: string[] = [
    `M${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`,
  ];

  const tension = 0.22;
  for (let i = 0; i < n - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(n - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = p1.y + (p2.y - p0.y) * tension;
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = p2.y - (p3.y - p1.y) * tension;

    parts.push(
      `C${cp1x.toFixed(2)} ${cp1y.toFixed(2)} ${cp2x.toFixed(2)} ${cp2y.toFixed(2)} ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    );
  }

  return parts.join(' ');
}

function findPeakIndex(data: readonly ThreadChartPoint[]): number {
  if (data.length === 0) return 0;
  let bestIdx = 0;
  let bestVal = -Infinity;
  for (let i = 0; i < data.length; i += 1) {
    if (data[i].value > bestVal) {
      bestVal = data[i].value;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export function ThreadChart({
  data,
  label = 'Activity',
  unit = '',
  activeIndex,
  defaultActiveIndex,
  onActiveIndexChange,
  threadCount = 28,
  creamColor = '#FFF0DC',
  inkColor = '#090910',
  cobaltColor = '#214AFF',
  vermilionColor = '#EB382C',
  orangeColor = '#FF8F2B',
  compact = false,
  className = '',
}: ThreadChartProps) {
  const prefersReducedMotion = useHydratedReducedMotion();
  const titleId = useId();
  const plotRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);

  const safeData = useMemo(
    () =>
      data.length > 0
        ? data
        : [{ id: 'empty', label: '—', value: 0 }],
    [data],
  );

  const maxIndex = Math.max(0, safeData.length - 1);
  const isControlled = activeIndex !== undefined;

  const [uncontrolledIndex, setUncontrolledIndex] = useState(() =>
    clamp(
      defaultActiveIndex !== undefined
        ? defaultActiveIndex
        : findPeakIndex(safeData),
      0,
      maxIndex,
    ),
  );

  const currentIndex = clamp(
    isControlled ? activeIndex : uncontrolledIndex,
    0,
    maxIndex,
  );
  const activePoint = safeData[currentIndex] ?? safeData[0];

  const selectIndex = useCallback(
    (nextRaw: number) => {
      const next = clamp(Math.round(nextRaw), 0, maxIndex);
      if (next === currentIndex) return;
      if (!isControlled) {
        setUncontrolledIndex(next);
      }
      const pt = safeData[next];
      if (pt) {
        onActiveIndexChange?.(next, pt);
      }
    },
    [currentIndex, isControlled, maxIndex, onActiveIndexChange, safeData],
  );

  // Coordinate system for crisp responsive SVG thread topography
  const vbWidth = 420;
  const vbHeight = compact ? 154 : 212;
  const padX = 16;
  const ridgeTopY = 14;
  const ridgeBottomY = compact ? 86 : 114;
  const stackBottomY = vbHeight - 8;
  const count = clamp(Math.round(threadCount), 14, 44);

  const { ridgeCoords, threads } = useMemo(() => {
    let minVal = Infinity;
    let maxVal = -Infinity;
    for (const pt of safeData) {
      if (pt.value < minVal) minVal = pt.value;
      if (pt.value > maxVal) maxVal = pt.value;
    }
    const span = maxVal - minVal || 1;
    const plotW = vbWidth - padX * 2;
    const ridgeSpanY = ridgeBottomY - ridgeTopY;

    const coords: Coord[] = safeData.map((pt, i) => {
      const tx = safeData.length > 1 ? i / (safeData.length - 1) : 0.5;
      const norm = (pt.value - minVal) / span;
      return {
        x: padX + tx * plotW,
        y: ridgeBottomY - norm * ridgeSpanY,
      };
    });

    const builtThreads: Array<{
      key: number;
      d: string;
      stroke: string;
      strokeWidth: number;
      opacity: number;
    }> = [];

    for (let k = 0; k < count; k += 1) {
      const t = count > 1 ? k / (count - 1) : 0;
      // Smoothly flatten contour amplitude as threads descend, while keeping strict uniform separation
      const flatten = Math.pow(t, 1.15) * 0.62;
      const verticalShift = t * (stackBottomY - ridgeBottomY);

      const layerPoints: Coord[] = coords.map((pt, i) => {
        const baselineY = ridgeBottomY + verticalShift;
        const contourY = pt.y + verticalShift;
        const y = contourY * (1 - flatten) + baselineY * flatten;
        // Subtle editorial horizontal phase drift on deeper threads (never touching the exact k=0 ridge)
        const drift =
          k === 0
            ? 0
            : Math.sin(i * 0.55 + t * 2.4) * (1.2 * t);
        return {
          x: pt.x,
          y: clamp(y + drift, 4, vbHeight - 2),
        };
      });

      // Sujin's 4 chromatic depth bands across cobalt -> ink -> vermilion -> orange
      let stroke = cobaltColor;
      if (t >= 0.75) {
        stroke = orangeColor;
      } else if (t >= 0.48) {
        stroke = vermilionColor;
      } else if (t >= 0.24) {
        stroke = inkColor;
      }

      builtThreads.push({
        key: k,
        d: buildSmoothPath(layerPoints),
        stroke,
        strokeWidth: k === 0 ? 1.9 : 1.15,
        opacity: k === 0 ? 1 : Number((0.92 - t * 0.16).toFixed(2)),
      });
    }

    return { ridgeCoords: coords, threads: builtThreads };
  }, [
    cobaltColor,
    count,
    inkColor,
    orangeColor,
    ridgeBottomY,
    safeData,
    stackBottomY,
    vbHeight,
    vermilionColor,
  ]);

  const activeCoord = ridgeCoords[currentIndex] ?? { x: padX, y: ridgeBottomY };

  const indexFromClientX = useCallback(
    (clientX: number): number => {
      const el = plotRef.current;
      if (!el || safeData.length <= 1) return 0;
      const rect = el.getBoundingClientRect();
      const padFrac = padX / vbWidth;
      const leftEdge = rect.left + rect.width * padFrac;
      const usableW = Math.max(1, rect.width * (1 - padFrac * 2));
      const ratio = clamp((clientX - leftEdge) / usableW, 0, 1);
      return Math.round(ratio * (safeData.length - 1));
    },
    [safeData.length],
  );

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      pointerIdRef.current = event.pointerId;
      event.currentTarget.setPointerCapture(event.pointerId);
      selectIndex(indexFromClientX(event.clientX));
    },
    [indexFromClientX, selectIndex],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.pointerType === 'mouse') {
        selectIndex(indexFromClientX(event.clientX));
        return;
      }
      if (pointerIdRef.current === event.pointerId) {
        selectIndex(indexFromClientX(event.clientX));
      }
    },
    [indexFromClientX, selectIndex],
  );

  const handlePointerEnd = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (pointerIdRef.current !== event.pointerId) return;
      pointerIdRef.current = null;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    },
    [],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowUp':
          event.preventDefault();
          selectIndex(currentIndex + 1);
          break;
        case 'ArrowLeft':
        case 'ArrowDown':
          event.preventDefault();
          selectIndex(currentIndex - 1);
          break;
        case 'PageUp':
          event.preventDefault();
          selectIndex(currentIndex + 3);
          break;
        case 'PageDown':
          event.preventDefault();
          selectIndex(currentIndex - 3);
          break;
        case 'Home':
          event.preventDefault();
          selectIndex(0);
          break;
        case 'End':
          event.preventDefault();
          selectIndex(maxIndex);
          break;
        default:
          break;
      }
    },
    [currentIndex, maxIndex, selectIndex],
  );

  const formattedValue = `${formatNumber(activePoint.value)}${unit ? ` ${unit}` : ''}`;
  const firstLabel = safeData[0]?.label ?? '';
  const lastLabel = safeData[safeData.length - 1]?.label ?? '';

  return (
    <section
      aria-labelledby={titleId}
      style={{ backgroundColor: creamColor, color: inkColor }}
      className={`relative flex w-full flex-col overflow-hidden rounded-[24px] border border-black/10 shadow-[0_14px_34px_-16px_rgba(9,9,16,0.22)] dark:border-white/15 dark:shadow-[0_18px_40px_-16px_rgba(0,0,0,0.65)] ${
        compact ? 'max-w-[310px] pt-3.5 pb-2' : 'max-w-[460px] pt-5 pb-3'
      } ${className}`}
    >
      {/* Editorial header: small Activity kicker + bold value & active date */}
      <div
        className={`flex flex-wrap items-end justify-between gap-x-3 gap-y-1 ${
          compact ? 'px-4 pb-1.5' : 'px-5 pb-2.5'
        }`}
      >
        <div className="min-w-0">
          <h3
            id={titleId}
            style={{ color: inkColor }}
            className={`font-medium leading-none tracking-[0.02em] opacity-60 ${
              compact ? 'text-[11px]' : 'text-[12px]'
            }`}
          >
            {label}
          </h3>
          <div
            data-thread-value="true"
            className={`mt-1 truncate font-semibold leading-none tracking-[-0.035em] tabular-nums ${
              compact ? 'text-[22px]' : 'text-[30px]'
            }`}
          >
            {formattedValue}
          </div>
        </div>

        <span
          data-thread-date="true"
          className={`shrink-0 rounded-full border border-black/12 bg-black/[0.04] px-2.5 py-1 font-mono font-medium leading-none tabular-nums ${
            compact ? 'text-[10.5px]' : 'text-[11.5px]'
          }`}
        >
          {activePoint.label}
        </span>
      </div>

      {/* Interactive parallel thread topography plot */}
      <div
        ref={plotRef}
        role="slider"
        tabIndex={0}
        aria-label={`${label} series`}
        aria-valuemin={0}
        aria-valuemax={maxIndex}
        aria-valuenow={currentIndex}
        aria-valuetext={`${activePoint.label}, ${formattedValue}`}
        data-active-index={currentIndex}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onKeyDown={handleKeyDown}
        style={{ touchAction: 'pan-y' }}
        className="relative w-full cursor-crosshair select-none outline-none focus-visible:ring-2 focus-visible:ring-[#214AFF] focus-visible:ring-inset"
      >
        <svg
          viewBox={`0 0 ${vbWidth} ${vbHeight}`}
          className="block h-auto w-full overflow-visible"
          role="presentation"
        >
          {/* Parallel flowing threads drawn deepest-first so upper cobalt ridge stays crisp */}
          <g>
            {[...threads].reverse().map((thread) => (
              <path
                key={thread.key}
                d={thread.d}
                fill="none"
                stroke={thread.stroke}
                strokeWidth={thread.strokeWidth}
                strokeOpacity={thread.opacity}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </g>

          {/* Vertical scrub hairline + contrasting point locked onto exact plotted curve */}
          <g
            data-thread-marker="true"
            style={{
              transition: prefersReducedMotion
                ? 'none'
                : 'opacity 140ms ease',
            }}
          >
            <line
              x1={activeCoord.x}
              y1={4}
              x2={activeCoord.x}
              y2={vbHeight - 4}
              stroke={inkColor}
              strokeOpacity={0.34}
              strokeWidth={1.15}
              strokeDasharray="3 3"
            />
            <circle
              cx={activeCoord.x}
              cy={activeCoord.y}
              r={6.2}
              fill={creamColor}
              stroke={inkColor}
              strokeWidth={2.2}
            />
            <circle
              cx={activeCoord.x}
              cy={activeCoord.y}
              r={2.5}
              fill={vermilionColor}
            />
          </g>
        </svg>

        {!compact && safeData.length > 1 ? (
          <div className="pointer-events-none flex items-center justify-between px-5 pt-1 font-mono text-[10px] opacity-50">
            <span>{firstLabel}</span>
            <span>{lastLabel}</span>
          </div>
        ) : null}
      </div>
    </section>
  );
}
