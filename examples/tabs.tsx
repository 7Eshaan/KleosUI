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
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
import { usePlaygroundCode } from '@/lib/playground';

function getContrastTextColor(hex: string): '#000000' | '#ffffff' {
  const clean = hex.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#ffffff';
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  const luminance =
    0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance > 0.179 ? '#000000' : '#ffffff';
}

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
      name: 'indicatorStyle',
      type: 'React.CSSProperties',
      description: 'Inline styles applied to the animated indicator.',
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

function getCustomActiveClasses(
  variant: TabsVariant,
  indicatorColor: string | null,
): { triggerClassName: string; badgeClassName: string } {
  if (!indicatorColor || variant === 'underline') {
    return { triggerClassName: '', badgeClassName: '' };
  }
  const ink = getContrastTextColor(indicatorColor);
  if (ink === '#000000') {
    return {
      triggerClassName:
        'data-[state=active]:text-black dark:data-[state=active]:text-black data-[state=active]:[&_svg]:text-black dark:data-[state=active]:[&_svg]:text-black',
      badgeClassName:
        'data-[state=active]:[&>span:last-child]:bg-black/15 data-[state=active]:[&>span:last-child]:text-black dark:data-[state=active]:[&>span:last-child]:bg-black/15 dark:data-[state=active]:[&>span:last-child]:text-black',
    };
  }
  return {
    triggerClassName:
      'data-[state=active]:text-white dark:data-[state=active]:text-white data-[state=active]:[&_svg]:text-white dark:data-[state=active]:[&_svg]:text-white',
    badgeClassName:
      'data-[state=active]:[&>span:last-child]:bg-white/20 data-[state=active]:[&>span:last-child]:text-white dark:data-[state=active]:[&>span:last-child]:bg-white/20 dark:data-[state=active]:[&>span:last-child]:text-white',
  };
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const { theme, mounted } = useTheme();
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
  const [indicatorColor, setIndicatorColor] = useState<string | null>(null);

  const isDark = mounted && theme === 'dark';
  const defaultIndicatorHex =
    variant === 'segmented'
      ? isDark
        ? '#262626'
        : '#ffffff'
      : isDark
        ? '#ffffff'
        : '#0a0a0a';

  const customActive = useMemo(
    () => getCustomActiveClasses(variant, indicatorColor),
    [variant, indicatorColor],
  );

  const generatedCode = useMemo(() => {
    if (compact) return null;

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
    if (indicatorColor) {
      tabsProps.push(
        `      indicatorStyle={{ backgroundColor: ${JSON.stringify(indicatorColor)} }}`,
      );
    }

    const panelClassName =
      'rounded-xl border border-neutral-200 bg-white p-5 text-sm text-neutral-600 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-400';

    const hasCustomTrigger = customActive.triggerClassName.length > 0;
    const triggerProp = hasCustomTrigger ? ' className={triggerClassName}' : '';
    const badgeTriggerProp = hasCustomTrigger
      ? ' className={badgeTriggerClassName}'
      : '';

    const extraTriggers = overflowMode
      ? [
          `          <TabsTrigger value="api" icon={<Code2 className="h-4 w-4" />}${triggerProp}>`,
          '            API',
          '          </TabsTrigger>',
          `          <TabsTrigger value="a11y" icon={<ShieldCheck className="h-4 w-4" />}${triggerProp}>`,
          '            Accessibility',
          '          </TabsTrigger>',
          `          <TabsTrigger value="perf" icon={<Zap className="h-4 w-4" />} disabled${triggerProp}>`,
          '            Benchmarks',
          '          </TabsTrigger>',
          `          <TabsTrigger value="i18n" icon={<Globe className="h-4 w-4" />}${triggerProp}>`,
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

    const styleConstants: string[] = [];
    if (hasCustomTrigger) {
      styleConstants.push(
        `const triggerClassName = ${JSON.stringify(customActive.triggerClassName)};`,
      );
      styleConstants.push(
        `const badgeTriggerClassName = ${JSON.stringify(`${customActive.triggerClassName} ${customActive.badgeClassName}`)};`,
      );
    }
    styleConstants.push(`const panelClassName = ${JSON.stringify(panelClassName)};`);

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
      ...styleConstants,
      '',
      'export function WorkspaceTabs() {',
      `  const [activeTab, setActiveTab] = useState<string>(${JSON.stringify(activeTab)});`,
      '',
      '  return (',
      `    <div className=${JSON.stringify(overflowMode ? 'w-full max-w-[360px]' : 'w-full max-w-lg')}>`,
      '      <Tabs',
      ...tabsProps,
      '      >',
      '        <TabsList aria-label="Workspace sections">',
      `          <TabsTrigger value="design" icon={<Layers className="h-4 w-4" />}${triggerProp}>`,
      '            Design',
      '          </TabsTrigger>',
      `          <TabsTrigger value="tokens" icon={<SlidersHorizontal className="h-4 w-4" />} badge={12}${badgeTriggerProp}>`,
      '            Tokens',
      '          </TabsTrigger>',
      `          <TabsTrigger value="motion" icon={<Sparkles className="h-4 w-4" />}${triggerProp}>`,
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
    indicatorColor,
    customActive.triggerClassName,
    customActive.badgeClassName,
  ]);

  usePlaygroundCode(compact ? null : generatedCode);

  if (compact) {
    return (
      <div className="flex h-full min-h-[200px] w-full items-center justify-center px-3">
        <div
          className="w-full max-w-[300px]"
          onPointerOver={(event) => {
            const tab = (event.target as Element).closest('[role="tab"]');
            if (!tab) return;
            const tabs = Array.from(event.currentTarget.querySelectorAll('[role="tab"]'));
            const value = ['design', 'tokens', 'motion'][tabs.indexOf(tab)];
            if (value) setCompactTab(value);
          }}
        >
          <Tabs
            value={compactTab}
            onValueChange={setCompactTab}
            variant="segmented"
            size="sm"
          >
            <TabsList aria-label="Component facets" className="w-full">
              <TabsTrigger
                value="design"
                icon={<Layers className="h-3.5 w-3.5" />}
                className="flex-1 px-2"
              >
                Design
              </TabsTrigger>
              <TabsTrigger
                value="tokens"
                icon={<SlidersHorizontal className="h-3.5 w-3.5" />}
                className="flex-1 px-2"
              >
                Tokens
              </TabsTrigger>
              <TabsTrigger
                value="motion"
                icon={<Sparkles className="h-3.5 w-3.5" />}
                className="flex-1 px-2"
              >
                Motion
              </TabsTrigger>
            </TabsList>

            <TabsContent
              value="design"
              className="rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-xs leading-relaxed text-neutral-600 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-400"
            >
              Crisp monochrome proportions on a balanced grid with hairline framing.
            </TabsContent>
            <TabsContent
              value="tokens"
              className="rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-xs leading-relaxed text-neutral-600 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-400"
            >
              Pure black <span className="font-mono text-neutral-950 dark:text-white">#0a0a0a</span> paired with clean neutral grays and crisp borders.
            </TabsContent>
            <TabsContent
              value="motion"
              className="rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-xs leading-relaxed text-neutral-600 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-400"
            >
              Measured spring geometry with reduced-motion fallback and zero ID clashes.
            </TabsContent>
          </Tabs>
        </div>
      </div>
    );
  }

  const panelClass =
    'rounded-xl border border-neutral-200 bg-white p-4 text-sm leading-relaxed text-neutral-600 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-400 sm:p-5';
  const indicatorStyle = indicatorColor
    ? { backgroundColor: indicatorColor }
    : undefined;
  const triggerOverride = customActive.triggerClassName || undefined;
  const badgeTriggerOverride = customActive.triggerClassName
    ? `${customActive.triggerClassName} ${customActive.badgeClassName}`
    : undefined;

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 text-[var(--ink,#000000)]">
      <div className="flex min-h-[240px] w-full flex-col items-center justify-center rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-8 dark:border-neutral-800 dark:bg-neutral-900/60 sm:px-6 sm:py-10">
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
            indicatorStyle={indicatorStyle}
          >
            <TabsList aria-label="Kleos tab showcase">
              <TabsTrigger
                value="design"
                icon={<Layers className="h-4 w-4" />}
                className={triggerOverride}
              >
                Design
              </TabsTrigger>
              <TabsTrigger
                value="tokens"
                icon={<SlidersHorizontal className="h-4 w-4" />}
                badge={12}
                className={badgeTriggerOverride}
              >
                Tokens
              </TabsTrigger>
              <TabsTrigger
                value="motion"
                icon={<Sparkles className="h-4 w-4" />}
                className={triggerOverride}
              >
                Motion
              </TabsTrigger>
              {overflowMode ? (
                <>
                  <TabsTrigger
                    value="api"
                    icon={<Code2 className="h-4 w-4" />}
                    className={triggerOverride}
                  >
                    API
                  </TabsTrigger>
                  <TabsTrigger
                    value="a11y"
                    icon={<ShieldCheck className="h-4 w-4" />}
                    className={triggerOverride}
                  >
                    Accessibility
                  </TabsTrigger>
                  <TabsTrigger
                    value="perf"
                    icon={<Zap className="h-4 w-4" />}
                    disabled
                    className={triggerOverride}
                  >
                    Benchmarks
                  </TabsTrigger>
                  <TabsTrigger
                    value="i18n"
                    icon={<Globe className="h-4 w-4" />}
                    className={triggerOverride}
                  >
                    RTL &amp; Locale
                  </TabsTrigger>
                </>
              ) : null}
            </TabsList>

            <TabsContent value="design" className={panelClass}>
              <p className="font-medium text-neutral-950 dark:text-neutral-50">
                Editorial Craft
              </p>
              <p className="mt-1">
                Every indicator tracks exact trigger geometry via ResizeObserver so
                transitions stay locked even when containers resize or scroll.
              </p>
            </TabsContent>
            <TabsContent value="tokens" className={panelClass}>
              <p className="font-medium text-neutral-950 dark:text-neutral-50">
                System Tokens
              </p>
              <p className="mt-1">
                Switch between segmented, pill, and hairline underline variants
                while keeping consistent accessible focus rings.
              </p>
            </TabsContent>
            <TabsContent value="motion" className={panelClass}>
              <p className="font-medium text-neutral-950 dark:text-neutral-50">
                Spring Dynamics
              </p>
              <p className="mt-1">
                Calibrated stiffness and damping deliver brisk, settled motion without
                overshoot jitter—and collapse cleanly under reduced motion.
              </p>
            </TabsContent>
            <TabsContent value="api" className={panelClass}>
              <p className="font-medium text-neutral-950 dark:text-neutral-50">
                Composable API
              </p>
              <p className="mt-1">
                Supports both controlled and uncontrolled usage, badges, disabled items,
                and custom indicator class overrides.
              </p>
            </TabsContent>
            <TabsContent value="a11y" className={panelClass}>
              <p className="font-medium text-neutral-950 dark:text-neutral-50">
                Roving Keyboard Focus
              </p>
              <p className="mt-1">
                Use Arrow keys, Home, and End to move seamlessly across tabs—disabled
                tabs are skipped automatically and overflow tabs scroll into view.
              </p>
            </TabsContent>
            <TabsContent value="i18n" className={panelClass}>
              <p className="font-medium text-neutral-950 dark:text-neutral-50">
                RTL Ready
              </p>
              <p className="mt-1">
                Toggle direction below to test right-to-left indicator tracking, edge
                fade masks, and mirrored arrow key navigation.
              </p>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--hairline,rgba(0,0,0,0.1))] bg-[var(--panel,#fafafa)] p-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase">
            Style
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(['segmented', 'pill', 'underline'] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={variant === v}
                onClick={() => setVariant(v)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink,#000000)] ${
                  variant === v
                    ? 'bg-[var(--ink,#000000)] text-[var(--paper,#ffffff)]'
                    : 'bg-[var(--surface,#ffffff)] text-[var(--ink-muted,#666666)] ring-1 ring-[var(--hairline,rgba(0,0,0,0.1))] hover:text-[var(--ink,#000000)] dark:hover:bg-white/[0.06]'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase">
            Size
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(['sm', 'md', 'lg'] as const).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={size === s}
                onClick={() => setSize(s)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink,#000000)] ${
                  size === s
                    ? 'bg-[var(--ink,#000000)] text-[var(--paper,#ffffff)]'
                    : 'bg-[var(--surface,#ffffff)] text-[var(--ink-muted,#666666)] ring-1 ring-[var(--hairline,rgba(0,0,0,0.1))] hover:text-[var(--ink,#000000)] dark:hover:bg-white/[0.06]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase">
            Icon Motion
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(['selected', 'always', 'none'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={iconAnimation === mode}
                onClick={() => setIconAnimation(mode)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink,#000000)] ${
                  iconAnimation === mode
                    ? 'bg-[var(--ink,#000000)] text-[var(--paper,#ffffff)]'
                    : 'bg-[var(--surface,#ffffff)] text-[var(--ink-muted,#666666)] ring-1 ring-[var(--hairline,rgba(0,0,0,0.1))] hover:text-[var(--ink,#000000)] dark:hover:bg-white/[0.06]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase">
            Keyboard Activation
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(['automatic', 'manual'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={activationMode === mode}
                onClick={() => setActivationMode(mode)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink,#000000)] ${
                  activationMode === mode
                    ? 'bg-[var(--ink,#000000)] text-[var(--paper,#ffffff)]'
                    : 'bg-[var(--surface,#ffffff)] text-[var(--ink-muted,#666666)] ring-1 ring-[var(--hairline,rgba(0,0,0,0.1))] hover:text-[var(--ink,#000000)] dark:hover:bg-white/[0.06]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase">
            Direction
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(['ltr', 'rtl'] as const).map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={dir === d}
                onClick={() => setDir(d)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink,#000000)] ${
                  dir === d
                    ? 'bg-[var(--ink,#000000)] text-[var(--paper,#ffffff)]'
                    : 'bg-[var(--surface,#ffffff)] text-[var(--ink-muted,#666666)] ring-1 ring-[var(--hairline,rgba(0,0,0,0.1))] hover:text-[var(--ink,#000000)] dark:hover:bg-white/[0.06]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase">
            Behavior
          </span>
          <div className="flex flex-wrap items-center gap-3 pt-0.5 text-xs font-medium text-[var(--ink,#000000)]">
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={sound}
                onChange={(e) => setSound(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[var(--ink,#000000)]"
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
                className="h-3.5 w-3.5 rounded accent-[var(--ink,#000000)]"
              />
              Overflow
            </label>
          </div>
        </div>

        <ColorField
          label="Indicator color"
          value={indicatorColor ?? defaultIndicatorHex}
          onChange={setIndicatorColor}
        />
      </div>
    </div>
  );
}
