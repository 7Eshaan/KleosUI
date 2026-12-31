"use client";
import { useState } from "react";
import {
  CircleGallery,
  type CircleGalleryProps,
} from "@/components/kleos/circle-gallery";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, Settings, docs, example } from "./playground-kit";
const slug = "circle-gallery";
const defaults = {
  images: [
    { src: "/images/studies/9.webp", alt: "Iridescence" },
    { src: "/images/studies/2.webp", alt: "Vermilion" },
    { src: "/images/studies/15.webp", alt: "Paper Forms" },
    { src: "/images/studies/10.webp", alt: "Still" },
    { src: "/images/studies/4.webp", alt: "Glass Knot" },
    { src: "/images/studies/8.webp", alt: "Ember" },
    { src: "/images/studies/11.webp", alt: "Blue Stair" },
    { src: "/images/studies/14.webp", alt: "Drift" },
  ],
  spin: 5,
  radius: 22,
  size: 26,
  corner: 14,
  blur: 5,
  pauseOnHover: true,
  numbers: true,
} satisfies CircleGalleryProps;
const snippet = (props: CircleGalleryProps) => example(slug, props);
export const meta = docs(
  "Spin a ring of photos and pull a single frame into focus.",
  snippet(defaults),
  [
    ["images", "CircleGalleryProps['images']", "Each photo needs src and alt."],
    [
      "onChange",
      "(index: number | null) => void",
      "Focused card or null on dismissal.",
    ],
    ["spin", "number", "Signed angular speed in degrees per second.", "5"],
    ["radius", "number", "Radius (6–30%).", "22"],
    ["size", "number", "Card width (15–36%).", "26"],
    ["corner", "number", "Corner radius (0–30px).", "14"],
    ["blur", "number", "Focus blur (0–14px).", "5"],
    ["pauseOnHover", "boolean", "Pause on hover.", "true"],
    ["numbers", "boolean", "Numbers.", "true"],
  ],
  ["motion"],
);
export default function Demo({ compact = false }: { compact?: boolean }) {
  const [props, set] = useState<CircleGalleryProps>(defaults);

  usePlaygroundCode(compact ? null : snippet(props));
  return (
    <Stage
      compact={compact}
      hint="Drag around the ring, choose a photo and press Escape or tap again to return."
      width={530}
      compactWidth={255}
      controls={
        <Settings
          values={props}
          fields={{
            spin: ["Spin", -20, 20, 1, "°/s"],
            radius: ["Radius", 6, 30, 1, "%"],
            size: ["Card width", 15, 36, 1, "%"],
            corner: ["Corner radius", 0, 30, 1, "px"],
            blur: ["Focus blur", 0, 14, 1, "px"],
            pauseOnHover: ["Pause on hover"],
            numbers: ["Numbers"],
          }}
          change={set}
        />
      }
    >
      <CircleGallery {...props} />
    </Stage>
  );
}
