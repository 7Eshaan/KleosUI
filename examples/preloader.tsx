"use client";
import { useState } from "react";
import { Preloader, type PreloaderProps } from "@/components/kleos/preloader";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, Settings, docs, example } from "./playground-kit";
const slug = "preloader";
const defaults = {
  duration: 1500,
  exitDuration: 660,
  columns: 10,
  variant: "stairs",
  text: "Loading",
  background: "#22d3ee",
  color: "#041014",
  reverse: false,
} satisfies PreloaderProps;
function snippet(props: PreloaderProps) {
  return example(slug, props, {
    children: `      <img
        alt="Mountain peaks"
        src="https://kleosui.vercel.app/images/kleos/peaks.webp"
        style={{ display: "block", width: "100%", height: 400, objectFit: "cover" }}
      />`,
  });
}
export const meta = docs(
  "Uncover content with staggered panels, a curtain or an iris.",
  snippet(defaults),
  [
    [
      "children",
      "ReactNode",
      "Content underneath the cover. Its dimensions set the stage size.",
    ],
    [
      "loading",
      "boolean",
      "When supplied, keep the cover until false. Omit for a timed reveal.",
    ],
    ["onComplete", "() => void", "Called at the end of the reveal."],
    ["duration", "number", "Loading time (300–4000ms).", "1500"],
    ["exitDuration", "number", "Exit duration (200–2000ms).", "660"],
    ["columns", "number", "Stair count (2–24).", "10"],
    [
      "variant",
      '"stairs" | "curtain" | "circle" | "slide" | "percentage"',
      "Reveal.",
      "stairs",
    ],
    ["text", "string", "Loading text.", "Loading"],
    ["background", "string", "Cover color in #RRGGBB format.", "#22d3ee"],
    ["color", "string", "Text color in #RRGGBB format.", "#041014"],
    [
      "reverse",
      "boolean",
      "Reverse the direction of the stair or slide transition.",
      "false",
    ],
  ],
  [],
);
export default function Demo({ compact = false }: { compact?: boolean }) {
  const [props, set] = useState<PreloaderProps>(defaults);
  const [replay, setReplay] = useState(0);
  usePlaygroundCode(compact ? null : snippet(props));
  return (
    <Stage
      compact={compact}
      hint="Replay the reveal to compare timing and transitions."
      width={800}
      compactWidth={420}
      controls={
        <Settings
          values={props}
          fields={{
            duration: ["Loading time", 300, 4000, 100, "ms"],
            exitDuration: ["Exit duration", 200, 2000, 20, "ms"],
            columns: ["Stair count", 2, 24, 1],
            variant: [
              "Reveal",
              ["stairs", "curtain", "circle", "slide", "percentage"],
            ],
            text: ["Loading text"],
            background: ["Cover"],
            color: ["Text"],
            reverse: ["Reverse"],
          }}
          change={set}
        />
      }
    >
      <div
        className="w-full overflow-hidden rounded-2xl"
        onPointerEnter={() => {
          if (compact) setReplay((n) => n + 1);
        }}
      >
        <Preloader key={JSON.stringify(props) + replay} {...props}>
          <div
            className="relative grid place-items-center bg-black text-white"
            style={{ height: compact ? 220 : 400 }}
          >
            <img
              alt=""
              src="/images/kleos/peaks.webp"
              className="absolute inset-0 h-full w-full object-cover opacity-65"
            />
            {!compact && (
              <button
                type="button"
                className="relative cursor-pointer rounded-full border border-white/60 bg-black/45 px-5 py-2.5 text-sm backdrop-blur-md"
                onClick={() => setReplay((n) => n + 1)}
              >
                Replay
              </button>
            )}
          </div>
        </Preloader>
      </div>
    </Stage>
  );
}
