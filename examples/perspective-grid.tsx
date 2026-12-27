'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import {
  PerspectiveGrid,
  type PerspectiveGridItem,
} from '@/components/kleos/perspective-grid';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
import { usePlaygroundCode } from '@/lib/playground';

const SITE_ORIGIN = 'https://kleosui.vercel.app';

const MOSAIC_ITEMS: PerspectiveGridItem[] = [
  {
    id: 'peak',
    src: '/images/peak.jpg',
    alt: 'Alpine mountain peak standing against clear sky',
    title: 'Dolomites',
    meta: '2,840m',
    colSpan: 2,
    rowSpan: 2,
    depth: 0.85,
  },
  {
    id: 'dune',
    src: '/images/dune.jpg',
    alt: 'Wind-sculpted golden desert sand dunes',
    title: 'Erg Chebbi',
    meta: 'Sahara',
    colSpan: 1,
    rowSpan: 1,
    depth: 1.25,
  },
  {
    id: 'coast',
    src: '/images/coast.jpg',
    alt: 'Mediterranean cliffs overlooking turquoise water',
    title: 'Amalfi',
    meta: 'Campania',
    colSpan: 1,
    rowSpan: 2,
    depth: 1.05,
  },
  {
    id: 'lake',
    src: '/images/lake.jpg',
    alt: 'Mirror-still alpine lake framed by steep slopes',
    title: 'Lake Como',
    meta: 'Lombardy',
    colSpan: 1,
    rowSpan: 1,
    depth: 1.38,
  },
  {
    id: 'forest',
    src: '/images/forest.jpg',
    alt: 'Sunbeams cutting through evergreen woodland canopy',
    title: 'Black Forest',
    meta: 'Baden',
    colSpan: 2,
    rowSpan: 1,
    depth: 1.16,
  },
  {
    id: 'bloom',
    src: '/images/bloom.jpg',
    alt: 'Soft botanical petals illuminated in morning light',
    title: 'Kyoto Bloom',
    meta: 'Spring',
    colSpan: 2,
    rowSpan: 1,
    depth: 1.32,
  },
];

interface PerspectiveGridConfig {
  progress: number;
  perspective: number;
  tilt: number;
  depthSpread: number;
  parallax: number;
  stagger: number;
  gap: number;
  radius: number;
  showLabels: boolean;
  surfaceColor: string | null;
  frameColor: string | null;
}

const DEFAULTS: PerspectiveGridConfig = {
  progress: 0.28,
  perspective: 1100,
  tilt: 26,
  depthSpread: 150,
  parallax: 34,
  stagger: 0.42,
  gap: 10,
  radius: 14,
  showLabels: true,
  surfaceColor: null,
  frameColor: null,
};

