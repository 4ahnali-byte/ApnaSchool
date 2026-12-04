import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Check, Download, Eye, EyeOff, Fingerprint, HelpCircle, PhoneCall, X } from 'lucide-react';
import { ApnaSchoolLogo } from '../../components/ApnaSchoolLogo';
import { EASE_SMOOTH } from '../../components/MotionPrimitives';
import { useSchool } from '../../context/SchoolContext';
import {
  StoredBiometricProfile,
  getStoredBiometricProfile,
  verifyAndDecryptBiometricLogin,
} from '../../lib/biometric';
import { ICON_STROKE_WIDTH } from '../../theme/designTokens';
import { CommonPage } from '../../types';

interface LoginPageProps {
  onNavigate: (page: CommonPage) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onNavigate }) => {
  const { loginWithUserId } = useSchool();

  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);
  const [pressPulseKey, setPressPulseKey] = useState(0);
  const [error, setError] = useState('');
  const [showContactModal, setShowContactModal] = useState(false);
  const [bioProfile, setBioProfile] = useState<StoredBiometricProfile | null>(null);
  const [bioBusy, setBioBusy] = useState(false);

  useEffect(() => {
    setBioProfile(getStoredBiometricProfile());
  }, []);

  const handleBiometricLogin = async () => {
    setBioBusy(true);
    setError('');
    const bioRes = await verifyAndDecryptBiometricLogin();
    if (!bioRes.ok || !bioRes.identifier || !bioRes.password) {
      setBioBusy(false);
      setError(bioRes.error || 'Fingerprint login failed.');
      return;
    }

    const authRes = await loginWithUserId(bioRes.identifier, bioRes.password);
    if (!authRes.ok) {
      setBioBusy(false);
      setError(authRes.error || 'Unable to sign in with saved fingerprint credentials.');
      return;
    }

    setLoginSuccess(true);
    setBioBusy(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPressPulseKey((k) => k + 1);

    if (!userId.trim() || !password.trim()) {
      setError('Please enter both User ID and Password.');
      return;
    }

    setSubmitting(true);
    setError('');

    const res = await loginWithUserId(userId, password);
    if (!res.ok) {
      setError(res.error || 'Invalid User ID or Password.');
      setSubmitting(false);
      return;
    }

    setLoginSuccess(true);
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-white sm:bg-[#F6F8FB] flex flex-col items-center justify-center sm:p-6">
      <div className="relative w-full sm:max-w-[420px] min-h-screen sm:min-h-0 bg-white sm:rounded-[28px] sm:border sm:border-[#0F2A44]/[0.06] sm:shadow-[0_18px_48px_-16px_rgba(15,42,68,0.12)] px-6 sm:px-8 pt-6 pb-8 flex flex-col justify-between sm:justify-center overflow-hidden">
        {/* Subtle top navigation back to Landing & App Download */}
        <div className="flex items-center justify-between mb-2">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="min-h-[40px] px-2 -ml-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#0F2A44] rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('download')}
            className="min-h-[36px] px-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] hover:bg-[#DBEAFE] rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={ICON_STROKE_WIDTH} />
            <span>Get App</span>
          </button>
        </div>

        <div className="my-auto py-4">
          {/* Logo Zoom + Soft Radial Aura */}
          <div className="relative flex flex-col items-center justify-center mb-5">
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0, scale: 0.65 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, ease: EASE_SMOOTH }}
              className="pointer-events-none absolute -top-5 w-64 h-40 flex items-center justify-center"
            >
              <div
                className="w-56 h-36 rounded-full opacity-80"
                style={{
                  background:
                    'radial-gradient(circle at 50% 45%, rgba(59,130,246,0.22) 0%, rgba(147,197,253,0.12) 45%, rgba(255,255,255,0) 75%)',
                }}
              />
              <svg
                viewBox="0 0 240 150"
                fill="none"
                className="absolute inset-0 w-full h-full opacity-45"
              >
                <g stroke="#60A5FA" strokeWidth="1" strokeLinecap="round">
                  <line x1="120" y1="62" x2="48" y2="26" opacity="0.55" />
                  <line x1="120" y1="62" x2="36" y2="54" opacity="0.4" />
                  <line x1="120" y1="62" x2="192" y2="26" opacity="0.55" />
                  <line x1="120" y1="62" x2="204" y2="54" opacity="0.4" />
                  <line x1="120" y1="62" x2="72" y2="12" opacity="0.35" />
                  <line x1="120" y1="62" x2="168" y2="12" opacity="0.35" />
                  <line x1="120" y1="62" x2="54" y2="92" opacity="0.3" />
                  <line x1="120" y1="62" x2="186" y2="92" opacity="0.3" />
                </g>
              </svg>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.72 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.42, ease: EASE_SMOOTH }}
              className="relative z-10 flex flex-col items-center"
            >
              <ApnaSchoolLogo size="lg" variant="open" layout="vertical" />
            </motion.div>
          </div>

          {/* Headline */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.08, ease: EASE_SMOOTH }}
            className="text-center mb-8"
          >
            <h1 className="text-[27px] sm:text-[28px] font-bold text-[#0F2A44] tracking-[-0.02em] leading-tight">
              Welcome back.
            </h1>
          </motion.div>

          {/* ID + Password Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* User ID Field (Slide from Left + Notched Top Label) */}
            <motion.div
              initial={{ opacity: 0, x: -22 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.34, delay: 0.14, ease: EASE_SMOOTH }}
              className="relative group"
            >
              <label
                htmlFor="apna-user-id"
                className="absolute -top-2.5 left-4 z-10 inline-flex items-center bg-white px-2 py-0.5 rounded-md border border-[#93B4E8]/70 group-focus-within:border-[#2563EB] text-xs font-semibold text-[#1D4ED8] leading-none transition-colors"
              >
                User ID
              </label>
              <input
                id="apna-user-id"
                type="text"
                value={userId}
                onChange={(e) => {
                  const raw = e.target.value;
                  setUserId(raw.includes('@') ? raw : raw.toUpperCase());
                  setError('');
                }}
                placeholder="STD-001"
                autoComplete="username"
                className="w-full h-[54px] rounded-2xl border-[1.5px] border-[#8FB2E9] bg-[#F4F7FC] px-4 pt-1 text-[16px] font-medium text-[#0F2A44] placeholder:text-[#475569]/75 focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-[#2563EB]/12 transition-all duration-150"
              />
            </motion.div>

            {/* Password Field (Slide from Right + Notched Top Label) */}
            <motion.div
              initial={{ opacity: 0, x: 22 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.34, delay: 0.2, ease: EASE_SMOOTH }}
              className="relative group"
            >
              <label
                htmlFor="apna-password"
                className="absolute -top-2.5 left-4 z-10 inline-flex items-center bg-white px-2 py-0.5 rounded-md border border-[#93B4E8]/70 group-focus-within:border-[#2563EB] text-xs font-semibold text-[#1D4ED8] leading-none transition-colors"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="apna-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError('');
                  }}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full h-[54px] rounded-2xl border-[1.5px] border-[#8FB2E9] bg-[#F4F7FC] pl-4 pr-12 pt-1 text-[16px] text-[#0F2A44] placeholder:text-[#334155] placeholder:tracking-[0.2em] focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-[#2563EB]/12 transition-all duration-150"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] rounded-xl text-[#334155] hover:text-[#0F2A44] hover:bg-[#E2E8F0]/50 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5" strokeWidth={1.8} />
                  ) : (
                    <Eye className="w-5 h-5" strokeWidth={1.8} />
                  )}
                </button>
              </div>
            </motion.div>

            {/* Error message */}
            <AnimatePresence mode="wait">
              {error && (
                <motion.p
                  key={error}
                  role="alert"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: EASE_SMOOTH }}
                  className="text-xs font-medium text-[#DC2626] text-center leading-relaxed -mt-2"
                >
                  {error}
                </motion.p>
              )}
            </AnimatePresence>

            {/* Primary Login Button with Press Ripple & Success Tick */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.25, ease: EASE_SMOOTH }}
              className="pt-1"
            >
              <motion.button
                type="submit"
                disabled={submitting || loginSuccess}
                whileTap={submitting || loginSuccess ? undefined : { scale: 0.97 }}
                transition={{ duration: 0.12, ease: EASE_SMOOTH }}
                className={`relative w-full h-[54px] rounded-2xl font-semibold text-[17px] text-white flex items-center justify-center gap-2 overflow-hidden transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 disabled:cursor-not-allowed cursor-pointer ${
                  loginSuccess
                    ? 'bg-[#16A34A] shadow-[0_10px_24px_-6px_rgba(22,163,74,0.45)]'
                    : 'bg-gradient-to-b from-[#2563EB] to-[#1D4ED8] hover:from-[#1D4ED8] hover:to-[#1E40AF] shadow-[0_10px_24px_-6px_rgba(37,99,235,0.5)]'
                }`}
              >
                {pressPulseKey > 0 && !loginSuccess && (
                  <motion.span
                    key={pressPulseKey}
                    aria-hidden="true"
                    initial={{ scale: 0.2, opacity: 0.45 }}
                    animate={{ scale: 2.6, opacity: 0 }}
                    transition={{ duration: 0.48, ease: 'easeOut' }}
                    className="pointer-events-none absolute w-24 h-24 rounded-full bg-white/30"
                  />
                )}

                {loginSuccess ? (
                  <motion.span
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.2, ease: EASE_SMOOTH }}
                    className="inline-flex items-center gap-2"
                  >
                    <Check className="w-5 h-5" strokeWidth={2.5} />
                    <span>Signed In</span>
                  </motion.span>
                ) : (
                  <span>{submitting ? 'Signing in...' : 'Login'}</span>
                )}
              </motion.button>

              {bioProfile?.hasLoginCredential && (
                <button
                  type="button"
                  disabled={submitting || bioBusy || loginSuccess}
                  onClick={() => void handleBiometricLogin()}
                  className="mt-3 w-full h-[48px] rounded-2xl border border-[#93B4E8] bg-white hover:bg-[#F4F7FC] text-[#0F2A44] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] disabled:opacity-60 cursor-pointer"
                >
                  <Fingerprint className="w-5 h-5 text-[#2563EB]" strokeWidth={1.8} />
                  <span>
                    {bioBusy
                      ? 'Scanning Fingerprint...'
                      : `Sign in with Fingerprint · ${bioProfile.userId}`}
                  </span>
                </button>
              )}
            </motion.div>
          </form>

          {/* Footer Action Links */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.3, ease: EASE_SMOOTH }}
            className="mt-8 flex items-center justify-center gap-2.5 text-[13px] font-medium text-[#1D4ED8]"
          >
            <button
              type="button"
              onClick={() => onNavigate('forgot')}
              className="py-2 px-1.5 hover:text-[#0F2A44] hover:underline transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer whitespace-nowrap"
            >
              Forgot Password
            </button>
            <span aria-hidden="true" className="text-[#93B4E8]">
              •
            </span>
            <button
              type="button"
              onClick={() => setShowContactModal(true)}
              className="py-2 px-1.5 hover:text-[#0F2A44] hover:underline transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer whitespace-nowrap"
            >
              Contact Principal
            </button>
          </motion.div>

          <p className="mt-4 text-center text-xs text-[#64748B]">
            Built by <span className="font-semibold text-[#0F2A44]">Ranjha Farhan</span>
          </p>
        </div>

        <div className="h-2 sm:hidden" aria-hidden="true" />
      </div>

      {/* Contact Principal Help Dialog */}
      <AnimatePresence>
        {showContactModal && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-principal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowContactModal(false)}
            className="fixed inset-0 z-50 bg-[#0F2A44]/30 backdrop-blur-[2px] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.2, ease: EASE_SMOOTH }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-white rounded-2xl border border-[#0F2A44]/[0.08] p-6 shadow-[0_16px_40px_rgba(15,42,68,0.14)]"
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                    <PhoneCall className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
                  </div>
                  <div>
                    <h2 id="contact-principal-title" className="text-base font-semibold text-[#0F2A44]">
                      Contact School Principal
                    </h2>
                    <p className="text-xs text-[#64748B]">Account ID &amp; Password Support</p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close dialog"
                  onClick={() => setShowContactModal(false)}
                  className="min-h-[36px] min-w-[36px] rounded-lg text-[#64748B] hover:text-[#0F2A44] hover:bg-[#EFF3F8] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
                </button>
              </div>

              <div className="space-y-2.5 text-xs text-[#475569] leading-relaxed bg-[#F6F8FB] rounded-xl p-3.5 border border-[#0F2A44]/[0.06]">
                <p>
                  ApnaSchool accounts are issued exclusively by your school administration. Public sign-up is disabled to protect student and campus records.
                </p>
                <p>
                  Reach out to your School Principal or Admin Office with your full name and class/staff code to receive your User ID (<span className="font-mono font-semibold text-[#0F2A44]">TCH</span> / <span className="font-mono font-semibold text-[#0F2A44]">STD</span> / <span className="font-mono font-semibold text-[#0F2A44]">PRT</span>) or a temporary password reset.
                </p>
              </div>

              <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowContactModal(false);
                    onNavigate('forgot');
                  }}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap px-4"
                >
                  <HelpCircle className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
                  <span>Account Recovery</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowContactModal(false)}
                  className="flex-1 min-h-[44px] rounded-xl border border-slate-300 bg-white hover:bg-[#F6F8FB] text-[#0F2A44] text-xs font-semibold transition-colors cursor-pointer px-4"
                >
                  Back to Login
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
