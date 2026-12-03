# ApnaSchool — Design System Report

All design tokens are centralized in `/src/theme/designTokens.ts` and shared uniformly across Common pages, Desktop portals (`SuperAdminPages`, `PrincipalPages`), and Mobile App portals (`TeacherPages`, `StudentPages`, `ParentPages`).

---

## 1. Color System

| Token | Hex / Value | Semantic Usage |
|---|---|---|
| Brand Navy | `#0F2A44` (Hover `#163A5C`) | Brand mark, primary headings, dark ink text, secondary navy CTAs |
| Primary Blue | `#2563EB` (Hover `#1D4ED8`) | Primary CTAs, active tabs, focus rings, user IDs, links |
| Success Green | `#22C55E` / `#16A34A` | Present status, Active campus, Paid fees, Submitted homework, auto-credential boxes |
| Warning Amber | `#F59E0B` / `#D97706` | Late status, Pending fees/homework, Password Reset indicators |
| Error Red | `#EF4444` / `#DC2626` | Absent status, Overdue/Suspended states, Sign Out destructive outline |
| Leave Accent | `#7C3AED` | **Strictly scoped** to Attendance `Leave` status (`ATTENDANCE_STATUS_META.Leave`) |
| Canvas & Surfaces | `#F8FAFC` / `#FFFFFF` / `#E2E8F0` | Light-only page background, crisp white elevated cards, subtle borders |

---

## 2. Typography Scale (`TYPE`)

- `TYPE.pageTitle`: `text-lg sm:text-xl font-bold text-[#0F2A44] tracking-tight`
- `TYPE.sectionTitle`: `text-base font-bold text-[#0F2A44] tracking-tight`
- `TYPE.cardTitle`: `text-sm font-bold text-[#0F2A44]`
- `TYPE.body`: `text-sm text-slate-600 leading-relaxed`
- `TYPE.label`: `block text-xs font-semibold text-[#0F2A44] mb-1.5`
- `TYPE.helper`: `text-xs text-slate-500`
- `TYPE.metricHero`: `text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums`
- `TYPE.metricCompact`: `text-xl sm:text-2xl font-extrabold tracking-tight tabular-nums`

---

## 3. Surfaces, Inputs & Buttons (`SURFACES`, `CONTROLS`, `BUTTON_VARIANTS`)

- **Cards (`SURFACES.card`)**: `bg-white rounded-2xl border border-slate-200 shadow-[0_1px_2px_rgba(15,42,68,0.03)]` with consistent `p-4` on mobile and `p-6` on desktop.
- **Form Controls (`CONTROLS`)**: `min-h-[44px]`, `rounded-xl`, `border-slate-300`, `#2563EB` focus border + `ring-2 ring-[#2563EB]/20`.
- **Buttons (`BUTTON_VARIANTS`)**: Unified `primary`, `primaryCompact`, `navy`, `navyCompact`, `outline`, `outlineCompact`, `ghost`, `success`, `successCompact`, and `dangerOutline` variants with accessible `focus-visible` outlines and `disabled` states.

---

## 4. Attendance & Timetable Palettes

- **Attendance Matrix (`ATTENDANCE_STATUS_META`)**: Consistent Lucide icons (`CheckCircle2`, `XCircle`, `Clock`, `CalendarOff`) with `ICON_STROKE_WIDTH = 2`, pill badges, active/idle toggle styles, and calendar markers for `Present`, `Absent`, `Late`, and `Leave`.
- **Timetable Subject Colors (`TIMETABLE_PALETTE`)**: Harmonized to Blue (`#2563EB`), Navy (`#0F2A44`), Green (`#16A34A`), and Amber (`#D97706`) with white text contrast.
- **Motion Support**: Root app wrapped in `<MotionConfig reducedMotion="user">` in `/src/App.tsx` while preserving login/splash/list/press/success animations.
