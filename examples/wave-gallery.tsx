"use client";

import { useState } from "react";
import { WaveGallery } from "@/components/kleos/wave-gallery";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, docs, example, ColorField, Range } from "./playground-kit";

const slug = "wave-gallery";
const defaults = {
  images: [
    { src: "/images/kleos/magnolia.webp", alt: "Magnolia" },
    { src: "/images/kleos/panther.webp", alt: "Night run" },
    { src: "/images/kleos/sailboat.webp", alt: "Summer crossing" },
    { src: "/images/kleos/portrait.webp", alt: "Amber lenses" },
  ],
  duration: 1050,
  amplitude: 1,
  tint: "#ffb36a",
};
export const meta = docs(
  "A moving wave brings in the next photograph from the point of activation. Use the arrow keys to reverse direction. Reduced motion switches images immediately.",
  example(slug, defaults),
  [
    [
      "images",
      "{ src: string; alt: string }[]",
      "Supply landscape artwork and short captions.",
    ],
    ["duration", "number", "Travel time in milliseconds.", "950"],
    ["amplitude", "number", "Height of the wave relative to the default.", "1"],
    ["tint", "string", "Color along the refracted edge.", "#ffb36a"],
    [
      "onChange",
      "(index: number) => void",
      "Called when the transition begins.",
    ],
  ],
  ["motion"],
);

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [props, setProps] = useState(defaults);

  usePlaygroundCode(compact ? null : example(slug, props));
  return (
    <Stage
      compact={compact}
      hint="Tap anywhere on the artwork, or use Left and Right."
      width={620}
      controls={
        <>
          <Range
            label="Duration (ms)"
            value={props.duration}
            onChange={(v) => setProps({ ...props, duration: v })}
            min={350}
            max={2200}
            step={50}
          />
          <Range
            label="Wave height"
            value={props.amplitude}
            onChange={(v) => setProps({ ...props, amplitude: v })}
            min={0}
            max={2}
            step={0.05}
          />
          <ColorField
            label="Wave edge"
            value={props.tint}
            onChange={(v) => setProps({ ...props, tint: v })}
          />
        </>
      }
    >
      <WaveGallery {...props} />
    </Stage>
  );
}
