# ApnaSchool — Firebase & Production Setup Guide

This application is wired to **Firebase Authentication**, **Cloud Firestore** (named database), and **Firebase Storage** with role-based access control (`SUPER_ADMIN`, `PRINCIPAL`, `TEACHER`, `STUDENT`, `PARENT`), multi-school tenant isolation, and PII separation.

---

## 1. Provisioned Firebase Resources

- **Firebase Project ID**: `effective-quanta-r91ww`
- **Firestore Database ID**: `ai-studio-apnaschool-0e127bcd-a027-48b1-890c-b173e60fabea`
- **Auth Domain**: `effective-quanta-r91ww.firebaseapp.com`
- **Storage Bucket**: `effective-quanta-r91ww.firebasestorage.app`
- **Super Admin Bootstrap Email**: `fazianali793@gmail.com`

Runtime Firebase web configuration lives in `firebase-applet-config.json` and is initialized in `src/lib/firebase.ts`.

---

## 2. Enable Sign-In Providers in Firebase Console

`ProvisionFirebase` enables **Google Sign-In** automatically. To allow Email/Password sign-in, registration, and password resets as well:

1. Open Firebase Console Authentication Providers:
   <https://console.firebase.google.com/project/effective-quanta-r91ww/authentication/providers>
2. Click **Add new provider** (or edit existing) and enable **Email/Password**.
3. Verify your preview/production domain is listed under **Authentication -> Settings -> Authorized domains** if using custom domains.

> Note: Unverified email/password users are blocked by both the UI (`EmailVerificationGate`) and `firestore.rules` (`isVerified()` checks `request.auth.token.email_verified == true`) until they verify their email address. Google Sign-In accounts are verified automatically.

---

## 3. Role Architecture & Campus Onboarding Flow

1. **Super Admin (`fazianali793@gmail.com`)**:
   - Signing in with Google (or verified Email/Password) using `fazianali793@gmail.com` automatically creates `/users/{uid}` with `SUP-001` (`SUPER_ADMIN`).
   - Can register campuses (`/schools`), issue Principal invitations (`PRI-00X`), manage subscriptions, approve Principal code resets, post global announcements, inspect audit logs, and update `/settings/global`.
2. **Principal**:
   - Can either **Register a New School** directly during onboarding (atomically creating `/schools/{schoolId}` and `/users/{uid}`) or **Claim an Invited Principal ID (`PRI-00X`)** using the activation code issued by the Super Admin.
   - Manages campus faculty (`TCH-00X`), students (`STD-00X`), parents (`PRT-00X`), classes, weekly timetable periods, attendance/exam registers, fee challans, notices, and campus password resets.
3. **Teacher / Student / Parent (Mobile App Portals)**:
   - Principals generate Campus Member IDs (`TCH-001`, `STD-001`, `PRT-001`) paired with one-time activation codes.
   - When a member signs in with Google or verified Email/Password for the first time, they enter their **Campus ID + Activation Code** on the onboarding screen.
   - `claimMemberInvite()` verifies the SHA-256 hash (`sha256Hex("${memberCode}:${activationCode}")`) and atomically binds their Firebase `uid` to `/enrollments/{memberCode}`, `/users/{uid}`, `/users/{uid}/private/info`, and the corresponding role document (`/teachers`, `/students`, or `/parents`).

---

## 4. Security Rules, Auditing & Verification

- **Schema Blueprint**: `firebase-blueprint.json`
- **Security Spec**: `security_spec.md`
- **Firestore Rules**: `firestore.rules` (deployed via `DeployRules` RPC)
- **Automated Security Audit**:
  - ESLint Rules Linter: `npx eslint firestore.rules`
  - Dirty Dozen Rule Verification: `npx tsx firestore.rules.test.ts`

### Important Security Notes

- **PII Isolation**: User email addresses and phone numbers are stored strictly in `/users/{uid}/private/info` (readable only by the owner), never on public `/users/{uid}` directory documents.
- **Role & Tenant Isolation**: `firestore.rules` validates every create/update payload against strict field whitelists (`keys().hasOnly(...)`), string length/regex constraints, immutable ownership/school keys, and single-field/batch `getAfter()` atomic checks for claims and fee payments.
- **Storage Rules Review**: Configure Firebase Storage rules in Firebase Console (`Storage -> Rules`) so authenticated, verified users may only write to `avatars/{request.auth.uid}/*` (<= 2 MB) and `schools/{schoolId}/homework/*` (<= 5 MB).

Please review `firestore.rules` carefully in the Firebase Console before rolling out to broad production traffic.
