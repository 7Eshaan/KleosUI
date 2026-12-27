'use client';

import React, {
  useCallback,
  useId,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Mic, MicOff, PhoneOff } from 'lucide-react';

export interface HuddleParticipant {
  id: string;
  name: string;
  avatar?: string;
  isLocal?: boolean;
}

export interface HuddleProps {
  /** Room or channel title shown in the compact header. */
  title?: string;
  /** Remote participants already present in the voice room. */
  participants: HuddleParticipant[];
  /** Local participant added to the avatar row upon joining. */
  localParticipant?: HuddleParticipant;
  /** External list of currently speaking participant IDs. */
  activeSpeakerIds?: string[];
  /** Controlled joined state. */
  joined?: boolean;
  /** Initial joined state when uncontrolled. */
  defaultJoined?: boolean;
  /** Fired when the user joins the huddle. */
  onJoin?: () => void;
  /** Fired when the user leaves the huddle. */
  onLeave?: () => void;
  /** Fired whenever joined state transitions. */
  onJoinedChange?: (joined: boolean) => void;
  /** Controlled local mute state. */
  muted?: boolean;
  /** Initial mute state when uncontrolled. */
  defaultMuted?: boolean;
  /** Fired when the user toggles local mute. */
  onMuteChange?: (muted: boolean) => void;
  /** Optional accent color for active speaking indicators and Join button. Defaults to adaptive monochrome. */
  accentColor?: string;
  className?: string;
}

const DEFAULT_LOCAL: HuddleParticipant = {
  id: 'local-user',
  name: 'You',
  isLocal: true,
};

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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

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

function SoundBars({
  active,
  reducedMotion,
  accentColor,
}: {
  active: boolean;
  reducedMotion: boolean;
  accentColor?: string;
}) {
  const heights: [number[], number[], number[]] = [
    [4, 12, 6, 10, 4],
    [6, 14, 5, 13, 6],
    [4, 9, 13, 6, 4],
  ];
  const durations = [0.68, 0.56, 0.74];

  return (
    <span
      aria-hidden="true"
      className="inline-flex h-3.5 items-center gap-[2px]"
    >
      {[0, 1, 2].map((bar) => (
        <motion.span
          key={bar}
          style={active && accentColor ? { backgroundColor: accentColor } : undefined}
          className={`w-[2.5px] rounded-full ${
            active
              ? accentColor
                ? ''
                : 'bg-neutral-950 dark:bg-white'
              : 'bg-neutral-300 dark:bg-neutral-700'
          }`}
          initial={false}
          animate={
            active
              ? reducedMotion
                ? { height: bar === 1 ? 10 : 7 }
                : { height: heights[bar] }
              : { height: 3.5 }
          }
          transition={
            active && !reducedMotion
              ? {
                  repeat: Infinity,
                  duration: durations[bar],
                  ease: 'easeInOut',
                  delay: bar * 0.08,
                }
              : { duration: reducedMotion ? 0 : 0.2 }
          }
        />
      ))}
    </span>
  );
}

