'use client';

import React, { useMemo, useState } from 'react';
import {
  ExpandingDock,
  type ExpandingDockActivityBar,
  type ExpandingDockActivityData,
  type ExpandingDockMenuLink,
  type ExpandingDockPrItem,
  type ExpandingDockProjectItem,
  type ExpandingDockSocialLink,
  type ExpandingDockTabId,
} from '@/components/kleos/expanding-dock';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
import { usePlaygroundCode } from '@/lib/playground';
import portfolioCalendar from './portfolio-calendar.json';

const PORTFOLIO_ORIGIN = 'https://eshaan-dev.vercel.app';
const ACTIVITY_BAR_COUNT = 28;

const PORTFOLIO_USERNAME = '7Eshaan';
const PORTFOLIO_EMAIL = 'eshaandogra7@gmail.com';
const PORTFOLIO_RESUME_HREF = `${PORTFOLIO_ORIGIN}/Eshaan_Dogra_Resume.pdf`;

const PORTFOLIO_MENU_LINKS: readonly ExpandingDockMenuLink[] = [
  { label: 'Home', href: `${PORTFOLIO_ORIGIN}/#top`, icon: 'home' },
  { label: 'About', href: `${PORTFOLIO_ORIGIN}/#about`, icon: 'user' },
  { label: 'Projects', href: `${PORTFOLIO_ORIGIN}/#projects`, icon: 'projects' },
  {
    label: 'Tech Stack',
    href: `${PORTFOLIO_ORIGIN}/#tech-stack`,
    icon: 'layers',
  },
  {
    label: 'Contributions',
    href: `${PORTFOLIO_ORIGIN}/#contributions`,
    icon: 'sparkles',
  },
  {
    label: 'Open Source',
    href: `${PORTFOLIO_ORIGIN}/#open-source`,
    icon: 'oss',
  },
  { label: 'Games', href: `${PORTFOLIO_ORIGIN}/#games`, icon: 'games' },
  { label: 'Contact', href: `${PORTFOLIO_ORIGIN}/#contact`, icon: 'mail' },
] as const;

const PORTFOLIO_SOCIAL_LINKS: readonly ExpandingDockSocialLink[] = [
  { label: 'Twitter / X', href: 'https://x.com/eshawwn' },
  { label: 'Github', href: 'https://github.com/7Eshaan' },
  { label: 'Linkedin', href: 'https://www.linkedin.com/in/eshaan-dogra' },
] as const;

const PORTFOLIO_PROJECTS: readonly ExpandingDockProjectItem[] = [
  {
    title: 'Plewtus',
    url: 'https://github.com/7Eshaan/plewtus',
    language: 'Go',
    stars: 1,
  },
  {
    title: 'Denco',
    url: 'https://github.com/7Eshaan/denco',
    language: 'Go',
    stars: 5,
  },
  {
    title: 'Tabnaut',
    url: 'https://github.com/7Eshaan/tabnaut',
    language: 'TypeScript',
    stars: 1,
  },
  {
    title: 'Tew',
    url: 'https://github.com/7Eshaan/tew',
    language: 'Swift',
    stars: 0,
  },
] as const;

const PORTFOLIO_PRS: readonly ExpandingDockPrItem[] = [
  {
    title:
      'fix(cleaner): open on the start page again after a finished clean',
    url: 'https://github.com/vorssaint/vorssaint-utils/pull/4681',
    repo: 'vorssaint/vorssaint-utils',
    mergedAt: '2026-12-13T07:34:42Z',
    additions: 387,
    deletions: 26,
  },
  {
    title:
      'fix(config): keep the ACL and extended attributes of config.yaml on macOS',
    url: 'https://github.com/version-fox/vfox/pull/890',
    repo: 'version-fox/vfox',
    mergedAt: '2026-12-03T08:42:06Z',
    additions: 770,
    deletions: 15,
  },
  {
    title:
      'fix(admin): config summary shows the reverse proxy auth header when it is disabled',
    url: 'https://github.com/go-gitea/gitea/pull/40618',
    repo: 'go-gitea/gitea',
    mergedAt: '2026-12-03T02:01:22Z',
    additions: 0,
    deletions: 3,
  },
] as const;

interface CalendarDay {
  count?: number;
}

