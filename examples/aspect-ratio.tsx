'use client';

import React, { useMemo, useState } from 'react';
import {
  AspectRatio,
  AspectRatioImage,
} from '@/components/kleos/aspect-ratio';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
import { usePlaygroundCode } from '@/lib/playground';

const SITE_ORIGIN = 'https://kleosui.vercel.app';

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
  {
    name: 'Bloom',
    src: '/images/bloom.jpg',
    alt: 'Delicate botanical flower in soft studio light',
  },
  {
    name: 'Lake',
    src: '/images/lake.jpg',
    alt: 'Still mountain lake surrounded by mist',
  },
  {
    name: 'Peak',
    src: '/images/peak.jpg',
    alt: 'Alpine ridge under clear morning sun',
  },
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

type FitMode = 'cover' | 'contain';

interface AspectRatioConfig {
  ratio: string;
  photoIndex: number;
  objectPosition: string;
  objectFit: FitMode;
  radius: number;
  animate: boolean;
  borderColor: string | null;
}

const DEFAULTS: AspectRatioConfig = {
  ratio: '4/3',
  photoIndex: 0,
  objectPosition: '50% 50%',
  objectFit: 'cover',
  radius: 16,
  animate: true,
  borderColor: null,
};

function buildUsageCode(config: AspectRatioConfig): string {
  const photo = PHOTOS[config.photoIndex] ?? PHOTOS[0];
  const imageUrl = `${SITE_ORIGIN}${photo.src}`;

  const frameProps: string[] = [
    'ratio={ratio}',
    'maxWidth={430}',
    'maxHeight={250}',
    `radius={${config.radius}}`,
  ];
  if (!config.animate) {
    frameProps.push('animate={false}');
  }
  if (config.borderColor) {
    frameProps.push(`borderColor=${JSON.stringify(config.borderColor)}`);
  }

  const imageLines: string[] = [
    `          src=${JSON.stringify(imageUrl)}`,
    `          alt=${JSON.stringify(photo.alt)}`,
    `          objectPosition=${JSON.stringify(config.objectPosition)}`,
  ];
  if (config.objectFit !== DEFAULTS.objectFit) {
    imageLines.push(`          objectFit=${JSON.stringify(config.objectFit)}`);
  }

  return `'use client';

import { useState } from 'react';
import { AspectRatio, AspectRatioImage } from '@/components/kleos/aspect-ratio';

const RATIOS = ['21/9', '16/9', '4/3', '1/1', '3/4', '9/16'] as const;

export function EditorialFrame() {
  const [ratio, setRatio] = useState<string>(${JSON.stringify(config.ratio)});

  return (
    <div className="space-y-3">
      <AspectRatio ${frameProps.join(' ')}>
        <AspectRatioImage
${imageLines.join('\n')}
        />
      </AspectRatio>
      <div className="flex flex-wrap gap-2">
        {RATIOS.map((r) => (
          <button key={r} type="button" onClick={() => setRatio(r)}>
            {r}
          </button>
        ))}
      </div>
    </div>
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const { theme, mounted } = useTheme();
  const [ratio, setRatio] = useState<string>(DEFAULTS.ratio);
  const [photoIndex, setPhotoIndex] = useState<number>(DEFAULTS.photoIndex);
  const [objectPosition, setObjectPosition] = useState<string>(
    DEFAULTS.objectPosition,
  );
  const [objectFit, setObjectFit] = useState<FitMode>(DEFAULTS.objectFit);
  const [radius, setRadius] = useState<number>(DEFAULTS.radius);
  const [animateFrame, setAnimateFrame] = useState<boolean>(DEFAULTS.animate);
  const [borderColor, setBorderColor] = useState<string | null>(
    DEFAULTS.borderColor,
  );

  const code = useMemo(
    () =>
      compact
        ? ''
        : buildUsageCode({
            ratio,
            photoIndex,
            objectPosition,
            objectFit,
            radius,
            animate: animateFrame,
            borderColor,
          }),
    [
      animateFrame,
      borderColor,
      compact,
      objectFit,
      objectPosition,
      photoIndex,
      radius,
      ratio,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  const photo = PHOTOS[photoIndex] ?? PHOTOS[0];
  const isDark = mounted && theme === 'dark';
  const resolvedBorderColor = borderColor ?? (isDark ? '#404040' : '#d4d4d4');

  if (compact) {
    return (
      <div className="flex w-full min-w-0 flex-col items-center justify-center gap-3 px-2 sm:px-4">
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
          className="m-0 inline-flex max-w-full flex-wrap items-center justify-center gap-0.5 rounded-full border border-[var(--hairline)] bg-[var(--surface)]/95 p-0.5 shadow-[0_1px_3px_rgba(0,0,0,0.08)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.4)]"
        >
          {COMPACT_RATIOS.map((opt) => {
            const active = ratio === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                aria-pressed={active}
                onPointerEnter={() => setRatio(opt.value)}
                onClick={() => setRatio(opt.value)}
                className={`cursor-pointer rounded-full px-2.5 py-1 font-mono text-[10.5px] font-medium tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
                  active
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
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

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 sm:gap-6">
      <div className="flex min-h-[280px] w-full min-w-0 items-center justify-center rounded-2xl border border-black/10 bg-neutral-100/80 p-3 dark:border-white/10 dark:bg-neutral-950 sm:min-h-[296px] sm:p-6">
        <AspectRatio
          ratio={ratio}
          maxWidth={430}
          maxHeight={250}
          radius={radius}
          animate={animateFrame}
          borderColor={borderColor ?? undefined}
        >
          <AspectRatioImage
            src={photo.src}
            alt={photo.alt}
            objectPosition={objectPosition}
            objectFit={objectFit}
          />
        </AspectRatio>
      </div>

      <div className="rounded-xl border border-[var(--hairline)] bg-[var(--panel)] p-3.5 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
            Parameters
          </span>
          <span className="rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10.5px] tabular-nums text-[var(--ink-muted)]">
            {ratio.replace('/', ':')}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
          <div
            role="group"
            aria-labelledby="ar-ratio-label"
            className="flex min-w-0 flex-col gap-1.5 sm:col-span-2"
          >
            <span id="ar-ratio-label" className="text-xs text-[var(--ink-muted)]">
              Aspect ratio
            </span>
            <div className="flex flex-wrap gap-1.5">
              {FULL_RATIOS.map((opt) => {
                const active = ratio === opt.value;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRatio(opt.value)}
                    className={`cursor-pointer rounded-full border px-3 py-1 font-mono text-[11px] font-medium tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] ${
                      active
                        ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                        : 'border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--ink)]/25 hover:text-[var(--ink)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-3">
            <div
              role="group"
              aria-labelledby="ar-subject-label"
              className="flex min-w-0 flex-col gap-1.5"
            >
              <span
                id="ar-subject-label"
                className="text-xs text-[var(--ink-muted)]"
              >
                Subject
              </span>
              <div className="flex flex-wrap gap-1.5">
                {PHOTOS.map((item, idx) => {
                  const active = photoIndex === idx;
                  return (
                    <button
                      key={item.name}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPhotoIndex(idx)}
                      className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] ${
                        active
                          ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                          : 'border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--ink)]/25 hover:text-[var(--ink)]'
                      }`}
                    >
                      {item.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              role="group"
              aria-labelledby="ar-fit-label"
              className="flex min-w-0 flex-col gap-1.5"
            >
              <span id="ar-fit-label" className="text-xs text-[var(--ink-muted)]">
                Image fit
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(['cover', 'contain'] as const).map((mode) => {
                  const active = objectFit === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setObjectFit(mode)}
                      className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium capitalize transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] ${
                        active
                          ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                          : 'border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--ink)]/25 hover:text-[var(--ink)]'
                      }`}
                    >
                      {mode}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex min-w-0 flex-col gap-1">
              <label
                htmlFor="ar-radius"
                className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
              >
                <span>Corner radius</span>
                <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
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
                className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
              />
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink)]">
              <input
                type="checkbox"
                checked={animateFrame}
                onChange={(e) => setAnimateFrame(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
              />
              Spring morph
            </label>
          </div>

          <div className="flex min-w-0 flex-col gap-3">
            <div
              role="group"
              aria-labelledby="ar-focal-label"
              className="flex min-w-0 flex-col gap-1.5"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                <span id="ar-focal-label">Focal position</span>
                <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                  {objectPosition}
                </span>
              </div>
              <div className="grid w-32 max-w-full grid-cols-3 gap-1">
                {FOCAL_POINTS.map((pt) => {
                  const active = objectPosition === pt.value;
                  return (
                    <button
                      key={pt.label}
                      type="button"
                      aria-label={`Focal point ${pt.label}`}
                      aria-pressed={active}
                      onClick={() => setObjectPosition(pt.value)}
                      className={`flex h-7 cursor-pointer items-center justify-center rounded-md border font-mono text-[10px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] ${
                        active
                          ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                          : 'border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--ink)]/25 hover:text-[var(--ink)]'
                      }`}
                    >
                      {pt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <ColorField
              label="Frame border"
              value={resolvedBorderColor}
              onChange={setBorderColor}
            />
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
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'ratio',
      type: "number | `${number}/${number}` | `${number}:${number}` | string",
      description:
        'Target aspect ratio (invalid, zero, negative, or NaN values safely fall back to 1).',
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
      description:
        'Optional height cap in pixels so portrait ratios scale down cleanly within bounds.',
    },
    {
      name: 'animate',
      type: 'boolean',
      default: 'true',
      description:
        'Smoothly tweens frame width and height with a spring instead of CSS scale transforms.',
    },
    {
      name: 'spring',
      type: 'AspectRatioSpringConfig',
      description:
        'Optional spring physics overrides (stiffness, damping, mass, bounce, visualDuration).',
    },
    {
      name: 'radius',
      type: 'number',
      default: '16',
      description: 'Corner radius of the clipping frame in pixels.',
    },
    {
      name: 'borderColor',
      type: 'string',
      description:
        'Optional custom CSS/hex border color for the frame (defaults to a monochrome hairline).',
    },
    {
      name: 'AspectRatioImage.src',
      type: 'string',
      description:
        'Image source URL rendered inside AspectRatio without distortion.',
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
      description:
        'CSS object-position focal anchor, smoothly transitioned on change.',
    },
    {
      name: 'AspectRatioImage.objectFit',
      type: "'cover' | 'contain'",
      default: "'cover'",
      description: 'Image fitting strategy inside the animated frame.',
    },
  ],
};
