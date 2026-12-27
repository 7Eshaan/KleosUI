'use client';

import React, { useMemo, useState } from 'react';
import {
  Particles,
  type ParticleShape,
} from '@/components/kleos/particles';
import { usePlaygroundCode } from '@/lib/playground';

interface PalettePreset {
  readonly id: string;
  readonly name: string;
  readonly swatch: string;
  readonly colors?: readonly string[];
}

const PALETTE_PRESETS: readonly PalettePreset[] = [
  {
    id: 'periwinkle',
    name: 'Periwinkle',
    swatch: '#4F6BFF',
  },
  {
    id: 'azure',
    name: 'Electric Azure',
    swatch: '#0EA5E9',
    colors: ['#0284C7', '#0EA5E9', '#38BDF8', '#60A5FA', '#818CF8'],
  },
  {
    id: 'iris',
    name: 'Violet Iris',
    swatch: '#7C3AED',
    colors: ['#4338CA', '#6366F1', '#7C3AED', '#A78BFA', '#C084FC'],
  },
  {
    id: 'mint',
    name: 'Cobalt Mint',
    swatch: '#14B8A6',
    colors: ['#0D9488', '#14B8A6', '#2DD4BF', '#3B82F6', '#60A5FA'],
  },
];

const SHAPE_OPTIONS: readonly { value: ParticleShape; label: string }[] = [
  { value: 'flower', label: 'Flower' },
  { value: 'circle', label: 'Circle' },
  { value: 'rounded-square', label: 'Rounded Square' },
  { value: 'star', label: 'Star' },
];

interface DemoConfig {
  shape: ParticleShape;
  paletteId: string;
  density: number;
  reach: number;
  force: number;
  grain: number;
}

const DEFAULTS: DemoConfig = {
  shape: 'flower',
  paletteId: 'periwinkle',
  density: 420,
  reach: 92,
  force: 1,
  grain: 0.45,
};

function buildUsageCode(config: DemoConfig): string {
  const preset = PALETTE_PRESETS.find((p) => p.id === config.paletteId);
  const colorsProp = preset?.colors
    ? `\n        colors={${JSON.stringify(preset.colors)}}`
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
  const [shape, setShape] = useState<ParticleShape>(DEFAULTS.shape);
  const [paletteId, setPaletteId] = useState(DEFAULTS.paletteId);
  const [density, setDensity] = useState(DEFAULTS.density);
  const [reach, setReach] = useState(DEFAULTS.reach);
  const [force, setForce] = useState(DEFAULTS.force);
  const [grain, setGrain] = useState(DEFAULTS.grain);

  const code = useMemo(
    () =>
      buildUsageCode({
        shape,
        paletteId,
        density,
        reach,
        force,
        grain,
      }),
    [density, force, grain, paletteId, reach, shape],
  );

  usePlaygroundCode(compact ? null : code);

  const activePalette = PALETTE_PRESETS.find((p) => p.id === paletteId);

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
      <div className="flex min-h-[280px] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-[#243DF5]/[0.1] bg-[#EEF1FA] px-3 py-5 sm:min-h-[310px] sm:px-6 dark:border-white/[0.08] dark:bg-slate-950/90">
        <div className="h-[224px] w-full max-w-[380px] sm:h-[248px]">
          <Particles
            shape={shape}
            onShapeChange={setShape}
            density={density}
            reach={reach}
            force={force}
            grain={grain}
            colors={activePalette?.colors}
          />
        </div>
        <span className="text-center font-mono text-[10.5px] tracking-[0.02em] text-neutral-500 dark:text-slate-400">
          {activeShapeLabel} · Move pointer to repel, click or press Space to morph
        </span>
      </div>

      <div className="rounded-xl border border-black/[0.08] bg-white/80 p-4 dark:border-white/[0.1] dark:bg-slate-900/75">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[11px] font-medium tracking-[0.08em] text-neutral-500 uppercase dark:text-slate-400">
            Parameters
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-xs text-neutral-600 dark:text-slate-300">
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
                    className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#243df5] ${
                      active
                        ? 'border-[#243df5] bg-[#243df5] text-white'
                        : 'border-black/[0.09] bg-white text-neutral-700 hover:bg-neutral-50 dark:border-white/[0.12] dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-xs text-neutral-600 dark:text-slate-300">
              Palette
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {PALETTE_PRESETS.map((preset) => {
                const active = paletteId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPaletteId(preset.id)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#243df5] ${
                      active
                        ? 'border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-slate-950'
                        : 'border-black/[0.09] bg-white text-neutral-700 hover:bg-neutral-50 dark:border-white/[0.12] dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-full border border-black/15"
                      style={{ backgroundColor: preset.swatch }}
                    />
                    {preset.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="pt-density"
              className="flex justify-between text-xs text-neutral-600 dark:text-slate-300"
            >
              <span>Density</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900 dark:text-slate-100">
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
              className="accent-[#243df5]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="pt-reach"
              className="flex justify-between text-xs text-neutral-600 dark:text-slate-300"
            >
              <span>Pointer reach</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900 dark:text-slate-100">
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
              className="accent-[#243df5]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="pt-force"
              className="flex justify-between text-xs text-neutral-600 dark:text-slate-300"
            >
              <span>Force</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900 dark:text-slate-100">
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
              className="accent-[#243df5]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="pt-grain"
              className="flex justify-between text-xs text-neutral-600 dark:text-slate-300"
            >
              <span>Optical grain</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900 dark:text-slate-100">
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
              className="accent-[#243df5]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Responsive HiDPI particle field whose luminous dots elongate with velocity, dodge the pointer, and ripple via shockwave into flower, circle, rounded square, and star forms.',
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
      description: 'Dot radius variation and luminous opacity grain from 0 to 1.',
    },
    {
      name: 'colors',
      type: 'readonly string[]',
      description: 'Optional custom color palette (defaults to theme-aware cobalt and periwinkle).',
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
