'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Pause, Play, RotateCcw } from 'lucide-react';
import {
  ScrollReveal,
  type ScrollRevealItem,
} from '@/components/kleos/scroll-reveal';
import { ColorField } from '@/components/site/color-field';
import { usePlaygroundCode } from '@/lib/playground';

const SITE_ORIGIN = 'https://kleosui.vercel.app';

const SCENES: ScrollRevealItem[] = [
  {
    id: 'peak',
    src: '/images/peak.jpg',
    alt: 'Alpine limestone peak rising into pale morning sky',
    eyebrow: 'Elevation 2,840m',
    title: 'Dolomites Ridge',
    caption: 'First light across exposed limestone walls.',
  },
  {
    id: 'dune',
    src: '/images/dune.jpg',
    alt: 'Wind-carved desert sand dunes glowing under low sun',
    eyebrow: 'Erg Chebbi',
    title: 'Amber Dunes',
    caption: 'Knife-edge crests shaped by evening trade winds.',
  },
  {
    id: 'lake',
    src: '/images/lake.jpg',
    alt: 'Still alpine lake mirroring misty mountain slopes',
    eyebrow: 'Lombardy',
    title: 'Still Water',
    caption: 'Glass reflection before the valley breeze arrives.',
  },
  {
    id: 'forest',
    src: '/images/forest.jpg',
    alt: 'Dense evergreen canopy cut by shafts of morning sun',
    eyebrow: 'Black Forest',
    title: 'Deep Canopy',
    caption: 'Layered pine ridges fading into cool mist.',
  },
];

const COMPACT_SCENES: ScrollRevealItem[] = SCENES.map(
  ({ caption: _caption, ...rest }) => rest,
);

interface ScrollRevealConfig {
  progress: number;
  bloom: number;
  depth: number;
  smoothing: number;
  radius: number;
  scrollPerScene: number;
  showTicks: boolean;
  showCaptions: boolean;
  accentColor: string | null;
  backdropColor: string | null;
}

const DEFAULTS: ScrollRevealConfig = {
  progress: 0,
  bloom: 0.5,
  depth: 0.68,
  smoothing: 0.55,
  radius: 18,
  scrollPerScene: 280,
  showTicks: true,
  showCaptions: true,
  accentColor: null,
  backdropColor: null,
};

