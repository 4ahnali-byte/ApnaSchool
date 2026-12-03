# ApnaSchool — UI Audit Report

## 1. Active Application Inventory

- **Frontend Stack**: React 19 (`react: ^19.0.1`), TypeScript, Vite (`vite: ^8.3.0`), Tailwind CSS v4 (`@tailwindcss/vite: ^4.3.3`), Lucide Icons (`lucide-react: ^0.546.0`), Motion (`motion: ^12.23.24`).
- **State & Persistence Layer**: Client-side context (`/src/context/SchoolContext.tsx`) with seed data and automatic credential generation (`PRI-00X`, `TCH-00X`, `STD-00X`, `PRT-00X`). Preserved unmodified.
- **Branding**: Unified Graduation Cap + Open Book + `ApnaSchool` mark (`/src/components/ApnaSchoolLogo.tsx`). Preserved unmodified.
- **Total Screens Audited**: 41 screens across 6 groups:
  - **Common (6)**: `splash`, `onboarding`, `landing`, `login`, `signup`, `forgot`
  - **Super Admin (8)**: `sa-dashboard`, `sa-schools`, `sa-principals`, `sa-subscriptions`, `sa-resets`, `sa-announcements`, `sa-logs`, `sa-settings`
  - **Principal (8)**: `pr-dashboard`, `pr-teachers`, `pr-students`, `pr-parents`, `pr-classes`, `pr-academics`, `pr-fees`, `pr-notices-resets`
  - **Teacher Mobile App (7)**: `tc-home`, `tc-attendance`, `tc-homework`, `tc-marks`, `tc-timetable`, `tc-messages`, `tc-profile`
  - **Student Mobile App (6)**: `st-home`, `st-attendance`, `st-homework`, `st-timetable`, `st-results`, `st-profile`
  - **Parent Mobile App (6)**: `pt-home`, `pt-attendance`, `pt-academics`, `pt-fees`, `pt-notices`, `pt-profile`

---

## 2. Issues Identified & Resolved

### P0 — Critical Layout, Frame & Responsive Bugs
1. **Simulated Phone Frame Trap on Desktop (`MobileAppLayout.tsx`)**:
   - **Finding**: Mobile portals (`Teacher`, `Student`, `Parent`, and Mobile View for `Super Admin`/`Principal`) previously rendered inside a fixed `lg:w-[412px] lg:h-[844px] lg:rounded-[40px] lg:border-[6px]` phone bezel, causing nested scroll traps, artificial bezel clutter, and cramped desktop viewing.
   - **Fix**: Removed the simulated hardware phone bezel and fixed `844px` height trap. Mobile viewports render full edge-to-edge; wider viewports render a clean `max-w-2xl` responsive card alongside the grouped desktop companion navigation panel.
2. **Narrow Viewport (`320px`) Grid Clipping & Squeezing**:
   - **Finding**:
     - `pt-home` used a 3-column summary grid (`grid-cols-3`) where `PKR 8,500` squeezed tightly at `320px`.
     - `tc-attendance` used `grid-cols-4` status buttons per student row, squeezing tap targets below `40px` at `320px`.
     - `sa-dashboard`, `pr-dashboard`, `sa-subscriptions`, `pr-fees`, and `landing` used fixed 2-column grids on narrow viewports where multi-digit currency/metrics wrapped awkwardly.
   - **Fix**: Updated `pt-home` to `grid-cols-2 sm:grid-cols-3` with `Pending Fees` spanning `col-span-2 sm:col-span-1`; updated `tc-attendance` to `grid-cols-2 min-[400px]:grid-cols-4` (`min-h-[44px]`); updated narrow KPI grids to `grid-cols-1 min-[360px]:grid-cols-2` with `min-w-0` and `tabular-nums`; added `overflow-x: clip` to `html, body` in `/src/index.css`.

### P1 — Visual Hierarchy, Navigation, Color Discipline & Accessibility
1. **Unscoped Purple (`#7C3AED`) Overuse Across Portals**:
   - **Finding**: `#7C3AED` purple appeared on `OnboardingPage`, `LandingPage`, `SplashScreen`, `DesktopLayout` (`Monitor` label), `MobileAppLayout` (`Mobile App` pill), `TeacherPages` (CTA, bar chart), `StudentPages` (`+ View Timetable`), `ParentPages` (`Messages & Notices`, award headers), `SuperAdminPages` (`Active Principals`, `UserPlus`, `KeyRound`, `Megaphone`, `ScrollText`, notices), and `PrincipalPages` (`Teachers`, `Calendar`, timetable periods, notices).
   - **Fix**: Scoped `#7C3AED` strictly to `AttendanceStatusType = 'Leave'` (`ATTENDANCE_STATUS_META.Leave`). Standardized standard UI accents to Navy (`#0F2A44`), Primary Blue (`#2563EB`), Success Green (`#22C55E` / `#16A34A`), and Warning Amber (`#F59E0B` / `#D97706`).
2. **Equal-Weight KPI Cards & Duplicate Mobile Module Grids**:
   - **Finding**: `tc-home` gave equal visual weight to all KPI cards; `sa-dashboard` and `pr-dashboard` rendered redundant 7-tile `Quick Pages` grids on mobile despite bottom tab bars and drawers already handling full navigation.
   - **Fix**: Promoted `Attendance Today` as the hero card on `tc-home` above compact secondary cards; removed the redundant 7-tile mobile module grids on `sa-dashboard` and `pr-dashboard`; removed technical `"Web & Mobile"` / `"Mobile App"` clutter labels from navigation bars.
3. **Mobile Navigation Density & Badge Anchoring (`MobileAppLayout.tsx`)**:
   - **Finding**: Sticky mobile header/bottom bar consumed excessive vertical space, bottom notification badges drifted inside buttons, and the More drawer rendered an unstructured 2-column grid.
   - **Fix**: Compacted sticky top header (`52px`) and bottom bar (`58px`, `text-[11px]`), anchored badges directly to icon wrappers, and replaced the 2-column drawer grid with grouped vertical `drawerSections`.
4. **Accessibility & Contrast (`WCAG AA` + Semantics)**:
   - **Finding**: Missing `<label htmlFor>` associations across forms, missing `role="dialog"` / `aria-modal` / Escape support on `SuccessPopup` and `ChangePasswordModal`, missing `<th scope="col">` on desktop tables, low-contrast `text-[10px]` / `text-slate-400` metadata labels, and missing empty states on filtered lists.
   - **Fix**: Added explicit `<label htmlFor>` + `id` attributes (with `sr-only` labels on compact filter inputs), `role="dialog"` + `aria-modal` + `Escape` listeners on modals, `aria-label` on icon-only controls and calendar day buttons, `<MotionConfig reducedMotion="user">` in `/src/App.tsx`, `<th scope="col">` across tables, `text-xs text-slate-600` metadata contrast, and explicit empty-state messages across all list/table views.
