"use client";

import { useState } from "react";
import { PhotoFolder } from "@/components/kleos/photo-folder";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, docs, example, ColorField, Field } from "./playground-kit";

const slug = "photo-folder";
const defaults = {
  title: "Field notes",
  photos: [
    { src: "/images/kleos/crane.webp", alt: "Red-crowned crane" },
    { src: "/images/kleos/surfer.webp", alt: "Reef break" },
    { src: "/images/kleos/train.webp", alt: "Fuji line" },
  ],
  color: "#efbd66",
  defaultOpen: true,
};
export const meta = docs(
  "Open a paper folder and fan out a small set of prints. Use the arrow keys to browse and Escape to return. The fan snaps into place with reduced motion.",
  example(slug, defaults),
  [
    ["title", "string", "Folder label."],
    [
      "photos",
      "{ src: string; alt: string }[]",
      "Supply two to five photographs and their captions.",
    ],
    ["color", "string", "Folder stock.", "#f5be59"],
    [
      "defaultOpen",
      "boolean",
      "Start with the photographs spread out.",
      "false",
    ],
    [
      "onSelect",
      "(index: number) => void",
      "Called when a print is opened or changed.",
    ],
  ],
  ["motion"],
);

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [props, setProps] = useState(defaults);

  usePlaygroundCode(compact ? null : example(slug, props));
  return (
    <Stage
      compact={compact}
      hint="Tap the folder to fold it shut. Select a print to inspect it."
      compactWidth={250}
      controls={
        <>
          <Field
            label="Folder name"
            value={props.title}
            onChange={(v) => setProps({ ...props, title: v })}
          />
          <ColorField
            label="Folder stock"
            value={props.color}
            onChange={(v) => setProps({ ...props, color: v })}
          />
        </>
      }
    >
      <PhotoFolder {...props} />
    </Stage>
  );
}
