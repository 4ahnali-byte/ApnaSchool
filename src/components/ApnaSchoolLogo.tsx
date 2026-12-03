import React from 'react';

interface ApnaSchoolLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'circle' | 'open';
  showText?: boolean;
  layout?: 'vertical' | 'horizontal';
  className?: string;
}

const SIZE_MAP = {
  xs: { icon: 28, text: 'text-base', gap: 'gap-2' },
  sm: { icon: 36, text: 'text-lg', gap: 'gap-2.5' },
  md: { icon: 52, text: 'text-2xl', gap: 'gap-2.5' },
  lg: { icon: 82, text: 'text-3xl', gap: 'gap-3' },
  xl: { icon: 112, text: 'text-4xl', gap: 'gap-4' },
};

/**
 * Unified ApnaSchool Brand Logo:
 * Navy Blue (#0F2A44) Graduation Cap + Open Book + Text "ApnaSchool"
 * Used identically across every page, screen, and role.
 */
export const ApnaSchoolLogo: React.FC<ApnaSchoolLogoProps> = ({
  size = 'md',
  variant = 'circle',
  showText = true,
  layout = 'vertical',
  className = '',
}) => {
  const cfg = SIZE_MAP[size];

  return (
    <div
      className={`inline-flex items-center justify-center select-none ${
        layout === 'vertical' ? 'flex-col' : 'flex-row'
      } ${cfg.gap} ${className}`}
    >
      <svg
        width={cfg.icon}
        height={cfg.icon}
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="ApnaSchool Logo"
        className="shrink-0"
      >
        {variant === 'circle' && (
          <circle
            cx="60"
            cy="60"
            r="53"
            fill="#FFFFFF"
            stroke="#0F2A44"
            strokeWidth="5.5"
          />
        )}

        {/* Graduation Cap */}
        <path
          d="M60 22L23 38L60 54L97 38L60 22Z"
          fill="#0F2A44"
        />
        {/* Cap Crown Base */}
        <path
          d="M38 46.5V59C38 64.8 47.8 69.5 60 69.5C72.2 69.5 82 64.8 82 59V46.5L60 56L38 46.5Z"
          fill="#0F2A44"
        />
        {/* Tassel */}
        <path
          d="M89 41.5V60"
          stroke="#0F2A44"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <circle cx="89" cy="62" r="3.4" fill="#0F2A44" />

        {/* Open Book Below Cap */}
        <path
          d="M27 72.5C38 69.5 49.5 72.5 58 78.5V93C49 87 38 84.5 27 87V72.5Z"
          fill="#0F2A44"
        />
        <path
          d="M93 72.5C82 69.5 70.5 72.5 62 78.5V93C71 87 82 84.5 93 87V72.5Z"
          fill="#0F2A44"
        />
        {/* Subtle Crisp Page Lines */}
        <path
          d="M32 77.5C40 76 48 78 54 82"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M88 77.5C80 76 72 78 66 82"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Outer Bottom Book Spine Curve */}
        <path
          d="M23 89.5C36 86 49 89 60 96C71 89 84 86 97 89.5"
          stroke="#0F2A44"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {showText && (
        <span
          className={`font-bold tracking-tight text-[#0F2A44] leading-none whitespace-nowrap ${cfg.text}`}
          style={{ fontFamily: 'var(--font-display)' }}
        >
          ApnaSchool
        </span>
      )}
    </div>
  );
};
