'use client';

import React, { useMemo, useState } from 'react';
import {
  Layers,
  SlidersHorizontal,
  Sparkles,
  Code2,
  ShieldCheck,
  Zap,
  Globe,
} from 'lucide-react';
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  type TabsVariant,
  type TabsIconAnimation,
  type TabsSize,
} from '@/components/kleos/tabs';
import { usePlaygroundCode } from '@/lib/playground';

export const meta = {
  description:
    'Switch between panels with a moving pill, underline, or segmented control. Arrow keys follow the reading direction.',
  dependencies: ['motion', '@radix-ui/react-tabs', 'lucide-react'],
  usage: `import { Layers, SlidersHorizontal, Sparkles } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/kleos/tabs';

export function InspectorTabs() {
  return (
    <Tabs defaultValue="design" variant="segmented">
      <TabsList aria-label="Workspace sections">
        <TabsTrigger value="design" icon={<Layers className="h-4 w-4" />}>
          Design
        </TabsTrigger>
        <TabsTrigger value="tokens" icon={<SlidersHorizontal className="h-4 w-4" />}>
          Tokens
        </TabsTrigger>
        <TabsTrigger value="motion" icon={<Sparkles className="h-4 w-4" />}>
          Motion
        </TabsTrigger>
      </TabsList>
      <TabsContent value="design">Editorial layout system.</TabsContent>
      <TabsContent value="tokens">Color and spacing scales.</TabsContent>
      <TabsContent value="motion">Calibrated spring physics.</TabsContent>
    </Tabs>
  );
}`,
  props: [
    {
      name: 'value',
      type: 'string',
      description: 'Controlled active tab value.',
    },
    {
      name: 'defaultValue',
      type: 'string',
      description: 'Initial active tab value when uncontrolled.',
    },
    {
      name: 'onValueChange',
      type: '(value: string) => void',
      description: 'Fired whenever the active tab changes.',
    },
    {
      name: 'variant',
      type: "'pill' | 'segmented' | 'underline'",
      default: "'segmented'",
      description: 'Visual style of the tab bar and spring indicator.',
    },
    {
      name: 'iconAnimation',
      type: "'selected' | 'always' | 'none'",
      default: "'selected'",
      description: 'Controls whether trigger icons animate on selection, on hover and selection, or never.',
    },
    {
      name: 'size',
      type: "'sm' | 'md' | 'lg'",
      default: "'md'",
      description: 'Trigger padding and typography size.',
    },
    {
      name: 'sound',
      type: 'boolean',
      default: 'false',
      description: 'Synthesizes a subtle tactile click via Web Audio on tab switches.',
    },
    {
      name: 'dir',
      type: "'ltr' | 'rtl'",
      default: "'ltr'",
      description: 'Text and keyboard roving direction.',
    },
    {
      name: 'activationMode',
      type: "'automatic' | 'manual'",
      default: "'automatic'",
      description: 'Whether arrow keys immediately select tabs or require Enter/Space.',
    },
    {
      name: 'indicatorClassName',
      type: 'string',
      description: 'Custom CSS classes applied to the animated indicator.',
    },
    {
      name: 'TabsTrigger.icon',
      type: 'React.ReactNode',
      description: 'Optional leading icon with spring micro-motion.',
    },
    {
      name: 'TabsTrigger.badge',
      type: 'React.ReactNode',
      description: 'Optional trailing count or status pill.',
    },
    {
      name: 'TabsTrigger.disabled',
      type: 'boolean',
      default: 'false',
      description: 'Disables the tab and skips it during roving keyboard navigation.',
    },
  ],
};

