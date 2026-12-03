import React from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  CalendarOff,
  AlertCircle,
} from 'lucide-react';

/**
 * Global ApnaSchool Design Tokens (Unslop-aligned)
 * Neutral Ink Ramp: #F6F8FB canvas, #FFFFFF card, #EFF3F8 raised, rgba(15,42,68,0.08) hairline
 * Brand Navy Ink: #0F2A44 (primary headings & brand mark)
 * Primary Blue Accent: #2563EB (primary controls, active states, key figures)
 * Semantic Status: Green #16A34A, Amber #D97706, Red #DC2626, Leave #7C3AED
 */
export const ICON_STROKE_WIDTH = 1.5;

export const ICON_SIZES = {
  xs: 'w-4 h-4',
  sm: 'w-4 h-4',
  md: 'w-[18px] h-[18px]',
  lg: 'w-5 h-5',
} as const;

export const COLORS = {
  navy: '#0F2A44',
  navyHover: '#163A5C',
  primary: '#2563EB',
  primaryHover: '#1D4ED8',
  secondary: '#7C3AED', // Scoped strictly to Attendance 'Leave' semantic state
  secondaryHover: '#6D28D9',
  success: '#22C55E',
  successText: '#16A34A',
  warning: '#F59E0B',
  warningText: '#D97706',
  error: '#EF4444',
  errorText: '#DC2626',
  canvas: '#F6F8FB',
  surface: '#FFFFFF',
  raised: '#EFF3F8',
  border: 'rgba(15, 42, 68, 0.08)',
  textPrimary: '#0F2A44',
  textSecondary: '#475569',
  textMuted: '#64748B',
} as const;

/**
 * Standardized Typography Scale (Weights 400 to 600, tabular figures for metrics)
 */
export const TYPE = {
  pageTitle: 'text-xl sm:text-2xl font-semibold text-[#0F2A44] tracking-[-0.015em]',
  sectionTitle: 'text-base font-semibold text-[#0F2A44]',
  cardTitle: 'text-sm font-semibold text-[#0F2A44]',
  body: 'text-sm text-[#475569] leading-relaxed',
  label: 'block text-xs font-medium text-[#0F2A44] mb-1.5',
  helper: 'text-xs text-[#64748B]',
  meta: 'text-xs text-[#64748B] font-normal',
  metricHero: 'text-2xl sm:text-3xl font-semibold tracking-[-0.02em] tabular-nums',
  metricCompact: 'text-xl sm:text-2xl font-semibold tracking-[-0.015em] tabular-nums',
} as const;

/**
 * Standardized Surfaces, Spacing & Radii
 * Card Outer Radius: 12px (rounded-xl)
 * Inner Element Radius: 8px (rounded-lg), matching r_inner = r_outer - padding
 */
export const SURFACES = {
  card: 'bg-white rounded-xl border border-[#0F2A44]/[0.08] shadow-[0_1px_2px_rgba(15,42,68,0.04)]',
  cardPaddingDesktop: 'p-6',
  cardPaddingMobile: 'p-4',
  subCard: 'rounded-lg bg-[#F6F8FB] border border-[#0F2A44]/[0.07]',
  divider: 'border-[#0F2A44]/[0.08]',
} as const;

/**
 * Standardized Form Control Classes (4px spacing grid, hairline border, focus-visible ring)
 */
export const CONTROLS = {
  input:
    'w-full min-h-11 rounded-lg border border-slate-300/90 bg-white px-3.5 py-2.5 text-sm text-[#0F2A44] placeholder:text-slate-400 focus:outline-none focus-visible:border-[#2563EB] focus-visible:ring-2 focus-visible:ring-[#2563EB]/20 transition-colors duration-150 disabled:bg-[#F6F8FB] disabled:text-slate-400',
  select:
    'w-full min-h-11 rounded-lg border border-slate-300/90 bg-white px-3.5 py-2.5 text-sm text-[#0F2A44] focus:outline-none focus-visible:border-[#2563EB] focus-visible:ring-2 focus-visible:ring-[#2563EB]/20 transition-colors duration-150 disabled:bg-[#F6F8FB]',
  textarea:
    'w-full rounded-lg border border-slate-300/90 bg-white px-3.5 py-2.5 text-sm text-[#0F2A44] placeholder:text-slate-400 focus:outline-none focus-visible:border-[#2563EB] focus-visible:ring-2 focus-visible:ring-[#2563EB]/20 transition-colors duration-150',
} as const;

/**
 * Standardized Button Variants (8px control radius, 4px scale heights, crisp single-line labels)
 */
const BTN_BASE =
  'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none';

export const BUTTON_VARIANTS = {
  primary: `${BTN_BASE} min-h-11 px-4 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm`,
  primaryCompact: `${BTN_BASE} min-h-9 px-3.5 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs`,
  navy: `${BTN_BASE} min-h-11 px-4 py-2.5 bg-[#0F2A44] hover:bg-[#163A5C] text-white text-sm`,
  navyCompact: `${BTN_BASE} min-h-9 px-3.5 py-2 bg-[#0F2A44] hover:bg-[#163A5C] text-white text-xs`,
  outline: `${BTN_BASE} min-h-11 px-4 py-2.5 bg-white hover:bg-[#F6F8FB] border border-slate-300/90 text-[#0F2A44] text-sm`,
  outlineCompact: `${BTN_BASE} min-h-9 px-3.5 py-2 bg-white hover:bg-[#F6F8FB] border border-slate-300/80 text-[#0F2A44] text-xs`,
  ghost: `${BTN_BASE} min-h-9 px-3 py-2 text-[#475569] hover:text-[#0F2A44] hover:bg-[#EFF3F8] text-xs`,
  success: `${BTN_BASE} min-h-11 px-4 py-2.5 bg-[#16A34A] hover:bg-[#15803D] text-white text-sm`,
  successCompact: `${BTN_BASE} min-h-9 px-3.5 py-2 bg-[#16A34A] hover:bg-[#15803D] text-white text-xs`,
  dangerOutline: `${BTN_BASE} min-h-11 px-4 py-2.5 bg-white hover:bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-xs`,
} as const;

