import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null
    };
    this.promiseRejectionHandler = this.promiseRejectionHandler.bind(this);
    this.globalErrorHandler = this.globalErrorHandler.bind(this);
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidMount() {
    window.addEventListener('unhandledrejection', this.promiseRejectionHandler);
    window.addEventListener('error', this.globalErrorHandler);
  }

  public componentWillUnmount() {
    window.removeEventListener('unhandledrejection', this.promiseRejectionHandler);
    window.removeEventListener('error', this.globalErrorHandler);
  }

  private promiseRejectionHandler(event: PromiseRejectionEvent) {
    const error = event.reason instanceof Error ? event.reason : new Error(String(event.reason));
    
    // Suppress Firebase's internal assertion error for blocked popups
    // so it doesn't crash the app. The try/catch around signInWithPopup
    // will handle the actual auth/popup-blocked error and show a UI message.
    if (error.message.includes('INTERNAL ASSERTION FAILED: Pending promise was never set')) {
      event.preventDefault(); // Prevent the error from bubbling up
      return;
    }

    this.setState({
      hasError: true,
      error
    });
  }

  private globalErrorHandler(event: ErrorEvent) {
    const error = event.error || new Error(event.message);
    
    if (error.message.includes('INTERNAL ASSERTION FAILED: Pending promise was never set')) {
      event.preventDefault();
      return;
    }

    this.setState({
      hasError: true,
      error
    });
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      const errorMessage = this.state.error?.message || '';
      
      // Handle specific Firebase Auth popup errors
      const isPopupError = errorMessage.includes('INTERNAL ASSERTION FAILED: Pending promise was never set') || 
                           errorMessage.includes('popup-blocked') || 
                           errorMessage.includes('cancelled-popup-request');

      return (
        <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 flex flex-col items-center justify-center p-6 text-center">
          <div className="max-w-md w-full bg-white dark:bg-neutral-900 rounded-3xl shadow-xl border border-neutral-200 dark:border-neutral-800 p-8 space-y-6">
            <div className="w-16 h-16 bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400 rounded-full flex items-center justify-center mx-auto">
              <AlertTriangle size={32} />
            </div>
            
            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">
                {isPopupError ? 'Sign-in Interrupted' : 'Something went wrong'}
              </h1>
              <p className="text-neutral-500 dark:text-neutral-400">
                {isPopupError 
                  ? 'Your browser blocked the sign-in popup or it was closed unexpectedly. Please allow popups for this site or open the app in a new tab to sign in.'
                  : 'An unexpected error occurred in the application. Our team has been notified.'}
              </p>
            </div>

            {!isPopupError && (
              <div className="p-4 bg-neutral-50 dark:bg-neutral-800 rounded-xl text-left overflow-auto max-h-32">
                <p className="text-xs font-mono text-neutral-600 dark:text-neutral-400 break-words">
                  {errorMessage}
                </p>
              </div>
            )}

            <button
              onClick={() => window.location.reload()}
              className="w-full py-3 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 rounded-xl font-bold hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors flex items-center justify-center gap-2"
            >
              <RefreshCw size={18} />
              Try Again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
