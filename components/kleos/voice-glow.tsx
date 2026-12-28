'use client';

import React, {
  useEffect,
  useRef,
  useSyncExternalStore,
} from 'react';

export type VoiceGlowPalette = 'colorful' | 'ocean';
export type VoiceGlowLook = 'glow' | 'dither' | 'mosaic' | 'dots' | 'lines';

export const VOICE_GLOW_PALETTES: Record<VoiceGlowPalette, readonly string[]> = {
  colorful: ['#22e58b', '#18d8ff', '#3b7cff', '#ff3ea5', '#ffb020'],
  ocean: ['#1d4ed8', '#0ea5e9', '#06b6d4', '#2dd4bf', '#bae6fd'],
};

export const VOICE_GLOW_LOOKS: readonly VoiceGlowLook[] = [
  'glow',
  'dither',
  'mosaic',
  'dots',
  'lines',
] as const;

export interface VoiceGlowProps {
  /** Content wrapped inside the audio-reactive container. */
  children: React.ReactNode;
  /** Live audio amplitude (0–1) or a zero-allocation getter function read every animation frame. */
  level?: number | (() => number);
  /** Whether the voice glow is currently active. */
  active?: boolean;
  /** Sweeps spectral peaks horizontally across the bottom rim while awaiting a response. */
  processing?: boolean;
  /** Built-in spectral color palette. */
  palette?: VoiceGlowPalette;
  /** Optional custom array of 3–5 hex colors overriding the selected palette. */
  colors?: readonly string[];
  /** Visual rendering style of the bottom-edge audio field. */
  look?: VoiceGlowLook;
  /** Amplitude gain multiplier controlling peak responsiveness (0.3–2.5). */
  sensitivity?: number;
  /** Vertical reach multiplier controlling how far the glow rises from the bottom edge (0.35–1.6). */
  reach?: number;
  /** Corner radius in pixels matching the wrapped surface. */
  radius?: number;
  /** Additional classes applied to the outer wrapper. */
  className?: string;
  /** Additional inline styles applied to the outer wrapper. */
  style?: React.CSSProperties;
}

