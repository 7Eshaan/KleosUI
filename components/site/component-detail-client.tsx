"use client";

import * as Tabs from "@radix-ui/react-tabs";
import {
  ArrowUpRight,
  ChevronDown,
  FileCode2,
  Package,
  Sparkles,
  Terminal,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import {
  buildAgentPrompt,
  CATALOG,
  CATALOG_BY_SLUG,
  type ComponentFamily,
  type ComponentSlug,
} from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { usePlayground } from "@/lib/playground";
import { CopyButton } from "./copy-button";
import { PlaygroundStage } from "./playground-stage";

export { PlaygroundStage };

const DEFAULT_ORIGIN = "https://kleosui.vercel.app";
const subscribeNoop = () => () => {};

function useResolvedOrigin() {
  return useSyncExternalStore(
    subscribeNoop,
    () => window.location.origin || DEFAULT_ORIGIN,
    () => DEFAULT_ORIGIN,
  );
}

export function MobileComponentSwitcher({
  activeSlug,
}: {
  activeSlug: ComponentSlug;
}) {
  const router = useRouter();

  return (
    <div className="mb-6 lg:hidden">
      <label
        htmlFor="mobile-component-select"
        className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-muted"
      >
        Jump to component
      </label>
      <div className="relative">
        <select
          id="mobile-component-select"
          value={activeSlug}
          onChange={(e) => router.push(`/components/${e.target.value}`)}
          className="h-10 w-full appearance-none rounded-[10px] border border-hairline bg-surface pl-3.5 pr-9 text-[14px] font-medium text-ink focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/20"
        >
          {CATALOG.map((item) => (
            <option key={item.slug} value={item.slug}>
              {item.name} — {item.family}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

export function ReplayablePreviewStage({
  slug,
  stageBg,
  family,
  name,
}: {
  slug: ComponentSlug;
  stageBg: string;
  family?: ComponentFamily;
  name?: string;
}) {
  const entry = CATALOG_BY_SLUG[slug];
  return (
    <PlaygroundStage
      slug={slug}
      name={name ?? entry.name}
      family={family ?? entry.family}
      stageBg={stageBg}
    />
  );
}

export function AgentActionStrip({
  slug,
  name,
}: {
  slug: ComponentSlug;
  name: string;
}) {
  const origin = useResolvedOrigin();
  const playground = usePlayground();
  const prompt = buildAgentPrompt({
    origin,
    slug,
    name,
    usageCode: playground?.code,
  });

  return (
    <div className="grid grid-cols-2 items-center gap-2 max-sm:*:justify-center max-sm:*:px-1 sm:flex sm:flex-wrap">
      <CopyButton
        text={prompt}
        label="Copy AI prompt"
        copiedLabel="Prompt copied"
        ariaLabel={`Copy AI prompt for ${name}`}
        variant="outline"
        size="sm"
        className="h-8 border-ink/[0.14] bg-paper px-3 text-ink hover:border-ink/[0.32] hover:bg-surface dark:bg-surface dark:hover:bg-panel"
      />

      <a
        href={`/source/${slug}.tsx`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-ink/[0.12] bg-paper px-3 font-mono text-[11.5px] text-ink-muted transition-colors hover:border-ink/[0.28] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent dark:bg-surface dark:hover:bg-panel"
      >
        <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Raw TSX</span>
        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
      </a>

      <a
        href={`/r/${slug}.json`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-ink/[0.12] bg-paper px-3 font-mono text-[11.5px] text-ink-muted transition-colors hover:border-ink/[0.28] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent dark:bg-surface dark:hover:bg-panel"
      >
        <Package className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Registry JSON</span>
        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
      </a>

      <a
        href="/llms.txt"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-ink/[0.12] bg-paper px-3 font-mono text-[11.5px] text-ink-muted transition-colors hover:border-ink/[0.28] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent dark:bg-surface dark:hover:bg-panel"
      >
        <Sparkles className="h-3.5 w-3.5 text-ink" aria-hidden="true" />
        <span>llms.txt</span>
        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
      </a>
    </div>
  );
}

type PackageManager = "npm" | "pnpm" | "yarn" | "bun";

const PM_LIST: PackageManager[] = ["npm", "pnpm", "yarn", "bun"];

function formatInstallCommand(pm: PackageManager, deps: readonly string[]) {
  const pkgList = deps.join(" ");
  switch (pm) {
    case "npm":
      return `npm install ${pkgList}`;
    case "pnpm":
      return `pnpm add ${pkgList}`;
    case "yarn":
      return `yarn add ${pkgList}`;
    case "bun":
      return `bun add ${pkgList}`;
  }
}

function formatShadcnCommand(pm: PackageManager, registryUrl: string) {
  switch (pm) {
    case "npm":
      return `npx shadcn@latest add ${registryUrl}`;
    case "pnpm":
      return `pnpm dlx shadcn@latest add ${registryUrl}`;
    case "yarn":
      return `yarn dlx shadcn@latest add ${registryUrl}`;
    case "bun":
      return `bunx --bun shadcn@latest add ${registryUrl}`;
  }
}

export function InstallSection({
  slug,
  dependencies,
  sourceCode,
}: {
  slug: ComponentSlug;
  dependencies: readonly string[];
  sourceCode: string | null;
}) {
  const origin = useResolvedOrigin();
  const [pm, setPm] = useState<PackageManager>("npm");

  const registryUrl = `${origin}/r/${slug}.json`;
  const cliCommand = formatShadcnCommand(pm, registryUrl);
  const depCommand =
    dependencies.length > 0 ? formatInstallCommand(pm, dependencies) : null;

  return (
    <Tabs.Root defaultValue="cli" className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs.List
          aria-label="Installation method"
          className="inline-flex items-center rounded-[10px] border border-hairline bg-surface p-1"
        >
          <Tabs.Trigger
            value="cli"
            className="inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-[13px] font-medium text-ink-muted transition-colors data-[state=active]:bg-paper data-[state=active]:text-ink data-[state=active]:shadow-[0_1px_2px_rgba(0,0,0,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent dark:data-[state=active]:bg-panel dark:data-[state=active]:shadow-none"
          >
            <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>CLI</span>
          </Tabs.Trigger>
          <Tabs.Trigger
            value="manual"
            className="inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-[13px] font-medium text-ink-muted transition-colors data-[state=active]:bg-paper data-[state=active]:text-ink data-[state=active]:shadow-[0_1px_2px_rgba(0,0,0,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent dark:data-[state=active]:bg-panel dark:data-[state=active]:shadow-none"
          >
            <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Manual</span>
          </Tabs.Trigger>
        </Tabs.List>

        {/* Package manager selector */}
        <fieldset
          aria-label="Package manager"
          className="inline-flex items-center gap-0.5 rounded-[9px] border border-hairline bg-paper p-0.5 dark:bg-surface"
        >
          {PM_LIST.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={pm === item}
              onClick={() => setPm(item)}
              className={cn(
                "rounded-[7px] px-2.5 py-1 font-mono text-[11.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                pm === item
                  ? "bg-primary text-primary-foreground"
                  : "text-ink-muted hover:text-ink",
              )}
            >
              {item}
            </button>
          ))}
        </fieldset>
      </div>

      <Tabs.Content value="cli" className="mt-3.5 focus:outline-none">
        <div className="flex items-center justify-between gap-3 rounded-[12px] border border-hairline bg-surface px-4 py-3">
          <pre
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Keep overflow install command keyboard-scrollable (WCAG scrollable-region-focusable)
            tabIndex={0}
            aria-label="CLI install command"
            className="kleos-scroll overflow-x-auto rounded-[4px] font-mono text-[12.75px] text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            <code>{cliCommand}</code>
          </pre>
          <CopyButton text={cliCommand} label="Copy" copiedLabel="Copied" />
        </div>
        <p className="mt-2.5 text-[13px] text-ink-muted">
          Adds{" "}
          <code className="rounded bg-ink/[0.06] px-1.5 py-0.5 font-mono text-[12px] text-ink">
            components/kleos/{slug}.tsx
          </code>{" "}
          and installs required dependencies directly from the shadcn-compatible
          registry item.
        </p>
      </Tabs.Content>

      <Tabs.Content value="manual" className="mt-3.5 space-y-4 focus:outline-none">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[13px] font-medium text-ink">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary font-mono text-[10.5px] text-primary-foreground">
              1
            </span>
            <span>Install dependencies</span>
          </div>

          {depCommand ? (
            <div className="flex items-center justify-between gap-3 rounded-[12px] border border-hairline bg-surface px-4 py-3">
              <pre
                // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Keep overflow install command keyboard-scrollable (WCAG scrollable-region-focusable)
                tabIndex={0}
                aria-label="Dependency install command"
                className="kleos-scroll overflow-x-auto rounded-[4px] font-mono text-[12.75px] text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
              >
                <code>{depCommand}</code>
              </pre>
              <CopyButton text={depCommand} label="Copy" copiedLabel="Copied" />
            </div>
          ) : (
            <div className="rounded-[12px] border border-hairline bg-surface px-4 py-3 text-[13px] text-ink-muted">
              No external packages required beyond React and Tailwind CSS.
            </div>
          )}
        </div>

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[13px] font-medium text-ink">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary font-mono text-[10.5px] text-primary-foreground">
                2
              </span>
              <span>
                Copy{" "}
                <code className="font-mono text-[12.5px] text-ink">
                  components/kleos/{slug}.tsx
                </code>
              </span>
            </div>
            {sourceCode && (
              <CopyButton
                text={sourceCode}
                label="Copy full source"
                copiedLabel="Source copied"
                variant="outline"
                className="border-ink/[0.14] bg-paper text-ink hover:border-ink/[0.32] hover:bg-surface dark:bg-surface dark:hover:bg-panel"
              />
            )}
          </div>
          <p className="text-[13px] text-ink-muted">
            Paste the standalone component source from the{" "}
            <a
              href="#source"
              className="font-medium text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:decoration-ink"
            >
              Source section below
            </a>{" "}
            into your project and adjust any styles or spring tokens as needed.
          </p>
        </div>
      </Tabs.Content>
    </Tabs.Root>
  );
}
