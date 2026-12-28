'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Huddle, type HuddleParticipant } from '@/components/kleos/huddle';
import { ColorField } from '@/components/site/color-field';
import { useTheme } from '@/components/site/theme-provider';
import { usePlaygroundCode } from '@/lib/playground';

const SITE_ORIGIN = 'https://kleosui.vercel.app';

const BASE_PARTICIPANTS: HuddleParticipant[] = [
  { id: 'ines', name: 'Ines', avatar: '/images/ines.jpg' },
  { id: 'tom', name: 'Tom', avatar: '/images/tom.jpg' },
];

const EXTRA_PARTICIPANTS: HuddleParticipant[] = [
  { id: 'maya', name: 'Maya' },
  { id: 'leo', name: 'Leo' },
  { id: 'sara', name: 'Sara' },
];

const SPEAKER_SEQUENCE: string[][] = [
  ['ines'],
  ['you'],
  ['tom'],
  ['ines', 'tom'],
  ['you'],
  [],
];

interface HuddleConfig {
  title: string;
  localName: string;
  joined: boolean;
  muted: boolean;
  volume: number;
  showSpeakerActivity: boolean;
  autoSimulate: boolean;
  manualSpeakers: string[];
  largeRoster: boolean;
  surfaceColor: string | null;
  borderColor: string | null;
}

const DEFAULTS: HuddleConfig = {
  title: 'Huddle',
  localName: 'You',
  joined: false,
  muted: false,
  volume: 80,
  showSpeakerActivity: true,
  autoSimulate: true,
  manualSpeakers: ['ines'],
  largeRoster: false,
  surfaceColor: null,
  borderColor: null,
};

