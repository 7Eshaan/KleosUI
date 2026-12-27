import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CodeBlock } from "@/components/site/code-block";
import {
  AgentActionStrip,
  InstallSection,
  MobileComponentSwitcher,
  PlaygroundStage,
} from "@/components/site/component-detail-client";
import { ComponentSidebar } from "@/components/site/component-sidebar";
import {
  COMPONENT_SLUGS,
  getAdjacentEntries,
  isComponentSlug,
} from "@/lib/catalog";
import { highlightCode } from "@/lib/highlight";
import { PlaygroundProvider } from "@/lib/playground";
import { getServerComponentData } from "@/lib/server-registry";

export function generateStaticParams() {
  return COMPONENT_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (!isComponentSlug(slug)) {
    return { title: "Component not found" };
  }

  const { entry, meta } = getServerComponentData(slug);
  return {
    title: entry.name,
    description: meta.description,
    alternates: {
      canonical: `/components/${entry.slug}`,
    },
    openGraph: {
      title: `${entry.name} — KleosUI`,
      description: meta.description,
      url: `/components/${entry.slug}`,
      images: [
        {
          url: "/images/og.png",
          width: 1200,
          height: 630,
          alt: `${entry.name} — KleosUI`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${entry.name} — KleosUI`,
      description: meta.description,
      images: ["/images/og.png"],
    },
  };
}

export default async function ComponentDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!isComponentSlug(slug)) {
    notFound();
  }

  const { entry, source, meta } = getServerComponentData(slug);
  const { prev, next } = getAdjacentEntries(slug);

  const sourceHtml = source ? await highlightCode(source, "tsx") : "";

  return (
    <div className="mx-auto max-w-[1240px] px-4 pt-8 pb-6 sm:px-[clamp(20px,6vw,72px)] sm:pt-11">
      <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:gap-12">
        <ComponentSidebar activeSlug={entry.slug} />

        <article className="min-w-0 flex-1">
          <PlaygroundProvider key={entry.slug} initialCode={meta.usage}>
            <MobileComponentSwitcher activeSlug={entry.slug} />

            {/* Header & breadcrumb */}
            <div className="border-b border-hairline pb-7">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11.5px] text-ink-muted">
                <Link
                  href="/#components"
                  className="transition-colors hover:text-ink"
                >
                  Components
                </Link>
                <span aria-hidden="true">/</span>
                <span className="text-ink">{entry.family}</span>
              </div>

              <div className="mt-3 flex flex-wrap items-baseline justify-between gap-3">
                <h1 className="text-[clamp(34px,5vw,48px)] font-[680] leading-[1.04] tracking-[-0.045em] text-ink">
                  {entry.name}
                </h1>
                <span className="font-mono text-[12px] text-ink-muted">
                  components/kleos/{entry.slug}.tsx
                </span>
              </div>

              <p className="mt-3.5 max-w-[62ch] text-[16px] leading-[1.58] text-ink-muted">
                {meta.description}
              </p>

              <div className="mt-5">
                <AgentActionStrip slug={entry.slug} name={entry.name} />
              </div>
            </div>

            {/* Interactive Playground: toolbar, live preview stage, and live configured Usage */}
            <section aria-labelledby="preview-heading" className="mt-7 sm:mt-8">
              <h2 id="preview-heading" className="sr-only">
                Interactive preview
              </h2>
              <PlaygroundStage
                slug={entry.slug}
                name={entry.name}
                family={entry.family}
                stageBg={entry.stageBg}
              />
            </section>

            {/* Installation */}
            <section aria-labelledby="install-heading" className="mt-12">
              <h2
                id="install-heading"
                className="mb-4 text-[20px] font-semibold tracking-[-0.025em] text-ink"
              >
                Installation
              </h2>
              <InstallSection
                slug={entry.slug}
                dependencies={meta.dependencies}
                sourceCode={source}
              />
            </section>

            {/* Full Source (clearly separate from live Playground usage) */}
            <section
              id="source"
              aria-labelledby="source-heading"
              className="mt-12 scroll-mt-[96px]"
            >
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <h2
                  id="source-heading"
                  className="text-[20px] font-semibold tracking-[-0.025em] text-ink"
                >
                  Source
                </h2>
                <span className="text-[13px] text-ink-muted">
                  Standalone TypeScript file — read directly from repository
                  source
                </span>
              </div>

              {source ? (
                <CodeBlock
                  code={source}
                  highlightedHtml={sourceHtml}
                  filename={`components/kleos/${entry.slug}.tsx`}
                  rawHref={`/source/${entry.slug}.tsx`}
                  maxHeightClass="max-h-[560px]"
                />
              ) : (
                <div className="rounded-[14px] border border-hairline bg-surface p-6 text-[13.5px] text-ink-muted">
                  Source file{" "}
                  <code className="font-mono text-ink">
                    components/kleos/{entry.slug}.tsx
                  </code>{" "}
                  is not yet present in this checkout.
                </div>
              )}
            </section>

            {/* Props documentation */}
            <section aria-labelledby="props-heading" className="mt-12">
              <h2
                id="props-heading"
                className="mb-4 text-[20px] font-semibold tracking-[-0.025em] text-ink"
              >
                Props
              </h2>

              {meta.props.length > 0 ? (
                <div className="overflow-hidden rounded-[14px] border border-hairline bg-paper dark:bg-surface">
                  <div
                    role="region"
                    aria-label={`${entry.name} props`}
                    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Keep overflow props table keyboard-scrollable (WCAG scrollable-region-focusable)
                    tabIndex={0}
                    className="kleos-scroll overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
                  >
                    <table className="w-full border-collapse text-left">
                      <thead>
                        <tr className="border-b border-hairline bg-surface font-mono text-[11px] uppercase tracking-[0.07em] text-ink-muted dark:bg-panel">
                          <th className="px-4 py-3 font-medium">Prop</th>
                          <th className="px-4 py-3 font-medium">Type</th>
                          <th className="px-4 py-3 font-medium">Default</th>
                          <th className="px-4 py-3 font-medium">Description</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-hairline text-[13.5px]">
                        {meta.props.map((prop) => (
                          <tr key={prop.name} className="align-top">
                            <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[12.5px] font-semibold text-ink">
                              {prop.name}
                            </td>
                            <td className="px-4 py-3.5 font-mono text-[12px] text-ink-muted">
                              <code className="rounded bg-ink/[0.06] px-1.5 py-0.5 text-ink">
                                {prop.type}
                              </code>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[12px] text-ink-muted">
                              {prop.default ? (
                                <code className="rounded bg-ink/[0.06] px-1.5 py-0.5 text-ink">
                                  {prop.default}
                                </code>
                              ) : (
                                <span aria-label="No default">—</span>
                              )}
                            </td>
                            <td className="min-w-[220px] px-4 py-3.5 leading-[1.55] text-ink-muted">
                              {prop.description}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="rounded-[14px] border border-hairline bg-surface px-5 py-4 text-[13.5px] text-ink-muted">
                  Inspect{" "}
                  <a
                    href="#source"
                    className="font-mono text-[12.5px] text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:decoration-ink"
                  >
                    components/kleos/{entry.slug}.tsx
                  </a>{" "}
                  for exported TypeScript prop interfaces.
                </div>
              )}
            </section>

            {/* Previous / Next component pagination */}
            <nav
              aria-label="Adjacent components"
              className="mt-14 grid grid-cols-1 gap-3 border-t border-hairline pt-8 sm:grid-cols-2"
            >
              {prev ? (
                <Link
                  href={`/components/${prev.slug}`}
                  className="group flex flex-col items-start rounded-[14px] border border-hairline bg-paper px-5 py-4 transition-colors hover:border-ink/25 hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent dark:bg-surface dark:hover:bg-panel"
                >
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted">
                    <ArrowLeft
                      className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                    Previous
                  </span>
                  <span className="mt-1.5 text-[15px] font-medium tracking-[-0.015em] text-ink">
                    {prev.name}
                  </span>
                </Link>
              ) : (
                <div className="hidden sm:block" />
              )}

              {next && (
                <Link
                  href={`/components/${next.slug}`}
                  className="group flex flex-col items-end rounded-[14px] border border-hairline bg-paper px-5 py-4 text-right transition-colors hover:border-ink/25 hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent dark:bg-surface dark:hover:bg-panel"
                >
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted">
                    Next
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="mt-1.5 text-[15px] font-medium tracking-[-0.015em] text-ink">
                    {next.name}
                  </span>
                </Link>
              )}
            </nav>
          </PlaygroundProvider>
        </article>
      </div>
    </div>
  );
}
