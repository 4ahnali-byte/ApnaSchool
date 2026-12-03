import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Fingerprint,
  Lock,
  LogOut,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { ApnaSchoolLogo } from './ApnaSchoolLogo';
import { EASE_SMOOTH, PressButton } from './MotionPrimitives';
import { auth, formatAuthError } from '../lib/firebase';
import {
  StoredBiometricProfile,
  clearBiometricEnrollment,
  enrollBiometricForUser,
  isBiometricHardwareAvailable,
  setBiometricAppLock,
  verifyBiometricUnlock,
} from '../lib/biometric';
import {
  BUTTON_VARIANTS,
  CONTROLS,
  ICON_STROKE_WIDTH,
  SURFACES,
  TYPE,
} from '../theme/designTokens';
import { UserAccount, UserRole } from '../types';

export const BiometricLockScreen: React.FC<{
  user: UserAccount;
  roleLabel: string;
  onUnlocked: () => void;
  onSignOutFallback: () => void;
}> = ({ user, roleLabel, onUnlocked, onSignOutFallback }) => {
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');

  const handleUnlock = async () => {
    setVerifying(true);
    setError('');
    const targetUid = auth.currentUser?.uid || user.uid || user.id;
    const res = await verifyBiometricUnlock(targetUid);
    setVerifying(false);
    if (!res.ok) {
      setError(res.error || 'Fingerprint verification failed.');
      return;
    }
    onUnlocked();
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void handleUnlock();
    }, 180);
    return () => clearTimeout(t);
    // Run once on initial lock mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex items-center justify-center p-4 sm:p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.24, ease: EASE_SMOOTH }}
        className="w-full max-w-sm bg-white rounded-2xl border border-[#0F2A44]/[0.08] p-7 text-center shadow-[0_12px_36px_rgba(15,42,68,0.08)]"
      >
        <div className="flex justify-center mb-5">
          <ApnaSchoolLogo size="sm" variant="circle" layout="horizontal" />
        </div>

        <div className="w-16 h-16 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB] flex items-center justify-center mx-auto mb-4">
          <Fingerprint className="w-8 h-8" strokeWidth={1.6} />
        </div>

        <h1 className="text-lg font-semibold text-[#0F2A44]">App Security Lock</h1>
        <p className="text-xs text-[#64748B] mt-1">
          {user.name} · <span className="font-mono text-[#0F2A44]">{user.id}</span> ({roleLabel})
        </p>

        <p className="text-xs text-[#475569] mt-3 leading-relaxed">
          Scan your device fingerprint to open ApnaSchool securely.
        </p>

        {error && (
          <p
            role="alert"
            className="mt-3 text-xs font-medium text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-2.5 leading-relaxed"
          >
            {error}
          </p>
        )}

        <div className="mt-5 space-y-2.5">
          <PressButton
            type="button"
            disabled={verifying}
            onClick={() => void handleUnlock()}
            className={`w-full ${BUTTON_VARIANTS.primary}`}
          >
            <Fingerprint className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
            <span>{verifying ? 'Scanning Fingerprint...' : 'Unlock with Fingerprint'}</span>
          </PressButton>

          <button
            type="button"
            disabled={verifying}
            onClick={onSignOutFallback}
            className={`w-full ${BUTTON_VARIANTS.ghost}`}
          >
            <LogOut className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
            <span>Use Password (Sign Out)</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export const BiometricSecurityPanel: React.FC<{
  user: UserAccount;
  roleLabel: string;
  biometricProfile: StoredBiometricProfile | null;
  onProfileChange: (next: StoredBiometricProfile | null) => void;
  onLockNow?: () => void;
  embedded?: boolean;
}> = ({
  user,
  roleLabel,
  biometricProfile,
  onProfileChange,
  onLockNow,
  embedded = true,
}) => {
  const [hwStatus, setHwStatus] = useState<{ checked: boolean; supported: boolean; reason?: string }>({
    checked: false,
    supported: false,
  });
  const [enableLock, setEnableLock] = useState(true);
  const [enableQuickLogin, setEnableQuickLogin] = useState(true);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const targetUid = auth.currentUser?.uid || user.uid || user.id;
  const isEnrolledForThisUser = Boolean(biometricProfile && biometricProfile.uid === targetUid);
  const isSuperAdmin = user.role === UserRole.SUPER_ADMIN;

  useEffect(() => {
    let active = true;
    void isBiometricHardwareAvailable().then((res) => {
      if (active) {
        setHwStatus({ checked: true, supported: res.supported, reason: res.reason });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (biometricProfile && biometricProfile.uid === targetUid) {
      setEnableLock(biometricProfile.lockEnabled);
      setEnableQuickLogin(biometricProfile.hasLoginCredential);
    }
  }, [biometricProfile, targetUid]);

  const handleEnrollOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (enableQuickLogin && !isEnrolledForThisUser && !confirmPassword.trim()) {
      setError('Enter your current password once to enable Fingerprint Sign-In.');
      return;
    }

    if (enableQuickLogin && confirmPassword.trim()) {
      if (!auth.currentUser || !auth.currentUser.email) {
        setError('Active session missing email credentials.');
        return;
      }
      setBusy(true);
      try {
        const cred = EmailAuthProvider.credential(auth.currentUser.email, confirmPassword.trim());
        await reauthenticateWithCredential(auth.currentUser, cred);
      } catch (err) {
        setBusy(false);
        setError(formatAuthError(err));
        return;
      }
    } else {
      setBusy(true);
    }

    const loginIdentifier =
      user.role === UserRole.SUPER_ADMIN ? user.email || user.id : user.id;

    const res = await enrollBiometricForUser({
      uid: targetUid,
      userId: user.id,
      name: user.name,
      roleLabel,
      loginIdentifier,
      password: confirmPassword.trim() || undefined,
      enableLock,
      enableQuickLogin,
    });

    setBusy(false);
    if (!res.ok) {
      setError(res.error || 'Unable to configure device fingerprint.');
      return;
    }

    setConfirmPassword('');
    onProfileChange(res.profile || null);
    setSuccess('Device fingerprint security updated.');
  };

  const handleToggleLock = (next: boolean) => {
    const updated = setBiometricAppLock(next);
    setEnableLock(next);
    onProfileChange(updated);
    setSuccess(next ? 'App Security Lock enabled on open.' : 'App Security Lock disabled.');
  };

  const handleRemove = async () => {
    setBusy(true);
    setError('');
    setSuccess('');
    await clearBiometricEnrollment();
    setBusy(false);
    onProfileChange(null);
    setSuccess('Fingerprint removed from this device.');
  };

  return (
    <div className={embedded ? `${SURFACES.card} p-5 sm:p-6` : ''}>
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <Fingerprint className="w-5 h-5" strokeWidth={ICON_STROKE_WIDTH} />
          </div>
          <div>
            <h3 className={TYPE.sectionTitle}>
              {isSuperAdmin ? 'Super Admin Fingerprint Security' : 'Device Fingerprint & App Lock'}
            </h3>
            <p className="text-xs text-[#64748B]">
              Unlock ApnaSchool when opening and sign in quickly using your mobile fingerprint
            </p>
          </div>
        </div>

        {isEnrolledForThisUser && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D]">
            <CheckCircle2 className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
            <span>Active on This Device</span>
          </span>
        )}
      </div>

      {hwStatus.checked && !hwStatus.supported && (
        <div className="mb-4 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] p-3 text-xs text-[#92400E] leading-relaxed">
          {hwStatus.reason ||
            'Fingerprint sensor is unavailable in this browser. Open ApnaSchool on your mobile phone browser (Chrome/Safari) to use fingerprint unlock and sign-in.'}
        </div>
      )}

      <div className={`${SURFACES.subCard} p-3.5 mb-4 text-xs text-[#475569] leading-relaxed`}>
        Your ApnaSchool login stays signed in automatically across app restarts. Enabling fingerprint adds an on-device biometric lock when opening the app and optional 1-tap fingerprint sign-in.
      </div>

      {isEnrolledForThisUser ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#0F2A44]/[0.08] divide-y divide-[#0F2A44]/[0.06] bg-white">
            <label className="flex items-center justify-between gap-3 p-3.5 cursor-pointer">
              <div>
                <div className="text-sm font-semibold text-[#0F2A44]">
                  Require Fingerprint to Open App
                </div>
                <div className="text-xs text-[#64748B]">
                  Locks the screen automatically when launching or returning to ApnaSchool
                </div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(biometricProfile?.lockEnabled)}
                onChange={(e) => handleToggleLock(e.target.checked)}
                className="w-4 h-4 accent-[#2563EB] cursor-pointer"
              />
            </label>

            <div className="flex items-center justify-between gap-3 p-3.5">
              <div>
                <div className="text-sm font-semibold text-[#0F2A44]">
                  1-Tap Fingerprint Sign-In
                </div>
                <div className="text-xs text-[#64748B]">
                  {biometricProfile?.hasLoginCredential
                    ? `Enabled for ${biometricProfile.userId} on this device`
                    : 'Not enabled (requires one-time password confirmation)'}
                </div>
              </div>
              <span
                className={`text-xs font-medium inline-flex items-center gap-1 ${
                  biometricProfile?.hasLoginCredential ? 'text-[#15803D]' : 'text-[#64748B]'
                }`}
              >
                <ShieldCheck className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
                <span>{biometricProfile?.hasLoginCredential ? 'Ready' : 'Off'}</span>
              </span>
            </div>
          </div>

          {!biometricProfile?.hasLoginCredential && (
            <form onSubmit={handleEnrollOrUpdate} className="space-y-3 pt-1">
              <div>
                <label htmlFor="bio-enable-signin-pw" className={TYPE.label}>
                  Confirm Password to Enable 1-Tap Fingerprint Sign-In
                </label>
                <div className="relative">
                  <input
                    id="bio-enable-signin-pw"
                    type={showPw ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setError('');
                    }}
                    placeholder="Enter current account password"
                    className={`${CONTROLS.input} pr-11`}
                  />
                  <button
                    type="button"
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPw(!showPw)}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#0F2A44] cursor-pointer"
                  >
                    {showPw ? (
                      <EyeOff className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
                    ) : (
                      <Eye className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
                    )}
                  </button>
                </div>
              </div>
              <PressButton
                type="submit"
                disabled={busy || !hwStatus.supported}
                className={BUTTON_VARIANTS.primaryCompact}
              >
                <Fingerprint className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
                <span>{busy ? 'Enabling...' : 'Enable Fingerprint Sign-In'}</span>
              </PressButton>
            </form>
          )}

          {error && <p role="alert" className="text-xs font-medium text-[#DC2626]">{error}</p>}
          {success && <p className="text-xs font-medium text-[#15803D]">{success}</p>}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {biometricProfile?.lockEnabled && onLockNow && (
              <PressButton
                type="button"
                onClick={onLockNow}
                className={BUTTON_VARIANTS.navyCompact}
              >
                <Lock className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
                <span>Lock App Now</span>
              </PressButton>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleRemove()}
              className={BUTTON_VARIANTS.dangerOutline}
            >
              <Trash2 className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
              <span>Remove Fingerprint</span>
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleEnrollOrUpdate} className="space-y-4">
          <div className="space-y-2.5">
            <label className="flex items-center justify-between gap-3 rounded-lg border border-[#0F2A44]/[0.08] p-3 cursor-pointer bg-white">
              <div>
                <div className="text-xs font-semibold text-[#0F2A44]">
                  Fingerprint App Unlock
                </div>
                <div className="text-xs text-[#64748B]">
                  Ask for fingerprint when opening ApnaSchool
                </div>
              </div>
              <input
                type="checkbox"
                checked={enableLock}
                onChange={(e) => setEnableLock(e.target.checked)}
                className="w-4 h-4 accent-[#2563EB] cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-3 rounded-lg border border-[#0F2A44]/[0.08] p-3 cursor-pointer bg-white">
              <div>
                <div className="text-xs font-semibold text-[#0F2A44]">
                  Fingerprint Quick Sign-In
                </div>
                <div className="text-xs text-[#64748B]">
                  Sign in with 1 tap on the Login screen even after logout
                </div>
              </div>
              <input
                type="checkbox"
                checked={enableQuickLogin}
                onChange={(e) => setEnableQuickLogin(e.target.checked)}
                className="w-4 h-4 accent-[#2563EB] cursor-pointer"
              />
            </label>
          </div>

          {enableQuickLogin && (
            <div>
              <label htmlFor="bio-setup-password" className={TYPE.label}>
                Confirm Current Password (Encrypted Locally on Device)
              </label>
              <div className="relative">
                <input
                  id="bio-setup-password"
                  type={showPw ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setError('');
                  }}
                  placeholder="Enter your password once"
                  className={`${CONTROLS.input} pr-11`}
                />
                <button
                  type="button"
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#0F2A44] cursor-pointer"
                >
                  {showPw ? (
                    <EyeOff className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
                  ) : (
                    <Eye className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
                  )}
                </button>
              </div>
            </div>
          )}

          {error && <p role="alert" className="text-xs font-medium text-[#DC2626]">{error}</p>}
          {success && <p className="text-xs font-medium text-[#15803D]">{success}</p>}

          <PressButton
            type="submit"
            disabled={busy || !hwStatus.supported || (!enableLock && !enableQuickLogin)}
            className={`w-full sm:w-auto ${BUTTON_VARIANTS.primary}`}
          >
            <Fingerprint className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
            <span>{busy ? 'Scanning Fingerprint...' : 'Enable Fingerprint Security'}</span>
          </PressButton>
        </form>
      )}
    </div>
  );
};

