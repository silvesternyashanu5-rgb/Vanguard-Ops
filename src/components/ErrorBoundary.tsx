import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected application error.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-screen h-dvh bg-[#07090e] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-zinc-950 border border-red-500/60 rounded-lg p-6 space-y-4 shadow-2xl">
            <div className="flex items-center space-x-3 text-red-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h2 className="font-heading font-black text-lg uppercase tracking-wider">
                System Notice
              </h2>
            </div>
            <p className="text-xs font-mono-tactical text-zinc-300 break-words leading-relaxed">
              {this.state.message}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-black font-heading font-black uppercase text-xs tracking-widest rounded flex items-center justify-center space-x-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>RELOAD ARENA</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
