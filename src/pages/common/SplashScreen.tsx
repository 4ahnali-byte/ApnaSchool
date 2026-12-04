import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ApnaSchoolLogo } from '../../components/ApnaSchoolLogo';
import { EASE_SMOOTH } from '../../components/MotionPrimitives';
import { BUTTON_VARIANTS } from '../../theme/designTokens';

interface SplashScreenProps {
  onComplete: () => void;
  onJumpToLogin: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onComplete,
  onJumpToLogin,
}) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const duration = 1900;
    let raf = 0;

    const tick = (now: number) => {
      const pct = Math.min(((now - start) / duration) * 100, 100);
      setProgress(pct);
      if (pct < 100) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);

    const timer = setTimeout(() => {
      onComplete();
    }, 2100);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [onComplete]);

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex flex-col items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45, ease: EASE_SMOOTH }}
        className="flex flex-col items-center"
      >
        <ApnaSchoolLogo size="xl" variant="circle" layout="vertical" />

        <div className="mt-10 w-52">
          <div
            role="progressbar"
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Loading ApnaSchool"
            className="h-1 w-full rounded-full bg-[#EFF3F8] overflow-hidden"
          >
            <div
              className="h-full bg-[#0F2A44] rounded-full origin-left"
              style={{ transform: `scaleX(${progress / 100})` }}
            />
          </div>
          <p className="text-center text-xs font-medium text-[#64748B] mt-3 tabular-nums">
            Loading ApnaSchool
          </p>
        </div>

        <button
          type="button"
          onClick={onJumpToLogin}
          className={`mt-6 ${BUTTON_VARIANTS.ghost} text-[#2563EB] hover:text-[#1D4ED8]`}
        >
          Skip to Sign In
        </button>
      </motion.div>

      <p className="mt-8 text-xs font-medium text-[#64748B]">
        Built by <span className="font-semibold text-[#0F2A44]">Ranjha Farhan</span>
      </p>
    </div>
  );
};
