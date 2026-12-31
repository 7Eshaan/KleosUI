"use client";
import { useState } from "react";
import { VoxelArc, type VoxelArcProps } from "@/components/kleos/voxel-arc";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, Settings, docs, example } from "./playground-kit";
const slug = "voxel-arc";
const defaults = {
  speed: 0.5,
  density: 1,
  size: 0.58,
  horizon: 0.55,
  curve: 0.5,
  amplitude: 1,
  glow: 1,
  color: "#00bcd9",
  accent: "#b0faff",
  background: "#02080d",
  interactive: true,
  paused: false,
} satisfies VoxelArcProps;
const snippet = (props: VoxelArcProps) => example(slug, props);
export const meta = docs(
  "Send ripples through a curved field of luminous pixels.",
  snippet(defaults),
  [
    ["children", "ReactNode", "Optional foreground content."],
    ["height", "number", "Stage height in pixels.", "440"],
    ["speed", "number", "Speed (0–2).", "0.5"],
    ["density", "number", "Grid resolution multiplier.", "1"],
    ["size", "number", "Voxel size (0.2–1).", "0.58"],
    ["horizon", "number", "Horizon (0.25–0.8).", "0.55"],
    ["curve", "number", "Bend the horizon toward the lower corners.", "0.5"],
    ["amplitude", "number", "Wave height (0–2).", "1"],
    ["glow", "number", "Glow (0–1.5).", "1"],
    ["color", "string", "Field color in #RRGGBB format.", "#00bcd9"],
    ["accent", "string", "Crests color in #RRGGBB format.", "#b0faff"],
    ["background", "string", "Sky color in #RRGGBB format.", "#02080d"],
    ["interactive", "boolean", "Respond to pointer movement.", "true"],
    [
      "paused",
      "boolean",
      "Freeze the animation. Reduced motion also disables playback.",
      "false",
    ],
  ],
  [],
);
export default function Demo({ compact = false }: { compact?: boolean }) {
  const [props, set] = useState<VoxelArcProps>(defaults);

  usePlaygroundCode(compact ? null : snippet(props));
  return (
    <Stage
      compact={compact}
      hint="Move over the waves, tap the field or press Enter to create a ripple."
      width={900}
      compactWidth={500}
      controls={
        <Settings
          values={props}
          fields={{
            speed: ["Speed", 0, 2, 0.05],
            density: ["Density", 0.45, 1.4, 0.05],
            size: ["Voxel size", 0.2, 1, 0.02],
            horizon: ["Horizon", 0.25, 0.8, 0.01],
            curve: ["Curvature", 0, 1, 0.05],
            amplitude: ["Wave height", 0, 2, 0.05],
            glow: ["Glow", 0, 1.5, 0.05],
            color: ["Field"],
            accent: ["Crests"],
            background: ["Sky"],
            interactive: ["Pointer interaction"],
            paused: ["Paused"],
          }}
          change={set}
        />
      }
    >
      <div className="w-full overflow-hidden rounded-2xl">
        <VoxelArc {...props} height={compact ? 220 : undefined} />
      </div>
    </Stage>
  );
}
