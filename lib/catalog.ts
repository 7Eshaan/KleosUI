export const COMPONENT_SLUGS = [
  "theme-toggle",
  "dither-veil",
  "arc-list",
  "globe",
  "voxel-arc",
  "simple-graph",
  "circle-gallery",
  "hover-preview",
  "preloader",
  "liquid-swap",
  "liquid-bars",
  "gradient-bars",
  "tumble-carousel",
  "card-spread",
  "shader-card",
  "chapter-rail",
  "context-meter",
  "activity-ribbon",
  "trim-range",
  "flex-carousel",
  "branched-menu",
  "hold-button",
  "rubber-segment",
  "laser-flow",
  "endless-board",
  "photo-folder",
  "trace-waterfall",
  "wave-gallery",
  "dust-reveal",
  "spiral-flux",
  "tunnel-fold-slider",
  "tunnel-hero",
  "heatmap",
  "thinking-orbs",
  "voice-glow",
  "liquid-metal",
  "page-section-nav",
  "ribbed-light",
  "dither-timer",
  "thread-chart",
  "hover-members",
  "image-reveal",
  "card-stack-scroll",
  "scroll-reveal",
  "expanding-dock",
  "contribution-map",
  "now-playing",
  "ascii-footer",
  "tilt-card",
  "particles",
  "signature-pad",
  "image-accordion",
  "liquid-toggle",
  "card-swap",
  "range-histogram-slider",
  "expandable-card",
  "carousel",
  "elastic-slider",
  "chromatic-text",
  "huddle",
  "slide-to-confirm",
  "before-after",
  "loader",
  "aspect-ratio",
  "checkbox",
  "text-reveal",
] as const;

export type ComponentSlug = (typeof COMPONENT_SLUGS)[number];

export const COMPONENT_FAMILIES = [
  "All",
  "Media",
  "Controls",
  "Text",
  "Feedback",
] as const;

export type ComponentFamilyFilter = (typeof COMPONENT_FAMILIES)[number];
export type ComponentFamily = Exclude<ComponentFamilyFilter, "All">;

export interface ComponentPropDoc {
  readonly name: string;
  readonly type: string;
  readonly default?: string;
  readonly description: string;
}

export interface ComponentMeta {
  readonly description: string;
  readonly dependencies: readonly string[];
  readonly usage: string;
  readonly props: readonly ComponentPropDoc[];
}

export interface CatalogEntry {
  readonly slug: ComponentSlug;
  readonly name: string;
  readonly family: ComponentFamily;
  readonly stageBg: string;
  readonly fallbackDescription: string;
}

/**
 * Canonical catalog order and neutral monochrome staging metadata.
 * All families share uniform #f7f7f7 light / #111111 dark preview stages.
 */
