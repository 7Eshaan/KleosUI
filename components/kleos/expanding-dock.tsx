'use client';

import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  ArrowUpRightIcon,
  CheckIcon,
  ChevronRightIcon,
  CopyIcon,
  FileTextIcon,
  FolderGit2Icon,
  Gamepad2Icon,
  GitPullRequestIcon,
  HomeIcon,
  LayersIcon,
  MailIcon,
  SparklesIcon,
  StarIcon,
  UserIcon,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export type ExpandingDockTabId =
  | 'menu'
  | 'projects'
  | 'oss'
  | 'activity'
  | 'connect';

export type ExpandingDockMenuIcon =
  | 'home'
  | 'user'
  | 'projects'
  | 'layers'
  | 'sparkles'
  | 'oss'
  | 'games'
  | 'mail';

export interface ExpandingDockMenuLink {
  label: string;
  href: string;
  icon?: ExpandingDockMenuIcon | React.ReactNode;
}

export interface ExpandingDockSocialLink {
  label: string;
  href: string;
}

export interface ExpandingDockProjectItem {
  title: string;
  url: string;
  language: string | null;
  stars: number;
}

export interface ExpandingDockPrItem {
  title: string;
  url: string;
  repo: string;
  mergedAt: string;
  additions: number;
  deletions: number;
}

export interface ExpandingDockActivityBar {
  count: number;
  intensity: number;
}

export interface ExpandingDockActivityData {
  totalContributions: number;
  weeklyBars: readonly ExpandingDockActivityBar[];
  prCount: number;
  totalAdditions: number;
  totalDeletions: number;
}

export interface ExpandingDockProps {
  /** GitHub username used for the "View all repositories" link when `repositoriesHref` is omitted. */
  username?: string;
  /** Contact email displayed and copied in the Connect panel. */
  email?: string;
  /** URL for the resume PDF link in the Connect panel. Omit or pass empty string to hide. */
  resumeHref?: string;
  /** Label for the resume link in the Connect panel. */
  resumeLabel?: string;
  /** Optional explicit URL for the "View all repositories" row in the Projects panel. */
  repositoriesHref?: string;
  /** Navigation links rendered in the Menu panel. */
  menuLinks?: readonly ExpandingDockMenuLink[];
  /** Social profile links rendered in the Connect panel. */
  socialLinks?: readonly ExpandingDockSocialLink[];
  /** Pinned projects rendered in the Projects panel. */
  projects?: readonly ExpandingDockProjectItem[];
  /** Merged pull requests rendered in the OSS timeline panel. */
  prs?: readonly ExpandingDockPrItem[];
  /** Contribution bars and merged PR diff totals rendered in the Activity panel. */
  activity?: ExpandingDockActivityData;
  /** Anchor positioning mode: `'fixed'` floats at the bottom of the viewport; `'inline'` renders in document flow. */
  position?: 'fixed' | 'inline';
  /** Controlled active tab ID (`null` when collapsed). */
  activeTab?: ExpandingDockTabId | null;
  /** Initial active tab ID when uncontrolled. */
  defaultActiveTab?: ExpandingDockTabId | null;
  /** Fired whenever the active tab changes or the dock collapses. */
  onActiveTabChange?: (tab: ExpandingDockTabId | null) => void;
  /** Fired when the user copies the email address from the Connect panel. */
  onEmailCopy?: (email: string) => void;
  /** Delay in milliseconds before the dock collapses after the pointer leaves. */
  closeDelayMs?: number;
  /** Optional cap on panel height in pixels for compact embedded preview containers. */
  panelMaxHeight?: number;
  /** Optional custom hex background color for the dock shell. Defaults to portfolio light/dark tokens. */
  surfaceColor?: string;
  /** Optional custom hex accent color for active dots, copy check, and contribution bars. */
  accentColor?: string;
  /** Accessible label for the dock tablist. */
  'aria-label'?: string;
  /** Additional CSS classes on the outer anchor wrapper. */
  className?: string;
}

interface TabDef {
  id: ExpandingDockTabId;
  label: string;
}

const TABS: readonly TabDef[] = [
  { id: 'menu', label: 'Menu' },
  { id: 'projects', label: 'Projects' },
  { id: 'oss', label: 'OSS' },
  { id: 'activity', label: 'Activity' },
  { id: 'connect', label: 'Connect' },
] as const;

const DEFAULT_MENU_LINKS: readonly ExpandingDockMenuLink[] = [
  { label: 'Home', href: '#top', icon: 'home' },
  { label: 'About', href: '#about', icon: 'user' },
  { label: 'Projects', href: '#projects', icon: 'projects' },
  { label: 'Tech Stack', href: '#tech-stack', icon: 'layers' },
  { label: 'Contributions', href: '#contributions', icon: 'sparkles' },
  { label: 'Open Source', href: '#open-source', icon: 'oss' },
  { label: 'Games', href: '#games', icon: 'games' },
  { label: 'Contact', href: '#contact', icon: 'mail' },
] as const;

const DEFAULT_ACTIVITY: ExpandingDockActivityData = {
  totalContributions: 0,
  weeklyBars: [],
  prCount: 0,
  totalAdditions: 0,
  totalDeletions: 0,
};

const COLLAPSED_WIDTH = 186;
const COLLAPSED_HEIGHT = 44;
const EXPANDED_MAX_WIDTH = 280;
const BAR_CLEARANCE = 44;
const DIFF_BAR_COUNT = 28;

const MORPH_SPRING = {
  type: 'spring' as const,
  stiffness: 350,
  damping: 31,
  mass: 0.85,
};

const PILL_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 32,
  mass: 0.72,
};

