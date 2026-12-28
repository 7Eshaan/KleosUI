'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Mic, MicOff, Sparkles, Square } from 'lucide-react';
import {
  VOICE_GLOW_LOOKS,
  VOICE_GLOW_PALETTES,
  VoiceGlow,
  type VoiceGlowLook,
  type VoiceGlowPalette,
} from '@/components/kleos/voice-glow';
import { ColorField } from '@/components/site/color-field';
import { usePlaygroundCode } from '@/lib/playground';

type ShellVariant = 'chat' | 'phone' | 'pill';
type SourceMode = 'simulated' | 'manual' | 'mic';

const AGENTS = ['Kleos Voice', 'Concise', 'Reasoning'] as const;

interface VoiceGlowConfig {
  palette: VoiceGlowPalette;
  look: VoiceGlowLook;
  processing: boolean;
  sensitivity: number;
  reach: number;
  primaryColor: string;
  accentColor: string;
  warmColor: string;
}

const DEFAULTS: VoiceGlowConfig = {
  palette: 'colorful',
  look: 'glow',
  processing: false,
  sensitivity: 1.2,
  reach: 1,
  primaryColor: VOICE_GLOW_PALETTES.colorful[0],
  accentColor: VOICE_GLOW_PALETTES.colorful[3],
  warmColor: VOICE_GLOW_PALETTES.colorful[4],
};

/**
 * Natural multi-syllable speech envelope generator for live previews without
 * requiring microphone access.
 */
function sampleSimulatedSpeech(timeSec: number): number {
  // Phrase cadence: ~3.2s speaking bursts separated by ~0.7s breath pauses
  const phraseCycle = timeSec % 3.9;
  const speakingGate =
    phraseCycle < 3.2
      ? Math.sin(Math.min(1, phraseCycle / 0.25) * (Math.PI / 2)) *
        Math.sin(Math.min(1, (3.2 - phraseCycle) / 0.25) * (Math.PI / 2))
      : 0.08;

  const syllable =
    0.46 +
    0.26 * Math.sin(timeSec * 8.4) +
    0.18 * Math.sin(timeSec * 13.7 + 1.1) +
    0.14 * Math.cos(timeSec * 5.2 - 0.6);

  return Math.max(0.06, Math.min(1, 0.1 + speakingGate * Math.max(0, syllable)));
}

function resolveColors(config: VoiceGlowConfig): string[] {
  const base = VOICE_GLOW_PALETTES[config.palette];
  return [
    config.primaryColor,
    base[1],
    base[2],
    config.accentColor,
    config.warmColor,
  ];
}

function colorsMatch(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i].toLowerCase() !== b[i].toLowerCase()) return false;
  }
  return true;
}

function buildUsageCode(config: VoiceGlowConfig): string {
  const base = VOICE_GLOW_PALETTES[config.palette];
  const resolved = resolveColors(config);
  const propLines: string[] = [
    '      level={getAudioLevel}',
    `      processing={${config.processing}}`,
  ];

  if (config.palette !== DEFAULTS.palette) {
    propLines.push(`      palette=${JSON.stringify(config.palette)}`);
  }
  if (!colorsMatch(resolved, base)) {
    propLines.push(`      colors={${JSON.stringify(resolved)}}`);
  }
  if (config.look !== DEFAULTS.look) {
    propLines.push(`      look=${JSON.stringify(config.look)}`);
  }
  if (Number(config.sensitivity.toFixed(2)) !== DEFAULTS.sensitivity) {
    propLines.push(
      `      sensitivity={${Number(config.sensitivity.toFixed(2))}}`,
    );
  }
  if (Number(config.reach.toFixed(2)) !== DEFAULTS.reach) {
    propLines.push(`      reach={${Number(config.reach.toFixed(2))}}`);
  }

  return `'use client';

import { useCallback } from 'react';
import { VoiceGlow } from '@/components/kleos/voice-glow';

export function VoiceComposer() {
  // Supply a numeric 0–1 amplitude or a lightweight getter read each frame
  const getAudioLevel = useCallback(() => {
    const t = performance.now() * 0.001;
    return 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 7.2) * Math.cos(t * 2.9));
  }, []);

  return (
    <VoiceGlow
${propLines.join('\n')}
      className="w-[370px] border border-white/12 bg-[#141418] text-white"
    >
      <div className="flex h-[105px] flex-col justify-between bg-transparent p-4">
        <p className="text-sm font-medium text-white/95">
          Ask anything with your voice…
        </p>
        <div className="flex items-center justify-between text-xs">
          <span className="rounded-full border border-white/15 bg-black/65 px-2.5 py-1 font-medium text-white backdrop-blur-sm">
            Kleos Voice
          </span>
          <span className="rounded-full border border-white/15 bg-black/65 px-2.5 py-1 font-medium text-white/95 backdrop-blur-sm">
            Listening…
          </span>
        </div>
      </div>
    </VoiceGlow>
  );
}`;
}