export const CATALOG: readonly CatalogEntry[] = [
  {
    slug: "theme-toggle",
    name: "Theme Toggle",
    family: "Controls",
    stageBg: "#f7f7f7",
    fallbackDescription: "Switch between light and dark with a soft radial sweep.",
  },
  {
    slug: "dither-veil",
    name: "Dither Veil",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Reveal a photo through a fading trail of dithered pixels.",
  },
  {
    slug: "arc-list",
    name: "Arc List",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Turn a curved list of titles to blend between project images.",
  },
  {
    slug: "globe",
    name: "Globe",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Spin a dotted globe and follow pulses along routes between cities.",
  },
  {
    slug: "voxel-arc",
    name: "Voxel Arc",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Send ripples through a curved field of luminous pixels.",
  },
  {
    slug: "simple-graph",
    name: "Simple Graph",
    family: "Feedback",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Trace a series and inspect the change between adjacent readings.",
  },
  {
    slug: "circle-gallery",
    name: "Circle Gallery",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Spin a ring of photos and pull a single frame into focus.",
  },
  {
    slug: "hover-preview",
    name: "Hover Preview",
    family: "Text",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Float image previews over selected words in a sentence.",
  },
  {
    slug: "preloader",
    name: "Preloader",
    family: "Feedback",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Uncover content with staggered panels, a curtain or an iris.",
  },
  {
    slug: "liquid-swap",
    name: "Liquid Swap",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Refract one photograph into the next through a growing glass bubble.",
  },
  {
    slug: "liquid-bars",
    name: "Liquid Bars",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Bend flowing reflections around a row of polished glass bars.",
  },
  {
    slug: "gradient-bars",
    name: "Gradient Bars",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Sweep bands of cyan light across a mirrored array of gradients.",
  },
  {
    slug: "tumble-carousel",
    name: "Tumble Carousel",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Tumble photos along a diagonal track and enlarge the active frame.",
  },
  {
    slug: "card-spread",
    name: "Card Spread",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Fan out a deck of photos and lift one card away from its neighbors.",
  },
  {
    slug: "shader-card",
    name: "Shader Card",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription: "Tilt a dark card over a live, cyan flame shader.",
  },
  {
    slug: "chapter-rail",
    name: "Chapter Rail",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription: "Scrub a chaptered timeline with thumbnail previews.",
  },
  {
    slug: "context-meter",
    name: "Context Meter",
    family: "Feedback",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Inspect the token budget of a conversation by category.",
  },
  {
    slug: "activity-ribbon",
    name: "Activity Ribbon",
    family: "Feedback",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Scrub a time series and compare each reading with its predecessor.",
  },
  {
    slug: "trim-range",
    name: "Trim Range",
    family: "Controls",
    stageBg: "#f7f7f7",
    fallbackDescription: "Select and audition a clip on a waveform.",
  },
  {
    slug: "flex-carousel",
    name: "Flex Carousel",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Bend a continuous strip of photographs around the active frame.",
  },
  {
    slug: "branched-menu",
    name: "Branched Menu",
    family: "Controls",
    stageBg: "#f7f7f7",
    fallbackDescription: "Navigate grouped links along animated branches.",
  },
  {
    slug: "hold-button",
    name: "Hold Button",
    family: "Controls",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Confirm an action with a sustained press and a liquid fill.",
  },
  {
    slug: "rubber-segment",
    name: "Rubber Segment",
    family: "Controls",
    stageBg: "#f7f7f7",
    fallbackDescription: "Switch views with an elastic, draggable indicator.",
  },
  {
    slug: "laser-flow",
    name: "Laser Flow",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Light a panel with a responsive beam, drifting mist and cascading filaments.",
  },
  {
    slug: "endless-board",
    name: "Endless Board",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription: "Explore a repeating photo wall and enlarge any tile.",
  },
  {
    slug: "photo-folder",
    name: "Photo Folder",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Open a paper folder and fan out a small set of prints.",
  },
  {
    slug: "trace-waterfall",
    name: "Trace Waterfall",
    family: "Feedback",
    stageBg: "#f7f7f7",
    fallbackDescription: "Inspect overlapping spans on one time scale.",
  },
  {
    slug: "wave-gallery",
    name: "Wave Gallery",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "A moving wave brings in the next photograph from the point of activation.",
  },
  {
    slug: "dust-reveal",
    name: "Dust Reveal",
    family: "Text",
    stageBg: "#f7f7f7",
    fallbackDescription: "Let readers opt into a spoiler.",
  },
  {
    slug: "spiral-flux",
    name: "Spiral Flux",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Spin a continuous helix of photographs by scrolling, dragging or using the arrow keys.",
  },
  {
    slug: "tunnel-fold-slider",
    name: "Tunnel Fold Slider",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "A looping gallery that bends toward the viewer and stretches into color at its edges.",
  },
  {
    slug: "tunnel-hero",
    name: "Tunnel Hero",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "A studio introduction with two calls to action and a draggable tunnel of work.",
  },
  {
    slug: "heatmap",
    name: "Heatmap",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Animated WebGL2 thermal image shader built on Paper Shaders (Apache-2.0) with blue-to-orange heatwaves, sepia preset, inline diamond mask, and graceful fallback.",
  },
  {
    slug: "thinking-orbs",
    name: "Thinking Orbs",
    family: "Feedback",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Depth-shaded monochrome 3D particle orbs morphing smoothly across nine procedural formations with cursor attraction and optional shimmering status text.",
  },
  {
    slug: "voice-glow",
    name: "Voice Glow",
    family: "Feedback",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Audio-reactive container wrapper projecting saturated multi-peak glows and a bright thin rim upward from its bottom edge with five visual looks.",
  },
  {
    slug: "liquid-metal",
    name: "Liquid Metal",
    family: "Controls",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Dynamic liquid chrome ring, pill, badge, and selectable text shader built on Paper Shaders (Apache-2.0) with spring pointer bending and adjacent halo reflection.",
  },
  {
    slug: "page-section-nav",
    name: "Page Section Nav",
    family: "Controls",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Vertical section navigation with a continuous SVG rail that curves smoothly around the active and hovered rows, tracking the active bump with a spring-driven highlight.",
  },
  {
    slug: "ribbed-light",
    name: "Ribbed Light",
    family: "Controls",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Fluted lenticular glass light dimmer with 36 procedural vertical ribs refracting an undulating chromatic horizon into near-black.",
  },
  {
    slug: "dither-timer",
    name: "Dither Timer",
    family: "Feedback",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Square dark print countdown timer pairing large tabular cream digits with an ordered-dither pixel sunset that drains accurately to deadline.",
  },
  {
    slug: "thread-chart",
    name: "Thread Chart",
    family: "Feedback",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Editorial cream chart filled with dozens of fine separated parallel flowing thread curves contouring a scrubbable data series.",
  },
  {
    slug: "hover-members",
    name: "Hover Members",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Interactive thumbnail strip that expands the active tile, swaps a bold display wordmark, and reveals a pointer-following badge.",
  },
  {
    slug: "image-reveal",
    name: "Image Reveal",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Scroll-driven editorial poster stack with bottom-to-top wipe reveals, subtle depth shrink, and a vertical progress indicator.",
  },
  {
    slug: "card-stack-scroll",
    name: "Card Stack Scroll",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Scroll-linked stacked card deck where incoming cards layer smoothly over earlier cards that scale back in staggered depth.",
  },
  {
    slug: "scroll-reveal",
    name: "Scroll Reveal",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Scroll-linked editorial reveal that unfolds imagery and content smoothly as it enters the viewport.",
  },
  {
    slug: "expanding-dock",
    name: "Expanding Dock",
    family: "Controls",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Single-shell morphing portfolio navigation dock that expands from a compact pill into section panels with keyboard navigation.",
  },
  {
    slug: "contribution-map",
    name: "Contribution Map",
    family: "Feedback",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "GitHub-style 53-week contribution calendar heatmap with adaptive light/dark intensity scales, day tooltips, and keyboard inspection.",
  },
  {
    slug: "now-playing",
    name: "Now Playing",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Portfolio Spotify listening card with album artwork, an animated equalizer, and a seamless edge-masked marquee that pauses on hover.",
  },
  {
    slug: "ascii-footer",
    name: "ASCII Footer",
    family: "Text",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Interactive ASCII halftone display footer with centered dot-matrix lettering, pointer glyph trails, gravitational pull, and expanding click or keyboard ripples.",
  },
  {
    slug: "tilt-card",
    name: "Tilt Card",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Interactive 3D perspective card with spring-damped pointer tilt and soft specular sheen.",
  },
  {
    slug: "particles",
    name: "Particles",
    family: "Feedback",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Canvas-backed ambient particle field with pointer interaction, gentle drift, and reduced-motion support.",
  },
  {
    slug: "signature-pad",
    name: "Signature Pad",
    family: "Controls",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Tactile paper signature slip with velocity- and pressure-sensitive SVG ink, reverse stroke rewind, typed fallback, and auto-fold confirmation.",
  },
  {
    slug: "image-accordion",
    name: "Image Accordion",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Fluid horizontal image accordion with spring-driven panel expansion and crisp focus transitions.",
  },
  {
    slug: "liquid-toggle",
    name: "Liquid Toggle",
    family: "Controls",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Tactile toggle switch with viscous spring stretch and smooth state feedback.",
  },
  {
    slug: "card-swap",
    name: "Card Swap",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Layered card deck with spring-weighted depth sorting and fluid swap choreography.",
  },
  {
    slug: "range-histogram-slider",
    name: "Range Histogram Slider",
    family: "Controls",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Dual-thumb range slider paired with a live distribution histogram and keyboard controls.",
  },
  {
    slug: "expandable-card",
    name: "Expandable Card",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Shared-layout card that fluidly expands into an editorial detail view with accessible dismissal.",
  },
  {
    slug: "carousel",
    name: "Carousel",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Spring-driven media carousel with momentum snapping, peek framing, and keyboard navigation.",
  },
  {
    slug: "elastic-slider",
    name: "Elastic Slider",
    family: "Controls",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Tactile slider with rubber-band overscroll resistance at track bounds and crisp spring recoil.",
  },
  {
    slug: "chromatic-text",
    name: "Chromatic Text",
    family: "Text",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Editorial kinetic headline with subtle RGB prism displacement on hover and reveal.",
  },
  {
    slug: "huddle",
    name: "Huddle",
    family: "Feedback",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Compact voice room card with morphing join/leave controls, smooth avatar reflow, active speaker face audio bars, mute, and options menu.",
  },
  {
    slug: "slide-to-confirm",
    name: "Slide to Confirm",
    family: "Controls",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Deliberate drag-to-confirm control with progressive fill, resistance, and completion lock.",
  },
  {
    slug: "before-after",
    name: "Before & After",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Interactive split-frame comparison slider with responsive drag and keyboard support.",
  },
  {
    slug: "loader",
    name: "Loader",
    family: "Feedback",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Precision rhythmic loading indicator engineered with calibrated motion curves.",
  },
  {
    slug: "aspect-ratio",
    name: "Aspect Ratio",
    family: "Media",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Adaptive frame container that morphs cleanly between editorial aspect ratios.",
  },
  {
    slug: "checkbox",
    name: "Checkbox",
    family: "Controls",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Crisp animated checkbox with drawn vector stroke path and tactile spring settle.",
  },
  {
    slug: "text-reveal",
    name: "Text Reveal",
    family: "Text",
    stageBg: "#f7f7f7",
    fallbackDescription:
      "Masked editorial typography reveal with staggered line and word choreography.",
  },
] as const;

