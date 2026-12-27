'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from 'react';

export interface AsciiFooterProps {
  /** Brand word or short display phrase rendered as a sampled dot/glyph canvas. */
  text?: string;
  /** Copyright or colophon line rendered above the lettering. */
  copyright?: React.ReactNode;
  /** Label for the back-to-top control. */
  backToTopLabel?: string;
  /** Show or hide the colophon bar (copyright and back-to-top action). */
  showColophon?: boolean;
  /** Show or hide the back-to-top button inside the colophon bar. */
  showBackToTop?: boolean;
  /** Scroll target for the back-to-top action ('window' or a scrollable container ref). */
  scrollTarget?: 'window' | React.RefObject<HTMLElement | null>;
  /** Callback invoked when the back-to-top action is activated. */
  onBackToTop?: () => void;
  /** Callback invoked when a glyph ripple is triggered via pointer or keyboard. */
  onRipple?: (origin: { x: number; y: number }) => void;
  /** Ordered ASCII glyph ramp from sparse/cool to dense/hot. */
  glyphs?: string;
  /** Target cell size in CSS pixels controlling dot/glyph density (clamped 4–12). */
  cellSize?: number;
  /** Pointer trail decay duration in seconds (clamped 0.3–3.5). */
  trailDuration?: number;
  /** Expanding tap/keyboard ripple duration in seconds (clamped 0.6–4). */
  rippleDuration?: number;
  /** Optional pointer influence radius in CSS pixels (scales with width when omitted). */
  pointerRadius?: number;
  /** Optional fixed height for the lettering canvas in CSS pixels (responsive when omitted). */
  canvasHeight?: number;
  /** Custom ink color for resting dots and glyphs (adapts to light/dark monochrome when omitted). */
  inkColor?: string;
  /** Optional highlight color blended into energized trails and ripples (defaults to inkColor). */
  accentColor?: string;
  /** Disables interactive pointer trails and ripples while keeping static lettering crisp. */
  disabled?: boolean;
  /** Accessible label for the interactive lettering canvas button. */
  ariaLabel?: string;
  /** Additional classes applied to the root footer element. */
  className?: string;
}

interface RippleRing {
  x: number;
  y: number;
  age: number;
}

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

const DEFAULT_TEXT = 'Kleos';
const DEFAULT_GLYPHS = '.:-=+*#%@';
const COLD_THRESHOLD = 0.04;
const MAX_ACTIVE_RINGS = 6;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

function hashNoise(cell: number, frame: number): number {
  let value = (cell * 374761393 + frame * 668265263) | 0;
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
}

