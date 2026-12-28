'use client';

import React, {
  useEffect,
  useRef,
  useSyncExternalStore,
} from 'react';

export const THINKING_ORB_STATES = [
  'working',
  'searching',
  'solving',
  'listening',
  'connecting',
  'composing',
  'breathing',
  'weaving',
  'shaping',
] as const;

export type ThinkingOrbState = (typeof THINKING_ORB_STATES)[number];

export interface ThinkingOrbsProps {
  /** Active procedural 3D particle formation state. */
  state?: ThinkingOrbState;
  /** Optional status label rendered next to the orb (for example, "Thinking…"). */
  label?: string;
  /** Visual container layout: bare orb (+ inline label) or subtle rounded pill. */
  variant?: 'bare' | 'pill';
  /** Orb canvas diameter in CSS pixels (24–220). */
  size?: number;
  /** Particle density multiplier (0.4–1.8). */
  density?: number;
  /** Base particle dot size multiplier (0.5–2). */
  dotSize?: number;
  /** Animation speed multiplier (0.2–2.5). */
  speed?: number;
  /** Cursor attraction and 3D bend strength (0–1.5). */
  reach?: number;
  /** Optional monochrome or accent hex color for dots. Defaults to adaptive theme ink. */
  color?: string;
  /** Enable subtle monochrome shimmer sweep across the label text. */
  shimmer?: boolean;
  /** Enable pointer attraction and 3D bend interaction. */
  interactive?: boolean;
  /** Pause the canvas animation loop on the current frame. */
  paused?: boolean;
  /** Accessible label describing the indicator. */
  ariaLabel?: string;
  /** Additional classes applied to the root wrapper. */
  className?: string;
  /** Additional inline styles applied to the root wrapper. */
  style?: React.CSSProperties;
}

const SCOPED_STYLES = `
.kleos-to-root {
  --kto-ink: #111111;
  --kto-muted: #737373;
  --kto-pill-bg: #ffffff;
  --kto-pill-border: rgb(0 0 0 / 0.1);
  --kto-pill-shadow: 0 2px 10px -4px rgb(0 0 0 / 0.08);
  color: var(--kto-ink);
}

:where(.dark, [data-theme="dark"]) .kleos-to-root {
  --kto-ink: #f5f5f5;
  --kto-muted: #8a8a8a;
  --kto-pill-bg: #141416;
  --kto-pill-border: rgb(255 255 255 / 0.12);
  --kto-pill-shadow: 0 6px 20px -8px rgb(0 0 0 / 0.65);
}

@media (prefers-color-scheme: dark) {
  :root:not(.light):not([data-theme="light"]) .kleos-to-root {
    --kto-ink: #f5f5f5;
    --kto-muted: #8a8a8a;
    --kto-pill-bg: #141416;
    --kto-pill-border: rgb(255 255 255 / 0.12);
    --kto-pill-shadow: 0 6px 20px -8px rgb(0 0 0 / 0.65);
  }
}

.kleos-to-pill {
  background-color: var(--kto-pill-bg);
  border: 1px solid var(--kto-pill-border);
  box-shadow: var(--kto-pill-shadow);
}

@keyframes kleos-to-shimmer {
  0% {
    background-position: 120% 0;
  }
  100% {
    background-position: -120% 0;
  }
}

.kleos-to-shimmer {
  background-image: linear-gradient(
    110deg,
    var(--kto-muted) 0%,
    var(--kto-muted) 36%,
    var(--kto-ink) 50%,
    var(--kto-muted) 64%,
    var(--kto-muted) 100%
  );
  background-size: 240% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: kleos-to-shimmer 2.2s linear infinite;
}

.kleos-to-shimmer-static {
  color: var(--kto-ink);
}

@media (prefers-reduced-motion: reduce) {
  .kleos-to-shimmer {
    animation: none;
    background-image: none;
    color: var(--kto-ink);
  }
}
`;

const TWO_PI = Math.PI * 2;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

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

