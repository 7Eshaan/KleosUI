"use client";
import { useState } from "react";
import {
  BranchedMenu,
  type BranchedMenuProps,
} from "@/components/kleos/branched-menu";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, docs, example, Settings } from "./playground-kit";
const slug = "branched-menu";
const defaults = {
  items: [
    {
      label: "Foundations",
      children: [
        { label: "Introduction", value: "intro", icon: "book" },
        { label: "Colors", value: "colors", icon: "palette" },
        { label: "Typography", value: "type", icon: "type" },
        { label: "Materials", value: "materials", icon: "layers" },
      ],
    },
    {
      label: "Components",
      children: [
        { label: "Button", value: "button", icon: "box" },
        { label: "Notification", value: "notification", icon: "bell" },
      ],
    },
  ],
  defaultActive: "colors",
  lines: "#858585",
  width: 248,
  rowHeight: 34,
  indent: 40,
  trunk: 13,
  radius: 8,
  lineWidth: 1.5,
  fontSize: 14,
  draw: 400,
  fold: 300,
} satisfies BranchedMenuProps;

export const meta = docs(
  "Navigate grouped links along animated branches.",
  example(slug, defaults),
  [
    [
      "items",
      "{label:string; children:BranchItem[]}[]",
      "Grouped destinations with labels, values and optional icons or links.",
    ],
    ["defaultActive", "string", "Initial destination value."],
    ["defaultOpen", "number[]", "Initially expanded group indices.", "[0]"],
    ["onSelect", "(value:string) => void", "Reports the chosen destination."],
    ["accent", "string", "Accent.", "currentColor"],
    ["lines", "string", "Branches.", "#858585"],
    ["width", "number", "Width (220–380px).", "248"],
    ["rowHeight", "number", "Row height (30–48px).", "34"],
    ["indent", "number", "Indent (32–64px).", "40"],
    ["trunk", "number", "Trunk offset (8–22px).", "13"],
    ["radius", "number", "Radius (0–16px).", "8"],
    ["lineWidth", "number", "Line width (0.5–4px).", "1.5"],
    ["fontSize", "number", "Text size (12–17px).", "14"],
    ["draw", "number", "Draw (0–800ms).", "400"],
    ["fold", "number", "Fold (0–800ms).", "300"],
  ],
  ["geist", "lucide-react", "motion"],
);
export default function Demo({ compact = false }: { compact?: boolean }) {
  const [props, set] = useState<BranchedMenuProps>(defaults);
  usePlaygroundCode(compact ? null : example(slug, props));
  return (
    <Stage
      compact={compact}
      hint="Expand a group and select a page to trace its path."
      controls={
        <Settings
          values={props}
          change={set}
          fields={{
            lines: ["Branches"],
            width: ["Width", 220, 380, 2, "px"],
            rowHeight: ["Row height", 30, 48, 1, "px"],
            indent: ["Indent", 32, 64, 1, "px"],
            trunk: ["Trunk offset", 8, 22, 1, "px"],
            radius: ["Radius", 0, 16, 1, "px"],
            lineWidth: ["Line width", 0.5, 4, 0.5, "px"],
            fontSize: ["Text size", 12, 17, 1, "px"],
            draw: ["Draw", 0, 800, 10, "ms"],
            fold: ["Fold", 0, 800, 10, "ms"],
          }}
        />
      }
    >
      <BranchedMenu {...props} rowHeight={compact ? 28 : props.rowHeight} />
    </Stage>
  );
}
