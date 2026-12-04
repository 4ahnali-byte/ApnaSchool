import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, ArrowLeft, Monitor, Smartphone, ShieldCheck, Check } from 'lucide-react';
import { ApnaSchoolLogo } from '../../components/ApnaSchoolLogo';
import { EASE_SMOOTH, PressButton } from '../../components/MotionPrimitives';
import { BUTTON_VARIANTS, ICON_STROKE_WIDTH, SURFACES } from '../../theme/designTokens';

interface OnboardingPageProps {
  onFinish: () => void;
  onLogin: () => void;
}

const SLIDES = [
  {
    title: 'Web & Mobile Command for Leadership',
    description:
      'Super Admins and Principals manage campuses, classes, fee ledgers, and staff operations across desktop and mobile.',
    icon: Monitor,
    iconTint: 'text-[#2563EB]',
    highlights: ['Multi-campus oversight', 'Fee & timetable control', 'Real-time attendance tracking'],
  },
  {
    title: 'Dedicated Mobile App for Classrooms & Homes',
    description:
      'Teachers mark attendance and grade assignments in seconds, while Students and Parents track homework, results, and fees.',
    icon: Smartphone,
    iconTint: 'text-[#0F2A44]',
    highlights: ['One-tap daily attendance', 'Instant homework updates', 'Direct parent-teacher chat'],
  },
  {
    title: 'Structured Campus Credentials',
    description:
      'Every Principal, Teacher, Student, and Parent receives an auto-generated ID and activation code scoped to their campus role.',
    icon: ShieldCheck,
    iconTint: 'text-[#16A34A]',
    highlights: ['PRI, TCH, STD, PRT prefix detection', 'One-click password copy', 'Principal-authorized resets'],
  },
];

export const OnboardingPage: React.FC<OnboardingPageProps> = ({
  onFinish,
  onLogin,
}) => {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<'forward' | 'back'>('forward');
  const current = SLIDES[step];
  const Icon = current.icon;

  const next = () => {
    if (step < SLIDES.length - 1) {
      setDir('forward');
      setStep(step + 1);
    } else {
      onFinish();
    }
  };

  const prev = () => {
    if (step > 0) {
      setDir('back');
      setStep(step - 1);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex flex-col justify-between p-4 sm:p-6">
      <header className="max-w-3xl w-full mx-auto flex items-center justify-between gap-4">
        <ApnaSchoolLogo size="sm" variant="circle" layout="horizontal" />
        <button
          type="button"
          onClick={onLogin}
          className={`${BUTTON_VARIANTS.ghost} text-[#2563EB] hover:text-[#1D4ED8]`}
        >
          Sign In
        </button>
      </header>

      <main className="max-w-xl w-full mx-auto my-6 sm:my-8">
        <div className={`${SURFACES.card} p-6 sm:p-8 overflow-hidden`}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              initial={{ opacity: 0, x: dir === 'forward' ? 24 : -24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: dir === 'forward' ? -18 : 18 }}
              transition={{ duration: 0.2, ease: EASE_SMOOTH }}
            >
              <div className="w-10 h-10 rounded-lg bg-[#EFF3F8] flex items-center justify-center mb-5">
                <Icon className={`w-5 h-5 ${current.iconTint}`} strokeWidth={ICON_STROKE_WIDTH} />
              </div>

              <p className="text-xs font-medium text-[#64748B] mb-2 tabular-nums">
                Step {step + 1} of {SLIDES.length}
              </p>

              <h1 className="text-2xl sm:text-3xl font-semibold text-[#0F2A44] leading-tight tracking-[-0.015em] text-balance">
                {current.title}
              </h1>

              <p className="text-sm sm:text-base text-[#475569] mt-3 leading-relaxed">
                {current.description}
              </p>

              <ul className="mt-6 space-y-2.5">
                {current.highlights.map((h) => (
                  <li key={h} className="flex items-center gap-2.5 text-sm text-[#0F2A44] font-medium">
                    <Check className="w-4 h-4 text-[#16A34A] shrink-0" strokeWidth={ICON_STROKE_WIDTH} />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>

          {/* Progress indicators */}
          <div className="flex items-center gap-2 mt-8">
            {SLIDES.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                aria-current={idx === step ? 'step' : undefined}
                onClick={() => {
                  setDir(idx > step ? 'forward' : 'back');
                  setStep(idx);
                }}
                className={`h-2 rounded-full transition-[width,background-color] duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                  idx === step ? 'w-7 bg-[#2563EB]' : 'w-2 bg-slate-200 hover:bg-slate-300'
                }`}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 mt-8 pt-6 border-t border-[#0F2A44]/[0.08]">
            <button
              type="button"
              onClick={prev}
              disabled={step === 0}
              className={BUTTON_VARIANTS.ghost}
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
              <span>Back</span>
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onFinish}
                className={BUTTON_VARIANTS.ghost}
              >
                Explore Home
              </button>
              <PressButton
                type="button"
                onClick={next}
                className={BUTTON_VARIANTS.primary}
              >
                <span>{step === SLIDES.length - 1 ? 'Continue' : 'Next'}</span>
                <ArrowRight className="w-4 h-4" strokeWidth={ICON_STROKE_WIDTH} />
              </PressButton>
            </div>
          </div>
        </div>
      </main>

      <footer className="text-center text-xs text-[#64748B]">
        ApnaSchool Campus Platform • <span className="font-semibold text-[#0F2A44]">Built by Ranjha Farhan</span>
      </footer>
    </div>
  );
};
