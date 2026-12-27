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
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { Check, Keyboard, PenLine, Trash2, Undo2 } from 'lucide-react';

export interface SignaturePoint {
  x: number;
  y: number;
  pressure: number;
  t: number;
}

export interface SignatureStroke {
  id: string;
  points: SignaturePoint[];
  path: string;
}

export interface SignatureData {
  strokes: SignatureStroke[];
  svgPath: string;
  viewBox: { width: number; height: number };
  typedText?: string;
  isEmpty: boolean;
}

export interface SignaturePadProps {
  /** Ink stroke color. Omit or pass 'currentColor' to adapt automatically to light and dark surfaces. */
  inkColor?: string;
  /** Base pen nib thickness in SVG units (1.4 to 7). */
  penWeight?: number;
  /** Velocity and path smoothing factor (0 = raw, 0.95 = silky). */
  smoothing?: number;
  /** Enables reverse stroke rewind animation when undoing or clearing. */
  rewind?: boolean;
  /** Milliseconds of idle pause after drawing before softening and morphing into the Signed pill (0 disables auto-fold). */
  autoFoldDelay?: number;
  /** Corner radius of the signing slip in pixels. */
  radius?: number;
  /** Baseline prompt text displayed when empty. */
  placeholder?: string;
  /** Confirmation text shown inside the folded pill. */
  signedLabel?: string;
  /** Shows a manual Confirm button so users can confirm immediately or when autoFoldDelay is 0. */
  allowManualConfirm?: boolean;
  /** Allows keyboard and assistive-tech users to type a signature as a manual alternative. */
  allowTypedFallback?: boolean;
  /** Disables drawing, typing, and confirmation actions. */
  disabled?: boolean;
  /** Optional width of the signing slip (number in px or CSS length). */
  width?: number | string;
  /** Height of the open signing slip in pixels. */
  height?: number;
  /** Fired whenever strokes or typed signature content changes. */
  onChange?: (data: SignatureData) => void;
  /** Fired once when the signature is confirmed (via auto-fold or manual confirm). */
  onComplete?: (data: SignatureData) => void;
  /** Fired when the pad is cleared. */
  onClear?: () => void;
  /** Fired when the user reopens the pad from the folded Signed pill. */
  onReopen?: () => void;
  /** Additional classes applied to the outer container. */
  className?: string;
  /** Accessible label for the drawing surface. */
  ariaLabel?: string;
}

interface InternalStroke {
  id: string;
  points: SignaturePoint[];
}

type PadPhase = 'open' | 'softening' | 'signed';

const VIEWBOX_W = 420;
const VIEWBOX_H = 180;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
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

function fmt(n: number): string {
  return n.toFixed(2);
}

/**
 * Converts a raw pointer stroke into a smooth variable-width closed SVG ink polygon
 * responsive to velocity and pen pressure.
 */