function buildUsageCode(config: PerspectiveGridConfig): string {
  const tilesLines = MOSAIC_ITEMS.map((item) => {
    const src = `${SITE_ORIGIN}${item.src}`;
    return `  { id: ${JSON.stringify(item.id ?? '')}, src: ${JSON.stringify(src)}, alt: ${JSON.stringify(item.alt)}, title: ${JSON.stringify(item.title ?? '')}, meta: ${JSON.stringify(item.meta ?? '')}, colSpan: ${item.colSpan ?? 1}, rowSpan: ${item.rowSpan ?? 1}, depth: ${item.depth ?? 1} },`;
  }).join('\n');

  const propLines: string[] = [
    '      items={tiles}',
    '      mode="container"',
    '      progress={progress}',
    '      onProgressChange={setProgress}',
    '      height={360}',
  ];

  if (config.perspective !== DEFAULTS.perspective) {
    propLines.push(`      perspective={${config.perspective}}`);
  }
  if (config.tilt !== DEFAULTS.tilt) {
    propLines.push(`      tilt={${config.tilt}}`);
  }
  if (config.depthSpread !== DEFAULTS.depthSpread) {
    propLines.push(`      depthSpread={${config.depthSpread}}`);
  }
  if (config.parallax !== DEFAULTS.parallax) {
    propLines.push(`      parallax={${config.parallax}}`);
  }
  if (config.stagger !== DEFAULTS.stagger) {
    propLines.push(`      stagger={${Number(config.stagger.toFixed(2))}}`);
  }
  if (config.gap !== DEFAULTS.gap) {
    propLines.push(`      gap={${config.gap}}`);
  }
  if (config.radius !== DEFAULTS.radius) {
    propLines.push(`      radius={${config.radius}}`);
  }
  if (!config.showLabels) {
    propLines.push('      showLabels={false}');
  }
  if (config.surfaceColor) {
    propLines.push(`      surfaceColor=${JSON.stringify(config.surfaceColor)}`);
  }
  if (config.frameColor) {
    propLines.push(`      frameColor=${JSON.stringify(config.frameColor)}`);
  }

  return `'use client';

import { useState } from 'react';
import {
  PerspectiveGrid,
  type PerspectiveGridItem,
} from '@/components/kleos/perspective-grid';

const tiles: PerspectiveGridItem[] = [
${tilesLines}
];

export function EditorialMosaic() {
  const [progress, setProgress] = useState(${Number(config.progress.toFixed(2))});

  return (
    <PerspectiveGrid
${propLines.join('\n')}
    />
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const { theme, mounted } = useTheme();
  const [compactProgress, setCompactProgress] = useState(0.36);

  const [progress, setProgress] = useState(DEFAULTS.progress);
  const [perspective, setPerspective] = useState(DEFAULTS.perspective);
  const [tilt, setTilt] = useState(DEFAULTS.tilt);
  const [depthSpread, setDepthSpread] = useState(DEFAULTS.depthSpread);
  const [parallax, setParallax] = useState(DEFAULTS.parallax);
  const [stagger, setStagger] = useState(DEFAULTS.stagger);
  const [gap, setGap] = useState(DEFAULTS.gap);
  const [radius, setRadius] = useState(DEFAULTS.radius);
  const [showLabels, setShowLabels] = useState(DEFAULTS.showLabels);
  const [surfaceColor, setSurfaceColor] = useState<string | null>(
    DEFAULTS.surfaceColor,
  );
  const [frameColor, setFrameColor] = useState<string | null>(
    DEFAULTS.frameColor,
  );
  const [selectedTile, setSelectedTile] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const rafRef = useRef<number | null>(null);
  const progressRef = useRef(progress);

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  const stopPlayback = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  const startPlayback = useCallback(
    (fromStart: boolean) => {
      stopPlayback();
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      const startValue = fromStart
        ? 0
        : progressRef.current >= 0.99
          ? 0
          : progressRef.current;

      if (prefersReduced) {
        setProgress(fromStart ? 1 : startValue < 0.5 ? 1 : 0);
        return;
      }

      setProgress(startValue);
      setIsPlaying(true);

      const duration = Math.max(700, (1 - startValue) * 2100);
      const startedAt = performance.now();

      const tick = (now: number) => {
        const elapsed = now - startedAt;
        const t = Math.min(1, elapsed / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        setProgress(startValue + (1 - startValue) * eased);
        if (t < 1) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
          setIsPlaying(false);
        }
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [stopPlayback],
  );

  const handleComponentProgressChange = useCallback(
    (next: number) => {
      stopPlayback();
      setProgress(next);
    },
    [stopPlayback],
  );

  useEffect(() => stopPlayback, [stopPlayback]);

  const code = useMemo(
    () =>
      compact
        ? ''
        : buildUsageCode({
            progress,
            perspective,
            tilt,
            depthSpread,
            parallax,
            stagger,
            gap,
            radius,
            showLabels,
            surfaceColor,
            frameColor,
          }),
    [
      compact,
      depthSpread,
      frameColor,
      gap,
      parallax,
      perspective,
      progress,
      radius,
      showLabels,
      stagger,
      surfaceColor,
      tilt,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  const isDark = mounted && theme === 'dark';
  const defaultSurfaceHex = isDark ? '#0a0a0a' : '#f5f5f5';
  const defaultFrameHex = isDark ? '#ffffff' : '#171717';

  if (compact) {
    const isMostlyUnfurled = compactProgress > 0.72;
    return (
      <div className="flex w-full min-w-0 flex-col items-center justify-center gap-2 px-1">
        <div className="w-full max-w-[330px]">
          <PerspectiveGrid
            items={MOSAIC_ITEMS}
            mode="controlled"
            progress={compactProgress}
            onProgressChange={setCompactProgress}
            height={178}
            perspective={920}
            tilt={28}
            depthSpread={145}
            parallax={28}
            stagger={0.44}
            gap={6}
            radius={10}
            showLabels={false}
            ariaLabel="Perspective grid compact preview. Scrub slider or use arrow keys to unfurl."
          />
        </div>

        <div className="flex w-full max-w-[330px] items-center gap-2 px-0.5">
          <button
            type="button"
            onClick={() => setCompactProgress(isMostlyUnfurled ? 0 : 1)}
            className="shrink-0 cursor-pointer rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2.5 py-0.5 text-[10.5px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)]/35 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--paper)]"
          >
            {isMostlyUnfurled ? 'Fold 3D' : 'Unfurl'}
          </button>
          <input
            type="range"
            aria-label="Unfurl perspective grid progress"
            min={0}
            max={1}
            step={0.01}
            value={compactProgress}
            onChange={(e) => setCompactProgress(Number(e.target.value))}
            className="h-1.5 min-w-0 flex-1 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--paper)] dark:accent-white"
          />
          <span className="w-8 shrink-0 text-right font-mono text-[10px] tabular-nums text-[var(--ink-muted)]">
            {Math.round(compactProgress * 100)}%
          </span>
        </div>
      </div>
    );
  }

  const inspectedItem =
    selectedTile !== null ? MOSAIC_ITEMS[selectedTile] : null;

  return (
    <div className="flex w-full min-w-0 flex-col gap-4 sm:gap-5">
      <div className="flex w-full min-w-0 flex-col items-center gap-3">
        <div
          className="w-full max-w-[560px]"
          onWheel={stopPlayback}
          onTouchStart={stopPlayback}
        >
          <PerspectiveGrid
            items={MOSAIC_ITEMS}
            mode="container"
            progress={progress}
            onProgressChange={handleComponentProgressChange}
            onTileSelect={(idx) =>
              setSelectedTile((prev) => (prev === idx ? null : idx))
            }
            height={360}
            scrollDistance={560}
            perspective={perspective}
            tilt={tilt}
            depthSpread={depthSpread}
            parallax={parallax}
            stagger={stagger}
            gap={gap}
            radius={radius}
            showLabels={showLabels}
            surfaceColor={surfaceColor ?? undefined}
            frameColor={frameColor ?? undefined}
          />
        </div>

        {/* Dedicated scrub, preset positions, and replay bar */}
        <div className="flex w-full max-w-[560px] flex-wrap items-center gap-2.5 rounded-xl border border-[var(--hairline)] bg-[var(--panel)] px-3 py-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                isPlaying ? stopPlayback() : startPlayback(false)
              }
              aria-label={isPlaying ? 'Pause unfurl' : 'Play unfurl animation'}
              className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md bg-[var(--ink)] px-2.5 text-[11px] font-medium text-[var(--paper)] transition-opacity hover:opacity-90 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
            >
              {isPlaying ? (
                <Pause className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Play className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{isPlaying ? 'Pause' : 'Unfurl'}</span>
            </button>

            <button
              type="button"
              onClick={() => startPlayback(true)}
              aria-label="Replay unfurl from folded 3D formation"
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-[11px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)]/30 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Replay</span>
            </button>
          </div>

          <div className="flex min-w-[140px] flex-1 items-center gap-2">
            <label
              htmlFor="pg-progress"
              className="shrink-0 text-[11px] text-[var(--ink-muted)]"
            >
              Scrub
            </label>
            <input
              id="pg-progress"
              type="range"
              min={0}
              max={1}
              step={0.005}
              value={progress}
              onChange={(e) => {
                stopPlayback();
                setProgress(Number(e.target.value));
              }}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
            <span className="w-9 shrink-0 text-right font-mono text-[11px] tabular-nums text-[var(--ink)]">
              {Math.round(progress * 100)}%
            </span>
          </div>

          <div
            role="group"
            aria-label="Unfurl positions"
            className="flex items-center gap-1"
          >
            {[
              { label: '0%', value: 0 },
              { label: '50%', value: 0.5 },
              { label: '100%', value: 1 },
            ].map((stop) => {
              const active = Math.abs(progress - stop.value) < 0.04;
              return (
                <button
                  key={stop.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    stopPlayback();
                    setProgress(stop.value);
                  }}
                  className={`h-6 cursor-pointer rounded-md border px-2 font-mono text-[10.5px] font-medium tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--panel)] ${
                    active
                      ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                      : 'border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--ink)]/30 hover:text-[var(--ink)]'
                  }`}
                >
                  {stop.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Motion & chrome parameters */}
      <div className="rounded-xl border border-[var(--hairline)] bg-[var(--panel)] p-3.5 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
            Parameters
          </span>
          <span className="rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10.5px] tabular-nums text-[var(--ink-muted)]">
            {inspectedItem
              ? `${inspectedItem.title} · ${inspectedItem.meta}`
              : `${MOSAIC_ITEMS.length} tiles · ${Math.round(progress * 100)}% unfurled`}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="pg-perspective"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Perspective</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {perspective}px
              </span>
            </label>
            <input
              id="pg-perspective"
              type="range"
              min={600}
              max={1800}
              step={50}
              value={perspective}
              onChange={(e) => setPerspective(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="pg-tilt"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>3D rotateX / Y</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {tilt}°
              </span>
            </label>
            <input
              id="pg-tilt"
              type="range"
              min={0}
              max={42}
              step={1}
              value={tilt}
              onChange={(e) => setTilt(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="pg-depth"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>TranslateZ depth</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {depthSpread}px
              </span>
            </label>
            <input
              id="pg-depth"
              type="range"
              min={0}
              max={260}
              step={10}
              value={depthSpread}
              onChange={(e) => setDepthSpread(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="pg-parallax"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Parallax drift</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {parallax}px
              </span>
            </label>
            <input
              id="pg-parallax"
              type="range"
              min={0}
              max={72}
              step={2}
              value={parallax}
              onChange={(e) => setParallax(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="pg-stagger"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Wave stagger</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {stagger.toFixed(2)}
              </span>
            </label>
            <input
              id="pg-stagger"
              type="range"
              min={0}
              max={0.68}
              step={0.02}
              value={stagger}
              onChange={(e) => setStagger(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="pg-gap"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Tile gap</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {gap}px
              </span>
            </label>
            <input
              id="pg-gap"
              type="range"
              min={4}
              max={20}
              step={1}
              value={gap}
              onChange={(e) => setGap(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="pg-radius"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Corner radius</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {radius}px
              </span>
            </label>
            <input
              id="pg-radius"
              type="range"
              min={0}
              max={24}
              step={1}
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex items-end pb-1">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink)]">
              <input
                type="checkbox"
                checked={showLabels}
                onChange={(e) => setShowLabels(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
              />
              Tile captions on hover &amp; select
            </label>
          </div>

          <ColorField
            label="Stage surface"
            value={surfaceColor ?? defaultSurfaceHex}
            onChange={setSurfaceColor}
          />

          <ColorField
            label="Tile frame"
            value={frameColor ?? defaultFrameHex}
            onChange={setFrameColor}
          />
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Unfurl an asymmetric photo mosaic through 3D perspective rotation, depth translation, and staggered vertical parallax as you scroll.',
  dependencies: ['motion'],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'items',
      type: 'PerspectiveGridItem[]',
      description:
        'Photography tiles with src, alt, optional title, meta, colSpan (1 | 2), rowSpan (1 | 2), depth, and objectPosition.',
    },
    {
      name: 'mode',
      type: "'container' | 'window' | 'controlled'",
      default: "'container'",
      description:
        'Scroll driver: bounded local scroll container, page-sticky window runway, or external controlled scrub.',
    },
    {
      name: 'progress',
      type: 'number',
      description:
        'Controlled unfurl progress from 0 (folded 3D perspective) to 1 (flush aligned mosaic).',
    },
    {
      name: 'defaultProgress',
      type: 'number',
      default: '0',
      description: 'Initial unfurl progress in uncontrolled mode.',
    },
    {
      name: 'onProgressChange',
      type: '(progress: number) => void',
      description:
        'Fired whenever scroll or keyboard interaction updates the unfurl progress.',
    },
    {
      name: 'onTileSelect',
      type: '(index: number) => void',
      description:
        'Fired when a mosaic tile is activated by pointer click or keyboard.',
    },
    {
      name: 'height',
      type: 'number | string',
      default: '380',
      description: 'Fixed or CSS height of the sticky perspective stage.',
    },
    {
      name: 'scrollDistance',
      type: 'number',
      default: '560',
      description:
        'Scroll runway distance in pixels for container or window mode.',
    },
    {
      name: 'perspective',
      type: 'number',
      default: '1100',
      description: 'CSS 3D perspective distance in pixels.',
    },
    {
      name: 'tilt',
      type: 'number',
      default: '26',
      description:
        'Peak 3D rotateX and rotateY angle in degrees before tiles lock flush.',
    },
    {
      name: 'depthSpread',
      type: 'number',
      default: '150',
      description:
        'Peak Z-axis recession depth in pixels across staggered tiles.',
    },
    {
      name: 'parallax',
      type: 'number',
      default: '34',
      description:
        'Differential vertical parallax travel in pixels across depth layers.',
    },
    {
      name: 'stagger',
      type: 'number',
      default: '0.42',
      description:
        'Diagonal wave stagger spread across tiles from 0 (simultaneous) to 0.72.',
    },
    {
      name: 'gap',
      type: 'number',
      default: '10',
      description: 'Grid gap between mosaic tiles in pixels.',
    },
    {
      name: 'radius',
      type: 'number',
      default: '14',
      description: 'Corner radius of each mosaic tile in pixels.',
    },
    {
      name: 'showLabels',
      type: 'boolean',
      default: 'true',
      description:
        'Reveals subtle editorial tile labels on hover, focus, or active selection.',
    },
    {
      name: 'surfaceColor',
      type: 'string',
      description:
        'Optional custom hex color for the recessed mosaic stage background.',
    },
    {
      name: 'frameColor',
      type: 'string',
      description:
        'Optional custom hex color for tile frame borders and progress hairline.',
    },
    {
      name: 'ariaLabel',
      type: 'string',
      default: "'3D perspective photo mosaic'",
      description: 'Accessible label for the perspective mosaic region.',
    },
  ],
};
