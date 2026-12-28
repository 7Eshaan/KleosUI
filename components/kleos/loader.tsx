'use client';

import React, { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';

export const LOADER_VARIANTS = [
  'spinner',
  'dots',
  'bars',
  'dot-matrix',
  'dither',
  'ascii',
  'ascii-line',
  'ascii-braille',
  'ascii-blocks',
  'ascii-bounce',
  'morph',
  'comet',
  'scramble',
  'metaballs',
  'newton',
  'helix',
  'percent',
] as const;

export type LoaderVariant = (typeof LOADER_VARIANTS)[number];

export interface LoaderProps {
  /** Visual variant to render. */
  variant?: LoaderVariant;
  /** Base dimension in pixels. Scales SVG geometry and ASCII typography cleanly. */
  size?: number;
  /** Playback speed multiplier (e.g. 0.5 for half speed, 2 for double speed). */
  speed?: number;
  /** Accessible status label announced to assistive technology. */
  label?: string;
  /** Optional determinate progress value from 0 to 100. */
  progress?: number;
  /** Character alphabet used by the 'scramble' variant. */
  scrambleChars?: string;
  /** Optional target string for the 'scramble' variant to sweep across. */
  scrambleText?: string;
  /** Number of glyph slots for the 'scramble' variant when scrambleText is omitted. */
  scrambleLength?: number;
  /** Manually pause animation timers (useful for static previews or thumbnails). */
  paused?: boolean;
  /** Additional CSS classes applied to the wrapper. */
  className?: string;
  /** Inline styles applied to the wrapper. */
  style?: React.CSSProperties;
}

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

// JS engines can disagree on the last digits of trigonometric results.
// Serialize the same subpixel precision on the server and in the browser.
function svgNumber(value: number): string {
  return value.toFixed(5);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

// 4x4 Bayer ordered dithering matrix (normalized to 0..15)
const BAYER_4X4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

const ASCII_CLASSIC = ['|', '/', '—', '\\'];
const ASCII_BRAILLE = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
const ASCII_BLOCK_LEVELS = ['▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'];

// True geometric contour generators (N evenly sampled perimeter points around center 24,24)
const MORPH_POINT_COUNT = 48;

interface Point2D {
  x: number;
  y: number;
}

function samplePolygonPerimeter(vertices: Point2D[], count: number): Point2D[] {
  const n = vertices.length;
  const segLengths: number[] = [];
  let total = 0;
  for (let i = 0; i < n; i++) {
    const a = vertices[i]!;
    const b = vertices[(i + 1) % n]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    segLengths.push(len);
    total += len;
  }

  const out: Point2D[] = [];
  for (let k = 0; k < count; k++) {
    let target = (k / count) * total;
    let segIdx = 0;
    while (segIdx < n - 1 && target > segLengths[segIdx]!) {
      target -= segLengths[segIdx]!;
      segIdx++;
    }
    const a = vertices[segIdx]!;
    const b = vertices[(segIdx + 1) % n]!;
    const segLen = segLengths[segIdx] || 1;
    const t = clamp(target / segLen, 0, 1);
    out.push({
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
    });
  }
  return out;
}

function buildMorphShapes(): Point2D[][] {
  const cxPos = 24;
  const cyPos = 24;
  const r = 15.5;

  // 0: Circle
  const circle: Point2D[] = [];
  for (let i = 0; i < MORPH_POINT_COUNT; i++) {
    const theta = -Math.PI / 2 + (i / MORPH_POINT_COUNT) * Math.PI * 2;
    circle.push({
      x: cxPos + Math.cos(theta) * r,
      y: cyPos + Math.sin(theta) * r,
    });
  }

  // 1: Squircle (superellipse n = 4.2)
  const squircle: Point2D[] = [];
  const exp = 2 / 4.2;
  const sqR = 15.2;
  for (let i = 0; i < MORPH_POINT_COUNT; i++) {
    const theta = -Math.PI / 2 + (i / MORPH_POINT_COUNT) * Math.PI * 2;
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);
    squircle.push({
      x: cxPos + Math.sign(cos) * Math.pow(Math.abs(cos), exp) * sqR,
      y: cyPos + Math.sign(sin) * Math.pow(Math.abs(sin), exp) * sqR,
    });
  }

  // 2: Diamond (4-gon starting at top)
  const diamond = samplePolygonPerimeter(
    [
      { x: cxPos, y: cyPos - 17.5 },
      { x: cxPos + 17.5, y: cyPos },
      { x: cxPos, y: cyPos + 17.5 },
      { x: cxPos - 17.5, y: cyPos },
    ],
    MORPH_POINT_COUNT,
  );

  // 3: Equilateral Triangle (starting at top apex)
  const triR = 18;
  const triangle = samplePolygonPerimeter(
    [0, 1, 2].map((i) => {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
      return { x: cxPos + Math.cos(a) * triR, y: cyPos + 2 + Math.sin(a) * triR };
    }),
    MORPH_POINT_COUNT,
  );

  // 4: Regular Hexagon (starting at top vertex)
  const hexR = 16.5;
  const hexagon = samplePolygonPerimeter(
    [0, 1, 2, 3, 4, 5].map((i) => {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 6;
      return { x: cxPos + Math.cos(a) * hexR, y: cyPos + Math.sin(a) * hexR };
    }),
    MORPH_POINT_COUNT,
  );

  return [circle, squircle, diamond, triangle, hexagon];
}

const MORPH_SHAPES = buildMorphShapes();

function buildMorphPath(phase: number): string {
  const shapeCount = MORPH_SHAPES.length;
  const cycle = ((phase * 0.72) % shapeCount + shapeCount) % shapeCount;
  const idxA = Math.floor(cycle);
  const idxB = (idxA + 1) % shapeCount;
  const localT = cycle - idxA;
  // Brief hold at each pure geometry, then smooth cubic tween
  const hold = 0.22;
  const rawTween = localT < hold ? 0 : (localT - hold) / (1 - hold);
  const t = easeInOutCubic(clamp(rawTween, 0, 1));

  const shapeA = MORPH_SHAPES[idxA]!;
  const shapeB = MORPH_SHAPES[idxB]!;

  let d = '';
  for (let i = 0; i < MORPH_POINT_COUNT; i++) {
    const pA = shapeA[i]!;
    const pB = shapeB[i]!;
    const x = pA.x + (pB.x - pA.x) * t;
    const y = pA.y + (pB.y - pA.y) * t;
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)} `;
  }
  return `${d}Z`;
}

// Deterministic hash for hydration-safe scramble glyphs
function deterministicGlyph(chars: string, seed: number): string {
  if (!chars.length) return '#';
  const hashed = Math.abs((Math.imul(seed + 1, 2654435761) >>> 0)) % chars.length;
  return chars[hashed] ?? '#';
}

function getFpsForVariant(variant: LoaderVariant): number {
  switch (variant) {
    case 'ascii':
    case 'ascii-line':
    case 'ascii-braille':
    case 'ascii-blocks':
    case 'ascii-bounce':
      return 14;
    case 'scramble':
      return 16;
    case 'dither':
    case 'dot-matrix':
      return 24;
    case 'percent':
      return 30;
    default:
      return 60;
  }
}

function useVisibleClock(
  ref: React.RefObject<HTMLSpanElement | null>,
  speed: number,
  fps: number,
  paused: boolean,
): number {
  const [phase, setPhase] = useState<number>(0);
  const [isOnScreen, setIsOnScreen] = useState<boolean>(true);
  const [isDocVisible, setIsDocVisible] = useState<boolean>(true);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsOnScreen(entry.isIntersecting);
        }
      },
      { threshold: 0.01 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibility = () => {
      setIsDocVisible(document.visibilityState !== 'hidden');
    };
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const shouldRun = !paused && isOnScreen && isDocVisible;

  useEffect(() => {
    if (!shouldRun) return;
    let rafId = 0;
    let lastTick = performance.now();
    let lastEmit = lastTick;
    let accum = 0;
    const throttle = fps < 58;
    const minInterval = throttle ? 1000 / Math.max(1, fps) - 1 : 0;
    const safeSpeed = Math.max(0.05, speed);

    const step = (now: number) => {
      const dt = Math.min((now - lastTick) / 1000, 0.1);
      lastTick = now;
      accum += dt * safeSpeed;

      if (!throttle || now - lastEmit >= minInterval) {
        const delta = accum;
        accum = 0;
        lastEmit = now;
        if (delta > 0) {
          setPhase((prev) => prev + delta);
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [shouldRun, speed, fps]);

  return phase;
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

export function Loader({
  variant = 'spinner',
  size = 24,
  speed = 1,
  label = 'Loading',
  progress,
  scrambleChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+-*#',
  scrambleText,
  scrambleLength = 6,
  paused = false,
  className,
  style,
}: LoaderProps) {
  const prefersReducedMotion = useHydratedReducedMotion();
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const rawId = useId();
  const uid = useMemo(() => rawId.replace(/[^a-zA-Z0-9_-]/g, ''), [rawId]);

  const isDeterminate =
    typeof progress === 'number' && Number.isFinite(progress);
  const clampedProgress = isDeterminate ? clamp(progress, 0, 100) : 0;

  // Pause clock when paused, reduced motion is active, or for static determinate states
  const staticDeterminate =
    isDeterminate &&
    (variant === 'percent' ||
      variant === 'spinner' ||
      variant === 'bars' ||
      variant === 'dot-matrix' ||
      variant === 'dither' ||
      variant === 'ascii-line' ||
      variant === 'ascii-blocks' ||
      variant === 'comet');

  const fps = getFpsForVariant(variant);
  const phase = useVisibleClock(
    rootRef,
    speed,
    fps,
    paused || prefersReducedMotion || staticDeterminate,
  );

  const safeSize = Math.max(12, size);
  const monoFontSize = Math.max(10, Math.round(safeSize * 0.56));

  const renderGraphic = () => {
    switch (variant) {
      case 'spinner': {
        const radius = 18;
        const circumference = 2 * Math.PI * radius;
        if (isDeterminate) {
          const offset = circumference * (1 - clampedProgress / 100);
          return (
            <svg
              width={safeSize}
              height={safeSize}
              viewBox="0 0 48 48"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="24"
                cy="24"
                r={radius}
                stroke="currentColor"
                strokeOpacity="0.16"
                strokeWidth="4"
              />
              <circle
                cx="24"
                cy="24"
                r={radius}
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                transform="rotate(-90 24 24)"
              />
            </svg>
          );
        }

        const angle = prefersReducedMotion ? -90 : (phase * 310) % 360;
        const sweepFrac = prefersReducedMotion
          ? 0.28
          : 0.22 + 0.34 * (0.5 + 0.5 * Math.sin(phase * 2.6));
        const dash = circumference * sweepFrac;
        return (
          <svg
            width={safeSize}
            height={safeSize}
            viewBox="0 0 48 48"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="24"
              cy="24"
              r={radius}
              stroke="currentColor"
              strokeOpacity="0.15"
              strokeWidth="4"
            />
            <circle
              cx="24"
              cy="24"
              r={radius}
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={`${dash.toFixed(2)} ${circumference.toFixed(2)}`}
              transform={`rotate(${angle.toFixed(2)} 24 24)`}
            />
          </svg>
        );
      }

      case 'dots': {
        const positions = [11, 24, 37];
        return (
          <svg
            width={safeSize}
            height={safeSize}
            viewBox="0 0 48 48"
            fill="none"
            aria-hidden="true"
          >
            {positions.map((cxPos, idx) => {
              const wave = prefersReducedMotion
                ? 0
                : Math.sin(phase * 5.4 - idx * 0.95);
              const lift = Math.max(0, wave);
              const cyPos = 26 - lift * 9;
              const r = 4.1 + lift * 1.1;
              const opacity = prefersReducedMotion ? 0.5 + idx * 0.22 : 0.42 + lift * 0.58;
              return (
                <circle
                  key={idx}
                  cx={cxPos}
                  cy={svgNumber(cyPos)}
                  r={svgNumber(r)}
                  fill="currentColor"
                  fillOpacity={svgNumber(opacity)}
                />
              );
            })}
          </svg>
        );
      }

      case 'bars': {
        const barCount = 5;
        return (
          <svg
            width={safeSize}
            height={safeSize}
            viewBox="0 0 48 48"
            fill="none"
            aria-hidden="true"
          >
            {Array.from({ length: barCount }, (_, idx) => {
              const x = 6 + idx * 8;
              let ratio: number;
              if (isDeterminate) {
                const segStart = (idx / barCount) * 100;
                const segWidth = 100 / barCount;
                const local = clamp((clampedProgress - segStart) / segWidth, 0, 1);
                ratio = 0.22 + local * 0.78;
              } else if (prefersReducedMotion) {
                ratio = [0.42, 0.74, 0.95, 0.62, 0.36][idx] ?? 0.5;
              } else {
                const wave = 0.5 + 0.5 * Math.sin(phase * 5.2 - idx * 0.72);
                ratio = 0.2 + Math.pow(wave, 1.4) * 0.8;
              }
              const h = 32 * ratio;
              const y = 24 - h / 2;
              return (
                <rect
                  key={idx}
                  x={x}
                  y={svgNumber(y)}
                  width="4.5"
                  height={svgNumber(h)}
                  rx="2.25"
                  fill="currentColor"
                  fillOpacity={svgNumber(0.35 + ratio * 0.65)}
                />
              );
            })}
          </svg>
        );
      }

      case 'dot-matrix': {
        const grid = 3;
        return (
          <svg
            width={safeSize}
            height={safeSize}
            viewBox="0 0 48 48"
            fill="none"
            aria-hidden="true"
          >
            {Array.from({ length: grid * grid }, (_, idx) => {
              const row = Math.floor(idx / grid);
              const col = idx % grid;
              const cxPos = 10 + col * 14;
              const cyPos = 10 + row * 14;

              let intensity: number;
              if (isDeterminate) {
                const threshold = ((idx + 0.5) / (grid * grid)) * 100;
                intensity = clampedProgress >= threshold ? 1 : 0.16;
              } else if (prefersReducedMotion) {
                intensity = (row + col) % 2 === 0 ? 0.9 : 0.3;
              } else {
                const diag = row + col;
                const wave = 0.5 + 0.5 * Math.sin(phase * 4.8 - diag * 0.95);
                intensity = 0.16 + Math.pow(wave, 1.8) * 0.84;
              }

              const r = 3.2 + intensity * 1.4;
              return (
                <circle
                  key={idx}
                  cx={cxPos}
                  cy={svgNumber(cyPos)}
                  r={svgNumber(r)}
                  fill="currentColor"
                  fillOpacity={svgNumber(intensity)}
                />
              );
            })}
          </svg>
        );
      }

      case 'dither': {
        const level = isDeterminate
          ? (clampedProgress / 100) * 16
          : prefersReducedMotion
            ? 9
            : 2 + (0.5 + 0.5 * Math.sin(phase * 3.1)) * 13.5;

        return (
          <svg
            width={safeSize}
            height={safeSize}
            viewBox="0 0 48 48"
            fill="none"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            {BAYER_4X4.map((threshold, idx) => {
              const row = Math.floor(idx / 4);
              const col = idx % 4;
              const delta = level - threshold;
              const on = delta > 0;
              const opacity = on ? clamp(0.45 + delta * 0.25, 0.45, 1) : 0.12;
              return (
                <rect
                  key={idx}
                  x={6 + col * 9.5}
                  y={6 + row * 9.5}
                  width="7.5"
                  height="7.5"
                  rx="1"
                  fill="currentColor"
                  fillOpacity={svgNumber(opacity)}
                />
              );
            })}
          </svg>
        );
      }

      case 'ascii': {
        const idx = prefersReducedMotion
          ? 0
          : Math.floor(phase * 8) % ASCII_CLASSIC.length;
        return (
          <span
            aria-hidden="true"
            className="inline-flex items-center justify-center font-mono leading-none font-semibold select-none"
            style={{
              fontSize: `${Math.round(safeSize * 0.72)}px`,
              minWidth: `${safeSize}px`,
              height: `${safeSize}px`,
            }}
          >
            {ASCII_CLASSIC[idx]}
          </span>
        );
      }

      case 'ascii-line': {
        const trackLen = 8;
        let bar: string;
        if (isDeterminate) {
          const filled = Math.round((clampedProgress / 100) * trackLen);
          bar = `${'='.repeat(filled)}${' '.repeat(trackLen - filled)}`;
        } else if (prefersReducedMotion) {
          bar = '===     ';
        } else {
          const span = 3;
          const pos = Math.floor(phase * 10) % (trackLen + span);
          const chars = Array.from({ length: trackLen }, (_, i) => {
            const dist = i - (pos - span);
            return dist >= 0 && dist < span ? '=' : ' ';
          });
          bar = chars.join('');
        }
        return (
          <span
            aria-hidden="true"
            className="inline-flex items-center justify-center font-mono leading-none whitespace-pre select-none"
            style={{
              fontSize: `${monoFontSize}px`,
              height: `${safeSize}px`,
            }}
          >
            {`[${bar}]`}
          </span>
        );
      }

      case 'ascii-braille': {
        const idx = prefersReducedMotion
          ? 0
          : Math.floor(phase * 11) % ASCII_BRAILLE.length;
        return (
          <span
            aria-hidden="true"
            className="inline-flex items-center justify-center font-mono leading-none select-none"
            style={{
              fontSize: `${Math.round(safeSize * 0.85)}px`,
              minWidth: `${safeSize}px`,
              height: `${safeSize}px`,
            }}
          >
            {ASCII_BRAILLE[idx]}
          </span>
        );
      }

      case 'ascii-blocks': {
        const cols = 5;
        const blocks = Array.from({ length: cols }, (_, i) => {
          let norm: number;
          if (isDeterminate) {
            const segStart = (i / cols) * 100;
            const segW = 100 / cols;
            norm = clamp((clampedProgress - segStart) / segW, 0, 1);
          } else if (prefersReducedMotion) {
            norm = [0.25, 0.55, 0.85, 0.55, 0.25][i] ?? 0.5;
          } else {
            norm = 0.5 + 0.5 * Math.sin(phase * 6.5 - i * 0.8);
          }
          const idx = Math.round(norm * (ASCII_BLOCK_LEVELS.length - 1));
          return ASCII_BLOCK_LEVELS[idx] ?? '▁';
        }).join('');

        return (
          <span
            aria-hidden="true"
            className="inline-flex items-center justify-center font-mono leading-none tracking-[0.04em] select-none"
            style={{
              fontSize: `${Math.round(safeSize * 0.62)}px`,
              height: `${safeSize}px`,
            }}
          >
            {blocks}
          </span>
        );
      }

      case 'ascii-bounce': {
        const slots = 5;
        let pos: number;
        if (prefersReducedMotion) {
          pos = 2;
        } else {
          const period = (slots - 1) * 2;
          const step = Math.floor(phase * 9) % period;
          pos = step < slots ? step : period - step;
        }
        const cells = Array.from({ length: slots }, (_, i) =>
          i === pos ? '●' : '·',
        ).join('');
        return (
          <span
            aria-hidden="true"
            className="inline-flex items-center justify-center font-mono leading-none whitespace-pre select-none"
            style={{
              fontSize: `${monoFontSize}px`,
              height: `${safeSize}px`,
            }}
          >
            {`[${cells}]`}
          </span>
        );
      }

      case 'morph': {
        const d = buildMorphPath(prefersReducedMotion ? 0.5 : phase);
        const rot = prefersReducedMotion ? 0 : (phase * 28) % 360;
        return (
          <svg
            width={safeSize}
            height={safeSize}
            viewBox="0 0 48 48"
            fill="none"
            aria-hidden="true"
          >
            <g transform={`rotate(${rot.toFixed(2)} 24 24)`}>
              <path
                d={d}
                fill="currentColor"
                fillOpacity="0.14"
                stroke="currentColor"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
            </g>
          </svg>
        );
      }

      case 'comet': {
        const gradId = `kleos-comet-${uid}`;
        const r = 17.5;
        const circumference = 2 * Math.PI * r;
        const angle = isDeterminate
          ? -90 + (clampedProgress / 100) * 360
          : prefersReducedMotion
            ? -30
            : (phase * 340) % 360;
        const tailFraction = isDeterminate
          ? clamp(clampedProgress / 100, 0.04, 0.96)
          : 0.62;
        const tailLen = circumference * tailFraction;

        return (
          <svg
            width={safeSize}
            height={safeSize}
            viewBox="0 0 48 48"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0" />
                <stop offset="65%" stopColor="currentColor" stopOpacity="0.55" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="1" />
              </linearGradient>
            </defs>
            <circle
              cx="24"
              cy="24"
              r={svgNumber(r)}
              stroke="currentColor"
              strokeOpacity="0.1"
              strokeWidth="2"
            />
            <g transform={`rotate(${angle.toFixed(2)} 24 24)`}>
              <circle
                cx="24"
                cy="24"
                r={r}
                stroke={`url(#${gradId})`}
                strokeWidth="3.6"
                strokeLinecap="round"
                strokeDasharray={`${tailLen.toFixed(2)} ${circumference.toFixed(2)}`}
                transform="rotate(-90 24 24)"
              />
              <circle cx="24" cy={24 - r} r="3.4" fill="currentColor" />
            </g>
          </svg>
        );
      }

      case 'scramble': {
        const target = scrambleText && scrambleText.length > 0 ? scrambleText : null;
        const count = target ? target.length : Math.max(1, scrambleLength);
        const frame = Math.floor(phase * 14);
        const settleCursor = target
          ? Math.floor(phase * 4) % (count + 4)
          : -1;

        const glyphs = Array.from({ length: count }, (_, idx) => {
          if (prefersReducedMotion) {
            return target ? target[idx] : deterministicGlyph(scrambleChars, idx);
          }
          if (target && idx < settleCursor) {
            return target[idx];
          }
          return deterministicGlyph(scrambleChars, frame * 31 + idx * 17);
        }).join('');

        return (
          <span
            aria-hidden="true"
            className="inline-flex items-center justify-center font-mono leading-none tracking-[0.12em] tabular-nums select-none"
            style={{
              fontSize: `${monoFontSize}px`,
              height: `${safeSize}px`,
            }}
          >
            {glyphs}
          </span>
        );
      }

      case 'metaballs': {
        const filterId = `kleos-goo-${uid}`;
        const t = prefersReducedMotion ? 0.8 : phase * 2.5;
        const x1 = 24 + Math.cos(t) * 11.5;
        const y1 = 24 + Math.sin(t * 1.0) * 6.5;
        const x2 = 24 - Math.cos(t) * 11.5;
        const y2 = 24 - Math.sin(t * 1.0) * 6.5;

        return (
          <svg
            width={safeSize}
            height={safeSize}
            viewBox="0 0 48 48"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <filter id={filterId} x="-25%" y="-25%" width="150%" height="150%">
                <feGaussianBlur
                  in="SourceGraphic"
                  stdDeviation="3.4"
                  result="blur"
                />
                <feColorMatrix
                  in="blur"
                  mode="matrix"
                  values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 21 -8"
                  result="goo"
                />
                <feComposite in="SourceGraphic" in2="goo" operator="atop" />
              </filter>
            </defs>
            <g filter={`url(#${filterId})`}>
              <circle cx="24" cy="24" r="6.2" fill="currentColor" />
              <circle cx={svgNumber(x1)} cy={svgNumber(y1)} r="5.4" fill="currentColor" />
              <circle cx={svgNumber(x2)} cy={svgNumber(y2)} r="5.4" fill="currentColor" />
            </g>
          </svg>
        );
      }

      case 'newton': {
        const swing = prefersReducedMotion ? 0.35 : Math.sin(phase * 3.8);
        const leftAngle = swing < 0 ? swing * 0.65 : 0; // radians
        const rightAngle = swing > 0 ? swing * 0.65 : 0;
        const pivotY = 8;
        const ropeLen = 24;
        const xs = [12, 18, 24, 30, 36];

        return (
          <svg
            width={safeSize * 1.25}
            height={safeSize}
            viewBox="0 0 48 40"
            fill="none"
            aria-hidden="true"
          >
            <line
              x1="6"
              y1={pivotY}
              x2="42"
              y2={pivotY}
              stroke="currentColor"
              strokeOpacity="0.28"
              strokeWidth="2"
              strokeLinecap="round"
            />
            {xs.map((pivotX, i) => {
              const angle = i === 0 ? leftAngle : i === 4 ? rightAngle : 0;
              const bx = pivotX + Math.sin(angle) * ropeLen;
              const by = pivotY + Math.cos(angle) * ropeLen;
              return (
                <g key={i}>
                  <line
                    x1={pivotX}
                    y1={pivotY}
                    x2={svgNumber(bx)}
                    y2={svgNumber(by)}
                    stroke="currentColor"
                    strokeOpacity="0.32"
                    strokeWidth="1.25"
                  />
                  <circle cx={svgNumber(bx)} cy={svgNumber(by)} r="3" fill="currentColor" />
                </g>
              );
            })}
          </svg>
        );
      }

      case 'helix': {
        const pairs = 6;
        return (
          <svg
            width={safeSize * 1.25}
            height={safeSize}
            viewBox="0 0 54 40"
            fill="none"
            aria-hidden="true"
          >
            {Array.from({ length: pairs }, (_, i) => {
              const x = 7 + i * 8;
              const a = prefersReducedMotion
                ? i * 0.72
                : phase * 4.2 + i * 0.72;
              const yA = 20 + Math.sin(a) * 11;
              const yB = 20 - Math.sin(a) * 11;
              const depthA = 0.5 + 0.5 * Math.cos(a);
              const depthB = 1 - depthA;
              const rA = 2.0 + depthA * 1.7;
              const rB = 2.0 + depthB * 1.7;

              return (
                <g key={i}>
                  <line
                    x1={x}
                    y1={svgNumber(yA)}
                    x2={x}
                    y2={svgNumber(yB)}
                    stroke="currentColor"
                    strokeOpacity="0.18"
                    strokeWidth="1.2"
                  />
                  <circle
                    cx={x}
                    cy={svgNumber(yB)}
                    r={svgNumber(rB)}
                    fill="currentColor"
                    fillOpacity={svgNumber(0.28 + depthB * 0.72)}
                  />
                  <circle
                    cx={x}
                    cy={svgNumber(yA)}
                    r={svgNumber(rA)}
                    fill="currentColor"
                    fillOpacity={svgNumber(0.28 + depthA * 0.72)}
                  />
                </g>
              );
            })}
          </svg>
        );
      }

      case 'percent': {
        const displayPct = isDeterminate
          ? Math.round(clampedProgress)
          : prefersReducedMotion
            ? 64
            : Math.round(((phase * 28) % 100 + 100) % 100);
        const r = 19;
        const circumference = 2 * Math.PI * r;
        const offset = circumference * (1 - displayPct / 100);
        const ringSize = Math.max(32, Math.round(safeSize * 1.35));

        return (
          <span
            aria-hidden="true"
            className="relative inline-flex items-center justify-center"
            style={{ width: ringSize, height: ringSize }}
          >
            <svg
              width={ringSize}
              height={ringSize}
              viewBox="0 0 48 48"
              fill="none"
            >
              <circle
                cx="24"
                cy="24"
                r={r}
                stroke="currentColor"
                strokeOpacity="0.14"
                strokeWidth="3.2"
              />
              <circle
                cx="24"
                cy="24"
                r={r}
                stroke="currentColor"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                transform="rotate(-90 24 24)"
              />
            </svg>
            <span
              className="absolute font-mono leading-none font-semibold tracking-tight tabular-nums select-none"
              style={{ fontSize: `${Math.max(8, Math.round(ringSize * 0.26))}px` }}
            >
              {displayPct}%
            </span>
          </span>
        );
      }
    }
  };

  return (
    <span
      ref={rootRef}
      role={isDeterminate ? 'progressbar' : 'status'}
      aria-label={label}
      aria-valuemin={isDeterminate ? 0 : undefined}
      aria-valuemax={isDeterminate ? 100 : undefined}
      aria-valuenow={isDeterminate ? Math.round(clampedProgress) : undefined}
      className={cx('inline-flex items-center justify-center align-middle', className)}
      style={style}
    >
      {renderGraphic()}
      <span className="sr-only">
        {isDeterminate ? `${label} (${Math.round(clampedProgress)}%)` : label}
      </span>
    </span>
  );
}
