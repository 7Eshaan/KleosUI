"use client";
import { useState } from "react";
import {
  ContextMeter,
  type ContextMeterProps,
} from "@/components/kleos/context-meter";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, docs, example, Settings, ColorField } from "./playground-kit";
const slug = "context-meter";
const defaults = {
  items: [
    { label: "Messages", tokens: 38600, color: "#0070f3" },
    { label: "Files", tokens: 23600, color: "#8e4ec6" },
    { label: "Tools", tokens: 13520, color: "#f5a623" },
    { label: "System", tokens: 6200, color: "#12a594" },
  ],
  limit: 128000,
  title: "Context window",
  segments: 48,
  defaultOpen: false,
  showRemaining: true,
  duration: 340,
  width: 320,
  radius: 14,
} satisfies ContextMeterProps;

export const meta = docs(
  "Inspect the token budget of a conversation by category.",
  example(slug, defaults),
  [
    [
      "items",
      "{label:string; tokens:number; color:string}[]",
      "Token count and dial color for each category.",
    ],
    ["onOpenChange", "(open:boolean) => void", "Reports expansion changes."],
    ["limit", "number", "Token limit (32000–256000).", "128000"],
    ["title", "string", "Title.", "Context window"],
    ["segments", "number", "Ticks (24–96).", "48"],
    ["defaultOpen", "boolean", "Start open.", "false"],
    ["showRemaining", "boolean", "Available tokens.", "true"],
    ["duration", "number", "Transition (0–800ms).", "340"],
    ["width", "number", "Panel width (290–410px).", "320"],
    ["radius", "number", "Corners (0–28px).", "14"],
  ],
  ["geist", "lucide-react"],
);
export default function Demo({ compact = false }: { compact?: boolean }) {
  const [props, set] = useState<ContextMeterProps>(defaults);
  usePlaygroundCode(compact ? null : example(slug, props));
  return (
    <Stage
      compact={compact}
      hint="Open the meter and focus a category to isolate its ticks."
      controls={
        <>
          <Settings
            values={props}
            change={set}
            fields={{
              limit: ["Token limit", 32000, 256000, 1000],
              title: ["Title"],
              segments: ["Ticks", 24, 96, 1],
              defaultOpen: ["Start open"],
              showRemaining: ["Available tokens"],
              duration: ["Transition", 0, 800, 10, "ms"],
              width: ["Panel width", 290, 410, 5, "px"],
              radius: ["Corners", 0, 28, 1, "px"],
            }}
          />
          {props.items.map((item, i) => (
            <ColorField
              key={item.label}
              label={item.label}
              value={item.color}
              onChange={(color) =>
                set({
                  ...props,
                  items: props.items.map((it, j) =>
                    j === i ? { ...it, color } : it,
                  ),
                })
              }
            />
          ))}
        </>
      }
    >
      <ContextMeter {...props} key={String(props.defaultOpen)} />
    </Stage>
  );
}
