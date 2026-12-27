'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AsciiFooter } from '@/components/kleos/ascii-footer';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
import { usePlaygroundCode } from '@/lib/playground';

interface GlyphPreset {
  readonly id: string;
  readonly label: string;
  readonly value: string;
}

const GLYPH_PRESETS: readonly GlyphPreset[] = [
  { id: 'classic', label: 'Classic', value: '.:-=+*#%@' },
  { id: 'minimal', label: 'Minimal', value: '·:+×#' },
  { id: 'blocks', label: 'Blocks', value: '░▒▓█' },
  { id: 'binary', label: 'Binary', value: '.01#' },
];

const WORD_PRESETS = ['Kleos', 'Studio', 'Motion'] as const;

interface DemoConfig {
  text: string;
  copyright: string;
  backToTopLabel: string;
  glyphs: string;
  cellSize: number;
  trailDuration: number;
  rippleDuration: number;
  showColophon: boolean;
  showBackToTop: boolean;
  inkColor: string | null;
  accentColor: string | null;
}

const DEFAULTS: DemoConfig = {
  text: 'Kleos',
  copyright: '© 2026 Kleos Studio',
  backToTopLabel: 'Back to top',
  glyphs: '.:-=+*#%@',
  cellSize: 7,
  trailDuration: 1.2,
  rippleDuration: 2.0,
  showColophon: true,
  showBackToTop: true,
  inkColor: null,
  accentColor: null,
};

