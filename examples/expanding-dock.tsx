'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Bookmark,
  Check,
  ChevronRight,
  Compass,
  Copy,
  FolderKanban,
  SlidersHorizontal,
} from 'lucide-react';
import {
  ExpandingDock,
  type ExpandingDockItem,
  type ExpandingDockSpring,
} from '@/components/kleos/expanding-dock';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
import { usePlaygroundCode } from '@/lib/playground';

type SpringKey = 'balanced' | 'snappy' | 'gentle';
type CadenceWindow = '16w' | '8w';

const SPRING_PRESETS: Record<
  SpringKey,
  { label: string; config: Required<ExpandingDockSpring> }
> = {
  balanced: {
    label: 'Balanced',
    config: { stiffness: 380, damping: 32, mass: 0.82 },
  },
  snappy: {
    label: 'Snappy',
    config: { stiffness: 480, damping: 34, mass: 0.72 },
  },
  gentle: {
    label: 'Gentle',
    config: { stiffness: 250, damping: 28, mass: 0.96 },
  },
};

const CADENCE_BARS = [
  0.24, 0.42, 0.35, 0.78, 0.56, 0.92, 0.64, 0.48, 0.85, 0.7, 0.3, 0.62, 0.95,
  0.74, 0.52, 0.88,
] as const;

const STUDIO_PROJECTS = [
  { name: 'Monolith Grid', tag: 'v2.4', note: 'Layout tokens' },
  { name: 'Kinetic Type', tag: 'v1.8', note: 'Motion system' },
  { name: 'Field Notes', tag: 'v0.9', note: 'Archive index' },
] as const;

const INDEX_SECTIONS = [
  { label: 'Overview', meta: '01' },
  { label: 'Selected Work', meta: '02' },
  { label: 'Motion Notes', meta: '03' },
  { label: 'Colophon', meta: '04' },
] as const;

const RELEASE_TOKEN = 'v2.4.0';

interface DockConfig {
  springKey: SpringKey;
  trayGap: number;
  exitGraceMs: number;
  surfaceColor: string | null;
  accentColor: string | null;
}

const DEFAULTS: DockConfig = {
  springKey: 'balanced',
  trayGap: 10,
  exitGraceMs: 160,
  surfaceColor: null,
  accentColor: null,
};

