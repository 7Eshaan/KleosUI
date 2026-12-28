'use client';

import React, {
  Component,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { LiquidMetal as PaperLiquidMetal } from '@paper-design/shaders-react';

export type LiquidMetalTone = 'chromatic' | 'silver' | 'gold';
export type LiquidMetalVariant = 'ring' | 'fill' | 'badge' | 'text';

export interface LiquidMetalToneConfig {
  readonly colorBack: string;
  readonly colorTint: string;
  readonly shiftRed: number;
  readonly shiftBlue: number;
  readonly haloPrimary: string;
  readonly haloSecondary: string;
}

export const LIQUID_METAL_TONES: Record<LiquidMetalTone, LiquidMetalToneConfig> = {
  chromatic: {
    colorBack: '#09090c',
    colorTint: '#ffffff',
    shiftRed: 0.44,
    shiftBlue: 0.44,
    haloPrimary: 'rgba(225, 240, 255, 0.48)',
    haloSecondary: 'rgba(186, 154, 255, 0.34)',
  },
  silver: {
    colorBack: '#08080a',
    colorTint: '#f4f6f9',
    shiftRed: 0,
    shiftBlue: 0,
    haloPrimary: 'rgba(244, 246, 250, 0.46)',
    haloSecondary: 'rgba(180, 190, 204, 0.28)',
  },
  gold: {
    colorBack: '#120d04',
    colorTint: '#f6d27a',
    shiftRed: 0.2,
    shiftBlue: -0.26,
    haloPrimary: 'rgba(255, 224, 148, 0.5)',
    haloSecondary: 'rgba(245, 166, 62, 0.32)',
  },
};

export interface LiquidMetalProps {
  /** Content rendered inside the ring, pill, badge, or selectable chrome text. */
  children: React.ReactNode;
  /** Visual surface treatment: thin chrome ring, filled chrome pill, compact badge, or selectable chrome text. */
  variant?: LiquidMetalVariant;
  /** Material tone preset. */
  tone?: LiquidMetalTone;
  /** Optional custom hex color overriding the tone's specular tint. */
  tintColor?: string;
  /** Specular distortion and pointer-bend strength (0–1.5). */
  strength?: number;
  /** Outer luminous halo intensity (0–1.5). */
  glow?: number;
  /** Flowing liquid specular wave scale (0.4–2.5). */
  shaderScale?: number;
  /** Liquid specular animation speed (0–2). Frozen automatically under reduced motion. */
  speed?: number;
  /** Chrome ring thickness in pixels when variant is "ring" or "badge". */
  ringWidth?: number;
  /** Corner radius in pixels for ring, fill, and badge variants. */
  radius?: number;
  /** Inner surface background color for ring and badge variants. */
  innerBackground?: string;
  /** Enables wandering light halo reflection around the element and onto an optional adjacent surface. */
  reflection?: boolean;
  /** Optional adjacent element ref (such as a search input) that receives synchronized CSS reflection variables. */
  reflectionTargetRef?: React.RefObject<HTMLElement | null>;
  /** Enables magnetic pointer proximity bending and press spring response. */
  cursorReactive?: boolean;
  /** Accessible label for the outer container when needed. */
  ariaLabel?: string;
  /** Additional classes applied to the outer container. */
  className?: string;
  /** Additional inline styles applied to the outer container. */
  style?: React.CSSProperties;
}

const SCOPED_STYLES = `
@keyframes kleos-lm-orbit {
  0% {
    transform: rotate(0deg) scale(1.25);
  }
  100% {
    transform: rotate(360deg) scale(1.25);
  }
}

.kleos-lm-fallback-spin {
  animation: kleos-lm-orbit 4.5s linear infinite;
}

@media (prefers-reduced-motion: reduce) {
  .kleos-lm-fallback-spin {
    animation: none;
  }
}
`;

const BEND_SPRING = {
  stiffness: 320,
  damping: 22,
  mass: 0.55,
};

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

let cachedWebGL2Support: boolean | null = null;

function checkWebGL2Support(): boolean {
  if (cachedWebGL2Support !== null) return cachedWebGL2Support;
  if (typeof document === 'undefined') return false;
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2', {
      antialias: false,
      depth: false,
      stencil: false,
    });
    cachedWebGL2Support = Boolean(gl);
    if (gl) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    cachedWebGL2Support = false;
  }
  return cachedWebGL2Support;
}

