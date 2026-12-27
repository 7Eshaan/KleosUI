'use client';

import React, { useId, useMemo, useState } from 'react';
import { Volume1, Volume2, VolumeX } from 'lucide-react';
import {
  ElasticSlider,
  type ElasticSliderMark,
} from '@/components/kleos/elastic-slider';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
import { usePlaygroundCode } from '@/lib/playground';

type ShowValueMode = 'always' | 'dragging' | 'hidden';

const VOLUME_MARKS: readonly ElasticSliderMark[] = [
  { value: 0, label: '0%' },
  { value: 25, label: '25%' },
  { value: 50, label: '50%' },
  { value: 75, label: '75%' },
  { value: 100, label: '100%' },
];

const COMPACT_MARKS: readonly ElasticSliderMark[] = [
  { value: 0, label: '0' },
  { value: 50, label: '50' },
  { value: 100, label: '100' },
];

const DEFAULTS = {
  value: 64,
  step: 1,
  largeStep: 10,
  detentRadius: 10,
  maxOverstretch: 26,
  resistance: 0.38,
  thinning: 0.34,
  showMarks: true,
  showIcons: true,
  showValueMode: 'always' as ShowValueMode,
  accentColor: null as string | null,
  haptic: false,
  disabled: false,
};

function formatPercent(v: number): string {
  return `${v}%`;
}

