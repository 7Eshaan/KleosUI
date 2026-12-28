"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Menu, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { ComponentSlug } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { GitHubMark, KleosWingMark } from "./brand-mark";
import { CommandSearch } from "./command-search";
import { ThemeToggle } from "./theme-toggle";

const GITHUB_URL = "https://github.com/7Eshaan/KleosUI";

interface SiteHeaderProps {
  descriptions?: Partial<Record<ComponentSlug, string>>;
}

export function SiteHeader({ descriptions }: SiteHeaderProps) {
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isComponentsActive =
    pathname === "/" || pathname.startsWith("/components");
  const isDocsActive = pathname.startsWith("/docs");

  return (
    <>
      <header className="sticky top-0 z-40 h-[76px] w-full border-b border-ink/[0.08] bg-paper/92 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1240px] items-center justify-between gap-4 px-[clamp(20px,6vw,72px)]">
          {/* Left: Logo + primary navigation */}
          <div className="flex items-center gap-9">
            <Link
              href="/"
              className="group inline-flex items-center gap-2.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-paper"
            >
              <KleosWingMark className="h-[22px] w-[26px] text-ink transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              <span className="text-[17.5px] font-semibold tracking-[-0.03em] text-ink">
                KleosUI
              </span>
            </Link>

            <nav
              aria-label="Main navigation"
              className="hidden items-center gap-7 md:flex"
            >
              <Link
                href="/#components"
                className={cn(
                  "text-[14px] font-normal tracking-[-0.01em] transition-colors",
                  isComponentsActive
                    ? "text-ink"
                    : "text-ink-muted hover:text-ink",
                )}
              >
                Components
              </Link>
              <Link
                href="/docs"
                className={cn(
                  "text-[14px] font-normal tracking-[-0.01em] transition-colors",
                  isDocsActive
                    ? "text-ink"
                    : "text-ink-muted hover:text-ink",
                )}
              >
                Docs
              </Link>
            </nav>
          </div>

          {/* Right: Compact search trigger + Theme toggle + GitHub link */}
          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-keyshortcuts="Meta+K Control+K"
              className="group inline-flex h-[34px] items-center gap-2.5 rounded-[9px] border border-ink/[0.11] bg-surface/80 pl-2.5 pr-2 text-[13px] text-ink-muted transition-colors hover:border-ink/[0.24] hover:bg-panel hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
            >
              <Search
                className="h-3.5 w-3.5 text-ink-muted transition-colors group-hover:text-ink"
                aria-hidden="true"
              />
              <span className="pr-2 font-normal">Search</span>
              <kbd className="inline-flex items-center gap-0.5 rounded-[5px] border border-ink/[0.1] bg-paper px-1.5 py-[1px] font-mono text-[10.5px] font-medium leading-tight text-ink-muted">
                <span>⌘</span>
                <span>K</span>
              </kbd>
            </button>

            <ThemeToggle size="desktop" />

            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-1.5 inline-flex items-center gap-1.5 rounded-sm text-[13.5px] font-normal tracking-[-0.01em] text-ink-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-paper"
            >
              <GitHubMark className="h-[16px] w-[16px]" />
              <span>GitHub</span>
              <span aria-hidden="true" className="text-[12px] text-ink-muted">
                ↗
              </span>
            </a>
          </div>

          {/* Mobile controls (theme toggle always visible outside menu) */}
          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle size="mobile" />

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[9px] border border-ink/[0.11] bg-surface text-ink transition-colors hover:border-ink/25 hover:bg-panel focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>

            <Dialog.Root open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <Dialog.Trigger asChild>
                <button
                  type="button"
                  aria-label="Open menu"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[9px] border border-ink/[0.11] bg-paper text-ink transition-colors hover:border-ink/25 hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
                >
                  <Menu className="h-4 w-4" aria-hidden="true" />
                </button>
              </Dialog.Trigger>

              <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[2px] dark:bg-black/75" />
                <Dialog.Content
                  aria-describedby={undefined}
                  className="fixed inset-x-0 top-0 z-50 border-b border-ink/10 bg-paper px-5 pb-6 pt-5 shadow-[0_18px_50px_-18px_rgba(0,0,0,0.18)] focus:outline-none dark:shadow-[0_24px_60px_-16px_rgba(0,0,0,0.8)]"
                >
                  <Dialog.Title className="sr-only">Navigation menu</Dialog.Title>
                  <div className="flex items-center justify-between">
                    <Link
                      href="/"
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex items-center gap-2.5"
                    >
                      <KleosWingMark className="h-[22px] w-[26px] text-ink" />
                      <span className="text-[17.5px] font-semibold tracking-[-0.03em] text-ink">
                        KleosUI
                      </span>
                    </Link>
                    <Dialog.Close asChild>
                      <button
                        type="button"
                        aria-label="Close menu"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[9px] border border-ink/[0.11] text-ink transition-colors hover:border-ink/25 hover:bg-surface"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </Dialog.Close>
                  </div>

                  <nav
                    aria-label="Mobile navigation"
                    className="mt-6 flex flex-col divide-y divide-ink/[0.07]"
                  >
                    <Link
                      href="/#components"
                      onClick={() => setMobileMenuOpen(false)}
                      className="py-3.5 text-[16px] font-normal tracking-[-0.015em] text-ink transition-colors hover:text-ink-muted"
                    >
                      Components
                    </Link>
                    <Link
                      href="/docs"
                      onClick={() => setMobileMenuOpen(false)}
                      className="py-3.5 text-[16px] font-normal tracking-[-0.015em] text-ink transition-colors hover:text-ink-muted"
                    >
                      Docs
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setTimeout(() => setSearchOpen(true), 60);
                      }}
                      className="flex items-center justify-between py-3.5 text-left text-[16px] font-normal tracking-[-0.015em] text-ink transition-colors hover:text-ink-muted"
                    >
                      <span>Search catalog</span>
                      <Search className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                    </button>
                    <a
                      href={GITHUB_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-between py-3.5 text-ink font-normal tracking-[-0.015em] text-[16px] transition-colors hover:text-ink-muted"
                    >
                      <span className="inline-flex items-center gap-2">
                        <GitHubMark className="h-4 w-4" />
                        GitHub
                      </span>
                      <span aria-hidden="true" className="text-ink-muted">
                        ↗
                      </span>
                    </a>
                  </nav>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
          </div>
        </div>
      </header>

      <CommandSearch
        open={searchOpen}
        onOpenChange={setSearchOpen}
        descriptions={descriptions}
      />
    </>
  );
}