export const BiometricSecurityModal: React.FC<{
  open: boolean;
  user: UserAccount;
  roleLabel: string;
  biometricProfile: StoredBiometricProfile | null;
  onProfileChange: (next: StoredBiometricProfile | null) => void;
  onLockNow: () => void;
  onClose: () => void;
}> = ({
  open,
  user,
  roleLabel,
  biometricProfile,
  onProfileChange,
  onLockNow,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Fingerprint Security Settings"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-[#0F2A44]/30 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: EASE_SMOOTH }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl border border-[#0F2A44]/[0.08] p-5 sm:p-6 shadow-[0_16px_40px_rgba(15,42,68,0.14)] max-h-[88vh] overflow-y-auto"
          >
            <div className="flex items-center justify-end mb-1">
              <button
                type="button"
                aria-label="Close fingerprint security"
                onClick={onClose}
                className="min-h-9 min-w-9 rounded-lg text-[#64748B] hover:text-[#0F2A44] hover:bg-[#EFF3F8] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
              </button>
            </div>
            <BiometricSecurityPanel
              user={user}
              roleLabel={roleLabel}
              biometricProfile={biometricProfile}
              onProfileChange={onProfileChange}
              onLockNow={() => {
                onClose();
                onLockNow();
              }}
              embedded={false}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
