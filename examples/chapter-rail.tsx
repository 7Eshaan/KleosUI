"use client";
import { useState } from "react";
import {
  ChapterRail,
  type ChapterRailProps,
} from "@/components/kleos/chapter-rail";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, docs, example, Settings } from "./playground-kit";
const slug = "chapter-rail";
const defaults = {
  chapters: [
    { title: "Dawn", start: 0, src: "/images/coast.jpg" },
    { title: "Tree line", start: 52, src: "/images/forest.jpg" },
    { title: "Open water", start: 126, src: "/images/lake.jpg" },
    { title: "Ridgeline", start: 180, src: "/images/peak.jpg" },
    { title: "Golden hour", start: 276, src: "/images/dune.jpg" },
    { title: "Afterglow", start: 342, src: "/images/bloom.jpg" },
  ],
  duration: 390,
  defaultValue: 152,
  accent: "#00e5df",
  surface: "#000000",
  ink: "#fafafa",
  height: 7,
  gap: 4,
  thumbSize: 14,
  previewWidth: 148,
  step: 1,
  preview: true,
  time: true,
  snap: false,
  disabled: false,
} satisfies ChapterRailProps;

export const meta = docs(
  "Scrub a chaptered timeline with thumbnail previews.",
  example(slug, defaults),
  [
    [
      "chapters",
      "{start:number; title:string; src:string}[]",
      "Ordered by start time in seconds, beginning at zero.",
    ],
    ["duration", "number", "Total seconds."],
    ["defaultValue", "number", "Initial time in seconds.", "0"],
    ["value", "number", "Controlled playhead time."],
    ["onChange", "(seconds:number) => void", "Called on seek."],
    ["accent", "string", "Played.", "#00e5df"],
    ["surface", "string", "Surface.", "#000000"],
    ["ink", "string", "Text.", "#fafafa"],
    ["height", "number", "Rail height (2–15px).", "7"],
    ["gap", "number", "Gap (0–10px).", "4"],
    ["thumbSize", "number", "Playhead (6–24px).", "14"],
    ["previewWidth", "number", "Preview width (90–210px).", "148"],
    ["step", "number", "Seek step (1–15s).", "1"],
    ["preview", "boolean", "Thumbnails.", "true"],
    ["time", "boolean", "Timestamps.", "true"],
    ["snap", "boolean", "Snap to chapter.", "false"],
    ["disabled", "boolean", "Disabled.", "false"],
  ],
  [],
);
export default function Demo({ compact = false }: { compact?: boolean }) {
  const [props, set] = useState<ChapterRailProps>(defaults);
  usePlaygroundCode(compact ? null : example(slug, props));
  return (
    <Stage
      compact={compact}
      hint="Drag to seek, or use the arrow keys to move by a step."
      controls={
        <Settings
          values={props}
          change={set}
          fields={{
            accent: ["Played"],
            surface: ["Surface"],
            ink: ["Text"],
            height: ["Rail height", 2, 15, 1, "px"],
            gap: ["Gap", 0, 10, 1, "px"],
            thumbSize: ["Playhead", 6, 24, 1, "px"],
            previewWidth: ["Preview width", 90, 210, 1, "px"],
            step: ["Seek step", 1, 15, 1, "s"],
            preview: ["Thumbnails"],
            time: ["Timestamps"],
            snap: ["Snap to chapter"],
            disabled: ["Disabled"],
          }}
        />
      }
    >
      <ChapterRail {...props} />
    </Stage>
  );
}
