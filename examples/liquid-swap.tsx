"use client";
import { useState } from "react";
import {
  LiquidSwap,
  type LiquidSwapProps,
} from "@/components/kleos/liquid-swap";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, Settings, docs, example } from "./playground-kit";
const slug = "liquid-swap";
const defaults = {
  images: [
    { src: "/images/studies/11.webp", alt: "Blue Stair" },
    { src: "/images/studies/1.webp", alt: "Cobalt" },
    { src: "/images/studies/9.webp", alt: "Iridescence" },
    { src: "/images/studies/2.webp", alt: "Vermilion" },
    { src: "/images/studies/14.webp", alt: "Drift" },
  ],
  duration: 2.5,
  refraction: 1,
  ripple: 1,
  glow: 1,
  dispersion: 0,
  startAtCursor: false,
  grayscale: false,
  autoplay: false,
  interval: 3000,
} satisfies LiquidSwapProps;
const snippet = (props: LiquidSwapProps) => example(slug, props);
export const meta = docs(
  "Refract one photograph into the next through a growing glass bubble.",
  snippet(defaults),
  [
    [
      "images",
      "LiquidSwapProps['images']",
      "Two or more photos with src and alt. Use same-origin or CORS-enabled URLs for refraction.",
    ],
    ["onChange", "(index: number) => void", "Called when a swap finishes."],
    ["height", "number", "Stage height in pixels.", "440"],
    ["duration", "number", "Duration (0.5–5s).", "2.5"],
    ["refraction", "number", "Refraction (0–2).", "1"],
    ["ripple", "number", "Ripple (0–3).", "1"],
    ["glow", "number", "Edge glow (0–2).", "1"],
    ["dispersion", "number", "Color fringing (0–2).", "0"],
    ["startAtCursor", "boolean", "Start at cursor.", "false"],
    ["grayscale", "boolean", "Grayscale.", "false"],
    ["autoplay", "boolean", "Autoplay.", "false"],
    ["interval", "number", "Interval (1000–8000ms).", "3000"],
  ],
  ["ogl"],
);
export default function Demo({ compact = false }: { compact?: boolean }) {
  const [props, set] = useState<LiquidSwapProps>(defaults);

  usePlaygroundCode(compact ? null : snippet(props));
  return (
    <Stage
      compact={compact}
      hint="Click, tap or press Space to swap. Move the pointer during the transition to stir it."
      width={810}
      compactWidth={480}
      controls={
        <Settings
          values={props}
          fields={{
            duration: ["Duration", 0.5, 5, 0.1, "s"],
            refraction: ["Refraction", 0, 2, 0.05],
            ripple: ["Ripple", 0, 3, 0.1],
            glow: ["Edge glow", 0, 2, 0.05],
            dispersion: ["Color fringing", 0, 2, 0.05],
            startAtCursor: ["Start at cursor"],
            grayscale: ["Grayscale"],
            autoplay: ["Autoplay"],
            interval: ["Interval", 1000, 8000, 250, "ms"],
          }}
          change={set}
        />
      }
    >
      <div className="w-full overflow-hidden rounded-2xl">
        <LiquidSwap
          {...props}
          height={compact ? 220 : undefined}
          autoplay={compact || props.autoplay}
        />
      </div>
    </Stage>
  );
}