function stopTracks(stream: MediaStream | null): void {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    try {
      track.stop();
    } catch {
      // ignore already-stopped track errors
    }
  }
}

export default function Demo({ compact = false }: { compact?: boolean }) {
  const [shell, setShell] = useState<ShellVariant>('chat');
  const [source, setSource] = useState<SourceMode>('simulated');
  const [active, setActive] = useState(true);
  const [processing, setProcessing] = useState(DEFAULTS.processing);
  const [manualLevel, setManualLevel] = useState(0.62);
  const [palette, setPalette] = useState<VoiceGlowPalette>(DEFAULTS.palette);
  const [look, setLook] = useState<VoiceGlowLook>(DEFAULTS.look);
  const [sensitivity, setSensitivity] = useState(DEFAULTS.sensitivity);
  const [reach, setReach] = useState(DEFAULTS.reach);
  const [primaryColor, setPrimaryColor] = useState(DEFAULTS.primaryColor);
  const [accentColor, setAccentColor] = useState(DEFAULTS.accentColor);
  const [warmColor, setWarmColor] = useState(DEFAULTS.warmColor);
  const [agentIndex, setAgentIndex] = useState(0);
  const [micStatus, setMicStatus] = useState<
    'idle' | 'requesting' | 'live' | 'denied' | 'unsupported'
  >('idle');
  const [micError, setMicError] = useState<string | null>(null);

  // Audio resources (local analyser only, never recorded or transmitted)
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const samplesRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const micGenRef = useRef(0);
  const unmountedRef = useRef(false);
  const sourceRef = useRef<SourceMode>(source);
  const manualLevelRef = useRef(manualLevel);
  const activeRef = useRef(active);

  sourceRef.current = source;
  manualLevelRef.current = manualLevel;
  activeRef.current = active;

  const stopMicrophone = useCallback(() => {
    micGenRef.current += 1;
    const stream = streamRef.current;
    if (stream) {
      streamRef.current = null;
      stopTracks(stream);
    }
    const ctx = audioCtxRef.current;
    if (ctx) {
      audioCtxRef.current = null;
      void ctx.close().catch(() => {});
    }
    analyserRef.current = null;
    samplesRef.current = null;
    if (!unmountedRef.current) {
      setMicStatus((prev) =>
        prev === 'live' || prev === 'requesting' ? 'idle' : prev,
      );
    }
  }, []);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      stopMicrophone();
    };
  }, [stopMicrophone]);

  const startMicrophone = useCallback(async () => {
    setMicError(null);
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof AudioContext === 'undefined'
    ) {
      stopMicrophone();
      if (!unmountedRef.current) {
        setMicStatus('unsupported');
        setMicError(
          'Microphone API unavailable in this browser. Using simulated speech.',
        );
        setSource('simulated');
      }
      return;
    }

    stopMicrophone();
    const gen = micGenRef.current;
    if (!unmountedRef.current) {
      setMicStatus('requesting');
    }

    let acquiredStream: MediaStream | null = null;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      acquiredStream = stream;

      // Immediately release tracks if cancelled, switched, superseded, or unmounted while awaiting
      if (unmountedRef.current || gen !== micGenRef.current) {
        stopTracks(stream);
        return;
      }

      // Store refs before any potentially throwing Web Audio setup so cleanup always releases resources
      streamRef.current = stream;
      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;

      const sourceNode = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.72;
      sourceNode.connect(analyser);

      if (unmountedRef.current || gen !== micGenRef.current) {
        stopMicrophone();
        return;
      }

      analyserRef.current = analyser;
      samplesRef.current = new Uint8Array(new ArrayBuffer(analyser.fftSize));
      setMicStatus('live');
      setSource('mic');
      setActive(true);
      setProcessing(false);
    } catch {
      if (acquiredStream && acquiredStream !== streamRef.current) {
        stopTracks(acquiredStream);
      }
      // Ignore stale rejections/errors from cancelled or superseded requests
      if (unmountedRef.current || gen !== micGenRef.current) {
        return;
      }
      stopMicrophone();
      setMicStatus('denied');
      setMicError(
        'Microphone permission denied. Switched back to simulated speech.',
      );
      setSource('simulated');
    }
  }, [stopMicrophone]);

  const handleSelectSource = (next: SourceMode) => {
    if (next === 'mic') {
      void startMicrophone();
      return;
    }
    stopMicrophone();
    setMicError(null);
    setSource(next);
    setActive(true);
  };

  const handleCancelVoice = () => {
    stopMicrophone();
    setMicError(null);
    setProcessing(false);
    setSource((prev) => (prev === 'mic' ? 'simulated' : prev));
    setActive((prev) => !prev);
  };

  const handleToggleMicButton = () => {
    if (
      micStatus === 'requesting' ||
      (source === 'mic' && micStatus === 'live')
    ) {
      stopMicrophone();
      setSource('simulated');
      return;
    }
    void startMicrophone();
  };

  const handleToggleProcessing = (nextProcessing: boolean) => {
    if (nextProcessing) {
      stopMicrophone();
      setMicError(null);
      setSource((prev) => (prev === 'mic' ? 'simulated' : prev));
    }
    setProcessing(nextProcessing);
  };

  const getCompactLevel = useCallback(() => {
    return sampleSimulatedSpeech(performance.now() * 0.001);
  }, []);

  const getLiveLevel = useCallback(() => {
    if (!activeRef.current) return 0;
    if (sourceRef.current === 'manual') {
      return manualLevelRef.current;
    }
    if (sourceRef.current === 'mic' && analyserRef.current && samplesRef.current) {
      analyserRef.current.getByteTimeDomainData(samplesRef.current);
      const buf = samplesRef.current;
      let sumSq = 0;
      for (let i = 0; i < buf.length; i += 1) {
        const norm = (buf[i] - 128) / 128;
        sumSq += norm * norm;
      }
      const rms = Math.sqrt(sumSq / buf.length);
      return Math.min(1, rms * 3.8);
    }
    return sampleSimulatedSpeech(performance.now() * 0.001);
  }, []);

  const config: VoiceGlowConfig = useMemo(
    () => ({
      palette,
      look,
      processing,
      sensitivity,
      reach,
      primaryColor,
      accentColor,
      warmColor,
    }),
    [
      accentColor,
      look,
      palette,
      primaryColor,
      processing,
      reach,
      sensitivity,
      warmColor,
    ],
  );

  const code = useMemo(
    () => (compact ? '' : buildUsageCode(config)),
    [compact, config],
  );

  usePlaygroundCode(compact ? null : code);

  if (compact) {
    return (
      <div className="flex h-full w-full min-w-0 flex-col items-center justify-center gap-2 px-2 py-2">
        <span className="font-mono text-[10.5px] tracking-[0.02em] text-[var(--ink-muted)]">
          Listening…
        </span>
        <VoiceGlow
          level={getCompactLevel}
          palette="colorful"
          look="glow"
          radius={18}
          className="w-full max-w-[290px] border border-white/12 bg-[#121216] text-white shadow-lg"
        >
          <div className="flex h-[84px] flex-col justify-between bg-transparent px-3.5 py-3">
            <span className="text-[12.5px] font-medium text-white/95">
              Describe what you want to build…
            </span>
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/65 px-2 py-0.5 font-medium text-white backdrop-blur-sm">
                <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                Kleos Voice
              </span>
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-black/65 text-white backdrop-blur-sm">
                <Mic className="h-3 w-3" aria-hidden="true" />
              </span>
            </div>
          </div>
        </VoiceGlow>
      </div>
    );
  }

  const activeColors = resolveColors(config);
  const currentAgent = AGENTS[agentIndex];
  const isLiveMic = source === 'mic' && micStatus === 'live';
  const statusLabel = !active
    ? 'Voice paused'
    : micStatus === 'requesting'
      ? 'Requesting microphone…'
      : processing
        ? 'Processing…'
        : isLiveMic
          ? 'Listening (Live mic)…'
          : source === 'manual'
            ? `Listening (${Math.round(manualLevel * 100)}%)…`
            : 'Listening…';

  const applyPalette = (next: VoiceGlowPalette) => {
    const p = VOICE_GLOW_PALETTES[next];
    setPalette(next);
    setPrimaryColor(p[0]);
    setAccentColor(p[3]);
    setWarmColor(p[4]);
  };

  const agentPrompt =
    currentAgent === 'Kleos Voice'
      ? 'Ask anything with your voice…'
      : currentAgent === 'Concise'
        ? 'Summarize this thread in two bullets…'
        : 'Walk through the architecture step by step…';

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 sm:gap-6">
      <div
        data-mic-status={micStatus}
        data-voice-source={source}
        className="flex min-h-[280px] w-full min-w-0 flex-col items-center justify-center gap-4 rounded-2xl border border-neutral-200 bg-[#0b0b0e] px-4 py-10 text-white dark:border-neutral-800 sm:min-h-[320px] sm:px-8"
      >
        <div className="flex items-center gap-2 text-xs font-medium tracking-[-0.01em] text-white/85">
          <span
            aria-hidden="true"
            className={
              active
                ? 'h-1.5 w-1.5 rounded-full bg-emerald-400'
                : 'h-1.5 w-1.5 rounded-full bg-neutral-500'
            }
          />
          <span>{statusLabel}</span>
        </div>

        {shell === 'chat' && (
          <VoiceGlow
            level={getLiveLevel}
            active={active}
            processing={processing}
            palette={palette}
            colors={activeColors}
            look={look}
            sensitivity={sensitivity}
            reach={reach}
            radius={20}
            className="w-full max-w-[370px] border border-white/14 bg-[#141418] text-white shadow-[0_18px_48px_-18px_rgba(0,0,0,0.85)]"
          >
            <div className="flex h-[105px] flex-col justify-between bg-transparent px-4 py-3.5">
              <p className="truncate text-[13.5px] font-medium text-white/95">
                {active ? agentPrompt : 'Tap the mic or Resume to begin…'}
              </p>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setAgentIndex((i) => (i + 1) % AGENTS.length)}
                  className="inline-flex h-7 items-center gap-1.5 rounded-full border border-white/18 bg-[#0b0b0f]/75 px-2.5 text-[11.5px] font-medium text-white backdrop-blur-sm transition-colors hover:bg-[#0b0b0f]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  <span>{currentAgent}</span>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={
                      isLiveMic
                        ? 'Disable live microphone'
                        : 'Enable live microphone'
                    }
                    aria-pressed={isLiveMic}
                    onClick={handleToggleMicButton}
                    className={
                      isLiveMic
                        ? 'inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-neutral-950 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
                        : 'inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/18 bg-[#0b0b0f]/75 text-white backdrop-blur-sm transition-colors hover:bg-[#0b0b0f]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
                    }
                  >
                    {isLiveMic ? (
                      <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    aria-label={active ? 'Cancel listening' : 'Resume listening'}
                    onClick={handleCancelVoice}
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-white/18 bg-[#0b0b0f]/75 px-2.5 text-[11.5px] font-medium text-white backdrop-blur-sm transition-colors hover:bg-[#0b0b0f]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <Square className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                    <span>{active ? 'Cancel' : 'Resume'}</span>
                  </button>
                </div>
              </div>
            </div>
          </VoiceGlow>
        )}

        {shell === 'phone' && (
          <VoiceGlow
            level={getLiveLevel}
            active={active}
            processing={processing}
            palette={palette}
            colors={activeColors}
            look={look}
            sensitivity={sensitivity}
            reach={reach}
            radius={34}
            className="w-full max-w-[238px] border border-white/15 bg-[#121217] text-white shadow-[0_22px_54px_-18px_rgba(0,0,0,0.9)]"
          >
            <div className="flex h-[240px] flex-col justify-between bg-transparent p-4">
              <div className="mx-auto h-1.5 w-14 rounded-full bg-white/20" />
              <div className="space-y-1.5 text-center">
                <p className="text-[11px] font-medium tracking-[0.06em] text-white/70 uppercase">
                  {currentAgent}
                </p>
                <p className="text-[13px] font-medium leading-snug text-white/95">
                  {active ? agentPrompt : 'Voice assistant paused'}
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 pb-1">
                <button
                  type="button"
                  onClick={handleToggleMicButton}
                  aria-label={
                    isLiveMic
                      ? 'Disable live microphone'
                      : 'Enable live microphone'
                  }
                  aria-pressed={isLiveMic}
                  className={
                    isLiveMic
                      ? 'inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-neutral-950 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
                      : 'inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-[#0b0b0f]/75 text-white backdrop-blur-sm transition-colors hover:bg-[#0b0b0f]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
                  }
                >
                  {isLiveMic ? (
                    <MicOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Mic className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  aria-label={active ? 'Cancel listening' : 'Resume listening'}
                  onClick={handleCancelVoice}
                  className="inline-flex h-9 items-center rounded-full border border-white/20 bg-[#0b0b0f]/75 px-3.5 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:bg-[#0b0b0f]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  {active ? 'Cancel' : 'Resume'}
                </button>
              </div>
            </div>
          </VoiceGlow>
        )}

        {shell === 'pill' && (
          <VoiceGlow
            level={getLiveLevel}
            active={active}
            processing={processing}
            palette={palette}
            colors={activeColors}
            look={look}
            sensitivity={sensitivity}
            reach={reach}
            radius={999}
            className="w-full max-w-[290px] border border-white/16 bg-[#141419] text-white shadow-[0_14px_40px_-14px_rgba(0,0,0,0.85)]"
          >
            <div className="flex h-[56px] items-center justify-between gap-3 bg-transparent px-3.5">
              <div className="flex min-w-0 items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleMicButton}
                  aria-label={
                    isLiveMic
                      ? 'Disable live microphone'
                      : 'Enable live microphone'
                  }
                  aria-pressed={isLiveMic}
                  className={
                    isLiveMic
                      ? 'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-neutral-950 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
                      : 'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/20 bg-[#0b0b0f]/75 text-white backdrop-blur-sm transition-colors hover:bg-[#0b0b0f]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
                  }
                >
                  {isLiveMic ? (
                    <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
                <span className="truncate rounded-full bg-[#0b0b0f]/60 px-2 py-0.5 text-xs font-medium text-white backdrop-blur-sm">
                  {statusLabel}
                </span>
              </div>
              <button
                type="button"
                aria-label={active ? 'Cancel listening' : 'Resume listening'}
                onClick={handleCancelVoice}
                className="shrink-0 rounded-full border border-white/20 bg-[#0b0b0f]/75 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm transition-colors hover:bg-[#0b0b0f]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {active ? 'Stop' : 'Start'}
              </button>
            </div>
          </VoiceGlow>
        )}

        {micError && (
          <p
            role="status"
            className="max-w-[370px] rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-center text-[11.5px] text-amber-200"
          >
            {micError}
          </p>
        )}
      </div>

      <div className="rounded-xl border border-[var(--hairline)] bg-[var(--panel)] p-3.5 sm:p-4">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
            Parameters
          </span>

          <div className="flex flex-wrap items-center gap-1.5">
            <div
              role="group"
              aria-label="Container layout"
              className="inline-flex rounded-lg border border-[var(--hairline)] bg-[var(--surface)] p-0.5"
            >
              {(
                [
                  ['chat', 'Chat'],
                  ['phone', 'Phone'],
                  ['pill', 'Pill'],
                ] as const
              ).map(([id, text]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={shell === id}
                  onClick={() => setShell(id)}
                  className={
                    shell === id
                      ? 'rounded-md bg-[var(--ink)] px-2.5 py-1 text-[11px] font-medium text-[var(--paper)] transition-colors'
                      : 'rounded-md px-2.5 py-1 text-[11px] font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]'
                  }
                >
                  {text}
                </button>
              ))}
            </div>

            <div
              role="group"
              aria-label="Audio source"
              className="inline-flex rounded-lg border border-[var(--hairline)] bg-[var(--surface)] p-0.5"
            >
              {(
                [
                  ['simulated', 'Simulated'],
                  ['manual', 'Manual'],
                  ['mic', 'Live Mic'],
                ] as const
              ).map(([id, text]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={source === id}
                  onClick={() => handleSelectSource(id)}
                  className={
                    source === id
                      ? 'rounded-md bg-[var(--ink)] px-2.5 py-1 text-[11px] font-medium text-[var(--paper)] transition-colors'
                      : 'rounded-md px-2.5 py-1 text-[11px] font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]'
                  }
                >
                  {text}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-[var(--ink-muted)]">
              Palette
            </span>
            <div
              role="group"
              aria-label="Glow color palette"
              className="inline-flex w-fit rounded-lg border border-[var(--hairline)] bg-[var(--surface)] p-0.5"
            >
              {(['colorful', 'ocean'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={palette === opt}
                  onClick={() => applyPalette(opt)}
                  className={
                    palette === opt
                      ? 'rounded-md bg-[var(--ink)] px-2.5 py-1 text-[11px] font-medium capitalize text-[var(--paper)] transition-colors'
                      : 'rounded-md px-2.5 py-1 text-[11px] font-medium capitalize text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]'
                  }
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-[var(--ink-muted)]">
              Visual look
            </span>
            <div
              role="group"
              aria-label="Glow render style"
              className="inline-flex flex-wrap rounded-lg border border-[var(--hairline)] bg-[var(--surface)] p-0.5"
            >
              {VOICE_GLOW_LOOKS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={look === opt}
                  onClick={() => setLook(opt)}
                  className={
                    look === opt
                      ? 'rounded-md bg-[var(--ink)] px-2 py-1 text-[11px] font-medium capitalize text-[var(--paper)] transition-colors'
                      : 'rounded-md px-2 py-1 text-[11px] font-medium capitalize text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]'
                  }
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {source === 'manual' && (
            <div className="flex min-w-0 flex-col gap-1 sm:col-span-2">
              <label
                htmlFor="vg-manual-level"
                className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
              >
                <span>Manual voice level</span>
                <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                  {Math.round(manualLevel * 100)}%
                </span>
              </label>
              <input
                id="vg-manual-level"
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={manualLevel}
                onChange={(e) => setManualLevel(Number(e.target.value))}
                className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] dark:accent-white"
              />
            </div>
          )}

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="vg-sensitivity"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Sensitivity</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {sensitivity.toFixed(2)}x
              </span>
            </label>
            <input
              id="vg-sensitivity"
              type="range"
              min={0.4}
              max={2.2}
              step={0.05}
              value={sensitivity}
              onChange={(e) => setSensitivity(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] dark:accent-white"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="vg-reach"
              className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]"
            >
              <span>Glow reach</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                {reach.toFixed(2)}x
              </span>
            </label>
            <input
              id="vg-reach"
              type="range"
              min={0.45}
              max={1.55}
              step={0.05}
              value={reach}
              onChange={(e) => setReach(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] dark:accent-white"
            />
          </div>

          <div className="flex items-center pb-1 sm:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink)]">
              <input
                type="checkbox"
                checked={processing}
                onChange={(e) => handleToggleProcessing(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] dark:accent-white"
              />
              Processing sweep mode
            </label>
          </div>

          <ColorField
            label="Primary glow"
            value={primaryColor}
            onChange={setPrimaryColor}
          />
          <ColorField
            label="Accent peak"
            value={accentColor}
            onChange={setAccentColor}
          />
          <ColorField
            label="Warm highlight"
            value={warmColor}
            onChange={setWarmColor}
          />
        </div>
      </div>
    </div>
  );
}

export const meta = {
  description:
    'Audio-reactive container wrapper that projects saturated multi-peak glows and a thin luminous rim upward from its bottom edge. Supports numeric levels or frame-rate getters, horizontal processing sweeps, Colorful and Ocean palettes, and five visual looks (glow, dither, mosaic, dots, lines).',
  dependencies: [],
  usage: buildUsageCode(DEFAULTS),
  props: [
    {
      name: 'children',
      type: 'React.ReactNode',
      description: 'Surface content rendered inside the audio-reactive container.',
    },
    {
      name: 'level',
      type: 'number | (() => number)',
      default: '0.45',
      description:
        'Normalized 0–1 audio level or a zero-rerender getter function sampled each animation frame.',
    },
    {
      name: 'active',
      type: 'boolean',
      default: 'true',
      description: 'Smoothly fades the bottom-edge glow in or out.',
    },
    {
      name: 'processing',
      type: 'boolean',
      default: 'false',
      description:
        'Sweeps luminous spectral peaks horizontally across the bottom edge while awaiting a response.',
    },
    {
      name: 'palette',
      type: "'colorful' | 'ocean'",
      default: "'colorful'",
      description: 'Built-in 5-stop spectral palette preset.',
    },
    {
      name: 'colors',
      type: 'readonly string[]',
      description: 'Optional custom array of 3–5 hex colors overriding the palette preset.',
    },
    {
      name: 'look',
      type: "'glow' | 'dither' | 'mosaic' | 'dots' | 'lines'",
      default: "'glow'",
      description: 'Rendering style for the rising audio field.',
    },
    {
      name: 'sensitivity',
      type: 'number',
      default: '1.2',
      description: 'Gain multiplier controlling peak height response (0.3–2.5).',
    },
    {
      name: 'reach',
      type: 'number',
      default: '1',
      description: 'Vertical reach multiplier from the bottom edge (0.35–1.6).',
    },
    {
      name: 'radius',
      type: 'number',
      default: '20',
      description: 'Corner radius in pixels matching the wrapped container.',
    },
  ],
};
