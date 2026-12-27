'use client';

import React, { useMemo, useState } from 'react';
import { TiltCard } from '@/components/kleos/tilt-card';
import { ColorField } from '@/components/site/color-field';
import { usePlaygroundCode } from '@/lib/playground';

interface DemoConfig {
  cardColor: string;
  textColor: string;
  maxTilt: number;
  glareOpacity: number;
  depth: number;
  glare: boolean;
  edgeLight: boolean;
  keyboardTilt: boolean;
}

const DEFAULTS: DemoConfig = {
  cardColor: '#000000',
  textColor: '#ffffff',
  maxTilt: 14,
  glareOpacity: 0.22,
  depth: 28,
  glare: true,
  edgeLight: true,
  keyboardTilt: true,
};

function BrandCard({
  cardColor,
  textColor,
  maxTilt,
  glare,
  glareOpacity,
  edgeLight,
  depth,
  keyboardTilt,
  compact = false,
}: {
  cardColor: string;
  textColor: string;
  maxTilt: number;
  glare: boolean;
  glareOpacity: number;
  edgeLight: boolean;
  depth: number;
  keyboardTilt: boolean;
  compact?: boolean;
}) {
  return (
    <TiltCard
      maxTilt={maxTilt}
      glare={glare}
      glareOpacity={glareOpacity}
      edgeLight={edgeLight}
      depth={depth}
      radius={compact ? 16 : 20}
      keyboardTilt={keyboardTilt}
      ariaLabel="Kleos 3D tilt card. Use arrow keys to tilt and Escape to reset."
      className={
        compact
          ? 'aspect-[1.586/1] w-full max-w-[270px]'
          : 'aspect-[1.586/1] w-full max-w-[336px]'
      }
      depthLayer={
        <div className="flex h-full w-full items-center justify-center">
          <span
            className={
              compact
                ? 'text-[28px] font-semibold leading-none tracking-[-0.04em]'
                : 'text-[32px] font-semibold leading-none tracking-[-0.04em]'
            }
            style={{ color: textColor }}
          >
            Kleos
          </span>
        </div>
      }
    >
      <div
        className="h-full w-full rounded-[inherit] border border-transparent dark:border-white/[0.12]"
        style={{ backgroundColor: cardColor }}
      />
    </TiltCard>
  );
}

