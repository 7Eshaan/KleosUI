'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ArrowUp, Search, Sparkles } from 'lucide-react';
import {
  LIQUID_METAL_TONES,
  LiquidMetal,
  type LiquidMetalTone,
} from '@/components/kleos/liquid-metal';
import { ColorField } from '@/components/site/color-field';
import { usePlaygroundCode } from '@/lib/playground';

type ShowcaseMode = 'search' | 'text' | 'pill' | 'badge';

interface LiquidMetalDemoConfig {
  showcase: ShowcaseMode;
  tone: LiquidMetalTone;
  tintColor: string;
  strength: number;
  glow: number;
  shaderScale: number;
  reflection: boolean;
  cursorReactive: boolean;
}

const DEFAULTS: LiquidMetalDemoConfig = {
  showcase: 'search',
  tone: 'chromatic',
  tintColor: LIQUID_METAL_TONES.chromatic.colorTint,
  strength: 1,
  glow: 0.85,
  shaderScale: 1,
  reflection: true,
  cursorReactive: true,
};

function buildUsageCode(config: LiquidMetalDemoConfig): string {
  const toneDefaults = LIQUID_METAL_TONES[config.tone];
  const sharedProps: string[] = [];

  if (config.tone !== 'chromatic') {
    sharedProps.push(`tone=${JSON.stringify(config.tone)}`);
  }
  if (config.tintColor.toLowerCase() !== toneDefaults.colorTint.toLowerCase()) {
    sharedProps.push(`tintColor={${JSON.stringify(config.tintColor)}}`);
  }
  if (Number(config.strength.toFixed(2)) !== 1) {
    sharedProps.push(`strength={${Number(config.strength.toFixed(2))}}`);
  }
  if (Number(config.glow.toFixed(2)) !== 0.8) {
    sharedProps.push(`glow={${Number(config.glow.toFixed(2))}}`);
  }
  if (Number(config.shaderScale.toFixed(2)) !== 1) {
    sharedProps.push(`shaderScale={${Number(config.shaderScale.toFixed(2))}}`);
  }
  if (!config.reflection) {
    sharedProps.push('reflection={false}');
  }
  if (!config.cursorReactive) {
    sharedProps.push('cursorReactive={false}');
  }

  const formatProps = (extra: string[], indent: string) =>
    [...extra, ...sharedProps].map((line) => `${indent}${line}`).join('\n');

  if (config.showcase === 'text') {
    return `'use client';

import { LiquidMetal } from '@/components/kleos/liquid-metal';

export function ChromeWordmark() {
  return (
    <LiquidMetal
${formatProps(['variant="text"'], '      ')}
      className="text-5xl"
    >
      KleosUI
    </LiquidMetal>
  );
}`;
  }

  if (config.showcase === 'pill') {
    return `'use client';

import { LiquidMetal } from '@/components/kleos/liquid-metal';

export function ChromePillButton() {
  return (
    <LiquidMetal
${formatProps(['variant="fill"', 'radius={999}'], '      ')}
    >
      <button
        type="button"
        className="px-6 py-2.5 text-sm font-semibold text-neutral-950"
      >
        Generate
      </button>
    </LiquidMetal>
  );
}`;
  }

  if (config.showcase === 'badge') {
    return `'use client';

import { LiquidMetal } from '@/components/kleos/liquid-metal';

export function ChromeNewBadge() {
  return (
    <LiquidMetal
${formatProps(['variant="badge"', 'ringWidth={2}', 'radius={999}'], '      ')}
    >
      <span className="px-3 py-1 text-xs font-semibold tracking-wide text-white">
        New
      </span>
    </LiquidMetal>
  );
}`;
  }

  return `'use client';

import { useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { LiquidMetal } from '@/components/kleos/liquid-metal';

export function ChromeSearchBar() {
  const [query, setQuery] = useState('');
  const inputShellRef = useRef<HTMLDivElement>(null);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setQuery('');
      }}
      className="flex items-center gap-2.5"
    >
      <div
        ref={inputShellRef}
        className="relative flex h-10 w-[260px] items-center overflow-hidden rounded-full border border-white/10 bg-[#141418] px-4 text-white"
        style={{
          backgroundImage:
            'radial-gradient(120px circle at var(--klm-reflect-x, 96%) var(--klm-reflect-y, 50%), var(--klm-reflect-color, rgba(225,240,255,0.45)), transparent 70%)',
        }}
      >
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask KleosUI…"
          className="w-full bg-transparent text-sm text-white placeholder:text-white/40 outline-none"
        />
      </div>

      <LiquidMetal
${formatProps(['variant="ring"', 'ringWidth={2}', 'reflectionTargetRef={inputShellRef}'], '        ')}
        className="h-10 w-10 shrink-0"
      >
        <button
          type="submit"
          aria-label="Send prompt"
          className="flex h-full w-full items-center justify-center text-white"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      </LiquidMetal>
    </form>
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const compactInputRef = useRef<HTMLDivElement>(null);
  const fullInputRef = useRef<HTMLDivElement>(null);

  const [showcase, setShowcase] = useState<ShowcaseMode>(DEFAULTS.showcase);
  const [tone, setTone] = useState<LiquidMetalTone>(DEFAULTS.tone);
  const [tintColor, setTintColor] = useState(DEFAULTS.tintColor);
  const [strength, setStrength] = useState(DEFAULTS.strength);
  const [glow, setGlow] = useState(DEFAULTS.glow);
  const [shaderScale, setShaderScale] = useState(DEFAULTS.shaderScale);
  const [reflection, setReflection] = useState(DEFAULTS.reflection);
  const [cursorReactive, setCursorReactive] = useState(DEFAULTS.cursorReactive);

  const [query, setQuery] = useState('');
  const [lastSubmitted, setLastSubmitted] = useState<string | null>(null);
  const [pillClicks, setPillClicks] = useState(0);

  const code = useMemo(
    () =>
      compact
        ? ''
        : buildUsageCode({
            showcase,
            tone,
            tintColor,
            strength,
            glow,
            shaderScale,
            reflection,
            cursorReactive,
          }),
    [
      compact,
      cursorReactive,
      glow,
      reflection,
      shaderScale,
      showcase,
      strength,
      tintColor,
      tone,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    return (
      <div className="flex h-full w-full min-h-[180px] min-w-0 items-center justify-center rounded-[14px] bg-[#0a0a0d] px-4 py-6">
        <div className="flex w-full max-w-[272px] items-center gap-2.5">
          <div
            ref={compactInputRef}
            className="relative flex h-10 min-w-0 flex-1 items-center gap-2 overflow-hidden rounded-full border border-white/10 bg-[#141418] px-3.5 text-white/50"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 transition-opacity duration-150"
              style={{
                opacity: 'var(--klm-reflect-opacity, 0.45)',
                background:
                  'radial-gradient(115px circle at var(--klm-reflect-x, 96%) var(--klm-reflect-y, 50%), var(--klm-reflect-color, rgba(225,240,255,0.4)), var(--klm-reflect-accent, rgba(186,154,255,0.2)) 42%, transparent 74%)',
              }}
            />
            <Search className="relative z-10 h-3.5 w-3.5 shrink-0 text-white/40" aria-hidden="true" />
            <span className="relative z-10 truncate text-xs text-white/55">
              Search components…
            </span>
          </div>

          <LiquidMetal
            variant="ring"
            tone="chromatic"
            ringWidth={2}
            glow={0.85}
            reflection
            reflectionTargetRef={compactInputRef}
            cursorReactive
            className="h-10 w-10 shrink-0"
          >
            <span className="flex h-full w-full items-center justify-center text-white">
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </span>
          </LiquidMetal>
        </div>
      </div>
    );
  }

  const handleToneChange = (next: LiquidMetalTone) => {
    setTone(next);
    setTintColor(LIQUID_METAL_TONES[next].colorTint);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = query.trim();
    setLastSubmitted(cleaned || 'Show liquid chrome shaders');
    setQuery('');
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 sm:gap-6">
      <div className="flex min-h-[280px] w-full min-w-0 flex-col items-center justify-center gap-6 rounded-2xl border border-neutral-200 bg-[#09090c] px-4 py-10 text-white dark:border-neutral-800 sm:min-h-[320px] sm:px-8">
        <div
          role="group"
          aria-label="Liquid metal showcase variant"
          className="inline-flex flex-wrap items-center justify-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1"
        >
          {(
            [
              ['search', 'Search + Ring'],
              ['text', 'Chrome Text'],
              ['pill', 'Pill Button'],
              ['badge', 'New Badge'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={showcase === id}
              onClick={() => setShowcase(id)}
              className={
                showcase === id
                  ? 'rounded-full bg-white px-3 py-1 text-[11.5px] font-medium text-neutral-950 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
                  : 'rounded-full px-3 py-1 text-[11.5px] font-medium text-white/65 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
              }
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex min-h-[124px] w-full items-center justify-center">
          {showcase === 'search' && (
            <div className="flex w-full max-w-[360px] flex-col items-center gap-3">
              <form
                onSubmit={handleSubmit}
                className="flex w-full items-center gap-2.5"
              >
                <div
                  ref={fullInputRef}
                  className="relative flex h-10 min-w-0 flex-1 items-center gap-2 overflow-hidden rounded-full border border-white/12 bg-[#141418] px-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-colors focus-within:border-white/25"
                >
                  {/* Wandering reflected chrome halo spilled onto the adjacent input */}
                  <div
                    aria-hidden="true"
                    data-reflection-layer="true"
                    className="pointer-events-none absolute inset-0 transition-opacity duration-150"
                    style={{
                      opacity: reflection ? 'var(--klm-reflect-opacity, 0.5)' : 0,
                      background:
                        'radial-gradient(138px circle at var(--klm-reflect-x, 96%) var(--klm-reflect-y, 50%), var(--klm-reflect-color, rgba(225,240,255,0.45)), var(--klm-reflect-accent, rgba(186,154,255,0.22)) 40%, transparent 74%)',
                    }}
                  />
                  <Search
                    className="relative z-10 h-3.5 w-3.5 shrink-0 text-white/45"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Ask anything…"
                    aria-label="Prompt search input"
                    className="relative z-10 w-full min-w-0 bg-transparent text-[13.5px] text-white placeholder:text-white/40 outline-none"
                  />
                </div>

                <LiquidMetal
                  variant="ring"
                  tone={tone}
                  tintColor={tintColor}
                  strength={strength}
                  glow={glow}
                  shaderScale={shaderScale}
                  ringWidth={2}
                  radius={999}
                  reflection={reflection}
                  reflectionTargetRef={fullInputRef}
                  cursorReactive={cursorReactive}
                  className="h-10 w-10 shrink-0"
                >
                  <button
                    type="submit"
                    aria-label="Send search prompt"
                    className="flex h-full w-full cursor-pointer items-center justify-center rounded-full text-white outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  </button>
                </LiquidMetal>
              </form>

              <p className="font-mono text-[11px] text-white/45">
                {lastSubmitted
                  ? `Sent · "${lastSubmitted}"`
                  : 'Move pointer near the 40px ring to bend & reflect light'}
              </p>
            </div>
          )}

          {showcase === 'text' && (
            <div className="flex flex-col items-center gap-2.5">
              <LiquidMetal
                variant="text"
                tone={tone}
                tintColor={tintColor}
                strength={strength}
                glow={glow}
                shaderScale={shaderScale}
                reflection={reflection}
                cursorReactive={false}
                className="rounded-xl px-4 py-2 text-5xl sm:text-6xl"
              >
                KleosUI
              </LiquidMetal>
              <span className="font-mono text-[11px] text-white/45">
                Real selectable DOM text with live liquid chrome shader
              </span>
            </div>
          )}

          {showcase === 'pill' && (
            <div className="flex flex-col items-center gap-3">
              <LiquidMetal
                variant="fill"
                tone={tone}
                tintColor={tintColor}
                strength={strength}
                glow={glow}
                shaderScale={shaderScale}
                radius={999}
                reflection={reflection}
                cursorReactive={cursorReactive}
              >
                <button
                  type="button"
                  onClick={() => setPillClicks((c) => c + 1)}
                  className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full px-6 text-sm font-semibold tracking-[-0.01em] text-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Generate preview</span>
                </button>
              </LiquidMetal>
              <span className="font-mono text-[11px] text-white/45">
                {pillClicks > 0
                  ? `Triggered ${pillClicks} ${pillClicks === 1 ? 'time' : 'times'}`
                  : 'Hover or press to feel spring recovery'}
              </span>
            </div>
          )}

          {showcase === 'badge' && (
            <div className="flex flex-col items-center gap-3">
              <LiquidMetal
                variant="badge"
                tone={tone}
                tintColor={tintColor}
                strength={strength}
                glow={glow}
                shaderScale={shaderScale}
                ringWidth={2}
                radius={999}
                reflection={reflection}
                cursorReactive={cursorReactive}
              >
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1 text-xs font-semibold tracking-[0.04em] text-white uppercase">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-white"
                  />
                  New
                </span>
              </LiquidMetal>
              <span className="font-mono text-[11px] text-white/45">
                2px liquid chrome hairline rim badge
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-[var(--hairline)] bg-[var(--panel)] p-3.5 sm:p-4">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
            Parameters
          </span>

          <div
            role="group"
            aria-label="Liquid metal tone"
            className="inline-flex rounded-lg border border-[var(--hairline)] bg-[var(--surface)] p-0.5"
          >
            {(['chromatic', 'silver', 'gold'] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                aria-pressed={tone === opt}
                onClick={() => handleToneChange(opt)}
                className={
                  tone === opt
                    ? 'rounded-md bg-[var(--ink)] px-2.5 py-1 text-[11px] font-medium capitalize text-[var(--paper)] transition-colors'
                    : 'rounded-md px-2.5 py-1 text-[11px] font-medium capitalize text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]'
                }
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="lm-strength"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Strength & bend</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {strength.toFixed(2)}
              </span>
            </label>
            <input
              id="lm-strength"
              type="range"
              min={0}
              max={1.5}
              step={0.05}
              value={strength}
              onChange={(e) => setStrength(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="lm-glow"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Halo glow</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {glow.toFixed(2)}
              </span>
            </label>
            <input
              id="lm-glow"
              type="range"
              min={0}
              max={1.5}
              step={0.05}
              value={glow}
              onChange={(e) => setGlow(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="lm-scale"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Shader scale</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {shaderScale.toFixed(2)}x
              </span>
            </label>
            <input
              id="lm-scale"
              type="range"
              min={0.5}
              max={2.2}
              step={0.05}
              value={shaderScale}
              onChange={(e) => setShaderScale(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] dark:accent-white"
            />
          </div>

          <ColorField
            label="Specular tint"
            value={tintColor}
            onChange={setTintColor}
          />

          <div className="flex flex-wrap items-center gap-5 pt-1 sm:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink)]">
              <input
                type="checkbox"
                checked={reflection}
                onChange={(e) => setReflection(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] dark:accent-white"
              />
              Adjacent light reflection
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink)]">
              <input
                type="checkbox"
                checked={cursorReactive}
                onChange={(e) => setCursorReactive(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] dark:accent-white"
              />
              Pointer proximity bend
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Dynamic flowing liquid chrome effect built with the open-source @paper-design/shaders-react LiquidMetal shader (Apache-2.0) and spring-driven pointer proximity bending. Supports thin 2px chrome rings with adjacent light reflection, filled pills, badges, and selectable chrome text in Chromatic, Silver, and Gold tones.',
  dependencies: ['@paper-design/shaders-react', 'motion'],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'children',
      type: 'React.ReactNode',
      description: 'Content placed inside the chrome ring, pill, badge, or selectable text slot.',
    },
    {
      name: 'variant',
      type: "'ring' | 'fill' | 'badge' | 'text'",
      default: "'ring'",
      description:
        'Renders a thin moving liquid chrome ring, solid filled chrome button, compact badge, or selectable HTML chrome text.',
    },
    {
      name: 'tone',
      type: "'chromatic' | 'silver' | 'gold'",
      default: "'chromatic'",
      description:
        'Selects high-contrast prismatic chromatic chrome, pure architectural silver, or molten gold.',
    },
    {
      name: 'tintColor',
      type: 'string',
      description: 'Optional hex tint overriding the tone specular highlight color.',
    },
    {
      name: 'strength',
      type: 'number',
      default: '1',
      description: 'Scales liquid specular distortion and magnetic pointer bend amplitude (0–1.5).',
    },
    {
      name: 'glow',
      type: 'number',
      default: '0.8',
      description: 'Controls outer ambient halo brightness (0–1.5).',
    },
    {
      name: 'shaderScale',
      type: 'number',
      default: '1',
      description: 'Controls flowing specular wave frequency and scale (0.4–2.5).',
    },
    {
      name: 'speed',
      type: 'number',
      default: '0.9',
      description: 'Liquid chrome flow speed multiplier (0–2). Frozen under reduced motion.',
    },
    {
      name: 'ringWidth',
      type: 'number',
      default: '2',
      description: 'Thickness of the chrome ring border in pixels for ring and badge variants.',
    },
    {
      name: 'radius',
      type: 'number',
      default: '999',
      description: 'Corner radius in pixels for non-text variants.',
    },
    {
      name: 'reflection',
      type: 'boolean',
      default: 'true',
      description: 'Enables wandering ambient light reflection and updates CSS custom properties on reflectionTargetRef.',
    },
    {
      name: 'reflectionTargetRef',
      type: 'React.RefObject<HTMLElement | null>',
      description: 'Optional adjacent element ref (such as a dark search input) receiving live wandering light halo variables.',
    },
    {
      name: 'cursorReactive',
      type: 'boolean',
      default: 'true',
      description: 'Enables pointer proximity spring bending and tactile press compression.',
    },
  ],
};