function buildVariableWidthPath(
  rawPoints: readonly SignaturePoint[],
  baseWeight: number,
  smoothing: number,
): string {
  if (rawPoints.length === 0) return '';

  const minRadius = Math.max(0.55, baseWeight * 0.24);
  const maxRadius = Math.max(minRadius + 0.5, baseWeight * 0.78);

  if (rawPoints.length === 1) {
    const p = rawPoints[0];
    const r = clamp(baseWeight * (0.45 + p.pressure * 0.28), minRadius, maxRadius);
    return `M ${fmt(p.x - r)} ${fmt(p.y)} A ${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(p.x + r)} ${fmt(p.y)} A ${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(p.x - r)} ${fmt(p.y)} Z`;
  }

  // Exponential smoothing pass for organic ink glide
  const alpha = clamp(1 - smoothing * 0.74, 0.16, 1);
  const pts: Array<{ x: number; y: number; r: number }> = [];
  let sx = rawPoints[0].x;
  let sy = rawPoints[0].y;
  let prevR = baseWeight * 0.44;
  let prevVelocity = 0;

  for (let i = 0; i < rawPoints.length; i++) {
    const cur = rawPoints[i];
    if (i > 0) {
      sx = sx + (cur.x - sx) * alpha;
      sy = sy + (cur.y - sy) * alpha;
    }

    let velocity = 0;
    if (i > 0) {
      const prev = rawPoints[i - 1];
      const dist = Math.hypot(cur.x - prev.x, cur.y - prev.y);
      const dt = Math.max(4, cur.t - prev.t);
      const rawV = dist / dt;
      velocity = prevVelocity * 0.65 + rawV * 0.35;
      prevVelocity = velocity;
    }

    // Slower speed & firmer pressure produce richer ink weight
    const speedFactor = clamp(1 - velocity * 0.46, 0.28, 1);
    const pressureFactor =
      cur.pressure > 0 && cur.pressure !== 0.5
        ? clamp(0.45 + cur.pressure * 0.85, 0.45, 1.3)
        : 0.92;
    const targetR = clamp(
      baseWeight * 0.58 * speedFactor * pressureFactor,
      minRadius,
      maxRadius,
    );
    const smoothR = prevR * 0.58 + targetR * 0.42;
    prevR = smoothR;

    // Taper entry and exit tips subtly like a real fountain nib
    const startTaper = i < 3 ? 0.58 + (i / 3) * 0.42 : 1;
    const distFromEnd = rawPoints.length - 1 - i;
    const endTaper = distFromEnd < 3 ? 0.5 + (distFromEnd / 3) * 0.5 : 1;
    const finalR = Math.max(0.45, smoothR * Math.min(startTaper, endTaper));

    pts.push({ x: sx, y: sy, r: finalR });
  }

  const left: Array<{ x: number; y: number }> = [];
  const right: Array<{ x: number; y: number }> = [];

  for (let i = 0; i < pts.length; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    let dx = next.x - prev.x;
    let dy = next.y - prev.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.001) {
      dx = 1;
      dy = 0;
    } else {
      dx /= len;
      dy /= len;
    }
    const nx = -dy;
    const ny = dx;
    const r = pts[i].r;

    left.push({ x: pts[i].x + nx * r, y: pts[i].y + ny * r });
    right.push({ x: pts[i].x - nx * r, y: pts[i].y - ny * r });
  }

  const parts: string[] = [];
  const firstL = left[0];
  const firstR = right[0];
  parts.push(`M ${fmt(firstL.x)} ${fmt(firstL.y)}`);

  for (let i = 1; i < left.length; i++) {
    const prev = left[i - 1];
    const curr = left[i];
    const mx = (prev.x + curr.x) * 0.5;
    const my = (prev.y + curr.y) * 0.5;
    parts.push(`Q ${fmt(prev.x)} ${fmt(prev.y)} ${fmt(mx)} ${fmt(my)}`);
  }
  const lastL = left[left.length - 1];
  const lastR = right[right.length - 1];
  const lastCenter = pts[pts.length - 1];
  parts.push(`L ${fmt(lastL.x)} ${fmt(lastL.y)}`);

  // Rounded exit cap
  parts.push(
    `Q ${fmt(lastCenter.x + (lastL.x - lastR.x) * 0.1)} ${fmt(lastCenter.y + (lastL.y - lastR.y) * 0.1)} ${fmt(lastR.x)} ${fmt(lastR.y)}`,
  );

  for (let i = right.length - 2; i >= 0; i--) {
    const prev = right[i + 1];
    const curr = right[i];
    const mx = (prev.x + curr.x) * 0.5;
    const my = (prev.y + curr.y) * 0.5;
    parts.push(`Q ${fmt(prev.x)} ${fmt(prev.y)} ${fmt(mx)} ${fmt(my)}`);
  }
  parts.push(`L ${fmt(firstR.x)} ${fmt(firstR.y)}`);

  const firstCenter = pts[0];
  parts.push(
    `Q ${fmt(firstCenter.x)} ${fmt(firstCenter.y)} ${fmt(firstL.x)} ${fmt(firstL.y)} Z`,
  );

  return parts.join(' ');
}

function FountainNibIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M3.2 14.8L6.1 6.7L11.3 11.9L3.2 14.8Z"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path
        d="M6.1 6.7L10.9 2.6L15.4 7.1L11.3 11.9"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.5 14.5L7.6 10.4"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <circle cx="8.2" cy="9.8" r="1" fill="currentColor" />
    </svg>
  );
}

