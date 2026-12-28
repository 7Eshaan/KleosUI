'use client';

import React, {
  Component,
  useEffect,
  useId,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import { Heatmap as PaperHeatmap } from '@paper-design/shaders-react';

export type HeatmapPresetName = 'thermal' | 'sepia';

export interface HeatmapPresetConfig {
  readonly colors: readonly string[];
  readonly colorBack: string;
  readonly speed: number;
  readonly scale: number;
  readonly angle: number;
  readonly noise: number;
  readonly innerGlow: number;
  readonly outerGlow: number;
  readonly contour: number;
}

export const HEATMAP_DEFAULT_COLORS: readonly string[] = [
  '#112069',
  '#1f3ca3',
  '#3265e7',
  '#6bd8ff',
  '#ffe77a',
  '#ff9a1f',
  '#ff4d00',
];

export const HEATMAP_SEPIA_COLORS: readonly string[] = ['#9b8046', '#ffffff'];

export const HEATMAP_PRESETS: Record<HeatmapPresetName, HeatmapPresetConfig> = {
  thermal: {
    colors: HEATMAP_DEFAULT_COLORS,
    colorBack: '#000000',
    speed: 1,
    scale: 0.75,
    angle: 0,
    noise: 0,
    innerGlow: 0.5,
    outerGlow: 0.5,
    contour: 0.5,
  },
  sepia: {
    colors: HEATMAP_SEPIA_COLORS,
    colorBack: '#000000',
    speed: 0.5,
    scale: 0.75,
    angle: 0,
    noise: 0.75,
    innerGlow: 0.5,
    outerGlow: 0.5,
    contour: 0.5,
  },
};

const DEFAULT_DIAMOND_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512" fill="none">' +
  '<polygon points="256,48 464,256 256,464 48,256" fill="#ffffff"/>' +
  '</svg>';

/**
 * Built-in transparent SVG diamond mask with explicit dimensions and a solid
 * white diamond silhouette. No external network asset required.
 */
export const DEFAULT_HEATMAP_MASK = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(DEFAULT_DIAMOND_SVG)}`;

export interface HeatmapProps {
  /** Image or SVG data URL used as the thermal emission mask. Defaults to an inline centered diamond SVG. */
  image?: string;
  /** Named preset controlling default thermal palette, noise, and speed. */
  preset?: HeatmapPresetName;
  /** Ordered thermal color stops from outer halo to hot core (up to 10 hex colors). */
  colors?: readonly string[];
  /** Stage background color rendered behind the thermal shader. */
  colorBack?: string;
  /** Size of the heated region inside the mask (0–1). */
  innerGlow?: number;
  /** Size of the luminous halo radiating outside the mask (0–1). */
  outerGlow?: number;
  /** Edge heat concentration along the silhouette contour (0–1). */
  contour?: number;
  /** Fine film grain layered across the thermal output (0–1). */
  noise?: number;
  /** Heatwave animation speed multiplier (0–2.5). Automatically frozen under reduced motion. */
  speed?: number;
  /** Overall shader zoom scale (0.25–1.5). */
  scale?: number;
  /** Heatwave travel direction in degrees (-180 to 180). */
  angle?: number;
  /** Pause the thermal animation loop while retaining the current frame. */
  paused?: boolean;
  /** Accessible label for the thermal shader viewport. */
  ariaLabel?: string;
  /** Additional classes applied to the root container. */
  className?: string;
  /** Additional inline styles applied to the root container. */
  style?: React.CSSProperties;
}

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
      const loseCtx = gl.getExtension('WEBGL_lose_context');
      loseCtx?.loseContext();
    }
  } catch {
    cachedWebGL2Support = false;
  }
  return cachedWebGL2Support;
}

const preparedMaskCache = new Map<string, string>();
const MAX_CACHE_ENTRIES = 16;

/**
 * Paper Shaders' `toProcessedHeatmap` composites input imagery over white and
 * treats dark luminance as the emitting shape. Transparent SVGs or PNGs with
 * light/white silhouettes (such as the default diamond mask or light brand
 * marks) are normalized to a crisp black-on-white silhouette so they always
 * emit vivid heatwaves while dark logos and opaque photos pass through as-is.
 */
function prepareHeatmapMask(src: string): Promise<string> {
  if (typeof document === 'undefined' || !src) {
    return Promise.resolve(src);
  }
  const cached = preparedMaskCache.get(src);
  if (cached) {
    return Promise.resolve(cached);
  }

  return new Promise((resolve) => {
    const img = new Image();
    const isDataOrBlob = src.startsWith('data:') || src.startsWith('blob:');
    if (!isDataOrBlob && !src.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      try {
        const w = Math.min(512, Math.max(64, img.naturalWidth || 512));
        const h = Math.min(512, Math.max(64, img.naturalHeight || 512));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);

        const { data } = ctx.getImageData(0, 0, w, h);
        let transparentCount = 0;
        let opaqueCount = 0;
        let opaqueLumSum = 0;

        // Sample every 4th pixel for speed while preserving accuracy.
        for (let i = 0; i < data.length; i += 16) {
          const a = data[i + 3] ?? 0;
          if (a < 24) {
            transparentCount += 1;
          } else {
            opaqueCount += 1;
            const r = data[i] ?? 0;
            const g = data[i + 1] ?? 0;
            const b = data[i + 2] ?? 0;
            opaqueLumSum += 0.299 * r + 0.587 * g + 0.114 * b;
          }
        }

        const hasTransparency = transparentCount > 0;
        const meanOpaqueLum =
          opaqueCount > 0 ? opaqueLumSum / opaqueCount : 0;

        let output = src;
        if (hasTransparency && opaqueCount > 0 && meanOpaqueLum > 160) {
          // Convert light-on-transparent mask to solid black silhouette on white.
          ctx.globalCompositeOperation = 'source-in';
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, w, h);
          ctx.globalCompositeOperation = 'destination-over';
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          output = canvas.toDataURL('image/png');
        }

        if (!src.startsWith('blob:')) {
          if (preparedMaskCache.size >= MAX_CACHE_ENTRIES) {
            const oldestKey = preparedMaskCache.keys().next().value;
            if (oldestKey !== undefined) {
              preparedMaskCache.delete(oldestKey);
            }
          }
          preparedMaskCache.set(src, output);
        }
        resolve(output);
      } catch {
        resolve(src);
      }
    };

    img.onerror = () => resolve(src);
    img.src = src;
  });
}

interface ShaderErrorBoundaryProps {
  fallback: React.ReactNode;
  children: React.ReactNode;
}

interface ShaderErrorBoundaryState {
  hasError: boolean;
}

class ShaderErrorBoundary extends Component<
  ShaderErrorBoundaryProps,
  ShaderErrorBoundaryState
> {
  constructor(props: ShaderErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ShaderErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch() {
    // Gracefully degrade to the static thermal fallback without surfacing console noise.
  }

  override render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function ThermalFallback({
  image,
  colors,
  colorBack,
  scale,
  angle,
  innerGlow,
  outerGlow,
  contour,
}: {
  image: string;
  colors: readonly string[];
  colorBack: string;
  scale: number;
  angle: number;
  innerGlow: number;
  outerGlow: number;
  contour: number;
}) {
  const uid = useId().replace(/:/g, '');
  const stops = colors.length >= 2 ? colors : HEATMAP_DEFAULT_COLORS;
  const isDefaultDiamond = image === DEFAULT_HEATMAP_MASK;
  const haloOpacity = clamp(0.28 + outerGlow * 0.55, 0.2, 0.9);
  const coreOpacity = clamp(0.45 + innerGlow * 0.5, 0.35, 1);
  const edgeWidth = clamp(2 + contour * 4, 1.5, 6);
  const visualScale = clamp(scale * 1.05, 0.4, 1.35);

  return (
    <div
      data-heatmap-fallback="true"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
      style={{ backgroundColor: colorBack }}
    >
      <svg
        viewBox="0 0 512 512"
        className="h-full w-full"
        preserveAspectRatio="xMidYMid meet"
        style={{
          transform: `scale(${visualScale})`,
          transformOrigin: 'center',
        }}
      >
        <defs>
          <linearGradient
            id={`hm-grad-${uid}`}
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
            gradientTransform={`rotate(${angle}, 0.5, 0.5)`}
          >
            {stops.map((c, idx) => (
              <stop
                key={`${c}-${idx}`}
                offset={`${Math.round((idx / Math.max(1, stops.length - 1)) * 100)}%`}
                stopColor={c}
              />
            ))}
          </linearGradient>
          <radialGradient id={`hm-halo-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={stops[stops.length - 1]} stopOpacity={coreOpacity} />
            <stop
              offset="45%"
              stopColor={stops[Math.floor(stops.length / 2)]}
              stopOpacity={haloOpacity}
            />
            <stop offset="78%" stopColor={stops[0]} stopOpacity={haloOpacity * 0.55} />
            <stop offset="100%" stopColor={colorBack} stopOpacity={0} />
          </radialGradient>
          <filter id={`hm-blur-${uid}`} x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="24" />
          </filter>
        </defs>

        <circle cx="256" cy="256" r="210" fill={`url(#hm-halo-${uid})`} filter={`url(#hm-blur-${uid})`} />

        {isDefaultDiamond ? (
          <>
            <polygon
              points="256,64 448,256 256,448 64,256"
              fill={`url(#hm-grad-${uid})`}
              opacity={coreOpacity}
              filter={`url(#hm-blur-${uid})`}
            />
            <polygon
              points="256,74 438,256 256,438 74,256"
              fill={`url(#hm-grad-${uid})`}
              fillOpacity={0.82}
              stroke={stops[stops.length - 1]}
              strokeWidth={edgeWidth}
            />
          </>
        ) : (
          <image
            href={image}
            x="64"
            y="64"
            width="384"
            height="384"
            preserveAspectRatio="xMidYMid meet"
            style={{ opacity: 0.9 }}
          />
        )}
      </svg>
    </div>
  );
}

