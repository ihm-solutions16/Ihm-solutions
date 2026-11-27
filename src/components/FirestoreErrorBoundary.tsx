import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class FirestoreErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'Unexpected application error',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#f4f7fc] px-4 py-12 text-[#0d1a33] dark:bg-[#0b1426] dark:text-[#eaf0fb]">
          <div className="w-full max-w-md rounded-2xl border border-[#cf2420]/35 bg-white p-6 shadow-xl dark:border-[#ff8f8c]/35 dark:bg-[#121f3a]">
            <div className="flex items-center gap-3 text-[#cf2420] dark:text-[#ff8f8c]">
              <AlertCircle className="h-6 w-6 shrink-0" aria-hidden="true" />
              <h1 className="font-display text-lg font-bold">
                حدث خطأ غير متوقع · Une erreur est survenue
              </h1>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#4a5d80] dark:text-[#9db0d0]">
              يرجى تحديث الصفحة لإعادة المحاولة. إذا استمر المشكل، اتصل بفريقنا على 0774 61 73 89.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#1a63d8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1552b5] dark:bg-[#4a93ff] dark:text-[#0b1426]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>تحديث الصفحة · Actualiser</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
