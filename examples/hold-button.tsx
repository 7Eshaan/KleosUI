"use client";
import { useState } from "react";
import {
  HoldButton,
  type HoldButtonProps,
} from "@/components/kleos/hold-button";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, docs, example, Settings } from "./playground-kit";
const slug = "hold-button";
const defaults = {
  action: "Delete",
  fill: "#dc3745",
  background: "#27272a",
  ink: "#fafafa",
  onFill: "#ffffff",
  size: "Medium",
  radius: 14,
  direction: "Right",
  holdTime: 2000,
  release: 200,
  pressScale: 0.97,
  wave: true,
  waveSize: 6,
  glow: true,
  resetAfter: 1200,
  disabled: false,
} satisfies HoldButtonProps;

export const meta = docs(
  "Confirm an action with a sustained press and a liquid fill.",
  example(slug, defaults),
  [
    ["label", "string", "Custom instruction."],
    ["doneLabel", "string", "Custom success message."],
    ["onConfirm", "() => void", "Fires once per completed hold."],
    ["action", '"Delete" | "Send" | "Archive"', "Action.", "Delete"],
    ["fill", "string", "Fill.", "#dc3745"],
    ["background", "string", "Background.", "#27272a"],
    ["ink", "string", "Text.", "#fafafa"],
    ["onFill", "string", "Filled text.", "#ffffff"],
    ["size", '"Small" | "Medium" | "Large"', "Size.", "Medium"],
    ["radius", "number", "Radius (0–30px).", "14"],
    ["direction", '"Right" | "Left" | "Up" | "Down"', "Direction.", "Right"],
    ["holdTime", "number", "Hold time (400–5000ms).", "2000"],
    ["release", "number", "Release (0–800ms).", "200"],
    ["pressScale", "number", "Press scale (0.85–1).", "0.97"],
    ["wave", "boolean", "Wave.", "true"],
    ["waveSize", "number", "Wave size (1–18%).", "6"],
    ["glow", "boolean", "Glow.", "true"],
    ["resetAfter", "number", "Reset delay (0–4000ms).", "1200"],
    ["disabled", "boolean", "Disabled.", "false"],
  ],
  ["lucide-react"],
);
export default function Demo({ compact = false }: { compact?: boolean }) {
  const [props, set] = useState<HoldButtonProps>(defaults);
  usePlaygroundCode(compact ? null : example(slug, props));
  return (
    <Stage
      compact={compact}
      hint="Hold with a pointer, Space or Enter. Release early to cancel."
      controls={
        <Settings
          values={props}
          change={set}
          fields={{
            action: ["Action", ["Delete", "Send", "Archive"]],
            fill: ["Fill"],
            background: ["Background"],
            ink: ["Text"],
            onFill: ["Filled text"],
            size: ["Size", ["Small", "Medium", "Large"]],
            radius: ["Radius", 0, 30, 1, "px"],
            direction: ["Direction", ["Right", "Left", "Up", "Down"]],
            holdTime: ["Hold time", 400, 5000, 100, "ms"],
            release: ["Release", 0, 800, 10, "ms"],
            pressScale: ["Press scale", 0.85, 1, 0.01],
            wave: ["Wave"],
            waveSize: ["Wave size", 1, 18, 1, "%"],
            glow: ["Glow"],
            resetAfter: ["Reset delay", 0, 4000, 100, "ms"],
            disabled: ["Disabled"],
          }}
        />
      }
    >
      <HoldButton {...props} />
    </Stage>
  );
}
