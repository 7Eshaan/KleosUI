'use client';

import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';

export interface HoverMemberItem {
  /** Stable unique identifier for the item. */
  id: string;
  /** Short uppercase display label shown in the monumental headline when active. */
  name: string;
  /** Square artwork or portrait image URL supplied by the consumer. */
  image: string;
  /** Accessible alternative text describing the thumbnail image. */
  alt: string;
  /** Optional destination URL when the item is activated. */
  href?: string;
  /** Optional CSS object-position value (for example, 'center 20%'). */
  objectPosition?: string;
}

export interface HoverMembersProps {
  /** Ordered items rendered as a centered horizontal row of rounded square thumbnails. */
  items: readonly HoverMemberItem[];
  /** Resting monumental wordmark displayed when no tile is active. */
  brandText?: string;
  /** Scale multiplier applied to the active thumbnail relative to resting tiles. */
  expansion?: number;
  /** Resting square thumbnail size in pixels at a 1280px stage width (scales to container). */
  tileSize?: number;
  /** Resting horizontal gap in pixels between thumbnails at a 1280px stage width. */
  gap?: number;
  /** Corner radius in pixels at a 1280px stage width (scales with tile size). */
  tileRadius?: number;
  /** Vivid accent hex color used for the active headline and floating pointer badge. */
  accentColor?: string;
  /** Optional custom hex color for the resting brand wordmark. Defaults to crisp white on the dark stage. */
  headlineColor?: string;
  /** Stage background color. Defaults to the reference #121212 dark showcase ground. */
  stageColor?: string;
  /** Show the floating red disk with white solid northeast arrow following pointer movement. */
  showCursor?: boolean;
  /** Controlled active item index, or null when showing the resting wordmark. */
  activeIndex?: number | null;
  /** Initial active item index when uncontrolled. */
  defaultActiveIndex?: number | null;
  /** Callback fired whenever the active item index changes or resets to null. */
  onActiveIndexChange?: (index: number | null) => void;
  /** Callback fired when an item is clicked, tapped, or activated with Enter/Space. */
  onSelect?: (item: HoverMemberItem, index: number) => void;
  /** Accessible label for the showcase region. */
  ariaLabel?: string;
  /** Additional classes applied to the outer container. */
  className?: string;
  /** Additional inline styles applied to the outer container. */
  style?: React.CSSProperties;
}

const REFERENCE_STAGE_WIDTH = 1280;
const REFERENCE_HEADLINE_HEIGHT = 255;
const REFERENCE_CURSOR_SIZE = 120;
const REFERENCE_CURSOR_OFFSET_X = 28;
const REFERENCE_CURSOR_OFFSET_Y = 60;
const REFERENCE_ARROW_SIZE = 20;

const GLYPH_HEIGHT = 180;
const GLYPH_GAP = 3;
const GLYPH_SCALE_X = 1.19;

const ROLL_DURATION_S = 0.35;
const ROLL_STAGGER_S = 0.035;
const ROLL_EASE = [0.22, 1, 0.36, 1] as const;

const TILE_SPRING = {
  type: 'spring' as const,
  stiffness: 360,
  damping: 30,
  mass: 0.75,
};

// Noticeable organic follow lag matching reference red disk
const CURSOR_SPRING = {
  stiffness: 220,
  damping: 24,
  mass: 0.55,
};

const CONDENSED_FALLBACK_FONT =
  '"Impact", "Haettenschweiler", "Arial Narrow", "Helvetica Neue Condensed", system-ui, sans-serif';

const SCOPED_STYLES = `
.kleos-hm-root {
  --khm-stage: #121212;
  --khm-ink: #ffffff;
  --khm-tile-bg: #1e1e1e;
  --khm-focus: #ffffff;
  --khm-accent: #fb2b38;
}

.kleos-hm-tile {
  outline: none;
  border: 0;
  box-shadow: none;
}

.kleos-hm-tile:focus-visible {
  outline: 2px solid var(--khm-focus);
  outline-offset: 2px;
}
`;

interface BlockGlyphDef {
  readonly w: number;
  readonly d: string;
}

/**
 * Original ultra-heavy condensed grotesk uppercase glyphs on a 0..w x 0..180 grid.
 * Vertical stems occupy ~48% of normal glyph width each, leaving razor-narrow 4-unit
 * counters (~4% of width), ~40-unit horizontal strokes, smooth cubic Bezier bowls on
 * curved letters, narrower E/F/L (~68w), and tight 3-unit inter-glyph spacing.
 */