export const CATALOG_BY_SLUG: Record<ComponentSlug, CatalogEntry> =
  Object.fromEntries(CATALOG.map((item) => [item.slug, item])) as Record<
    ComponentSlug,
    CatalogEntry
  >;

export function isComponentSlug(value: string): value is ComponentSlug {
  return (COMPONENT_SLUGS as readonly string[]).includes(value);
}

export function getCatalogEntry(slug: string): CatalogEntry | undefined {
  if (!isComponentSlug(slug)) return undefined;
  return CATALOG_BY_SLUG[slug];
}

export function getAdjacentEntries(slug: ComponentSlug): {
  prev: CatalogEntry | null;
  next: CatalogEntry | null;
} {
  const index = CATALOG.findIndex((item) => item.slug === slug);
  if (index === -1) return { prev: null, next: null };
  return {
    prev: index > 0 ? CATALOG[index - 1] : null,
    next: index < CATALOG.length - 1 ? CATALOG[index + 1] : null,
  };
}

export function buildAgentPrompt(options: {
  origin: string;
  slug?: ComponentSlug;
  name?: string;
  usageCode?: string;
}): string {
  const base = options.origin.replace(/\/$/, "");

  if (options.slug && options.name) {
    const trimmedUsage = options.usageCode?.trim();
    const lines = [
      `Install and integrate the KleosUI "${options.name}" component into this React / Next.js project.`,
      ``,
      `1. Inspect the registry item (source + dependencies): ${base}/r/${options.slug}.json`,
      `2. Or fetch the raw standalone TypeScript source directly: ${base}/source/${options.slug}.tsx`,
      `3. Component docs & props reference: ${base}/components/${options.slug}`,
      `4. Full library index for agents: ${base}/llms.txt`,
      ``,
      `You can install it via CLI with:`,
      `npx shadcn@latest add ${base}/r/${options.slug}.json`,
      ``,
      `Or copy the source to components/kleos/${options.slug}.tsx and install any required dependencies listed in the registry item.`,
    ];

    if (trimmedUsage) {
      lines.push(
        ``,
        `Use this configured usage example (reflects the current Playground settings):`,
        "```tsx",
        trimmedUsage,
        "```",
      );
    }

    return lines.join("\n");
  }

  return [
    `Use KleosUI, an open-source React motion component library (MIT licensed), in this project.`,
    ``,
    `1. Start by reading the agent-friendly index: ${base}/llms.txt`,
    `2. Machine-readable shadcn-compatible registry manifest: ${base}/registry.json`,
    `3. Individual registry items (with full TSX source & dependencies): ${base}/r/{slug}.json`,
    `4. Raw standalone TSX source files: ${base}/source/{slug}.tsx`,
    `5. Setup & documentation: ${base}/docs`,
    ``,
    `Install any component with: npx shadcn@latest add ${base}/r/{slug}.json`,
  ].join("\n");
}
