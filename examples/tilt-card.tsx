'use client';

import React, { useMemo, useState } from 'react';
import { TiltCard } from '@/components/kleos/tilt-card';
import { usePlaygroundCode } from '@/lib/playground';

interface FinishPreset {
  readonly id: string;
  readonly name: string;
  readonly swatch: string;
  readonly surface: string;
  readonly edgeColor: string;
  readonly glareColor: string;
  readonly shadowColor: string;
  readonly accentText: string;
  readonly waveColor: string;
}

const FINISH_PRESETS: readonly FinishPreset[] = [
  {
    id: 'cobalt',
    name: 'Cobalt Satin',
    swatch: '#243DF5',
    surface:
      'linear-gradient(135deg, #10207A 0%, #1C34C8 36%, #243DF5 64%, #0E1B63 100%)',
    edgeColor: 'rgba(191, 219, 254, 0.85)',
    glareColor: 'rgba(224, 238, 255, 0.92)',
    shadowColor: 'rgba(20, 38, 148, 0.42)',
    accentText: '#DCE7FF',
    waveColor: 'rgba(219, 234, 254, 0.24)',
  },
  {
    id: 'obsidian',
    name: 'Obsidian Foil',
    swatch: '#1E2330',
    surface:
      'linear-gradient(135deg, #11131A 0%, #1E2433 42%, #2B3245 68%, #0C0E14 100%)',
    edgeColor: 'rgba(226, 232, 240, 0.78)',
    glareColor: 'rgba(241, 245, 249, 0.88)',
    shadowColor: 'rgba(15, 23, 42, 0.48)',
    accentText: '#E2E8F0',
    waveColor: 'rgba(226, 232, 240, 0.18)',
  },
  {
    id: 'emerald',
    name: 'Emerald Reserve',
    swatch: '#0B6E57',
    surface:
      'linear-gradient(135deg, #06382C 0%, #0A5B47 40%, #10785E 68%, #052B22 100%)',
    edgeColor: 'rgba(167, 243, 208, 0.8)',
    glareColor: 'rgba(209, 250, 229, 0.88)',
    shadowColor: 'rgba(6, 78, 59, 0.42)',
    accentText: '#D1FAE5',
    waveColor: 'rgba(209, 250, 229, 0.2)',
  },
  {
    id: 'burgundy',
    name: 'Atelier Claret',
    swatch: '#831843',
    surface:
      'linear-gradient(135deg, #3D0A1E 0%, #6D1438 40%, #8C1D4A 68%, #2E0716 100%)',
    edgeColor: 'rgba(251, 207, 232, 0.8)',
    glareColor: 'rgba(252, 231, 243, 0.88)',
    shadowColor: 'rgba(131, 24, 67, 0.42)',
    accentText: '#FCE7F3',
    waveColor: 'rgba(252, 231, 243, 0.2)',
  },
];

interface DemoConfig {
  finishId: string;
  maxTilt: number;
  glareOpacity: number;
  depth: number;
  glare: boolean;
  edgeLight: boolean;
  keyboardTilt: boolean;
}

const DEFAULTS: DemoConfig = {
  finishId: 'cobalt',
  maxTilt: 14,
  glareOpacity: 0.38,
  depth: 28,
  glare: true,
  edgeLight: true,
  keyboardTilt: true,
};

function generateGuillochePaths(): string[] {
  const paths: string[] = [];
  const width = 340;
  const height = 214;
  const waveCount = 11;

  for (let w = 0; w < waveCount; w++) {
    const t = w / (waveCount - 1);
    const baseY = 58 + t * 116;
    const ampA = 14 + Math.sin(t * Math.PI) * 16;
    const ampB = 5 + Math.cos(t * Math.PI * 1.5) * 4;
    const phase = t * 2.15;
    const segments: string[] = [];

    for (let x = -12; x <= width + 12; x += 6) {
      const nx = x / width;
      const y =
        baseY +
        Math.sin(nx * Math.PI * 3.4 + phase) * ampA +
        Math.cos(nx * Math.PI * 7.2 - phase * 1.4) * ampB;
      const clampedY = Math.max(-10, Math.min(height + 10, y));
      segments.push(
        `${x === -12 ? 'M' : 'L'}${x.toFixed(1)},${clampedY.toFixed(1)}`,
      );
    }
    paths.push(segments.join(' '));
  }

  return paths;
}