export type AttendanceStatusType = 'Present' | 'Absent' | 'Late' | 'Leave';

export interface AttendanceStatusStyle {
  label: AttendanceStatusType;
  shortCode: 'P' | 'A' | 'L' | 'V';
  textClass: string;
  badgeClass: string;
  activeButtonClass: string;
  idleButtonClass: string;
  calendarCircleClass: string;
  dotClass: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

export const ATTENDANCE_STATUS_META: Record<AttendanceStatusType, AttendanceStatusStyle> = {
  Present: {
    label: 'Present',
    shortCode: 'P',
    textClass: 'text-[#16A34A]',
    badgeClass: 'bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0]/80',
    activeButtonClass: 'bg-[#16A34A] text-white border-[#16A34A]',
    idleButtonClass: 'bg-[#F6F8FB] text-[#475569] border-[#0F2A44]/[0.08] hover:bg-[#F0FDF4] hover:text-[#15803D]',
    calendarCircleClass: 'bg-[#16A34A] text-white',
    dotClass: 'bg-[#16A34A]',
    icon: CheckCircle2,
  },
  Absent: {
    label: 'Absent',
    shortCode: 'A',
    textClass: 'text-[#DC2626]',
    badgeClass: 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]/80',
    activeButtonClass: 'bg-[#DC2626] text-white border-[#DC2626]',
    idleButtonClass: 'bg-[#F6F8FB] text-[#475569] border-[#0F2A44]/[0.08] hover:bg-[#FEF2F2] hover:text-[#DC2626]',
    calendarCircleClass: 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]',
    dotClass: 'bg-[#DC2626]',
    icon: XCircle,
  },
  Late: {
    label: 'Late',
    shortCode: 'L',
    textClass: 'text-[#B45309]',
    badgeClass: 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]/80',
    activeButtonClass: 'bg-[#D97706] text-white border-[#D97706]',
    idleButtonClass: 'bg-[#F6F8FB] text-[#475569] border-[#0F2A44]/[0.08] hover:bg-[#FFFBEB] hover:text-[#B45309]',
    calendarCircleClass: 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]',
    dotClass: 'bg-[#D97706]',
    icon: Clock,
  },
  Leave: {
    label: 'Leave',
    shortCode: 'V',
    textClass: 'text-[#6D28D9]',
    badgeClass: 'bg-[#F5F3FF] text-[#6D28D9] border border-[#DDD6FE]/80',
    activeButtonClass: 'bg-[#7C3AED] text-white border-[#7C3AED]',
    idleButtonClass: 'bg-[#F6F8FB] text-[#475569] border-[#0F2A44]/[0.08] hover:bg-[#F5F3FF] hover:text-[#6D28D9]',
    calendarCircleClass: 'bg-[#F5F3FF] text-[#6D28D9] border border-[#DDD6FE]',
    dotClass: 'bg-[#7C3AED]',
    icon: CalendarOff,
  },
};

export const ATTENDANCE_STATUS_ORDER: AttendanceStatusType[] = [
  'Present',
  'Absent',
  'Late',
  'Leave',
];

/**
 * Quiet inline semantic text + hairline treatments (zero pill bloat)
 */
export const SEMANTIC_BADGES = {
  success: 'text-[#15803D]',
  warning: 'text-[#B45309]',
  error: 'text-[#DC2626]',
  primary: 'text-[#1D4ED8]',
  neutral: 'text-[#475569]',
  secondary: 'text-[#6D28D9]',
} as const;

export const TIMETABLE_PALETTE = [
  'bg-[#2563EB] text-white',
  'bg-[#0F2A44] text-white',
  'bg-[#16A34A] text-white',
  'bg-[#D97706] text-white',
] as const;

export function getGeneralStatusMeta(status: string) {
  switch (status) {
    case 'Active':
    case 'Paid':
    case 'Completed':
    case 'Submitted':
      return {
        textClass: 'text-[#15803D]',
        badgeClass: SEMANTIC_BADGES.success,
        icon: CheckCircle2,
      };
    case 'Pending':
    case 'Due':
      return {
        textClass: 'text-[#B45309]',
        badgeClass: SEMANTIC_BADGES.warning,
        icon: Clock,
      };
    case 'Overdue':
      return {
        textClass: 'text-[#DC2626]',
        badgeClass: SEMANTIC_BADGES.error,
        icon: AlertCircle,
      };
    case 'Suspended':
      return {
        textClass: 'text-[#DC2626]',
        badgeClass: SEMANTIC_BADGES.error,
        icon: XCircle,
      };
    default:
      return {
        textClass: 'text-[#1D4ED8]',
        badgeClass: SEMANTIC_BADGES.primary,
        icon: CheckCircle2,
      };
  }
}