/**
 * Animated WebGL2 thermal image shader powered by `@paper-design/shaders-react`
 * (Apache-2.0) with automatic SVG/CSS fallback when WebGL2 is unavailable,
 * static reduced-motion framing, and offscreen/hidden-tab pausing.
 */
export function Heatmap({
  image = DEFAULT_HEATMAP_MASK,
  preset = 'thermal',
  colors,
  colorBack,
  innerGlow,
  outerGlow,
  contour,
  noise,
  speed,
  scale,
  angle,
  paused = false,
  ariaLabel = 'Animated thermal heatmap shader',
  className,
  style,
}: HeatmapProps) {
  const reducedMotion = useHydratedReducedMotion();
  const presetDefaults = HEATMAP_PRESETS[preset];

  const resolvedColors = useMemo(() => {
    const source = colors && colors.length > 0 ? colors : presetDefaults.colors;
    return source.slice(0, 10);
  }, [colors, presetDefaults.colors]);

  const resolvedColorBack = colorBack ?? presetDefaults.colorBack;
  const resolvedInnerGlow = clamp(innerGlow ?? presetDefaults.innerGlow, 0, 1);
  const resolvedOuterGlow = clamp(outerGlow ?? presetDefaults.outerGlow, 0, 1);
  const resolvedContour = clamp(contour ?? presetDefaults.contour, 0, 1);
  const resolvedNoise = clamp(noise ?? presetDefaults.noise, 0, 1);
  const resolvedSpeed = clamp(speed ?? presetDefaults.speed, 0, 2.5);
  const resolvedScale = clamp(scale ?? presetDefaults.scale, 0.25, 1.5);
  const resolvedAngle = clamp(angle ?? presetDefaults.angle, -180, 180);

  const [webglReady, setWebglReady] = useState(false);
  const [preparedImage, setPreparedImage] = useState<string | null>(null);

  useEffect(() => {
    setWebglReady(checkWebGL2Support());
  }, []);

  useEffect(() => {
    if (!webglReady) return;
    let active = true;
    prepareHeatmapMask(image).then((normalized) => {
      if (active) {
        setPreparedImage(normalized);
      }
    });
    return () => {
      active = false;
    };
  }, [image, webglReady]);

  const effectiveSpeed = reducedMotion || paused ? 0 : resolvedSpeed;
  const staticFrame = reducedMotion || paused ? 2.6 : 0;

  const fallbackElement = (
    <ThermalFallback
      image={image}
      colors={resolvedColors}
      colorBack={resolvedColorBack}
      scale={resolvedScale}
      angle={resolvedAngle}
      innerGlow={resolvedInnerGlow}
      outerGlow={resolvedOuterGlow}
      contour={resolvedContour}
    />
  );

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      data-heatmap-preset={preset}
      data-heatmap-mode={webglReady && preparedImage ? 'webgl' : 'fallback'}
      className={
        className
          ? `relative h-full w-full overflow-hidden ${className}`
          : 'relative h-full w-full overflow-hidden'
      }
      style={{
        backgroundColor: resolvedColorBack,
        ...style,
      }}
    >
      {fallbackElement}

      {webglReady && preparedImage && (
        <ShaderErrorBoundary fallback={null}>
          <PaperHeatmap
            image={preparedImage}
            colors={resolvedColors}
            colorBack={resolvedColorBack}
            contour={resolvedContour}
            angle={resolvedAngle}
            noise={resolvedNoise}
            innerGlow={resolvedInnerGlow}
            outerGlow={resolvedOuterGlow}
            speed={effectiveSpeed}
            frame={staticFrame}
            scale={resolvedScale}
            fit="contain"
            minPixelRatio={1.5}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
            }}
          />
        </ShaderErrorBoundary>
      )}
    </div>
  );
}
