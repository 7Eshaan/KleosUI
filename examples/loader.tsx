'use client';

import React, { useMemo, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import {
  Loader,
  LOADER_VARIANTS,
  type LoaderVariant,
} from '@/components/kleos/loader';
import { usePlaygroundCode } from '@/lib/playground';

const DETERMINATE_VARIANTS = new Set<LoaderVariant>([
  'spinner',
  'bars',
  'dot-matrix',
  'dither',
  'ascii-line',
  'ascii-blocks',
  'comet',
  'percent',
]);

type LoaderCategory = 'all' | 'geometric' | 'ascii' | 'physics' | 'determinate';

const CATEGORY_OPTIONS: Array<{
  key: LoaderCategory;
  label: string;
  filter: (variant: LoaderVariant) => boolean;
}> = [
  { key: 'all', label: 'All (17)', filter: () => true },
  {
    key: 'geometric',
    label: 'Geometric',
    filter: (v) =>
      ['spinner', 'dots', 'bars', 'dot-matrix', 'dither', 'comet', 'percent'].includes(
        v,
      ),
  },
  {
    key: 'ascii',
    label: 'ASCII & Text',
    filter: (v) =>
      [
        'ascii',
        'ascii-line',
        'ascii-braille',
        'ascii-blocks',
        'ascii-bounce',
        'scramble',
      ].includes(v),
  },
  {
    key: 'physics',
    label: 'Organic',
    filter: (v) => ['morph', 'metaballs', 'newton', 'helix'].includes(v),
  },
  {
    key: 'determinate',
    label: 'Determinate',
    filter: (v) => DETERMINATE_VARIANTS.has(v),
  },
];

interface InkSwatch {
  key: string;
  label: string;
  preview: string;
  dot: string;
  codeClassName: string;
}

const INK_SWATCHES: readonly InkSwatch[] = [
  {
    key: 'cobalt',
    label: 'Cobalt',
    preview: 'var(--cobalt, #243df5)',
    dot: '#243df5',
    codeClassName: 'text-[#243df5]',
  },
  {
    key: 'ink',
    label: 'Adaptive Ink',
    preview: 'var(--ink, #171715)',
    dot: 'var(--ink, #171715)',
    codeClassName: 'text-neutral-900 dark:text-neutral-100',
  },
  {
    key: 'cyan',
    label: 'Cyan',
    preview: '#06b6d4',
    dot: '#06b6d4',
    codeClassName: 'text-[#06b6d4]',
  },
  {
    key: 'emerald',
    label: 'Emerald',
    preview: '#10b981',
    dot: '#10b981',
    codeClassName: 'text-[#10b981]',
  },
  {
    key: 'violet',
    label: 'Violet',
    preview: '#8b5cf6',
    dot: '#8b5cf6',
    codeClassName: 'text-[#8b5cf6]',
  },
  {
    key: 'amber',
    label: 'Amber',
    preview: '#f59e0b',
    dot: '#f59e0b',
    codeClassName: 'text-[#f59e0b]',
  },
  {
    key: 'rose',
    label: 'Rose',
    preview: '#f43f5e',
    dot: '#f43f5e',
    codeClassName: 'text-[#f43f5e]',
  },
];

function formatJsxStringProp(value: string): string {
  const serialized = JSON.stringify(value);
  return /[\\"&<>\r\n\u2028\u2029]/.test(value) ? `{${serialized}}` : serialized;
}

export const meta = {
  description:
    'Choose from 17 loading animations, from a dot matrix to a shape that morphs. Pass a progress value when you know how much work is left.',
  dependencies: [],
  usage: `import { Loader } from '@/components/kleos/loader';

export function LoadingState() {
  return (
    <div className="flex items-center gap-6 text-[#243df5]">
      <Loader variant="morph" size={32} label="Loading workspace" />
      <Loader variant="metaballs" size={32} />
      <Loader variant="percent" size={36} progress={72} label="Upload progress" />
    </div>
  );
}`,
  props: [
    {
      name: 'variant',
      type: LOADER_VARIANTS.map((v) => `'${v}'`).join(' | '),
      default: "'spinner'",
      description: 'Visual loader variant to render (17 distinct built-in variants).',
    },
    {
      name: 'size',
      type: 'number',
      default: '24',
      description: 'Base dimension in pixels; scales SVG geometry and monospace ASCII glyphs.',
    },
    {
      name: 'speed',
      type: 'number',
      default: '1',
      description: 'Playback speed multiplier.',
    },
    {
      name: 'label',
      type: 'string',
      default: "'Loading'",
      description: 'Accessible status or progressbar label for screen readers.',
    },
    {
      name: 'progress',
      type: 'number',
      description: 'Optional determinate value from 0 to 100. Switches ARIA role to progressbar.',
    },
    {
      name: 'scrambleChars',
      type: 'string',
      default: "'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+-*#'",
      description: 'Custom glyph alphabet used by the scramble variant.',
    },
    {
      name: 'scrambleText',
      type: 'string',
      description: 'Optional target text that the scramble variant progressively resolves toward.',
    },
    {
      name: 'scrambleLength',
      type: 'number',
      default: '6',
      description: 'Character width of the scramble indicator when scrambleText is not set.',
    },
    {
      name: 'paused',
      type: 'boolean',
      default: 'false',
      description: 'Manually pauses animation frames while keeping the current graphic rendered.',
    },
    {
      name: 'className',
      type: 'string',
      description: 'Additional CSS classes applied to the root wrapper. Inherits currentColor.',
    },
    {
      name: 'style',
      type: 'React.CSSProperties',
      description: 'Inline CSS styles applied to the root wrapper.',
    },
  ],
};

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [variant, setVariant] = useState<LoaderVariant>('morph');
  const [category, setCategory] = useState<LoaderCategory>('all');
  const [hoveredVariant, setHoveredVariant] = useState<LoaderVariant | null>(null);
  const [size, setSize] = useState<number>(44);
  const [speed, setSpeed] = useState<number>(1);
  const [paused, setPaused] = useState<boolean>(false);
  const [determinate, setDeterminate] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(68);
  const [swatchKey, setSwatchKey] = useState<string>('cobalt');
  const [label, setLabel] = useState<string>('Loading workspace');
  const [scrambleText, setScrambleText] = useState<string>('SYNCED');
  const [scrambleChars, setScrambleChars] = useState<string>('01KLEOS/+-*#');
  const [scrambleLength, setScrambleLength] = useState<number>(6);

  const supportsProgress = DETERMINATE_VARIANTS.has(variant);
  const activeProgress = supportsProgress && determinate ? progress : undefined;
  const activeSwatch =
    INK_SWATCHES.find((item) => item.key === swatchKey) ?? INK_SWATCHES[0]!;
  const effectiveLabel = label.trim() || 'Loading';
  const effectiveScrambleChars = scrambleChars.length > 0 ? scrambleChars : '01';
  const effectiveScrambleText =
    scrambleText.trim().length > 0 ? scrambleText.trim() : undefined;

  const generatedCode = useMemo(() => {
    if (compact) return null;

    const propsLines: string[] = [
      `      variant=${JSON.stringify(variant)}`,
      `      size={${size}}`,
    ];

    if (Number(speed.toFixed(1)) !== 1) {
      propsLines.push(`      speed={${Number(speed.toFixed(1))}}`);
    }
    if (activeProgress !== undefined) {
      propsLines.push(`      progress={${activeProgress}}`);
    }
    if (paused) {
      propsLines.push('      paused');
    }
    if (variant === 'scramble') {
      if (effectiveScrambleText) {
        propsLines.push(
          `      scrambleText=${formatJsxStringProp(effectiveScrambleText)}`,
        );
      } else {
        propsLines.push(`      scrambleLength={${scrambleLength}}`);
      }
      propsLines.push(
        `      scrambleChars=${formatJsxStringProp(effectiveScrambleChars)}`,
      );
    }
    propsLines.push(`      label=${formatJsxStringProp(effectiveLabel)}`);
    propsLines.push(`      className=${JSON.stringify(activeSwatch.codeClassName)}`);

    return [
      "import { Loader } from '@/components/kleos/loader';",
      '',
      'export function LoadingIndicator() {',
      '  return (',
      '    <Loader',
      ...propsLines,
      '    />',
      '  );',
      '}',
    ].join('\n');
  }, [
    compact,
    variant,
    size,
    speed,
    activeProgress,
    paused,
    effectiveScrambleText,
    scrambleLength,
    effectiveScrambleChars,
    effectiveLabel,
    activeSwatch.codeClassName,
  ]);

  usePlaygroundCode(compact ? null : generatedCode);

  if (compact) {
    return (
      <div className="flex h-full min-h-[200px] w-full items-center justify-center px-3">
        <div className="flex max-w-full flex-wrap items-center justify-center gap-4 text-[var(--cobalt,#243df5)] sm:gap-6">
          <Loader variant="morph" size={30} label="Morphing shape loader" />
          <Loader variant="metaballs" size={30} label="Liquid metaballs loader" />
          <Loader variant="helix" size={28} label="Double helix loader" />
          <Loader variant="dot-matrix" size={28} label="Dot matrix loader" />
        </div>
      </div>
    );
  }

  const activeCategoryObj =
    CATEGORY_OPTIONS.find((item) => item.key === category) ?? CATEGORY_OPTIONS[0]!;
  const visibleVariants = LOADER_VARIANTS.filter(activeCategoryObj.filter);

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 font-sans text-[var(--ink,#171715)]">
      {/* Studio Stage */}
      <div className="relative flex min-h-[230px] w-full flex-col items-center justify-between gap-4 rounded-2xl border border-[var(--hairline,rgba(23,23,21,0.1))] bg-[#faf9f5] px-4 py-4 dark:bg-[#16171b] sm:px-6">
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md border border-[var(--hairline,rgba(23,23,21,0.12))] bg-[var(--surface,#ffffff)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--ink,#171715)]">
              {variant}
            </span>
            <span className="font-mono text-[11px] text-[var(--ink-muted,#5c5b56)]">
              {size}px · {speed.toFixed(1)}x ·{' '}
              {activeProgress !== undefined ? `${activeProgress}%` : 'indeterminate'}
            </span>
          </div>

          <button
            type="button"
            aria-pressed={paused}
            onClick={() => setPaused((p) => !p)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cobalt,#243df5)] ${
              paused
                ? 'border-transparent bg-[var(--primary,#243df5)] text-white'
                : 'border-[var(--hairline,rgba(23,23,21,0.12))] bg-[var(--surface,#ffffff)] text-[var(--ink,#171715)] hover:bg-black/[0.03] dark:hover:bg-white/[0.06]'
            }`}
          >
            {paused ? (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Resume
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                Pause
              </>
            )}
          </button>
        </div>

        <div className="flex min-h-[96px] items-center justify-center py-2">
          <div style={{ color: activeSwatch.preview }}>
            <Loader
              variant={variant}
              size={size}
              speed={speed}
              paused={paused}
              progress={activeProgress}
              scrambleChars={effectiveScrambleChars}
              scrambleText={
                variant === 'scramble' ? effectiveScrambleText : undefined
              }
              scrambleLength={scrambleLength}
              label={effectiveLabel}
            />
          </div>
        </div>

        <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline,rgba(23,23,21,0.08))] pt-2.5 font-mono text-[11px] text-[var(--ink-muted,#5c5b56)]">
          <span className="truncate">
            role=&quot;{activeProgress !== undefined ? 'progressbar' : 'status'}&quot; ·
            aria-label=&quot;{effectiveLabel}&quot;
          </span>
          <span className="shrink-0">
            {paused ? 'Paused' : activeSwatch.label}
          </span>
        </div>
      </div>

      {/* Variant Gallery Browser */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Filter loader variants"
            className="flex flex-wrap gap-1.5"
          >
            {CATEGORY_OPTIONS.map((opt) => {
              const active = category === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategory(opt.key)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cobalt,#243df5)] ${
                    active
                      ? 'bg-[var(--ink,#171715)] text-[var(--paper,#fbfaf7)]'
                      : 'bg-[var(--surface,#ffffff)] text-[var(--ink-muted,#5c5b56)] ring-1 ring-[var(--hairline,rgba(23,23,21,0.1))] hover:text-[var(--ink,#171715)] dark:hover:bg-white/[0.06]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <span className="font-mono text-[10.5px] text-[var(--ink-muted,#5c5b56)]">
            Dot = determinate progress
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 min-[320px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-6">
          {visibleVariants.map((item) => {
            const active = item === variant;
            const itemSupportsProgress = DETERMINATE_VARIANTS.has(item);
            return (
              <button
                key={item}
                type="button"
                aria-pressed={active}
                onClick={() => setVariant(item)}
                onPointerEnter={() => setHoveredVariant(item)}
                onPointerLeave={() =>
                  setHoveredVariant((prev) => (prev === item ? null : prev))
                }
                className={`relative flex flex-col items-center justify-center gap-2 rounded-xl border px-2 py-3 text-center transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cobalt,#243df5)] ${
                  active
                    ? 'border-[var(--cobalt,#243df5)] bg-[var(--cobalt,#243df5)]/[0.08] text-[var(--cobalt,#243df5)]'
                    : 'border-[var(--hairline,rgba(23,23,21,0.1))] bg-[var(--surface,#ffffff)] text-[var(--ink-muted,#5c5b56)] hover:border-[var(--ink-muted,#5c5b56)]/45 hover:text-[var(--ink,#171715)]'
                }`}
              >
                {itemSupportsProgress ? (
                  <span
                    aria-hidden="true"
                    title="Supports determinate progress"
                    className={`absolute top-2 right-2 h-1.5 w-1.5 rounded-full ${
                      active
                        ? 'bg-[var(--cobalt,#243df5)]'
                        : 'bg-[var(--ink-muted,#5c5b56)]/35'
                    }`}
                  />
                ) : null}
                <span className="flex h-7 items-center justify-center">
                  <Loader
                    variant={item}
                    size={20}
                    speed={speed}
                    paused={paused || (!active && hoveredVariant !== item)}
                    progress={
                      itemSupportsProgress && determinate ? progress : undefined
                    }
                    scrambleChars={effectiveScrambleChars}
                    scrambleText={
                      item === 'scramble' ? effectiveScrambleText : undefined
                    }
                    scrambleLength={scrambleLength}
                    label={item}
                  />
                </span>
                <span className="max-w-full truncate font-mono text-[10px] leading-none tracking-tight text-[var(--ink-muted,#5c5b56)]">
                  {item}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Studio Controls */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--hairline,rgba(23,23,21,0.1))] bg-[var(--panel,#f7f6f1)] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="loader-size"
              className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#5c5b56)] uppercase"
            >
              Size
            </label>
            <span className="font-mono text-xs tabular-nums text-[var(--ink-muted,#5c5b56)]">
              {size}px
            </span>
          </div>
          <input
            id="loader-size"
            type="range"
            min={16}
            max={72}
            step={2}
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
            className="accent-[var(--primary,#243df5)]"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="loader-speed"
              className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#5c5b56)] uppercase"
            >
              Speed
            </label>
            <span className="font-mono text-xs tabular-nums text-[var(--ink-muted,#5c5b56)]">
              {speed.toFixed(1)}x
            </span>
          </div>
          <input
            id="loader-speed"
            type="range"
            min={0.2}
            max={3.0}
            step={0.1}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="accent-[var(--primary,#243df5)]"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <label
              className={`inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.06em] uppercase ${
                supportsProgress
                  ? 'cursor-pointer text-[var(--ink-muted,#5c5b56)]'
                  : 'cursor-not-allowed text-[var(--ink-muted,#5c5b56)]/50'
              }`}
            >
              <input
                type="checkbox"
                checked={supportsProgress && determinate}
                disabled={!supportsProgress}
                onChange={(e) => setDeterminate(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[var(--primary,#243df5)] disabled:opacity-40"
              />
              Progress
            </label>
            <span className="font-mono text-xs tabular-nums text-[var(--ink-muted,#5c5b56)]">
              {!supportsProgress
                ? 'N/A'
                : determinate
                  ? `${progress}%`
                  : 'Auto'}
            </span>
          </div>
          <input
            type="range"
            aria-label="Progress percentage"
            min={0}
            max={100}
            step={1}
            disabled={!supportsProgress || !determinate}
            value={progress}
            onChange={(e) => setProgress(Number(e.target.value))}
            className="accent-[var(--primary,#243df5)] disabled:opacity-35"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#5c5b56)] uppercase">
              Ink Swatch
            </span>
            <span className="font-mono text-[11px] text-[var(--ink-muted,#5c5b56)]">
              {activeSwatch.label}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {INK_SWATCHES.map((swatch) => {
              const selected = swatch.key === swatchKey;
              return (
                <button
                  key={swatch.key}
                  type="button"
                  aria-label={`Color swatch: ${swatch.label}`}
                  aria-pressed={selected}
                  title={swatch.label}
                  onClick={() => setSwatchKey(swatch.key)}
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full border transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cobalt,#243df5)] ${
                    selected
                      ? 'border-[var(--cobalt,#243df5)] ring-2 ring-[var(--cobalt,#243df5)]/35'
                      : 'border-[var(--hairline,rgba(23,23,21,0.18))]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-4 w-4 rounded-full"
                    style={{ backgroundColor: swatch.dot }}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-4">
          <label
            htmlFor="loader-accessible-label"
            className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#5c5b56)] uppercase"
          >
            Accessible Label (aria-label &amp; screen reader status)
          </label>
          <input
            id="loader-accessible-label"
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Loading workspace"
            className="w-full min-w-0 rounded-md border border-[var(--hairline,rgba(23,23,21,0.12))] bg-[var(--surface,#ffffff)] px-2.5 py-1.5 text-xs text-[var(--ink,#171715)] placeholder:text-[var(--ink-muted,#5c5b56)]/60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--cobalt,#243df5)]"
          />
        </div>
      </div>

      {/* Scramble Studio Options */}
      {variant === 'scramble' ? (
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--hairline,rgba(23,23,21,0.1))] bg-[var(--panel,#f7f6f1)] p-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="loader-scramble-text"
              className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#5c5b56)] uppercase"
            >
              Scramble Target Text
            </label>
            <input
              id="loader-scramble-text"
              type="text"
              value={scrambleText}
              onChange={(e) => setScrambleText(e.target.value)}
              placeholder="Leave blank for random"
              className="w-full min-w-0 rounded-md border border-[var(--hairline,rgba(23,23,21,0.12))] bg-[var(--surface,#ffffff)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink,#171715)] placeholder:text-[var(--ink-muted,#5c5b56)]/60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--cobalt,#243df5)]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="loader-scramble-chars"
              className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#5c5b56)] uppercase"
            >
              Scramble Alphabet
            </label>
            <input
              id="loader-scramble-chars"
              type="text"
              value={scrambleChars}
              onChange={(e) => setScrambleChars(e.target.value)}
              placeholder="01KLEOS/+-*#"
              className="w-full min-w-0 rounded-md border border-[var(--hairline,rgba(23,23,21,0.12))] bg-[var(--surface,#ffffff)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink,#171715)] placeholder:text-[var(--ink-muted,#5c5b56)]/60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--cobalt,#243df5)]"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="loader-scramble-length"
                className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#5c5b56)] uppercase"
              >
                Random Length
              </label>
              <span className="font-mono text-xs tabular-nums text-[var(--ink-muted,#5c5b56)]">
                {effectiveScrambleText
                  ? `${effectiveScrambleText.length} (target)`
                  : `${scrambleLength} chars`}
              </span>
            </div>
            <input
              id="loader-scramble-length"
              type="range"
              min={3}
              max={12}
              step={1}
              disabled={Boolean(effectiveScrambleText)}
              value={scrambleLength}
              onChange={(e) => setScrambleLength(Number(e.target.value))}
              className="accent-[var(--primary,#243df5)] disabled:opacity-35"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