function buildUsageCode(config: HuddleConfig): string {
  const roster = config.largeRoster
    ? [...BASE_PARTICIPANTS, ...EXTRA_PARTICIPANTS]
    : BASE_PARTICIPANTS;

  const membersLines = roster
    .map((person) => {
      const avatar = person.avatar
        ? `${SITE_ORIGIN}${person.avatar}`
        : undefined;
      return `  { id: ${JSON.stringify(person.id)}, name: ${JSON.stringify(person.name)}${avatar ? `, avatar: ${JSON.stringify(avatar)}` : ''} },`;
    })
    .join('\n');

  const resolvedLocalName = config.localName.trim() || 'You';
  const localObj = `{ id: 'you', name: ${JSON.stringify(resolvedLocalName)}, isLocal: true }`;

  const extraProps: string[] = [];
  if (config.volume !== DEFAULTS.volume) {
    extraProps.push(`      volume={volume}`);
    extraProps.push(`      onVolumeChange={setVolume}`);
  }
  if (!config.showSpeakerActivity) {
    extraProps.push(`      showSpeakerActivity={showSpeakerActivity}`);
    extraProps.push(
      `      onShowSpeakerActivityChange={setShowSpeakerActivity}`,
    );
  }
  if (config.surfaceColor) {
    extraProps.push(
      `      surfaceColor={${JSON.stringify(config.surfaceColor)}}`,
    );
  }
  if (config.borderColor) {
    extraProps.push(
      `      borderColor={${JSON.stringify(config.borderColor)}}`,
    );
  }
  const extraPropsStr =
    extraProps.length > 0 ? `\n${extraProps.join('\n')}` : '';

  const stateLines = [
    `  const [joined, setJoined] = useState(${config.joined});`,
    `  const [muted, setMuted] = useState(${config.muted});`,
  ];
  if (config.volume !== DEFAULTS.volume) {
    stateLines.push(`  const [volume, setVolume] = useState(${config.volume});`);
  }
  if (!config.showSpeakerActivity) {
    stateLines.push(
      `  const [showSpeakerActivity, setShowSpeakerActivity] = useState(${config.showSpeakerActivity});`,
    );
  }

  if (config.autoSimulate) {
    return `'use client';

import { useEffect, useState } from 'react';
import { Huddle, type HuddleParticipant } from '@/components/kleos/huddle';

const members: HuddleParticipant[] = [
${membersLines}
];

const speakerSequence: string[][] = [
  ['ines'],
  ['you'],
  ['tom'],
  ['ines', 'tom'],
  ['you'],
  [],
];

export function VoiceRoom() {
${stateLines.join('\n')}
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
      onMuteChange={setMuted}${extraPropsStr}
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
${stateLines.join('\n')}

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
      onMuteChange={setMuted}${extraPropsStr}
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
  const [volume, setVolume] = useState(DEFAULTS.volume);
  const [showSpeakerActivity, setShowSpeakerActivity] = useState(
    DEFAULTS.showSpeakerActivity,
  );
  const [autoSimulate, setAutoSimulate] = useState(DEFAULTS.autoSimulate);
  const [step, setStep] = useState(0);
  const [manualSpeakers, setManualSpeakers] = useState<string[]>(
    DEFAULTS.manualSpeakers,
  );
  const [largeRoster, setLargeRoster] = useState(DEFAULTS.largeRoster);
  const [surfaceColor, setSurfaceColor] = useState<string | null>(
    DEFAULTS.surfaceColor,
  );
  const [borderColor, setBorderColor] = useState<string | null>(
    DEFAULTS.borderColor,
  );

  const defaultSurfaceHex = mounted && theme === 'dark' ? '#262626' : '#ffffff';
  const defaultBorderHex = mounted && theme === 'dark' ? '#3a3a3a' : '#e5e5e5';

  const code = useMemo(
    () =>
      compact
        ? ''
        : buildUsageCode({
            title,
            localName,
            joined,
            muted,
            volume,
            showSpeakerActivity,
            autoSimulate,
            manualSpeakers,
            largeRoster,
            surfaceColor,
            borderColor,
          }),
    [
      autoSimulate,
      borderColor,
      compact,
      joined,
      largeRoster,
      localName,
      manualSpeakers,
      muted,
      showSpeakerActivity,
      surfaceColor,
      title,
      volume,
    ],
  );

  usePlaygroundCode(compact ? null : code);

  // Simulated speaker activity cycles only while joined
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

  const participants = useMemo(
    () =>
      largeRoster
        ? [...BASE_PARTICIPANTS, ...EXTRA_PARTICIPANTS]
        : BASE_PARTICIPANTS,
    [largeRoster],
  );

  const activeSpeakerIds = joined
    ? autoSimulate
      ? (SPEAKER_SEQUENCE[step] ?? [])
      : manualSpeakers
    : [];

  const handleLeave = () => {
    setJoined(false);
    setMuted(false);
    setStep(0);
  };

  if (compact) {
    return (
      <div onPointerEnter={() => setJoined(true)} onPointerLeave={() => setJoined(false)} className="flex h-full w-full min-w-0 items-center justify-center px-1.5 sm:px-3">
        <Huddle
          title="Huddle"
          participants={BASE_PARTICIPANTS}
          localParticipant={{ id: 'you', name: 'You', isLocal: true }}
          activeSpeakerIds={activeSpeakerIds}
          joined={joined}
          onJoinedChange={setJoined}
          onLeave={handleLeave}
          muted={muted}
          onMuteChange={setMuted}
          volume={volume}
          onVolumeChange={setVolume}
          showSpeakerActivity={showSpeakerActivity}
          onShowSpeakerActivityChange={setShowSpeakerActivity}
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

  const allPeople = [...participants, localUser];

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 sm:gap-6">
      <div className="flex min-h-[260px] w-full min-w-0 items-center justify-center rounded-2xl border border-neutral-200 bg-neutral-50 px-3 py-8 dark:border-neutral-800 dark:bg-neutral-900/60 sm:min-h-[280px] sm:px-6 sm:py-10">
        <Huddle
          title={title}
          participants={participants}
          localParticipant={localUser}
          activeSpeakerIds={activeSpeakerIds}
          joined={joined}
          onJoinedChange={setJoined}
          onLeave={handleLeave}
          muted={muted}
          onMuteChange={setMuted}
          volume={volume}
          onVolumeChange={setVolume}
          showSpeakerActivity={showSpeakerActivity}
          onShowSpeakerActivityChange={setShowSpeakerActivity}
          surfaceColor={surfaceColor ?? undefined}
          borderColor={borderColor ?? undefined}
        />
      </div>

      <div className="rounded-xl border border-[var(--hairline,rgba(0,0,0,0.1))] bg-[var(--panel,#fafafa)] p-3.5 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-[0.08em] text-[var(--ink-muted,#666666)] uppercase">
            Simulation Controls
          </span>
          <span className="rounded-full border border-[var(--hairline,rgba(0,0,0,0.1))] bg-[var(--surface,#ffffff)] px-2 py-0.5 font-mono text-[10.5px] tabular-nums text-[var(--ink-muted,#666666)]">
            {joined
              ? muted
                ? `Joined · Muted · ${volume}%`
                : `Joined · Live · ${volume}%`
              : `Idle · ${volume}%`}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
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
            label="Card fill"
            value={surfaceColor ?? defaultSurfaceHex}
            onChange={setSurfaceColor}
          />

          <ColorField
            label="Card stroke"
            value={borderColor ?? defaultBorderHex}
            onChange={setBorderColor}
          />

          <div className="flex min-w-0 flex-col gap-1 sm:col-span-2">
            <label
              htmlFor="huddle-volume-slider"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted,#666666)]"
            >
              <span>Output volume</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink,#000000)]">
                {volume}%
              </span>
            </label>
            <input
              id="huddle-volume-slider"
              type="range"
              min={0}
              max={100}
              step={1}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-[var(--ink,#000000)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink,#000000)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel,#fafafa)]"
            />
          </div>

          <div
            role="group"
            aria-labelledby="huddle-speakers-label"
            className="flex min-w-0 flex-col gap-1.5 sm:col-span-2"
          >
            <span
              id="huddle-speakers-label"
              className="text-xs text-[var(--ink-muted,#666666)]"
            >
              Active speakers{!joined ? ' (join huddle to test)' : ''}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {allPeople.map((person) => {
                const speaking = activeSpeakerIds.includes(person.id);
                const skippedByMute = person.id === localUser.id && muted;
                const active = speaking && !skippedByMute && showSpeakerActivity;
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

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 sm:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink,#000000)]">
              <input
                type="checkbox"
                checked={autoSimulate}
                onChange={(e) => setAutoSimulate(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-[var(--ink,#000000)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink,#000000)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel,#fafafa)]"
              />
              Auto-cycle speakers
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink,#000000)]">
              <input
                type="checkbox"
                checked={showSpeakerActivity}
                onChange={(e) => setShowSpeakerActivity(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-[var(--ink,#000000)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink,#000000)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel,#fafafa)]"
              />
              Speaker activity bars
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink,#000000)]">
              <input
                type="checkbox"
                checked={largeRoster}
                onChange={(e) => setLargeRoster(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-[var(--ink,#000000)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink,#000000)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel,#fafafa)]"
              />
              Larger room (+3)
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Compact voice room card with a continuously morphing join/leave action bar, smooth avatar reflow, active speaker face audio bars, mute, and options popover. Simulated UI only — connect your own audio service for live calls.',
  dependencies: ['motion', 'lucide-react'],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'title',
      type: 'string',
      default: "'Huddle'",
      description: 'Room title displayed in the top-left header.',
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
        'Local user smoothly inserted into the avatar row upon joining (renders a warm gradient circle if no avatar URL is supplied).',
    },
    {
      name: 'activeSpeakerIds',
      type: 'string[]',
      default: '[]',
      description:
        'External speaker IDs driving darkened face overlays and 4-bar audio indicators while joined.',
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
      description: 'Fired when the user clicks Join huddle.',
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
      name: 'volume',
      type: 'number',
      description: 'Controlled simulated output volume (0–100).',
    },
    {
      name: 'defaultVolume',
      type: 'number',
      default: '80',
      description: 'Initial simulated output volume when uncontrolled.',
    },
    {
      name: 'onVolumeChange',
      type: '(volume: number) => void',
      description: 'Fired when volume changes in the options popover.',
    },
    {
      name: 'showSpeakerActivity',
      type: 'boolean',
      description: 'Controlled visibility of speaker audio-bar indicators.',
    },
    {
      name: 'defaultShowSpeakerActivity',
      type: 'boolean',
      default: 'true',
      description: 'Initial speaker activity indicator visibility.',
    },
    {
      name: 'onShowSpeakerActivityChange',
      type: '(enabled: boolean) => void',
      description: 'Fired when speaker activity visibility is toggled.',
    },
    {
      name: 'surfaceColor',
      type: 'string',
      description:
        'Optional custom hex fill color for the card surface. Defaults to light-adaptive charcoal (#262626 dark / #ffffff light).',
    },
    {
      name: 'borderColor',
      type: 'string',
      description: 'Optional custom hex stroke color for the card border.',
    },
    {
      name: 'accentColor',
      type: 'string',
      description:
        'Optional custom hex color for the Join huddle pill. Defaults to high-contrast ink.',
    },
  ],
};