export function Huddle({
  title = 'Design critique',
  participants,
  localParticipant = DEFAULT_LOCAL,
  activeSpeakerIds = [],
  joined,
  defaultJoined = false,
  onJoin,
  onLeave,
  onJoinedChange,
  muted,
  defaultMuted = false,
  onMuteChange,
  accentColor,
  className = '',
}: HuddleProps) {
  const prefersReducedMotion = useHydratedReducedMotion();
  const panelId = useId();
  const accentInk = accentColor ? getContrastTextColor(accentColor) : undefined;

  const isJoinedControlled = joined !== undefined;
  const isMutedControlled = muted !== undefined;

  const [uncontrolledJoined, setUncontrolledJoined] = useState(defaultJoined);
  const [uncontrolledMuted, setUncontrolledMuted] = useState(defaultMuted);

  const isJoined = isJoinedControlled ? joined : uncontrolledJoined;
  const isMuted = isMutedControlled ? muted : uncontrolledMuted;

  const localId = localParticipant.id;

  // Build visible roster: remote participants + local user smoothly appended when joined.
  const visibleParticipants = useMemo(() => {
    const base = participants.filter((p) => p.id !== localId);
    if (!isJoined) return base;
    return [...base, { ...localParticipant, isLocal: true }];
  }, [isJoined, localId, localParticipant, participants]);

  // Active speakers only animate while joined, and local mute always skips local user.
  const effectiveSpeakers = useMemo(() => {
    if (!isJoined) return new Set<string>();
    const set = new Set<string>();
    for (const id of activeSpeakerIds) {
      if (id === localId && isMuted) continue;
      set.add(id);
    }
    return set;
  }, [activeSpeakerIds, isJoined, isMuted, localId]);

  const anySpeaking = effectiveSpeakers.size > 0;

  const handleJoin = useCallback(() => {
    if (isJoined) return;
    if (!isJoinedControlled) {
      setUncontrolledJoined(true);
    }
    onJoinedChange?.(true);
    onJoin?.();
  }, [isJoined, isJoinedControlled, onJoin, onJoinedChange]);

  const handleLeave = useCallback(() => {
    if (!isJoined) return;
    if (!isJoinedControlled) {
      setUncontrolledJoined(false);
    }
    if (!isMutedControlled && uncontrolledMuted) {
      setUncontrolledMuted(false);
      onMuteChange?.(false);
    }
    onJoinedChange?.(false);
    onLeave?.();
  }, [
    isJoined,
    isJoinedControlled,
    isMutedControlled,
    onJoinedChange,
    onLeave,
    onMuteChange,
    uncontrolledMuted,
  ]);

  const handleToggleMute = useCallback(() => {
    if (!isJoined) return;
    const next = !isMuted;
    if (!isMutedControlled) {
      setUncontrolledMuted(next);
    }
    onMuteChange?.(next);
  }, [isJoined, isMuted, isMutedControlled, onMuteChange]);

  const spring = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 380, damping: 30 };

  return (
    <motion.section
      aria-labelledby={`${panelId}-title`}
      layout={!prefersReducedMotion}
      transition={spring}
      className={`w-full max-w-[320px] overflow-hidden rounded-2xl border border-neutral-200 bg-white p-3.5 text-neutral-950 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_28px_-10px_rgba(0,0,0,0.1)] dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-50 dark:shadow-[0_1px_2px_rgba(0,0,0,0.5),0_14px_32px_-10px_rgba(0,0,0,0.75)] ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            style={isJoined && accentColor ? { backgroundColor: accentColor } : undefined}
            className={`h-2 w-2 shrink-0 rounded-full transition-colors ${
              isJoined
                ? accentColor
                  ? ''
                  : 'bg-neutral-950 dark:bg-white'
                : 'bg-neutral-400 dark:bg-neutral-600'
            }`}
          />
          <h3
            id={`${panelId}-title`}
            className="truncate text-[13px] font-semibold tracking-[-0.01em] text-neutral-950 dark:text-neutral-50"
          >
            {title}
          </h3>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <SoundBars
            active={isJoined && anySpeaking}
            reducedMotion={prefersReducedMotion}
            accentColor={accentColor}
          />
          <span className="text-[11px] font-medium tabular-nums text-neutral-500 dark:text-neutral-400">
            {visibleParticipants.length} live
          </span>
        </div>
      </div>

      {/* Avatar Row + Join / Controls */}
      <div className="mt-3 flex items-center justify-between gap-3">
        <ul
          className="m-0 flex min-w-0 flex-1 list-none items-center gap-2.5 p-0"
          aria-label="Huddle participants"
        >
          <AnimatePresence initial={false} mode="popLayout">
            {visibleParticipants.map((person) => {
              const isLocal = person.id === localId || Boolean(person.isLocal);
              const isSpeaking = effectiveSpeakers.has(person.id);
              const showLocalMuted = isLocal && isJoined && isMuted;

              return (
                <motion.li
                  key={person.id}
                  layout={!prefersReducedMotion}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { opacity: 0, scale: 0.72, x: -8 }
                  }
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.72, x: -8 }
                  }
                  transition={spring}
                  className="flex flex-col items-center gap-1"
                >
                  <div className="relative">
                    {/* Active speaker halo */}
                    <motion.span
                      aria-hidden="true"
                      initial={false}
                      animate={{
                        opacity: isSpeaking ? 1 : 0,
                        scale: isSpeaking ? 1 : 0.9,
                      }}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { duration: 0.2 }
                      }
                      style={
                        accentColor
                          ? { boxShadow: `0 0 0 2px ${accentColor}` }
                          : undefined
                      }
                      className={`pointer-events-none absolute -inset-[3px] rounded-full ${
                        accentColor
                          ? ''
                          : 'ring-2 ring-neutral-950 dark:ring-white'
                      }`}
                    />

                    {/* Avatar Circle */}
                    <div className="relative h-10 w-10 overflow-hidden rounded-full border border-neutral-200 bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900">
                      {person.avatar ? (
                        /* oxlint-disable-next-line nextjs/no-img-element */
                        <img
                          src={person.avatar}
                          alt={person.name}
                          draggable={false}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center bg-neutral-100 text-[12px] font-semibold text-neutral-900 dark:bg-neutral-800 dark:text-neutral-100">
                          {getInitials(person.name)}
                        </span>
                      )}
                    </div>

                    {/* Speaking mini badge or local mute badge */}
                    <AnimatePresence>
                      {showLocalMuted ? (
                        <motion.span
                          key="muted-badge"
                          aria-label={`${person.name} muted`}
                          initial={
                            prefersReducedMotion
                              ? { scale: 1, opacity: 1 }
                              : { scale: 0.5, opacity: 0 }
                          }
                          animate={{ scale: 1, opacity: 1 }}
                          exit={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { scale: 0.5, opacity: 0 }
                          }
                          transition={
                            prefersReducedMotion
                              ? { duration: 0 }
                              : { duration: 0.16 }
                          }
                          className="absolute -right-0.5 -bottom-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full border-2 border-white bg-neutral-950 text-white dark:border-neutral-950 dark:bg-white dark:text-black"
                        >
                          <MicOff className="h-2.5 w-2.5" strokeWidth={2.4} />
                        </motion.span>
                      ) : isSpeaking ? (
                        <motion.span
                          key="speaking-badge"
                          aria-label={`${person.name} speaking`}
                          initial={
                            prefersReducedMotion
                              ? { scale: 1, opacity: 1 }
                              : { scale: 0.5, opacity: 0 }
                          }
                          animate={{ scale: 1, opacity: 1 }}
                          exit={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { scale: 0.5, opacity: 0 }
                          }
                          transition={
                            prefersReducedMotion
                              ? { duration: 0 }
                              : { duration: 0.16 }
                          }
                          style={
                            accentColor
                              ? { backgroundColor: accentColor }
                              : undefined
                          }
                          className={`absolute -right-0.5 -bottom-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full border-2 border-white dark:border-neutral-950 ${
                            accentColor ? '' : 'bg-neutral-950 dark:bg-white'
                          }`}
                        >
                          <span
                            style={
                              accentInk
                                ? { backgroundColor: accentInk }
                                : undefined
                            }
                            className={`h-1.5 w-1.5 rounded-full ${
                              accentInk ? '' : 'bg-white dark:bg-black'
                            }`}
                          />
                        </motion.span>
                      ) : null}
                    </AnimatePresence>
                  </div>

                  <span
                    style={
                      isSpeaking && accentColor
                        ? { color: accentColor }
                        : undefined
                    }
                    className={`max-w-[54px] truncate text-[11px] leading-tight ${
                      isSpeaking
                        ? accentColor
                          ? 'font-semibold'
                          : 'font-semibold text-neutral-950 dark:text-white'
                        : 'font-medium text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    {person.name}
                  </span>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>

        {/* Join Button when not joined */}
        {!isJoined ? (
          <motion.button
            type="button"
            onClick={handleJoin}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
            style={
              accentColor
                ? { backgroundColor: accentColor, color: accentInk }
                : undefined
            }
            className={`inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-full px-4 text-[12.5px] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.12)] transition-[background-color,opacity] outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 dark:shadow-[0_1px_2px_rgba(0,0,0,0.4)] dark:focus-visible:ring-white dark:focus-visible:ring-offset-neutral-950 ${
              accentColor
                ? 'hover:opacity-90'
                : 'bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200'
            }`}
          >
            Join
          </motion.button>
        ) : null}
      </div>

      {/* Functional Audio Controls Bar when joined */}
      <AnimatePresence initial={false}>
        {isJoined ? (
          <motion.div
            key="huddle-controls"
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, height: 0, marginTop: 0 }
            }
            animate={{ opacity: 1, height: 'auto', marginTop: 12 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, height: 0, marginTop: 0 }
            }
            transition={spring}
            className="overflow-hidden"
          >
            <div className="flex items-center justify-between gap-2 border-t border-neutral-200 pt-3 dark:border-neutral-800">
              <button
                type="button"
                aria-pressed={isMuted}
                onClick={handleToggleMute}
                className={`inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border text-[12px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-1 dark:focus-visible:ring-white dark:focus-visible:ring-offset-neutral-950 ${
                  isMuted
                    ? 'border-neutral-950 bg-neutral-950 text-white hover:bg-neutral-800 dark:border-white dark:bg-white dark:text-black dark:hover:bg-neutral-200'
                    : 'border-neutral-200 bg-neutral-50 text-neutral-900 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800'
                }`}
              >
                {isMuted ? (
                  <>
                    <MicOff className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>Muted</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>Mute</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleLeave}
                className="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-[12px] font-medium text-neutral-700 transition-colors hover:border-neutral-300 hover:bg-neutral-100 hover:text-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-1 dark:border-neutral-800 dark:bg-transparent dark:text-neutral-300 dark:hover:border-neutral-700 dark:hover:bg-neutral-900 dark:hover:text-white dark:focus-visible:ring-white dark:focus-visible:ring-offset-neutral-950"
              >
                <PhoneOff className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Leave</span>
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.section>
  );
}
