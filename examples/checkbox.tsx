'use client';

import React, { useMemo, useState } from 'react';
import {
  Checkbox,
  type CheckboxSize,
  type CheckedState,
} from '@/components/kleos/checkbox';
import { usePlaygroundCode } from '@/lib/playground';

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

const CHECKBOX_DARK_CLASS =
  '[&_label]:text-[var(--ink,#171715)] [&_p]:text-[var(--ink-muted,#5c5b56)] [&_input:not(:checked):not(:indeterminate)+span]:dark:bg-[#1e222d] [&_input:not(:checked):not(:indeterminate)+span]:dark:border-white/25';

const CHECKBOX_INVALID_DARK_CLASS =
  '[&_label]:text-[var(--ink,#171715)] [&_p]:text-[var(--ink-muted,#5c5b56)] [&_input:not(:checked):not(:indeterminate)+span]:dark:bg-[#1e222d]';

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [selected, setSelected] = useState<string[]>([
    'pref-motion',
    'pref-shortcuts',
  ]);
  const [size, setSize] = useState<CheckboxSize>('md');
  const [showDescriptions, setShowDescriptions] = useState<boolean>(true);
  const [disabled, setDisabled] = useState<boolean>(false);
  const [invalid, setInvalid] = useState<boolean>(false);
  const [submittedPayload, setSubmittedPayload] = useState<string | null>(null);

  const generatedCode = useMemo(() => {
    if (compact) return null;

    const itemLiterals = ITEMS.map(
      (item) =>
        `  { id: ${JSON.stringify(item.id)}, label: ${JSON.stringify(item.label)}, description: ${JSON.stringify(item.description)}, value: ${JSON.stringify(item.value)} },`,
    );

    const sharedProps: string[] = [];
    if (size !== 'md') {
      sharedProps.push(`size=${JSON.stringify(size)}`);
    }
    if (disabled) {
      sharedProps.push('disabled');
    }
    if (invalid) {
      sharedProps.push('invalid');
    }

    const parentProps = [
      ...sharedProps.map((p) => `          ${p}`),
      '          checked={parentState}',
      '          onCheckedChange={toggleAll}',
      '          label="Select all preferences"',
      ...(showDescriptions
        ? ['          description={`${selected.length} of ${ITEMS.length} enabled`}']
        : []),
    ];

    const childProps = [
      '            key={item.id}',
      '            id={item.id}',
      '            name="preferences"',
      '            value={item.value}',
      ...sharedProps.map((p) => `            ${p}`),
      '            checked={selected.includes(item.id)}',
      '            onCheckedChange={() => toggleItem(item.id)}',
      '            label={item.label}',
      ...(showDescriptions ? ['            description={item.description}'] : []),
    ];

    return [
      "'use client';",
      '',
      "import { useState, type FormEvent } from 'react';",
      "import { Checkbox, type CheckedState } from '@/components/kleos/checkbox';",
      '',
      'const ITEMS = [',
      ...itemLiterals,
      '] as const;',
      '',
      'export function PreferencesChecklist() {',
      `  const [selected, setSelected] = useState<string[]>([${selected.map((id) => JSON.stringify(id)).join(', ')}]);`,
      '',
      '  const allChecked = selected.length === ITEMS.length;',
      '  const parentState: CheckedState = allChecked',
      '    ? true',
      '    : selected.length === 0',
      '      ? false',
      "      : 'indeterminate';",
      '',
      '  const toggleAll = () => {',
      '    setSelected(allChecked ? [] : ITEMS.map((item) => item.id));',
      '  };',
      '',
      '  const toggleItem = (id: string) => {',
      '    setSelected((prev) =>',
      '      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],',
      '    );',
      '  };',
      '',
      '  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {',
      '    event.preventDefault();',
      '    const values = new FormData(event.currentTarget).getAll(\'preferences\');',
      '    console.log(values);',
      '  };',
      '',
      '  return (',
      '    <form onSubmit={handleSubmit} className="w-full max-w-md space-y-4">',
      `      <fieldset${disabled ? ' disabled' : ''} className="space-y-3.5">`,
      '        <legend className="sr-only">Workspace preferences</legend>',
      '        <Checkbox',
      ...parentProps,
      '        />',
      '        <div className="space-y-3 pl-6">',
      '          {ITEMS.map((item) => (',
      '            <Checkbox',
      ...childProps,
      '            />',
      '          ))}',
      '        </div>',
      '      </fieldset>',
      '      <button',
      '        type="submit"',
      ...(disabled ? ['        disabled'] : []),
      '        className="rounded-lg bg-[#243df5] px-3.5 py-1.5 text-xs font-medium text-white disabled:opacity-45"',
      '      >',
      '        Submit form',
      '      </button>',
      '    </form>',
      '  );',
      '}',
    ].join('\n');
  }, [compact, selected, size, showDescriptions, disabled, invalid]);

  usePlaygroundCode(compact ? null : generatedCode);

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
      <div className="flex h-full min-h-[200px] w-full items-center justify-center px-3">
        <div className="w-full max-w-[260px] rounded-2xl border border-[var(--hairline,rgba(23,23,21,0.1))] bg-[var(--surface,#ffffff)]/95 p-3.5 shadow-[0_1px_2px_rgba(23,23,21,0.04)] dark:shadow-none">
          <div className="border-b border-[var(--hairline,rgba(23,23,21,0.08))] pb-2">
            <Checkbox
              size="sm"
              checked={parentState}
              onCheckedChange={handleToggleAll}
              className={CHECKBOX_DARK_CLASS}
              label={
                <span className="font-semibold text-[var(--ink,#171715)]">
                  Workspace cues ({selected.length}/{ITEMS.length})
                </span>
              }
            />
          </div>
          <div className="mt-2 flex flex-col gap-1.5 pl-4">
            {ITEMS.map((item) => (
              <Checkbox
                key={item.id}
                size="sm"
                checked={selected.includes(item.id)}
                onCheckedChange={() => handleToggleItem(item.id)}
                className={CHECKBOX_DARK_CLASS}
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

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 font-sans text-[var(--ink,#171715)]">
      <div className="flex min-h-[260px] w-full items-center justify-center rounded-2xl border border-[var(--hairline,rgba(23,23,21,0.1))] bg-[#faf9f5] px-4 py-8 dark:bg-[#16171b] sm:px-6 sm:py-10">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-md rounded-2xl border border-[var(--hairline,rgba(23,23,21,0.1))] bg-[var(--surface,#ffffff)] p-4 shadow-[0_1px_3px_rgba(23,23,21,0.05)] dark:shadow-none sm:p-6"
        >
          <fieldset disabled={disabled} className="flex flex-col">
            <legend className="sr-only">Workspace preferences</legend>

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline,rgba(23,23,21,0.1))] pb-3.5">
              <Checkbox
                size={size}
                disabled={disabled}
                invalid={invalid}
                checked={parentState}
                onCheckedChange={handleToggleAll}
                className={invalid ? CHECKBOX_INVALID_DARK_CLASS : CHECKBOX_DARK_CLASS}
                label="Select all preferences"
                description={
                  showDescriptions
                    ? `${selected.length} of ${ITEMS.length} enabled`
                    : undefined
                }
              />
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-medium ${
                  invalid
                    ? 'bg-red-500/12 text-red-600 dark:text-red-400'
                    : 'bg-[var(--cobalt,#243df5)]/10 text-[var(--cobalt,#243df5)]'
                }`}
              >
                {parentState === 'indeterminate'
                  ? 'mixed'
                  : parentState
                    ? 'all'
                    : 'none'}
              </span>
            </div>

            <div className="mt-4 flex flex-col gap-3.5 pl-4 sm:pl-6">
              {ITEMS.map((item) => (
                <Checkbox
                  key={item.id}
                  id={item.id}
                  name="preferences"
                  value={item.value}
                  size={size}
                  disabled={disabled}
                  invalid={invalid}
                  checked={selected.includes(item.id)}
                  onCheckedChange={() => handleToggleItem(item.id)}
                  className={invalid ? CHECKBOX_INVALID_DARK_CLASS : CHECKBOX_DARK_CLASS}
                  label={item.label}
                  description={showDescriptions ? item.description : undefined}
                />
              ))}
            </div>

            {invalid ? (
              <p
                role="alert"
                className="mt-3 text-xs font-medium text-red-600 dark:text-red-400"
              >
                Please confirm at least one workspace preference before continuing.
              </p>
            ) : null}
          </fieldset>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline,rgba(23,23,21,0.1))] pt-4">
            <span className="min-w-0 truncate font-mono text-[11px] text-[var(--ink-muted,#5c5b56)]">
              {submittedPayload ? `FormData: ${submittedPayload}` : 'Native <form> ready'}
            </span>
            <button
              type="submit"
              disabled={disabled}
              className="shrink-0 rounded-lg bg-[var(--primary,#243df5)] px-3.5 py-1.5 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cobalt,#243df5)]"
            >
              Submit form
            </button>
          </div>
        </form>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--hairline,rgba(23,23,21,0.1))] bg-[var(--panel,#f7f6f1)] p-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#5c5b56)] uppercase">
            Size
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(['sm', 'md', 'lg'] as const).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={size === s}
                onClick={() => setSize(s)}
                className={`rounded-md px-3 py-1 text-xs font-medium uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cobalt,#243df5)] ${
                  size === s
                    ? 'bg-[var(--primary,#243df5)] text-white'
                    : 'bg-[var(--surface,#ffffff)] text-[var(--ink-muted,#5c5b56)] ring-1 ring-[var(--hairline,rgba(23,23,21,0.1))] hover:text-[var(--ink,#171715)] dark:hover:bg-white/[0.06]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#5c5b56)] uppercase">
            States &amp; Copy
          </span>
          <div className="flex flex-wrap gap-3.5 pt-0.5 text-xs font-medium text-[var(--ink,#171715)]">
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={showDescriptions}
                onChange={(e) => setShowDescriptions(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[var(--primary,#243df5)]"
              />
              Descriptions
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={invalid}
                onChange={(e) => setInvalid(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[var(--primary,#243df5)]"
              />
              Invalid
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={disabled}
                onChange={(e) => setDisabled(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[var(--primary,#243df5)]"
              />
              Disabled
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
