import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Eye, EyeOff, ArrowLeft, ArrowRight, Mail, UserPlus } from 'lucide-react';
import { ApnaSchoolLogo } from '../../components/ApnaSchoolLogo';
import { EASE_SMOOTH, PressButton } from '../../components/MotionPrimitives';
import { useSchool } from '../../context/SchoolContext';
import {
  BUTTON_VARIANTS,
  CONTROLS,
  ICON_STROKE_WIDTH,
  SURFACES,
  TYPE,
} from '../../theme/designTokens';
import { CommonPage } from '../../types';

interface LoginPageProps {
  onNavigate: (page: CommonPage) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onNavigate }) => {
  const { loginWithGoogle, loginWithEmail, registerWithEmail } = useSchool();

  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleSignIn = async () => {
    setError('');
    setSubmitting(true);
    const res = await loginWithGoogle();
    if (!res.ok) {
      setError(res.error || 'Google sign-in failed.');
    }
    setSubmitting(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Please enter both Email and Password.');
      return;
    }
    if (mode === 'register' && fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    setSubmitting(true);
    setError('');

    const res =
      mode === 'signin'
        ? await loginWithEmail(email, password)
        : await registerWithEmail(email, password, fullName);

    if (!res.ok) {
      setError(res.error || 'Authentication failed.');
    }
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex flex-col items-center justify-center p-4 sm:p-6">
      <div className={`w-full max-w-[420px] ${SURFACES.card} px-6 sm:px-7 py-7`}>
        <div className="flex items-center justify-between gap-2 mb-4">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="min-h-9 px-1.5 -ml-1.5 text-xs font-medium text-[#475569] hover:text-[#0F2A44] inline-flex items-center gap-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
            <span>Home</span>
          </button>
        </div>

        {/* Logo Zoom-In Entrance */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35, ease: EASE_SMOOTH }}
          className="flex flex-col items-center text-center mb-5"
        >
          <ApnaSchoolLogo size="lg" variant="open" layout="vertical" />
        </motion.div>

        {/* Contextual Heading */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.05, ease: EASE_SMOOTH }}
          className="text-center mb-5"
        >
          <h1 className="text-2xl font-semibold text-[#0F2A44] tracking-[-0.015em]">
            {mode === 'signin' ? 'Sign in to ApnaSchool' : 'Create Account'}
          </h1>
          <p className="text-xs text-[#64748B] mt-1">
            {mode === 'signin'
              ? 'Access your Principal, Teacher, Student, or Parent workspace'
              : 'Verify your email, then claim your PRI, TCH, STD, or PRT Campus ID'}
          </p>
        </motion.div>

        {/* Sign In / Create Account Switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFF3F8] rounded-lg mb-5">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError('');
            }}
            className={`min-h-9 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              mode === 'signin' ? 'bg-white text-[#0F2A44] font-semibold shadow-xs' : 'text-[#475569] hover:text-[#0F2A44]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`min-h-9 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              mode === 'register' ? 'bg-white text-[#0F2A44] font-semibold shadow-xs' : 'text-[#475569] hover:text-[#0F2A44]'
            }`}
          >
            Claim / Register
          </button>
        </div>

        {/* Google Sign-In */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.08, ease: EASE_SMOOTH }}
          className="mb-4"
        >
          <PressButton
            type="button"
            disabled={submitting}
            onClick={handleGoogleSignIn}
            className={`w-full ${BUTTON_VARIANTS.outline} justify-center gap-2.5`}
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.08.72-2.46 1.15-4.22 1.15-3.25 0-6-2.19-6.98-5.14H1.01v3.14C3.03 21.14 7.21 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.02 14a7.17 7.17 0 0 1 0-4V6.86H1.01a11.99 11.99 0 0 0 0 10.28L5.02 14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.86c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.03 2.86 1.01 6.86L5.02 10c.98-2.95 3.73-5.14 6.98-5.14Z"
              />
            </svg>
            <span>Continue with Google</span>
          </PressButton>
        </motion.div>

        <div className="relative flex items-center justify-center my-4">
          <div className="border-t border-[#0F2A44]/[0.08] w-full" />
          <span className="bg-white px-3 text-xs font-normal text-[#64748B] whitespace-nowrap">
            or with email
          </span>
          <div className="border-t border-[#0F2A44]/[0.08] w-full" />
        </div>

        {/* Email & Password Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: EASE_SMOOTH }}
            >
              <label htmlFor="apna-full-name" className={TYPE.label}>
                Full Name
              </label>
              <input
                id="apna-full-name"
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  setError('');
                }}
                placeholder="Ayesha Siddiqui"
                autoComplete="name"
                className={CONTROLS.input}
              />
            </motion.div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: 0.1, ease: EASE_SMOOTH }}
          >
            <label htmlFor="apna-email" className={TYPE.label}>
              Email Address
            </label>
            <input
              id="apna-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError('');
              }}
              placeholder="name@school.edu"
              autoComplete="email"
              className={CONTROLS.input}
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: 0.14, ease: EASE_SMOOTH }}
          >
            <label htmlFor="apna-password" className={TYPE.label}>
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
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                className={`${CONTROLS.input} pr-11`}
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg text-[#64748B] hover:text-[#0F2A44] hover:bg-[#EFF3F8] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
                ) : (
                  <Eye className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
                )}
              </button>
            </div>
          </motion.div>

          {error && (
            <motion.p
              role="alert"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-xs font-medium text-[#DC2626] text-center leading-relaxed"
            >
              {error}
            </motion.p>
          )}

          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: 0.18, ease: EASE_SMOOTH }}
          >
            <PressButton
              type="submit"
              disabled={submitting}
              className={`w-full ${BUTTON_VARIANTS.primary}`}
            >
              {mode === 'signin' ? (
                <>
                  <Mail className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
                  <span>{submitting ? 'Signing in' : 'Sign In'}</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
                  <span>{submitting ? 'Creating Account' : 'Create Account'}</span>
                </>
              )}
            </PressButton>
          </motion.div>
        </form>

        {/* Footer links */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-[#475569]">
          <button
            type="button"
            onClick={() => onNavigate('forgot')}
            className="inline-flex items-center gap-1 py-1.5 px-1 hover:text-[#2563EB] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
            <span>Forgot Password</span>
          </button>
          <span className="text-slate-300" aria-hidden="true">/</span>
          <button
            type="button"
            onClick={() => onNavigate('signup')}
            className="inline-flex items-center gap-1 py-1.5 px-1 hover:text-[#2563EB] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer"
          >
            <span>Register School</span>
            <ArrowRight className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
          </button>
        </div>
      </div>
    </div>
  );
};
