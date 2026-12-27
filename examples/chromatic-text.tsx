'use client';

import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ChromaticText } from '@/components/kleos/chromatic-text';
import { usePlaygroundCode } from '@/lib/playground';

const PALETTES: Record<string, { label: string; colors: string[] }> = {
  cobalt: {
    label: 'Cobalt Prism',
    colors: ['#243df5', '#00c2ff', '#16dba6', '#f5b31a', '#ff3b6b', '#7c3aed'],
  },
  spectral: {
    label: 'Full Spectrum',
    colors: ['#ef4444', '#f59e0b', '#10b981', '#06b6d4', '#243df5', '#a855f7'],
  },
  ultraviolet: {
    label: 'Ultraviolet',
    colors: ['#1d4ed8', '#243df5', '#6366f1', '#a855f7', '#ec4899', '#38bdf8'],
  },
  solar: {
    label: 'Solar Edge',
    colors: ['#f97316', '#facc15', '#fb7185', '#243df5', '#06b6d4'],
  },
};

const WORD_SETS: Record<string, { label: string; prefix: string; words: string[] }> = {
  editorial: {
    label: 'Make it…',
    prefix: 'Make it ',
    words: ['luminous', 'tactile', 'effortless', 'unmistakable'],
  },
  craft: {
    label: 'Craft…',
    prefix: 'Built for ',
    words: ['clarity', 'precision', 'velocity', 'craft'],
  },
};

const INK_SWATCHES: Record<
  string,
  { label: string; preview: string; code: string; dot: string }
> = {
  cobalt: {
    label: 'Cobalt',
    preview: 'var(--cobalt, #243df5)',
    code: '#243df5',
    dot: '#243df5',
  },
  ink: {
    label: 'Adaptive Ink',
    preview: 'currentColor',
    code: 'currentColor',
    dot: 'var(--ink, #171715)',
  },
  violet: {
    label: 'Violet',
    preview: '#8b5cf6',
    code: '#8b5cf6',
    dot: '#8b5cf6',
  },
  emerald: {
    label: 'Emerald',
    preview: '#10b981',
    code: '#10b981',
    dot: '#10b981',
  },
  rose: {
    label: 'Rose',
    preview: '#f43f5e',
    code: '#f43f5e',
    dot: '#f43f5e',
  },
};