const DOCK_STYLES = `
.kleos-bdock {
  --kd-ink: #111111;
  --kd-muted-nav: #666666;
  --kd-muted-light: #444444;
  --kd-muted: #595959;
  --kd-dim: #737373;
  --kd-accent: #2f7d40;
  --kd-project-star: #c28e18;
  --kd-contrib-3: #30a14e;
  --kd-oss-add: #1a7f37;
  --kd-oss-del: #cf222e;
  --kd-oss-block-add: #2da44e;
  --kd-oss-block-del: #cf222e;
  --kd-bg: #f4f4f5;
  --kd-pill: rgb(0 0 0 / 0.075);
  --kd-pill-hover: rgb(0 0 0 / 0.05);
  --kd-divider: rgb(0 0 0 / 0.12);
  --kd-bar-empty: rgb(0 0 0 / 0.1);
  --kd-font-sans: var(--font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif);
  --kd-font-mono: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-family: var(--kd-font-sans);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

:where(.dark, [data-theme="dark"]) .kleos-bdock,
.kleos-bdock:where(.dark, [data-theme="dark"]) {
  --kd-ink: #f5f5f5;
  --kd-muted-nav: #999999;
  --kd-muted-light: #aaaaaa;
  --kd-muted: #888888;
  --kd-dim: #777777;
  --kd-accent: #7cb87c;
  --kd-project-star: #e5b84b;
  --kd-contrib-3: #26a641;
  --kd-oss-add: #4ea854;
  --kd-oss-del: #cf5b56;
  --kd-oss-block-add: #3fb950;
  --kd-oss-block-del: #f85149;
  --kd-bg: #0a0a0a;
  --kd-pill: rgb(255 255 255 / 0.09);
  --kd-pill-hover: rgb(255 255 255 / 0.05);
  --kd-divider: rgb(255 255 255 / 0.12);
  --kd-bar-empty: rgb(255 255 255 / 0.1);
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]):not(.light) .kleos-bdock {
    --kd-ink: #f5f5f5;
    --kd-muted-nav: #999999;
    --kd-muted-light: #aaaaaa;
    --kd-muted: #888888;
    --kd-dim: #777777;
    --kd-accent: #7cb87c;
    --kd-project-star: #e5b84b;
    --kd-contrib-3: #26a641;
    --kd-oss-add: #4ea854;
    --kd-oss-del: #cf5b56;
    --kd-oss-block-add: #3fb950;
    --kd-oss-block-del: #f85149;
    --kd-bg: #0a0a0a;
    --kd-pill: rgb(255 255 255 / 0.09);
    --kd-pill-hover: rgb(255 255 255 / 0.05);
    --kd-divider: rgb(255 255 255 / 0.12);
    --kd-bar-empty: rgb(255 255 255 / 0.1);
  }
}

.kleos-bdock,
.kleos-bdock *,
.kleos-bdock *::before,
.kleos-bdock *::after {
  box-sizing: border-box;
}

:where(.kleos-bdock) a {
  color: inherit;
  text-decoration: none;
}

:where(.kleos-bdock) button {
  font-family: inherit;
  cursor: pointer;
  background: none;
  border: none;
  color: inherit;
}

.kleos-bdock[data-position="fixed"] {
  position: fixed;
  inset-inline: 0;
  bottom: max(18px, env(safe-area-inset-bottom));
  z-index: 45;
  display: flex;
  justify-content: center;
  pointer-events: none;
}

.kleos-bdock[data-position="inline"] {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: flex-end;
  width: 100%;
  max-width: 100%;
  pointer-events: none;
}

.kleos-bdock-shell {
  position: relative;
  border-radius: 22px;
  overflow: hidden;
  background-color: var(--kd-bg);
  border: none;
  box-shadow: none;
  max-width: calc(100vw - 24px);
  pointer-events: auto;
  transform: translateZ(0);
}

.kleos-bdock[data-position="inline"] .kleos-bdock-shell {
  max-width: min(100%, calc(100vw - 24px));
}

.kleos-bdock-panel-stage {
  position: absolute;
  inset-inline: 0;
  bottom: 44px;
  overflow: hidden;
}

.kleos-bdock-panel-measure {
  padding: 6px 6px 2px;
}

.kleos-bdock-panel-measure--capped {
  overflow-y: auto;
  scrollbar-width: none;
}

.kleos-bdock-panel-measure--capped::-webkit-scrollbar {
  display: none;
}

.kleos-bdock-panel-inner {
  width: 100%;
}

.kleos-bdock-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.kleos-bdock-scroll-wrap {
  position: relative;
}

.kleos-bdock-scroll {
  max-height: 232px;
  overflow-y: auto;
  scrollbar-width: none;
  padding: 4px 0 10px;
  -webkit-mask-image: linear-gradient(
    180deg,
    transparent 0%,
    #000 10px,
    #000 calc(100% - 16px),
    transparent 100%
  );
  mask-image: linear-gradient(
    180deg,
    transparent 0%,
    #000 10px,
    #000 calc(100% - 16px),
    transparent 100%
  );
}

.kleos-bdock-scroll::-webkit-scrollbar {
  display: none;
}

.kleos-bdock-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  min-height: 32px;
  padding: 6px 9px;
  border-radius: 10px;
  font-size: 12.5px;
  line-height: 17px;
  color: var(--kd-ink);
  text-align: left;
  transition:
    background-color 150ms ease,
    color 150ms ease;
}

.kleos-bdock-row:hover,
.kleos-bdock-row:focus-visible {
  background-color: var(--kd-pill-hover);
}

.kleos-bdock-row:focus-visible {
  outline: 1px solid var(--kd-ink);
  outline-offset: -1px;
}

.kleos-bdock-row--subtle {
  color: var(--kd-muted);
  font-size: 12px;
}

.kleos-bdock-row--subtle:hover,
.kleos-bdock-row--subtle:focus-visible {
  color: var(--kd-ink);
}

.kleos-bdock-row-left {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.kleos-bdock-row-left--trunc {
  min-width: 0;
}

.kleos-bdock-row-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 15px;
  height: 15px;
  color: var(--kd-muted-nav);
  flex-shrink: 0;
}

.kleos-bdock-social-glyph {
  width: 15px;
  height: 15px;
  flex-shrink: 0;
}

.kleos-bdock-row-label {
  font-weight: 450;
  letter-spacing: -0.01em;
}

.kleos-bdock-row-label--trunc {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.kleos-bdock-row-chevron {
  width: 14px;
  height: 14px;
  color: var(--kd-dim);
  flex-shrink: 0;
  transition:
    transform 180ms cubic-bezier(0.22, 1, 0.36, 1),
    color 160ms ease;
}

.kleos-bdock-row:hover .kleos-bdock-row-chevron {
  color: var(--kd-muted-light);
  transform: translateX(2px);
}

.kleos-bdock-row-meta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.kleos-bdock-star {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-family: var(--kd-font-mono);
  font-size: 11px;
  line-height: 14px;
  color: var(--kd-muted);
}

.kleos-bdock-star-icon {
  width: 11px;
  height: 11px;
  color: var(--kd-project-star);
  fill: var(--kd-project-star);
}

.kleos-bdock-muted-mono {
  font-family: var(--kd-font-mono);
  font-size: 11px;
  line-height: 14px;
  color: var(--kd-dim);
  white-space: nowrap;
}

.kleos-bdock-pulse-dot {
  position: relative;
  display: inline-flex;
  width: 7px;
  height: 7px;
  border-radius: 9999px;
  background-color: var(--kd-accent);
  flex-shrink: 0;
}

.kleos-bdock-pulse-dot--oss {
  background-color: var(--kd-oss-block-add);
}

.kleos-bdock-pulse-ring {
  position: absolute;
  inset: 0;
  border-radius: 9999px;
  background-color: inherit;
  opacity: 0.55;
}

.kleos-bdock-timeline {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.kleos-bdock-tl-row {
  display: flex;
  align-items: stretch;
  gap: 10px;
  padding: 6px 8px;
  border-radius: 12px;
  transition: background-color 150ms ease;
}

.kleos-bdock-tl-row:hover,
.kleos-bdock-tl-row:focus-visible {
  background-color: var(--kd-pill-hover);
}

.kleos-bdock-tl-row:focus-visible {
  outline: 1px solid var(--kd-ink);
  outline-offset: -1px;
}

.kleos-bdock-tl-track {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 12px;
  flex-shrink: 0;
  padding-top: 4px;
}

.kleos-bdock-tl-node {
  width: 10px;
  height: 10px;
  border-radius: 9999px;
  border: 1.5px solid var(--kd-muted-nav);
  background-color: var(--kd-bg);
  flex-shrink: 0;
}

.kleos-bdock-tl-line {
  width: 1px;
  flex: 1;
  min-height: 16px;
  margin-top: 4px;
  margin-bottom: -10px;
  background-color: var(--kd-divider);
}

.kleos-bdock-tl-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 0;
  padding-bottom: 4px;
}

.kleos-bdock-tl-title {
  font-size: 12.5px;
  line-height: 17px;
  color: var(--kd-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.kleos-bdock-tl-repo {
  font-family: var(--kd-font-mono);
  font-size: 10.5px;
  line-height: 14px;
  color: var(--kd-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.kleos-bdock-tl-meta {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  align-self: flex-start;
  padding-top: 2px;
  flex-shrink: 0;
}

.kleos-bdock-activity {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 6px 6px 8px;
}

.kleos-bdock-meter {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.kleos-bdock-meter-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  line-height: 15px;
}

.kleos-bdock-meter-title {
  color: var(--kd-muted-light);
  font-weight: 500;
}

.kleos-bdock-meter-status {
  font-family: var(--kd-font-mono);
  font-size: 11px;
  line-height: 14px;
}

.kleos-bdock-meter-status--green {
  color: var(--kd-accent);
}

.kleos-bdock-add-text {
  color: var(--kd-oss-add);
}

.kleos-bdock-del-text {
  color: var(--kd-oss-del);
}

.kleos-bdock-bars {
  display: grid;
  grid-template-columns: repeat(28, minmax(0, 1fr));
  gap: 3px;
  align-items: stretch;
  height: 30px;
}

.kleos-bdock-meter-bar {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 9999px;
}

.kleos-bdock-empty {
  margin: 0;
  padding: 16px 12px;
  font-family: var(--kd-font-mono);
  font-size: 11.5px;
  color: var(--kd-muted);
  text-align: center;
}

.kleos-bdock-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  height: 44px;
  padding: 6px;
}

.kleos-bdock-tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 32px;
  min-width: 32px;
  padding: 0 8px;
  border-radius: 14px;
  color: var(--kd-muted-nav);
  white-space: nowrap;
  transition:
    color 200ms ease,
    background-color 220ms ease;
}

.kleos-bdock-tab[data-active="true"] {
  padding: 0 11px;
  color: var(--kd-ink);
}

.kleos-bdock-tab[data-active="false"]:hover {
  background-color: var(--kd-pill-hover);
  color: var(--kd-ink);
}

.kleos-bdock-tab:focus-visible {
  outline: 1px solid var(--kd-ink);
  outline-offset: -1px;
}

.kleos-bdock-tab-pill {
  position: absolute;
  inset: 0;
  z-index: 0;
  border-radius: 14px;
  background-color: var(--kd-pill);
}

.kleos-bdock-tab-icon {
  position: relative;
  z-index: 1;
  width: 15px;
  height: 15px;
  flex-shrink: 0;
}

.kleos-bdock-tab-label-wrap {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  overflow: hidden;
}

.kleos-bdock-tab-label {
  font-size: 12px;
  line-height: 1;
  font-weight: 500;
  letter-spacing: -0.01em;
}

.kleos-bdock-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border-width: 0;
}

@keyframes kleosDockPulse {
  70%,
  100% {
    transform: scale(2.1);
    opacity: 0;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .kleos-bdock-pulse-ring {
    animation: kleosDockPulse 2.4s cubic-bezier(0, 0, 0.2, 1) infinite;
  }
}

@media (max-width: 360px) {
  .kleos-bdock-bar {
    gap: 2px;
    padding: 6px 5px;
  }

  .kleos-bdock-tab {
    min-width: 28px;
    padding: 0 6px;
  }

  .kleos-bdock-tab[data-active="true"] {
    padding: 0 9px;
  }
}
`;

