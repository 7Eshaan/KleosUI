'use client';

import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';

export interface RangeHistogramSliderProps {
  /** Raw distribution of numeric observations used to compute the histogram skyline. */
  data: readonly number[];
  /** Controlled [min, max] selected range. */
  value?: readonly [number, number];
  /** Initial [min, max] selected range when uncontrolled. */
  defaultValue?: readonly [number, number];
  /** Called live while dragging, tapping the rail, or stepping with the keyboard. */
  onValueChange?: (value: [number, number]) => void;
  /** Called once when a pointer drag finishes or a keyboard step commits. */
  onValueCommit?: (value: [number, number]) => void;
  /** Optional explicit lower bound (defaults to the minimum valid datum). */
  min?: number;
  /** Optional explicit upper bound (defaults to the maximum valid datum). */
  max?: number;
  /** Number of histogram columns (4 to 64). */
  bins?: number;
  /** Step increment for non-bin-snapped dragging and keyboard navigation. */
  step?: number;
  /** Minimum separation between thumbs in multiples of step (0 permits touching). */
  minStepsBetweenThumbs?: number;
  /** Snap thumb positions and velocity-aware release settling to histogram bin edges. */
  snapToBins?: boolean;
  /** Formats values for floating guides, axis labels, and aria-valuetext. */
  formatValue?: (value: number) => string;
  /** Accessible names for the lower and upper slider thumbs. */
  thumbLabels?: readonly [string, string];
  /** Accessible group label for the dual range control. */
  ariaLabel?: string;
  /** References an external heading/label element for the slider group. */
  ariaLabelledBy?: string;
  /** Form input name (single string submits two values; tuple names each bound). */
  name?: string | readonly [string, string];
  /** Histogram skyline height in pixels (48 to 200). */
  height?: number;
  /** Displays subtle min/max range axis labels beneath the rail. */
  showLabels?: boolean;
  /** Custom fill and accent color for active bars and rail. Defaults to adaptive monochrome. */
  accentColor?: string;
  /** Disables pointer, keyboard, and form interaction. */
  disabled?: boolean;
  id?: string;
  className?: string;
  style?: React.CSSProperties;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function getRelativeLuminance(color: string | undefined): number | null {
  if (!color) return null;
  const trimmed = color.trim();
  let r: number;
  let g: number;
  let b: number;

  if (trimmed.startsWith('#')) {
    const hex = trimmed.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      r = Number.parseInt(hex[0] + hex[0], 16);
      g = Number.parseInt(hex[1] + hex[1], 16);
      b = Number.parseInt(hex[2] + hex[2], 16);
    } else if (hex.length === 6 || hex.length === 8) {
      r = Number.parseInt(hex.slice(0, 2), 16);
      g = Number.parseInt(hex.slice(2, 4), 16);
      b = Number.parseInt(hex.slice(4, 6), 16);
    } else {
      return null;
    }
  } else {
    const match = trimmed.match(
      /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)/i,
    );
    if (!match) return null;
    r = Number(match[1]);
    g = Number(match[2]);
    b = Number(match[3]);
  }

  if ([r, g, b].some((v) => Number.isNaN(v))) return null;
  const toLinear = (c: number) => {
    const s = clamp(c / 255, 0, 1);
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function isLightColor(color: string | undefined): boolean | null {
  const lum = getRelativeLuminance(color);
  return lum === null ? null : lum > 0.22;
}

function countDecimals(n: number): number {
  if (!Number.isFinite(n)) return 0;
  const s = n.toString().toLowerCase();
  if (s.includes('e-')) {
    const [base, expPart] = s.split('e-');
    const exp = Number.parseInt(expPart ?? '0', 10);
    const dot = base.indexOf('.');
    const frac = dot === -1 ? 0 : base.length - dot - 1;
    return clamp(exp + frac, 0, 10);
  }
  const dot = s.indexOf('.');
  return dot === -1 ? 0 : clamp(s.length - dot - 1, 0, 10);
}

function roundToPrecision(n: number, precision: number): number {
  if (!Number.isFinite(n)) return 0;
  const rounded = Number(n.toFixed(precision));
  return Object.is(rounded, -0) ? 0 : rounded;
}

function snapToStep(
  raw: number,
  min: number,
  max: number,
  step: number,
  precision: number,
): number {
  if (!Number.isFinite(raw)) return roundToPrecision(min, precision);
  const clamped = clamp(raw, min, max);
  const span = max - min;
  if (span <= 0) return roundToPrecision(min, precision);

  const stepIdx = Math.floor((clamped - min) / step);
  const lower = clamp(min + stepIdx * step, min, max);
  const upper = clamp(min + (stepIdx + 1) * step, min, max);

  let best = Math.abs(clamped - upper) < Math.abs(clamped - lower) ? upper : lower;
  if (Math.abs(clamped - max) < Math.abs(clamped - best)) {
    best = max;
  }
  return roundToPrecision(clamp(best, min, max), precision);
}

function snapToNearestEdge(
  raw: number,
  edges: readonly number[],
  boundMin: number,
  boundMax: number,
): number {
  const clamped = clamp(raw, boundMin, boundMax);
  let best = clamped;
  let bestDist = Infinity;

  for (let i = 0; i < edges.length; i += 1) {
    const edge = edges[i];
    if (edge < boundMin - 1e-9 || edge > boundMax + 1e-9) continue;
    const dist = Math.abs(edge - clamped);
    if (dist < bestDist) {
      bestDist = dist;
      best = edge;
    }
  }
  return clamp(best, boundMin, boundMax);
}

function subscribeReducedMotion(callback: () => void): () => void {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return () => {};
  }
  const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (typeof mediaQuery.addEventListener === 'function') {
    mediaQuery.addEventListener('change', callback);
    return () => mediaQuery.removeEventListener('change', callback);
  }
  mediaQuery.addListener(callback);
  return () => mediaQuery.removeListener(callback);
}

function getReducedMotionSnapshot(): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getReducedMotionServerSnapshot(): boolean {
  return false;
}

function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );
}

const DEFAULT_FORMAT = (v: number): string => String(v);
const DEFAULT_THUMB_LABELS: readonly [string, string] = [
  'Minimum value',
  'Maximum value',
];

