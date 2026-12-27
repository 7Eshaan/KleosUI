'use client';

import React, { useMemo, useState } from 'react';
import {
  SignaturePad,
  type SignatureData,
} from '@/components/kleos/signature-pad';
import { usePlaygroundCode } from '@/lib/playground';

interface InkPreset {
  readonly id: string;
  readonly name: string;
  readonly value: string;
  readonly swatch: string;
}

const INK_PRESETS: readonly InkPreset[] = [
  { id: 'auto', name: 'Auto Ink', value: 'currentColor', swatch: '#18181B' },
  { id: 'cobalt', name: 'Cobalt', value: '#243DF5', swatch: '#243DF5' },
  { id: 'midnight', name: 'Midnight', value: '#1E3A8A', swatch: '#1E3A8A' },
  { id: 'sepia', name: 'Sepia', value: '#7C2D12', swatch: '#7C2D12' },
  { id: 'emerald', name: 'Pine', value: '#047857', swatch: '#047857' },
];

const FOLD_OPTIONS = [
  { label: 'Manual', value: 0 },
  { label: '1.0s', value: 1000 },
  { label: '1.6s', value: 1600 },
  { label: '2.6s', value: 2600 },
] as const;

const RADIUS_OPTIONS = [
  { label: 'Crisp', value: 8 },
  { label: 'Paper', value: 16 },
  { label: 'Soft', value: 24 },
] as const;

interface DemoConfig {
  inkColor: string;
  penWeight: number;
  smoothing: number;
  autoFoldDelay: number;
  radius: number;
  rewind: boolean;
  allowManualConfirm: boolean;
  allowTypedFallback: boolean;
  disabled: boolean;
}

const DEFAULTS: DemoConfig = {
  inkColor: 'currentColor',
  penWeight: 3.2,
  smoothing: 0.55,
  autoFoldDelay: 1600,
  radius: 16,
  rewind: true,
  allowManualConfirm: true,
  allowTypedFallback: true,
  disabled: false,
};

