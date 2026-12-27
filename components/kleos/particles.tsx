'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

export type ParticleShape = 'flower' | 'circle' | 'rounded-square' | 'star';

export interface ParticlesProps {
  /** Controlled active target shape. */
  shape?: ParticleShape;
  /** Initial shape when uncontrolled. */
  defaultShape?: ParticleShape;
  /** Ordered cycle of shapes stepped through on click, tap, or keyboard activation. */
  shapes?: readonly ParticleShape[];
  /** Callback invoked when the active shape cycles. */
  onShapeChange?: (shape: ParticleShape) => void;
  /** Number of rendered dots (clamped between 80 and 900). */
  density?: number;
  /** Pointer repulsion radius in CSS pixels. */
  reach?: number;
  /** Repulsion and shockwave impulse multiplier. */
  force?: number;
  /** Organic dot radius variation and subtle luminosity grain (0 to 1). */
  grain?: number;
  /** Optional custom color palette (defaults to theme-aware monochrome ink). */
  colors?: readonly string[];
  /** Optional fixed width in CSS pixels (defaults to responsive container width). */
  width?: number;
  /** Optional fixed height in CSS pixels (defaults to responsive container height). */
  height?: number;
  /** Disables interaction and shape cycling. */
  disabled?: boolean;
  /** Accessible label prefix describing the particle canvas button. */
  ariaLabel?: string;
  /** Additional classes applied to the interactive container. */
  className?: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  baseRadius: number;
  colorIndex: number;
  alphaSeed: number;
  phase: number;
}

interface TargetPoint {
  x: number;
  y: number;
  sortKey: number;
}

const DEFAULT_SHAPES: readonly ParticleShape[] = [
  'flower',
  'circle',
  'rounded-square',
  'star',
];

const LIGHT_DEFAULT_COLORS = [
  '#0A0A0A',
  '#171717',
  '#262626',
  '#404040',
  '#525252',
];

const DARK_DEFAULT_COLORS = [
  '#FFFFFF',
  '#F5F5F5',
  '#E5E5E5',
  '#D4D4D4',
  '#A3A3A3',
];

