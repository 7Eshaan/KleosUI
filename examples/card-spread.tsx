"use client";
import { useState } from "react";
import {
  CardSpread,
  type CardSpreadProps,
} from "@/components/kleos/card-spread";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, Settings, docs, example } from "./playground-kit";
const slug = "card-spread";
const defaults = {
  cards: [
    { src: "/images/kleos/crane.webp", alt: "Red crown" },
    { src: "/images/kleos/panther.webp", alt: "Black panther" },
    { src: "/images/kleos/magnolia.webp", alt: "Magnolia" },
    { src: "/images/kleos/portrait.webp", alt: "Portrait" },
    { src: "/images/kleos/surfer.webp", alt: "Reef break" },
    { src: "/images/kleos/train.webp", alt: "Night train" },
    { src: "/images/kleos/sailboat.webp", alt: "Open water" },
  ],
  arc: 88,
  radius: 440,
  lift: 26,
  push: 4,
  corner: 14,
  frame: "#19191b",
} satisfies CardSpreadProps;
const snippet = (props: CardSpreadProps) => example(slug, props);
export const meta = docs(
  "Fan out a deck of photos and lift one card away from its neighbors.",
  snippet(defaults),
  [
    [
      "cards",
      "CardSpreadProps['cards']",
      "Cards in display order with src and alt.",
    ],
    ["onSelect", "(index: number) => void", "Reports the activated card."],
    ["arc", "number", "Fan angle (20–125°).", "88"],
    ["radius", "number", "Radius (300–630px).", "440"],
    ["lift", "number", "Lift (5–65px).", "26"],
    ["push", "number", "Neighbor angle (0–10°).", "4"],
    ["corner", "number", "Corner radius (0–36px).", "14"],
    ["frame", "string", "Frame color in #RRGGBB format.", "#19191b"],
  ],
  ["motion"],
);
export default function Demo({ compact = false }: { compact?: boolean }) {
  const [props, set] = useState<CardSpreadProps>(defaults);

  usePlaygroundCode(compact ? null : snippet(props));
  return (
    <Stage
      compact={compact}
      hint="Hover, tap or focus a card to lift it. Press Escape to reset."
      width={900}
      compactWidth={450}
      controls={
        <Settings
          values={props}
          fields={{
            arc: ["Fan angle", 20, 125, 1, "°"],
            radius: ["Radius", 300, 630, 5, "px"],
            lift: ["Lift", 5, 65, 1, "px"],
            push: ["Neighbor angle", 0, 10, 0.2, "°"],
            corner: ["Corner radius", 0, 36, 1, "px"],
            frame: ["Frame"],
          }}
          change={set}
        />
      }
    >
      <CardSpread {...props} />
    </Stage>
  );
}
