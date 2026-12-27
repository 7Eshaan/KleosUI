'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Huddle, type HuddleParticipant } from '@/components/kleos/huddle';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
import { usePlaygroundCode } from '@/lib/playground';

const SITE_ORIGIN = 'https://kleosui.vercel.app';

const REMOTE_PARTICIPANTS: HuddleParticipant[] = [
  { id: 'ines', name: 'Ines', avatar: '/images/ines.jpg' },
  { id: 'tom', name: 'Tom', avatar: '/images/tom.jpg' },
];

const SPEAKER_SEQUENCE: string[][] = [
  ['ines'],
  ['ines', 'you'],
  ['tom'],
  ['you'],
  ['tom', 'ines'],
  [],
];

interface HuddleConfig {
  title: string;
  localName: string;
  joined: boolean;
  muted: boolean;
  autoSimulate: boolean;
  manualSpeakers: string[];
  accentColor: string | null;
}

const DEFAULTS: HuddleConfig = {
  title: 'Design critique',
  localName: 'You',
  joined: false,
  muted: false,
  autoSimulate: true,
  manualSpeakers: ['ines'],
  accentColor: null,
};

function buildUsageCode(config: HuddleConfig): string {
  const membersLines = REMOTE_PARTICIPANTS.map((person) => {
    const avatar = person.avatar ? `${SITE_ORIGIN}${person.avatar}` : undefined;
    return `  { id: ${JSON.stringify(person.id)}, name: ${JSON.stringify(person.name)}${avatar ? `, avatar: ${JSON.stringify(avatar)}` : ''} },`;
  }).join('\n');

  const resolvedLocalName = config.localName.trim() || 'You';
  const localObj = `{ id: 'you', name: ${JSON.stringify(resolvedLocalName)}, isLocal: true }`;
  const accentLine = config.accentColor
    ? `\n      accentColor={${JSON.stringify(config.accentColor)}}`
    : '';

  if (config.autoSimulate) {
    return `'use client';

import { useEffect, useState } from 'react';
import { Huddle, type HuddleParticipant } from '@/components/kleos/huddle';

const members: HuddleParticipant[] = [
${membersLines}
];

const speakerSequence: string[][] = [
  ['ines'],
  ['ines', 'you'],
  ['tom'],
  ['you'],
  ['tom', 'ines'],
  [],
];

export function VoiceRoom() {
  const [joined, setJoined] = useState(${config.joined});
  const [muted, setMuted] = useState(${config.muted});
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!joined) return;
    const timer = window.setInterval(() => {
      setStep((s) => (s + 1) % speakerSequence.length);
    }, 1700);
    return () => window.clearInterval(timer);
  }, [joined]);

  return (
    <Huddle
      title={${JSON.stringify(config.title)}}
      participants={members}
      localParticipant={${localObj}}
      activeSpeakerIds={joined ? (speakerSequence[step] ?? []) : []}
      joined={joined}
      onJoinedChange={setJoined}
      onLeave={() => {
        setJoined(false);
        setMuted(false);
        setStep(0);
      }}
      muted={muted}
      onMuteChange={setMuted}${accentLine}
    />
  );
}`;
  }

  return `'use client';

import { useState } from 'react';
import { Huddle, type HuddleParticipant } from '@/components/kleos/huddle';

const members: HuddleParticipant[] = [
${membersLines}
];

export function VoiceRoom() {
  const [joined, setJoined] = useState(${config.joined});
  const [muted, setMuted] = useState(${config.muted});

  return (
    <Huddle
      title={${JSON.stringify(config.title)}}
      participants={members}
      localParticipant={${localObj}}
      activeSpeakerIds={joined ? ${JSON.stringify(config.manualSpeakers)} : []}
      joined={joined}
      onJoinedChange={setJoined}
      onLeave={() => {
        setJoined(false);
        setMuted(false);
      }}
      muted={muted}
      onMuteChange={setMuted}${accentLine}
    />
  );
}`;
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const { theme, mounted } = useTheme();
  const [joined, setJoined] = useState(DEFAULTS.joined);
  const [muted, setMuted] = useState(DEFAULTS.muted);
  const [title, setTitle] = useState(DEFAULTS.title);
  const [localName, setLocalName] = useState(DEFAULTS.localName);
  const [autoSimulate, setAutoSimulate] = useState(DEFAULTS.autoSimulate);
  const [step, setStep] = useState(0);
  const [manualSpeakers, setManualSpeakers] = useState<string[]>(
    DEFAULTS.manualSpeakers,
  );
  const [accentColor, setAccentColor] = useState<string | null>(
    DEFAULTS.accentColor,
  );

  const defaultAccentHex = mounted && theme === 'dark' ? '#ffffff' : '#0a0a0a';

  const code = useMemo(
    () =>
      compact
        ? ''
        : buildUsageCode({
            title,
            localName,
            joined,
            muted,
            autoSimulate,
            manualSpeakers,
            accentColor,
          }),
    [
      accentColor,
      autoSimulate,
      compact,
      joined,
      localName,
      manualSpeakers,
      muted,
      title,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  // Simulated speaker activity lives exclusively in the example, running only while joined.
  useEffect(() => {
    if (!joined || !autoSimulate) return;
    const timer = window.setInterval(() => {
      setStep((s) => (s + 1) % SPEAKER_SEQUENCE.length);
    }, 1700);
    return () => window.clearInterval(timer);
  }, [autoSimulate, joined]);

  const localUser: HuddleParticipant = useMemo(
    () => ({
      id: 'you',
      name: localName.trim() || 'You',
      isLocal: true,
    }),
    [localName],
  );

  const activeSpeakerIds = joined
    ? autoSimulate
      ? SPEAKER_SEQUENCE[step] ?? []
      : manualSpeakers
    : [];

  const handleLeave = () => {
    setJoined(false);
    setMuted(false);
    setStep(0);
  };

  if (compact) {
    return (
      <div className="flex w-full min-w-0 items-center justify-center px-1.5 sm:px-3">
        <Huddle
          title="Design critique"
          participants={REMOTE_PARTICIPANTS}
          localParticipant={{ id: 'you', name: 'You', isLocal: true }}
          activeSpeakerIds={activeSpeakerIds}
          joined={joined}
          onJoinedChange={setJoined}
          onLeave={handleLeave}
          muted={muted}
          onMuteChange={setMuted}
          className="max-w-[296px]"
        />
      </div>
    );
  }

  const toggleManualSpeaker = (id: string) => {
    const base = autoSimulate ? activeSpeakerIds : manualSpeakers;
    setAutoSimulate(false);
    setManualSpeakers(
      base.includes(id) ? base.filter((item) => item !== id) : [...base, id],
    );
  };

  const allPeople = [...REMOTE_PARTICIPANTS, localUser];

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 sm:gap-6">
      <div className="flex min-h-[200px] w-full min-w-0 items-center justify-center rounded-2xl border border-neutral-200 bg-neutral-50 px-2.5 py-6 dark:border-neutral-800 dark:bg-neutral-900/60 sm:min-h-[210px] sm:px-6 sm:py-8">
        <Huddle
          title={title}
          participants={REMOTE_PARTICIPANTS}
          localParticipant={localUser}
          activeSpeakerIds={activeSpeakerIds}
          joined={joined}
          onJoinedChange={setJoined}
          onLeave={handleLeave}
          muted={muted}
          onMuteChange={setMuted}
          accentColor={accentColor ?? undefined}
        />
      </div>

      <div className="rounded-xl border border-[var(--hairline,rgba(0,0,0,0.1))] bg-[var(--panel,#fafafa)] p-3.5 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-[0.08em] text-[var(--ink-muted,#666666)] uppercase">
            Simulation Controls
          </span>
          <span className="rounded-full border border-[var(--hairline,rgba(0,0,0,0.1))] bg-[var(--surface,#ffffff)] px-2 py-0.5 font-mono text-[10.5px] text-[var(--ink-muted,#666666)]">
            {joined ? (muted ? 'Joined · Muted' : 'Joined · Live') : 'Idle'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-3">
          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="text-xs font-medium text-[var(--ink-muted,#666666)]">
              Room title
            </span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-8 w-full min-w-0 rounded-lg border border-[var(--hairline,rgba(0,0,0,0.12))] bg-[var(--surface,#ffffff)] px-2.5 text-xs text-[var(--ink,#000000)] outline-none transition-colors focus:border-[var(--ink,#000000)] focus:ring-2 focus:ring-[var(--ink,#000000)]/15"
            />
          </label>

          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="text-xs font-medium text-[var(--ink-muted,#666666)]">
              Your name
            </span>
            <input
              type="text"
              value={localName}
              onChange={(e) => setLocalName(e.target.value)}
              className="h-8 w-full min-w-0 rounded-lg border border-[var(--hairline,rgba(0,0,0,0.12))] bg-[var(--surface,#ffffff)] px-2.5 text-xs text-[var(--ink,#000000)] outline-none transition-colors focus:border-[var(--ink,#000000)] focus:ring-2 focus:ring-[var(--ink,#000000)]/15"
            />
          </label>

          <ColorField
            label="Accent color"
            value={accentColor ?? defaultAccentHex}
            onChange={setAccentColor}
          />

          <div
            role="group"
            aria-labelledby="huddle-speakers-label"
            className="flex min-w-0 flex-col gap-1.5 sm:col-span-3"
          >
            <span
              id="huddle-speakers-label"
              className="text-xs text-[var(--ink-muted,#666666)]"
            >
              Active speakers{!joined ? ' (join room to test)' : ''}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {allPeople.map((person) => {
                const speaking = activeSpeakerIds.includes(person.id);
                const skippedByMute = person.id === localUser.id && muted;
                const active = speaking && !skippedByMute;
                return (
                  <button
                    key={person.id}
                    type="button"
                    disabled={!joined}
                    aria-pressed={active}
                    onClick={() => toggleManualSpeaker(person.id)}
                    className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink,#000000)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel,#fafafa)] disabled:cursor-not-allowed disabled:opacity-45 ${
                      active
                        ? 'border-transparent bg-[var(--ink,#000000)] text-[var(--paper,#ffffff)]'
                        : 'border-[var(--hairline,rgba(0,0,0,0.1))] bg-[var(--surface,#ffffff)] text-[var(--ink-muted,#666666)] hover:border-[var(--ink,#000000)]/30 hover:text-[var(--ink,#000000)]'
                    }`}
                  >
                    {person.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 sm:col-span-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink,#000000)]">
              <input
                type="checkbox"
                checked={autoSimulate}
                onChange={(e) => setAutoSimulate(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-[var(--ink,#000000)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink,#000000)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel,#fafafa)]"
              />
              Auto-cycle speakers while joined
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'A voice room interface with join, mute, and leave controls. The demo simulates speakers. Connect your own audio service for live calls.',
  dependencies: ['motion', 'lucide-react'],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'title',
      type: 'string',
      default: "'Design critique'",
      description: 'Room title displayed in the compact panel header.',
    },
    {
      name: 'participants',
      type: 'HuddleParticipant[]',
      description: 'Remote participants already present in the voice room.',
    },
    {
      name: 'localParticipant',
      type: 'HuddleParticipant',
      default: "{ id: 'local-user', name: 'You', isLocal: true }",
      description:
        'Local user entry smoothly inserted into the avatar row when joined.',
    },
    {
      name: 'activeSpeakerIds',
      type: 'string[]',
      default: '[]',
      description:
        'External speaker IDs driving speaking rings and equalizer bars while joined.',
    },
    {
      name: 'joined',
      type: 'boolean',
      description: 'Controlled joined state.',
    },
    {
      name: 'defaultJoined',
      type: 'boolean',
      default: 'false',
      description: 'Initial joined state when uncontrolled.',
    },
    {
      name: 'onJoin',
      type: '() => void',
      description: 'Fired when the user clicks Join.',
    },
    {
      name: 'onLeave',
      type: '() => void',
      description: 'Fired when the user clicks Leave.',
    },
    {
      name: 'onJoinedChange',
      type: '(joined: boolean) => void',
      description: 'Fired whenever joined state toggles.',
    },
    {
      name: 'muted',
      type: 'boolean',
      description:
        'Controlled local microphone mute state (always suppresses local speaker indicator).',
    },
    {
      name: 'defaultMuted',
      type: 'boolean',
      default: 'false',
      description: 'Initial local mute state in uncontrolled mode.',
    },
    {
      name: 'onMuteChange',
      type: '(muted: boolean) => void',
      description: 'Fired when local mute is toggled or reset on leave.',
    },
    {
      name: 'accentColor',
      type: 'string',
      description:
        'Optional accent color for active speaking indicators and Join button. Defaults to adaptive monochrome.',
    },
  ],
};
