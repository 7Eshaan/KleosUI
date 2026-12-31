"use client";
import { useState } from "react";
import {
  HoverPreview,
  type HoverPreviewProps,
} from "@/components/kleos/hover-preview";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, Settings, docs, example } from "./playground-kit";
const slug = "hover-preview";
const defaults = {
  targets: [
    { src: "/images/kleos/peaks.webp", alt: "First light", text: "mountains" },
    {
      src: "/images/kleos/sailboat.webp",
      alt: "Open water",
      text: "open water",
    },
    {
      src: "/images/kleos/aurora-cabin.webp",
      alt: "Nightfall",
      text: "northern lights",
    },
  ],
  size: 200,
  rotation: 12,
  distance: 24,
  corner: 14,
  delay: 180,
  accent: "#fc0249",
  position: "above",
  content: "We chase {0}, {1} and the {2} with a camera in hand.",
} satisfies HoverPreviewProps;
function snippet(props: HoverPreviewProps) {
  return example(slug, props, {
    wrap: (
      element,
    ) => `    <p style={{fontSize: "1.875rem", textAlign: "center", lineHeight: 1.625}}>
${element.replace(/^/gm, "  ")}
    </p>`,
  });
}
export const meta = docs(
  "Float image previews over selected words in a sentence.",
  snippet(defaults),
  [
    [
      "targets",
      "HoverPreviewProps['targets']",
      "Each placeholder uses a text and src, with optional alt and href.",
    ],
    ["onSelect", "(index: number) => void", "Reports activation of a word."],
    ["size", "number", "Preview size (80–300px).", "200"],
    ["rotation", "number", "Max rotation (0–24°).", "12"],
    ["distance", "number", "Distance (4–60px).", "24"],
    ["corner", "number", "Corner radius (0–42px).", "14"],
    ["delay", "number", "Hide delay (0–600ms).", "180"],
    ["accent", "string", "Highlight color in #RRGGBB format.", "#fc0249"],
    ["position", '"above" | "below"', "Position.", "above"],
    [
      "content",
      "string",
      "Use {0}, {1} and so on for the corresponding targets.",
    ],
  ],
  ["motion"],
);
export default function Demo({ compact = false }: { compact?: boolean }) {
  const [props, set] = useState<HoverPreviewProps>(defaults);

  usePlaygroundCode(compact ? null : snippet(props));
  return (
    <Stage
      compact={compact}
      hint="Hover, tap or focus a highlighted word. Press Escape to dismiss."
      width={660}
      compactWidth={340}
      controls={
        <Settings
          values={props}
          fields={{
            size: ["Preview size", 80, 300, 5, "px"],
            rotation: ["Max rotation", 0, 24, 1, "°"],
            distance: ["Distance", 4, 60, 1, "px"],
            corner: ["Corner radius", 0, 42, 1, "px"],
            delay: ["Hide delay", 0, 600, 10, "ms"],
            accent: ["Highlight"],
            position: ["Position", ["above", "below"]],
            content: ["Sentence"],
          }}
          change={set}
        />
      }
    >
      <p
        className={
          compact
            ? "text-center text-xl leading-relaxed tracking-tight"
            : "text-center text-3xl leading-relaxed tracking-tight"
        }
      >
        <HoverPreview {...props} />
      </p>
    </Stage>
  );
}
