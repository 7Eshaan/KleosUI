"use client";

import { useState } from "react";
import { TraceWaterfall } from "@/components/kleos/trace-waterfall";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, docs, example, ColorField, Field } from "./playground-kit";

const slug = "trace-waterfall";
const defaults = {
  title: "Deploy preview",
  spans: [
    { label: "Checkout", start: 0, duration: 310, detail: "Fetched main" },
    {
      label: "Packages",
      start: 310,
      duration: 540,
      color: "#9b75dc",
      detail: "Cache restored",
    },
    {
      label: "Types",
      start: 850,
      duration: 480,
      color: "#e29140",
      detail: "Type check passed",
    },
    { label: "Build", start: 850, duration: 1130, detail: "Compiled 47 pages" },
    {
      label: "Publish",
      start: 1980,
      duration: 420,
      color: "#29ad85",
      detail: "Published to edge",
    },
  ],
  accent: "#477bed",
};
export const meta = docs(
  "Inspect overlapping spans on one time scale. Move across the timeline to isolate simultaneous work, or use Up and Down to select a row. Reduced motion skips the entrance.",
  example(slug, defaults),
  [
    ["title", "string", "Name of the run."],
    [
      "spans",
      "TraceSpan[]",
      "Each row takes label, start and duration in milliseconds, plus optional detail and color.",
    ],
    ["accent", "string", "Default span fill.", "#466ce5"],
    ["onSelect", "(index: number) => void", "Called when selection changes."],
  ],
  ["motion"],
);

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [props, setProps] = useState(defaults);

  usePlaygroundCode(compact ? null : example(slug, props));
  return (
    <Stage
      compact={compact}
      hint="Scrub the bars to see concurrent work. Select a row for details."
      width={580}
      compactWidth={293}
      controls={
        <>
          <Field
            label="Run name"
            value={props.title}
            onChange={(v) => setProps({ ...props, title: v })}
          />
          <ColorField
            label="Default span"
            value={props.accent}
            onChange={(v) => setProps({ ...props, accent: v })}
          />
        </>
      }
    >
      <TraceWaterfall {...props} />
    </Stage>
  );
}
