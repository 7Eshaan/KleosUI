'use client';

import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Mic, MicOff, MoreHorizontal, Volume2, VolumeX } from 'lucide-react';

export interface HuddleParticipant {
  id: string;
  name: string;
  avatar?: string;
  isLocal?: boolean;
}

export interface HuddleProps {
  /** Room or channel title shown in the top-left header. */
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
  /** Controlled simulated output volume (0–100). */
  volume?: number;
  /** Initial simulated output volume (0–100) when uncontrolled. */
  defaultVolume?: number;
  /** Fired when the user adjusts volume in the options menu. */
  onVolumeChange?: (volume: number) => void;
  /** Controlled visibility of active speaker audio bar indicators. */
  showSpeakerActivity?: boolean;
  /** Initial visibility of speaker activity indicators when uncontrolled. */
  defaultShowSpeakerActivity?: boolean;
  /** Fired when speaker activity visibility is toggled in the options menu. */
  onShowSpeakerActivityChange?: (enabled: boolean) => void;
  /** Optional custom fill color for the huddle card. Defaults to light-adaptive charcoal (#262626 dark / #ffffff light). */
  surfaceColor?: string;
  /** Optional custom stroke color for the huddle card border. */
  borderColor?: string;
  /** Optional accent color for the Join huddle pill. Defaults to high-contrast adaptive ink. */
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

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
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

function FaceAudioBars({ reducedMotion }: { reducedMotion: boolean }) {
  const tracks: [number[], number[], number[], number[]] = [
    [5, 13, 7, 11, 5],
    [8, 17, 6, 15, 8],
    [6, 15, 18, 8, 6],
    [5, 11, 7, 13, 5],
  ];
  const durations = [0.64, 0.52, 0.58, 0.7];
  const staticHeights = [8, 14, 11, 7];

  return (
    <span
      aria-hidden="true"
      data-speaking-bars="true"
      className="inline-flex h-5 items-center justify-center gap-[2.5px]"
    >
      {[0, 1, 2, 3].map((bar) => (
        <motion.span
          key={bar}
          className="w-[2.5px] rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.35)]"
          initial={false}
          animate={
            reducedMotion
              ? { height: staticHeights[bar] }
              : { height: tracks[bar] }
          }
          transition={
            reducedMotion
              ? { duration: 0 }
              : {
                  repeat: Infinity,
                  duration: durations[bar],
                  ease: 'easeInOut',
                  delay: bar * 0.07,
                }
          }
        />
      ))}
    </span>
  );
}

export function Huddle({
  title = 'Huddle',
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
  volume,
  defaultVolume = 80,
  onVolumeChange,
  showSpeakerActivity,
  defaultShowSpeakerActivity = true,
  onShowSpeakerActivityChange,
  surfaceColor,
  borderColor,
  accentColor,
  className = '',
}: HuddleProps) {
  const prefersReducedMotion = useHydratedReducedMotion();
  const panelId = useId();
  const menuId = `${panelId}-options`;
  const volumeId = `${panelId}-volume`;

  const cardRef = useRef<HTMLElement | null>(null);
  const ellipsisRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const isJoinedControlled = joined !== undefined;
  const isMutedControlled = muted !== undefined;
  const isVolumeControlled = volume !== undefined;
  const isActivityControlled = showSpeakerActivity !== undefined;

  const [uncontrolledJoined, setUncontrolledJoined] = useState(defaultJoined);
  const [uncontrolledMuted, setUncontrolledMuted] = useState(defaultMuted);
  const [uncontrolledVolume, setUncontrolledVolume] = useState(() =>
    clamp(Math.round(defaultVolume), 0, 100),
  );
  const [uncontrolledActivity, setUncontrolledActivity] = useState(
    defaultShowSpeakerActivity,
  );
  const [menuOpen, setMenuOpen] = useState(false);

  const isJoined = isJoinedControlled ? joined : uncontrolledJoined;
  const isMuted = isMutedControlled ? muted : uncontrolledMuted;
  const currentVolume = clamp(
    Math.round(isVolumeControlled ? volume : uncontrolledVolume),
    0,
    100,
  );
  const isSpeakerActivityOn = isActivityControlled
    ? showSpeakerActivity
    : uncontrolledActivity;

  const localId = localParticipant.id;

  const visibleParticipants = useMemo(() => {
    const base = participants.filter((p) => p.id !== localId);
    if (!isJoined) return base;
    return [...base, { ...localParticipant, isLocal: true }];
  }, [isJoined, localId, localParticipant, participants]);

  // Active speakers only show while joined and enabled; muted local user never speaks.
  const effectiveSpeakers = useMemo(() => {
    if (!isJoined || !isSpeakerActivityOn) return new Set<string>();
    const set = new Set<string>();
    for (const id of activeSpeakerIds) {
      if (id === localId && isMuted) continue;
      set.add(id);
    }
    return set;
  }, [activeSpeakerIds, isJoined, isMuted, isSpeakerActivityOn, localId]);

  const closeMenu = useCallback((restoreFocus = false) => {
    setMenuOpen(false);
    if (restoreFocus) {
      requestAnimationFrame(() => {
        ellipsisRef.current?.focus();
      });
    }
  }, []);

  // Dismiss options popover on Escape or outside pointerdown
  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeMenu(true);
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (
        menuRef.current?.contains(target) ||
        ellipsisRef.current?.contains(target)
      ) {
        return;
      }
      closeMenu(false);
    };

    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [closeMenu, menuOpen]);

  // Close menu whenever room is left (including controlled leave)
  useEffect(() => {
    if (!isJoined && menuOpen) {
      setMenuOpen(false);
    }
  }, [isJoined, menuOpen]);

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
    setMenuOpen(false);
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

  const handleVolumeChange = useCallback(
    (nextRaw: number) => {
      const next = clamp(Math.round(nextRaw), 0, 100);
      if (!isVolumeControlled) {
        setUncontrolledVolume(next);
      }
      onVolumeChange?.(next);
    },
    [isVolumeControlled, onVolumeChange],
  );

  const handleToggleActivity = useCallback(() => {
    const next = !isSpeakerActivityOn;
    if (!isActivityControlled) {
      setUncontrolledActivity(next);
    }
    onShowSpeakerActivityChange?.(next);
  }, [
    isActivityControlled,
    isSpeakerActivityOn,
    onShowSpeakerActivityChange,
  ]);

  const customSurfaceDark = surfaceColor
    ? getContrastTextColor(surfaceColor) === '#ffffff'
    : null;
  const accentInk = accentColor ? getContrastTextColor(accentColor) : undefined;

  const isLargeRoster = visibleParticipants.length > 4;
  const spring = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 390, damping: 32 };

  const cardSurfaceClasses = surfaceColor
    ? customSurfaceDark
      ? 'text-white'
      : 'text-neutral-950'
    : 'bg-white text-neutral-950 dark:bg-[#262626] dark:text-white';

  const cardBorderClasses = borderColor
    ? ''
    : 'border-neutral-200/90 dark:border-white/[0.08]';

  const mutedTextClass = surfaceColor
    ? customSurfaceDark
      ? 'text-white/60'
      : 'text-neutral-500'
    : 'text-neutral-500 dark:text-white/60';

  const brightTextClass = surfaceColor
    ? customSurfaceDark
      ? 'text-white'
      : 'text-neutral-950'
    : 'text-neutral-950 dark:text-white';

  const iconButtonClass = surfaceColor
    ? customSurfaceDark
      ? 'bg-white/[0.11] text-white hover:bg-white/[0.18]'
      : 'bg-neutral-950/[0.07] text-neutral-900 hover:bg-neutral-950/[0.12]'
    : 'bg-neutral-100 text-neutral-900 hover:bg-neutral-200/80 dark:bg-white/[0.1] dark:text-white dark:hover:bg-white/[0.17]';

  const joinButtonClass = accentColor
    ? 'hover:opacity-90'
    : surfaceColor
      ? customSurfaceDark
        ? 'bg-white text-[#171717] hover:bg-neutral-100'
        : 'bg-[#171717] text-white hover:bg-neutral-800'
      : 'bg-[#171717] text-white hover:bg-neutral-800 dark:bg-white dark:text-[#171717] dark:hover:bg-neutral-100';

  const popoverSurfaceClass = surfaceColor
    ? customSurfaceDark
      ? 'border-white/15 bg-[#1b1b1b] text-white'
      : 'border-neutral-200 bg-white text-neutral-950'
    : 'border-neutral-200 bg-white text-neutral-950 dark:border-white/12 dark:bg-[#1a1a1a] dark:text-white';

  return (
    <motion.section
      ref={cardRef}
      aria-labelledby={`${panelId}-title`}
      layout={!prefersReducedMotion}
      transition={spring}
      style={{
        ...(surfaceColor ? { backgroundColor: surfaceColor } : {}),
        ...(borderColor ? { borderColor } : {}),
      }}
      className={`relative flex min-h-[202px] w-full max-w-[300px] flex-col justify-between rounded-[20px] border p-4 shadow-[0_1px_2px_rgba(0,0,0,0.05),0_12px_28px_-12px_rgba(0,0,0,0.14)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.5),0_16px_32px_-12px_rgba(0,0,0,0.7)] ${cardSurfaceClasses} ${cardBorderClasses} ${className}`}
    >
      {/* Simple 16px top-left header */}
      <div className="flex items-center justify-between gap-2">
        <h3
          id={`${panelId}-title`}
          className="truncate text-[16px] font-medium leading-none tracking-[-0.02em]"
        >
          {title}
        </h3>
        {isLargeRoster ? (
          <span
            className={`shrink-0 text-[11px] font-medium tabular-nums ${mutedTextClass}`}
          >
            {visibleParticipants.length} in room
          </span>
        ) : null}
      </div>

      {/* Centered 52px avatar row */}
      <ul
        aria-label="Huddle participants"
        className={`m-0 my-3 flex list-none items-start justify-center p-0 ${
          isLargeRoster ? 'flex-wrap gap-x-3.5 gap-y-2.5' : 'gap-4'
        }`}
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
                data-participant-id={person.id}
                data-speaking={isSpeaking ? 'true' : 'false'}
                initial={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { opacity: 0, scale: 0.72 }
                }
                animate={{ opacity: 1, scale: 1 }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.72 }
                }
                transition={spring}
                className="flex flex-col items-center"
              >
                <div className="relative h-[52px] w-[52px] shrink-0">
                  <div className="relative h-full w-full overflow-hidden rounded-full ring-1 ring-black/10 dark:ring-white/10">
                    {person.avatar ? (
                      /* oxlint-disable-next-line nextjs/no-img-element */
                      <img
                        src={person.avatar}
                        alt={person.name}
                        draggable={false}
                        className="h-full w-full object-cover"
                      />
                    ) : isLocal ? (
                      <span
                        aria-label={person.name}
                        className="block h-full w-full"
                        style={{
                          background:
                            'radial-gradient(circle at 30% 26%, #fde68a 0%, #fb923c 54%, #ea580c 100%)',
                        }}
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center bg-neutral-200 text-[14px] font-semibold text-neutral-800 dark:bg-neutral-700 dark:text-neutral-100">
                        {getInitials(person.name)}
                      </span>
                    )}

                    {/* Darkened face overlay with 4 tiny white vertical audio bars when speaking */}
                    <AnimatePresence>
                      {isSpeaking ? (
                        <motion.span
                          key="speaking-overlay"
                          aria-label={`${person.name} speaking`}
                          initial={
                            prefersReducedMotion
                              ? { opacity: 1 }
                              : { opacity: 0 }
                          }
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{
                            duration: prefersReducedMotion ? 0 : 0.16,
                          }}
                          className="absolute inset-0 flex items-center justify-center bg-black/48"
                        >
                          <FaceAudioBars reducedMotion={prefersReducedMotion} />
                        </motion.span>
                      ) : null}
                    </AnimatePresence>
                  </div>

                  {/* Subtle corner muted indicator for local user */}
                  <AnimatePresence>
                    {showLocalMuted ? (
                      <motion.span
                        key="muted-dot"
                        aria-label={`${person.name} muted`}
                        initial={
                          prefersReducedMotion
                            ? { opacity: 1, scale: 1 }
                            : { opacity: 0, scale: 0.6 }
                        }
                        animate={{ opacity: 1, scale: 1 }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, scale: 0.6 }
                        }
                        transition={{
                          duration: prefersReducedMotion ? 0 : 0.15,
                        }}
                        className="absolute -right-0.5 -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#e5484d] text-white ring-2 ring-white dark:ring-[#262626]"
                      >
                        <MicOff className="h-2.5 w-2.5" strokeWidth={2.4} />
                      </motion.span>
                    ) : null}
                  </AnimatePresence>
                </div>

                <span
                  className={`mt-1.5 max-w-[64px] truncate text-[12px] leading-tight transition-colors ${
                    isSpeaking
                      ? `font-medium ${brightTextClass}`
                      : `font-normal ${mutedTextClass}`
                  }`}
                >
                  {person.name}
                </span>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>

      {/* Ellipsis Options Popover (anchored inside card bounds so it never clips) */}
      <AnimatePresence>
        {isJoined && menuOpen ? (
          <motion.div
            ref={menuRef}
            id={menuId}
            role="dialog"
            aria-label="Huddle options"
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, y: 6, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 6, scale: 0.96 }
            }
            transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
            className={`absolute inset-x-3 bottom-[64px] z-20 rounded-2xl border p-3 shadow-[0_12px_30px_-8px_rgba(0,0,0,0.35)] ${popoverSurfaceClass}`}
          >
            <div className="flex flex-col gap-2.5">
              {/* Volume slider */}
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2 text-[11.5px]">
                  <label
                    htmlFor={volumeId}
                    className="inline-flex items-center gap-1.5 font-medium"
                  >
                    {currentVolume === 0 ? (
                      <VolumeX className="h-3.5 w-3.5 opacity-70" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5 opacity-70" />
                    )}
                    <span>Volume</span>
                  </label>
                  <span className="font-mono text-[11px] tabular-nums opacity-70">
                    {currentVolume}%
                  </span>
                </div>
                <input
                  id={volumeId}
                  type="range"
                  data-kleos-range="custom"
                  min={0}
                  max={100}
                  step={1}
                  value={currentVolume}
                  aria-label="Huddle volume"
                  onChange={(e) => handleVolumeChange(Number(e.target.value))}
                  className="h-4 w-full cursor-pointer accent-current outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-1"
                />
              </div>

              {/* Speaker activity switch */}
              <div className="flex items-center justify-between gap-2 border-t border-current/10 pt-2">
                <span className="text-[11.5px] font-medium">
                  Speaker activity
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isSpeakerActivityOn}
                  aria-label="Toggle speaker activity"
                  onClick={handleToggleActivity}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-1 ${
                    isSpeakerActivityOn
                      ? 'bg-[#22c55e]'
                      : 'bg-neutral-400/40 dark:bg-white/20'
                  }`}
                >
                  <span
                    className={`block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                      isSpeakerActivityOn ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Bottom 40px action bar: full-width Join huddle pill <-> round mic + ellipsis + red Leave pill */}
      <div className="h-10 w-full">
        <AnimatePresence initial={false} mode="wait">
          {!isJoined ? (
            <motion.button
              key="join-pill"
              type="button"
              onClick={handleJoin}
              initial={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, scale: 0.96 }
              }
              animate={{ opacity: 1, scale: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96 }
              }
              whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
              style={
                accentColor
                  ? { backgroundColor: accentColor, color: accentInk }
                  : undefined
              }
              className={`inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-full px-4 text-[13.5px] font-medium tracking-[-0.01em] transition-[background-color,opacity] outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2 focus-visible:ring-offset-transparent ${joinButtonClass}`}
            >
              Join huddle
            </motion.button>
          ) : (
            <motion.div
              key="joined-controls"
              initial={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, scale: 0.96 }
              }
              animate={{ opacity: 1, scale: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96 }
              }
              transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
              className="flex h-10 w-full items-center gap-2"
            >
              <button
                type="button"
                aria-pressed={isMuted}
                aria-label={
                  isMuted ? 'Unmute microphone' : 'Mute microphone'
                }
                onClick={handleToggleMute}
                className={`inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2 focus-visible:ring-offset-transparent ${
                  isMuted
                    ? 'bg-white text-[#171717] ring-1 ring-black/15 hover:bg-neutral-100 dark:bg-white dark:text-[#171717]'
                    : iconButtonClass
                }`}
              >
                {isMuted ? (
                  <MicOff className="h-[18px] w-[18px]" strokeWidth={2} />
                ) : (
                  <Mic className="h-[18px] w-[18px]" strokeWidth={2} />
                )}
              </button>

              <button
                ref={ellipsisRef}
                type="button"
                aria-label="Huddle options"
                aria-haspopup="dialog"
                aria-expanded={menuOpen}
                aria-controls={menuOpen ? menuId : undefined}
                onClick={() => setMenuOpen((prev) => !prev)}
                className={`inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2 focus-visible:ring-offset-transparent ${iconButtonClass}`}
              >
                <MoreHorizontal className="h-[18px] w-[18px]" strokeWidth={2} />
              </button>

              <button
                type="button"
                onClick={handleLeave}
                className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center rounded-full bg-[#e5484d] px-4 text-[13.5px] font-medium tracking-[-0.01em] text-white transition-colors hover:bg-[#d93d42] outline-none focus-visible:ring-2 focus-visible:ring-[#e5484d] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
              >
                Leave
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.section>
  );
}
