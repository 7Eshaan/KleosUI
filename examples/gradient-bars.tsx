"use client";
import { useState } from "react";
import {
  GradientBars,
  type GradientBarsProps,
} from "@/components/kleos/gradient-bars";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, Settings, docs, example } from "./playground-kit";
const slug = "gradient-bars";
const defaults = {
  bars: 8,
  speed: 1,
  spread: 4,
  power: 0.26,
  color: "#00cee9",
  crest: "#ceffff",
  background: "#000000",
  horizontal: false,
  mirror: true,
  interactive: true,
  paused: false,
} satisfies GradientBarsProps;
const snippet = (props: GradientBarsProps) => example(slug, props);
export const meta = docs(
  "Sweep bands of cyan light across a mirrored array of gradients.",
  snippet(defaults),
  [
    ["children", "ReactNode", "Optional foreground content."],
    ["height", "number", "Stage height in pixels.", "440"],
    ["bars", "number", "Bars per side (2–24).", "8"],
    ["speed", "number", "Speed (0–3).", "1"],
    ["spread", "number", "Phase spread (0.5–9).", "4"],
    ["power", "number", "Gradient width (0.1–0.6).", "0.26"],
    ["color", "string", "Gradient color in #RRGGBB format.", "#00cee9"],
    ["crest", "string", "Crest color in #RRGGBB format.", "#ceffff"],
    ["background", "string", "Background color in #RRGGBB format.", "#000000"],
    ["horizontal", "boolean", "Horizontal.", "false"],
    ["mirror", "boolean", "Mirror.", "true"],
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
  const [props, set] = useState<GradientBarsProps>(defaults);

  usePlaygroundCode(compact ? null : snippet(props));
  return (
    <Stage
      compact={compact}
      hint="Move the pointer across the bands to shift their highlights."
      width={900}
      compactWidth={500}
      controls={
        <Settings
          values={props}
          fields={{
            bars: ["Bars per side", 2, 24, 1],
            speed: ["Speed", 0, 3, 0.05],
            spread: ["Phase spread", 0.5, 9, 0.1],
            power: ["Gradient width", 0.1, 0.6, 0.01],
            color: ["Gradient"],
            crest: ["Crest"],
            background: ["Background"],
            horizontal: ["Horizontal"],
            mirror: ["Mirror"],
            interactive: ["Pointer interaction"],
            paused: ["Paused"],
          }}
          change={set}
        />
      }
    >
      <div className="w-full overflow-hidden rounded-2xl">
        <GradientBars {...props} height={compact ? 220 : undefined} />
      </div>
    </Stage>
  );
}
