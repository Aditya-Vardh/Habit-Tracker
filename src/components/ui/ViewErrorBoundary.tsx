import React from 'react';

type Props = {
  children: React.ReactNode;
  viewName: string;
};

type State = { hasError: boolean; message?: string };

export default class ViewErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error(`[${this.props.viewName}]`, error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="premium-card p-8 border-white/[0.08] text-center max-w-md mx-auto">
          <h3 className="text-lg font-semibold text-white mb-2">Couldn&apos;t load {this.props.viewName}</h3>
          <p className="text-sm text-gray-500 mb-4">{this.state.message ?? 'Something went wrong.'}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: undefined })}
            className="px-4 py-2 rounded-xl bg-cyan-500/20 text-cyan-300 text-sm font-medium border border-cyan-500/30 hover:bg-cyan-500/30 transition-colors"
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
