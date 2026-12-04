import React, { useState } from 'react';
import { ArrowLeft, Mail, ShieldAlert } from 'lucide-react';
import { ApnaSchoolLogo } from '../../components/ApnaSchoolLogo';
import { PressButton, SuccessPopup } from '../../components/MotionPrimitives';
import { detectRoleFromId, useSchool } from '../../context/SchoolContext';
import {
  BUTTON_VARIANTS,
  CONTROLS,
  ICON_STROKE_WIDTH,
  SURFACES,
  TYPE,
} from '../../theme/designTokens';
import { CommonPage, UserRole } from '../../types';

interface ForgotPasswordPageProps {
  onNavigate: (page: CommonPage) => void;
}

export const ForgotPasswordPage: React.FC<ForgotPasswordPageProps> = ({
  onNavigate,
}) => {
  const { firebaseUser, sendPasswordReset, submitResetRequest } = useSchool();
  const [tab, setTab] = useState<'campus' | 'email'>('campus');
  const [email, setEmail] = useState('');
  const [userId, setUserId] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successPopup, setSuccessPopup] = useState<{ title: string; message: string } | null>(null);

  const detectedRole = detectRoleFromId(userId);
  const authorityText =
    detectedRole === UserRole.PRINCIPAL
      ? 'Super Admin manages Principal account resets'
      : 'Your School Principal manages Teacher, Student & Parent account resets';

  const handleEmailReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Enter the Super Admin email address.');
      return;
    }
    setSubmitting(true);
    setError('');
    const res = await sendPasswordReset(email);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Unable to send password reset email.');
      return;
    }
    setSuccessPopup({
      title: 'Reset Email Sent',
      message: `Check ${email.trim()} for your password reset link.`,
    });
    setEmail('');
  };

  const handleCampusReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId.trim()) {
      setError('Enter your User ID (STD-0001, TCH-0001, PRT-0001, or PRI-0001).');
      return;
    }
    setSubmitting(true);
    setError('');
    const res = await submitResetRequest(userId, reason);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Unable to submit reset request.');
      return;
    }
    setSuccessPopup({
      title: 'Reset Request Sent',
      message: `Request for ${userId.toUpperCase()} has been routed to the ${res.authority} queue.`,
    });
    setUserId('');
    setReason('');
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex flex-col justify-center p-4 sm:p-6">
      <div className={`max-w-md w-full mx-auto ${SURFACES.card} p-6 sm:p-8`}>
        <div className="flex items-center justify-between gap-3 mb-6">
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className={`${BUTTON_VARIANTS.ghost} -ml-2`}
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
            <span>Back to Login</span>
          </button>
          <ApnaSchoolLogo size="xs" variant="circle" layout="horizontal" />
        </div>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-lg bg-[#FFFBEB] text-[#B45309] flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" strokeWidth={ICON_STROKE_WIDTH} />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-[#0F2A44]">Account Recovery</h1>
            <p className="text-xs text-[#64748B] mt-0.5">
              Request password assistance from your School Principal or Super Admin
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFF3F8] rounded-lg mb-5">
          <button
            type="button"
            onClick={() => {
              setTab('campus');
              setError('');
            }}
            className={`min-h-9 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              tab === 'campus' ? 'bg-white text-[#0F2A44] font-semibold shadow-xs' : 'text-[#475569] hover:text-[#0F2A44]'
            }`}
          >
            Campus ID Help
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('email');
              setError('');
            }}
            className={`min-h-9 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              tab === 'email' ? 'bg-white text-[#0F2A44] font-semibold shadow-xs' : 'text-[#475569] hover:text-[#0F2A44]'
            }`}
          >
            Super Admin Email
          </button>
        </div>

        {tab === 'campus' ? (
          <form onSubmit={handleCampusReset} className="space-y-4">
            <div className={`${SURFACES.subCard} p-3.5 text-xs text-[#475569] leading-relaxed`}>
              Teachers, Students, and Parents receive User IDs and passwords directly from their School Principal. If you forgot your password, contact your School Principal (or Super Admin for Principals) to issue a reset.
            </div>

            {firebaseUser ? (
              <>
                <div>
                  <label htmlFor="forgot-user-id" className={TYPE.label}>Your User ID</label>
                  <input
                    id="forgot-user-id"
                    value={userId}
                    onChange={(e) => {
                      setUserId(e.target.value.toUpperCase());
                      setError('');
                    }}
                    placeholder="STD-0001 or TCH-0001"
                    className={`${CONTROLS.input} font-mono`}
                  />
                  {userId.trim().length >= 3 && (
                    <p className="text-xs font-medium text-[#2563EB] mt-1.5">{authorityText}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="forgot-reason" className={TYPE.label}>Reason / Note</label>
                  <textarea
                    id="forgot-reason"
                    rows={3}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Optional note (e.g. Forgot password after device change)"
                    className={CONTROLS.textarea}
                  />
                </div>

                {error && (
                  <p role="alert" className="text-xs font-medium text-[#DC2626]">{error}</p>
                )}

                <PressButton
                  type="submit"
                  disabled={submitting}
                  className={`w-full ${BUTTON_VARIANTS.primary}`}
                >
                  {submitting ? 'Submitting' : 'Submit Reset Request'}
                </PressButton>
              </>
            ) : (
              <div className="rounded-lg bg-[#FFFBEB] border border-[#FDE68A] p-3.5 text-xs text-[#92400E] leading-relaxed">
                Signed-out users cannot submit unverified reset tickets directly. Please visit or call your School Office with your User ID (<span className="font-mono font-semibold">TCH / STD / PRT</span>) or contact your Super Admin (<span className="font-mono font-semibold">PRI</span>).
              </div>
            )}
          </form>
        ) : (
          <form onSubmit={handleEmailReset} className="space-y-4">
            <div className={`${SURFACES.subCard} p-3.5 text-xs text-[#475569] leading-relaxed`}>
              For the platform Super Admin email account only: enter your registered Super Admin email to receive a password reset link.
            </div>
            <div>
              <label htmlFor="forgot-email" className={TYPE.label}>Super Admin Email</label>
              <input
                id="forgot-email"
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
                placeholder="admin@school.edu"
                className={CONTROLS.input}
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-[#DC2626]">{error}</p>
            )}

            <PressButton
              type="submit"
              disabled={submitting}
              className={`w-full ${BUTTON_VARIANTS.primary}`}
            >
              <Mail className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
              <span>{submitting ? 'Sending' : 'Send Reset Email'}</span>
            </PressButton>
          </form>
        )}
      </div>

      <SuccessPopup
        open={!!successPopup}
        title={successPopup?.title || ''}
        message={successPopup?.message || ''}
        onClose={() => setSuccessPopup(null)}
      />
    </div>
  );
};
