'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  Checkbox,
  type CheckboxSize,
  type CheckedState,
} from '@/components/kleos/checkbox';

interface PreferenceItem {
  id: string;
  label: string;
  description: string;
  value: string;
}

const ITEMS: PreferenceItem[] = [
  {
    id: 'pref-motion',
    label: 'Spring micro-motion',
    description: 'Use physics-based transitions across interactive controls.',
    value: 'spring-motion',
  },
  {
    id: 'pref-shortcuts',
    label: 'Keyboard shortcuts',
    description: 'Enable quick command navigation from any focused panel.',
    value: 'keyboard-shortcuts',
  },
  {
    id: 'pref-audio',
    label: 'Subtle tactile cues',
    description: 'Play soft synthesized ticks when toggling tabs or filters.',
    value: 'tactile-audio',
  },
];

export const meta = {
  description:
    'A native checkbox with an animated checkmark and a mixed state for partially selected groups.',
  dependencies: ['motion'],
  usage: `'use client';

import { useState } from 'react';
import { Checkbox, type CheckedState } from '@/components/kleos/checkbox';

export function ConsentCheckbox() {
  const [checked, setChecked] = useState<CheckedState>(true);

  return (
    <Checkbox
      name="newsletter"
      value="subscribed"
      checked={checked}
      onCheckedChange={setChecked}
      label="Release notes"
      description="Receive quarterly updates when new components ship."
    />
  );
}`,
  props: [
    {
      name: 'checked',
      type: "boolean | 'indeterminate'",
      description: 'Controlled checked or mixed indeterminate state.',
    },
    {
      name: 'defaultChecked',
      type: "boolean | 'indeterminate'",
      default: 'false',
      description: 'Initial checked state when uncontrolled.',
    },
    {
      name: 'onCheckedChange',
      type: "(checked: boolean | 'indeterminate') => void",
      description: 'Callback invoked whenever the checkbox state changes.',
    },
    {
      name: 'disabled',
      type: 'boolean',
      default: 'false',
      description: 'Prevents interaction and excludes the input from form submission.',
    },
    {
      name: 'required',
      type: 'boolean',
      default: 'false',
      description: 'Marks the underlying native input as required.',
    },
    {
      name: 'name',
      type: 'string',
      description: 'Native input name attribute used during form submission.',
    },
    {
      name: 'value',
      type: 'string',
      default: "'on'",
      description: 'Native input value submitted when checked.',
    },
    {
      name: 'form',
      type: 'string',
      description: 'Associates the checkbox with a form element by ID.',
    },
    {
      name: 'id',
      type: 'string',
      description: 'Custom ID for linking external <label htmlFor="..."> elements.',
    },
    {
      name: 'label',
      type: 'React.ReactNode',
      description: 'Optional visible label rendered alongside the control.',
    },
    {
      name: 'description',
      type: 'React.ReactNode',
      description: 'Optional helper copy automatically wired via aria-describedby.',
    },
    {
      name: 'size',
      type: "'sm' | 'md' | 'lg'",
      default: "'md'",
      description: 'Visual size of the checkbox and label.',
    },
    {
      name: 'invalid',
      type: 'boolean',
      default: 'false',
      description: 'Applies error styling and sets aria-invalid.',
    },
    {
      name: 'aria-label',
      type: 'string',
      description: 'Accessible label for standalone checkboxes without a visible label.',
    },
    {
      name: 'aria-labelledby',
      type: 'string',
      description: 'References external labelling element IDs.',
    },
    {
      name: 'aria-describedby',
      type: 'string',
      description: 'References external description element IDs (merged with description).',
    },
    {
      name: 'className',
      type: 'string',
      description: 'Additional CSS classes on the outer container.',
    },
  ],
};

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [selected, setSelected] = useState<string[]>([
    'pref-motion',
    'pref-shortcuts',
  ]);
  const [size, setSize] = useState<CheckboxSize>('md');
  const [showDescriptions, setShowDescriptions] = useState<boolean>(true);
  const [disabled, setDisabled] = useState<boolean>(false);
  const [submittedPayload, setSubmittedPayload] = useState<string | null>(null);

  const allChecked = selected.length === ITEMS.length;
  const noneChecked = selected.length === 0;
  const parentState: CheckedState = allChecked
    ? true
    : noneChecked
      ? false
      : 'indeterminate';

  const handleToggleAll = () => {
    setSelected(allChecked ? [] : ITEMS.map((item) => item.id));
  };

  const handleToggleItem = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  if (compact) {
    return (
      <div className="flex h-full min-h-[200px] w-full items-center justify-center px-4">
        <div className="w-full max-w-[260px] rounded-2xl border border-[#171715]/10 bg-white/90 p-4 shadow-[0_1px_2px_rgba(23,23,21,0.04)]">
          <div className="border-b border-[#171715]/8 pb-2.5">
            <Checkbox
              size="sm"
              checked={parentState}
              onCheckedChange={handleToggleAll}
              label={
                <span className="font-semibold text-[#171715]">
                  Workspace cues ({selected.length}/{ITEMS.length})
                </span>
              }
            />
          </div>
          <div className="mt-2.5 flex flex-col gap-2 pl-5">
            {ITEMS.map((item) => (
              <Checkbox
                key={item.id}
                size="sm"
                checked={selected.includes(item.id)}
                onCheckedChange={() => handleToggleItem(item.id)}
                label={item.label}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const values = formData.getAll('preferences').map(String);
    setSubmittedPayload(
      values.length > 0 ? values.join(', ') : '(none selected)',
    );
  };

  const handleReset = () => {
    setSelected(['pref-motion', 'pref-shortcuts']);
    setSize('md');
    setShowDescriptions(true);
    setDisabled(false);
    setSubmittedPayload(null);
  };

  return (
    <div className="flex w-full flex-col gap-6 font-sans text-[#171715]">
      <div className="flex min-h-[260px] w-full items-center justify-center rounded-2xl border border-[#171715]/10 bg-[#faf9f5] px-6 py-10">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-md rounded-2xl border border-[#171715]/10 bg-white p-6 shadow-[0_1px_3px_rgba(23,23,21,0.05)]"
        >
          <fieldset disabled={disabled} className="flex flex-col">
            <legend className="sr-only">Workspace preferences</legend>

            <div className="flex items-center justify-between border-b border-[#171715]/10 pb-3.5">
              <Checkbox
                size={size}
                disabled={disabled}
                checked={parentState}
                onCheckedChange={handleToggleAll}
                label="Select all preferences"
                description={
                  showDescriptions
                    ? `${selected.length} of ${ITEMS.length} enabled`
                    : undefined
                }
              />
              <span className="rounded-full bg-[#243df5]/[0.08] px-2 py-0.5 font-mono text-[11px] font-medium text-[#243df5]">
                {parentState === 'indeterminate'
                  ? 'mixed'
                  : parentState
                    ? 'all'
                    : 'none'}
              </span>
            </div>

            <div className="mt-4 flex flex-col gap-3.5 pl-6">
              {ITEMS.map((item) => (
                <Checkbox
                  key={item.id}
                  id={item.id}
                  name="preferences"
                  value={item.value}
                  size={size}
                  disabled={disabled}
                  checked={selected.includes(item.id)}
                  onCheckedChange={() => handleToggleItem(item.id)}
                  label={item.label}
                  description={showDescriptions ? item.description : undefined}
                />
              ))}
            </div>
          </fieldset>

          <div className="mt-6 flex items-center justify-between border-t border-[#171715]/10 pt-4">
            <span className="truncate font-mono text-[11px] text-[#171715]/70">
              {submittedPayload ? `FormData: ${submittedPayload}` : 'Native <form> ready'}
            </span>
            <button
              type="submit"
              disabled={disabled}
              className="rounded-lg bg-[#243df5] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1c33d9] disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5]"
            >
              Submit form
            </button>
          </div>
        </form>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#171715]/10 bg-[#f7f6f1] p-4 sm:grid-cols-3">
        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase">
            Size
          </span>
          <div className="flex gap-1.5">
            {(['sm', 'md', 'lg'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSize(s)}
                className={`rounded-md px-3 py-1 text-xs font-medium uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5] ${
                  size === s
                    ? 'bg-[#243df5] text-white'
                    : 'bg-white text-[#171715]/80 ring-1 ring-[#171715]/10 hover:text-[#171715]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase">
            Options
          </span>
          <div className="flex flex-wrap gap-3 pt-0.5 text-xs font-medium text-[#171715]/80">
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={showDescriptions}
                onChange={(e) => setShowDescriptions(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[#243df5]"
              />
              Descriptions
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={disabled}
                onChange={(e) => setDisabled(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[#243df5]"
              />
              Disabled
            </label>
          </div>
        </div>

        <div className="flex items-end justify-end">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1.5 text-xs font-medium text-[#171715] ring-1 ring-[#171715]/12 transition-colors hover:bg-[#171715]/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
