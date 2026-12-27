export const COMPONENT_SLUGS = [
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
  "tabs",
  "checkbox",
  "morph-modal",
  "tooltip",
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
 * Canonical 21-component catalog order and visual staging metadata.
 * Row 1: tilt-card (soft blue), particles (soft lavender), signature-pad (warm parchment)
 * Row 2: image-accordion (soft stone), liquid-toggle (pale periwinkle), card-swap (warm parchment)
 * Row 3: range-histogram-slider (soft blue), expandable-card (warm parchment), carousel (soft lavender)
 * Row 4+: elastic-slider & remaining components
 */
export const CATALOG: readonly CatalogEntry[] = [
  {
    slug: "tilt-card",
    name: "Tilt Card",
    family: "Media",
    stageBg: "#edf1fa",
    fallbackDescription:
      "Interactive 3D perspective card with spring-damped pointer tilt and soft specular sheen.",
  },
  {
    slug: "particles",
    name: "Particles",
    family: "Feedback",
    stageBg: "#f1eef9",
    fallbackDescription:
      "Canvas-backed ambient particle field with pointer interaction, gentle drift, and reduced-motion support.",
  },
  {
    slug: "signature-pad",
    name: "Signature Pad",
    family: "Controls",
    stageBg: "#f5f0e6",
    fallbackDescription:
      "Smooth pointer-and-touch signature canvas with velocity-weighted ink strokes, undo, and export.",
  },
  {
    slug: "image-accordion",
    name: "Image Accordion",
    family: "Media",
    stageBg: "#f0efeb",
    fallbackDescription:
      "Fluid horizontal image accordion with spring-driven panel expansion and crisp focus transitions.",
  },
  {
    slug: "liquid-toggle",
    name: "Liquid Toggle",
    family: "Controls",
    stageBg: "#edf0fb",
    fallbackDescription:
      "Tactile toggle switch with viscous spring stretch and smooth state feedback.",
  },
  {
    slug: "card-swap",
    name: "Card Swap",
    family: "Media",
    stageBg: "#f5efe5",
    fallbackDescription:
      "Layered card deck with spring-weighted depth sorting and fluid swap choreography.",
  },
  {
    slug: "range-histogram-slider",
    name: "Range Histogram Slider",
    family: "Controls",
    stageBg: "#eef1fa",
    fallbackDescription:
      "Dual-thumb range slider paired with a live distribution histogram and keyboard controls.",
  },
  {
    slug: "expandable-card",
    name: "Expandable Card",
    family: "Media",
    stageBg: "#f4efe6",
    fallbackDescription:
      "Shared-layout card that fluidly expands into an editorial detail view with accessible dismissal.",
  },
  {
    slug: "carousel",
    name: "Carousel",
    family: "Media",
    stageBg: "#f0eef8",
    fallbackDescription:
      "Spring-driven media carousel with momentum snapping, peek framing, and keyboard navigation.",
  },
  {
    slug: "elastic-slider",
    name: "Elastic Slider",
    family: "Controls",
    stageBg: "#edf0fb",
    fallbackDescription:
      "Tactile slider with rubber-band overscroll resistance at track bounds and crisp spring recoil.",
  },
  {
    slug: "chromatic-text",
    name: "Chromatic Text",
    family: "Text",
    stageBg: "#f2f3f5",
    fallbackDescription:
      "Editorial kinetic headline with subtle RGB prism displacement on hover and reveal.",
  },
  {
    slug: "huddle",
    name: "Huddle",
    family: "Feedback",
    stageBg: "#f3efe9",
    fallbackDescription:
      "Expandable presence avatar cluster with spring-fanned spacing and smooth hover focus.",
  },
  {
    slug: "slide-to-confirm",
    name: "Slide to Confirm",
    family: "Controls",
    stageBg: "#edf1fa",
    fallbackDescription:
      "Deliberate drag-to-confirm control with progressive fill, resistance, and completion lock.",
  },
  {
    slug: "before-after",
    name: "Before & After",
    family: "Media",
    stageBg: "#efeee9",
    fallbackDescription:
      "Interactive split-frame comparison slider with responsive drag and keyboard support.",
  },
  {
    slug: "loader",
    name: "Loader",
    family: "Feedback",
    stageBg: "#eef1f7",
    fallbackDescription:
      "Precision rhythmic loading indicator engineered with calibrated motion curves.",
  },
  {
    slug: "aspect-ratio",
    name: "Aspect Ratio",
    family: "Media",
    stageBg: "#f5f0e7",
    fallbackDescription:
      "Adaptive frame container that morphs cleanly between editorial aspect ratios.",
  },
  {
    slug: "tabs",
    name: "Tabs",
    family: "Controls",
    stageBg: "#eff1f4",
    fallbackDescription:
      "Accessible tabbed navigation powered by Radix with shared-layout spring indicator.",
  },
  {
    slug: "checkbox",
    name: "Checkbox",
    family: "Controls",
    stageBg: "#eef0fa",
    fallbackDescription:
      "Crisp animated checkbox with drawn vector stroke path and tactile spring settle.",
  },
  {
    slug: "morph-modal",
    name: "Morph Modal",
    family: "Controls",
    stageBg: "#f4f1ea",
    fallbackDescription:
      "Accessible dialog that seamlessly morphs from its trigger surface into a focused modal.",
  },
  {
    slug: "tooltip",
    name: "Tooltip",
    family: "Feedback",
    stageBg: "#f0f1ef",
    fallbackDescription:
      "Directional Radix-backed tooltip with calibrated spring entrance and crisp elevation.",
  },
  {
    slug: "text-reveal",
    name: "Text Reveal",
    family: "Text",
    stageBg: "#edf0f9",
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
