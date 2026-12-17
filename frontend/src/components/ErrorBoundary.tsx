import React from 'react';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-bg px-4 py-12">
          {/* Backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-radial-brand"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-grid opacity-40"
          />

          {/* Card */}
          <div className="relative w-full max-w-md animate-fade-up">
            <div className="relative overflow-hidden rounded-3xl border border-border bg-surface p-7 text-center shadow-lift">
              {/* Top accent */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-danger-500 via-danger-400 to-danger-500"
              />
              {/* Soft glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full bg-danger-200/50 blur-3xl"
              />

              <div className="relative mx-auto flex h-16 w-16 items-center justify-center">
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-2xl bg-danger-500/15 animate-pulse-glow"
                />
                <span className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-danger-200/80 bg-gradient-to-b from-danger-50 to-white text-danger-600 shadow-soft">
                  <AlertTriangle className="h-6 w-6" aria-hidden="true" />
                </span>
              </div>

              <h1 className="relative mt-5 font-display text-xl font-bold tracking-tight text-ink-900">
                Something went wrong
              </h1>
              <p className="relative mt-2 text-sm leading-relaxed text-ink-500 text-pretty">
                The page hit an unexpected error. You can try again, or head back home.
              </p>

              {/* Error detail chip */}
              {this.state.errorMessage && (
                <div className="relative mt-4 rounded-xl border border-border bg-ink-50 px-3 py-2.5 text-left">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                    Error details
                  </p>
                  <p className="mt-1 break-words font-mono text-xs leading-relaxed text-ink-700">
                    {this.state.errorMessage}
                  </p>
                </div>
              )}

              <div className="relative mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  onClick={() => this.setState({ hasError: false, errorMessage: '' })}
                  className="btn btn-outline min-h-[44px] px-4 py-2 text-sm"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Try Again</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.location.assign('/')}
                  className="btn btn-primary min-h-[44px] px-4 py-2 text-sm"
                >
                  <Home className="h-4 w-4" aria-hidden="true" />
                  <span>Return Home</span>
                </button>
              </div>

              <p className="relative mt-5 text-xs text-ink-400">
                If this keeps happening, refresh the page or try again later.
              </p>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}