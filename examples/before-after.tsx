'use client';

import React, { useMemo, useState } from 'react';
import { BeforeAfter } from '@/components/kleos/before-after';
import { ColorField } from '@/components/site/color-field';
import { usePlaygroundCode } from '@/lib/playground';

const SITE_ORIGIN = 'https://kleosui.vercel.app';

interface ComparisonScene {
  id: string;
  name: string;
  src: string;
  beforeAlt: string;
  afterAlt: string;
  beforeFilter: string;
  afterFilter: string;
  defaultBeforeLabel: string;
  defaultAfterLabel: string;
}

const SCENES: readonly ComparisonScene[] = [
  {
    id: 'coast',
    name: 'Coast',
    src: '/images/coast.jpg',
    beforeAlt: 'Mediterranean coast in muted monochrome grade',
    afterAlt: 'Mediterranean coast in vibrant sunlit color grade',
    beforeFilter: 'grayscale(100%) contrast(1.05) brightness(0.95)',
    afterFilter: 'saturate(1.3) contrast(1.06) brightness(1.02)',
    defaultBeforeLabel: 'Monochrome',
    defaultAfterLabel: 'Vibrant',
  },
  {
    id: 'dune',
    name: 'Dunes',
    src: '/images/dune.jpg',
    beforeAlt: 'Desert dunes graded in cool twilight tones',
    afterAlt: 'Desert dunes graded in warm golden sunlight',
    beforeFilter: 'hue-rotate(190deg) saturate(0.75) brightness(0.92)',
    afterFilter: 'saturate(1.25) contrast(1.08) brightness(1.04)',
    defaultBeforeLabel: 'Twilight',
    defaultAfterLabel: 'Golden',
  },
  {
    id: 'peak',
    name: 'Alpine',
    src: '/images/peak.jpg',
    beforeAlt: 'Alpine mountain peak in moody underexposed grade',
    afterAlt: 'Alpine mountain peak in crisp daylight grade',
    beforeFilter: 'brightness(0.68) contrast(1.18) saturate(0.75)',
    afterFilter: 'brightness(1.06) contrast(1.05) saturate(1.18)',
    defaultBeforeLabel: 'Low key',
    defaultAfterLabel: 'Daylight',
  },
];

interface BeforeAfterConfig {
  sceneIndex: number;
  value: number;
  compliance: number;
  showLabels: boolean;
  beforeLabel: string;
  afterLabel: string;
  hintSweep: boolean;
  disabled: boolean;
  dividerColor: string | null;
}

const DEFAULTS: BeforeAfterConfig = {
  sceneIndex: 0,
  value: 50,
  compliance: 0.72,
  showLabels: true,
  beforeLabel: SCENES[0].defaultBeforeLabel,
  afterLabel: SCENES[0].defaultAfterLabel,
  hintSweep: false,
  disabled: false,
  dividerColor: null,
};

function buildUsageCode(config: BeforeAfterConfig): string {
  const scene = SCENES[config.sceneIndex] ?? SCENES[0];
  const imageUrl = `${SITE_ORIGIN}${scene.src}`;
  const roundedSplit = Math.round(config.value);

  const propLines: string[] = [
    '      className="aspect-[16/10] w-full max-w-xl"',
    '      value={split}',
    '      onValueChange={setSplit}',
  ];

  if (config.showLabels) {
    if (config.beforeLabel.length > 0) {
      propLines.push(
        `      beforeLabel={${JSON.stringify(config.beforeLabel)}}`,
      );
    }
    if (config.afterLabel.length > 0) {
      propLines.push(`      afterLabel={${JSON.stringify(config.afterLabel)}}`);
    }
  }
  if (config.compliance !== DEFAULTS.compliance) {
    propLines.push(`      compliance={${Number(config.compliance.toFixed(2))}}`);
  }
  if (config.dividerColor) {
    propLines.push(`      dividerColor=${JSON.stringify(config.dividerColor)}`);
  }
  if (config.hintSweep) {
    propLines.push('      hintSweep');
  }
  if (config.disabled) {
    propLines.push('      disabled');
  }

  return `'use client';

import { useState } from 'react';
import { BeforeAfter } from '@/components/kleos/before-after';

export function ColorGradeCompare() {
  const [split, setSplit] = useState(${roundedSplit});

  return (
    <BeforeAfter
${propLines.join('\n')}
      before={
        <img
          src=${JSON.stringify(imageUrl)}
          alt=${JSON.stringify(scene.beforeAlt)}
          className="h-full w-full object-cover"
          style={{ filter: ${JSON.stringify(scene.beforeFilter)} }}
        />
      }
      after={
        <img
          src=${JSON.stringify(imageUrl)}
          alt=${JSON.stringify(scene.afterAlt)}
          className="h-full w-full object-cover"
          style={{ filter: ${JSON.stringify(scene.afterFilter)} }}
        />
      }
    />
  );
}`;
}

