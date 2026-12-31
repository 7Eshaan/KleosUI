"use client";
import { useState } from "react";
import {
  DitherVeil,
  type DitherVeilProps,
} from "@/components/kleos/dither-veil";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, Settings, docs, example } from "./playground-kit";

const slug = "dither-veil";
const defaults = {
  src: "/images/studies/hermes.webp",
  alt: "Hermes in iridescent chrome",
  pixelSize: 2,
  radius: 200,
  softness: 0.6,
  linger: 1000,
  pattern: "floyd",
  palette: "duotone",
  levels: 2,
  contrast: 1.15,
  brightness: 0,
  fit: "contain",
  scale: 0.86,
  transparent: false,
  ink: "#0b0b0c",
  paper: "#f4f1ea",
  rimColor: "#a78bfa",
  rim: 0,
  reverse: false,
  wander: false,
  burst: true,
} satisfies DitherVeilProps;

export const meta = docs(
  "Reveal a photo through a fading trail of dithered pixels.",
  example(slug, defaults),
  [
    ["src", "string", "Image URL, served locally or with CORS enabled."],
    ["alt", "string", "Accessible photo description."],
    ["height", "number | string", "Stage height in pixels or a CSS length.", "520"],
    ["transparent", "boolean", "Leave the area around the image and its cutouts transparent.", "false"],
    ["pixelSize", "number", "Width of each dither cell in pixels.", "2"],
    ["radius", "number", "Reveal radius in pixels.", "200"],
    [
      "softness",
      "number",
      "Fraction of the radius that dissolves into the veil. Zero gives a hard edge.",
      "0.6",
    ],
    [
      "linger",
      "number",
      "Time for the trail to close in milliseconds. Zero disables trails.",
      "1000",
    ],
    [
      "pattern",
      '"floyd" | "atkinson" | "bayer" | "lines" | "noise"',
      "Error diffusion, ordered dots, diagonal lines or noise.",
      "floyd",
    ],
    [
      "palette",
      '"duotone" | "rgb"',
      "Map brightness to ink and paper or quantize each color channel separately.",
      "duotone",
    ],
    ["levels", "number", "Number of tones per channel.", "2"],
    ["contrast", "number", "Contrast before quantization.", "1.15"],
    ["brightness", "number", "Offset applied after contrast.", "0"],
    [
      "fit",
      '"cover" | "contain"',
      "Crop to fill the stage or preserve the whole image.",
      "contain",
    ],
    ["scale", "number", "Scale of the image in contain mode.", "1"],
    ["ink", "string", "Darkest tone and background.", "#0b0b0c"],
    ["paper", "string", "Lightest duotone shade.", "#f4f1ea"],
    ["rimColor", "string", "Color of cells at the reveal edge.", "#a78bfa"],
    ["rim", "number", "Width of the tinted edge. Zero hides it.", "0"],
    [
      "reverse",
      "boolean",
      "Start in full color and reveal the pattern.",
      "false",
    ],
    [
      "wander",
      "boolean",
      "Move the reveal while the pointer is away. Reduced motion disables wandering and ripples.",
      "false",
    ],
    ["burst", "boolean", "Send a ring outward on click or tap.", "true"],
  ],
  [],
);
export default function Demo({ compact = false }: { compact?: boolean }) {
  const [props, set] = useState<DitherVeilProps>(defaults);
  usePlaygroundCode(compact ? null : example(slug, props));
  return (
    <Stage
      compact={compact}
      hint="Move to reveal color, click for a ripple or press Space to toggle the veil."
      width={820}
      compactWidth={440}
      controls={
        <Settings
          values={props}
          fields={{
            pixelSize: ["Pixel size", 1, 10, 1, "px"],
            radius: ["Reveal radius", 40, 300, 5, "px"],
            softness: ["Softness", 0, 1, 0.01],
            linger: ["Linger", 0, 4000, 50, "ms"],
            pattern: [
              "Pattern",
              ["floyd", "atkinson", "bayer", "lines", "noise"],
            ],
            palette: ["Palette", ["duotone", "rgb"]],
            levels: ["Levels", 2, 6, 1],
            contrast: ["Contrast", 0.5, 2, 0.05],
            brightness: ["Brightness", -0.4, 0.4, 0.01],
            fit: ["Image fit", ["cover", "contain"]],
            scale: ["Image scale", 0.4, 1, 0.01],
            transparent: ["Transparent background"],
            ink: ["Ink"],
            paper: ["Paper"],
            rimColor: ["Rim color"],
            rim: ["Rim", 0, 0.6, 0.01],
            reverse: ["Reverse"],
            wander: ["Wander"],
            burst: ["Click burst"],
          }}
          change={set}
        />
      }
    >
      <div className="w-full overflow-hidden rounded-2xl">
        <DitherVeil
          {...props}
          {...(compact ? { height: 220, radius: 78, pixelSize: 1 } : {})}
        />
      </div>
    </Stage>
  );
}
