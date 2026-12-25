'use client';

import React, { useState } from 'react';
import {
  Layers,
  SlidersHorizontal,
  Sparkles,
  Code2,
  ShieldCheck,
  Zap,
  Globe,
  RotateCcw,
} from 'lucide-react';
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  type TabsVariant,
  type TabsIconAnimation,
} from '@/components/kleos/tabs';

export const meta = {
  description:
    'Switch between panels with a moving pill, underline, or segmented control. Arrow keys follow the reading direction.',
  dependencies: ['motion', '@radix-ui/react-tabs'],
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

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [compactTab, setCompactTab] = useState<string>('design');

  const [variant, setVariant] = useState<TabsVariant>('segmented');
  const [iconAnimation, setIconAnimation] =
    useState<TabsIconAnimation>('selected');
  const [sound, setSound] = useState<boolean>(false);
  const [dir, setDir] = useState<'ltr' | 'rtl'>('ltr');
  const [overflowMode, setOverflowMode] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<string>('design');

  if (compact) {
    return (
      <div className="flex h-full min-h-[200px] w-full items-center justify-center px-4">
        <div className="w-full max-w-[330px]">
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
                className="flex-1"
              >
                Design
              </TabsTrigger>
              <TabsTrigger
                value="tokens"
                icon={<SlidersHorizontal className="h-3.5 w-3.5" />}
                className="flex-1"
              >
                Tokens
              </TabsTrigger>
              <TabsTrigger
                value="motion"
                icon={<Sparkles className="h-3.5 w-3.5" />}
                className="flex-1"
              >
                Motion
              </TabsTrigger>
            </TabsList>

            <TabsContent
              value="design"
              className="rounded-xl border border-[#171715]/8 bg-white/85 px-3.5 py-3 text-xs leading-relaxed text-[#171715]/75"
            >
              Swiss editorial proportions on a warm paper grid with hairline framing.
            </TabsContent>
            <TabsContent
              value="tokens"
              className="rounded-xl border border-[#171715]/8 bg-white/85 px-3.5 py-3 text-xs leading-relaxed text-[#171715]/75"
            >
              Cobalt <span className="font-mono text-[#243df5]">#243df5</span> accent paired with deep ink <span className="font-mono text-[#171715]">#171715</span>.
            </TabsContent>
            <TabsContent
              value="motion"
              className="rounded-xl border border-[#171715]/8 bg-white/85 px-3.5 py-3 text-xs leading-relaxed text-[#171715]/75"
            >
              Measured spring geometry with reduced-motion fallback and zero ID clashes.
            </TabsContent>
          </Tabs>
        </div>
      </div>
    );
  }

  const handleReset = () => {
    setVariant('segmented');
    setIconAnimation('selected');
    setSound(false);
    setDir('ltr');
    setOverflowMode(false);
    setActiveTab('design');
  };

  return (
    <div className="flex w-full flex-col gap-6 font-sans text-[#171715]">
      <div className="flex min-h-[240px] w-full flex-col items-center justify-center rounded-2xl border border-[#171715]/10 bg-[#faf9f5] px-6 py-10">
        <div
          className={`w-full transition-all ${overflowMode ? 'max-w-[360px]' : 'max-w-lg'}`}
        >
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            variant={variant}
            iconAnimation={iconAnimation}
            sound={sound}
            dir={dir}
          >
            <TabsList aria-label="Kleos tab showcase">
              <TabsTrigger
                value="design"
                icon={<Layers className="h-4 w-4" />}
              >
                Design
              </TabsTrigger>
              <TabsTrigger
                value="tokens"
                icon={<SlidersHorizontal className="h-4 w-4" />}
                badge={12}
              >
                Tokens
              </TabsTrigger>
              <TabsTrigger
                value="motion"
                icon={<Sparkles className="h-4 w-4" />}
              >
                Motion
              </TabsTrigger>
              {overflowMode ? (
                <>
                  <TabsTrigger
                    value="api"
                    icon={<Code2 className="h-4 w-4" />}
                  >
                    API
                  </TabsTrigger>
                  <TabsTrigger
                    value="a11y"
                    icon={<ShieldCheck className="h-4 w-4" />}
                  >
                    Accessibility
                  </TabsTrigger>
                  <TabsTrigger
                    value="perf"
                    icon={<Zap className="h-4 w-4" />}
                    disabled
                  >
                    Benchmarks
                  </TabsTrigger>
                  <TabsTrigger
                    value="i18n"
                    icon={<Globe className="h-4 w-4" />}
                  >
                    RTL &amp; Locale
                  </TabsTrigger>
                </>
              ) : null}
            </TabsList>

            <TabsContent
              value="design"
              className="rounded-xl border border-[#171715]/10 bg-white p-5 text-sm leading-relaxed text-[#171715]/75"
            >
              <p className="font-medium text-[#171715]">Editorial Craft</p>
              <p className="mt-1">
                Every indicator tracks exact trigger geometry via ResizeObserver so
                transitions stay locked even when containers resize or scroll.
              </p>
            </TabsContent>
            <TabsContent
              value="tokens"
              className="rounded-xl border border-[#171715]/10 bg-white p-5 text-sm leading-relaxed text-[#171715]/75"
            >
              <p className="font-medium text-[#171715]">System Tokens</p>
              <p className="mt-1">
                Switch between segmented, cobalt pill, and hairline underline variants
                while keeping consistent accessible focus rings.
              </p>
            </TabsContent>
            <TabsContent
              value="motion"
              className="rounded-xl border border-[#171715]/10 bg-white p-5 text-sm leading-relaxed text-[#171715]/75"
            >
              <p className="font-medium text-[#171715]">Spring Dynamics</p>
              <p className="mt-1">
                Calibrated stiffness and damping deliver brisk, settled motion without
                overshoot jitter—and collapse cleanly under reduced motion.
              </p>
            </TabsContent>
            <TabsContent
              value="api"
              className="rounded-xl border border-[#171715]/10 bg-white p-5 text-sm leading-relaxed text-[#171715]/75"
            >
              <p className="font-medium text-[#171715]">Composable API</p>
              <p className="mt-1">
                Supports both controlled and uncontrolled usage, badges, disabled items,
                and custom indicator class overrides.
              </p>
            </TabsContent>
            <TabsContent
              value="a11y"
              className="rounded-xl border border-[#171715]/10 bg-white p-5 text-sm leading-relaxed text-[#171715]/75"
            >
              <p className="font-medium text-[#171715]">Roving Keyboard Focus</p>
              <p className="mt-1">
                Use Arrow keys, Home, and End to move seamlessly across tabs—disabled
                tabs are skipped automatically and overflow tabs scroll into view.
              </p>
            </TabsContent>
            <TabsContent
              value="i18n"
              className="rounded-xl border border-[#171715]/10 bg-white p-5 text-sm leading-relaxed text-[#171715]/75"
            >
              <p className="font-medium text-[#171715]">RTL Ready</p>
              <p className="mt-1">
                Toggle direction below to test right-to-left indicator tracking, edge
                fade masks, and mirrored arrow key navigation.
              </p>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#171715]/10 bg-[#f7f6f1] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase">
            Style
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(['segmented', 'pill', 'underline'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVariant(v)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5] ${
                  variant === v
                    ? 'bg-[#243df5] text-white'
                    : 'bg-white text-[#171715]/80 ring-1 ring-[#171715]/10 hover:text-[#171715]'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase">
            Icon Motion
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(['selected', 'always', 'none'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setIconAnimation(mode)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5] ${
                  iconAnimation === mode
                    ? 'bg-[#171715] text-white'
                    : 'bg-white text-[#171715]/80 ring-1 ring-[#171715]/10 hover:text-[#171715]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase">
            Behavior
          </span>
          <div className="flex flex-wrap items-center gap-3 pt-0.5 text-xs font-medium text-[#171715]/80">
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={sound}
                onChange={(e) => setSound(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[#243df5]"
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
                className="h-3.5 w-3.5 rounded accent-[#243df5]"
              />
              Overflow
            </label>
          </div>
        </div>

        <div className="flex items-end justify-between gap-2">
          <button
            type="button"
            onClick={() => setDir((d) => (d === 'ltr' ? 'rtl' : 'ltr'))}
            className="rounded-md bg-white px-2.5 py-1.5 text-xs font-medium text-[#171715] ring-1 ring-[#171715]/12 transition-colors hover:bg-[#171715]/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5]"
          >
            Dir: {dir.toUpperCase()}
          </button>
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
