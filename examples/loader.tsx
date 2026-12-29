'use client';

import React, { useMemo, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import {
  Loader,
  LOADER_VARIANTS,
  type LoaderVariant,
} from '@/components/kleos/loader';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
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
    <div className="flex items-center gap-6 text-neutral-950 dark:text-white">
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
  const { theme } = useTheme();
  const [variant, setVariant] = useState<LoaderVariant>('morph');
  const [category, setCategory] = useState<LoaderCategory>('all');
  const [hoveredVariant, setHoveredVariant] = useState<LoaderVariant | null>(null);
  const [size, setSize] = useState<number>(44);
  const [speed, setSpeed] = useState<number>(1);
  const [paused, setPaused] = useState<boolean>(false);
  const [determinate, setDeterminate] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(68);
  const [customColor, setCustomColor] = useState<string | null>(null);
  const [label, setLabel] = useState<string>('Loading workspace');
  const [scrambleText, setScrambleText] = useState<string>('SYNCED');
  const [scrambleChars, setScrambleChars] = useState<string>('01KLEOS/+-*#');
  const [scrambleLength, setScrambleLength] = useState<number>(6);

  const supportsProgress = DETERMINATE_VARIANTS.has(variant);
  const activeProgress = supportsProgress && determinate ? progress : undefined;
  const defaultColorHex = theme === 'dark' ? '#ffffff' : '#0a0a0a';
  const resolvedColorHex = customColor ?? defaultColorHex;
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
    if (customColor) {
      propsLines.push(`      style={{ color: ${JSON.stringify(customColor)} }}`);
    } else {
      propsLines.push('      className="text-neutral-950 dark:text-white"');
    }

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
    customColor,
  ]);

  usePlaygroundCode(compact ? null : generatedCode);

  if (compact) {
    return (
      <div className="flex h-full min-h-[200px] w-full items-center justify-center px-3">
        <div className="flex max-w-full flex-wrap items-center justify-center gap-4 text-neutral-950 dark:text-white sm:gap-6">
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
    <div className="flex w-full min-w-0 flex-col gap-5 font-sans text-neutral-950 dark:text-neutral-50">
      {/* Studio Stage */}
      <div className="relative flex min-h-[230px] w-full flex-col items-center justify-between gap-4 rounded-2xl border border-black/[0.08] bg-neutral-50 px-4 py-4 dark:border-white/[0.1] dark:bg-black sm:px-6">
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md border border-black/[0.1] bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-neutral-950 dark:border-white/[0.12] dark:bg-neutral-950 dark:text-neutral-50">
              {variant}
            </span>
            <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
              {size}px · {speed.toFixed(1)}x ·{' '}
              {activeProgress !== undefined ? `${activeProgress}%` : 'indeterminate'}
            </span>
          </div>

          <button
            type="button"
            aria-pressed={paused}
            onClick={() => setPaused((p) => !p)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:focus-visible:outline-white ${
              paused
                ? 'border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-black'
                : 'border-black/[0.1] bg-white text-neutral-950 hover:bg-neutral-100 dark:border-white/[0.12] dark:bg-neutral-950 dark:text-neutral-50 dark:hover:bg-neutral-900'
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
            className={customColor ? undefined : 'text-neutral-950 dark:text-white'}
            style={customColor ? { color: customColor } : undefined}
          />
        </div>

        <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-black/[0.08] pt-2.5 font-mono text-[11px] text-neutral-500 dark:border-white/[0.1] dark:text-neutral-400">
          <span className="truncate">
            role=&quot;{activeProgress !== undefined ? 'progressbar' : 'status'}&quot; ·
            aria-label=&quot;{effectiveLabel}&quot;
          </span>
          <span className="shrink-0">
            {paused ? 'Paused' : customColor ? customColor.toUpperCase() : 'Adaptive'}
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
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:focus-visible:outline-white ${
                    active
                      ? 'bg-neutral-950 text-white dark:bg-white dark:text-black'
                      : 'bg-white text-neutral-600 ring-1 ring-black/[0.1] hover:text-neutral-950 dark:bg-neutral-950 dark:text-neutral-400 dark:ring-white/[0.12] dark:hover:bg-neutral-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <span className="font-mono text-[10.5px] text-neutral-500 dark:text-neutral-400">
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
                className={`relative flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border px-2 py-3 text-center transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:focus-visible:outline-white ${
                  active
                    ? 'border-neutral-950 bg-neutral-950/[0.06] text-neutral-950 dark:border-white dark:bg-white/[0.08] dark:text-white'
                    : 'border-black/[0.08] bg-white text-neutral-500 hover:border-neutral-400 hover:text-neutral-950 dark:border-white/[0.1] dark:bg-neutral-950 dark:text-neutral-400 dark:hover:border-neutral-600 dark:hover:text-white'
                }`}
              >
                {itemSupportsProgress ? (
                  <span
                    aria-hidden="true"
                    title="Supports determinate progress"
                    className={`absolute top-2 right-2 h-1.5 w-1.5 rounded-full ${
                      active
                        ? 'bg-neutral-950 dark:bg-white'
                        : 'bg-neutral-400/50 dark:bg-neutral-500/50'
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
                <span className="max-w-full truncate font-mono text-[10px] leading-none tracking-tight text-neutral-500 dark:text-neutral-400">
                  {item}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Studio Controls */}
      <div data-customize="">
        <h3>Customize</h3>
        <div data-settings="">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="loader-size"
                className="text-[11px] font-medium tracking-[0.06em] text-neutral-500 uppercase dark:text-neutral-400"
              >
                Size
              </label>
              <span className="font-mono text-xs tabular-nums text-neutral-700 dark:text-neutral-300">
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
              className="accent-neutral-950 dark:accent-white"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="loader-speed"
                className="text-[11px] font-medium tracking-[0.06em] text-neutral-500 uppercase dark:text-neutral-400"
              >
                Speed
              </label>
              <span className="font-mono text-xs tabular-nums text-neutral-700 dark:text-neutral-300">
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
              className="accent-neutral-950 dark:accent-white"
            />
          </div>

          <label
            className={`inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.06em] uppercase ${
              supportsProgress
                ? 'cursor-pointer text-neutral-500 dark:text-neutral-400'
                : 'cursor-not-allowed text-neutral-400 dark:text-neutral-600'
            }`}
          >
            <input
              type="checkbox"
              checked={supportsProgress && determinate}
              disabled={!supportsProgress}
              onChange={(e) => setDeterminate(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-neutral-950 disabled:opacity-40 dark:accent-white"
            />
            Progress
          </label>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[13px] font-medium text-ink-muted" htmlFor="loader-progress">Completion</label>
              <span className="font-mono text-xs tabular-nums text-neutral-700 dark:text-neutral-300">
                {!supportsProgress ? 'N/A' : determinate ? `${progress}%` : 'Auto'}
              </span>
            </div>
            <input
              type="range"
              id="loader-progress"
              aria-label="Progress percentage"
              min={0}
              max={100}
              step={1}
              disabled={!supportsProgress || !determinate}
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              className="accent-neutral-950 disabled:opacity-35 dark:accent-white"
            />
          </div>

          <ColorField label="Loader color" value={resolvedColorHex} onChange={setCustomColor} />

          <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-4">
            <label
              htmlFor="loader-accessible-label"
              className="text-[11px] font-medium tracking-[0.06em] text-neutral-500 uppercase dark:text-neutral-400"
            >
              Accessible Label (aria-label &amp; screen reader status)
            </label>
            <input
              id="loader-accessible-label"
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Loading workspace"
              className="w-full min-w-0 rounded-md border border-black/[0.12] bg-white px-2.5 py-1.5 text-xs text-neutral-950 placeholder:text-neutral-400 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-neutral-950 dark:border-white/[0.14] dark:bg-black dark:text-neutral-50 dark:placeholder:text-neutral-500 dark:focus-visible:outline-white"
            />
          </div>
        </div>
      </div>

      {/* Scramble Studio Options */}
      {variant === 'scramble' ? (
        <div data-customize="">
          <h3>Customize</h3>
          <div data-settings="">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="loader-scramble-text"
                className="text-[11px] font-medium tracking-[0.06em] text-neutral-500 uppercase dark:text-neutral-400"
              >
                Scramble Target Text
              </label>
              <input
                id="loader-scramble-text"
                type="text"
                value={scrambleText}
                onChange={(e) => setScrambleText(e.target.value)}
                placeholder="Leave blank for random"
                className="w-full min-w-0 rounded-md border border-black/[0.12] bg-white px-2.5 py-1.5 font-mono text-xs text-neutral-950 placeholder:text-neutral-400 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-neutral-950 dark:border-white/[0.14] dark:bg-black dark:text-neutral-50 dark:placeholder:text-neutral-500 dark:focus-visible:outline-white"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="loader-scramble-chars"
                className="text-[11px] font-medium tracking-[0.06em] text-neutral-500 uppercase dark:text-neutral-400"
              >
                Scramble Alphabet
              </label>
              <input
                id="loader-scramble-chars"
                type="text"
                value={scrambleChars}
                onChange={(e) => setScrambleChars(e.target.value)}
                placeholder="01KLEOS/+-*#"
                className="w-full min-w-0 rounded-md border border-black/[0.12] bg-white px-2.5 py-1.5 font-mono text-xs text-neutral-950 placeholder:text-neutral-400 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-neutral-950 dark:border-white/[0.14] dark:bg-black dark:text-neutral-50 dark:placeholder:text-neutral-500 dark:focus-visible:outline-white"
              />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="loader-scramble-length"
                  className="text-[11px] font-medium tracking-[0.06em] text-neutral-500 uppercase dark:text-neutral-400"
                >
                  Random Length
                </label>
                <span className="font-mono text-xs tabular-nums text-neutral-700 dark:text-neutral-300">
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
                className="accent-neutral-950 disabled:opacity-35 dark:accent-white"
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