const BLOCK_GLYPHS: Record<string, BlockGlyphDef> = {
  A: {
    w: 100,
    d: 'M22 0 H78 L100 180 H53 L52 140 H48 L47 180 H0 Z M46.5 76 V96 H53.5 V76 Z',
  },
  B: {
    w: 100,
    d: 'M0 0 H54 C84 0 98 16 98 44 C98 67 90 80 78 86 C93 93 100 109 100 134 C100 164 84 180 54 180 H0 Z M47 36 C47 34 48 33 49.5 33 C51 33 52 34 52 36 V64 C52 66 51 67 49.5 67 C48 67 47 66 47 64 Z M47 112 C47 110 48 109 49.5 109 C51 109 52 110 52 112 V144 C52 146 51 147 49.5 147 C48 147 47 146 47 144 Z',
  },
  C: {
    w: 98,
    d: 'M48 0 H50 C80 0 98 22 98 54 V72 H51 V42 C51 40 50 39 49 39 C48 39 47 40 47 42 V138 C47 140 48 141 49 141 C50 141 51 140 51 138 V108 H98 V126 C98 158 80 180 50 180 H48 C18 180 0 158 0 126 V54 C0 22 18 0 48 0 Z',
  },
  D: {
    w: 100,
    d: 'M0 0 H50 C82 0 100 22 100 56 V124 C100 158 82 180 50 180 H0 Z M48 42 C48 40 49 39 50 39 C51 39 52 40 52 42 V138 C52 140 51 141 50 141 C49 141 48 140 48 138 Z',
  },
  E: {
    w: 68,
    d: 'M0 0 H68 V40 H44 V70 H66 V110 H44 V140 H68 V180 H0 Z',
  },
  F: {
    w: 68,
    d: 'M0 0 H68 V40 H44 V72 H66 V112 H44 V180 H0 Z',
  },
  G: {
    w: 100,
    d: 'M48 0 H52 C82 0 100 20 100 52 V64 H52 V42 C52 40 51 39 50 39 C49 39 48 40 48 42 V138 C48 140 49 141 50 141 C51 141 52 140 52 138 V116 H48 V86 H100 V180 H68 L64 170 C59 177 52 180 44 180 C16 180 0 158 0 126 V54 C0 22 18 0 48 0 Z',
  },
  H: {
    w: 100,
    d: 'M0 0 H48 V70 H52 V0 H100 V180 H52 V110 H48 V180 H0 Z',
  },
  I: {
    w: 46,
    d: 'M0 0 H46 V180 H0 Z',
  },
  J: {
    w: 92,
    d: 'M46 0 H92 V126 C92 158 74 180 46 180 H44 C16 180 0 158 0 126 V112 H42 V138 C42 140 43 141 44 141 C45 141 46 140 46 138 Z',
  },
  K: {
    w: 100,
    d: 'M0 0 H46 V78 L50 0 H100 V24 L75 88 L100 156 V180 H52 L48 108 H46 V180 H0 Z',
  },
  L: {
    w: 68,
    d: 'M0 0 H46 V140 H68 V180 H0 Z',
  },
  M: {
    w: 124,
    d: 'M0 0 H55 L62 72 L69 0 H124 V180 H85 L83 102 L80 180 H44 L41 102 L39 180 H0 Z',
  },
  N: {
    w: 100,
    d: 'M0 0 H44 L52 68 V0 H100 V180 H56 L48 112 V180 H0 Z',
  },
  O: {
    w: 100,
    d: 'M48 0 H52 C82 0 100 22 100 54 V126 C100 158 82 180 52 180 H48 C18 180 0 158 0 126 V54 C0 22 18 0 48 0 Z M48 42 C48 40 49 39 50 39 C51 39 52 40 52 42 V138 C52 140 51 141 50 141 C49 141 48 140 48 138 Z',
  },
  P: {
    w: 100,
    d: 'M0 0 H52 C84 0 100 18 100 54 V58 C100 94 84 112 52 112 H46 V180 H0 Z M46 39 C46 37 47 36 48 36 C49 36 50 37 50 39 V73 C50 75 49 76 48 76 C47 76 46 75 46 73 Z',
  },
  Q: {
    w: 100,
    d: 'M48 0 H52 C82 0 100 20 100 52 V116 C100 138 92 154 78 162 L100 180 H64 L48 166 C18 166 0 146 0 116 V52 C0 20 18 0 48 0 Z M48 39 C48 37 49 36 50 36 C51 36 52 37 52 39 V127 C52 129 51 130 50 130 C49 130 48 129 48 127 Z',
  },
  R: {
    w: 100,
    d: 'M0 0 H52 C84 0 100 18 100 50 C100 76 91 92 78 98 C93 104 100 118 100 140 V180 H51 V112 C51 109 50 108 48.5 108 C47 108 46 109 46 112 V180 H0 Z M46 39 C46 37 47 36 48.5 36 C50 36 51 37 51 39 V66 C51 68 50 69 48.5 69 C47 69 46 68 46 66 Z',
  },
  S: {
    w: 98,
    d: 'M48 0 H50 C80 0 98 18 98 48 V56 H52 V44 C52 40 50 38 48 38 C46 38 44 40 44 44 C44 51 48 56 58 63 C78 76 98 90 98 124 V132 C98 162 80 180 50 180 H48 C18 180 0 162 0 132 V124 H46 V136 C46 140 48 142 50 142 C52 142 54 140 54 136 C54 129 50 124 40 117 C20 104 0 90 0 56 V48 C0 18 18 0 48 0 Z',
  },
  T: {
    w: 94,
    d: 'M0 0 H94 V40 H70 V180 H24 V40 H0 Z',
  },
  U: {
    w: 100,
    d: 'M0 0 H48 V138 C48 140 49 141 50 141 C51 141 52 140 52 138 V0 H100 V126 C100 158 82 180 52 180 H48 C18 180 0 158 0 126 Z',
  },
  V: {
    w: 100,
    d: 'M0 0 H47 L50 96 L53 0 H100 L76 180 H24 Z',
  },
  W: {
    w: 124,
    d: 'M0 0 H39 L41 78 L44 0 H80 L83 78 L85 0 H124 V180 H69 L62 108 L55 180 H0 Z',
  },
  X: {
    w: 100,
    d: 'M0 0 H47 L50 58 L53 0 H100 V22 L76 90 L100 158 V180 H53 L50 122 L47 180 H0 V158 L24 90 L0 22 Z',
  },
  Y: {
    w: 100,
    d: 'M0 0 H47 L50 76 L53 0 H100 V24 L73 108 V180 H27 V108 L0 24 Z',
  },
  Z: {
    w: 100,
    d: 'M0 0 H100 V40 L48 140 H100 V180 H0 V140 L52 40 H0 Z',
  },
  '0': {
    w: 100,
    d: 'M48 0 H52 C82 0 100 22 100 54 V126 C100 158 82 180 52 180 H48 C18 180 0 158 0 126 V54 C0 22 18 0 48 0 Z M48 42 C48 40 49 39 50 39 C51 39 52 40 52 42 V138 C52 140 51 141 50 141 C49 141 48 140 48 138 Z',
  },
  '1': {
    w: 62,
    d: 'M0 16 L24 0 H62 V180 H16 V46 H0 Z',
  },
  '2': {
    w: 100,
    d: 'M48 0 H52 C82 0 100 18 100 50 C100 76 90 94 72 108 L46 130 V140 H100 V180 H0 V132 C0 112 10 96 28 84 L50 68 C52 66 53 62 53 56 V44 C53 40 51 38 49 38 C47 38 45 40 45 44 V62 H0 V50 C0 18 18 0 48 0 Z',
  },
  '3': {
    w: 100,
    d: 'M48 0 H52 C82 0 100 16 100 46 C100 68 91 80 78 86 C92 92 100 108 100 132 C100 162 82 180 52 180 H48 C18 180 0 162 0 132 V120 H46 V136 C46 140 48 142 50 142 C52 142 54 140 54 136 V112 C54 108 52 106 49 106 H26 V72 H49 C52 72 54 70 54 66 V44 C54 40 52 38 50 38 C48 38 46 40 46 44 V58 H0 V46 C0 16 18 0 48 0 Z',
  },
  '4': {
    w: 100,
    d: 'M0 0 H48 V78 H52 V0 H100 V180 H52 V118 H0 Z',
  },
  '5': {
    w: 100,
    d: 'M0 0 H98 V40 H46 V68 C52 65 58 64 64 64 C88 64 100 84 100 120 V128 C100 160 82 180 52 180 H48 C18 180 0 160 0 128 V116 H46 V136 C46 140 48 142 50 142 C52 142 54 140 54 136 V108 C54 104 52 102 50 102 C48 102 46 104 46 108 H0 Z',
  },
  '6': {
    w: 100,
    d: 'M48 0 H52 C82 0 100 18 100 48 V58 H52 V42 C52 40 51 39 50 39 C49 39 48 40 48 42 V72 C53 69 58 68 64 68 C88 68 100 88 100 122 V128 C100 160 82 180 52 180 H48 C18 180 0 160 0 128 V52 C0 20 18 0 48 0 Z M48 110 C48 108 49 107 50 107 C51 107 52 108 52 110 V138 C52 140 51 141 50 141 C49 141 48 140 48 138 Z',
  },
  '7': {
    w: 96,
    d: 'M0 0 H96 V40 L64 180 H18 L50 40 H0 Z',
  },
  '8': {
    w: 100,
    d: 'M48 0 H52 C82 0 100 16 100 44 C100 66 91 80 78 86 C92 92 100 108 100 132 C100 162 82 180 52 180 H48 C18 180 0 162 0 132 C0 108 8 92 22 86 C9 80 0 66 0 44 C0 16 18 0 48 0 Z M48 36 C48 34 49 33 50 33 C51 33 52 34 52 36 V64 C52 66 51 67 50 67 C49 67 48 66 48 64 Z M48 112 C48 110 49 109 50 109 C51 109 52 110 52 112 V144 C52 146 51 147 50 147 C49 147 48 146 48 144 Z',
  },
  '9': {
    w: 100,
    d: 'M48 0 H52 C82 0 100 20 100 52 V128 C100 160 82 180 52 180 H48 C18 180 0 162 0 132 V122 H48 V138 C48 140 49 141 50 141 C51 141 52 140 52 138 V108 C47 111 42 112 36 112 C12 112 0 92 0 58 V52 C0 20 18 0 48 0 Z M48 42 C48 40 49 39 50 39 C51 39 52 40 52 42 V70 C52 72 51 73 50 73 C49 73 48 72 48 70 Z',
  },
  '-': {
    w: 54,
    d: 'M0 70 H54 V110 H0 Z',
  },
  '.': {
    w: 42,
    d: 'M0 138 H42 V180 H0 Z',
  },
  '&': {
    w: 100,
    d: 'M46 0 H50 C78 0 92 16 92 44 C92 64 84 78 72 86 L82 98 L100 84 V122 L92 128 L100 140 V180 H64 L54 168 C47 176 38 180 28 180 C10 180 0 162 0 134 C0 110 8 94 22 86 C10 78 4 64 4 44 C4 16 20 0 46 0 Z M45 36 C45 34 46 33 47.5 33 C49 33 50 34 50 36 V62 C50 64 49 65 47.5 65 C46 65 45 64 45 62 Z M44 114 C44 112 45 111 46.5 111 C48 111 49 112 49 114 V142 C49 144 48 145 46.5 145 C45 145 44 144 44 142 Z',
  },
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

function centerOutDelay(index: number, total: number): number {
  const center = (total - 1) * 0.5;
  return Math.abs(index - center) * ROLL_STAGGER_S;
}

function computeWordUnits(chars: readonly string[]): number {
  if (chars.length === 0) return 100;
  let total = 0;
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    if (ch === ' ') {
      total += 44;
    } else {
      total += BLOCK_GLYPHS[ch]?.w ?? 96;
    }
    if (i < chars.length - 1) {
      total += GLYPH_GAP;
    }
  }
  return Math.max(1, total);
}

