import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { FirestoreErrorInfo } from '../lib/firebase';
import { BUTTON_VARIANTS, ICON_STROKE_WIDTH, SURFACES } from '../theme/designTokens';
import { ApnaSchoolLogo } from './ApnaSchoolLogo';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  detail?: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ApnaSchool] Unhandled application error', { error, componentStack: info.componentStack });
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = error.message || 'An unexpected error occurred.';
    let detail: string | undefined;
    try {
      const parsed = JSON.parse(error.message) as FirestoreErrorInfo;
      if (parsed && parsed.operationType) {
        if (parsed.error.includes('Quota exceeded')) {
          message = 'Daily Firestore read/write quota reached. Please try again tomorrow or upgrade your Firebase plan.';
        } else if (parsed.error.includes('Missing or insufficient permissions')) {
          message = 'Permission denied for this database operation. Please ensure your account is verified and has access to this campus.';
        } else if (/\\binternal\\b|unavailable|deadline-exceeded|network/i.test(parsed.error)) {
          message = 'We could not connect to the school database. Check your internet connection and try again.';
        } else {
          message = 'The database request could not be completed. Please try again. If this continues, contact your administrator.';
        }
        detail = `Operation: ${parsed.operationType} · Path: ${parsed.path || 'unknown'}${parsed.errorCode ? ` · Code: ${parsed.errorCode}` : ''}`;
      }
    } catch {
      // plain error message
    }
    return { hasError: true, message, detail };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F8FB] flex items-center justify-center p-4 sm:p-6">
          <div className={`max-w-md w-full ${SURFACES.card} p-6 sm:p-8 text-center space-y-4`}>
            <div className="flex justify-center">
              <ApnaSchoolLogo size="sm" variant="circle" layout="horizontal" />
            </div>
            <div className="w-11 h-11 rounded-lg bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-5 h-5" strokeWidth={ICON_STROKE_WIDTH} />
            </div>
            <h1 className="text-xl font-semibold text-[#0F2A44]">Unable to Complete Request</h1>
            <p className="text-sm text-[#475569] leading-relaxed">{this.state.message}</p>
            {this.state.detail && (
              <p className="text-xs font-mono text-[#64748B] bg-[#F6F8FB] border border-[#0F2A44]/[0.08] rounded-lg px-3 py-2">
                {this.state.detail}
              </p>
            )}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '', detail: undefined })}
                className={`flex-1 ${BUTTON_VARIANTS.outline}`}
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className={`flex-1 ${BUTTON_VARIANTS.primary}`}
              >
                <RotateCcw className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
                <span>Try Again</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
