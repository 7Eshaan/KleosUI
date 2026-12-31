[![KleosUI — Interfaces in motion](./docs/previews/hero.gif)](https://kleosui.vercel.app/)

# KleosUI

**66 free, open-source React components.** Every component comes with a live playground and the full TypeScript source. Tune the interaction, copy one file, and make it your own. No account, paid tier, or KleosUI runtime required.

**[Browse the gallery](https://kleosui.vercel.app/#components)** · [Quick start](#quick-start) · [All components](#all-components) · [Docs](https://kleosui.vercel.app/docs) · [Contributing](./CONTRIBUTING.md)

| [![Three photographs curving around a centered frame](./docs/previews/flex-carousel.png)](https://kleosui.vercel.app/components/flex-carousel) | [![A waveform with a 16.5-second selection between two handles](./docs/previews/trim-range.png)](https://kleosui.vercel.app/components/trim-range) | [![A white beam spilling over the corners of a releases panel](./docs/previews/laser-flow.png)](https://kleosui.vercel.app/components/laser-flow) |
| :---: | :---: | :---: |
| **[Flex Carousel](https://kleosui.vercel.app/components/flex-carousel)** | **[Trim Range](https://kleosui.vercel.app/components/trim-range)** | **[Laser Flow](https://kleosui.vercel.app/components/laser-flow)** |
| Drag the strip, then click a photo to focus. | Slide the selection and play the clip. | Move your pointer through the beam. |

## Quick start

KleosUI targets **React 19, TypeScript, and Tailwind CSS 4**. Each component lists its own dependencies. Start with [Liquid Toggle](https://kleosui.vercel.app/components/liquid-toggle), a switch that stretches as you drag it.

### 1. Add the component

In a project configured for shadcn, run the following command.

```bash
npx shadcn@latest add https://kleosui.vercel.app/r/liquid-toggle.json
```

**Prefer to copy the file?** Save [liquid-toggle.tsx](./components/kleos/liquid-toggle.tsx) in `components/kleos/`, run `npm install motion`, and make sure Tailwind scans that directory.

### 2. Connect it to your state

This example uses `@/components` as the components alias. Adjust the import if your project uses a different path.

```tsx
"use client";

import { useState } from "react";
import { LiquidToggle } from "@/components/kleos/liquid-toggle";

export default function NotificationSetting() {
  const [enabled, setEnabled] = useState(true);

  return (
    <div className="flex max-w-sm items-center justify-between gap-6">
      <span>Weekly digest</span>
      <LiquidToggle
        label="Weekly digest"
        checked={enabled}
        onChange={setEnabled}
        color="#0070f3"
        stretch={0.8}
      />
    </div>
  );
}
```

Drag the thumb or focus the switch and press **Space**. The example keeps the preference in local state. To save it across sessions, connect `onChange` to your app’s settings store.

### 3. Take your settings with you

Open any component and change a value in **Customize**. For example, try the **Arch** preset in [Flex Carousel](https://kleosui.vercel.app/components/flex-carousel).

| In the playground | What you get |
| --- | --- |
| **Copy code** | A usage example with your current settings, ready to paste into a page. |
| **Source** | The reusable component implementation for a manual install. |
| **Copy AI prompt** | Installation instructions and the same configured example for your coding agent. |

## All components

Every link opens a working demo. To install another component, use the last part of its URL as the registry slug. For example, [Chapter Rail](https://kleosui.vercel.app/components/chapter-rail) uses `chapter-rail`.

```bash
npx shadcn@latest add https://kleosui.vercel.app/r/chapter-rail.json
```

### Controls (15)

[Branched Menu](https://kleosui.vercel.app/components/branched-menu) · [Checkbox](https://kleosui.vercel.app/components/checkbox) · [Elastic Slider](https://kleosui.vercel.app/components/elastic-slider) · [Expanding Dock](https://kleosui.vercel.app/components/expanding-dock) · [Hold Button](https://kleosui.vercel.app/components/hold-button) · [Liquid Metal](https://kleosui.vercel.app/components/liquid-metal) · [Liquid Toggle](https://kleosui.vercel.app/components/liquid-toggle) · [Page Section Nav](https://kleosui.vercel.app/components/page-section-nav) · [Range Histogram Slider](https://kleosui.vercel.app/components/range-histogram-slider) · [Ribbed Light](https://kleosui.vercel.app/components/ribbed-light) · [Rubber Segment](https://kleosui.vercel.app/components/rubber-segment) · [Signature Pad](https://kleosui.vercel.app/components/signature-pad) · [Slide to Confirm](https://kleosui.vercel.app/components/slide-to-confirm) · [Theme Toggle](https://kleosui.vercel.app/components/theme-toggle) · [Trim Range](https://kleosui.vercel.app/components/trim-range)

### Media (33)

[Arc List](https://kleosui.vercel.app/components/arc-list) · [Aspect Ratio](https://kleosui.vercel.app/components/aspect-ratio) · [Before & After](https://kleosui.vercel.app/components/before-after) · [Card Spread](https://kleosui.vercel.app/components/card-spread) · [Card Stack Scroll](https://kleosui.vercel.app/components/card-stack-scroll) · [Card Swap](https://kleosui.vercel.app/components/card-swap) · [Carousel](https://kleosui.vercel.app/components/carousel) · [Chapter Rail](https://kleosui.vercel.app/components/chapter-rail) · [Circle Gallery](https://kleosui.vercel.app/components/circle-gallery) · [Dither Veil](https://kleosui.vercel.app/components/dither-veil) · [Endless Board](https://kleosui.vercel.app/components/endless-board) · [Expandable Card](https://kleosui.vercel.app/components/expandable-card) · [Flex Carousel](https://kleosui.vercel.app/components/flex-carousel) · [Globe](https://kleosui.vercel.app/components/globe) · [Gradient Bars](https://kleosui.vercel.app/components/gradient-bars) · [Heatmap](https://kleosui.vercel.app/components/heatmap) · [Hover Members](https://kleosui.vercel.app/components/hover-members) · [Image Accordion](https://kleosui.vercel.app/components/image-accordion) · [Image Reveal](https://kleosui.vercel.app/components/image-reveal) · [Laser Flow](https://kleosui.vercel.app/components/laser-flow) · [Liquid Bars](https://kleosui.vercel.app/components/liquid-bars) · [Liquid Swap](https://kleosui.vercel.app/components/liquid-swap) · [Now Playing](https://kleosui.vercel.app/components/now-playing) · [Photo Folder](https://kleosui.vercel.app/components/photo-folder) · [Scroll Reveal](https://kleosui.vercel.app/components/scroll-reveal) · [Shader Card](https://kleosui.vercel.app/components/shader-card) · [Spiral Flux](https://kleosui.vercel.app/components/spiral-flux) · [Tilt Card](https://kleosui.vercel.app/components/tilt-card) · [Tumble Carousel](https://kleosui.vercel.app/components/tumble-carousel) · [Tunnel Fold Slider](https://kleosui.vercel.app/components/tunnel-fold-slider) · [Tunnel Hero](https://kleosui.vercel.app/components/tunnel-hero) · [Voxel Arc](https://kleosui.vercel.app/components/voxel-arc) · [Wave Gallery](https://kleosui.vercel.app/components/wave-gallery)

### Feedback (13)

The [Loader playground](https://kleosui.vercel.app/components/loader) includes 17 variants. Try switching between an open-ended animation and a progress value.

[Activity Ribbon](https://kleosui.vercel.app/components/activity-ribbon) · [Context Meter](https://kleosui.vercel.app/components/context-meter) · [Contribution Map](https://kleosui.vercel.app/components/contribution-map) · [Dither Timer](https://kleosui.vercel.app/components/dither-timer) · [Huddle](https://kleosui.vercel.app/components/huddle) · [Loader](https://kleosui.vercel.app/components/loader) · [Particles](https://kleosui.vercel.app/components/particles) · [Preloader](https://kleosui.vercel.app/components/preloader) · [Simple Graph](https://kleosui.vercel.app/components/simple-graph) · [Thinking Orbs](https://kleosui.vercel.app/components/thinking-orbs) · [Thread Chart](https://kleosui.vercel.app/components/thread-chart) · [Trace Waterfall](https://kleosui.vercel.app/components/trace-waterfall) · [Voice Glow](https://kleosui.vercel.app/components/voice-glow)

### Text (5)

[ASCII Footer](https://kleosui.vercel.app/components/ascii-footer) · [Chromatic Text](https://kleosui.vercel.app/components/chromatic-text) · [Dust Reveal](https://kleosui.vercel.app/components/dust-reveal) · [Hover Preview](https://kleosui.vercel.app/components/hover-preview) · [Text Reveal](https://kleosui.vercel.app/components/text-reveal)

### Using your own content

- **Media** — Supply your own images and audio. [Trim Range](https://kleosui.vercel.app/components/trim-range) reports clip boundaries in seconds. Your app handles exporting the audio.
- **Data** — [Contribution Map](https://kleosui.vercel.app/components/contribution-map) uses a [sample calendar](./examples/portfolio-calendar.json). Pass your own data to show current activity.
- **Audio** — [Huddle](https://kleosui.vercel.app/components/huddle) simulates a conversation. Connect your own audio transport for live calls.
- **Graphics** — Flex Carousel, Laser Flow, Liquid Bars, Liquid Swap and Shader Card use WebGL 2. Flex Carousel and Liquid Swap also support basic image navigation without WebGL 2. Dither Veil and Liquid Swap need local images or a host that allows cross-origin image requests.

## Registry and coding agents

Start with [`llms.txt`](https://kleosui.vercel.app/llms.txt) to find a component by interaction. The registry and raw source are generated from the same files used by the playgrounds.

| Resource | Use it for |
| --- | --- |
| [`/registry.json`](https://kleosui.vercel.app/registry.json) | Discover component names, descriptions, and dependencies. |
| [`/r/liquid-toggle.json`](https://kleosui.vercel.app/r/liquid-toggle.json) | Read one component’s install target, dependencies, and source. |
| [`/source/liquid-toggle.tsx`](https://kleosui.vercel.app/source/liquid-toggle.tsx) | Download just the TSX file. |

If you already have a playground snippet, give it to your agent along with the [integration guide](./AGENTS.md) so it preserves your chosen props.

## Run the gallery locally

```bash
git clone https://github.com/7Eshaan/KleosUI.git
cd KleosUI
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Both `dev` and `build` generate the registry. After editing a component while the dev server is running, run `npm run generate` to refresh the downloadable files.

### Contribute

Start with the [contribution guide](./CONTRIBUTING.md). For a new component, add the standalone file in [`components/kleos`](./components/kleos/) and its playground in [`examples`](./examples/). Register both in the [catalog](./lib/catalog.ts) and [demo map](./components/site/component-demos.tsx).

```bash
npm run lint
npm run typecheck
npm run test:registry
npm run build
npm run verify:registry
```

For browser checks, install Chromium with `npx playwright install chromium`. Start the production build with `npm start`, then run `npm run test:smoke` in a second terminal.

## Credits and license

[React Bits](https://reactbits.dev/) provided the interaction references for several components, including [Flex Carousel](https://reactbits.dev/components/flex-carousel) and [Laser Flow](https://reactbits.dev/animations/laser-flow), whose implementations were adapted for KleosUI. Skiper UI inspired [Image Reveal](https://skiper-ui.com/v1/skiper71) and [Hover Members](https://skiper-ui.com/v1/skiper6).

The public [Dither Veil](https://reactbits.dev/animations/dither-veil) and [React Bits Pro](https://pro.reactbits.dev/) demos inspired KleosUI’s implementations of Dither Veil, Arc List, Globe, Voxel Arc, Simple Graph, Circle Gallery, Hover Preview, Preloader, Liquid Swap, Liquid Bars, Gradient Bars, Tumble Carousel, Card Spread and Shader Card. Globe uses [COBE](https://github.com/shuding/cobe) under its [MIT license](https://github.com/shuding/cobe/blob/main/LICENSE).

Contribution Map, Expanding Dock, ASCII Footer, and Now Playing originated in [Eshaan Dogra’s portfolio](https://eshaan-dev.vercel.app/). See [how the gallery artwork was made](./docs/artwork.md).

KleosUI is released under the [MIT License](./LICENSE) © 2026 [7Eshaan](https://github.com/7Eshaan).