export function RangeHistogramSlider({
  data,
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  min,
  max,
  bins = 24,
  step,
  minStepsBetweenThumbs = 1,
  snapToBins = false,
  formatValue = DEFAULT_FORMAT,
  thumbLabels = DEFAULT_THUMB_LABELS,
  ariaLabel = 'Range histogram slider',
  ariaLabelledBy,
  name,
  height = 92,
  showLabels = true,
  accentColor,
  disabled = false,
  id,
  className = '',
  style,
}: RangeHistogramSliderProps) {
  const generatedId = useId();
  const baseId = id ?? generatedId;
  const reducedMotion = usePrefersReducedMotion();

  const safeBinCount = clamp(Math.round(Number.isFinite(bins) ? bins : 24), 4, 64);
  const safeHeight = clamp(Math.round(Number.isFinite(height) ? height : 92), 48, 200);

  // Extract valid finite numbers and compute true min/max + histogram counts (including max).
  const histogram = useMemo(() => {
    const valid: number[] = [];
    let inferredMin = Infinity;
    let inferredMax = -Infinity;

    if (Array.isArray(data)) {
      for (let i = 0; i < data.length; i += 1) {
        const item = data[i];
        if (typeof item === 'number' && Number.isFinite(item)) {
          valid.push(item);
          if (item < inferredMin) inferredMin = item;
          if (item > inferredMax) inferredMax = item;
        }
      }
    }

    const hasValidData = valid.length > 0;
    const baseMin = hasValidData ? inferredMin : 0;
    const baseMax = hasValidData ? inferredMax : 100;

    const rawMin = min !== undefined && Number.isFinite(min) ? min : baseMin;
    const rawMax = max !== undefined && Number.isFinite(max) ? max : baseMax;
    const resolvedMin = Math.min(rawMin, rawMax);
    const resolvedMax = Math.max(rawMin, rawMax);
    const span = resolvedMax - resolvedMin;

    const counts = new Array<number>(safeBinCount).fill(0);
    if (hasValidData) {
      if (span > 0) {
        for (let i = 0; i < valid.length; i += 1) {
          const v = valid[i];
          if (v < resolvedMin || v > resolvedMax) continue;
          // Explicitly include resolvedMax in the final bin.
          const rawIdx = Math.floor(((v - resolvedMin) / span) * safeBinCount);
          const idx = clamp(rawIdx, 0, safeBinCount - 1);
          counts[idx] += 1;
        }
      } else {
        let exactMatches = 0;
        for (let i = 0; i < valid.length; i += 1) {
          if (valid[i] === resolvedMin) exactMatches += 1;
        }
        counts[Math.floor(safeBinCount / 2)] = exactMatches;
      }
    }

    let maxCount = 0;
    for (let i = 0; i < counts.length; i += 1) {
      if (counts[i] > maxCount) maxCount = counts[i];
    }

    const inferredStep =
      step !== undefined && Number.isFinite(step) && step > 0
        ? step
        : span > 0 && span < 2
          ? Number((span / 100).toPrecision(1))
          : 1;

    const binWidth = span > 0 ? span / safeBinCount : 0;
    const precision = Math.max(
      countDecimals(resolvedMin),
      countDecimals(resolvedMax),
      countDecimals(inferredStep),
      snapToBins && binWidth > 0 ? Math.min(4, countDecimals(Number(binWidth.toFixed(4)))) : 0,
    );

    const edges: number[] = [];
    for (let i = 0; i <= safeBinCount; i += 1) {
      if (i === 0) edges.push(roundToPrecision(resolvedMin, precision));
      else if (i === safeBinCount) edges.push(roundToPrecision(resolvedMax, precision));
      else edges.push(roundToPrecision(resolvedMin + (i / safeBinCount) * span, precision));
    }

    // Compute relative heights (0..1) preserving true distribution proportions.
    const barHeights = counts.map((count) => {
      if (!hasValidData || maxCount === 0) return 0.08;
      if (count === 0) return 0.04;
      return 0.1 + (count / maxCount) * 0.9;
    });

    return {
      hasValidData,
      resolvedMin: roundToPrecision(resolvedMin, precision),
      resolvedMax: roundToPrecision(resolvedMax, precision),
      span,
      step: inferredStep,
      precision,
      counts,
      barHeights,
      edges,
      maxCount,
    };
  }, [data, max, min, safeBinCount, snapToBins, step]);

  const {
    hasValidData,
    resolvedMin,
    resolvedMax,
    span,
    step: safeStep,
    precision,
    barHeights,
    edges,
  } = histogram;

  const safeMinSteps = clamp(
    Math.round(Number.isFinite(minStepsBetweenThumbs) ? minStepsBetweenThumbs : 1),
    0,
    100000,
  );
  const minGap = useMemo(() => {
    if (span <= 0) return 0;
    const rawGap = safeMinSteps * safeStep;
    return Math.min(span, Math.max(0, roundToPrecision(rawGap, precision)));
  }, [precision, safeMinSteps, safeStep, span]);

  const largeStep = useMemo(() => {
    if (span <= 0) return safeStep;
    const tenSteps = safeStep * 10;
    const tenthSpan = span * 0.1;
    const chosen = Math.min(span, Math.max(safeStep, Math.min(tenSteps, Math.max(safeStep * 2, tenthSpan))));
    const aligned = Math.max(1, Math.round(chosen / safeStep)) * safeStep;
    return roundToPrecision(aligned, precision);
  }, [precision, safeStep, span]);

  const quantizeBound = useCallback(
    (raw: number, boundMin: number, boundMax: number): number => {
      if (span <= 0) return resolvedMin;
      if (snapToBins) {
        return roundToPrecision(
          snapToNearestEdge(raw, edges, boundMin, boundMax),
          precision,
        );
      }
      const snapped = snapToStep(raw, resolvedMin, resolvedMax, safeStep, precision);
      return roundToPrecision(clamp(snapped, boundMin, boundMax), precision);
    },
    [edges, precision, resolvedMax, resolvedMin, safeStep, snapToBins, span],
  );

  const normalizePair = useCallback(
    (pair: readonly [number, number] | undefined): [number, number] => {
      if (!pair || !Array.isArray(pair) || pair.length < 2) {
        return [resolvedMin, resolvedMax];
      }
      const rawA = Number.isFinite(pair[0]) ? pair[0] : resolvedMin;
      const rawB = Number.isFinite(pair[1]) ? pair[1] : resolvedMax;
      const loRaw = Math.min(rawA, rawB);
      const hiRaw = Math.max(rawA, rawB);

      let lo = quantizeBound(loRaw, resolvedMin, resolvedMax);
      let hi = quantizeBound(hiRaw, resolvedMin, resolvedMax);

      if (hi - lo < minGap) {
        hi = quantizeBound(lo + minGap, lo, resolvedMax);
        if (hi - lo < minGap) {
          lo = quantizeBound(hi - minGap, resolvedMin, hi);
        }
      }
      if (lo > hi) lo = hi;
      return [roundToPrecision(lo, precision), roundToPrecision(hi, precision)];
    },
    [minGap, precision, quantizeBound, resolvedMax, resolvedMin],
  );

  const isControlled = value !== undefined;
  const initialRange = useMemo(
    () => normalizePair(defaultValue ?? [resolvedMin, resolvedMax]),
    [defaultValue, normalizePair, resolvedMax, resolvedMin],
  );

  const [uncontrolledRange, setUncontrolledRange] = useState<[number, number]>(initialRange);

  const currentRange: [number, number] = isControlled
    ? normalizePair(value)
    : normalizePair(uncontrolledRange);

  const [currentLow, currentHigh] = currentRange;

  const valueToPct = useCallback(
    (v: number): number => {
      if (span <= 0) return 0;
      return clamp(((v - resolvedMin) / span) * 100, 0, 100);
    },
    [resolvedMin, span],
  );

  const lowPctTarget = span > 0 ? valueToPct(currentLow) : 0;
  const highPctTarget = span > 0 ? valueToPct(currentHigh) : 100;

  const [activeThumb, setActiveThumb] = useState<0 | 1 | null>(null);
  const [focusedThumb, setFocusedThumb] = useState<0 | 1 | null>(null);
  const [lastInteractedThumb, setLastInteractedThumb] = useState<0 | 1>(1);

  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);
  const lowThumbRef = useRef<HTMLDivElement | null>(null);
  const highThumbRef = useRef<HTMLDivElement | null>(null);

  const lowPctMV = useMotionValue<number>(lowPctTarget);
  const highPctMV = useMotionValue<number>(highPctTarget);
  const lowOvershootMV = useMotionValue<number>(0);
  const highOvershootMV = useMotionValue<number>(0);

  const lowScaleTarget = useMotionValue<number>(1);
  const highScaleTarget = useMotionValue<number>(1);
  const lowScale = useSpring(lowScaleTarget, { stiffness: 500, damping: 30, mass: 0.5 });
  const highScale = useSpring(highScaleTarget, { stiffness: 500, damping: 30, mass: 0.5 });

  const trackWidthRef = useRef<number>(280);
  const activePointerIdRef = useRef<number | null>(null);
  const dragThumbRef = useRef<0 | 1 | null>(null);
  const pendingOverlapRef = useRef<{ startX: number } | null>(null);
  const dragStartRangeRef = useRef<[number, number]>(currentRange);
  const lastEmittedRef = useRef<[number, number]>(currentRange);
  const lastRequestedRef = useRef<[number, number]>(currentRange);
  const dragChangedRef = useRef<boolean>(false);

  const velocitySamplesRef = useRef<Array<{ pct: number; t: number }>>([]);
  const pendingSettleVelocityRef = useRef<{ thumb: 0 | 1; velocity: number } | null>(null);
  const lowAnimRef = useRef<ReturnType<typeof animate> | null>(null);
  const highAnimRef = useRef<ReturnType<typeof animate> | null>(null);
  const lowOverAnimRef = useRef<ReturnType<typeof animate> | null>(null);
  const highOverAnimRef = useRef<ReturnType<typeof animate> | null>(null);

  const stopAnim = useCallback((ref: React.MutableRefObject<ReturnType<typeof animate> | null>) => {
    if (ref.current) {
      ref.current.stop();
      ref.current = null;
    }
  }, []);

  useLayoutEffect(() => {
    const el = railRef.current;
    if (!el) return;
    const update = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 0) trackWidthRef.current = w;
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Sync controlled/uncontrolled target values into MotionValues.
  useEffect(() => {
    lastEmittedRef.current = [currentLow, currentHigh];

    if (dragThumbRef.current !== 0) {
      stopAnim(lowAnimRef);
      const settleVel =
        pendingSettleVelocityRef.current?.thumb === 0
          ? pendingSettleVelocityRef.current.velocity
          : undefined;
      if (settleVel !== undefined) pendingSettleVelocityRef.current = null;

      if (reducedMotion) {
        lowPctMV.set(lowPctTarget);
      } else {
        lowAnimRef.current = animate(lowPctMV, lowPctTarget, {
          type: 'spring',
          stiffness: 430,
          damping: settleVel !== undefined ? 31 : 34,
          mass: 0.65,
          ...(settleVel !== undefined ? { velocity: settleVel } : {}),
        });
      }
    } else if (!snapToBins || reducedMotion) {
      lowPctMV.set(lowPctTarget);
    }

    if (dragThumbRef.current !== 1) {
      stopAnim(highAnimRef);
      const settleVel =
        pendingSettleVelocityRef.current?.thumb === 1
          ? pendingSettleVelocityRef.current.velocity
          : undefined;
      if (settleVel !== undefined) pendingSettleVelocityRef.current = null;

      if (reducedMotion) {
        highPctMV.set(highPctTarget);
      } else {
        highAnimRef.current = animate(highPctMV, highPctTarget, {
          type: 'spring',
          stiffness: 430,
          damping: settleVel !== undefined ? 31 : 34,
          mass: 0.65,
          ...(settleVel !== undefined ? { velocity: settleVel } : {}),
        });
      }
    } else if (!snapToBins || reducedMotion) {
      highPctMV.set(highPctTarget);
    }
  }, [
    currentHigh,
    currentLow,
    highPctMV,
    highPctTarget,
    lowPctMV,
    lowPctTarget,
    reducedMotion,
    snapToBins,
    stopAnim,
  ]);

  // Thumb swell state
  useEffect(() => {
    const loS = disabled || reducedMotion ? 1 : activeThumb === 0 ? 1.15 : focusedThumb === 0 ? 1.06 : 1;
    const hiS = disabled || reducedMotion ? 1 : activeThumb === 1 ? 1.15 : focusedThumb === 1 ? 1.06 : 1;
    lowScaleTarget.set(loS);
    highScaleTarget.set(hiS);
    if (reducedMotion) {
      lowScale.jump(loS);
      highScale.jump(hiS);
    }
  }, [activeThumb, disabled, focusedThumb, highScale, highScaleTarget, lowScale, lowScaleTarget, reducedMotion]);

  // Reset drag cleanly if disabled turns on mid-gesture.
  useEffect(() => {
    if (!disabled) return;
    activePointerIdRef.current = null;
    dragThumbRef.current = null;
    pendingOverlapRef.current = null;
    setActiveThumb(null);
    stopAnim(lowOverAnimRef);
    stopAnim(highOverAnimRef);
    lowOvershootMV.set(0);
    highOvershootMV.set(0);
  }, [disabled, highOvershootMV, lowOvershootMV, stopAnim]);

  useEffect(() => {
    return () => {
      stopAnim(lowAnimRef);
      stopAnim(highAnimRef);
      stopAnim(lowOverAnimRef);
      stopAnim(highOverAnimRef);
    };
  }, [stopAnim]);

  // Clipped active skyline and rail geometry driven directly by MotionValues.
  const skylineClipPath = useTransform([lowPctMV, highPctMV], (values: number[]) => {
    const lo = clamp(values[0] ?? 0, 0, 100);
    const hi = clamp(values[1] ?? 100, lo, 100);
    return `inset(0 ${(100 - hi).toFixed(3)}% 0 ${lo.toFixed(3)}%)`;
  });

  const activeRailLeft = useTransform(lowPctMV, (p: number) => `${clamp(p, 0, 100)}%`);
  const activeRailWidth = useTransform([lowPctMV, highPctMV], (values: number[]) => {
    const lo = clamp(values[0] ?? 0, 0, 100);
    const hi = clamp(values[1] ?? 100, lo, 100);
    return `${Math.max(0, hi - lo)}%`;
  });

  const lowLeftStyle = useTransform(lowPctMV, (p: number) => `${clamp(p, 0, 100)}%`);
  const highLeftStyle = useTransform(highPctMV, (p: number) => `${clamp(p, 0, 100)}%`);

  const emitRange = useCallback(
    (next: [number, number]) => {
      lastRequestedRef.current = next;
      const [prevLo, prevHi] = lastEmittedRef.current;
      if (next[0] !== prevLo || next[1] !== prevHi) {
        dragChangedRef.current = true;
        lastEmittedRef.current = next;
        if (!isControlled) {
          setUncontrolledRange(next);
        }
        onValueChange?.(next);
      }
    },
    [isControlled, onValueChange],
  );

  const computeVelocityPctPerSec = useCallback((): number => {
    const samples = velocitySamplesRef.current;
    if (samples.length < 2) return 0;
    const latest = samples[samples.length - 1];
    let earliest = samples[0];
    for (let i = samples.length - 2; i >= 0; i -= 1) {
      if (latest.t - samples[i].t <= 85) {
        earliest = samples[i];
      } else {
        break;
      }
    }
    const dtSec = (latest.t - earliest.t) / 1000;
    if (dtSec < 0.006) return 0;
    return clamp((latest.pct - earliest.pct) / dtSec, -480, 480);
  }, []);

  const recordVelocitySample = useCallback((pct: number) => {
    const now = performance.now();
    const samples = velocitySamplesRef.current;
    samples.push({ pct, t: now });
    if (samples.length > 6) {
      samples.shift();
    }
  }, []);

  const getThumbBounds = useCallback(
    (thumb: 0 | 1): [number, number] => {
      const refRange = isControlled
        ? ([currentLow, currentHigh] as const)
        : lastEmittedRef.current;
      if (thumb === 0) {
        const hi = refRange[1];
        return [resolvedMin, Math.max(resolvedMin, roundToPrecision(hi - minGap, precision))];
      }
      const lo = refRange[0];
      return [Math.min(resolvedMax, roundToPrecision(lo + minGap, precision)), resolvedMax];
    },
    [currentHigh, currentLow, isControlled, minGap, precision, resolvedMax, resolvedMin],
  );

  const updateDraggedThumb = useCallback(
    (thumb: 0 | 1, clientX: number, rect: DOMRect) => {
      const width = Math.max(1, rect.width);
      trackWidthRef.current = width;
      const rawPct = ((clientX - rect.left) / width) * 100;
      const [boundMin, boundMax] = getThumbBounds(thumb);
      const boundMinPct = valueToPct(boundMin);
      const boundMaxPct = valueToPct(boundMax);

      // Subtle elastic overshoot at outer bounds and soft cushion at collision boundary.
      const overMV = thumb === 0 ? lowOvershootMV : highOvershootMV;
      const overAnimRef = thumb === 0 ? lowOverAnimRef : highOverAnimRef;
      stopAnim(overAnimRef);

      if (!reducedMotion && (rawPct < boundMinPct || rawPct > boundMaxPct)) {
        const isOuterEdge =
          (thumb === 0 && rawPct < boundMinPct) ||
          (thumb === 1 && rawPct > boundMaxPct);
        const maxOverPx = isOuterEdge ? 10 : 4;
        const deltaPx =
          rawPct < boundMinPct
            ? ((rawPct - boundMinPct) / 100) * width
            : ((rawPct - boundMaxPct) / 100) * width;
        const overPx =
          Math.sign(deltaPx) *
          maxOverPx *
          Math.tanh((Math.abs(deltaPx) * 0.35) / maxOverPx);
        overMV.set(overPx);
      } else {
        overMV.set(0);
      }

      const clampedPct = clamp(rawPct, boundMinPct, boundMaxPct);
      recordVelocitySample(clampedPct);

      const rawValue = span > 0 ? resolvedMin + (clampedPct / 100) * span : resolvedMin;
      const quantized = quantizeBound(rawValue, boundMin, boundMax);

      // During bin-snapped drag, blend visual thumb smoothly toward the quantized bin edge
      // so the handle feels magnetically guided before settling with velocity on release.
      const targetMV = thumb === 0 ? lowPctMV : highPctMV;
      const targetAnimRef = thumb === 0 ? lowAnimRef : highAnimRef;
      stopAnim(targetAnimRef);

      if (snapToBins && !reducedMotion && span > 0) {
        const edgePct = valueToPct(quantized);
        const guidedPct = edgePct + (clampedPct - edgePct) * 0.32;
        targetMV.set(clamp(guidedPct, boundMinPct, boundMaxPct));
      } else if (!isControlled) {
        targetMV.set(valueToPct(quantized));
      }

      const nextRange: [number, number] =
        thumb === 0
          ? [quantized, lastEmittedRef.current[1]]
          : [lastEmittedRef.current[0], quantized];
      emitRange(nextRange);
    },
    [
      emitRange,
      getThumbBounds,
      highOvershootMV,
      highPctMV,
      isControlled,
      lowOvershootMV,
      lowPctMV,
      quantizeBound,
      recordVelocitySample,
      reducedMotion,
      resolvedMin,
      snapToBins,
      span,
      stopAnim,
      valueToPct,
    ],
  );

  const settleThumbOnRelease = useCallback(
    (shouldCommit: boolean) => {
      const thumb = dragThumbRef.current;
      const vxPct = computeVelocityPctPerSec();

      activePointerIdRef.current = null;
      dragThumbRef.current = null;
      pendingOverlapRef.current = null;
      velocitySamplesRef.current = [];
      setActiveThumb(null);

      // Recover any elastic overshoot smoothly.
      for (const [mv, ref] of [
        [lowOvershootMV, lowOverAnimRef],
        [highOvershootMV, highOverAnimRef],
      ] as const) {
        stopAnim(ref);
        if (reducedMotion || Math.abs(mv.get()) < 0.05) {
          mv.set(0);
        } else {
          ref.current = animate(mv, 0, {
            type: 'spring',
            stiffness: 460,
            damping: 26,
            mass: 0.6,
          });
        }
      }

      if (thumb !== null && shouldCommit) {
        let finalRange: [number, number] = lastRequestedRef.current;

        // Velocity-aware settling to nearby bin edges when snapToBins is enabled.
        if (snapToBins && span > 0) {
          const [boundMin, boundMax] = getThumbBounds(thumb);
          const currentMvPct = (thumb === 0 ? lowPctMV : highPctMV).get();
          const binStepPct = 100 / safeBinCount;
          const projectedPct = clamp(
            currentMvPct + clamp(vxPct * 0.055, -binStepPct * 0.9, binStepPct * 0.9),
            valueToPct(boundMin),
            valueToPct(boundMax),
          );
          const projectedVal = resolvedMin + (projectedPct / 100) * span;
          const settledVal = quantizeBound(projectedVal, boundMin, boundMax);

          finalRange =
            thumb === 0
              ? [settledVal, lastRequestedRef.current[1]]
              : [lastRequestedRef.current[0], settledVal];
          emitRange(finalRange);

          const mv = thumb === 0 ? lowPctMV : highPctMV;
          const animRef = thumb === 0 ? lowAnimRef : highAnimRef;
          const clampedVel = clamp(vxPct, -360, 360);
          pendingSettleVelocityRef.current = { thumb, velocity: clampedVel };
          const targetPct = isControlled
            ? valueToPct(thumb === 0 ? currentLow : currentHigh)
            : valueToPct(settledVal);

          stopAnim(animRef);
          if (reducedMotion) {
            mv.set(targetPct);
          } else {
            animRef.current = animate(mv, targetPct, {
              type: 'spring',
              stiffness: 430,
              damping: 31,
              mass: 0.65,
              velocity: clampedVel,
            });
          }
        } else if (!reducedMotion) {
          const mv = thumb === 0 ? lowPctMV : highPctMV;
          const animRef = thumb === 0 ? lowAnimRef : highAnimRef;
          const clampedVel = clamp(vxPct * 0.35, -240, 240);
          pendingSettleVelocityRef.current = { thumb, velocity: clampedVel };
          const targetPct = valueToPct(
            isControlled
              ? thumb === 0
                ? currentLow
                : currentHigh
              : finalRange[thumb],
          );
          stopAnim(animRef);
          animRef.current = animate(mv, targetPct, {
            type: 'spring',
            stiffness: 440,
            damping: 33,
            mass: 0.6,
            velocity: clampedVel,
          });
        }

        const [startLo, startHi] = dragStartRangeRef.current;
        if (
          dragChangedRef.current ||
          finalRange[0] !== startLo ||
          finalRange[1] !== startHi
        ) {
          onValueCommit?.(finalRange);
        }
      } else if (thumb !== null) {
        // Cancelled drag: settle visual back to committed state.
        const mv = thumb === 0 ? lowPctMV : highPctMV;
        const animRef = thumb === 0 ? lowAnimRef : highAnimRef;
        stopAnim(animRef);
        const targetPct = thumb === 0 ? lowPctTarget : highPctTarget;
        if (reducedMotion) {
          mv.set(targetPct);
        } else {
          animRef.current = animate(mv, targetPct, {
            type: 'spring',
            stiffness: 420,
            damping: 32,
          });
        }
      }

      lastEmittedRef.current = [currentLow, currentHigh];
      dragChangedRef.current = false;
    },
    [
      computeVelocityPctPerSec,
      currentHigh,
      currentLow,
      emitRange,
      getThumbBounds,
      highOvershootMV,
      highPctMV,
      highPctTarget,
      isControlled,
      lowOvershootMV,
      lowPctMV,
      lowPctTarget,
      onValueCommit,
      quantizeBound,
      reducedMotion,
      resolvedMin,
      safeBinCount,
      snapToBins,
      span,
      stopAnim,
      valueToPct,
    ],
  );

  const chooseThumbForRailClick = useCallback(
    (clickedVal: number): 0 | 1 => {
      if (currentLow === currentHigh) {
        if (clickedVal < currentLow) return 0;
        if (clickedVal > currentHigh) return 1;
        return currentLow > resolvedMin && currentHigh >= resolvedMax ? 0 : 1;
      }
      const distLow = Math.abs(clickedVal - currentLow);
      const distHigh = Math.abs(clickedVal - currentHigh);
      if (Math.abs(distLow - distHigh) < 1e-9) {
        return clickedVal <= (currentLow + currentHigh) * 0.5 ? 0 : 1;
      }
      return distLow < distHigh ? 0 : 1;
    },
    [currentHigh, currentLow, resolvedMax, resolvedMin],
  );

  const beginPointerGesture = useCallback(
    (
      event: React.PointerEvent<HTMLElement>,
      explicitThumb: 0 | 1 | null,
      captureEl: HTMLElement,
    ) => {
      if (disabled) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if (activePointerIdRef.current !== null) return;

      const rail = railRef.current;
      if (!rail) return;

      if (event.pointerType === 'mouse') {
        event.preventDefault();
      }

      const rect = rail.getBoundingClientRect();
      if (rect.width > 0) trackWidthRef.current = rect.width;

      activePointerIdRef.current = event.pointerId;
      dragStartRangeRef.current = [currentLow, currentHigh];
      lastEmittedRef.current = [currentLow, currentHigh];
      lastRequestedRef.current = [currentLow, currentHigh];
      dragChangedRef.current = false;
      velocitySamplesRef.current = [];

      try {
        captureEl.setPointerCapture(event.pointerId);
      } catch {
        // Ignore if capture is unsupported.
      }

      // If both thumbs overlap and user grabbed directly on a thumb, resolve direction on move.
      if (explicitThumb !== null && currentLow === currentHigh) {
        if (currentLow <= resolvedMin) {
          dragThumbRef.current = 1;
          setActiveThumb(1);
          setLastInteractedThumb(1);
          highThumbRef.current?.focus({ preventScroll: true });
        } else if (currentHigh >= resolvedMax) {
          dragThumbRef.current = 0;
          setActiveThumb(0);
          setLastInteractedThumb(0);
          lowThumbRef.current?.focus({ preventScroll: true });
        } else {
          dragThumbRef.current = null;
          pendingOverlapRef.current = { startX: event.clientX };
          setActiveThumb(explicitThumb);
          setLastInteractedThumb(explicitThumb);
          (explicitThumb === 0 ? lowThumbRef : highThumbRef).current?.focus({
            preventScroll: true,
          });
        }
        return;
      }

      let chosen: 0 | 1;
      if (explicitThumb !== null) {
        chosen = explicitThumb;
      } else {
        const rawPct = clamp(((event.clientX - rect.left) / Math.max(1, rect.width)) * 100, 0, 100);
        const clickedVal = span > 0 ? resolvedMin + (rawPct / 100) * span : resolvedMin;
        chosen = chooseThumbForRailClick(clickedVal);
      }

      dragThumbRef.current = chosen;
      setActiveThumb(chosen);
      setLastInteractedThumb(chosen);
      (chosen === 0 ? lowThumbRef : highThumbRef).current?.focus({
        preventScroll: true,
      });

      if (explicitThumb === null) {
        updateDraggedThumb(chosen, event.clientX, rect);
      } else {
        recordVelocitySample(chosen === 0 ? lowPctMV.get() : highPctMV.get());
      }
    },
    [
      chooseThumbForRailClick,
      currentHigh,
      currentLow,
      disabled,
      highPctMV,
      lowPctMV,
      recordVelocitySample,
      resolvedMax,
      resolvedMin,
      span,
      updateDraggedThumb,
    ],
  );

  const handleSurfacePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      beginPointerGesture(event, null, event.currentTarget);
    },
    [beginPointerGesture],
  );

  const handleThumbPointerDown = useCallback(
    (thumb: 0 | 1) => (event: React.PointerEvent<HTMLDivElement>) => {
      event.stopPropagation();
      const surface = surfaceRef.current;
      if (!surface) return;
      beginPointerGesture(event, thumb, surface);
    },
    [beginPointerGesture],
  );

  const handleSurfacePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (disabled || activePointerIdRef.current !== event.pointerId) return;
      const rail = railRef.current;
      if (!rail) return;

      if (dragThumbRef.current === null && pendingOverlapRef.current) {
        const dx = event.clientX - pendingOverlapRef.current.startX;
        if (Math.abs(dx) < 2) return;
        const chosen: 0 | 1 = dx < 0 ? 0 : 1;
        dragThumbRef.current = chosen;
        pendingOverlapRef.current = null;
        setActiveThumb(chosen);
        setLastInteractedThumb(chosen);
        (chosen === 0 ? lowThumbRef : highThumbRef).current?.focus({
          preventScroll: true,
        });
      }

      if (dragThumbRef.current === null) return;
      updateDraggedThumb(
        dragThumbRef.current,
        event.clientX,
        rail.getBoundingClientRect(),
      );
    },
    [disabled, updateDraggedThumb],
  );

  const handleSurfacePointerUp = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (activePointerIdRef.current !== event.pointerId) return;
      const el = event.currentTarget;
      settleThumbOnRelease(true);
      try {
        if (el.hasPointerCapture?.(event.pointerId)) {
          el.releasePointerCapture(event.pointerId);
        }
      } catch {
        // Already released.
      }
    },
    [settleThumbOnRelease],
  );

  const handleSurfacePointerCancel = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (activePointerIdRef.current !== event.pointerId) return;
      const el = event.currentTarget;
      settleThumbOnRelease(false);
      try {
        if (el.hasPointerCapture?.(event.pointerId)) {
          el.releasePointerCapture(event.pointerId);
        }
      } catch {
        // Already released.
      }
    },
    [settleThumbOnRelease],
  );

  const handleSurfaceLostPointerCapture = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (activePointerIdRef.current !== event.pointerId) return;
      settleThumbOnRelease(false);
    },
    [settleThumbOnRelease],
  );

  const stepThumbByKeyboard = useCallback(
    (thumb: 0 | 1, event: React.KeyboardEvent<HTMLDivElement>) => {
      if (disabled) return;
      const [boundMin, boundMax] = getThumbBounds(thumb);
      const currentVal = thumb === 0 ? currentLow : currentHigh;

      let nextVal: number | null = null;

      if (snapToBins && span > 0) {
        // Find current nearest edge index
        let curIdx = 0;
        let bestDist = Infinity;
        for (let i = 0; i < edges.length; i += 1) {
          const d = Math.abs(edges[i] - currentVal);
          if (d < bestDist) {
            bestDist = d;
            curIdx = i;
          }
        }
        const edgeStep = event.shiftKey ? Math.max(2, Math.round(safeBinCount / 6)) : 1;
        const pageEdgeStep = Math.max(2, Math.round(safeBinCount / 5));

        switch (event.key) {
          case 'ArrowRight':
          case 'ArrowUp':
            nextVal = edges[clamp(curIdx + edgeStep, 0, edges.length - 1)];
            break;
          case 'ArrowLeft':
          case 'ArrowDown':
            nextVal = edges[clamp(curIdx - edgeStep, 0, edges.length - 1)];
            break;
          case 'PageUp':
            nextVal = edges[clamp(curIdx + pageEdgeStep, 0, edges.length - 1)];
            break;
          case 'PageDown':
            nextVal = edges[clamp(curIdx - pageEdgeStep, 0, edges.length - 1)];
            break;
          case 'Home':
            nextVal = boundMin;
            break;
          case 'End':
            nextVal = boundMax;
            break;
          default:
            return;
        }
        nextVal = quantizeBound(nextVal, boundMin, boundMax);
      } else {
        const delta = event.shiftKey ? largeStep : safeStep;
        switch (event.key) {
          case 'ArrowRight':
          case 'ArrowUp':
            nextVal = quantizeBound(currentVal + delta, boundMin, boundMax);
            break;
          case 'ArrowLeft':
          case 'ArrowDown':
            nextVal = quantizeBound(currentVal - delta, boundMin, boundMax);
            break;
          case 'PageUp':
            nextVal = quantizeBound(currentVal + largeStep, boundMin, boundMax);
            break;
          case 'PageDown':
            nextVal = quantizeBound(currentVal - largeStep, boundMin, boundMax);
            break;
          case 'Home':
            nextVal = boundMin;
            break;
          case 'End':
            nextVal = boundMax;
            break;
          default:
            return;
        }
      }

      event.preventDefault();
      if (nextVal === null || nextVal === currentVal) return;

      setLastInteractedThumb(thumb);
      lastEmittedRef.current = [currentLow, currentHigh];
      const nextRange: [number, number] =
        thumb === 0 ? [nextVal, currentHigh] : [currentLow, nextVal];
      emitRange(nextRange);
      onValueCommit?.(nextRange);
      lastEmittedRef.current = [currentLow, currentHigh];
    },
    [
      currentHigh,
      currentLow,
      disabled,
      edges,
      emitRange,
      getThumbBounds,
      largeStep,
      onValueCommit,
      quantizeBound,
      safeBinCount,
      safeStep,
      snapToBins,
      span,
    ],
  );

  const lowBoundMax = Math.max(resolvedMin, roundToPrecision(currentHigh - minGap, precision));
  const highBoundMin = Math.min(resolvedMax, roundToPrecision(currentLow + minGap, precision));

  const lowFormatted = formatValue(currentLow);
  const highFormatted = formatValue(currentHigh);
  const minAxisLabel = formatValue(resolvedMin);
  const maxAxisLabel = formatValue(resolvedMax);

  const lowLabel = thumbLabels[0] || DEFAULT_THUMB_LABELS[0];
  const highLabel = thumbLabels[1] || DEFAULT_THUMB_LABELS[1];

  const lowZIndex =
    activeThumb === 0
      ? 'z-30'
      : activeThumb === 1
        ? 'z-20'
        : currentLow === currentHigh && currentHigh >= resolvedMax
          ? 'z-30'
          : lastInteractedThumb === 0
            ? 'z-30'
            : 'z-20';
  const highZIndex = lowZIndex === 'z-30' ? 'z-20' : 'z-30';

  const lowName = Array.isArray(name) ? name[0] : name;
  const highName = Array.isArray(name) ? name[1] : name;

  const showGuideLow = activeThumb === 0 || focusedThumb === 0;
  const showGuideHigh = activeThumb === 1 || focusedThumb === 1;
  const hasCustomAccent = Boolean(accentColor?.trim());
  const customAccentIsLight = isLightColor(accentColor);

  const thumbShellClass = (isActiveThumb: boolean): string => {
    if (hasCustomAccent) {
      if (customAccentIsLight) {
        return isActiveThumb
          ? 'border-white/55 bg-gradient-to-b from-neutral-800 via-neutral-900 to-neutral-950 shadow-[0_6px_16px_-2px_rgba(0,0,0,0.45),0_2px_4px_rgba(0,0,0,0.3),inset_0_1px_1px_rgba(255,255,255,0.2)]'
          : 'border-white/30 bg-gradient-to-b from-neutral-800 via-neutral-900 to-neutral-950 shadow-[0_3px_10px_-1px_rgba(0,0,0,0.35),inset_0_1px_1px_rgba(255,255,255,0.18)]';
      }
      return isActiveThumb
        ? 'border-black/45 bg-gradient-to-b from-white via-neutral-50 to-neutral-200 shadow-[0_6px_14px_-2px_rgba(0,0,0,0.28),0_2px_4px_rgba(0,0,0,0.14),inset_0_1.5px_1px_rgba(255,255,255,0.95)]'
        : 'border-black/20 bg-gradient-to-b from-white via-neutral-50 to-neutral-200 shadow-[0_3px_8px_-1px_rgba(0,0,0,0.2),0_1px_2px_rgba(0,0,0,0.12),inset_0_1.5px_1px_rgba(255,255,255,0.95)]';
    }
    return isActiveThumb
      ? 'border-neutral-950/60 bg-gradient-to-b from-white via-neutral-50 to-neutral-200 shadow-[0_6px_14px_-2px_rgba(0,0,0,0.28),0_2px_4px_rgba(0,0,0,0.14),inset_0_1.5px_1px_rgba(255,255,255,0.95)] dark:border-white/70 dark:from-neutral-800 dark:via-neutral-900 dark:to-neutral-950 dark:shadow-[0_6px_16px_-2px_rgba(0,0,0,0.7),inset_0_1px_1px_rgba(255,255,255,0.22)]'
      : 'border-black/20 bg-gradient-to-b from-white via-neutral-50 to-neutral-200 shadow-[0_3px_8px_-1px_rgba(0,0,0,0.2),0_1px_2px_rgba(0,0,0,0.12),inset_0_1.5px_1px_rgba(255,255,255,0.95)] dark:border-white/35 dark:from-neutral-800 dark:via-neutral-900 dark:to-neutral-950 dark:shadow-[0_4px_12px_-2px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.18)]';
  };

  return (
    <div
      role="group"
      aria-label={ariaLabelledBy ? undefined : ariaLabel}
      aria-labelledby={ariaLabelledBy}
      data-disabled={disabled ? '' : undefined}
      className={`relative w-full select-none ${disabled ? 'opacity-55' : ''} ${className}`}
      style={style}
    >
      {lowName ? (
        <input
          type="hidden"
          name={lowName}
          value={String(currentLow)}
          disabled={disabled}
        />
      ) : null}
      {highName ? (
        <input
          type="hidden"
          name={highName}
          value={String(currentHigh)}
          disabled={disabled}
        />
      ) : null}

      {/* Unified interactive histogram + rail surface with pan-y so page scrolling is preserved */}
      <div
        ref={surfaceRef}
        onPointerDown={handleSurfacePointerDown}
        onPointerMove={handleSurfacePointerMove}
        onPointerUp={handleSurfacePointerUp}
        onPointerCancel={handleSurfacePointerCancel}
        onLostPointerCapture={handleSurfaceLostPointerCapture}
        className={`relative w-full touch-pan-y pt-7 ${
          disabled ? 'cursor-not-allowed' : 'cursor-pointer'
        }`}
      >
        {/* Histogram asymmetric skyline */}
        <div
          aria-hidden="true"
          style={{ height: safeHeight }}
          className="relative w-full"
        >
          {/* Base layer: neutral monochrome skyline outside selected range */}
          <div className="flex h-full w-full items-end gap-[2.5px]">
            {barHeights.map((ratio, idx) => (
              <div
                key={idx}
                style={{ height: `${(ratio * 100).toFixed(2)}%` }}
                className={`flex-1 rounded-t-[3px] transition-[height] duration-300 ${
                  hasValidData
                    ? 'bg-neutral-200 dark:bg-neutral-800'
                    : 'bg-neutral-200/70 dark:bg-neutral-800/70'
                }`}
              />
            ))}
          </div>

          {/* Active skyline clipped precisely to both thumb handles */}
          <motion.div
            style={{ clipPath: skylineClipPath }}
            className="pointer-events-none absolute inset-0 flex h-full w-full items-end gap-[2.5px]"
          >
            {barHeights.map((ratio, idx) => (
              <div
                key={idx}
                style={{
                  height: `${(ratio * 100).toFixed(2)}%`,
                  ...(hasCustomAccent
                    ? {
                        backgroundColor: accentColor,
                        opacity: hasValidData ? 1 : 0.45,
                      }
                    : undefined),
                }}
                className={`flex-1 rounded-t-[3px] transition-[height] duration-300 ${
                  hasCustomAccent
                    ? ''
                    : hasValidData
                      ? 'bg-neutral-950 dark:bg-white'
                      : 'bg-neutral-950/45 dark:bg-white/45'
                }`}
              />
            ))}
          </motion.div>

          {/* Dynamic vertical grab guide for lower thumb */}
          <AnimatePresence>
            {showGuideLow ? (
              <motion.div
                key="guide-low"
                style={{ left: lowLeftStyle, x: lowOvershootMV }}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.14 }}
                className="pointer-events-none absolute inset-y-0 z-10 -translate-x-1/2"
              >
                <div
                  style={
                    hasCustomAccent
                      ? {
                          backgroundColor: accentColor,
                          maskImage:
                            'linear-gradient(to top, rgba(0,0,0,0.85), rgba(0,0,0,0.35) 55%, transparent)',
                          WebkitMaskImage:
                            'linear-gradient(to top, rgba(0,0,0,0.85), rgba(0,0,0,0.35) 55%, transparent)',
                        }
                      : undefined
                  }
                  className={`h-full w-px ${
                    hasCustomAccent
                      ? ''
                      : 'bg-gradient-to-t from-neutral-950/80 via-neutral-950/35 to-transparent dark:from-white/85 dark:via-white/35 dark:to-transparent'
                  }`}
                />
                <div className="absolute -top-6 left-1/2 -translate-x-1/2 rounded-[6px] bg-neutral-950 px-1.5 py-0.5 font-mono text-[10.5px] font-medium tracking-[-0.01em] whitespace-nowrap text-white tabular-nums shadow-sm dark:bg-white dark:text-neutral-950">
                  {lowFormatted}
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>

          {/* Dynamic vertical grab guide for upper thumb */}
          <AnimatePresence>
            {showGuideHigh ? (
              <motion.div
                key="guide-high"
                style={{ left: highLeftStyle, x: highOvershootMV }}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.14 }}
                className="pointer-events-none absolute inset-y-0 z-10 -translate-x-1/2"
              >
                <div
                  style={
                    hasCustomAccent
                      ? {
                          backgroundColor: accentColor,
                          maskImage:
                            'linear-gradient(to top, rgba(0,0,0,0.85), rgba(0,0,0,0.35) 55%, transparent)',
                          WebkitMaskImage:
                            'linear-gradient(to top, rgba(0,0,0,0.85), rgba(0,0,0,0.35) 55%, transparent)',
                        }
                      : undefined
                  }
                  className={`h-full w-px ${
                    hasCustomAccent
                      ? ''
                      : 'bg-gradient-to-t from-neutral-950/80 via-neutral-950/35 to-transparent dark:from-white/85 dark:via-white/35 dark:to-transparent'
                  }`}
                />
                <div className="absolute -top-6 left-1/2 -translate-x-1/2 rounded-[6px] bg-neutral-950 px-1.5 py-0.5 font-mono text-[10.5px] font-medium tracking-[-0.01em] whitespace-nowrap text-white tabular-nums shadow-sm dark:bg-white dark:text-neutral-950">
                  {highFormatted}
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        {/* Baseline rail & dual thumbs */}
        <div ref={railRef} className="relative mt-[3px] flex h-7 w-full items-center">
          {/* Recessed rail track */}
          <div className="relative h-[6px] w-full overflow-hidden rounded-full bg-neutral-200 shadow-[inset_0_1px_1.5px_rgba(0,0,0,0.12)] ring-1 ring-black/[0.06] dark:bg-neutral-800 dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.45)] dark:ring-white/[0.1]">
            {/* Active range segment */}
            <motion.div
              style={{
                left: activeRailLeft,
                width: activeRailWidth,
                ...(hasCustomAccent
                  ? { backgroundColor: accentColor }
                  : undefined),
              }}
              className={`absolute inset-y-0 rounded-full ${
                hasCustomAccent ? '' : 'bg-neutral-950 dark:bg-white'
              }`}
            />
          </div>

          {/* Lower thumb */}
          <motion.div
            style={{ left: lowLeftStyle, x: lowOvershootMV }}
            className={`pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 ${lowZIndex}`}
          >
            <div
              ref={lowThumbRef}
              id={`${baseId}-min`}
              role="slider"
              tabIndex={disabled ? -1 : 0}
              aria-label={lowLabel}
              aria-orientation="horizontal"
              aria-valuemin={resolvedMin}
              aria-valuemax={lowBoundMax}
              aria-valuenow={currentLow}
              aria-valuetext={lowFormatted}
              aria-disabled={disabled || undefined}
              onPointerDown={handleThumbPointerDown(0)}
              onKeyDown={(e) => stepThumbByKeyboard(0, e)}
              onFocus={() => {
                setFocusedThumb(0);
                setLastInteractedThumb(0);
              }}
              onBlur={() => setFocusedThumb((prev) => (prev === 0 ? null : prev))}
              className={`pointer-events-auto relative flex h-10 w-10 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white dark:focus-visible:ring-offset-neutral-950 ${
                disabled ? 'cursor-not-allowed' : 'cursor-grab active:cursor-grabbing'
              }`}
            >
              <motion.span
                style={{ scale: lowScale }}
                className={`relative block h-[22px] w-[22px] rounded-full border transition-shadow duration-150 ${thumbShellClass(activeThumb === 0)}`}
              >
                <span
                  aria-hidden="true"
                  style={
                    hasCustomAccent
                      ? { backgroundColor: accentColor }
                      : undefined
                  }
                  className={`absolute top-1/2 left-1/2 h-[6px] w-[2px] -translate-x-1/2 -translate-y-1/2 rounded-full ${
                    hasCustomAccent ? '' : 'bg-neutral-950 dark:bg-white'
                  }`}
                />
              </motion.span>
            </div>
          </motion.div>

          {/* Upper thumb */}
          <motion.div
            style={{ left: highLeftStyle, x: highOvershootMV }}
            className={`pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 ${highZIndex}`}
          >
            <div
              ref={highThumbRef}
              id={`${baseId}-max`}
              role="slider"
              tabIndex={disabled ? -1 : 0}
              aria-label={highLabel}
              aria-orientation="horizontal"
              aria-valuemin={highBoundMin}
              aria-valuemax={resolvedMax}
              aria-valuenow={currentHigh}
              aria-valuetext={highFormatted}
              aria-disabled={disabled || undefined}
              onPointerDown={handleThumbPointerDown(1)}
              onKeyDown={(e) => stepThumbByKeyboard(1, e)}
              onFocus={() => {
                setFocusedThumb(1);
                setLastInteractedThumb(1);
              }}
              onBlur={() => setFocusedThumb((prev) => (prev === 1 ? null : prev))}
              className={`pointer-events-auto relative flex h-10 w-10 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white dark:focus-visible:ring-offset-neutral-950 ${
                disabled ? 'cursor-not-allowed' : 'cursor-grab active:cursor-grabbing'
              }`}
            >
              <motion.span
                style={{ scale: highScale }}
                className={`relative block h-[22px] w-[22px] rounded-full border transition-shadow duration-150 ${thumbShellClass(activeThumb === 1)}`}
              >
                <span
                  aria-hidden="true"
                  style={
                    hasCustomAccent
                      ? { backgroundColor: accentColor }
                      : undefined
                  }
                  className={`absolute top-1/2 left-1/2 h-[6px] w-[2px] -translate-x-1/2 -translate-y-1/2 rounded-full ${
                    hasCustomAccent ? '' : 'bg-neutral-950 dark:bg-white'
                  }`}
                />
              </motion.span>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Finely spaced axis boundary labels */}
      {showLabels ? (
        <div
          aria-hidden="true"
          className="mt-1.5 flex items-center justify-between font-mono text-[10.5px] tracking-[-0.01em] text-neutral-600 tabular-nums dark:text-neutral-400"
        >
          <span>{minAxisLabel}</span>
          <span className="text-neutral-950 dark:text-white">
            {lowFormatted} – {highFormatted}
          </span>
          <span>{maxAxisLabel}</span>
        </div>
      ) : null}
    </div>
  );
}
