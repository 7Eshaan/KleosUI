'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { TextReveal, type TextRevealSpring } from '@/components/kleos/text-reveal';

const SPRING_PRESETS: Record<string, { label: string; config: TextRevealSpring }> = {
  editorial: {
    label: 'Editorial',
    config: { stiffness: 260, damping: 26, mass: 0.85 },
  },
  crisp: {
    label: 'Crisp',
    config: { stiffness: 380, damping: 30, mass: 0.7 },
  },
  gentle: {
    label: 'Gentle',
    config: { stiffness: 170, damping: 22, mass: 1.0 },
  },
};

const SAMPLES: Record<string, { label: string; text: string }> = {
  manifesto: {
    label: 'Editorial',
    text: 'Precision in every\nquiet interaction.',
  },
  typography: {
    label: 'Multiline',
    text: 'Good interfaces feel\ninevitable—never hurried,\nnever accidental.',
  },
  unicode: {
    label: 'Unicode',
    text: 'Café · Edition № 04\nForm follows motion.',
  },
};

export const meta = {
  description:
    'Bring text into focus one word or character at a time. Line breaks, spacing, and combined characters stay intact.',
  dependencies: ['motion'],
  usage: `import { TextReveal } from '@/components/kleos/text-reveal';

export function EditorialHeadline() {
  return (
    <TextReveal
      as="h2"
      by="words"
      blur={8}
      yOffset={16}
      className="text-4xl font-semibold tracking-tight text-[#171715]"
    >
      {'Precision in every\\nquiet interaction.'}
    </TextReveal>
  );
}`,
  props: [
    {
      name: 'children',
      type: 'string',
      description: 'Text content to animate; newlines and whitespace are preserved.',
    },
    {
      name: 'by',
      type: "'words' | 'graphemes'",
      default: "'words'",
      description: 'Stagger animation by whole words or Unicode grapheme clusters without breaking words across lines.',
    },
    {
      name: 'as',
      type: "'p' | 'h1' | 'h2' | 'h3' | 'h4' | 'span' | 'div' | 'blockquote'",
      default: "'p'",
      description: 'Semantic HTML wrapper element.',
    },
    {
      name: 'delay',
      type: 'number',
      default: '0',
      description: 'Initial delay in seconds before the reveal begins.',
    },
    {
      name: 'stagger',
      type: 'number',
      default: '0.055 (words) / 0.022 (graphemes)',
      description: 'Stagger delay in seconds between consecutive words or graphemes.',
    },
    {
      name: 'blur',
      type: 'number',
      default: '8',
      description: 'Starting Gaussian blur radius in pixels.',
    },
    {
      name: 'yOffset',
      type: 'number',
      default: '14',
      description: 'Starting vertical offset in pixels.',
    },
    {
      name: 'spring',
      type: '{ stiffness?: number; damping?: number; mass?: number }',
      default: '{ stiffness: 260, damping: 26, mass: 0.85 }',
      description: 'Spring physics parameters for each animated unit.',
    },
    {
      name: 'inView',
      type: 'boolean',
      default: 'true',
      description: 'Wait until the element enters the viewport before revealing.',
    },
    {
      name: 'once',
      type: 'boolean',
      default: 'true',
      description: 'Reveal only once when inView is enabled.',
    },
    {
      name: 'margin',
      type: 'string',
      default: "'-24px'",
      description: 'IntersectionObserver rootMargin for viewport triggering.',
    },
    {
      name: 'replayKey',
      type: 'string | number',
      default: '0',
      description: 'Increment or change this key to replay the animation cleanly.',
    },
    {
      name: 'onComplete',
      type: '() => void',
      description: 'Callback invoked after the final word or grapheme finishes settling.',
    },
    {
      name: 'className',
      type: 'string',
      description: 'Additional CSS classes applied to the root element.',
    },
  ],
};

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [compactKey, setCompactKey] = useState<number>(0);

  const [by, setBy] = useState<'words' | 'graphemes'>('words');
  const [sampleKey, setSampleKey] = useState<string>('manifesto');
  const [springKey, setSpringKey] = useState<string>('editorial');
  const [stagger, setStagger] = useState<number>(0.055);
  const [blur, setBlur] = useState<number>(8);
  const [yOffset, setYOffset] = useState<number>(16);
  const [replayKey, setReplayKey] = useState<number>(0);

  if (compact) {
    return (
      <div className="flex h-full min-h-[200px] w-full flex-col items-center justify-center gap-5 px-5 text-center">
        <TextReveal
          as="p"
          by="words"
          blur={9}
          yOffset={14}
          stagger={0.07}
          inView={false}
          replayKey={compactKey}
          className="font-sans text-[1.95rem] leading-[1.1] font-semibold tracking-[-0.038em] text-[#171715]"
        >
          {'Precision in every\nquiet interaction.'}
        </TextReveal>
        <button
          type="button"
          onClick={() => setCompactKey((k) => k + 1)}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#171715]/12 bg-white/90 px-3 py-1 text-xs font-medium text-[#171715]/75 transition-all hover:border-[#243df5]/40 hover:text-[#243df5] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5]"
        >
          <RotateCcw className="h-3 w-3" />
          Replay
        </button>
      </div>
    );
  }

  const activeSample = SAMPLES[sampleKey] ?? SAMPLES.manifesto;
  const activeSpring = SPRING_PRESETS[springKey] ?? SPRING_PRESETS.editorial;

  const handleModeChange = (nextBy: 'words' | 'graphemes') => {
    setBy(nextBy);
    setStagger(nextBy === 'graphemes' ? 0.022 : 0.055);
    setReplayKey((k) => k + 1);
  };

  const handleReset = () => {
    setBy('words');
    setSampleKey('manifesto');
    setSpringKey('editorial');
    setStagger(0.055);
    setBlur(8);
    setYOffset(16);
    setReplayKey((k) => k + 1);
  };

  return (
    <div className="flex w-full flex-col gap-6 font-sans text-[#171715]">
      <div className="relative flex min-h-[250px] w-full flex-col items-center justify-center rounded-2xl border border-[#171715]/10 bg-[#faf9f5] px-8 py-14 text-center">
        <TextReveal
          as="h2"
          by={by}
          stagger={stagger}
          blur={blur}
          yOffset={yOffset}
          spring={activeSpring.config}
          inView={false}
          replayKey={replayKey}
          className="max-w-xl text-3xl leading-[1.1] font-semibold tracking-[-0.04em] text-[#171715] sm:text-5xl"
        >
          {activeSample.text}
        </TextReveal>

        <button
          type="button"
          onClick={() => setReplayKey((k) => k + 1)}
          className="mt-8 inline-flex items-center gap-1.5 rounded-full bg-[#243df5] px-4 py-1.5 text-xs font-medium text-white shadow-sm transition-all hover:bg-[#1c33d9] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Replay reveal
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#171715]/10 bg-[#f7f6f1] p-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase">
            Split By
          </span>
          <div className="flex gap-1.5">
            {(['words', 'graphemes'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => handleModeChange(mode)}
                className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5] ${
                  by === mode
                    ? 'bg-[#243df5] text-white'
                    : 'bg-white text-[#171715]/80 ring-1 ring-[#171715]/10 hover:text-[#171715]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase">
            Copy Sample
          </span>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(SAMPLES).map(([key, item]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setSampleKey(key);
                  setReplayKey((k) => k + 1);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5] ${
                  sampleKey === key
                    ? 'bg-[#171715] text-white'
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
            Spring Feel
          </span>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(SPRING_PRESETS).map(([key, preset]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setSpringKey(key);
                  setReplayKey((k) => k + 1);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5] ${
                  springKey === key
                    ? 'bg-[#171715] text-white'
                    : 'bg-white text-[#171715]/80 ring-1 ring-[#171715]/10 hover:text-[#171715]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="reveal-stagger"
              className="text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase"
            >
              Stagger
            </label>
            <span className="font-mono text-xs tabular-nums text-[#171715]/75">
              {Math.round(stagger * 1000)}ms
            </span>
          </div>
          <input
            id="reveal-stagger"
            type="range"
            min={0.01}
            max={0.14}
            step={0.005}
            value={stagger}
            onChange={(e) => {
              setStagger(Number(e.target.value));
              setReplayKey((k) => k + 1);
            }}
            className="accent-[#243df5]"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="reveal-blur"
              className="text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase"
            >
              Blur
            </label>
            <span className="font-mono text-xs tabular-nums text-[#171715]/75">
              {blur}px
            </span>
          </div>
          <input
            id="reveal-blur"
            type="range"
            min={0}
            max={18}
            step={1}
            value={blur}
            onChange={(e) => {
              setBlur(Number(e.target.value));
              setReplayKey((k) => k + 1);
            }}
            className="accent-[#243df5]"
          />
        </div>

        <div className="flex items-end justify-between gap-3">
          <div className="flex flex-1 flex-col gap-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="reveal-y"
                className="text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase"
              >
                Rise Y
              </label>
              <span className="font-mono text-xs tabular-nums text-[#171715]/75">
                {yOffset}px
              </span>
            </div>
            <input
              id="reveal-y"
              type="range"
              min={0}
              max={36}
              step={2}
              value={yOffset}
              onChange={(e) => {
                setYOffset(Number(e.target.value));
                setReplayKey((k) => k + 1);
              }}
              className="accent-[#243df5]"
            />
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-white px-2.5 py-1.5 text-xs font-medium text-[#171715] ring-1 ring-[#171715]/12 transition-colors hover:bg-[#171715]/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