function createSceneLayers(scene: ComparisonScene) {
  return {
    before: (
      /* oxlint-disable-next-line nextjs/no-img-element */
      <img
        src={scene.src}
        alt={scene.beforeAlt}
        draggable={false}
        className="h-full w-full object-cover"
        style={{ filter: scene.beforeFilter }}
      />
    ),
    after: (
      /* oxlint-disable-next-line nextjs/no-img-element */
      <img
        src={scene.src}
        alt={scene.afterAlt}
        draggable={false}
        className="h-full w-full object-cover"
        style={{ filter: scene.afterFilter }}
      />
    ),
  };
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [sceneIndex, setSceneIndex] = useState(DEFAULTS.sceneIndex);
  const [value, setValue] = useState(DEFAULTS.value);
  const [compliance, setCompliance] = useState(DEFAULTS.compliance);
  const [showLabels, setShowLabels] = useState(DEFAULTS.showLabels);
  const [beforeLabel, setBeforeLabel] = useState(DEFAULTS.beforeLabel);
  const [afterLabel, setAfterLabel] = useState(DEFAULTS.afterLabel);
  const [hintSweep, setHintSweep] = useState(DEFAULTS.hintSweep);
  const [disabled, setDisabled] = useState(DEFAULTS.disabled);
  const [dividerColor, setDividerColor] = useState<string | null>(
    DEFAULTS.dividerColor,
  );
  const [hintKey, setHintKey] = useState(0);

  const code = useMemo(
    () =>
      compact
        ? ''
        : buildUsageCode({
            sceneIndex,
            value,
            compliance,
            showLabels,
            beforeLabel,
            afterLabel,
            hintSweep,
            disabled,
            dividerColor,
          }),
    [
      afterLabel,
      beforeLabel,
      compact,
      compliance,
      disabled,
      dividerColor,
      hintSweep,
      sceneIndex,
      showLabels,
      value,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  const activeScene = SCENES[sceneIndex] ?? SCENES[0];
  const layers = createSceneLayers(activeScene);

  if (compact) {
    const compactLayers = createSceneLayers(SCENES[0]);
    return (
      <div className="flex w-full min-w-0 items-center justify-center px-1">
        <div
          className="w-full max-w-[300px]"
          onPointerMove={(event) => {
            if (event.buttons || event.pointerType === 'touch') return;
            const rect = event.currentTarget.getBoundingClientRect();
            setValue(Math.max(0, Math.min(100, (event.clientX - rect.left) / rect.width * 100)));
          }}
          onPointerLeave={() => setValue(50)}
        >
          <BeforeAfter
            before={compactLayers.before}
            after={compactLayers.after}
            value={value}
            onValueChange={setValue}
            beforeLabel="Mono"
            afterLabel="Color"
            hintSweep
            className="aspect-[15/10] w-full shadow-[0_12px_28px_-12px_rgba(0,0,0,0.22)] dark:shadow-[0_12px_28px_-12px_rgba(0,0,0,0.6)]"
          />
        </div>
      </div>
    );
  }

  const handleSelectScene = (nextIdx: number) => {
    const prevScene = SCENES[sceneIndex] ?? SCENES[0];
    const nextScene = SCENES[nextIdx] ?? SCENES[0];
    setSceneIndex(nextIdx);
    if (beforeLabel === prevScene.defaultBeforeLabel) {
      setBeforeLabel(nextScene.defaultBeforeLabel);
    }
    if (afterLabel === prevScene.defaultAfterLabel) {
      setAfterLabel(nextScene.defaultAfterLabel);
    }
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 sm:gap-6">
      <div className="flex w-full min-w-0 items-center justify-center py-2">
        <div className="w-full max-w-[520px]">
          <BeforeAfter
            key={hintKey}
            before={layers.before}
            after={layers.after}
            value={value}
            onValueChange={setValue}
            beforeLabel={showLabels && beforeLabel ? beforeLabel : undefined}
            afterLabel={showLabels && afterLabel ? afterLabel : undefined}
            compliance={compliance}
            dividerColor={dividerColor ?? undefined}
            disabled={disabled}
            hintSweep={hintSweep || hintKey > 0}
            className="aspect-[16/10] w-full shadow-[0_16px_36px_-14px_rgba(0,0,0,0.24)] dark:shadow-[0_16px_36px_-14px_rgba(0,0,0,0.65)]"
          />
        </div>
      </div>

      <div className="rounded-xl border border-[var(--hairline)] bg-[var(--panel)] p-3.5 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
            Parameters
          </span>
          <button
            type="button"
            onClick={() => setHintKey((k) => k + 1)}
            className="cursor-pointer rounded-md border border-[var(--hairline)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)]/25 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
          >
            Replay hint
          </button>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <div
            role="group"
            aria-labelledby="ba-scene-label"
            className="flex min-w-0 flex-col gap-1.5 sm:col-span-2"
          >
            <span id="ba-scene-label" className="text-xs text-[var(--ink-muted)]">
              Comparison scene
            </span>
            <div className="flex flex-wrap gap-1.5">
              {SCENES.map((scene, idx) => {
                const active = sceneIndex === idx;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectScene(idx)}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] ${
                      active
                        ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                        : 'border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--ink)]/25 hover:text-[var(--ink)]'
                    }`}
                  >
                    {scene.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="ba-split"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Split position</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {Math.round(value)}%
              </span>
            </label>
            <input
              id="ba-split"
              type="range"
              min={0}
              max={100}
              step={1}
              value={value}
              onChange={(e) => setValue(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="ba-compliance"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Divider compliance</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {compliance.toFixed(2)}
              </span>
            </label>
            <input
              id="ba-compliance"
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={compliance}
              onChange={(e) => setCompliance(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <div className="sm:col-span-2">
            <ColorField
              label="Divider color"
              value={dividerColor ?? '#ffffff'}
              onChange={setDividerColor}
            />
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-0.5 sm:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink)]">
              <input
                type="checkbox"
                checked={showLabels}
                onChange={(e) => setShowLabels(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
              />
              Show labels
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink)]">
              <input
                type="checkbox"
                checked={hintSweep}
                onChange={(e) => {
                  const next = e.target.checked;
                  setHintSweep(next);
                  if (next) setHintKey((k) => k + 1);
                }}
                className="h-3.5 w-3.5 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
              />
              Hint sweep
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink)]">
              <input
                type="checkbox"
                checked={disabled}
                onChange={(e) => setDisabled(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
              />
              Disabled
            </label>
          </div>

          {showLabels ? (
            <>
              <label className="flex min-w-0 flex-col gap-1">
                <span className="text-xs text-[var(--ink-muted)]">
                  Before label
                </span>
                <input
                  type="text"
                  value={beforeLabel}
                  onChange={(e) => setBeforeLabel(e.target.value)}
                  className="h-8 w-full min-w-0 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] outline-none transition-colors focus:border-[var(--ink)] focus:ring-2 focus:ring-[var(--ink)]/20"
                />
              </label>

              <label className="flex min-w-0 flex-col gap-1">
                <span className="text-xs text-[var(--ink-muted)]">
                  After label
                </span>
                <input
                  type="text"
                  value={afterLabel}
                  onChange={(e) => setAfterLabel(e.target.value)}
                  className="h-8 w-full min-w-0 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] outline-none transition-colors focus:border-[var(--ink)] focus:ring-2 focus:ring-[var(--ink)]/20"
                />
              </label>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Compare two images or views with a draggable divider. Both layers stay aligned as the divider moves.',
  dependencies: ['motion', 'lucide-react'],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'before',
      type: 'React.ReactNode',
      description:
        'Element or content rendered in the left clipped comparison layer.',
    },
    {
      name: 'after',
      type: 'React.ReactNode',
      description:
        'Element or content rendered in the right base comparison layer.',
    },
    {
      name: 'value',
      type: 'number',
      description: 'Controlled split percentage from 0 to 100.',
    },
    {
      name: 'defaultValue',
      type: 'number',
      default: '50',
      description: 'Initial split percentage when uncontrolled.',
    },
    {
      name: 'onValueChange',
      type: '(value: number) => void',
      description:
        'Called when the user drags, taps, or nudges the slider with the keyboard.',
    },
    {
      name: 'beforeLabel',
      type: 'string',
      description:
        'Optional top-left pill label that fades out as the divider nears it.',
    },
    {
      name: 'afterLabel',
      type: 'string',
      description:
        'Optional top-right pill label that fades out as the divider nears it.',
    },
    {
      name: 'hintSweep',
      type: 'boolean',
      default: 'false',
      description:
        'Runs a subtle one-time spring sweep when first scrolled into view.',
    },
    {
      name: 'disabled',
      type: 'boolean',
      default: 'false',
      description: 'Disables pointer, touch, and keyboard interaction.',
    },
    {
      name: 'compliance',
      type: 'number',
      default: '0.72',
      description:
        'Divider filament bend flexibility from 0 (rigid line) to 1 (fluid trail).',
    },
    {
      name: 'dividerColor',
      type: 'string',
      description:
        'Optional custom hex color for the divider filament and drag handle.',
    },
    {
      name: 'ariaLabel',
      type: 'string',
      default: "'Before and after comparison slider'",
      description: 'Accessible label announced on the slider element.',
    },
  ],
};
