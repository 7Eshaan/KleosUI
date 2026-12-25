'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Globe,
  Lock,
  RotateCcw,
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

const SPRING_PRESETS: Record<string, { label: string; config: MorphModalSpring }> = {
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
}: {
  access: 'private' | 'public';
  onAccessChange: (next: 'private' | 'public') => void;
  role: 'viewer' | 'editor';
  onRoleChange: (next: 'viewer' | 'editor') => void;
  copied: boolean;
  onCopy: () => void;
  onRevoke: () => void;
  showNested: boolean;
}) {
  return (
    <>
      <MorphModalHeader>
        <MorphModalTitle>Share Design Spec</MorphModalTitle>
        <MorphModalDescription>
          Control who can inspect tokens and copy the live document URL.
        </MorphModalDescription>
      </MorphModalHeader>

      <MorphModalBody className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between rounded-xl border border-[#171715]/10 bg-white p-3.5">
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ${
                access === 'public'
                  ? 'bg-[#243df5]/10 text-[#243df5]'
                  : 'bg-[#171715]/[0.06] text-[#171715]/70'
              }`}
            >
              {access === 'public' ? (
                <Globe className="h-4 w-4" />
              ) : (
                <Lock className="h-4 w-4" />
              )}
            </span>
            <div className="flex flex-col">
              <span className="text-sm font-medium text-[#171715]">
                {access === 'public' ? 'Anyone with link' : 'Restricted access'}
              </span>
              <span className="text-xs text-[#171715]/70">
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
            className="rounded-lg border border-[#171715]/12 bg-[#faf9f5] px-2.5 py-1 text-xs font-medium text-[#171715] transition-colors hover:border-[#243df5]/40 hover:text-[#243df5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5]"
          >
            {access === 'public' ? 'Make private' : 'Enable link'}
          </button>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-[#171715]/10 bg-white px-3.5 py-2.5">
          <span className="text-xs font-medium text-[#171715]/70">
            Default permission
          </span>
          <div className="inline-flex rounded-lg bg-[#171715]/[0.05] p-0.5">
            {(['viewer', 'editor'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => onRoleChange(level)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#243df5] ${
                  role === level
                    ? 'bg-white text-[#171715] shadow-xs'
                    : 'text-[#171715]/72 hover:text-[#171715]'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>
      </MorphModalBody>

      <MorphModalFooter className="justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#171715]/12 bg-white px-3 py-1.5 text-xs font-medium text-[#171715] transition-colors hover:border-[#243df5]/40 hover:text-[#243df5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#243df5]" />
                Copied URL
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy link
              </>
            )}
          </button>

          {showNested && access === 'public' ? (
            <MorphModal>
              <MorphModalTrigger className="rounded-lg border-red-200 bg-white px-2.5 py-1.5 text-xs text-red-600 shadow-none hover:border-red-300 hover:bg-red-50">
                Revoke…
              </MorphModalTrigger>
              <MorphModalContent className="max-w-sm">
                <MorphModalHeader>
                  <MorphModalTitle className="flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-red-600" />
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
                      className="rounded-lg border border-[#171715]/12 bg-white px-3 py-1.5 text-xs font-medium text-[#171715] hover:bg-[#171715]/5"
                    >
                      Cancel
                    </button>
                  </MorphModalClose>
                  <MorphModalClose asChild>
                    <button
                      type="button"
                      onClick={onRevoke}
                      className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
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
            className="rounded-lg bg-[#243df5] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1c33d9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5]"
          >
            Done
          </button>
        </MorphModalClose>
      </MorphModalFooter>
    </>
  );
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState<boolean>(false);
  const [access, setAccess] = useState<'private' | 'public'>('public');
  const [role, setRole] = useState<'viewer' | 'editor'>('viewer');
  const [copied, setCopied] = useState<boolean>(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const [closeOnEscape, setCloseOnEscape] = useState<boolean>(true);
  const [closeOnOutsideClick, setCloseOnOutsideClick] = useState<boolean>(true);
  const [backdropBlur, setBackdropBlur] = useState<number>(8);
  const [springKey, setSpringKey] = useState<string>('snappy');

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
      <div className="flex h-full min-h-[200px] w-full items-center justify-center px-4">
        <MorphModal>
          <MorphModalTrigger className="group gap-3 rounded-2xl border-[#171715]/12 bg-white px-4 py-3 text-left shadow-[0_2px_10px_rgba(23,23,21,0.06)] hover:border-[#243df5]/45">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#243df5] text-white shadow-[0_3px_10px_rgba(36,61,245,0.28)] transition-transform group-hover:scale-[1.04]">
              <Share2 className="h-4 w-4" />
            </span>
            <span className="flex flex-col">
              <span className="text-sm font-semibold tracking-tight text-[#171715]">
                Share Design Spec
              </span>
              <span className="text-xs text-[#171715]/70">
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

  const activeSpring = SPRING_PRESETS[springKey] ?? SPRING_PRESETS.snappy;

  const handleReset = () => {
    setAccess('public');
    setRole('viewer');
    setCloseOnEscape(true);
    setCloseOnOutsideClick(true);
    setBackdropBlur(8);
    setSpringKey('snappy');
    setOpen(false);
  };

  return (
    <div className="flex w-full flex-col gap-6 font-sans text-[#171715]">
      <div className="flex min-h-[240px] w-full flex-col items-center justify-center gap-4 rounded-2xl border border-[#171715]/10 bg-[#faf9f5] px-6 py-12">
        <MorphModal
          open={open}
          onOpenChange={setOpen}
          closeOnEscape={closeOnEscape}
          closeOnOutsideClick={closeOnOutsideClick}
          backdropBlur={backdropBlur}
          spring={activeSpring.config}
        >
          <MorphModalTrigger className="group gap-3.5 rounded-2xl border-[#171715]/12 bg-white px-5 py-3.5 text-left shadow-[0_3px_14px_rgba(23,23,21,0.07)] hover:border-[#243df5]/45">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#243df5] text-white shadow-[0_4px_12px_rgba(36,61,245,0.3)] transition-transform group-hover:scale-[1.04]">
              <Share2 className="h-4 w-4" />
            </span>
            <span className="flex flex-col">
              <span className="text-sm font-semibold tracking-tight text-[#171715]">
                Share Design Spec
              </span>
              <span className="text-xs text-[#171715]/70">
                {access === 'public'
                  ? `Anyone with link · ${role}`
                  : 'Restricted to workspace'}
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
              showNested
            />
          </MorphModalContent>
        </MorphModal>

        <span className="font-mono text-[11px] text-[#171715]/70">
          State: {open ? 'open' : 'closed'} · Nested modal available inside
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#171715]/10 bg-[#f7f6f1] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase">
            Spring Feel
          </span>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(SPRING_PRESETS).map(([key, preset]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSpringKey(key)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5] ${
                  springKey === key
                    ? 'bg-[#243df5] text-white'
                    : 'bg-white text-[#171715]/80 ring-1 ring-[#171715]/10 hover:text-[#171715]'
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
              className="text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase"
            >
              Backdrop Blur
            </label>
            <span className="font-mono text-xs tabular-nums text-[#171715]/75">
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
            className="accent-[#243df5]"
          />
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-[0.06em] text-[#171715]/70 uppercase">
            Dismissal
          </span>
          <div className="flex flex-wrap gap-3 pt-0.5 text-xs font-medium text-[#171715]/80">
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={closeOnEscape}
                onChange={(e) => setCloseOnEscape(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[#243df5]"
              />
              Escape key
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={closeOnOutsideClick}
                onChange={(e) => setCloseOnOutsideClick(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[#243df5]"
              />
              Outside click
            </label>
          </div>
        </div>

        <div className="flex items-end justify-end">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1.5 text-xs font-medium text-[#171715] ring-1 ring-[#171715]/12 transition-colors hover:bg-[#171715]/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243df5]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