function parseColorToRgb(raw: string): RgbColor | null {
  const value = raw.trim();
  const hex6 = /^#([0-9a-f]{6})$/i.exec(value);
  if (hex6) {
    const n = Number.parseInt(hex6[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  const hex3 = /^#([0-9a-f]{3})$/i.exec(value);
  if (hex3) {
    const [r, g, b] = hex3[1];
    return {
      r: Number.parseInt(r + r, 16),
      g: Number.parseInt(g + g, 16),
      b: Number.parseInt(b + b, 16),
    };
  }
  const rgbMatch =
    /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)/i.exec(value);
  if (rgbMatch) {
    return {
      r: clamp(Math.round(Number(rgbMatch[1])), 0, 255),
      g: clamp(Math.round(Number(rgbMatch[2])), 0, 255),
      b: clamp(Math.round(Number(rgbMatch[3])), 0, 255),
    };
  }
  return null;
}

function mixRgb(a: RgbColor, b: RgbColor, t: number): string {
  const k = clamp(t, 0, 1);
  const r = Math.round(a.r + (b.r - a.r) * k);
  const g = Math.round(a.g + (b.g - a.g) * k);
  const bl = Math.round(a.b + (b.b - a.b) * k);
  return `rgb(${r} ${g} ${bl})`;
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

export function AsciiFooter({
  text = DEFAULT_TEXT,
  copyright = '© 2026 Kleos Studio',
  backToTopLabel = 'Back to top',
  showColophon = true,
  showBackToTop = true,
  scrollTarget = 'window',
  onBackToTop,
  onRipple,
  glyphs = DEFAULT_GLYPHS,
  cellSize = 7,
  trailDuration = 1.2,
  rippleDuration = 2.0,
  pointerRadius,
  canvasHeight,
  inkColor,
  accentColor,
  disabled = false,
  ariaLabel,
  className,
}: AsciiFooterProps) {
  const surfaceRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const burstRef = useRef<(() => void) | null>(null);
  const onRippleRef = useRef(onRipple);
  onRippleRef.current = onRipple;

  const reducedMotion = useHydratedReducedMotion();
  const isDark = useHydratedDarkTheme();

  const displayWord = useMemo(() => {
    const trimmed = text.trim();
    return trimmed.length > 0 ? trimmed : DEFAULT_TEXT;
  }, [text]);

  const glyphRamp = useMemo(() => {
    const chars = Array.from(glyphs.trim());
    return chars.length > 0 ? chars : Array.from(DEFAULT_GLYPHS);
  }, [glyphs]);

  const safeCellSize = clamp(cellSize, 4, 12);
  const safeTrailDuration = clamp(trailDuration, 0.3, 3.5);
  const safeRippleDuration = clamp(rippleDuration, 0.6, 4);

  const resolvedInk = inkColor ?? (isDark ? '#f5f5f5' : '#0a0a0a');
  const resolvedAccent = accentColor ?? resolvedInk;

  const handleBackToTop = useCallback(() => {
    const behavior: ScrollBehavior = reducedMotion ? 'auto' : 'smooth';
    if (scrollTarget === 'window') {
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior });
      }
    } else if (scrollTarget?.current) {
      scrollTarget.current.scrollTo({ top: 0, behavior });
    }
    onBackToTop?.();
  }, [onBackToTop, reducedMotion, scrollTarget]);

  useEffect(() => {
    const surface = surfaceRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!surface || !canvas || !ctx) return;

    let active = true;
    let width = 0;
    let height = 0;
    let cellWidth = 0;
    let cellHeight = 0;
    let cols = 0;
    let rows = 0;
    let offsetX = 0;
    let offsetY = 0;
    let glyphFont = '';
    let mask = new Float32Array(0);
    let heat = new Float32Array(0);
    let rings: RippleRing[] = [];
    let pointer: { x: number; y: number } | null = null;
    let lastPointer: { x: number; y: number } | null = null;
    let proximity = 0;
    let rafId = 0;
    let previousTime = 0;
    let clock = 0;

    const inkRgb = parseColorToRgb(resolvedInk);
    const accentRgb = parseColorToRgb(resolvedAccent);
    const blendAccent = Boolean(
      inkRgb &&
        accentRgb &&
        (inkRgb.r !== accentRgb.r ||
          inkRgb.g !== accentRgb.g ||
          inkRgb.b !== accentRgb.b),
    );

    const getRadius = () =>
      pointerRadius !== undefined && Number.isFinite(pointerRadius)
        ? clamp(pointerRadius, 18, 180)
        : clamp(width * 0.085, 28, 88);

    function paint() {
      if (!ctx || !canvas || !cols || !rows) return;
      ctx.clearRect(0, 0, width, height);
      ctx.font = glyphFont;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const dotRadius = Math.min(cellWidth, cellHeight) * 0.43;
      const rad = getRadius();
      const maxSpan = Math.hypot(width, height) * 0.62;
      const bandWidth = Math.max(16, Math.min(34, width * 0.045));

      const ringBands = rings.map(({ x, y, age }) => {
        const progress = clamp(age / safeRippleDuration, 0, 1);
        const eased = 1 - (1 - progress) ** 3;
        return {
          x,
          y,
          radius: 8 + eased * maxSpan,
          strength: 0.78 * (1 - progress) ** 1.8 * Math.min(1, progress * 7),
        };
      });

      const shimmerFrame = Math.floor(clock / 0.07);
      const lastGlyphIndex = glyphRamp.length - 1;

      for (let row = 0; row < rows; row++) {
        const stagger = (row % 2) * 0.5;
        for (let col = 0; col < cols; col++) {
          const index = row * cols + col;
          const density = mask[index];
          if (density < 0.03) continue;

          let x = offsetX + (col + 0.5 + stagger) * cellWidth;
          let y = offsetY + (row + 0.5) * cellHeight;
          let warmth = heat[index];

          if (pointer && proximity > 0) {
            const dx = pointer.x - x;
            const dy = pointer.y - y;
            const dist = Math.hypot(dx, dy);
            const q = dist / rad;
            if (q < 1) {
              warmth = Math.max(warmth, 0.96 * proximity * (1 - q * q) ** 2);
            }
            if (dist > 0.001 && dist < rad * 1.9) {
              const falloff = 1 - (dist / (rad * 1.9)) ** 2;
              const pull = Math.min(dist * 0.55, 5.5 * proximity * falloff ** 2);
              x += (dx / dist) * pull;
              y += (dy / dist) * pull;
            }
          }

          for (let r = 0; r < ringBands.length; r++) {
            const ring = ringBands[r];
            const dx = x - ring.x;
            const dy = y - ring.y;
            const dist = Math.hypot(dx, dy);
            const delta = (dist - ring.radius) / bandWidth;
            if (Math.abs(delta) < 2.6) {
              const wave = Math.exp(-delta * delta);
              warmth += ring.strength * wave;
              if (dist > 0.001) {
                const push = wave * ring.strength * 3.2;
                x += (dx / dist) * push;
                y += (dy / dist) * push;
              }
            }
          }

          warmth = Math.min(1, warmth * (0.58 + 0.42 * density));

          if (warmth <= COLD_THRESHOLD) {
            ctx.fillStyle = resolvedInk;
            ctx.globalAlpha = Math.min(1, 0.42 + 0.58 * density);
            ctx.beginPath();
            ctx.arc(
              x,
              y,
              Math.max(0.45, dotRadius * Math.sqrt(density)),
              0,
              Math.PI * 2,
            );
            ctx.fill();
          } else {
            const shimmer =
              (hashNoise(index, shimmerFrame) - 0.5) *
              1.5 *
              Math.min(1, warmth * 2);
            const glyphIndex = clamp(
              Math.floor(warmth * lastGlyphIndex + 0.5 + shimmer),
              0,
              lastGlyphIndex,
            );
            ctx.fillStyle =
              blendAccent && inkRgb && accentRgb
                ? mixRgb(inkRgb, accentRgb, Math.min(1, warmth * 1.25))
                : resolvedInk;
            ctx.globalAlpha = Math.min(1, 0.5 + 0.5 * density);
            ctx.fillText(glyphRamp[glyphIndex], x, y);
          }
        }
      }

      ctx.globalAlpha = 1;
    }

    function buildMask() {
      if (!active || !surface || !canvas || !ctx) return;
      const rect = surface.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      if (width < 8 || height < 8) return;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const computed = getComputedStyle(surface);
      const sansFamily =
        computed.fontFamily ||
        'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
      const monoFamily =
        computed.getPropertyValue('--font-mono').trim() ||
        'ui-monospace, SFMono-Regular, Menlo, monospace';

      // Sample crisp bold typography onto an offscreen canvas with zero clipping
      const sample = document.createElement('canvas');
      const maskCtx = sample.getContext('2d', { willReadFrequently: true });
      if (!maskCtx) return;

      sample.width = Math.ceil(width);
      sample.height = Math.ceil(height);

      const probeSize = 100;
      maskCtx.font = `800 ${probeSize}px ${sansFamily}`;
      maskCtx.textAlign = 'center';
      maskCtx.textBaseline = 'alphabetic';

      const probe = maskCtx.measureText(displayWord);
      const probeWidth = Math.max(
        1,
        probe.actualBoundingBoxLeft + probe.actualBoundingBoxRight ||
          probe.width,
      );
      const probeHeight = Math.max(
        1,
        probe.actualBoundingBoxAscent + probe.actualBoundingBoxDescent ||
          probeSize * 0.74,
      );

      // Fit full bold word within both width and height with breathing room
      const scaleX = (width * 0.92) / probeWidth;
      const scaleY = (height * 0.8) / probeHeight;
      const fittedSize = Math.max(16, Math.min(scaleX, scaleY) * probeSize);

      maskCtx.font = `800 ${fittedSize}px ${sansFamily}`;
      const metrics = maskCtx.measureText(displayWord);
      const ascent = metrics.actualBoundingBoxAscent || fittedSize * 0.72;
      const descent = metrics.actualBoundingBoxDescent || fittedSize * 0.08;
      const left = metrics.actualBoundingBoxLeft || metrics.width / 2;
      const right = metrics.actualBoundingBoxRight || metrics.width / 2;

      const centerX = (width + left - right) / 2;
      const baselineY = (height + ascent - descent) / 2;

      maskCtx.clearRect(0, 0, sample.width, sample.height);
      maskCtx.fillStyle = '#ffffff';
      maskCtx.fillText(displayWord, centerX, baselineY);

      const pixels = maskCtx.getImageData(
        0,
        0,
        sample.width,
        sample.height,
      ).data;

      // Adapt effective cell size downward on compact surfaces so lettering stays sharp
      const responsiveCap = Math.max(4, Math.min(width / 56, height / 18));
      const sizePx = clamp(Math.min(safeCellSize, responsiveCap), 4, 12);
      cellWidth = sizePx * 0.72;
      cellHeight = sizePx * 0.88;
      glyphFont = `600 ${sizePx}px ${monoFamily}`;

      cols = Math.max(1, Math.floor(width / cellWidth - 0.5));
      rows = Math.max(1, Math.floor(height / cellHeight));
      offsetX = (width - cols * cellWidth) / 2;
      offsetY = (height - rows * cellHeight) / 2;

      mask = new Float32Array(cols * rows);
      heat = new Float32Array(cols * rows);

      const sampleAlpha = (sx: number, sy: number) => {
        const px = clamp(Math.round(sx), 0, sample.width - 1);
        const py = clamp(Math.round(sy), 0, sample.height - 1);
        return pixels[(py * sample.width + px) * 4 + 3] / 255;
      };

      const sampleOffset = Math.min(cellWidth, cellHeight) * 0.38;
      for (let row = 0; row < rows; row++) {
        const stagger = (row % 2) * 0.5;
        for (let col = 0; col < cols; col++) {
          const cxPos = offsetX + (col + 0.5 + stagger) * cellWidth;
          const cyPos = offsetY + (row + 0.5) * cellHeight;
          const avg =
            (4 * sampleAlpha(cxPos, cyPos) +
              sampleAlpha(cxPos - sampleOffset, cyPos) +
              sampleAlpha(cxPos + sampleOffset, cyPos) +
              sampleAlpha(cxPos, cyPos - sampleOffset) +
              sampleAlpha(cxPos, cyPos + sampleOffset)) /
            8;
          mask[row * cols + col] = avg ** 1.1;
        }
      }

      paint();
      surface.dataset.ready = 'true';
    }

    function tick(now: number) {
      if (!active) return;
      const dt = previousTime ? Math.min(0.05, (now - previousTime) / 1000) : 0;
      previousTime = now;
      clock += dt;

      const decay = Math.exp((-dt * 3) / safeTrailDuration);
      let hasWarmCell = false;
      for (let i = 0; i < heat.length; i++) {
        const next = heat[i] * decay;
        heat[i] = next < 0.003 ? 0 : next;
        if (heat[i] > 0) hasWarmCell = true;
      }

      rings = rings.filter((ring) => {
        ring.age += dt;
        return ring.age < safeRippleDuration;
      });

      const targetProximity = pointer ? 1 : 0;
      proximity += (targetProximity - proximity) * (1 - 0.004 ** dt);

      paint();

      const stillMoving =
        hasWarmCell ||
        rings.length > 0 ||
        Math.abs(targetProximity - proximity) > 0.004;

      if (stillMoving && !reducedMotion && !disabled) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
        previousTime = 0;
      }
    }

    function wake() {
      if (reducedMotion || disabled || !active) return;
      if (!rafId) {
        previousTime = 0;
        rafId = requestAnimationFrame(tick);
      }
    }

    function applyPointerTrail(event: PointerEvent) {
      if (reducedMotion || disabled || !surface || !cols) return;
      const rect = surface.getBoundingClientRect();
      const next = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      };
      const start = lastPointer ?? next;
      const rad = getRadius();
      const dist = Math.hypot(next.x - start.x, next.y - start.y);
      const steps = Math.max(1, Math.ceil(dist / Math.max(6, rad / 3)));

      for (let step = 1; step <= steps; step++) {
        const x = start.x + ((next.x - start.x) * step) / steps;
        const y = start.y + ((next.y - start.y) * step) / steps;

        const c0 = Math.max(0, Math.floor((x - offsetX - rad) / cellWidth) - 1);
        const c1 = Math.min(cols - 1, Math.ceil((x - offsetX + rad) / cellWidth));
        const r0 = Math.max(0, Math.floor((y - offsetY - rad) / cellHeight));
        const r1 = Math.min(rows - 1, Math.ceil((y - offsetY + rad) / cellHeight));

        for (let row = r0; row <= r1; row++) {
          const stagger = (row % 2) * 0.5;
          for (let col = c0; col <= c1; col++) {
            const cellX = offsetX + (col + 0.5 + stagger) * cellWidth;
            const cellY = offsetY + (row + 0.5) * cellHeight;
            const q = ((cellX - x) ** 2 + (cellY - y) ** 2) / (rad * rad);
            if (q >= 1) continue;
            const idx = row * cols + col;
            heat[idx] = Math.min(1, heat[idx] + 0.52 * (1 - q) ** 2);
          }
        }
      }

      pointer = next;
      lastPointer = next;
      wake();
    }

    function clearPointer() {
      pointer = null;
      lastPointer = null;
      wake();
    }

    function spawnRipple(x: number, y: number) {
      if (disabled) return;
      onRippleRef.current?.({ x: Math.round(x), y: Math.round(y) });
      if (reducedMotion) return;
      rings.push({ x, y, age: 0 });
      if (rings.length > MAX_ACTIVE_RINGS) rings.shift();
      wake();
    }

    const handlePointerEnter = (event: PointerEvent) => {
      lastPointer = null;
      if (event.pointerType !== 'touch') {
        applyPointerTrail(event);
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'touch' || event.buttons > 0) {
        applyPointerTrail(event);
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (!surface) return;
      const rect = surface.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (event.pointerType === 'touch') {
        applyPointerTrail(event);
      }
      spawnRipple(x, y);
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (event.pointerType === 'touch') {
        clearPointer();
      }
    };

    const resetAnimation = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      previousTime = 0;
      pointer = null;
      lastPointer = null;
      proximity = 0;
      rings = [];
      heat.fill(0);
      paint();
    };

    burstRef.current = () => {
      spawnRipple(width / 2, height / 2);
    };

    const resizeObserver = new ResizeObserver(buildMask);
    resizeObserver.observe(surface);

    const handleVisibilityChange = () => {
      if (document.hidden) resetAnimation();
    };

    surface.addEventListener('pointerenter', handlePointerEnter);
    surface.addEventListener('pointermove', handlePointerMove);
    surface.addEventListener('pointerdown', handlePointerDown);
    surface.addEventListener('pointerup', handlePointerUp);
    surface.addEventListener('pointerleave', clearPointer);
    surface.addEventListener('pointercancel', clearPointer);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    buildMask();

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (active && surface.isConnected) {
          buildMask();
        }
      });
    }

    return () => {
      active = false;
      if (rafId) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      surface.removeEventListener('pointerenter', handlePointerEnter);
      surface.removeEventListener('pointermove', handlePointerMove);
      surface.removeEventListener('pointerdown', handlePointerDown);
      surface.removeEventListener('pointerup', handlePointerUp);
      surface.removeEventListener('pointerleave', clearPointer);
      surface.removeEventListener('pointercancel', clearPointer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      burstRef.current = null;
      delete surface.dataset.ready;
    };
  }, [
    disabled,
    displayWord,
    glyphRamp,
    pointerRadius,
    reducedMotion,
    resolvedAccent,
    resolvedInk,
    safeCellSize,
    safeRippleDuration,
    safeTrailDuration,
  ]);

  const resolvedAriaLabel =
    ariaLabel ?? `${displayWord} — activate to ripple lettering`;

  return (
    <footer
      className={cx(
        'relative w-full min-w-0 overflow-hidden text-neutral-950 dark:text-neutral-100',
        className,
      )}
    >
      {showColophon && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.08] pb-3 dark:border-white/[0.1]">
          <p className="m-0 font-mono text-[11px] leading-none tracking-[0.01em] text-neutral-600 dark:text-neutral-400">
            {copyright}
          </p>

          {showBackToTop && (
            <button
              type="button"
              onClick={handleBackToTop}
              className={cx(
                'group inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[10.5px] leading-none tracking-[0.01em] transition-colors outline-none',
                'border-black/[0.12] bg-neutral-100/80 text-neutral-700 hover:border-black/30 hover:bg-neutral-200/70 hover:text-neutral-950',
                'dark:border-white/[0.14] dark:bg-white/[0.05] dark:text-neutral-300 dark:hover:border-white/35 dark:hover:bg-white/[0.1] dark:hover:text-white',
                'focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 focus-visible:ring-offset-white',
                'dark:focus-visible:ring-neutral-100 dark:focus-visible:ring-offset-neutral-950',
              )}
            >
              <svg
                className="h-3 w-3 shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5 motion-reduce:transition-none"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="12" y1="19" x2="12" y2="5" />
                <polyline points="5 12 12 5 19 12" />
              </svg>
              <span>{backToTopLabel}</span>
            </button>
          )}
        </div>
      )}

      <button
        ref={surfaceRef}
        type="button"
        disabled={disabled}
        aria-label={resolvedAriaLabel}
        onClick={(event) => {
          if (event.detail === 0) {
            burstRef.current?.();
          }
        }}
        style={{
          height:
            canvasHeight !== undefined
              ? `${clamp(canvasHeight, 72, 360)}px`
              : 'clamp(112px, 24vw, 220px)',
        }}
        className={cx(
          'group relative grid w-full place-items-center overflow-hidden rounded-xl bg-transparent select-none outline-none',
          disabled ? 'cursor-default opacity-75' : 'cursor-crosshair',
          'touch-pan-y [-webkit-tap-highlight-color:transparent]',
          'focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 focus-visible:ring-offset-white',
          'dark:focus-visible:ring-neutral-100 dark:focus-visible:ring-offset-neutral-950',
        )}
      >
        <span
          aria-hidden="true"
          style={{ color: resolvedInk }}
          className="pointer-events-none text-[clamp(36px,16vw,148px)] leading-none font-extrabold tracking-[-0.04em] group-data-[ready=true]:invisible"
        >
          {displayWord}
        </span>

        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 block h-full w-full"
        />
      </button>
    </footer>
  );
}
