'use client';

import React, { useMemo, useState } from 'react';
import {
  PageSectionNav,
  type PageSectionNavItem,
} from '@/components/kleos/page-section-nav';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
import { usePlaygroundCode } from '@/lib/playground';

const FULL_ITEMS: readonly PageSectionNavItem[] = [
  { id: 'text', label: 'Text', href: '#text' },
  { id: 'background', label: 'Background', href: '#background' },
  { id: 'border', label: 'Border', href: '#border' },
  { id: 'icon', label: 'Icon', href: '#icon' },
  { id: 'usage', label: 'Usage', href: '#usage' },
  { id: 'guidelines', label: 'Guidelines', href: '#guidelines' },
  { id: 'contrast', label: 'Contrast', href: '#contrast' },
  { id: 'tokens', label: 'Tokens', href: '#tokens' },
];

const COMPACT_ITEMS: readonly PageSectionNavItem[] = [
  { id: 'text', label: 'Text' },
  { id: 'background', label: 'Background' },
  { id: 'border', label: 'Border' },
  { id: 'usage', label: 'Usage' },
  { id: 'guidelines', label: 'Guidelines' },
  { id: 'tokens', label: 'Tokens' },
];

interface PageSectionNavConfig {
  heading: string;
  activeId: string;
  rowHeight: number;
  accentColor: string;
  railColor: string | null;
}

const DEFAULTS: PageSectionNavConfig = {
  heading: 'On this page',
  activeId: 'usage',
  rowHeight: 34,
  accentColor: '#3b82f6',
  railColor: null,
};

