'use client';

import React, { useCallback, useEffect, useMemo, useRef } from 'react';

export interface BackToTopProps {
  /** Target anchor href (defaults to "#top"). */
  href?: string;
  /** Visible link label (defaults to "back to top"). */
  label?: string;
  /** Scroll target when activated ("window" or a scrollable container ref). */
  scrollTarget?: 'window' | React.RefObject<HTMLElement | null>;
  /** Callback invoked when the control is activated. */
  onBackToTop?: () => void;
  /** Additional classes applied to the anchor element. */
  className?: string;
}

export interface AsciiCheersProps {
  /** Display phrase rendered as sampled halftone dots and ASCII glyphs (defaults to "Cheers."). */
  text?: string;
  /** Ordered ASCII glyph ramp rendered from cool to hot cells. */
  glyphs?: string;
  /** Pointer trail decay duration in seconds (defaults to 1.2). */
  trailDuration?: number;
  /** Expanding click/tap/keyboard ripple duration in seconds (defaults to 2.2). */
  rippleDuration?: number;
  /** Optional pointer influence radius in CSS pixels (scales with width * 0.055 when omitted). */
  pointerRadius?: number;
  /** Optional cell size in CSS pixels (scales with width / 105 clamped 4–9 when omitted). */
  cellSize?: number;
  /** Optional fixed canvas height in CSS pixels (uses clamp(120px, 26cqw, 260px) when omitted). */
  height?: number;
  /** Optional custom ink color for resting dots and glyphs (defaults to theme --ink). */
  inkColor?: string;
  /** Optional tint color blended into energized trails and ripples. */
  accentColor?: string;
  /** Disables pointer trails and ripples while keeping static dot lettering rendered. */
  disabled?: boolean;
  /** Accessible label for the interactive canvas button. */
  ariaLabel?: string;
  /** Callback invoked whenever a ripple ring is emitted. */
  onRipple?: (origin: { x: number; y: number }) => void;
  /** Additional classes applied to the button surface. */
  className?: string;
}

export interface AsciiFooterProps {
  /** Display word rendered in the interactive ASCII canvas (defaults to "Cheers."). */
  text?: string;
  /** Copyright or colophon line rendered above the lettering (defaults to "© 2026 Eshaan Dogra"). */
  copyright?: React.ReactNode;
  /** Label for the back-to-top link (defaults to "back to top"). */
  backToTopLabel?: string;
  /** Anchor href for the back-to-top link (defaults to "#top"). */
  backToTopHref?: string;
  /** Show or hide the colophon bar above the lettering. */
  showColophon?: boolean;
  /** Show or hide the back-to-top link inside the colophon bar. */
  showBackToTop?: boolean;
  /** Scroll target for the back-to-top action ("window" or a scrollable container ref). */
  scrollTarget?: 'window' | React.RefObject<HTMLElement | null>;
  /** Callback invoked when the back-to-top action is activated. */
  onBackToTop?: () => void;
  /** Callback invoked whenever a glyph ripple is emitted via pointer or keyboard. */
  onRipple?: (origin: { x: number; y: number }) => void;
  /** Ordered ASCII glyph ramp from sparse/cool to dense/hot. */
  glyphs?: string;
  /** Optional fixed grid cell size in CSS pixels (responsive width / 105 clamped 4–9 when omitted). */
  cellSize?: number;
  /** Pointer trail decay duration in seconds (defaults to 1.2). */
  trailDuration?: number;
  /** Expanding tap/keyboard ripple duration in seconds (defaults to 2.2). */
  rippleDuration?: number;
  /** Optional pointer influence radius in CSS pixels (scales with width * 0.055 when omitted). */
  pointerRadius?: number;
  /** Optional fixed height for the lettering stage in CSS pixels (clamp(120px, 26cqw, 260px) when omitted). */
  canvasHeight?: number;
  /** Custom ink color for resting dots and glyphs (defaults to theme #111111 / #f5f5f5). */
  inkColor?: string;
  /** Optional highlight tint blended into energized trails and ripples. */
  accentColor?: string;
  /** Disables pointer trails and ripples while keeping static lettering crisp. */
  disabled?: boolean;
  /** Accessible label for the interactive lettering canvas button. */
  ariaLabel?: string;
  /** Additional classes applied to the outer footer element. */
  className?: string;
}

