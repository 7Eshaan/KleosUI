'use client';

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

export interface RibbedLightProps {
  /** Controlled brightness value (within min..max). */
  value?: number;
  /** Initial brightness value when uncontrolled. */
  defaultValue?: number;
  /** Minimum value. */
  min?: number;
  /** Maximum value. */
  max?: number;
  /** Keyboard and drag snapping step. */
  step?: number;
  /** Number of vertical lenticular glass ribs across the track. */
  ribs?: number;
  /** Track height in pixels. */
  height?: number;
  /** Accessible label for the dimmer slider. */
  label?: string;
  /** Disables pointer and keyboard interaction. */
  disabled?: boolean;
  /** Fired continuously as the dimmer value changes. */
  onValueChange?: (value: number) => void;
  /** Fired when a drag or keyboard adjustment commits. */
  onValueCommit?: (value: number) => void;
  /** Deep shadow / frame ink color. */
  inkColor?: string;
  /** Cool cobalt chromatic refraction band. */
  cobaltColor?: string;
  /** Luminous core cream highlight. */
  creamColor?: string;
  /** Warm orange mid-glow band. */
  orangeColor?: string;
  /** Vermilion chromatic transition band. */
  vermilionColor?: string;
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

function parseHexRgb(hex: string, fallback: [number, number, number]): [number, number, number] {
  const clean = hex.trim().replace('#', '');
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  return fallback;
}

function lerpRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  const k = clamp(t, 0, 1);
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ];
}

function rgbStr(c: [number, number, number]): string {
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): string {
  return rgbStr(lerpRgb(a, b, t));
}

