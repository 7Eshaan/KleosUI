"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { ArrowUpRight, BookOpen, Component, FileCode2, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { CATALOG, type ComponentSlug } from "@/lib/catalog";
import { cn } from "@/lib/cn";

export interface SearchItem {
  id: string;
  label: string;
  subtitle: string;
  category: string;
  href: string;
  kind: "component" | "doc" | "endpoint";
  keywords: string;
}

const DOC_ITEMS: SearchItem[] = [
  {
    id: "doc-quickstart",
    label: "Quick Start",
    subtitle: "Install components via CLI or copy standalone TSX files",
    category: "Docs",
    href: "/docs#quick-start",
    kind: "doc",
    keywords: "install setup cli manual getting started",
  },
  {
    id: "doc-tailwind",
    label: "Tailwind CSS v4 & Motion Setup",
    subtitle: "Configure Tailwind v4 and motion/react in your app",
    category: "Docs",
    href: "/docs#tailwind",
    kind: "doc",
    keywords: "tailwind css v4 framer motion setup",
  },
  {
    id: "doc-registry",
    label: "Shadcn-Compatible Registry",
    subtitle: "Install any item directly from /r/{slug}.json",
    category: "Docs",
    href: "/docs#registry",
    kind: "doc",
    keywords: "shadcn registry json manifest cli",
  },
  {
    id: "doc-agents",
    label: "For AI Agents & llms.txt",
    subtitle: "Machine-readable endpoints, raw source URLs, and prompts",
    category: "Docs",
    href: "/docs#agents",
    kind: "doc",
    keywords: "llms txt agent ai prompt raw source",
  },
  {
    id: "doc-license",
    label: "MIT License",
    subtitle: "Free for personal and commercial projects",
    category: "Docs",
    href: "/docs#license",
    kind: "doc",
    keywords: "mit license open source 7eshaan",
  },
  {
    id: "endpoint-llms",
    label: "/llms.txt",
    subtitle: "Agent-friendly plain text catalog index",
    category: "Index",
    href: "/llms.txt",
    kind: "endpoint",
    keywords: "llms txt ai index raw",
  },
  {
    id: "endpoint-registry",
    label: "/registry.json",
    subtitle: "Shadcn registry manifest for all 14 components",
    category: "Index",
    href: "/registry.json",
    kind: "endpoint",
    keywords: "registry json manifest shadcn",
  },
];

interface CommandSearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  descriptions?: Partial<Record<ComponentSlug, string>>;
}

