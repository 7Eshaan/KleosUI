"use client";
import { useState } from "react";
import {
  TumbleCarousel,
  type TumbleCarouselProps,
} from "@/components/kleos/tumble-carousel";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, Settings, docs, example } from "./playground-kit";
const slug = "tumble-carousel";
const defaults = {
  items: [
    { title: "Glass Knot", src: "/images/studies/4.webp" },
    { title: "Blue Stair", src: "/images/studies/11.webp" },
    { title: "Iridescence", src: "/images/studies/9.webp" },
    { title: "Cobalt", src: "/images/studies/1.webp" },
    { title: "Glass Bloom", src: "/images/studies/12.webp" },
    { title: "Paper Forms", src: "/images/studies/15.webp" },
    { title: "Poppy", src: "/images/studies/5.webp" },
    { title: "Vermilion", src: "/images/studies/2.webp" },
    { title: "Orbit", src: "/images/studies/3.webp" },
    { title: "Tides", src: "/images/studies/7.webp" },
  ],
  initialIndex: 3,
  rotation: 30,
  offset: 0.5,
  cardWidth: 200,
  inactiveScale: 0.6,
  corner: 16,
  titles: true,
  controls: true,
  speed: 1,
  autoplay: false,
  interval: 3000,
  wheel: true,
} satisfies TumbleCarouselProps;
const snippet = (props: TumbleCarouselProps) => example(slug, props);
export const meta = docs(
  "Tumble photos along a diagonal track and enlarge the active frame.",
  snippet(defaults),
  [
    [
      "items",
      "TumbleCarouselProps['items']",
      "Each entry needs src and title, with optional alt text.",
    ],
    ["initialIndex", "number", "Initial card.", "0"],
    ["onChange", "(index: number) => void", "Reports the destination index."],
    [
      "onSelect",
      "(index: number) => void",
      "Handles activation of the center card. Without a callback it advances.",
    ],
    ["rotation", "number", "Rotation (0–65°).", "30"],
    ["offset", "number", "Vertical offset (0–0.75).", "0.5"],
    ["cardWidth", "number", "Card width (100–260px).", "200"],
    ["inactiveScale", "number", "Inactive scale (0.35–0.9).", "0.6"],
    ["corner", "number", "Corner radius (0–40px).", "16"],
    ["titles", "boolean", "Titles.", "true"],
    ["controls", "boolean", "Controls.", "true"],
    ["speed", "number", "Speed (0.5–2).", "1"],
    ["autoplay", "boolean", "Autoplay.", "false"],
    ["interval", "number", "Interval (1000–8000ms).", "3000"],
    [
      "wheel",
      "boolean",
      "Scroll sideways or use the wheel while a card has focus.",
      "true",
    ],
  ],
  ["motion"],
);
export default function Demo({ compact = false }: { compact?: boolean }) {
  const [props, set] = useState<TumbleCarouselProps>(defaults);

  usePlaygroundCode(compact ? null : snippet(props));
  return (
    <Stage
      compact={compact}
      hint="Drag sideways, choose a card or navigate with the arrow keys."
      width={920}
      compactWidth={480}
      controls={
        <Settings
          values={props}
          fields={{
            rotation: ["Rotation", 0, 65, 1, "°"],
            offset: ["Vertical offset", 0, 0.75, 0.05],
            cardWidth: ["Card width", 100, 260, 5, "px"],
            inactiveScale: ["Inactive scale", 0.35, 0.9, 0.05],
            corner: ["Corner radius", 0, 40, 1, "px"],
            titles: ["Titles"],
            controls: ["Controls"],
            speed: ["Speed", 0.5, 2, 0.1],
            autoplay: ["Autoplay"],
            interval: ["Interval", 1000, 8000, 250, "ms"],
            wheel: ["Wheel navigation"],
          }}
          change={set}
        />
      }
    >
      <TumbleCarousel
        {...props}
        wheel={!compact && props.wheel}
        controls={!compact && props.controls}
        cardWidth={compact ? 84 : props.cardWidth}
      />
    </Stage>
  );
}
