'use client';

import React, { useMemo, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import {
  THINKING_ORB_STATES,
  ThinkingOrbs,
  type ThinkingOrbState,
} from '@/components/kleos/thinking-orbs';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
import { usePlaygroundCode } from '@/lib/playground';

const STATE_LABELS: Record<ThinkingOrbState, string> = {
  working: 'Working…',
  searching: 'Searching…',
  solving: 'Solving…',
  listening: 'Listening…',
  connecting: 'Connecting…',
  composing: 'Composing…',
  breathing: 'Breathing…',
  weaving: 'Weaving…',
  shaping: 'Shaping…',
};

const STATE_DESCRIPTIONS: Record<ThinkingOrbState, string> = {
  working: 'Sparse twinkling swarm',
  searching: 'Orbiting scanning arcs',
  solving: 'Latitude globe',
  listening: 'Breathing dotted egg',
  connecting: 'Linked orbit paths',
  composing: 'Curling helix',
  breathing: 'Expanding shell',
  weaving: 'Dense twisting dot ribbons',
  shaping: 'Morphing geometry',
};

interface ThinkingOrbsConfig {
  state: ThinkingOrbState;
  label: string;
  variant: 'bare' | 'pill';
  size: number;
  density: number;
  dotSize: number;
  speed: number;
  reach: number;
  color: string | null;
  paused: boolean;
}

const DEFAULTS: ThinkingOrbsConfig = {
  state: 'working',
  label: 'Thinking…',
  variant: 'pill',
  size: 48,
  density: 1,
  dotSize: 1,
  speed: 1,
  reach: 0.65,
  color: null,
  paused: false,
};

function buildUsageCode(config: ThinkingOrbsConfig): string {
  const propLines: string[] = [
    `      state=${JSON.stringify(config.state)}`,
  ];

  const trimmedLabel = config.label.trim();
  if (trimmedLabel) {
    propLines.push(`      label=${JSON.stringify(trimmedLabel)}`);
  }
  if (config.variant !== 'bare') {
    propLines.push(`      variant=${JSON.stringify(config.variant)}`);
  }
  if (config.size !== DEFAULTS.size) {
    propLines.push(`      size={${config.size}}`);
  }
  if (Number(config.density.toFixed(2)) !== DEFAULTS.density) {
    propLines.push(`      density={${Number(config.density.toFixed(2))}}`);
  }
  if (Number(config.dotSize.toFixed(2)) !== DEFAULTS.dotSize) {
    propLines.push(`      dotSize={${Number(config.dotSize.toFixed(2))}}`);
  }
  if (Number(config.speed.toFixed(2)) !== DEFAULTS.speed) {
    propLines.push(`      speed={${Number(config.speed.toFixed(2))}}`);
  }
  if (Number(config.reach.toFixed(2)) !== DEFAULTS.reach) {
    propLines.push(`      reach={${Number(config.reach.toFixed(2))}}`);
  }
  if (config.color) {
    propLines.push(`      color={${JSON.stringify(config.color)}}`);
  }
  if (config.paused) {
    propLines.push('      paused');
  }

  return `'use client';

import { ThinkingOrbs } from '@/components/kleos/thinking-orbs';

export function AssistantStatus() {
  return (
    <ThinkingOrbs
${propLines.join('\n')}
    />
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const { theme, mounted } = useTheme();
  const [compactStateIdx, setCompactStateIdx] = useState(0);

  const [state, setState] = useState<ThinkingOrbState>(DEFAULTS.state);
  const [label, setLabel] = useState(DEFAULTS.label);
  const [variant, setVariant] = useState<'bare' | 'pill'>(DEFAULTS.variant);
  const [size, setSize] = useState(DEFAULTS.size);
  const [density, setDensity] = useState(DEFAULTS.density);
  const [dotSize, setDotSize] = useState(DEFAULTS.dotSize);
  const [speed, setSpeed] = useState(DEFAULTS.speed);
  const [reach, setReach] = useState(DEFAULTS.reach);
  const [color, setColor] = useState<string | null>(DEFAULTS.color);
  const [paused, setPaused] = useState(DEFAULTS.paused);

  const defaultInkHex = mounted && theme === 'dark' ? '#f5f5f5' : '#111111';

  const code = useMemo(
    () =>
      compact
        ? ''
        : buildUsageCode({
            state,
            label,
            variant,
            size,
            density,
            dotSize,
            speed,
            reach,
            color,
            paused,
          }),
    [
      color,
      compact,
      density,
      dotSize,
      label,
      paused,
      reach,
      size,
      speed,
      state,
      variant,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    const compactState = THINKING_ORB_STATES[compactStateIdx];
    const nextCompactState = () =>
      setCompactStateIdx((idx) => (idx + 1) % THINKING_ORB_STATES.length);

    return (
      <div className="flex h-full w-full min-w-0 flex-col items-center justify-center gap-3 px-2 py-2">
        <ThinkingOrbs
          state={compactState}
          label={STATE_LABELS[compactState]}
          variant="pill"
          size={48}
          ariaLabel={`Thinking orb preview: ${compactState}`}
        />
        <button
          type="button"
          onClick={nextCompactState}
          className="rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2.5 py-0.5 font-mono text-[10.5px] text-[var(--ink-muted)] transition-colors hover:border-[var(--ink)]/30 hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
        >
          State: {compactState} · cycle
        </button>
      </div>
    );
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 sm:gap-6">
      <div className="flex min-h-[260px] w-full min-w-0 flex-col items-center justify-center gap-6 rounded-2xl border border-neutral-200 bg-white px-4 py-10 dark:border-neutral-800 dark:bg-neutral-950 sm:min-h-[300px] sm:px-8">
        <ThinkingOrbs
          state={state}
          label={label.trim() || undefined}
          variant={variant}
          size={size}
          density={density}
          dotSize={dotSize}
          speed={speed}
          reach={reach}
          color={color ?? undefined}
          paused={paused}
        />

        <div
          role="group"
          aria-label="Thinking orb states"
          className="flex max-w-[620px] flex-wrap items-center justify-center gap-1.5"
        >
          {THINKING_ORB_STATES.map((item) => {
            const active = state === item;
            return (
              <button
                key={item}
                type="button"
                aria-pressed={active}
                onClick={() => setState(item)}
                className={
                  active
                    ? 'rounded-full border border-neutral-900 bg-neutral-900 px-3 py-1 text-[11.5px] font-medium capitalize text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 dark:border-white dark:bg-white dark:text-neutral-950 dark:focus-visible:ring-white'
                    : 'rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-[11.5px] font-medium capitalize text-neutral-600 transition-colors hover:border-neutral-400 hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400 dark:hover:border-neutral-600 dark:hover:text-white dark:focus-visible:ring-white'
                }
              >
                {item}
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border border-[var(--hairline)] bg-[var(--panel)] p-3.5 sm:p-4">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
              Parameters
            </span>
            <span className="rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10.5px] text-[var(--ink-muted)]">
              {STATE_DESCRIPTIONS[state]}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <div
              role="group"
              aria-label="Orb container style"
              className="inline-flex rounded-lg border border-[var(--hairline)] bg-[var(--surface)] p-0.5"
            >
              {(['pill', 'bare'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={variant === opt}
                  onClick={() => setVariant(opt)}
                  className={
                    variant === opt
                      ? 'rounded-md bg-[var(--ink)] px-2.5 py-1 text-[11px] font-medium capitalize text-[var(--paper)] transition-colors'
                      : 'rounded-md px-2.5 py-1 text-[11px] font-medium capitalize text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]'
                  }
                >
                  {opt}
                </button>
              ))}
            </div>

            <button
              type="button"
              aria-pressed={paused}
              onClick={() => setPaused((p) => !p)}
              className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-[11px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)]/30"
            >
              {paused ? (
                <Play className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Pause className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{paused ? 'Resume' : 'Pause'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="text-xs font-medium text-[var(--ink-muted)]">
              Status label
            </span>
            <input
              type="text"
              maxLength={24}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Thinking…"
              className="h-8 w-full min-w-0 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] outline-none transition-colors focus:border-[var(--ink)] focus:ring-2 focus:ring-[var(--ink)]/15"
            />
          </label>

          <ColorField
            label="Particle ink"
            value={color ?? defaultInkHex}
            onChange={setColor}
          />

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="to-size"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Orb size</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {size}px
              </span>
            </label>
            <input
              id="to-size"
              type="range"
              min={32}
              max={160}
              step={4}
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="to-speed"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Motion speed</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {speed.toFixed(2)}x
              </span>
            </label>
            <input
              id="to-speed"
              type="range"
              min={0.25}
              max={2.2}
              step={0.05}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="to-density"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Dot density</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {Math.round(density * 100)}%
              </span>
            </label>
            <input
              id="to-density"
              type="range"
              min={0.45}
              max={1.7}
              step={0.05}
              value={density}
              onChange={(e) => setDensity(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="to-dot-size"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Dot size</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {dotSize.toFixed(2)}x
              </span>
            </label>
            <input
              id="to-dot-size"
              type="range"
              min={0.6}
              max={1.8}
              step={0.05}
              value={dotSize}
              onChange={(e) => setDotSize(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1 sm:col-span-2">
            <label
              htmlFor="to-reach"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Cursor attraction & bend</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {reach.toFixed(2)}
              </span>
            </label>
            <input
              id="to-reach"
              type="range"
              min={0}
              max={1.4}
              step={0.05}
              value={reach}
              onChange={(e) => setReach(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] dark:accent-white"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Depth-shaded monochrome 3D particle orbs that smoothly morph across nine distinct procedural formations—working, searching, solving, listening, connecting, composing, breathing, weaving, and shaping—with cursor attraction, HiDPI canvas rendering, and optional shimmering status text.',
  dependencies: [],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'state',
      type: "'working' | 'searching' | 'solving' | 'listening' | 'connecting' | 'composing' | 'breathing' | 'weaving' | 'shaping'",
      default: "'working'",
      description: 'Active 3D procedural particle formation; changing states morphs particles smoothly.',
    },
    {
      name: 'label',
      type: 'string',
      description: 'Optional status copy displayed alongside the orb (for example, "Thinking…").',
    },
    {
      name: 'variant',
      type: "'bare' | 'pill'",
      default: "'bare'",
      description: 'Renders either the standalone orb (+ inline text) or a subtle dark/light rounded pill.',
    },
    {
      name: 'size',
      type: 'number',
      default: '48',
      description: 'Orb canvas diameter in CSS pixels (24–220).',
    },
    {
      name: 'density',
      type: 'number',
      default: '1',
      description: 'Particle count multiplier (0.4–1.8).',
    },
    {
      name: 'dotSize',
      type: 'number',
      default: '1',
      description: 'Base particle dot radius scale (0.5–2).',
    },
    {
      name: 'speed',
      type: 'number',
      default: '1',
      description: 'Animation playback speed multiplier (0.2–2.5).',
    },
    {
      name: 'reach',
      type: 'number',
      default: '0.65',
      description: 'Strength of 3D cursor attraction and bend when hovering near the orb (0–1.5).',
    },
    {
      name: 'color',
      type: 'string',
      description: 'Optional custom hex color for particles. Defaults to adaptive monochrome theme ink.',
    },
    {
      name: 'shimmer',
      type: 'boolean',
      default: 'true',
      description: 'Animates a subtle light sweep across the optional label text.',
    },
    {
      name: 'interactive',
      type: 'boolean',
      default: 'true',
      description: 'Enables pointer attraction and 3D bend.',
    },
    {
      name: 'paused',
      type: 'boolean',
      default: 'false',
      description: 'Pauses the animation loop while holding the current frame.',
    },
    {
      name: 'ariaLabel',
      type: 'string',
      description: 'Accessible status label announced by assistive technology.',
    },
  ],
};