type Ring = { x: number; y: number; age: number };
type Rgb = { r: number; g: number; b: number };

const DEFAULT_TEXT = 'Cheers.';
const DEFAULT_GLYPHS = '.:-=+*#%@';
const DEFAULT_RING_DURATION = 2.2;
const DEFAULT_TRAIL_DURATION = 1.2;
const COLD = 0.04;

const FOOTER_STAGE_STYLES = `
.kleos-footer-stage {
  --kf-ink: #111111;
  --kf-muted: #595959;
  --kf-rule: #e4e4e7;
  --kf-fill-ghost: #f7f7f8;
  position: relative;
  overflow: clip;
  width: 100%;
  margin-top: 4px;
  color: var(--kf-ink);
  font-family: var(--font-sans, -apple-system, BlinkMacSystemFont, sans-serif);
}

:where(.dark, [data-theme="dark"]) .kleos-footer-stage {
  --kf-ink: #f5f5f5;
  --kf-muted: #888888;
  --kf-rule: #333333;
  --kf-fill-ghost: #111111;
}

@media (prefers-color-scheme: dark) {
  :root:not(.light):not([data-theme="light"]) .kleos-footer-stage {
    --kf-ink: #f5f5f5;
    --kf-muted: #888888;
    --kf-rule: #333333;
    --kf-fill-ghost: #111111;
  }
}

.kleos-footer-colophon {
  padding: 18px 0 0;
}

.kleos-footer-colophon-inner,
.kleos-footer-art {
  width: 765px;
  max-width: 100%;
  margin: 0 auto;
}

.kleos-footer-colophon-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.kleos-footer-copyright {
  margin: 0;
  font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 11px;
  line-height: 14px;
  font-weight: 400;
  color: var(--kf-muted);
}

.kleos-footer-art {
  container-type: inline-size;
}

@media (max-width: 900px) {
  .kleos-footer-colophon-inner,
  .kleos-footer-art {
    width: 88%;
  }
}

@media (max-width: 600px) {
  .kleos-footer-colophon-inner,
  .kleos-footer-art {
    width: 90%;
  }
}
`;

const BACK_TO_TOP_STYLES = `
.kleos-back-to-top {
  --kb-ink: #111111;
  --kb-muted: #595959;
  --kb-rule: #e4e4e7;
  --kb-fill-ghost: #f7f7f8;
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background-color: var(--kf-fill-ghost, var(--kb-fill-ghost));
  border: 1px solid var(--kf-rule, var(--kb-rule));
  border-radius: 9999px;
  padding: 6px 14px;
  font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 10.5px;
  line-height: 12px;
  font-weight: 400;
  color: var(--kf-muted, var(--kb-muted));
  text-decoration: none;
  flex-shrink: 0;
  transition:
    border-color 150ms ease,
    color 150ms ease,
    background-color 150ms ease;
}

:where(.dark, [data-theme="dark"]) .kleos-back-to-top {
  --kb-ink: #f5f5f5;
  --kb-muted: #888888;
  --kb-rule: #333333;
  --kb-fill-ghost: #111111;
}

@media (prefers-color-scheme: dark) {
  :root:not(.light):not([data-theme="light"]) .kleos-back-to-top {
    --kb-ink: #f5f5f5;
    --kb-muted: #888888;
    --kb-rule: #333333;
    --kb-fill-ghost: #111111;
  }
}

.kleos-back-to-top:hover,
.kleos-back-to-top:focus-visible {
  border-color: var(--kf-muted, var(--kb-muted));
  color: var(--kf-ink, var(--kb-ink));
}

.kleos-back-to-top:focus-visible {
  outline: 1px solid var(--kf-ink, var(--kb-ink));
  outline-offset: 3px;
}

.kleos-back-to-top-icon {
  width: 12px;
  height: 12px;
  flex-shrink: 0;
}

@media (prefers-reduced-motion: reduce) {
  .kleos-back-to-top {
    transition: none;
  }
}
`;