function buildPlaygroundCode(cfg: {
  value: number;
  step: number;
  largeStep: number;
  detentRadius: number;
  maxOverstretch: number;
  resistance: number;
  thinning: number;
  showMarks: boolean;
  showIcons: boolean;
  showValueMode: ShowValueMode;
  accentColor: string | null;
  haptic: boolean;
  disabled: boolean;
}): string {
  const iconImport = cfg.showIcons
    ? "\nimport { Volume1, Volume2, VolumeX } from 'lucide-react';"
    : '';
  const importBlock = cfg.showMarks
    ? `import {\n  ElasticSlider,\n  type ElasticSliderMark,\n} from '@/components/kleos/elastic-slider';`
    : `import { ElasticSlider } from '@/components/kleos/elastic-slider';`;

  const marksBlock = cfg.showMarks
    ? `\nconst VOLUME_MARKS: readonly ElasticSliderMark[] = [
  { value: 0, label: '0%' },
  { value: 25, label: '25%' },
  { value: 50, label: '50%' },
  { value: 75, label: '75%' },
  { value: 100, label: '100%' },
];\n`
    : '';

  const propsLines: string[] = [
    '        value={volume}',
    '        onValueChange={setVolume}',
    '        min={0}',
    '        max={100}',
    `        step={${cfg.step}}`,
  ];

  if (cfg.largeStep !== 10) {
    propsLines.push(`        largeStep={${cfg.largeStep}}`);
  }
  if (cfg.accentColor !== null) {
    propsLines.push(`        accentColor={${JSON.stringify(cfg.accentColor)}}`);
  }
  if (cfg.showMarks) {
    propsLines.push('        marks={VOLUME_MARKS}');
    propsLines.push(`        detentRadius={${cfg.detentRadius}}`);
  }
  if (cfg.showIcons) {
    propsLines.push(
      '        leftIcon={volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume1 className="h-4 w-4" />}',
    );
    propsLines.push('        rightIcon={<Volume2 className="h-4 w-4" />}');
  }
  propsLines.push('        formatValue={(v) => `${v}%`}');
  if (cfg.showValueMode === 'hidden') {
    propsLines.push('        showValue={false}');
  } else if (cfg.showValueMode === 'dragging') {
    propsLines.push('        showValue="dragging"');
  } else {
    propsLines.push('        showValue="always"');
  }

  const hasCustomPhysics =
    cfg.maxOverstretch !== DEFAULTS.maxOverstretch ||
    cfg.resistance !== DEFAULTS.resistance ||
    cfg.thinning !== DEFAULTS.thinning;
  if (hasCustomPhysics) {
    propsLines.push(
      `        physics={{ maxOverstretch: ${cfg.maxOverstretch}, resistance: ${cfg.resistance}, thinning: ${cfg.thinning} }}`,
    );
  }
  if (cfg.haptic) {
    propsLines.push('        haptic');
  }
  if (cfg.disabled) {
    propsLines.push('        disabled');
  }
  propsLines.push('        name="volume"');
  propsLines.push('        ariaLabel="Studio Monitor"');

  return `'use client';

import { useState } from 'react';${iconImport}
${importBlock}
${marksBlock}
export function VolumeSlider() {
  const [volume, setVolume] = useState(${cfg.value});

  return (
    <div className="w-full max-w-sm">
      <div className="mb-1 flex items-baseline justify-between text-sm">
        <span className="font-medium">Studio Monitor</span>
        <span className="font-mono text-xs tabular-nums opacity-70">{volume}%</span>
      </div>
      <ElasticSlider
${propsLines.join('\n')}
      />
    </div>
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const { theme, mounted } = useTheme();
  const compactHeadingId = useId();
  const fullHeadingId = useId();
  const [compactVolume, setCompactVolume] = useState(64);
  const [value, setValue] = useState(DEFAULTS.value);
  const [committed, setCommitted] = useState(DEFAULTS.value);
  const [step, setStep] = useState(DEFAULTS.step);
  const [largeStep, setLargeStep] = useState(DEFAULTS.largeStep);
  const [detentRadius, setDetentRadius] = useState(DEFAULTS.detentRadius);
  const [maxOverstretch, setMaxOverstretch] = useState(DEFAULTS.maxOverstretch);
  const [resistance, setResistance] = useState(DEFAULTS.resistance);
  const [thinning, setThinning] = useState(DEFAULTS.thinning);
  const [showMarks, setShowMarks] = useState(DEFAULTS.showMarks);
  const [showIcons, setShowIcons] = useState(DEFAULTS.showIcons);
  const [showValueMode, setShowValueMode] = useState<ShowValueMode>(
    DEFAULTS.showValueMode,
  );
  const [customAccentColor, setCustomAccentColor] = useState<string | null>(
    DEFAULTS.accentColor,
  );
  const [haptic, setHaptic] = useState(DEFAULTS.haptic);
  const [disabled, setDisabled] = useState(DEFAULTS.disabled);

  const code = useMemo(
    () =>
      buildPlaygroundCode({
        value,
        step,
        largeStep,
        detentRadius,
        maxOverstretch,
        resistance,
        thinning,
        showMarks,
        showIcons,
        showValueMode,
        accentColor: customAccentColor,
        haptic,
        disabled,
      }),
    [
      customAccentColor,
      detentRadius,
      disabled,
      haptic,
      largeStep,
      maxOverstretch,
      resistance,
      showIcons,
      showMarks,
      showValueMode,
      step,
      thinning,
      value,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    return (
      <div className="flex w-full max-w-[296px] flex-col justify-center px-2">
        <div className="mb-1 flex items-center justify-between px-0.5">
          <span
            id={compactHeadingId}
            className="text-[11.5px] font-medium tracking-[-0.01em] text-neutral-600 dark:text-neutral-400"
          >
            Master Output
          </span>
          <span className="font-mono text-[11.5px] font-medium text-[var(--ink)] tabular-nums">
            {compactVolume === 0 ? 'Muted' : `${compactVolume}%`}
          </span>
        </div>
        <ElasticSlider
          value={compactVolume}
          onValueChange={setCompactVolume}
          min={0}
          max={100}
          step={1}
          marks={COMPACT_MARKS}
          detentRadius={9}
          leftIcon={
            compactVolume === 0 ? (
              <VolumeX className="h-3.5 w-3.5" />
            ) : (
              <Volume1 className="h-3.5 w-3.5" />
            )
          }
          rightIcon={<Volume2 className="h-3.5 w-3.5" />}
          formatValue={formatPercent}
          showValue="dragging"
          ariaLabelledBy={compactHeadingId}
        />
      </div>
    );
  }

  const showValueProp: boolean | 'always' | 'dragging' =
    showValueMode === 'hidden' ? false : showValueMode;
  const resolvedDefaultAccent = mounted && theme === 'dark' ? '#ffffff' : '#0a0a0a';

  return (
    <div className="mx-auto flex w-full max-w-[540px] flex-col gap-5">
      {/* Live tactile stage */}
      <div className="flex w-full flex-col justify-center rounded-2xl border border-[var(--hairline)] bg-[var(--surface)] px-6 py-7 sm:px-8">
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <div className="flex items-center gap-2">
            <span
              id={fullHeadingId}
              className="text-[13px] font-medium tracking-[-0.015em] text-[var(--ink)]"
            >
              Studio Monitor
            </span>
            <span className="rounded-full border border-[var(--hairline)] bg-[var(--panel)] px-2 py-0.5 font-mono text-[10px] tracking-[0.04em] text-neutral-600 dark:text-neutral-400 uppercase">
              {value === 0 ? 'Muted' : 'Ch 1–2'}
            </span>
          </div>
          <div className="flex items-baseline gap-2.5 font-mono tabular-nums">
            <span className="text-[11px] text-neutral-600 dark:text-neutral-400">
              Committed {committed}%
            </span>
            <span className="text-[15px] font-semibold tracking-[-0.02em] text-[var(--ink)]">
              {value}%
            </span>
          </div>
        </div>

        <ElasticSlider
          value={value}
          onValueChange={setValue}
          onValueCommit={setCommitted}
          min={0}
          max={100}
          step={step}
          largeStep={largeStep}
          marks={showMarks ? VOLUME_MARKS : undefined}
          detentRadius={detentRadius}
          haptic={haptic}
          accentColor={customAccentColor ?? undefined}
          leftIcon={
            showIcons ? (
              value === 0 ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume1 className="h-4 w-4" />
              )
            ) : undefined
          }
          rightIcon={showIcons ? <Volume2 className="h-4 w-4" /> : undefined}
          formatValue={formatPercent}
          showValue={showValueProp}
          physics={{
            maxOverstretch,
            resistance,
            thinning,
          }}
          disabled={disabled}
          name="studio-volume"
          ariaLabelledBy={fullHeadingId}
        />

        <p className="mt-2 text-center text-[11.5px] tracking-[-0.005em] text-neutral-600 dark:text-neutral-400">
          Drag past either limit to stretch the rail, or glide across labeled detents.
        </p>
      </div>

      {/* Live configuration controls */}
      <div className="rounded-2xl border border-[var(--hairline)] bg-[var(--panel)] p-4">
        <div className="mb-3.5 flex items-center justify-between">
          <span className="font-mono text-[10.5px] font-medium tracking-[0.08em] text-neutral-600 dark:text-neutral-400 uppercase">
            Controls
          </span>
          <span className="font-mono text-[10.5px] text-neutral-600 dark:text-neutral-400">
            Live code synced
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <ColorField
              label="Track fill"
              value={customAccentColor ?? resolvedDefaultAccent}
              onChange={setCustomAccentColor}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-neutral-600 dark:text-neutral-400">
              Value tag
            </span>
            <div className="inline-flex rounded-[9px] border border-[var(--hairline)] bg-[var(--surface)] p-0.5">
              {(
                [
                  { id: 'always', label: 'Always' },
                  { id: 'dragging', label: 'On drag' },
                  { id: 'hidden', label: 'Hidden' },
                ] as const
              ).map((opt) => {
                const active = showValueMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setShowValueMode(opt.id)}
                    className={`flex-1 cursor-pointer rounded-[7px] px-2.5 py-1 text-[11.5px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
                      active
                        ? 'bg-[var(--ink)] text-[var(--paper)]'
                        : 'text-neutral-600 dark:text-neutral-400 hover:text-[var(--ink)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-neutral-600 dark:text-neutral-400">
              Step / Shift step
            </span>
            <div className="inline-flex rounded-[9px] border border-[var(--hairline)] bg-[var(--surface)] p-0.5">
              {[
                { s: 1, l: 10, label: '1 / 10' },
                { s: 5, l: 25, label: '5 / 25' },
                { s: 10, l: 25, label: '10 / 25' },
              ].map((opt) => {
                const active = step === opt.s && largeStep === opt.l;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setStep(opt.s);
                      setLargeStep(opt.l);
                    }}
                    className={`flex-1 cursor-pointer rounded-[7px] px-2 py-1 font-mono text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
                      active
                        ? 'bg-[var(--ink)] text-[var(--paper)]'
                        : 'text-neutral-600 dark:text-neutral-400 hover:text-[var(--ink)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="es-overstretch"
              className="flex justify-between text-[12px] text-neutral-600 dark:text-neutral-400"
            >
              <span>Max overstretch</span>
              <span className="font-mono text-[11px] text-[var(--ink)] tabular-nums">
                {maxOverstretch}px
              </span>
            </label>
            <input
              id="es-overstretch"
              type="range"
              min={0}
              max={42}
              step={2}
              value={maxOverstretch}
              onChange={(e) => setMaxOverstretch(Number(e.target.value))}
              className="accent-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="es-resistance"
              className="flex justify-between text-[12px] text-neutral-600 dark:text-neutral-400"
            >
              <span>Rubber pull</span>
              <span className="font-mono text-[11px] text-[var(--ink)] tabular-nums">
                {resistance.toFixed(2)}
              </span>
            </label>
            <input
              id="es-resistance"
              type="range"
              min={0.14}
              max={0.74}
              step={0.04}
              value={resistance}
              onChange={(e) => setResistance(Number(e.target.value))}
              className="accent-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="es-thinning"
              className="flex justify-between text-[12px] text-neutral-600 dark:text-neutral-400"
            >
              <span>Rail thinning</span>
              <span className="font-mono text-[11px] text-[var(--ink)] tabular-nums">
                {Math.round(thinning * 100)}%
              </span>
            </label>
            <input
              id="es-thinning"
              type="range"
              min={0}
              max={0.55}
              step={0.05}
              value={thinning}
              onChange={(e) => setThinning(Number(e.target.value))}
              className="accent-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="es-detent-radius"
              className="flex justify-between text-[12px] text-neutral-600 dark:text-neutral-400"
            >
              <span>Detent radius</span>
              <span className="font-mono text-[11px] text-[var(--ink)] tabular-nums">
                {detentRadius}px
              </span>
            </label>
            <input
              id="es-detent-radius"
              type="range"
              min={0}
              max={20}
              step={1}
              value={detentRadius}
              disabled={!showMarks}
              onChange={(e) => setDetentRadius(Number(e.target.value))}
              className="accent-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] disabled:opacity-40"
            />
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-0.5 sm:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] text-[var(--ink)]">
              <input
                type="checkbox"
                checked={showMarks}
                onChange={(e) => setShowMarks(e.target.checked)}
                className="accent-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
              />
              Detent marks
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] text-[var(--ink)]">
              <input
                type="checkbox"
                checked={showIcons}
                onChange={(e) => setShowIcons(e.target.checked)}
                className="accent-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
              />
              End icons
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] text-[var(--ink)]">
              <input
                type="checkbox"
                checked={haptic}
                onChange={(e) => setHaptic(e.target.checked)}
                className="accent-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
              />
              Haptic pulse
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] text-[var(--ink)]">
              <input
                type="checkbox"
                checked={disabled}
                onChange={(e) => setDisabled(e.target.checked)}
                className="accent-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
              />
              Disabled
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Tactile single-value slider with rubber overstretch past limits, anchored spring recoil, swaying value badge, and magnetic detent marks.',
  dependencies: ['motion', 'lucide-react'],
  usage: buildPlaygroundCode(DEFAULTS),
  props: [
    {
      name: 'value',
      type: 'number',
      description: 'Controlled numeric slider value.',
    },
    {
      name: 'defaultValue',
      type: 'number',
      default: 'midpoint',
      description:
        'Initial value when uncontrolled; defaults to the normalized midpoint of [min, max].',
    },
    {
      name: 'min',
      type: 'number',
      default: '0',
      description: 'Lower numeric bound of the slider range.',
    },
    {
      name: 'max',
      type: 'number',
      default: '100',
      description: 'Upper numeric bound of the slider range.',
    },
    {
      name: 'step',
      type: 'number',
      default: '1',
      description:
        'Step increment for pointer dragging and Arrow keys (supports decimals).',
    },
    {
      name: 'largeStep',
      type: 'number',
      default: '10 * step',
      description: 'Step increment for Shift+Arrow and PageUp/PageDown keys.',
    },
    {
      name: 'onValueChange',
      type: '(value: number) => void',
      description:
        'Called live during drag, rail tap, mark click, or keyboard navigation.',
    },
    {
      name: 'onValueCommit',
      type: '(value: number) => void',
      description:
        'Called once when a pointer drag releases or a keyboard/mark change commits.',
    },
    {
      name: 'marks',
      type: 'readonly ElasticSliderMark[]',
      description:
        'Optional array of { value, label? } detents rendered along the rail.',
    },
    {
      name: 'detentRadius',
      type: 'number',
      default: '10',
      description:
        'Pixel radius within which pointer drags magnetically snap to a mark (0 disables snapping).',
    },
    {
      name: 'haptic',
      type: 'boolean',
      default: 'false',
      description:
        'Opt-in gentle vibration feedback via navigator.vibrate when snapping onto a detent.',
    },
    {
      name: 'leftIcon',
      type: 'ReactNode',
      description:
        'Optional leading icon displaced smoothly when pulling past min.',
    },
    {
      name: 'rightIcon',
      type: 'ReactNode',
      description:
        'Optional trailing icon displaced smoothly when pulling past max.',
    },
    {
      name: 'formatValue',
      type: '(value: number) => string',
      default: 'String',
      description: 'Formatter for the swaying value tag and aria-valuetext.',
    },
    {
      name: 'showValue',
      type: "boolean | 'always' | 'dragging'",
      default: 'true',
      description:
        'Controls whether the velocity-swaying value tag is always shown, shown on interaction, or hidden.',
    },
    {
      name: 'physics',
      type: 'ElasticSliderPhysics',
      default:
        '{ maxOverstretch: 26, resistance: 0.38, thinning: 0.34, stiffness: 420, damping: 24 }',
      description:
        'Customizes rubber stretch distance, resistance, thinning, and anchored recovery spring.',
    },
    {
      name: 'accentColor',
      type: 'string',
      default: 'adaptive monochrome',
      description:
        'Custom fill and accent color for the active rail, thumb core, and snap pulse. Adapts to light/dark monochrome when omitted and automatically contrasts the thumb and detent dots.',
    },
    {
      name: 'disabled',
      type: 'boolean',
      default: 'false',
      description:
        'Disables pointer, keyboard, and hidden form input interaction.',
    },
    {
      name: 'name',
      type: 'string',
      description:
        'Renders a synchronized hidden input for native HTML form submission.',
    },
    {
      name: 'ariaLabel',
      type: 'string',
      default: "'Slider'",
      description:
        'Accessible name for the slider role when ariaLabelledBy is not provided.',
    },
    {
      name: 'ariaLabelledBy',
      type: 'string',
      description:
        'References an external heading or label element for the slider role.',
    },
    {
      name: 'ariaDescribedBy',
      type: 'string',
      description:
        'References an external description element for the slider role.',
    },
  ],
};
