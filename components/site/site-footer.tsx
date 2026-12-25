import Link from "next/link";
import { GitHubMark, KleosWingMark } from "./brand-mark";

const GITHUB_URL = "https://github.com/7Eshaan/KleosUI";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-[#171715]/[0.09] bg-[#fbfaf7]">
      <div className="mx-auto max-w-[1240px] px-[clamp(20px,6vw,72px)] py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:items-start">
          <div className="md:col-span-6">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <KleosWingMark className="h-[20px] w-[24px] text-[#243df5]" />
              <span className="text-[16.5px] font-bold tracking-[-0.04em] text-[#171715]">
                KleosUI
              </span>
            </Link>
            <p className="mt-3 max-w-[38ch] text-[14px] leading-[1.6] text-[#63625d]">
              Free, open-source React components with finely tuned motion.
              Standalone TypeScript files designed to copy, inspect, and own.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-6 md:justify-items-end">
            <div>
              <h2 className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#63625d]">
                Catalog
              </h2>
              <ul className="mt-3 space-y-2.5 text-[13.5px] text-[#55544f]">
                <li>
                  <Link
                    href="/#components"
                    className="transition-colors hover:text-[#171715]"
                  >
                    All components
                  </Link>
                </li>
                <li>
                  <Link
                    href="/docs"
                    className="transition-colors hover:text-[#171715]"
                  >
                    Quick start
                  </Link>
                </li>
                <li>
                  <Link
                    href="/docs#tailwind"
                    className="transition-colors hover:text-[#171715]"
                  >
                    Tailwind setup
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#63625d]">
                Registry
              </h2>
              <ul className="mt-3 space-y-2.5 text-[13.5px] text-[#55544f]">
                <li>
                  <a
                    href="/registry.json"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-[12.5px] transition-colors hover:text-[#243df5]"
                  >
                    registry.json
                  </a>
                </li>
                <li>
                  <a
                    href="/llms.txt"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-[12.5px] transition-colors hover:text-[#243df5]"
                  >
                    llms.txt
                  </a>
                </li>
                <li>
                  <Link
                    href="/docs#agents"
                    className="transition-colors hover:text-[#171715]"
                  >
                    For AI agents
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#63625d]">
                Project
              </h2>
              <ul className="mt-3 space-y-2.5 text-[13.5px] text-[#55544f]">
                <li>
                  <a
                    href={GITHUB_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 transition-colors hover:text-[#171715]"
                  >
                    <GitHubMark className="h-3.5 w-3.5" />
                    <span>GitHub</span>
                    <span aria-hidden="true" className="text-[11px]">
                      ↗
                    </span>
                  </a>
                </li>
                <li>
                  <Link
                    href="/docs#license"
                    className="transition-colors hover:text-[#171715]"
                  >
                    MIT License
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-[#171715]/[0.07] pt-6 text-[12.5px] text-[#63625d] sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 7Eshaan · MIT Licensed</p>
          <p className="font-mono text-[11.5px] text-[#63625d]">
            React 19 · Tailwind CSS v4 · motion
          </p>
        </div>
      </div>
    </footer>
  );
}
