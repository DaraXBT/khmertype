'use client';

import { Component, Fragment, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  retryCount: number;
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, retryCount: 0 };
  }

  static getDerivedStateFromError(): Partial<ErrorBoundaryState> {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('KhmerType UI error:', error, errorInfo.componentStack);
  }

  handleRetry = () => {
    // Bumping the key remounts the child subtree; merely clearing the flag
    // re-renders the same crashed tree and re-throws immediately.
    this.setState((state) => ({ hasError: false, retryCount: state.retryCount + 1 }));
  };

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? (
        <div className="error-fallback" role="alert">
          <p>Something went wrong. Please refresh the page.</p>
          <button
            type="button"
            className="btn-primary"
            onClick={this.handleRetry}
          >
            Try again
          </button>
        </div>
      );
    }

    return <Fragment key={this.state.retryCount}>{this.props.children}</Fragment>;
  }
}