function formatJsxStringProp(value: string): string {
  const serialized = JSON.stringify(value);
  return /[\\"&<>\r\n\u2028\u2029]/.test(value) ? `{${serialized}}` : serialized;
}

export const meta = {
  description:
    'Cycle through words with a sweep of color. The widest word sets the space, so the text around it stays still.',
  dependencies: ['motion'],
  usage: `import { ChromaticText } from '@/components/kleos/chromatic-text';

export function HeroHeadline() {
  return (
    <ChromaticText
      as="h1"
      prefix="Make it "
      words={['luminous', 'tactile', 'effortless', 'unmistakable']}
      foreground="#243df5"
      className="text-4xl font-semibold tracking-tight text-[#171715]"
    />
  );
}`,
  props: [
    {
      name: 'words',
      type: 'string[]',
      description: 'Ordered list of words cycled with the spectral diffraction sweep.',
    },
    {
      name: 'prefix',
      type: 'string',
      description: 'Optional static prefix rendered directly before the rotating word.',
    },
    {
      name: 'suffix',
      type: 'string',
      description: 'Optional static suffix rendered directly after the rotating word.',
    },
    {
      name: 'palette',
      type: 'string[]',
      default: "['#243df5', '#00b8ff', '#14d9a6', '#f5b31a', '#ff3b6b', '#7c3aed']",
      description: 'Spectrum colors used for the sweeping diffraction edge and RGB optical fringe.',
    },
    {
      name: 'foreground',
      type: 'string',
      default: "'currentColor'",
      description: 'Final settled text color of the active word.',
    },
    {
      name: 'duration',
      type: 'number',
      default: '0.88',
      description: 'Duration in seconds of the incoming diffraction sweep.',
    },
    {
      name: 'initialDelay',
      type: 'number',
      default: '0.45',
      description: 'Delay in seconds before the first word transition begins.',
    },
    {
      name: 'pause',
      type: 'number',
      default: '2.35',
      description: 'Hold duration in seconds before advancing to the next word.',
    },
    {
      name: 'loop',
      type: 'boolean',
      default: 'true',
      description: 'Continuously cycle back to the first word after the final entry.',
    },
    {
      name: 'inView',
      type: 'boolean',
      default: 'true',
      description: 'Wait until the element enters the viewport before starting rotation.',
    },
    {
      name: 'once',
      type: 'boolean',
      default: 'true',
      description: 'Keep running after the first viewport intersection instead of pausing offscreen.',
    },
    {
      name: 'margin',
      type: 'string',
      default: "'0px'",
      description: 'IntersectionObserver rootMargin used for viewport detection.',
    },
    {
      name: 'chromaticOffset',
      type: 'number',
      default: '1.6',
      description: 'Horizontal pixel offset for the transient RGB optical split.',
    },
    {
      name: 'as',
      type: "'span' | 'p' | 'h1' | 'h2' | 'h3' | 'div'",
      default: "'span'",
      description: 'Semantic HTML element rendered as the wrapper.',
    },
    {
      name: 'className',
      type: 'string',
      description: 'Additional CSS classes applied to the root wrapper.',
    },
    {
      name: 'wordClassName',
      type: 'string',
      description: 'Additional CSS classes applied to the rotating word container.',
    },
  ],
};

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [paletteKey, setPaletteKey] = useState<string>('cobalt');
  const [wordSetKey, setWordSetKey] = useState<string>('editorial');
  const [prefix, setPrefix] = useState<string>(WORD_SETS.editorial.prefix);
  const [wordsInput, setWordsInput] = useState<string>(
    WORD_SETS.editorial.words.join(', '),
  );
  const [duration, setDuration] = useState<number>(0.88);
  const [pause, setPause] = useState<number>(2.2);
  const [chromaticOffset, setChromaticOffset] = useState<number>(1.8);
  const [loop, setLoop] = useState<boolean>(true);
  const [inkKey, setInkKey] = useState<string>('cobalt');
  const [runKey, setRunKey] = useState<number>(0);

  const activePalette = PALETTES[paletteKey] ?? PALETTES.cobalt;
  const activeInk = INK_SWATCHES[inkKey] ?? INK_SWATCHES.cobalt;

  const parsedWords = useMemo(() => {
    const list = wordsInput
      .split(',')
      .map((word) => word.trim())
      .filter((word) => word.length > 0);
    return list.length > 0 ? list : ['luminous'];
  }, [wordsInput]);

  const generatedCode = useMemo(() => {
    if (compact) return null;

    const propsLines: string[] = ['      as="h2"'];
    if (prefix.length > 0) {
      propsLines.push(`      prefix=${formatJsxStringProp(prefix)}`);
    }
    propsLines.push(
      `      words={[${parsedWords.map((w) => JSON.stringify(w)).join(', ')}]}`,
    );
    propsLines.push(
      `      palette={[${activePalette.colors.map((c) => JSON.stringify(c)).join(', ')}]}`,
    );
    if (activeInk.code !== 'currentColor') {
      propsLines.push(`      foreground=${formatJsxStringProp(activeInk.code)}`);
    }
    propsLines.push(`      duration={${Number(duration.toFixed(2))}}`);
    propsLines.push(`      pause={${Number(pause.toFixed(1))}}`);
    propsLines.push(`      chromaticOffset={${Number(chromaticOffset.toFixed(1))}}`);
    propsLines.push(`      loop={${loop}}`);
    propsLines.push(
      '      className="text-4xl leading-[1.06] font-semibold tracking-[-0.04em] text-neutral-900 dark:text-neutral-100 sm:text-5xl"',
    );

    return [
      "import { ChromaticText } from '@/components/kleos/chromatic-text';",
      '',
      'export function ChromaticHeadline() {',
      '  return (',
      '    <ChromaticText',
      ...propsLines,
      '    />',
      '  );',
      '}',
    ].join('\n');
  }, [
    compact,
    prefix,
    parsedWords,
    activePalette.colors,
    activeInk.code,
    duration,
    pause,
    chromaticOffset,
    loop,
  ]);

  usePlaygroundCode(compact ? null : generatedCode);

  if (compact) {
    return (
      <div className="flex h-full min-h-[200px] w-full items-center justify-center px-3">
        <ChromaticText
          as="p"
          prefix="Make it "
          words={['luminous', 'tactile', 'effortless', 'memorable']}
          foreground="var(--cobalt, #243df5)"
          duration={0.86}
          pause={2.1}
          initialDelay={0.3}
          chromaticOffset={1.8}
          className="max-w-full justify-center text-center font-sans text-[clamp(1.35rem,5.5vw,1.95rem)] leading-[1.1] font-semibold tracking-[-0.04em] text-[var(--ink,#171715)]"
        />
      </div>
    );
  }

  const handleSelectWordSet = (key: string) => {
    const preset = WORD_SETS[key];
    if (!preset) return;
    setWordSetKey(key);
    setPrefix(preset.prefix);
    setWordsInput(preset.words.join(', '));
    setRunKey((k) => k + 1);
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 font-sans text-[var(--ink,#171715)]">
      <div className="relative flex min-h-[220px] w-full items-center justify-center rounded-2xl border border-[var(--hairline,rgba(23,23,21,0.1))] bg-[#faf9f5] px-4 py-12 dark:bg-[#16171b] sm:px-8 sm:py-14">
        <button
          type="button"
          onClick={() => setRunKey((k) => k + 1)}
          aria-label="Replay chromatic sweep"
          className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--hairline,rgba(23,23,21,0.12))] bg-[var(--surface,#ffffff)]/90 px-2.5 py-1 text-xs font-medium text-[var(--ink-muted,#5c5b56)] transition-colors hover:text-[var(--ink,#171715)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cobalt,#243df5)]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Replay
        </button>

        <ChromaticText
          key={runKey}
          as="h2"
          prefix={prefix || undefined}
          words={parsedWords}
          palette={activePalette.colors}
          foreground={activeInk.preview}
          duration={duration}
          pause={pause}
          initialDelay={0.2}
          chromaticOffset={chromaticOffset}
          loop={loop}
          inView={false}
          className="max-w-full justify-center text-center text-[clamp(1.5rem,4.5vw,3rem)] leading-[1.08] font-semibold tracking-[-0.04em] text-[var(--ink,#171715)]"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--hairline,rgba(23,23,21,0.1))] bg-[var(--panel,#f7f6f1)] p-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#5c5b56)] uppercase">
            Spectrum
          </span>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(PALETTES).map(([key, item]) => (
              <button
                key={key}
                type="button"
                aria-pressed={paletteKey === key}
                onClick={() => setPaletteKey(key)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cobalt,#243df5)] ${
                  paletteKey === key
                    ? 'bg-[var(--primary,#243df5)] text-white'
                    : 'bg-[var(--surface,#ffffff)] text-[var(--ink-muted,#5c5b56)] ring-1 ring-[var(--hairline,rgba(23,23,21,0.1))] hover:text-[var(--ink,#171715)] dark:hover:bg-white/[0.06]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#5c5b56)] uppercase">
            Phrase Presets
          </span>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(WORD_SETS).map(([key, set]) => (
              <button
                key={key}
                type="button"
                aria-pressed={wordSetKey === key}
                onClick={() => handleSelectWordSet(key)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cobalt,#243df5)] ${
                  wordSetKey === key
                    ? 'bg-[var(--ink,#171715)] text-[var(--paper,#fbfaf7)]'
                    : 'bg-[var(--surface,#ffffff)] text-[var(--ink-muted,#5c5b56)] ring-1 ring-[var(--hairline,rgba(23,23,21,0.1))] hover:text-[var(--ink,#171715)] dark:hover:bg-white/[0.06]'
                }`}
              >
                {set.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#5c5b56)] uppercase">
              Settled Ink
            </span>
            <span className="font-mono text-[11px] text-[var(--ink-muted,#5c5b56)]">
              {activeInk.label}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {Object.entries(INK_SWATCHES).map(([key, swatch]) => {
              const selected = inkKey === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-label={`Settled ink: ${swatch.label}`}
                  aria-pressed={selected}
                  title={swatch.label}
                  onClick={() => setInkKey(key)}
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

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="chromatic-prefix"
            className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#5c5b56)] uppercase"
          >
            Prefix
          </label>
          <input
            id="chromatic-prefix"
            type="text"
            value={prefix}
            onChange={(e) => {
              setWordSetKey('custom');
              setPrefix(e.target.value);
            }}
            placeholder="Make it "
            className="w-full min-w-0 rounded-md border border-[var(--hairline,rgba(23,23,21,0.12))] bg-[var(--surface,#ffffff)] px-2.5 py-1.5 text-xs text-[var(--ink,#171715)] placeholder:text-[var(--ink-muted,#5c5b56)]/60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--cobalt,#243df5)]"
          />
        </div>

        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label
            htmlFor="chromatic-words"
            className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#5c5b56)] uppercase"
          >
            Rotating Words (comma-separated)
          </label>
          <input
            id="chromatic-words"
            type="text"
            value={wordsInput}
            onChange={(e) => {
              setWordSetKey('custom');
              setWordsInput(e.target.value);
            }}
            placeholder="luminous, tactile, effortless"
            className="w-full min-w-0 rounded-md border border-[var(--hairline,rgba(23,23,21,0.12))] bg-[var(--surface,#ffffff)] px-2.5 py-1.5 text-xs text-[var(--ink,#171715)] placeholder:text-[var(--ink-muted,#5c5b56)]/60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--cobalt,#243df5)]"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="chromatic-duration"
              className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#5c5b56)] uppercase"
            >
              Sweep Duration
            </label>
            <span className="font-mono text-xs tabular-nums text-[var(--ink-muted,#5c5b56)]">
              {duration.toFixed(2)}s
            </span>
          </div>
          <input
            id="chromatic-duration"
            type="range"
            min={0.35}
            max={1.6}
            step={0.05}
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            className="accent-[var(--primary,#243df5)]"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="chromatic-pause"
              className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#5c5b56)] uppercase"
            >
              Hold Pause
            </label>
            <span className="font-mono text-xs tabular-nums text-[var(--ink-muted,#5c5b56)]">
              {pause.toFixed(1)}s
            </span>
          </div>
          <input
            id="chromatic-pause"
            type="range"
            min={0.8}
            max={4.0}
            step={0.1}
            value={pause}
            onChange={(e) => setPause(Number(e.target.value))}
            className="accent-[var(--primary,#243df5)]"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="chromatic-split"
              className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#5c5b56)] uppercase"
            >
              RGB Fringe
            </label>
            <span className="font-mono text-xs tabular-nums text-[var(--ink-muted,#5c5b56)]">
              {chromaticOffset.toFixed(1)}px
            </span>
          </div>
          <div className="flex items-center gap-3">
            <input
              id="chromatic-split"
              type="range"
              min={0}
              max={4}
              step={0.2}
              value={chromaticOffset}
              onChange={(e) => setChromaticOffset(Number(e.target.value))}
              className="min-w-0 flex-1 accent-[var(--primary,#243df5)]"
            />
            <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--ink,#171715)]">
              <input
                type="checkbox"
                checked={loop}
                onChange={(e) => setLoop(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[var(--primary,#243df5)]"
              />
              Loop
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
