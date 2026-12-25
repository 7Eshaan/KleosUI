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
      <header className="sticky top-0 z-40 h-[76px] w-full border-b border-[#171715]/[0.08] bg-[#fbfaf7]/92 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1240px] items-center justify-between gap-4 px-[clamp(20px,6vw,72px)]">
          {/* Left: Logo + primary navigation */}
          <div className="flex items-center gap-9">
            <Link
              href="/"
              className="group inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#243df5] focus-visible:ring-offset-4 focus-visible:ring-offset-[#fbfaf7] rounded-sm"
            >
              <KleosWingMark className="h-[22px] w-[26px] text-[#243df5] transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              <span className="text-[17.5px] font-bold tracking-[-0.04em] text-[#171715]">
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
                  "text-[14px] font-medium tracking-[-0.01em] transition-colors",
                  isComponentsActive
                    ? "text-[#171715]"
                    : "text-[#63625d] hover:text-[#171715]",
                )}
              >
                Components
              </Link>
              <Link
                href="/docs"
                className={cn(
                  "text-[14px] font-medium tracking-[-0.01em] transition-colors",
                  isDocsActive
                    ? "text-[#243df5]"
                    : "text-[#63625d] hover:text-[#171715]",
                )}
              >
                Docs
              </Link>
            </nav>
          </div>

          {/* Right: Compact search trigger + GitHub link */}
          <div className="hidden items-center gap-5 md:flex">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search components and documentation"
              className="group inline-flex h-[34px] items-center gap-2.5 rounded-[9px] border border-[#171715]/[0.11] bg-[#f6f5f0]/80 pl-2.5 pr-2 text-[13px] text-[#5c5b56] transition-colors hover:border-[#171715]/[0.24] hover:bg-[#f2f1eb] hover:text-[#171715] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#243df5]"
            >
              <Search
                className="h-3.5 w-3.5 text-[#63625d] transition-colors group-hover:text-[#171715]"
                aria-hidden="true"
              />
              <span className="pr-2 font-normal">Search</span>
              <kbd
                aria-hidden="true"
                className="inline-flex items-center gap-0.5 rounded-[5px] border border-[#171715]/[0.1] bg-[#fbfaf7] px-1.5 py-[1px] font-mono text-[10.5px] font-medium leading-tight text-[#5c5b56]"
              >
                <span>⌘</span>
                <span>K</span>
              </kbd>
            </button>

            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[13.5px] font-medium tracking-[-0.01em] text-[#171715] transition-colors hover:text-[#243df5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#243df5] focus-visible:ring-offset-4 focus-visible:ring-offset-[#fbfaf7] rounded-sm"
            >
              <GitHubMark className="h-[16px] w-[16px] text-[#171715]" />
              <span>GitHub</span>
              <span aria-hidden="true" className="text-[12px] text-[#63625d]">
                ↗
              </span>
            </a>
          </div>

          {/* Mobile controls */}
          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[9px] border border-[#171715]/[0.11] bg-[#f6f5f0] text-[#171715] transition-colors hover:border-[#171715]/25"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>

            <Dialog.Root open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <Dialog.Trigger asChild>
                <button
                  type="button"
                  aria-label="Open menu"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[9px] border border-[#171715]/[0.11] bg-[#fbfaf7] text-[#171715] transition-colors hover:border-[#171715]/25"
                >
                  <Menu className="h-4 w-4" aria-hidden="true" />
                </button>
              </Dialog.Trigger>

              <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-50 bg-[#171715]/28 backdrop-blur-[2px]" />
                <Dialog.Content
                  aria-describedby={undefined}
                  className="fixed inset-x-0 top-0 z-50 border-b border-[#171715]/10 bg-[#fbfaf7] px-5 pb-6 pt-5 shadow-[0_18px_50px_-18px_rgba(23,23,21,0.22)] focus:outline-none"
                >
                  <Dialog.Title className="sr-only">Navigation menu</Dialog.Title>
                  <div className="flex items-center justify-between">
                    <Link
                      href="/"
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex items-center gap-2.5"
                    >
                      <KleosWingMark className="h-[22px] w-[26px] text-[#243df5]" />
                      <span className="text-[17.5px] font-bold tracking-[-0.04em] text-[#171715]">
                        KleosUI
                      </span>
                    </Link>
                    <Dialog.Close asChild>
                      <button
                        type="button"
                        aria-label="Close menu"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[9px] border border-[#171715]/[0.11] text-[#171715]"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </Dialog.Close>
                  </div>

                  <nav
                    aria-label="Mobile navigation"
                    className="mt-6 flex flex-col divide-y divide-[#171715]/[0.07]"
                  >
                    <Link
                      href="/#components"
                      onClick={() => setMobileMenuOpen(false)}
                      className="py-3.5 text-[16px] font-medium tracking-[-0.015em] text-[#171715]"
                    >
                      Components
                    </Link>
                    <Link
                      href="/docs"
                      onClick={() => setMobileMenuOpen(false)}
                      className="py-3.5 text-[16px] font-medium tracking-[-0.015em] text-[#171715]"
                    >
                      Docs
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setTimeout(() => setSearchOpen(true), 60);
                      }}
                      className="flex items-center justify-between py-3.5 text-left text-[16px] font-medium tracking-[-0.015em] text-[#171715]"
                    >
                      <span>Search catalog</span>
                      <Search className="h-4 w-4 text-[#63625d]" aria-hidden="true" />
                    </button>
                    <a
                      href={GITHUB_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-between py-3.5 text-[16px] font-medium tracking-[-0.015em] text-[#171715]"
                    >
                      <span className="inline-flex items-center gap-2">
                        <GitHubMark className="h-4 w-4" />
                        GitHub
                      </span>
                      <span aria-hidden="true" className="text-[#63625d]">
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
