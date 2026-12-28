"use client";
import { TunnelFoldSlider } from "@/components/kleos/tunnel-fold-slider";
import { ArtStudy, studyMeta } from "./art-study";
const config = {
  name: "TunnelFoldSlider",
  slug: "tunnel-fold-slider",
  description:
    "A looping gallery that bends toward the viewer and stretches into color at its edges.",
  effect: "fold",
  speed: 0.48,
  background: "#000000",
} as const;
export const meta = studyMeta(config);
export default function Demo({ compact = false }: { compact?: boolean }) {
  return (
    <ArtStudy
      config={config}
      compact={compact}
      render={(props) => <TunnelFoldSlider {...props} />}
    />
  );
}
