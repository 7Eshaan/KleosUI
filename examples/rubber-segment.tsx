"use client";
import { useState } from "react";
import {
  RubberSegment,
  type RubberSegmentProps,
} from "@/components/kleos/rubber-segment";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, docs, example, Settings } from "./playground-kit";
const slug = "rubber-segment";
const defaults = {
  items: ["Day", "Week", "Month", "Year"],
  defaultValue: "Week",
  track: "#202023",
  thumb: "#fafafa",
  ink: "#d4d4d8",
  activeInk: "#111111",
  size: "Medium",
  radius: 13,
  inset: 4,
  equal: true,
  stretch: 100,
  squash: 3,
  speed: 1,
  glide: 75,
  draggable: true,
  disabled: false,
} satisfies RubberSegmentProps;

export const meta = docs(
  "Switch views with an elastic, draggable indicator.",
  example(slug, defaults),
  [
    ["items", "string[]", "Unique option labels."],
    ["value", "string", "Controlled option."],
    ["defaultValue", "string", "Initially selected label.", "First option"],
    [
      "onChange",
      "(value:string,index:number) => void",
      "Reports the selected option.",
    ],
    ["track", "string", "Track.", "#202023"],
    ["thumb", "string", "Thumb.", "#fafafa"],
    ["ink", "string", "Text.", "#d4d4d8"],
    ["activeInk", "string", "Active text.", "#111111"],
    ["size", '"Small" | "Medium" | "Large"', "Size.", "Medium"],
    ["radius", "number", "Radius (0–28px).", "13"],
    ["inset", "number", "Inset (0–10px).", "4"],
    ["equal", "boolean", "Equal widths.", "true"],
    ["stretch", "number", "Stretch (0–160%).", "100"],
    ["squash", "number", "Squash (0–10px).", "3"],
    ["speed", "number", "Speed (0.3–2×).", "1"],
    ["glide", "number", "Glide (0–150).", "75"],
    ["draggable", "boolean", "Draggable.", "true"],
    ["disabled", "boolean", "Disabled.", "false"],
  ],
  ["motion"],
);
export default function Demo({ compact = false }: { compact?: boolean }) {
  const [props, set] = useState<RubberSegmentProps>(defaults);
  usePlaygroundCode(compact ? null : example(slug, props));
  return (
    <Stage
      compact={compact}
      hint="Drag across the options or move with the arrow keys."
      controls={
        <>
          <label>
            Items
            <select
              value={props.items.join(" / ")}
              onChange={(e) => {
                const items = e.target.value.split(" / ");
                set({ ...props, items, defaultValue: items[1] });
              }}
            >
              {[
                "Day / Week / Month / Year",
                "List / Grid",
                "Design / Code / Preview",
              ].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <Settings
            values={props}
            change={set}
            fields={{
              track: ["Track"],
              thumb: ["Thumb"],
              ink: ["Text"],
              activeInk: ["Active text"],
              size: ["Size", ["Small", "Medium", "Large"]],
              radius: ["Radius", 0, 28, 1, "px"],
              inset: ["Inset", 0, 10, 1, "px"],
              equal: ["Equal widths"],
              stretch: ["Stretch", 0, 160, 1, "%"],
              squash: ["Squash", 0, 10, 1, "px"],
              speed: ["Speed", 0.3, 2, 0.1, "×"],
              glide: ["Glide", 0, 150, 1],
              draggable: ["Draggable"],
              disabled: ["Disabled"],
            }}
          />
        </>
      }
    >
      <RubberSegment key={props.items.join()} {...props} />
    </Stage>
  );
}
