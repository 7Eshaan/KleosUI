[![KleosUI — Interfaces in motion](./public/images/og.png)](https://kleosui.vercel.app)

# KleosUI

**[Try the components](https://kleosui.vercel.app/#components) · [Read the docs](https://kleosui.vercel.app/docs) · [Get the agent index](https://kleosui.vercel.app/llms.txt)**

KleosUI is a free collection of animated React components. Try a gesture, tune the motion, then take the TypeScript source into your project. Each component lives in one file. You can change it without installing a KleosUI runtime or signing up for an account.

The collection includes 28 components and 17 loader variants. Scroll through [Perspective Grid](https://kleosui.vercel.app/components/perspective-grid), explore the [Expanding Dock](https://kleosui.vercel.app/components/expanding-dock), or send a ripple through the [ASCII Footer](https://kleosui.vercel.app/components/ascii-footer).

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
| [Scroll Reveal](https://kleosui.vercel.app/components/scroll-reveal) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/scroll-reveal.json` |
| [Expanding Dock](https://kleosui.vercel.app/components/expanding-dock) | Controls | `npx shadcn@latest add https://kleosui.vercel.app/r/expanding-dock.json` |
| [Member Spotlight](https://kleosui.vercel.app/components/member-spotlight) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/member-spotlight.json` |
| [Contribution Map](https://kleosui.vercel.app/components/contribution-map) | Feedback | `npx shadcn@latest add https://kleosui.vercel.app/r/contribution-map.json` |
| [Perspective Grid](https://kleosui.vercel.app/components/perspective-grid) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/perspective-grid.json` |
| [Now Playing](https://kleosui.vercel.app/components/now-playing) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/now-playing.json` |
| [ASCII Footer](https://kleosui.vercel.app/components/ascii-footer) | Text | `npx shadcn@latest add https://kleosui.vercel.app/r/ascii-footer.json` |
| [Tilt Card](https://kleosui.vercel.app/components/tilt-card) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/tilt-card.json` |
| [Particles](https://kleosui.vercel.app/components/particles) | Feedback | `npx shadcn@latest add https://kleosui.vercel.app/r/particles.json` |
| [Signature Pad](https://kleosui.vercel.app/components/signature-pad) | Controls | `npx shadcn@latest add https://kleosui.vercel.app/r/signature-pad.json` |
| [Range Histogram Slider](https://kleosui.vercel.app/components/range-histogram-slider) | Controls | `npx shadcn@latest add https://kleosui.vercel.app/r/range-histogram-slider.json` |
| [Expandable Card](https://kleosui.vercel.app/components/expandable-card) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/expandable-card.json` |
| [Carousel](https://kleosui.vercel.app/components/carousel) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/carousel.json` |
| [Elastic Slider](https://kleosui.vercel.app/components/elastic-slider) | Controls | `npx shadcn@latest add https://kleosui.vercel.app/r/elastic-slider.json` |
| [Image Accordion](https://kleosui.vercel.app/components/image-accordion) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/image-accordion.json` |
| [Liquid Toggle](https://kleosui.vercel.app/components/liquid-toggle) | Controls | `npx shadcn@latest add https://kleosui.vercel.app/r/liquid-toggle.json` |
| [Card Swap](https://kleosui.vercel.app/components/card-swap) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/card-swap.json` |
| [Chromatic Text](https://kleosui.vercel.app/components/chromatic-text) | Text | `npx shadcn@latest add https://kleosui.vercel.app/r/chromatic-text.json` |
| [Huddle](https://kleosui.vercel.app/components/huddle) | Feedback | `npx shadcn@latest add https://kleosui.vercel.app/r/huddle.json` |
| [Slide to Confirm](https://kleosui.vercel.app/components/slide-to-confirm) | Controls | `npx shadcn@latest add https://kleosui.vercel.app/r/slide-to-confirm.json` |
| [Before & After](https://kleosui.vercel.app/components/before-after) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/before-after.json` |
| [Loader](https://kleosui.vercel.app/components/loader) | Feedback | `npx shadcn@latest add https://kleosui.vercel.app/r/loader.json` |
| [Aspect Ratio](https://kleosui.vercel.app/components/aspect-ratio) | Media | `npx shadcn@latest add https://kleosui.vercel.app/r/aspect-ratio.json` |
| [Tabs](https://kleosui.vercel.app/components/tabs) | Controls | `npx shadcn@latest add https://kleosui.vercel.app/r/tabs.json` |
| [Checkbox](https://kleosui.vercel.app/components/checkbox) | Controls | `npx shadcn@latest add https://kleosui.vercel.app/r/checkbox.json` |
| [Morph Modal](https://kleosui.vercel.app/components/morph-modal) | Controls | `npx shadcn@latest add https://kleosui.vercel.app/r/morph-modal.json` |
| [Tooltip](https://kleosui.vercel.app/components/tooltip) | Feedback | `npx shadcn@latest add https://kleosui.vercel.app/r/tooltip.json` |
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
