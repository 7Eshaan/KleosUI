"use client";

import { useState } from "react";
import { DustReveal } from "@/components/kleos/dust-reveal";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, docs, ColorField, Field, Range } from "./playground-kit";
const defaults = {
  text: "the lighthouse keeper",
  color: "#818181",
  density: 1,
  label: "Reveal the culprit",
};
function snippet(props: typeof defaults) {
  return `"use client";

import { DustReveal } from "@/components/kleos/dust-reveal";

export default function Example() {
  return (
    <p className="text-center font-serif text-2xl leading-snug tracking-tight sm:text-3xl">
      The last witness was{" "}
      <DustReveal
        text={${JSON.stringify(props.text)}}
        color={${JSON.stringify(props.color)}}
        density={${props.density}}
        label={${JSON.stringify(props.label)}}
      />.
    </p>
  );
}`;
}

export const meta = docs(
  "Let readers opt into a spoiler. Activate the hidden phrase to clear the particles and press again to cover it. Reduced motion toggles instantly. This is a visual effect for non-sensitive text.",
  snippet(defaults),
  [
    ["text", "string", "Phrase to cover."],
    ["label", "string", "Accessible name when hidden.", "Reveal text"],
    ["color", "string", "Dust color.", "currentColor"],
    ["density", "number", "Particle density multiplier.", "1"],
    ["revealed", "boolean", "Controlled visibility."],
    ["onChange", "(shown: boolean) => void", "Requests a visibility change."],
  ],
  [],
);

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [props, setProps] = useState(defaults);

  usePlaygroundCode(compact ? null : snippet(props));
  return (
    <Stage
      compact={compact}
      hint="Click the hidden phrase or press Space to reveal it."
      controls={
        <>
          <Field
            label="Hidden phrase"
            value={props.text}
            onChange={(v) => setProps({ ...props, text: v })}
          />
          <ColorField
            label="Dust"
            value={props.color}
            onChange={(v) => setProps({ ...props, color: v })}
          />
          <Range
            label="Density"
            value={props.density}
            onChange={(v) => setProps({ ...props, density: v })}
            min={0.2}
            max={2}
            step={0.05}
          />
        </>
      }
    >
      <p className="text-center font-serif text-2xl leading-snug tracking-tight sm:text-3xl">
        The last witness was <DustReveal {...props} />.
      </p>
    </Stage>
  );
}