function subscribeReducedMotion(cb: () => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}

function getReducedMotionSnapshot(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
}

function useHydratedReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false,
  );
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return [r, g, b];
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return [r, g, b];
  }
  return null;
}

function getRelativeLuminance(hex: string): number | null {
  const rgb = parseHexRgb(hex);
  if (!rgb) return null;
  const toLinear = (channel: number) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return (
    0.2126 * toLinear(rgb[0]) +
    0.7152 * toLinear(rgb[1]) +
    0.0722 * toLinear(rgb[2])
  );
}

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function formatCompactCount(count: number): string {
  if (count >= 1000) {
    const k = count / 1000;
    return `${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return String(count);
}

function isExternalHref(href: string): boolean {
  return /^https?:\/\//i.test(href.trim());
}

function DockTabGlyph({ id }: { id: ExpandingDockTabId }) {
  switch (id) {
    case 'menu':
      return (
        <svg
          viewBox="0 0 24 24"
          className="kleos-bdock-tab-icon"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M11.3 2.3a1.1 1.1 0 0 1 1.4 0l8 6.8a2 2 0 0 1 .7 1.5V19a3 3 0 0 1-3 3H5.6a3 3 0 0 1-3-3v-8.4a2 2 0 0 1 .7-1.5l8-6.8Z" />
        </svg>
      );
    case 'projects':
      return (
        <svg
          viewBox="0 0 24 24"
          className="kleos-bdock-tab-icon"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M3 7a3 3 0 0 1 3-3h3.2a2.5 2.5 0 0 1 1.8.8l1.2 1.2H18a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7Z" />
        </svg>
      );
    case 'oss':
      return (
        <svg
          viewBox="0 0 24 24"
          className="kleos-bdock-tab-icon"
          fill="currentColor"
          aria-hidden="true"
        >
          <circle cx="6" cy="5.5" r="3" />
          <circle cx="6" cy="18.5" r="3" />
          <circle cx="18" cy="18.5" r="3" />
          <rect x="4.75" y="7" width="2.5" height="10" rx="1.25" />
          <path
            d="M18 16.5V10a4 4 0 0 0-4-4h-2.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M13.5 3.5 11 6l2.5 2.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'activity':
      return (
        <svg
          viewBox="0 0 24 24"
          className="kleos-bdock-tab-icon"
          fill="currentColor"
          aria-hidden="true"
        >
          <rect x="3" y="11" width="4.5" height="10" rx="2" />
          <rect x="9.75" y="4" width="4.5" height="17" rx="2" />
          <rect x="16.5" y="8" width="4.5" height="13" rx="2" />
        </svg>
      );
    case 'connect':
      return (
        <svg
          viewBox="0 0 24 24"
          className="kleos-bdock-tab-icon"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M21.4 2.6a1.5 1.5 0 0 0-1.57-.35L3.3 8.1a1.5 1.5 0 0 0-.1 2.8l6.4 2.5 2.5 6.4a1.5 1.5 0 0 0 2.8-.1l5.85-16.53a1.5 1.5 0 0 0-.35-1.57Z" />
        </svg>
      );
  }
}

function MenuLinkGlyph({ icon }: { icon?: ExpandingDockMenuIcon | React.ReactNode }) {
  if (icon === undefined || icon === 'home') {
    return <HomeIcon className="kleos-bdock-row-icon" aria-hidden="true" />;
  }
  if (typeof icon !== 'string') {
    return (
      <span className="kleos-bdock-row-icon" aria-hidden="true">
        {icon}
      </span>
    );
  }
  switch (icon) {
    case 'user':
      return <UserIcon className="kleos-bdock-row-icon" aria-hidden="true" />;
    case 'projects':
      return (
        <FolderGit2Icon className="kleos-bdock-row-icon" aria-hidden="true" />
      );
    case 'layers':
      return <LayersIcon className="kleos-bdock-row-icon" aria-hidden="true" />;
    case 'sparkles':
      return (
        <SparklesIcon className="kleos-bdock-row-icon" aria-hidden="true" />
      );
    case 'oss':
      return (
        <GitPullRequestIcon
          className="kleos-bdock-row-icon"
          aria-hidden="true"
        />
      );
    case 'games':
      return (
        <Gamepad2Icon className="kleos-bdock-row-icon" aria-hidden="true" />
      );
    case 'mail':
      return <MailIcon className="kleos-bdock-row-icon" aria-hidden="true" />;
    default:
      return <HomeIcon className="kleos-bdock-row-icon" aria-hidden="true" />;
  }
}

function SocialGlyph({ label }: { label: string }) {
  const key = label.toLowerCase();
  if (key.includes('github')) {
    return (
      <svg
        viewBox="0 0 438.549 438.549"
        aria-hidden="true"
        className="kleos-bdock-social-glyph"
      >
        <path
          fill="currentColor"
          d="M409.132 114.573c-19.608-33.596-46.205-60.194-79.798-79.8-33.598-19.607-70.277-29.408-110.063-29.408-39.781 0-76.472 9.804-110.063 29.408-33.596 19.605-60.192 46.204-79.8 79.8C9.803 148.168 0 184.854 0 224.63c0 47.78 13.94 90.745 41.827 128.906 27.884 38.164 63.906 64.572 108.063 79.227 5.14.954 8.945.283 11.419-1.996 2.475-2.282 3.711-5.14 3.711-8.562 0-.571-.049-5.708-.144-15.417a2549.81 2549.81 0 01-.144-25.406l-6.567 1.136c-4.187.767-9.469 1.092-15.846 1-6.374-.089-12.991-.757-19.842-1.999-6.854-1.231-13.229-4.086-19.13-8.559-5.898-4.473-10.085-10.328-12.56-17.556l-2.855-6.57c-1.903-4.374-4.899-9.233-8.992-14.559-4.093-5.331-8.232-8.945-12.419-10.848l-1.999-1.431c-1.332-.951-2.568-2.098-3.711-3.429-1.142-1.331-1.997-2.663-2.568-3.997-.572-1.335-.098-2.43 1.427-3.289 1.525-.859 4.281-1.276 8.28-1.276l5.708.853c3.807.763 8.516 3.042 14.133 6.851 5.614 3.806 10.229 8.754 13.846 14.842 4.38 7.806 9.657 13.754 15.846 17.847 6.184 4.093 12.419 6.136 18.699 6.136 6.28 0 11.704-.476 16.274-1.423 4.565-.952 8.848-2.383 12.847-4.285 1.713-12.758 6.377-22.559 13.988-29.41-10.848-1.14-20.601-2.857-29.264-5.14-8.658-2.286-17.605-5.996-26.835-11.14-9.235-5.137-16.896-11.516-22.985-19.126-6.09-7.614-11.088-17.61-14.987-29.979-3.901-12.374-5.852-26.648-5.852-42.826 0-23.035 7.52-42.637 22.557-58.817-7.044-17.318-6.379-36.732 1.997-58.24 5.52-1.715 13.706-.428 24.554 3.853 10.85 4.283 18.794 7.952 23.84 10.994 5.046 3.041 9.089 5.618 12.135 7.708 17.705-4.947 35.976-7.421 54.818-7.421s37.117 2.474 54.823 7.421l10.849-6.849c7.419-4.57 16.18-8.758 26.262-12.565 10.088-3.805 17.802-4.853 23.134-3.138 8.562 21.509 9.325 40.922 2.279 58.24 15.036 16.18 22.559 35.787 22.559 58.817 0 16.178-1.958 30.497-5.853 42.966-3.9 12.471-8.941 22.457-15.125 29.979-6.191 7.521-13.901 13.85-23.131 18.986-9.232 5.14-18.182 8.85-26.84 11.136-8.662 2.286-18.415 4.004-29.263 5.146 9.894 8.562 14.842 22.077 14.842 40.539v60.237c0 3.422 1.19 6.279 3.572 8.562 2.379 2.279 6.136 2.95 11.276 1.995 44.163-14.653 80.185-41.062 108.068-79.226 27.88-38.161 41.825-81.126 41.825-128.906-.01-39.771-9.818-76.454-29.414-110.049z"
        />
      </svg>
    );
  }
  if (key.includes('linkedin')) {
    return (
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="kleos-bdock-social-glyph"
      >
        <path
          fill="currentColor"
          d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.063 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.063zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"
        />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="kleos-bdock-social-glyph"
    >
      <path
        fill="currentColor"
        d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"
      />
    </svg>
  );
}

export function ExpandingDock({
  username = '',
  email = '',
  resumeHref = '',
  resumeLabel = 'Resume (PDF)',
  repositoriesHref,
  menuLinks = DEFAULT_MENU_LINKS,
  socialLinks = [],
  projects = [],
  prs = [],
  activity = DEFAULT_ACTIVITY,
  position = 'fixed',
  activeTab: controlledActiveTab,
  defaultActiveTab = null,
  onActiveTabChange,
  onEmailCopy,
  closeDelayMs = 120,
  panelMaxHeight,
  surfaceColor,
  accentColor,
  'aria-label': ariaLabel = 'Quick dock',
  className,
}: ExpandingDockProps) {
  const dockId = useId();
  const reducedMotion = useHydratedReducedMotion();
  const isControlled = controlledActiveTab !== undefined;

  const [uncontrolledTab, setUncontrolledTab] =
    useState<ExpandingDockTabId | null>(defaultActiveTab);
  const [direction, setDirection] = useState(1);
  const [panelHeight, setPanelHeight] = useState(0);
  const [copied, setCopied] = useState(false);

  const activeTab = isControlled ? controlledActiveTab : uncontrolledTab;
  const isOpen = activeTab !== null;

  const rootRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Map<ExpandingDockTabId, HTMLButtonElement>>(new Map());
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevTabRef = useRef<ExpandingDockTabId | null>(activeTab);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  const cancelClose = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const setActive = useCallback(
    (nextTab: ExpandingDockTabId | null) => {
      const prevTab = prevTabRef.current;
      if (nextTab !== null && prevTab !== null && nextTab !== prevTab) {
        const prevIdx = TABS.findIndex((t) => t.id === prevTab);
        const nextIdx = TABS.findIndex((t) => t.id === nextTab);
        setDirection(nextIdx >= prevIdx ? 1 : -1);
      }
      prevTabRef.current = nextTab;
      if (!isControlled) {
        setUncontrolledTab(nextTab);
      }
      if (nextTab !== prevTab) {
        onActiveTabChange?.(nextTab);
      }
    },
    [isControlled, onActiveTabChange],
  );

  useEffect(() => {
    const prevTab = prevTabRef.current;
    if (activeTab !== null && prevTab !== null && activeTab !== prevTab) {
      const prevIdx = TABS.findIndex((t) => t.id === prevTab);
      const nextIdx = TABS.findIndex((t) => t.id === activeTab);
      setDirection(nextIdx >= prevIdx ? 1 : -1);
    }
    prevTabRef.current = activeTab;
  }, [activeTab]);

  const scheduleClose = useCallback(() => {
    cancelClose();
    const delay = Math.max(0, closeDelayMs);
    if (delay === 0) {
      setActive(null);
      return;
    }
    closeTimerRef.current = setTimeout(() => {
      setActive(null);
      closeTimerRef.current = null;
    }, delay);
  }, [cancelClose, closeDelayMs, setActive]);

  const openTab = useCallback(
    (id: ExpandingDockTabId) => {
      cancelClose();
      if (activeTab === id) return;
      setActive(id);
    },
    [activeTab, cancelClose, setActive],
  );

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        cancelClose();
        setActive(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const focusInside = Boolean(
        rootRef.current?.contains(document.activeElement),
      );
      const currentTab = prevTabRef.current;
      cancelClose();
      setActive(null);
      if (focusInside && currentTab) {
        tabRefs.current.get(currentTab)?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [cancelClose, isOpen, setActive]);

  useLayoutEffect(() => {
    const el = measureRef.current;
    if (!el) return;

    const update = () => setPanelHeight(el.offsetHeight);
    update();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [activeTab, panelMaxHeight]);

  const handleTabClick = useCallback(
    (id: ExpandingDockTabId) => {
      cancelClose();
      if (activeTab === id) {
        setActive(null);
        return;
      }
      setActive(id);
    },
    [activeTab, cancelClose, setActive],
  );

  const handleTabKeyDown = useCallback(
    (
      event: React.KeyboardEvent<HTMLButtonElement>,
      currentId: ExpandingDockTabId,
    ) => {
      const currentIdx = TABS.findIndex((t) => t.id === currentId);
      if (currentIdx === -1) return;

      let nextIdx: number | null = null;
      if (event.key === 'ArrowRight') {
        nextIdx = (currentIdx + 1) % TABS.length;
      } else if (event.key === 'ArrowLeft') {
        nextIdx = (currentIdx - 1 + TABS.length) % TABS.length;
      } else if (event.key === 'Home') {
        nextIdx = 0;
      } else if (event.key === 'End') {
        nextIdx = TABS.length - 1;
      }

      if (nextIdx !== null) {
        event.preventDefault();
        const nextTab = TABS[nextIdx];
        if (!nextTab) return;
        cancelClose();
        setActive(nextTab.id);
        tabRefs.current.get(nextTab.id)?.focus();
      }
    },
    [cancelClose, setActive],
  );

  const handleCopyEmail = useCallback(() => {
    if (!email) return;
    try {
      if (navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(email);
      } else {
        const ta = document.createElement('textarea');
        ta.value = email;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
    } catch {
      // Clipboard API unavailable
    }
    setCopied(true);
    onEmailCopy?.(email);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 1400);
  }, [email, onEmailCopy]);

  const normalizedWeeklyBars = useMemo<readonly ExpandingDockActivityBar[]>(
    () => {
      const bars = activity.weeklyBars.slice(-DIFF_BAR_COUNT);
      if (bars.length >= DIFF_BAR_COUNT) return bars;
      return [
        ...Array.from({ length: DIFF_BAR_COUNT - bars.length }, () => ({
          count: 0,
          intensity: 0,
        })),
        ...bars,
      ];
    },
    [activity.weeklyBars],
  );

  const customThemeStyle = useMemo<React.CSSProperties | undefined>(() => {
    if (!surfaceColor && !accentColor) return undefined;
    const vars: Record<string, string> = {};

    if (surfaceColor) {
      const lum = getRelativeLuminance(surfaceColor);
      const isLight = lum !== null && lum > 0.179;
      vars['--kd-bg'] = surfaceColor;
      if (isLight) {
        vars['--kd-ink'] = '#111111';
        vars['--kd-muted-nav'] = '#666666';
        vars['--kd-muted-light'] = '#444444';
        vars['--kd-muted'] = '#595959';
        vars['--kd-dim'] = '#737373';
        vars['--kd-pill'] = 'rgb(0 0 0 / 0.075)';
        vars['--kd-pill-hover'] = 'rgb(0 0 0 / 0.05)';
        vars['--kd-divider'] = 'rgb(0 0 0 / 0.12)';
        vars['--kd-bar-empty'] = 'rgb(0 0 0 / 0.1)';
      } else {
        vars['--kd-ink'] = '#f5f5f5';
        vars['--kd-muted-nav'] = '#999999';
        vars['--kd-muted-light'] = '#aaaaaa';
        vars['--kd-muted'] = '#888888';
        vars['--kd-dim'] = '#777777';
        vars['--kd-pill'] = 'rgb(255 255 255 / 0.09)';
        vars['--kd-pill-hover'] = 'rgb(255 255 255 / 0.05)';
        vars['--kd-divider'] = 'rgb(255 255 255 / 0.12)';
        vars['--kd-bar-empty'] = 'rgb(255 255 255 / 0.1)';
      }
    }

    if (accentColor) {
      vars['--kd-accent'] = accentColor;
      vars['--kd-contrib-3'] = accentColor;
      vars['--kd-oss-add'] = accentColor;
      vars['--kd-oss-block-add'] = accentColor;
    }

    return vars as React.CSSProperties;
  }, [accentColor, surfaceColor]);

  const targetWidth = isOpen ? EXPANDED_MAX_WIDTH : COLLAPSED_WIDTH;
  const targetHeight = isOpen
    ? Math.max(COLLAPSED_HEIGHT, panelHeight + BAR_CLEARANCE)
    : COLLAPSED_HEIGHT;

  const totalChanged = activity.totalAdditions + activity.totalDeletions;
  const greenBarCount =
    totalChanged === 0
      ? 0
      : activity.totalDeletions === 0
        ? DIFF_BAR_COUNT
        : Math.max(
            1,
            Math.min(
              DIFF_BAR_COUNT - 1,
              Math.round(
                (activity.totalAdditions / totalChanged) * DIFF_BAR_COUNT,
              ),
            ),
          );

  const resolvedReposHref =
    repositoriesHref ??
    (username ? `https://github.com/${username}?tab=repositories` : '');

  const scrollCapStyle =
    panelMaxHeight !== undefined
      ? ({ maxHeight: Math.max(80, panelMaxHeight - 8) } as React.CSSProperties)
      : undefined;

  const renderPanelContent = (tab: ExpandingDockTabId) => {
    switch (tab) {
      case 'menu':
        return (
          <nav className="kleos-bdock-list" aria-label="Page sections">
            {menuLinks.map((item) => {
              const external = isExternalHref(item.href);
              return (
                <a
                  key={`${item.label}-${item.href}`}
                  href={item.href}
                  target={external ? '_blank' : undefined}
                  rel={external ? 'noreferrer' : undefined}
                  className="kleos-bdock-row"
                  onClick={() => setActive(null)}
                >
                  <span className="kleos-bdock-row-left">
                    <MenuLinkGlyph icon={item.icon} />
                    <span className="kleos-bdock-row-label">{item.label}</span>
                  </span>
                  <ChevronRightIcon
                    className="kleos-bdock-row-chevron"
                    aria-hidden="true"
                  />
                </a>
              );
            })}
          </nav>
        );

      case 'projects':
        return (
          <div className="kleos-bdock-scroll-wrap">
            {projects.length > 0 ? (
              <div
                className="kleos-bdock-scroll kleos-bdock-list"
                style={scrollCapStyle}
              >
                {projects.map((project) => (
                  <a
                    key={project.url}
                    href={project.url}
                    target="_blank"
                    rel="noreferrer"
                    className="kleos-bdock-row"
                  >
                    <span className="kleos-bdock-row-left kleos-bdock-row-left--trunc">
                      <span className="kleos-bdock-row-label kleos-bdock-row-label--trunc">
                        {project.title}
                      </span>
                    </span>
                    <span className="kleos-bdock-row-meta">
                      {project.stars > 0 ? (
                        <span className="kleos-bdock-star">
                          <StarIcon
                            className="kleos-bdock-star-icon"
                            aria-hidden="true"
                          />
                          {project.stars}
                        </span>
                      ) : (
                        project.language && (
                          <span className="kleos-bdock-muted-mono">
                            {project.language}
                          </span>
                        )
                      )}
                      <span
                        className="kleos-bdock-pulse-dot"
                        aria-hidden="true"
                      >
                        <span className="kleos-bdock-pulse-ring" />
                      </span>
                    </span>
                  </a>
                ))}
                {resolvedReposHref && (
                  <a
                    href={resolvedReposHref}
                    target="_blank"
                    rel="noreferrer"
                    className="kleos-bdock-row kleos-bdock-row--subtle"
                  >
                    <span className="kleos-bdock-row-label">
                      View all repositories
                    </span>
                    <ArrowUpRightIcon
                      className="kleos-bdock-row-chevron"
                      aria-hidden="true"
                    />
                  </a>
                )}
              </div>
            ) : (
              <p className="kleos-bdock-empty">No pinned projects loaded.</p>
            )}
          </div>
        );

      case 'oss':
        return (
          <div className="kleos-bdock-scroll-wrap">
            {prs.length > 0 ? (
              <div
                className="kleos-bdock-scroll kleos-bdock-timeline"
                style={scrollCapStyle}
              >
                {prs.map((pr, index) => (
                  <a
                    key={pr.url}
                    href={pr.url}
                    target="_blank"
                    rel="noreferrer"
                    className="kleos-bdock-tl-row"
                  >
                    <span className="kleos-bdock-tl-track" aria-hidden="true">
                      <span className="kleos-bdock-tl-node" />
                      {index < prs.length - 1 && (
                        <span className="kleos-bdock-tl-line" />
                      )}
                    </span>
                    <span className="kleos-bdock-tl-body">
                      <span className="kleos-bdock-tl-title">{pr.title}</span>
                      <span className="kleos-bdock-tl-repo">{pr.repo}</span>
                    </span>
                    <span className="kleos-bdock-tl-meta">
                      <time
                        dateTime={pr.mergedAt}
                        className="kleos-bdock-muted-mono"
                      >
                        {formatShortDate(pr.mergedAt)}
                      </time>
                      <span
                        className="kleos-bdock-pulse-dot kleos-bdock-pulse-dot--oss"
                        aria-hidden="true"
                      >
                        <span className="kleos-bdock-pulse-ring" />
                      </span>
                    </span>
                  </a>
                ))}
              </div>
            ) : (
              <p className="kleos-bdock-empty">
                No merged pull requests loaded.
              </p>
            )}
          </div>
        );

      case 'activity':
        return (
          <div className="kleos-bdock-activity">
            <div className="kleos-bdock-meter">
              <div className="kleos-bdock-meter-head">
                <span className="kleos-bdock-meter-title">Contributions</span>
                <span className="kleos-bdock-meter-status kleos-bdock-meter-status--green">
                  {activity.totalContributions.toLocaleString('en-US')} / yr
                </span>
              </div>
              <div className="kleos-bdock-bars" aria-hidden="true">
                {normalizedWeeklyBars.map((bar, idx) => (
                  <span
                    key={`wk-${idx}`}
                    className="kleos-bdock-meter-bar"
                    style={{
                      backgroundColor:
                        bar.count > 0
                          ? `color-mix(in srgb, var(--kd-contrib-3) ${Math.round(32 + bar.intensity * 68)}%, transparent)`
                          : 'var(--kd-bar-empty)',
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="kleos-bdock-meter">
              <div className="kleos-bdock-meter-head">
                <span className="kleos-bdock-meter-title">
                  Merged PRs ({activity.prCount})
                </span>
                <span className="kleos-bdock-meter-status">
                  <span className="kleos-bdock-add-text">
                    +{formatCompactCount(activity.totalAdditions)}
                  </span>{' '}
                  <span className="kleos-bdock-del-text">
                    -{formatCompactCount(activity.totalDeletions)}
                  </span>
                </span>
              </div>
              <div className="kleos-bdock-bars" aria-hidden="true">
                {Array.from({ length: DIFF_BAR_COUNT }, (_, idx) => {
                  const isEmpty = totalChanged === 0;
                  const isAdd = !isEmpty && idx < greenBarCount;
                  return (
                    <span
                      key={`pr-${idx}`}
                      className="kleos-bdock-meter-bar"
                      style={{
                        backgroundColor: isEmpty
                          ? 'var(--kd-bar-empty)'
                          : isAdd
                            ? 'var(--kd-oss-block-add)'
                            : 'var(--kd-oss-block-del)',
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        );

      case 'connect':
        return (
          <div className="kleos-bdock-list">
            {email && (
              <button
                type="button"
                className="kleos-bdock-row"
                onClick={handleCopyEmail}
              >
                <span className="kleos-bdock-row-left kleos-bdock-row-left--trunc">
                  {copied ? (
                    <CheckIcon
                      className="kleos-bdock-row-icon"
                      style={{ color: 'var(--kd-accent)' }}
                      aria-hidden="true"
                    />
                  ) : (
                    <CopyIcon
                      className="kleos-bdock-row-icon"
                      aria-hidden="true"
                    />
                  )}
                  <span className="kleos-bdock-row-label kleos-bdock-row-label--trunc">
                    {copied ? 'Copied email' : email}
                  </span>
                </span>
                <span className="kleos-bdock-muted-mono">
                  {copied ? 'done' : 'copy'}
                </span>
              </button>
            )}

            {resumeHref && (
              <a
                href={resumeHref}
                target="_blank"
                rel="noreferrer"
                className="kleos-bdock-row"
              >
                <span className="kleos-bdock-row-left">
                  <FileTextIcon
                    className="kleos-bdock-row-icon"
                    aria-hidden="true"
                  />
                  <span className="kleos-bdock-row-label">{resumeLabel}</span>
                </span>
                <ArrowUpRightIcon
                  className="kleos-bdock-row-chevron"
                  aria-hidden="true"
                />
              </a>
            )}

            {socialLinks.map((social) => (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noreferrer"
                className="kleos-bdock-row"
              >
                <span className="kleos-bdock-row-left">
                  <span className="kleos-bdock-row-icon">
                    <SocialGlyph label={social.label} />
                  </span>
                  <span className="kleos-bdock-row-label">{social.label}</span>
                </span>
                <ArrowUpRightIcon
                  className="kleos-bdock-row-chevron"
                  aria-hidden="true"
                />
              </a>
            ))}
          </div>
        );
    }
  };

  const focusableTabId: ExpandingDockTabId = activeTab ?? TABS[0].id;

  return (
    <>
      <style href="kleos-expanding-dock" precedence="default">
        {DOCK_STYLES}
      </style>
      <div
        className={className ? `kleos-bdock ${className}` : 'kleos-bdock'}
        data-position={position}
        style={customThemeStyle}
      >
        <span className="kleos-bdock-sr-only" aria-live="polite">
          {copied ? 'Copied email to clipboard.' : ''}
        </span>

        <motion.div
          ref={rootRef}
          className="kleos-bdock-shell"
          data-open={isOpen ? 'true' : 'false'}
          initial={false}
          animate={{
            width: targetWidth,
            height: targetHeight,
          }}
          transition={reducedMotion ? { duration: 0 } : MORPH_SPRING}
          onPointerEnter={(event) => {
            if (event.pointerType !== 'touch') cancelClose();
          }}
          onPointerLeave={(event) => {
            if (event.pointerType !== 'touch') scheduleClose();
          }}
        >
          <div className="kleos-bdock-bar" role="tablist" aria-label={ariaLabel}>
            {TABS.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <motion.button
                  key={tab.id}
                  ref={(node) => {
                    if (node) {
                      tabRefs.current.set(tab.id, node);
                    } else {
                      tabRefs.current.delete(tab.id);
                    }
                  }}
                  id={`${dockId}-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  tabIndex={focusableTabId === tab.id ? 0 : -1}
                  aria-selected={selected}
                  aria-expanded={selected}
                  aria-controls={`${dockId}-panel-${tab.id}`}
                  aria-label={tab.label}
                  className="kleos-bdock-tab"
                  data-active={selected ? 'true' : 'false'}
                  onPointerEnter={(event) => {
                    if (event.pointerType !== 'touch') openTab(tab.id);
                  }}
                  onClick={() => handleTabClick(tab.id)}
                  onKeyDown={(event) => handleTabKeyDown(event, tab.id)}
                  layout={!reducedMotion}
                  transition={reducedMotion ? { duration: 0 } : PILL_SPRING}
                >
                  {selected && (
                    <motion.span
                      layoutId={`kleos-bdock-pill-${dockId}`}
                      className="kleos-bdock-tab-pill"
                      aria-hidden="true"
                      transition={reducedMotion ? { duration: 0 } : PILL_SPRING}
                    />
                  )}
                  <DockTabGlyph id={tab.id} />
                  <motion.span
                    className="kleos-bdock-tab-label-wrap"
                    initial={false}
                    animate={
                      selected
                        ? { width: 'auto', opacity: 1, marginLeft: 6 }
                        : { width: 0, opacity: 0, marginLeft: 0 }
                    }
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : selected
                          ? {
                              width: PILL_SPRING,
                              marginLeft: PILL_SPRING,
                              opacity: { duration: 0.16, delay: 0.06 },
                            }
                          : {
                              width: { duration: 0.16, ease: 'easeInOut' },
                              marginLeft: { duration: 0.16, ease: 'easeInOut' },
                              opacity: { duration: 0.08 },
                            }
                    }
                    aria-hidden={!selected}
                  >
                    <span className="kleos-bdock-tab-label">{tab.label}</span>
                  </motion.span>
                </motion.button>
              );
            })}
          </div>

          <AnimatePresence initial={false}>
            {activeTab && (
              <motion.div
                key="kleos-bdock-panel-stage"
                className="kleos-bdock-panel-stage"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.14 }}
              >
                <div
                  ref={measureRef}
                  className={
                    panelMaxHeight !== undefined
                      ? 'kleos-bdock-panel-measure kleos-bdock-panel-measure--capped'
                      : 'kleos-bdock-panel-measure'
                  }
                  style={
                    panelMaxHeight !== undefined
                      ? { maxHeight: panelMaxHeight }
                      : undefined
                  }
                >
                  <AnimatePresence
                    mode="popLayout"
                    initial={false}
                    custom={direction}
                  >
                    <motion.div
                      key={activeTab}
                      role="tabpanel"
                      id={`${dockId}-panel-${activeTab}`}
                      aria-labelledby={`${dockId}-tab-${activeTab}`}
                      custom={direction}
                      variants={{
                        enter: (dir: number) =>
                          reducedMotion
                            ? { opacity: 0 }
                            : {
                                opacity: 0,
                                x: dir * 22,
                                filter: 'blur(4px)',
                              },
                        center: {
                          opacity: 1,
                          x: 0,
                          filter: 'blur(0px)',
                        },
                        exit: (dir: number) =>
                          reducedMotion
                            ? { opacity: 0 }
                            : {
                                opacity: 0,
                                x: dir * -18,
                                filter: 'blur(3px)',
                              },
                      }}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={
                        reducedMotion
                          ? { duration: 0.08 }
                          : {
                              x: {
                                type: 'spring',
                                stiffness: 380,
                                damping: 32,
                                mass: 0.72,
                              },
                              opacity: { duration: 0.18, ease: 'easeOut' },
                              filter: { duration: 0.2, ease: 'easeOut' },
                            }
                      }
                      className="kleos-bdock-panel-inner"
                    >
                      {renderPanelContent(activeTab)}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </>
  );
}
