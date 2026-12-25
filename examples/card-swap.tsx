'use client';

import React, { useState } from 'react';
import { CardSwap, type CardSwapItem } from '@/components/kleos/card-swap';

const DECK_ITEMS: CardSwapItem[] = [
  {
    id: 'dune',
    src: '/images/dune.jpg',
    alt: 'Vivid orange desert dunes glowing at golden hour',
    label: 'Erg Chebbi',
  },
  {
    id: 'coast',
    src: '/images/coast.jpg',
    alt: 'Mediterranean coastline and turquoise bay',
    label: 'Amalfi',
  },
  {
    id: 'peak',
    src: '/images/peak.jpg',
    alt: 'Alpine mountain crest under crisp sky',
    label: 'Dolomites',
  },
  {
    id: 'lake',
    src: '/images/lake.jpg',
    alt: 'Calm alpine lake mirroring surrounding hills',
    label: 'Lake Como',
  },
];

const DEFAULTS = {
  autoplay: 0,
  tilt: 5.5,
  offsetX: 14,
  offsetY: -10,
  framePadding: 6,
};

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [index, setIndex] = useState(0);
  const [autoplay, setAutoplay] = useState(DEFAULTS.autoplay);
  const [tilt, setTilt] = useState(DEFAULTS.tilt);
  const [offsetX, setOffsetX] = useState(DEFAULTS.offsetX);
  const [offsetY, setOffsetY] = useState(DEFAULTS.offsetY);
  const [framePadding, setFramePadding] = useState(DEFAULTS.framePadding);

  if (compact) {
    return (
      <div className="flex w-full items-center justify-center">
        <CardSwap
          items={DECK_ITEMS}
          width={180}
          height={170}
          offsetX={14}
          offsetY={-10}
          tilt={5.5}
          framePadding={6}
        />
      </div>
    );
  }

  const reset = () => {
    setIndex(0);
    setAutoplay(DEFAULTS.autoplay);
    setTilt(DEFAULTS.tilt);
    setOffsetX(DEFAULTS.offsetX);
    setOffsetY(DEFAULTS.offsetY);
    setFramePadding(DEFAULTS.framePadding);
  };

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex min-h-[290px] w-full items-center justify-center rounded-2xl border border-black/[0.06] bg-[#F5F1E8] px-6 py-8">
        <CardSwap
          items={DECK_ITEMS}
          activeIndex={index}
          onIndexChange={setIndex}
          width={220}
          height={208}
          autoplay={autoplay}
          tilt={tilt}
          offsetX={offsetX}
          offsetY={offsetY}
          framePadding={framePadding}
        />
      </div>

      <div className="rounded-xl border border-black/[0.08] bg-white/75 p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium tracking-[0.08em] text-neutral-500 uppercase">
              Parameters
            </span>
            <span className="rounded-full bg-neutral-100 px-2 py-0.5 font-mono text-[10.5px] tabular-nums text-neutral-600">
              {index + 1} / {DECK_ITEMS.length}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setIndex((i) => (i - 1 + DECK_ITEMS.length) % DECK_ITEMS.length)
              }
              className="cursor-pointer rounded-md border border-black/[0.08] bg-white px-2 py-1 text-[11px] font-medium text-neutral-700 hover:bg-neutral-50 outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              Prev
            </button>
            <button
              type="button"
              onClick={() => setIndex((i) => (i + 1) % DECK_ITEMS.length)}
              className="cursor-pointer rounded-md border border-black/[0.08] bg-white px-2 py-1 text-[11px] font-medium text-neutral-700 hover:bg-neutral-50 outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              Next
            </button>
            <button
              type="button"
              onClick={reset}
              className="cursor-pointer rounded-md px-2 py-1 text-[11px] font-medium text-[#1D4ED8] transition-colors hover:bg-[#1D4ED8]/8 outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              Reset
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-xs text-neutral-600">Autoplay</span>
            <div className="flex items-center gap-1.5">
              {[0, 3, 5].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setAutoplay(sec)}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                    autoplay === sec
                      ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                      : 'border-black/[0.08] bg-white text-neutral-700 hover:bg-neutral-50'
                  }`}
                >
                  {sec === 0 ? 'Off' : `${sec}s`}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="cs-tilt"
              className="flex justify-between text-xs text-neutral-600"
            >
              <span>Fan tilt</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900">
                {tilt.toFixed(1)}°
              </span>
            </label>
            <input
              id="cs-tilt"
              type="range"
              min={0}
              max={10}
              step={0.5}
              value={tilt}
              onChange={(e) => setTilt(Number(e.target.value))}
              className="accent-[#1D4ED8]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="cs-frame"
              className="flex justify-between text-xs text-neutral-600"
            >
              <span>Paper frame</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900">
                {framePadding}px
              </span>
            </label>
            <input
              id="cs-frame"
              type="range"
              min={0}
              max={12}
              step={1}
              value={framePadding}
              onChange={(e) => setFramePadding(Number(e.target.value))}
              className="accent-[#1D4ED8]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="cs-offset-x"
              className="flex justify-between text-xs text-neutral-600"
            >
              <span>Peek X</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900">
                {offsetX}px
              </span>
            </label>
            <input
              id="cs-offset-x"
              type="range"
              min={4}
              max={24}
              step={1}
              value={offsetX}
              onChange={(e) => setOffsetX(Number(e.target.value))}
              className="accent-[#1D4ED8]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="cs-offset-y"
              className="flex justify-between text-xs text-neutral-600"
            >
              <span>Peek Y</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900">
                {offsetY}px
              </span>
            </label>
            <input
              id="cs-offset-y"
              type="range"
              min={-20}
              max={0}
              step={1}
              value={offsetY}
              onChange={(e) => setOffsetY(Number(e.target.value))}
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
    'Tap or flick the top photo to send it to the back of the deck. Autoplay pauses while you interact.',
  dependencies: ['motion'],
  usage: `import { CardSwap } from '@/components/kleos/card-swap';