function buildUsageCode(config: DemoConfig): string {
  const inkProp =
    config.inkColor !== 'currentColor'
      ? `\n      inkColor={${JSON.stringify(config.inkColor)}}`
      : '';
  const disabledProp = config.disabled ? '\n      disabled' : '';

  return `'use client';

import { SignaturePad, type SignatureData } from '@/components/kleos/signature-pad';

export function DocumentSignSlip() {
  const handleComplete = (data: SignatureData) => {
    console.log('Signed strokes:', data.strokes.length);
  };

  return (
    <div className="w-full max-w-[380px]">
      <SignaturePad${inkProp}
        penWeight={${Number(config.penWeight.toFixed(1))}}
        smoothing={${Number(config.smoothing.toFixed(2))}}
        autoFoldDelay={${config.autoFoldDelay}}
        radius={${config.radius}}
        rewind={${config.rewind}}
        allowManualConfirm={${config.allowManualConfirm}}
        allowTypedFallback={${config.allowTypedFallback}}${disabledProp}
        placeholder="Sign here"
        signedLabel="Signed"
        onComplete={handleComplete}
      />
    </div>
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [inkColor, setInkColor] = useState<string>(DEFAULTS.inkColor);
  const [penWeight, setPenWeight] = useState(DEFAULTS.penWeight);
  const [smoothing, setSmoothing] = useState(DEFAULTS.smoothing);
  const [autoFoldDelay, setAutoFoldDelay] = useState<number>(
    DEFAULTS.autoFoldDelay,
  );
  const [radius, setRadius] = useState<number>(DEFAULTS.radius);
  const [rewind, setRewind] = useState(DEFAULTS.rewind);
  const [allowManualConfirm, setAllowManualConfirm] = useState(
    DEFAULTS.allowManualConfirm,
  );
  const [allowTypedFallback, setAllowTypedFallback] = useState(
    DEFAULTS.allowTypedFallback,
  );
  const [disabled, setDisabled] = useState(DEFAULTS.disabled);

  const [strokeCount, setStrokeCount] = useState(0);
  const [signed, setSigned] = useState(false);

  const code = useMemo(
    () =>
      buildUsageCode({
        inkColor,
        penWeight,
        smoothing,
        autoFoldDelay,
        radius,
        rewind,
        allowManualConfirm,
        allowTypedFallback,
        disabled,
      }),
    [
      allowManualConfirm,
      allowTypedFallback,
      autoFoldDelay,
      disabled,
      inkColor,
      penWeight,
      radius,
      rewind,
      smoothing,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    return (
      <div className="flex w-full items-center justify-center px-1">
        <div className="w-full max-w-[288px]">
          <SignaturePad
            height={156}
            radius={14}
            autoFoldDelay={1500}
            allowTypedFallback={false}
          />
        </div>
      </div>
    );
  }

  const handleChange = (data: SignatureData) => {
    setStrokeCount(data.strokes.length);
    if (data.isEmpty) setSigned(false);
  };

  const handleComplete = (data: SignatureData) => {
    setStrokeCount(data.strokes.length);
    setSigned(true);
  };

  const handleReopen = () => {
    setSigned(false);
    setStrokeCount(0);
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      <div className="flex min-h-[250px] w-full flex-col items-center justify-center gap-3 rounded-2xl border border-black/[0.06] bg-[#F4F1EA] px-4 py-8 sm:min-h-[270px] sm:px-8 dark:border-white/[0.08] dark:bg-slate-950/85">
        <div className="w-full max-w-[380px]">
          <SignaturePad
            inkColor={inkColor}
            penWeight={penWeight}
            smoothing={smoothing}
            autoFoldDelay={autoFoldDelay}
            radius={radius}
            rewind={rewind}
            allowManualConfirm={allowManualConfirm}
            allowTypedFallback={allowTypedFallback}
            disabled={disabled}
            onChange={handleChange}
            onComplete={handleComplete}
            onReopen={handleReopen}
            onClear={() => {
              setStrokeCount(0);
              setSigned(false);
            }}
          />
        </div>
        <span className="text-center font-mono text-[10.5px] tabular-nums text-neutral-500 dark:text-slate-400">
          {signed
            ? 'Signed · Activate the pill to reopen for a fresh signature'
            : strokeCount > 0
              ? `${strokeCount} ${strokeCount === 1 ? 'stroke' : 'strokes'}${autoFoldDelay > 0 ? ` · Auto-folds after ${(autoFoldDelay / 1000).toFixed(1)}s` : ' · Press Done to confirm'}`
              : 'Draw on the slip or switch to Type for keyboard entry'}
        </span>
      </div>

      <div className="rounded-xl border border-black/[0.08] bg-white/80 p-4 dark:border-white/[0.1] dark:bg-slate-900/75">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[11px] font-medium tracking-[0.08em] text-neutral-500 uppercase dark:text-slate-400">
            Parameters
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-xs text-neutral-600 dark:text-slate-300">
              Ink
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {INK_PRESETS.map((preset) => {
                const active = inkColor === preset.value;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setInkColor(preset.value)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#243df5] ${
                      active
                        ? 'border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-slate-950'
                        : 'border-black/[0.09] bg-white text-neutral-700 hover:bg-neutral-50 dark:border-white/[0.12] dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-full border border-black/20 dark:border-white/25"
                      style={{ backgroundColor: preset.swatch }}
                    />
                    {preset.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="sp-weight"
              className="flex justify-between text-xs text-neutral-600 dark:text-slate-300"
            >
              <span>Pen weight</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900 dark:text-slate-100">
                {penWeight.toFixed(1)}
              </span>
            </label>
            <input
              id="sp-weight"
              type="range"
              min={1.8}
              max={5.6}
              step={0.2}
              value={penWeight}
              onChange={(e) => setPenWeight(Number(e.target.value))}
              className="accent-[#243df5]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="sp-smooth"
              className="flex justify-between text-xs text-neutral-600 dark:text-slate-300"
            >
              <span>Smoothing</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900 dark:text-slate-100">
                {Math.round(smoothing * 100)}%
              </span>
            </label>
            <input
              id="sp-smooth"
              type="range"
              min={0}
              max={0.9}
              step={0.05}
              value={smoothing}
              onChange={(e) => setSmoothing(Number(e.target.value))}
              className="accent-[#243df5]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs text-neutral-600 dark:text-slate-300">
              Auto-fold pause
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {FOLD_OPTIONS.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  aria-pressed={autoFoldDelay === opt.value}
                  onClick={() => setAutoFoldDelay(opt.value)}
                  className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#243df5] ${
                    autoFoldDelay === opt.value
                      ? 'border-[#243df5] bg-[#243df5] text-white'
                      : 'border-black/[0.09] bg-white text-neutral-700 hover:bg-neutral-50 dark:border-white/[0.12] dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs text-neutral-600 dark:text-slate-300">
              Corner radius
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {RADIUS_OPTIONS.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  aria-pressed={radius === opt.value}
                  onClick={() => setRadius(opt.value)}
                  className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#243df5] ${
                    radius === opt.value
                      ? 'border-[#243df5] bg-[#243df5] text-white'
                      : 'border-black/[0.09] bg-white text-neutral-700 hover:bg-neutral-50 dark:border-white/[0.12] dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-0.5 sm:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-neutral-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={rewind}
                onChange={(e) => setRewind(e.target.checked)}
                className="accent-[#243df5]"
              />
              Reverse rewind
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-neutral-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={allowManualConfirm}
                onChange={(e) => setAllowManualConfirm(e.target.checked)}
                className="accent-[#243df5]"
              />
              Manual confirm
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-neutral-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={allowTypedFallback}
                onChange={(e) => setAllowTypedFallback(e.target.checked)}
                className="accent-[#243df5]"
              />
              Typed fallback
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-neutral-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={disabled}
                onChange={(e) => setDisabled(e.target.checked)}
                className="accent-[#243df5]"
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
    'Tactile paper signing slip with velocity- and pressure-sensitive variable-width SVG ink, reverse stroke rewind on undo and clear, and an idle auto-fold into a compact Signed pill.',
  dependencies: ['lucide-react', 'motion'],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'inkColor',
      type: 'string',
      default: "'currentColor'",
      description: 'Ink color for drawn and typed signatures (defaults to adapting automatically to light and dark surfaces).',
    },
    {
      name: 'penWeight',
      type: 'number',
      default: '3.2',
      description: 'Base pen nib thickness in SVG units (1.4 to 7).',
    },
    {
      name: 'smoothing',
      type: 'number',
      default: '0.55',
      description: 'Velocity and path smoothing factor from 0 (raw) to 0.95 (silky).',
    },
    {
      name: 'rewind',
      type: 'boolean',
      default: 'true',
      description: 'Plays a reverse stroke rewind animation when undoing or clearing.',
    },
    {
      name: 'autoFoldDelay',
      type: 'number',
      default: '1600',
      description: 'Idle pause in milliseconds before softening and morphing into the Signed pill (0 disables auto-fold).',
    },
    {
      name: 'radius',
      type: 'number',
      default: '16',
      description: 'Outer corner radius of the signing slip in pixels.',
    },
    {
      name: 'placeholder',
      type: 'string',
      default: "'Sign here'",
      description: 'Understated baseline prompt shown before ink is added.',
    },
    {
      name: 'signedLabel',
      type: 'string',
      default: "'Signed'",
      description: 'Confirmation text rendered inside the folded pill.',
    },
    {
      name: 'allowManualConfirm',
      type: 'boolean',
      default: 'true',
      description: 'Displays a manual Done button for immediate confirmation.',
    },
    {
      name: 'allowTypedFallback',
      type: 'boolean',
      default: 'true',
      description: 'Offers a keyboard-accessible typed signature alternative.',
    },
    {
      name: 'disabled',
      type: 'boolean',
      default: 'false',
      description: 'Disables drawing, typing, and confirmation interactions.',
    },
    {
      name: 'width',
      type: 'number | string',
      default: "'100%'",
      description: 'Width of the signing slip container.',
    },
    {
      name: 'height',
      type: 'number',
      default: '172',
      description: 'Height of the open signing slip in pixels.',
    },
    {
      name: 'onChange',
      type: '(data: SignatureData) => void',
      description: 'Called whenever strokes or typed signature content changes with reusable SVG and point data.',
    },
    {
      name: 'onComplete',
      type: '(data: SignatureData) => void',
      description: 'Called once per confirmation when the slip folds into the Signed pill.',
    },
    {
      name: 'onClear',
      type: '() => void',
      description: 'Called when the pad is cleared.',
    },
    {
      name: 'onReopen',
      type: '() => void',
      description: 'Called when the user reopens the pad from the folded Signed pill.',
    },
  ],
};