const ASCII_CHEERS_STYLES = `
.kleos-ascii-cheers {
  --ka-ink: #111111;
  position: relative;
  display: grid;
  place-items: center;
  width: 100%;
  height: clamp(120px, 26cqw, 260px);
  overflow: hidden;
  padding: 0;
  margin: 0;
  border: 0;
  background: none;
  color: var(--kf-ink, var(--ka-ink));
  font-family: var(--font-sans, -apple-system, BlinkMacSystemFont, sans-serif);
  cursor: crosshair;
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}

:where(.dark, [data-theme="dark"]) .kleos-ascii-cheers {
  --ka-ink: #f5f5f5;
}

@media (prefers-color-scheme: dark) {
  :root:not(.light):not([data-theme="light"]) .kleos-ascii-cheers {
    --ka-ink: #f5f5f5;
  }
}

.kleos-ascii-cheers:disabled {
  cursor: default;
}

.kleos-ascii-cheers:focus-visible {
  outline: 1px solid currentColor;
  outline-offset: -3px;
}

.kleos-ascii-cheers-fallback {
  position: absolute;
  bottom: 0;
  transform: translateY(24%);
  font-size: clamp(32px, 27cqw, 300px);
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.055em;
  pointer-events: none;
}

.kleos-ascii-cheers[data-ready="true"] .kleos-ascii-cheers-fallback {
  visibility: hidden;
}

.kleos-ascii-cheers-canvas {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
`;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

function noise(cell: number, frame: number): number {
  let value = (cell * 374761393 + frame * 668265263) | 0;
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
}

function parseColor(raw: string): Rgb | null {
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

function mixRgb(a: Rgb, b: Rgb, t: number): string {
  const k = clamp(t, 0, 1);
  const r = Math.round(a.r + (b.r - a.r) * k);
  const g = Math.round(a.g + (b.g - a.g) * k);
  const bl = Math.round(a.b + (b.b - a.b) * k);
  return `rgb(${r} ${g} ${bl})`;
}

export function BackToTop({
  href = '#top',
  label = 'back to top',
  scrollTarget = 'window',
  onBackToTop,
  className,
}: BackToTopProps) {
  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>) => {
      const reducedMotion =
        typeof window !== 'undefined' &&
        Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
      const behavior: ScrollBehavior = reducedMotion ? 'auto' : 'smooth';

      if (scrollTarget !== 'window' && scrollTarget?.current) {
        event.preventDefault();
        scrollTarget.current.scrollTo({ top: 0, behavior });
      } else if (href === '#top') {
        event.preventDefault();
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior });
        }
      }

      onBackToTop?.();
    },
    [href, onBackToTop, scrollTarget],
  );

  return (
    <>
      <style>{BACK_TO_TOP_STYLES}</style>
      <a
        href={href}
        onClick={handleClick}
        className={cx('kleos-back-to-top', className)}
      >
        <svg
          className="kleos-back-to-top-icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <line x1="12" y1="19" x2="12" y2="5" />
          <polyline points="5 12 12 5 19 12" />
        </svg>
        <span>{label}</span>
      </a>
    </>
  );
}

