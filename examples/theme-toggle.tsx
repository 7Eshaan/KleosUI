"use client";

import { useState } from "react";
import { ThemeToggle } from "@/components/site/theme-toggle";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, Settings, docs, example } from "./playground-kit";

const slug = "theme-toggle";
const defaults = { iconSize: 32, size: 56, duration: 900 };

export const meta = docs(
  "Switch between light and dark with a soft radial sweep.",
  example(slug, defaults),
  [
    ["iconSize", "number", "Sun and moon size in pixels.", "17"],
    ["size", "number", "Button size in pixels.", "28"],
    [
      "duration",
      "number",
      "Sweep duration in milliseconds. Set to zero for an instant switch.",
      "900",
    ],
    [
      "theme",
      '"light" | "dark"',
      "Pass the current mode to use your own theme provider. Otherwise the toggle manages the dark class on <html> and saves the choice in localStorage under theme.",
    ],
    [
      "onThemeChange",
      "(theme: 'light' | 'dark') => void",
      "Apply the next theme in your provider during the sweep.",
    ],
  ],
  [],
);

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [props, set] = useState(defaults);
  usePlaygroundCode(compact ? null : example(slug, props));

  return (
    <Stage
      compact={compact}
      hint="Switch the site theme with a click, Enter or Space."
      controls={
        <Settings
          values={props}
          fields={{
            iconSize: ["Icon size", 14, 40, 1, "px"],
            size: ["Button size", 44, 80, 2, "px"],
            duration: ["Sweep duration", 0, 1800, 50, "ms"],
          }}
          change={set}
        />
      }
    >
      <ThemeToggle {...props} />
    </Stage>
  );
}