function buildUsageCode(cfg: DockConfig): string {
  const springConfig = SPRING_PRESETS[cfg.springKey].config;
  const extraProps: string[] = [];

  if (cfg.trayGap !== DEFAULTS.trayGap) {
    extraProps.push(`      trayGap={${cfg.trayGap}}`);
  }
  if (cfg.exitGraceMs !== DEFAULTS.exitGraceMs) {
    extraProps.push(`      exitGraceMs={${cfg.exitGraceMs}}`);
  }
  if (cfg.springKey !== DEFAULTS.springKey) {
    extraProps.push(
      `      spring={{ stiffness: ${springConfig.stiffness}, damping: ${springConfig.damping}, mass: ${springConfig.mass} }}`,
    );
  }
  if (cfg.surfaceColor) {
    extraProps.push(`      surfaceColor={${JSON.stringify(cfg.surfaceColor)}}`);
  }
  if (cfg.accentColor) {
    extraProps.push(`      accentColor={${JSON.stringify(cfg.accentColor)}}`);
  }

  const extraBlock = extraProps.length > 0 ? `\n${extraProps.join('\n')}` : '';

  return `'use client';

import { useState } from 'react';
import {
  Activity,
  Bookmark,
  Check,
  Compass,
  Copy,
  FolderKanban,
  SlidersHorizontal,
} from 'lucide-react';
import {
  ExpandingDock,
  type ExpandingDockItem,
} from '@/components/kleos/expanding-dock';

const cadenceBars = [
  0.24, 0.42, 0.35, 0.78, 0.56, 0.92, 0.64, 0.48, 0.85, 0.7, 0.3, 0.62, 0.95,
  0.74, 0.52, 0.88,
];

const sections = ['Overview', 'Selected Work', 'Motion Notes', 'Colophon'];

const projects = [
  { name: 'Monolith Grid', tag: 'v2.4', note: 'Layout tokens' },
  { name: 'Kinetic Type', tag: 'v1.8', note: 'Motion system' },
  { name: 'Field Notes', tag: 'v0.9', note: 'Archive index' },
];

export function StudioDock() {
  const [activeId, setActiveId] = useState<string | null>('work');
  const [activeSection, setActiveSection] = useState('Overview');
  const [selectedProject, setSelectedProject] = useState('Monolith Grid');
  const [cadenceWindow, setCadenceWindow] = useState<'16w' | '8w'>('16w');
  const [copiedToken, setCopiedToken] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);

  const visibleBars =
    cadenceWindow === '8w' ? cadenceBars.slice(-8) : cadenceBars;

  const handleCopyRelease = () => {
    void navigator.clipboard?.writeText('v2.4.0');
    setCopiedToken(true);
    window.setTimeout(() => setCopiedToken(false), 1500);
  };

  const items: ExpandingDockItem[] = [
    {
      id: 'index',
      label: 'Index',
      icon: <Compass className="h-3.5 w-3.5" />,
      panelWidth: 232,
      content: (
        <nav aria-label="Quick sections" className="flex flex-col gap-0.5">
          {sections.map((section) => {
            const isCurrent = activeSection === section;
            return (
              <button
                key={section}
                type="button"
                aria-current={isCurrent ? 'page' : undefined}
                onClick={() => setActiveSection(section)}
                className={\`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors \${isCurrent ? 'bg-current/12 font-medium' : 'hover:bg-current/10'}\`}
              >
                <span>{section}</span>
                {isCurrent ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <span className="font-mono text-[10px] opacity-50">→</span>
                )}
              </button>
            );
          })}
        </nav>
      ),
    },
    {
      id: 'work',
      label: 'Work',
      icon: <FolderKanban className="h-3.5 w-3.5" />,
      panelWidth: 274,
      content: (
        <div className="flex flex-col gap-0.5">
          {projects.map((project) => {
            const isSelected = selectedProject === project.name;
            return (
              <button
                key={project.name}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedProject(project.name)}
                className={\`flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left text-xs transition-colors \${isSelected ? 'bg-current/12' : 'hover:bg-current/10'}\`}
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium">{project.name}</span>
                  <span className="block truncate text-[11px] opacity-55">
                    {project.note}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-[10.5px] opacity-70">
                  {isSelected ? 'active' : project.tag}
                </span>
              </button>
            );
          })}
        </div>
      ),
    },
    {
      id: 'cadence',
      label: 'Cadence',
      icon: <Activity className="h-3.5 w-3.5" />,
      panelWidth: 258,
      content: (
        <div className="space-y-2.5 p-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium opacity-80">Release rhythm</span>
            <button
              type="button"
              onClick={() =>
                setCadenceWindow((prev) => (prev === '16w' ? '8w' : '16w'))
              }
              className="rounded-md border border-current/15 px-1.5 py-0.5 font-mono text-[10px] hover:bg-current/10"
            >
              {cadenceWindow === '16w' ? '16 wks' : '8 wks'}
            </button>
          </div>
          <div className="flex h-9 items-end gap-[3px]" aria-hidden="true">
            {visibleBars.map((level, i) => (
              <span
                key={i}
                style={{
                  height: \`\${Math.round(level * 100)}%\`,
                  opacity: 0.22 + level * 0.78,
                }}
                className="flex-1 rounded-full bg-current"
              />
            ))}
          </div>
        </div>
      ),
    },
    {
      id: 'actions',
      label: 'Actions',
      icon: <SlidersHorizontal className="h-3.5 w-3.5" />,
      panelWidth: 248,
      content: (
        <div className="flex flex-col gap-0.5 text-xs">
          <button
            type="button"
            onClick={handleCopyRelease}
            className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left hover:bg-current/10"
          >
            <span className="flex items-center gap-2 font-medium">
              {copiedToken ? (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5 opacity-65" aria-hidden="true" />
              )}
              {copiedToken ? 'Copied v2.4.0' : 'Copy release v2.4.0'}
            </span>
            <span className="font-mono text-[10.5px] opacity-55">
              {copiedToken ? 'done' : 'copy'}
            </span>
          </button>
          <button
            type="button"
            aria-pressed={bookmarked}
            onClick={() => setBookmarked((prev) => !prev)}
            className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left hover:bg-current/10"
          >
            <span className="flex items-center gap-2 font-medium">
              <Bookmark
                className={\`h-3.5 w-3.5 \${bookmarked ? 'fill-current' : 'opacity-65'}\`}
                aria-hidden="true"
              />
              {bookmarked ? 'Saved to shelf' : 'Bookmark layout'}
            </span>
            <span className="font-mono text-[10.5px] opacity-55">
              {bookmarked ? 'saved' : 'save'}
            </span>
          </button>
        </div>
      ),
    },
  ];

  return (
    <ExpandingDock
      items={items}
      activeId={activeId}
      onActiveIdChange={setActiveId}${extraBlock}
    />
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const { theme, mounted } = useTheme();
  const [springKey, setSpringKey] = useState<SpringKey>(DEFAULTS.springKey);
  const [trayGap, setTrayGap] = useState<number>(DEFAULTS.trayGap);
  const [exitGraceMs, setExitGraceMs] = useState<number>(DEFAULTS.exitGraceMs);
  const [surfaceColor, setSurfaceColor] = useState<string | null>(
    DEFAULTS.surfaceColor,
  );
  const [accentColor, setAccentColor] = useState<string | null>(
    DEFAULTS.accentColor,
  );

  const [activeId, setActiveId] = useState<string | null>('work');
  const [isPinned, setIsPinned] = useState<boolean>(true);
  const [activeSection, setActiveSection] = useState<string>('Overview');
  const [selectedProject, setSelectedProject] =
    useState<string>('Monolith Grid');
  const [cadenceWindow, setCadenceWindow] = useState<CadenceWindow>('16w');
  const [bookmarked, setBookmarked] = useState<boolean>(false);
  const [copiedToken, setCopiedToken] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>(
    'Hover icons to morph, tap to pin or dismiss',
  );
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const isDark = mounted && theme === 'dark';
  const defaultSurfaceHex = isDark ? '#161616' : '#111111';
  const defaultAccentHex = '#2e2e2e';

  const code = useMemo(
    () =>
      compact
        ? ''
        : buildUsageCode({
            springKey,
            trayGap,
            exitGraceMs,
            surfaceColor,
            accentColor,
          }),
    [accentColor, compact, exitGraceMs, springKey, surfaceColor, trayGap],
  );

  usePlaygroundCode(compact ? null : code);

  const handleCopyRelease = useCallback(() => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(RELEASE_TOKEN);
      }
    } catch {
      // Clipboard unavailable in restricted contexts
    }
    setCopiedToken(true);
    setStatusMessage(`Copied release ${RELEASE_TOKEN}`);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      setCopiedToken(false);
      copyTimerRef.current = null;
    }, 1500);
  }, []);

  const handleToggleCadence = useCallback(() => {
    setCadenceWindow((prev) => {
      const next: CadenceWindow = prev === '16w' ? '8w' : '16w';
      setStatusMessage(
        next === '8w'
          ? 'Cadence window set to 8 weeks'
          : 'Cadence window set to 16 weeks',
      );
      return next;
    });
  }, []);

  const handleToggleBookmark = useCallback(() => {
    setBookmarked((prev) => {
      const next = !prev;
      setStatusMessage(
        next ? 'Saved layout to shelf' : 'Removed layout from shelf',
      );
      return next;
    });
  }, []);

  const visibleBars = useMemo(
    () => (cadenceWindow === '8w' ? CADENCE_BARS.slice(-8) : CADENCE_BARS),
    [cadenceWindow],
  );

  const compactItems = useMemo<ExpandingDockItem[]>(
    () => [
      {
        id: 'home',
        label: 'Home',
        icon: <Compass className="h-3.5 w-3.5" />,
        panelWidth: 194,
        content: (
          <nav aria-label="Quick index" className="flex flex-col gap-0.5">
            {INDEX_SECTIONS.slice(0, 3).map((section) => {
              const isCurrent = activeSection === section.label;
              return (
                <button
                  key={section.label}
                  type="button"
                  aria-current={isCurrent ? 'page' : undefined}
                  onClick={() => setActiveSection(section.label)}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-1 text-left text-[11.5px] transition-colors focus-visible:outline-1 focus-visible:outline-current ${
                    isCurrent ? 'bg-current/12' : 'hover:bg-current/10'
                  }`}
                >
                  <span className="truncate font-medium">{section.label}</span>
                  {isCurrent ? (
                    <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                  ) : (
                    <span className="font-mono text-[10px] opacity-50">
                      {section.meta}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        ),
      },
      {
        id: 'work',
        label: 'Work',
        icon: <FolderKanban className="h-3.5 w-3.5" />,
        panelWidth: 212,
        content: (
          <div className="flex flex-col gap-0.5">
            {STUDIO_PROJECTS.map((project) => {
              const isSelected = selectedProject === project.name;
              return (
                <button
                  key={project.name}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedProject(project.name)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1 text-left text-[11.5px] transition-colors focus-visible:outline-1 focus-visible:outline-current ${
                    isSelected ? 'bg-current/12' : 'hover:bg-current/10'
                  }`}
                >
                  <span className="truncate font-medium">{project.name}</span>
                  <span className="shrink-0 font-mono text-[10px] opacity-65">
                    {isSelected ? 'active' : project.tag}
                  </span>
                </button>
              );
            })}
          </div>
        ),
      },
      {
        id: 'logs',
        label: 'Logs',
        icon: <Activity className="h-3.5 w-3.5" />,
        panelWidth: 204,
        content: (
          <div className="space-y-1.5 px-1.5 py-1">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="font-medium opacity-75">Cadence</span>
              <button
                type="button"
                onClick={handleToggleCadence}
                className="cursor-pointer rounded border border-current/15 px-1.5 py-0.5 font-mono text-[9.5px] opacity-75 transition-colors hover:bg-current/10 focus-visible:outline-1 focus-visible:outline-current"
              >
                {cadenceWindow === '16w' ? '16 wks' : '8 wks'}
              </button>
            </div>
            <div className="flex h-7 items-end gap-[2.5px]" aria-hidden="true">
              {visibleBars.map((level, index) => (
                <span
                  key={index}
                  style={{
                    height: `${Math.round(level * 100)}%`,
                    opacity: 0.25 + level * 0.75,
                  }}
                  className="flex-1 rounded-full bg-current"
                />
              ))}
            </div>
          </div>
        ),
      },
      {
        id: 'pins',
        label: 'Pins',
        icon: <SlidersHorizontal className="h-3.5 w-3.5" />,
        panelWidth: 200,
        content: (
          <div className="flex flex-col gap-0.5">
            <button
              type="button"
              onClick={handleCopyRelease}
              className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1 text-left text-[11px] transition-colors hover:bg-current/10 focus-visible:outline-1 focus-visible:outline-current"
            >
              <span className="truncate font-medium">
                {copiedToken ? `Copied ${RELEASE_TOKEN}` : `Copy ${RELEASE_TOKEN}`}
              </span>
              {copiedToken ? (
                <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
              ) : (
                <Copy
                  className="h-3 w-3 shrink-0 opacity-60"
                  aria-hidden="true"
                />
              )}
            </button>

            <button
              type="button"
              aria-pressed={bookmarked}
              onClick={handleToggleBookmark}
              className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1 text-left text-[11px] transition-colors focus-visible:outline-1 focus-visible:outline-current ${
                bookmarked ? 'bg-current/12' : 'hover:bg-current/10'
              }`}
            >
              <span className="truncate font-medium">
                {bookmarked ? 'Saved to shelf' : 'Bookmark layout'}
              </span>
              <Bookmark
                className={`h-3 w-3 shrink-0 ${bookmarked ? 'fill-current' : 'opacity-60'}`}
                aria-hidden="true"
              />
            </button>
          </div>
        ),
      },
    ],
    [
      activeSection,
      bookmarked,
      cadenceWindow,
      copiedToken,
      handleCopyRelease,
      handleToggleBookmark,
      handleToggleCadence,
      selectedProject,
      visibleBars,
    ],
  );

  const fullItems = useMemo<ExpandingDockItem[]>(
    () => [
      {
        id: 'index',
        label: 'Index',
        icon: <Compass className="h-3.5 w-3.5" />,
        panelWidth: 232,
        content: (
          <nav aria-label="Quick sections" className="flex flex-col gap-0.5">
            {INDEX_SECTIONS.map((section) => {
              const isCurrent = activeSection === section.label;
              return (
                <button
                  key={section.label}
                  type="button"
                  aria-current={isCurrent ? 'page' : undefined}
                  onClick={() => {
                    setActiveSection(section.label);
                    setStatusMessage(`Active section · ${section.label}`);
                  }}
                  className={`group flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-[12.5px] transition-colors focus-visible:outline-1 focus-visible:outline-current ${
                    isCurrent ? 'bg-current/12' : 'hover:bg-current/10'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="font-mono text-[10.5px] opacity-45">
                      {section.meta}
                    </span>
                    <span className="font-medium tracking-[-0.01em]">
                      {section.label}
                    </span>
                  </span>
                  {isCurrent ? (
                    <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronRight
                      className="h-3.5 w-3.5 opacity-45 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:opacity-80"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        ),
      },
      {
        id: 'work',
        label: 'Work',
        icon: <FolderKanban className="h-3.5 w-3.5" />,
        panelWidth: 274,
        content: (
          <div className="flex flex-col gap-0.5">
            {STUDIO_PROJECTS.map((project) => {
              const isSelected = selectedProject === project.name;
              return (
                <button
                  key={project.name}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setSelectedProject(project.name);
                    setStatusMessage(
                      `Selected ${project.name} (${project.tag})`,
                    );
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition-colors focus-visible:outline-1 focus-visible:outline-current ${
                    isSelected ? 'bg-current/12' : 'hover:bg-current/10'
                  }`}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[12.5px] font-medium tracking-[-0.01em]">
                      {project.name}
                    </span>
                    <span className="block truncate text-[11px] opacity-55">
                      {project.note}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-md border border-current/15 px-1.5 py-0.5 font-mono text-[10.5px] opacity-75">
                    {isSelected ? 'active' : project.tag}
                  </span>
                </button>
              );
            })}
          </div>
        ),
      },
      {
        id: 'cadence',
        label: 'Cadence',
        icon: <Activity className="h-3.5 w-3.5" />,
        panelWidth: 258,
        content: (
          <div className="space-y-3 p-2">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11.5px]">
                <span className="font-medium opacity-80">Release rhythm</span>
                <button
                  type="button"
                  onClick={handleToggleCadence}
                  className="cursor-pointer rounded-md border border-current/15 px-1.5 py-0.5 font-mono text-[10.5px] opacity-75 transition-colors hover:bg-current/10 focus-visible:outline-1 focus-visible:outline-current"
                >
                  {cadenceWindow === '16w' ? '16 wks' : '8 wks'}
                </button>
              </div>
              <div className="flex h-9 items-end gap-[3px]" aria-hidden="true">
                {visibleBars.map((level, index) => (
                  <span
                    key={index}
                    style={{
                      height: `${Math.round(level * 100)}%`,
                      opacity: 0.22 + level * 0.78,
                    }}
                    className="flex-1 rounded-full bg-current"
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-current/10 pt-2 text-[11px]">
              <span className="opacity-60">Shipped snapshots</span>
              <span className="font-mono font-medium">
                {cadenceWindow === '16w' ? '24 builds' : '13 builds'}
              </span>
            </div>
          </div>
        ),
      },
      {
        id: 'actions',
        label: 'Actions',
        icon: <SlidersHorizontal className="h-3.5 w-3.5" />,
        panelWidth: 248,
        content: (
          <div className="flex flex-col gap-0.5">
            <button
              type="button"
              onClick={handleCopyRelease}
              className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-[12px] transition-colors hover:bg-current/10 focus-visible:outline-1 focus-visible:outline-current"
            >
              <span className="flex min-w-0 items-center gap-2">
                {copiedToken ? (
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Copy
                    className="h-3.5 w-3.5 shrink-0 opacity-65"
                    aria-hidden="true"
                  />
                )}
                <span className="truncate font-medium">
                  {copiedToken
                    ? `Copied ${RELEASE_TOKEN}`
                    : `Copy release ${RELEASE_TOKEN}`}
                </span>
              </span>
              <span className="shrink-0 font-mono text-[10.5px] opacity-55">
                {copiedToken ? 'done' : 'copy'}
              </span>
            </button>

            <button
              type="button"
              aria-pressed={bookmarked}
              onClick={handleToggleBookmark}
              className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-[12px] transition-colors focus-visible:outline-1 focus-visible:outline-current ${
                bookmarked ? 'bg-current/12' : 'hover:bg-current/10'
              }`}
            >
              <span className="flex items-center gap-2">
                <Bookmark
                  className={`h-3.5 w-3.5 shrink-0 ${bookmarked ? 'fill-current' : 'opacity-65'}`}
                  aria-hidden="true"
                />
                <span className="font-medium">
                  {bookmarked ? 'Saved to shelf' : 'Bookmark layout'}
                </span>
              </span>
              <span className="shrink-0 font-mono text-[10.5px] opacity-55">
                {bookmarked ? 'saved' : 'save'}
              </span>
            </button>
          </div>
        ),
      },
    ],
    [
      activeSection,
      bookmarked,
      cadenceWindow,
      copiedToken,
      handleCopyRelease,
      handleToggleBookmark,
      handleToggleCadence,
      selectedProject,
      visibleBars,
    ],
  );

  if (compact) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-end pb-0.5">
        <ExpandingDock
          items={compactItems}
          defaultActiveId="work"
          panelWidth={210}
          panelMaxHeight={148}
          trayGap={8}
          exitGraceMs={150}
          aria-label="Compact expanding dock preview"
        />
      </div>
    );
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 text-[var(--ink,#000000)]">
      {/* Stage with generous headroom above the dock for morphing trays */}
      <div className="relative flex min-h-[300px] w-full flex-col items-center justify-end gap-4 rounded-2xl border border-neutral-200 bg-neutral-50 px-4 pt-12 pb-6 dark:border-neutral-800 dark:bg-neutral-900/60 sm:min-h-[320px] sm:px-6">
        <div className="absolute top-3.5 right-4 left-4 flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full border border-[var(--hairline,rgba(0,0,0,0.1))] bg-[var(--surface,#ffffff)] px-2.5 py-0.5 font-mono text-[10.5px] text-[var(--ink-muted,#666666)]">
            {activeId
              ? `${isPinned ? 'Pinned' : 'Previewing'} · ${activeId}`
              : 'Collapsed'}
          </span>
          <span className="rounded-full border border-[var(--hairline,rgba(0,0,0,0.1))] bg-[var(--surface,#ffffff)] px-2.5 py-0.5 font-mono text-[10.5px] text-[var(--ink-muted,#666666)]">
            {activeSection} · {selectedProject}
          </span>
        </div>

        <ExpandingDock
          items={fullItems}
          activeId={activeId}
          onActiveIdChange={setActiveId}
          onPinnedChange={setIsPinned}
          onItemSelect={(id) => setStatusMessage(`Pinned ${id} section`)}
          trayGap={trayGap}
          exitGraceMs={exitGraceMs}
          spring={SPRING_PRESETS[springKey].config}
          surfaceColor={surfaceColor ?? undefined}
          accentColor={accentColor ?? undefined}
          aria-label="Studio navigation dock"
        />

        <span className="text-center font-mono text-[11px] text-[var(--ink-muted,#666666)]">
          {statusMessage}
        </span>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--hairline,rgba(0,0,0,0.1))] bg-[var(--panel,#fafafa)] p-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase">
            Spring Feel
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(['balanced', 'snappy', 'gentle'] as const).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={springKey === key}
                onClick={() => setSpringKey(key)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink,#000000)] ${
                  springKey === key
                    ? 'bg-[var(--ink,#000000)] text-[var(--paper,#ffffff)]'
                    : 'bg-[var(--surface,#ffffff)] text-[var(--ink-muted,#666666)] ring-1 ring-[var(--hairline,rgba(0,0,0,0.1))] hover:text-[var(--ink,#000000)] dark:hover:bg-white/[0.06]'
                }`}
              >
                {SPRING_PRESETS[key].label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="dock-tray-gap"
              className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase"
            >
              Tray Gap
            </label>
            <span className="font-mono text-xs tabular-nums text-[var(--ink-muted,#666666)]">
              {trayGap}px
            </span>
          </div>
          <input
            id="dock-tray-gap"
            type="range"
            min={4}
            max={20}
            step={2}
            value={trayGap}
            onChange={(e) => setTrayGap(Number(e.target.value))}
            className="accent-[var(--ink,#000000)]"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="dock-exit-grace"
              className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase"
            >
              Exit Grace
            </label>
            <span className="font-mono text-xs tabular-nums text-[var(--ink-muted,#666666)]">
              {exitGraceMs}ms
            </span>
          </div>
          <input
            id="dock-exit-grace"
            type="range"
            min={0}
            max={400}
            step={20}
            value={exitGraceMs}
            onChange={(e) => setExitGraceMs(Number(e.target.value))}
            className="accent-[var(--ink,#000000)]"
          />
        </div>

        <ColorField
          label="Dock surface"
          value={surfaceColor ?? defaultSurfaceHex}
          onChange={setSurfaceColor}
        />

        <ColorField
          label="Active pill"
          value={accentColor ?? defaultAccentHex}
          onChange={setAccentColor}
        />

        <div className="flex flex-col justify-end gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase">
            Tray State
          </span>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (activeId) {
                  setActiveId(null);
                  setIsPinned(false);
                  setStatusMessage('Dismissed tray');
                } else {
                  setActiveId('work');
                  setIsPinned(true);
                  setStatusMessage('Opened work section');
                }
              }}
              className="cursor-pointer rounded-md bg-[var(--surface,#ffffff)] px-2.5 py-1 text-xs font-medium text-[var(--ink-muted,#666666)] ring-1 ring-[var(--hairline,rgba(0,0,0,0.1))] transition-colors hover:text-[var(--ink,#000000)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink,#000000)] dark:hover:bg-white/[0.06]"
            >
              {activeId ? 'Dismiss tray' : 'Open tray'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'A tactile dark pill dock whose active icon expands to show its label while a floating tray above morphs width and height per section. Includes gap and exit grace, tap-to-pin dismissal, Escape focus restoration, and arrow-key navigation.',
  dependencies: ['lucide-react', 'motion'],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'items',
      type: 'readonly ExpandingDockItem[]',
      description:
        'Dock sections with id, label, icon, optional custom tray content, optional per-section panelWidth, and disabled flag.',
    },
    {
      name: 'activeId',
      type: 'string | null',
      description: 'Controlled active section ID (`null` when collapsed).',
    },
    {
      name: 'defaultActiveId',
      type: 'string | null',
      default: 'null',
      description: 'Initial active section ID when uncontrolled.',
    },
    {
      name: 'onActiveIdChange',
      type: '(id: string | null) => void',
      description: 'Fired whenever the active dock section changes or closes.',
    },
    {
      name: 'onItemSelect',
      type: '(id: string) => void',
      description:
        'Fired when a user clicks, taps, or activates a tab via Enter/Space.',
    },
    {
      name: 'onPinnedChange',
      type: '(pinned: boolean) => void',
      description:
        'Fired when the tray is pinned by tap/click or unpinned on dismiss.',
    },
    {
      name: 'panelWidth',
      type: 'number',
      default: '264',
      description:
        'Fallback tray width in pixels when an item omits `panelWidth`.',
    },
    {
      name: 'panelMaxHeight',
      type: 'number',
      default: '260',
      description:
        'Maximum tray content height in pixels before vertical scrolling.',
    },
    {
      name: 'trayGap',
      type: 'number',
      default: '10',
      description:
        'Vertical gap in pixels between the dock pill bar and floating tray (covered by an invisible pointer bridge).',
    },
    {
      name: 'exitGraceMs',
      type: 'number',
      default: '160',
      description:
        'Grace period in milliseconds before an unpinned tray dismisses on pointer leave.',
    },
    {
      name: 'spring',
      type: '{ stiffness?: number; damping?: number; mass?: number }',
      default: '{ stiffness: 380, damping: 32, mass: 0.82 }',
      description:
        'Spring physics applied to tab pill expansion and tray dimension morphing.',
    },
    {
      name: 'surfaceColor',
      type: 'string',
      description:
        'Optional hex surface color for the dock pill and tray; automatically computes contrasting foreground tones.',
    },
    {
      name: 'accentColor',
      type: 'string',
      description:
        'Optional hex background color for the active tab pill highlight with automatic ink contrast.',
    },
    {
      name: 'aria-label',
      type: 'string',
      default: "'Expanding dock'",
      description: 'Accessible label for the underlying tablist.',
    },
  ],
};