function hash01(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function parseColorRgb(input: string): [number, number, number] {
  const trimmed = input.trim();
  const hexMatch = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(trimmed);
  if (hexMatch) {
    const raw = hexMatch[1];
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
  const rgbMatch = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(
    trimmed,
  );
  if (rgbMatch) {
    return [
      clamp(Math.round(Number(rgbMatch[1])), 0, 255),
      clamp(Math.round(Number(rgbMatch[2])), 0, 255),
      clamp(Math.round(Number(rgbMatch[3])), 0, 255),
    ];
  }
  return [17, 17, 17];
}

function rotate3D(
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number,
  out: Float32Array,
  offset: number,
): void {
  // Rotate around X
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const y1 = y * cx - z * sx;
  const z1 = y * sx + z * cx;
  // Rotate around Y
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const x2 = x * cy + z1 * sy;
  const z2 = -x * sy + z1 * cy;
  // Rotate around Z
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  out[offset] = x2 * cz - y1 * sz;
  out[offset + 1] = x2 * sz + y1 * cz;
  out[offset + 2] = z2;
}

// 12 edges of a unit cube (used for the "shaping" morphing geometry state)
const CUBE_EDGES: readonly [number, number, number, number, number, number][] = [
  [-1, -1, -1, 1, -1, -1],
  [1, -1, -1, 1, 1, -1],
  [1, 1, -1, -1, 1, -1],
  [-1, 1, -1, -1, -1, -1],
  [-1, -1, 1, 1, -1, 1],
  [1, -1, 1, 1, 1, 1],
  [1, 1, 1, -1, 1, 1],
  [-1, 1, 1, -1, -1, 1],
  [-1, -1, -1, -1, -1, 1],
  [1, -1, -1, 1, -1, 1],
  [1, 1, -1, 1, 1, 1],
  [-1, 1, -1, -1, 1, 1],
];

// 12 edges of an octahedron
const OCTA_EDGES: readonly [number, number, number, number, number, number][] = [
  [0, 1, 0, 1, 0, 0],
  [0, 1, 0, -1, 0, 0],
  [0, 1, 0, 0, 0, 1],
  [0, 1, 0, 0, 0, -1],
  [0, -1, 0, 1, 0, 0],
  [0, -1, 0, -1, 0, 0],
  [0, -1, 0, 0, 0, 1],
  [0, -1, 0, 0, 0, -1],
  [1, 0, 0, 0, 0, 1],
  [0, 0, 1, -1, 0, 0],
  [-1, 0, 0, 0, 0, -1],
  [0, 0, -1, 1, 0, 0],
];

interface ParticleTarget {
  x: number;
  y: number;
  z: number;
  alpha: number;
  size: number;
}

function sampleStateParticle(
  state: ThinkingOrbState,
  i: number,
  count: number,
  t: number,
  out: ParticleTarget,
): void {
  const u = (i + 0.5) / count;
  const h1 = hash01(i * 1.31 + 0.7);
  const h2 = hash01(i * 2.17 + 1.9);
  const h3 = hash01(i * 3.73 + 4.1);

  switch (state) {
    case 'working': {
      // Sparse twinkling 3D swarm with orbital drift and independent twinkle pulses
      const yBase = 1 - 2 * u;
      const rBase = Math.sqrt(Math.max(0, 1 - yBase * yBase));
      const theta = GOLDEN_ANGLE * i + t * (0.28 + h1 * 0.25);
      const radial = 0.34 + 0.62 * Math.cbrt(h2) + 0.08 * Math.sin(t * 1.4 + h3 * TWO_PI);
      const x = rBase * Math.cos(theta) * radial;
      const y = yBase * radial + 0.06 * Math.cos(t * 1.1 + h1 * TWO_PI);
      const z = rBase * Math.sin(theta) * radial;
      // Only a sparse subset shines brightly at once for crisp twinkling
      const twinkle = 0.5 + 0.5 * Math.sin(t * (2.2 + h3 * 2.4) + h1 * TWO_PI);
      const sparseGate = i % 3 === 0 ? 1 : 0.38;
      out.x = x;
      out.y = y;
      out.z = z;
      out.alpha = sparseGate * (0.18 + 0.82 * Math.pow(twinkle, 2.2));
      out.size = 0.72 + 0.52 * Math.pow(twinkle, 1.8);
      return;
    }

    case 'searching': {
      // Concentric tilted orbital scanning rings with sweeping bright radar arcs
      const ringCount = 4;
      const ringIdx = i % ringCount;
      const perRing = Math.ceil(count / ringCount);
      const slot = Math.floor(i / ringCount);
      const angle = (slot / perRing) * TWO_PI;
      const radius = 0.44 + ringIdx * 0.165;
      const scanHead = (t * (1.55 - ringIdx * 0.22) * (ringIdx % 2 === 0 ? 1 : -1)) % TWO_PI;
      let diff = ((angle - scanHead) % TWO_PI + TWO_PI) % TWO_PI;
      if (diff > Math.PI) diff = TWO_PI - diff;
      const arcBright = Math.exp(-diff * diff * 2.4);

      const lx = Math.cos(angle) * radius;
      const ly = 0;
      const lz = Math.sin(angle) * radius;

      const tiltX = 0.45 + ringIdx * 0.42 + Math.sin(t * 0.35 + ringIdx) * 0.18;
      const tiltZ = ringIdx * 0.55 - 0.5;
      const cx = Math.cos(tiltX);
      const sx = Math.sin(tiltX);
      const y1 = ly * cx - lz * sx;
      const z1 = ly * sx + lz * cx;
      const cz = Math.cos(tiltZ);
      const sz = Math.sin(tiltZ);

      out.x = lx * cz - y1 * sz;
      out.y = lx * sz + y1 * cz;
      out.z = z1;
      out.alpha = 0.14 + 0.86 * arcBright;
      out.size = 0.68 + 0.68 * arcBright;
      return;
    }

    case 'solving': {
      // Structured latitude/longitude geodesic globe rotating steadily
      const latBands = 10;
      const band = Math.floor(u * latBands);
      const bandFraction = (band + 0.5) / latBands;
      const phi = bandFraction * Math.PI;
      const bandWeight = Math.max(0.18, Math.sin(phi));
      const bandStart = Math.floor((band / latBands) * count);
      const bandEnd = Math.floor(((band + 1) / latBands) * count);
      const localIdx = i - bandStart;
      const localCount = Math.max(1, bandEnd - bandStart);
      const lon = (localIdx / localCount) * TWO_PI + t * 0.55;
      const r = 0.84;

      const gx = r * Math.sin(phi) * Math.cos(lon);
      const gy = r * Math.cos(phi);
      const gz = r * Math.sin(phi) * Math.sin(lon);

      // Gentle axial tilt (23.5 deg)
      const tilt = 0.41;
      const ct = Math.cos(tilt);
      const st = Math.sin(tilt);
      out.x = gx * ct - gy * st;
      out.y = gx * st + gy * ct;
      out.z = gz;
      const pulse = 0.5 + 0.5 * Math.sin(phi * 3 - t * 2.2);
      out.alpha = 0.35 + 0.65 * (0.45 + 0.55 * bandWeight * pulse);
      out.size = 0.78 + 0.32 * pulse;
      return;
    }

    case 'listening': {
      // Breathing dotted ovoid/egg with vertical acoustic standing-wave pulse
      const phi = Math.acos(clamp(1 - 2 * u, -1, 1));
      const theta = GOLDEN_ANGLE * i + t * 0.36;
      const breath = 1 + 0.11 * Math.sin(t * 2.4) + 0.04 * Math.sin(phi * 5 - t * 4.2);
      // Egg taper: slightly narrower toward top, fuller toward base
      const eggTaper = 0.68 + 0.13 * Math.cos(phi - 0.35);
      const rHoriz = Math.sin(phi) * eggTaper * breath;
      const y = -Math.cos(phi) * 0.94 * breath;

      out.x = rHoriz * Math.cos(theta);
      out.y = y;
      out.z = rHoriz * Math.sin(theta);
      const wave = 0.5 + 0.5 * Math.sin(t * 2.4 - phi * 2.0);
      out.alpha = 0.34 + 0.66 * wave;
      out.size = 0.78 + 0.38 * wave;
      return;
    }

    case 'connecting': {
      // Interlocking linked orbit paths (3 tilted figure-8 / trefoil tracks with streaming packets)
      const track = i % 3;
      const perTrack = Math.ceil(count / 3);
      const slot = Math.floor(i / 3);
      const s = (slot / perTrack) * TWO_PI + t * (0.45 + track * 0.08);
      // Lemniscate-like linked 3D orbital loop
      const lx = Math.sin(s) * 0.86;
      const ly = Math.sin(s * 2) * 0.38;
      const lz = Math.cos(s) * 0.52;

      const rotY = (track * TWO_PI) / 3 + t * 0.28;
      const rotX = 0.55;
      const cx = Math.cos(rotX);
      const sx = Math.sin(rotX);
      const y1 = ly * cx - lz * sx;
      const z1 = ly * sx + lz * cx;
      const cy = Math.cos(rotY);
      const sy = Math.sin(rotY);

      out.x = lx * cy + z1 * sy;
      out.y = y1;
      out.z = -lx * sy + z1 * cy;
      const packet = Math.pow(0.5 + 0.5 * Math.sin(s * 3 - t * 3.6 + track * 2), 3);
      out.alpha = 0.25 + 0.75 * packet;
      out.size = 0.7 + 0.62 * packet;
      return;
    }

    case 'composing': {
      // Curling ascending double helix with graceful spiral twist
      const strand = i % 2;
      const isRung = i % 9 === 0;
      const progress = u;
      const turns = 2.6;
      const angle = progress * turns * TWO_PI - t * 1.45 + strand * Math.PI;
      const y = (progress - 0.5) * 1.65;
      const envelope = Math.sin(progress * Math.PI);
      const radius = (0.18 + 0.54 * Math.pow(envelope, 0.55)) * (isRung ? (h1 - 0.5) * 1.7 : 1);

      out.x = Math.cos(angle) * radius;
      out.y = y;
      out.z = Math.sin(angle) * radius;
      const flow = 0.5 + 0.5 * Math.sin(progress * 9 - t * 3.2);
      out.alpha = (isRung ? 0.55 : 0.92) * (0.35 + 0.65 * envelope) * (0.6 + 0.4 * flow);
      out.size = isRung ? 0.68 : 0.82 + 0.35 * flow;
      return;
    }

    case 'breathing': {
      // 3 concentric nested spherical shells expanding and contracting in staggered harmonic waves
      const shell = i % 3;
      const perShell = Math.ceil(count / 3);
      const slot = Math.floor(i / 3);
      const su = (slot + 0.5) / perShell;
      const phi = Math.acos(clamp(1 - 2 * su, -1, 1));
      const theta = GOLDEN_ANGLE * slot + t * (0.22 * (shell % 2 === 0 ? 1 : -1));
      const phase = t * 1.85 - shell * 0.95;
      const baseR = 0.34 + shell * 0.24;
      const r = baseR + 0.13 * Math.sin(phase);

      out.x = r * Math.sin(phi) * Math.cos(theta);
      out.y = r * Math.cos(phi);
      out.z = r * Math.sin(phi) * Math.sin(theta);
      const glow = 0.5 + 0.5 * Math.sin(phase);
      out.alpha = 0.24 + 0.76 * (0.35 + 0.65 * glow);
      out.size = 0.7 + 0.44 * glow;
      return;
    }

    case 'weaving': {
      // Dense twisting 3D braided dot ribbons (3 ribbons x 4 parallel strands)
      const ribbonCount = 3;
      const strandsPerRibbon = 4;
      const ribbon = i % ribbonCount;
      const rest = Math.floor(i / ribbonCount);
      const strand = rest % strandsPerRibbon;
      const step = Math.floor(rest / strandsPerRibbon);
      const stepsTotal = Math.max(1, Math.ceil(count / (ribbonCount * strandsPerRibbon)));
      const s = (step / stepsTotal) * TWO_PI;
      const ribbonOffset = (ribbon * TWO_PI) / ribbonCount;
      const strandOffset = (strand - (strandsPerRibbon - 1) / 2) * 0.085;

      const majorR = 0.62 + 0.16 * Math.sin(s * 2 + ribbonOffset + t * 0.9);
      const twist = s * 1.5 + t * 1.15 + ribbonOffset;
      const minorX = Math.cos(twist) * strandOffset;
      const minorY = Math.sin(twist) * strandOffset;

      const theta = s + t * 0.42 + ribbonOffset;
      const r = majorR + minorX;
      out.x = r * Math.cos(theta);
      out.y = Math.sin(s * 2 + ribbonOffset - t * 0.65) * 0.38 + minorY;
      out.z = r * Math.sin(theta);
      const sheen = 0.5 + 0.5 * Math.cos(twist);
      out.alpha = 0.32 + 0.68 * sheen;
      out.size = 0.68 + 0.36 * sheen;
      return;
    }

    case 'shaping': {
      // Morphing geometry: cycles smoothly between cube wireframe -> octahedron -> torus ring
      const cycle = (t * 0.32) % 3;
      const seg = Math.floor(cycle);
      const rawBlend = cycle - seg;
      // Smooth hold-and-morph easing
      const blend = rawBlend < 0.25
        ? 0
        : rawBlend > 0.75
          ? 1
          : 0.5 - 0.5 * Math.cos(((rawBlend - 0.25) / 0.5) * Math.PI);

      const edgeIdx = i % 12;
      const perEdge = Math.max(1, Math.ceil(count / 12));
      const edgeT = (Math.floor(i / 12) + 0.5) / perEdge;

      // Cube edge point
      const ce = CUBE_EDGES[edgeIdx];
      const cx = (ce[0] + (ce[3] - ce[0]) * edgeT) * 0.56;
      const cy = (ce[1] + (ce[4] - ce[1]) * edgeT) * 0.56;
      const cz = (ce[2] + (ce[5] - ce[2]) * edgeT) * 0.56;

      // Octahedron edge point
      const oe = OCTA_EDGES[edgeIdx];
      const ox = (oe[0] + (oe[3] - oe[0]) * edgeT) * 0.88;
      const oy = (oe[1] + (oe[4] - oe[1]) * edgeT) * 0.88;
      const oz = (oe[2] + (oe[5] - oe[2]) * edgeT) * 0.88;

      // Torus point
      const tu = (i / count) * TWO_PI * 6;
      const tv = (i / count) * TWO_PI;
      const tx = (0.64 + 0.24 * Math.cos(tu)) * Math.cos(tv);
      const ty = 0.24 * Math.sin(tu);
      const tz = (0.64 + 0.24 * Math.cos(tu)) * Math.sin(tv);

      let px: number;
      let py: number;
      let pz: number;
      if (seg === 0) {
        px = cx + (ox - cx) * blend;
        py = cy + (oy - cy) * blend;
        pz = cz + (oz - cz) * blend;
      } else if (seg === 1) {
        px = ox + (tx - ox) * blend;
        py = oy + (ty - oy) * blend;
        pz = oz + (tz - oz) * blend;
      } else {
        px = tx + (cx - tx) * blend;
        py = ty + (cy - ty) * blend;
        pz = tz + (cz - tz) * blend;
      }

      const rotA = t * 0.62;
      const rotB = t * 0.41;
      const ca = Math.cos(rotA);
      const sa = Math.sin(rotA);
      const x1 = px * ca + pz * sa;
      const z1 = -px * sa + pz * ca;
      const cb = Math.cos(rotB);
      const sb = Math.sin(rotB);

      out.x = x1;
      out.y = py * cb - z1 * sb;
      out.z = py * sb + z1 * cb;
      out.alpha = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(edgeT * Math.PI));
      out.size = 0.82 + 0.28 * (1 - Math.abs(edgeT - 0.5) * 2);
      return;
    }
  }
}

/**
 * Depth-shaded 3D procedural particle orb with 9 distinct animated formations,
 * smooth state morphing, cursor attraction, HiDPI canvas rendering, and
 * automatic offscreen/hidden-tab pausing.
 */
export function ThinkingOrbs({
  state = 'working',
  label,
  variant = 'bare',
  size = 48,
  density = 1,
  dotSize = 1,
  speed = 1,
  reach = 0.65,
  color,
  shimmer = true,
  interactive = true,
  paused = false,
  ariaLabel,
  className,
  style,
}: ThinkingOrbsProps) {
  const reducedMotion = useHydratedReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const safeSize = clamp(Math.round(size), 24, 220);
  const safeDensity = clamp(density, 0.4, 1.8);
  const safeDotSize = clamp(dotSize, 0.5, 2);
  const safeSpeed = clamp(speed, 0.2, 2.5);
  const safeReach = clamp(reach, 0, 1.5);

  const configRef = useRef({
    state,
    size: safeSize,
    density: safeDensity,
    dotSize: safeDotSize,
    speed: safeSpeed,
    reach: safeReach,
    color,
    interactive,
    paused,
    reducedMotion,
  });

  configRef.current = {
    state,
    size: safeSize,
    density: safeDensity,
    dotSize: safeDotSize,
    speed: safeSpeed,
    reach: safeReach,
    color,
    interactive,
    paused,
    reducedMotion,
  };

  // Pointer position normalized to [-1, 1] relative to orb center
  const pointerRef = useRef({
    targetX: 0,
    targetY: 0,
    currX: 0,
    currY: 0,
    active: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const MAX_PARTICLES = 420;
    const posX = new Float32Array(MAX_PARTICLES);
    const posY = new Float32Array(MAX_PARTICLES);
    const posZ = new Float32Array(MAX_PARTICLES);
    const curAlpha = new Float32Array(MAX_PARTICLES);
    const curSize = new Float32Array(MAX_PARTICLES);
    const rotated = new Float32Array(MAX_PARTICLES * 3);
    const order = new Int32Array(MAX_PARTICLES);

    let initialized = false;
    let simTime = 1.6;
    let lastNow = performance.now();
    let rafId: number | null = null;
    let isVisible = true;
    let isTabVisible = typeof document === 'undefined' ? true : !document.hidden;
    let cachedRgb: [number, number, number] = [17, 17, 17];
    let lastCanvasPixelSize = 0;

    const resolveInkColor = () => {
      const cfg = configRef.current;
      if (cfg.color) {
        cachedRgb = parseColorRgb(cfg.color);
      } else {
        const computed = window.getComputedStyle(root).color;
        cachedRgb = parseColorRgb(computed);
      }
    };

    resolveInkColor();

    const target: ParticleTarget = { x: 0, y: 0, z: 0, alpha: 1, size: 1 };

    const syncCanvasSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const px = Math.max(1, Math.round(configRef.current.size * dpr));
      if (px !== lastCanvasPixelSize) {
        lastCanvasPixelSize = px;
        canvas.width = px;
        canvas.height = px;
      }
      return dpr;
    };

    const drawFrame = (dt: number, snapMorph: boolean) => {
      const cfg = configRef.current;
      const dpr = syncCanvasSize();
      const width = canvas.width;
      const height = canvas.height;
      const half = width * 0.5;
      const radiusPx = half * 0.78;
      const count = clamp(Math.round(210 * cfg.density), 84, MAX_PARTICLES);

      if (!cfg.reducedMotion && !cfg.paused) {
        simTime += dt * cfg.speed;
      }

      // Smooth pointer vector
      const ptr = pointerRef.current;
      const ptrEase = 1 - Math.exp(-dt * 9);
      const targetPx = cfg.interactive && ptr.active ? ptr.targetX : 0;
      const targetPy = cfg.interactive && ptr.active ? ptr.targetY : 0;
      ptr.currX += (targetPx - ptr.currX) * (snapMorph ? 1 : ptrEase);
      ptr.currY += (targetPy - ptr.currY) * (snapMorph ? 1 : ptrEase);

      const morphEase = snapMorph || !initialized ? 1 : 1 - Math.exp(-dt * 6.8);

      // Gentle ambient 3D sway + pointer bend
      const swayRx = Math.sin(simTime * 0.35) * 0.22 - ptr.currY * cfg.reach * 0.55;
      const swayRy = simTime * 0.26 + ptr.currX * cfg.reach * 0.65;
      const swayRz = Math.cos(simTime * 0.22) * 0.08;

      for (let i = 0; i < count; i += 1) {
        sampleStateParticle(cfg.state, i, count, simTime, target);

        if (!initialized || snapMorph) {
          posX[i] = target.x;
          posY[i] = target.y;
          posZ[i] = target.z;
          curAlpha[i] = target.alpha;
          curSize[i] = target.size;
        } else {
          posX[i] += (target.x - posX[i]) * morphEase;
          posY[i] += (target.y - posY[i]) * morphEase;
          posZ[i] += (target.z - posZ[i]) * morphEase;
          curAlpha[i] += (target.alpha - curAlpha[i]) * morphEase;
          curSize[i] += (target.size - curSize[i]) * morphEase;
        }

        rotate3D(
          posX[i],
          posY[i],
          posZ[i],
          swayRx,
          swayRy,
          swayRz,
          rotated,
          i * 3,
        );

        // Local cursor pull on dots near pointer direction
        if (cfg.interactive && cfg.reach > 0.01 && (Math.abs(ptr.currX) > 0.002 || Math.abs(ptr.currY) > 0.002)) {
          const rx = rotated[i * 3];
          const ry = rotated[i * 3 + 1];
          const dx = ptr.currX - rx;
          const dy = ptr.currY - ry;
          const distSq = dx * dx + dy * dy;
          const influence = Math.exp(-distSq * 1.45) * 0.26 * cfg.reach;
          rotated[i * 3] = rx + dx * influence;
          rotated[i * 3 + 1] = ry + dy * influence;
          rotated[i * 3 + 2] += influence * 0.45;
        }

        order[i] = i;
      }
      initialized = true;

      // Insertion-sort back-to-front by Z for clean depth layering (nearly sorted every frame)
      for (let i = 1; i < count; i += 1) {
        const key = order[i];
        const keyZ = rotated[key * 3 + 2];
        let j = i - 1;
        while (j >= 0 && rotated[order[j] * 3 + 2] > keyZ) {
          order[j + 1] = order[j];
          j -= 1;
        }
        order[j + 1] = key;
      }

      ctx.clearRect(0, 0, width, height);

      const [r, g, b] = cachedRgb;
      const baseDotPx = clamp(cfg.size * 0.023, 0.85, 2.8) * cfg.dotSize * dpr;
      const perspective = 3.1;

      for (let idx = 0; idx < count; idx += 1) {
        const i = order[idx];
        const rx = rotated[i * 3];
        const ry = rotated[i * 3 + 1];
        const rz = rotated[i * 3 + 2];

        const depthScale = perspective / (perspective - rz * 0.9);
        const sx = half + rx * radiusPx * depthScale;
        const sy = half + ry * radiusPx * depthScale;

        // Depth shading: near dots crisp and bright, far dots dimmer and finer
        const depthNorm = clamp((rz + 1.15) / 2.3, 0, 1);
        const alpha = clamp(
          curAlpha[i] * (0.14 + 0.86 * Math.pow(depthNorm, 1.35)),
          0.03,
          0.98,
        );
        const dotR = Math.max(
          0.45 * dpr,
          baseDotPx * curSize[i] * (0.58 + 0.56 * depthNorm),
        );

        ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, dotR, 0, TWO_PI);
        ctx.fill();
      }
    };

    const shouldRun = () =>
      isVisible &&
      isTabVisible &&
      !configRef.current.paused &&
      !configRef.current.reducedMotion;

    const tick = (now: number) => {
      rafId = null;
      const dt = clamp((now - lastNow) / 1000, 0, 0.05);
      lastNow = now;
      drawFrame(dt, false);
      if (shouldRun()) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const ensureLoop = (forceStatic = false) => {
      resolveInkColor();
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
        if (forceStatic) {
          drawFrame(0, configRef.current.reducedMotion);
        }
      }
    };

    // Initial render
    drawFrame(0, true);
    ensureLoop(false);

    // Pause when offscreen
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

    // Pause when document tab is hidden
    const handleVisibility = () => {
      isTabVisible = !document.hidden;
      ensureLoop(false);
    };
    document.addEventListener('visibilitychange', handleVisibility);

    // Sync color when theme attribute or class changes on <html>
    const themeObserver = new MutationObserver(() => {
      resolveInkColor();
      if (!shouldRun()) {
        drawFrame(0, false);
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme', 'style'],
    });

    // Store imperatively callable refresh on canvas element for prop changes while paused/reduced
    const refreshHandler = () => {
      ensureLoop(true);
    };
    root.addEventListener('kleos-to-sync', refreshHandler);

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      io?.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
      themeObserver.disconnect();
      root.removeEventListener('kleos-to-sync', refreshHandler);
    };
  }, []);

  // Notify canvas loop cleanly when props change without tearing down particle buffers
  useEffect(() => {
    rootRef.current?.dispatchEvent(new Event('kleos-to-sync'));
  }, [
    state,
    safeSize,
    safeDensity,
    safeDotSize,
    safeSpeed,
    safeReach,
    color,
    interactive,
    paused,
    reducedMotion,
  ]);

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || reducedMotion || paused) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1.4, 1.4);
    const ny = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1.4, 1.4);
    pointerRef.current.targetX = nx;
    pointerRef.current.targetY = ny;
    pointerRef.current.active = true;
  };

  const handlePointerLeave = () => {
    pointerRef.current.active = false;
    pointerRef.current.targetX = 0;
    pointerRef.current.targetY = 0;
  };

  const isPill = variant === 'pill';
  const showShimmer = shimmer && !paused && !reducedMotion;

  return (
    <div
      ref={rootRef}
      role="status"
      aria-live="polite"
      aria-label={ariaLabel ?? (label ? `${label} (${state})` : `Thinking orb: ${state}`)}
      data-thinking-state={state}
      data-paused={paused ? 'true' : 'false'}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={
        isPill
          ? `kleos-to-root kleos-to-pill inline-flex items-center gap-3 rounded-full py-1.5 pl-2 pr-4 select-none ${className ?? ''}`
          : `kleos-to-root inline-flex items-center gap-2.5 select-none ${className ?? ''}`
      }
      style={color ? { color, ...style } : style}
    >
      <style href="kleos-thinking-orbs" precedence="default">
        {SCOPED_STYLES}
      </style>

      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="block shrink-0"
        style={{
          width: `${safeSize}px`,
          height: `${safeSize}px`,
        }}
      />

      {label && (
        <span
          className={
            showShimmer
              ? 'kleos-to-shimmer text-[14px] font-medium tracking-[-0.015em]'
              : 'kleos-to-shimmer-static text-[14px] font-medium tracking-[-0.015em]'
          }
        >
          {label}
        </span>
      )}
    </div>
  );
}
