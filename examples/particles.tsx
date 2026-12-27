'use client';

import React, { useMemo, useState } from 'react';
import {
  Particles,
  type ParticleShape,
} from '@/components/kleos/particles';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
import { usePlaygroundCode } from '@/lib/playground';

const SHAPE_OPTIONS: readonly { value: ParticleShape; label: string }[] = [
  { value: 'flower', label: 'Flower' },
  { value: 'circle', label: 'Circle' },
  { value: 'rounded-square', label: 'Rounded Square' },
  { value: 'star', label: 'Star' },
];

interface DemoConfig {
  shape: ParticleShape;
  inkColor: string | null;
  density: number;
  reach: number;
  force: number;
  grain: number;
}

const DEFAULTS: DemoConfig = {
  shape: 'flower',
  inkColor: null,
  density: 420,
  reach: 92,
  force: 1,
  grain: 0.45,
};

function buildUsageCode(config: DemoConfig): string {
  const colorsProp = config.inkColor
    ? `\n        colors={[${JSON.stringify(config.inkColor)}]}`
    : '';

  return `'use client';

import { useState } from 'react';
import { Particles, type ParticleShape } from '@/components/kleos/particles';

export function ParticleSculpture() {
  const [shape, setShape] = useState<ParticleShape>(${JSON.stringify(config.shape)});

  return (
    <div className="h-[260px] w-full max-w-[360px]">
      <Particles
        shape={shape}
        onShapeChange={setShape}
        density={${config.density}}
        reach={${config.reach}}
        force={${Number(config.force.toFixed(1))}}
        grain={${Number(config.grain.toFixed(2))}}${colorsProp}
      />
    </div>
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const { theme } = useTheme();
  const [shape, setShape] = useState<ParticleShape>(DEFAULTS.shape);
  const [inkColor, setInkColor] = useState<string | null>(DEFAULTS.inkColor);
  const [density, setDensity] = useState(DEFAULTS.density);
  const [reach, setReach] = useState(DEFAULTS.reach);
  const [force, setForce] = useState(DEFAULTS.force);
  const [grain, setGrain] = useState(DEFAULTS.grain);

  const defaultInkHex = theme === 'dark' ? '#ffffff' : '#0a0a0a';
  const resolvedInkHex = inkColor ?? defaultInkHex;

  const customColors = useMemo(
    () => (inkColor ? [inkColor] : undefined),
    [inkColor],
  );

  const code = useMemo(
    () =>
      buildUsageCode({
        shape,
        inkColor,
        density,
        reach,
        force,
        grain,
      }),
    [density, force, grain, inkColor, reach, shape],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    return (
      <div className="flex h-[212px] w-full max-w-[300px] items-center justify-center">
        <Particles
          defaultShape="flower"
          density={320}
          reach={78}
          force={1}
          grain={0.45}
        />
      </div>
    );
  }

  const activeShapeLabel =
    SHAPE_OPTIONS.find((s) => s.value === shape)?.label ?? 'Flower';

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      <div className="flex min-h-[280px] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-black/[0.08] bg-neutral-50 px-3 py-5 sm:min-h-[310px] sm:px-6 dark:border-white/[0.1] dark:bg-black">
        <div className="h-[224px] w-full max-w-[380px] sm:h-[248px]">
          <Particles
            shape={shape}
            onShapeChange={setShape}
            density={density}
            reach={reach}
            force={force}
            grain={grain}
            colors={customColors}
          />
        </div>
        <span className="text-center font-mono text-[10.5px] tracking-[0.02em] text-neutral-500 dark:text-neutral-400">
          {activeShapeLabel} · Move pointer to repel, click or press Space to morph
        </span>
      </div>

      <div className="rounded-xl border border-black/[0.08] bg-white p-4 dark:border-white/[0.1] dark:bg-neutral-950">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[11px] font-medium tracking-[0.08em] text-neutral-500 uppercase dark:text-neutral-400">
            Parameters
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-xs text-neutral-600 dark:text-neutral-300">
              Shape
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {SHAPE_OPTIONS.map((opt) => {
                const active = shape === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setShape(opt.value)}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 dark:focus-visible:ring-white ${
                      active
                        ? 'border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-black'
                        : 'border-black/[0.1] bg-white text-neutral-700 hover:bg-neutral-100 dark:border-white/[0.12] dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sm:col-span-2">
            <ColorField
              label="Particle ink"
              value={resolvedInkHex}
              onChange={setInkColor}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="pt-density"
              className="flex justify-between text-xs text-neutral-600 dark:text-neutral-300"
            >
              <span>Density</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-950 dark:text-neutral-100">
                {density} dots
              </span>
            </label>
            <input
              id="pt-density"
              type="range"
              min={160}
              max={680}
              step={20}
              value={density}
              onChange={(e) => setDensity(Number(e.target.value))}
              className="accent-neutral-950 dark:accent-white"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="pt-reach"
              className="flex justify-between text-xs text-neutral-600 dark:text-neutral-300"
            >
              <span>Pointer reach</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-950 dark:text-neutral-100">
                {reach}px
              </span>
            </label>
            <input
              id="pt-reach"
              type="range"
              min={40}
              max={160}
              step={4}
              value={reach}
              onChange={(e) => setReach(Number(e.target.value))}
              className="accent-neutral-950 dark:accent-white"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="pt-force"
              className="flex justify-between text-xs text-neutral-600 dark:text-neutral-300"
            >
              <span>Force</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-950 dark:text-neutral-100">
                {force.toFixed(1)}x
              </span>
            </label>
            <input
              id="pt-force"
              type="range"
              min={0.4}
              max={2.2}
              step={0.1}
              value={force}
              onChange={(e) => setForce(Number(e.target.value))}
              className="accent-neutral-950 dark:accent-white"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="pt-grain"
              className="flex justify-between text-xs text-neutral-600 dark:text-neutral-300"
            >
              <span>Optical grain</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-950 dark:text-neutral-100">
                {Math.round(grain * 100)}%
              </span>
            </label>
            <input
              id="pt-grain"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={grain}
              onChange={(e) => setGrain(Number(e.target.value))}
              className="accent-neutral-950 dark:accent-white"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Responsive HiDPI particle field whose dots elongate with velocity, dodge the pointer, and ripple via shockwave into flower, circle, rounded square, and star forms.',
  dependencies: [],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'shape',
      type: "'flower' | 'circle' | 'rounded-square' | 'star'",
      description: 'Controlled target formation shape.',
    },
    {
      name: 'defaultShape',
      type: "'flower' | 'circle' | 'rounded-square' | 'star'",
      default: "'flower'",
      description: 'Initial formation shape when uncontrolled.',
    },
    {
      name: 'shapes',
      type: 'readonly ParticleShape[]',
      default: "['flower', 'circle', 'rounded-square', 'star']",
      description: 'Ordered sequence cycled through on click, tap, or keyboard activation.',
    },
    {
      name: 'onShapeChange',
      type: '(shape: ParticleShape) => void',
      description: 'Callback invoked whenever the formation advances to the next shape.',
    },
    {
      name: 'density',
      type: 'number',
      default: '420',
      description: 'Number of rendered dots (clamped between 80 and 900).',
    },
    {
      name: 'reach',
      type: 'number',
      default: '92',
      description: 'Pointer repulsion radius in CSS pixels.',
    },
    {
      name: 'force',
      type: 'number',
      default: '1',
      description: 'Pointer repulsion and click shockwave impulse multiplier.',
    },
    {
      name: 'grain',
      type: 'number',
      default: '0.45',
      description: 'Dot radius variation and opacity grain from 0 to 1.',
    },
    {
      name: 'colors',
      type: 'readonly string[]',
      description: 'Optional custom color palette (defaults to theme-aware monochrome ink).',
    },
    {
      name: 'width',
      type: 'number',
      description: 'Optional fixed width in CSS pixels (fills container by default).',
    },
    {
      name: 'height',
      type: 'number',
      description: 'Optional fixed height in CSS pixels (fills container by default).',
    },
    {
      name: 'disabled',
      type: 'boolean',
      default: 'false',
      description: 'Disables pointer repulsion and shape cycling.',
    },
  ],
};
