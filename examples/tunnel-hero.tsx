"use client";
import { TunnelHero } from "@/components/kleos/tunnel-hero";
import { ArtStudy, studyMeta } from "./art-study";
const config = {
  name: "TunnelHero",
  slug: "tunnel-hero",
  description:
    "A studio introduction with two calls to action and a draggable tunnel of work.",
  effect: "fold",
  speed: 0.32,
  background: "#f2f0ea",
} as const;
export const meta = studyMeta(config);
export default function Demo({ compact = false }: { compact?: boolean }) {
  return (
    <ArtStudy
      config={config}
      compact={compact}
      render={(props) => <TunnelHero {...props} />}
    />
  );
}