interface MetalErrorBoundaryProps {
  fallback: React.ReactNode;
  children: React.ReactNode;
}

interface MetalErrorBoundaryState {
  hasError: boolean;
}

class MetalErrorBoundary extends Component<
  MetalErrorBoundaryProps,
  MetalErrorBoundaryState
> {
  constructor(props: MetalErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): MetalErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch() {
    // Fall back to the animated CSS specular chrome layer silently.
  }

  override render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function buildFallbackChromeGradient(tone: LiquidMetalTone, tint: string): string {
  if (tone === 'gold') {
    return `conic-gradient(from 35deg, #1b1305 0deg, ${tint} 42deg, #fff5d6 68deg, #3c290b 118deg, #f3c868 182deg, #140e04 236deg, #fff2c6 290deg, #b88228 326deg, #1b1305 360deg)`;
  }
  if (tone === 'silver') {
    return `conic-gradient(from 25deg, #0b0b0e 0deg, ${tint} 40deg, #ffffff 62deg, #27272e 115deg, #d8dde6 185deg, #0d0d11 245deg, #ffffff 296deg, #626773 332deg, #0b0b0e 360deg)`;
  }
  // Chromatic: high-contrast dark-silver-white with subtle prismatic cyan/violet/warm glints
  return `conic-gradient(from 20deg, #0a0a0e 0deg, #a7e8ff 34deg, #ffffff 54deg, #f6c8ff 72deg, #1a1a22 122deg, ${tint} 176deg, #ffe2b3 206deg, #111118 252deg, #c2e7ff 296deg, #ffffff 316deg, #0a0a0e 360deg)`;
}

/**
 * Reusable dynamic liquid chrome effect built with `@paper-design/shaders-react`
 * (Apache-2.0) and spring-driven pointer proximity bending. Supports thin 2px
 * chrome rings, filled pills, badges, and real selectable HTML chrome text,
 * plus wandering halo reflection onto adjacent surfaces.
 */
export function LiquidMetal({
  children,
  variant = 'ring',
  tone = 'chromatic',
  tintColor,
  strength = 1,
  glow = 0.8,
  shaderScale = 1,
  speed = 0.9,
  ringWidth = 2,
  radius = 999,
  innerBackground = '#0e0e12',
  reflection = true,
  reflectionTargetRef,
  cursorReactive = true,
  ariaLabel,
  className,
  style,
}: LiquidMetalProps) {
  const reducedMotion = useHydratedReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const haloRef = useRef<HTMLDivElement>(null);

  const [webglReady, setWebglReady] = useState(false);
  const [pressed, setPressed] = useState(false);

  const safeStrength = clamp(strength, 0, 1.5);
  const safeGlow = clamp(glow, 0, 1.5);
  const safeScale = clamp(shaderScale, 0.4, 2.5);
  const safeSpeed = clamp(speed, 0, 2);
  const safeRing = clamp(ringWidth, 1, 6);
  const safeRadius = clamp(radius, 0, 999);

  const toneConfig = LIQUID_METAL_TONES[tone];
  const resolvedTint = tintColor ?? toneConfig.colorTint;

  // Spring-driven physical pointer proximity bend & press reaction
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rawScaleX = useMotionValue(1);
  const rawScaleY = useMotionValue(1);
  const rawSkewX = useMotionValue(0);
  const rawSkewY = useMotionValue(0);

  const springX = useSpring(rawX, BEND_SPRING);
  const springY = useSpring(rawY, BEND_SPRING);
  const springScaleX = useSpring(rawScaleX, BEND_SPRING);
  const springScaleY = useSpring(rawScaleY, BEND_SPRING);
  const springSkewX = useSpring(rawSkewX, BEND_SPRING);
  const springSkewY = useSpring(rawSkewY, BEND_SPRING);

  const pointerInfluenceRef = useRef({ nx: 0, ny: 0, proximity: 0 });

  useEffect(() => {
    setWebglReady(checkWebGL2Support());
  }, []);

  // Pointer proximity bending (physical lean & stretch toward approaching cursor)
  useEffect(() => {
    const el = rootRef.current;
    if (!el || !cursorReactive || reducedMotion || variant === 'text') {
      rawX.set(0);
      rawY.set(0);
      rawScaleX.set(1);
      rawScaleY.set(1);
      rawSkewX.set(0);
      rawSkewY.set(0);
      pointerInfluenceRef.current = { nx: 0, ny: 0, proximity: 0 };
      return;
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const dx = event.clientX - cx;
      const dy = event.clientY - cy;
      const dist = Math.hypot(dx, dy);
      const fieldRadius = Math.max(rect.width, rect.height) * 2.4 + 52;

      if (dist >= fieldRadius) {
        if (pointerInfluenceRef.current.proximity > 0) {
          pointerInfluenceRef.current = { nx: 0, ny: 0, proximity: 0 };
          rawX.set(0);
          rawY.set(0);
          rawScaleX.set(1);
          rawScaleY.set(1);
          rawSkewX.set(0);
          rawSkewY.set(0);
        }
        return;
      }

      const proximity = Math.pow(1 - dist / fieldRadius, 1.45);
      const nx = dist > 0.5 ? dx / dist : 0;
      const ny = dist > 0.5 ? dy / dist : 0;
      pointerInfluenceRef.current = { nx, ny, proximity };

      const bendAmp = safeStrength;
      const pullPx = (variant === 'ring' ? 5.5 : 4.2) * proximity * bendAmp;
      const stretch = 0.085 * proximity * bendAmp;
      const sx = 1 + stretch * (nx * nx - ny * ny * 0.55);
      const sy = 1 + stretch * (ny * ny - nx * nx * 0.55);

      rawX.set(nx * pullPx);
      rawY.set(ny * pullPx);
      rawScaleX.set(sx);
      rawScaleY.set(sy);
      rawSkewX.set(nx * ny * 4.5 * proximity * bendAmp);
      rawSkewY.set(-nx * ny * 3.5 * proximity * bendAmp);
    };

    const resetBend = () => {
      pointerInfluenceRef.current = { nx: 0, ny: 0, proximity: 0 };
      rawX.set(0);
      rawY.set(0);
      rawScaleX.set(1);
      rawScaleY.set(1);
      rawSkewX.set(0);
      rawSkewY.set(0);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', resetBend);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', resetBend);
    };
  }, [
    cursorReactive,
    rawScaleX,
    rawScaleY,
    rawSkewX,
    rawSkewY,
    rawX,
    rawY,
    reducedMotion,
    safeStrength,
    variant,
  ]);

  // Wandering light halo + synchronized reflection onto optional adjacent surface (pauses offscreen/hidden)
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    let rafId: number | null = null;
    let isVisible = true;
    let isTabVisible = typeof document === 'undefined' ? true : !document.hidden;
    let phase = 0.8;
    let lastNow = performance.now();

    const applyHalo = (t: number) => {
      const haloEl = haloRef.current;
      const targetEl = reflectionTargetRef?.current ?? null;

      if (!reflection && safeGlow <= 0.01) {
        if (haloEl) haloEl.style.opacity = '0';
        if (targetEl) {
          targetEl.style.setProperty('--klm-reflect-opacity', '0');
        }
        return;
      }

      const ptr = pointerInfluenceRef.current;
      const orbitX = Math.cos(t * 1.15) * 0.55 + Math.sin(t * 0.53) * 0.25;
      const orbitY = Math.sin(t * 0.92) * 0.55 + Math.cos(t * 0.67) * 0.25;
      const lx = clamp(orbitX * (1 - ptr.proximity * 0.65) + ptr.nx * ptr.proximity * 0.85, -1, 1);
      const ly = clamp(orbitY * (1 - ptr.proximity * 0.65) + ptr.ny * ptr.proximity * 0.85, -1, 1);

      const pulse = 0.78 + 0.22 * Math.sin(t * 1.9);
      const intensity = clamp(safeGlow * pulse * (0.85 + ptr.proximity * 0.35), 0, 1.5);

      if (haloEl) {
        haloEl.style.opacity = String(clamp(intensity * 0.85, 0, 1));
        haloEl.style.transform = `translate3d(${(lx * 7).toFixed(2)}px, ${(ly * 7).toFixed(2)}px, 0)`;
      }

      if (targetEl) {
        if (!reflection) {
          targetEl.style.setProperty('--klm-reflect-opacity', '0');
        } else {
          const ryPct = clamp(50 + ly * 34, 14, 86);
          const rxPct = clamp(96 + lx * 4, 84, 100);
          targetEl.style.setProperty('--klm-reflect-x', `${rxPct.toFixed(1)}%`);
          targetEl.style.setProperty('--klm-reflect-y', `${ryPct.toFixed(1)}%`);
          targetEl.style.setProperty(
            '--klm-reflect-opacity',
            clamp(intensity * 0.9, 0, 1).toFixed(3),
          );
          targetEl.style.setProperty('--klm-reflect-color', toneConfig.haloPrimary);
          targetEl.style.setProperty('--klm-reflect-accent', toneConfig.haloSecondary);
        }
      }
    };

    const shouldRun = () =>
      isVisible &&
      isTabVisible &&
      !reducedMotion &&
      safeSpeed > 0 &&
      (reflection || safeGlow > 0.01);

    const tick = (now: number) => {
      rafId = null;
      const dt = clamp((now - lastNow) / 1000, 0, 0.05);
      lastNow = now;
      phase += dt * safeSpeed;
      applyHalo(phase);
      if (shouldRun()) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const ensure = () => {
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
        applyHalo(phase);
      }
    };

    applyHalo(phase);
    ensure();

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        ([entry]) => {
          isVisible = entry?.isIntersecting ?? true;
          ensure();
        },
        { threshold: 0.01 },
      );
      io.observe(root);
    }

    const onVisibility = () => {
      isTabVisible = !document.hidden;
      ensure();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [
    reducedMotion,
    reflection,
    reflectionTargetRef,
    safeGlow,
    safeSpeed,
    toneConfig.haloPrimary,
    toneConfig.haloSecondary,
  ]);

  const fallbackGradient = useMemo(
    () => buildFallbackChromeGradient(tone, resolvedTint),
    [resolvedTint, tone],
  );

  const effectiveSpeed = reducedMotion ? 0 : safeSpeed;
  const repetition = clamp(2.1 * safeScale, 1, 7);
  const distortion = clamp(0.14 + safeStrength * 0.12, 0.04, 0.45);
  const softness = clamp(0.16 - safeStrength * 0.04, 0.05, 0.35);

  const fallbackShaderLayer = (
    <div
      aria-hidden="true"
      data-liquid-metal-fallback="true"
      className="pointer-events-none absolute inset-[-35%] kleos-lm-fallback-spin"
      style={{
        backgroundImage: fallbackGradient,
        animationDuration: `${Math.max(1.8, 5.2 / Math.max(0.25, safeSpeed)).toFixed(2)}s`,
        filter: 'contrast(1.3) brightness(1.06)',
      }}
    />
  );

  const shaderLayer = (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{
        borderRadius: variant === 'text' ? undefined : `${safeRadius}px`,
      }}
    >
      {fallbackShaderLayer}
      {webglReady && (
        <MetalErrorBoundary fallback={null}>
          <PaperLiquidMetal
            shape="none"
            colorBack={toneConfig.colorBack}
            colorTint={resolvedTint}
            repetition={repetition}
            softness={softness}
            shiftRed={toneConfig.shiftRed}
            shiftBlue={toneConfig.shiftBlue}
            distortion={distortion}
            contour={0.4}
            angle={58}
            scale={clamp(0.95 * safeScale, 0.4, 2.2)}
            speed={effectiveSpeed}
            frame={reducedMotion ? 3.2 : 0}
            minPixelRatio={2}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
            }}
          />
        </MetalErrorBoundary>
      )}
    </div>
  );

  // Selectable real HTML chrome text (mix-blend-mode: multiply over crisp white text on pure black)
  if (variant === 'text') {
    return (
      <div
        ref={rootRef}
        aria-label={ariaLabel}
        data-liquid-metal-variant="text"
        data-liquid-metal-tone={tone}
        className={
          className
            ? `relative inline-block overflow-hidden bg-black px-2 py-1 ${className}`
            : 'relative inline-block overflow-hidden bg-black px-2 py-1'
        }
        style={{
          isolation: 'isolate',
          ...style,
        }}
      >
        <style href="kleos-liquid-metal" precedence="default">
          {SCOPED_STYLES}
        </style>
        <span className="relative z-10 block select-text font-bold tracking-[-0.04em] text-white">
          {children}
        </span>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20"
          style={{
            mixBlendMode: 'multiply',
            filter: `contrast(${(1.12 + safeStrength * 0.2).toFixed(2)}) brightness(${(1.08 + safeGlow * 0.14).toFixed(2)})`,
          }}
        >
          {shaderLayer}
        </div>
      </div>
    );
  }

  const isRing = variant === 'ring' || variant === 'badge';
  const pressScale = pressed && !reducedMotion && cursorReactive ? 0.92 : 1;

  return (
    <motion.div
      ref={rootRef}
      aria-label={ariaLabel}
      data-liquid-metal-variant={variant}
      data-liquid-metal-tone={tone}
      onPointerDown={() => {
        if (cursorReactive) setPressed(true);
      }}
      onPointerUp={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      animate={{ scale: pressScale }}
      transition={
        reducedMotion
          ? { duration: 0 }
          : { type: 'spring', stiffness: 520, damping: 24 }
      }
      className={
        className
          ? `relative inline-flex items-center justify-center ${className}`
          : 'relative inline-flex items-center justify-center'
      }
      style={{
        x: cursorReactive && !reducedMotion ? springX : 0,
        y: cursorReactive && !reducedMotion ? springY : 0,
        scaleX: cursorReactive && !reducedMotion ? springScaleX : 1,
        scaleY: cursorReactive && !reducedMotion ? springScaleY : 1,
        skewX: cursorReactive && !reducedMotion ? springSkewX : 0,
        skewY: cursorReactive && !reducedMotion ? springSkewY : 0,
        borderRadius: `${safeRadius}px`,
        ...style,
      }}
    >
      <style href="kleos-liquid-metal" precedence="default">
        {SCOPED_STYLES}
      </style>

      {/* Wandering ambient halo */}
      <div
        ref={haloRef}
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 -z-10 transition-opacity duration-200"
        style={{
          borderRadius: `${safeRadius}px`,
          background: `radial-gradient(circle at 50% 50%, ${toneConfig.haloPrimary} 0%, ${toneConfig.haloSecondary} 42%, transparent 74%)`,
          filter: `blur(${Math.round(10 + safeGlow * 8)}px)`,
          opacity: safeGlow > 0.01 ? clamp(safeGlow * 0.72, 0, 1) : 0,
        }}
      />

      {/* Clipped liquid metal shell */}
      <div
        className="relative flex h-full w-full items-center justify-center overflow-hidden"
        style={{
          borderRadius: `${safeRadius}px`,
          padding: isRing ? `${safeRing}px` : undefined,
          boxShadow:
            safeGlow > 0.05
              ? `0 0 ${Math.round(14 * safeGlow)}px -2px ${toneConfig.haloSecondary}`
              : undefined,
        }}
      >
        {shaderLayer}

        {isRing ? (
          <div
            className="relative z-10 flex h-full w-full items-center justify-center overflow-hidden"
            style={{
              borderRadius: `${Math.max(0, safeRadius - safeRing)}px`,
              backgroundColor: innerBackground,
              boxShadow:
                variant === 'badge'
                  ? 'inset 0 1px 0 rgba(255,255,255,0.22)'
                  : 'inset 0 1px 0 rgba(255,255,255,0.14), inset 0 -1px 2px rgba(0,0,0,0.65)',
            }}
          >
            {children}
          </div>
        ) : (
          <div
            className="relative z-10 flex h-full w-full items-center justify-center"
            style={{
              borderRadius: `${safeRadius}px`,
              boxShadow:
                'inset 0 1px 1px rgba(255,255,255,0.6), inset 0 -1px 2px rgba(0,0,0,0.45)',
            }}
          >
            {children}
          </div>
        )}
      </div>
    </motion.div>
  );
}