export function SignaturePad({
  inkColor = 'currentColor',
  penWeight = 3.2,
  smoothing = 0.55,
  rewind = true,
  autoFoldDelay = 1600,
  radius = 16,
  placeholder = 'Sign here',
  signedLabel = 'Signed',
  allowManualConfirm = true,
  allowTypedFallback = true,
  disabled = false,
  width = '100%',
  height = 172,
  onChange,
  onComplete,
  onClear,
  onReopen,
  className,
  ariaLabel = 'Signature pad drawing area',
}: SignaturePadProps) {
  const reducedMotion = useHydratedReducedMotion();
  const baseId = useId();

  const safeWeight = clamp(Number.isFinite(penWeight) ? penWeight : 3.2, 1.4, 7);
  const safeSmoothing = clamp(
    Number.isFinite(smoothing) ? smoothing : 0.55,
    0,
    0.95,
  );
  const safeAutoFoldDelay = clamp(
    Number.isFinite(autoFoldDelay) ? autoFoldDelay : 1600,
    0,
    8000,
  );
  const safeRadius = clamp(Number.isFinite(radius) ? radius : 16, 4, 32);
  const safeHeight = clamp(Number.isFinite(height) ? height : 172, 120, 320);

  const [strokes, setStrokes] = useState<InternalStroke[]>([]);
  const [activeStroke, setActiveStroke] = useState<InternalStroke | null>(null);
  const [phase, setPhase] = useState<PadPhase>('open');
  const [typedMode, setTypedMode] = useState(false);
  const [typedText, setTypedText] = useState('');
  const [isRewinding, setIsRewinding] = useState(false);

  const drawAreaRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const activeStrokeRef = useRef<InternalStroke | null>(null);
  const strokesRef = useRef<InternalStroke[]>([]);
  const strokeCounterRef = useRef<number>(0);

  const foldTimerRef = useRef<number | null>(null);
  const morphTimerRef = useRef<number | null>(null);
  const rewindRafRef = useRef<number | null>(null);
  const completedRef = useRef<boolean>(false);
  const disabledRef = useRef<boolean>(disabled);

  useEffect(() => {
    disabledRef.current = disabled;
  }, [disabled]);

  useEffect(() => {
    strokesRef.current = strokes;
  }, [strokes]);

  const cancelTimers = useCallback(() => {
    if (foldTimerRef.current !== null) {
      window.clearTimeout(foldTimerRef.current);
      foldTimerRef.current = null;
    }
    if (morphTimerRef.current !== null) {
      window.clearTimeout(morphTimerRef.current);
      morphTimerRef.current = null;
    }
  }, []);

  const cancelRewind = useCallback(() => {
    if (rewindRafRef.current !== null) {
      window.cancelAnimationFrame(rewindRafRef.current);
      rewindRafRef.current = null;
    }
    setIsRewinding(false);
  }, []);

  useEffect(() => {
    return () => {
      cancelTimers();
      cancelRewind();
    };
  }, [cancelRewind, cancelTimers]);

  // Clear pending countdowns, rewinds, and active strokes if disabled mid-interaction
  useEffect(() => {
    if (!disabled) return;
    cancelTimers();
    cancelRewind();
    activePointerIdRef.current = null;
    activeStrokeRef.current = null;
    setActiveStroke(null);
    setPhase((prev) => {
      if (prev === 'softening') {
        completedRef.current = false;
        return 'open';
      }
      return prev;
    });
  }, [cancelRewind, cancelTimers, disabled]);

  const buildSignatureData = useCallback(
    (
      nextStrokes: readonly InternalStroke[],
      nextTyped?: string,
    ): SignatureData => {
      const serialized: SignatureStroke[] = nextStrokes.map((s) => ({
        id: s.id,
        points: s.points,
        path: buildVariableWidthPath(s.points, safeWeight, safeSmoothing),
      }));
      const trimmedTyped = nextTyped?.trim();
      return {
        strokes: serialized,
        svgPath: serialized.map((s) => s.path).filter(Boolean).join(' '),
        viewBox: { width: VIEWBOX_W, height: VIEWBOX_H },
        ...(trimmedTyped ? { typedText: trimmedTyped } : {}),
        isEmpty: serialized.length === 0 && !trimmedTyped,
      };
    },
    [safeSmoothing, safeWeight],
  );

  const emitChange = useCallback(
    (nextStrokes: readonly InternalStroke[], nextTyped?: string) => {
      if (disabledRef.current) return;
      onChange?.(buildSignatureData(nextStrokes, nextTyped));
    },
    [buildSignatureData, onChange],
  );

  const confirmSignature = useCallback(
    (
      nextStrokes: readonly InternalStroke[],
      nextTyped?: string,
      immediate = false,
    ) => {
      if (disabledRef.current) return;
      const data = buildSignatureData(nextStrokes, nextTyped);
      if (data.isEmpty || completedRef.current) return;
      cancelTimers();
      completedRef.current = true;

      if (immediate || reducedMotion) {
        setPhase('signed');
        onComplete?.(data);
        return;
      }

      setPhase('softening');
      morphTimerRef.current = window.setTimeout(() => {
        morphTimerRef.current = null;
        if (disabledRef.current) {
          completedRef.current = false;
          setPhase('open');
          return;
        }
        setPhase('signed');
        onComplete?.(data);
      }, 240);
    },
    [buildSignatureData, cancelTimers, onComplete, reducedMotion],
  );

  const scheduleAutoFold = useCallback(
    (nextStrokes: readonly InternalStroke[]) => {
      cancelTimers();
      if (
        disabledRef.current ||
        safeAutoFoldDelay <= 0 ||
        nextStrokes.length === 0
      ) {
        return;
      }
      foldTimerRef.current = window.setTimeout(() => {
        foldTimerRef.current = null;
        if (disabledRef.current) return;
        confirmSignature(nextStrokes, undefined, false);
      }, safeAutoFoldDelay);
    },
    [cancelTimers, confirmSignature, safeAutoFoldDelay],
  );

  const toViewBoxPoint = useCallback(
    (clientX: number, clientY: number, pressure: number, timeStamp: number): SignaturePoint | null => {
      const node = drawAreaRef.current;
      if (!node) return null;
      const rect = node.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const x = clamp(((clientX - rect.left) / rect.width) * VIEWBOX_W, 0, VIEWBOX_W);
      const y = clamp(((clientY - rect.top) / rect.height) * VIEWBOX_H, 0, VIEWBOX_H);
      return {
        x,
        y,
        pressure: Number.isFinite(pressure) ? clamp(pressure, 0, 1) : 0.5,
        t: timeStamp,
      };
    },
    [],
  );

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (disabled || typedMode || phase === 'signed') return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if (activePointerIdRef.current !== null) return;

      cancelTimers();
      cancelRewind();
      if (phase === 'softening') {
        setPhase('open');
        completedRef.current = false;
      }

      const pt = toViewBoxPoint(
        event.clientX,
        event.clientY,
        event.pressure,
        event.timeStamp || performance.now(),
      );
      if (!pt) return;

      activePointerIdRef.current = event.pointerId;
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore if capture is unavailable.
      }

      strokeCounterRef.current += 1;
      const nextStroke: InternalStroke = {
        id: `${baseId}-s-${strokeCounterRef.current}`,
        points: [pt],
      };
      activeStrokeRef.current = nextStroke;
      setActiveStroke(nextStroke);
    },
    [baseId, cancelRewind, cancelTimers, disabled, phase, toViewBoxPoint, typedMode],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (activePointerIdRef.current !== event.pointerId) return;
      const current = activeStrokeRef.current;
      if (!current) return;

      const nativeEvent = event.nativeEvent as PointerEvent;
      const coalesced =
        typeof nativeEvent.getCoalescedEvents === 'function'
          ? nativeEvent.getCoalescedEvents()
          : [nativeEvent];

      const additions: SignaturePoint[] = [];
      let lastPt = current.points[current.points.length - 1];

      for (const sample of coalesced) {
        const pt = toViewBoxPoint(
          sample.clientX,
          sample.clientY,
          sample.pressure,
          sample.timeStamp || performance.now(),
        );
        if (!pt) continue;
        if (!lastPt || Math.hypot(pt.x - lastPt.x, pt.y - lastPt.y) >= 1.1) {
          additions.push(pt);
          lastPt = pt;
        }
      }

      if (additions.length === 0) return;
      const updated: InternalStroke = {
        id: current.id,
        points: [...current.points, ...additions],
      };
      activeStrokeRef.current = updated;
      setActiveStroke(updated);
    },
    [toViewBoxPoint],
  );

  const finishStroke = useCallback(
    (
      cancelled: boolean,
      target: HTMLDivElement,
      pointerId: number,
    ) => {
      if (activePointerIdRef.current !== pointerId) return;
      if (target.hasPointerCapture(pointerId)) {
        try {
          target.releasePointerCapture(pointerId);
        } catch {
          // Ignore already released capture.
        }
      }

      const finished = activeStrokeRef.current;
      activePointerIdRef.current = null;
      activeStrokeRef.current = null;
      setActiveStroke(null);

      if (disabledRef.current) {
        cancelTimers();
        return;
      }

      if (cancelled) {
        // Explicitly suppress automatic confirmation on canceled gestures.
        cancelTimers();
        if (finished && finished.points.length >= 6) {
          const next = [...strokesRef.current, finished];
          strokesRef.current = next;
          setStrokes(next);
          emitChange(next);
        }
        return;
      }

      if (!finished || finished.points.length === 0) return;

      const next = [...strokesRef.current, finished];
      strokesRef.current = next;
      setStrokes(next);
      emitChange(next);
      scheduleAutoFold(next);
    },
    [cancelTimers, emitChange, scheduleAutoFold],
  );

  const runReverseRewind = useCallback(
    (mode: 'undo' | 'clear') => {
      if (disabled) return;
      cancelTimers();
      cancelRewind();
      if (phase === 'softening') {
        setPhase('open');
        completedRef.current = false;
      }

      const snapshot = strokesRef.current;
      if (snapshot.length === 0) return;

      if (!rewind || reducedMotion) {
        const next = mode === 'undo' ? snapshot.slice(0, -1) : [];
        strokesRef.current = next;
        setStrokes(next);
        emitChange(next);
        if (mode === 'clear') onClear?.();
        return;
      }

      setIsRewinding(true);

      // Copy mutable point arrays to peel off in reverse trajectory
      const working: InternalStroke[] = snapshot.map((s) => ({
        id: s.id,
        points: [...s.points],
      }));
      const targetLength = mode === 'undo' ? snapshot.length - 1 : 0;

      let totalPointsToRewind = 0;
      for (let i = targetLength; i < working.length; i++) {
        totalPointsToRewind += working[i].points.length;
      }
      const durationMs = mode === 'undo' ? 210 : clamp(totalPointsToRewind * 2.2, 240, 380);
      const startTime = performance.now();

      const step = (now: number) => {
        if (disabledRef.current) {
          rewindRafRef.current = null;
          setIsRewinding(false);
          return;
        }
        const progress = clamp((now - startTime) / durationMs, 0, 1);
        // Ease-in-out rewind speed
        const eased =
          progress < 0.5
            ? 2 * progress * progress
            : 1 - Math.pow(-2 * progress + 2, 2) / 2;
        const pointsRemoved = Math.floor(eased * totalPointsToRewind);

        let remainingToDrop = pointsRemoved;
        const nextFrame: InternalStroke[] = [];

        for (let i = 0; i < targetLength; i++) {
          nextFrame.push(working[i]);
        }

        const tail: InternalStroke[] = [];
        for (let i = working.length - 1; i >= targetLength; i--) {
          const pts = working[i].points;
          if (remainingToDrop >= pts.length) {
            remainingToDrop -= pts.length;
          } else if (remainingToDrop > 0) {
            tail.unshift({
              id: working[i].id,
              points: pts.slice(0, pts.length - remainingToDrop),
            });
            remainingToDrop = 0;
          } else {
            tail.unshift(working[i]);
          }
        }

        const merged = [...nextFrame, ...tail];
        strokesRef.current = merged;
        setStrokes(merged);

        if (progress < 1) {
          rewindRafRef.current = window.requestAnimationFrame(step);
        } else {
          rewindRafRef.current = null;
          const finalStrokes = snapshot.slice(0, targetLength);
          strokesRef.current = finalStrokes;
          setStrokes(finalStrokes);
          setIsRewinding(false);
          emitChange(finalStrokes);
          if (mode === 'clear') onClear?.();
        }
      };

      rewindRafRef.current = window.requestAnimationFrame(step);
    },
    [cancelRewind, cancelTimers, disabled, emitChange, onClear, phase, reducedMotion, rewind],
  );

  const handleClear = useCallback(() => {
    if (disabled) return;
    if (typedMode) {
      cancelTimers();
      setTypedText('');
      emitChange([], '');
      onClear?.();
      return;
    }
    runReverseRewind('clear');
  }, [cancelTimers, disabled, emitChange, onClear, runReverseRewind, typedMode]);

  const handleUndo = useCallback(() => {
    if (disabled || typedMode) return;
    runReverseRewind('undo');
  }, [disabled, runReverseRewind, typedMode]);

  const handleManualConfirm = useCallback(() => {
    if (disabled) return;
    if (typedMode) {
      if (!typedText.trim()) return;
      confirmSignature([], typedText.trim(), false);
      return;
    }
    if (strokesRef.current.length === 0) return;
    confirmSignature(strokesRef.current, undefined, false);
  }, [confirmSignature, disabled, typedMode, typedText]);

  const handleReopen = useCallback(() => {
    if (disabled) return;
    cancelTimers();
    cancelRewind();
    completedRef.current = false;
    strokesRef.current = [];
    setStrokes([]);
    setActiveStroke(null);
    setTypedText('');
    setPhase('open');
    emitChange([], '');
    onReopen?.();
  }, [cancelRewind, cancelTimers, disabled, emitChange, onReopen]);

  const renderedStrokes = useMemo(() => {
    const list = activeStroke ? [...strokes, activeStroke] : strokes;
    return list.map((s) => ({
      id: s.id,
      d: buildVariableWidthPath(s.points, safeWeight, safeSmoothing),
    }));
  }, [activeStroke, safeSmoothing, safeWeight, strokes]);

  const hasDrawnInk = strokes.length > 0 || activeStroke !== null;
  const hasContent = typedMode ? typedText.trim().length > 0 : hasDrawnInk;
  const isSoftening = phase === 'softening';
  const isSigned = phase === 'signed';
  const isAutoInk = inkColor === 'currentColor' || !inkColor;

  const surfaceTransition = reducedMotion
    ? { duration: 0 }
    : {
        layout: {
          type: 'spring' as const,
          stiffness: 350,
          damping: 30,
          mass: 0.78,
        },
        borderRadius: {
          type: 'spring' as const,
          stiffness: 350,
          damping: 30,
          mass: 0.78,
        },
        opacity: { duration: 0.2 },
        scale: { type: 'spring' as const, stiffness: 360, damping: 28 },
      };

  const contentTransition = reducedMotion
    ? { duration: 0 }
    : { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <LayoutGroup id={`${baseId}-group`}>
      <div
        className={cx(
          'relative flex w-full items-center justify-center',
          className,
        )}
        style={{
          width: typeof width === 'number' ? `${width}px` : width,
          height: `${safeHeight}px`,
        }}
      >
        {/* Continuous morphing surface sharing stable layoutId & geometry */}
        <motion.div
          layout={!reducedMotion}
          layoutId={`${baseId}-surface`}
          initial={false}
          animate={{
            borderRadius: isSigned ? 9999 : safeRadius,
            scale: isSoftening && !reducedMotion ? 0.972 : 1,
            opacity: isSoftening && !reducedMotion ? 0.78 : 1,
          }}
          transition={surfaceTransition}
          className={cx(
            'relative overflow-hidden border border-black/[0.12] bg-white text-neutral-950 dark:border-white/[0.14] dark:bg-neutral-950 dark:text-white',
            isSigned
              ? 'inline-flex shadow-[0_8px_22px_-12px_rgba(0,0,0,0.24),0_1px_2px_rgba(0,0,0,0.06)] dark:shadow-[0_10px_26px_-12px_rgba(0,0,0,0.72)]'
              : 'flex w-full flex-col shadow-[0_14px_30px_-20px_rgba(0,0,0,0.22),0_2px_6px_-2px_rgba(0,0,0,0.05)] dark:shadow-[0_16px_34px_-18px_rgba(0,0,0,0.76)]',
            disabled && 'opacity-65',
          )}
          style={{
            borderRadius: isSigned ? 9999 : safeRadius,
          }}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {isSigned ? (
              <motion.button
                key="signed-pill-content"
                layout={reducedMotion ? false : 'position'}
                type="button"
                disabled={disabled}
                onClick={handleReopen}
                aria-label={`${signedLabel}. Activate to reopen and sign again.`}
                initial={
                  reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.94 }
                }
                animate={{ opacity: 1, scale: 1 }}
                exit={
                  reducedMotion
                    ? { opacity: 0, pointerEvents: 'none' }
                    : { opacity: 0, scale: 0.94, pointerEvents: 'none' }
                }
                transition={contentTransition}
                className={cx(
                  'group relative z-10 inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-[13px] font-medium tracking-[-0.01em] text-neutral-950 transition-colors hover:bg-black/[0.03] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neutral-950 dark:text-white dark:hover:bg-white/[0.05] dark:focus-visible:ring-white',
                  disabled ? 'cursor-not-allowed' : 'cursor-pointer',
                )}
              >
                <motion.span
                  initial={reducedMotion ? false : { scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : {
                          delay: 0.06,
                          type: 'spring',
                          stiffness: 480,
                          damping: 24,
                        }
                  }
                  className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-neutral-950 text-white shadow-xs dark:bg-white dark:text-neutral-950"
                >
                  <Check className="h-3 w-3 stroke-[2.75]" aria-hidden="true" />
                </motion.span>
                <span>{signedLabel}</span>
                <span className="ml-0.5 text-[11px] font-normal text-neutral-500 transition-colors group-hover:text-neutral-950 dark:text-neutral-400 dark:group-hover:text-white">
                  · Sign again
                </span>
              </motion.button>
            ) : (
              <motion.div
                key="open-slip-content"
                layout={reducedMotion ? false : 'position'}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={
                  reducedMotion
                    ? { opacity: 0, pointerEvents: 'none' }
                    : {
                        opacity: 0,
                        pointerEvents: 'none',
                        transition: { duration: 0.12 },
                      }
                }
                transition={contentTransition}
                className="relative z-10 flex w-full flex-col"
              >
                {/* Subtle paper archival inner top edge highlight */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/90 dark:bg-white/[0.08]"
                />

                {/* Delicate corner registration hairlines */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-3 h-2 w-2 border-l border-t border-black/[0.12] dark:border-white/[0.14]"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-3 h-2 w-2 border-r border-t border-black/[0.12] dark:border-white/[0.14]"
                />

                {/* Drawing / Typing Surface */}
                {typedMode ? (
                  <div
                    className="relative flex w-full flex-col justify-end px-5 pb-6 pt-8"
                    style={{ height: `${safeHeight - 38}px` }}
                  >
                    <label htmlFor={`${baseId}-typed`} className="sr-only">
                      Type your signature
                    </label>
                    <input
                      id={`${baseId}-typed`}
                      type="text"
                      disabled={disabled}
                      value={typedText}
                      onChange={(e) => {
                        if (disabledRef.current) return;
                        const nextVal = e.target.value;
                        setTypedText(nextVal);
                        emitChange([], nextVal);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && typedText.trim()) {
                          e.preventDefault();
                          handleManualConfirm();
                        }
                      }}
                      placeholder={placeholder}
                      className="w-full border-b border-dashed border-black/[0.22] bg-transparent pb-1.5 text-center font-serif text-[28px] italic tracking-[-0.01em] outline-none placeholder:font-sans placeholder:text-[13px] placeholder:not-italic placeholder:text-neutral-500 focus:border-neutral-950 dark:border-white/[0.22] dark:placeholder:text-neutral-400 dark:focus:border-white"
                      style={{
                        color: isAutoInk ? undefined : inkColor,
                      }}
                    />
                  </div>
                ) : (
                  <div
                    ref={drawAreaRef}
                    role="application"
                    aria-label={ariaLabel}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={(e) =>
                      finishStroke(false, e.currentTarget, e.pointerId)
                    }
                    onPointerCancel={(e) =>
                      finishStroke(true, e.currentTarget, e.pointerId)
                    }
                    onLostPointerCapture={(e) => {
                      if (activePointerIdRef.current === e.pointerId) {
                        finishStroke(true, e.currentTarget, e.pointerId);
                      }
                    }}
                    className={cx(
                      'relative w-full select-none',
                      disabled ? 'cursor-not-allowed' : 'cursor-crosshair',
                    )}
                    style={{
                      height: `${safeHeight - 38}px`,
                      touchAction: 'none',
                      WebkitTapHighlightColor: 'transparent',
                    }}
                  >
                    {/* Understated ruled signing baseline */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-5 bottom-[28%] border-b border-black/[0.12] dark:border-white/[0.14]"
                    />

                    {/* Tiny pen nib & whisper-quiet Sign here prompt */}
                    <motion.div
                      aria-hidden="true"
                      initial={false}
                      animate={{
                        opacity: hasDrawnInk ? 0 : 1,
                        y: hasDrawnInk ? 3 : 0,
                      }}
                      transition={
                        reducedMotion
                          ? { duration: 0 }
                          : { duration: 0.2, ease: [0.22, 1, 0.36, 1] }
                      }
                      className="pointer-events-none absolute bottom-[calc(28%+7px)] left-5 flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400"
                    >
                      <FountainNibIcon className="h-3.5 w-3.5 shrink-0 opacity-85" />
                      <span className="text-[12px] font-normal tracking-[0.01em]">
                        {placeholder}
                      </span>
                    </motion.div>

                    {/* Crisp scalable variable-width SVG ink layer */}
                    <svg
                      viewBox={`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`}
                      preserveAspectRatio="none"
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 h-full w-full"
                      style={{
                        color: isAutoInk ? undefined : inkColor,
                      }}
                    >
                      {renderedStrokes.map((stroke) => (
                        <path
                          key={stroke.id}
                          d={stroke.d}
                          fill="currentColor"
                        />
                      ))}
                    </svg>
                  </div>
                )}

                {/* Quiet tactile slip footer bar */}
                <div className="flex h-9 items-center justify-between gap-2 border-t border-black/[0.07] bg-neutral-50 px-3 dark:border-white/[0.08] dark:bg-white/[0.03]">
                  <div className="flex items-center gap-1">
                    {allowTypedFallback ? (
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          cancelTimers();
                          cancelRewind();
                          setTypedMode((m) => !m);
                        }}
                        aria-pressed={typedMode}
                        aria-label={
                          typedMode ? 'Draw signature' : 'Type signature'
                        }
                        className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md px-1.5 text-[11px] font-medium text-neutral-600 transition-colors hover:bg-black/[0.06] hover:text-neutral-950 disabled:cursor-not-allowed disabled:opacity-40 outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 dark:text-neutral-300 dark:hover:bg-white/[0.08] dark:hover:text-white dark:focus-visible:ring-white"
                      >
                        {typedMode ? (
                          <>
                            <PenLine className="h-3 w-3" aria-hidden="true" />
                            <span>Draw</span>
                          </>
                        ) : (
                          <>
                            <Keyboard className="h-3 w-3" aria-hidden="true" />
                            <span>Type</span>
                          </>
                        )}
                      </button>
                    ) : (
                      <span className="font-mono text-[10px] tracking-[0.06em] text-neutral-500 uppercase dark:text-neutral-400">
                        Ink
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    {!typedMode ? (
                      <button
                        type="button"
                        disabled={disabled || strokes.length === 0 || isRewinding}
                        onClick={handleUndo}
                        aria-label="Undo last stroke"
                        title="Undo"
                        className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-neutral-600 transition-colors hover:bg-black/[0.06] hover:text-neutral-950 disabled:cursor-not-allowed disabled:opacity-35 outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 dark:text-neutral-300 dark:hover:bg-white/[0.08] dark:hover:text-white dark:focus-visible:ring-white"
                      >
                        <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ) : null}

                    <button
                      type="button"
                      disabled={disabled || !hasContent || isRewinding}
                      onClick={handleClear}
                      aria-label="Clear signature"
                      title="Clear"
                      className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-neutral-600 transition-colors hover:bg-black/[0.06] hover:text-neutral-950 disabled:cursor-not-allowed disabled:opacity-35 outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 dark:text-neutral-300 dark:hover:bg-white/[0.08] dark:hover:text-white dark:focus-visible:ring-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    {allowManualConfirm ? (
                      <button
                        type="button"
                        disabled={disabled || !hasContent || isRewinding}
                        onClick={handleManualConfirm}
                        className="ml-0.5 inline-flex h-6 cursor-pointer items-center gap-1 rounded-full bg-neutral-950 px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-30 outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 dark:focus-visible:ring-white"
                      >
                        <Check
                          className="h-3 w-3 stroke-[2.5]"
                          aria-hidden="true"
                        />
                        <span>Done</span>
                      </button>
                    ) : null}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </LayoutGroup>
  );
}