function buildUsageCode(config: DemoConfig): string {
  const props: string[] = [];
  const safeText = config.text.trim() || DEFAULTS.text;

  props.push(`      text={${JSON.stringify(safeText)}}`);
  props.push(`      copyright={${JSON.stringify(config.copyright)}}`);

  if (config.backToTopLabel !== DEFAULTS.backToTopLabel) {
    props.push(`      backToTopLabel={${JSON.stringify(config.backToTopLabel)}}`);
  }
  if (!config.showColophon) {
    props.push('      showColophon={false}');
  }
  if (config.showColophon && !config.showBackToTop) {
    props.push('      showBackToTop={false}');
  }
  if (config.glyphs !== DEFAULTS.glyphs) {
    props.push(`      glyphs={${JSON.stringify(config.glyphs)}}`);
  }
  if (config.cellSize !== DEFAULTS.cellSize) {
    props.push(`      cellSize={${config.cellSize}}`);
  }
  if (Number(config.trailDuration.toFixed(1)) !== DEFAULTS.trailDuration) {
    props.push(`      trailDuration={${Number(config.trailDuration.toFixed(1))}}`);
  }
  if (Number(config.rippleDuration.toFixed(1)) !== DEFAULTS.rippleDuration) {
    props.push(`      rippleDuration={${Number(config.rippleDuration.toFixed(1))}}`);
  }
  if (config.inkColor !== null) {
    props.push(`      inkColor={${JSON.stringify(config.inkColor)}}`);
  }
  if (config.accentColor !== null) {
    props.push(`      accentColor={${JSON.stringify(config.accentColor)}}`);
  }

  return `'use client';

import { AsciiFooter } from '@/components/kleos/ascii-footer';

export function SiteFooter() {
  return (
    <AsciiFooter
${props.join('\n')}
    />
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const { theme, mounted } = useTheme();
  const [text, setText] = useState(DEFAULTS.text);
  const [glyphs, setGlyphs] = useState(DEFAULTS.glyphs);
  const [cellSize, setCellSize] = useState(DEFAULTS.cellSize);
  const [trailDuration, setTrailDuration] = useState(DEFAULTS.trailDuration);
  const [rippleDuration, setRippleDuration] = useState(DEFAULTS.rippleDuration);
  const [showColophon, setShowColophon] = useState(DEFAULTS.showColophon);
  const [showBackToTop, setShowBackToTop] = useState(DEFAULTS.showBackToTop);
  const [inkColor, setInkColor] = useState<string | null>(DEFAULTS.inkColor);
  const [accentColor, setAccentColor] = useState<string | null>(
    DEFAULTS.accentColor,
  );
  const [statusMessage, setStatusMessage] = useState(
    'Sweep across the lettering or click / press Space to send a ripple',
  );

  const statusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current) {
        clearTimeout(statusTimerRef.current);
      }
    };
  }, []);

  const code = useMemo(
    () =>
      buildUsageCode({
        text,
        copyright: DEFAULTS.copyright,
        backToTopLabel: DEFAULTS.backToTopLabel,
        glyphs,
        cellSize,
        trailDuration,
        rippleDuration,
        showColophon,
        showBackToTop,
        inkColor,
        accentColor,
      }),
    [
      accentColor,
      cellSize,
      glyphs,
      inkColor,
      rippleDuration,
      showBackToTop,
      showColophon,
      text,
      trailDuration,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    return (
      <div className="w-full max-w-[330px] rounded-xl border border-black/[0.08] bg-white px-3.5 pt-3 pb-2.5 dark:border-white/[0.1] dark:bg-neutral-950">
        <AsciiFooter
          text="Kleos"
          copyright="© 2026 Kleos"
          backToTopLabel="Top"
          canvasHeight={124}
          cellSize={5}
        />
      </div>
    );
  }

  const defaultInkHex = mounted && theme === 'dark' ? '#f5f5f5' : '#0a0a0a';
  const resolvedInkHex = inkColor ?? defaultInkHex;
  const resolvedAccentHex = accentColor ?? resolvedInkHex;

  const flashStatus = (message: string) => {
    if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
    setStatusMessage(message);
    statusTimerRef.current = setTimeout(() => {
      setStatusMessage(
        'Sweep across the lettering or click / press Space to send a ripple',
      );
      statusTimerRef.current = null;
    }, 2400);
  };

  return (
    <div className="mx-auto flex w-full max-w-[640px] min-w-0 flex-col gap-5">
      {/* Contained footer stage */}
      <div className="flex w-full min-w-0 flex-col gap-2.5">
        <div className="w-full overflow-hidden rounded-2xl border border-black/[0.08] bg-white px-5 pt-5 pb-4 sm:px-6 dark:border-white/[0.1] dark:bg-neutral-950">
          <AsciiFooter
            text={text}
            copyright={DEFAULTS.copyright}
            backToTopLabel={DEFAULTS.backToTopLabel}
            showColophon={showColophon}
            showBackToTop={showBackToTop}
            glyphs={glyphs}
            cellSize={cellSize}
            trailDuration={trailDuration}
            rippleDuration={rippleDuration}
            canvasHeight={168}
            inkColor={inkColor ?? undefined}
            accentColor={accentColor ?? undefined}
            onBackToTop={() => flashStatus('Scrolled back to top')}
            onRipple={({ x, y }) =>
              flashStatus(`Ripple emitted from (${x}, ${y})`)
            }
          />
        </div>
        <span className="text-center font-mono text-[10.5px] tracking-[0.02em] text-neutral-600 dark:text-neutral-400">
          {statusMessage}
        </span>
      </div>

      {/* Live configuration controls */}
      <div className="rounded-xl border border-black/[0.08] bg-white p-4 dark:border-white/[0.1] dark:bg-neutral-950">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[11px] font-medium tracking-[0.08em] text-neutral-600 uppercase dark:text-neutral-400">
            Parameters
          </span>
          <span className="font-mono text-[10.5px] text-neutral-600 dark:text-neutral-400">
            Live code synced
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="af-text"
                className="text-xs font-medium text-neutral-600 dark:text-neutral-400"
              >
                Brand word
              </label>
              <div className="flex items-center gap-1">
                {WORD_PRESETS.map((preset) => {
                  const active = text === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setText(preset)}
                      className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 dark:focus-visible:ring-white ${
                        active
                          ? 'border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-black'
                          : 'border-black/[0.1] bg-white text-neutral-600 hover:bg-neutral-100 dark:border-white/[0.12] dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>
            <input
              id="af-text"
              type="text"
              maxLength={14}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Kleos"
              className="h-8 w-full rounded-lg border border-black/[0.12] bg-white px-2.5 text-xs text-neutral-950 transition-colors outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/15 dark:border-white/[0.12] dark:bg-neutral-950/80 dark:text-neutral-100 dark:focus:border-neutral-200 dark:focus:ring-white/15"
            />
          </div>

          <ColorField
            label="Lettering ink"
            value={resolvedInkHex}
            onChange={setInkColor}
          />

          <ColorField
            label="Active trail tint"
            value={resolvedAccentHex}
            onChange={setAccentColor}
          />

          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-xs text-neutral-600 dark:text-neutral-400">
              Glyph ramp
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {GLYPH_PRESETS.map((preset) => {
                const active = glyphs === preset.value;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setGlyphs(preset.value)}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 dark:focus-visible:ring-white ${
                      active
                        ? 'border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-black'
                        : 'border-black/[0.1] bg-white text-neutral-700 hover:bg-neutral-100 dark:border-white/[0.12] dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <span>{preset.label}</span>
                    <span className="ml-1.5 font-mono text-[10px] opacity-65">
                      {preset.value}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="af-cell-size"
              className="flex justify-between text-xs text-neutral-600 dark:text-neutral-300"
            >
              <span>Matrix cell size</span>
              <span className="font-mono text-[11px] text-neutral-950 tabular-nums dark:text-neutral-100">
                {cellSize}px
              </span>
            </label>
            <input
              id="af-cell-size"
              type="range"
              min={4}
              max={10}
              step={1}
              value={cellSize}
              onChange={(e) => setCellSize(Number(e.target.value))}
              className="accent-neutral-950 dark:accent-white"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="af-trail"
              className="flex justify-between text-xs text-neutral-600 dark:text-neutral-300"
            >
              <span>Trail decay</span>
              <span className="font-mono text-[11px] text-neutral-950 tabular-nums dark:text-neutral-100">
                {trailDuration.toFixed(1)}s
              </span>
            </label>
            <input
              id="af-trail"
              type="range"
              min={0.4}
              max={2.8}
              step={0.2}
              value={trailDuration}
              onChange={(e) => setTrailDuration(Number(e.target.value))}
              className="accent-neutral-950 dark:accent-white"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="af-ripple"
              className="flex justify-between text-xs text-neutral-600 dark:text-neutral-300"
            >
              <span>Ripple duration</span>
              <span className="font-mono text-[11px] text-neutral-950 tabular-nums dark:text-neutral-100">
                {rippleDuration.toFixed(1)}s
              </span>
            </label>
            <input
              id="af-ripple"
              type="range"
              min={0.8}
              max={3.2}
              step={0.2}
              value={rippleDuration}
              onChange={(e) => setRippleDuration(Number(e.target.value))}
              className="accent-neutral-950 dark:accent-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 self-end pb-0.5">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300">
              <input
                type="checkbox"
                checked={showColophon}
                onChange={(e) => setShowColophon(e.target.checked)}
                className="accent-neutral-950 dark:accent-white"
              />
              Colophon bar
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300">
              <input
                type="checkbox"
                checked={showBackToTop}
                disabled={!showColophon}
                onChange={(e) => setShowBackToTop(e.target.checked)}
                className="accent-neutral-950 disabled:opacity-40 dark:accent-white"
              />
              Back to top
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Interactive brand footer that samples bold typography into a crisp halftone dot canvas with pointer glyph trails, tap and keyboard expanding ripples, copyright colophon, and smooth back-to-top navigation.',
  dependencies: [],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'text',
      type: 'string',
      default: "'Kleos'",
      description:
        'Brand word or short display text sampled onto the interactive dot/glyph canvas.',
    },
    {
      name: 'copyright',
      type: 'React.ReactNode',
      default: "'© 2026 Kleos Studio'",
      description:
        'Copyright notice or colophon text rendered above the interactive wordmark.',
    },
    {
      name: 'backToTopLabel',
      type: 'string',
      default: "'Back to top'",
      description: 'Visible label for the smooth back-to-top button.',
    },
    {
      name: 'showColophon',
      type: 'boolean',
      default: 'true',
      description: 'Shows or hides the colophon bar above the ASCII canvas.',
    },
    {
      name: 'showBackToTop',
      type: 'boolean',
      default: 'true',
      description: 'Shows or hides the back-to-top button in the colophon bar.',
    },
    {
      name: 'scrollTarget',
      type: "'window' | React.RefObject<HTMLElement | null>",
      default: "'window'",
      description:
        'Element or window scrolled smoothly to the top when activating Back to top.',
    },
    {
      name: 'onBackToTop',
      type: '() => void',
      description: 'Callback invoked when the back-to-top control is clicked.',
    },
    {
      name: 'onRipple',
      type: '(origin: { x: number; y: number }) => void',
      description:
        'Callback invoked whenever a ripple is emitted via pointer or keyboard.',
    },
    {
      name: 'glyphs',
      type: 'string',
      default: "'.:-=+*#%@'",
      description:
        'Ordered ASCII character ramp rendered as cells warm from pointer trails or ripples.',
    },
    {
      name: 'cellSize',
      type: 'number',
      default: '7',
      description:
        'Target grid cell size in CSS pixels controlling dot/glyph resolution (clamped 4–12).',
    },
    {
      name: 'trailDuration',
      type: 'number',
      default: '1.2',
      description:
        'Pointer heat trail decay duration in seconds (clamped 0.3–3.5).',
    },
    {
      name: 'rippleDuration',
      type: 'number',
      default: '2.0',
      description:
        'Expanding tap/keyboard shockwave duration in seconds (clamped 0.6–4).',
    },
    {
      name: 'pointerRadius',
      type: 'number',
      description:
        'Optional pointer trail influence radius in CSS pixels (scales with width when omitted).',
    },
    {
      name: 'canvasHeight',
      type: 'number',
      description:
        'Optional fixed height in CSS pixels for the lettering stage (responsive when omitted).',
    },
    {
      name: 'inkColor',
      type: 'string',
      default: 'adaptive monochrome',
      description:
        'Custom color for resting halftone dots and glyphs. Adapts to light/dark monochrome when omitted.',
    },
    {
      name: 'accentColor',
      type: 'string',
      default: 'matches inkColor',
      description:
        'Optional highlight tint blended into energized pointer trails and expanding ripples.',
    },
    {
      name: 'disabled',
      type: 'boolean',
      default: 'false',
      description:
        'Disables pointer trails and ripple animations while keeping static typography rendered.',
    },
    {
      name: 'ariaLabel',
      type: 'string',
      description:
        'Accessible label for the interactive lettering canvas button.',
    },
  ],
};
