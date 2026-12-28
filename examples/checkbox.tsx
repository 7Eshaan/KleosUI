'use client';

import React, { useMemo, useState } from 'react';
import {
  Checkbox,
  type CheckboxSize,
  type CheckedState,
} from '@/components/kleos/checkbox';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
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
      description:
        'Prevents interaction and excludes the input from form submission.',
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
      description:
        'Custom ID for linking external <label htmlFor="..."> elements.',
    },
    {
      name: 'label',
      type: 'React.ReactNode',
      description: 'Optional visible label rendered alongside the control.',
    },
    {
      name: 'description',
      type: 'React.ReactNode',
      description:
        'Optional helper copy automatically wired via aria-describedby.',
    },
    {
      name: 'size',
      type: "'sm' | 'md' | 'lg'",
      default: "'md'",
      description: 'Visual size of the checkbox and label.',
    },
    {
      name: 'accentColor',
      type: 'string',
      default: 'adaptive monochrome',
      description:
        'Custom fill color when checked or indeterminate. Adapts to light/dark monochrome when omitted and automatically contrasts the checkmark.',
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
      description:
        'Accessible label for standalone checkboxes without a visible label.',
    },
    {
      name: 'aria-labelledby',
      type: 'string',
      description: 'References external labelling element IDs.',
    },
    {
      name: 'aria-describedby',
      type: 'string',
      description:
        'References external description element IDs (merged with description).',
    },
    {
      name: 'className',
      type: 'string',
      description: 'Additional CSS classes on the outer container.',
    },
  ],
};

export default function Demo({ compact = false }: { compact?: boolean }) {
  const { theme, mounted } = useTheme();
  const [selected, setSelected] = useState<string[]>([
    'pref-motion',
    'pref-shortcuts',
  ]);
  const [size, setSize] = useState<CheckboxSize>('md');
  const [customAccentColor, setCustomAccentColor] = useState<string | null>(
    null,
  );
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
    if (customAccentColor !== null) {
      sharedProps.push(`accentColor=${JSON.stringify(customAccentColor)}`);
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
        ? [
            '          description={`${selected.length} of ${ITEMS.length} enabled`}',
          ]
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
      ...(showDescriptions
        ? ['            description={item.description}']
        : []),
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
      "    const values = new FormData(event.currentTarget).getAll('preferences');",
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
      '        className="rounded-lg bg-neutral-950 px-3.5 py-1.5 text-xs font-medium text-white disabled:opacity-45 dark:bg-white dark:text-neutral-950"',
      '      >',
      '        Submit form',
      '      </button>',
      '    </form>',
      '  );',
      '}',
    ].join('\n');
  }, [
    compact,
    selected,
    size,
    customAccentColor,
    showDescriptions,
    disabled,
    invalid,
  ]);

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
      <div onPointerEnter={handleToggleAll} className="flex h-full min-h-[200px] w-full items-center justify-center px-3">
        <div className="w-full max-w-[260px] rounded-2xl border border-[var(--hairline)] bg-[var(--surface)] p-3.5">
          <div className="border-b border-[var(--hairline)] pb-2">
            <Checkbox
              size="sm"
              checked={parentState}
              onCheckedChange={handleToggleAll}
              label={
                <span className="font-semibold">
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

  const resolvedDefaultAccent = mounted && theme === 'dark' ? '#ffffff' : '#0a0a0a';

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 font-sans text-[var(--ink)]">
      <div className="flex min-h-[260px] w-full items-center justify-center rounded-2xl border border-[var(--hairline)] bg-[var(--surface)] px-4 py-8 sm:px-6 sm:py-10">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-md rounded-2xl border border-[var(--hairline)] bg-[var(--paper)] p-4 sm:p-6"
        >
          <fieldset disabled={disabled} className="flex flex-col">
            <legend className="sr-only">Workspace preferences</legend>

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] pb-3.5">
              <Checkbox
                size={size}
                accentColor={customAccentColor ?? undefined}
                disabled={disabled}
                invalid={invalid}
                checked={parentState}
                onCheckedChange={handleToggleAll}
                label="Select all preferences"
                description={
                  showDescriptions
                    ? `${selected.length} of ${ITEMS.length} enabled`
                    : undefined
                }
              />
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[11px] font-medium ${
                  invalid
                    ? 'border-dashed border-neutral-950 bg-[var(--panel)] text-[var(--ink)] dark:border-white'
                    : 'border-[var(--hairline)] bg-[var(--panel)] text-[var(--ink)]'
                }`}
              >
                {invalid ? <span aria-hidden="true">!</span> : null}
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
                  accentColor={customAccentColor ?? undefined}
                  disabled={disabled}
                  invalid={invalid}
                  checked={selected.includes(item.id)}
                  onCheckedChange={() => handleToggleItem(item.id)}
                  label={item.label}
                  description={showDescriptions ? item.description : undefined}
                />
              ))}
            </div>

            {invalid ? (
              <p
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-lg border border-dashed border-neutral-950/60 bg-[var(--surface)] px-2.5 py-2 text-xs font-medium text-neutral-950 dark:border-white/60 dark:text-white"
              >
                <span
                  aria-hidden="true"
                  className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-neutral-950 font-mono text-[10px] font-bold text-white dark:bg-white dark:text-neutral-950"
                >
                  !
                </span>
                <span>
                  Please confirm at least one workspace preference before continuing.
                </span>
              </p>
            ) : null}
          </fieldset>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-4">
            <span className="min-w-0 truncate font-mono text-[11px] text-neutral-600 dark:text-neutral-400">
              {submittedPayload ? `FormData: ${submittedPayload}` : 'Native <form> ready'}
            </span>
            <button
              type="submit"
              disabled={disabled}
              className="shrink-0 cursor-pointer rounded-lg bg-[var(--ink)] px-3.5 py-1.5 text-xs font-medium text-[var(--paper)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              Submit form
            </button>
          </div>
        </form>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--hairline)] bg-[var(--panel)] p-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <ColorField
            label="Check fill"
            value={customAccentColor ?? resolvedDefaultAccent}
            onChange={setCustomAccentColor}
          />
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-neutral-600 dark:text-neutral-400 uppercase">
            Size
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(['sm', 'md', 'lg'] as const).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={size === s}
                onClick={() => setSize(s)}
                className={`cursor-pointer rounded-md px-3 py-1 text-xs font-medium uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] ${
                  size === s
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'bg-[var(--surface)] text-neutral-600 dark:text-neutral-400 ring-1 ring-[var(--hairline)] hover:text-[var(--ink)]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-neutral-600 dark:text-neutral-400 uppercase">
            States &amp; Copy
          </span>
          <div className="flex flex-wrap gap-3.5 pt-0.5 text-xs font-medium text-[var(--ink)]">
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={showDescriptions}
                onChange={(e) => setShowDescriptions(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[var(--ink)]"
              />
              Descriptions
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={invalid}
                onChange={(e) => setInvalid(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[var(--ink)]"
              />
              Invalid
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={disabled}
                onChange={(e) => setDisabled(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[var(--ink)]"
              />
              Disabled
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
