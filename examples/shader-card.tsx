"use client";
import { useState } from "react";
import {
  ShaderCard,
  type ShaderCardProps,
} from "@/components/kleos/shader-card";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, Settings, docs, example } from "./playground-kit";
const slug = "shader-card";
const defaults = {
  features: [
    "Motion controls",
    "Standalone TSX",
    "Responsive layout",
    "Keyboard support",
  ],
  href: "/#components",
  speed: 0.5,
  tilt: 8,
  rise: 0.17,
  intensity: 1,
  scale: 3.4,
  corner: 24,
  color: "#00cce8",
  background: "#040708",
  title: "Shader Card",
  description: "A moving layer of light behind your content.",
  action: "Browse components",
  interactive: true,
  paused: false,
} satisfies ShaderCardProps;
const snippet = (props: ShaderCardProps) => example(slug, props);
export const meta = docs(
  "Tilt a dark card over a live, cyan flame shader.",
  snippet(defaults),
  [
    ["features", "string[]", "List of benefits."],
    ["href", "string", "Destination for the action link."],
    ["children", "ReactNode", "Replaces all built-in content."],
    ["speed", "number", "Speed (0–2).", "0.5"],
    ["tilt", "number", "Tilt (0–20°).", "8"],
    ["rise", "number", "Hover rise (0–0.35).", "0.17"],
    ["intensity", "number", "Intensity (0.3–1.5).", "1"],
    ["scale", "number", "Noise scale (1–8).", "3.4"],
    ["corner", "number", "Corner radius (0–48px).", "24"],
    ["color", "string", "Flame color in #RRGGBB format.", "#00cce8"],
    ["background", "string", "Card color in #RRGGBB format.", "#040708"],
    ["title", "string", "Heading."],
    ["description", "string", "Description."],
    ["action", "string", "Link label."],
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
  const [props, set] = useState<ShaderCardProps>(defaults);

  usePlaygroundCode(compact ? null : snippet(props));
  return (
    <Stage
      compact={compact}
      hint="Move over the card to tilt it and raise the flame."
      width={330}
      compactWidth={320}
      controls={
        <Settings
          values={props}
          fields={{
            speed: ["Speed", 0, 2, 0.05],
            tilt: ["Tilt", 0, 20, 1, "°"],
            rise: ["Hover rise", 0, 0.35, 0.01],
            intensity: ["Intensity", 0.3, 1.5, 0.05],
            scale: ["Noise scale", 1, 8, 0.1],
            corner: ["Corner radius", 0, 48, 1, "px"],
            color: ["Flame"],
            background: ["Card"],
            title: ["Heading"],
            description: ["Description"],
            action: ["Link label"],
            interactive: ["Pointer interaction"],
            paused: ["Paused"],
          }}
          change={set}
        />
      }
    >
      <div style={{ width: "100%", zoom: compact ? 0.55 : 1, maxWidth: 330 }}>
        <ShaderCard {...props} />
      </div>
    </Stage>
  );
}