function getDarkTabsClasses(variant: TabsVariant) {
  const listClassName =
    variant === 'segmented'
      ? 'dark:bg-[#0d0f14] dark:ring-1 dark:ring-white/[0.11]'
      : variant === 'underline'
        ? 'dark:border-white/[0.16]'
        : '';

  const indicatorClassName =
    variant === 'segmented'
      ? 'dark:bg-[#2c3140] dark:ring-1 dark:ring-white/[0.18] dark:shadow-[0_2px_10px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.14)]'
      : variant === 'pill'
        ? 'dark:bg-[var(--primary,#324df5)] dark:shadow-[0_4px_16px_rgba(50,77,245,0.48),inset_0_1px_0_rgba(255,255,255,0.18)]'
        : 'dark:bg-[var(--cobalt,#7c96ff)] dark:shadow-[0_0_8px_rgba(124,150,255,0.45)]';

  const triggerClassName =
    variant === 'pill'
      ? 'dark:text-[#b8bcc8] dark:hover:text-[#f5f4ef] dark:data-[state=active]:text-white dark:[&_svg]:text-[#b8bcc8] dark:hover:[&_svg]:text-[#f5f4ef] dark:data-[state=active]:[&_svg]:text-white dark:disabled:text-[#767a88] dark:disabled:hover:text-[#767a88] dark:disabled:[&_svg]:text-[#767a88] dark:disabled:hover:[&_svg]:text-[#767a88]'
      : 'dark:text-[#b8bcc8] dark:hover:text-[#f5f4ef] dark:data-[state=active]:text-[#f7f7f4] dark:[&_svg]:text-[#b8bcc8] dark:hover:[&_svg]:text-[#f5f4ef] dark:data-[state=active]:[&_svg]:text-[var(--cobalt,#7c96ff)] dark:disabled:text-[#767a88] dark:disabled:hover:text-[#767a88] dark:disabled:[&_svg]:text-[#767a88] dark:disabled:hover:[&_svg]:text-[#767a88]';

  const badgeClassName =
    variant === 'pill'
      ? 'dark:[&>span:last-child]:bg-white/12 dark:[&>span:last-child]:text-[#d5d8e2] dark:data-[state=active]:[&>span:last-child]:bg-white/22 dark:data-[state=active]:[&>span:last-child]:text-white'
      : 'dark:[&>span:last-child]:bg-white/12 dark:[&>span:last-child]:text-[#d5d8e2] dark:data-[state=active]:[&>span:last-child]:bg-[var(--cobalt,#7c96ff)]/20 dark:data-[state=active]:[&>span:last-child]:text-[#c3d1ff]';

  return {
    listClassName,
    indicatorClassName,
    triggerClassName,
    badgeClassName,
  };
}

