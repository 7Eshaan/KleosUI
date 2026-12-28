'use client';

import React, {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

export interface DitherTimerProps {
  /** Total countdown duration in seconds. Defaults to 1500 (25:00). */
  durationSeconds?: number;
  /** Optional small editorial label shown at top-left. */
  label?: string;
  /** Start counting down immediately on mount. */
  autoStart?: boolean;
  /** Fired once each time the countdown reaches 00:00. */
  onComplete?: () => void;
  /** Fired whenever the running state changes. */
  onRunningChange?: (running: boolean) => void;
  /** Fired when the timer is reset. */
  onReset?: () => void;
  /** Pixel grid density along the horizontal axis (48–128). */
  pixelColumns?: number;
  /** Deep ink background color. */
  inkColor?: string;
  /** Cobalt horizon shadow color. */
  cobaltColor?: string;
  /** Pale cream highlight & display text color. */
  creamColor?: string;
  /** Warm orange sun midtone color. */
  orangeColor?: string;
  /** Vermilion sunset glow color. */
  vermilionColor?: string;
  /** Compact sizing preset for tight gallery tiles. */
  compact?: boolean;
  className?: string;
}

// 8x8 Bayer ordered dithering threshold matrix normalized to [0, 1)
const BAYER_8X8: readonly number[] = [
  0, 48, 12, 60, 3, 51, 15, 63,
  32, 16, 44, 28, 35, 19, 47, 31,
  8, 56, 4, 52, 11, 59, 7, 55,
  40, 24, 36, 20, 43, 27, 39, 23,
  2, 50, 14, 62, 1, 49, 13, 61,
  34, 18, 46, 30, 33, 17, 45, 29,
  10, 58, 6, 54, 9, 57, 5, 53,
  42, 26, 38, 22, 41, 25, 37, 21,
].map((v) => (v + 0.5) / 64);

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

function parseHexRgb(
  hex: string,
  fallback: [number, number, number],
): [number, number, number] {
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

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function DitherTimer({
  durationSeconds = 1500,
  label = 'FOCUS',
  autoStart = false,
  onComplete,
  onRunningChange,
  onReset,
  pixelColumns = 84,
  inkColor = '#090910',
  cobaltColor = '#214AFF',
  creamColor = '#FFF0DC',
  orangeColor = '#FF8F2B',
  vermilionColor = '#EB382C',
  compact = false,
  className = '',
}: DitherTimerProps) {
  const prefersReducedMotion = useHydratedReducedMotion();
  const titleId = useId();

  const safeDurationSec = Math.max(1, Math.round(durationSeconds));
  const safeDurationMs = safeDurationSec * 1000;
  const cols = clamp(Math.round(pixelColumns), 44, 128);
  const rows = Math.round(cols * 0.68);

  const [running, setRunning] = useState(autoStart);
  const [remainingMs, setRemainingMs] = useState(safeDurationMs);
  const [completed, setCompleted] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const deadlineRef = useRef<number | null>(
    autoStart ? Date.now() + safeDurationMs : null,
  );
  const remainingRef = useRef<number>(safeDurationMs);
  const completedFiredRef = useRef<boolean>(false);
  const phaseRef = useRef<number>(0);

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const onRunningChangeRef = useRef(onRunningChange);
  onRunningChangeRef.current = onRunningChange;

  // Reset cleanly whenever durationSeconds prop changes
  const prevDurationRef = useRef(safeDurationMs);
  useEffect(() => {
    if (prevDurationRef.current === safeDurationMs) return;
    prevDurationRef.current = safeDurationMs;
    deadlineRef.current = null;
    remainingRef.current = safeDurationMs;
    completedFiredRef.current = false;
    setRunning(false);
    setCompleted(false);
    setRemainingMs(safeDurationMs);
  }, [safeDurationMs]);

  // Accurate deadline-driven countdown loop (zero setInterval drift)
  useEffect(() => {
    if (!running) {
      deadlineRef.current = null;
      return;
    }

    if (deadlineRef.current === null) {
      deadlineRef.current = Date.now() + remainingRef.current;
    }

    const tick = () => {
      if (deadlineRef.current === null) return;
      const left = Math.max(0, deadlineRef.current - Date.now());
      remainingRef.current = left;
      setRemainingMs(left);
      if (!prefersReducedMotion) {
        phaseRef.current += 0.08;
      }

      if (left <= 0) {
        deadlineRef.current = null;
        setRunning(false);
        setCompleted(true);
        onRunningChangeRef.current?.(false);
        setAnnouncement('Timer complete');
        if (!completedFiredRef.current) {
          completedFiredRef.current = true;
          onCompleteRef.current?.();
        }
      }
    };

    tick();
    const intervalId = window.setInterval(tick, 60);
    return () => {
      window.clearInterval(intervalId);
    };
  }, [prefersReducedMotion, running]);

  const handleToggleStartPause = useCallback(() => {
    if (running) {
      if (deadlineRef.current !== null) {
        const left = Math.max(0, deadlineRef.current - Date.now());
        remainingRef.current = left;
        setRemainingMs(left);
      }
      deadlineRef.current = null;
      setRunning(false);
      onRunningChange?.(false);
      setAnnouncement('Timer paused');
      return;
    }

    // Starting from 00:00 automatically restarts cleanly
    const startingMs =
      remainingRef.current <= 0 ? safeDurationMs : remainingRef.current;
    remainingRef.current = startingMs;
    completedFiredRef.current = false;
    setCompleted(false);
    setRemainingMs(startingMs);
    deadlineRef.current = Date.now() + startingMs;
    setRunning(true);
    onRunningChange?.(true);
    setAnnouncement('Timer started');
  }, [onRunningChange, running, safeDurationMs]);

  const handleReset = useCallback(() => {
    deadlineRef.current = null;
    remainingRef.current = safeDurationMs;
    completedFiredRef.current = false;
    setRunning(false);
    setCompleted(false);
    setRemainingMs(safeDurationMs);
    onRunningChange?.(false);
    onReset?.();
    setAnnouncement('Timer reset');
  }, [onReset, onRunningChange, safeDurationMs]);

  const progress = clamp(remainingMs / safeDurationMs, 0, 1);
  const displaySeconds = Math.ceil(remainingMs / 1000);
  const clockText = formatClock(displaySeconds);

  // Ordered-dither pixel sunset disc + undulating horizon wave renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (canvas.width !== cols || canvas.height !== rows) {
      canvas.width = cols;
      canvas.height = rows;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette: readonly [number, number, number][] = [
      parseHexRgb(inkColor, [9, 9, 16]),
      parseHexRgb(cobaltColor, [33, 74, 255]),
      parseHexRgb(vermilionColor, [235, 56, 44]),
      parseHexRgb(orangeColor, [255, 143, 43]),
      parseHexRgb(creamColor, [255, 240, 220]),
    ];

    const img = ctx.createImageData(cols, rows);
    const data = img.data;
    const aspect = cols / rows;

    // Sun disc drains downward into the horizon as progress moves 1 -> 0
    const horizonBase = 0.66;
    const sunCx = 0.5;
    const sunCy = horizonBase + 0.34 - progress * 0.66;
    const sunRadius = 0.27 + 0.05 * progress;
    const wavePhase = prefersReducedMotion ? 0 : phaseRef.current;

    for (let y = 0; y < rows; y += 1) {
      const ny = (y + 0.5) / rows;
      for (let x = 0; x < cols; x += 1) {
        const nx = (x + 0.5) / cols;

        // Gentle undulating horizon ridge
        const wave =
          horizonBase +
          0.032 * Math.sin(nx * Math.PI * 3.0 + wavePhase * 0.45) +
          0.016 * Math.cos(nx * Math.PI * 6.2 - 0.8);

        const dx = (nx - sunCx) * aspect;
        const dy = ny - sunCy;
        const dist = Math.hypot(dx, dy);

        let energy = 0;

        if (ny <= wave) {
          // Sky & setting sun disc above horizon
          const disc = clamp(1 - dist / Math.max(0.01, sunRadius), 0, 1);
          const halo = Math.exp(-dist * (3.1 - progress * 0.85)) * (0.28 + 0.52 * progress);
          const horizonGlow =
            Math.exp(-Math.abs(wave - ny) * 9.5) * (0.14 + 0.46 * progress);

          // Upper sky stays dark ink, blooming through cobalt -> vermilion -> orange -> cream
          energy =
            Math.pow(disc, 0.72) * (0.42 + 0.58 * progress) +
            halo * 0.62 +
            horizonGlow * 0.45;

          // Keep the crisp sun disc clearly readable as it sinks
          if (dist < sunRadius * 0.94) {
            const innerLift = 0.36 + 0.64 * Math.pow(progress, 0.55);
            energy = Math.max(energy, (0.55 + 0.45 * disc) * innerLift);
          }
        } else {
          // Stepped water/print reflection below the horizon wave
          const below = ny - wave;
          const ripple =
            0.03 * Math.sin(below * 42 - wavePhase * 1.1) * (1 + below * 4);
          const reflectSpread = Math.abs(nx - sunCx + ripple) / (0.26 + below * 1.15);
          const reflectBeam = Math.exp(-reflectSpread * reflectSpread * 2.2);
          const depthFade = Math.exp(-below * 4.4);
          energy =
            reflectBeam * depthFade * (0.2 + 0.68 * progress) +
            Math.exp(-below * 8.5) * (0.12 + 0.22 * progress);
        }

        // Map continuous energy [0..1] onto 5-stop ordered Bayer dither ramp
        const scaled = clamp(energy, 0, 1) * (palette.length - 1);
        const lowIdx = Math.floor(scaled);
        const highIdx = Math.min(palette.length - 1, lowIdx + 1);
        const frac = scaled - lowIdx;

        const threshold = BAYER_8X8[(y & 7) * 8 + (x & 7)];
        const chosen = palette[frac > threshold ? highIdx : lowIdx];

        const idx = (y * cols + x) * 4;
        data[idx] = chosen[0];
        data[idx + 1] = chosen[1];
        data[idx + 2] = chosen[2];
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
  }, [
    cobaltColor,
    cols,
    creamColor,
    inkColor,
    orangeColor,
    prefersReducedMotion,
    progress,
    rows,
    vermilionColor,
  ]);

  const isAtStart = !running && remainingMs >= safeDurationMs && !completed;

  return (
    <section
      aria-labelledby={titleId}
      data-timer-state={completed ? 'complete' : running ? 'running' : 'paused'}
      style={{ backgroundColor: inkColor }}
      className={`relative flex w-full flex-col justify-between overflow-hidden rounded-[24px] border border-white/12 text-[#FFF0DC] shadow-[0_18px_40px_-16px_rgba(9,9,16,0.65)] ${
        compact ? 'h-[214px] max-w-[214px] p-3.5' : 'aspect-square max-w-[300px] p-5'
      } ${className}`}
    >
      {/* Screen-reader announcements strictly on state changes (no per-second spam) */}
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>

      {/* Top row: minimal label + accessible Start/Pause and Reset buttons */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            aria-hidden="true"
            style={{
              backgroundColor: running
                ? orangeColor
                : completed
                  ? cobaltColor
                  : 'rgba(255, 240, 220, 0.35)',
            }}
            className="h-1.5 w-1.5 shrink-0 rounded-full"
          />
          <h3
            id={titleId}
            style={{ color: creamColor }}
            className={`truncate font-mono uppercase tracking-[0.14em] opacity-75 ${
              compact ? 'text-[9.5px]' : 'text-[10.5px]'
            }`}
          >
            {completed ? 'DONE' : label}
          </h3>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleStartPause}
            aria-label={running ? 'Pause timer' : completed ? 'Restart timer' : 'Start timer'}
            aria-pressed={running}
            style={{ color: creamColor }}
            className={`inline-flex cursor-pointer items-center justify-center rounded-full border border-white/18 bg-white/[0.08] transition-colors hover:bg-white/[0.16] outline-none focus-visible:ring-2 focus-visible:ring-[#FFF0DC] focus-visible:ring-offset-2 focus-visible:ring-offset-[#090910] ${
              compact ? 'h-7 w-7' : 'h-8 px-3 text-[11.5px] font-medium gap-1.5'
            }`}
          >
            {running ? (
              <>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 12 12"
                  width="10"
                  height="10"
                  fill="currentColor"
                >
                  <rect x="2" y="1.5" width="3" height="9" rx="0.8" />
                  <rect x="7" y="1.5" width="3" height="9" rx="0.8" />
                </svg>
                {!compact ? <span>Pause</span> : null}
              </>
            ) : (
              <>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 12 12"
                  width="10"
                  height="10"
                  fill="currentColor"
                >
                  <path d="M3 1.8L10.2 6L3 10.2V1.8Z" />
                </svg>
                {!compact ? <span>{completed ? 'Again' : 'Start'}</span> : null}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleReset}
            disabled={isAtStart}
            aria-label="Reset timer"
            style={{ color: creamColor }}
            className={`inline-flex cursor-pointer items-center justify-center rounded-full border border-white/14 bg-white/[0.05] transition-colors hover:bg-white/[0.14] disabled:cursor-not-allowed disabled:opacity-35 outline-none focus-visible:ring-2 focus-visible:ring-[#FFF0DC] focus-visible:ring-offset-2 focus-visible:ring-offset-[#090910] ${
              compact ? 'h-7 w-7' : 'h-8 w-8'
            }`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              width="13"
              height="13"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3.2 7.5A4.8 4.8 0 1 1 4.6 11.4" />
              <polyline points="3.2 4.2 3.2 7.5 6.5 7.5" />
            </svg>
          </button>
        </div>
      </div>

      {/* Large tabular cream countdown digits */}
      <div className={compact ? 'mt-1.5' : 'mt-2.5'}>
        <time
          data-timer-display="true"
          dateTime={`PT${displaySeconds}S`}
          style={{ color: creamColor }}
          className={`block font-semibold leading-none tracking-[-0.045em] tabular-nums ${
            compact ? 'text-[38px]' : 'text-[56px]'
          }`}
        >
          {clockText}
        </time>
      </div>

      {/* Ordered-dither pixel sunset stage visibly draining with progress */}
      <div
        className={`relative mt-auto overflow-hidden rounded-[14px] border border-white/10 ${
          compact ? 'h-[100px]' : 'h-[146px]'
        }`}
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          data-dither-progress={progress.toFixed(3)}
          style={{ imageRendering: 'pixelated' }}
          className="block h-full w-full"
        />
      </div>
    </section>
  );
}
