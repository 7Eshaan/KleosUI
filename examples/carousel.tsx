'use client';

import React, { useMemo, useState } from 'react';
import { Carousel } from '@/components/kleos/carousel';
import { usePlaygroundCode } from '@/lib/playground';

const SITE_IMAGE_BASE = 'https://kleosui.vercel.app/images';

interface EditorialSlide {
  readonly id: string;
  readonly file: string;
  readonly alt: string;
  readonly title: string;
  readonly region: string;
  readonly coords: string;
}

const SLIDES: readonly EditorialSlide[] = [
  {
    id: 'coast',
    file: 'coast.jpg',
    alt: 'Turquoise Mediterranean coastline curving beneath sun-warmed cliffs',
    title: 'Amalfi Coast',
    region: 'Tyrrhenian Sea, Italy',
    coords: '40.63° N',
  },
  {
    id: 'dune',
    file: 'dune.jpg',
    alt: 'Sculpted golden desert sand dunes glowing at dusk',
    title: 'Erg Chebbi',
    region: 'Sahara, Morocco',
    coords: '31.14° N',
  },
  {
    id: 'peak',
    file: 'peak.jpg',
    alt: 'Alpine limestone crest rising above crisp morning air',
    title: 'Tre Cime',
    region: 'Dolomites, Italy',
    coords: '46.61° N',
  },
  {
    id: 'lake',
    file: 'lake.jpg',
    alt: 'Still glacial alpine lake reflecting surrounding mountain walls',
    title: 'Lago di Braies',
    region: 'South Tyrol, Italy',
    coords: '46.69° N',
  },
  {
    id: 'forest',
    file: 'forest.jpg',
    alt: 'Tall evergreen conifer canopy bathed in slanted morning light',
    title: 'Schwarzwald',
    region: 'Black Forest, Germany',
    coords: '48.27° N',
  },
];

const INTERVAL_OPTIONS = [
  { label: '3s', ms: 3000 },
  { label: '4.5s', ms: 4500 },
  { label: '6s', ms: 6000 },
] as const;

interface UsageConfig {
  slideSize: number;
  gap: number;
  autoplay: boolean;
  interval: number;
  showArrows: boolean;
  showPagination: boolean;
}

const DEFAULTS: UsageConfig = {
  slideSize: 0.78,
  gap: 14,
  autoplay: false,
  interval: 4500,
  showArrows: true,
  showPagination: true,
};