function getStandaloneDarkClasses(variant: TabsVariant) {
  const listClassName =
    variant === 'segmented'
      ? 'dark:bg-neutral-950 dark:ring-1 dark:ring-white/10'
      : variant === 'underline'
        ? 'dark:border-white/15'
        : '';

  const indicatorClassName =
    variant === 'segmented'
      ? 'dark:bg-neutral-800 dark:ring-1 dark:ring-white/15 dark:shadow-[0_2px_10px_rgba(0,0,0,0.5)]'
      : variant === 'pill'
        ? 'dark:bg-[#324df5]'
        : 'dark:bg-[#7c96ff]';

  const triggerClassName =
    variant === 'pill'
      ? 'dark:text-neutral-300 dark:hover:text-white dark:data-[state=active]:text-white dark:[&_svg]:text-neutral-300 dark:hover:[&_svg]:text-white dark:data-[state=active]:[&_svg]:text-white'
      : 'dark:text-neutral-300 dark:hover:text-white dark:data-[state=active]:text-white dark:[&_svg]:text-neutral-300 dark:hover:[&_svg]:text-white dark:data-[state=active]:[&_svg]:text-[#7c96ff]';

  const badgeClassName =
    variant === 'pill'
      ? 'dark:[&>span:last-child]:bg-white/12 dark:[&>span:last-child]:text-neutral-200 dark:data-[state=active]:[&>span:last-child]:bg-white/20 dark:data-[state=active]:[&>span:last-child]:text-white'
      : 'dark:[&>span:last-child]:bg-white/12 dark:[&>span:last-child]:text-neutral-200 dark:data-[state=active]:[&>span:last-child]:bg-[#7c96ff]/20 dark:data-[state=active]:[&>span:last-child]:text-[#c3d1ff]';

  return {
    listClassName,
    indicatorClassName,
    triggerClassName,
    badgeClassName,
  };
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [compactTab, setCompactTab] = useState<string>('design');

  const [variant, setVariant] = useState<TabsVariant>('segmented');
  const [size, setSize] = useState<TabsSize>('md');
  const [iconAnimation, setIconAnimation] =
    useState<TabsIconAnimation>('selected');
  const [sound, setSound] = useState<boolean>(false);
  const [dir, setDir] = useState<'ltr' | 'rtl'>('ltr');
  const [activationMode, setActivationMode] = useState<'automatic' | 'manual'>(
    'automatic',
  );
  const [overflowMode, setOverflowMode] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<string>('design');

  const generatedCode = useMemo(() => {
    if (compact) return null;

    const standaloneDark = getStandaloneDarkClasses(variant);
    const iconImports = overflowMode
      ? [
          '  Layers,',
          '  SlidersHorizontal,',
          '  Sparkles,',
          '  Code2,',
          '  ShieldCheck,',
          '  Zap,',
          '  Globe,',
        ]
      : ['  Layers,', '  SlidersHorizontal,', '  Sparkles,'];

    const tabsProps: string[] = [
      '      value={activeTab}',
      '      onValueChange={setActiveTab}',
      `      variant=${JSON.stringify(variant)}`,
    ];
    if (size !== 'md') {
      tabsProps.push(`      size=${JSON.stringify(size)}`);
    }
    if (iconAnimation !== 'selected') {
      tabsProps.push(`      iconAnimation=${JSON.stringify(iconAnimation)}`);
    }
    if (sound) {
      tabsProps.push('      sound');
    }
    if (dir !== 'ltr') {
      tabsProps.push(`      dir=${JSON.stringify(dir)}`);
    }
    if (activationMode !== 'automatic') {
      tabsProps.push(`      activationMode=${JSON.stringify(activationMode)}`);
    }
    tabsProps.push(
      `      indicatorClassName=${JSON.stringify(standaloneDark.indicatorClassName)}`,
    );

    const listOpenTag = standaloneDark.listClassName
      ? `        <TabsList aria-label="Workspace sections" className=${JSON.stringify(standaloneDark.listClassName)}>`
      : '        <TabsList aria-label="Workspace sections">';

    const panelClassName =
      'rounded-xl border border-neutral-200 bg-white p-5 text-sm text-neutral-600 dark:border-white/10 dark:bg-neutral-900 dark:text-neutral-300';

    const extraTriggers = overflowMode
      ? [
          '          <TabsTrigger value="api" icon={<Code2 className="h-4 w-4" />} className={triggerClassName}>',
          '            API',
          '          </TabsTrigger>',
          '          <TabsTrigger value="a11y" icon={<ShieldCheck className="h-4 w-4" />} className={triggerClassName}>',
          '            Accessibility',
          '          </TabsTrigger>',
          '          <TabsTrigger value="perf" icon={<Zap className="h-4 w-4" />} disabled className={triggerClassName}>',
          '            Benchmarks',
          '          </TabsTrigger>',
          '          <TabsTrigger value="i18n" icon={<Globe className="h-4 w-4" />} className={triggerClassName}>',
          '            RTL & Locale',
          '          </TabsTrigger>',
        ]
      : [];

    const extraContents = overflowMode
      ? [
          '        <TabsContent value="api" className={panelClassName}>',
          '          Composable API with controlled and uncontrolled modes.',
          '        </TabsContent>',
          '        <TabsContent value="a11y" className={panelClassName}>',
          '          Roving keyboard focus across tabs with automatic disabled skipping.',
          '        </TabsContent>',
          '        <TabsContent value="i18n" className={panelClassName}>',
          '          Right-to-left indicator tracking, edge fades, and mirrored arrows.',
          '        </TabsContent>',
        ]
      : [];

    return [
      "'use client';",
      '',
      "import { useState } from 'react';",
      'import {',
      ...iconImports,
      "} from 'lucide-react';",
      'import {',
      '  Tabs,',
      '  TabsList,',
      '  TabsTrigger,',
      '  TabsContent,',
      "} from '@/components/kleos/tabs';",
      '',
      `const triggerClassName = ${JSON.stringify(standaloneDark.triggerClassName)};`,
      `const badgeTriggerClassName = ${JSON.stringify(`${standaloneDark.triggerClassName} ${standaloneDark.badgeClassName}`)};`,
      `const panelClassName = ${JSON.stringify(panelClassName)};`,
      '',
      'export function WorkspaceTabs() {',
      `  const [activeTab, setActiveTab] = useState<string>(${JSON.stringify(activeTab)});`,
      '',
      '  return (',
      `    <div className=${JSON.stringify(overflowMode ? 'w-full max-w-[360px]' : 'w-full max-w-lg')}>`,
      '      <Tabs',
      ...tabsProps,
      '      >',
      listOpenTag,
      '          <TabsTrigger value="design" icon={<Layers className="h-4 w-4" />} className={triggerClassName}>',
      '            Design',
      '          </TabsTrigger>',
      '          <TabsTrigger value="tokens" icon={<SlidersHorizontal className="h-4 w-4" />} badge={12} className={badgeTriggerClassName}>',
      '            Tokens',
      '          </TabsTrigger>',
      '          <TabsTrigger value="motion" icon={<Sparkles className="h-4 w-4" />} className={triggerClassName}>',
      '            Motion',
      '          </TabsTrigger>',
      ...extraTriggers,
      '        </TabsList>',
      '',
      '        <TabsContent value="design" className={panelClassName}>',
      '          Measured indicator geometry tracks resizing and scrolling cleanly.',
      '        </TabsContent>',
      '        <TabsContent value="tokens" className={panelClassName}>',
      '          Switch between segmented, pill, and underline styles.',
      '        </TabsContent>',
      '        <TabsContent value="motion" className={panelClassName}>',
      '          Calibrated spring dynamics with reduced-motion fallback.',
      '        </TabsContent>',
      ...extraContents,
      '      </Tabs>',
      '    </div>',
      '  );',
      '}',
    ].join('\n');
  }, [
    compact,
    variant,
    size,
    iconAnimation,
    sound,
    dir,
    activationMode,
    overflowMode,
    activeTab,
  ]);

  usePlaygroundCode(compact ? null : generatedCode);

  const compactDark = getDarkTabsClasses('segmented');

  if (compact) {
    return (
      <div className="flex h-full min-h-[200px] w-full items-center justify-center px-3">
        <div className="w-full max-w-[300px]">
          <Tabs
            value={compactTab}
            onValueChange={setCompactTab}
            variant="segmented"
            size="sm"
            indicatorClassName={compactDark.indicatorClassName}
          >
            <TabsList
              aria-label="Component facets"
              className={`w-full ${compactDark.listClassName}`}
            >
              <TabsTrigger
                value="design"
                icon={<Layers className="h-3.5 w-3.5" />}
                className={`flex-1 px-2 ${compactDark.triggerClassName}`}
              >
                Design
              </TabsTrigger>
              <TabsTrigger
                value="tokens"
                icon={<SlidersHorizontal className="h-3.5 w-3.5" />}
                className={`flex-1 px-2 ${compactDark.triggerClassName}`}
              >
                Tokens
              </TabsTrigger>
              <TabsTrigger
                value="motion"
                icon={<Sparkles className="h-3.5 w-3.5" />}
                className={`flex-1 px-2 ${compactDark.triggerClassName}`}
              >
                Motion
              </TabsTrigger>
            </TabsList>

            <TabsContent
              value="design"
              className="rounded-xl border border-[var(--hairline,rgba(23,23,21,0.08))] bg-white/90 px-3 py-2.5 text-xs leading-relaxed text-[var(--ink-muted,#5c5b56)] dark:bg-[var(--surface,#161920)]"
            >
              Swiss editorial proportions on a crisp paper grid with hairline framing.
            </TabsContent>
            <TabsContent
              value="tokens"
              className="rounded-xl border border-[var(--hairline,rgba(23,23,21,0.08))] bg-white/90 px-3 py-2.5 text-xs leading-relaxed text-[var(--ink-muted,#5c5b56)] dark:bg-[var(--surface,#161920)]"
            >
              Cobalt <span className="font-mono text-[var(--cobalt,#243df5)]">#243df5</span> accent paired with deep ink <span className="font-mono text-[var(--ink,#171715)]">#171715</span>.
            </TabsContent>
            <TabsContent
              value="motion"
              className="rounded-xl border border-[var(--hairline,rgba(23,23,21,0.08))] bg-white/90 px-3 py-2.5 text-xs leading-relaxed text-[var(--ink-muted,#5c5b56)] dark:bg-[var(--surface,#161920)]"
            >
              Measured spring geometry with reduced-motion fallback and zero ID clashes.
            </TabsContent>
          </Tabs>
        </div>
      </div>
    );
  }

  const darkClasses = getDarkTabsClasses(variant);
  const panelClass =
    'rounded-xl border border-[var(--hairline,rgba(23,23,21,0.1))] bg-white p-4 text-sm leading-relaxed text-[var(--ink-muted,#5c5b56)] dark:bg-[var(--surface,#161920)] sm:p-5';

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 font-sans text-[var(--ink,#171715)]">
      <div className="flex min-h-[240px] w-full flex-col items-center justify-center rounded-2xl border border-[var(--hairline,rgba(23,23,21,0.1))] bg-[#faf9f5] px-4 py-8 dark:bg-[#16171b] sm:px-6 sm:py-10">
        <div
          className={`w-full min-w-0 transition-all ${overflowMode ? 'max-w-[360px]' : 'max-w-lg'}`}
        >
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            variant={variant}
            size={size}
            iconAnimation={iconAnimation}
            sound={sound}
            dir={dir}
            activationMode={activationMode}
            indicatorClassName={darkClasses.indicatorClassName}
          >
            <TabsList
              aria-label="Kleos tab showcase"
              className={darkClasses.listClassName}
            >
              <TabsTrigger
                value="design"
                icon={<Layers className="h-4 w-4" />}
                className={darkClasses.triggerClassName}
              >
                Design
              </TabsTrigger>
              <TabsTrigger
                value="tokens"
                icon={<SlidersHorizontal className="h-4 w-4" />}
                badge={12}
                className={`${darkClasses.triggerClassName} ${darkClasses.badgeClassName}`}
              >
                Tokens
              </TabsTrigger>
              <TabsTrigger
                value="motion"
                icon={<Sparkles className="h-4 w-4" />}
                className={darkClasses.triggerClassName}
              >
                Motion
              </TabsTrigger>
              {overflowMode ? (
                <>
                  <TabsTrigger
                    value="api"
                    icon={<Code2 className="h-4 w-4" />}
                    className={darkClasses.triggerClassName}
                  >
                    API
                  </TabsTrigger>
                  <TabsTrigger
                    value="a11y"
                    icon={<ShieldCheck className="h-4 w-4" />}
                    className={darkClasses.triggerClassName}
                  >
                    Accessibility
                  </TabsTrigger>
                  <TabsTrigger
                    value="perf"
                    icon={<Zap className="h-4 w-4" />}
                    disabled
                    className={darkClasses.triggerClassName}
                  >
                    Benchmarks
                  </TabsTrigger>
                  <TabsTrigger
                    value="i18n"
                    icon={<Globe className="h-4 w-4" />}
                    className={darkClasses.triggerClassName}
                  >
                    RTL &amp; Locale
                  </TabsTrigger>
                </>
              ) : null}
            </TabsList>

            <TabsContent value="design" className={panelClass}>
              <p className="font-medium text-[var(--ink,#171715)]">Editorial Craft</p>
              <p className="mt-1">
                Every indicator tracks exact trigger geometry via ResizeObserver so
                transitions stay locked even when containers resize or scroll.
              </p>
            </TabsContent>
            <TabsContent value="tokens" className={panelClass}>
              <p className="font-medium text-[var(--ink,#171715)]">System Tokens</p>
              <p className="mt-1">
                Switch between segmented, cobalt pill, and hairline underline variants
                while keeping consistent accessible focus rings.
              </p>
            </TabsContent>
            <TabsContent value="motion" className={panelClass}>
              <p className="font-medium text-[var(--ink,#171715)]">Spring Dynamics</p>
              <p className="mt-1">
                Calibrated stiffness and damping deliver brisk, settled motion without
                overshoot jitter—and collapse cleanly under reduced motion.
              </p>
            </TabsContent>
            <TabsContent value="api" className={panelClass}>
              <p className="font-medium text-[var(--ink,#171715)]">Composable API</p>
              <p className="mt-1">
                Supports both controlled and uncontrolled usage, badges, disabled items,
                and custom indicator class overrides.
              </p>
            </TabsContent>
            <TabsContent value="a11y" className={panelClass}>
              <p className="font-medium text-[var(--ink,#171715)]">
                Roving Keyboard Focus
              </p>
              <p className="mt-1">
                Use Arrow keys, Home, and End to move seamlessly across tabs—disabled
                tabs are skipped automatically and overflow tabs scroll into view.
              </p>
            </TabsContent>
            <TabsContent value="i18n" className={panelClass}>
              <p className="font-medium text-[var(--ink,#171715)]">RTL Ready</p>
              <p className="mt-1">
                Toggle direction below to test right-to-left indicator tracking, edge
                fade masks, and mirrored arrow key navigation.
              </p>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--hairline,rgba(23,23,21,0.1))] bg-[var(--panel,#f7f6f1)] p-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#5c5b56)] uppercase">
            Style
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(['segmented', 'pill', 'underline'] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={variant === v}
                onClick={() => setVariant(v)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cobalt,#243df5)] ${
                  variant === v
                    ? 'bg-[var(--primary,#243df5)] text-white'
                    : 'bg-white text-[var(--ink-muted,#5c5b56)] ring-1 ring-[var(--hairline,rgba(23,23,21,0.1))] hover:text-[var(--ink,#171715)] dark:bg-[var(--surface,#161920)] dark:hover:bg-white/[0.06]'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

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
                className={`rounded-md px-2.5 py-1 text-xs font-medium uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cobalt,#243df5)] ${
                  size === s
                    ? 'bg-[var(--ink,#171715)] text-[var(--paper,#fbfaf7)]'
                    : 'bg-white text-[var(--ink-muted,#5c5b56)] ring-1 ring-[var(--hairline,rgba(23,23,21,0.1))] hover:text-[var(--ink,#171715)] dark:bg-[var(--surface,#161920)] dark:hover:bg-white/[0.06]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#5c5b56)] uppercase">
            Icon Motion
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(['selected', 'always', 'none'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={iconAnimation === mode}
                onClick={() => setIconAnimation(mode)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cobalt,#243df5)] ${
                  iconAnimation === mode
                    ? 'bg-[var(--ink,#171715)] text-[var(--paper,#fbfaf7)]'
                    : 'bg-white text-[var(--ink-muted,#5c5b56)] ring-1 ring-[var(--hairline,rgba(23,23,21,0.1))] hover:text-[var(--ink,#171715)] dark:bg-[var(--surface,#161920)] dark:hover:bg-white/[0.06]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#5c5b56)] uppercase">
            Keyboard Activation
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(['automatic', 'manual'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={activationMode === mode}
                onClick={() => setActivationMode(mode)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cobalt,#243df5)] ${
                  activationMode === mode
                    ? 'bg-[var(--ink,#171715)] text-[var(--paper,#fbfaf7)]'
                    : 'bg-white text-[var(--ink-muted,#5c5b56)] ring-1 ring-[var(--hairline,rgba(23,23,21,0.1))] hover:text-[var(--ink,#171715)] dark:bg-[var(--surface,#161920)] dark:hover:bg-white/[0.06]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#5c5b56)] uppercase">
            Direction
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(['ltr', 'rtl'] as const).map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={dir === d}
                onClick={() => setDir(d)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cobalt,#243df5)] ${
                  dir === d
                    ? 'bg-[var(--ink,#171715)] text-[var(--paper,#fbfaf7)]'
                    : 'bg-white text-[var(--ink-muted,#5c5b56)] ring-1 ring-[var(--hairline,rgba(23,23,21,0.1))] hover:text-[var(--ink,#171715)] dark:bg-[var(--surface,#161920)] dark:hover:bg-white/[0.06]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#5c5b56)] uppercase">
            Behavior
          </span>
          <div className="flex flex-wrap items-center gap-3 pt-0.5 text-xs font-medium text-[var(--ink,#171715)]">
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={sound}
                onChange={(e) => setSound(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[var(--primary,#243df5)]"
              />
              Soft tick
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={overflowMode}
                onChange={(e) => {
                  const next = e.target.checked;
                  setOverflowMode(next);
                  if (!next && !['design', 'tokens', 'motion'].includes(activeTab)) {
                    setActiveTab('design');
                  }
                }}
                className="h-3.5 w-3.5 rounded accent-[var(--primary,#243df5)]"
              />
              Overflow
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
