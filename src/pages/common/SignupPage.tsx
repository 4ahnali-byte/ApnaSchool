import React, { useState } from 'react';
import { ArrowLeft, Building2, CheckCircle2, Mail } from 'lucide-react';
import { ApnaSchoolLogo } from '../../components/ApnaSchoolLogo';
import { PressButton } from '../../components/MotionPrimitives';
import { useSchool } from '../../context/SchoolContext';
import {
  BUTTON_VARIANTS,
  CONTROLS,
  ICON_STROKE_WIDTH,
  SURFACES,
  TYPE,
} from '../../theme/designTokens';
import { CommonPage, School } from '../../types';

interface SignupPageProps {
  onNavigate: (page: CommonPage) => void;
}

export const SignupPage: React.FC<SignupPageProps> = ({ onNavigate }) => {
  const {
    firebaseUser,
    needsEmailVerification,
    loginWithGoogle,
    registerWithEmail,
    sendVerificationEmail,
    refreshAuthUser,
    registerNewSchoolAndPrincipal,
  } = useSchool();

  const [schoolName, setSchoolName] = useState('');
  const [city, setCity] = useState('');
  const [principalName, setPrincipalName] = useState(firebaseUser?.displayName || '');
  const [phone, setPhone] = useState('');
  const [plan, setPlan] = useState<School['plan']>('Standard');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleGoogleAuth = async () => {
    setError('');
    setSubmitting(true);
    const res = await loginWithGoogle();
    if (!res.ok) setError(res.error || 'Google sign-in failed.');
    setSubmitting(false);
  };

  const handleCreateEmailAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || password.length < 6) {
      setError('Enter a valid email and password (minimum 6 characters).');
      return;
    }
    setSubmitting(true);
    setError('');
    const res = await registerWithEmail(email, password, principalName || 'Campus Principal');
    if (!res.ok) {
      setError(res.error || 'Registration failed.');
    } else {
      setInfo('Verification email sent. Please verify your inbox, then click "I Verified My Email".');
    }
    setSubmitting(false);
  };

  const handleSubmitSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolName.trim() || !city.trim() || !principalName.trim()) {
      setError('School name, city, and principal name are required.');
      return;
    }
    setSubmitting(true);
    setError('');
    const res = await registerNewSchoolAndPrincipal({
      schoolName,
      city,
      plan,
      principalName,
      phone,
    });
    if (!res.ok) {
      setError(res.error || 'Unable to register school.');
    }
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex flex-col justify-center p-4 sm:p-6">
      <div className={`max-w-lg w-full mx-auto ${SURFACES.card} p-6 sm:p-8`}>
        <div className="flex items-center justify-between gap-3 mb-6">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className={`${BUTTON_VARIANTS.ghost} -ml-2`}
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
            <span>Back</span>
          </button>
          <ApnaSchoolLogo size="xs" variant="circle" layout="horizontal" />
        </div>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" strokeWidth={ICON_STROKE_WIDTH} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-[#0F2A44] tracking-[-0.015em]">Register Your School</h1>
            <p className="text-xs text-[#64748B] mt-0.5">
              Sign in and create your live ApnaSchool campus workspace
            </p>
          </div>
        </div>

        {!firebaseUser ? (
          <div className="space-y-4">
            <PressButton
              type="button"
              disabled={submitting}
              onClick={handleGoogleAuth}
              className={`w-full ${BUTTON_VARIANTS.outline}`}
            >
              <span>Continue with Google to Register School</span>
            </PressButton>

            <div className="relative flex items-center justify-center my-2">
              <div className="border-t border-[#0F2A44]/[0.08] w-full" />
              <span className="bg-white px-3 text-xs font-normal text-[#64748B] whitespace-nowrap">
                or create account with email
              </span>
              <div className="border-t border-[#0F2A44]/[0.08] w-full" />
            </div>

            <form onSubmit={handleCreateEmailAccount} className="space-y-3.5">
              <div>
                <label htmlFor="signup-auth-name" className={TYPE.label}>Principal Full Name</label>
                <input
                  id="signup-auth-name"
                  required
                  value={principalName}
                  onChange={(e) => setPrincipalName(e.target.value)}
                  placeholder="Dr. Salman Tariq"
                  className={CONTROLS.input}
                />
              </div>
              <div>
                <label htmlFor="signup-auth-email" className={TYPE.label}>Work Email</label>
                <input
                  id="signup-auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="principal@school.edu"
                  className={CONTROLS.input}
                />
              </div>
              <div>
                <label htmlFor="signup-auth-password" className={TYPE.label}>Password</label>
                <input
                  id="signup-auth-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className={CONTROLS.input}
                />
              </div>

              {error && <p role="alert" className="text-xs font-medium text-[#DC2626]">{error}</p>}

              <PressButton
                type="submit"
                disabled={submitting}
                className={`w-full ${BUTTON_VARIANTS.primary}`}
              >
                <Mail className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
                <span>{submitting ? 'Creating Account' : 'Create Verified Account'}</span>
              </PressButton>
            </form>
          </div>
        ) : needsEmailVerification ? (
          <div className={`${SURFACES.subCard} p-5 text-center space-y-3`}>
            <h2 className="text-base font-semibold text-[#0F2A44]">Verify Your Email First</h2>
            <p className="text-xs text-[#475569] leading-relaxed">
              We sent a verification link to <span className="font-medium text-[#0F2A44]">{firebaseUser.email}</span>. Click the link in your inbox, then continue.
            </p>
            {info && <p className="text-xs font-medium text-[#16A34A]">{info}</p>}
            {error && <p className="text-xs font-medium text-[#DC2626]">{error}</p>}
            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <button
                type="button"
                onClick={() => sendVerificationEmail()}
                className={`flex-1 ${BUTTON_VARIANTS.outlineCompact}`}
              >
                Resend Email
              </button>
              <PressButton
                type="button"
                onClick={async () => {
                  const verified = await refreshAuthUser();
                  if (!verified) setError('Email not verified yet. Please click the link in your inbox.');
                }}
                className={`flex-1 ${BUTTON_VARIANTS.primaryCompact}`}
              >
                I Verified My Email
              </PressButton>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmitSchool} className="space-y-4">
            <div className="rounded-lg bg-[#F0FDF4] px-3.5 py-2.5 flex items-center gap-2 text-xs font-medium text-[#15803D]">
              <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE_WIDTH} />
              <span>Signed in as {firebaseUser.email}</span>
            </div>

            <div>
              <label htmlFor="signup-school-name" className={TYPE.label}>School Name</label>
              <input
                id="signup-school-name"
                required
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="Horizon Model School"
                className={CONTROLS.input}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="signup-city" className={TYPE.label}>City</label>
                <input
                  id="signup-city"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Lahore"
                  className={CONTROLS.input}
                />
              </div>
              <div>
                <label htmlFor="signup-plan" className={TYPE.label}>Campus Plan</label>
                <select
                  id="signup-plan"
                  value={plan}
                  onChange={(e) => setPlan(e.target.value as School['plan'])}
                  className={CONTROLS.select}
                >
                  <option value="Starter">Starter (Up to 300 Students)</option>
                  <option value="Standard">Standard (Up to 800 Students)</option>
                  <option value="Campus Pro">Campus Pro (Unlimited)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="signup-principal-name" className={TYPE.label}>Principal Full Name</label>
                <input
                  id="signup-principal-name"
                  required
                  value={principalName}
                  onChange={(e) => setPrincipalName(e.target.value)}
                  placeholder="Dr. Salman Tariq"
                  className={CONTROLS.input}
                />
              </div>
              <div>
                <label htmlFor="signup-phone" className={TYPE.label}>Contact Phone</label>
                <input
                  id="signup-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+92 300 0000000"
                  className={CONTROLS.input}
                />
              </div>
            </div>

            {error && <p role="alert" className="text-xs font-medium text-[#DC2626]">{error}</p>}

            <PressButton
              type="submit"
              disabled={submitting}
              className={`w-full ${BUTTON_VARIANTS.primary}`}
            >
              {submitting ? 'Creating Campus' : 'Create School & Open Principal Portal'}
            </PressButton>
          </form>
        )}
      </div>
    </div>
  );
};
