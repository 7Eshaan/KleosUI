"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  fallbackLabel?: string;
}

interface State {
  hasError: boolean;
}

export class DemoErrorBoundary extends Component<Props, State> {
  override state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  override componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error is intentionally contained to the preview stage.
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center gap-2 px-4 py-6 text-center">
          <p className="text-xs font-medium tracking-tight text-[#5c5b56]">
            Preview unavailable{this.props.fallbackLabel ? ` for ${this.props.fallbackLabel}` : ""}
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="rounded-md border border-[#171715]/15 px-2.5 py-1 text-[11px] font-medium text-[#171715] transition-colors hover:border-[#171715]/35"
          >
            Retry
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
