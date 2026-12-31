"use client";
import { useState } from "react";
import { Globe, type GlobeProps } from "@/components/kleos/globe";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, Settings, docs, example } from "./playground-kit";
const slug = "globe";
const defaults = {
  markers: [
    { label: "New York", lat: 40.71, lng: -74 },
    { label: "London", lat: 51.51, lng: -0.12 },
    { label: "Mumbai", lat: 19.08, lng: 72.88 },
    { label: "Tokyo", lat: 35.68, lng: 139.7 },
    { label: "Sydney", lat: -33.87, lng: 151.21 },
    { label: "San Francisco", lat: 37.77, lng: -122.42 },
    { label: "São Paulo", lat: -23.55, lng: -46.63 },
    { label: "Lagos", lat: 6.52, lng: 3.38 },
  ],
  routes: [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [3, 5],
    [0, 5],
    [0, 6],
    [7, 1],
    [7, 2],
  ],
  rotation: 6,
  tilt: 18,
  density: 24000,
  arcHeight: 0.25,
  color: "#22d3ee",
  dots: "#b7edf5",
  sphere: "#081721",
  labels: true,
  pulse: true,
  paused: false,
} satisfies GlobeProps;
const snippet = (props: GlobeProps) => example(slug, props);
export const meta = docs(
  "Spin a dotted globe and follow pulses along routes between cities.",
  snippet(defaults),
  [
    [
      "markers",
      "GlobeProps['markers']",
      "Points with lat, lng and optional label.",
      "[]",
    ],
    ["routes", "[number, number][]", "Pairs of marker indices.", "[]"],
    ["rotation", "number", "Rotation (-24–24°/s).", "6"],
    ["tilt", "number", "Tilt (-60–60°).", "18"],
    ["density", "number", "Number of samples across the globe.", "24000"],
    ["arcHeight", "number", "Arc height (0–0.6).", "0.25"],
    [
      "color",
      "string",
      "Routes and markers color in #RRGGBB format.",
      "#22d3ee",
    ],
    ["dots", "string", "Land color in #RRGGBB format.", "#b7edf5"],
    ["sphere", "string", "Ocean color in #RRGGBB format.", "#081721"],
    ["labels", "boolean", "City labels.", "true"],
    ["pulse", "boolean", "Route pulses.", "true"],
    [
      "paused",
      "boolean",
      "Freeze the animation. Reduced motion also disables playback.",
      "false",
    ],
  ],
  ["cobe"],
);
export default function Demo({ compact = false }: { compact?: boolean }) {
  const [props, set] = useState<GlobeProps>(defaults);

  usePlaygroundCode(compact ? null : snippet(props));
  return (
    <Stage
      compact={compact}
      hint="Drag to rotate the globe or focus it and use the arrow keys."
      width={540}
      compactWidth={245}
      controls={
        <Settings
          values={props}
          fields={{
            rotation: ["Rotation", -24, 24, 1, "°/s"],
            tilt: ["Tilt", -60, 60, 1, "°"],
            density: ["Map samples", 6000, 48000, 1000],
            arcHeight: ["Arc height", 0, 0.6, 0.01],
            color: ["Routes and markers"],
            dots: ["Land"],
            sphere: ["Ocean"],
            labels: ["City labels"],
            pulse: ["Route pulses"],
            paused: ["Paused"],
          }}
          change={set}
        />
      }
    >
      <Globe {...props} labels={!compact && props.labels} />
    </Stage>
  );
}
