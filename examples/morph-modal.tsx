'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Globe,
  Lock,
  Share2,
  ShieldAlert,
} from 'lucide-react';
import {
  MorphModal,
  MorphModalTrigger,
  MorphModalContent,
  MorphModalHeader,
  MorphModalTitle,
  MorphModalDescription,
  MorphModalBody,
  MorphModalFooter,
  MorphModalClose,
  type MorphModalSpring,
} from '@/components/kleos/morph-modal';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
import { usePlaygroundCode } from '@/lib/playground';

function getContrastTextColor(hex: string): '#000000' | '#ffffff' {
  const clean = hex.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#ffffff';
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  const luminance =
    0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance > 0.179 ? '#000000' : '#ffffff';
}

const SPRING_PRESETS: Record<
  string,
  { label: string; config: Required<MorphModalSpring> }
> = {
  snappy: {
    label: 'Snappy',
    config: { stiffness: 420, damping: 32, mass: 0.8 },
  },
  fluid: {
    label: 'Fluid',
    config: { stiffness: 320, damping: 28, mass: 0.9 },
  },
  gentle: {
    label: 'Gentle',
    config: { stiffness: 220, damping: 25, mass: 1.0 },
  },
};

export const meta = {
  description:
    'Open a dialog that expands from its trigger and folds back on close. Focus returns to the trigger when you dismiss it.',
  dependencies: ['motion', '@radix-ui/react-dialog', 'lucide-react'],
  usage: `import {
  MorphModal,
  MorphModalTrigger,
  MorphModalContent,
  MorphModalHeader,
  MorphModalTitle,
  MorphModalDescription,
  MorphModalBody,
  MorphModalFooter,
  MorphModalClose,
} from '@/components/kleos/morph-modal';

export function ShareDialog() {
  return (
    <MorphModal>
      <MorphModalTrigger>Share document</MorphModalTrigger>
      <MorphModalContent>
        <MorphModalHeader>
          <MorphModalTitle>Share workspace</MorphModalTitle>
          <MorphModalDescription>
            Manage link access and collaborator permissions.
          </MorphModalDescription>
        </MorphModalHeader>
        <MorphModalBody>Interactive settings here.</MorphModalBody>
        <MorphModalFooter>
          <MorphModalClose asChild>
            <button type="button">Done</button>
          </MorphModalClose>
        </MorphModalFooter>
      </MorphModalContent>
    </MorphModal>
  );
}`,
  props: [
    {
      name: 'open',
      type: 'boolean',
      description: 'Controlled open state of the modal.',
    },
    {
      name: 'defaultOpen',
      type: 'boolean',
      default: 'false',
      description: 'Initial open state when uncontrolled.',
    },
    {
      name: 'onOpenChange',
      type: '(open: boolean) => void',
      description: 'Callback invoked when the modal opens or closes.',
    },
    {
      name: 'closeOnEscape',
      type: 'boolean',
      default: 'true',
      description: 'Whether pressing Escape dismisses the modal.',
    },
    {
      name: 'closeOnOutsideClick',
      type: 'boolean',
      default: 'true',
      description: 'Whether clicking the backdrop outside dismisses the modal.',
    },
    {
      name: 'backdropBlur',
      type: 'number',
      default: '8',
      description: 'Gaussian blur radius in pixels applied to the backdrop overlay.',
    },
    {
      name: 'spring',
      type: '{ stiffness?: number; damping?: number; mass?: number }',
      default: '{ stiffness: 360, damping: 30, mass: 0.85 }',
      description: 'Spring parameters driving the shared-geometry morph transition.',
    },
    {
      name: 'MorphModalTrigger.asChild',
      type: 'boolean',
      default: 'false',
      description: 'Merges trigger behavior and geometry capture onto its child element.',
    },
    {
      name: 'MorphModalContent.showCloseButton',
      type: 'boolean',
      default: 'true',
      description: 'Renders the accessible top-right dismiss button.',
    },
    {
      name: 'MorphModalContent.panelRadius',
      type: 'number',
      default: '20',
      description: 'Target border radius in pixels when expanded.',
    },
  ],
};

