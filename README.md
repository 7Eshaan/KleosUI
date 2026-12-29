[![KleosUI — Interfaces in motion](./public/images/og.png)](https://kleosui.vercel.app)

# KleosUI

**[Try the components](https://kleosui.vercel.app/#components) · [Read the docs](https://kleosui.vercel.app/docs) · [Get the agent index](https://kleosui.vercel.app/llms.txt)**

KleosUI is a free collection of animated React components. Try a gesture, tune the motion, then take the TypeScript source into your project. Each component lives in one file. You can change it without installing a KleosUI runtime or signing up for an account.

The collection includes 51 components and 17 loader variants. Pan across the [Endless Board](https://kleosui.vercel.app/components/endless-board), explore the [Expanding Dock](https://kleosui.vercel.app/components/expanding-dock), or send a ripple through the [ASCII Footer](https://kleosui.vercel.app/components/ascii-footer).

Open a playground and click a color swatch or paste a hex value. Try changing the background and lettering on the [Tilt Card](https://kleosui.vercel.app/components/tilt-card). **Copy code** gives you a TSX example with your settings. **Copy AI prompt** includes the same example and installation steps. **Source** contains the reusable component.

The sun and moon button in the header switches between light and dark themes. The site follows your device until you choose a theme.

## Quick Start

The components use React 19, TypeScript, Tailwind CSS 4 and Motion. In a project configured for shadcn, try installing a switch.

```bash
npx shadcn@latest add https://kleosui.vercel.app/r/liquid-toggle.json
```

Open the [usage example](https://kleosui.vercel.app/components/liquid-toggle#usage-heading) and adjust its import to your project's components directory. The installer reads your configured aliases.

For manual installation, copy [the standalone switch](./components/kleos/liquid-toggle.tsx) into your project and install `motion`. Other components list their dependencies on their detail pages. Supply your own photos for media components. The Huddle example simulates a conversation and leaves audio transport to your application.

## Components

| Component | Family | Install |
| --- | --- | --- |
| [Chapter Rail](https://kleosui.vercel.app/components/chapter-rail) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/chapter-rail.json` |
| [Context Meter](https://kleosui.vercel.app/components/context-meter) | Feedback | `npx shadcn@latest add https://kleosui.vercel.app/r/context-meter.json` |
| [Activity Ribbon](https://kleosui.vercel.app/components/activity-ribbon) | Feedback | `npx shadcn@latest add https://kleosui.vercel.app/r/activity-ribbon.json` |
| [Trim Range](https://kleosui.vercel.app/components/trim-range) | Controls | `npx shadcn@latest add https://kleosui.vercel.app/r/trim-range.json` |
| [Flex Carousel](https://kleosui.vercel.app/components/flex-carousel) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/flex-carousel.json` |
| [Branched Menu](https://kleosui.vercel.app/components/branched-menu) | Controls | `npx shadcn@latest add https://kleosui.vercel.app/r/branched-menu.json` |
| [Hold Button](https://kleosui.vercel.app/components/hold-button) | Controls | `npx shadcn@latest add https://kleosui.vercel.app/r/hold-button.json` |
| [Rubber Segment](https://kleosui.vercel.app/components/rubber-segment) | Controls | `npx shadcn@latest add https://kleosui.vercel.app/r/rubber-segment.json` |
| [Laser Flow](https://kleosui.vercel.app/components/laser-flow) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/laser-flow.json` |
| [Endless Board](https://kleosui.vercel.app/components/endless-board) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/endless-board.json` |
| [Photo Folder](https://kleosui.vercel.app/components/photo-folder) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/photo-folder.json` |
| [Trace Waterfall](https://kleosui.vercel.app/components/trace-waterfall) | Feedback | `npx shadcn@latest add https://kleosui.vercel.app/r/trace-waterfall.json` |
| [Wave Gallery](https://kleosui.vercel.app/components/wave-gallery) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/wave-gallery.json` |
| [Dust Reveal](https://kleosui.vercel.app/components/dust-reveal) | Text | `npx shadcn@latest add https://kleosui.vercel.app/r/dust-reveal.json` |
| [Spiral Flux](https://kleosui.vercel.app/components/spiral-flux) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/spiral-flux.json` |
| [Tunnel Fold Slider](https://kleosui.vercel.app/components/tunnel-fold-slider) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/tunnel-fold-slider.json` |
| [Tunnel Hero](https://kleosui.vercel.app/components/tunnel-hero) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/tunnel-hero.json` |
| [Heatmap](https://kleosui.vercel.app/components/heatmap) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/heatmap.json` |
| [Thinking Orbs](https://kleosui.vercel.app/components/thinking-orbs) | Feedback | `npx shadcn@latest add https://kleosui.vercel.app/r/thinking-orbs.json` |
| [Voice Glow](https://kleosui.vercel.app/components/voice-glow) | Feedback | `npx shadcn@latest add https://kleosui.vercel.app/r/voice-glow.json` |
| [Liquid Metal](https://kleosui.vercel.app/components/liquid-metal) | Controls | `npx shadcn@latest add https://kleosui.vercel.app/r/liquid-metal.json` |
| [Page Section Nav](https://kleosui.vercel.app/components/page-section-nav) | Controls | `npx shadcn@latest add https://kleosui.vercel.app/r/page-section-nav.json` |
| [Ribbed Light](https://kleosui.vercel.app/components/ribbed-light) | Controls | `npx shadcn@latest add https://kleosui.vercel.app/r/ribbed-light.json` |
| [Dither Timer](https://kleosui.vercel.app/components/dither-timer) | Feedback | `npx shadcn@latest add https://kleosui.vercel.app/r/dither-timer.json` |
| [Thread Chart](https://kleosui.vercel.app/components/thread-chart) | Feedback | `npx shadcn@latest add https://kleosui.vercel.app/r/thread-chart.json` |
| [Hover Members](https://kleosui.vercel.app/components/hover-members) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/hover-members.json` |
| [Image Reveal](https://kleosui.vercel.app/components/image-reveal) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/image-reveal.json` |
| [Card Stack Scroll](https://kleosui.vercel.app/components/card-stack-scroll) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/card-stack-scroll.json` |
| [Scroll Reveal](https://kleosui.vercel.app/components/scroll-reveal) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/scroll-reveal.json` |
| [Expanding Dock](https://kleosui.vercel.app/components/expanding-dock) | Controls | `npx shadcn@latest add https://kleosui.vercel.app/r/expanding-dock.json` |
| [Contribution Map](https://kleosui.vercel.app/components/contribution-map) | Feedback | `npx shadcn@latest add https://kleosui.vercel.app/r/contribution-map.json` |
| [Now Playing](https://kleosui.vercel.app/components/now-playing) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/now-playing.json` |
| [ASCII Footer](https://kleosui.vercel.app/components/ascii-footer) | Text | `npx shadcn@latest add https://kleosui.vercel.app/r/ascii-footer.json` |
| [Tilt Card](https://kleosui.vercel.app/components/tilt-card) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/tilt-card.json` |
| [Particles](https://kleosui.vercel.app/components/particles) | Feedback | `npx shadcn@latest add https://kleosui.vercel.app/r/particles.json` |
| [Signature Pad](https://kleosui.vercel.app/components/signature-pad) | Controls | `npx shadcn@latest add https://kleosui.vercel.app/r/signature-pad.json` |
| [Image Accordion](https://kleosui.vercel.app/components/image-accordion) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/image-accordion.json` |
| [Liquid Toggle](https://kleosui.vercel.app/components/liquid-toggle) | Controls | `npx shadcn@latest add https://kleosui.vercel.app/r/liquid-toggle.json` |
| [Card Swap](https://kleosui.vercel.app/components/card-swap) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/card-swap.json` |
| [Range Histogram Slider](https://kleosui.vercel.app/components/range-histogram-slider) | Controls | `npx shadcn@latest add https://kleosui.vercel.app/r/range-histogram-slider.json` |
| [Expandable Card](https://kleosui.vercel.app/components/expandable-card) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/expandable-card.json` |
| [Carousel](https://kleosui.vercel.app/components/carousel) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/carousel.json` |
| [Elastic Slider](https://kleosui.vercel.app/components/elastic-slider) | Controls | `npx shadcn@latest add https://kleosui.vercel.app/r/elastic-slider.json` |
| [Chromatic Text](https://kleosui.vercel.app/components/chromatic-text) | Text | `npx shadcn@latest add https://kleosui.vercel.app/r/chromatic-text.json` |
| [Huddle](https://kleosui.vercel.app/components/huddle) | Feedback | `npx shadcn@latest add https://kleosui.vercel.app/r/huddle.json` |
| [Slide to Confirm](https://kleosui.vercel.app/components/slide-to-confirm) | Controls | `npx shadcn@latest add https://kleosui.vercel.app/r/slide-to-confirm.json` |
| [Before & After](https://kleosui.vercel.app/components/before-after) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/before-after.json` |
| [Loader](https://kleosui.vercel.app/components/loader) | Feedback | `npx shadcn@latest add https://kleosui.vercel.app/r/loader.json` |
| [Aspect Ratio](https://kleosui.vercel.app/components/aspect-ratio) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/aspect-ratio.json` |
| [Checkbox](https://kleosui.vercel.app/components/checkbox) | Controls | `npx shadcn@latest add https://kleosui.vercel.app/r/checkbox.json` |
| [Text Reveal](https://kleosui.vercel.app/components/text-reveal) | Text | `npx shadcn@latest add https://kleosui.vercel.app/r/text-reveal.json` |

## Registry & AI Agent Endpoints

Choose **Copy AI prompt** on a component page for instructions you can paste into a coding agent. The [agent index](https://kleosui.vercel.app/llms.txt) includes usage examples, dependency lists and source links. The build generates the [registry manifest](https://kleosui.vercel.app/registry.json), [individual items](https://kleosui.vercel.app/r/liquid-toggle.json) and [raw TSX](https://kleosui.vercel.app/source/liquid-toggle.tsx) from the same files as the previews.

## Local Development

```bash
npm ci
npm run dev
```

Run `npm run lint`, `npm run typecheck` and `npm run build` before submitting changes. The build generates the registry. Check its tests with `npm run test:registry` and verify the generated files with `npm run verify:registry`.

For browser tests, install Chromium with `npx playwright install chromium`. Start the production build with `npm start`, then run `npm run test:smoke` in another terminal.

Read the [contribution guide](./CONTRIBUTING.md) to add a component or see [how the artwork was made](./docs/artwork.md).

## Interaction references

The [image reveal](https://skiper-ui.com/v1/skiper71), [member portraits](https://skiper-ui.com/v1/skiper6) and [perspective grid](https://skiper-ui.com/v1/skiper33) demos by Skiper UI inspired three independent implementations.

The contribution map, dock, footer and listening card come from [Eshaan Dogra’s portfolio](https://eshaan-dev.vercel.app/). The demos use a [snapshot of public GitHub activity](./examples/portfolio-calendar.json) through December 27, 2026. Supply your own calendar to display current contributions. The listening card links to Spotify and displays track metadata. Replace the cover, link and track details when using it in your app.

## License

MIT License — Copyright (c) 2026 [7Eshaan](https://github.com/7Eshaan/KleosUI). See [LICENSE](./LICENSE).
