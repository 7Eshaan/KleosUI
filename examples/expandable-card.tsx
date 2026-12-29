'use client';

import React, { useMemo, useState } from 'react';
import { Bookmark, Compass, MapPin, Mountain, Sunrise } from 'lucide-react';
import {
  ExpandableCard,
  type ExpandableCardSpring,
} from '@/components/kleos/expandable-card';
import { ColorField } from '@/components/site/color-field';
import { usePlaygroundCode } from '@/lib/playground';

const SITE_IMAGE_BASE = 'https://kleosui.vercel.app/images';

type SpringKey = 'editorial' | 'snappy' | 'gentle';

const SPRING_PRESETS: Record<
  SpringKey,
  { label: string; config: ExpandableCardSpring }
> = {
  editorial: {
    label: 'Editorial',
    config: { stiffness: 340, damping: 31, mass: 0.88 },
  },
  snappy: {
    label: 'Snappy',
    config: { stiffness: 440, damping: 34, mass: 0.78 },
  },
  gentle: {
    label: 'Gentle',
    config: { stiffness: 230, damping: 27, mass: 1.0 },
  },
};

const CARD_ASPECTS = ['16/10', '4/3', '3/2', '1/1'] as const;
const EXPANDED_ASPECTS = ['21/9', '16/9', '16/10'] as const;

interface UsageConfig {
  mediaAspect: string;
  expandedMediaAspect: string;
  radius: number;
  backdropBlur: number;
  springKey: SpringKey;
  enableDetails: boolean;
  closeOnEscape: boolean;
  closeOnOutsideClick: boolean;
  statusColor: string | null;
}

const DEFAULTS: UsageConfig = {
  mediaAspect: '16/10',
  expandedMediaAspect: '16/9',
  radius: 20,
  backdropBlur: 10,
  springKey: 'editorial',
  enableDetails: true,
  closeOnEscape: true,
  closeOnOutsideClick: true,
  statusColor: null,
};

function buildUsageCode(cfg: UsageConfig): string {
  const springConfig = SPRING_PRESETS[cfg.springKey].config;
  const extraProps: string[] = [];

  if (cfg.statusColor) {
    extraProps.push(`      statusColor=${JSON.stringify(cfg.statusColor)}`);
  }
  if (cfg.mediaAspect !== DEFAULTS.mediaAspect) {
    extraProps.push(`      mediaAspect="${cfg.mediaAspect}"`);
  }
  if (cfg.expandedMediaAspect !== DEFAULTS.expandedMediaAspect) {
    extraProps.push(`      expandedMediaAspect="${cfg.expandedMediaAspect}"`);
  }
  if (cfg.radius !== DEFAULTS.radius) {
    extraProps.push(`      radius={${cfg.radius}}`);
  }
  if (cfg.backdropBlur !== DEFAULTS.backdropBlur) {
    extraProps.push(`      backdropBlur={${cfg.backdropBlur}}`);
  }
  if (cfg.springKey !== DEFAULTS.springKey) {
    extraProps.push(
      `      spring={{ stiffness: ${springConfig.stiffness}, damping: ${springConfig.damping}, mass: ${springConfig.mass} }}`,
    );
  }
  if (!cfg.closeOnEscape) {
    extraProps.push(`      closeOnEscape={false}`);
  }
  if (!cfg.closeOnOutsideClick) {
    extraProps.push(`      closeOnOutsideClick={false}`);
  }

  const extraBlock = extraProps.length > 0 ? `\n${extraProps.join('\n')}` : '';

  const detailsBlock = cfg.enableDetails
    ? `
      details={
        <div className="space-y-4 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
          <p>
            Before the first gondola stirs in Val Pusteria, glacial meltwater holds
            the limestone wall of Croda del Becco like brushed glass. A narrow larch
            footpath loops the shore through cedar mist and quiet boathouse timber.
          </p>
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-black/8 bg-black/[0.03] p-3 text-center dark:border-white/10 dark:bg-white/[0.04]">
            <div>
              <div className="text-[11px] text-neutral-600 dark:text-neutral-400">Elevation</div>
              <div className="font-mono text-xs font-medium text-neutral-900 dark:text-neutral-100">1,496 m</div>
            </div>
            <div>
              <div className="text-[11px] text-neutral-600 dark:text-neutral-400">Loop</div>
              <div className="font-mono text-xs font-medium text-neutral-900 dark:text-neutral-100">3.8 km</div>
            </div>
            <div>
              <div className="text-[11px] text-neutral-600 dark:text-neutral-400">First Light</div>
              <div className="font-mono text-xs font-medium text-neutral-900 dark:text-neutral-100">05:42 CET</div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <img
              src="${SITE_IMAGE_BASE}/peak.jpg"
              alt="Limestone ridge rising above morning cloud"
              className="aspect-[4/3] w-full rounded-xl object-cover"
            />
            <img
              src="${SITE_IMAGE_BASE}/forest.jpg"
              alt="Alpine conifers along the eastern shoreline trail"
              className="aspect-[4/3] w-full rounded-xl object-cover"
            />
          </div>
        </div>
      }`
    : '';

  return `'use client';

import { useState } from 'react';
import { Bookmark, MapPin } from 'lucide-react';
import { ExpandableCard } from '@/components/kleos/expandable-card';

export function AlpineJournalCard() {
  const [saved, setSaved] = useState(false);

  return (
    <ExpandableCard
      className="max-w-sm"
      media={{
        src: '${SITE_IMAGE_BASE}/lake.jpg',
        alt: 'Calm emerald alpine lake mirroring pale limestone peaks at dawn',
        objectPosition: '50% 45%',
      }}
      title="Stillness at Lago di Braies"
      description="First light across the glacial basin, quiet timber boathouses, and the eastern larch loop."
      status={saved ? 'Saved to journal' : '6 min read'}
      avatar={
        <img
          src="${SITE_IMAGE_BASE}/ines.jpg"
          alt="Ines Moreau"
          className="h-6 w-6 rounded-full object-cover ring-1 ring-black/10 dark:ring-white/15"
        />
      }
      meta={
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3 w-3 shrink-0" />
          Dolomites, Italy · 1,496 m
        </span>
      }
      action={
        <button
          type="button"
          aria-pressed={saved}
          aria-label={saved ? 'Remove bookmark' : 'Bookmark journal entry'}
          onClick={() => setSaved((prev) => !prev)}
          className={\`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border backdrop-blur-md transition-colors \${
            saved
              ? 'border-white bg-white text-neutral-950'
              : 'border-white/25 bg-black/50 text-white hover:bg-black/70'
          }\`}
        >
          <Bookmark className={\`h-3.5 w-3.5 \${saved ? 'fill-current' : ''}\`} />
        </button>
      }${extraBlock}${detailsBlock}
    />
  );
}`;
}

