'use client';

import React, { useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  CardStackScroll,
  type CardStackScrollHandle,
  type CardStackScrollItem,
} from '@/components/kleos/card-stack-scroll';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
import { usePlaygroundCode } from '@/lib/playground';

const SITE_ORIGIN = 'https://kleosui.vercel.app';

const DECK_CARDS: readonly CardStackScrollItem[] = [
  {
    id: 'sail',
    src: '/images/kleos/sailboat.webp',
    alt: 'White sailboat gliding across deep blue sea beneath golden coastal cliffs',
    title: 'Coastal Sail',
    objectPosition: 'center 52%',
  },
  {
    id: 'train',
    src: '/images/kleos/train.webp',
    alt: 'Orange commuter train crossing a bridge framed by cherry blossoms and a snowy peak',
    title: 'Blossom Express',
    objectPosition: 'center 48%',
  },
  {
    id: 'peaks',
    src: '/images/kleos/peaks.webp',
    alt: 'Snow-dusted violet mountain range beneath rose-tinted clouds',
    title: 'Violet Peaks',
    objectPosition: 'center 46%',
  },
  {
    id: 'wave',
    src: '/images/kleos/surfer.webp',
    alt: 'Surfer riding inside the curling barrel of a turquoise ocean wave',
    title: 'Emerald Barrel',
    objectPosition: 'center 55%',
  },
  {
    id: 'aurora',
    src: '/images/kleos/aurora-cabin.webp',
    alt: 'Timber cabin glowing softly in snowy pines beneath emerald aurora borealis',
    title: 'Aurora Cabin',
    objectPosition: 'center 58%',
  },
] as const;

interface CardStackConfig {
  stackOffset: number;
  scaleStep: number;
  cardRadius: number;
  scrollPerCard: number;
  showHint: boolean;
  showLabels: boolean;
  stageColor: string | null;
  accentColor: string | null;
}

const DEFAULTS: CardStackConfig = {
  stackOffset: 20,
  scaleStep: 0.1,
  cardRadius: 18,
  scrollPerCard: 240,
  showHint: true,
  showLabels: true,
  stageColor: null,
  accentColor: null,
};

