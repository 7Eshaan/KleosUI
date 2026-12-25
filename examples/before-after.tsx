'use client';

import React, { useState } from 'react';
import { BeforeAfter } from '@/components/kleos/before-after';

const DEFAULTS = {
  value: 50,
  compliance: 0.72,
  showLabels: true,
  disabled: false,
};

function createCoastLayers() {
  return {
    before: (
      /* oxlint-disable-next-line nextjs/no-img-element */
      <img
        src="/images/coast.jpg"
        alt="Mediterranean coast in muted monochrome grade"
        draggable={false}
        className="h-full w-full object-cover"
        style={{ filter: 'grayscale(100%) contrast(1.05) brightness(0.95)' }}
      />
    ),
    after: (
      /* oxlint-disable-next-line nextjs/no-img-element */
      <img
        src="/images/coast.jpg"
        alt="Mediterranean coast in vibrant sunlit color grade"
        draggable={false}
        className="h-full w-full object-cover"
        style={{ filter: 'saturate(1.3) contrast(1.06) brightness(1.02)' }}
      />
    ),
  };
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [value, setValue] = useState(DEFAULTS.value);
  const [compliance, setCompliance] = useState(DEFAULTS.compliance);
  const [showLabels, setShowLabels] = useState(DEFAULTS.showLabels);
  const [disabled, setDisabled] = useState(DEFAULTS.disabled);
  const [hintKey, setHintKey] = useState(0);

  const layers = createCoastLayers();

  if (compact) {
    return (
      <div className="flex w-full items-center justify-center">
        <div className="w-[86%] max-w-[300px]">
          <BeforeAfter
            before={layers.before}
            after={layers.after}
            defaultValue={50}
            beforeLabel="Mono"
            afterLabel="Color"
            hintSweep
            className="aspect-[15/10] w-full shadow-[0_12px_28px_-12px_rgba(15,23,42,0.22)]"
          />
        </div>
      </div>
    );
  }

  const reset = () => {
    setValue(DEFAULTS.value);
    setCompliance(DEFAULTS.compliance);
    setShowLabels(DEFAULTS.showLabels);
    setDisabled(DEFAULTS.disabled);
  };

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex w-full items-center justify-center py-2">
        <div className="w-full max-w-[520px]">
          <BeforeAfter
            key={hintKey}
            before={layers.before}
            after={layers.after}
            value={value}
            onValueChange={setValue}
            beforeLabel={showLabels ? 'Monochrome' : undefined}
            afterLabel={showLabels ? 'Vibrant' : undefined}
            compliance={compliance}
            disabled={disabled}
            hintSweep={hintKey > 0}
            className="aspect-[16/10] w-full shadow-[0_16px_36px_-14px_rgba(15,23,42,0.24)]"
          />
        </div>
      </div>

      <div className="rounded-xl border border-black/[0.08] bg-white/75 p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[11px] font-medium tracking-[0.08em] text-neutral-500 uppercase">
            Parameters
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHintKey((k) => k + 1)}
              className="cursor-pointer rounded-md border border-black/[0.08] bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-700 transition-colors hover:bg-neutral-50 outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              Replay hint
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
          <div className="flex flex-col gap-1">
            <label
              htmlFor="ba-split"
              className="flex justify-between text-xs text-neutral-600"
            >
              <span>Split position</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900">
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
              className="accent-[#1D4ED8]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="ba-compliance"
              className="flex justify-between text-xs text-neutral-600"
            >
              <span>Divider compliance</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900">
                {compliance.toFixed(2)}
              </span>
            </label>
            <input
              id="ba-compliance"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={compliance}
              onChange={(e) => setCompliance(Number(e.target.value))}
              className="accent-[#1D4ED8]"
            />
          </div>

          <div className="flex items-center gap-5 pt-1 sm:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-neutral-700">
              <input
                type="checkbox"
                checked={showLabels}
                onChange={(e) => setShowLabels(e.target.checked)}
                className="accent-[#1D4ED8]"
              />
              Show labels
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-neutral-700">
              <input
                type="checkbox"
                checked={disabled}
                onChange={(e) => setDisabled(e.target.checked)}
                className="accent-[#1D4ED8]"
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
    'Compare two images or views with a draggable divider. Both layers stay aligned as the divider moves.',
  dependencies: ['motion', 'lucide-react'],
  usage: `import { BeforeAfter } from '@/components/kleos/before-after';

export function ColorGradeCompare() {
  return (
    <BeforeAfter
      className="aspect-[16/10] w-full max-w-xl"
      defaultValue={50}
      beforeLabel="RAW"
      afterLabel="Graded"
      hintSweep
      before={
        <img
          src="/photos/coastline-raw.jpg"
          alt="Unedited photo"
          className="h-full w-full object-cover"
        />
      }
      after={
        <img
          src="/photos/coastline-graded.jpg"
          alt="Color graded photo"
          className="h-full w-full object-cover"
        />
      }
    />
  );
}`,
  props: [
    {
      name: 'before',
      type: 'React.ReactNode',
      description: 'Element or content rendered in the left clipped comparison layer.',
    },
    {
      name: 'after',
      type: 'React.ReactNode',
      description: 'Element or content rendered in the right base comparison layer.',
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
      description: 'Called when the user drags, taps, or nudges the slider with the keyboard.',
    },
    {
      name: 'beforeLabel',
      type: 'string',
      description: 'Optional top-left pill label that fades out as the divider nears it.',
    },
    {
      name: 'afterLabel',
      type: 'string',
      description: 'Optional top-right pill label that fades out as the divider nears it.',
    },
    {
      name: 'hintSweep',
      type: 'boolean',
      default: 'false',
      description: 'Runs a subtle one-time spring sweep when first scrolled into view.',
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
      description: 'Divider filament bend flexibility from 0 (rigid line) to 1 (fluid trail).',
    },
    {
      name: 'ariaLabel',
      type: 'string',
      default: "'Before and after comparison slider'",
      description: 'Accessible label announced on the slider element.',
    },
  ],
};
