'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Grid2x2,
  Share2,
  SlidersHorizontal,
} from 'lucide-react';
import {
  Tooltip,
  TooltipProvider,
  TooltipTrigger,
  TooltipContent,
  type TooltipSide,
  type TooltipAlign,
  type TooltipFollowCursor,
  type TooltipTouchBehavior,
} from '@/components/kleos/tooltip';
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
    'Show a short hint on hover, keyboard focus, or a long press. The tooltip adjusts its position near the edges of the screen.',
  dependencies: ['motion', '@radix-ui/react-tooltip', 'lucide-react'],
  usage: `import { Copy } from 'lucide-react';
import { Tooltip, TooltipProvider } from '@/components/kleos/tooltip';

export function ActionButton() {
  return (
    <TooltipProvider delayDuration={320} skipDelayDuration={300}>
      <Tooltip content="Copy link" shortcut="⌘C" side="top" arrow>
        <button type="button" aria-label="Copy link">
          <Copy className="h-4 w-4" />
        </button>
      </Tooltip>
    </TooltipProvider>
  );
}`,
  props: [
    {
      name: 'content',
      type: 'React.ReactNode',
      description: 'Simple mode shortcut: renders TooltipTrigger around children and TooltipContent automatically.',
    },
    {
      name: 'shortcut',
      type: 'string',
      description: 'Optional keyboard shortcut keycap displayed beside the tooltip text.',
    },
    {
      name: 'side',
      type: "'top' | 'right' | 'bottom' | 'left'",
      default: "'top'",
      description: 'Preferred placement side; flips automatically on viewport collision.',
    },
    {
      name: 'align',
      type: "'start' | 'center' | 'end'",
      default: "'center'",
      description: 'Alignment along the chosen side axis.',
    },
    {
      name: 'sideOffset',
      type: 'number',
      default: '8',
      description: 'Gap in pixels between the trigger and tooltip.',
    },
    {
      name: 'arrow',
      type: 'boolean',
      default: 'true',
      description: 'Displays a directional SVG arrow anchored to the trigger.',
    },
    {
      name: 'followCursor',
      type: "boolean | 'x' | 'y'",
      default: 'false',
      description: 'Smoothly tracks pointer movement across the trigger.',
    },
    {
      name: 'touchBehavior',
      type: "'long-press' | 'tap' | 'none'",
      default: "'long-press'",
      description: 'Controls how touch pointers reveal the tooltip without hijacking clicks.',
    },
    {
      name: 'open',
      type: 'boolean',
      description: 'Controlled open state.',
    },
    {
      name: 'defaultOpen',
      type: 'boolean',
      default: 'false',
      description: 'Initial open state when uncontrolled.',
    },
    {
      name: 'onOpenChange',
      type: '(open: boolean) => void',
      description: 'Callback fired when open state changes.',
    },
    {
      name: 'contentStyle',
      type: 'React.CSSProperties',
      description: 'Inline styles applied to TooltipContent in simple mode (backgroundColor also tints the arrow).',
    },
    {
      name: 'TooltipProvider.delayDuration',
      type: 'number',
      default: '360',
      description: 'Warmup hover delay in milliseconds before the first tooltip appears.',
    },
    {
      name: 'TooltipProvider.skipDelayDuration',
      type: 'number',
      default: '300',
      description: 'Shared grace window in milliseconds allowing rapid switching between sibling tooltips.',
    },
  ],
};