const GUILLOCHE_PATHS = generateGuillochePaths();

function ThreeWingMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M1.5 13.4C8.4 9.5 16.4 5.5 26.6 1.8C22.4 7.1 15.6 11.4 6.2 14.6L1.5 13.4Z"
        fill="currentColor"
      />
      <path
        d="M3.4 17.5C9.8 14.3 16.8 11.1 24.8 8.3C21.1 12.7 15.1 16.2 7.5 18.6L3.4 17.5Z"
        fill="currentColor"
      />
      <path
        d="M5.8 21.1C11.1 18.8 16.6 16.5 22.4 14.5C19.3 17.9 14.4 20.5 8.9 22.1L5.8 21.1Z"
        fill="currentColor"
      />
    </svg>
  );
}

function MembershipPass({
  finish,
  maxTilt,
  glare,
  glareOpacity,
  edgeLight,
  depth,
  keyboardTilt,
  compact = false,
}: {
  finish: FinishPreset;
  maxTilt: number;
  glare: boolean;
  glareOpacity: number;
  edgeLight: boolean;
  depth: number;
  keyboardTilt: boolean;
  compact?: boolean;
}) {
  return (
    <TiltCard
      maxTilt={maxTilt}
      glare={glare}
      glareOpacity={glareOpacity}
      glareColor={finish.glareColor}
      edgeLight={edgeLight}
      edgeColor={finish.edgeColor}
      shadowColor={finish.shadowColor}
      depth={depth}
      radius={compact ? 16 : 20}
      keyboardTilt={keyboardTilt}
      ariaLabel="Kleos Atelier membership pass. Use arrow keys to tilt and Escape to reset."
      className={
        compact
          ? 'aspect-[1.586/1] w-full max-w-[270px]'
          : 'aspect-[1.586/1] w-full max-w-[336px]'
      }
      depthLayer={
        <div className="flex h-full w-full flex-col justify-between p-[6.5%] text-white">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 drop-shadow-[0_4px_10px_rgba(0,0,0,0.28)]">
              <ThreeWingMark className="h-[clamp(14px,4.5vw,18px)] w-auto text-white/95" />
              <span className="text-[clamp(13px,4vw,17px)] font-semibold tracking-[-0.03em] text-white">
                Kleos
              </span>
            </div>
            <span
              className="rounded-full border border-white/25 bg-white/12 px-2 py-0.5 font-mono text-[clamp(7.5px,2.2vw,9.5px)] font-medium tracking-[0.14em] uppercase backdrop-blur-[2px]"
              style={{ color: finish.accentText }}
            >
              Founding
            </span>
          </div>

          <div className="flex items-end justify-between gap-2 drop-shadow-[0_3px_8px_rgba(0,0,0,0.26)]">
            <div className="min-w-0">
              <p
                className="truncate font-mono text-[clamp(7px,2vw,8.5px)] tracking-[0.16em] uppercase opacity-75"
                style={{ color: finish.accentText }}
              >
                Atelier Pass · Series 01
              </p>
              <p className="mt-0.5 truncate font-mono text-[clamp(10px,3vw,12.5px)] font-medium tracking-[0.14em] text-white/95 tabular-nums">
                KLS — 0482 · 9017
              </p>
            </div>
            <span
              className="shrink-0 font-mono text-[clamp(7.5px,2.1vw,9px)] tracking-[0.12em] uppercase opacity-80"
              style={{ color: finish.accentText }}
            >
              2029
            </span>
          </div>
        </div>
      }
    >
      {/* Satin metallic substrate */}
      <div
        className="relative h-full w-full overflow-hidden"
        style={{ background: finish.surface }}
      >
        {/* Fine diagonal satin sheen weave */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-45"
          style={{
            backgroundImage:
              'radial-gradient(120% 90% at 14% 8%, rgba(255,255,255,0.28) 0%, transparent 52%), radial-gradient(95% 80% at 88% 96%, rgba(255,255,255,0.16) 0%, transparent 56%)',
          }}
        />

        {/* Algorithmic guilloché wave-line engraving */}
        <svg
          viewBox="0 0 340 214"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <g fill="none" stroke={finish.waveColor} strokeWidth="0.72">
            {GUILLOCHE_PATHS.map((d, index) => (
              <path
                key={index}
                d={d}
                opacity={0.42 + (index % 3) * 0.18}
              />
            ))}
          </g>
          {/* Silver foil micro-rosette & registration glints */}
          <circle
            cx="276"
            cy="104"
            r="34"
            fill="none"
            stroke="rgba(255,255,255,0.18)"
            strokeWidth="0.65"
            strokeDasharray="2 3"
          />
          <circle
            cx="276"
            cy="104"
            r="24"
            fill="none"
            stroke="rgba(255,255,255,0.24)"
            strokeWidth="0.6"
          />
          <path
            d="M276 88 L278.5 101.5 L292 104 L278.5 106.5 L276 120 L273.5 106.5 L260 104 L273.5 101.5 Z"
            fill="rgba(255,255,255,0.22)"
          />
        </svg>

        {/* Silver foil hairline inset border */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[9px] rounded-[12px] border border-white/[0.14]"
        />

        {/* Subtle metallic foil glint bar along upper left */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[6.5%] top-[46%] h-[1px] w-[36%] bg-gradient-to-r from-white/55 via-white/20 to-transparent"
        />
      </div>
    </TiltCard>
  );
}

function buildUsageCode(config: DemoConfig): string {
  const finish =
    FINISH_PRESETS.find((f) => f.id === config.finishId) ?? FINISH_PRESETS[0];

  return `'use client';

import { TiltCard } from '@/components/kleos/tilt-card';

const GUILLOCHE_PATHS = Array.from({ length: 11 }, (_, w) => {
  const t = w / 10;
  const baseY = 58 + t * 116;
  const ampA = 14 + Math.sin(t * Math.PI) * 16;
  const ampB = 5 + Math.cos(t * Math.PI * 1.5) * 4;
  const phase = t * 2.15;
  const segments: string[] = [];
  for (let x = -12; x <= 352; x += 6) {
    const nx = x / 340;
    const y =
      baseY +
      Math.sin(nx * Math.PI * 3.4 + phase) * ampA +
      Math.cos(nx * Math.PI * 7.2 - phase * 1.4) * ampB;
    segments.push(\`\${x === -12 ? 'M' : 'L'}\${x.toFixed(1)},\${y.toFixed(1)}\`);
  }
  return segments.join(' ');
});

export function AtelierPassCard() {
  return (
    <TiltCard
      maxTilt={${config.maxTilt}}
      glare={${config.glare}}
      glareOpacity={${Number(config.glareOpacity.toFixed(2))}}
      glareColor={${JSON.stringify(finish.glareColor)}}
      edgeLight={${config.edgeLight}}
      edgeColor={${JSON.stringify(finish.edgeColor)}}
      shadowColor={${JSON.stringify(finish.shadowColor)}}
      depth={${config.depth}}
      keyboardTilt={${config.keyboardTilt}}
      className="aspect-[1.586/1] w-full max-w-[336px]"
      depthLayer={
        <div className="flex h-full w-full flex-col justify-between p-5 text-white">
          <div className="flex items-start justify-between">
            <span className="text-base font-semibold tracking-tight">Kleos</span>
            <span className="rounded-full border border-white/25 bg-white/10 px-2 py-0.5 font-mono text-[9px] tracking-[0.14em] uppercase">
              Founding
            </span>
          </div>
          <div className="flex items-end justify-between font-mono">
            <div>
              <p className="text-[8.5px] tracking-[0.16em] uppercase opacity-75">
                Atelier Pass · Series 01
              </p>
              <p className="mt-0.5 text-xs tracking-[0.14em] tabular-nums">
                KLS — 0482 · 9017
              </p>
            </div>
            <span className="text-[9px] tracking-[0.12em] opacity-80">2029</span>
          </div>
        </div>
      }
    >
      <div
        className="relative h-full w-full overflow-hidden"
        style={{ background: ${JSON.stringify(finish.surface)} }}
      >
        <svg
          viewBox="0 0 340 214"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <g fill="none" stroke={${JSON.stringify(finish.waveColor)}} strokeWidth="0.72">
            {GUILLOCHE_PATHS.map((d, i) => (
              <path key={i} d={d} opacity={0.42 + (i % 3) * 0.18} />
            ))}
          </g>
        </svg>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2.5 rounded-xl border border-white/15"
        />
      </div>
    </TiltCard>
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [finishId, setFinishId] = useState(DEFAULTS.finishId);
  const [maxTilt, setMaxTilt] = useState(DEFAULTS.maxTilt);
  const [glareOpacity, setGlareOpacity] = useState(DEFAULTS.glareOpacity);
  const [depth, setDepth] = useState(DEFAULTS.depth);
  const [glare, setGlare] = useState(DEFAULTS.glare);
  const [edgeLight, setEdgeLight] = useState(DEFAULTS.edgeLight);
  const [keyboardTilt, setKeyboardTilt] = useState(DEFAULTS.keyboardTilt);

  const code = useMemo(
    () =>
      buildUsageCode({
        finishId,
        maxTilt,
        glareOpacity,
        depth,
        glare,
        edgeLight,
        keyboardTilt,
      }),
    [depth, edgeLight, finishId, glare, glareOpacity, keyboardTilt, maxTilt],
  );

  usePlaygroundCode(compact ? null : code);

  const activeFinish =
    FINISH_PRESETS.find((f) => f.id === finishId) ?? FINISH_PRESETS[0];

  if (compact) {
    return (
      <div className="flex w-full items-center justify-center px-2">
        <MembershipPass
          finish={FINISH_PRESETS[0]}
          maxTilt={DEFAULTS.maxTilt}
          glare={DEFAULTS.glare}
          glareOpacity={DEFAULTS.glareOpacity}
          edgeLight={DEFAULTS.edgeLight}
          depth={22}
          keyboardTilt={false}
          compact
        />
      </div>
    );
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      <div className="flex min-h-[260px] w-full flex-col items-center justify-center gap-3 rounded-2xl border border-[#243DF5]/[0.1] bg-[#EDF1FC] px-4 py-8 sm:min-h-[290px] sm:px-8 dark:border-white/[0.08] dark:bg-slate-950/85">
        <MembershipPass
          finish={activeFinish}
          maxTilt={maxTilt}
          glare={glare}
          glareOpacity={glareOpacity}
          edgeLight={edgeLight}
          depth={depth}
          keyboardTilt={keyboardTilt}
        />
        <span className="text-center font-mono text-[10.5px] tracking-[0.02em] text-neutral-500 dark:text-slate-400">
          Hover or focus &amp; press arrow keys to tilt
        </span>
      </div>

      <div className="rounded-xl border border-black/[0.08] bg-white/80 p-4 dark:border-white/[0.1] dark:bg-slate-900/75">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[11px] font-medium tracking-[0.08em] text-neutral-500 uppercase dark:text-slate-400">
            Parameters
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-xs text-neutral-600 dark:text-slate-300">
              Finish
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {FINISH_PRESETS.map((preset) => {
                const active = finishId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFinishId(preset.id)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#243df5] ${
                      active
                        ? 'border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-slate-950'
                        : 'border-black/[0.09] bg-white text-neutral-700 hover:bg-neutral-50 dark:border-white/[0.12] dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-full border border-white/25"
                      style={{ backgroundColor: preset.swatch }}
                    />
                    {preset.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="tc-max-tilt"
              className="flex justify-between text-xs text-neutral-600 dark:text-slate-300"
            >
              <span>Max tilt</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900 dark:text-slate-100">
                {maxTilt}°
              </span>
            </label>
            <input
              id="tc-max-tilt"
              type="range"
              min={4}
              max={24}
              step={1}
              value={maxTilt}
              onChange={(e) => setMaxTilt(Number(e.target.value))}
              className="accent-[#243df5]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="tc-glare"
              className="flex justify-between text-xs text-neutral-600 dark:text-slate-300"
            >
              <span>Glare intensity</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900 dark:text-slate-100">
                {Math.round(glareOpacity * 100)}%
              </span>
            </label>
            <input
              id="tc-glare"
              type="range"
              min={0}
              max={0.8}
              step={0.02}
              value={glareOpacity}
              onChange={(e) => setGlareOpacity(Number(e.target.value))}
              className="accent-[#243df5]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="tc-depth"
              className="flex justify-between text-xs text-neutral-600 dark:text-slate-300"
            >
              <span>Depth elevation</span>
              <span className="font-mono text-[11px] tabular-nums text-neutral-900 dark:text-slate-100">
                {depth}px
              </span>
            </label>
            <input
              id="tc-depth"
              type="range"
              min={0}
              max={44}
              step={2}
              value={depth}
              onChange={(e) => setDepth(Number(e.target.value))}
              className="accent-[#243df5]"
            />
          </div>

          <div className="flex flex-wrap items-end gap-x-4 gap-y-2 pb-0.5">
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-neutral-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={glare}
                onChange={(e) => setGlare(e.target.checked)}
                className="accent-[#243df5]"
              />
              Glare ribbon
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-neutral-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={edgeLight}
                onChange={(e) => setEdgeLight(e.target.checked)}
                className="accent-[#243df5]"
              />
              Edge light
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-neutral-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={keyboardTilt}
                onChange={(e) => setKeyboardTilt(e.target.checked)}
                className="accent-[#243df5]"
              />
              Keyboard tilt
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Spring-driven 3D perspective card with a sweeping specular glare ribbon, illuminated rim edge, dynamic elevation shadow, and an independent raised depth layer.',
  dependencies: ['motion'],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'children',
      type: 'React.ReactNode',
      description: 'Base card surface content rendered inside the clipped 3D plane.',
    },
    {
      name: 'depthLayer',
      type: 'React.ReactNode',
      description: 'Optional independent floating layer raised along the Z axis with subtle parallax.',
    },
    {
      name: 'maxTilt',
      type: 'number',
      default: '14',
      description: 'Maximum rotation angle in degrees along X and Y axes.',
    },
    {
      name: 'perspective',
      type: 'number',
      default: '1000',
      description: 'CSS perspective distance in pixels.',
    },
    {
      name: 'glare',
      type: 'boolean',
      default: 'true',
      description: 'Enables the responsive diagonal specular glare ribbon.',
    },
    {
      name: 'glareOpacity',
      type: 'number',
      default: '0.36',
      description: 'Peak opacity of the specular glare ribbon (0 to 1).',
    },
    {
      name: 'glareColor',
      type: 'string',
      default: "'rgba(255, 255, 255, 0.92)'",
      description: 'Tint color for the sweeping specular glare ribbon.',
    },
    {
      name: 'edgeLight',
      type: 'boolean',
      default: 'true',
      description: 'Enables the directional illuminated perimeter rim highlight.',
    },
    {
      name: 'edgeColor',
      type: 'string',
      default: "'rgba(186, 214, 255, 0.78)'",
      description: 'Accent color of the illuminated rim edge.',
    },
    {
      name: 'depth',
      type: 'number',
      default: '28',
      description: 'Elevation offset in pixels for the independent depthLayer.',
    },
    {
      name: 'scale',
      type: 'number',
      default: '1.025',
      description: 'Hover lift scale applied while engaged.',
    },
    {
      name: 'shadow',
      type: 'boolean',
      default: 'true',
      description: 'Enables dynamic directional drop shadow shifting opposite to tilt.',
    },
    {
      name: 'shadowColor',
      type: 'string',
      default: "'rgba(15, 23, 42, 0.34)'",
      description: 'Base color of the dynamic elevation shadow.',
    },
    {
      name: 'radius',
      type: 'number',
      default: '20',
      description: 'Border radius in pixels shared by the frame, glare, and illuminated rim.',
    },
    {
      name: 'stiffness',
      type: 'number',
      default: '240',
      description: 'Spring stiffness controlling pointer tracking responsiveness.',
    },
    {
      name: 'damping',
      type: 'number',
      default: '22',
      description: 'Spring damping controlling settle smoothness.',
    },
    {
      name: 'keyboardTilt',
      type: 'boolean',
      default: 'true',
      description: 'Makes the card focusable so arrow keys tilt it and Escape resets.',
    },
    {
      name: 'disabled',
      type: 'boolean',
      default: 'false',
      description: 'Disables pointer and keyboard tilt interactions.',
    },
  ],
};