function SharePanelContent({
  access,
  onAccessChange,
  role,
  onRoleChange,
  copied,
  onCopy,
  onRevoke,
  showNested,
  accentColor,
}: {
  access: 'private' | 'public';
  onAccessChange: (next: 'private' | 'public') => void;
  role: 'viewer' | 'editor';
  onRoleChange: (next: 'viewer' | 'editor') => void;
  copied: boolean;
  onCopy: () => void;
  onRevoke: () => void;
  showNested: boolean;
  accentColor?: string | null;
}) {
  const accentStyle = accentColor
    ? {
        backgroundColor: accentColor,
        color: getContrastTextColor(accentColor),
      }
    : undefined;

  return (
    <>
      <MorphModalHeader>
        <MorphModalTitle>Share Design Spec</MorphModalTitle>
        <MorphModalDescription>
          Control who can inspect tokens and copy the live document URL.
        </MorphModalDescription>
      </MorphModalHeader>

      <MorphModalBody className="flex flex-col gap-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-3.5 dark:border-neutral-800 dark:bg-neutral-900">
          <div className="flex min-w-0 items-center gap-3">
            <span
              style={access === 'public' ? accentStyle : undefined}
              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                access === 'public'
                  ? accentStyle
                    ? ''
                    : 'bg-neutral-950 text-white dark:bg-white dark:text-black'
                  : 'bg-neutral-200/80 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400'
              }`}
            >
              {access === 'public' ? (
                <Globe className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Lock className="h-4 w-4" aria-hidden="true" />
              )}
            </span>
            <div className="flex min-w-0 flex-col">
              <span className="text-sm font-medium text-neutral-950 dark:text-neutral-50">
                {access === 'public' ? 'Anyone with link' : 'Restricted access'}
              </span>
              <span className="text-xs text-neutral-600 dark:text-neutral-400">
                {access === 'public'
                  ? `External visitors can ${role === 'editor' ? 'edit' : 'view'}`
                  : 'Only invited team members'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onAccessChange(access === 'public' ? 'private' : 'public')
            }
            className="shrink-0 cursor-pointer rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-neutral-950 transition-colors hover:border-neutral-400 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-50 dark:hover:border-neutral-500 dark:hover:bg-neutral-800 dark:focus-visible:outline-white"
          >
            {access === 'public' ? 'Make private' : 'Enable link'}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 dark:border-neutral-800 dark:bg-neutral-900">
          <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
            Default permission
          </span>
          <div className="inline-flex rounded-lg bg-neutral-200/80 p-0.5 dark:bg-neutral-800">
            {(['viewer', 'editor'] as const).map((level) => (
              <button
                key={level}
                type="button"
                aria-pressed={role === level}
                onClick={() => onRoleChange(level)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-neutral-950 dark:focus-visible:outline-white ${
                  role === level
                    ? 'bg-white text-neutral-950 shadow-xs dark:bg-neutral-950 dark:text-white'
                    : 'text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>
      </MorphModalBody>

      <MorphModalFooter className="flex-wrap justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onCopy}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-950 transition-colors hover:border-neutral-400 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-50 dark:hover:border-neutral-500 dark:hover:bg-neutral-800 dark:focus-visible:outline-white"
          >
            {copied ? (
              <>
                <Check
                  style={accentColor ? { color: accentColor } : undefined}
                  className={`h-3.5 w-3.5 ${accentColor ? '' : 'text-neutral-950 dark:text-white'}`}
                  aria-hidden="true"
                />
                Copied URL
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy link
              </>
            )}
          </button>

          {showNested && access === 'public' ? (
            <MorphModal>
              <MorphModalTrigger className="rounded-lg border-neutral-300 bg-white px-2.5 py-1.5 text-xs text-neutral-700 shadow-none hover:border-neutral-950 hover:bg-neutral-100 hover:text-neutral-950 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-white dark:hover:bg-neutral-800 dark:hover:text-white">
                Revoke…
              </MorphModalTrigger>
              <MorphModalContent className="max-w-sm">
                <MorphModalHeader>
                  <MorphModalTitle className="flex items-center gap-2">
                    <ShieldAlert
                      className="h-4 w-4 text-neutral-950 dark:text-white"
                      aria-hidden="true"
                    />
                    Revoke public link?
                  </MorphModalTitle>
                  <MorphModalDescription>
                    Visitors using the shared URL will lose access immediately.
                  </MorphModalDescription>
                </MorphModalHeader>
                <MorphModalFooter>
                  <MorphModalClose asChild>
                    <button
                      type="button"
                      className="cursor-pointer rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-950 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-50 dark:hover:bg-neutral-800 dark:focus-visible:outline-white"
                    >
                      Cancel
                    </button>
                  </MorphModalClose>
                  <MorphModalClose asChild>
                    <button
                      type="button"
                      onClick={onRevoke}
                      className="cursor-pointer rounded-lg bg-neutral-950 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:bg-white dark:text-black dark:hover:bg-neutral-200 dark:focus-visible:outline-white"
                    >
                      Revoke access
                    </button>
                  </MorphModalClose>
                </MorphModalFooter>
              </MorphModalContent>
            </MorphModal>
          ) : null}
        </div>

        <MorphModalClose asChild>
          <button
            type="button"
            style={accentStyle}
            className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-medium transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:focus-visible:outline-white ${
              accentStyle
                ? 'hover:opacity-90'
                : 'bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200'
            }`}
          >
            Done
          </button>
        </MorphModalClose>
      </MorphModalFooter>
    </>
  );
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const { theme, mounted } = useTheme();
  const [open, setOpen] = useState<boolean>(false);
  const [access, setAccess] = useState<'private' | 'public'>('public');
  const [role, setRole] = useState<'viewer' | 'editor'>('viewer');
  const [copied, setCopied] = useState<boolean>(false);
  const copyTimerRef = useRef<number | null>(null);

  const [closeOnEscape, setCloseOnEscape] = useState<boolean>(true);
  const [closeOnOutsideClick, setCloseOnOutsideClick] = useState<boolean>(true);
  const [backdropBlur, setBackdropBlur] = useState<number>(8);
  const [springKey, setSpringKey] = useState<string>('snappy');
  const [showCloseButton, setShowCloseButton] = useState<boolean>(true);
  const [panelRadius, setPanelRadius] = useState<number>(20);
  const [accentColor, setAccentColor] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const activeSpring = SPRING_PRESETS[springKey] ?? SPRING_PRESETS.snappy;
  const defaultAccentHex = mounted && theme === 'dark' ? '#ffffff' : '#0a0a0a';
  const accentStyle = accentColor
    ? {
        backgroundColor: accentColor,
        color: getContrastTextColor(accentColor),
      }
    : undefined;

  const generatedCode = useMemo(() => {
    if (compact) return null;

    const modalProps: string[] = [
      '      open={open}',
      '      onOpenChange={setOpen}',
      `      closeOnEscape={${closeOnEscape}}`,
      `      closeOnOutsideClick={${closeOnOutsideClick}}`,
      `      backdropBlur={${backdropBlur}}`,
      `      spring={{ stiffness: ${activeSpring.config.stiffness}, damping: ${activeSpring.config.damping}, mass: ${activeSpring.config.mass} }}`,
    ];

    const contentProps: string[] = [];
    if (!showCloseButton) {
      contentProps.push('showCloseButton={false}');
    }
    if (panelRadius !== 20) {
      contentProps.push(`panelRadius={${panelRadius}}`);
    }
    const contentOpenTag =
      contentProps.length > 0
        ? `      <MorphModalContent ${contentProps.join(' ')}>`
        : '      <MorphModalContent>';

    const contrastInk = accentColor
      ? getContrastTextColor(accentColor)
      : undefined;
    const badgeTag = accentColor
      ? `        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl" style={{ backgroundColor: ${JSON.stringify(accentColor)}, color: ${JSON.stringify(contrastInk)} }}>`
      : '        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-950 text-white dark:bg-white dark:text-black">';
    const doneButtonLines = accentColor
      ? [
          '            <button',
          '              type="button"',
          `              style={{ backgroundColor: ${JSON.stringify(accentColor)}, color: ${JSON.stringify(contrastInk)} }}`,
          '              className="rounded-lg px-3.5 py-1.5 text-xs font-medium"',
          '            >',
        ]
      : [
          '            <button',
          '              type="button"',
          '              className="rounded-lg bg-neutral-950 px-3.5 py-1.5 text-xs font-medium text-white dark:bg-white dark:text-black"',
          '            >',
        ];

    return [
      "'use client';",
      '',
      "import { useState } from 'react';",
      "import { Share2 } from 'lucide-react';",
      'import {',
      '  MorphModal,',
      '  MorphModalTrigger,',
      '  MorphModalContent,',
      '  MorphModalHeader,',
      '  MorphModalTitle,',
      '  MorphModalDescription,',
      '  MorphModalBody,',
      '  MorphModalFooter,',
      '  MorphModalClose,',
      "} from '@/components/kleos/morph-modal';",
      '',
      'export function ShareModalExample() {',
      '  const [open, setOpen] = useState(false);',
      `  const [access, setAccess] = useState<'private' | 'public'>(${JSON.stringify(access)});`,
      `  const [role, setRole] = useState<'viewer' | 'editor'>(${JSON.stringify(role)});`,
      '',
      '  return (',
      '    <MorphModal',
      ...modalProps,
      '    >',
      '      <MorphModalTrigger className="gap-3 rounded-2xl px-4 py-3 text-left">',
      badgeTag,
      '          <Share2 className="h-4 w-4" />',
      '        </span>',
      '        <span className="flex flex-col">',
      '          <span className="text-sm font-semibold">Share Design Spec</span>',
      '          <span className="text-xs opacity-70">',
      "            {access === 'public' ? `Anyone with link · ${role}` : 'Restricted to workspace'}",
      '          </span>',
      '        </span>',
      '      </MorphModalTrigger>',
      '',
      contentOpenTag,
      '        <MorphModalHeader>',
      '          <MorphModalTitle>Share Design Spec</MorphModalTitle>',
      '          <MorphModalDescription>',
      '            Control who can inspect tokens and copy the live document URL.',
      '          </MorphModalDescription>',
      '        </MorphModalHeader>',
      '        <MorphModalBody className="flex flex-col gap-3">',
      '          <button',
      '            type="button"',
      "            onClick={() => setAccess(access === 'public' ? 'private' : 'public')}",
      '            className="rounded-lg border border-neutral-200 px-3 py-2 text-left text-xs font-medium dark:border-neutral-800"',
      '          >',
      "            Access: {access === 'public' ? 'Anyone with link' : 'Restricted'}",
      '          </button>',
      '          <button',
      '            type="button"',
      "            onClick={() => setRole(role === 'viewer' ? 'editor' : 'viewer')}",
      '            className="rounded-lg border border-neutral-200 px-3 py-2 text-left text-xs font-medium dark:border-neutral-800"',
      '          >',
      '            Permission: {role}',
      '          </button>',
      '        </MorphModalBody>',
      '        <MorphModalFooter>',
      '          <MorphModalClose asChild>',
      ...doneButtonLines,
      '              Done',
      '            </button>',
      '          </MorphModalClose>',
      '        </MorphModalFooter>',
      '      </MorphModalContent>',
      '    </MorphModal>',
      '  );',
      '}',
    ].join('\n');
  }, [
    compact,
    closeOnEscape,
    closeOnOutsideClick,
    backdropBlur,
    activeSpring.config,
    showCloseButton,
    panelRadius,
    access,
    role,
    accentColor,
  ]);

  usePlaygroundCode(compact ? null : generatedCode);

  const handleCopy = () => {
    if (
      typeof window === 'undefined' ||
      typeof navigator === 'undefined' ||
      !navigator.clipboard?.writeText
    ) {
      return;
    }

    const shareUrl = `${window.location.origin}/components/morph-modal?access=${encodeURIComponent(access)}&role=${encodeURIComponent(role)}`;
    navigator.clipboard
      .writeText(shareUrl)
      .then(() => {
        setCopied(true);
        if (copyTimerRef.current !== null) {
          window.clearTimeout(copyTimerRef.current);
        }
        copyTimerRef.current = window.setTimeout(() => {
          copyTimerRef.current = null;
          setCopied(false);
        }, 1800);
      })
      .catch(() => {
        setCopied(false);
      });
  };

  if (compact) {
    return (
      <div className="flex h-full min-h-[200px] w-full items-center justify-center px-3">
        <MorphModal>
          <MorphModalTrigger className="group max-w-full gap-2.5 rounded-2xl border-neutral-200 bg-white px-3.5 py-2.5 text-left text-neutral-950 shadow-[0_2px_10px_rgba(0,0,0,0.06)] hover:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-50 dark:shadow-none dark:hover:border-neutral-600">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-neutral-950 text-white transition-transform group-hover:scale-[1.04] dark:bg-white dark:text-black">
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-semibold tracking-tight text-neutral-950 dark:text-neutral-50">
                Share Design Spec
              </span>
              <span className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                {access === 'public' ? `Public · ${role}` : 'Private draft'}
              </span>
            </span>
          </MorphModalTrigger>

          <MorphModalContent>
            <SharePanelContent
              access={access}
              onAccessChange={setAccess}
              role={role}
              onRoleChange={setRole}
              copied={copied}
              onCopy={handleCopy}
              onRevoke={() => setAccess('private')}
              showNested={false}
            />
          </MorphModalContent>
        </MorphModal>
      </div>
    );
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 text-[var(--ink,#000000)]">
      <div className="flex min-h-[240px] w-full flex-col items-center justify-center gap-4 rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-10 dark:border-neutral-800 dark:bg-neutral-900/60 sm:px-6 sm:py-12">
        <MorphModal
          open={open}
          onOpenChange={setOpen}
          closeOnEscape={closeOnEscape}
          closeOnOutsideClick={closeOnOutsideClick}
          backdropBlur={backdropBlur}
          spring={activeSpring.config}
        >
          <MorphModalTrigger className="group max-w-full gap-3 rounded-2xl border-neutral-200 bg-white px-4 py-3 text-left text-neutral-950 shadow-[0_3px_14px_rgba(0,0,0,0.07)] hover:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-50 dark:shadow-none dark:hover:border-neutral-600 sm:px-5 sm:py-3.5">
            <span
              style={accentStyle}
              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-[1.04] sm:h-10 sm:w-10 ${
                accentStyle
                  ? ''
                  : 'bg-neutral-950 text-white dark:bg-white dark:text-black'
              }`}
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-semibold tracking-tight text-neutral-950 dark:text-neutral-50">
                Share Design Spec
              </span>
              <span className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                {access === 'public'
                  ? `Anyone with link · ${role}`
                  : 'Restricted to workspace'}
              </span>
            </span>
          </MorphModalTrigger>

          <MorphModalContent
            showCloseButton={showCloseButton}
            panelRadius={panelRadius}
          >
            <SharePanelContent
              access={access}
              onAccessChange={setAccess}
              role={role}
              onRoleChange={setRole}
              copied={copied}
              onCopy={handleCopy}
              onRevoke={() => setAccess('private')}
              showNested
              accentColor={accentColor}
            />
          </MorphModalContent>
        </MorphModal>

        <span className="text-center font-mono text-[11px] text-[var(--ink-muted,#666666)]">
          State: {open ? 'open' : 'closed'} · Nested modal available inside
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--hairline,rgba(0,0,0,0.1))] bg-[var(--panel,#fafafa)] p-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase">
            Spring Feel
          </span>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(SPRING_PRESETS).map(([key, preset]) => (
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
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="morph-blur"
              className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase"
            >
              Backdrop Blur
            </label>
            <span className="font-mono text-xs tabular-nums text-[var(--ink-muted,#666666)]">
              {backdropBlur}px
            </span>
          </div>
          <input
            id="morph-blur"
            type="range"
            min={0}
            max={18}
            step={2}
            value={backdropBlur}
            onChange={(e) => setBackdropBlur(Number(e.target.value))}
            className="accent-[var(--ink,#000000)]"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="morph-radius"
              className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase"
            >
              Panel Radius
            </label>
            <span className="font-mono text-xs tabular-nums text-[var(--ink-muted,#666666)]">
              {panelRadius}px
            </span>
          </div>
          <input
            id="morph-radius"
            type="range"
            min={8}
            max={32}
            step={2}
            value={panelRadius}
            onChange={(e) => setPanelRadius(Number(e.target.value))}
            className="accent-[var(--ink,#000000)]"
          />
        </div>

        <ColorField
          label="Button color"
          value={accentColor ?? defaultAccentHex}
          onChange={setAccentColor}
        />

        <div className="flex flex-col gap-2 sm:col-span-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[var(--ink-muted,#666666)] uppercase">
            Dismissal &amp; Chrome
          </span>
          <div className="flex flex-wrap gap-x-3 gap-y-1.5 pt-0.5 text-xs font-medium text-[var(--ink,#000000)]">
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={closeOnEscape}
                onChange={(e) => setCloseOnEscape(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[var(--ink,#000000)]"
              />
              Escape key
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={closeOnOutsideClick}
                onChange={(e) => setCloseOnOutsideClick(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[var(--ink,#000000)]"
              />
              Outside click
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={showCloseButton}
                onChange={(e) => setShowCloseButton(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[var(--ink,#000000)]"
              />
              Close button
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
