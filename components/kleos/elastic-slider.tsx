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

export interface ElasticSliderMark {
  /** Numeric value along the slider range where the detent sits. */
  value: number;
  /** Optional short caption displayed beneath the detent mark. */
  label?: string;
}

export interface ElasticSliderPhysics {
  /** Maximum rubber overstretch distance in pixels past either limit. */
  maxOverstretch?: number;
  /** Rubber pull resistance factor (0.1 to 1; lower feels heavier). */
  resistance?: number;
  /** Vertical rail thinning intensity during overstretch (0 to 0.7). */
  thinning?: number;
  /** Spring stiffness for anchored elastic recovery. */
  stiffness?: number;
  /** Spring damping for anchored elastic recovery. */
  damping?: number;
}

export interface ElasticSliderProps {
  /** Controlled numeric value. */
  value?: number;
  /** Initial value when uncontrolled. Defaults to the range midpoint. */
  defaultValue?: number;
  /** Lower bound of the slider range. */
  min?: number;
  /** Upper bound of the slider range. */
  max?: number;
  /** Step increment for pointer and keyboard adjustments. */
  step?: number;
  /** Step increment for Shift+Arrow and PageUp/PageDown keys. */
  largeStep?: number;
  /** Called continuously as the user drags, taps the rail, or presses keys. */
  onValueChange?: (value: number) => void;
  /** Called once when the user releases the pointer or commits via keyboard. */
  onValueCommit?: (value: number) => void;
  /** Optional labeled marks that act as magnetic detents along the track. */
  marks?: readonly ElasticSliderMark[];
  /** Pixel capture radius for magnetic detent snapping (0 disables snapping). */
  detentRadius?: number;
  /** Opt-in gentle vibration feedback when snapping onto a detent mark. */
  haptic?: boolean;
  /** Optional leading icon pushed outward during left overstretch. */
  leftIcon?: React.ReactNode;
  /** Optional trailing icon pushed outward during right overstretch. */
  rightIcon?: React.ReactNode;
  /** Formats the numeric value for the swaying tag and aria-valuetext. */
  formatValue?: (value: number) => string;
  /** Controls visibility of the swaying value tag: true/'always', 'dragging', or false. */
  showValue?: boolean | 'always' | 'dragging';
  /** Elastic rubber physics configuration. */
  physics?: ElasticSliderPhysics;
  /** Custom fill and accent color (e.g. '#0a0a0a'). Defaults to adaptive monochrome. */
  accentColor?: string;
  /** Disables pointer, keyboard, and form interaction. */
  disabled?: boolean;
  /** Hidden input name for native HTML form submission. */
  name?: string;
  /** Accessible name for the slider control. */
  ariaLabel?: string;
  /** References an external heading/label element for accessibility. */
  ariaLabelledBy?: string;
  /** References an external description element for accessibility. */
  ariaDescribedBy?: string;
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

function normalizeSteppedValue(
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

  const stepIndex = Math.floor((clamped - min) / step);
  const lower = clamp(min + stepIndex * step, min, max);
  const upper = clamp(min + (stepIndex + 1) * step, min, max);

  const distLower = Math.abs(clamped - lower);
  const distUpper = Math.abs(clamped - upper);
  const distMax = Math.abs(clamped - max);

  let chosen = distUpper < distLower ? upper : lower;
  if (distMax < Math.abs(clamped - chosen)) {
    chosen = max;
  }
  return roundToPrecision(clamp(chosen, min, max), precision);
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

function triggerHapticPulse(duration = 8): void {
  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.vibrate === 'function'
  ) {
    try {
      navigator.vibrate(duration);
    } catch {
      // Ignore environments that block vibration.
    }
  }
}

const DEFAULT_FORMAT = (v: number): string => String(v);

export function ElasticSlider({
  value,
  defaultValue,
  min = 0,
  max = 100,
  step = 1,
  largeStep,
  onValueChange,
  onValueCommit,
  marks,
  detentRadius = 10,
  haptic = false,
  leftIcon,
  rightIcon,
  formatValue = DEFAULT_FORMAT,
  showValue = true,
  physics,
  accentColor,
  disabled = false,
  name,
  ariaLabel = 'Slider',
  ariaLabelledBy,
  ariaDescribedBy,
  id,
  className = '',
  style,
}: ElasticSliderProps) {
  const generatedId = useId();
  const sliderId = id ?? generatedId;
  const reducedMotion = usePrefersReducedMotion();

  const rawMin = Number.isFinite(min) ? min : 0;
  const rawMax = Number.isFinite(max) ? max : 100;
  const safeMin = Math.min(rawMin, rawMax);
  const safeMax = Math.max(rawMin, rawMax);
  const span = safeMax - safeMin;
  const safeStep = Number.isFinite(step) && step > 0 ? step : 1;
  const precision = Math.max(
    countDecimals(safeMin),
    countDecimals(safeMax),
    countDecimals(safeStep),
  );

  const safeLargeStep = useMemo(() => {
    if (
      largeStep !== undefined &&
      Number.isFinite(largeStep) &&
      largeStep > 0
    ) {
      return largeStep;
    }
    if (span <= 0) return safeStep;
    const tenSteps = safeStep * 10;
    const tenthSpan = span * 0.1;
    const preferred = Math.min(span, Math.max(safeStep, Math.min(tenSteps, Math.max(safeStep * 2, tenthSpan))));
    const aligned = Math.max(1, Math.round(preferred / safeStep)) * safeStep;
    return roundToPrecision(aligned, precision);
  }, [largeStep, precision, safeStep, span]);

  const safeDetentRadius = clamp(
    Number.isFinite(detentRadius) ? detentRadius : 10,
    0,
    40,
  );

  const maxOverstretch = reducedMotion
    ? 0
    : clamp(
        Number.isFinite(physics?.maxOverstretch)
          ? (physics?.maxOverstretch as number)
          : 26,
        0,
        56,
      );
  const resistance = clamp(
    Number.isFinite(physics?.resistance) ? (physics?.resistance as number) : 0.38,
    0.08,
    1,
  );
  const thinning = reducedMotion
    ? 0
    : clamp(
        Number.isFinite(physics?.thinning) ? (physics?.thinning as number) : 0.34,
        0,
        0.65,
      );
  const springStiffness = clamp(
    Number.isFinite(physics?.stiffness) ? (physics?.stiffness as number) : 420,
    120,
    900,
  );
  const springDamping = clamp(
    Number.isFinite(physics?.damping) ? (physics?.damping as number) : 24,
    10,
    80,
  );

  const normalizedMarks = useMemo(() => {
    if (!marks || marks.length === 0) return [] as Array<{ value: number; label?: string; ratio: number }>;
    const seen = new Map<number, { value: number; label?: string; ratio: number }>();
    for (const mark of marks) {
      if (!Number.isFinite(mark.value)) continue;
      const markPrec = Math.max(precision, countDecimals(mark.value));
      const clampedVal = roundToPrecision(clamp(mark.value, safeMin, safeMax), markPrec);
      const ratio = span > 0 ? clamp((clampedVal - safeMin) / span, 0, 1) : 0;
      seen.set(clampedVal, { value: clampedVal, label: mark.label, ratio });
    }
    return Array.from(seen.values()).sort((a, b) => a.value - b.value);
  }, [marks, precision, safeMax, safeMin, span]);

  const markValueSet = useMemo(
    () => new Set(normalizedMarks.map((m) => m.value)),
    [normalizedMarks],
  );

  const resolveIncomingValue = useCallback(
    (incoming: number): number => {
      if (!Number.isFinite(incoming)) return roundToPrecision(safeMin, precision);
      const clamped = clamp(incoming, safeMin, safeMax);
      for (const m of normalizedMarks) {
        if (Math.abs(m.value - clamped) < 1e-9) {
          return m.value;
        }
      }
      return normalizeSteppedValue(clamped, safeMin, safeMax, safeStep, precision);
    },
    [normalizedMarks, precision, safeMax, safeMin, safeStep],
  );

  const isControlled = value !== undefined;
  const fallbackDefault = useMemo(() => {
    const raw =
      defaultValue !== undefined && Number.isFinite(defaultValue)
        ? defaultValue
        : safeMin + span * 0.5;
    return resolveIncomingValue(raw);
  }, [defaultValue, resolveIncomingValue, safeMin, span]);

  const [uncontrolledValue, setUncontrolledValue] = useState<number>(fallbackDefault);

  const currentValue = isControlled
    ? resolveIncomingValue(value)
    : resolveIncomingValue(uncontrolledValue);

  const currentRatio = span > 0 ? clamp((currentValue - safeMin) / span, 0, 1) : 0;

  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [pulsingMark, setPulsingMark] = useState<{ value: number; seq: number } | null>(null);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const thumbRef = useRef<HTMLDivElement | null>(null);
  const trackWidthMV = useMotionValue<number>(280);
  const ratioMV = useMotionValue<number>(currentRatio);
  const overflowMV = useMotionValue<number>(0);
  const anchorSideMV = useMotionValue<number>(0); // 0 = left anchored (pulling right), 1 = right anchored (pulling left)

  const swayTargetMV = useMotionValue<number>(0);
  const swayRotate = useSpring(swayTargetMV, {
    stiffness: 310,
    damping: 18,
    mass: 0.55,
  });
  const swayLagX = useTransform(swayRotate, [-16, 16], [5, -5]);

  const thumbScaleTarget = useMotionValue<number>(1);
  const thumbScale = useSpring(thumbScaleTarget, {
    stiffness: 520,
    damping: 28,
    mass: 0.5,
  });

  const activePointerIdRef = useRef<number | null>(null);
  const dragStartValueRef = useRef<number>(currentValue);
  const lastEmittedRef = useRef<number>(currentValue);
  const lastRequestedRef = useRef<number>(currentValue);
  const dragChangedRef = useRef<boolean>(false);
  const lastSnappedMarkRef = useRef<number | null>(
    markValueSet.has(currentValue) ? currentValue : null,
  );
  const lastPointerSampleRef = useRef<{ x: number; t: number } | null>(null);
  const overflowAnimRef = useRef<ReturnType<typeof animate> | null>(null);
  const ratioAnimRef = useRef<ReturnType<typeof animate> | null>(null);
  const pulseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const thumbPopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const swayResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pulseSeqRef = useRef<number>(0);

  const stopOverflowAnim = useCallback(() => {
    if (overflowAnimRef.current) {
      overflowAnimRef.current.stop();
      overflowAnimRef.current = null;
    }
  }, []);

  const stopRatioAnim = useCallback(() => {
    if (ratioAnimRef.current) {
      ratioAnimRef.current.stop();
      ratioAnimRef.current = null;
    }
  }, []);

  const triggerMarkPulse = useCallback(
    (markVal: number) => {
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
      pulseSeqRef.current += 1;
      setPulsingMark({ value: markVal, seq: pulseSeqRef.current });
      if (haptic) {
        triggerHapticPulse(8);
      }
      if (!reducedMotion) {
        if (thumbPopTimerRef.current) clearTimeout(thumbPopTimerRef.current);
        thumbScaleTarget.set(1.25);
        thumbPopTimerRef.current = setTimeout(() => {
          thumbScaleTarget.set(activePointerIdRef.current !== null ? 1.16 : 1);
          thumbPopTimerRef.current = null;
        }, 90);
      }
      pulseTimerRef.current = setTimeout(() => {
        setPulsingMark(null);
        pulseTimerRef.current = null;
      }, 540);
    },
    [haptic, reducedMotion, thumbScaleTarget],
  );

  // Measure track width for accurate anchored stretch ratio and pixel detent snapping.
  useLayoutEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) {
        trackWidthMV.set(rect.width);
      }
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [trackWidthMV]);

  // Keep motion ratio synchronized with the resolved (controlled or uncontrolled) value.
  useEffect(() => {
    lastEmittedRef.current = currentValue;
    stopRatioAnim();
    if (reducedMotion || activePointerIdRef.current !== null) {
      ratioMV.set(currentRatio);
    } else {
      ratioAnimRef.current = animate(ratioMV, currentRatio, {
        type: 'spring',
        stiffness: 460,
        damping: 36,
        mass: 0.6,
      });
    }
  }, [currentRatio, currentValue, ratioMV, reducedMotion, stopRatioAnim]);

  // Update thumb swell scale based on interaction state.
  useEffect(() => {
    const nextScale =
      disabled || reducedMotion
        ? 1
        : isDragging
          ? 1.16
          : isHovered || isFocused
            ? 1.06
            : 1;
    thumbScaleTarget.set(nextScale);
    if (reducedMotion) {
      thumbScale.jump(nextScale);
    }
  }, [disabled, isDragging, isFocused, isHovered, reducedMotion, thumbScale, thumbScaleTarget]);

  // Reset active drag cleanly if disabled becomes true mid-gesture.
  useEffect(() => {
    if (!disabled) return;
    if (activePointerIdRef.current !== null) {
      activePointerIdRef.current = null;
      setIsDragging(false);
    }
    stopOverflowAnim();
    overflowMV.set(0);
    swayTargetMV.set(0);
    if (reducedMotion) {
      swayRotate.jump(0);
    }
  }, [disabled, overflowMV, reducedMotion, stopOverflowAnim, swayRotate, swayTargetMV]);

  // Cleanup animations and timers on unmount.
  useEffect(() => {
    return () => {
      stopOverflowAnim();
      stopRatioAnim();
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
      if (thumbPopTimerRef.current) clearTimeout(thumbPopTimerRef.current);
      if (swayResetTimerRef.current) clearTimeout(swayResetTimerRef.current);
    };
  }, [stopOverflowAnim, stopRatioAnim]);

  // Anchored elastic rail transforms (continuous through zero during recoil).
  const railOriginX = anchorSideMV;
  const railScaleX = useTransform(
    [overflowMV, trackWidthMV, anchorSideMV],
    (values: number[]) => {
      const ov = values[0] ?? 0;
      const w = values[1] ?? 280;
      const anchor = values[2] ?? 0;
      if (w <= 0 || Math.abs(ov) < 0.001) return 1;
      const signedDelta = anchor === 0 ? ov : -ov;
      return clamp((w + signedDelta) / w, 0.88, 1.45);
    },
  );
  const railScaleY = useTransform(
    [overflowMV, trackWidthMV, anchorSideMV],
    (values: number[]) => {
      const ov = values[0] ?? 0;
      const w = values[1] ?? 280;
      const anchor = values[2] ?? 0;
      if (w <= 0 || thinning <= 0 || maxOverstretch <= 0 || Math.abs(ov) < 0.001) {
        return 1;
      }
      const signedDelta = anchor === 0 ? ov : -ov;
      if (signedDelta >= 0) {
        const norm = clamp(signedDelta / maxOverstretch, 0, 1);
        return clamp(1 - norm * thinning, 0.35, 1);
      }
      // Subtle squash on recoil compression
      const recoil = clamp(-signedDelta / maxOverstretch, 0, 0.3);
      return 1 + recoil * 0.25;
    },
  );

  const fillWidth = useTransform(ratioMV, (r: number) => `${clamp(r, 0, 1) * 100}%`);
  const thumbLeft = useTransform(ratioMV, (r: number) => `${clamp(r, 0, 1) * 100}%`);

  const leftIconX = useTransform(overflowMV, (ov: number) =>
    ov < 0 ? ov * 0.72 : 0,
  );
  const leftIconScale = useTransform(overflowMV, (ov: number) => {
    if (ov >= 0 || maxOverstretch <= 0) return 1;
    return 1 + clamp(Math.abs(ov) / maxOverstretch, 0, 1) * 0.14;
  });

  const rightIconX = useTransform(overflowMV, (ov: number) =>
    ov > 0 ? ov * 0.72 : 0,
  );
  const rightIconScale = useTransform(overflowMV, (ov: number) => {
    if (ov <= 0 || maxOverstretch <= 0) return 1;
    return 1 + clamp(ov / maxOverstretch, 0, 1) * 0.14;
  });

  const emitChange = useCallback(
    (next: number) => {
      lastRequestedRef.current = next;
      if (next !== lastEmittedRef.current) {
        dragChangedRef.current = true;
        lastEmittedRef.current = next;
        if (!isControlled) {
          setUncontrolledValue(next);
        }
        onValueChange?.(next);
      }
    },
    [isControlled, onValueChange],
  );

  const evaluatePointerX = useCallback(
    (clientX: number, rect: DOMRect) => {
      const width = Math.max(1, rect.width);
      const localX = clientX - rect.left;
      const clampedX = clamp(localX, 0, width);

      // Compute rubber-band overstretch beyond limits.
      if (maxOverstretch > 0 && (localX < 0 || localX > width)) {
        const rawOver = localX < 0 ? localX : localX - width;
        anchorSideMV.set(rawOver < 0 ? 1 : 0);
        const stretched =
          Math.sign(rawOver) *
          maxOverstretch *
          Math.tanh((Math.abs(rawOver) * resistance) / maxOverstretch);
        stopOverflowAnim();
        overflowMV.set(stretched);
      } else {
        stopOverflowAnim();
        overflowMV.set(0);
      }

      // Check magnetic detents within pixel radius.
      let snappedMark: number | null = null;
      let nextValue: number;

      if (safeDetentRadius > 0 && normalizedMarks.length > 0 && span > 0) {
        let bestDist = Infinity;
        let bestMark: number | null = null;
        for (const mark of normalizedMarks) {
          const markPx = mark.ratio * width;
          const dist = Math.abs(clampedX - markPx);
          if (dist <= safeDetentRadius && dist < bestDist) {
            bestDist = dist;
            bestMark = mark.value;
          }
        }
        if (bestMark !== null) {
          snappedMark = bestMark;
          nextValue = bestMark;
        } else {
          const rawVal = safeMin + (clampedX / width) * span;
          nextValue = normalizeSteppedValue(
            rawVal,
            safeMin,
            safeMax,
            safeStep,
            precision,
          );
        }
      } else {
        const rawVal = span > 0 ? safeMin + (clampedX / width) * span : safeMin;
        nextValue = normalizeSteppedValue(
          rawVal,
          safeMin,
          safeMax,
          safeStep,
          precision,
        );
      }

      if (snappedMark !== null && snappedMark !== lastSnappedMarkRef.current) {
        triggerMarkPulse(snappedMark);
      }
      lastSnappedMarkRef.current = snappedMark;

      return nextValue;
    },
    [
      anchorSideMV,
      maxOverstretch,
      normalizedMarks,
      overflowMV,
      precision,
      resistance,
      safeDetentRadius,
      safeMax,
      safeMin,
      safeStep,
      span,
      stopOverflowAnim,
      triggerMarkPulse,
    ],
  );

  const springRecoverOverflow = useCallback(() => {
    stopOverflowAnim();
    if (reducedMotion || Math.abs(overflowMV.get()) < 0.05) {
      overflowMV.set(0);
      return;
    }
    overflowAnimRef.current = animate(overflowMV, 0, {
      type: 'spring',
      stiffness: springStiffness,
      damping: springDamping,
      mass: 0.72,
    });
  }, [overflowMV, reducedMotion, springDamping, springStiffness, stopOverflowAnim]);

  const finishDrag = useCallback(
    (shouldCommit: boolean) => {
      activePointerIdRef.current = null;
      lastPointerSampleRef.current = null;
      setIsDragging(false);
      swayTargetMV.set(0);
      if (reducedMotion) {
        swayRotate.jump(0);
      }
      springRecoverOverflow();

      if (
        shouldCommit &&
        (dragChangedRef.current || lastRequestedRef.current !== dragStartValueRef.current)
      ) {
        onValueCommit?.(lastRequestedRef.current);
      }
      lastEmittedRef.current = currentValue;
      dragChangedRef.current = false;
    },
    [currentValue, onValueCommit, reducedMotion, springRecoverOverflow, swayRotate, swayTargetMV],
  );

  const handleTrackPointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (disabled) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if (activePointerIdRef.current !== null) return;

      const track = trackRef.current;
      if (!track) return;

      if (event.pointerType === 'mouse') {
        event.preventDefault();
      }

      activePointerIdRef.current = event.pointerId;
      dragStartValueRef.current = currentValue;
      lastEmittedRef.current = currentValue;
      lastRequestedRef.current = currentValue;
      dragChangedRef.current = false;
      lastPointerSampleRef.current = { x: event.clientX, t: performance.now() };
      setIsDragging(true);

      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable.
      }

      thumbRef.current?.focus({ preventScroll: true });

      const rect = track.getBoundingClientRect();
      if (rect.width > 0) {
        trackWidthMV.set(rect.width);
      }
      const next = evaluatePointerX(event.clientX, rect);
      emitChange(next);
    },
    [currentValue, disabled, emitChange, evaluatePointerX, trackWidthMV],
  );

  const handleTrackPointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (disabled || activePointerIdRef.current !== event.pointerId) return;
      const track = trackRef.current;
      if (!track) return;

      const now = performance.now();
      const prev = lastPointerSampleRef.current;
      if (prev && !reducedMotion) {
        const dt = Math.max(4, now - prev.t);
        const vx = (event.clientX - prev.x) / dt; // px per ms
        const tilt = clamp(-vx * 11, -15, 15);
        swayTargetMV.set(tilt);
        if (swayResetTimerRef.current) clearTimeout(swayResetTimerRef.current);
        swayResetTimerRef.current = setTimeout(() => {
          swayTargetMV.set(0);
          swayResetTimerRef.current = null;
        }, 90);
      }
      lastPointerSampleRef.current = { x: event.clientX, t: now };

      const rect = track.getBoundingClientRect();
      if (rect.width > 0) {
        trackWidthMV.set(rect.width);
      }
      const next = evaluatePointerX(event.clientX, rect);
      emitChange(next);
    },
    [disabled, emitChange, evaluatePointerX, reducedMotion, swayTargetMV, trackWidthMV],
  );

  const handleTrackPointerUp = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (activePointerIdRef.current !== event.pointerId) return;
      const el = event.currentTarget;
      finishDrag(true);
      try {
        if (el.hasPointerCapture?.(event.pointerId)) {
          el.releasePointerCapture(event.pointerId);
        }
      } catch {
        // Already released.
      }
    },
    [finishDrag],
  );

  const handleTrackPointerCancel = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (activePointerIdRef.current !== event.pointerId) return;
      const el = event.currentTarget;
      finishDrag(false);
      try {
        if (el.hasPointerCapture?.(event.pointerId)) {
          el.releasePointerCapture(event.pointerId);
        }
      } catch {
        // Already released.
      }
    },
    [finishDrag],
  );

  const handleTrackLostPointerCapture = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (activePointerIdRef.current !== event.pointerId) return;
      finishDrag(false);
    },
    [finishDrag],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (disabled) return;
      let next: number | null = null;
      const delta = event.shiftKey ? safeLargeStep : safeStep;

      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowUp':
          next = normalizeSteppedValue(
            currentValue + delta,
            safeMin,
            safeMax,
            safeStep,
            precision,
          );
          break;
        case 'ArrowLeft':
        case 'ArrowDown':
          next = normalizeSteppedValue(
            currentValue - delta,
            safeMin,
            safeMax,
            safeStep,
            precision,
          );
          break;
        case 'PageUp':
          next = normalizeSteppedValue(
            currentValue + safeLargeStep,
            safeMin,
            safeMax,
            safeStep,
            precision,
          );
          break;
        case 'PageDown':
          next = normalizeSteppedValue(
            currentValue - safeLargeStep,
            safeMin,
            safeMax,
            safeStep,
            precision,
          );
          break;
        case 'Home':
          next = roundToPrecision(safeMin, precision);
          break;
        case 'End':
          next = roundToPrecision(safeMax, precision);
          break;
        default:
          return;
      }

      event.preventDefault();
      if (next === null || next === currentValue) return;

      if (markValueSet.has(next)) {
        lastSnappedMarkRef.current = next;
        triggerMarkPulse(next);
      } else {
        lastSnappedMarkRef.current = null;
      }

      if (!reducedMotion) {
        const dir = next > currentValue ? -1 : 1;
        swayTargetMV.set(dir * 7);
        if (swayResetTimerRef.current) clearTimeout(swayResetTimerRef.current);
        swayResetTimerRef.current = setTimeout(() => {
          swayTargetMV.set(0);
          swayResetTimerRef.current = null;
        }, 120);
      }

      lastEmittedRef.current = currentValue;
      emitChange(next);
      onValueCommit?.(next);
      lastEmittedRef.current = currentValue;
    },
    [
      currentValue,
      disabled,
      emitChange,
      markValueSet,
      onValueCommit,
      precision,
      reducedMotion,
      safeLargeStep,
      safeMax,
      safeMin,
      safeStep,
      swayTargetMV,
      triggerMarkPulse,
    ],
  );

  const handleMarkClick = useCallback(
    (markValue: number) => {
      if (disabled) return;
      thumbRef.current?.focus({ preventScroll: true });
      lastSnappedMarkRef.current = markValue;
      triggerMarkPulse(markValue);
      if (markValue !== currentValue) {
        emitChange(markValue);
        onValueCommit?.(markValue);
      }
    },
    [currentValue, disabled, emitChange, onValueCommit, triggerMarkPulse],
  );

  const formattedValue = formatValue(currentValue);
  const tagVisible =
    showValue === true ||
    showValue === 'always' ||
    (showValue === 'dragging' && (isDragging || isFocused));

  const hasMarkLabels = normalizedMarks.some((m) => Boolean(m.label));
  const hasCustomAccent = Boolean(accentColor?.trim());
  const customAccentIsLight = isLightColor(accentColor);

  return (
    <div
      data-disabled={disabled ? '' : undefined}
      data-dragging={isDragging ? '' : undefined}
      className={`relative w-full select-none ${
        disabled ? 'opacity-55' : ''
      } ${className}`}
      style={style}
    >
      {name ? (
        <input
          type="hidden"
          name={name}
          value={String(currentValue)}
          disabled={disabled}
        />
      ) : null}

      <div
        className={`flex w-full items-center gap-3.5 ${
          showValue !== false ? 'pt-9' : 'pt-2'
        } ${hasMarkLabels ? 'pb-6' : 'pb-2'}`}
      >
        {leftIcon ? (
          <motion.span
            aria-hidden="true"
            style={{ x: leftIconX, scale: leftIconScale }}
            className="flex shrink-0 items-center justify-center text-neutral-600 transition-colors dark:text-neutral-400"
          >
            {leftIcon}
          </motion.span>
        ) : null}

        {/* Interactive rail container with pan-y so vertical touch scrolling is never hijacked */}
        <div
          ref={trackRef}
          onPointerDown={handleTrackPointerDown}
          onPointerMove={handleTrackPointerMove}
          onPointerUp={handleTrackPointerUp}
          onPointerCancel={handleTrackPointerCancel}
          onLostPointerCapture={handleTrackLostPointerCapture}
          onPointerEnter={() => setIsHovered(true)}
          onPointerLeave={() => setIsHovered(false)}
          className={`relative flex h-9 flex-1 touch-pan-y items-center ${
            disabled ? 'cursor-not-allowed' : 'cursor-pointer'
          }`}
        >
          {/* Anchored elastic rubber rail */}
          <motion.div
            style={{
              originX: railOriginX,
              originY: 0.5,
              scaleX: railScaleX,
              scaleY: railScaleY,
            }}
            className="relative h-[8px] w-full overflow-hidden rounded-full bg-neutral-200 shadow-[inset_0_1px_2px_rgba(0,0,0,0.12)] ring-1 ring-black/[0.06] dark:bg-neutral-800 dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.45)] dark:ring-white/[0.1]"
          >
            {/* Active rail fill */}
            <motion.div
              style={{
                width: fillWidth,
                ...(hasCustomAccent
                  ? { backgroundColor: accentColor }
                  : undefined),
              }}
              className={`absolute inset-y-0 left-0 rounded-full ${
                hasCustomAccent
                  ? ''
                  : 'bg-neutral-950 dark:bg-white'
              }`}
            />

            {/* Detent dots embedded along the rail */}
            {normalizedMarks.map((mark) => {
              const active = mark.value <= currentValue;
              return (
                <span
                  key={mark.value}
                  aria-hidden="true"
                  style={{
                    left: `${mark.ratio * 100}%`,
                    ...(active && hasCustomAccent
                      ? {
                          backgroundColor: customAccentIsLight
                            ? 'rgba(10, 10, 10, 0.72)'
                            : 'rgba(255, 255, 255, 0.88)',
                        }
                      : undefined),
                  }}
                  className={`pointer-events-none absolute top-1/2 h-[4px] w-[4px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors duration-150 ${
                    active
                      ? hasCustomAccent
                        ? ''
                        : 'bg-white/85 dark:bg-neutral-950/75'
                      : 'bg-neutral-950/28 dark:bg-white/35'
                  }`}
                />
              );
            })}
          </motion.div>

          {/* Detent magnetic snap pulse rings */}
          <AnimatePresence>
            {pulsingMark && !reducedMotion ? (
              <motion.span
                key={`${pulsingMark.value}-${pulsingMark.seq}`}
                aria-hidden="true"
                style={{
                  left: `${
                    span > 0
                      ? clamp((pulsingMark.value - safeMin) / span, 0, 1) * 100
                      : 0
                  }%`,
                  ...(hasCustomAccent
                    ? { borderColor: accentColor }
                    : undefined),
                }}
                initial={{ opacity: 0.72, scale: 0.45 }}
                animate={{ opacity: 0, scale: 2.3 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.46, ease: [0.22, 1, 0.36, 1] }}
                className={`pointer-events-none absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] ${
                  hasCustomAccent
                    ? ''
                    : 'border-neutral-950 dark:border-white'
                }`}
              />
            ) : null}
          </AnimatePresence>

          {/* Thumb anchor layer (follows stretched edge without distorting thumb geometry) */}
          <motion.div
            style={{ left: thumbLeft, x: overflowMV }}
            className="pointer-events-none absolute top-1/2 z-20 -translate-x-1/2 -translate-y-1/2"
          >
            {/* Swaying value tag */}
            <AnimatePresence>
              {tagVisible ? (
                <motion.div
                  aria-hidden="true"
                  initial={
                    reducedMotion
                      ? { opacity: 1 }
                      : { opacity: 0, y: 4, scale: 0.9 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={
                    reducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: 3, scale: 0.92 }
                  }
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 480, damping: 32 }
                  }
                  style={{
                    rotate: reducedMotion ? 0 : swayRotate,
                    x: reducedMotion ? 0 : swayLagX,
                    originX: 0.5,
                    originY: 1,
                  }}
                  className="pointer-events-none absolute bottom-[calc(100%+9px)] left-1/2 -translate-x-1/2 whitespace-nowrap"
                >
                  <div className="relative rounded-[8px] border border-black/10 bg-neutral-950 px-2 py-0.5 font-mono text-[11px] font-medium tracking-[-0.01em] text-white tabular-nums shadow-[0_6px_14px_-4px_rgba(0,0,0,0.3)] dark:border-white/15 dark:bg-white dark:text-neutral-950 dark:shadow-[0_6px_16px_-4px_rgba(0,0,0,0.6)]">
                    {formattedValue}
                    <span className="absolute -bottom-[3px] left-1/2 h-1.5 w-1.5 -translate-x-1/2 rotate-45 bg-neutral-950 dark:bg-white" />
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>

            {/* Accessible focusable slider thumb with generous 40px hit zone */}
            <div
              ref={thumbRef}
              id={sliderId}
              role="slider"
              tabIndex={disabled ? -1 : 0}
              aria-label={ariaLabelledBy ? undefined : ariaLabel}
              aria-labelledby={ariaLabelledBy}
              aria-describedby={ariaDescribedBy}
              aria-orientation="horizontal"
              aria-valuemin={safeMin}
              aria-valuemax={safeMax}
              aria-valuenow={currentValue}
              aria-valuetext={formattedValue}
              aria-disabled={disabled || undefined}
              onKeyDown={handleKeyDown}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              className="pointer-events-auto relative flex h-10 w-10 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white dark:focus-visible:ring-offset-neutral-950"
            >
              {/* Tactile neutral thumb contrasting against the fill */}
              <motion.span
                style={{ scale: thumbScale }}
                className={`relative block h-[22px] w-[22px] rounded-full border transition-shadow duration-150 ${
                  hasCustomAccent
                    ? customAccentIsLight
                      ? isDragging
                        ? 'border-white/55 bg-gradient-to-b from-neutral-800 via-neutral-900 to-neutral-950 shadow-[0_6px_16px_-2px_rgba(0,0,0,0.45),0_2px_4px_rgba(0,0,0,0.3),inset_0_1px_1px_rgba(255,255,255,0.2)]'
                        : 'border-white/30 bg-gradient-to-b from-neutral-800 via-neutral-900 to-neutral-950 shadow-[0_3px_10px_-1px_rgba(0,0,0,0.35),inset_0_1px_1px_rgba(255,255,255,0.18)]'
                      : isDragging
                        ? 'border-black/45 bg-gradient-to-b from-white via-neutral-50 to-neutral-200 shadow-[0_6px_16px_-2px_rgba(0,0,0,0.28),0_2px_4px_rgba(0,0,0,0.14),inset_0_1.5px_1px_rgba(255,255,255,0.95)]'
                        : 'border-black/20 bg-gradient-to-b from-white via-neutral-50 to-neutral-200 shadow-[0_3px_8px_-1px_rgba(0,0,0,0.2),0_1px_2px_rgba(0,0,0,0.12),inset_0_1.5px_1px_rgba(255,255,255,0.95)]'
                    : isDragging
                      ? 'border-neutral-950/60 bg-gradient-to-b from-white via-neutral-50 to-neutral-200 shadow-[0_6px_16px_-2px_rgba(0,0,0,0.28),0_2px_4px_rgba(0,0,0,0.14),inset_0_1.5px_1px_rgba(255,255,255,0.95)] dark:border-white/70 dark:from-neutral-800 dark:via-neutral-900 dark:to-neutral-950 dark:shadow-[0_6px_18px_-2px_rgba(0,0,0,0.7),inset_0_1px_1px_rgba(255,255,255,0.22)]'
                      : 'border-black/20 bg-gradient-to-b from-white via-neutral-50 to-neutral-200 shadow-[0_3px_8px_-1px_rgba(0,0,0,0.2),0_1px_2px_rgba(0,0,0,0.12),inset_0_1.5px_1px_rgba(255,255,255,0.95)] dark:border-white/35 dark:from-neutral-800 dark:via-neutral-900 dark:to-neutral-950 dark:shadow-[0_4px_12px_-2px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.18)]'
                }`}
              >
                {/* Precision center indicator dot */}
                <span
                  aria-hidden="true"
                  style={
                    hasCustomAccent
                      ? { backgroundColor: accentColor }
                      : undefined
                  }
                  className={`absolute top-1/2 left-1/2 h-[6px] w-[6px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors duration-150 ${
                    hasCustomAccent
                      ? ''
                      : 'bg-neutral-950 dark:bg-white'
                  }`}
                />
              </motion.span>
            </div>
          </motion.div>

          {/* Labeled detent marks beneath the rail */}
          {hasMarkLabels ? (
            <div className="pointer-events-none absolute inset-x-0 top-[calc(50%+12px)]">
              {normalizedMarks.map((mark) => {
                if (!mark.label) return null;
                const isAtMark = Math.abs(currentValue - mark.value) < 1e-9;
                const edgeAlign =
                  mark.ratio <= 0.03
                    ? 'translate-x-0 text-left'
                    : mark.ratio >= 0.97
                      ? '-translate-x-full text-right'
                      : '-translate-x-1/2 text-center';
                return (
                  <button
                    key={mark.value}
                    type="button"
                    tabIndex={-1}
                    disabled={disabled}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => handleMarkClick(mark.value)}
                    style={{ left: `${mark.ratio * 100}%` }}
                    className={`pointer-events-auto absolute top-0 ${edgeAlign} rounded px-1 py-0.5 font-mono text-[10.5px] leading-none tracking-[-0.01em] tabular-nums transition-colors ${
                      isAtMark
                        ? 'font-semibold text-neutral-950 dark:text-white'
                        : 'text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white'
                    } ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    {mark.label}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        {rightIcon ? (
          <motion.span
            aria-hidden="true"
            style={{ x: rightIconX, scale: rightIconScale }}
            className="flex shrink-0 items-center justify-center text-neutral-600 transition-colors dark:text-neutral-400"
          >
            {rightIcon}
          </motion.span>
        ) : null}
      </div>
    </div>
  );
}
