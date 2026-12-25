"use client";

import type { ComponentType } from "react";
import type { ComponentMeta, ComponentSlug } from "@/lib/catalog";
import { DemoErrorBoundary } from "./demo-error-boundary";

import ImageAccordionDemo, {
  meta as imageAccordionMeta,
} from "@/examples/image-accordion";
import LiquidToggleDemo, {
  meta as liquidToggleMeta,
} from "@/examples/liquid-toggle";
import CardSwapDemo, { meta as cardSwapMeta } from "@/examples/card-swap";
import ChromaticTextDemo, {
  meta as chromaticTextMeta,
} from "@/examples/chromatic-text";
import HuddleDemo, { meta as huddleMeta } from "@/examples/huddle";
import SlideToConfirmDemo, {
  meta as slideToConfirmMeta,
} from "@/examples/slide-to-confirm";
import BeforeAfterDemo, {
  meta as beforeAfterMeta,
} from "@/examples/before-after";
import LoaderDemo, { meta as loaderMeta } from "@/examples/loader";
import AspectRatioDemo, {
  meta as aspectRatioMeta,
} from "@/examples/aspect-ratio";
import TabsDemo, { meta as tabsMeta } from "@/examples/tabs";
import CheckboxDemo, { meta as checkboxMeta } from "@/examples/checkbox";
import MorphModalDemo, { meta as morphModalMeta } from "@/examples/morph-modal";
import TooltipDemo, { meta as tooltipMeta } from "@/examples/tooltip";
import TextRevealDemo, { meta as textRevealMeta } from "@/examples/text-reveal";

export type DemoComponent = ComponentType<{ compact?: boolean }>;

export const COMPONENT_DEMOS: Record<ComponentSlug, DemoComponent> = {
  "image-accordion": ImageAccordionDemo,
  "liquid-toggle": LiquidToggleDemo,
  "card-swap": CardSwapDemo,
  "chromatic-text": ChromaticTextDemo,
  huddle: HuddleDemo,
  "slide-to-confirm": SlideToConfirmDemo,
  "before-after": BeforeAfterDemo,
  loader: LoaderDemo,
  "aspect-ratio": AspectRatioDemo,
  tabs: TabsDemo,
  checkbox: CheckboxDemo,
  "morph-modal": MorphModalDemo,
  tooltip: TooltipDemo,
  "text-reveal": TextRevealDemo,
};

export const CLIENT_COMPONENT_META: Record<ComponentSlug, ComponentMeta> = {
  "image-accordion": imageAccordionMeta,
  "liquid-toggle": liquidToggleMeta,
  "card-swap": cardSwapMeta,
  "chromatic-text": chromaticTextMeta,
  huddle: huddleMeta,
  "slide-to-confirm": slideToConfirmMeta,
  "before-after": beforeAfterMeta,
  loader: loaderMeta,
  "aspect-ratio": aspectRatioMeta,
  tabs: tabsMeta,
  checkbox: checkboxMeta,
  "morph-modal": morphModalMeta,
  tooltip: tooltipMeta,
  "text-reveal": textRevealMeta,
};

export function LiveComponentDemo({
  slug,
  compact = false,
}: {
  slug: ComponentSlug;
  compact?: boolean;
}) {
  const Demo = COMPONENT_DEMOS[slug];
  return (
    <DemoErrorBoundary fallbackLabel={slug}>
      <Demo compact={compact} />
    </DemoErrorBoundary>
  );
}