function JournalDetails({ imageBase }: { imageBase: string }) {
  return (
    <div className="space-y-4">
      <p className="text-[14px] leading-[1.7] text-neutral-700 dark:text-neutral-300">
        Before the first shuttle turns up from Val Pusteria, glacial meltwater
        holds the pale dolomite face of Croda del Becco like brushed glass. A
        narrow larch footpath traces the eastern coves past weathered boathouse
        timbers and cedar mist rising off the reeds.
      </p>

      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-black/10 bg-neutral-100 p-3 dark:border-white/10 dark:bg-white/[0.04]">
        <div className="flex flex-col items-center gap-0.5 text-center">
          <Mountain
            className="h-3.5 w-3.5 text-neutral-600 dark:text-neutral-400"
            aria-hidden="true"
          />
          <span className="text-[10.5px] text-neutral-600 dark:text-neutral-400">
            Elevation
          </span>
          <span className="font-mono text-[12px] font-medium tabular-nums text-neutral-950 dark:text-white">
            1,496 m
          </span>
        </div>
        <div className="flex flex-col items-center gap-0.5 text-center">
          <Compass
            className="h-3.5 w-3.5 text-neutral-600 dark:text-neutral-400"
            aria-hidden="true"
          />
          <span className="text-[10.5px] text-neutral-600 dark:text-neutral-400">
            Shore Loop
          </span>
          <span className="font-mono text-[12px] font-medium tabular-nums text-neutral-950 dark:text-white">
            3.8 km
          </span>
        </div>
        <div className="flex flex-col items-center gap-0.5 text-center">
          <Sunrise
            className="h-3.5 w-3.5 text-neutral-600 dark:text-neutral-400"
            aria-hidden="true"
          />
          <span className="text-[10.5px] text-neutral-600 dark:text-neutral-400">
            First Light
          </span>
          <span className="font-mono text-[12px] font-medium tabular-nums text-neutral-950 dark:text-white">
            05:42 CET
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <figure className="overflow-hidden rounded-xl border border-black/10 bg-neutral-100 dark:border-white/10 dark:bg-neutral-900">
          <img
            src={`${imageBase}/peak.jpg`}
            alt="Limestone peaks catching first alpine light above mist"
            className="aspect-[4/3] w-full object-cover"
          />
          <figcaption className="px-2.5 py-1.5 font-mono text-[10.5px] text-neutral-600 dark:text-neutral-400">
            01 · Croda del Becco
          </figcaption>
        </figure>
        <figure className="overflow-hidden rounded-xl border border-black/10 bg-neutral-100 dark:border-white/10 dark:bg-neutral-900">
          <img
            src={`${imageBase}/forest.jpg`}
            alt="Evergreen larch canopy bordering the eastern lake trail"
            className="aspect-[4/3] w-full object-cover"
          />
          <figcaption className="px-2.5 py-1.5 font-mono text-[10.5px] text-neutral-600 dark:text-neutral-400">
            02 · Larch Trail
          </figcaption>
        </figure>
      </div>

      <p className="font-mono text-[11px] tracking-[0.02em] text-neutral-600 dark:text-neutral-400">
        46.6943° N, 12.0854° E · Field Dispatch No. 14 · Shot on 35mm
      </p>
    </div>
  );
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [saved, setSaved] = useState<boolean>(false);
  const [open, setOpen] = useState<boolean>(false);
  const [mediaAspect, setMediaAspect] = useState<string>(DEFAULTS.mediaAspect);
  const [expandedMediaAspect, setExpandedMediaAspect] = useState<string>(
    DEFAULTS.expandedMediaAspect,
  );
  const [radius, setRadius] = useState<number>(DEFAULTS.radius);
  const [backdropBlur, setBackdropBlur] = useState<number>(
    DEFAULTS.backdropBlur,
  );
  const [springKey, setSpringKey] = useState<SpringKey>(DEFAULTS.springKey);
  const [enableDetails, setEnableDetails] = useState<boolean>(
    DEFAULTS.enableDetails,
  );
  const [closeOnEscape, setCloseOnEscape] = useState<boolean>(
    DEFAULTS.closeOnEscape,
  );
  const [closeOnOutsideClick, setCloseOnOutsideClick] = useState<boolean>(
    DEFAULTS.closeOnOutsideClick,
  );
  const [statusColor, setStatusColor] = useState<string | null>(
    DEFAULTS.statusColor,
  );

  const code = useMemo(
    () =>
      compact
        ? ''
        : buildUsageCode({
            mediaAspect,
            expandedMediaAspect,
            radius,
            backdropBlur,
            springKey,
            enableDetails,
            closeOnEscape,
            closeOnOutsideClick,
            statusColor,
          }),
    [
      backdropBlur,
      closeOnEscape,
      closeOnOutsideClick,
      compact,
      enableDetails,
      expandedMediaAspect,
      mediaAspect,
      radius,
      springKey,
      statusColor,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  const bookmarkButton = (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? 'Remove bookmark' : 'Bookmark journal entry'}
      onClick={() => setSaved((prev) => !prev)}
      className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border backdrop-blur-md transition-[background-color,border-color,color,transform] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:focus-visible:outline-white ${
        saved
          ? 'border-white bg-white text-neutral-950 shadow-xs'
          : 'border-white/25 bg-black/50 text-white hover:bg-black/70'
      }`}
    >
      <Bookmark
        className={`h-3.5 w-3.5 transition-transform ${saved ? 'scale-105 fill-current' : ''}`}
        aria-hidden="true"
      />
    </button>
  );

  if (compact) {
    return (
      <div className="group/journal flex w-full max-w-[272px] items-center justify-center transition-transform duration-300 hover:scale-[1.04] motion-reduce:transition-none">
        <ExpandableCard
          media={{
            src: '/images/lake.jpg',
            alt: 'Calm emerald alpine lake mirroring pale limestone peaks at dawn',
            objectPosition: '50% 45%',
          }}
          mediaAspect="24/10"
          expandedMediaAspect="16/9"
          radius={16}
          title={
            <span className="text-[16px] leading-snug font-medium tracking-[-0.02em]">
              Stillness at Lago di Braies
              <span className="block max-h-0 overflow-hidden text-xs font-normal text-ink-muted opacity-0 transition-[max-height,opacity] duration-300 group-hover/journal:max-h-6 group-hover/journal:opacity-100 motion-reduce:transition-none">
                A morning on the water in South Tyrol.
              </span>
            </span>
          }
          status={saved ? 'Saved to journal' : '6 min read'}
          avatar={
            <img
              src="/images/ines.jpg"
              alt="Ines Moreau"
              className="h-5 w-5 rounded-full object-cover ring-1 ring-black/10 dark:ring-white/15"
            />
          }
          meta={
            <span className="inline-flex items-center gap-1 text-[11.5px]">
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              Dolomites · 1,496 m
            </span>
          }
          action={bookmarkButton}
          details={<JournalDetails imageBase="/images" />}
        />
      </div>
    );
  }

  const activeSpring = SPRING_PRESETS[springKey];

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      <div className="flex w-full min-w-0 flex-col items-center justify-center gap-3.5 rounded-2xl border border-black/10 bg-neutral-100/80 px-3 py-7 sm:px-6 sm:py-10 dark:border-white/10 dark:bg-neutral-950">
        <div className="w-full max-w-[336px] min-w-0">
          <ExpandableCard
            open={enableDetails ? open : undefined}
            onOpenChange={setOpen}
            media={{
              src: '/images/lake.jpg',
              alt: 'Calm emerald alpine lake mirroring pale limestone peaks at dawn',
              objectPosition: '50% 45%',
            }}
            mediaAspect={mediaAspect}
            expandedMediaAspect={expandedMediaAspect}
            radius={radius}
            backdropBlur={backdropBlur}
            spring={activeSpring.config}
            closeOnEscape={closeOnEscape}
            closeOnOutsideClick={closeOnOutsideClick}
            title="Stillness at Lago di Braies"
            description="First light across the glacial basin, quiet timber boathouses, and the eastern larch loop."
            status={saved ? 'Saved to journal' : '6 min read'}
            statusColor={statusColor ?? undefined}
            avatar={
              <img
                src="/images/ines.jpg"
                alt="Ines Moreau"
                className="h-6 w-6 rounded-full object-cover ring-1 ring-black/10 dark:ring-white/15"
              />
            }
            meta={
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                Dolomites, Italy · 1,496 m
              </span>
            }
            action={bookmarkButton}
            details={
              enableDetails ? <JournalDetails imageBase="/images" /> : undefined
            }
          />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono text-[11px] text-neutral-600 dark:text-neutral-400">
          <span>
            Modal: {enableDetails ? (open ? 'expanded' : 'collapsed') : 'disabled'}
          </span>
          <span aria-hidden="true">·</span>
          <span>Bookmark: {saved ? 'saved' : 'unsaved'}</span>
        </div>
      </div>

      {/* Responsive customization controls (works cleanly down to 220px width) */}
      <div data-customize="">
        <h3>Customize</h3>
        <div data-settings="">
          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted)] uppercase">
              Card Aspect
            </span>
            <div className="flex flex-wrap gap-1.5">
              {CARD_ASPECTS.map((ratio) => (
                <button
                  key={ratio}
                  type="button"
                  aria-pressed={mediaAspect === ratio}
                  onClick={() => setMediaAspect(ratio)}
                  className={`cursor-pointer rounded-md border px-2 py-1 font-mono text-[11px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] ${
                    mediaAspect === ratio
                      ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                      : 'border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--ink)]/25 hover:text-[var(--ink)]'
                  }`}
                >
                  {ratio}
                </button>
              ))}
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted)] uppercase">
              Expanded Hero
            </span>
            <div className="flex flex-wrap gap-1.5">
              {EXPANDED_ASPECTS.map((ratio) => (
                <button
                  key={ratio}
                  type="button"
                  aria-pressed={expandedMediaAspect === ratio}
                  onClick={() => setExpandedMediaAspect(ratio)}
                  className={`cursor-pointer rounded-md border px-2 py-1 font-mono text-[11px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] ${
                    expandedMediaAspect === ratio
                      ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                      : 'border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--ink)]/25 hover:text-[var(--ink)]'
                  }`}
                >
                  {ratio}
                </button>
              ))}
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted)] uppercase">
              Spring Feel
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(SPRING_PRESETS) as SpringKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={springKey === key}
                  onClick={() => setSpringKey(key)}
                  className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] ${
                    springKey === key
                      ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                      : 'border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--ink)]/25 hover:text-[var(--ink)]'
                  }`}
                >
                  {SPRING_PRESETS[key].label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="ec-radius"
                className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted)] uppercase"
              >
                Corner Radius
              </label>
              <span className="font-mono text-[11px] tabular-nums text-[var(--ink)]">{radius}px</span>
            </div>
            <input
              id="ec-radius"
              type="range"
              min={8}
              max={28}
              step={2}
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
              className="w-full cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="ec-blur"
                className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted)] uppercase"
              >
                Backdrop Blur
              </label>
              <span className="font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {backdropBlur}px
              </span>
            </div>
            <input
              id="ec-blur"
              type="range"
              min={0}
              max={18}
              step={2}
              value={backdropBlur}
              onChange={(e) => setBackdropBlur(Number(e.target.value))}
              className="w-full cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted)] uppercase">
              Behavior
            </span>
            <div className="flex flex-wrap gap-x-3.5 gap-y-2 pt-0.5 text-xs text-[var(--ink)]">
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={enableDetails}
                  onChange={(e) => {
                    const next = e.target.checked;
                    setEnableDetails(next);
                    if (!next) setOpen(false);
                  }}
                  className="h-3.5 w-3.5 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
                />
                Details modal
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={closeOnEscape}
                  onChange={(e) => setCloseOnEscape(e.target.checked)}
                  className="h-3.5 w-3.5 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
                />
                Escape
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={closeOnOutsideClick}
                  onChange={(e) => setCloseOnOutsideClick(e.target.checked)}
                  className="h-3.5 w-3.5 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
                />
                Backdrop
              </label>
            </div>
          </div>

          <div className="sm:col-span-2">
            <ColorField
              label="Status badge"
              value={statusColor ?? '#171717'}
              onChange={setStatusColor}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Editorial card with rolling live status, an isolated action slot, and an optional shared-layout expansion into an accessible Radix dialog.',
  dependencies: ['motion', '@radix-ui/react-dialog', 'lucide-react'],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'media',
      type: 'ExpandableCardMedia | ReactNode',
      description:
        'Cover image descriptor ({ src, alt, objectPosition }) for undistorted crop morphing, or custom media node.',
    },
    {
      name: 'title',
      type: 'ReactNode',
      description: 'Card heading and accessible modal Dialog.Title.',
    },
    {
      name: 'description',
      type: 'ReactNode',
      description: 'Optional summary shown on the card and modal Dialog.Description.',
    },
    {
      name: 'avatar',
      type: 'ReactNode',
      description: 'Optional author portrait or emblem displayed beside metadata.',
    },
    {
      name: 'meta',
      type: 'ReactNode',
      description: 'Optional metadata row such as location, elevation, or date.',
    },
    {
      name: 'status',
      type: 'string',
      description:
        'Rolling status label that animates vertically and announces changes politely to screen readers.',
    },
    {
      name: 'statusColor',
      type: 'string',
      description:
        'Optional custom hex color for the status badge with automatic high-contrast foreground text.',
    },
    {
      name: 'action',
      type: 'ReactNode',
      description:
        'Isolated interactive control (e.g. bookmark button) rendered outside the card trigger.',
    },
    {
      name: 'children',
      type: 'ReactNode',
      description: 'Optional extra content rendered inside the collapsed card body.',
    },
    {
      name: 'details',
      type: 'ReactNode',
      description:
        'Optional expanded content. When provided, clicking the card expands into an accessible Radix dialog.',
    },
    {
      name: 'open',
      type: 'boolean',
      description: 'Controlled expanded modal state.',
    },
    {
      name: 'defaultOpen',
      type: 'boolean',
      default: 'false',
      description: 'Initial expanded state when uncontrolled.',
    },
    {
      name: 'onOpenChange',
      type: '(open: boolean) => void',
      description: 'Callback fired when the expanded dialog opens or closes.',
    },
    {
      name: 'mediaAspect',
      type: 'string',
      default: "'16/10'",
      description: 'CSS aspect-ratio applied to the collapsed card media frame.',
    },
    {
      name: 'expandedMediaAspect',
      type: 'string',
      default: "'16/9'",
      description: 'CSS aspect-ratio applied to the expanded modal hero frame.',
    },
    {
      name: 'radius',
      type: 'number',
      default: '20',
      description: 'Corner radius in pixels for the collapsed card.',
    },
    {
      name: 'expandedRadius',
      type: 'number',
      default: '24',
      description: 'Corner radius in pixels for the expanded modal panel.',
    },
    {
      name: 'backdropBlur',
      type: 'number',
      default: '10',
      description: 'Backdrop Gaussian blur radius in pixels.',
    },
    {
      name: 'closeOnEscape',
      type: 'boolean',
      default: 'true',
      description: 'Allows closing the expanded modal with the Escape key.',
    },
    {
      name: 'closeOnOutsideClick',
      type: 'boolean',
      default: 'true',
      description: 'Allows closing the expanded modal by clicking the backdrop.',
    },
    {
      name: 'spring',
      type: '{ stiffness?: number; damping?: number; mass?: number }',
      default: '{ stiffness: 340, damping: 31, mass: 0.88 }',
      description: 'Spring physics for the shared-layout expansion and return.',
    },
  ],
};
