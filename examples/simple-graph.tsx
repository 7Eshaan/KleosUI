"use client";
import { useState } from "react";
import {
  SimpleGraph,
  type SimpleGraphProps,
} from "@/components/kleos/simple-graph";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, Settings, docs, example } from "./playground-kit";
const slug = "simple-graph";
const defaults = {
  data: [
    { value: 42, label: "Jan" },
    { value: 29, label: "Feb" },
    { value: 53, label: "Mar" },
    { value: 48, label: "Apr" },
    { value: 66, label: "May" },
    { value: 83, label: "Jun" },
  ],
  stroke: 3,
  dotSize: 8,
  fill: 0.18,
  duration: 1.4,
  color: "#00bfd8",
  grid: true,
  curved: true,
  labels: true,
  percent: true,
} satisfies SimpleGraphProps;
const snippet = (props: SimpleGraphProps) => example(slug, props);
export const meta = docs(
  "Trace a series and inspect the change between adjacent readings.",
  snippet(defaults),
  [
    [
      "data",
      "SimpleGraphProps['data']",
      "A numeric value and optional label per sample. Non-finite values are skipped.",
    ],
    [
      "onChange",
      "(index: number) => void",
      "Selected sample among finite values.",
    ],
    ["height", "number", "Stage height in pixels.", "360"],
    ["stroke", "number", "Stroke width (1–7px).", "3"],
    ["dotSize", "number", "Point radius (3–12px).", "8"],
    ["fill", "number", "Fill opacity (0–0.65).", "0.18"],
    ["duration", "number", "Draw duration (0.2–3s).", "1.4"],
    ["color", "string", "Line and points color in #RRGGBB format.", "#00bfd8"],
    ["grid", "boolean", "Grid.", "true"],
    ["curved", "boolean", "Curved line.", "true"],
    ["labels", "boolean", "Labels.", "true"],
    [
      "percent",
      "boolean",
      "Compare with the previous nonzero reading. Show the raw value when no comparison is possible.",
      "true",
    ],
  ],
  ["motion"],
);
export default function Demo({ compact = false }: { compact?: boolean }) {
  const [props, set] = useState<SimpleGraphProps>(defaults);

  usePlaygroundCode(compact ? null : snippet(props));
  return (
    <Stage
      compact={compact}
      hint="Move across the line, tap a point or use the arrow keys."
      width={820}
      compactWidth={460}
      controls={
        <Settings
          values={props}
          fields={{
            stroke: ["Stroke width", 1, 7, 0.5, "px"],
            dotSize: ["Point radius", 3, 12, 1, "px"],
            fill: ["Fill opacity", 0, 0.65, 0.01],
            duration: ["Draw duration", 0.2, 3, 0.1, "s"],
            color: ["Line and points"],
            grid: ["Grid"],
            curved: ["Curved line"],
            labels: ["Labels"],
            percent: ["Percentage change"],
          }}
          change={set}
        />
      }
    >
      <SimpleGraph {...props} height={compact ? 210 : undefined} />
    </Stage>
  );
}
