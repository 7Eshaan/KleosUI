'use client';

import React, { useState } from 'react';
import {
  AspectRatio,
  AspectRatioImage,
} from '@/components/kleos/aspect-ratio';

const COMPACT_RATIOS = [
  { label: '16:9', value: '16/9' },
  { label: '4:3', value: '4/3' },
  { label: '1:1', value: '1/1' },
  { label: '3:4', value: '3/4' },
] as const;

const FULL_RATIOS = [
  { label: '21:9', value: '21/9' },
  { label: '16:9', value: '16/9' },
  { label: '4:3', value: '4/3' },
  { label: '1:1', value: '1/1' },
  { label: '3:4', value: '3/4' },
  { label: '9:16', value: '9/16' },
] as const;

const PHOTOS = [
  { name: 'Bloom', src: '/images/bloom.jpg', alt: 'Delicate botanical flower in soft studio light' },
  { name: 'Lake', src: '/images/lake.jpg', alt: 'Still mountain lake surrounded by mist' },
  { name: 'Peak', src: '/images/peak.jpg', alt: 'Alpine ridge under clear morning sun' },
] as const;

const FOCAL_POINTS = [
  { label: 'TL', value: '20% 20%' },
  { label: 'T', value: '50% 15%' },
  { label: 'TR', value: '80% 20%' },
  { label: 'L', value: '15% 50%' },
  { label: 'C', value: '50% 50%' },
  { label: 'R', value: '85% 50%' },
  { label: 'BL', value: '20% 80%' },
  { label: 'B', value: '50% 85%' },
  { label: 'BR', value: '80% 80%' },
] as const;