function buildUsageCode(config: DemoConfig): string {
  return `'use client';

import { TiltCard } from '@/components/kleos/tilt-card';

export function BrandTiltCard() {
  return (
    <TiltCard
      maxTilt={${config.maxTilt}}
      glare={${config.glare}}
      glareOpacity={${Number(config.glareOpacity.toFixed(2))}}
      edgeLight={${config.edgeLight}}
      depth={${config.depth}}
      keyboardTilt={${config.keyboardTilt}}
      className="aspect-[1.586/1] w-full max-w-[336px]"
      depthLayer={
        <div className="flex h-full w-full items-center justify-center">
          <span
            className="text-[32px] font-semibold leading-none tracking-[-0.04em]"
            style={{ color: ${JSON.stringify(config.textColor)} }}
          >
            Kleos
          </span>
        </div>
      }
    >
      <div
        className="h-full w-full rounded-[inherit] border border-transparent dark:border-white/[0.12]"
        style={{ backgroundColor: ${JSON.stringify(config.cardColor)} }}
      />
    </TiltCard>
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [cardColor, setCardColor] = useState(DEFAULTS.cardColor);
  const [textColor, setTextColor] = useState(DEFAULTS.textColor);
  const [maxTilt, setMaxTilt] = useState(DEFAULTS.maxTilt);
  const [glareOpacity, setGlareOpacity] = useState(DEFAULTS.glareOpacity);
  const [depth, setDepth] = useState(DEFAULTS.depth);
  const [glare, setGlare] = useState(DEFAULTS.glare);
  const [edgeLight, setEdgeLight] = useState(DEFAULTS.edgeLight);
  const [keyboardTilt, setKeyboardTilt] = useState(DEFAULTS.keyboardTilt);

  const code = useMemo(
    () =>
      buildUsageCode({
        cardColor,
        textColor,
        maxTilt,
        glareOpacity,
        depth,
        glare,
        edgeLight,
        keyboardTilt,
      }),
    [
      cardColor,
      depth,
      edgeLight,
      glare,
      glareOpacity,
      keyboardTilt,
      maxTilt,
      textColor,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    return (
      <div className="flex w-full items-center justify-center px-2">
        <BrandCard
          cardColor={DEFAULTS.cardColor}
          textColor={DEFAULTS.textColor}
          maxTilt={DEFAULTS.maxTilt}
          glare={DEFAULTS.glare}
          glareOpacity={DEFAULTS.glareOpacity}
          edgeLight={DEFAULTS.edgeLight}
          depth={22}
          keyboardTilt={false}
          compact
        />
      </div>
    );
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      <div className="flex min-h-[260px] w-full flex-col items-center justify-center gap-3 rounded-2xl border border-black/[0.08] bg-neutral-100/80 px-4 py-8 sm:min-h-[290px] sm:px-8 dark:border-white/[0.08] dark:bg-neutral-950">
        <BrandCard
          cardColor={cardColor}
          textColor={textColor}
          maxTilt={maxTilt}
          glare={glare}
          glareOpacity={glareOpacity}
          edgeLight={edgeLight}
          depth={depth}
          keyboardTilt={keyboardTilt}
        />
        <span className="text-center font-mono text-[10.5px] tracking-[0.02em] text-neutral-500 dark:text-neutral-400">
          Hover or focus &amp; press arrow keys to tilt
        </span>
      </div>

      <div className="rounded-xl border border-black/[0.08] bg-white/80 p-4 dark:border-white/[0.1] dark:bg-neutral-900/75">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[11px] font-medium tracking-[0.08em] text-neutral-500 uppercase dark:text-neutral-400">
            Parameters
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <ColorField
            label="Card"
            value={cardColor}
            onChange={setCardColor}
          />

          <ColorField
            label="Text"
            value={textColor}
            onChange={setTextColor}
          />

          <div className="flex flex-col gap-1">
            <label
              htmlFor="tc-max-tilt"
              className="flex justify-between text-xs text-neutral-600 dark:text-neutral-400"
            >
              <span>Max tilt</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900 dark:text-neutral-100">
                {maxTilt}°
              </span>
            </label>
            <input
              id="tc-max-tilt"
              type="range"
              min={4}
              max={24}
              step={1}
              value={maxTilt}
              onChange={(e) => setMaxTilt(Number(e.target.value))}
              className="accent-neutral-900 outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/50 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent dark:accent-neutral-100 dark:focus-visible:ring-white/60"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="tc-glare"
              className="flex justify-between text-xs text-neutral-600 dark:text-neutral-400"
            >
              <span>Glare intensity</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900 dark:text-neutral-100">
                {Math.round(glareOpacity * 100)}%
              </span>
            </label>
            <input
              id="tc-glare"
              type="range"
              min={0}
              max={0.8}
              step={0.02}
              value={glareOpacity}
              onChange={(e) => setGlareOpacity(Number(e.target.value))}
              className="accent-neutral-900 outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/50 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent dark:accent-neutral-100 dark:focus-visible:ring-white/60"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="tc-depth"
              className="flex justify-between text-xs text-neutral-600 dark:text-neutral-400"
            >
              <span>Depth elevation</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900 dark:text-neutral-100">
                {depth}px
              </span>
            </label>
            <input
              id="tc-depth"
              type="range"
              min={0}
              max={44}
              step={2}
              value={depth}
              onChange={(e) => setDepth(Number(e.target.value))}
              className="accent-neutral-900 outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/50 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent dark:accent-neutral-100 dark:focus-visible:ring-white/60"
            />
          </div>

          <div className="flex flex-wrap items-end gap-x-4 gap-y-2 pb-0.5">
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-neutral-700 dark:text-neutral-300">
              <input
                type="checkbox"
                checked={glare}
                onChange={(e) => setGlare(e.target.checked)}
                className="accent-neutral-900 outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/50 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent dark:accent-neutral-100 dark:focus-visible:ring-white/60"
              />
              Glare ribbon
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-neutral-700 dark:text-neutral-300">
              <input
                type="checkbox"
                checked={edgeLight}
                onChange={(e) => setEdgeLight(e.target.checked)}
                className="accent-neutral-900 outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/50 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent dark:accent-neutral-100 dark:focus-visible:ring-white/60"
              />
              Edge light
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-neutral-700 dark:text-neutral-300">
              <input
                type="checkbox"
                checked={keyboardTilt}
                onChange={(e) => setKeyboardTilt(e.target.checked)}
                className="accent-neutral-900 outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/50 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent dark:accent-neutral-100 dark:focus-visible:ring-white/60"
              />
              Keyboard tilt
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Spring-driven 3D perspective card with a quiet interactive sheen, directional rim highlight, dynamic elevation shadow, and an independent raised depth layer.',
  dependencies: ['motion'],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'children',
      type: 'React.ReactNode',
      description: 'Base card surface content rendered inside the clipped 3D plane.',
    },
    {
      name: 'depthLayer',
      type: 'React.ReactNode',
      description: 'Optional independent floating layer raised along the Z axis with subtle parallax.',
    },
    {
      name: 'maxTilt',
      type: 'number',
      default: '14',
      description: 'Maximum rotation angle in degrees along X and Y axes.',
    },
    {
      name: 'perspective',
      type: 'number',
      default: '1000',
      description: 'CSS perspective distance in pixels.',
    },
    {
      name: 'glare',
      type: 'boolean',
      default: 'true',
      description: 'Enables the responsive diagonal specular sheen while interacting.',
    },
    {
      name: 'glareOpacity',
      type: 'number',
      default: '0.22',
      description: 'Peak opacity of the interactive specular sheen (0 to 1).',
    },
    {
      name: 'glareColor',
      type: 'string',
      default: "'rgba(255, 255, 255, 0.72)'",
      description: 'Specular highlight color for the interactive sheen.',
    },
    {
      name: 'edgeLight',
      type: 'boolean',
      default: 'true',
      description: 'Enables the directional illuminated perimeter rim highlight while interacting.',
    },
    {
      name: 'edgeColor',
      type: 'string',
      default: "'rgba(255, 255, 255, 0.42)'",
      description: 'Highlight color of the illuminated rim edge.',
    },
    {
      name: 'depth',
      type: 'number',
      default: '28',
      description: 'Elevation offset in pixels for the independent depthLayer.',
    },
    {
      name: 'scale',
      type: 'number',
      default: '1.025',
      description: 'Hover lift scale applied while engaged.',
    },
    {
      name: 'shadow',
      type: 'boolean',
      default: 'true',
      description: 'Enables dynamic directional drop shadow shifting opposite to tilt.',
    },
    {
      name: 'shadowColor',
      type: 'string',
      default: "'rgba(0, 0, 0, 0.32)'",
      description: 'Base color of the dynamic elevation shadow.',
    },
    {
      name: 'radius',
      type: 'number',
      default: '20',
      description: 'Border radius in pixels shared by the frame, glare, and illuminated rim.',
    },
    {
      name: 'stiffness',
      type: 'number',
      default: '240',
      description: 'Spring stiffness controlling pointer tracking responsiveness.',
    },
    {
      name: 'damping',
      type: 'number',
      default: '22',
      description: 'Spring damping controlling settle smoothness.',
    },
    {
      name: 'keyboardTilt',
      type: 'boolean',
      default: 'true',
      description: 'Makes the card focusable so arrow keys tilt it and Escape resets.',
    },
    {
      name: 'disabled',
      type: 'boolean',
      default: 'false',
      description: 'Disables pointer and keyboard tilt interactions.',
    },
  ],
};