function buildUsageCode(config: PageSectionNavConfig): string {
  const itemsCode = FULL_ITEMS.map(
    (item) =>
      `  { id: ${JSON.stringify(item.id)}, label: ${JSON.stringify(item.label)}, href: ${JSON.stringify(item.href)} },`,
  ).join('\n');

  const resolvedHeading = config.heading.trim();
  const propLines: string[] = ['      items={sections}'];

  if (resolvedHeading !== DEFAULTS.heading) {
    propLines.push(`      heading={${JSON.stringify(resolvedHeading)}}`);
  }
  propLines.push('      activeId={activeId}');
  propLines.push('      onSelect={(id, _item, event) => {');
  propLines.push('        event.preventDefault();');
  propLines.push('        setActiveId(id);');
  propLines.push('      }}');

  if (config.rowHeight !== 36) {
    propLines.push(`      rowHeight={${config.rowHeight}}`);
  }
  if (config.accentColor.toLowerCase() !== DEFAULTS.accentColor) {
    propLines.push(`      accentColor={${JSON.stringify(config.accentColor)}}`);
  }
  if (config.railColor) {
    propLines.push(`      railColor={${JSON.stringify(config.railColor)}}`);
  }

  return `'use client';

import { useState } from 'react';
import {
  PageSectionNav,
  type PageSectionNavItem,
} from '@/components/kleos/page-section-nav';

const sections: PageSectionNavItem[] = [
${itemsCode}
];

export function DocsToc() {
  const [activeId, setActiveId] = useState(${JSON.stringify(config.activeId)});

  return (
    <PageSectionNav
${propLines.join('\n')}
    />
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const { theme, mounted } = useTheme();
  const [heading, setHeading] = useState(DEFAULTS.heading);
  const [activeId, setActiveId] = useState(DEFAULTS.activeId);
  const [rowHeight, setRowHeight] = useState(DEFAULTS.rowHeight);
  const [accentColor, setAccentColor] = useState(DEFAULTS.accentColor);
  const [railColor, setRailColor] = useState<string | null>(DEFAULTS.railColor);

  const defaultRailHex = mounted && theme === 'dark' ? '#404040' : '#d4d4d4';

  const code = useMemo(
    () =>
      compact
        ? ''
        : buildUsageCode({
            heading,
            activeId,
            rowHeight,
            accentColor,
            railColor,
          }),
    [accentColor, activeId, compact, heading, railColor, rowHeight],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    return (
      <div className="flex h-full w-full min-w-0 items-center justify-center px-4">
        <PageSectionNav
          items={COMPACT_ITEMS}
          heading="On this page"
          defaultActiveId="usage"
          rowHeight={28}
          accentColor={DEFAULTS.accentColor}
          className="w-[156px]"
        />
      </div>
    );
  }

  const activeItem =
    FULL_ITEMS.find((item) => item.id === activeId) ?? FULL_ITEMS[0];

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 sm:gap-6">
      <div className="flex min-h-[320px] w-full min-w-0 items-center justify-center rounded-2xl border border-neutral-200 bg-white px-6 py-8 dark:border-neutral-800 dark:bg-neutral-950 sm:min-h-[360px] sm:py-10">
        <PageSectionNav
          items={FULL_ITEMS}
          heading={heading}
          activeId={activeId}
          onSelect={(id, _item, event) => {
            event.preventDefault();
            setActiveId(id);
          }}
          rowHeight={rowHeight}
          accentColor={accentColor}
          railColor={railColor ?? undefined}
          className="w-[210px]"
        />
      </div>

      <div className="rounded-xl border border-[var(--hairline)] bg-[var(--panel)] p-3.5 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
            Parameters
          </span>
          <span className="rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10.5px] text-[var(--ink-muted)]">
            Active · {activeItem.label}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="text-xs font-medium text-[var(--ink-muted)]">
              Heading
            </span>
            <input
              type="text"
              maxLength={32}
              value={heading}
              onChange={(e) => setHeading(e.target.value)}
              placeholder="On this page"
              className="h-8 w-full min-w-0 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] outline-none transition-colors focus:border-[var(--ink)] focus:ring-2 focus:ring-[var(--ink)]/15"
            />
          </label>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="psn-row-height"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Row pitch</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {rowHeight}px
              </span>
            </label>
            <input
              id="psn-row-height"
              type="range"
              min={26}
              max={52}
              step={2}
              value={rowHeight}
              onChange={(e) => setRowHeight(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] dark:accent-white"
            />
          </div>

          <ColorField
            label="Active highlight"
            value={accentColor}
            onChange={setAccentColor}
          />

          <ColorField
            label="Rail stroke"
            value={railColor ?? defaultRailHex}
            onChange={setRailColor}
          />
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Vertical section navigation with a continuous SVG rail that curves smoothly around the active and hovered rows, tracking the active bump with an exact spring-driven highlight.',
  dependencies: [],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'items',
      type: 'readonly PageSectionNavItem[]',
      description:
        'Ordered section entries with id, label, optional href (renders an anchor when provided), and optional disabled flag.',
    },
    {
      name: 'heading',
      type: 'string',
      default: "'On this page'",
      description:
        'Minimal left-aligned heading above the list. Pass an empty string to omit.',
    },
    {
      name: 'activeId',
      type: 'string',
      description: 'Controlled active section ID.',
    },
    {
      name: 'defaultActiveId',
      type: 'string',
      description:
        'Initial active section ID in uncontrolled mode. Defaults to the first enabled item.',
    },
    {
      name: 'onSelect',
      type: '(id: string, item: PageSectionNavItem, event: MouseEvent | KeyboardEvent) => void',
      description:
        'Fired when a section is selected by click, tap, or keyboard activation.',
    },
    {
      name: 'rowHeight',
      type: 'number',
      default: '36',
      description:
        'Row pitch in pixels (24–64). Typography, bump curve width/height, and label inset scale proportionally.',
    },
    {
      name: 'accentColor',
      type: 'string',
      default: "'#3b82f6'",
      description:
        'Stroke color for the active highlight tracing only the bent portion of the rail.',
    },
    {
      name: 'railColor',
      type: 'string',
      description:
        'Optional stroke color for the continuous background rail. Defaults to adaptive neutral gray.',
    },
    {
      name: 'ariaLabel',
      type: 'string',
      default: "'On this page'",
      description:
        'Accessible label applied to the nav landmark when heading is empty.',
    },
  ],
};