const DEFAULTS = {
  ratio: '4/3',
  photoIndex: 0,
  objectPosition: '50% 50%',
  radius: 16,
};

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [ratio, setRatio] = useState<string>(DEFAULTS.ratio);
  const [photoIndex, setPhotoIndex] = useState<number>(DEFAULTS.photoIndex);
  const [objectPosition, setObjectPosition] = useState<string>(
    DEFAULTS.objectPosition,
  );
  const [radius, setRadius] = useState<number>(DEFAULTS.radius);

  const photo = PHOTOS[photoIndex] ?? PHOTOS[0];

  if (compact) {
    return (
      <div className="flex w-full flex-col items-center justify-center gap-3 px-4">
        <AspectRatio
          ratio={ratio}
          maxWidth={256}
          maxHeight={154}
          radius={14}
        >
          <AspectRatioImage
            src="/images/bloom.jpg"
            alt="Delicate botanical flower framed in responsive aspect ratio"
            objectPosition="50% 50%"
          />
        </AspectRatio>

        <fieldset
          aria-label="Aspect ratio presets"
          className="m-0 inline-flex items-center gap-0.5 rounded-full border border-black/[0.08] bg-white/90 p-0.5 shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
        >
          {COMPACT_RATIOS.map((opt) => {
            const active = ratio === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                aria-pressed={active}
                onClick={() => setRatio(opt.value)}
                className={`cursor-pointer rounded-full px-2.5 py-1 font-mono text-[10.5px] font-medium tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                  active
                    ? 'bg-[#1D4ED8] text-white'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </fieldset>
      </div>
    );
  }

  const reset = () => {
    setRatio(DEFAULTS.ratio);
    setPhotoIndex(DEFAULTS.photoIndex);
    setObjectPosition(DEFAULTS.objectPosition);
    setRadius(DEFAULTS.radius);
  };

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex min-h-[296px] w-full items-center justify-center rounded-2xl border border-black/[0.06] bg-[#F5F4F0] p-6">
        <AspectRatio
          ratio={ratio}
          maxWidth={430}
          maxHeight={250}
          radius={radius}
        >
          <AspectRatioImage
            src={photo.src}
            alt={photo.alt}
            objectPosition={objectPosition}
          />
        </AspectRatio>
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

        <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-xs text-neutral-600">Aspect ratio</span>
            <div className="flex flex-wrap gap-1.5">
              {FULL_RATIOS.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  aria-pressed={ratio === opt.value}
                  onClick={() => setRatio(opt.value)}
                  className={`cursor-pointer rounded-full border px-3 py-1 font-mono text-[11px] font-medium tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                    ratio === opt.value
                      ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                      : 'border-black/[0.08] bg-white text-neutral-700 hover:bg-neutral-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs text-neutral-600">Subject</span>
            <div className="flex flex-wrap gap-1.5">
              {PHOTOS.map((item, idx) => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => setPhotoIndex(idx)}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                    photoIndex === idx
                      ? 'border-neutral-900 bg-neutral-900 text-white'
                      : 'border-black/[0.08] bg-white text-neutral-700 hover:bg-neutral-50'
                  }`}
                >
                  {item.name}
                </button>
              ))}
            </div>

            <div className="mt-2 flex flex-col gap-1">
              <label
                htmlFor="ar-radius"
                className="flex justify-between text-xs text-neutral-600"
              >
                <span>Corner radius</span>
                <span className="font-mono text-[11px] tabular-nums text-neutral-900">
                  {radius}px
                </span>
              </label>
              <input
                id="ar-radius"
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

          <div className="flex flex-col gap-1.5">
            <span className="flex justify-between text-xs text-neutral-600">
              <span>Focal position</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900">
                {objectPosition}
              </span>
            </span>
            <div className="grid w-32 grid-cols-3 gap-1">
              {FOCAL_POINTS.map((pt) => {
                const active = objectPosition === pt.value;
                return (
                  <button
                    key={pt.label}
                    type="button"
                    aria-label={`Focal point ${pt.label}`}
                    aria-pressed={active}
                    onClick={() => setObjectPosition(pt.value)}
                    className={`flex h-7 cursor-pointer items-center justify-center rounded-md border font-mono text-[10px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                      active
                        ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                        : 'border-black/[0.08] bg-white text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    {pt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Change the shape of a frame without stretching its contents. Pick a focal point to keep your subject in view.',
  dependencies: ['motion'],
  usage: `'use client';

import { useState } from 'react';
import { AspectRatio, AspectRatioImage } from '@/components/kleos/aspect-ratio';

export function EditorialFrame() {
  const [ratio, setRatio] = useState<'16/9' | '4/3' | '1/1'>('4/3');

  return (
    <div className="space-y-3">
      <AspectRatio ratio={ratio} maxWidth={480} maxHeight={320} radius={16}>
        <AspectRatioImage
          src="/photos/botanical-study.jpg"
          alt="Botanical composition"
          objectPosition="50% 40%"
        />
      </AspectRatio>
      <div className="flex gap-2">
        {(['16/9', '4/3', '1/1'] as const).map((r) => (
          <button key={r} onClick={() => setRatio(r)}>
            {r}
          </button>
        ))}
      </div>
    </div>
  );
}`,
  props: [
    {
      name: 'ratio',
      type: "number | `${number}/${number}` | `${number}:${number}` | string",
      description: 'Target aspect ratio (invalid, zero, negative, or NaN values safely fall back to 1).',
    },
    {
      name: 'maxWidth',
      type: 'number | string',
      default: "'100%'",
      description: 'Maximum width bound for the frame.',
    },
    {
      name: 'maxHeight',
      type: 'number',
      description: 'Optional height cap in pixels so portrait ratios scale down cleanly within bounds.',
    },
    {
      name: 'animate',
      type: 'boolean',
      default: 'true',
      description: 'Smoothly tweens frame width and height with a spring instead of CSS scale transforms.',
    },
    {
      name: 'spring',
      type: 'AspectRatioSpringConfig',
      description: 'Optional spring physics overrides (stiffness, damping, mass, bounce, visualDuration).',
    },
    {
      name: 'radius',
      type: 'number',
      default: '16',
      description: 'Corner radius of the clipping frame in pixels.',
    },
    {
      name: 'AspectRatioImage.src',
      type: 'string',
      description: 'Image source URL rendered inside AspectRatio without distortion.',
    },
    {
      name: 'AspectRatioImage.alt',
      type: 'string',
      description: 'Accessible image description.',
    },
    {
      name: 'AspectRatioImage.objectPosition',
      type: 'string',
      default: "'50% 50%'",
      description: 'CSS object-position focal anchor, smoothly transitioned on change.',
    },
    {
      name: 'AspectRatioImage.objectFit',
      type: "'cover' | 'contain'",
      default: "'cover'",
      description: 'Image fitting strategy inside the animated frame.',
    },
  ],
};