/** A sampled type mask with a pointer-driven, decaying field of glyphs. */
export function AsciiCheers({
  text = DEFAULT_TEXT,
  glyphs = DEFAULT_GLYPHS,
  trailDuration = DEFAULT_TRAIL_DURATION,
  rippleDuration = DEFAULT_RING_DURATION,
  pointerRadius,
  cellSize,
  height: fixedHeight,
  inkColor,
  accentColor,
  disabled = false,
  ariaLabel,
  onRipple,
  className,
}: AsciiCheersProps) {
  const surfaceRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const burstRef = useRef<(() => void) | null>(null);
  const onRippleRef = useRef(onRipple);
  onRippleRef.current = onRipple;

  const displayText = useMemo(() => {
    const trimmed = text.trim();
    return trimmed.length > 0 ? trimmed : DEFAULT_TEXT;
  }, [text]);

  // The trailing period falls below the page crop. Fit the visible letters to the edges.
  const visibleText = useMemo(
    () =>
      displayText.length > 1 && displayText.endsWith('.')
        ? displayText.slice(0, -1)
        : displayText,
    [displayText],
  );

  const ramp = useMemo(() => {
    const chars = Array.from(glyphs.trim());
    return chars.length > 0 ? chars : Array.from(DEFAULT_GLYPHS);
  }, [glyphs]);

  const safeTrailDuration = clamp(trailDuration, 0.3, 3.5);
  const safeRingDuration = clamp(rippleDuration, 0.6, 4);

  useEffect(() => {
    const surface = surfaceRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!surface || !canvas || !ctx) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const darkScheme = window.matchMedia('(prefers-color-scheme: dark)');
    let active = true;
    let width = 0;
    let height = 0;
    let cellWidth = 0;
    let cellHeight = 0;
    let cols = 0;
    let rows = 0;
    let offsetX = 0;
    let offsetY = 0;
    let font = '';
    let ink = '';
    let inkRgb: Rgb | null = null;
    const accentRgb = accentColor ? parseColor(accentColor) : null;
    let mask = new Float32Array(0);
    let heat = new Float32Array(0);
    let rings: Ring[] = [];
    let pointer: { x: number; y: number } | null = null;
    let last: { x: number; y: number } | null = null;
    let proximity = 0;
    let raf = 0;
    let previous = 0;
    let clock = 0;

    const radius = () =>
      pointerRadius !== undefined && Number.isFinite(pointerRadius)
        ? clamp(pointerRadius, 18, 180)
        : Math.max(26, Math.min(84, width * 0.055));

    const refreshInk = () => {
      ink = inkColor ?? getComputedStyle(surface).color;
      inkRgb = parseColor(ink);
    };

    function paint() {
      if (!ctx || !canvas || !cols) return;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = ink;
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const dot = Math.min(cellWidth, cellHeight) * 0.43;
      const rad = radius();
      const ringBands = rings.map(({ x, y, age }) => {
        const p = age / safeRingDuration;
        return {
          x,
          y,
          radius: 8 + (1 - (1 - p) ** 3) * Math.max(width, height) * 0.55,
          strength: 0.7 * (1 - p) ** 2 * Math.min(1, p * 6),
        };
      });

      const blendAccent = Boolean(
        accentColor &&
          inkRgb &&
          accentRgb &&
          (inkRgb.r !== accentRgb.r ||
            inkRgb.g !== accentRgb.g ||
            inkRgb.b !== accentRgb.b),
      );

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const index = row * cols + col;
          const density = mask[index];
          if (density < 0.025) continue;
          let x = offsetX + (col + 0.5 + (row % 2) * 0.5) * cellWidth;
          let y = offsetY + (row + 0.5) * cellHeight;
          let warmth = heat[index];

          if (pointer && proximity > 0) {
            const distance = Math.hypot(x - pointer.x, y - pointer.y);
            const q = distance / rad;
            if (q < 1) {
              warmth = Math.max(warmth, 0.98 * proximity * (1 - q * q) ** 2);
            }
          }
          for (const ring of ringBands) {
            const d = (Math.hypot(x - ring.x, y - ring.y) - ring.radius) / 24;
            if (Math.abs(d) < 2.5) warmth += ring.strength * Math.exp(-d * d);
          }
          warmth = Math.min(1, warmth * (0.55 + 0.45 * density));

          if (pointer && proximity > 0) {
            const dx = pointer.x - x;
            const dy = pointer.y - y;
            const d = Math.hypot(dx, dy);
            if (d > 0 && d < rad * 2) {
              const falloff = 1 - (d / (rad * 2)) ** 2;
              const pull = Math.min(d * 0.6, 6 * proximity * falloff ** 2);
              x += (dx / d) * pull;
              y += (dy / d) * pull;
            }
          }

          if (warmth <= COLD) {
            ctx.fillStyle = ink;
            ctx.globalAlpha = Math.min(1, 0.35 + 0.65 * density);
            ctx.beginPath();
            ctx.arc(
              x,
              y,
              Math.max(0.4, dot * Math.sqrt(density)),
              0,
              Math.PI * 2,
            );
            ctx.fill();
          } else {
            const shimmer =
              (noise(index, Math.floor(clock / 0.07)) - 0.5) *
              1.6 *
              Math.min(1, warmth * 2);
            const glyph = Math.max(
              0,
              Math.min(
                ramp.length - 1,
                Math.floor(warmth * (ramp.length - 1) + 0.5 + shimmer),
              ),
            );
            ctx.fillStyle =
              blendAccent && inkRgb && accentRgb
                ? mixRgb(inkRgb, accentRgb, Math.min(1, warmth * 1.25))
                : ink;
            ctx.globalAlpha = Math.min(1, 0.45 + 0.55 * density);
            ctx.fillText(ramp[glyph], x, y);
          }
        }
      }
      ctx.globalAlpha = 1;
    }

    function build() {
      if (!active || !surface || !canvas || !ctx) return;
      const rect = surface.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      if (!width || !height) return;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      refreshInk();

      // Fit the same heavy sans face used by the site into the footer.
      const computed = getComputedStyle(surface);
      const family = computed.fontFamily;
      const sample = document.createElement('canvas');
      const maskCtx = sample.getContext('2d', { willReadFrequently: true });
      if (!maskCtx) return;
      sample.width = Math.ceil(width);
      sample.height = Math.ceil(height);
      maskCtx.font = `800 100px ${family}`;
      maskCtx.textAlign = 'center';
      maskCtx.textBaseline = 'alphabetic';
      const probe = maskCtx.measureText(visibleText);
      const inkWidth =
        probe.actualBoundingBoxLeft + probe.actualBoundingBoxRight ||
        probe.width;
      const probeHeight =
        probe.actualBoundingBoxAscent + probe.actualBoundingBoxDescent || 74;
      let size = ((width * 0.995) / Math.max(1, inkWidth)) * 100;
      // Guard very short custom strings from clipping above the top edge while keeping "Cheers" exact.
      const maxSizeForHeight = ((height * 0.96) / Math.max(1, probeHeight * 0.76)) * 100;
      if (size > maxSizeForHeight) {
        size = maxSizeForHeight;
      }

      maskCtx.font = `800 ${size}px ${family}`;
      const metrics = maskCtx.measureText(visibleText);
      // Let the lower portion of the letterforms fall below the page edge.
      const textHeight =
        metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
      const baseline =
        height - metrics.actualBoundingBoxDescent + textHeight * 0.24;
      maskCtx.fillStyle = '#fff';
      const center =
        (width +
          metrics.actualBoundingBoxLeft -
          metrics.actualBoundingBoxRight) /
        2;
      maskCtx.fillText(visibleText, center, baseline);
      const pixels = maskCtx.getImageData(
        0,
        0,
        sample.width,
        sample.height,
      ).data;

      const sizePx =
        cellSize !== undefined && Number.isFinite(cellSize)
          ? clamp(cellSize, 4, 12)
          : Math.max(4, Math.min(9, width / 105));
      cellWidth = sizePx * 0.72;
      cellHeight = sizePx * 0.88;
      font = `500 ${sizePx}px ${computed.getPropertyValue('--font-mono') || 'monospace'}`;
      cols = Math.max(1, Math.floor(width / cellWidth - 0.5));
      rows = Math.max(1, Math.floor(height / cellHeight));
      offsetX = (width - cols * cellWidth) / 2;
      offsetY = (height - rows * cellHeight) / 2;
      mask = new Float32Array(cols * rows);
      heat = new Float32Array(cols * rows);
      const alpha = (x: number, y: number) => {
        const px = Math.max(0, Math.min(sample.width - 1, Math.round(x)));
        const py = Math.max(0, Math.min(sample.height - 1, Math.round(y)));
        return pixels[(py * sample.width + px) * 4 + 3] / 255;
      };
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = offsetX + (col + 0.5 + (row % 2) * 0.5) * cellWidth;
          const y = offsetY + (row + 0.5) * cellHeight;
          const r = Math.min(cellWidth, cellHeight) * 0.4;
          mask[row * cols + col] =
            ((4 * alpha(x, y) +
              alpha(x - r, y) +
              alpha(x + r, y) +
              alpha(x, y - r) +
              alpha(x, y + r)) /
              8) **
            1.15;
        }
      }
      paint();
      surface.dataset.ready = 'true';
    }

    function tick(now: number) {
      if (!active) return;
      const dt = previous ? Math.min(0.05, (now - previous) / 1000) : 0;
      previous = now;
      clock += dt;
      const keep = Math.exp((-dt * 3) / safeTrailDuration);
      let warm = false;
      for (let i = 0; i < heat.length; i++) {
        const next = heat[i] * keep;
        heat[i] = next < 0.003 ? 0 : next;
        if (heat[i] > 0) warm = true;
      }
      rings = rings.filter((ring) => {
        ring.age += dt;
        return ring.age < safeRingDuration;
      });
      const target = pointer ? 1 : 0;
      proximity += (target - proximity) * (1 - 0.004 ** dt);
      paint();
      const moving =
        warm || rings.length > 0 || Math.abs(target - proximity) > 0.004;
      raf =
        moving && !motion.matches && !disabled
          ? requestAnimationFrame(tick)
          : 0;
      if (!raf) previous = 0;
    }

    function wake() {
      if (motion.matches || disabled || !active) return;
      if (!raf) {
        previous = 0;
        raf = requestAnimationFrame(tick);
      }
    }

    function point(event: PointerEvent) {
      if (motion.matches || disabled || !surface || !cols) return;
      const rect = surface.getBoundingClientRect();
      const next = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      };
      const start = last ?? next;
      const rad = radius();
      const steps = Math.max(
        1,
        Math.ceil(Math.hypot(next.x - start.x, next.y - start.y) / (rad / 3)),
      );
      for (let step = 1; step <= steps; step++) {
        const x = start.x + ((next.x - start.x) * step) / steps;
        const y = start.y + ((next.y - start.y) * step) / steps;
        const c0 = Math.max(0, Math.floor((x - offsetX - rad) / cellWidth) - 1);
        const c1 = Math.min(
          cols - 1,
          Math.ceil((x - offsetX + rad) / cellWidth),
        );
        const r0 = Math.max(0, Math.floor((y - offsetY - rad) / cellHeight));
        const r1 = Math.min(
          rows - 1,
          Math.ceil((y - offsetY + rad) / cellHeight),
        );
        for (let row = r0; row <= r1; row++) {
          for (let col = c0; col <= c1; col++) {
            const cxPos = offsetX + (col + 0.5 + (row % 2) * 0.5) * cellWidth;
            const cyPos = offsetY + (row + 0.5) * cellHeight;
            const q = ((cxPos - x) ** 2 + (cyPos - y) ** 2) / (rad * rad);
            if (q >= 1) continue;
            const index = row * cols + col;
            heat[index] = Math.min(1, heat[index] + 0.5 * (1 - q) ** 2);
          }
        }
      }
      pointer = next;
      last = next;
      wake();
    }

    function leave() {
      pointer = null;
      last = null;
      wake();
    }

    function emitRing(x: number, y: number) {
      if (disabled) return;
      onRippleRef.current?.({ x: Math.round(x), y: Math.round(y) });
      if (motion.matches) return;
      rings.push({ x, y, age: 0 });
      if (rings.length > 6) rings.shift();
      wake();
    }

    function press(event: PointerEvent) {
      if (disabled || !surface) return;
      const rect = surface.getBoundingClientRect();
      emitRing(event.clientX - rect.left, event.clientY - rect.top);
    }

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'touch' || event.buttons > 0) point(event);
    };
    const onEnter = (event: PointerEvent) => {
      last = null;
      if (event.pointerType !== 'touch') point(event);
    };
    const onPress = (event: PointerEvent) => {
      if (event.pointerType === 'touch') point(event);
      press(event);
    };
    const onRelease = (event: PointerEvent) => {
      if (event.pointerType === 'touch') leave();
    };
    burstRef.current = () => {
      emitRing(width / 2, height / 2);
    };

    const reset = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      previous = 0;
      pointer = null;
      last = null;
      proximity = 0;
      rings = [];
      heat.fill(0);
      paint();
    };

    const handleThemeChange = () => {
      refreshInk();
      paint();
    };

    const observer = new ResizeObserver(build);
    observer.observe(surface);
    const themeObserver = new MutationObserver(handleThemeChange);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });
    darkScheme.addEventListener('change', handleThemeChange);
    surface.addEventListener('pointerenter', onEnter);
    surface.addEventListener('pointermove', onMove);
    surface.addEventListener('pointerdown', onPress);
    surface.addEventListener('pointerleave', leave);
    surface.addEventListener('pointercancel', leave);
    surface.addEventListener('pointerup', onRelease);
    motion.addEventListener('change', reset);
    document.addEventListener('visibilitychange', reset);
    build();
    if (document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (active && surface.isConnected) build();
      });
    }

    return () => {
      active = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
      themeObserver.disconnect();
      darkScheme.removeEventListener('change', handleThemeChange);
      surface.removeEventListener('pointerenter', onEnter);
      surface.removeEventListener('pointermove', onMove);
      surface.removeEventListener('pointerdown', onPress);
      surface.removeEventListener('pointerleave', leave);
      surface.removeEventListener('pointercancel', leave);
      surface.removeEventListener('pointerup', onRelease);
      motion.removeEventListener('change', reset);
      document.removeEventListener('visibilitychange', reset);
      burstRef.current = null;
      delete surface.dataset.ready;
    };
  }, [
    accentColor,
    cellSize,
    disabled,
    inkColor,
    pointerRadius,
    ramp,
    safeRingDuration,
    safeTrailDuration,
    visibleText,
  ]);

  const resolvedAriaLabel =
    ariaLabel ?? `${displayText} Animate the lettering`;

  const surfaceStyle: React.CSSProperties = {};
  if (fixedHeight !== undefined && Number.isFinite(fixedHeight)) {
    surfaceStyle.height = `${clamp(fixedHeight, 72, 360)}px`;
  }
  if (inkColor) {
    surfaceStyle.color = inkColor;
  }

  return (
    <>
      <style>{ASCII_CHEERS_STYLES}</style>
      <button
        ref={surfaceRef}
        type="button"
        disabled={disabled}
        style={surfaceStyle}
        className={cx('kleos-ascii-cheers', className)}
        aria-label={resolvedAriaLabel}
        onClick={(event) => {
          if (event.detail === 0) burstRef.current?.();
        }}
      >
        <span className="kleos-ascii-cheers-fallback" aria-hidden="true">
          {displayText}
        </span>
        <canvas ref={canvasRef} className="kleos-ascii-cheers-canvas" />
      </button>
    </>
  );
}

