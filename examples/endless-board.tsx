"use client";

import { useState } from "react";
import { EndlessBoard } from "@/components/kleos/endless-board";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, docs, example, Range } from "./playground-kit";

const slug = "endless-board";
const defaults = {
  images: [
    { src: "/images/studies/1.webp", alt: "Portrait in cobalt" },
    { src: "/images/studies/2.webp", alt: "Silk" },
    { src: "/images/studies/3.webp", alt: "Offset" },
    { src: "/images/studies/4.webp", alt: "Glass knot" },
    { src: "/images/studies/5.webp", alt: "Poppy" },
    { src: "/images/studies/6.webp", alt: "Brushed silver" },
    { src: "/images/studies/7.webp", alt: "Tidal lines" },
    { src: "/images/studies/8.webp", alt: "Silhouette" },
    { src: "/images/studies/9.webp", alt: "Soap film" },
    { src: "/images/studies/10.webp", alt: "Study in grey" },
    { src: "/images/studies/11.webp", alt: "Stairs" },
    { src: "/images/studies/12.webp", alt: "Glass bloom" },
    { src: "/images/studies/13.webp", alt: "Vortex" },
    { src: "/images/studies/14.webp", alt: "Jellyfish" },
    { src: "/images/studies/15.webp", alt: "Fold" },
    { src: "/images/studies/16.webp", alt: "Ribbon" },
  ],
  columns: 4,
  gap: 9,
} as {
  images: { src: string; alt: string }[];
  columns: 3 | 4 | 5;
  gap: number;
};
export const meta = docs(
  "Explore a repeating photo wall and enlarge any tile. Supply images with descriptive alt text. Arrow keys pan, Enter opens the central image and Escape returns. Reduced motion disables inertia.",
  example(slug, defaults),
  [
    [
      "images",
      "{ src: string; alt: string }[]",
      "Images to repeat across the board.",
    ],
    ["columns", "3 | 4 | 5", "Number of tile widths across the board.", "4"],
    ["gap", "number", "Space between tiles in pixels.", "10"],
    [
      "onSelect",
      "(index: number) => void",
      "Called when an image opens or changes in the viewer.",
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
      hint="Drag to explore. Click a tile to enlarge it and press Escape to return."
      width={660}
      compactWidth={350}
      controls={
        <>
          <Range
            label="Columns"
            value={props.columns}
            onChange={(v) => setProps({ ...props, columns: v as 3 | 4 | 5 })}
            min={3}
            max={5}
            step={1}
          />
          <Range
            label="Gutter"
            value={props.gap}
            onChange={(v) => setProps({ ...props, gap: v })}
            min={2}
            max={20}
            step={1}
          />
        </>
      }
    >
      <EndlessBoard {...props} />
    </Stage>
  );
}
