"use client";
import { useState } from "react";
import {
  LiquidBars,
  type LiquidBarsProps,
} from "@/components/kleos/liquid-bars";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, Settings, docs, example } from "./playground-kit";
const slug = "liquid-bars";
const defaults = {
  bars: 6,
  speed: 1,
  refraction: 1,
  contrast: 2,
  amplitude: 0.6,
  color: "#00d7ef",
  background: "#010609",
  horizontal: false,
  interactive: true,
  paused: false,
} satisfies LiquidBarsProps;
const snippet = (props: LiquidBarsProps) => example(slug, props);
export const meta = docs(
  "Bend flowing reflections around a row of polished glass bars.",
  snippet(defaults),
  [
    ["children", "ReactNode", "Optional foreground content."],
    ["height", "number", "Stage height in pixels.", "440"],
    ["bars", "number", "Bar count (2–18).", "6"],
    ["speed", "number", "Speed (0–3).", "1"],
    ["refraction", "number", "Refraction (0–2).", "1"],
    ["contrast", "number", "Contrast multiplier.", "2"],
    ["amplitude", "number", "Wave amplitude (0–1.5).", "0.6"],
    ["color", "string", "Liquid color in #RRGGBB format.", "#00d7ef"],
    ["background", "string", "Shadows color in #RRGGBB format.", "#010609"],
    ["horizontal", "boolean", "Horizontal.", "false"],
    ["interactive", "boolean", "Respond to pointer movement.", "true"],
    [
      "paused",
      "boolean",
      "Freeze the animation. Reduced motion also disables playback.",
      "false",
    ],
  ],
  ["ogl"],
);
export default function Demo({ compact = false }: { compact?: boolean }) {
  const [props, set] = useState<LiquidBarsProps>(defaults);

  usePlaygroundCode(compact ? null : snippet(props));
  return (
    <Stage
      compact={compact}
      hint="Move across the bars to disturb the reflections."
      width={900}
      compactWidth={500}
      controls={
        <Settings
          values={props}
          fields={{
            bars: ["Bar count", 2, 18, 1],
            speed: ["Speed", 0, 3, 0.05],
            refraction: ["Refraction", 0, 2, 0.05],
            contrast: ["Contrast", 0.5, 4, 0.1],
            amplitude: ["Wave amplitude", 0, 1.5, 0.05],
            color: ["Liquid"],
            background: ["Shadows"],
            horizontal: ["Horizontal"],
            interactive: ["Pointer interaction"],
            paused: ["Paused"],
          }}
          change={set}
        />
      }
    >
      <div className="w-full overflow-hidden rounded-2xl">
        <LiquidBars {...props} height={compact ? 220 : undefined} />
      </div>
    </Stage>
  );
}