function buildUsageCode(config: ScrollRevealConfig): string {
  const scenesLines = SCENES.map((item) => {
    const src = `${SITE_ORIGIN}${item.src}`;
    return `  { id: ${JSON.stringify(item.id ?? '')}, src: ${JSON.stringify(src)}, alt: ${JSON.stringify(item.alt)}, eyebrow: ${JSON.stringify(item.eyebrow ?? '')}, title: ${JSON.stringify(item.title)}, caption: ${JSON.stringify(item.caption ?? '')} },`;
  }).join('\n');

  const propLines: string[] = [
    '      items={scenes}',
    '      mode="container"',
    '      progress={progress}',
    '      onProgressChange={setProgress}',
    '      height={360}',
  ];

  if (config.scrollPerScene !== DEFAULTS.scrollPerScene) {
    propLines.push(`      scrollPerScene={${config.scrollPerScene}}`);
  }
  if (config.bloom !== DEFAULTS.bloom) {
    propLines.push(`      bloom={${Number(config.bloom.toFixed(2))}}`);
  }
  if (config.depth !== DEFAULTS.depth) {
    propLines.push(`      depth={${Number(config.depth.toFixed(2))}}`);
  }
  if (config.smoothing !== DEFAULTS.smoothing) {
    propLines.push(`      smoothing={${Number(config.smoothing.toFixed(2))}}`);
  }
  if (config.radius !== DEFAULTS.radius) {
    propLines.push(`      radius={${config.radius}}`);
  }
  if (!config.showTicks) {
    propLines.push('      showTicks={false}');
  }
  if (!config.showCaptions) {
    propLines.push('      showCaptions={false}');
  }
  if (config.accentColor) {
    propLines.push(`      accentColor=${JSON.stringify(config.accentColor)}`);
  }
  if (config.backdropColor) {
    propLines.push(`      backdropColor=${JSON.stringify(config.backdropColor)}`);
  }

  return `'use client';

import { useState } from 'react';
import {
  ScrollReveal,
  type ScrollRevealItem,
} from '@/components/kleos/scroll-reveal';

const scenes: ScrollRevealItem[] = [
${scenesLines}
];

export function LandscapeStack() {
  const [progress, setProgress] = useState(${Number(config.progress.toFixed(2))});

  return (
    <ScrollReveal
${propLines.join('\n')}
    />
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [compactProgress, setCompactProgress] = useState(0);
  const [progress, setProgress] = useState(DEFAULTS.progress);
  const [bloom, setBloom] = useState(DEFAULTS.bloom);
  const [depth, setDepth] = useState(DEFAULTS.depth);
  const [smoothing, setSmoothing] = useState(DEFAULTS.smoothing);
  const [radius, setRadius] = useState(DEFAULTS.radius);
  const [scrollPerScene, setScrollPerScene] = useState(DEFAULTS.scrollPerScene);
  const [showTicks, setShowTicks] = useState(DEFAULTS.showTicks);
  const [showCaptions, setShowCaptions] = useState(DEFAULTS.showCaptions);
  const [accentColor, setAccentColor] = useState<string | null>(
    DEFAULTS.accentColor,
  );
  const [backdropColor, setBackdropColor] = useState<string | null>(
    DEFAULTS.backdropColor,
  );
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
        const nextStep = fromStart
          ? 0
          : Math.min(1, startValue + 1 / Math.max(1, SCENES.length - 1));
        setProgress(nextStep);
        return;
      }

      setProgress(startValue);
      setIsPlaying(true);

      const totalDuration = Math.max(900, (1 - startValue) * 3400);
      const startedAt = performance.now();

      const tick = (now: number) => {
        const elapsed = now - startedAt;
        const t = Math.min(1, elapsed / totalDuration);
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const nextVal = startValue + (1 - startValue) * eased;
        setProgress(nextVal);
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
            bloom,
            depth,
            smoothing,
            radius,
            scrollPerScene,
            showTicks,
            showCaptions,
            accentColor,
            backdropColor,
          }),
    [
      accentColor,
      backdropColor,
      bloom,
      compact,
      depth,
      progress,
      radius,
      scrollPerScene,
      showCaptions,
      showTicks,
      smoothing,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    const compactTransitions = Math.max(1, COMPACT_SCENES.length - 1);
    const compactIndex = Math.round(compactProgress * compactTransitions);
    const nextIndex = (compactIndex + 1) % COMPACT_SCENES.length;

    return (
      <div className="flex w-full min-w-0 items-center justify-center px-1">
        <div className="relative w-full max-w-[330px]">
          <ScrollReveal
            items={COMPACT_SCENES}
            mode="controlled"
            progress={compactProgress}
            onProgressChange={setCompactProgress}
            height={212}
            bloom={0.55}
            depth={0.72}
            smoothing={0.6}
            radius={14}
            ariaLabel="Scroll reveal compact preview. Use arrow keys or scene ticks to scrub."
          />
          <button
            type="button"
            onClick={() => setCompactProgress(nextIndex / compactTransitions)}
            aria-label={`Reveal scene ${nextIndex + 1}: ${COMPACT_SCENES[nextIndex].title}`}
            className="absolute top-2.5 right-2.5 z-40 inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/20 bg-black/55 px-2.5 py-1 text-[10.5px] font-medium leading-none tracking-[-0.01em] text-white backdrop-blur-md transition-colors hover:bg-black/75 outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-1 focus-visible:ring-offset-black sm:top-3 sm:right-3"
          >
            <span>
              {compactIndex === COMPACT_SCENES.length - 1 ? 'Reset' : 'Reveal'}
            </span>
            <ChevronDown className="h-3 w-3 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  const transitions = Math.max(1, SCENES.length - 1);
  const activeIndex = Math.round(progress * transitions);
  const activeScene = SCENES[activeIndex] ?? SCENES[0];

  return (
    <div className="flex w-full min-w-0 flex-col gap-4 sm:gap-5">
      <div className="flex w-full min-w-0 flex-col items-center gap-3">
        <div
          className="w-full max-w-[560px]"
          onWheel={stopPlayback}
          onTouchStart={stopPlayback}
        >
          <ScrollReveal
            items={SCENES}
            mode="container"
            progress={progress}
            onProgressChange={handleComponentProgressChange}
            height={340}
            scrollPerScene={scrollPerScene}
            bloom={bloom}
            depth={depth}
            smoothing={smoothing}
            radius={radius}
            showTicks={showTicks}
            showCaptions={showCaptions}
            accentColor={accentColor ?? undefined}
            backdropColor={backdropColor ?? undefined}
          />
        </div>

        {/* Dedicated scrub & playback bar */}
        <div className="flex w-full max-w-[560px] flex-wrap items-center gap-2.5 rounded-xl border border-[var(--hairline)] bg-[var(--panel)] px-3 py-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                isPlaying ? stopPlayback() : startPlayback(false)
              }
              aria-label={isPlaying ? 'Pause scrub' : 'Play scrub sequence'}
              className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md bg-[var(--ink)] px-2.5 text-[11px] font-medium text-[var(--paper)] transition-opacity hover:opacity-90 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
            >
              {isPlaying ? (
                <Pause className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Play className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>

            <button
              type="button"
              onClick={() => startPlayback(true)}
              aria-label="Replay scroll reveal from start"
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-[11px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)]/30 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Replay</span>
            </button>
          </div>

          <div className="flex min-w-[140px] flex-1 items-center gap-2">
            <label
              htmlFor="sr-progress"
              className="shrink-0 text-[11px] text-[var(--ink-muted)]"
            >
              Scrub
            </label>
            <input
              id="sr-progress"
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
            aria-label="Jump to scene"
            className="flex items-center gap-1"
          >
            {SCENES.map((scene, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={scene.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    stopPlayback();
                    setProgress(idx / transitions);
                  }}
                  className={`h-6 cursor-pointer rounded-md border px-2 font-mono text-[10.5px] font-medium tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--panel)] ${
                    active
                      ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                      : 'border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--ink)]/30 hover:text-[var(--ink)]'
                  }`}
                >
                  {String(idx + 1).padStart(2, '0')}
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
            {String(activeIndex + 1).padStart(2, '0')} /{' '}
            {String(SCENES.length).padStart(2, '0')} · {activeScene.title}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="sr-bloom"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Exposure bloom</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {Math.round(bloom * 100)}%
              </span>
            </label>
            <input
              id="sr-bloom"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={bloom}
              onChange={(e) => setBloom(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="sr-depth"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Depth recession</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {Math.round(depth * 100)}%
              </span>
            </label>
            <input
              id="sr-depth"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={depth}
              onChange={(e) => setDepth(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="sr-smoothing"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Scrub smoothing</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {smoothing.toFixed(2)}
              </span>
            </label>
            <input
              id="sr-smoothing"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={smoothing}
              onChange={(e) => setSmoothing(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="sr-distance"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Scroll per scene</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {scrollPerScene}px
              </span>
            </label>
            <input
              id="sr-distance"
              type="range"
              min={160}
              max={480}
              step={20}
              value={scrollPerScene}
              onChange={(e) => setScrollPerScene(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="sr-radius"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Corner radius</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {radius}px
              </span>
            </label>
            <input
              id="sr-radius"
              type="range"
              min={0}
              max={28}
              step={1}
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex flex-wrap items-end gap-x-5 gap-y-2 pb-1">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink)]">
              <input
                type="checkbox"
                checked={showTicks}
                onChange={(e) => setShowTicks(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
              />
              Progress ticks
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink)]">
              <input
                type="checkbox"
                checked={showCaptions}
                onChange={(e) => setShowCaptions(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
              />
              Editorial captions
            </label>
          </div>

          <ColorField
            label="Progress accent"
            value={accentColor ?? '#ffffff'}
            onChange={setAccentColor}
          />

          <ColorField
            label="Stage backdrop"
            value={backdropColor ?? '#0a0a0a'}
            onChange={setBackdropColor}
          />
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Scrub through a sticky landscape stack with bottom-up clipping, entering exposure bloom, depth recession, and vertical vernier progress ticks.',
  dependencies: ['motion'],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'items',
      type: 'ScrollRevealItem[]',
      description:
        'Ordered array of landscape scenes with src, alt, title, and optional eyebrow, caption, id, and objectPosition.',
    },
    {
      name: 'mode',
      type: "'container' | 'window' | 'controlled'",
      default: "'container'",
      description:
        'Scroll driver: bounded scrollable viewport, page-sticky window runway, or controlled external scrub.',
    },
    {
      name: 'progress',
      type: 'number',
      description:
        'Controlled normalized progress from 0 (first scene) to 1 (final scene).',
    },
    {
      name: 'defaultProgress',
      type: 'number',
      default: '0',
      description: 'Initial normalized progress when uncontrolled.',
    },
    {
      name: 'onProgressChange',
      type: '(progress: number) => void',
      description:
        'Fired whenever scroll, tick click, or keyboard navigation updates progress.',
    },
    {
      name: 'onActiveIndexChange',
      type: '(index: number) => void',
      description: 'Fired when the dominant visible scene index changes.',
    },
    {
      name: 'height',
      type: 'number | string',
      default: '360',
      description: 'Fixed or CSS height of the sticky landscape viewport.',
    },
    {
      name: 'scrollPerScene',
      type: 'number',
      default: '300',
      description:
        'Scroll distance in pixels per scene transition in container or window mode.',
    },
    {
      name: 'bloom',
      type: 'number',
      default: '0.5',
      description:
        'Highlight and exposure bloom intensity on the entering scene (0 to 1).',
    },
    {
      name: 'depth',
      type: 'number',
      default: '0.68',
      description:
        'Receding scale, shift, and shadow depth applied to the outgoing scene (0 to 1).',
    },
    {
      name: 'smoothing',
      type: 'number',
      default: '0.55',
      description:
        'Spring scrub damping from 0 (direct) to 1 (soft cinematic glide).',
    },
    {
      name: 'radius',
      type: 'number',
      default: '18',
      description: 'Corner radius of the viewport frame in pixels.',
    },
    {
      name: 'showTicks',
      type: 'boolean',
      default: 'true',
      description:
        'Displays interactive slim vertical progress ticks along the right edge.',
    },
    {
      name: 'showCaptions',
      type: 'boolean',
      default: 'true',
      description:
        'Displays the numeric scene index and small editorial caption overlay.',
    },
    {
      name: 'accentColor',
      type: 'string',
      description:
        'Optional custom hex color for the active progress tick and rising seam highlight.',
    },
    {
      name: 'backdropColor',
      type: 'string',
      description:
        'Optional custom hex color for the recessed stage backdrop behind receding scenes.',
    },
    {
      name: 'ariaLabel',
      type: 'string',
      default: "'Cinematic scroll reveal gallery'",
      description: 'Accessible label for the scroll reveal region.',
    },
  ],
};
