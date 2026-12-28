"use client";
import { SpiralFlux } from "@/components/kleos/spiral-flux";
import { ArtStudy, studyMeta } from "./art-study";
const config = {
  name: "SpiralFlux",
  slug: "spiral-flux",
  description:
    "Spin a continuous helix of photographs by scrolling, dragging or using the arrow keys.",
  effect: "pitch",
  speed: 0,
  background: "#000000",
} as const;
export const meta = studyMeta(config);
export default function Demo({ compact = false }: { compact?: boolean }) {
  return (
    <ArtStudy
      config={config}
      compact={compact}
      render={(props) => <SpiralFlux {...props} followPageScroll={compact} />}
    />
  );
}
