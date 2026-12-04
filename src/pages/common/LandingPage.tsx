import React from 'react';
import { Monitor, Smartphone, KeyRound, ArrowRight, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import { ApnaSchoolLogo } from '../../components/ApnaSchoolLogo';
import { PressButton, StaggerCard } from '../../components/MotionPrimitives';
import { BUTTON_VARIANTS, ICON_STROKE_WIDTH, SURFACES } from '../../theme/designTokens';
import { CommonPage } from '../../types';

interface LandingPageProps {
  onNavigate: (page: CommonPage) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  return (
    <div className="min-h-screen bg-[#F6F8FB] text-[#0F2A44]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="border-b border-[#0F2A44]/[0.08] bg-white/95 backdrop-blur-xs sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="whitespace-nowrap shrink-0 cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            <ApnaSchoolLogo size="sm" variant="circle" layout="horizontal" />
          </button>

          <nav aria-label="Landing navigation" className="hidden md:flex items-center gap-8 text-sm font-medium text-[#475569]">
            <a href="#platforms" className="hover:text-[#0F2A44] transition-colors whitespace-nowrap shrink-0">
              Platforms
            </a>
            <a href="#credentials" className="hover:text-[#0F2A44] transition-colors whitespace-nowrap shrink-0">
              Campus IDs
            </a>
            <button
              type="button"
              onClick={() => onNavigate('onboarding')}
              className="hover:text-[#0F2A44] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Walkthrough
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('download')}
              className={`${BUTTON_VARIANTS.outlineCompact} hidden sm:inline-flex`}
            >
              <Smartphone className="w-4 h-4 text-[#2563EB]" strokeWidth={ICON_STROKE_WIDTH} />
              <span>Download App</span>
            </button>
            <PressButton
              type="button"
              onClick={() => onNavigate('login')}
              className={BUTTON_VARIANTS.primaryCompact}
            >
              Sign In
            </PressButton>
          </div>
        </div>
      </header>

      {/* Hero Section: Balanced 6/6 Split with Single-Elevation Campus Ledger Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 sm:pt-16 pb-14 sm:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold text-[#2563EB] tracking-wide mb-3">
              School Operations System
            </p>
            <h1 className="text-3xl sm:text-5xl font-semibold text-[#0F2A44] leading-[1.1] tracking-[-0.02em] max-w-xl text-balance">
              One structured ledger for campus web and mobile.
            </h1>
            <p className="text-base text-[#475569] mt-5 max-w-lg leading-relaxed">
              ApnaSchool connects Super Admins and Principals on desktop with focused mobile workspaces built for Teachers, Students, and Parents.
            </p>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 mt-8">
              <PressButton
                type="button"
                onClick={() => onNavigate('login')}
                className={BUTTON_VARIANTS.primary}
              >
                <span>Open Login Portal</span>
                <ArrowRight className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
              </PressButton>

              <PressButton
                type="button"
                onClick={() => onNavigate('onboarding')}
                className={BUTTON_VARIANTS.outline}
              >
                <span>View Walkthrough</span>
              </PressButton>
            </div>

            <div className="mt-10 pt-6 border-t border-[#0F2A44]/[0.08] flex flex-wrap items-center gap-6 text-xs font-medium text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#16A34A]" strokeWidth={ICON_STROKE_WIDTH} />
                <span>Multi-school Firestore isolation</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-[#2563EB]" strokeWidth={ICON_STROKE_WIDTH} />
                <span>Role-scoped PRI / TCH / STD / PRT IDs</span>
              </span>
            </div>
          </div>

          {/* Right Single-Elevation Ledger Preview (Hairline divided, zero nested cards) */}
          <div className="lg:col-span-6">
            <div className={`${SURFACES.card} overflow-hidden`}>
              <div className="px-5 py-4 border-b border-[#0F2A44]/[0.08] flex items-center justify-between gap-3">
                <ApnaSchoolLogo size="xs" variant="circle" layout="horizontal" />
                <span className="text-xs font-medium text-[#64748B] whitespace-nowrap">
                  Campus Ledger Preview
                </span>
              </div>

              <div className="divide-y divide-[#0F2A44]/[0.08]">
                <div className="px-5 py-4">
                  <div className="flex items-center justify-between gap-2 text-xs mb-2">
                    <span className="font-medium text-[#0F2A44]">Daily Attendance · Grade 10-A</span>
                    <span className="font-mono font-semibold text-[#16A34A] tabular-nums">94.2%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#EFF3F8] overflow-hidden">
                    <div
                      className="h-full bg-[#16A34A] rounded-full origin-left"
                      style={{ transform: 'scaleX(0.942)' }}
                    />
                  </div>
                </div>

                <div className="px-5 py-4">
                  <div className="text-xs font-medium text-[#64748B] mb-2.5">
                    Role Credential Directory
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                    <div className="flex items-center justify-between py-1">
                      <span className="font-mono font-semibold text-[#0F2A44] tabular-nums">PRI-001</span>
                      <span className="text-[#475569]">Principal</span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span className="font-mono font-semibold text-[#2563EB] tabular-nums">TCH-014</span>
                      <span className="text-[#475569]">Teacher</span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span className="font-mono font-semibold text-[#0F2A44] tabular-nums">STD-208</span>
                      <span className="text-[#475569]">Student</span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span className="font-mono font-semibold text-[#0F2A44] tabular-nums">PRT-119</span>
                      <span className="text-[#475569]">Parent</span>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-4 space-y-2.5 text-xs">
                  <div className="text-xs font-medium text-[#64748B]">Fee Challan Ledger</div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#0F2A44] font-medium">Term 2 Tuition · STD-208</span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#15803D]">
                      <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={ICON_STROKE_WIDTH} />
                      <span>Paid</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#0F2A44] font-medium">Transport Fee · STD-114</span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#B45309]">
                      <Clock className="w-3.5 h-3.5" strokeWidth={ICON_STROKE_WIDTH} />
                      <span>Due</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Platforms & Auto-Credentials */}
      <section id="platforms" className="bg-white border-t border-[#0F2A44]/[0.08] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#0F2A44] tracking-[-0.015em] text-balance">
              Purpose-built interfaces for every campus role
            </h2>
            <p className="text-sm sm:text-base text-[#475569] mt-2 leading-relaxed">
              Administrative consoles run full-screen on desktop, while classroom and family workflows stay focused and clear on mobile.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StaggerCard index={0} className="rounded-xl bg-[#F6F8FB] border border-[#0F2A44]/[0.08] p-6">
              <Monitor className="w-5 h-5 text-[#0F2A44] mb-4" strokeWidth={ICON_STROKE_WIDTH} />
              <h3 className="text-base font-semibold text-[#0F2A44]">Admin &amp; Principal Portals</h3>
              <p className="text-sm text-[#475569] mt-2 leading-relaxed">
                Super Admins manage multi-school subscriptions and Principals run staff, student records, fee ledgers, and timetables.
              </p>
            </StaggerCard>

            <StaggerCard index={1} className="rounded-xl bg-[#F6F8FB] border border-[#0F2A44]/[0.08] p-6">
              <Smartphone className="w-5 h-5 text-[#2563EB] mb-4" strokeWidth={ICON_STROKE_WIDTH} />
              <h3 className="text-base font-semibold text-[#0F2A44]">Mobile Classroom Apps</h3>
              <p className="text-sm text-[#475569] mt-2 leading-relaxed">
                Teachers mark attendance and grade assignments on the go; Students and Parents stay synced with live results and fee receipts.
              </p>
            </StaggerCard>

            <StaggerCard index={2} className="rounded-xl bg-[#F6F8FB] border border-[#0F2A44]/[0.08] p-6">
              <div id="credentials">
                <KeyRound className="w-5 h-5 text-[#16A34A] mb-4" strokeWidth={ICON_STROKE_WIDTH} />
                <h3 className="text-base font-semibold text-[#0F2A44]">Verified Institutional IDs</h3>
                <p className="text-sm text-[#475569] mt-2 leading-relaxed">
                  Principals generate hashed activation codes: PRI for Principal, TCH for Teacher, STD for Student, and PRT for Parent.
                </p>
              </div>
            </StaggerCard>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#0F2A44]/[0.08] bg-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
          <span>
            ApnaSchool Education Platform • <span className="font-semibold text-[#0F2A44]">Built by Ranjha Farhan</span>
          </span>
          <div className="flex flex-wrap items-center gap-6">
            <button type="button" onClick={() => onNavigate('download')} className="text-[#2563EB] font-medium hover:underline cursor-pointer py-1">
              Install &amp; Share App
            </button>
            <button type="button" onClick={() => onNavigate('login')} className="hover:text-[#0F2A44] cursor-pointer py-1">
              Login
            </button>
            <button type="button" onClick={() => onNavigate('onboarding')} className="hover:text-[#0F2A44] cursor-pointer py-1">
              Walkthrough
            </button>
            <button type="button" onClick={() => onNavigate('forgot')} className="hover:text-[#0F2A44] cursor-pointer py-1">
              Forgot Password
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
