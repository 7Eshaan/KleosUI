import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/site/code-block";
import {
  DocsAgentPromptCard,
  DocsCliQuickstart,
} from "@/components/site/docs-client";
import { CATALOG } from "@/lib/catalog";
import { highlightCode } from "@/lib/highlight";

export const metadata: Metadata = {
  title: "Documentation",
  description:
    "Quick start, Tailwind CSS v4 & motion setup, shadcn-compatible registry, AI agent endpoints, and MIT license for KleosUI.",
  alternates: {
    canonical: "/docs",
  },
  openGraph: {
    title: "Documentation — KleosUI",
    description:
      "Quick start, Tailwind CSS v4 & motion setup, shadcn-compatible registry, and AI agent instructions.",
    url: "/docs",
    images: [
      {
        url: "/images/og.png",
        width: 1200,
        height: 630,
        alt: "KleosUI Documentation",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Documentation — KleosUI",
    description:
      "Quick start, Tailwind CSS v4 & motion setup, shadcn-compatible registry, and AI agent instructions.",
    images: ["/images/og.png"],
  },
};

const TOC = [
  { id: "quick-start", label: "Quick Start" },
  { id: "tailwind", label: "Tailwind & Motion" },
  { id: "registry", label: "Registry" },
  { id: "usage", label: "Usage & Ownership" },
  { id: "agents", label: "For AI Agents" },
  { id: "license", label: "MIT License" },
] as const;

const INSTALL_DEPS_CODE = `npm install motion lucide-react`;

const TAILWIND_CSS_CODE = `@import "tailwindcss";

@theme inline {
  --color-paper: #ffffff;
  --color-ink: #0a0a0a;
  --color-primary: #111111;
}`;

const REDUCED_MOTION_CODE = `"use client";

import { MotionConfig } from "motion/react";

export function Providers({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}`;

const USAGE_EXAMPLE_CODE = `import { LiquidToggle } from "@/components/kleos/liquid-toggle";

export function SettingsRow() {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm font-medium">Reduced motion sync</span>
      <LiquidToggle defaultChecked label="Reduced motion sync" />
    </div>
  );
}`;

const REGISTRY_SCHEMA_CODE = `{
  "$schema": "https://ui.shadcn.com/schema/registry-item.json",
  "name": "liquid-toggle",
  "type": "registry:ui",
  "title": "Liquid Toggle",
  "dependencies": ["motion"],
  "files": [
    {
      "path": "components/kleos/liquid-toggle.tsx",
      "target": "@components/kleos/liquid-toggle.tsx",
      "type": "registry:ui",
      "content": "// full standalone TypeScript source"
    }
  ]
}`;

export default async function DocsPage() {
  const [depsHtml, tailwindHtml, motionHtml, usageHtml, schemaHtml] =
    await Promise.all([
      highlightCode(INSTALL_DEPS_CODE, "bash"),
      highlightCode(TAILWIND_CSS_CODE, "css"),
      highlightCode(REDUCED_MOTION_CODE, "tsx"),
      highlightCode(USAGE_EXAMPLE_CODE, "tsx"),
      highlightCode(REGISTRY_SCHEMA_CODE, "json"),
    ]);

  return (
    <div className="mx-auto max-w-[1240px] px-[clamp(20px,6vw,72px)] pt-10 pb-8 sm:pt-14">
      <div className="flex flex-col gap-12 lg:flex-row lg:items-start lg:gap-14">
        {/* Sticky left table of contents */}
        <aside
          aria-label="Documentation sections"
          className="hidden lg:block lg:w-[210px] lg:shrink-0"
        >
          <div className="sticky top-[102px]">
            <h2 className="mb-3 font-mono text-[10.5px] uppercase tracking-[0.09em] text-ink-muted">
              On this page
            </h2>
            <nav>
              <ul className="space-y-1 border-l border-ink/[0.09]">
                {TOC.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className="-ml-px block border-l border-transparent py-1.5 pl-3.5 text-[13.5px] text-ink-muted transition-colors hover:border-ink hover:text-ink"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="mt-8 border-t border-ink/[0.08] pt-5">
              <p className="mb-2 font-mono text-[10.5px] uppercase tracking-[0.09em] text-ink-muted">
                Endpoints
              </p>
              <ul className="space-y-1 font-mono text-[12px] text-ink-muted">
                <li>
                  <a
                    href="/llms.txt"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 py-1 transition-colors hover:text-ink"
                  >
                    <span>/llms.txt</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </a>
                </li>
                <li>
                  <a
                    href="/registry.json"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 py-1 transition-colors hover:text-ink"
                  >
                    <span>/registry.json</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </aside>

        {/* Main editorial documentation content */}
        <article className="min-w-0 max-w-[780px] flex-1">
          {/* Header */}
          <header className="border-b border-ink/[0.09] pb-8">
            <p className="font-mono text-[11.5px] uppercase tracking-[0.08em] text-ink-muted">
              Documentation
            </p>
            <h1 className="mt-2.5 text-[clamp(38px,5.5vw,56px)] font-[680] leading-[1.02] tracking-[-0.05em] text-ink">
              Built to copy,{" "}
              <span className="text-ink-muted">built to own.</span>
            </h1>
            <p className="mt-4 max-w-[58ch] text-[16.5px] leading-[1.6] text-ink-muted">
              KleosUI is an open-source collection of {CATALOG.length}{" "}
              standalone React motion components. There is no opaque runtime
              package to lock you in — install any component straight into your
              codebase via the shadcn-compatible registry or copy its raw TSX.
            </p>

            {/* Mobile section jump bar */}
            <nav
              aria-label="Jump to section"
              className="mt-6 flex flex-wrap gap-1.5 lg:hidden"
            >
              {TOC.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="rounded-full border border-ink/[0.11] bg-surface px-3 py-1 text-[12.5px] font-medium text-ink/80 transition-colors hover:border-ink/30 hover:text-ink"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </header>

          {/* 1. Quick Start */}
          <section
            id="quick-start"
            aria-labelledby="quick-start-heading"
            className="scroll-mt-[96px] border-b border-ink/[0.08] py-10"
          >
            <h2
              id="quick-start-heading"
              className="text-[23px] font-semibold tracking-[-0.025em] text-ink"
            >
              Quick Start
            </h2>
            <p className="mt-3 text-[15px] leading-[1.65] text-ink-muted">
              Add any component directly with the{" "}
              <code className="rounded bg-ink/[0.06] px-1.5 py-0.5 font-mono text-[13px] text-ink">
                shadcn
              </code>{" "}
              CLI. It writes the standalone component to{" "}
              <code className="rounded bg-ink/[0.06] px-1.5 py-0.5 font-mono text-[13px] text-ink">
                components/kleos/&#123;slug&#125;.tsx
              </code>{" "}
              and installs only the npm packages that component uses.
            </p>

            <div className="mt-5">
              <DocsCliQuickstart />
            </div>

            <p className="mt-4 text-[14.5px] leading-[1.65] text-ink-muted">
              Once installed, open the playground, adjust the controls, and
              choose{" "}
              <strong className="font-medium text-ink">Copy code</strong>. This
              copies a ready-to-use example with your settings.{" "}
              <strong className="font-medium text-ink">Source</strong> contains
              the reusable component itself.
            </p>

            <p className="mt-3 text-[14.5px] leading-[1.65] text-ink-muted">
              Prefer manual installation? Open any component in the{" "}
              <Link
                href="/#components"
                className="font-medium text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:decoration-ink"
              >
                catalog
              </Link>{" "}
              and copy its full source directly, or fetch raw TypeScript at{" "}
              <code className="rounded bg-ink/[0.06] px-1.5 py-0.5 font-mono text-[12.5px] text-ink">
                /source/&#123;slug&#125;.tsx
              </code>
              .
            </p>
          </section>

          {/* 2. Tailwind & Motion */}
          <section
            id="tailwind"
            aria-labelledby="tailwind-heading"
            className="scroll-mt-[96px] border-b border-ink/[0.08] py-10"
          >
            <h2
              id="tailwind-heading"
              className="text-[23px] font-semibold tracking-[-0.025em] text-ink"
            >
              Tailwind CSS v4 &amp; Motion Setup
            </h2>
            <p className="mt-3 text-[15px] leading-[1.65] text-ink-muted">
              KleosUI components target React 19, TypeScript (strict mode),
              Tailwind CSS v4, and{" "}
              <code className="rounded bg-ink/[0.06] px-1.5 py-0.5 font-mono text-[13px] text-ink">
                motion
              </code>{" "}
              (imported from{" "}
              <code className="rounded bg-ink/[0.06] px-1.5 py-0.5 font-mono text-[13px] text-ink">
                motion/react
              </code>
              ). Components with accessible overlays or primitives also use
              focused Radix UI packages (
              <code className="font-mono text-[12.5px] text-ink">
                @radix-ui/react-tabs
              </code>
              ,{" "}
              <code className="font-mono text-[12.5px] text-ink">
                @radix-ui/react-dialog
              </code>
              , or{" "}
              <code className="font-mono text-[12.5px] text-ink">
                @radix-ui/react-tooltip
              </code>
              ) listed explicitly in each component&apos;s metadata.
            </p>

            <div className="mt-5 space-y-4">
              <CodeBlock
                code={INSTALL_DEPS_CODE}
                highlightedHtml={depsHtml}
                filename="terminal"
              />
              <CodeBlock
                code={TAILWIND_CSS_CODE}
                highlightedHtml={tailwindHtml}
                filename="app/globals.css"
              />
              <CodeBlock
                code={REDUCED_MOTION_CODE}
                highlightedHtml={motionHtml}
                filename="app/providers.tsx"
              />
            </div>

            <p className="mt-4 text-[14px] leading-[1.65] text-ink-muted">
              Wrapping your application in{" "}
              <code className="rounded bg-ink/[0.06] px-1.5 py-0.5 font-mono text-[12.5px] text-ink">
                &lt;MotionConfig reducedMotion=&quot;user&quot;&gt;
              </code>{" "}
              ensures every spring transition respects the visitor&apos;s
              system-level reduced motion preference automatically.
            </p>
          </section>

          {/* 3. Registry */}
          <section
            id="registry"
            aria-labelledby="registry-heading"
            className="scroll-mt-[96px] border-b border-ink/[0.08] py-10"
          >
            <h2
              id="registry-heading"
              className="text-[23px] font-semibold tracking-[-0.025em] text-ink"
            >
              Shadcn-Compatible Registry
            </h2>
            <p className="mt-3 text-[15px] leading-[1.65] text-ink-muted">
              Every KleosUI component is published as a static{" "}
              <code className="rounded bg-ink/[0.06] px-1.5 py-0.5 font-mono text-[13px] text-ink">
                registry:ui
              </code>{" "}
              JSON item generated directly from the real repository source
              files, eliminating any drift between docs, preview, and installed
              code.
            </p>

            <div className="mt-5 overflow-hidden rounded-[14px] border border-ink/[0.09] bg-paper">
              <table className="w-full border-collapse text-left text-[13.5px]">
                <thead>
                  <tr className="border-b border-ink/[0.08] bg-surface font-mono text-[11px] uppercase tracking-[0.07em] text-ink-muted">
                    <th className="px-4 py-3 font-medium">Endpoint</th>
                    <th className="px-4 py-3 font-medium">Purpose</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/[0.07]">
                  <tr>
                    <td className="px-4 py-3 font-mono text-[12.5px]">
                      <a
                        href="/registry.json"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:decoration-ink"
                      >
                        /registry.json
                      </a>
                    </td>
                    <td className="px-4 py-3 text-ink/80">
                      Shadcn registry manifest indexing all {CATALOG.length}{" "}
                      components
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-mono text-[12.5px] text-ink">
                      /r/&#123;slug&#125;.json
                    </td>
                    <td className="px-4 py-3 text-ink/80">
                      Installable registry item with exact TSX source and npm
                      dependencies
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-mono text-[12.5px] text-ink">
                      /source/&#123;slug&#125;.tsx
                    </td>
                    <td className="px-4 py-3 text-ink/80">
                      Raw standalone TypeScript source served as plain text
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-mono text-[12.5px]">
                      <a
                        href="/llms.txt"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:decoration-ink"
                      >
                        /llms.txt
                      </a>
                    </td>
                    <td className="px-4 py-3 text-ink/80">
                      Concise markdown index tailored for AI coding agents
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="mt-5">
              <CodeBlock
                code={REGISTRY_SCHEMA_CODE}
                highlightedHtml={schemaHtml}
                filename="/r/liquid-toggle.json"
              />
            </div>
          </section>

          {/* 4. Usage & Ownership */}
          <section
            id="usage"
            aria-labelledby="usage-heading"
            className="scroll-mt-[96px] border-b border-ink/[0.08] py-10"
          >
            <h2
              id="usage-heading"
              className="text-[23px] font-semibold tracking-[-0.025em] text-ink"
            >
              Usage &amp; Customization
            </h2>
            <p className="mt-3 text-[15px] leading-[1.65] text-ink-muted">
              Each component lives in a single self-contained file under{" "}
              <code className="rounded bg-ink/[0.06] px-1.5 py-0.5 font-mono text-[13px] text-ink">
                components/kleos/
              </code>
              . Once copied into your repository, it belongs to you: adjust
              spring stiffness, swap colors, wire custom callbacks, or extend
              types without fighting wrapper abstractions.
            </p>

            <div className="mt-5">
              <CodeBlock
                code={USAGE_EXAMPLE_CODE}
                highlightedHtml={usageHtml}
                filename="app/settings/page.tsx"
              />
            </div>
          </section>

          {/* 5. For AI Agents */}
          <section
            id="agents"
            aria-labelledby="agents-heading"
            className="scroll-mt-[96px] border-b border-ink/[0.08] py-10"
          >
            <h2
              id="agents-heading"
              className="text-[23px] font-semibold tracking-[-0.025em] text-ink"
            >
              For AI Agents
            </h2>
            <p className="mt-3 text-[15px] leading-[1.65] text-ink-muted">
              KleosUI exposes clean, zero-HTML endpoints so coding agents can
              discover, inspect, and install components accurately in a single
              fetch. Copy the master prompt below or use the per-component{" "}
              <strong className="font-medium text-ink">
                Copy AI prompt
              </strong>{" "}
              action on any detail page.
            </p>

            <div className="mt-5">
              <DocsAgentPromptCard />
            </div>
          </section>

          {/* 6. License */}
          <section
            id="license"
            aria-labelledby="license-heading"
            className="scroll-mt-[96px] pt-10"
          >
            <h2
              id="license-heading"
              className="text-[23px] font-semibold tracking-[-0.025em] text-ink"
            >
              MIT License
            </h2>
            <p className="mt-3 text-[15px] leading-[1.65] text-ink-muted">
              KleosUI is free and open-source software released under the MIT
              License, copyright{" "}
              <a
                href="https://github.com/7Eshaan/KleosUI"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:decoration-ink"
              >
                7Eshaan
              </a>
              . You are welcome to use, modify, and ship these components in
              personal and commercial projects without restriction.
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}
