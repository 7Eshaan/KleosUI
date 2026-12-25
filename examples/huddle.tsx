'use client';

import React, { useEffect, useState } from 'react';
import { Huddle, type HuddleParticipant } from '@/components/kleos/huddle';

const REMOTE_PARTICIPANTS: HuddleParticipant[] = [
  { id: 'ines', name: 'Ines', avatar: '/images/ines.jpg' },
  { id: 'tom', name: 'Tom', avatar: '/images/tom.jpg' },
];

const LOCAL_USER: HuddleParticipant = {
  id: 'you',
  name: 'You',
  isLocal: true,
};

const SPEAKER_SEQUENCE: string[][] = [
  ['ines'],
  ['ines', 'you'],
  ['tom'],
  ['you'],
  ['tom', 'ines'],
  [],
];

const DEFAULTS = {
  title: 'Design critique',
  autoSimulate: true,
};

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [joined, setJoined] = useState(false);
  const [muted, setMuted] = useState(false);
  const [title, setTitle] = useState(DEFAULTS.title);
  const [autoSimulate, setAutoSimulate] = useState(DEFAULTS.autoSimulate);
  const [step, setStep] = useState(0);
  const [manualSpeakers, setManualSpeakers] = useState<string[]>(['ines']);

  // Simulated speaker activity lives exclusively in the example, running only while joined.
  useEffect(() => {
    if (!joined || !autoSimulate) return;
    const timer = window.setInterval(() => {
      setStep((s) => (s + 1) % SPEAKER_SEQUENCE.length);
    }, 1700);
    return () => window.clearInterval(timer);
  }, [autoSimulate, joined]);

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
      <div className="flex w-full items-center justify-center px-3">
        <Huddle
          title="Design critique"
          participants={REMOTE_PARTICIPANTS}
          localParticipant={LOCAL_USER}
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
    setAutoSimulate(false);
    setManualSpeakers((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const reset = () => {
    setJoined(false);
    setMuted(false);
    setTitle(DEFAULTS.title);
    setAutoSimulate(DEFAULTS.autoSimulate);
    setStep(0);
    setManualSpeakers(['ines']);
  };

  const allPeople = [...REMOTE_PARTICIPANTS, LOCAL_USER];

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex min-h-[210px] w-full items-center justify-center rounded-2xl border border-black/[0.06] bg-[#F5F4F0] px-6 py-8">
        <Huddle
          title={title}
          participants={REMOTE_PARTICIPANTS}
          localParticipant={LOCAL_USER}
          activeSpeakerIds={activeSpeakerIds}
          joined={joined}
          onJoinedChange={setJoined}
          onLeave={handleLeave}
          muted={muted}
          onMuteChange={setMuted}
        />
      </div>

      <div className="rounded-xl border border-black/[0.08] bg-white/75 p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[11px] font-medium tracking-[0.08em] text-neutral-500 uppercase">
            Simulation Controls
          </span>
          <button
            type="button"
            onClick={reset}
            className="cursor-pointer rounded-md px-2 py-1 text-[11px] font-medium text-[#1D4ED8] transition-colors hover:bg-[#1D4ED8]/8 outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            Reset
          </button>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="text-xs text-neutral-600">Room title</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-8 rounded-lg border border-black/[0.1] bg-white px-2.5 text-xs text-neutral-900 outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </label>

          <div className="flex flex-col gap-1">
            <span className="text-xs text-neutral-600">Active speakers</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {allPeople.map((person) => {
                const speaking = activeSpeakerIds.includes(person.id);
                const skippedByMute = person.id === LOCAL_USER.id && muted;
                return (
                  <button
                    key={person.id}
                    type="button"
                    disabled={!joined}
                    onClick={() => toggleManualSpeaker(person.id)}
                    className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-45 ${
                      speaking && !skippedByMute
                        ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                        : 'border-black/[0.08] bg-white text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    {person.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 sm:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-neutral-700">
              <input
                type="checkbox"
                checked={autoSimulate}
                onChange={(e) => setAutoSimulate(e.target.checked)}
                className="accent-[#1D4ED8]"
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
  usage: `'use client';

import { useState } from 'react';
import { Huddle } from '@/components/kleos/huddle';

const members = [
  { id: 'claire', name: 'Claire', avatar: '/avatars/claire.jpg' },
  { id: 'mateo', name: 'Mateo', avatar: '/avatars/mateo.jpg' },
];

export function VoiceRoom() {
  const [joined, setJoined] = useState(false);
  const [muted, setMuted] = useState(false);

  return (
    <Huddle
      title="Weekly sync"
      participants={members}
      localParticipant={{ id: 'me', name: 'You' }}
      activeSpeakerIds={joined ? ['claire', 'me'] : []}
      joined={joined}
      onJoinedChange={setJoined}
      muted={muted}
      onMuteChange={setMuted}
    />
  );
}`,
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
      description: 'Local user entry smoothly inserted into the avatar row when joined.',
    },
    {
      name: 'activeSpeakerIds',
      type: 'string[]',
      default: '[]',
      description: 'External speaker IDs driving speaking rings and equalizer bars while joined.',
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
      description: 'Controlled local microphone mute state (always suppresses local speaker indicator).',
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
  ],
};
