"use client";
import { useState } from "react";
import {
  ActivityRibbon,
  type ActivityRibbonProps,
} from "@/components/kleos/activity-ribbon";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, docs, example, Settings } from "./playground-kit";
const slug = "activity-ribbon";
const defaults = {
  data: [
    { value: 1800, label: "Jun 1" },
    { value: 2507, label: "Jun 2" },
    { value: 2214, label: "Jun 3" },
    { value: 2821, label: "Jun 4" },
    { value: 3328, label: "Jun 5" },
    { value: 2535, label: "Jun 6" },
    { value: 3142, label: "Jun 7" },
    { value: 4149, label: "Jun 8" },
    { value: 4456, label: "Jun 9" },
    { value: 4063, label: "Jun 10" },
    { value: 5470, label: "Jun 11" },
    { value: 4977, label: "Jun 12" },
    { value: 3184, label: "Jun 13" },
    { value: 3891, label: "Jun 14" },
    { value: 4498, label: "Jun 15" },
    { value: 4005, label: "Jun 16" },
    { value: 5112, label: "Jun 17" },
    { value: 6419, label: "Jun 18" },
    { value: 5826, label: "Jun 19" },
    { value: 6533, label: "Jun 20" },
    { value: 6740, label: "Jun 21" },
    { value: 5447, label: "Jun 22" },
    { value: 4954, label: "Jun 23" },
    { value: 5661, label: "Jun 24" },
    { value: 5168, label: "Jun 25" },
    { value: 6475, label: "Jun 26" },
    { value: 7582, label: "Jun 27" },
    { value: 6989, label: "Jun 28" },
    { value: 7996, label: "Jun 29" },
    { value: 8503, label: "Jun 30" },
  ],
  label: "Token usage",
  unit: "tokens",
  color: "#0070f3",
  width: 388,
  height: 115,
  stroke: 2.25,
  rounded: true,
  grid: true,
  delta: true,
  range: true,
} satisfies ActivityRibbonProps;

export const meta = docs(
  "Scrub a time series and compare each reading with its predecessor.",
  example(slug, defaults),
  [
    ["data", "ActivityPoint[]", "Chronological labels and numeric readings."],
    ["index", "number", "Controlled point index."],
    ["defaultIndex", "number", "Initially selected point.", "Last point"],
    [
      "onIndexChange",
      "(index:number, point:ActivityPoint) => void",
      "Reports the selected reading.",
    ],
    ["label", "string", "Label.", "Token usage"],
    ["unit", "string", "Unit.", "tokens"],
    ["color", "string", "Color.", "#0070f3"],
    ["width", "number", "Width (280–510px).", "388"],
    ["height", "number", "Height (68–210px).", "115"],
    ["stroke", "number", "Stroke (1–5px).", "2.25"],
    ["rounded", "boolean", "Smooth curve.", "true"],
    ["grid", "boolean", "Grid lines.", "true"],
    ["delta", "boolean", "Show delta.", "true"],
    ["range", "boolean", "Date labels.", "true"],
  ],
  ["geist", "lucide-react"],
);
export default function Demo({ compact = false }: { compact?: boolean }) {
  const [props, set] = useState<ActivityRibbonProps>(defaults);
  usePlaygroundCode(compact ? null : example(slug, props));
  return (
    <Stage
      compact={compact}
      hint="Move across the chart or focus it and use the arrow keys."
      controls={
        <Settings
          values={props}
          change={set}
          fields={{
            label: ["Label"],
            unit: ["Unit"],
            color: ["Color"],
            width: ["Width", 280, 510, 2, "px"],
            height: ["Height", 68, 210, 1, "px"],
            stroke: ["Stroke", 1, 5, 0.25, "px"],
            rounded: ["Smooth curve"],
            grid: ["Grid lines"],
            delta: ["Show delta"],
            range: ["Date labels"],
          }}
        />
      }
    >
      <ActivityRibbon {...props} height={compact ? 80 : props.height} />
    </Stage>
  );
}