export function CommandSearch({
  open,
  onOpenChange,
  descriptions,
}: CommandSearchProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const allItems = useMemo<SearchItem[]>(() => {
    const componentItems: SearchItem[] = CATALOG.map((entry) => ({
      id: `comp-${entry.slug}`,
      label: entry.name,
      subtitle: descriptions?.[entry.slug] ?? entry.fallbackDescription,
      category: entry.family,
      href: `/components/${entry.slug}`,
      kind: "component",
      keywords: `${entry.slug} ${entry.name} ${entry.family}`,
    }));
    return [...componentItems, ...DOC_ITEMS];
  }, [descriptions]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems;
    const terms = q.split(/\s+/);
    return allItems.filter((item) => {
      const haystack =
        `${item.label} ${item.subtitle} ${item.category} ${item.keywords}`.toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }, [allItems, query]);

  const safeActiveIndex =
    filtered.length === 0 ? 0 : Math.min(activeIndex, filtered.length - 1);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) return;
    const activeEl = listRef.current?.querySelector<HTMLElement>(
      `[data-search-index="${safeActiveIndex}"]`,
    );
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [safeActiveIndex, open]);

  function handleOpenChange(nextOpen: boolean) {
    onOpenChange(nextOpen);
    if (!nextOpen) {
      setQuery("");
      setActiveIndex(0);
    }
  }

  function navigateTo(item: SearchItem) {
    handleOpenChange(false);
    if (item.kind === "endpoint") {
      window.open(item.href, "_blank", "noopener,noreferrer");
      return;
    }
    router.push(item.href);
  }

  function handleInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (filtered.length > 0) {
        setActiveIndex((prev) => (prev + 1) % filtered.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (filtered.length > 0) {
        setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filtered[safeActiveIndex];
      if (target) navigateTo(target);
    }
  }

  const componentResults = filtered.filter((i) => i.kind === "component");
  const otherResults = filtered.filter((i) => i.kind !== "component");

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#171715]/28 backdrop-blur-[2px] data-[state=open]:animate-in" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            inputRef.current?.focus();
          }}
          className="fixed left-1/2 top-[13vh] z-50 w-[calc(100vw-2rem)] max-w-[580px] -translate-x-1/2 overflow-hidden rounded-[16px] border border-[#171715]/12 bg-[#fbfaf7] shadow-[0_24px_70px_-20px_rgba(23,23,21,0.22)] focus:outline-none"
        >
          <Dialog.Title className="sr-only">Search KleosUI</Dialog.Title>

          <div className="flex items-center gap-3 border-b border-[#171715]/[0.08] px-4 py-3.5">
            <Search className="h-4 w-4 shrink-0 text-[#63625d]" aria-hidden="true" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleInputKeyDown}
              placeholder="Search components, families, docs..."
              aria-label="Search components and documentation"
              className="w-full bg-transparent text-[14.5px] text-[#171715] placeholder:text-[#666560] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setActiveIndex(0);
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="rounded-md p-1 text-[#63625d] transition-colors hover:bg-[#171715]/[0.06] hover:text-[#171715]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close search"
                className="rounded border border-[#171715]/12 bg-[#f3f2ec] px-1.5 py-0.5 font-mono text-[10.5px] text-[#5c5b56] transition-colors hover:text-[#171715]"
              >
                ESC
              </button>
            </Dialog.Close>
          </div>

          <div
            ref={listRef}
            id="kleos-command-list"
            aria-label="Search results"
            className="kleos-scroll max-h-[min(60vh,420px)] overflow-y-auto p-2"
          >
            {filtered.length === 0 ? (
              <div className="px-4 py-12 text-center">
                <p className="text-[14px] font-medium text-[#171715]">
                  No results for &ldquo;{query}&rdquo;
                </p>
                <p className="mt-1 text-[12.5px] text-[#63625d]">
                  Try searching for a component name, family, or docs topic.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {componentResults.length > 0 && (
                  <div>
                    <div className="px-2.5 pb-1 pt-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#63625d]">
                      Components ({componentResults.length})
                    </div>
                    <div className="space-y-0.5">
                      {componentResults.map((item) => {
                        const globalIndex = filtered.indexOf(item);
                        const isActive = globalIndex === safeActiveIndex;
                        return (
                          <button
                            key={item.id}
                            id={`kleos-search-option-${item.id}`}
                            aria-current={isActive ? "true" : undefined}
                            data-search-index={globalIndex}
                            type="button"
                            onMouseEnter={() => setActiveIndex(globalIndex)}
                            onClick={() => navigateTo(item)}
                            className={cn(
                              "flex w-full items-center justify-between gap-3 rounded-[10px] px-2.5 py-2 text-left transition-colors",
                              isActive
                                ? "bg-[#243df5]/[0.08] text-[#171715]"
                                : "text-[#171715] hover:bg-[#171715]/[0.04]",
                            )}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <Component
                                className={cn(
                                  "h-3.5 w-3.5 shrink-0",
                                  isActive ? "text-[#243df5]" : "text-[#63625d]",
                                )}
                                aria-hidden="true"
                              />
                              <div className="min-w-0">
                                <div className="truncate text-[13.5px] font-medium tracking-[-0.01em]">
                                  {item.label}
                                </div>
                                <div className="truncate text-[12px] text-[#63625d]">
                                  {item.subtitle}
                                </div>
                              </div>
                            </div>
                            <span
                              className={cn(
                                "shrink-0 rounded-full px-2 py-0.5 font-mono text-[10.5px]",
                                isActive
                                  ? "bg-[#243df5] text-[#fbfaf7]"
                                  : "bg-[#171715]/[0.05] text-[#5c5b56]",
                              )}
                            >
                              {item.category}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {otherResults.length > 0 && (
                  <div>
                    <div className="px-2.5 pb-1 pt-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#63625d]">
                      Documentation &amp; Registry
                    </div>
                    <div className="space-y-0.5">
                      {otherResults.map((item) => {
                        const globalIndex = filtered.indexOf(item);
                        const isActive = globalIndex === safeActiveIndex;
                        const Icon = item.kind === "doc" ? BookOpen : FileCode2;
                        return (
                          <button
                            key={item.id}
                            id={`kleos-search-option-${item.id}`}
                            aria-current={isActive ? "true" : undefined}
                            data-search-index={globalIndex}
                            type="button"
                            onMouseEnter={() => setActiveIndex(globalIndex)}
                            onClick={() => navigateTo(item)}
                            className={cn(
                              "flex w-full items-center justify-between gap-3 rounded-[10px] px-2.5 py-2 text-left transition-colors",
                              isActive
                                ? "bg-[#243df5]/[0.08] text-[#171715]"
                                : "text-[#171715] hover:bg-[#171715]/[0.04]",
                            )}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <Icon
                                className={cn(
                                  "h-3.5 w-3.5 shrink-0",
                                  isActive ? "text-[#243df5]" : "text-[#63625d]",
                                )}
                                aria-hidden="true"
                              />
                              <div className="min-w-0">
                                <div className="truncate text-[13.5px] font-medium tracking-[-0.01em]">
                                  {item.label}
                                </div>
                                <div className="truncate text-[12px] text-[#63625d]">
                                  {item.subtitle}
                                </div>
                              </div>
                            </div>
                            <ArrowUpRight
                              className={cn(
                                "h-3.5 w-3.5 shrink-0",
                                isActive ? "text-[#243df5]" : "text-[#63625d]",
                              )}
                              aria-hidden="true"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-[#171715]/[0.08] bg-[#f6f5f0] px-4 py-2 font-mono text-[11px] text-[#63625d]">
            <div className="flex items-center gap-3">
              <span>↑↓ navigate</span>
              <span>↵ open</span>
            </div>
            <span>KleosUI Catalog</span>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
