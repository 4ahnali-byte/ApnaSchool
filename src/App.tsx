import React, { useEffect, useState } from 'react';
import { MotionConfig, motion } from 'motion/react';
import {
  LayoutDashboard,
  Building2,
  UserCheck,
  CreditCard,
  KeyRound,
  Megaphone,
  ScrollText,
  Settings,
  Users,
  GraduationCap,
  BookOpen,
  ClipboardList,
  Home,
  ClipboardCheck,
  Award,
  CalendarCheck,
  Wallet,
  Calendar,
  MessageSquare,
  User,
  MailCheck,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ApnaSchoolLogo } from './components/ApnaSchoolLogo';
import { SchoolProvider, getRoleLabel, useSchool } from './context/SchoolContext';
import {
  ChangePasswordModal,
  PageTransition,
  PressButton,
} from './components/MotionPrimitives';
import { DesktopLayout, NavItem } from './layouts/DesktopLayout';
import { MobileAppLayout, MobileTabItem } from './layouts/MobileAppLayout';
import { SplashScreen } from './pages/common/SplashScreen';
import { OnboardingPage } from './pages/common/OnboardingPage';
import { LandingPage } from './pages/common/LandingPage';
import { LoginPage } from './pages/common/LoginPage';
import { SignupPage } from './pages/common/SignupPage';
import { ForgotPasswordPage } from './pages/common/ForgotPasswordPage';
import { SuperAdminPages } from './pages/superadmin/SuperAdminPages';
import { PrincipalPages } from './pages/principal/PrincipalPages';
import { TeacherPages } from './pages/teacher/TeacherPages';
import { StudentPages } from './pages/student/StudentPages';
import { ParentPages } from './pages/parent/ParentPages';
import {
  BUTTON_VARIANTS,
  CONTROLS,
  ICON_STROKE_WIDTH,
  SURFACES,
  TYPE,
} from './theme/designTokens';
import {
  CommonPage,
  ParentPage,
  PrincipalPage,
  School,
  StudentPage,
  SuperAdminPage,
  TeacherPage,
  UserRole,
} from './types';

function getDefaultPageForRole(role: UserRole): string {
  switch (role) {
    case UserRole.SUPER_ADMIN:
      return 'sa-dashboard';
    case UserRole.PRINCIPAL:
      return 'pr-dashboard';
    case UserRole.TEACHER:
      return 'tc-home';
    case UserRole.STUDENT:
      return 'st-home';
    case UserRole.PARENT:
      return 'pt-home';
  }
}

function getRolePagePrefix(role: UserRole): string {
  switch (role) {
    case UserRole.SUPER_ADMIN:
      return 'sa-';
    case UserRole.PRINCIPAL:
      return 'pr-';
    case UserRole.TEACHER:
      return 'tc-';
    case UserRole.STUDENT:
      return 'st-';
    case UserRole.PARENT:
      return 'pt-';
  }
}

const EmailVerificationGate: React.FC = () => {
  const { firebaseUser, sendVerificationEmail, refreshAuthUser, logout } = useSchool();
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [checking, setChecking] = useState(false);

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex items-center justify-center p-4 sm:p-6">
      <div className={`max-w-md w-full ${SURFACES.card} p-6 sm:p-8 text-center space-y-4`}>
        <div className="flex justify-center">
          <ApnaSchoolLogo size="sm" variant="circle" layout="horizontal" />
        </div>
        <div className="w-11 h-11 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center mx-auto">
          <MailCheck className="w-5 h-5" strokeWidth={ICON_STROKE_WIDTH} />
        </div>
        <h1 className="text-xl font-semibold text-[#0F2A44]">Verify Your Email Address</h1>
        <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
          A verification link was sent to <span className="font-medium text-[#0F2A44]">{firebaseUser?.email}</span>. Verify your email to activate Firestore access for your ApnaSchool account.
        </p>

        {statusMsg && <p className="text-xs font-medium text-[#16A34A]">{statusMsg}</p>}
        {errorMsg && <p className="text-xs font-medium text-[#DC2626]">{errorMsg}</p>}

        <div className="space-y-2.5 pt-2">
          <PressButton
            type="button"
            disabled={checking}
            onClick={async () => {
              setChecking(true);
              setErrorMsg('');
              const verified = await refreshAuthUser();
              if (!verified) {
                setErrorMsg('Email is not verified yet. Please click the verification link in your inbox.');
              }
              setChecking(false);
            }}
            className={`w-full ${BUTTON_VARIANTS.primary}`}
          >
            {checking ? 'Checking' : 'I Verified My Email'}
          </PressButton>

          <button
            type="button"
            onClick={async () => {
              const res = await sendVerificationEmail();
              if (res.ok) {
                setStatusMsg('Verification email resent. Check your inbox or spam folder.');
                setErrorMsg('');
              } else {
                setErrorMsg(res.error || 'Could not resend email.');
              }
            }}
            className={`w-full ${BUTTON_VARIANTS.outline}`}
          >
            Resend Verification Email
          </button>

          <button
            type="button"
            onClick={() => void logout()}
            className={`w-full ${BUTTON_VARIANTS.ghost} text-[#475569]`}
          >
            <LogOut className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
};

