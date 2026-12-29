"use client";
import { useState } from "react";
import { LaserFlow, type LaserFlowProps } from "@/components/kleos/laser-flow";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, docs, example, Settings } from "./playground-kit";
const slug = "laser-flow";
const defaults = {
  color: "#ffffff",
  height: 460,
  beamPosition: 0.6,
  intensity: 1.8,
  beamWidth: 1.5,
  flare: 1.5,
  spread: 1.5,
  spill: 1,
  fog: 0.2,
  dust: 1.6,
  streaks: 1.5,
  pulse: 1.5,
  speed: 1.5,
  seed: 3,
  mouseInteraction: true,
  dots: 1,
  intro: true,
  paused: false,
} satisfies LaserFlowProps;
const panel = (
  <>
    <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-3 text-xs text-white/60">
      <span className="size-2 rounded-full bg-white/20" />
      <span className="size-2 rounded-full bg-white/20" />
      <span className="size-2 rounded-full bg-white/20" />
      <span className="ml-4">Releases</span>
    </div>
    <div className="px-5 py-2 text-sm">
      {["Production", "Preview", "Development"].map((env, i) => (
        <div
          key={env}
          className="flex items-center gap-3 border-b border-white/10 py-3"
        >
          <span className="size-2 rounded-full bg-white" />
          {env}
          <span className="ml-auto font-mono text-xs text-white/50">
            {["main", "ui/rail", "dev"][i]}
          </span>
        </div>
      ))}
    </div>
  </>
);
function snippet(props: object) {
  return example(slug, props).replace(
    "    />",
    '    >\n      <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-3 text-xs text-white/60"><span className="size-2 rounded-full bg-white/20"/><span className="size-2 rounded-full bg-white/20"/><span className="size-2 rounded-full bg-white/20"/><span className="ml-4">Releases</span></div><div className="px-5 py-2 text-sm">{["Production","Preview","Development"].map((env,i)=><div key={env} className="flex items-center gap-3 border-b border-white/10 py-3"><span className="size-2 rounded-full bg-white"/>{env}<span className="ml-auto font-mono text-xs text-white/50">{["main","ui/rail","dev"][i]}</span></div>)}</div>\n    </LaserFlow>',
  );
}
const presets = {
  Cascade: defaults,
  Corona: {
    ...defaults,
    beamWidth: 0.7,
    beamPosition: 0.5,
    flare: 1.5,
    fog: 0.7,
    dust: 2.4,
    seed: 42,
    speed: 0.65,
  },
  Glacier: {
    ...defaults,
    beamWidth: 0.5,
    beamPosition: 0.32,
    flare: 0.6,
    streaks: 1.8,
    spread: 1.4,
    spill: 1.4,
    dust: 0.3,
    speed: 0.35,
  },
  Orchid: {
    ...defaults,
    beamWidth: 1.55,
    beamPosition: 0.72,
    intensity: 0.85,
    fog: 0.9,
    pulse: 2,
    speed: 1.3,
  },
};
export const meta = docs(
  "Light a panel with a responsive beam, drifting mist and cascading filaments.",
  snippet(defaults),
  [
    [
      "surfaceRef",
      "RefObject<HTMLElement | null>",
      "Use an external surface for the light to flow over.",
    ],
    [
      "surfaceLevel",
      "number",
      "Impact height when no surface or children are supplied.",
      "1",
    ],
    ["dots", "number", "Floating particle brightness.", "1"],
    ["intro", "boolean", "Animate the beam arriving.", "true"],
    ["paused", "boolean", "Freeze atmospheric motion.", "false"],
    ["theme", "'dark' | 'light'", "Surface contrast mode.", "dark"],
    ["dpr", "number", "Override the pixel ratio."],
    [
      "revealImage",
      "string",
      "Optional image URL revealed through the pointer lens.",
    ],
    ["revealRadius", "number", "Lens reveal radius in pixels.", "220"],
    ["revealOpacity", "number", "Image visibility inside the lens.", "0.6"],
    ["position", "number", "Alias for beamPosition."],
    ["interactive", "boolean", "Alias for mouseInteraction."],
    ["children", "ReactNode", "Content inside the illuminated panel."],
    ["color", "string", "Color.", "#ffffff"],
    ["height", "number", "Height (290–620px).", "460"],
    ["beamPosition", "number", "Beam position (0.13–0.87).", "0.6"],
    ["intensity", "number", "Intensity (0.2–2).", "1.8"],
    ["beamWidth", "number", "Beam width (0.25–3).", "1.5"],
    ["flare", "number", "Flare (0.2–2).", "1.5"],
    ["spread", "number", "Spread (0.3–2).", "1.5"],
    ["spill", "number", "Spill (0.1–2).", "1"],
    ["fog", "number", "Fog (0–1).", "0.2"],
    ["dust", "number", "Dust (0–3).", "1.6"],
    ["streaks", "number", "Streaks (0–2).", "1.5"],
    ["pulse", "number", "Pulse (0–3).", "1.5"],
    ["speed", "number", "Speed (0–3×).", "1.5"],
    ["seed", "number", "Seed (1–100).", "3"],
    ["mouseInteraction", "boolean", "Follow pointer.", "true"],
  ],
  [],
);
export default function Demo({ compact = false }: { compact?: boolean }) {
  const [props, set] = useState<LaserFlowProps>(defaults);
  usePlaygroundCode(compact ? null : snippet(props));
  return (
    <Stage
      compact={compact}
      hint="Move across the light to bend it around the pointer."
      width={920}
      compactWidth={560}
      controls={
        <>
          <label>
            Preset
            <select
              value={
                Object.entries(presets).find(
                  ([, v]) => JSON.stringify(v) === JSON.stringify(props),
                )?.[0] ?? ""
              }
              onChange={(e) =>
                set(presets[e.target.value as keyof typeof presets])
              }
            >
              <option value="" disabled>
                Custom
              </option>
              {Object.keys(presets).map((key) => (
                <option key={key}>{key}</option>
              ))}
            </select>
          </label>
          <Settings
            values={props}
            change={set}
            fields={{
              height: ["Height", 290, 620, 10, "px"],
              beamPosition: ["Beam position", 0.13, 0.87, 0.01],
              intensity: ["Intensity", 0.2, 2, 0.05],
              beamWidth: ["Beam width", 0.25, 3, 0.05],
              flare: ["Flare", 0.2, 2, 0.05],
              spread: ["Spread", 0.3, 2, 0.05],
              spill: ["Spill", 0.1, 2, 0.05],
              fog: ["Fog", 0, 1, 0.01],
              dust: ["Dust", 0, 3, 0.1],
              streaks: ["Streaks", 0, 2, 0.1],
              pulse: ["Pulse", 0, 3, 0.1],
              speed: ["Speed", 0, 3, 0.1, "×"],
              seed: ["Seed", 1, 100, 1],
              dots: ["Dots", 0, 3, 0.1],
              intro: ["Intro"],
              paused: ["Paused"],
              mouseInteraction: ["Follow pointer"],
            }}
          />
        </>
      }
    >
      <LaserFlow
        key={String(props.intro)}
        {...props}
        height={compact ? 235 : props.height}
      >
        {panel}
      </LaserFlow>
    </Stage>
  );
}
