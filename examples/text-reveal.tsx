'use client';

import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { TextReveal, type TextRevealSpring } from '@/components/kleos/text-reveal';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
import { usePlaygroundCode } from '@/lib/playground';

const SPRING_PRESETS: Record<
  string,
  { label: string; config: Required<TextRevealSpring> }
> = {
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
      className="text-4xl font-semibold tracking-tight text-neutral-950 dark:text-neutral-50"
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
    {
      name: 'style',
      type: 'React.CSSProperties',
      description: 'Inline styles applied to the root element.',
    },
  ],
};

export default function Demo({ compact = false }: { compact?: boolean }) {
  const { theme, mounted } = useTheme();
  const [compactKey, setCompactKey] = useState<number>(0);

  const [by, setBy] = useState<'words' | 'graphemes'>('words');
  const [sampleKey, setSampleKey] = useState<string>('manifesto');
  const [text, setText] = useState<string>(SAMPLES.manifesto.text);
  const [springKey, setSpringKey] = useState<string>('editorial');
  const [delay, setDelay] = useState<number>(0);
  const [stagger, setStagger] = useState<number>(0.055);
  const [blur, setBlur] = useState<number>(8);
  const [yOffset, setYOffset] = useState<number>(16);
  const [replayKey, setReplayKey] = useState<number>(0);
  const [textColor, setTextColor] = useState<string | null>(null);

  const activeSpring = SPRING_PRESETS[springKey] ?? SPRING_PRESETS.editorial;
  const effectiveText = text.length > 0 ? text : SAMPLES.manifesto.text;
  const defaultTextHex = mounted && theme === 'dark' ? '#fafafa' : '#0a0a0a';

  const generatedCode = useMemo(() => {
    if (compact) return null;

    const propsLines: string[] = [
      '      as="h2"',
      `      by=${JSON.stringify(by)}`,
    ];
    if (delay > 0) {
      propsLines.push(`      delay={${Number(delay.toFixed(2))}}`);
    }
    propsLines.push(`      stagger={${Number(stagger.toFixed(3))}}`);
    propsLines.push(`      blur={${blur}}`);
    propsLines.push(`      yOffset={${yOffset}}`);
    propsLines.push(
      `      spring={{ stiffness: ${activeSpring.config.stiffness}, damping: ${activeSpring.config.damping}, mass: ${activeSpring.config.mass} }}`,
    );
    if (textColor) {
      propsLines.push(`      style={{ color: ${JSON.stringify(textColor)} }}`);
      propsLines.push(
        '      className="text-3xl leading-[1.1] font-semibold tracking-[-0.04em] sm:text-5xl"',
      );
    } else {
      propsLines.push(
        '      className="text-3xl leading-[1.1] font-semibold tracking-[-0.04em] text-neutral-950 dark:text-neutral-50 sm:text-5xl"',
      );
    }

    return [
      "import { TextReveal } from '@/components/kleos/text-reveal';",
      '',
      'export function EditorialReveal() {',
      '  return (',
      '    <TextReveal',
      ...propsLines,
      '    >',
      `      {${JSON.stringify(effectiveText)}}`,
      '    </TextReveal>',
      '  );',
      '}',
    ].join('\n');
  }, [
    compact,
    by,
    delay,
    stagger,
    blur,
    yOffset,
    activeSpring.config,
    effectiveText,
    textColor,
  ]);

  usePlaygroundCode(compact ? null : generatedCode);

  if (compact) {
    return (
      <div className="flex h-full min-h-[200px] w-full flex-col items-center justify-center gap-3.5 px-3 text-center">
        <TextReveal
          as="p"
          by="words"
          blur={9}
          yOffset={14}
          stagger={0.07}
          inView={false}
          replayKey={compactKey}
          className="max-w-full text-[clamp(1.25rem,5.2vw,1.75rem)] leading-[1.12] font-semibold tracking-[-0.038em] text-[var(--ink,#000000)]"
        >
          {'Precision in every\nquiet interaction.'}
        </TextReveal>
        <button
          type="button"
          onClick={() => setCompactKey((k) => k + 1)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--hairline,rgba(0,0,0,0.12))] bg-[var(--surface,#ffffff)] px-3 py-1 text-xs font-medium text-[var(--ink-muted,#666666)] transition-all hover:border-[var(--ink,#000000)]/40 hover:text-[var(--ink,#000000)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink,#000000)]"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Replay
        </button>
      </div>
    );
  }

  const handleModeChange = (nextBy: 'words' | 'graphemes') => {
    setBy(nextBy);
    setStagger(nextBy === 'graphemes' ? 0.022 : 0.055);
    setReplayKey((k) => k + 1);
  };

  const handleSampleChange = (key: string) => {
    const sample = SAMPLES[key];
    if (!sample) return;
    setSampleKey(key);
    setText(sample.text);
    setReplayKey((k) => k + 1);
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 text-[var(--ink,#000000)]">
      <div className="relative flex min-h-[250px] w-full flex-col items-center justify-center rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-10 text-center dark:border-neutral-800 dark:bg-neutral-900/60 sm:px-8 sm:py-14">
        <TextReveal
          as="h2"
          by={by}
          delay={delay}
          stagger={stagger}
          blur={blur}
          yOffset={yOffset}
          spring={activeSpring.config}
          inView={false}
          replayKey={replayKey}
          style={textColor ? { color: textColor } : undefined}
          className={`max-w-xl text-[clamp(1.5rem,4.5vw,3rem)] leading-[1.1] font-semibold tracking-[-0.04em] ${
            textColor ? '' : 'text-neutral-950 dark:text-neutral-50'
          }`}
        >
          {effectiveText}
        </TextReveal>

        <button
          type="button"
          onClick={() => setReplayKey((k) => k + 1)}
          className="mt-7 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--ink,#000000)] px-4 py-1.5 text-xs font-medium text-[var(--paper,#ffffff)] shadow-sm transition-opacity hover:opacity-90 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink,#000000)]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Replay reveal
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--hairline,rgba(0,0,0,0.1))] bg-[var(--panel,#fafafa)] p-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase">
            Split By
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(['words', 'graphemes'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={by === mode}
                onClick={() => handleModeChange(mode)}
                className={`cursor-pointer rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink,#000000)] ${
                  by === mode
                    ? 'bg-[var(--ink,#000000)] text-[var(--paper,#ffffff)]'
                    : 'bg-[var(--surface,#ffffff)] text-[var(--ink-muted,#666666)] ring-1 ring-[var(--hairline,rgba(0,0,0,0.1))] hover:text-[var(--ink,#000000)] dark:hover:bg-white/[0.06]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase">
            Copy Presets
          </span>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(SAMPLES).map(([key, item]) => (
              <button
                key={key}
                type="button"
                aria-pressed={sampleKey === key}
                onClick={() => handleSampleChange(key)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink,#000000)] ${
                  sampleKey === key
                    ? 'bg-[var(--ink,#000000)] text-[var(--paper,#ffffff)]'
                    : 'bg-[var(--surface,#ffffff)] text-[var(--ink-muted,#666666)] ring-1 ring-[var(--hairline,rgba(0,0,0,0.1))] hover:text-[var(--ink,#000000)] dark:hover:bg-white/[0.06]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase">
            Spring Feel
          </span>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(SPRING_PRESETS).map(([key, preset]) => (
              <button
                key={key}
                type="button"
                aria-pressed={springKey === key}
                onClick={() => {
                  setSpringKey(key);
                  setReplayKey((k) => k + 1);
                }}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink,#000000)] ${
                  springKey === key
                    ? 'bg-[var(--ink,#000000)] text-[var(--paper,#ffffff)]'
                    : 'bg-[var(--surface,#ffffff)] text-[var(--ink-muted,#666666)] ring-1 ring-[var(--hairline,rgba(0,0,0,0.1))] hover:text-[var(--ink,#000000)] dark:hover:bg-white/[0.06]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label
            htmlFor="reveal-text"
            className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase"
          >
            Custom Text (supports line breaks)
          </label>
          <textarea
            id="reveal-text"
            rows={2}
            value={text}
            onChange={(e) => {
              setSampleKey('custom');
              setText(e.target.value);
            }}
            placeholder="Precision in every quiet interaction."
            className="w-full min-w-0 resize-y rounded-md border border-[var(--hairline,rgba(0,0,0,0.12))] bg-[var(--surface,#ffffff)] px-2.5 py-1.5 text-xs text-[var(--ink,#000000)] placeholder:text-[var(--ink-muted,#666666)]/60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ink,#000000)]"
          />
        </div>

        <ColorField
          label="Text color"
          value={textColor ?? defaultTextHex}
          onChange={setTextColor}
        />

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="reveal-stagger"
              className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase"
            >
              Stagger
            </label>
            <span className="font-mono text-xs tabular-nums text-[var(--ink-muted,#666666)]">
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
            className="accent-[var(--ink,#000000)]"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="reveal-blur"
              className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase"
            >
              Blur
            </label>
            <span className="font-mono text-xs tabular-nums text-[var(--ink-muted,#666666)]">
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
            className="accent-[var(--ink,#000000)]"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="reveal-y"
              className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase"
            >
              Rise Y &amp; Delay
            </label>
            <span className="font-mono text-xs tabular-nums text-[var(--ink-muted,#666666)]">
              {yOffset}px · {delay.toFixed(2)}s
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              id="reveal-y"
              type="range"
              aria-label="Vertical rise offset"
              min={0}
              max={36}
              step={2}
              value={yOffset}
              onChange={(e) => {
                setYOffset(Number(e.target.value));
                setReplayKey((k) => k + 1);
              }}
              className="min-w-0 accent-[var(--ink,#000000)]"
            />
            <input
              id="reveal-delay"
              type="range"
              aria-label="Initial delay in seconds"
              min={0}
              max={1}
              step={0.05}
              value={delay}
              onChange={(e) => {
                setDelay(Number(e.target.value));
                setReplayKey((k) => k + 1);
              }}
              className="min-w-0 accent-[var(--ink,#000000)]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