const BAYER_4X4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function subscribeReducedMotion(callback: () => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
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

function hexToRgb(hex: string): [number, number, number] {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return [59, 124, 255];
  const raw = match[1];
  if (raw.length === 3) {
    return [
      parseInt(raw[0] + raw[0], 16),
      parseInt(raw[1] + raw[1], 16),
      parseInt(raw[2] + raw[2], 16),
    ];
  }
  return [
    parseInt(raw.slice(0, 2), 16),
    parseInt(raw.slice(2, 4), 16),
    parseInt(raw.slice(4, 6), 16),
  ];
}

interface PeakSample {
  center: number; // 0..1 across width
  width: number; // 0.1..0.35
  amp: number; // 0..1.35
  rgb: [number, number, number];
}

/**
 * Audio-reactive wrapper that projects soft, saturated multi-peak glows and a
 * luminous bottom rim upward from the bottom edge of its container. Accepts
 * either a numeric level or a frame-rate getter function with zero React
 * re-renders per frame.
 */
export function VoiceGlow({
  children,
  level = 0.45,
  active = true,
  processing = false,
  palette = 'colorful',
  colors,
  look = 'glow',
  sensitivity = 1.2,
  reach = 1,
  radius = 20,
  className,
  style,
}: VoiceGlowProps) {
  const reducedMotion = useHydratedReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const safeSensitivity = clamp(sensitivity, 0.3, 2.5);
  const safeReach = clamp(reach, 0.35, 1.6);
  const safeRadius = clamp(radius, 0, 999);

  const resolvedPalette =
    colors && colors.length >= 3 ? colors : VOICE_GLOW_PALETTES[palette];

  const cfgRef = useRef({
    level,
    active,
    processing,
    colors: resolvedPalette,
    look,
    sensitivity: safeSensitivity,
    reach: safeReach,
    reducedMotion,
  });

  cfgRef.current = {
    level,
    active,
    processing,
    colors: resolvedPalette,
    look,
    sensitivity: safeSensitivity,
    reach: safeReach,
    reducedMotion,
  };

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId: number | null = null;
    let isVisible = true;
    let isTabVisible = typeof document === 'undefined' ? true : !document.hidden;
    let lastNow = performance.now();
    let simTime = 1.4;
    let smoothLevel = 0.25;
    let smoothActive = cfgRef.current.active ? 1 : 0;
    let smoothProcessing = cfgRef.current.processing ? 1 : 0;
    let cssW = 360;
    let cssH = 105;

    const peaks: PeakSample[] = Array.from({ length: 5 }, (_, i) => ({
      center: 0.14 + i * 0.18,
      width: 0.22,
      amp: 0.4,
      rgb: [59, 124, 255],
    }));

    const syncSize = () => {
      const rect = root.getBoundingClientRect();
      cssW = Math.max(1, Math.round(rect.width));
      cssH = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.max(1, Math.round(cssW * dpr));
      const ph = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      return dpr;
    };

    const readRawLevel = (): number => {
      const src = cfgRef.current.level;
      const raw = typeof src === 'function' ? src() : src;
      if (!Number.isFinite(raw)) return 0;
      return clamp(raw, 0, 1);
    };

    const computePeaks = (t: number, energy: number, proc: number, rgbList: [number, number, number][]) => {
      const sweepPos = ((t * 0.58) % 1.4) - 0.2;
      for (let i = 0; i < 5; i += 1) {
        const base = 0.12 + i * 0.19;
        const drift =
          Math.sin(t * (0.95 + i * 0.23) + i * 1.47) * 0.085 +
          Math.cos(t * (0.52 + i * 0.17) + i * 2.1) * 0.04;
        const procShift = proc * Math.sin(t * 2.1 - i * 0.9) * 0.12;
        const center = clamp(base + drift + procShift, 0.04, 0.96);

        const distSweep = Math.abs(center - sweepPos);
        const sweepBoost = proc * Math.exp(-distSweep * distSweep * 24) * 0.72;

        const harmonic =
          0.55 +
          0.45 * Math.sin(t * (2.6 + i * 0.71) + i * 1.93) *
            Math.cos(t * (1.35 + i * 0.41) - i * 0.8);

        const voiceAmp = energy * (0.58 + 0.62 * clamp(harmonic, 0, 1));
        const procIdle = proc * (0.34 + sweepBoost);
        const amp = clamp(Math.max(voiceAmp, procIdle) + sweepBoost * 0.35, 0.08, 1.35);

        peaks[i].center = center;
        peaks[i].width = 0.17 + 0.08 * (1 - Math.abs(center - 0.5)) + energy * 0.05;
        peaks[i].amp = amp;
        peaks[i].rgb = rgbList[i % rgbList.length];
      }
    };

    const evaluateField = (nx: number, nyFromBottom: number, reachScale: number): {
      r: number;
      g: number;
      b: number;
      intensity: number;
    } => {
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let total = 0;

      for (let i = 0; i < 5; i += 1) {
        const p = peaks[i];
        const dx = (nx - p.center) / p.width;
        const horiz = Math.exp(-dx * dx * 1.85);
        const maxH = clamp((0.18 + p.amp * 0.28) * reachScale, 0.1, 0.72);
        const yNorm = nyFromBottom / maxH;
        if (yNorm >= 1.2) continue;
        const vert = Math.exp(-yNorm * yNorm * 2.6) * (1 - clamp(yNorm * 0.78, 0, 1));
        const w = horiz * vert * p.amp;
        rSum += p.rgb[0] * w;
        gSum += p.rgb[1] * w;
        bSum += p.rgb[2] * w;
        total += w;
      }

      if (total <= 0.001) {
        return { r: 0, g: 0, b: 0, intensity: 0 };
      }

      const norm = 1 / Math.max(total, 0.72);
      return {
        r: clamp(rSum * norm * 1.08, 0, 255),
        g: clamp(gSum * norm * 1.08, 0, 255),
        b: clamp(bSum * norm * 1.08, 0, 255),
        intensity: clamp(total * 0.88, 0, 0.96),
      };
    };

    const drawBottomRim = (
      width: number,
      height: number,
      dpr: number,
      alphaMaster: number,
      energy: number,
    ) => {
      const grad = ctx.createLinearGradient(0, height, width, height);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      for (let i = 0; i < 5; i += 1) {
        const p = peaks[i];
        const [r, g, b] = p.rgb;
        const stop = clamp(p.center, 0.04, 0.96);
        const boost = clamp(0.55 + p.amp * 0.32, 0.45, 0.92);
        // Subtle chroma-preserving highlight without washing out to white
        const lr = Math.min(255, Math.round(r + (255 - r) * 0.14));
        const lg = Math.min(255, Math.round(g + (255 - g) * 0.14));
        const lb = Math.min(255, Math.round(b + (255 - b) * 0.14));
        grad.addColorStop(
          stop,
          `rgba(${lr},${lg},${lb},${(boost * alphaMaster).toFixed(3)})`,
        );
      }
      grad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Softly feathered colored bloom directly above bottom edge (narrow 4-7px)
      const featherH = Math.max(4 * dpr, Math.min(8 * dpr, height * (0.055 + energy * 0.025)));
      const featherY = height - featherH;
      const steps = 4;
      for (let s = 0; s < steps; s += 1) {
        const frac = (s + 1) / steps;
        const bandH = featherH * frac;
        ctx.globalAlpha = (0.065 * (1 - frac * 0.7)) * alphaMaster;
        ctx.fillStyle = grad;
        ctx.fillRect(0, height - bandH, width, bandH);
      }

      // Narrow 1.5px luminous colored bottom rim
      const rimThickness = clamp(1.5 * dpr, 1, 2 * dpr);
      ctx.globalAlpha = clamp(0.82 * alphaMaster, 0, 0.88);
      ctx.fillStyle = grad;
      ctx.fillRect(0, height - rimThickness, width, rimThickness);

      // Subtle vertical fade on top of feather so rim transitions seamlessly
      void featherY;
      ctx.restore();
    };

    const drawFrame = (dt: number) => {
      const cfg = cfgRef.current;
      const dpr = syncSize();
      const width = canvas.width;
      const height = canvas.height;

      const targetActive = cfg.active ? 1 : 0;
      const targetProc = cfg.processing ? 1 : 0;
      const rawLevel = cfg.active ? readRawLevel() : 0;
      const gained = clamp(rawLevel * cfg.sensitivity, 0, 1.3);

      if (cfg.reducedMotion) {
        smoothActive = targetActive;
        smoothProcessing = targetProc;
        smoothLevel = cfg.active ? clamp(Math.max(gained, 0.38), 0, 1) : 0;
      } else {
        simTime += dt * (1 + smoothProcessing * 0.55);
        const attack = gained > smoothLevel ? 14 : 6.5;
        smoothLevel += (gained - smoothLevel) * (1 - Math.exp(-dt * attack));
        smoothActive += (targetActive - smoothActive) * (1 - Math.exp(-dt * 8));
        smoothProcessing += (targetProc - smoothProcessing) * (1 - Math.exp(-dt * 6));
      }

      ctx.clearRect(0, 0, width, height);
      if (smoothActive < 0.01) return;

      const rgbList = cfg.colors.map(hexToRgb);
      const energy = clamp(0.16 + smoothLevel * 0.92, 0.08, 1.3);
      computePeaks(simTime, energy, smoothProcessing, rgbList);

      if (cfg.look === 'glow') {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let i = 0; i < 5; i += 1) {
          const p = peaks[i];
          const cx = p.center * width;
          const cy = height + height * 0.05;
          const rx = width * (p.width * 1.18);
          const ry = height * clamp((0.26 + p.amp * 0.34) * cfg.reach, 0.16, 0.82);

          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(1, ry / Math.max(1, rx));

          const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
          const [r, g, b] = p.rgb;
          const a0 = clamp((0.36 + p.amp * 0.24) * smoothActive, 0, 0.66);
          const a1 = clamp(a0 * 0.42, 0, 0.32);
          const a2 = clamp(a0 * 0.12, 0, 0.1);
          grad.addColorStop(0, `rgba(${r},${g},${b},${a0.toFixed(3)})`);
          grad.addColorStop(0.42, `rgba(${r},${g},${b},${a1.toFixed(3)})`);
          grad.addColorStop(0.74, `rgba(${r},${g},${b},${a2.toFixed(3)})`);
          grad.addColorStop(1, `rgba(${r},${g},${b},0)`);

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      } else if (cfg.look === 'dither') {
        const cell = Math.max(3, Math.round(3.5 * dpr));
        const cols = Math.ceil(width / cell);
        const rows = Math.ceil(height / cell);
        for (let row = 0; row < rows; row += 1) {
          const y = height - (row + 1) * cell;
          const nyFromBottom = (row + 0.5) / rows;
          if (nyFromBottom > Math.min(1, 0.95 * cfg.reach)) break;
          for (let col = 0; col < cols; col += 1) {
            const nx = (col + 0.5) / cols;
            const sample = evaluateField(nx, nyFromBottom, cfg.reach);
            if (sample.intensity < 0.04) continue;
            const threshold = (BAYER_4X4[(row & 3) * 4 + (col & 3)] + 0.5) / 16;
            if (sample.intensity * smoothActive > threshold * 0.92) {
              const a = clamp(0.42 + sample.intensity * 0.52, 0, 0.95) * smoothActive;
              ctx.fillStyle = `rgba(${Math.round(sample.r)},${Math.round(sample.g)},${Math.round(sample.b)},${a.toFixed(3)})`;
              ctx.fillRect(col * cell, y, cell - (dpr > 1 ? 1 : 0), cell - (dpr > 1 ? 1 : 0));
            }
          }
        }
      } else if (cfg.look === 'mosaic') {
        const step = Math.max(7, Math.round(8 * dpr));
        const gap = Math.max(1.5, Math.round(1.5 * dpr));
        const cols = Math.ceil(width / step);
        const rows = Math.ceil(height / step);
        for (let row = 0; row < rows; row += 1) {
          const y = height - (row + 1) * step;
          const nyFromBottom = (row + 0.5) / rows;
          if (nyFromBottom > Math.min(1, 0.98 * cfg.reach)) break;
          for (let col = 0; col < cols; col += 1) {
            const nx = (col + 0.5) / cols;
            const sample = evaluateField(nx, nyFromBottom, cfg.reach);
            if (sample.intensity < 0.07) continue;
            const a = clamp(sample.intensity * 0.92 * smoothActive, 0, 0.92);
            ctx.fillStyle = `rgba(${Math.round(sample.r)},${Math.round(sample.g)},${Math.round(sample.b)},${a.toFixed(3)})`;
            ctx.fillRect(col * step + gap * 0.5, y + gap * 0.5, step - gap, step - gap);
          }
        }
      } else if (cfg.look === 'dots') {
        const step = Math.max(7, Math.round(7.5 * dpr));
        const cols = Math.ceil(width / step);
        const rows = Math.ceil(height / step);
        const maxR = step * 0.44;
        for (let row = 0; row < rows; row += 1) {
          const cy = height - (row + 0.5) * step;
          const nyFromBottom = (row + 0.5) / rows;
          if (nyFromBottom > Math.min(1, 0.98 * cfg.reach)) break;
          for (let col = 0; col < cols; col += 1) {
            const nx = (col + 0.5) / cols;
            const sample = evaluateField(nx, nyFromBottom, cfg.reach);
            if (sample.intensity < 0.06) continue;
            const dotR = maxR * Math.pow(sample.intensity, 0.72);
            const a = clamp((0.28 + sample.intensity * 0.7) * smoothActive, 0, 0.95);
            ctx.fillStyle = `rgba(${Math.round(sample.r)},${Math.round(sample.g)},${Math.round(sample.b)},${a.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc((col + 0.5) * step, cy, dotR, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (cfg.look === 'lines') {
        const lineStep = Math.max(4, Math.round(4.5 * dpr));
        const lineH = Math.max(1.5, Math.round(1.8 * dpr));
        const rows = Math.ceil(height / lineStep);
        const cols = 42;
        const colW = width / cols;
        for (let row = 0; row < rows; row += 1) {
          const y = height - (row + 1) * lineStep;
          const nyFromBottom = (row + 0.5) / rows;
          if (nyFromBottom > Math.min(1, 0.96 * cfg.reach)) break;
          for (let col = 0; col < cols; col += 1) {
            const nx = (col + 0.5) / cols;
            const sample = evaluateField(nx, nyFromBottom, cfg.reach);
            if (sample.intensity < 0.05) continue;
            const a = clamp(sample.intensity * 0.9 * smoothActive, 0, 0.94);
            ctx.fillStyle = `rgba(${Math.round(sample.r)},${Math.round(sample.g)},${Math.round(sample.b)},${a.toFixed(3)})`;
            ctx.fillRect(col * colW, y, colW + 0.8, lineH);
          }
        }
      }

      drawBottomRim(width, height, dpr, smoothActive, energy);
    };

    const shouldRun = () =>
      isVisible && isTabVisible && !cfgRef.current.reducedMotion;

    const tick = (now: number) => {
      rafId = null;
      const dt = clamp((now - lastNow) / 1000, 0, 0.05);
      lastNow = now;
      drawFrame(dt);
      if (shouldRun()) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const ensureLoop = (forceDraw = false) => {
      if (shouldRun()) {
        if (rafId === null) {
          lastNow = performance.now();
          rafId = window.requestAnimationFrame(tick);
        }
      } else {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        if (forceDraw) {
          drawFrame(0);
        }
      }
    };

    drawFrame(0);
    ensureLoop(false);

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        ([entry]) => {
          isVisible = entry?.isIntersecting ?? true;
          ensureLoop(false);
        },
        { threshold: 0.01 },
      );
      io.observe(root);
    }

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        if (!shouldRun()) {
          drawFrame(0);
        }
      });
      ro.observe(root);
    }

    const onVisibility = () => {
      isTabVisible = !document.hidden;
      ensureLoop(false);
    };
    document.addEventListener('visibilitychange', onVisibility);

    const onSync = () => ensureLoop(true);
    root.addEventListener('kleos-vg-sync', onSync);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      io?.disconnect();
      ro?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      root.removeEventListener('kleos-vg-sync', onSync);
    };
  }, []);

  useEffect(() => {
    rootRef.current?.dispatchEvent(new Event('kleos-vg-sync'));
  }, [
    active,
    processing,
    palette,
    resolvedPalette,
    look,
    safeSensitivity,
    safeReach,
    reducedMotion,
    level,
  ]);

  return (
    <div
      ref={rootRef}
      data-voice-glow-active={active ? 'true' : 'false'}
      data-voice-glow-processing={processing ? 'true' : 'false'}
      data-voice-glow-look={look}
      data-voice-glow-palette={palette}
      className={
        className
          ? `relative isolate overflow-hidden ${className}`
          : 'relative isolate overflow-hidden'
      }
      style={{
        borderRadius: `${safeRadius}px`,
        ...style,
      }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        data-voice-glow-layer="backdrop"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full"
        style={{ borderRadius: `${safeRadius}px` }}
      />
      <div
        data-voice-glow-layer="foreground"
        className="relative z-10 h-full w-full"
      >
        {children}
      </div>
    </div>
  );
}