function DockShowcase({
  side,
  align,
  sideOffset,
  arrow,
  delayDuration,
  followCursor,
  touchBehavior,
  contentStyle,
  compact = false,
  onAction,
}: {
  side: TooltipSide;
  align: TooltipAlign;
  sideOffset: number;
  arrow: boolean;
  delayDuration: number;
  followCursor: TooltipFollowCursor;
  touchBehavior: TooltipTouchBehavior;
  contentStyle?: React.CSSProperties;
  compact?: boolean;
  onAction?: (message: string) => void;
}) {
  const [copied, setCopied] = useState<boolean>(false);
  const [gridOn, setGridOn] = useState<boolean>(true);
  const [bookmarked, setBookmarked] = useState<boolean>(false);
  const [tuned, setTuned] = useState<boolean>(false);
  const [shared, setShared] = useState<boolean>(false);
  const copyTimerRef = useRef<number | null>(null);
  const shareTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (shareTimerRef.current !== null) {
        window.clearTimeout(shareTimerRef.current);
      }
    };
  }, []);

  const triggerCopy = async () => {
    const snippet =
      "import { Tooltip, TooltipProvider } from '@/components/kleos/tooltip';";
    if (
      typeof navigator === 'undefined' ||
      !navigator.clipboard?.writeText
    ) {
      onAction?.('Clipboard unavailable');
      return;
    }
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      onAction?.('Copied component import');
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        copyTimerRef.current = null;
        setCopied(false);
      }, 1400);
    } catch {
      setCopied(false);
      onAction?.('Clipboard copy failed');
    }
  };

  const triggerGrid = () => {
    const next = !gridOn;
    setGridOn(next);
    onAction?.(next ? 'Baseline grid enabled' : 'Baseline grid hidden');
  };

  const triggerTune = () => {
    const next = !tuned;
    setTuned(next);
    onAction?.(next ? 'Precision snapping on' : 'Precision snapping off');
  };

  const triggerBookmark = () => {
    const next = !bookmarked;
    setBookmarked(next);
    onAction?.(next ? 'Saved to collection' : 'Removed from collection');
  };

  const triggerShare = async () => {
    if (
      typeof window === 'undefined' ||
      typeof navigator === 'undefined' ||
      !navigator.clipboard?.writeText
    ) {
      onAction?.('Clipboard unavailable');
      return;
    }
    const shareUrl = `${window.location.origin}/components/tooltip`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShared(true);
      onAction?.('Share link copied');
      if (shareTimerRef.current !== null) {
        window.clearTimeout(shareTimerRef.current);
      }
      shareTimerRef.current = window.setTimeout(() => {
        shareTimerRef.current = null;
        setShared(false);
      }, 1400);
    } catch {
      setShared(false);
      onAction?.('Clipboard copy failed');
    }
  };

  const handleToolbarKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === 'c' && !event.shiftKey) {
      event.preventDefault();
      void triggerCopy();
    } else if (key === 'g' && !event.shiftKey) {
      event.preventDefault();
      triggerGrid();
    } else if (key === 's' && event.shiftKey) {
      event.preventDefault();
      void triggerShare();
    } else if (key === 's' && !event.shiftKey) {
      event.preventDefault();
      triggerTune();
    } else if (key === 'b' && !event.shiftKey) {
      event.preventDefault();
      triggerBookmark();
    }
  };

  const btnSize = compact ? 'h-8 w-8 rounded-lg' : 'h-9 w-9 rounded-xl sm:h-10 sm:w-10';
  const iconSize = compact ? 'h-3.5 w-3.5' : 'h-4 w-4';
  const btnBase = `inline-flex ${btnSize} cursor-pointer items-center justify-center transition-all active:scale-[0.94] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:focus-visible:outline-white`;
  const inactiveClass =
    'text-neutral-500 hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-white';
  const softActiveClass =
    'bg-neutral-200/80 text-neutral-950 dark:bg-neutral-800 dark:text-white';
  const solidActiveClass =
    'bg-neutral-950 text-white dark:bg-white dark:text-black';

  return (
    <TooltipProvider delayDuration={delayDuration} skipDelayDuration={320}>
      <div
        role="toolbar"
        aria-label="Editorial canvas tools"
        tabIndex={-1}
        onKeyDown={handleToolbarKeyDown}
        className={`inline-flex max-w-full flex-wrap items-center justify-center rounded-2xl border border-neutral-200 bg-white shadow-[0_6px_24px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.05)] dark:border-neutral-800 dark:bg-neutral-950 dark:shadow-[0_10px_30px_rgba(0,0,0,0.5)] ${
          compact ? 'gap-0.5 p-1' : 'gap-1 p-1.5'
        }`}
      >
        <Tooltip
          content={copied ? 'Copied!' : 'Copy snippet'}
          shortcut="C"
          side={side}
          align={align}
          sideOffset={sideOffset}
          arrow={arrow}
          followCursor={followCursor}
          touchBehavior={touchBehavior}
          contentStyle={contentStyle}
        >
          <button
            type="button"
            aria-label="Copy snippet"
            onClick={triggerCopy}
            className={`${btnBase} ${copied ? solidActiveClass : inactiveClass}`}
          >
            {copied ? (
              <Check className={iconSize} aria-hidden="true" />
            ) : (
              <Copy className={iconSize} aria-hidden="true" />
            )}
          </button>
        </Tooltip>

        <Tooltip
          content={gridOn ? 'Hide baseline grid' : 'Show baseline grid'}
          shortcut="G"
          side={side}
          align={align}
          sideOffset={sideOffset}
          arrow={arrow}
          followCursor={followCursor}
          touchBehavior={touchBehavior}
          contentStyle={contentStyle}
        >
          <button
            type="button"
            aria-label="Toggle baseline grid"
            aria-pressed={gridOn}
            onClick={triggerGrid}
            className={`${btnBase} ${gridOn ? softActiveClass : inactiveClass}`}
          >
            <Grid2x2 className={iconSize} aria-hidden="true" />
          </button>
        </Tooltip>

        <Tooltip
          content={tuned ? 'Disable snap' : 'Snap to 4px grid'}
          shortcut="S"
          side={side}
          align={align}
          sideOffset={sideOffset}
          arrow={arrow}
          followCursor={followCursor}
          touchBehavior={touchBehavior}
          contentStyle={contentStyle}
        >
          <button
            type="button"
            aria-label="Toggle 4px snapping"
            aria-pressed={tuned}
            onClick={triggerTune}
            className={`${btnBase} ${tuned ? softActiveClass : inactiveClass}`}
          >
            <SlidersHorizontal className={iconSize} aria-hidden="true" />
          </button>
        </Tooltip>

        <span
          aria-hidden="true"
          className="mx-0.5 h-5 w-px bg-neutral-200 dark:bg-neutral-800"
        />

        <Tooltip
          followCursor={followCursor}
          touchBehavior={touchBehavior}
          side={side}
          align={align}
          sideOffset={sideOffset}
        >
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label="Save to collection"
              aria-pressed={bookmarked}
              onClick={triggerBookmark}
              className={`${btnBase} ${bookmarked ? solidActiveClass : inactiveClass}`}
            >
              <Bookmark className={iconSize} aria-hidden="true" />
            </button>
          </TooltipTrigger>
          <TooltipContent
            side={side}
            align={align}
            sideOffset={sideOffset}
            arrow={arrow}
            shortcut="B"
            style={contentStyle}
          >
            {bookmarked ? 'Saved' : 'Bookmark'}
          </TooltipContent>
        </Tooltip>

        <Tooltip
          content={shared ? 'Link copied' : 'Share preview'}
          shortcut="⇧S"
          side={side}
          align={align}
          sideOffset={sideOffset}
          arrow={arrow}
          followCursor={followCursor}
          touchBehavior={touchBehavior}
          contentStyle={contentStyle}
        >
          <button
            type="button"
            aria-label="Share preview"
            onClick={triggerShare}
            className={`${btnBase} ${shared ? softActiveClass : inactiveClass}`}
          >
            <Share2 className={iconSize} aria-hidden="true" />
          </button>
        </Tooltip>
      </div>
    </TooltipProvider>
  );
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const { theme, mounted } = useTheme();

  const [side, setSide] = useState<TooltipSide>('top');
  const [align, setAlign] = useState<TooltipAlign>('center');
  const [sideOffset, setSideOffset] = useState<number>(8);
  const [arrow, setArrow] = useState<boolean>(true);
  const [delayDuration, setDelayDuration] = useState<number>(300);
  const [followCursor, setFollowCursor] = useState<TooltipFollowCursor>(false);
  const [touchBehavior, setTouchBehavior] =
    useState<TooltipTouchBehavior>('long-press');
  const [tooltipColor, setTooltipColor] = useState<string | null>(null);
  const [lastAction, setLastAction] = useState<string>(
    'Hover across icons to feel shared skip delay',
  );

  const defaultTooltipHex = mounted && theme === 'dark' ? '#ffffff' : '#0a0a0a';
  const customContentStyle = useMemo<React.CSSProperties | undefined>(
    () =>
      tooltipColor
        ? {
            backgroundColor: tooltipColor,
            color: getContrastTextColor(tooltipColor),
          }
        : undefined,
    [tooltipColor],
  );

  const generatedCode = useMemo(() => {
    if (compact) return null;

    const sharedTooltipProps: string[] = [
      `side=${JSON.stringify(side)}`,
      `align=${JSON.stringify(align)}`,
      `sideOffset={${sideOffset}}`,
      `arrow={${arrow}}`,
    ];

    if (followCursor === true) {
      sharedTooltipProps.push('followCursor');
    } else if (followCursor === 'x' || followCursor === 'y') {
      sharedTooltipProps.push(`followCursor=${JSON.stringify(followCursor)}`);
    }

    if (touchBehavior !== 'long-press') {
      sharedTooltipProps.push(`touchBehavior=${JSON.stringify(touchBehavior)}`);
    }

    if (tooltipColor) {
      sharedTooltipProps.push('contentStyle={tooltipStyle}');
    }

    const propList = sharedTooltipProps.join(' ');
    const styleDecl = tooltipColor
      ? [
          '',
          `const tooltipStyle = { backgroundColor: ${JSON.stringify(tooltipColor)}, color: ${JSON.stringify(getContrastTextColor(tooltipColor))} };`,
        ]
      : [];

    return [
      "import { Bookmark, Copy, Grid2x2, Share2, SlidersHorizontal } from 'lucide-react';",
      "import { Tooltip, TooltipProvider } from '@/components/kleos/tooltip';",
      ...styleDecl,
      '',
      'export function CanvasToolbar() {',
      '  return (',
      `    <TooltipProvider delayDuration={${delayDuration}} skipDelayDuration={320}>`,
      '      <div',
      '        role="toolbar"',
      '        aria-label="Canvas tools"',
      '        className="inline-flex items-center gap-1 rounded-2xl border border-neutral-200 bg-white p-1.5 shadow-sm dark:border-neutral-800 dark:bg-neutral-950"',
      '      >',
      `        <Tooltip content="Copy snippet" shortcut="C" ${propList}>`,
      '          <button type="button" aria-label="Copy snippet" className="inline-flex h-10 w-10 items-center justify-center rounded-xl">',
      '            <Copy className="h-4 w-4" />',
      '          </button>',
      '        </Tooltip>',
      `        <Tooltip content="Toggle baseline grid" shortcut="G" ${propList}>`,
      '          <button type="button" aria-label="Toggle baseline grid" className="inline-flex h-10 w-10 items-center justify-center rounded-xl">',
      '            <Grid2x2 className="h-4 w-4" />',
      '          </button>',
      '        </Tooltip>',
      `        <Tooltip content="Snap to 4px grid" shortcut="S" ${propList}>`,
      '          <button type="button" aria-label="Snap to 4px grid" className="inline-flex h-10 w-10 items-center justify-center rounded-xl">',
      '            <SlidersHorizontal className="h-4 w-4" />',
      '          </button>',
      '        </Tooltip>',
      `        <Tooltip content="Bookmark" shortcut="B" ${propList}>`,
      '          <button type="button" aria-label="Bookmark" className="inline-flex h-10 w-10 items-center justify-center rounded-xl">',
      '            <Bookmark className="h-4 w-4" />',
      '          </button>',
      '        </Tooltip>',
      `        <Tooltip content="Share preview" shortcut="⇧S" ${propList}>`,
      '          <button type="button" aria-label="Share preview" className="inline-flex h-10 w-10 items-center justify-center rounded-xl">',
      '            <Share2 className="h-4 w-4" />',
      '          </button>',
      '        </Tooltip>',
      '      </div>',
      '    </TooltipProvider>',
      '  );',
      '}',
    ].join('\n');
  }, [
    compact,
    side,
    align,
    sideOffset,
    arrow,
    delayDuration,
    followCursor,
    touchBehavior,
    tooltipColor,
  ]);

  usePlaygroundCode(compact ? null : generatedCode);

  if (compact) {
    return (
      <div className="flex h-full min-h-[200px] w-full flex-col items-center justify-center gap-3 px-3">
        <DockShowcase
          side="top"
          align="center"
          sideOffset={9}
          arrow
          delayDuration={260}
          followCursor={false}
          touchBehavior="long-press"
          compact
        />
        <span className="max-w-full truncate font-mono text-[11px] text-[var(--ink-muted,#666666)]">
          <span className="[@media(hover:none)]:hidden">Hover over a tool</span>
          <span className="[@media(hover:hover)]:hidden">Press and hold a tool</span>
        </span>
      </div>
    );
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 text-[var(--ink,#000000)]">
      <div className="flex min-h-[240px] w-full flex-col items-center justify-center gap-5 rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-10 dark:border-neutral-800 dark:bg-neutral-900/60 sm:px-6 sm:py-12">
        <DockShowcase
          side={side}
          align={align}
          sideOffset={sideOffset}
          arrow={arrow}
          delayDuration={delayDuration}
          followCursor={followCursor}
          touchBehavior={touchBehavior}
          contentStyle={customContentStyle}
          onAction={setLastAction}
        />
        <span className="text-center font-mono text-xs text-[var(--ink-muted,#666666)]">
          {lastAction}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--hairline,rgba(0,0,0,0.1))] bg-[var(--panel,#fafafa)] p-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase">
            Side
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(['top', 'right', 'bottom', 'left'] as const).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={side === s}
                onClick={() => setSide(s)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink,#000000)] ${
                  side === s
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
            Alignment
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(['start', 'center', 'end'] as const).map((a) => (
              <button
                key={a}
                type="button"
                aria-pressed={align === a}
                onClick={() => setAlign(a)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink,#000000)] ${
                  align === a
                    ? 'bg-[var(--ink,#000000)] text-[var(--paper,#ffffff)]'
                    : 'bg-[var(--surface,#ffffff)] text-[var(--ink-muted,#666666)] ring-1 ring-[var(--hairline,rgba(0,0,0,0.1))] hover:text-[var(--ink,#000000)] dark:hover:bg-white/[0.06]'
                }`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase">
            Follow Cursor
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { label: 'Off', value: false },
                { label: 'Both', value: true },
                { label: 'X-Axis', value: 'x' },
                { label: 'Y-Axis', value: 'y' },
              ] as Array<{ label: string; value: TooltipFollowCursor }>
            ).map((opt) => (
              <button
                key={opt.label}
                type="button"
                aria-pressed={followCursor === opt.value}
                onClick={() => setFollowCursor(opt.value)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink,#000000)] ${
                  followCursor === opt.value
                    ? 'bg-[var(--ink,#000000)] text-[var(--paper,#ffffff)]'
                    : 'bg-[var(--surface,#ffffff)] text-[var(--ink-muted,#666666)] ring-1 ring-[var(--hairline,rgba(0,0,0,0.1))] hover:text-[var(--ink,#000000)] dark:hover:bg-white/[0.06]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="tooltip-delay"
              className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase"
            >
              Warmup Delay
            </label>
            <span className="font-mono text-xs tabular-nums text-[var(--ink-muted,#666666)]">
              {delayDuration}ms
            </span>
          </div>
          <input
            id="tooltip-delay"
            type="range"
            min={0}
            max={800}
            step={50}
            value={delayDuration}
            onChange={(e) => setDelayDuration(Number(e.target.value))}
            className="accent-[var(--ink,#000000)]"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="tooltip-offset"
              className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase"
            >
              Side Offset
            </label>
            <span className="font-mono text-xs tabular-nums text-[var(--ink-muted,#666666)]">
              {sideOffset}px
            </span>
          </div>
          <input
            id="tooltip-offset"
            type="range"
            min={4}
            max={20}
            step={2}
            value={sideOffset}
            onChange={(e) => setSideOffset(Number(e.target.value))}
            className="accent-[var(--ink,#000000)]"
          />
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase">
            Touch &amp; Pointer
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1">
              {(['long-press', 'tap', 'none'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={touchBehavior === mode}
                  onClick={() => setTouchBehavior(mode)}
                  className={`cursor-pointer rounded-md px-2 py-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink,#000000)] ${
                    touchBehavior === mode
                      ? 'bg-[var(--ink,#000000)] text-[var(--paper,#ffffff)]'
                      : 'bg-[var(--surface,#ffffff)] text-[var(--ink-muted,#666666)] ring-1 ring-[var(--hairline,rgba(0,0,0,0.1))] hover:text-[var(--ink,#000000)] dark:hover:bg-white/[0.06]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--ink,#000000)]">
              <input
                type="checkbox"
                checked={arrow}
                onChange={(e) => setArrow(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[var(--ink,#000000)]"
              />
              Arrow
            </label>
          </div>
        </div>

        <ColorField
          label="Tooltip color"
          value={tooltipColor ?? defaultTooltipHex}
          onChange={setTooltipColor}
        />
      </div>
    </div>
  );
}
