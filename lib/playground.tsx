"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

type PublishCodeFn = (code: string) => void;

const PlaygroundPublishContext = createContext<PublishCodeFn | null>(null);

export interface PlaygroundContextValue {
  readonly code: string;
  readonly defaultCode: string;
  readonly hasLiveCode: boolean;
  readonly isCustomized: boolean;
  readonly codeOpen: boolean;
  readonly setCodeOpen: (open: boolean) => void;
  readonly toggleCodeOpen: () => void;
  readonly resetKey: number;
  readonly resetPlayground: () => void;
}

const PlaygroundStateContext = createContext<PlaygroundContextValue | null>(
  null,
);

export interface PlaygroundProviderProps {
  readonly initialCode: string;
  readonly defaultCodeOpen?: boolean;
  readonly children: ReactNode;
}

interface LiveCodeState {
  readonly initialPublished: string | null;
  readonly code: string | null;
}

const EMPTY_LIVE_CODE: LiveCodeState = {
  initialPublished: null,
  code: null,
};

export function PlaygroundProvider({
  initialCode,
  defaultCodeOpen = false,
  children,
}: PlaygroundProviderProps) {
  const [liveState, setLiveState] = useState<LiveCodeState>(EMPTY_LIVE_CODE);
  const [codeOpen, setCodeOpen] = useState(defaultCodeOpen);
  const [resetKey, setResetKey] = useState(0);

  const publishCode = useCallback<PublishCodeFn>((nextCode) => {
    setLiveState((prev) => {
      if (prev.code === nextCode) return prev;
      return {
        initialPublished: prev.initialPublished ?? nextCode,
        code: nextCode,
      };
    });
  }, []);

  const toggleCodeOpen = useCallback(() => {
    setCodeOpen((prev) => !prev);
  }, []);

  const resetPlayground = useCallback(() => {
    setLiveState(EMPTY_LIVE_CODE);
    setResetKey((prev) => prev + 1);
  }, []);

  const stateValue = useMemo<PlaygroundContextValue>(() => {
    const liveTrimmed = liveState.code?.trim() ?? "";
    const hasLiveCode = liveTrimmed.length > 0;
    const resolvedCode = hasLiveCode ? (liveState.code as string) : initialCode;
    const isCustomized =
      hasLiveCode &&
      liveState.initialPublished !== null &&
      liveTrimmed !== liveState.initialPublished.trim();

    return {
      code: resolvedCode,
      defaultCode: initialCode,
      hasLiveCode,
      isCustomized,
      codeOpen,
      setCodeOpen,
      toggleCodeOpen,
      resetKey,
      resetPlayground,
    };
  }, [
    liveState.code,
    liveState.initialPublished,
    initialCode,
    codeOpen,
    toggleCodeOpen,
    resetKey,
    resetPlayground,
  ]);

  return (
    <PlaygroundPublishContext.Provider value={publishCode}>
      <PlaygroundStateContext.Provider value={stateValue}>
        {children}
      </PlaygroundStateContext.Provider>
    </PlaygroundPublishContext.Provider>
  );
}

/**
 * Publishes a live, configured TSX usage snippet from an interactive component
 * demo to the surrounding PlaygroundProvider on the component detail page.
 *
 * Call unconditionally in every demo:
 * `usePlaygroundCode(compact ? null : generatedTsx)`
 *
 * Passing `null` (e.g. in compact gallery cards) or rendering outside a
 * PlaygroundProvider is a no-op.
 */
export function usePlaygroundCode(code: string | null): void {
  const publishCode = useContext(PlaygroundPublishContext);

  useEffect(() => {
    if (code === null || !publishCode) return;
    publishCode(code);
  }, [code, publishCode]);
}

export function usePlayground(): PlaygroundContextValue | null {
  return useContext(PlaygroundStateContext);
}
