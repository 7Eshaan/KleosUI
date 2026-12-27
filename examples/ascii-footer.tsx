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

const WORD_PRESETS = ['Cheers.', 'Thanks.', 'Kleos'] as const;

interface DemoConfig {
  text: string;
  copyright: string;
  backToTopLabel: string;
  glyphs: string;
  trailDuration: number;
  rippleDuration: number;
  showColophon: boolean;
  showBackToTop: boolean;
  inkColor: string | null;
  accentColor: string | null;
}

const DEFAULTS: DemoConfig = {
  text: 'Cheers.',
  copyright: '© 2026 Eshaan Dogra',
  backToTopLabel: 'back to top',
  glyphs: '.:-=+*#%@',
  trailDuration: 1.2,
  rippleDuration: 2.2,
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
    props.push(
      `      backToTopLabel={${JSON.stringify(config.backToTopLabel)}}`,
    );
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
  if (Number(config.trailDuration.toFixed(1)) !== DEFAULTS.trailDuration) {
    props.push(
      `      trailDuration={${Number(config.trailDuration.toFixed(1))}}`,
    );
  }
  if (Number(config.rippleDuration.toFixed(1)) !== DEFAULTS.rippleDuration) {
    props.push(
      `      rippleDuration={${Number(config.rippleDuration.toFixed(1))}}`,
    );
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
        trailDuration,
        rippleDuration,
        showColophon,
        showBackToTop,
        inkColor,
        accentColor,
      }),
    [
      accentColor,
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
      <div className="w-full min-w-0 overflow-hidden rounded-xl border border-black/[0.08] bg-white px-3 pt-0 pb-0 dark:border-white/[0.1] dark:bg-black">
        <AsciiFooter
          text={DEFAULTS.text}
          copyright={DEFAULTS.copyright}
          backToTopLabel={DEFAULTS.backToTopLabel}
          canvasHeight={120}
        />
      </div>
    );
  }

  const defaultInkHex = mounted && theme === 'dark' ? '#f5f5f5' : '#111111';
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
    <div className="mx-auto flex w-full max-w-[780px] min-w-0 flex-col gap-5">
      {/* Contained footer stage matching the 765px portfolio column */}
      <div className="flex w-full min-w-0 flex-col gap-2.5">
        <div className="w-full overflow-hidden rounded-2xl border border-black/[0.08] bg-white px-4 pt-1 pb-0 sm:px-6 dark:border-white/[0.1] dark:bg-black">
          <AsciiFooter
            text={text}
            copyright={DEFAULTS.copyright}
            backToTopLabel={DEFAULTS.backToTopLabel}
            showColophon={showColophon}
            showBackToTop={showBackToTop}
            glyphs={glyphs}
            trailDuration={trailDuration}
            rippleDuration={rippleDuration}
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
                Footer lettering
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
              placeholder={DEFAULTS.text}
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
              max={3.6}
              step={0.2}
              value={rippleDuration}
              onChange={(e) => setRippleDuration(Number(e.target.value))}
              className="accent-neutral-950 dark:accent-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-0.5 sm:col-span-2">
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
    'Interactive ASCII halftone footer with colophon copyright, back-to-top pill link, and bottom-cropped heavy lettering sampled onto a staggered dot canvas with pointer glyph trails, gravitational pull, and expanding click/keyboard ripples.',
  dependencies: [],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'text',
      type: 'string',
      default: "'Cheers.'",
      description:
        'Display word sampled onto the interactive dot/glyph canvas (a trailing period is kept for fallback/accessibility while the letters fit edge-to-edge).',
    },
    {
      name: 'copyright',
      type: 'React.ReactNode',
      default: "'© 2026 Eshaan Dogra'",
      description: 'Copyright notice rendered on the left of the colophon bar.',
    },
    {
      name: 'backToTopLabel',
      type: 'string',
      default: "'back to top'",
      description: 'Visible label for the back-to-top pill link.',
    },
    {
      name: 'backToTopHref',
      type: 'string',
      default: "'#top'",
      description: 'Anchor href for the back-to-top link.',
    },
    {
      name: 'showColophon',
      type: 'boolean',
      default: 'true',
      description: 'Shows or hides the colophon row above the ASCII lettering.',
    },
    {
      name: 'showBackToTop',
      type: 'boolean',
      default: 'true',
      description: 'Shows or hides the back-to-top link in the colophon row.',
    },
    {
      name: 'scrollTarget',
      type: "'window' | React.RefObject<HTMLElement | null>",
      default: "'window'",
      description:
        'Element or window scrolled smoothly to the top when activating back to top.',
    },
    {
      name: 'onBackToTop',
      type: '() => void',
      description: 'Callback invoked when the back-to-top link is activated.',
    },
    {
      name: 'onRipple',
      type: '(origin: { x: number; y: number }) => void',
      description:
        'Callback invoked whenever a ripple ring is emitted via pointer or keyboard.',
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
      default: 'responsive (width / 105, clamped 4–9)',
      description:
        'Optional fixed grid cell size in CSS pixels (clamped 4–12).',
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
      default: '2.2',
      description:
        'Expanding click/tap/keyboard ripple duration in seconds (clamped 0.6–4).',
    },
    {
      name: 'pointerRadius',
      type: 'number',
      default: 'responsive (width * 0.055, clamped 26–84)',
      description:
        'Optional pointer trail influence radius in CSS pixels (clamped 18–180).',
    },
    {
      name: 'canvasHeight',
      type: 'number',
      default: 'clamp(120px, 26cqw, 260px)',
      description:
        'Optional fixed height in CSS pixels for the lettering stage.',
    },
    {
      name: 'inkColor',
      type: 'string',
      default: '#111111 / #f5f5f5',
      description:
        'Custom color for resting halftone dots and glyphs. Defaults to theme ink when omitted.',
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
        'Disables pointer trails and ripple animations while keeping static lettering rendered.',
    },
    {
      name: 'ariaLabel',
      type: 'string',
      default: "'Cheers. Animate the lettering'",
      description: 'Accessible label for the interactive lettering canvas button.',
    },
  ],
};
