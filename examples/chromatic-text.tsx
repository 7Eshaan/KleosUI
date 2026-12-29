'use client';

import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ChromaticText } from '@/components/kleos/chromatic-text';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
import { usePlaygroundCode } from '@/lib/playground';

const LIGHT_STOP_DEFAULTS = ['#0a0a0a', '#d4d4d4', '#525252'] as const;
const DARK_STOP_DEFAULTS = ['#ffffff', '#525252', '#a3a3a3'] as const;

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

function formatJsxStringProp(value: string): string {
  const serialized = JSON.stringify(value);
  return /[\\"&<>\r\n\u2028\u2029]/.test(value) ? `{${serialized}}` : serialized;
}

export const meta = {
  description:
    'Cycle through words with a sweeping diffraction gradient. The widest word sets the space, so the text around it stays still.',
  dependencies: ['motion'],
  usage: `import { ChromaticText } from '@/components/kleos/chromatic-text';

export function HeroHeadline() {
  return (
    <ChromaticText
      as="h1"
      prefix="Make it "
      words={['luminous', 'tactile', 'effortless', 'unmistakable']}
      className="text-4xl font-semibold tracking-tight text-neutral-950 dark:text-white"
    />
  );
}`,
  props: [
    {
      name: 'words',
      type: 'string[]',
      description: 'Ordered list of words cycled with the diffraction sweep.',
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
      default: 'theme-aware monochrome',
      description: 'Gradient stop colors used for the sweeping diffraction edge and optical fringe (defaults to theme-aware black/gray/white).',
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
      default: '0.25',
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
      description: 'Horizontal pixel offset for the transient optical fringe split.',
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
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const defaultStops = isDark ? DARK_STOP_DEFAULTS : LIGHT_STOP_DEFAULTS;
  const defaultForegroundHex = isDark ? '#ffffff' : '#0a0a0a';

  const [wordSetKey, setWordSetKey] = useState<string>('editorial');
  const [prefix, setPrefix] = useState<string>(WORD_SETS.editorial.prefix);
  const [wordsInput, setWordsInput] = useState<string>(
    WORD_SETS.editorial.words.join(', '),
  );
  const [duration, setDuration] = useState<number>(0.88);
  const [pause, setPause] = useState<number>(2.2);
  const [chromaticOffset, setChromaticOffset] = useState<number>(1.8);
  const [loop, setLoop] = useState<boolean>(true);
  const [customForeground, setCustomForeground] = useState<string | null>(null);
  const [customPalette, setCustomPalette] = useState<
    [string, string, string] | null
  >(null);
  const [runKey, setRunKey] = useState<number>(0);

  const resolvedForegroundHex = customForeground ?? defaultForegroundHex;
  const resolvedStops = customPalette ?? defaultStops;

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
    if (customPalette) {
      propsLines.push(
        `      palette={[${customPalette.map((c) => JSON.stringify(c)).join(', ')}]}`,
      );
    }
    if (customForeground) {
      propsLines.push(
        `      foreground=${formatJsxStringProp(customForeground)}`,
      );
    }
    propsLines.push(`      duration={${Number(duration.toFixed(2))}}`);
    propsLines.push(`      pause={${Number(pause.toFixed(1))}}`);
    propsLines.push(`      chromaticOffset={${Number(chromaticOffset.toFixed(1))}}`);
    propsLines.push(`      loop={${loop}}`);
    propsLines.push(
      '      className="text-4xl leading-[1.06] font-semibold tracking-[-0.04em] text-neutral-950 dark:text-white sm:text-5xl"',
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
    customPalette,
    customForeground,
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
          duration={0.86}
          pause={2.1}
          initialDelay={0.3}
          chromaticOffset={1.8}
          className="max-w-full justify-center text-center font-sans text-[clamp(1.35rem,5.5vw,1.95rem)] leading-[1.1] font-semibold tracking-[-0.04em] text-neutral-950 dark:text-white"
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

  const handleStopChange = (index: 0 | 1 | 2, hex: string) => {
    setCustomPalette((prev) => {
      const next: [string, string, string] = prev
        ? [prev[0], prev[1], prev[2]]
        : [defaultStops[0], defaultStops[1], defaultStops[2]];
      next[index] = hex;
      return next;
    });
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 font-sans text-neutral-950 dark:text-neutral-50">
      <div className="relative flex min-h-[220px] w-full items-center justify-center rounded-2xl border border-black/[0.08] bg-neutral-50 px-4 py-12 dark:border-white/[0.1] dark:bg-black sm:px-8 sm:py-14">
        <button
          type="button"
          onClick={() => setRunKey((k) => k + 1)}
          aria-label="Replay chromatic sweep"
          className="absolute top-3 right-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-black/[0.1] bg-white px-2.5 py-1 text-xs font-medium text-neutral-600 transition-colors hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:border-white/[0.12] dark:bg-neutral-950 dark:text-neutral-400 dark:hover:text-white dark:focus-visible:outline-white"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Replay
        </button>

        <ChromaticText
          key={runKey}
          as="h2"
          prefix={prefix || undefined}
          words={parsedWords}
          palette={customPalette ?? undefined}
          foreground={customForeground ?? 'currentColor'}
          duration={duration}
          pause={pause}
          initialDelay={0.2}
          chromaticOffset={chromaticOffset}
          loop={loop}
          inView={false}
          className="max-w-full justify-center text-center text-[clamp(1.5rem,4.5vw,3rem)] leading-[1.08] font-semibold tracking-[-0.04em] text-neutral-950 dark:text-white"
        />
      </div>

      <div data-customize="">
        <h3>Customize</h3>
        <div data-settings="">
          <>
            <ColorField
              label="Text ink"
              value={resolvedForegroundHex}
              onChange={setCustomForeground}
            />
            <ColorField
              label="Sweep start"
              value={resolvedStops[0]}
              onChange={(hex) => handleStopChange(0, hex)}
            />
            <ColorField
              label="Sweep mid"
              value={resolvedStops[1]}
              onChange={(hex) => handleStopChange(1, hex)}
            />
            <ColorField
              label="Sweep end"
              value={resolvedStops[2]}
              onChange={(hex) => handleStopChange(2, hex)}
            />
          </>

          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-medium tracking-[0.06em] text-neutral-500 uppercase dark:text-neutral-400">
              Phrase Presets
            </span>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(WORD_SETS).map(([key, set]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={wordSetKey === key}
                  onClick={() => handleSelectWordSet(key)}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:focus-visible:outline-white ${
                    wordSetKey === key
                      ? 'bg-neutral-950 text-white dark:bg-white dark:text-black'
                      : 'bg-white text-neutral-600 ring-1 ring-black/[0.1] hover:text-neutral-950 dark:bg-neutral-950 dark:text-neutral-400 dark:ring-white/[0.12] dark:hover:bg-neutral-900 dark:hover:text-white'
                  }`}
                >
                  {set.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="chromatic-prefix"
              className="text-[11px] font-medium tracking-[0.06em] text-neutral-500 uppercase dark:text-neutral-400"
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
              className="w-full min-w-0 rounded-md border border-black/[0.12] bg-white px-2.5 py-1.5 text-xs text-neutral-950 placeholder:text-neutral-400 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-neutral-950 dark:border-white/[0.14] dark:bg-black dark:text-neutral-50 dark:placeholder:text-neutral-500 dark:focus-visible:outline-white"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="chromatic-words"
              className="text-[11px] font-medium tracking-[0.06em] text-neutral-500 uppercase dark:text-neutral-400"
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
              className="w-full min-w-0 rounded-md border border-black/[0.12] bg-white px-2.5 py-1.5 text-xs text-neutral-950 placeholder:text-neutral-400 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-neutral-950 dark:border-white/[0.14] dark:bg-black dark:text-neutral-50 dark:placeholder:text-neutral-500 dark:focus-visible:outline-white"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="chromatic-duration"
                className="text-[11px] font-medium tracking-[0.06em] text-neutral-500 uppercase dark:text-neutral-400"
              >
                Sweep Duration
              </label>
              <span className="font-mono text-xs tabular-nums text-neutral-700 dark:text-neutral-300">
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
              className="accent-neutral-950 dark:accent-white"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="chromatic-pause"
                className="text-[11px] font-medium tracking-[0.06em] text-neutral-500 uppercase dark:text-neutral-400"
              >
                Hold Pause
              </label>
              <span className="font-mono text-xs tabular-nums text-neutral-700 dark:text-neutral-300">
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
              className="accent-neutral-950 dark:accent-white"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="chromatic-split"
                className="text-[11px] font-medium tracking-[0.06em] text-neutral-500 uppercase dark:text-neutral-400"
              >
                Optical Fringe
              </label>
              <span className="font-mono text-xs tabular-nums text-neutral-700 dark:text-neutral-300">
                {chromaticOffset.toFixed(1)}px
              </span>
            </div>
            <input
              id="chromatic-split"
              type="range"
              min={0}
              max={4}
              step={0.2}
              value={chromaticOffset}
              onChange={(e) => setChromaticOffset(Number(e.target.value))}
              className="min-w-0 flex-1 accent-neutral-950 dark:accent-white"
            />
          </div>
          <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 text-xs font-medium text-neutral-950 dark:text-neutral-100">
            <input
              type="checkbox"
              checked={loop}
              onChange={(e) => setLoop(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-neutral-950 dark:accent-white"
            />
            Loop
          </label>
        </div>
      </div>
    </div>
  );
}
