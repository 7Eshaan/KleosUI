"use client";
import { useState } from "react";
import { TrimRange, type TrimRangeProps } from "@/components/kleos/trim-range";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, docs, example, Settings } from "./playground-kit";
const slug = "trim-range";
const defaults = {
  duration: 30,
  src: "/surf.wav",
  samples: [
    0.08, 0.18, 0.28, 0.25, 0.23, 0.23, 0.13, 0.13, 0.1, 0.13, 0.1, 0.1, 0.11,
    0.15, 0.2, 0.28, 0.3, 0.34, 0.41, 0.49, 0.7, 0.75, 0.92, 0.77, 0.77, 0.82,
    0.79, 0.87, 0.82, 0.82, 0.75, 0.67, 0.62, 0.69, 0.74, 0.64, 0.56, 0.48,
    0.31, 0.33, 0.23, 0.15, 0.15, 0.11, 0.1, 0.18, 0.11, 0.11, 0.13, 0.16, 0.26,
    0.31, 0.46, 0.72, 0.66, 0.75, 0.7, 0.69, 0.7, 0.39, 0.26, 0.2, 0.15, 0.11,
    0.13, 0.13, 0.1, 0.11, 0.1, 0.13, 0.18, 0.21, 0.26, 0.36, 0.48, 0.43, 0.61,
    0.61, 0.75, 0.66, 0.77, 0.69, 0.67, 0.74, 0.84, 0.82, 0.97, 0.82, 0.75,
    0.74, 0.66, 0.52, 0.48, 0.38, 0.33, 0.2, 0.2, 0.18, 0.11, 0.11, 0.11, 0.13,
    0.13, 0.15, 0.11, 0.18, 0.23, 0.36, 0.49, 0.57, 0.82, 0.84, 0.8, 0.69, 0.61,
    0.36, 0.28, 0.2, 0.13, 0.11, 0.13, 0.1, 0.13, 0.11, 0.11, 0.15, 0.23, 0.25,
    0.28, 0.34, 0.44, 0.51, 0.61, 0.72, 0.67, 0.93, 0.85, 0.84, 0.84, 0.92,
    0.89, 0.93, 0.77, 0.69, 0.64, 0.67, 0.54, 0.72, 0.46, 0.41, 0.34, 0.26,
    0.18, 0.18, 0.13, 0.11, 0.1, 0.11, 0.13, 0.13, 0.11, 0.16, 0.25, 0.38, 0.52,
    0.52, 1.0, 0.77, 0.82, 0.77, 0.54, 0.34, 0.28, 0.2, 0.13, 0.13, 0.1, 0.13,
    0.1, 0.11, 0.13, 0.16, 0.2, 0.28, 0.3, 0.46, 0.43, 0.34, 0.34, 0.25, 0.16,
    0.1,
  ],
  defaultValue: [6, 22.5],
  selection: "#80bdff",
  waveform: "#666666",
  height: 78,
  bars: 128,
  radius: 2,
  handle: 14,
  minimum: 1,
  precision: 0.1,
  movable: true,
  timestamps: true,
  ruler: true,
  disabled: false,
} satisfies TrimRangeProps;

export const meta = docs(
  "Select and audition a clip on a waveform.",
  example(slug, defaults),
  [
    ["duration", "number", "Length in seconds."],
    ["src", "string", "Audio URL for playback."],
    [
      "samples",
      "number[]",
      "Normalized peaks in time order. Uses an illustrative waveform if omitted.",
    ],
    [
      "defaultValue",
      "[number,number]",
      "Initial clip in seconds.",
      "Full track",
    ],
    ["value", "[number,number]", "Controlled clip."],
    ["onChange", "(clip:[number,number]) => void", "Reports both boundaries."],
    ["selection", "string", "Selection.", "#80bdff"],
    ["waveform", "string", "Waveform.", "#666666"],
    ["height", "number", "Height (48–140px).", "78"],
    ["bars", "number", "Bars (32–200).", "128"],
    ["radius", "number", "Bar radius (0–5px).", "2"],
    ["handle", "number", "Handle width (10–24px).", "14"],
    ["minimum", "number", "Minimum clip (1–12s).", "1"],
    ["precision", "number", "Step (0.1–1s).", "0.1"],
    ["movable", "boolean", "Move selection.", "true"],
    ["timestamps", "boolean", "Timestamps.", "true"],
    ["ruler", "boolean", "Time ruler.", "true"],
    ["disabled", "boolean", "Disabled.", "false"],
  ],
  ["geist", "lucide-react"],
);
export default function Demo({ compact = false }: { compact?: boolean }) {
  const [props, set] = useState<TrimRangeProps>(defaults);
  usePlaygroundCode(compact ? null : example(slug, props));
  return (
    <Stage
      compact={compact}
      hint="Drag a handle to trim, or move the shaded area to slide the clip."
      controls={
        <Settings
          values={props}
          change={set}
          fields={{
            selection: ["Selection"],
            waveform: ["Waveform"],
            height: ["Height", 48, 140, 1, "px"],
            bars: ["Bars", 32, 200, 1],
            radius: ["Bar radius", 0, 5, 1, "px"],
            handle: ["Handle width", 10, 24, 1, "px"],
            minimum: ["Minimum clip", 1, 12, 1, "s"],
            precision: ["Step", 0.1, 1, 0.1, "s"],
            movable: ["Move selection"],
            timestamps: ["Timestamps"],
            ruler: ["Time ruler"],
            disabled: ["Disabled"],
          }}
        />
      }
    >
      <TrimRange {...props} />
    </Stage>
  );
}