export function AsciiFooter({
  text = DEFAULT_TEXT,
  copyright = '© 2026 Eshaan Dogra',
  backToTopLabel = 'back to top',
  backToTopHref = '#top',
  showColophon = true,
  showBackToTop = true,
  scrollTarget = 'window',
  onBackToTop,
  onRipple,
  glyphs = DEFAULT_GLYPHS,
  cellSize,
  trailDuration = DEFAULT_TRAIL_DURATION,
  rippleDuration = DEFAULT_RING_DURATION,
  pointerRadius,
  canvasHeight,
  inkColor,
  accentColor,
  disabled = false,
  ariaLabel,
  className,
}: AsciiFooterProps) {
  return (
    <footer className={cx('kleos-footer-stage', className)}>
      <style>{FOOTER_STAGE_STYLES}</style>

      {showColophon && (
        <div className="kleos-footer-colophon">
          <div className="kleos-footer-colophon-inner">
            <p className="kleos-footer-copyright">{copyright}</p>
            {showBackToTop && (
              <BackToTop
                href={backToTopHref}
                label={backToTopLabel}
                scrollTarget={scrollTarget}
                onBackToTop={onBackToTop}
              />
            )}
          </div>
        </div>
      )}

      <div className="kleos-footer-art">
        <AsciiCheers
          text={text}
          glyphs={glyphs}
          trailDuration={trailDuration}
          rippleDuration={rippleDuration}
          pointerRadius={pointerRadius}
          cellSize={cellSize}
          height={canvasHeight}
          inkColor={inkColor}
          accentColor={accentColor}
          disabled={disabled}
          ariaLabel={ariaLabel}
          onRipple={onRipple}
        />
      </div>
    </footer>
  );
}