const CampusOnboardingGate: React.FC = () => {
  const {
    firebaseUser,
    claimMemberInvite,
    registerNewSchoolAndPrincipal,
    logout,
  } = useSchool();

  const [tab, setTab] = useState<'claim' | 'school'>('claim');
  const [memberCode, setMemberCode] = useState('');
  const [activationCode, setActivationCode] = useState('');

  const [schoolName, setSchoolName] = useState('');
  const [city, setCity] = useState('');
  const [plan, setPlan] = useState<School['plan']>('Standard');
  const [principalName, setPrincipalName] = useState(firebaseUser?.displayName || '');
  const [phone, setPhone] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    const res = await claimMemberInvite(memberCode, activationCode);
    if (!res.ok) {
      setError(res.error || 'Unable to claim Campus ID.');
    }
    setSubmitting(false);
  };

  const handleCreateSchool = async (e: React.FormEvent) => {
    e.preventDefault();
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
    <div className="min-h-screen bg-[#F6F8FB] flex items-center justify-center p-4 sm:p-6">
      <div className={`max-w-lg w-full ${SURFACES.card} p-6 sm:p-8`}>
        <div className="flex items-center justify-between gap-3 mb-5">
          <ApnaSchoolLogo size="xs" variant="circle" layout="horizontal" />
          <button
            type="button"
            onClick={() => void logout()}
            className={`${BUTTON_VARIANTS.ghost} text-xs text-[#475569]`}
          >
            <LogOut className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
            <span>Sign Out</span>
          </button>
        </div>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" strokeWidth={ICON_STROKE_WIDTH} />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-semibold text-[#0F2A44]">Complete Campus Setup</h1>
            <p className="text-xs text-[#64748B] truncate">
              Signed in as {firebaseUser?.email}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFF3F8] rounded-lg mb-5">
          <button
            type="button"
            onClick={() => {
              setTab('claim');
              setError('');
            }}
            className={`min-h-10 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              tab === 'claim' ? 'bg-white text-[#0F2A44] font-semibold shadow-xs' : 'text-[#475569] hover:text-[#0F2A44]'
            }`}
          >
            Claim Campus ID
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('school');
              setError('');
            }}
            className={`min-h-10 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              tab === 'school' ? 'bg-white text-[#0F2A44] font-semibold shadow-xs' : 'text-[#475569] hover:text-[#0F2A44]'
            }`}
          >
            Register New School
          </button>
        </div>

        {tab === 'claim' ? (
          <form onSubmit={handleClaim} className="space-y-4">
            <div className={`${SURFACES.subCard} p-3 text-xs text-[#475569] leading-relaxed`}>
              Enter the Campus ID (<span className="font-mono font-semibold text-[#0F2A44]">PRI-001</span>, <span className="font-mono font-semibold text-[#0F2A44]">TCH-001</span>, <span className="font-mono font-semibold text-[#0F2A44]">STD-001</span>, or <span className="font-mono font-semibold text-[#0F2A44]">PRT-001</span>) and activation code given by your Principal or Super Admin.
            </div>
            <div>
              <label htmlFor="claim-member-code" className={TYPE.label}>Campus ID</label>
              <input
                id="claim-member-code"
                required
                value={memberCode}
                onChange={(e) => {
                  setMemberCode(e.target.value.toUpperCase());
                  setError('');
                }}
                placeholder="e.g. TCH-001"
                className={`${CONTROLS.input} font-mono`}
              />
            </div>
            <div>
              <label htmlFor="claim-activation-code" className={TYPE.label}>Activation Code</label>
              <input
                id="claim-activation-code"
                required
                value={activationCode}
                onChange={(e) => {
                  setActivationCode(e.target.value.toUpperCase());
                  setError('');
                }}
                placeholder="e.g. TCH-4829"
                className={`${CONTROLS.input} font-mono`}
              />
            </div>

            {error && <p role="alert" className="text-xs font-medium text-[#DC2626]">{error}</p>}

            <PressButton
              type="submit"
              disabled={submitting}
              className={`w-full ${BUTTON_VARIANTS.primary}`}
            >
              {submitting ? 'Linking Account' : 'Activate & Open Portal'}
            </PressButton>
          </form>
        ) : (
          <form onSubmit={handleCreateSchool} className="space-y-3.5">
            <div>
              <label htmlFor="onb-school-name" className={TYPE.label}>School Name</label>
              <input
                id="onb-school-name"
                required
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="e.g. Horizon Model School"
                className={CONTROLS.input}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="onb-city" className={TYPE.label}>City</label>
                <input
                  id="onb-city"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Lahore"
                  className={CONTROLS.input}
                />
              </div>
              <div>
                <label htmlFor="onb-plan" className={TYPE.label}>Plan</label>
                <select
                  id="onb-plan"
                  value={plan}
                  onChange={(e) => setPlan(e.target.value as School['plan'])}
                  className={CONTROLS.select}
                >
                  <option value="Starter">Starter</option>
                  <option value="Standard">Standard</option>
                  <option value="Campus Pro">Campus Pro</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="onb-pri-name" className={TYPE.label}>Principal Full Name</label>
                <input
                  id="onb-pri-name"
                  required
                  value={principalName}
                  onChange={(e) => setPrincipalName(e.target.value)}
                  placeholder="Principal Name"
                  className={CONTROLS.input}
                />
              </div>
              <div>
                <label htmlFor="onb-phone" className={TYPE.label}>Phone</label>
                <input
                  id="onb-phone"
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

const ApnaSchoolRouter: React.FC = () => {
  const {
    authReady,
    loadingData,
    firebaseUser,
    currentUser,
    needsEmailVerification,
    needsOnboarding,
    logout,
    changePassword,
    resetRequests,
  } = useSchool();

  const [commonPage, setCommonPage] = useState<CommonPage>('splash');
  const [commonDir, setCommonDir] = useState<'forward' | 'back'>('forward');

  const [rolePage, setRolePage] = useState<string>('sa-dashboard');
  const [pageHistory, setPageHistory] = useState<string[]>([]);
  const [roleDir, setRoleDir] = useState<'forward' | 'back'>('forward');

  const [showChangePwModal, setShowChangePwModal] = useState(false);
  const [isFirstLoginModal, setIsFirstLoginModal] = useState(false);
  const [isViewportMobile, setIsViewportMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false
  );
  const [adminViewPref, setAdminViewPref] = useState<'auto' | 'desktop' | 'mobile'>('auto');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 1023px)');
    const sync = () => setIsViewportMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Ensure rolePage matches currentUser.role whenever session restores or changes
  useEffect(() => {
    if (!currentUser) return;
    const expectedPrefix = getRolePagePrefix(currentUser.role);
    if (!rolePage.startsWith(expectedPrefix)) {
      setRolePage(getDefaultPageForRole(currentUser.role));
      setPageHistory([]);
    }
  }, [currentUser, rolePage]);

  const useMobileForAdmin =
    adminViewPref === 'mobile' || (adminViewPref === 'auto' && isViewportMobile);

  const navigateCommon = (target: CommonPage) => {
    const order: CommonPage[] = ['splash', 'onboarding', 'landing', 'login', 'signup', 'forgot'];
    setCommonDir(order.indexOf(target) >= order.indexOf(commonPage) ? 'forward' : 'back');
    setCommonPage(target);
  };

  const navigateRolePage = (nextPage: string) => {
    if (nextPage === rolePage) return;
    setPageHistory((prev) => [...prev, rolePage]);
    setRoleDir('forward');
    setRolePage(nextPage);
  };

  const goBackRolePage = () => {
    if (pageHistory.length > 0) {
      const prev = pageHistory[pageHistory.length - 1];
      setPageHistory((h) => h.slice(0, -1));
      setRoleDir('back');
      setRolePage(prev);
    } else if (currentUser) {
      const home = getDefaultPageForRole(currentUser.role);
      setRoleDir('back');
      setRolePage(home);
    }
  };

  const handleLogout = async () => {
    await logout();
    setShowChangePwModal(false);
    setAdminViewPref('auto');
    setCommonDir('back');
    setCommonPage('login');
  };

  // Show Splash first only when not yet signed in or before authReady settles
  if (commonPage === 'splash' && !firebaseUser) {
    return (
      <SplashScreen
        onComplete={() => {
          setCommonDir('forward');
          setCommonPage('login');
        }}
        onJumpToLogin={() => navigateCommon('login')}
      />
    );
  }

  if (!authReady || (firebaseUser && firebaseUser.emailVerified && loadingData && !currentUser)) {
    return (
      <div className="min-h-screen bg-[#F6F8FB] flex flex-col items-center justify-center p-6 gap-4">
        <ApnaSchoolLogo size="md" variant="circle" layout="vertical" />
        <div className="w-40 h-1 bg-[#EFF3F8] rounded-full overflow-hidden">
          <motion.div
            className="h-full w-1/2 bg-[#2563EB] rounded-full"
            initial={{ x: '-100%' }}
            animate={{ x: '200%' }}
            transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }}
          />
        </div>
        <p className="text-xs font-medium text-[#64748B]">Connecting to ApnaSchool workspace</p>
      </div>
    );
  }

  if (needsEmailVerification && commonPage !== 'signup') {
    return <EmailVerificationGate />;
  }

  if (needsOnboarding && commonPage !== 'signup') {
    return <CampusOnboardingGate />;
  }

  // Unauthenticated Common Pages
  if (!currentUser) {
    return (
      <PageTransition pageKey={commonPage} direction={commonDir}>
        {commonPage === 'onboarding' && (
          <OnboardingPage
            onFinish={() => navigateCommon('landing')}
            onLogin={() => navigateCommon('login')}
          />
        )}
        {commonPage === 'landing' && <LandingPage onNavigate={navigateCommon} />}
        {commonPage === 'login' && <LoginPage onNavigate={navigateCommon} />}
        {commonPage === 'signup' && <SignupPage onNavigate={navigateCommon} />}
        {commonPage === 'forgot' && <ForgotPasswordPage onNavigate={navigateCommon} />}
      </PageTransition>
    );
  }

  const pendingSaResets = resetRequests.filter(
    (r) => r.authorityRole === UserRole.SUPER_ADMIN && r.status === 'Pending'
  ).length;
  const pendingPrResets = resetRequests.filter(
    (r) => r.authorityRole === UserRole.PRINCIPAL && r.status === 'Pending'
  ).length;

  // 1. SUPER ADMIN — WEB DESKTOP & MOBILE APP (8 Pages)
  if (currentUser.role === UserRole.SUPER_ADMIN) {
    const navItems: NavItem[] = [
      { id: 'sa-dashboard', label: 'Dashboard', icon: LayoutDashboard, section: 'Overview' },
      { id: 'sa-schools', label: 'Schools', icon: Building2, section: 'Campus Operations' },
      { id: 'sa-principals', label: 'Principals', icon: UserCheck, section: 'Campus Operations' },
      { id: 'sa-subscriptions', label: 'Subscriptions', icon: CreditCard, section: 'Campus Operations' },
      { id: 'sa-resets', label: 'Password Resets', icon: KeyRound, badge: pendingSaResets, section: 'System & Security' },
      { id: 'sa-announcements', label: 'Announcements', icon: Megaphone, section: 'System & Security' },
      { id: 'sa-logs', label: 'Audit Logs', icon: ScrollText, section: 'System & Security' },
      { id: 'sa-settings', label: 'Settings', icon: Settings, section: 'System & Security' },
    ];

    const mobileTabs: MobileTabItem[] = [
      { id: 'sa-dashboard', label: 'Home', icon: Home },
      { id: 'sa-schools', label: 'Schools', icon: Building2 },
      { id: 'sa-principals', label: 'Principals', icon: UserCheck },
      { id: 'sa-resets', label: 'Resets', icon: KeyRound, badge: pendingSaResets },
    ];

    return (
      <>
        {useMobileForAdmin ? (
          <MobileAppLayout
            user={currentUser}
            appName="Super Admin"
            tabs={mobileTabs}
            allPages={navItems}
            activePage={rolePage}
            homePageId="sa-dashboard"
            direction={roleDir}
            onSelectPage={navigateRolePage}
            onBack={goBackRolePage}
            onSwitchToDesktop={() => setAdminViewPref('desktop')}
            onChangePassword={() => {
              setIsFirstLoginModal(false);
              setShowChangePwModal(true);
            }}
            onLogout={handleLogout}
          >
            <SuperAdminPages
              activePage={rolePage as SuperAdminPage}
              onNavigate={(p) => navigateRolePage(p)}
              isMobileView
            />
          </MobileAppLayout>
        ) : (
          <DesktopLayout
            user={currentUser}
            roleTitle="Super Admin"
            navItems={navItems}
            activePage={rolePage}
            direction={roleDir}
            onSelectPage={navigateRolePage}
            onSwitchToMobile={() => setAdminViewPref('mobile')}
            onChangePassword={() => {
              setIsFirstLoginModal(false);
              setShowChangePwModal(true);
            }}
            onLogout={handleLogout}
          >
            <SuperAdminPages
              activePage={rolePage as SuperAdminPage}
              onNavigate={(p) => navigateRolePage(p)}
              isMobileView={false}
            />
          </DesktopLayout>
        )}

        <ChangePasswordModal
          open={showChangePwModal}
          userId={currentUser.id}
          userName={currentUser.name}
          isFirstLogin={isFirstLoginModal}
          onSave={async (pw) => {
            const res = await changePassword(currentUser.id, pw);
            if (res.ok) setShowChangePwModal(false);
            return res;
          }}
          onSkip={() => setShowChangePwModal(false)}
        />
      </>
    );
  }

  // 2. PRINCIPAL — WEB DESKTOP & MOBILE APP (8 Pages)
  if (currentUser.role === UserRole.PRINCIPAL) {
    const navItems: NavItem[] = [
      { id: 'pr-dashboard', label: 'Dashboard', icon: LayoutDashboard, section: 'Overview' },
      { id: 'pr-teachers', label: 'Teachers', icon: Users, section: 'People & Admissions' },
      { id: 'pr-staff-attendance', label: 'Staff Attendance', icon: CalendarCheck, section: 'People & Admissions' },
      { id: 'pr-payroll', label: 'Payroll', icon: Wallet, section: 'Academics & Finance' },
      { id: 'pr-homework', label: 'School Homework', icon: ClipboardList, section: 'Academics & Finance' },
      { id: 'pr-students', label: 'Students', icon: GraduationCap, section: 'People & Admissions' },
      { id: 'pr-parents', label: 'Parents', icon: UserCheck, section: 'People & Admissions' },
      { id: 'pr-classes', label: 'Classes & Timetable', icon: BookOpen, section: 'Academics & Finance' },
      { id: 'pr-academics', label: 'Attendance & Marks', icon: ClipboardList, section: 'Academics & Finance' },
      { id: 'pr-fees', label: 'Fees & Finance', icon: CreditCard, section: 'Academics & Finance' },
      { id: 'pr-notices-resets', label: 'Notices & Resets', icon: KeyRound, badge: pendingPrResets, section: 'Communications' },
    ];

    const mobileTabs: MobileTabItem[] = [
      { id: 'pr-dashboard', label: 'Home', icon: Home },
      { id: 'pr-students', label: 'Students', icon: GraduationCap },
      { id: 'pr-teachers', label: 'Teachers', icon: Users },
      { id: 'pr-staff-attendance', label: 'Staff Attend', icon: CalendarCheck },
      { id: 'pr-payroll', label: 'Payroll', icon: Wallet },
      { id: 'pr-fees', label: 'Fees', icon: CreditCard },
    ];

    return (
      <>
        {useMobileForAdmin ? (
          <MobileAppLayout
            user={currentUser}
            appName="Principal Portal"
            tabs={mobileTabs}
            allPages={navItems}
            activePage={rolePage}
            homePageId="pr-dashboard"
            direction={roleDir}
            onSelectPage={navigateRolePage}
            onBack={goBackRolePage}
            onSwitchToDesktop={() => setAdminViewPref('desktop')}
            onChangePassword={() => {
              setIsFirstLoginModal(false);
              setShowChangePwModal(true);
            }}
            onLogout={handleLogout}
          >
            <PrincipalPages
              activePage={rolePage as PrincipalPage}
              onNavigate={(p) => navigateRolePage(p)}
              isMobileView
            />
          </MobileAppLayout>
        ) : (
          <DesktopLayout
            user={currentUser}
            roleTitle="Principal Portal"
            navItems={navItems}
            activePage={rolePage}
            direction={roleDir}
            onSelectPage={navigateRolePage}
            onSwitchToMobile={() => setAdminViewPref('mobile')}
            onChangePassword={() => {
              setIsFirstLoginModal(false);
              setShowChangePwModal(true);
            }}
            onLogout={handleLogout}
          >
            <PrincipalPages
              activePage={rolePage as PrincipalPage}
              onNavigate={(p) => navigateRolePage(p)}
              isMobileView={false}
            />
          </DesktopLayout>
        )}

        <ChangePasswordModal
          open={showChangePwModal}
          userId={currentUser.id}
          userName={currentUser.name}
          isFirstLogin={isFirstLoginModal}
          onSave={async (pw) => {
            const res = await changePassword(currentUser.id, pw);
            if (res.ok) setShowChangePwModal(false);
            return res;
          }}
          onSkip={() => setShowChangePwModal(false)}
        />
      </>
    );
  }

  // 3. TEACHER — MOBILE APP ONLY (7 Pages)
  if (currentUser.role === UserRole.TEACHER) {
    const tabs: MobileTabItem[] = [
      { id: 'tc-home', label: 'Home', icon: Home, section: 'Classroom' },
      { id: 'tc-attendance', label: 'Attend', icon: ClipboardCheck, section: 'Classroom' },
      { id: 'tc-homework', label: 'Homework', icon: BookOpen, section: 'Classroom' },
      { id: 'tc-marks', label: 'Marks', icon: Award, section: 'Classroom' },
      { id: 'tc-profile', label: 'Profile', icon: User, section: 'Account' },
    ];
    const allPages: MobileTabItem[] = [
      ...tabs.slice(0, 4),
      { id: 'tc-timetable', label: 'Timetable', icon: Calendar, section: 'Schedule & Comms' },
      { id: 'tc-payroll', label: 'My Payroll', icon: Wallet, section: 'Account' },
      { id: 'tc-messages', label: 'Messages & Notices', icon: MessageSquare, section: 'Schedule & Comms' },
      tabs[4],
    ];

    return (
      <>
        <MobileAppLayout
          user={currentUser}
          appName="Teacher Portal"
          tabs={tabs}
          allPages={allPages}
          activePage={rolePage}
          homePageId="tc-home"
          direction={roleDir}
          onSelectPage={navigateRolePage}
          onBack={goBackRolePage}
          onChangePassword={() => {
            setIsFirstLoginModal(false);
            setShowChangePwModal(true);
          }}
          onLogout={handleLogout}
        >
          <TeacherPages
            activePage={rolePage as TeacherPage}
            onNavigate={(p) => navigateRolePage(p)}
            onChangePassword={() => {
              setIsFirstLoginModal(false);
              setShowChangePwModal(true);
            }}
            onLogout={handleLogout}
          />
        </MobileAppLayout>

        <ChangePasswordModal
          open={showChangePwModal}
          userId={currentUser.id}
          userName={currentUser.name}
          isFirstLogin={isFirstLoginModal}
          onSave={async (pw) => {
            const res = await changePassword(currentUser.id, pw);
            if (res.ok) setShowChangePwModal(false);
            return res;
          }}
          onSkip={() => setShowChangePwModal(false)}
        />
      </>
    );
  }

  // 4. STUDENT — MOBILE APP ONLY (6 Pages)
  if (currentUser.role === UserRole.STUDENT) {
    const tabs: MobileTabItem[] = [
      { id: 'st-home', label: 'Home', icon: Home, section: 'Learning' },
      { id: 'st-attendance', label: 'Attend', icon: ClipboardCheck, section: 'Learning' },
      { id: 'st-homework', label: 'Homework', icon: BookOpen, section: 'Learning' },
      { id: 'st-results', label: 'Results', icon: Award, section: 'Academic Records' },
      { id: 'st-profile', label: 'Profile', icon: User, section: 'Account' },
    ];
    const allPages: MobileTabItem[] = [
      ...tabs.slice(0, 3),
      { id: 'st-timetable', label: 'Timetable', icon: Calendar, section: 'Academic Records' },
      tabs[3],
      tabs[4],
    ];

    return (
      <>
        <MobileAppLayout
          user={currentUser}
          appName="Student Portal"
          tabs={tabs}
          allPages={allPages}
          activePage={rolePage}
          homePageId="st-home"
          direction={roleDir}
          onSelectPage={navigateRolePage}
          onBack={goBackRolePage}
          onChangePassword={() => {
            setIsFirstLoginModal(false);
            setShowChangePwModal(true);
          }}
          onLogout={handleLogout}
        >
          <StudentPages
            activePage={rolePage as StudentPage}
            onNavigate={(p) => navigateRolePage(p)}
            onChangePassword={() => {
              setIsFirstLoginModal(false);
              setShowChangePwModal(true);
            }}
            onLogout={handleLogout}
          />
        </MobileAppLayout>

        <ChangePasswordModal
          open={showChangePwModal}
          userId={currentUser.id}
          userName={currentUser.name}
          isFirstLogin={isFirstLoginModal}
          onSave={async (pw) => {
            const res = await changePassword(currentUser.id, pw);
            if (res.ok) setShowChangePwModal(false);
            return res;
          }}
          onSkip={() => setShowChangePwModal(false)}
        />
      </>
    );
  }

  // 5. PARENT — MOBILE APP ONLY (6 Pages)
  const tabs: MobileTabItem[] = [
    { id: 'pt-home', label: 'Home', icon: Home, section: 'Child Overview' },
    { id: 'pt-attendance', label: 'Attend', icon: ClipboardCheck, section: 'Child Overview' },
    { id: 'pt-academics', label: 'Academics', icon: BookOpen, section: 'Child Overview' },
    { id: 'pt-fees', label: 'Fees', icon: CreditCard, section: 'Billing & Comms' },
    { id: 'pt-profile', label: 'Profile', icon: User, section: 'Account' },
  ];
  const allPages: MobileTabItem[] = [
    ...tabs.slice(0, 4),
    { id: 'pt-notices', label: 'Notices & Chat', icon: MessageSquare, section: 'Billing & Comms' },
    tabs[4],
  ];

  return (
    <>
      <MobileAppLayout
        user={currentUser}
        appName="Parent Portal"
        tabs={tabs}
        allPages={allPages}
        activePage={rolePage}
        homePageId="pt-home"
        direction={roleDir}
        onSelectPage={navigateRolePage}
        onBack={goBackRolePage}
        onChangePassword={() => {
          setIsFirstLoginModal(false);
          setShowChangePwModal(true);
        }}
        onLogout={handleLogout}
      >
        <ParentPages
          activePage={rolePage as ParentPage}
          onNavigate={(p) => navigateRolePage(p)}
          onChangePassword={() => {
            setIsFirstLoginModal(false);
            setShowChangePwModal(true);
          }}
          onLogout={handleLogout}
        />
      </MobileAppLayout>

      <ChangePasswordModal
        open={showChangePwModal}
        userId={currentUser.id}
        userName={currentUser.name}
        isFirstLogin={isFirstLoginModal}
        onSave={async (pw) => {
          const res = await changePassword(currentUser.id, pw);
          if (res.ok) setShowChangePwModal(false);
          return res;
        }}
        onSkip={() => setShowChangePwModal(false)}
      />
    </>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <SchoolProvider>
          <ApnaSchoolRouter />
        </SchoolProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
