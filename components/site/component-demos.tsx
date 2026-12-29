"use client";

import type { ComponentType } from "react";
import type { ComponentMeta, ComponentSlug } from "@/lib/catalog";
import { DemoErrorBoundary } from "./demo-error-boundary";
import { PlaygroundRangeScope } from "./playground-range-scope";

import ChapterRailDemo, {
  meta as ChapterRailMeta,
} from "@/examples/chapter-rail";
import ContextMeterDemo, {
  meta as ContextMeterMeta,
} from "@/examples/context-meter";
import ActivityRibbonDemo, {
  meta as ActivityRibbonMeta,
} from "@/examples/activity-ribbon";
import TrimRangeDemo, { meta as TrimRangeMeta } from "@/examples/trim-range";
import FlexCarouselDemo, {
  meta as FlexCarouselMeta,
} from "@/examples/flex-carousel";
import BranchedMenuDemo, {
  meta as BranchedMenuMeta,
} from "@/examples/branched-menu";
import HoldButtonDemo, { meta as HoldButtonMeta } from "@/examples/hold-button";
import RubberSegmentDemo, {
  meta as RubberSegmentMeta,
} from "@/examples/rubber-segment";
import LaserFlowDemo, { meta as LaserFlowMeta } from "@/examples/laser-flow";
import EndlessBoardDemo, {
  meta as EndlessBoardMeta,
} from "@/examples/endless-board";
import PhotoFolderDemo, {
  meta as PhotoFolderMeta,
} from "@/examples/photo-folder";
import TraceWaterfallDemo, {
  meta as TraceWaterfallMeta,
} from "@/examples/trace-waterfall";
import WaveGalleryDemo, {
  meta as WaveGalleryMeta,
} from "@/examples/wave-gallery";
import DustRevealDemo, { meta as DustRevealMeta } from "@/examples/dust-reveal";
import SpiralFluxDemo, { meta as SpiralFluxMeta } from "@/examples/spiral-flux";
import TunnelFoldSliderDemo, {
  meta as TunnelFoldSliderMeta,
} from "@/examples/tunnel-fold-slider";
import TunnelHeroDemo, { meta as TunnelHeroMeta } from "@/examples/tunnel-hero";
import HeatmapDemo, { meta as heatmapMeta } from "@/examples/heatmap";
import ThinkingOrbsDemo, {
  meta as thinkingOrbsMeta,
} from "@/examples/thinking-orbs";
import VoiceGlowDemo, { meta as voiceGlowMeta } from "@/examples/voice-glow";
import LiquidMetalDemo, {
  meta as liquidMetalMeta,
} from "@/examples/liquid-metal";
import PageSectionNavDemo, {
  meta as pageSectionNavMeta,
} from "@/examples/page-section-nav";
import RibbedLightDemo, {
  meta as ribbedLightMeta,
} from "@/examples/ribbed-light";
import DitherTimerDemo, {
  meta as ditherTimerMeta,
} from "@/examples/dither-timer";
import ThreadChartDemo, {
  meta as threadChartMeta,
} from "@/examples/thread-chart";
import HoverMembersDemo, {
  meta as hoverMembersMeta,
} from "@/examples/hover-members";
import ImageRevealDemo, {
  meta as imageRevealMeta,
} from "@/examples/image-reveal";
import CardStackScrollDemo, {
  meta as cardStackScrollMeta,
} from "@/examples/card-stack-scroll";
import ScrollRevealDemo, {
  meta as scrollRevealMeta,
} from "@/examples/scroll-reveal";
import ExpandingDockDemo, {
  meta as expandingDockMeta,
} from "@/examples/expanding-dock";
import ContributionMapDemo, {
  meta as contributionMapMeta,
} from "@/examples/contribution-map";
import NowPlayingDemo, { meta as nowPlayingMeta } from "@/examples/now-playing";
import AsciiFooterDemo, {
  meta as asciiFooterMeta,
} from "@/examples/ascii-footer";
import TiltCardDemo, { meta as tiltCardMeta } from "@/examples/tilt-card";
import ParticlesDemo, { meta as particlesMeta } from "@/examples/particles";
import SignaturePadDemo, {
  meta as signaturePadMeta,
} from "@/examples/signature-pad";
import ImageAccordionDemo, {
  meta as imageAccordionMeta,
} from "@/examples/image-accordion";
import LiquidToggleDemo, {
  meta as liquidToggleMeta,
} from "@/examples/liquid-toggle";
import CardSwapDemo, { meta as cardSwapMeta } from "@/examples/card-swap";
import RangeHistogramSliderDemo, {
  meta as rangeHistogramSliderMeta,
} from "@/examples/range-histogram-slider";
import ExpandableCardDemo, {
  meta as expandableCardMeta,
} from "@/examples/expandable-card";
import CarouselDemo, { meta as carouselMeta } from "@/examples/carousel";
import ElasticSliderDemo, {
  meta as elasticSliderMeta,
} from "@/examples/elastic-slider";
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
import CheckboxDemo, { meta as checkboxMeta } from "@/examples/checkbox";
import TextRevealDemo, { meta as textRevealMeta } from "@/examples/text-reveal";

export type DemoComponent = ComponentType<{ compact?: boolean }>;