const SHAPE_LABELS: Record<ParticleShape, string> = {
  flower: 'flower',
  circle: 'circle',
  'rounded-square': 'rounded square',
  star: 'star',
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

function hash01(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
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

function detectDarkTheme(): boolean {
  if (typeof document === 'undefined') return false;
  const root = document.documentElement;
  const dataTheme = root.getAttribute('data-theme');
  if (dataTheme === 'dark') return true;
  if (dataTheme === 'light') return false;
  if (root.classList.contains('dark')) return true;
  if (root.classList.contains('light')) return false;
  return Boolean(
    window.matchMedia?.('(prefers-color-scheme: dark)').matches,
  );
}

function radialPolarKey(x: number, y: number, cxPos: number, cyPos: number): number {
  const dx = x - cxPos;
  const dy = y - cyPos;
  const angle = Math.atan2(dy, dx);
  const dist = Math.hypot(dx, dy);
  // Quantized radial rings sorted by angle preserve local neighborhood coherence during morphs
  const ring = Math.floor(dist / 22);
  return ring * 10 + (angle + Math.PI);
}

function flowerRadius(theta: number): number {
  // Sculpted 5-petal blossom with lush rounded lobes and crisp clefts
  const petals = 5;
  const wave = 0.5 + 0.5 * Math.cos(petals * (theta + Math.PI / 2));
  return 0.44 + 0.56 * Math.pow(wave, 0.72);
}

function roundedSquareRadius(theta: number): number {
  // Superellipse n=4.6 produces an unmistakable crisp rounded square
  const n = 4.6;
  const c = Math.abs(Math.cos(theta));
  const s = Math.abs(Math.sin(theta));
  const denom = Math.pow(Math.pow(c, n) + Math.pow(s, n), 1 / n);
  return denom > 1e-6 ? 0.84 / denom : 0.84;
}

function starRadius(theta: number): number {
  // 5-point atelier star with crisp tips and graceful waist
  const points = 5;
  const outer = 1.04;
  const inner = 0.46;
  const shifted = theta + Math.PI / 2;
  const sector = (Math.PI * 2) / (points * 2);
  const local =
    ((((shifted % (sector * 2)) + sector * 2) % (sector * 2)) - sector);
  const t = Math.abs(local) / sector; // 0 at valley, 1 at tip
  // Slight cosine easing for luminous jewel-like vertices
  const eased = 0.5 - 0.5 * Math.cos(t * Math.PI);
  return inner + (outer - inner) * Math.pow(eased, 0.9);
}

function shapeMaxRadius(shape: ParticleShape, theta: number): number {
  switch (shape) {
    case 'flower':
      return flowerRadius(theta);
    case 'circle':
      return 0.9;
    case 'rounded-square':
      return roundedSquareRadius(theta);
    case 'star':
      return starRadius(theta);
  }
}

function generateShapeTargets(
  shape: ParticleShape,
  count: number,
  width: number,
  height: number,
): TargetPoint[] {
  const cxPos = width / 2;
  const cyPos = height / 2;
  const maxR = Math.max(24, Math.min(width, height) * 0.41);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  // Allocate ~18% of particles to a crisp silhouette perimeter and ~82% to an even filled interior
  const perimeterCount = Math.max(24, Math.round(count * 0.18));
  const interiorCount = Math.max(1, count - perimeterCount);

  const rawPoints: TargetPoint[] = [];

  for (let i = 0; i < perimeterCount; i++) {
    const theta = (i / perimeterCount) * Math.PI * 2;
    const rNorm = shapeMaxRadius(shape, theta);
    const r = rNorm * maxR;
    const x = cxPos + Math.cos(theta) * r;
    const y = cyPos + Math.sin(theta) * r;
    rawPoints.push({
      x,
      y,
      sortKey: radialPolarKey(x, y, cxPos, cyPos),
    });
  }

  for (let i = 0; i < interiorCount; i++) {
    const u = (i + 0.5) / interiorCount;
    const theta = i * goldenAngle;
    const rBoundary = shapeMaxRadius(shape, theta);
    // Keep interior points smoothly inside perimeter ring
    const radialFraction = Math.sqrt(u) * 0.935;
    const r = rBoundary * maxR * radialFraction;
    const x = cxPos + Math.cos(theta) * r;
    const y = cyPos + Math.sin(theta) * r;
    rawPoints.push({
      x,
      y,
      sortKey: radialPolarKey(x, y, cxPos, cyPos),
    });
  }

  rawPoints.sort((a, b) => a.sortKey - b.sortKey);
  return rawPoints;
}

export function Particles({
  shape,
  defaultShape = 'flower',
  shapes = DEFAULT_SHAPES,
  onShapeChange,
  density = 420,
  reach = 92,
  force = 1,
  grain = 0.45,
  colors,
  width,
  height,
  disabled = false,
  ariaLabel = 'Interactive particle sculpture',
  className,
}: ParticlesProps) {
  const reducedMotion = useHydratedReducedMotion();

  const cycleShapes = useMemo<readonly ParticleShape[]>(
    () => (shapes.length > 0 ? shapes : DEFAULT_SHAPES),
    [shapes],
  );

  const isControlled = shape !== undefined;
  const [uncontrolledShape, setUncontrolledShape] =
    useState<ParticleShape>(defaultShape);
  const activeShape = isControlled ? shape : uncontrolledShape;

  const safeDensity = clamp(Math.round(Number.isFinite(density) ? density : 420), 80, 900);
  const safeReach = clamp(Number.isFinite(reach) ? reach : 92, 24, 240);
  const safeForce = clamp(Number.isFinite(force) ? force : 1, 0.1, 3);
  const safeGrain = clamp(Number.isFinite(grain) ? grain : 0.45, 0, 1);

  const containerRef = useRef<HTMLButtonElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const sizeRef = useRef<{ w: number; h: number; dpr: number }>({
    w: width ?? 280,
    h: height ?? 220,
    dpr: 1,
  });
  const pointerRef = useRef<{
    active: boolean;
    x: number;
    y: number;
  }>({ active: false, x: 0, y: 0 });
  const shockwaveRef = useRef<{
    active: boolean;
    x: number;
    y: number;
    radius: number;
    alpha: number;
  }>({ active: false, x: 0, y: 0, radius: 0, alpha: 0 });

  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const inViewRef = useRef<boolean>(true);
  const docHiddenRef = useRef<boolean>(false);
  const darkRef = useRef<boolean>(false);
  const settledRef = useRef<boolean>(false);
  const pendingShockRef = useRef<{
    x: number;
    y: number;
    expiresAt: number;
  } | null>(null);

  const configRef = useRef({
    reach: safeReach,
    force: safeForce,
    grain: safeGrain,
    colors,
    reducedMotion,
  });

  useEffect(() => {
    configRef.current = {
      reach: safeReach,
      force: safeForce,
      grain: safeGrain,
      colors,
      reducedMotion,
    };
  }, [colors, reducedMotion, safeForce, safeGrain, safeReach]);

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { w, h, dpr } = sizeRef.current;
    const { grain: g, colors: customColors } = configRef.current;
    const isDark = darkRef.current;
    const palette =
      customColors && customColors.length > 0
        ? customColors
        : isDark
          ? DARK_DEFAULT_COLORS
          : LIGHT_DEFAULT_COLORS;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const fallbackColor = isDark ? '#FFFFFF' : '#0A0A0A';

    // Subtle expanding shockwave ring right after morph click
    const wave = shockwaveRef.current;
    if (wave.active && wave.alpha > 0.01) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
      ctx.strokeStyle = palette[Math.min(2, palette.length - 1)] ?? fallbackColor;
      ctx.globalAlpha = wave.alpha * (isDark ? 0.38 : 0.24);
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }

    const particles = particlesRef.current;
    const sizeScale = clamp(Math.min(w, h) / 240, 0.72, 1.32);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const color = palette[p.colorIndex % palette.length] ?? fallbackColor;
      const speed = Math.hypot(p.vx, p.vy);

      const radiusVariation = 1 + (p.baseRadius - 1) * (0.35 + g * 1.15);
      const r = 1.65 * sizeScale * radiusVariation;
      const stretch = Math.min(r * 4.6, speed * 0.017);

      const alphaBase = isDark ? 0.94 : 0.9;
      const grainAlpha = 1 - g * 0.34 * p.alphaSeed;
      const speedBoost = Math.min(0.14, speed * 0.0005);

      ctx.globalAlpha = clamp(alphaBase * grainAlpha + speedBoost, 0.35, 1);
      ctx.fillStyle = color;

      if (stretch > 0.45 && speed > 18) {
        // Velocity-elongated capsule along motion direction
        const angle = Math.atan2(p.vy, p.vx);
        const halfLen = stretch * 0.5;
        const thinR = Math.max(0.95, r * (1 - Math.min(0.28, speed * 0.00045)));
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(-halfLen, -thinR);
        ctx.lineTo(halfLen, -thinR);
        ctx.arc(halfLen, 0, thinR, -Math.PI / 2, Math.PI / 2);
        ctx.lineTo(-halfLen, thinR);
        ctx.arc(-halfLen, 0, thinR, Math.PI / 2, -Math.PI / 2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.globalAlpha = 1;
  }, []);

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const startLoop = useCallback(() => {
    if (configRef.current.reducedMotion) {
      drawFrame();
      return;
    }
    settledRef.current = false;
    if (rafRef.current !== null) return;
    if (!inViewRef.current || docHiddenRef.current) return;

    lastTimeRef.current = performance.now();

    const tick = (now: number) => {
      rafRef.current = null;
      if (!inViewRef.current || docHiddenRef.current) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTimeRef.current) / 1000));
      lastTimeRef.current = now;

      const { reach: ptrReach, force: ptrForce } = configRef.current;
      const ptr = pointerRef.current;
      const particles = particlesRef.current;
      const reachSq = ptrReach * ptrReach;

      // Time-based spring + exponential damping
      const springStiffness = 38;
      const dampingRate = 7.4;
      const dampFactor = Math.exp(-dampingRate * dt);

      let maxDisplacement = 0;
      let maxSpeed = 0;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const dxTarget = p.tx - p.x;
        const dyTarget = p.ty - p.y;

        p.vx += dxTarget * springStiffness * dt;
        p.vy += dyTarget * springStiffness * dt;

        if (ptr.active) {
          const dxPtr = p.x - ptr.x;
          const dyPtr = p.y - ptr.y;
          const distSq = dxPtr * dxPtr + dyPtr * dyPtr;
          if (distSq < reachSq && distSq > 0.001) {
            const dist = Math.sqrt(distSq);
            const falloff = 1 - dist / ptrReach;
            const impulse = falloff * falloff * 1650 * ptrForce * dt;
            p.vx += (dxPtr / dist) * impulse;
            p.vy += (dyPtr / dist) * impulse;
          }
        }

        p.vx *= dampFactor;
        p.vy *= dampFactor;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const disp = Math.abs(dxTarget) + Math.abs(dyTarget);
        if (disp > maxDisplacement) maxDisplacement = disp;
        const spd = Math.abs(p.vx) + Math.abs(p.vy);
        if (spd > maxSpeed) maxSpeed = spd;
      }

      const wave = shockwaveRef.current;
      if (wave.active) {
        wave.radius += 460 * dt;
        wave.alpha *= Math.exp(-6.5 * dt);
        if (wave.alpha < 0.015) {
          wave.active = false;
          wave.alpha = 0;
        }
      }

      drawFrame();

      const isSettled =
        !ptr.active &&
        !wave.active &&
        maxDisplacement < 0.25 &&
        maxSpeed < 1.2;

      if (isSettled) {
        // Snap cleanly to targets and stop RAF to save CPU/battery
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x = p.tx;
          p.y = p.ty;
          p.vx = 0;
          p.vy = 0;
        }
        settledRef.current = true;
        drawFrame();
        return;
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, [drawFrame]);

  const assignTargets = useCallback(
    (
      nextShape: ParticleShape,
      options: {
        immediate?: boolean;
        shockwaveOrigin?: { x: number; y: number } | null;
      } = {},
    ) => {
      const { w, h } = sizeRef.current;
      if (w <= 0 || h <= 0) return;

      const targets = generateShapeTargets(nextShape, safeDensity, w, h);
      const current = particlesRef.current;
      const cxPos = w / 2;
      const cyPos = h / 2;

      if (current.length !== safeDensity) {
        const nextParticles: Particle[] = new Array(safeDensity);
        for (let i = 0; i < safeDensity; i++) {
          const target = targets[i];
          const prev = current[i];
          const x = prev && !options.immediate ? prev.x : target.x;
          const y = prev && !options.immediate ? prev.y : target.y;
          nextParticles[i] = {
            x,
            y,
            vx: prev && !options.immediate ? prev.vx : 0,
            vy: prev && !options.immediate ? prev.vy : 0,
            tx: target.x,
            ty: target.y,
            baseRadius: 0.72 + hash01(i * 1.37 + 3) * 0.62,
            colorIndex: Math.floor(hash01(i * 2.13 + 7) * 5),
            alphaSeed: hash01(i * 3.71 + 11),
            phase: hash01(i * 5.03 + 17) * Math.PI * 2,
          };
        }
        particlesRef.current = nextParticles;
      } else {
        // Smooth spatial pairing: sort existing particles by polar-radial key to match targets
        const indexed = current.map((p, idx) => ({
          idx,
          key: radialPolarKey(p.x, p.y, cxPos, cyPos),
        }));
        indexed.sort((a, b) => a.key - b.key);

        for (let i = 0; i < indexed.length; i++) {
          const p = current[indexed[i].idx];
          const target = targets[i];
          p.tx = target.x;
          p.ty = target.y;
          if (options.immediate) {
            p.x = target.x;
            p.y = target.y;
            p.vx = 0;
            p.vy = 0;
          }
        }
      }

      if (options.shockwaveOrigin && !configRef.current.reducedMotion) {
        const { x: ox, y: oy } = options.shockwaveOrigin;
        const strength = 360 * configRef.current.force;
        const maxDist = Math.max(120, Math.hypot(w, h) * 0.55);
        for (let i = 0; i < particlesRef.current.length; i++) {
          const p = particlesRef.current[i];
          const dx = p.x - ox;
          const dy = p.y - oy;
          const dist = Math.hypot(dx, dy) || 1;
          const prox = clamp(1 - dist / maxDist, 0.25, 1);
          const swirl = (hash01(i * 4.19 + 1) - 0.5) * 90;
          p.vx += (dx / dist) * strength * prox + (-dy / dist) * swirl;
          p.vy += (dy / dist) * strength * prox + (dx / dist) * swirl;
        }
        shockwaveRef.current = {
          active: true,
          x: ox,
          y: oy,
          radius: 8,
          alpha: 0.9,
        };
      }

      if (options.immediate || configRef.current.reducedMotion) {
        stopLoop();
        shockwaveRef.current = {
          active: false,
          x: 0,
          y: 0,
          radius: 0,
          alpha: 0,
        };
        settledRef.current = true;
        drawFrame();
      } else {
        settledRef.current = false;
        startLoop();
      }
    },
    [drawFrame, safeDensity, startLoop, stopLoop],
  );

  // Sync canvas size with HiDPI scaling via ResizeObserver
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    darkRef.current = detectDarkTheme();

    const syncSize = (nextW: number, nextH: number) => {
      const w = Math.max(80, Math.round(nextW));
      const h = Math.max(80, Math.round(nextH));
      const dpr = Math.min(2.5, window.devicePixelRatio || 1);
      const prev = sizeRef.current;
      const initialized = particlesRef.current.length > 0;

      if (initialized && prev.w === w && prev.h === h && prev.dpr === dpr) {
        return;
      }

      sizeRef.current = { w, h, dpr };
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      assignTargets(activeShape, { immediate: !initialized || reducedMotion });
    };

    const rect = container.getBoundingClientRect();
    syncSize(width ?? (rect.width || 280), height ?? (rect.height || 220));

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      syncSize(
        width ?? entry.contentRect.width,
        height ?? entry.contentRect.height,
      );
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [activeShape, assignTargets, height, reducedMotion, width]);

  // Cancel active shockwave/motion and snap cleanly when reducedMotion turns on
  useEffect(() => {
    if (!reducedMotion) return;
    stopLoop();
    pointerRef.current.active = false;
    pendingShockRef.current = null;
    shockwaveRef.current = {
      active: false,
      x: 0,
      y: 0,
      radius: 0,
      alpha: 0,
    };
    const particles = particlesRef.current;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x = p.tx;
      p.y = p.ty;
      p.vx = 0;
      p.vy = 0;
    }
    settledRef.current = true;
    drawFrame();
  }, [drawFrame, reducedMotion, stopLoop]);

  // Clear pointer repulsion cleanly when disabled turns on
  useEffect(() => {
    if (!disabled) return;
    if (pointerRef.current.active) {
      pointerRef.current.active = false;
      pendingShockRef.current = null;
      if (!reducedMotion && particlesRef.current.length > 0) {
        startLoop();
      }
    }
  }, [disabled, reducedMotion, startLoop]);

  // Morph only when activeShape or density actually changes (respects controlled parents)
  const prevShapeRef = useRef<ParticleShape>(activeShape);
  useEffect(() => {
    const shapeChanged = prevShapeRef.current !== activeShape;
    prevShapeRef.current = activeShape;
    if (particlesRef.current.length === 0) return;

    const pending = pendingShockRef.current;
    pendingShockRef.current = null;
    const { w, h } = sizeRef.current;
    const shockOrigin =
      shapeChanged && !reducedMotion
        ? pending && performance.now() <= pending.expiresAt
          ? { x: pending.x, y: pending.y }
          : { x: w / 2, y: h / 2 }
        : null;

    assignTargets(activeShape, {
      immediate: reducedMotion,
      shockwaveOrigin: shockOrigin,
    });
  }, [activeShape, assignTargets, reducedMotion]);

  // Redraw immediately on grain/color changes even if settled
  useEffect(() => {
    if (particlesRef.current.length === 0) return;
    drawFrame();
  }, [colors, drawFrame, safeGrain]);

  // Offscreen & tab visibility pausing
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    const onVisibility = () => {
      docHiddenRef.current = document.hidden;
      if (document.hidden) {
        stopLoop();
      } else if (!settledRef.current && inViewRef.current) {
        startLoop();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const visible = Boolean(entries[0]?.isIntersecting);
          inViewRef.current = visible;
          if (!visible) {
            stopLoop();
          } else if (!settledRef.current) {
            startLoop();
          }
        },
        { threshold: 0.02 },
      );
      observer.observe(node);
    }

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      observer?.disconnect();
      stopLoop();
    };
  }, [startLoop, stopLoop]);

  // Watch html data-theme / class & color-scheme for instant theme redraw
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleThemeUpdate = () => {
      const nextDark = detectDarkTheme();
      if (nextDark !== darkRef.current) {
        darkRef.current = nextDark;
        drawFrame();
      }
    };

    const observer = new MutationObserver(handleThemeUpdate);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class'],
    });

    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    mq?.addEventListener('change', handleThemeUpdate);

    return () => {
      observer.disconnect();
      mq?.removeEventListener('change', handleThemeUpdate);
    };
  }, [drawFrame]);

  const cycleToNextShape = useCallback(
    (origin?: { x: number; y: number }) => {
      if (disabled) return;
      const idx = cycleShapes.indexOf(activeShape);
      const nextShape =
        cycleShapes[(idx + 1 + cycleShapes.length) % cycleShapes.length];
      const { w, h } = sizeRef.current;
      const shockOrigin = origin ?? { x: w / 2, y: h / 2 };

      // Record pending shockwave origin; only the activeShape effect commits targets
      // so a controlled parent declining onShapeChange keeps the current formation.
      pendingShockRef.current = {
        x: shockOrigin.x,
        y: shockOrigin.y,
        expiresAt: performance.now() + 250,
      };

      if (!isControlled) {
        setUncontrolledShape(nextShape);
      }
      onShapeChange?.(nextShape);
    },
    [activeShape, cycleShapes, disabled, isControlled, onShapeChange],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      if (disabled || reducedMotion || event.pointerType === 'touch') return;
      const node = containerRef.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      pointerRef.current = {
        active: true,
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      };
      startLoop();
    },
    [disabled, reducedMotion, startLoop],
  );

  const handlePointerLeave = useCallback(() => {
    pointerRef.current.active = false;
  }, []);

  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      if (disabled) return;
      const node = containerRef.current;
      if (!node) {
        cycleToNextShape();
        return;
      }
      // Keyboard clicks report detail === 0 -> emit shockwave from center
      if (event.detail === 0) {
        cycleToNextShape();
        return;
      }
      const rect = node.getBoundingClientRect();
      cycleToNextShape({
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      });
    },
    [cycleToNextShape, disabled],
  );

  const currentIdx = cycleShapes.indexOf(activeShape);
  const nextShape =
    cycleShapes[(currentIdx + 1 + cycleShapes.length) % cycleShapes.length] ??
    'circle';

  return (
    <button
      ref={containerRef}
      type="button"
      disabled={disabled}
      onClick={handleClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerLeave}
      aria-label={`${ariaLabel}. Current shape: ${SHAPE_LABELS[activeShape]}. Activate to morph into ${SHAPE_LABELS[nextShape]}.`}
      className={cx(
        'relative block h-full w-full overflow-hidden rounded-2xl bg-transparent p-0 text-left outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent dark:focus-visible:ring-white',
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
        className,
      )}
      style={{
        width: width !== undefined ? `${width}px` : undefined,
        height: height !== undefined ? `${height}px` : undefined,
        touchAction: 'pan-y',
        WebkitTapHighlightColor: 'transparent',
      }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none block h-full w-full"
      />
    </button>
  );
}