function BlockGlyph({
  char,
  color,
  widthPx,
  heightPx,
}: {
  char: string;
  color: string;
  widthPx: number;
  heightPx: number;
}) {
  if (char === ' ') {
    return (
      <span
        aria-hidden="true"
        className="block shrink-0"
        style={{ width: `${widthPx}px`, height: `${heightPx}px` }}
      />
    );
  }

  const def = BLOCK_GLYPHS[char];
  if (def) {
    return (
      <svg
        viewBox={`0 0 ${def.w} ${GLYPH_HEIGHT}`}
        preserveAspectRatio="none"
        aria-hidden="true"
        className="block shrink-0"
        style={{
          width: `${widthPx}px`,
          height: `${heightPx}px`,
        }}
      >
        <path d={def.d} fill={color} fillRule="evenodd" />
      </svg>
    );
  }

  return (
    <svg
      viewBox={`0 0 96 ${GLYPH_HEIGHT}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className="block shrink-0"
      style={{
        width: `${widthPx}px`,
        height: `${heightPx}px`,
      }}
    >
      <text
        x="48"
        y="162"
        textAnchor="middle"
        textLength="92"
        lengthAdjust="spacingAndGlyphs"
        fill={color}
        style={{
          fontFamily: CONDENSED_FALLBACK_FONT,
          fontWeight: 900,
          fontSize: '188px',
        }}
      >
        {char}
      </text>
    </svg>
  );
}

interface WordDescriptor {
  readonly key: string;
  readonly text: string;
  readonly color: string;
}

interface WordRollState {
  readonly id: number;
  readonly current: WordDescriptor;
  readonly previous: WordDescriptor | null;
  readonly direction: 'up' | 'down';
  readonly animateCurrent: boolean;
}

function RollingWordRow({
  word,
  mode,
  direction,
  animate,
  bandHeight,
  maxWidth,
  reducedMotion,
}: {
  word: WordDescriptor;
  mode: 'enter' | 'exit';
  direction: 'up' | 'down';
  animate: boolean;
  bandHeight: number;
  maxWidth: number;
  reducedMotion: boolean;
}) {
  const upper = word.text.trim().toUpperCase() || 'KLEOSUI';
  const chars = useMemo(() => Array.from(upper), [upper]);
  const totalUnits = useMemo(() => computeWordUnits(chars), [chars]);

  // Keep glyph height crisp (~20% of stage) and brand width ~79% while fitting wide labels within maxWidth
  const naturalScaleX = (bandHeight / GLYPH_HEIGHT) * GLYPH_SCALE_X;
  const naturalWidth = totalUnits * naturalScaleX;
  const widthCompress =
    naturalWidth > maxWidth && naturalWidth > 0 ? maxWidth / naturalWidth : 1;

  const pxPerUnitX = naturalScaleX * widthCompress;
  const gapPx = GLYPH_GAP * pxPerUnitX;

  const initialY =
    mode === 'exit'
      ? '0%'
      : !animate || reducedMotion
        ? '0%'
        : direction === 'up'
          ? '108%'
          : '-108%';

  const targetY =
    mode === 'enter'
      ? '0%'
      : direction === 'up'
        ? '-108%'
        : '108%';

  return (
    <div
      data-word-layer={mode}
      data-word-text={upper}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center"
      style={{ gap: `${gapPx}px` }}
    >
      {chars.map((ch, idx) => {
        const unitW = ch === ' ' ? 44 : (BLOCK_GLYPHS[ch]?.w ?? 96);
        const wPx = unitW * pxPerUnitX;
        const delay = reducedMotion ? 0 : centerOutDelay(idx, chars.length);

        return (
          <motion.span
            key={`${word.key}-${idx}`}
            data-glyph-char={ch}
            data-glyph-role={mode}
            initial={{ y: initialY }}
            animate={{ y: targetY }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : {
                    duration: ROLL_DURATION_S,
                    delay,
                    ease: ROLL_EASE,
                  }
            }
            className="block shrink-0"
            style={{
              width: `${wPx}px`,
              height: `${bandHeight}px`,
              willChange: 'transform',
            }}
          >
            <BlockGlyph
              char={ch}
              color={word.color}
              widthPx={wPx}
              heightPx={bandHeight}
            />
          </motion.span>
        );
      })}
    </div>
  );
}

export function HoverMembers({
  items,
  brandText = 'KLEOSUI',
  expansion = 2.2,
  tileSize = 50,
  gap = 10,
  tileRadius = 9,
  accentColor = '#fb2b38',
  headlineColor = '#ffffff',
  stageColor = '#121212',
  showCursor = true,
  activeIndex: controlledActiveIndex,
  defaultActiveIndex = null,
  onActiveIndexChange,
  onSelect,
  ariaLabel = 'Interactive member showcase',
  className,
  style,
}: HoverMembersProps) {
  const instanceId = useId();
  const reducedMotion = useHydratedReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const isControlled = controlledActiveIndex !== undefined;
  const initialPinned =
    defaultActiveIndex !== null &&
    defaultActiveIndex >= 0 &&
    defaultActiveIndex < items.length
      ? defaultActiveIndex
      : null;

  const [stageWidth, setStageWidth] = useState<number>(840);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [pinnedIndex, setPinnedIndex] = useState<number | null>(initialPinned);
  const [pointerActive, setPointerActive] = useState(false);

  const hoveredRef = useRef<number | null>(null);
  const focusedRef = useRef<number | null>(null);
  const pinnedRef = useRef<number | null>(initialPinned);
  const pointerActiveRef = useRef(false);
  const lastPointerTypeRef = useRef<string>('mouse');
  const pointerFocusingTileRef = useRef<number | null>(null);
  const pointerFocusTimerRef = useRef<number | null>(null);

  const cursorX = useMotionValue(0);
  const cursorY = useMotionValue(0);
  const smoothCursorX = useSpring(cursorX, CURSOR_SPRING);
  const smoothCursorY = useSpring(cursorY, CURSOR_SPRING);

  const safeExpansion = clamp(expansion, 1.3, 3.0);
  const safeBaseTile = clamp(tileSize, 24, 96);
  const safeBaseGap = clamp(gap, 2, 28);
  const safeBaseRadius = clamp(tileRadius, 0, 32);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const update = () => {
      const nextWidth = el.clientWidth;
      if (nextWidth > 0) {
        setStageWidth(nextWidth);
      }
    };

    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const validIndex = useCallback(
    (idx: number | null | undefined): number | null => {
      if (idx === null || idx === undefined || items.length === 0) return null;
      if (!Number.isFinite(idx)) return null;
      const truncated = Math.trunc(idx);
      return truncated >= 0 && truncated < items.length ? truncated : null;
    },
    [items.length],
  );

  const resolvedIndex = isControlled
    ? validIndex(controlledActiveIndex)
    : validIndex(hoveredIndex ?? focusedIndex ?? pinnedIndex);

  const resolvedIndexRef = useRef<number | null>(resolvedIndex);
  useLayoutEffect(() => {
    resolvedIndexRef.current = resolvedIndex;
  }, [resolvedIndex]);

  const clearPointerFocusGuard = useCallback(() => {
    if (pointerFocusTimerRef.current !== null) {
      window.clearTimeout(pointerFocusTimerRef.current);
      pointerFocusTimerRef.current = null;
    }
    pointerFocusingTileRef.current = null;
  }, []);

  const schedulePointerFocusGuardClear = useCallback(() => {
    if (pointerFocusTimerRef.current !== null) {
      window.clearTimeout(pointerFocusTimerRef.current);
    }
    pointerFocusTimerRef.current = window.setTimeout(() => {
      pointerFocusTimerRef.current = null;
      pointerFocusingTileRef.current = null;
    }, 350);
  }, []);

  useEffect(() => {
    const onPointerEnd = () => {
      if (pointerFocusingTileRef.current !== null) {
        schedulePointerFocusGuardClear();
      }
    };
    const onKeyDown = () => {
      if (pointerFocusingTileRef.current !== null) {
        clearPointerFocusGuard();
      }
    };
    window.addEventListener('pointerup', onPointerEnd);
    window.addEventListener('pointercancel', onPointerEnd);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('pointerup', onPointerEnd);
      window.removeEventListener('pointercancel', onPointerEnd);
      window.removeEventListener('keydown', onKeyDown, true);
      clearPointerFocusGuard();
    };
  }, [clearPointerFocusGuard, schedulePointerFocusGuardClear]);

  const requestControlled = useCallback(
    (nextIndex: number | null) => {
      const normalized = validIndex(nextIndex);
      if (normalized !== resolvedIndexRef.current) {
        onActiveIndexChange?.(normalized);
      }
    },
    [onActiveIndexChange, validIndex],
  );

  const updateUncontrolled = useCallback(
    (patch: {
      hovered?: number | null;
      focused?: number | null;
      pinned?: number | null;
    }) => {
      const prevResolved = validIndex(
        hoveredRef.current ?? focusedRef.current ?? pinnedRef.current,
      );
      const nextHovered =
        patch.hovered !== undefined ? patch.hovered : hoveredRef.current;
      const nextFocused =
        patch.focused !== undefined ? patch.focused : focusedRef.current;
      const nextPinned =
        patch.pinned !== undefined ? patch.pinned : pinnedRef.current;

      if (nextHovered !== hoveredRef.current) {
        hoveredRef.current = nextHovered;
        setHoveredIndex(nextHovered);
      }
      if (nextFocused !== focusedRef.current) {
        focusedRef.current = nextFocused;
        setFocusedIndex(nextFocused);
      }
      if (nextPinned !== pinnedRef.current) {
        pinnedRef.current = nextPinned;
        setPinnedIndex(nextPinned);
      }

      const nextResolved = validIndex(
        nextHovered ?? nextFocused ?? nextPinned,
      );
      if (nextResolved !== prevResolved) {
        onActiveIndexChange?.(nextResolved);
      }
    },
    [onActiveIndexChange, validIndex],
  );

  /**
   * Reference ratios calibrated to 1280x800:
   * - 9 x 50px tiles, radius 9px, gap 10px, expanding to 110px centered at y=146
   * - Headline 255px tall centered at y=405 (~1012px wide for 7-char KLEOSUI)
   * - Floating crimson disk 120px diameter centered at pointer + (+28, +60) with solid ~20px NE arrow
   */
  const metrics = useMemo(() => {
    const count = Math.max(1, items.length);
    const scale = clamp(stageWidth / REFERENCE_STAGE_WIDTH, 0.24, 1.25);

    // Ensure usable touch targets on narrow mobile while preserving exact reference ratio at desktop
    let scaledTile = Math.max(safeBaseTile * scale, stageWidth < 460 ? 28 : 20);
    let scaledGap = Math.max(safeBaseGap * scale, 3);

    const expandedRowWidth =
      (count - 1 + safeExpansion) * scaledTile + (count - 1) * scaledGap;
    const maxAllowedWidth = Math.max(200, stageWidth * 0.94);

    if (expandedRowWidth > maxAllowedWidth) {
      const shrink = maxAllowedWidth / expandedRowWidth;
      scaledTile *= shrink;
      scaledGap *= shrink;
    }

    const activeTile = scaledTile * safeExpansion;
    const radiusScale = scaledTile / safeBaseTile;
    const scaledRadius = clamp(
      safeBaseRadius * radiusScale,
      3,
      scaledTile * 0.4,
    );
    const activeRadius = clamp(scaledRadius * 1.15, 4, activeTile * 0.26);

    const headlineHeight = clamp(
      Math.round(REFERENCE_HEADLINE_HEIGHT * scale),
      54,
      290,
    );
    const headlineMaxWidth = Math.round(stageWidth * 0.92);

    // Reference vertical rhythm: thumbnail center y146 (top pad 91), headline center y405 (gap 76.5)
    const topPad = clamp(Math.round(91 * scale), 16, 108);
    const bottomPad = clamp(Math.round(96 * scale), 20, 120);
    const stackGap = clamp(Math.round(76 * scale), 14, 92);

    const cursorSize = clamp(
      Math.round(REFERENCE_CURSOR_SIZE * scale),
      44,
      132,
    );
    const cursorOffsetX = Math.round(REFERENCE_CURSOR_OFFSET_X * scale);
    const cursorOffsetY = Math.round(REFERENCE_CURSOR_OFFSET_Y * scale);
    const arrowSize = clamp(
      Math.round(REFERENCE_ARROW_SIZE * scale),
      10,
      24,
    );

    return {
      tile: scaledTile,
      activeTile,
      gap: scaledGap,
      radius: scaledRadius,
      activeRadius,
      rowHeight: Math.ceil(activeTile) + 2,
      headlineHeight,
      headlineMaxWidth,
      topPad,
      bottomPad,
      stackGap,
      cursorSize,
      cursorOffsetX,
      cursorOffsetY,
      arrowSize,
    };
  }, [
    items.length,
    safeBaseGap,
    safeBaseRadius,
    safeBaseTile,
    safeExpansion,
    stageWidth,
  ]);

  const updateCursorFromClientPoint = useCallback(
    (clientX: number, clientY: number, immediate: boolean) => {
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return;
      const pad = 6;
      const half = metrics.cursorSize * 0.5;
      const maxX = Math.max(pad, rect.width - metrics.cursorSize - pad);
      const maxY = Math.max(pad, rect.height - metrics.cursorSize - pad);
      // Center of the red disk sits at pointer + (+28, +60) scaled
      const x = clamp(
        clientX - rect.left + metrics.cursorOffsetX - half,
        pad,
        maxX,
      );
      const y = clamp(
        clientY - rect.top + metrics.cursorOffsetY - half,
        pad,
        maxY,
      );
      if (reducedMotion || immediate) {
        cursorX.jump(x);
        cursorY.jump(y);
        smoothCursorX.jump(x);
        smoothCursorY.jump(y);
      } else {
        cursorX.set(x);
        cursorY.set(y);
      }
    },
    [
      cursorX,
      cursorY,
      metrics.cursorOffsetX,
      metrics.cursorOffsetY,
      metrics.cursorSize,
      reducedMotion,
      smoothCursorX,
      smoothCursorY,
    ],
  );

  const clearAll = useCallback(() => {
    pointerActiveRef.current = false;
    setPointerActive(false);
    if (isControlled) {
      hoveredRef.current = null;
      focusedRef.current = null;
      setHoveredIndex(null);
      requestControlled(null);
    } else {
      updateUncontrolled({ hovered: null, focused: null, pinned: null });
    }
  }, [isControlled, requestControlled, updateUncontrolled]);

  useEffect(() => {
    const stageEl = stageRef.current;
    const stripEl = stripRef.current;
    if (!stageEl || !stripEl) return;

    const handleStagePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      updateCursorFromClientPoint(event.clientX, event.clientY, false);
    };

    const handleLeave = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      pointerActiveRef.current = false;
      setPointerActive(false);

      // Ensure no lingering mouse selection remains after leaving the thumbnail strip
      if (isControlled) {
        hoveredRef.current = null;
        setHoveredIndex(null);
        if (focusedRef.current === null && resolvedIndexRef.current !== null) {
          requestControlled(null);
        }
      } else {
        updateUncontrolled({
          hovered: null,
          pinned: lastPointerTypeRef.current === 'touch' ? pinnedRef.current : null,
        });
      }
    };

    stageEl.addEventListener('pointermove', handleStagePointerMove);
    stageEl.addEventListener('pointerleave', handleLeave);
    stripEl.addEventListener('pointerleave', handleLeave);

    return () => {
      stageEl.removeEventListener('pointermove', handleStagePointerMove);
      stageEl.removeEventListener('pointerleave', handleLeave);
      stripEl.removeEventListener('pointerleave', handleLeave);
    };
  }, [
    isControlled,
    requestControlled,
    updateCursorFromClientPoint,
    updateUncontrolled,
  ]);

  useEffect(() => {
    if (
      resolvedIndex === null &&
      pinnedIndex === null &&
      hoveredIndex === null &&
      focusedIndex === null
    ) {
      return;
    }

    const handleOutsidePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (stripRef.current && target && !stripRef.current.contains(target)) {
        clearAll();
      }
    };

    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const target = event.target as Node | null;
      if (target && stripRef.current?.contains(target)) {
        return;
      }
      clearAll();
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    document.addEventListener('keydown', handleGlobalKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown);
      document.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, [clearAll, focusedIndex, hoveredIndex, pinnedIndex, resolvedIndex]);

  const handleTileKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
      if (items.length === 0) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        clearAll();
        return;
      }

      let nextIndex: number | null = null;
      if (event.key === 'ArrowRight') {
        nextIndex = (index + 1) % items.length;
      } else if (event.key === 'ArrowLeft') {
        nextIndex = (index - 1 + items.length) % items.length;
      } else if (event.key === 'Home') {
        nextIndex = 0;
      } else if (event.key === 'End') {
        nextIndex = items.length - 1;
      }

      if (nextIndex !== null) {
        event.preventDefault();
        clearPointerFocusGuard();
        if (nextIndex !== index) {
          buttonRefs.current[nextIndex]?.focus();
        } else if (resolvedIndexRef.current !== nextIndex) {
          if (isControlled) {
            focusedRef.current = nextIndex;
            requestControlled(nextIndex);
          } else {
            updateUncontrolled({ focused: nextIndex });
          }
        }
      }
    },
    [
      clearAll,
      clearPointerFocusGuard,
      isControlled,
      items.length,
      requestControlled,
      updateUncontrolled,
    ],
  );

  const handleTileClick = useCallback(
    (item: HoverMemberItem, index: number) => {
      clearPointerFocusGuard();
      const isTouch = lastPointerTypeRef.current === 'touch';

      if (isTouch) {
        // Touch tap toggles pinned state cleanly
        if (isControlled) {
          focusedRef.current = null;
          const nextIndex = resolvedIndexRef.current === index ? null : index;
          requestControlled(nextIndex);
        } else {
          const nextPinned = pinnedRef.current === index ? null : index;
          updateUncontrolled({ hovered: null, focused: null, pinned: nextPinned });
        }
      } else if (isControlled) {
        requestControlled(index);
      }
      // On desktop mouse click, fire onSelect without pinning so leaving the thumbnail never lingers
      onSelect?.(item, index);
    },
    [
      clearPointerFocusGuard,
      isControlled,
      onSelect,
      requestControlled,
      updateUncontrolled,
    ],
  );

  const activeItem = resolvedIndex !== null ? items[resolvedIndex] ?? null : null;
  const headlineText = (activeItem ? activeItem.name : brandText).trim().toUpperCase() || 'KLEOSUI';
  const isAccentHeadline = activeItem !== null;
  const resolvedWordmarkColor = isAccentHeadline ? accentColor : headlineColor;
  const wordKey = activeItem ? `item-${activeItem.id}` : `brand-${headlineText}`;

  // Manage interruptible vertical letter-roll transitions with zero stale layers
  const [rollState, setRollState] = useState<WordRollState>(() => ({
    id: 0,
    current: {
      key: wordKey,
      text: headlineText,
      color: resolvedWordmarkColor,
    },
    previous: null,
    direction: 'up',
    animateCurrent: true, // Center-out intro roll on first mount
  }));

  const prevActiveRef = useRef<boolean>(isAccentHeadline);
  const cleanupTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const nextWord: WordDescriptor = {
      key: wordKey,
      text: headlineText,
      color: resolvedWordmarkColor,
    };

    setRollState((prev) => {
      if (
        prev.current.key === nextWord.key &&
        prev.current.text === nextWord.text
      ) {
        if (prev.current.color !== nextWord.color) {
          return { ...prev, current: nextWord };
        }
        return prev;
      }

      // Leaving active back to resting brand reverses direction ('down'); entering or switching goes 'up'
      const wasActive = prevActiveRef.current;
      const direction: 'up' | 'down' =
        wasActive && !isAccentHeadline ? 'down' : 'up';
      prevActiveRef.current = isAccentHeadline;

      return {
        id: prev.id + 1,
        current: nextWord,
        previous: reducedMotion ? null : prev.current,
        direction,
        animateCurrent: !reducedMotion,
      };
    });
  }, [headlineText, isAccentHeadline, reducedMotion, resolvedWordmarkColor, wordKey]);

  useEffect(() => {
    if (cleanupTimerRef.current !== null) {
      window.clearTimeout(cleanupTimerRef.current);
      cleanupTimerRef.current = null;
    }
    if (!rollState.previous) return;

    const longestLen = Math.max(
      rollState.current.text.length,
      rollState.previous.text.length,
    );
    const maxStaggerMs = Math.ceil(((longestLen - 1) * 0.5) * ROLL_STAGGER_S * 1000);
    const totalMs = Math.round(ROLL_DURATION_S * 1000) + maxStaggerMs + 50;

    cleanupTimerRef.current = window.setTimeout(() => {
      cleanupTimerRef.current = null;
      setRollState((prev) =>
        prev.id === rollState.id ? { ...prev, previous: null } : prev,
      );
    }, totalMs);

    return () => {
      if (cleanupTimerRef.current !== null) {
        window.clearTimeout(cleanupTimerRef.current);
        cleanupTimerRef.current = null;
      }
    };
  }, [rollState.current.text.length, rollState.id, rollState.previous]);

  const showFloatingDisk =
    showCursor &&
    pointerActive &&
    hoveredIndex !== null &&
    activeItem !== null &&
    hoveredIndex === resolvedIndex;

  return (
    <div
      ref={stageRef}
      role="region"
      aria-label={ariaLabel}
      className={
        className
          ? `kleos-hm-root relative flex w-full min-w-0 select-none flex-col items-center justify-start overflow-hidden ${className}`
          : 'kleos-hm-root relative flex w-full min-w-0 select-none flex-col items-center justify-start overflow-hidden'
      }
      style={{
        backgroundColor: stageColor,
        paddingTop: `${metrics.topPad}px`,
        paddingBottom: `${metrics.bottomPad}px`,
        gap: `${metrics.stackGap}px`,
        ...style,
      }}
    >
      <style href="kleos-hover-members" precedence="default">
        {SCOPED_STYLES}
      </style>

      {/* Centered horizontal row of rounded square thumbnails (no tile outline except keyboard) */}
      <div
        ref={stripRef}
        role="group"
        aria-label="Member thumbnails"
        className="flex w-full items-center justify-center"
        style={{
          height: `${metrics.rowHeight}px`,
          gap: `${metrics.gap}px`,
        }}
      >
        {items.map((item, index) => {
          const isActive = resolvedIndex === index;
          const isPressed = isControlled ? isActive : pinnedIndex === index;
          const dim = isActive ? metrics.activeTile : metrics.tile;
          const borderRadius = isActive ? metrics.activeRadius : metrics.radius;

          return (
            <motion.button
              key={item.id}
              ref={(node) => {
                buttonRefs.current[index] = node;
              }}
              id={`${instanceId}-item-${index}`}
              type="button"
              aria-label={item.name}
              aria-pressed={isPressed}
              data-active={isActive ? 'true' : 'false'}
              initial={false}
              animate={{
                width: dim,
                height: dim,
                borderRadius,
              }}
              transition={reducedMotion ? { duration: 0 } : TILE_SPRING}
              onPointerDown={(event) => {
                lastPointerTypeRef.current = event.pointerType || 'mouse';
                if (pointerFocusTimerRef.current !== null) {
                  window.clearTimeout(pointerFocusTimerRef.current);
                  pointerFocusTimerRef.current = null;
                }
                pointerFocusingTileRef.current = index;
              }}
              onPointerEnter={(event) => {
                lastPointerTypeRef.current = event.pointerType || 'mouse';
                if (event.pointerType === 'touch') return;
                const wasActive = pointerActiveRef.current;
                pointerActiveRef.current = true;
                setPointerActive(true);
                updateCursorFromClientPoint(
                  event.clientX,
                  event.clientY,
                  !wasActive,
                );
                if (isControlled) {
                  hoveredRef.current = index;
                  setHoveredIndex(index);
                  requestControlled(index);
                } else {
                  updateUncontrolled({ hovered: index });
                }
              }}
              onPointerMove={(event) => {
                lastPointerTypeRef.current = event.pointerType || 'mouse';
                if (event.pointerType === 'touch') return;
                const wasActive = pointerActiveRef.current;
                if (!wasActive) {
                  pointerActiveRef.current = true;
                  setPointerActive(true);
                }
                updateCursorFromClientPoint(
                  event.clientX,
                  event.clientY,
                  !wasActive,
                );
                if (hoveredRef.current !== index) {
                  if (isControlled) {
                    hoveredRef.current = index;
                    setHoveredIndex(index);
                    requestControlled(index);
                  } else {
                    updateUncontrolled({ hovered: index });
                  }
                }
              }}
              onFocus={() => {
                if (pointerFocusingTileRef.current === index) {
                  return;
                }
                if (isControlled) {
                  focusedRef.current = index;
                  requestControlled(index);
                } else {
                  updateUncontrolled({ focused: index });
                }
              }}
              onBlur={(event) => {
                const nextFocused = event.relatedTarget as Node | null;
                if (!stripRef.current?.contains(nextFocused)) {
                  if (isControlled) {
                    if (focusedRef.current !== null) {
                      focusedRef.current = null;
                      if (hoveredRef.current === null) {
                        requestControlled(null);
                      }
                    }
                  } else {
                    updateUncontrolled({ focused: null });
                  }
                }
              }}
              onClick={() => handleTileClick(item, index)}
              onKeyDown={(event) => handleTileKeyDown(event, index)}
              className="kleos-hm-tile relative shrink-0 cursor-pointer overflow-hidden p-0"
              style={{
                backgroundColor: 'var(--khm-tile-bg)',
                zIndex: isActive ? 2 : 1,
                WebkitTapHighlightColor: 'transparent',
              }}
            >
              <img
                src={item.image}
                alt={item.alt}
                draggable={false}
                decoding="async"
                className="pointer-events-none block h-full w-full object-cover"
                style={{
                  objectPosition: item.objectPosition ?? 'center center',
                  transform:
                    isActive && !reducedMotion ? 'scale(1.03)' : 'scale(1)',
                  transition: reducedMotion
                    ? 'none'
                    : 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
            </motion.button>
          );
        })}
      </div>

      {/* Fixed clipped headline band with center-out individual letter vertical roll */}
      <div
        data-headline-band="true"
        className="relative w-full overflow-hidden"
        style={{
          height: `${metrics.headlineHeight}px`,
        }}
      >
        <span className="sr-only" aria-live="polite">
          {headlineText}
        </span>

        {rollState.previous && !reducedMotion && (
          <RollingWordRow
            key={`exit-${rollState.id}-${rollState.previous.key}`}
            word={rollState.previous}
            mode="exit"
            direction={rollState.direction}
            animate
            bandHeight={metrics.headlineHeight}
            maxWidth={metrics.headlineMaxWidth}
            reducedMotion={false}
          />
        )}

        <RollingWordRow
          key={`enter-${rollState.id}-${rollState.current.key}`}
          word={rollState.current}
          mode="enter"
          direction={rollState.direction}
          animate={rollState.animateCurrent}
          bandHeight={metrics.headlineHeight}
          maxWidth={metrics.headlineMaxWidth}
          reducedMotion={reducedMotion}
        />
      </div>

      {/* Floating crimson disk (120px at 1280px) with crisp solid ~20px white NE arrow */}
      {showCursor && (
        <motion.div
          aria-hidden="true"
          data-floating-cursor={showFloatingDisk ? 'visible' : 'hidden'}
          initial={false}
          animate={{
            opacity: showFloatingDisk ? 1 : 0,
            scale: showFloatingDisk ? 1 : 0,
          }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { duration: 0.24, ease: ROLL_EASE }
          }
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            x: reducedMotion ? cursorX : smoothCursorX,
            y: reducedMotion ? cursorY : smoothCursorY,
            width: `${metrics.cursorSize}px`,
            height: `${metrics.cursorSize}px`,
            borderRadius: '9999px',
            backgroundColor: accentColor,
            pointerEvents: 'none',
            zIndex: 30,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            willChange: 'transform, opacity',
          }}
        >
          <svg
            viewBox="0 0 20 20"
            fill="#ffffff"
            style={{
              width: `${metrics.arrowSize}px`,
              height: `${metrics.arrowSize}px`,
            }}
          >
            {/* Solid crisp northeast arrow matching ~20px reference proportions */}
            <path d="M5.2 3.5 H16.5 V14.8 H13.5 V8.6 L5.6 16.5 L3.5 14.4 L11.4 6.5 H5.2 Z" />
          </svg>
        </motion.div>
      )}
    </div>
  );
}