function buildActivityFromCalendar(): ExpandingDockActivityData {
  const rawWeeks = (portfolioCalendar.weeks ?? []) as Array<
    Array<CalendarDay | null>
  >;
  const trailingWeeks = rawWeeks.slice(-ACTIVITY_BAR_COUNT);
  const weekTotals = trailingWeeks.map((week) =>
    week.reduce((sum, day) => sum + (day?.count ?? 0), 0),
  );
  const paddedTotals =
    weekTotals.length < ACTIVITY_BAR_COUNT
      ? [
          ...Array.from(
            { length: ACTIVITY_BAR_COUNT - weekTotals.length },
            () => 0,
          ),
          ...weekTotals,
        ]
      : weekTotals;
  const maxWeekTotal = Math.max(1, ...paddedTotals);
  const weeklyBars: ExpandingDockActivityBar[] = paddedTotals.map((total) => ({
    count: total,
    intensity: Number((total / maxWeekTotal).toFixed(4)),
  }));

  const totalAdditions = PORTFOLIO_PRS.reduce(
    (sum, pr) => sum + pr.additions,
    0,
  );
  const totalDeletions = PORTFOLIO_PRS.reduce(
    (sum, pr) => sum + pr.deletions,
    0,
  );

  return {
    totalContributions: portfolioCalendar.total ?? 0,
    weeklyBars,
    prCount: PORTFOLIO_PRS.length,
    totalAdditions,
    totalDeletions,
  };
}

const PORTFOLIO_ACTIVITY: ExpandingDockActivityData =
  buildActivityFromCalendar();

const TAB_BUTTONS: ReadonlyArray<{
  id: ExpandingDockTabId | null;
  label: string;
}> = [
  { id: null, label: 'Collapsed' },
  { id: 'menu', label: 'Menu' },
  { id: 'projects', label: 'Projects' },
  { id: 'oss', label: 'OSS' },
  { id: 'activity', label: 'Activity' },
  { id: 'connect', label: 'Connect' },
] as const;

interface DockConfig {
  position: 'fixed' | 'inline';
  closeDelayMs: number;
  surfaceColor: string | null;
  accentColor: string | null;
}

const DEFAULTS: DockConfig = {
  position: 'inline',
  closeDelayMs: 120,
  surfaceColor: null,
  accentColor: null,
};