const photos = [
  { id: '1', src: '/photos/dunes.jpg', alt: 'Desert dunes', label: 'Erg Chebbi' },
  { id: '2', src: '/photos/coast.jpg', alt: 'Coastal bay', label: 'Amalfi' },
  { id: '3', src: '/photos/peaks.jpg', alt: 'Alpine peaks', label: 'Dolomites' },
];

export function PhotoDeck() {
  return <CardSwap items={photos} width={220} height={208} autoplay={4} />;
}`,
  props: [
    {
      name: 'items',
      type: 'CardSwapItem[]',
      description: 'Deck cards with src, alt, optional id, and optional floating location label.',
    },
    {
      name: 'activeIndex',
      type: 'number',
      description: 'Controlled index of the frontmost card.',
    },
    {
      name: 'defaultIndex',
      type: 'number',
      default: '0',
      description: 'Initial front card index in uncontrolled mode.',
    },
    {
      name: 'onIndexChange',
      type: '(index: number) => void',
      description: 'Callback fired whenever the deck cycles to a new front card.',
    },
    {
      name: 'width',
      type: 'number',
      default: '186',
      description: 'Front card width in pixels before responsive scaling.',
    },
    {
      name: 'height',
      type: 'number',
      default: '176',
      description: 'Front card height in pixels before responsive scaling.',
    },
    {
      name: 'maxVisible',
      type: 'number',
      default: '4',
      description: 'Maximum number of stacked cards rendered in depth.',
    },
    {
      name: 'autoplay',
      type: 'number',
      default: '0',
      description: 'Auto-advance interval in seconds (0 disables; pauses on hover, focus, drag, hidden tab, or reduced motion).',
    },
    {
      name: 'tilt',
      type: 'number',
      default: '5.5',
      description: 'Rotation fan step in degrees per back layer.',
    },
    {
      name: 'offsetX',
      type: 'number',
      default: '14',
      description: 'Horizontal peek offset per back layer in pixels.',
    },
    {
      name: 'offsetY',
      type: 'number',
      default: '-10',
      description: 'Vertical peek offset per back layer in pixels.',
    },
    {
      name: 'framePadding',
      type: 'number',
      default: '6',
      description: 'White inset paper frame padding around each photo in pixels.',
    },
    {
      name: 'draggable',
      type: 'boolean',
      default: 'true',
      description: 'Enables horizontal drag-and-fling gestures on the front card.',
    },
  ],
};
