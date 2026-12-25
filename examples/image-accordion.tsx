'use client';

import React, { useState } from 'react';
import {
  ImageAccordion,
  type ImageAccordionItem,
} from '@/components/kleos/image-accordion';

const GALLERY_ITEMS: ImageAccordionItem[] = [
  {
    src: '/images/peak.jpg',
    alt: 'Alpine mountain peak rising into morning light',
    caption: 'Dolomites',
  },
  {
    src: '/images/coast.jpg',
    alt: 'Mediterranean coastline and turquoise coves',
    caption: 'Amalfi',
  },
  {
    src: '/images/dune.jpg',
    alt: 'Wind-sculpted golden desert sand dunes',
    caption: 'Erg Chebbi',
  },
  {
    src: '/images/forest.jpg',
    alt: 'Deep evergreen forest bathed in dappled light',
    caption: 'Black Forest',
  },
];

const DEFAULTS = {
  expansion: 3.8,
  reach: 0.45,
  gap: 8,
  bounce: 0.18,
  radius: 16,
};

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [selected, setSelected] = useState(0);
  const [expansion, setExpansion] = useState(DEFAULTS.expansion);
  const [reach, setReach] = useState(DEFAULTS.reach);
  const [gap, setGap] = useState(DEFAULTS.gap);
  const [bounce, setBounce] = useState(DEFAULTS.bounce);
  const [radius, setRadius] = useState(DEFAULTS.radius);

  if (compact) {
    return (
      <div className="flex w-full items-center justify-center">
        <div className="w-[86%] max-w-[310px]">
          <ImageAccordion
            items={GALLERY_ITEMS}
            defaultValue={0}
            height={190}
            expansion={3.8}
            reach={0.45}
            gap={6}
            bounce={0.18}
            radius={14}
          />
        </div>
      </div>
    );
  }

  const reset = () => {
    setSelected(0);
    setExpansion(DEFAULTS.expansion);
    setReach(DEFAULTS.reach);
    setGap(DEFAULTS.gap);
    setBounce(DEFAULTS.bounce);
    setRadius(DEFAULTS.radius);
  };

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex w-full items-center justify-center py-2">
        <div className="w-full max-w-[540px]">
          <ImageAccordion
            items={GALLERY_ITEMS}
            value={selected}
            onValueChange={setSelected}
            height={300}
            expansion={expansion}
            reach={reach}
            gap={gap}
            bounce={bounce}
            radius={radius}
          />
        </div>
      </div>

      <div className="rounded-xl border border-black/[0.08] bg-white/75 p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[11px] font-medium tracking-[0.08em] text-neutral-500 uppercase">
            Parameters
          </span>
          <button
            type="button"
            onClick={reset}
            className="cursor-pointer rounded-md px-2 py-1 text-[11px] font-medium text-[#1D4ED8] transition-colors hover:bg-[#1D4ED8]/8 outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            Reset
          </button>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <label
              htmlFor="ia-expansion"
              className="flex justify-between text-xs text-neutral-600"
            >
              <span>Expansion</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900">
                {expansion.toFixed(1)}x
              </span>
            </label>
            <input
              id="ia-expansion"
              type="range"
              min={1.6}
              max={6}
              step={0.1}
              value={expansion}
              onChange={(e) => setExpansion(Number(e.target.value))}
              className="accent-[#1D4ED8]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="ia-reach"
              className="flex justify-between text-xs text-neutral-600"
            >
              <span>Neighbor reach</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900">
                {reach.toFixed(2)}
              </span>
            </label>
            <input
              id="ia-reach"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={reach}
              onChange={(e) => setReach(Number(e.target.value))}
              className="accent-[#1D4ED8]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="ia-gap"
              className="flex justify-between text-xs text-neutral-600"
            >
              <span>Gap</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900">
                {gap}px
              </span>
            </label>
            <input
              id="ia-gap"
              type="range"
              min={0}
              max={20}
              step={1}
              value={gap}
              onChange={(e) => setGap(Number(e.target.value))}
              className="accent-[#1D4ED8]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="ia-bounce"
              className="flex justify-between text-xs text-neutral-600"
            >
              <span>Bounce</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900">
                {bounce.toFixed(2)}
              </span>
            </label>
            <input
              id="ia-bounce"
              type="range"
              min={0}
              max={0.5}
              step={0.02}
              value={bounce}
              onChange={(e) => setBounce(Number(e.target.value))}
              className="accent-[#1D4ED8]"
            />
          </div>

          <div className="flex flex-col gap-1 sm:col-span-2">
            <label
              htmlFor="ia-radius"
              className="flex justify-between text-xs text-neutral-600"
            >
              <span>Corner radius</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900">
                {radius}px
              </span>
            </label>
            <input
              id="ia-radius"
              type="range"
              min={0}
              max={28}
              step={1}
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
              className="accent-[#1D4ED8]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Expand one photo at a time with a hover, tap, or arrow key. Adjust how much space the neighboring images keep.',
  dependencies: ['motion'],
  usage: `import { ImageAccordion } from '@/components/kleos/image-accordion';

const slides = [
  { src: '/photos/alpine-peak.jpg', alt: 'Alpine ridge', caption: 'Dolomites' },
  { src: '/photos/mediterranean.jpg', alt: 'Coastal cliffs', caption: 'Amalfi' },
  { src: '/photos/desert-dunes.jpg', alt: 'Sand dunes', caption: 'Sahara' },
  { src: '/photos/pine-forest.jpg', alt: 'Evergreen canopy', caption: 'Schwarzwald' },
];

export function PhotoStrip() {
  return (
    <ImageAccordion
      items={slides}
      defaultValue={0}
      expansion={3.8}
      reach={0.45}
      gap={8}
      height={300}
    />
  );
}`,
  props: [
    {
      name: 'items',
      type: 'ImageAccordionItem[]',
      description:
        'Array of image entries with src, alt, optional caption, and optional objectPosition.',
    },
    {
      name: 'value',
      type: 'number',
      description: 'Controlled index of the persistently selected panel.',
    },
    {
      name: 'defaultValue',
      type: 'number',
      default: '0',
      description: 'Initial selected panel index in uncontrolled mode.',
    },
    {
      name: 'onValueChange',
      type: '(index: number) => void',
      description: 'Callback fired when a panel is selected via click, tap, or keyboard.',
    },
    {
      name: 'expansion',
      type: 'number',
      default: '3.8',
      description: 'Flex weight of the active panel relative to base weight 1.',
    },
    {
      name: 'reach',
      type: 'number',
      default: '0.45',
      description: 'Neighbor influence falloff from 0 (none) to 1 (broad swell).',
    },
    {
      name: 'gap',
      type: 'number',
      default: '8',
      description: 'Horizontal gap between strips in pixels.',
    },
    {
      name: 'bounce',
      type: 'number',
      default: '0.18',
      description: 'Spring bounce coefficient from 0 to 0.6.',
    },
    {
      name: 'duration',
      type: 'number',
      default: '0.52',
      description: 'Visual spring settle duration in seconds.',
    },
    {
      name: 'radius',
      type: 'number',
      default: '16',
      description: 'Corner radius of each panel in pixels.',
    },
    {
      name: 'height',
      type: 'number | string',
      default: '280',
      description: 'Fixed or CSS height of the accordion container.',
    },
    {
      name: 'captionVisibility',
      type: "'active' | 'always' | 'never'",
      default: "'active'",
      description: 'Controls whether captions appear only on the expanded panel, always, or never.',
    },
    {
      name: 'ariaLabel',
      type: 'string',
      default: "'Interactive image accordion'",
      description: 'Accessible label for the tablist container.',
    },
  ],
};