export const COMPONENT_DEMOS: Record<ComponentSlug, DemoComponent> = {
  "chapter-rail": ChapterRailDemo,
  "context-meter": ContextMeterDemo,
  "activity-ribbon": ActivityRibbonDemo,
  "trim-range": TrimRangeDemo,
  "flex-carousel": FlexCarouselDemo,
  "branched-menu": BranchedMenuDemo,
  "hold-button": HoldButtonDemo,
  "rubber-segment": RubberSegmentDemo,
  "laser-flow": LaserFlowDemo,
  "endless-board": EndlessBoardDemo,
  "photo-folder": PhotoFolderDemo,
  "trace-waterfall": TraceWaterfallDemo,
  "wave-gallery": WaveGalleryDemo,
  "dust-reveal": DustRevealDemo,
  "spiral-flux": SpiralFluxDemo,
  "tunnel-fold-slider": TunnelFoldSliderDemo,
  "tunnel-hero": TunnelHeroDemo,
  heatmap: HeatmapDemo,
  "thinking-orbs": ThinkingOrbsDemo,
  "voice-glow": VoiceGlowDemo,
  "liquid-metal": LiquidMetalDemo,
  "page-section-nav": PageSectionNavDemo,
  "ribbed-light": RibbedLightDemo,
  "dither-timer": DitherTimerDemo,
  "thread-chart": ThreadChartDemo,
  "hover-members": HoverMembersDemo,
  "image-reveal": ImageRevealDemo,
  "card-stack-scroll": CardStackScrollDemo,
  "scroll-reveal": ScrollRevealDemo,
  "expanding-dock": ExpandingDockDemo,
  "contribution-map": ContributionMapDemo,
  "now-playing": NowPlayingDemo,
  "ascii-footer": AsciiFooterDemo,
  "tilt-card": TiltCardDemo,
  particles: ParticlesDemo,
  "signature-pad": SignaturePadDemo,
  "image-accordion": ImageAccordionDemo,
  "liquid-toggle": LiquidToggleDemo,
  "card-swap": CardSwapDemo,
  "range-histogram-slider": RangeHistogramSliderDemo,
  "expandable-card": ExpandableCardDemo,
  carousel: CarouselDemo,
  "elastic-slider": ElasticSliderDemo,
  "chromatic-text": ChromaticTextDemo,
  huddle: HuddleDemo,
  "slide-to-confirm": SlideToConfirmDemo,
  "before-after": BeforeAfterDemo,
  loader: LoaderDemo,
  "aspect-ratio": AspectRatioDemo,
  checkbox: CheckboxDemo,
  "text-reveal": TextRevealDemo,
};

export const CLIENT_COMPONENT_META: Record<ComponentSlug, ComponentMeta> = {
  "chapter-rail": ChapterRailMeta,
  "context-meter": ContextMeterMeta,
  "activity-ribbon": ActivityRibbonMeta,
  "trim-range": TrimRangeMeta,
  "flex-carousel": FlexCarouselMeta,
  "branched-menu": BranchedMenuMeta,
  "hold-button": HoldButtonMeta,
  "rubber-segment": RubberSegmentMeta,
  "laser-flow": LaserFlowMeta,
  "endless-board": EndlessBoardMeta,
  "photo-folder": PhotoFolderMeta,
  "trace-waterfall": TraceWaterfallMeta,
  "wave-gallery": WaveGalleryMeta,
  "dust-reveal": DustRevealMeta,
  "spiral-flux": SpiralFluxMeta,
  "tunnel-fold-slider": TunnelFoldSliderMeta,
  "tunnel-hero": TunnelHeroMeta,
  heatmap: heatmapMeta,
  "thinking-orbs": thinkingOrbsMeta,
  "voice-glow": voiceGlowMeta,
  "liquid-metal": liquidMetalMeta,
  "page-section-nav": pageSectionNavMeta,
  "ribbed-light": ribbedLightMeta,
  "dither-timer": ditherTimerMeta,
  "thread-chart": threadChartMeta,
  "hover-members": hoverMembersMeta,
  "image-reveal": imageRevealMeta,
  "card-stack-scroll": cardStackScrollMeta,
  "scroll-reveal": scrollRevealMeta,
  "expanding-dock": expandingDockMeta,
  "contribution-map": contributionMapMeta,
  "now-playing": nowPlayingMeta,
  "ascii-footer": asciiFooterMeta,
  "tilt-card": tiltCardMeta,
  particles: particlesMeta,
  "signature-pad": signaturePadMeta,
  "image-accordion": imageAccordionMeta,
  "liquid-toggle": liquidToggleMeta,
  "card-swap": cardSwapMeta,
  "range-histogram-slider": rangeHistogramSliderMeta,
  "expandable-card": expandableCardMeta,
  carousel: carouselMeta,
  "elastic-slider": elasticSliderMeta,
  "chromatic-text": chromaticTextMeta,
  huddle: huddleMeta,
  "slide-to-confirm": slideToConfirmMeta,
  "before-after": beforeAfterMeta,
  loader: loaderMeta,
  "aspect-ratio": aspectRatioMeta,
  checkbox: checkboxMeta,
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
      <PlaygroundRangeScope>
        <Demo compact={compact} />
      </PlaygroundRangeScope>
    </DemoErrorBoundary>
  );
}