function buildUsageCode(cfg: UsageConfig): string {
  const slidesLiteral = SLIDES.map(
    (s) =>
      `  {\n    id: '${s.id}',\n    src: '${SITE_IMAGE_BASE}/${s.file}',\n    alt: '${s.alt}',\n    title: '${s.title}',\n    region: '${s.region}',\n  },`,
  ).join('\n');

  const props: string[] = [
    `      label="Editorial destinations"`,
    `      index={index}`,
    `      onIndexChange={setIndex}`,
  ];
  if (cfg.slideSize !== DEFAULTS.slideSize) {
    props.push(`      slideSize={${cfg.slideSize}}`);
  }
  if (cfg.gap !== DEFAULTS.gap) {
    props.push(`      gap={${cfg.gap}}`);
  }
  if (cfg.autoplay) {
    props.push(`      autoplay`);
    if (cfg.interval !== DEFAULTS.interval) {
      props.push(`      interval={${cfg.interval}}`);
    }
  }
  if (!cfg.showArrows) {
    props.push(`      showArrows={false}`);
  }
  if (!cfg.showPagination) {
    props.push(`      showPagination={false}`);
  }
  props.push(
    `      slideLabel={(i, total) => \`\${SLIDES[i]?.title ?? 'Slide'} (\${i + 1} of \${total})\`}`,
  );

  return `'use client';

import { useState } from 'react';
import { Carousel } from '@/components/kleos/carousel';

const SLIDES = [
${slidesLiteral}
];

export function EditorialCarousel() {
  const [index, setIndex] = useState(0);

  return (
    <Carousel
${props.join('\n')}
    >
      {SLIDES.map((slide, idx) => (
        <figure
          key={slide.id}
          className="relative aspect-[16/10] w-full overflow-hidden bg-neutral-900"
        >
          <img
            src={slide.src}
            alt={slide.alt}
            draggable={false}
            className="h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/75 via-black/30 to-transparent"
          />
          <figcaption className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-white">
            <div className="min-w-0">
              <p className="font-serif text-xl leading-tight">{slide.title}</p>
              <p className="text-xs text-white/75">{slide.region}</p>
            </div>
            <span className="shrink-0 font-mono text-[11px] tabular-nums text-white/75">
              {String(idx + 1).padStart(2, '0')} / {String(SLIDES.length).padStart(2, '0')}
            </span>
          </figcaption>
        </figure>
      ))}
    </Carousel>
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [index, setIndex] = useState<number>(0);
  const [slideSize, setSlideSize] = useState<number>(DEFAULTS.slideSize);
  const [gap, setGap] = useState<number>(DEFAULTS.gap);
  const [autoplay, setAutoplay] = useState<boolean>(DEFAULTS.autoplay);
  const [interval, setIntervalMs] = useState<number>(DEFAULTS.interval);
  const [showArrows, setShowArrows] = useState<boolean>(DEFAULTS.showArrows);
  const [showPagination, setShowPagination] = useState<boolean>(
    DEFAULTS.showPagination,
  );

  const code = useMemo(
    () =>
      buildUsageCode({
        slideSize,
        gap,
        autoplay,
        interval,
        showArrows,
        showPagination,
      }),
    [slideSize, gap, autoplay, interval, showArrows, showPagination],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    return (
      <div className="flex w-full max-w-[304px] items-center justify-center">
        <Carousel
          label="Editorial destinations preview"
          defaultIndex={0}
          slideSize={0.76}
          gap={10}
          showArrows={false}
          showPagination
          slideLabel={(i, total) =>
            `${SLIDES[i]?.title ?? 'Slide'} (${i + 1} of ${total})`
          }
        >
          {SLIDES.map((slide, idx) => (
            <figure
              key={slide.id}
              className="relative h-[142px] w-full overflow-hidden bg-[#1e1e1b]"
            >
              <img
                src={`/images/${slide.file}`}
                alt={slide.alt}
                draggable={false}
                className="pointer-events-none h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 via-black/28 to-transparent"
              />
              <figcaption className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 px-3 pb-2.5 text-white">
                <div className="min-w-0">
                  <p className="truncate font-serif text-[16px] leading-tight">
                    {slide.title}
                  </p>
                  <p className="truncate text-[10.5px] text-white/75">
                    {slide.region}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-[10px] tabular-nums text-white/75">
                  {String(idx + 1).padStart(2, '0')}
                </span>
              </figcaption>
            </figure>
          ))}
        </Carousel>
      </div>
    );
  }

  const activeSlide = SLIDES[index] ?? SLIDES[0];

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      <div className="flex w-full min-w-0 flex-col items-center gap-3 rounded-2xl border border-[#171715]/8 bg-[#f4f1ea]/80 px-2 py-5 sm:px-5 sm:py-7 dark:border-white/10 dark:bg-[#141412]">
        <div className="w-full max-w-[600px] min-w-0">
          <Carousel
            label="Editorial destinations"
            index={index}
            onIndexChange={setIndex}
            slideSize={slideSize}
            gap={gap}
            autoplay={autoplay}
            interval={interval}
            showArrows={showArrows}
            showPagination={showPagination}
            slideLabel={(i, total) =>
              `${SLIDES[i]?.title ?? 'Slide'} (${i + 1} of ${total})`
            }
          >
            {SLIDES.map((slide, idx) => (
              <figure
                key={slide.id}
                className="relative aspect-[16/10] min-h-[150px] w-full overflow-hidden bg-[#1e1e1b]"
              >
                <img
                  src={`/images/${slide.file}`}
                  alt={slide.alt}
                  draggable={false}
                  className="pointer-events-none h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/78 via-black/32 to-transparent"
                />
                <figcaption className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3 sm:p-4 text-white">
                  <div className="min-w-0">
                    <p className="truncate font-serif text-[19px] leading-tight sm:text-[24px]">
                      {slide.title}
                    </p>
                    <p className="truncate text-[11px] text-white/78 sm:text-xs">
                      {slide.region} · {slide.coords}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-white/20 bg-black/40 px-2 py-0.5 font-mono text-[10.5px] tabular-nums text-white/88 backdrop-blur-sm">
                    {String(idx + 1).padStart(2, '0')} /{' '}
                    {String(SLIDES.length).padStart(2, '0')}
                  </span>
                </figcaption>
              </figure>
            ))}
          </Carousel>
        </div>

        {/* Live current index & quick jump bar */}
        <div className="flex w-full max-w-[600px] flex-wrap items-center justify-between gap-2 px-1">
          <span className="font-mono text-[11px] tabular-nums text-[#5c5b56] dark:text-[#9c9b93]">
            Index {index + 1} / {SLIDES.length} · {activeSlide.title}
          </span>
          <div className="flex flex-wrap items-center gap-1">
            {SLIDES.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                aria-pressed={index === idx}
                onClick={() => setIndex(idx)}
                className={`cursor-pointer rounded-md border px-2 py-0.5 font-mono text-[10.5px] tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5] dark:focus-visible:outline-[#6b82ff] ${
                  index === idx
                    ? 'border-[#171715] bg-[#171715] text-white dark:border-[#f5f4ef] dark:bg-[#f5f4ef] dark:text-[#171715]'
                    : 'border-[#171715]/10 bg-white/85 text-[#5c5b56] hover:text-[#171715] dark:border-white/12 dark:bg-[#1f1f1c] dark:text-[#a8a7a0] dark:hover:text-white'
                }`}
              >
                {String(idx + 1).padStart(2, '0')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Responsive customization controls (works cleanly down to 220px width) */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#171715]/10 bg-white/80 p-3.5 sm:grid-cols-2 sm:p-4 dark:border-white/10 dark:bg-[#191917]/90">
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="car-slide-size"
              className="text-[11px] font-medium tracking-[0.06em] text-[#5c5b56] uppercase dark:text-[#9e9d95]"
            >
              Slide Size
            </label>
            <span className="font-mono text-[11px] tabular-nums text-[#171715] dark:text-[#f5f4ef]">
              {Math.round(slideSize * 100)}%
            </span>
          </div>
          <input
            id="car-slide-size"
            type="range"
            min={0.6}
            max={0.92}
            step={0.02}
            value={slideSize}
            onChange={(e) => setSlideSize(Number(e.target.value))}
            className="w-full accent-[#243df5] dark:accent-[#6b82ff]"
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="car-gap"
              className="text-[11px] font-medium tracking-[0.06em] text-[#5c5b56] uppercase dark:text-[#9e9d95]"
            >
              Slide Gap
            </label>
            <span className="font-mono text-[11px] tabular-nums text-[#171715] dark:text-[#f5f4ef]">
              {gap}px
            </span>
          </div>
          <input
            id="car-gap"
            type="range"
            min={6}
            max={28}
            step={2}
            value={gap}
            onChange={(e) => setGap(Number(e.target.value))}
            className="w-full accent-[#243df5] dark:accent-[#6b82ff]"
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[#5c5b56] uppercase dark:text-[#9e9d95]">
            Autoplay
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-pressed={!autoplay}
              onClick={() => setAutoplay(false)}
              className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5] dark:focus-visible:outline-[#6b82ff] ${
                !autoplay
                  ? 'border-[#243df5] bg-[#243df5] text-white dark:border-[#5b72ff] dark:bg-[#5b72ff]'
                  : 'border-[#171715]/10 bg-white text-[#171715]/80 hover:border-[#171715]/25 dark:border-white/12 dark:bg-[#22221f] dark:text-[#e6e5df]'
              }`}
            >
              Off
            </button>
            {INTERVAL_OPTIONS.map((opt) => {
              const active = autoplay && interval === opt.ms;
              return (
                <button
                  key={opt.ms}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setAutoplay(true);
                    setIntervalMs(opt.ms);
                  }}
                  className={`cursor-pointer rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5] dark:focus-visible:outline-[#6b82ff] ${
                    active
                      ? 'border-[#243df5] bg-[#243df5] text-white dark:border-[#5b72ff] dark:bg-[#5b72ff]'
                      : 'border-[#171715]/10 bg-white text-[#171715]/80 hover:border-[#171715]/25 dark:border-white/12 dark:bg-[#22221f] dark:text-[#e6e5df]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[#5c5b56] uppercase dark:text-[#9e9d95]">
            Chrome
          </span>
          <div className="flex flex-wrap gap-x-4 gap-y-2 pt-0.5 text-xs text-[#171715]/85 dark:text-[#e6e5df]">
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={showArrows}
                onChange={(e) => setShowArrows(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#243df5] dark:accent-[#6b82ff]"
              />
              Arrows
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={showPagination}
                onChange={(e) => setShowPagination(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#243df5] dark:accent-[#6b82ff]"
              />
              Worm pagination
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Centered editorial carousel with scaled, dimmed flanking slides, drag-coupled worm pagination, axis-locked flick, trackpad swipe, and accessible autoplay.',
  dependencies: ['motion', 'lucide-react'],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'children',
      type: 'ReactNode',
      description: 'Arbitrary React slide elements rendered sequentially in the track.',
    },
    {
      name: 'label',
      type: 'string',
      default: "'Featured carousel'",
      description: 'Accessible region name announced for the carousel.',
    },
    {
      name: 'index',
      type: 'number',
      description: 'Controlled active slide index.',
    },
    {
      name: 'defaultIndex',
      type: 'number',
      default: '0',
      description: 'Initial active slide index in uncontrolled mode.',
    },
    {
      name: 'onIndexChange',
      type: '(index: number) => void',
      description: 'Callback fired whenever the active slide changes.',
    },
    {
      name: 'slideSize',
      type: 'number',
      default: '0.78',
      description:
        'Active slide width as a fraction of viewport width (0.45–1), or pixel width when > 1.',
    },
    {
      name: 'gap',
      type: 'number',
      default: '14',
      description: 'Horizontal gap between adjacent slides in pixels.',
    },
    {
      name: 'slideLabel',
      type: '(index: number, total: number) => string',
      default: '(i, total) => `Slide ${i + 1} of ${total}`',
      description: 'Generates accessible names for slides, dots, and manual live announcements.',
    },
    {
      name: 'autoplay',
      type: 'boolean',
      default: 'false',
      description:
        'Automatically advances slides; pauses on hover, focus, drag, hidden tab, or offscreen, and disables under reduced motion.',
    },
    {
      name: 'interval',
      type: 'number',
      default: '4500',
      description: 'Autoplay interval in milliseconds (minimum 1500ms).',
    },
    {
      name: 'showArrows',
      type: 'boolean',
      default: 'true',
      description: 'Displays floating previous and next arrow buttons.',
    },
    {
      name: 'showPagination',
      type: 'boolean',
      default: 'true',
      description: 'Displays drag-coupled worm/pill pagination indicators.',
    },
    {
      name: 'showPlayPause',
      type: 'boolean',
      default: 'true',
      description: 'Displays the play/pause progress toggle when autoplay is enabled.',
    },
  ],
};
