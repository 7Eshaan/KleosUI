# KleosUI

## Using a component in another app

Start at [the component index](https://kleosui.vercel.app/llms.txt). Match the requested interaction to its slug. Use that slug to read the registry item and the example on its documentation page.

If the user provides a playground snippet, use it as the starting configuration after installing the component. Preserve the selected props when adapting imports, content and event handlers. The example in the registry index shows the defaults.

For a project configured with shadcn, install the item's URL with the project's package runner. For example, use `npx shadcn@latest add https://kleosui.vercel.app/r/liquid-toggle.json`. Respect the project's existing aliases and local changes. Inspect the proposed changes before replacing a component the project already has.

For a manual install, copy the file from the registry item's `files` array, install the listed npm dependencies and update the import in the example to match the destination. The source uses React, TypeScript and Tailwind CSS 4. Check that Tailwind scans the new file. Keep interactive state and callbacks in a client component in Next.js. Use the host app's own images, labels and application state.

## Working in this repository

- `components/kleos` contains the distributable source. Each file should work without this website's utilities, assets or providers.
- `examples` contains the live demos. Keep their `meta` descriptions, props, dependencies and usage snippets synchronized with the public API.
- Each full demo publishes a configured TSX example through `usePlaygroundCode`. Verify that changing a control updates the preview, the copied code and the AI prompt. Test both themes and keep site theme dependencies out of standalone files.
- `lib/catalog.ts` and `components/site/component-demos.tsx` connect entries to the gallery. Keep names and slugs stable so published links continue to work.
- Run `npm ci` to reproduce the locked environment. Use `npm run dev` for local work. The dev and build scripts generate registry files. Run `npm run generate` again after editing a component while the dev server is running.
- Verify changes with `npm run lint`, `npm run typecheck` and `npm run build`. Exercise the changed components with a keyboard, touch and reduced motion. Check the source downloaded by the copy action against the original file.

See [the contribution guide](CONTRIBUTING.md) for interaction and accessibility checks.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