function buildUsageCode(config: CardStackConfig): string {
  const cardLines = DECK_CARDS.map(
    (card) =>
      `  {\n    id: ${JSON.stringify(card.id)},\n    src: ${JSON.stringify(`${SITE_ORIGIN}${card.src}`)},\n    alt: ${JSON.stringify(card.alt)},\n    title: ${JSON.stringify(card.title ?? '')},\n  },`,
  ).join('\n');

  const propLines: string[] = ['      items={cards}', '      height={460}'];

  if (config.stackOffset !== DEFAULTS.stackOffset) {
    propLines.push(`      stackOffset={${config.stackOffset}}`);
  }
  if (Number(config.scaleStep.toFixed(2)) !== DEFAULTS.scaleStep) {
    propLines.push(`      scaleStep={${Number(config.scaleStep.toFixed(2))}}`);
  }
  if (config.cardRadius !== DEFAULTS.cardRadius) {
    propLines.push(`      cardRadius={${config.cardRadius}}`);
  }
  if (config.scrollPerCard !== DEFAULTS.scrollPerCard) {
    propLines.push(`      scrollPerCard={${config.scrollPerCard}}`);
  }
  if (!config.showHint) {
    propLines.push('      showHint={false}');
  }
  if (!config.showLabels) {
    propLines.push('      showLabels={false}');
  }
  if (config.stageColor) {
    propLines.push(`      stageColor={${JSON.stringify(config.stageColor)}}`);
  }
  if (config.accentColor) {
    propLines.push(`      accentColor={${JSON.stringify(config.accentColor)}}`);
  }

  return `'use client';

import {
  CardStackScroll,
  type CardStackScrollItem,
} from '@/components/kleos/card-stack-scroll';

const cards: CardStackScrollItem[] = [
${cardLines}
];

export function ArtDeckStack() {
  return (
    <CardStackScroll
${propLines.join('\n')}
    />
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const { theme, mounted } = useTheme();
  const deckRef = useRef<CardStackScrollHandle>(null);

  const [stackOffset, setStackOffset] = useState(DEFAULTS.stackOffset);
  const [scaleStep, setScaleStep] = useState(DEFAULTS.scaleStep);
  const [cardRadius, setCardRadius] = useState(DEFAULTS.cardRadius);
  const [scrollPerCard, setScrollPerCard] = useState(DEFAULTS.scrollPerCard);
  const [showHint, setShowHint] = useState(DEFAULTS.showHint);
  const [showLabels, setShowLabels] = useState(DEFAULTS.showLabels);
  const [stageColor, setStageColor] = useState<string | null>(
    DEFAULTS.stageColor,
  );
  const [accentColor, setAccentColor] = useState<string | null>(
    DEFAULTS.accentColor,
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  const isDark = mounted && theme === 'dark';
  const defaultStageHex = isDark ? '#0c0c0c' : '#f6f6f6';
  const defaultAccentHex = isDark ? '#ffffff' : '#111111';

  const code = useMemo(
    () =>
      compact
        ? ''
        : buildUsageCode({
            stackOffset,
            scaleStep,
            cardRadius,
            scrollPerCard,
            showHint,
            showLabels,
            stageColor,
            accentColor,
          }),
    [
      accentColor,
      cardRadius,
      compact,
      scaleStep,
      scrollPerCard,
      showHint,
      showLabels,
      stackOffset,
      stageColor,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    return (
      <div className="flex h-full w-full min-w-0 items-center justify-center">
        <CardStackScroll
          items={DECK_CARDS}
          height={218}
          scrollPerCard={130}
          stackOffset={20}
          scaleStep={0.1}
          cardRadius={16}
          showHint
          showLabels={false}
          ariaLabel="Card stack scroll gallery preview. Scroll inside to stack the 5-card deck."
        />
      </div>
    );
  }

  const activeCard = DECK_CARDS[activeIndex] ?? DECK_CARDS[0];

  return (
    <div className="flex w-full min-w-0 flex-col gap-4 sm:gap-5">
      <div className="flex w-full min-w-0 flex-col items-center gap-3">
        <div className="w-full max-w-[580px]">
          <CardStackScroll
            ref={deckRef}
            items={DECK_CARDS}
            height={460}
            scrollPerCard={scrollPerCard}
            stackOffset={stackOffset}
            scaleStep={scaleStep}
            cardRadius={cardRadius}
            showHint={showHint}
            showLabels={showLabels}
            stageColor={stageColor ?? undefined}
            accentColor={accentColor ?? undefined}
            onActiveIndexChange={setActiveIndex}
            onProgressChange={setProgress}
          />
        </div>

        {/* Native scroll jump helper bar */}
        <div className="flex w-full max-w-[580px] flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--hairline)] bg-[var(--panel)] px-3 py-2">
          <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--ink-muted)]">
            <span className="tabular-nums text-[var(--ink)]">
              {Math.round(progress * 100)}%
            </span>
            <span>·</span>
            <span>Scroll inside deck or jump to card</span>
          </div>

          <div className="flex items-center gap-1">
            {DECK_CARDS.map((card, idx) => (
              <button
                key={card.id}
                type="button"
                aria-pressed={idx === activeIndex}
                onClick={() => deckRef.current?.scrollToCard(idx)}
                className={`h-6 cursor-pointer rounded-md border px-2 font-mono text-[10.5px] font-medium tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
                  idx === activeIndex
                    ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                    : 'border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--ink)]/30 hover:text-[var(--ink)]'
                }`}
              >
                {String(idx + 1).padStart(2, '0')}
              </button>
            ))}
            <button
              type="button"
              onClick={() => deckRef.current?.scrollToProgress(0)}
              aria-label="Scroll back to first card"
              className="ml-1 inline-flex h-6 cursor-pointer items-center gap-1 rounded-md border border-[var(--hairline)] bg-[var(--surface)] px-2 text-[11px] font-medium text-[var(--ink-muted)] transition-colors hover:border-[var(--ink)]/30 hover:text-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Top</span>
            </button>
          </div>
        </div>
      </div>

      {/* Parameters */}
      <div className="rounded-xl border border-[var(--hairline)] bg-[var(--panel)] p-3.5 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
            Parameters
          </span>
          <span className="rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10.5px] tabular-nums text-[var(--ink-muted)]">
            {String(activeIndex + 1).padStart(2, '0')} /{' '}
            {String(DECK_CARDS.length).padStart(2, '0')} · {activeCard.title}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="css-offset"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Layer top offset</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {stackOffset}px
              </span>
            </label>
            <input
              id="css-offset"
              type="range"
              min={8}
              max={32}
              step={2}
              value={stackOffset}
              onChange={(e) => setStackOffset(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="css-scale"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Scale step per layer</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {scaleStep.toFixed(2)}
              </span>
            </label>
            <input
              id="css-scale"
              type="range"
              min={0.04}
              max={0.14}
              step={0.01}
              value={scaleStep}
              onChange={(e) => setScaleStep(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="css-radius"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Card corner radius</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {cardRadius}px
              </span>
            </label>
            <input
              id="css-radius"
              type="range"
              min={0}
              max={28}
              step={1}
              value={cardRadius}
              onChange={(e) => setCardRadius(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="css-distance"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Scroll per card</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {scrollPerCard}px
              </span>
            </label>
            <input
              id="css-distance"
              type="range"
              min={140}
              max={380}
              step={20}
              value={scrollPerCard}
              onChange={(e) => setScrollPerCard(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 dark:accent-white"
            />
          </div>

          <ColorField
            label="Stage background"
            value={stageColor ?? defaultStageHex}
            onChange={setStageColor}
          />

          <ColorField
            label="Active card ring"
            value={accentColor ?? defaultAccentHex}
            onChange={setAccentColor}
          />

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-0.5 sm:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink)]">
              <input
                type="checkbox"
                checked={showHint}
                onChange={(e) => setShowHint(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-neutral-950 dark:accent-white"
              />
              Scroll cue &amp; hairline
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink)]">
              <input
                type="checkbox"
                checked={showLabels}
                onChange={(e) => setShowLabels(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-neutral-950 dark:accent-white"
              />
              Card titles &amp; index
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Scroll-linked stacked card deck where incoming cards layer smoothly over earlier cards that scale back in staggered depth.',
  dependencies: ['motion'],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'items',
      type: 'readonly CardStackScrollItem[]',
      description:
        'Ordered array of landscape cards with id, consumer-provided src, alt text, and optional title or objectPosition.',
    },
    {
      name: 'height',
      type: 'number | string',
      default: '460',
      description:
        'Height of the bounded scrollable viewport in pixels or CSS units.',
    },
    {
      name: 'scrollPerCard',
      type: 'number',
      default: '240',
      description:
        'Vertical scroll runway distance in pixels allocated per incoming card.',
    },
    {
      name: 'stackOffset',
      type: 'number',
      default: '20',
      description:
        'Staggered top offset per card layer in pixels at the 500x300 reference card size (scales responsively).',
    },
    {
      name: 'scaleStep',
      type: 'number',
      default: '0.1',
      description:
        'Progressive scale decrement per depth layer anchored at top center (0.1 yields 0.6/0.7/0.8/0.9/1.0 across 5 cards).',
    },
    {
      name: 'cardRadius',
      type: 'number',
      default: '18',
      description:
        'Card corner radius in pixels at the 500x300 reference width (scales responsively).',
    },
    {
      name: 'scrollHint',
      type: 'string',
      default: "'Scroll to stack'",
      description:
        'Small centered uppercase scroll cue rendered above the vertical hairline.',
    },
    {
      name: 'showHint',
      type: 'boolean',
      default: 'true',
      description:
        'Displays the centered scroll cue and vertical hairline above the deck.',
    },
    {
      name: 'showLabels',
      type: 'boolean',
      default: 'true',
      description:
        'Displays subtle title and index captions inside the bottom edge of each card.',
    },
    {
      name: 'stageColor',
      type: 'string',
      description:
        'Optional custom hex color for the scrollable stage background; adapts contrast automatically.',
    },
    {
      name: 'accentColor',
      type: 'string',
      description:
        'Optional custom hex color for the topmost active card outline ring.',
    },
    {
      name: 'onActiveIndexChange',
      type: '(index: number) => void',
      description: 'Fired when the topmost stacked card index changes.',
    },
    {
      name: 'onProgressChange',
      type: '(progress: number) => void',
      description:
        'Fired whenever normalized scroll progress updates between 0 and 1.',
    },
    {
      name: 'ariaLabel',
      type: 'string',
      default: "'Stacked art deck scroll container'",
      description: 'Accessible label for the focusable scroll container.',
    },
  ],
};
