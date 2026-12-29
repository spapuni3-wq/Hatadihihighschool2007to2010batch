import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  override render() {
    if (this.state.hasError) {
      let friendly = 'Something went wrong while loading the scrapbook.';
      try {
        const parsed = JSON.parse(this.state.message) as {
          error?: string;
          operationType?: string;
          path?: string;
        };
        if (parsed.error && parsed.operationType) {
          friendly = `Database ${parsed.operationType} failed on ${parsed.path || 'record'}: ${parsed.error}`;
        }
      } catch {
        friendly = this.state.message;
      }

      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-paper">
          <div className="zine-card max-w-lg w-full p-8 bg-white rounded-xl text-center space-y-4">
            <h1 className="text-2xl font-bold text-ink">Oops, tape jammed</h1>
            <p className="text-sm text-ink-muted leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="zine-btn px-5 py-2.5 bg-mustard text-ink font-semibold text-sm rounded-lg cursor-pointer"
            >
              Reload Scrapbook
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
