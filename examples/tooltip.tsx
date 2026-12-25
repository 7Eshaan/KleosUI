'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Grid2x2,
  RotateCcw,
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
} from '@/components/kleos/tooltip';

export const meta = {
  description:
    'Show a short hint on hover, keyboard focus, or a long press. The tooltip adjusts its position near the edges of the screen.',
  dependencies: ['motion', '@radix-ui/react-tooltip'],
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
  onAction,
}: {
  side: TooltipSide;
  align: TooltipAlign;
  sideOffset: number;
  arrow: boolean;
  delayDuration: number;
  followCursor: TooltipFollowCursor;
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

  const btnBase =
    'inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl transition-all active:scale-[0.94] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5]';

  return (
    <TooltipProvider delayDuration={delayDuration} skipDelayDuration={320}>
      <div
        role="toolbar"
        aria-label="Editorial canvas tools"
        tabIndex={-1}
        onKeyDown={handleToolbarKeyDown}
        className="inline-flex items-center gap-1 rounded-2xl border border-[#171715]/10 bg-white/95 p-1.5 shadow-[0_6px_24px_rgba(23,23,21,0.08),0_1px_2px_rgba(23,23,21,0.05)]"
      >
        <Tooltip
          content={copied ? 'Copied!' : 'Copy snippet'}
          shortcut="C"
          side={side}
          align={align}
          sideOffset={sideOffset}
          arrow={arrow}
          followCursor={followCursor}
        >
          <button
            type="button"
            aria-label="Copy snippet"
            onClick={triggerCopy}
            className={`${btnBase} ${
              copied
                ? 'bg-[#243df5] text-white'
                : 'text-[#171715]/75 hover:bg-[#171715]/[0.06] hover:text-[#171715]'
            }`}
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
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
        >
          <button
            type="button"
            aria-label="Toggle baseline grid"
            aria-pressed={gridOn}
            onClick={triggerGrid}
            className={`${btnBase} ${
              gridOn
                ? 'bg-[#243df5]/10 text-[#243df5]'
                : 'text-[#171715]/75 hover:bg-[#171715]/[0.06] hover:text-[#171715]'
            }`}
          >
            <Grid2x2 className="h-4 w-4" />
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
        >
          <button
            type="button"
            aria-label="Toggle 4px snapping"
            aria-pressed={tuned}
            onClick={triggerTune}
            className={`${btnBase} ${
              tuned
                ? 'bg-[#243df5]/10 text-[#243df5]'
                : 'text-[#171715]/75 hover:bg-[#171715]/[0.06] hover:text-[#171715]'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        </Tooltip>

        <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-[#171715]/10" />

        <Tooltip
          followCursor={followCursor}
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
              className={`${btnBase} ${
                bookmarked
                  ? 'bg-[#243df5] text-white'
                  : 'text-[#171715]/75 hover:bg-[#171715]/[0.06] hover:text-[#171715]'
              }`}
            >
              <Bookmark className="h-4 w-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent
            side={side}
            align={align}
            sideOffset={sideOffset}
            arrow={arrow}
            shortcut="B"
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
        >
          <button
            type="button"
            aria-label="Share preview"
            onClick={triggerShare}
            className={`${btnBase} ${
              shared
                ? 'bg-[#243df5]/10 text-[#243df5]'
                : 'text-[#171715]/75 hover:bg-[#171715]/[0.06] hover:text-[#171715]'
            }`}
          >
            <Share2 className="h-4 w-4" />
          </button>
        </Tooltip>
      </div>
    </TooltipProvider>
  );
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [compactStatus, setCompactStatus] = useState<string>('Hover or click a tool');

  const [side, setSide] = useState<TooltipSide>('top');
  const [align, setAlign] = useState<TooltipAlign>('center');
  const [sideOffset, setSideOffset] = useState<number>(8);
  const [arrow, setArrow] = useState<boolean>(true);
  const [delayDuration, setDelayDuration] = useState<number>(300);
  const [followCursor, setFollowCursor] = useState<TooltipFollowCursor>(false);
  const [lastAction, setLastAction] = useState<string>(
    'Hover across icons to feel shared skip delay',
  );

  if (compact) {
    return (
      <div className="flex h-full min-h-[200px] w-full flex-col items-center justify-center gap-3.5 px-4">
        <DockShowcase
          side="top"
          align="center"
          sideOffset={9}
          arrow
          delayDuration={260}
          followCursor={false}
          onAction={setCompactStatus}
        />
        <span className="font-mono text-[11px] text-[#171715]/70">
          {compactStatus}
        </span>
      </div>
    );
  }

  const handleReset = () => {
    setSide('top');
    setAlign('center');
    setSideOffset(8);
    setArrow(true);
    setDelayDuration(300);
    setFollowCursor(false);
    setLastAction('Hover across icons to feel shared skip delay');
  };

  return (
    <div className="flex w-full flex-col gap-6 font-sans text-[#171715]">
      <div className="flex min-h-[240px] w-full flex-col items-center justify-center gap-5 rounded-2xl border border-[#171715]/10 bg-[#faf9f5] px-6 py-12">
        <DockShowcase
          side={side}
          align={align}
          sideOffset={sideOffset}
          arrow={arrow}
          delayDuration={delayDuration}
          followCursor={followCursor}
          onAction={setLastAction}
        />
        <span className="font-mono text-xs text-[#171715]/70">
          {lastAction}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#171715]/10 bg-[#f7f6f1] p-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase">
            Side
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(['top', 'right', 'bottom', 'left'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSide(s)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5] ${
                  side === s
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
            Alignment
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(['start', 'center', 'end'] as const).map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAlign(a)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5] ${
                  align === a
                    ? 'bg-[#171715] text-white'
                    : 'bg-white text-[#171715]/80 ring-1 ring-[#171715]/10 hover:text-[#171715]'
                }`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase">
            Follow Cursor
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { label: 'Off', value: false },
                { label: 'Both', value: true },
                { label: 'X-Axis', value: 'x' },
              ] as Array<{ label: string; value: TooltipFollowCursor }>
            ).map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setFollowCursor(opt.value)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5] ${
                  followCursor === opt.value
                    ? 'bg-[#171715] text-white'
                    : 'bg-white text-[#171715]/80 ring-1 ring-[#171715]/10 hover:text-[#171715]'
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
              className="text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase"
            >
              Warmup Delay
            </label>
            <span className="font-mono text-xs tabular-nums text-[#171715]/75">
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
            className="accent-[#243df5]"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="tooltip-offset"
              className="text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase"
            >
              Side Offset
            </label>
            <span className="font-mono text-xs tabular-nums text-[#171715]/75">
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
            className="accent-[#243df5]"
          />
        </div>

        <div className="flex items-end justify-between gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#171715]/80">
            <input
              type="checkbox"
              checked={arrow}
              onChange={(e) => setArrow(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-[#243df5]"
            />
            Pointer arrow
          </label>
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
