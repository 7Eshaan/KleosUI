'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import {
  DEFAULT_HEATMAP_MASK,
  HEATMAP_PRESETS,
  Heatmap,
  type HeatmapPresetName,
} from '@/components/kleos/heatmap';
import { ColorField } from '@/components/site/color-field';
import { usePlaygroundCode } from '@/lib/playground';

const KLEOS_WING_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 28 24" fill="none">' +
  '<path d="M1.5 13.4C8.4 9.5 16.4 5.5 26.6 1.8C22.4 7.1 15.6 11.4 6.2 14.6L1.5 13.4Z" fill="#ffffff"/>' +
  '<path d="M3.4 17.5C9.8 14.3 16.8 11.1 24.8 8.3C21.1 12.7 15.1 16.2 7.5 18.6L3.4 17.5Z" fill="#ffffff"/>' +
  '<path d="M5.8 21.1C11.1 18.8 16.6 16.5 22.4 14.5C19.3 17.9 14.4 20.5 8.9 22.1L5.8 21.1Z" fill="#ffffff"/>' +
  '</svg>';

const KLEOS_WING_MASK = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(KLEOS_WING_SVG)}`;

type MaskOption = 'diamond' | 'wing' | 'custom';

interface HeatmapDemoConfig {
  preset: HeatmapPresetName;
  mask: MaskOption;
  customFileName: string | null;
  colorBack: string;
  outerColor: string;
  midColor: string;
  hotColor: string;
  innerGlow: number;
  outerGlow: number;
  contour: number;
  noise: number;
  speed: number;
  scale: number;
  angle: number;
}

const THERMAL_DEFAULTS = HEATMAP_PRESETS.thermal;

const DEFAULTS: HeatmapDemoConfig = {
  preset: 'thermal',
  mask: 'diamond',
  customFileName: null,
  colorBack: THERMAL_DEFAULTS.colorBack,
  outerColor: THERMAL_DEFAULTS.colors[0],
  midColor: THERMAL_DEFAULTS.colors[3],
  hotColor: THERMAL_DEFAULTS.colors[6],
  innerGlow: THERMAL_DEFAULTS.innerGlow,
  outerGlow: THERMAL_DEFAULTS.outerGlow,
  contour: THERMAL_DEFAULTS.contour,
  noise: THERMAL_DEFAULTS.noise,
  speed: THERMAL_DEFAULTS.speed,
  scale: THERMAL_DEFAULTS.scale,
  angle: THERMAL_DEFAULTS.angle,
};

function resolvePalette(config: HeatmapDemoConfig): string[] {
  if (config.preset === 'sepia') {
    return [config.outerColor, config.hotColor];
  }
  return [
    config.outerColor,
    THERMAL_DEFAULTS.colors[1],
    THERMAL_DEFAULTS.colors[2],
    config.midColor,
    THERMAL_DEFAULTS.colors[4],
    THERMAL_DEFAULTS.colors[5],
    config.hotColor,
  ];
}

function palettesMatch(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i].toLowerCase() !== b[i].toLowerCase()) return false;
  }
  return true;
}

function buildUsageCode(config: HeatmapDemoConfig): string {
  const presetBase = HEATMAP_PRESETS[config.preset];
  const palette = resolvePalette(config);
  const propLines: string[] = [];
  const helperLines: string[] = [];

  if (config.mask === 'wing') {
    helperLines.push(
      `const WING_MASK = ${JSON.stringify(KLEOS_WING_MASK)};`,
      '',
    );
    propLines.push('        image={WING_MASK}');
  } else if (config.mask === 'custom') {
    const fileLabel = config.customFileName ?? 'brand-mark.svg';
    helperLines.push(
      `// Supply a local SVG/PNG asset from your app's public folder (${fileLabel})`,
      `const CUSTOM_MASK = '/images/your-mask.svg';`,
      '',
    );
    propLines.push('        image={CUSTOM_MASK}');
  }

  if (config.preset !== 'thermal') {
    propLines.push(`        preset=${JSON.stringify(config.preset)}`);
  }
  if (!palettesMatch(palette, presetBase.colors)) {
    propLines.push(`        colors={${JSON.stringify(palette)}}`);
  }
  if (config.colorBack.toLowerCase() !== presetBase.colorBack.toLowerCase()) {
    propLines.push(`        colorBack={${JSON.stringify(config.colorBack)}}`);
  }
  if (Number(config.innerGlow.toFixed(2)) !== presetBase.innerGlow) {
    propLines.push(`        innerGlow={${Number(config.innerGlow.toFixed(2))}}`);
  }
  if (Number(config.outerGlow.toFixed(2)) !== presetBase.outerGlow) {
    propLines.push(`        outerGlow={${Number(config.outerGlow.toFixed(2))}}`);
  }
  if (Number(config.contour.toFixed(2)) !== presetBase.contour) {
    propLines.push(`        contour={${Number(config.contour.toFixed(2))}}`);
  }
  if (Number(config.noise.toFixed(2)) !== presetBase.noise) {
    propLines.push(`        noise={${Number(config.noise.toFixed(2))}}`);
  }
  if (Number(config.speed.toFixed(2)) !== presetBase.speed) {
    propLines.push(`        speed={${Number(config.speed.toFixed(2))}}`);
  }
  if (Number(config.scale.toFixed(2)) !== presetBase.scale) {
    propLines.push(`        scale={${Number(config.scale.toFixed(2))}}`);
  }
  if (Math.round(config.angle) !== presetBase.angle) {
    propLines.push(`        angle={${Math.round(config.angle)}}`);
  }

  const jsxBlock =
    propLines.length > 0
      ? `<Heatmap\n${propLines.join('\n')}\n      />`
      : '<Heatmap />';

  return `'use client';

import { Heatmap } from '@/components/kleos/heatmap';

${helperLines.join('\n')}export function ThermalShowcase() {
  return (
    <div className="h-[360px] w-full overflow-hidden rounded-2xl bg-black">
      ${jsxBlock}
    </div>
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [preset, setPreset] = useState<HeatmapPresetName>(DEFAULTS.preset);
  const [mask, setMask] = useState<MaskOption>(DEFAULTS.mask);
  const [customImageUrl, setCustomImageUrl] = useState<string | null>(null);
  const [customFileName, setCustomFileName] = useState<string | null>(null);
  const [colorBack, setColorBack] = useState(DEFAULTS.colorBack);
  const [outerColor, setOuterColor] = useState(DEFAULTS.outerColor);
  const [midColor, setMidColor] = useState(DEFAULTS.midColor);
  const [hotColor, setHotColor] = useState(DEFAULTS.hotColor);
  const [innerGlow, setInnerGlow] = useState(DEFAULTS.innerGlow);
  const [outerGlow, setOuterGlow] = useState(DEFAULTS.outerGlow);
  const [contour, setContour] = useState(DEFAULTS.contour);
  const [noise, setNoise] = useState(DEFAULTS.noise);
  const [speed, setSpeed] = useState(DEFAULTS.speed);
  const [scale, setScale] = useState(DEFAULTS.scale);
  const [angle, setAngle] = useState(DEFAULTS.angle);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  const config: HeatmapDemoConfig = useMemo(
    () => ({
      preset,
      mask,
      customFileName,
      colorBack,
      outerColor,
      midColor,
      hotColor,
      innerGlow,
      outerGlow,
      contour,
      noise,
      speed,
      scale,
      angle,
    }),
    [
      angle,
      colorBack,
      contour,
      customFileName,
      hotColor,
      innerGlow,
      mask,
      midColor,
      noise,
      outerColor,
      outerGlow,
      preset,
      scale,
      speed,
    ],
  );

  const code = useMemo(
    () => (compact ? '' : buildUsageCode(config)),
    [compact, config],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    return (
      <div className="relative h-full w-full min-h-[190px] overflow-hidden rounded-[14px] bg-black">
        <Heatmap
          image={DEFAULT_HEATMAP_MASK}
          preset="thermal"
          scale={0.78}
          ariaLabel="Heatmap shader gallery preview"
        />
      </div>
    );
  }

  const activeColors = resolvePalette(config);
  const activeImage =
    mask === 'wing'
      ? KLEOS_WING_MASK
      : mask === 'custom' && customImageUrl
        ? customImageUrl
        : DEFAULT_HEATMAP_MASK;

  const applyPreset = (next: HeatmapPresetName) => {
    const p = HEATMAP_PRESETS[next];
    setPreset(next);
    setColorBack(p.colorBack);
    setOuterColor(p.colors[0]);
    setMidColor(next === 'thermal' ? p.colors[3] : p.colors[1]);
    setHotColor(p.colors[p.colors.length - 1]);
    setInnerGlow(p.innerGlow);
    setOuterGlow(p.outerGlow);
    setContour(p.contour);
    setNoise(p.noise);
    setSpeed(p.speed);
    setScale(p.scale);
    setAngle(p.angle);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }
    const nextUrl = URL.createObjectURL(file);
    objectUrlRef.current = nextUrl;
    setCustomImageUrl(nextUrl);
    setCustomFileName(file.name);
    setMask('custom');
    event.target.value = '';
  };

  const clearUpload = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setCustomImageUrl(null);
    setCustomFileName(null);
    setMask('diamond');
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 sm:gap-6">
      <div
        className="relative h-[320px] w-full min-w-0 overflow-hidden rounded-2xl border border-neutral-800 bg-black sm:h-[400px]"
        style={{ backgroundColor: colorBack }}
      >
        <Heatmap
          image={activeImage}
          preset={preset}
          colors={activeColors}
          colorBack={colorBack}
          innerGlow={innerGlow}
          outerGlow={outerGlow}
          contour={contour}
          noise={noise}
          speed={speed}
          scale={scale}
          angle={angle}
        />
      </div>

      <div className="rounded-xl border border-[var(--hairline)] bg-[var(--panel)] p-3.5 sm:p-4">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
            Parameters
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <div
              role="group"
              aria-label="Heatmap palette preset"
              className="inline-flex rounded-lg border border-[var(--hairline)] bg-[var(--surface)] p-0.5"
            >
              {(['thermal', 'sepia'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={preset === option}
                  onClick={() => applyPreset(option)}
                  className={
                    preset === option
                      ? 'rounded-md bg-[var(--ink)] px-2.5 py-1 text-[11px] font-medium capitalize text-[var(--paper)] transition-colors'
                      : 'rounded-md px-2.5 py-1 text-[11px] font-medium capitalize text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]'
                  }
                >
                  {option}
                </button>
              ))}
            </div>

            <div
              role="group"
              aria-label="Heatmap mask shape"
              className="inline-flex rounded-lg border border-[var(--hairline)] bg-[var(--surface)] p-0.5"
            >
              <button
                type="button"
                aria-pressed={mask === 'diamond'}
                onClick={() => setMask('diamond')}
                className={
                  mask === 'diamond'
                    ? 'rounded-md bg-[var(--ink)] px-2.5 py-1 text-[11px] font-medium text-[var(--paper)] transition-colors'
                    : 'rounded-md px-2.5 py-1 text-[11px] font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]'
                }
              >
                Diamond
              </button>
              <button
                type="button"
                aria-pressed={mask === 'wing'}
                onClick={() => setMask('wing')}
                className={
                  mask === 'wing'
                    ? 'rounded-md bg-[var(--ink)] px-2.5 py-1 text-[11px] font-medium text-[var(--paper)] transition-colors'
                    : 'rounded-md px-2.5 py-1 text-[11px] font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]'
                }
              >
                Kleos Wing
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="sr-only"
              aria-label="Upload custom mask image"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-[11px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)]/30"
            >
              <Upload className="h-3 w-3" aria-hidden="true" />
              <span>{customFileName ? 'Replace image' : 'Upload mask'}</span>
            </button>
            {customFileName && (
              <button
                type="button"
                onClick={clearUpload}
                aria-label="Clear uploaded mask"
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2 text-[11px] text-[var(--ink-muted)] hover:text-[var(--ink)]"
              >
                <span className="max-w-[90px] truncate font-mono text-[10px]">
                  {customFileName}
                </span>
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="hm-inner-glow"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Inner glow</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {innerGlow.toFixed(2)}
              </span>
            </label>
            <input
              id="hm-inner-glow"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={innerGlow}
              onChange={(e) => setInnerGlow(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="hm-outer-glow"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Outer glow</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {outerGlow.toFixed(2)}
              </span>
            </label>
            <input
              id="hm-outer-glow"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={outerGlow}
              onChange={(e) => setOuterGlow(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="hm-contour"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Contour</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {contour.toFixed(2)}
              </span>
            </label>
            <input
              id="hm-contour"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={contour}
              onChange={(e) => setContour(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="hm-noise"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Grain noise</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {noise.toFixed(2)}
              </span>
            </label>
            <input
              id="hm-noise"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={noise}
              onChange={(e) => setNoise(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="hm-speed"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Wave speed</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {speed.toFixed(2)}x
              </span>
            </label>
            <input
              id="hm-speed"
              type="range"
              min={0}
              max={2}
              step={0.1}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="hm-scale"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Scale</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {scale.toFixed(2)}
              </span>
            </label>
            <input
              id="hm-scale"
              type="range"
              min={0.35}
              max={1.25}
              step={0.05}
              value={scale}
              onChange={(e) => setScale(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="hm-angle"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Wave angle</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {angle}°
              </span>
            </label>
            <input
              id="hm-angle"
              type="range"
              min={-180}
              max={180}
              step={15}
              value={angle}
              onChange={(e) => setAngle(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] dark:accent-white"
            />
          </div>

          <ColorField
            label="Stage background"
            value={colorBack}
            onChange={setColorBack}
          />
          <ColorField
            label={preset === 'sepia' ? 'Sepia shadow' : 'Outer halo'}
            value={outerColor}
            onChange={setOuterColor}
          />
          {preset === 'thermal' && (
            <ColorField
              label="Cyan mid-wave"
              value={midColor}
              onChange={setMidColor}
            />
          )}
          <ColorField
            label={preset === 'sepia' ? 'Warm highlight' : 'Hot core'}
            value={hotColor}
            onChange={setHotColor}
          />
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Animated WebGL2 thermal image shader built on the open-source @paper-design/shaders-react Heatmap shader (Apache-2.0). Flows luminous blue, cyan, yellow, and orange heatwaves across an inline diamond or custom mask with graceful non-WebGL fallback and static reduced motion.',
  dependencies: ['@paper-design/shaders-react'],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'image',
      type: 'string',
      default: 'DEFAULT_HEATMAP_MASK',
      description:
        'Image or inline SVG data URL used as the thermal mask. Defaults to a built-in transparent 512x512 diamond SVG with no external URL.',
    },
    {
      name: 'preset',
      type: "'thermal' | 'sepia'",
      default: "'thermal'",
      description:
        'Selects either the default 7-stop blue-to-orange thermal palette or the grainy two-tone sepia preset.',
    },
    {
      name: 'colors',
      type: 'readonly string[]',
      default: "['#112069', '#1f3ca3', '#3265e7', '#6bd8ff', '#ffe77a', '#ff9a1f', '#ff4d00']",
      description:
        'Ordered thermal color stops from cool halo to incandescent core (up to 10 hex colors).',
    },
    {
      name: 'colorBack',
      type: 'string',
      default: "'#000000'",
      description: 'Background stage color behind the shader.',
    },
    {
      name: 'innerGlow',
      type: 'number',
      default: '0.5',
      description: 'Heated wave intensity inside the mask silhouette (0–1).',
    },
    {
      name: 'outerGlow',
      type: 'number',
      default: '0.5',
      description: 'Luminous halo spread radiating outside the mask (0–1).',
    },
    {
      name: 'contour',
      type: 'number',
      default: '0.5',
      description: 'Sharp edge heat emphasis along the silhouette border (0–1).',
    },
    {
      name: 'noise',
      type: 'number',
      default: '0',
      description: 'Fine grain layered over the thermal emission (0–1).',
    },
    {
      name: 'speed',
      type: 'number',
      default: '1',
      description:
        'Heatwave animation speed multiplier (0–2.5). Frozen automatically when prefers-reduced-motion is active.',
    },
    {
      name: 'scale',
      type: 'number',
      default: '0.75',
      description: 'Overall shader scale factor (0.25–1.5).',
    },
    {
      name: 'angle',
      type: 'number',
      default: '0',
      description: 'Direction of flowing heatwaves in degrees (-180 to 180).',
    },
    {
      name: 'paused',
      type: 'boolean',
      default: 'false',
      description: 'Pauses the animation loop on a static thermal frame.',
    },
    {
      name: 'ariaLabel',
      type: 'string',
      default: "'Animated thermal heatmap shader'",
      description: 'Accessible label for the thermal shader viewport.',
    },
  ],
};