function buildUsageCode(cfg: DockConfig): string {
  const extraProps: string[] = [];

  if (cfg.position !== 'fixed') {
    extraProps.push(`      position=${JSON.stringify(cfg.position)}`);
  }
  if (cfg.closeDelayMs !== DEFAULTS.closeDelayMs) {
    extraProps.push(`      closeDelayMs={${cfg.closeDelayMs}}`);
  }
  if (cfg.surfaceColor) {
    extraProps.push(`      surfaceColor={${JSON.stringify(cfg.surfaceColor)}}`);
  }
  if (cfg.accentColor) {
    extraProps.push(`      accentColor={${JSON.stringify(cfg.accentColor)}}`);
  }

  const extraBlock = extraProps.length > 0 ? `\n${extraProps.join('\n')}` : '';

  const weeklyTotals = PORTFOLIO_ACTIVITY.weeklyBars.map((bar) => bar.count);

  return `'use client';

import {
  ExpandingDock,
  type ExpandingDockActivityData,
  type ExpandingDockMenuLink,
  type ExpandingDockPrItem,
  type ExpandingDockProjectItem,
  type ExpandingDockSocialLink,
} from '@/components/kleos/expanding-dock';

const menuLinks: readonly ExpandingDockMenuLink[] = ${JSON.stringify(
    PORTFOLIO_MENU_LINKS,
    null,
    2,
  )};

const socialLinks: readonly ExpandingDockSocialLink[] = ${JSON.stringify(
    PORTFOLIO_SOCIAL_LINKS,
    null,
    2,
  )};

const projects: readonly ExpandingDockProjectItem[] = ${JSON.stringify(
    PORTFOLIO_PROJECTS,
    null,
    2,
  )};

const prs: readonly ExpandingDockPrItem[] = ${JSON.stringify(
    PORTFOLIO_PRS,
    null,
    2,
  )};

const weeklyCounts = ${JSON.stringify(weeklyTotals)};
const maxWeekCount = Math.max(1, ...weeklyCounts);

const activity: ExpandingDockActivityData = {
  totalContributions: ${PORTFOLIO_ACTIVITY.totalContributions},
  weeklyBars: weeklyCounts.map((count) => ({
    count,
    intensity: count / maxWeekCount,
  })),
  prCount: prs.length,
  totalAdditions: prs.reduce((sum, pr) => sum + pr.additions, 0),
  totalDeletions: prs.reduce((sum, pr) => sum + pr.deletions, 0),
};

export function PortfolioDock() {
  return (
    <ExpandingDock
      username={${JSON.stringify(PORTFOLIO_USERNAME)}}
      email={${JSON.stringify(PORTFOLIO_EMAIL)}}
      resumeHref={${JSON.stringify(PORTFOLIO_RESUME_HREF)}}
      menuLinks={menuLinks}
      socialLinks={socialLinks}
      projects={projects}
      prs={prs}
      activity={activity}${extraBlock}
    />
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const { theme, mounted } = useTheme();
  const [position, setPosition] = useState<'fixed' | 'inline'>(
    DEFAULTS.position,
  );
  const [closeDelayMs, setCloseDelayMs] = useState<number>(
    DEFAULTS.closeDelayMs,
  );
  const [surfaceColor, setSurfaceColor] = useState<string | null>(
    DEFAULTS.surfaceColor,
  );
  const [accentColor, setAccentColor] = useState<string | null>(
    DEFAULTS.accentColor,
  );
  const [activeTab, setActiveTab] = useState<ExpandingDockTabId | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>(
    'Hover icons to expand, tap to toggle, Escape or click outside to close',
  );

  const isDark = mounted && theme === 'dark';
  const defaultSurfaceHex = isDark ? '#0a0a0a' : '#f4f4f5';
  const defaultAccentHex = isDark ? '#7cb87c' : '#2f7d40';

  const code = useMemo(
    () =>
      compact
        ? ''
        : buildUsageCode({
            position,
            closeDelayMs,
            surfaceColor,
            accentColor,
          }),
    [accentColor, closeDelayMs, compact, position, surfaceColor],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-end pb-0.5">
        <ExpandingDock
          username={PORTFOLIO_USERNAME}
          email={PORTFOLIO_EMAIL}
          resumeHref={PORTFOLIO_RESUME_HREF}
          menuLinks={PORTFOLIO_MENU_LINKS}
          socialLinks={PORTFOLIO_SOCIAL_LINKS}
          projects={PORTFOLIO_PROJECTS}
          prs={PORTFOLIO_PRS}
          activity={PORTFOLIO_ACTIVITY}
          position="inline"
          defaultActiveTab={null}
          panelMaxHeight={164}
          aria-label="Quick dock preview"
        />
      </div>
    );
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 text-[var(--ink,#000000)]">
      {/* Stage matching portfolio light (#ffffff) / dark (#000000) canvas with fixed headroom so dock icons stay anchored */}
      <div className="relative flex h-[430px] w-full flex-col items-center justify-end gap-3 rounded-2xl border border-neutral-200 bg-white px-2 pt-14 pb-5 dark:border-neutral-800 dark:bg-black sm:h-[420px] sm:px-6 sm:pb-6">
        <div className="absolute top-3 right-3 left-3 flex flex-wrap items-center justify-between gap-1.5 sm:top-3.5 sm:right-4 sm:left-4 sm:gap-2">
          <span className="rounded-full border border-[var(--hairline,rgba(0,0,0,0.1))] bg-[var(--surface,#ffffff)] px-2.5 py-0.5 font-mono text-[10.5px] text-[var(--ink-muted,#666666)]">
            {activeTab ? `Open · ${activeTab}` : 'Collapsed · 186×44'}
          </span>
          <span className="rounded-full border border-[var(--hairline,rgba(0,0,0,0.1))] bg-[var(--surface,#ffffff)] px-2.5 py-0.5 font-mono text-[10.5px] text-[var(--ink-muted,#666666)]">
            {position === 'fixed' ? 'Fixed to viewport' : 'Inline stage'}
          </span>
        </div>

        {position === 'fixed' && (
          <div className="my-auto flex flex-col items-center gap-2 text-center">
            <p className="max-w-xs text-xs text-[var(--ink-muted,#666666)]">
              The dock is currently anchored to the bottom of your viewport,
              just like on the live portfolio.
            </p>
            <button
              type="button"
              onClick={() => setPosition('inline')}
              className="cursor-pointer rounded-md bg-[var(--surface,#ffffff)] px-2.5 py-1 text-xs font-medium text-[var(--ink,#000000)] ring-1 ring-[var(--hairline,rgba(0,0,0,0.12))] transition-colors hover:bg-[var(--panel,#f4f4f4)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink,#000000)]"
            >
              Return dock to stage
            </button>
          </div>
        )}

        <ExpandingDock
          username={PORTFOLIO_USERNAME}
          email={PORTFOLIO_EMAIL}
          resumeHref={PORTFOLIO_RESUME_HREF}
          menuLinks={PORTFOLIO_MENU_LINKS}
          socialLinks={PORTFOLIO_SOCIAL_LINKS}
          projects={PORTFOLIO_PROJECTS}
          prs={PORTFOLIO_PRS}
          activity={PORTFOLIO_ACTIVITY}
          position={position}
          activeTab={activeTab}
          onActiveTabChange={(tab) => {
            setActiveTab(tab);
            setStatusMessage(
              tab
                ? `Active panel · ${tab}`
                : 'Collapsed · hover or tap an icon to expand',
            );
          }}
          onEmailCopy={(copiedEmail) =>
            setStatusMessage(`Copied ${copiedEmail} to clipboard`)
          }
          closeDelayMs={closeDelayMs}
          surfaceColor={surfaceColor ?? undefined}
          accentColor={accentColor ?? undefined}
          aria-label="Quick dock"
        />

        <span className="h-4 max-w-full shrink-0 truncate text-center font-mono text-[11px] leading-4 text-[var(--ink-muted,#666666)]">
          {statusMessage}
        </span>
      </div>

      {/* Controls */}
      <div
        onPointerDown={(event) => event.stopPropagation()}
        className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--hairline,rgba(0,0,0,0.1))] bg-[var(--panel,#fafafa)] p-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <div className="flex flex-col gap-2 sm:col-span-2 lg:col-span-3">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase">
            Preview Panel
          </span>
          <div className="flex flex-wrap gap-1.5">
            {TAB_BUTTONS.map((btn) => (
              <button
                key={btn.label}
                type="button"
                aria-pressed={activeTab === btn.id}
                onClick={() => {
                  setActiveTab(btn.id);
                  setStatusMessage(
                    btn.id
                      ? `Active panel · ${btn.id}`
                      : 'Collapsed · hover or focus a tab to expand',
                  );
                }}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink,#000000)] ${
                  activeTab === btn.id
                    ? 'bg-[var(--ink,#000000)] text-[var(--paper,#ffffff)]'
                    : 'bg-[var(--surface,#ffffff)] text-[var(--ink-muted,#666666)] ring-1 ring-[var(--hairline,rgba(0,0,0,0.1))] hover:text-[var(--ink,#000000)] dark:hover:bg-white/[0.06]'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase">
            Position
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { value: 'inline', label: 'Inline' },
                { value: 'fixed', label: 'Fixed bottom' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={position === opt.value}
                onClick={() => setPosition(opt.value)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink,#000000)] ${
                  position === opt.value
                    ? 'bg-[var(--ink,#000000)] text-[var(--paper,#ffffff)]'
                    : 'bg-[var(--surface,#ffffff)] text-[var(--ink-muted,#666666)] ring-1 ring-[var(--hairline,rgba(0,0,0,0.1))] hover:text-[var(--ink,#000000)] dark:hover:bg-white/[0.06]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="dock-close-delay"
              className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase"
            >
              Close Delay
            </label>
            <span className="font-mono text-xs tabular-nums text-[var(--ink-muted,#666666)]">
              {closeDelayMs}ms
            </span>
          </div>
          <input
            id="dock-close-delay"
            type="range"
            min={0}
            max={400}
            step={20}
            value={closeDelayMs}
            onChange={(e) => setCloseDelayMs(Number(e.target.value))}
            className="accent-[var(--ink,#000000)]"
          />
        </div>

        <ColorField
          label="Dock surface"
          value={surfaceColor ?? defaultSurfaceHex}
          onChange={setSurfaceColor}
        />

        <ColorField
          label="Accent"
          value={accentColor ?? defaultAccentHex}
          onChange={setAccentColor}
        />
      </div>
    </div>
  );
}

export const meta = {
  description:
    'A single-shell morphing bottom dock ported directly from the portfolio: expands from a 186×44 pill into five directional-blur panels (Menu, Projects, OSS timeline, Activity meters, and Connect with email copy) with shared-layout active pill, hover/click dismissal, Escape focus restoration, and keyboard navigation.',
  dependencies: ['lucide-react', 'motion'],
  usage: buildUsageCode({ ...DEFAULTS, position: 'fixed' }),
  props: [
    {
      name: 'username',
      type: 'string',
      default: "''",
      description:
        'GitHub username used to build the "View all repositories" link in the Projects panel when `repositoriesHref` is omitted.',
    },
    {
      name: 'email',
      type: 'string',
      default: "''",
      description:
        'Contact email displayed and copied to the clipboard in the Connect panel.',
    },
    {
      name: 'resumeHref',
      type: 'string',
      default: "''",
      description:
        'URL for the resume PDF link in the Connect panel. Leave empty to omit the row.',
    },
    {
      name: 'resumeLabel',
      type: 'string',
      default: "'Resume (PDF)'",
      description: 'Text label rendered for the resume row in the Connect panel.',
    },
    {
      name: 'repositoriesHref',
      type: 'string',
      description:
        'Optional explicit URL for the "View all repositories" row in the Projects panel.',
    },
    {
      name: 'menuLinks',
      type: 'readonly ExpandingDockMenuLink[]',
      description:
        'Section links rendered in the Menu panel with preset icon keys or custom React nodes.',
    },
    {
      name: 'socialLinks',
      type: 'readonly ExpandingDockSocialLink[]',
      default: '[]',
      description:
        'Social links rendered in the Connect panel with automatic GitHub, LinkedIn, and X glyphs.',
    },
    {
      name: 'projects',
      type: 'readonly ExpandingDockProjectItem[]',
      default: '[]',
      description:
        'Pinned repositories rendered in the Projects panel with star counts or language badges and live pulse dots.',
    },
    {
      name: 'prs',
      type: 'readonly ExpandingDockPrItem[]',
      default: '[]',
      description:
        'Merged pull requests rendered in the OSS panel as a vertical timeline with merged dates.',
    },
    {
      name: 'activity',
      type: 'ExpandingDockActivityData',
      description:
        'Annual contribution count, 28 trailing weekly bars, and merged PR additions/deletions for the Activity panel.',
    },
    {
      name: 'position',
      type: "'fixed' | 'inline'",
      default: "'fixed'",
      description:
        "Anchors the dock to the bottom of the viewport (`'fixed'`) or renders it inline inside a stage (`'inline'`).",
    },
    {
      name: 'activeTab',
      type: 'ExpandingDockTabId | null',
      description: 'Controlled active tab ID (`null` when collapsed).',
    },
    {
      name: 'defaultActiveTab',
      type: 'ExpandingDockTabId | null',
      default: 'null',
      description: 'Initial active tab ID when uncontrolled.',
    },
    {
      name: 'onActiveTabChange',
      type: '(tab: ExpandingDockTabId | null) => void',
      description: 'Fired whenever the active tab changes or collapses.',
    },
    {
      name: 'onEmailCopy',
      type: '(email: string) => void',
      description:
        'Fired when the user copies the email address from the Connect panel.',
    },
    {
      name: 'closeDelayMs',
      type: 'number',
      default: '120',
      description:
        'Delay in milliseconds before the dock collapses after pointer leave.',
    },
    {
      name: 'panelMaxHeight',
      type: 'number',
      description:
        'Optional cap on panel content height in pixels for compact embedded containers.',
    },
    {
      name: 'surfaceColor',
      type: 'string',
      description:
        'Optional custom hex background color for the dock shell; automatically adapts foreground and pill contrast.',
    },
    {
      name: 'accentColor',
      type: 'string',
      description:
        'Optional custom hex accent color for active pulse dots, copy confirmation icon, and contribution bars.',
    },
    {
      name: 'aria-label',
      type: 'string',
      default: "'Quick dock'",
      description: 'Accessible label for the dock tablist.',
    },
  ],
};
