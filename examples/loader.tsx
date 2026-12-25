'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  Loader,
  LOADER_VARIANTS,
  type LoaderVariant,
} from '@/components/kleos/loader';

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
  const [hoveredVariant, setHoveredVariant] = useState<LoaderVariant | null>(null);
  const [size, setSize] = useState<number>(40);
  const [speed, setSpeed] = useState<number>(1);
  const [determinate, setDeterminate] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(68);
  const [color, setColor] = useState<'#243df5' | '#171715'>('#243df5');
  const [scrambleChars, setScrambleChars] = useState<string>('01KLEOS/+-*#');

  if (compact) {
    return (
      <div className="flex h-full min-h-[200px] w-full items-center justify-center px-4">
        <div className="flex items-center justify-center gap-8 text-[#243df5]">
          <Loader variant="morph" size={36} label="Morphing shape loader" />
          <Loader variant="metaballs" size={36} label="Liquid metaballs loader" />
          <Loader variant="helix" size={34} label="Double helix loader" />
          <Loader variant="dot-matrix" size={34} label="Dot matrix loader" />
        </div>
      </div>
    );
  }

  const handleReset = () => {
    setVariant('morph');
    setSize(40);
    setSpeed(1);
    setDeterminate(false);
    setProgress(68);
    setColor('#243df5');
    setScrambleChars('01KLEOS/+-*#');
  };

  return (
    <div className="flex w-full flex-col gap-6 font-sans text-[#171715]">
      <div className="flex min-h-[210px] w-full flex-col items-center justify-center gap-4 rounded-2xl border border-[#171715]/10 bg-[#faf9f5] px-6 py-10">
        <div style={{ color }}>
          <Loader
            variant={variant}
            size={size}
            speed={speed}
            progress={determinate ? progress : undefined}
            scrambleChars={scrambleChars}
            scrambleText={variant === 'scramble' ? 'SYNCED' : undefined}
            label={`${variant} loader`}
          />
        </div>
        <span className="font-mono text-xs tracking-wide text-[#171715]/70">
          {variant}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
        {LOADER_VARIANTS.map((item) => {
          const active = item === variant;
          return (
            <button
              key={item}
              type="button"
              onClick={() => setVariant(item)}
              onPointerEnter={() => setHoveredVariant(item)}
              onPointerLeave={() =>
                setHoveredVariant((prev) => (prev === item ? null : prev))
              }
              className={`flex flex-col items-center justify-center gap-2.5 rounded-xl border px-2 py-3.5 text-center transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5] ${
                active
                  ? 'border-[#243df5] bg-[#243df5]/[0.06] text-[#243df5]'
                  : 'border-[#171715]/10 bg-white text-[#171715]/80 hover:border-[#171715]/25 hover:text-[#171715]'
              }`}
            >
              <span className="flex h-8 items-center justify-center">
                <Loader
                  variant={item}
                  size={20}
                  speed={speed}
                  paused={!active && hoveredVariant !== item}
                  progress={determinate ? progress : undefined}
                  scrambleChars={scrambleChars}
                  label={item}
                />
              </span>
              <span className="font-mono text-[10px] leading-none tracking-tight text-[#171715]/70">
                {item}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#171715]/10 bg-[#f7f6f1] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="loader-size"
              className="text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase"
            >
              Size
            </label>
            <span className="font-mono text-xs tabular-nums text-[#171715]/75">
              {size}px
            </span>
          </div>
          <input
            id="loader-size"
            type="range"
            min={16}
            max={64}
            step={2}
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
            className="accent-[#243df5]"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="loader-speed"
              className="text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase"
            >
              Speed
            </label>
            <span className="font-mono text-xs tabular-nums text-[#171715]/75">
              {speed.toFixed(1)}x
            </span>
          </div>
          <input
            id="loader-speed"
            type="range"
            min={0.3}
            max={2.5}
            step={0.1}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="accent-[#243df5]"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase">
              <input
                type="checkbox"
                checked={determinate}
                onChange={(e) => setDeterminate(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[#243df5]"
              />
              Progress
            </label>
            <span className="font-mono text-xs tabular-nums text-[#171715]/75">
              {determinate ? `${progress}%` : 'Auto'}
            </span>
          </div>
          <input
            type="range"
            aria-label="Progress percentage"
            min={0}
            max={100}
            step={1}
            disabled={!determinate}
            value={progress}
            onChange={(e) => setProgress(Number(e.target.value))}
            className="accent-[#243df5] disabled:opacity-35"
          />
        </div>

        <div className="flex items-end justify-between gap-2">
          <button
            type="button"
            onClick={() =>
              setColor((c) => (c === '#243df5' ? '#171715' : '#243df5'))
            }
            className="rounded-md bg-white px-2.5 py-1.5 text-xs font-medium text-[#171715] ring-1 ring-[#171715]/12 transition-colors hover:bg-[#171715]/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5]"
          >
            Color: {color === '#243df5' ? 'Cobalt' : 'Ink'}
          </button>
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

      {variant === 'scramble' ? (
        <div className="flex items-center gap-3 rounded-xl border border-[#171715]/10 bg-[#f7f6f1] px-4 py-3">
          <label
            htmlFor="loader-scramble-chars"
            className="text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase"
          >
            Scramble Alphabet
          </label>
          <input
            id="loader-scramble-chars"
            type="text"
            value={scrambleChars}
            onChange={(e) => setScrambleChars(e.target.value || '01')}
            className="flex-1 rounded-md border border-[#171715]/12 bg-white px-2.5 py-1 font-mono text-xs text-[#171715] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#243df5]"
          />
        </div>
      ) : null}
    </div>
  );
}
