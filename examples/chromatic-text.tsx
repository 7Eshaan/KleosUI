'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ChromaticText } from '@/components/kleos/chromatic-text';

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
  const [duration, setDuration] = useState<number>(0.88);
  const [pause, setPause] = useState<number>(2.2);
  const [chromaticOffset, setChromaticOffset] = useState<number>(1.8);
  const [loop, setLoop] = useState<boolean>(true);
  const [foreground, setForeground] = useState<'#243df5' | '#171715'>('#243df5');
  const [runKey, setRunKey] = useState<number>(0);

  if (compact) {
    return (
      <div className="flex h-full min-h-[200px] w-full items-center justify-center px-4">
        <ChromaticText
          as="p"
          prefix="Make it "
          words={['luminous', 'tactile', 'effortless', 'memorable']}
          foreground="#243df5"
          duration={0.86}
          pause={2.1}
          initialDelay={0.3}
          chromaticOffset={1.8}
          className="font-sans text-[2.15rem] leading-[1.08] font-semibold tracking-[-0.04em] text-[#171715]"
        />
      </div>
    );
  }

  const activePalette = PALETTES[paletteKey] ?? PALETTES.cobalt;
  const activeWordSet = WORD_SETS[wordSetKey] ?? WORD_SETS.editorial;

  const handleReset = () => {
    setPaletteKey('cobalt');
    setWordSetKey('editorial');
    setDuration(0.88);
    setPause(2.2);
    setChromaticOffset(1.8);
    setLoop(true);
    setForeground('#243df5');
    setRunKey((k) => k + 1);
  };

  return (
    <div className="flex w-full flex-col gap-6 font-sans text-[#171715]">
      <div className="flex min-h-[240px] w-full items-center justify-center rounded-2xl border border-[#171715]/10 bg-[#faf9f5] px-8 py-14">
        <ChromaticText
          key={runKey}
          as="h2"
          prefix={activeWordSet.prefix}
          words={activeWordSet.words}
          palette={activePalette.colors}
          foreground={foreground}
          duration={duration}
          pause={pause}
          initialDelay={0.2}
          chromaticOffset={chromaticOffset}
          loop={loop}
          inView={false}
          className="text-4xl leading-[1.06] font-semibold tracking-[-0.04em] text-[#171715] sm:text-5xl"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#171715]/10 bg-[#f7f6f1] p-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase">
            Spectrum
          </span>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(PALETTES).map(([key, item]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPaletteKey(key)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5] ${
                  paletteKey === key
                    ? 'bg-[#243df5] text-white'
                    : 'bg-white text-[#171715]/80 ring-1 ring-[#171715]/10 hover:text-[#171715]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase">
            Phrase &amp; Ink
          </span>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(WORD_SETS).map(([key, set]) => (
              <button
                key={key}
                type="button"
                onClick={() => setWordSetKey(key)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5] ${
                  wordSetKey === key
                    ? 'bg-[#171715] text-white'
                    : 'bg-white text-[#171715]/80 ring-1 ring-[#171715]/10 hover:text-[#171715]'
                }`}
              >
                {set.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() =>
                setForeground((f) => (f === '#243df5' ? '#171715' : '#243df5'))
              }
              className="rounded-md bg-white px-2.5 py-1 text-xs font-medium text-[#171715]/80 ring-1 ring-[#171715]/10 transition-colors hover:text-[#171715] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5]"
            >
              Ink: {foreground === '#243df5' ? 'Cobalt' : 'Charcoal'}
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="chromatic-duration"
              className="text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase"
            >
              Sweep Duration
            </label>
            <span className="font-mono text-xs tabular-nums text-[#171715]/75">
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
            className="accent-[#243df5]"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="chromatic-pause"
              className="text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase"
            >
              Hold Pause
            </label>
            <span className="font-mono text-xs tabular-nums text-[#171715]/75">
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
            className="accent-[#243df5]"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="chromatic-split"
              className="text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase"
            >
              RGB Fringe
            </label>
            <span className="font-mono text-xs tabular-nums text-[#171715]/75">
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
            className="accent-[#243df5]"
          />
        </div>

        <div className="flex items-end justify-between gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#171715]/80">
            <input
              type="checkbox"
              checked={loop}
              onChange={(e) => setLoop(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-[#243df5]"
            />
            Loop words
          </label>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1.5 text-xs font-medium text-[#171715] ring-1 ring-[#171715]/12 transition-colors hover:bg-[#171715]/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
