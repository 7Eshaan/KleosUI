# Contributing to KleosUI

KleosUI is a free collection of copyable interface components. A developer should be able to take one file, install its declared dependencies and use it without the rest of this website.

## Propose a component

Start with the moment the component helps someone complete. For a confirmation slider, that might be releasing the handle just short of the end, or changing your mind midway through a drag. Describe what should happen with a pointer, a keyboard and reduced motion.

Write an original implementation. When an existing interaction inspires you, describe its behavior in your own words and design from that description. Please keep third-party source, private assets and proprietary demos out of pull requests. For any reusable material you include, link its origin and license and retain required notices.

## Build the example

1. Add a standalone file under `components/kleos`. Use a descriptive named export, public TypeScript props and consumer-provided content. Avoid app aliases, site fonts, hidden CSS dependencies and calls to hosted services.
2. Create the matching file under `examples`. Provide a compact working preview and a full example with controls that make the interaction easy to explore. Keep sample data in the example.
3. Document dependencies, a runnable usage snippet, defaults, callbacks and accessibility behavior in the example's `meta` export. Mention any assets the consumer needs to supply.
4. Register the example in the catalog and demo map. Regenerate the registry with `npm run generate`. Edit the original component when making changes so the demo and downloaded file stay in sync.
5. Call `usePlaygroundCode` from `@/lib/playground` in the demo before any early returns. Pass `null` in compact mode and a complete TSX example in the playground. Build the example from the same values that drive the preview. Serialize editable strings safely and keep transient input such as signature strokes out of the snippet.
6. Start with neutral colors in both themes. Use `ColorField` from `@/components/site/color-field` in the playground for each editable color. Label the part it changes, such as “Card background” or “Ink”. Include the chosen value in the copied example and keep the picker itself in the demo.

## Review before submitting

- Try a narrow phone, a large desktop and a zoomed page. The page should still scroll while someone explores a component.
- Use Tab, Shift+Tab and the expected activation keys. Check focus visibility, meaningful accessible names and focus restoration after dismissal.
- Interrupt the animation, reverse direction, cancel a gesture and unmount mid-transition. Verify that timers, observers, pointer capture and audio resources are released.
- Test reduced motion, disabled states, repeated inputs and a controlled parent that declines a change. Verify that callbacks fire once per action.
- Copy the published file into a clean project. Check its dependencies and confirm that it looks and behaves like the example. Run lint, type checking and the production build.
- Check light and dark themes. Adjust a setting, copy the example, and confirm it reproduces your change. Reset the playground and confirm the copied example returns to its defaults.

Include a short interaction recording or screenshots in your pull request, along with the checks you ran. Describe any remaining limitations so reviewers can reproduce them.
