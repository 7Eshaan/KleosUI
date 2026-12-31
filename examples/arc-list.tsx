"use client";
import { useState } from "react";
import { ArcList, type ArcListProps } from "@/components/kleos/arc-list";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, Settings, docs, example } from "./playground-kit";
const slug = "arc-list";
const defaults = {
  items: [
    {
      src: "/images/kleos/surfer.webp",
      title: "Reef break",
      subtitle: "Bali, Indonesia",
    },
    {
      src: "/images/kleos/sailboat.webp",
      title: "Open water",
      subtitle: "Milos, Greece",
    },
    {
      src: "/images/kleos/magnolia.webp",
      title: "Magnolia",
      subtitle: "Kyoto, Japan",
    },
    {
      src: "/images/kleos/peaks.webp",
      title: "First light",
      subtitle: "Dolomites, Italy",
    },
    {
      src: "/images/kleos/panther.webp",
      title: "Black panther",
      subtitle: "Western Ghats, India",
    },
    {
      src: "/images/kleos/aurora-cabin.webp",
      title: "Nightfall",
      subtitle: "Tromsø, Norway",
    },
    {
      src: "/images/kleos/train.webp",
      title: "Night train",
      subtitle: "Berlin, Germany",
    },
    {
      src: "/images/kleos/crane.webp",
      title: "Red crown",
      subtitle: "Hokkaido, Japan",
    },
  ],
  curve: 0.5,
  spacing: 68,
  activeColor: "#00bcd4",
  transition: "blur",
  speed: 1,
  autoplay: false,
  interval: 3500,
  wheel: true,
} satisfies ArcListProps;
const snippet = (props: ArcListProps) => example(slug, props);
export const meta = docs(
  "Turn a curved list of titles to blend between project images.",
  snippet(defaults),
  [
    [
      "items",
      "ArcListProps['items']",
      "Images with src, title and optional subtitle and alt.",
    ],
    ["initialIndex", "number", "Initial project.", "0"],
    ["onChange", "(index: number) => void", "Reports the destination."],
    ["onSelect", "(index: number) => void", "Activating the current title."],
    ["height", "number", "Stage height in pixels.", "460"],
    ["curve", "number", "Bend the list around its active title.", "0.5"],
    [
      "spacing",
      "number",
      "Vertical distance between titles on wide layouts.",
      "68",
    ],
    [
      "activeColor",
      "string",
      "Active title color in #RRGGBB format.",
      "#00bcd4",
    ],
    ["transition", '"blur" | "fade" | "slide"', "Image transition.", "blur"],
    ["speed", "number", "Speed (0.5–2).", "1"],
    ["autoplay", "boolean", "Autoplay.", "false"],
    ["interval", "number", "Interval (1000–8000ms).", "3500"],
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
  const [props, set] = useState<ArcListProps>(defaults);

  usePlaygroundCode(compact ? null : snippet(props));
  return (
    <Stage
      compact={compact}
      hint="Drag the titles, click a name or use the arrow keys."
      width={820}
      compactWidth={390}
      controls={
        <Settings
          values={props}
          fields={{
            curve: ["Curve", 0, 1, 0.05],
            spacing: ["Row spacing", 46, 90, 1, "px"],
            activeColor: ["Active title"],
            transition: ["Image transition", ["blur", "fade", "slide"]],
            speed: ["Speed", 0.5, 2, 0.1],
            autoplay: ["Autoplay"],
            interval: ["Interval", 1000, 8000, 250, "ms"],
            wheel: ["Wheel navigation"],
          }}
          change={set}
        />
      }
    >
      <ArcList
        {...props}
        height={compact ? 239 : undefined}
        wheel={!compact && props.wheel}
      />
    </Stage>
  );
}