function rgba(c: [number, number, number], alpha: number): string {
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

export function RibbedLight({
  value,
  defaultValue = 68,
  min = 0,
  max = 100,
  step = 1,
  ribs = 36,
  height = 104,
  label = 'Light intensity',
  disabled = false,
  onValueChange,
  onValueCommit,
  inkColor = '#090910',
  cobaltColor = '#214AFF',
  creamColor = '#FFF0DC',
  orangeColor = '#FF8F2B',
  vermilionColor = '#EB382C',
  className = '',
}: RibbedLightProps) {
  const prefersReducedMotion = useHydratedReducedMotion();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const lastCommittedRef = useRef<number>(defaultValue);

  const safeMin = Number.isFinite(min) ? min : 0;
  const safeMax = Number.isFinite(max) && max > safeMin ? max : safeMin + 100;
  const safeStep = Number.isFinite(step) && step > 0 ? step : 1;
  const safeRibs = clamp(Math.round(ribs), 12, 72);
  const safeHeight = clamp(Math.round(height), 68, 160);

  const snapValue = useCallback(
    (raw: number): number => {
      const clamped = clamp(raw, safeMin, safeMax);
      const snapped =
        safeMin + Math.round((clamped - safeMin) / safeStep) * safeStep;
      const decimals = (String(safeStep).split('.')[1] ?? '').length;
      return clamp(Number(snapped.toFixed(decimals)), safeMin, safeMax);
    },
    [safeMax, safeMin, safeStep],
  );

  const isControlled = value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState(() =>
    snapValue(defaultValue),
  );
  const [isDragging, setIsDragging] = useState(false);

  const currentValue = snapValue(isControlled ? value : uncontrolledValue);
  const progress = (currentValue - safeMin) / (safeMax - safeMin);
  const displayPercent = Math.round(progress * 100);

  const emitChange = useCallback(
    (nextRaw: number) => {
      const next = snapValue(nextRaw);
      if (next === currentValue) return next;
      if (!isControlled) {
        setUncontrolledValue(next);
      }
      onValueChange?.(next);
      return next;
    },
    [currentValue, isControlled, onValueChange, snapValue],
  );

  // Measure canvas container for crisp DPR-scaled lenticular glass rendering
  const [size, setSize] = useState<{ width: number; height: number }>({
    width: 400,
    height: safeHeight,
  });

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    };

    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [safeHeight]);

  // Procedural fluted lenticular glass renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || size.width <= 0 || size.height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = size.width;
    const h = size.height;

    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    const ink = parseHexRgb(inkColor, [9, 9, 16]);
    const cobalt = parseHexRgb(cobaltColor, [33, 74, 255]);
    const cream = parseHexRgb(creamColor, [255, 240, 220]);
    const orange = parseHexRgb(orangeColor, [255, 143, 43]);
    const vermilion = parseHexRgb(vermilionColor, [235, 56, 44]);

    // Deep obsidian ink base
    ctx.fillStyle = mixRgb(ink, ink, 0);
    ctx.fillRect(0, 0, w, h);

    const ribW = w / safeRibs;
    const activeEdge = clamp(progress, 0, 1);
    const intensity = 0.22 + 0.78 * Math.pow(activeEdge, 0.75);

    for (let i = 0; i < safeRibs; i += 1) {
      const x0 = i * ribW;
      const rx = (i + 0.5) / safeRibs;

      // Undulating chromatic horizon wave shifted subtly with dimmer progress
      const wavePhase = activeEdge * 1.35;
      const horizonY =
        0.5 +
        0.135 * Math.sin(rx * Math.PI * 2.25 - 0.55 + wavePhase) +
        0.055 * Math.cos(rx * Math.PI * 4.3 + 0.35 - wavePhase * 0.5);

      // Luminous illumination across lit span + optical bleed past thumb into cobalt dark glass
      const distPast = rx - activeEdge;
      let lit = 0;
      if (distPast <= 0) {
        // Lit region: swells warmly toward the thumb edge
        const nearThumb = Math.exp(-Math.pow((activeEdge - rx) * 3.8, 2));
        lit = clamp((0.68 + 0.32 * nearThumb) * intensity, 0, 1);
      } else {
        // Unlit side: smooth optical refraction falloff through cobalt into near-black
        lit = clamp(Math.exp(-distPast * 7.8) * intensity * 0.92, 0, 1);
      }

      // Faint ambient cobalt refraction even on the unlit fluted glass
      const ambientCobalt = clamp(0.14 + 0.24 * Math.exp(-Math.abs(distPast) * 3.2), 0, 0.45);

      // Render 3 vertical prism sub-slices inside each rib for true cylindrical refraction step
      const sliceCount = 3;
      const sliceW = ribW / sliceCount;

      for (let s = 0; s < sliceCount; s += 1) {
        const sx = x0 + s * sliceW;
        const lensOffset = (s - 1) * 0.038;
        const cy = clamp(horizonY + lensOffset, 0.16, 0.84);
        const spread = 0.22 + 0.28 * lit;

        const grad = ctx.createLinearGradient(sx, 0, sx, h);

        const sTopCobalt = clamp(cy - spread * 1.45, 0.02, 0.96);
        const sTopVerm = clamp(cy - spread * 0.82, 0.03, 0.97);
        const sTopOrange = clamp(cy - spread * 0.36, 0.04, 0.98);
        const sCore = clamp(cy, 0.05, 0.95);
        const sBotOrange = clamp(cy + spread * 0.38, 0.06, 0.98);
        const sBotVerm = clamp(cy + spread * 0.85, 0.07, 0.99);
        const sBotCobalt = clamp(cy + spread * 1.48, 0.08, 0.995);

        const cobaltTone = lerpRgb(ink, cobalt, Math.max(ambientCobalt, lit * 0.92));
        const vermTone = lerpRgb(cobalt, vermilion, clamp(lit * 1.15, 0, 1));
        const orangeTone = lerpRgb(vermilion, orange, clamp(lit * 1.2, 0, 1));
        const coreTone =
          lit > 0.34
            ? lerpRgb(orange, cream, clamp((lit - 0.34) / 0.52, 0, 1))
            : lerpRgb(cobaltTone, vermTone, clamp(lit / 0.34, 0, 1));

        grad.addColorStop(0, mixRgb(ink, cobalt, ambientCobalt * 0.35));
        grad.addColorStop(sTopCobalt, rgbStr(cobaltTone));
        grad.addColorStop(sTopVerm, mixRgb(cobaltTone, vermTone, lit));
        grad.addColorStop(sTopOrange, mixRgb(cobaltTone, orangeTone, lit));
        grad.addColorStop(sCore, rgbStr(coreTone));
        grad.addColorStop(sBotOrange, mixRgb(cobaltTone, orangeTone, lit * 0.95));
        grad.addColorStop(sBotVerm, mixRgb(cobaltTone, vermTone, lit * 0.88));
        grad.addColorStop(sBotCobalt, rgbStr(cobaltTone));
        grad.addColorStop(1, mixRgb(ink, cobalt, ambientCobalt * 0.25));

        ctx.fillStyle = grad;
        ctx.fillRect(sx, 0, sliceW + 0.4, h);
      }

      // Cylindrical lenticular glass groove + specular ridge overlay per rib
      const ribShade = ctx.createLinearGradient(x0, 0, x0 + ribW, 0);
      const specAlpha = 0.09 + 0.22 * lit;
      ribShade.addColorStop(0, rgba(ink, 0.72));
      ribShade.addColorStop(0.14, rgba(cream, specAlpha));
      ribShade.addColorStop(0.32, rgba(cream, specAlpha * 0.28));
      ribShade.addColorStop(0.62, 'rgba(0, 0, 0, 0)');
      ribShade.addColorStop(0.84, rgba(cobalt, 0.08 + 0.08 * lit));
      ribShade.addColorStop(1, rgba(ink, 0.68));

      ctx.fillStyle = ribShade;
      ctx.fillRect(x0, 0, ribW + 0.3, h);
    }

    // Subtle upper glass specular edge & bottom recess shadow
    const bevel = ctx.createLinearGradient(0, 0, 0, h);
    bevel.addColorStop(0, rgba(cream, 0.16));
    bevel.addColorStop(0.14, 'rgba(0, 0, 0, 0)');
    bevel.addColorStop(0.84, 'rgba(0, 0, 0, 0)');
    bevel.addColorStop(1, rgba(ink, 0.48));
    ctx.fillStyle = bevel;
    ctx.fillRect(0, 0, w, h);

    ctx.restore();
  }, [
    cobaltColor,
    creamColor,
    inkColor,
    orangeColor,
    progress,
    safeRibs,
    size.height,
    size.width,
    vermilionColor,
  ]);

  const thumbInset = 18;

  const valueFromClientX = useCallback(
    (clientX: number): number => {
      const el = trackRef.current;
      if (!el) return currentValue;
      const rect = el.getBoundingClientRect();
      const usable = Math.max(1, rect.width - thumbInset * 2);
      const ratio = clamp((clientX - (rect.left + thumbInset)) / usable, 0, 1);
      return snapValue(safeMin + ratio * (safeMax - safeMin));
    },
    [currentValue, safeMax, safeMin, snapValue],
  );

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (disabled) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;

      activePointerIdRef.current = event.pointerId;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.focus({ preventScroll: true });
      setIsDragging(true);

      const next = emitChange(valueFromClientX(event.clientX));
      lastCommittedRef.current = next;
    },
    [disabled, emitChange, valueFromClientX],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (disabled || activePointerIdRef.current !== event.pointerId) return;
      const next = emitChange(valueFromClientX(event.clientX));
      lastCommittedRef.current = next;
    },
    [disabled, emitChange, valueFromClientX],
  );

  const finishPointer = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (activePointerIdRef.current !== event.pointerId) return;
      activePointerIdRef.current = null;
      setIsDragging(false);
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      onValueCommit?.(lastCommittedRef.current);
    },
    [onValueCommit],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (disabled) return;
      const coarse = safeStep * 10;
      let target: number | null = null;

      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowUp':
          target = currentValue + (event.shiftKey ? coarse : safeStep);
          break;
        case 'ArrowLeft':
        case 'ArrowDown':
          target = currentValue - (event.shiftKey ? coarse : safeStep);
          break;
        case 'PageUp':
          target = currentValue + coarse;
          break;
        case 'PageDown':
          target = currentValue - coarse;
          break;
        case 'Home':
          target = safeMin;
          break;
        case 'End':
          target = safeMax;
          break;
        default:
          return;
      }

      event.preventDefault();
      const next = emitChange(target);
      onValueCommit?.(next);
    },
    [currentValue, disabled, emitChange, onValueCommit, safeMax, safeMin, safeStep],
  );

  const thumbLeftPx =
    thumbInset + Math.max(0, size.width - thumbInset * 2) * progress;

  const fallbackBg = `linear-gradient(90deg, ${cobaltColor} 0%, ${vermilionColor} 32%, ${orangeColor} 56%, ${creamColor} ${Math.round(progress * 100)}%, ${inkColor} ${Math.min(100, Math.round(progress * 100) + 14)}%)`;

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-valuemin={safeMin}
      aria-valuemax={safeMax}
      aria-valuenow={currentValue}
      aria-valuetext={`${displayPercent}%`}
      aria-disabled={disabled || undefined}
      data-dragging={isDragging ? 'true' : 'false'}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishPointer}
      onPointerCancel={finishPointer}
      onKeyDown={handleKeyDown}
      style={{
        height: `${safeHeight}px`,
        backgroundColor: inkColor,
        backgroundImage: fallbackBg,
        touchAction: 'pan-y',
      }}
      className={`group relative w-full max-w-[440px] select-none overflow-hidden rounded-[24px] border border-white/15 shadow-[0_14px_34px_-14px_rgba(9,9,16,0.55),inset_0_1px_0_rgba(255,240,220,0.18)] outline-none focus-visible:ring-2 focus-visible:ring-[#214AFF] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-neutral-950 ${
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-ew-resize'
      } ${className}`}
    >
      {/* Procedural lenticular glass canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Crisp vertical white thumb with layered optical shadow */}
      <span
        aria-hidden="true"
        data-ribbed-thumb="true"
        style={{
          left: `${thumbLeftPx}px`,
          transition:
            isDragging || prefersReducedMotion
              ? 'none'
              : 'left 110ms cubic-bezier(0.22, 1, 0.36, 1), transform 140ms ease',
          transform: `translate3d(-50%, -50%, 0) scaleY(${isDragging ? 1.05 : 1})`,
        }}
        className="pointer-events-none absolute top-1/2 z-10 h-[66%] w-[6px] rounded-full bg-white shadow-[0_2px_10px_rgba(9,9,16,0.68),0_0_0_1px_rgba(255,255,255,0.45),0_0_18px_rgba(255,240,220,0.6)]"
      />

      {/* Large white sun icon (left) + legible percent readout (right) */}
      <div className="pointer-events-none relative z-20 flex h-full w-full items-center justify-between px-5">
        <span
          aria-hidden="true"
          style={{
            opacity: 0.62 + 0.38 * progress,
            transform: prefersReducedMotion
              ? 'none'
              : `scale(${0.92 + 0.1 * progress})`,
            transition: prefersReducedMotion
              ? 'none'
              : 'opacity 140ms ease, transform 180ms ease',
          }}
          className="inline-flex h-8 w-8 items-center justify-center text-white drop-shadow-[0_2px_8px_rgba(9,9,16,0.65)]"
        >
          <svg
            viewBox="0 0 28 28"
            width="28"
            height="28"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          >
            <circle cx="14" cy="14" r="5" fill="currentColor" stroke="none" />
            <line x1="14" y1="2.8" x2="14" y2="5.6" />
            <line x1="14" y1="22.4" x2="14" y2="25.2" />
            <line x1="2.8" y1="14" x2="5.6" y2="14" />
            <line x1="22.4" y1="14" x2="25.2" y2="14" />
            <line x1="6.1" y1="6.1" x2="8.1" y2="8.1" />
            <line x1="19.9" y1="19.9" x2="21.9" y2="21.9" />
            <line x1="21.9" y1="6.1" x2="19.9" y2="8.1" />
            <line x1="8.1" y1="19.9" x2="6.1" y2="21.9" />
          </svg>
        </span>

        <span
          data-ribbed-value="true"
          className="rounded-full bg-[#090910]/45 px-2.5 py-1 text-[16px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-[#FFF0DC] shadow-[0_1px_6px_rgba(9,9,16,0.45)] backdrop-blur-[2px]"
        >
          {displayPercent}%
        </span>
      </div>
    </div>
  );
}
