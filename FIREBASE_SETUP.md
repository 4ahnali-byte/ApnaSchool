# ApnaSchool — Firebase Backend, Auth & Deployment Guide

ApnaSchool runs 100% on **Firebase** (**Firebase Authentication**, **Cloud Firestore** named database, **Firebase Storage**, and **Firebase Hosting**) with zero Express, PostgreSQL, or dotenv dependencies.

---

## 1. Provisioned Firebase Project

- **Project ID**: `effective-quanta-r91ww`
- **Firestore Database ID**: `ai-studio-apnaschool-0e127bcd-a027-48b1-890c-b173e60fabea`
- **Auth Domain**: `effective-quanta-r91ww.firebaseapp.com`
- **Storage Bucket**: `effective-quanta-r91ww.firebasestorage.app`
- **Super Admin Bootstrap Emails** are maintained server-side in `functions/index.js`; they are not configured through a Vite environment variable.

---

## 2. Top-Down ID + Password Authentication (Spark Plan Architecture)

ApnaSchool intentionally disables public signups, Google Sign-In, and social logins:

1. **Email/Password Provider Only**:
   In Firebase Console -> Authentication -> Sign-in method: enable **Email/Password** and disable Google/social providers if not needed.
2. **User ID -> Internal Auth Email Mapping**:
   - Campus users always log in with their assigned **User ID** (`PRI-0001`, `TCH-0001`, `STD-0001`, `PRT-0001`) and **Password**.
   - Internally, accounts are created with synthetic emails in the format `{userid}@{schoolcode}.apnaschool.app` (for example `tch-0001@hrzn-lhr-01.apnaschool.app`).
   - Exact single-document lookups on `/authLookup/{userIdLower}` resolve the login ID to `authEmail` without allowing collection listing (`allow list: if false;`).
3. **Why Secondary App Provisioning Works on the Free Spark Plan**:
   - Calling `createUserWithEmailAndPassword` on the default Firebase `auth` instance would replace the active Principal/Super Admin session.
   - `getProvisioningAuth()` in `src/lib/firebase.ts` initializes an isolated secondary Firebase App (`apnaschool-provisioner`), creates the Firebase Auth account, and signs out immediately inside `finally { signOut(provAuth) }`.
   - Meanwhile, the primary `auth` session remains logged in as Super Admin or Principal so Firestore rules authorize the atomic batch creation of `/users/{uid}`, `/users/{uid}/private/info`, `/authLookup/{idLower}`, `/schools/{schoolId}/inviteSecrets/{id}`, and role docs (`/teachers`, `/students`, `/parents`).
4. **First-Login Mandatory Password Change**:
   - New accounts start with `mustChangePassword: true`.
   - Upon first login, `ChangePasswordModal` opens non-dismissibly (no skip/cancel/Escape close) until the user sets a new personal password, which updates Firebase Auth (`updatePassword`), sets `mustChangePassword: false`, and removes the initial temporary password from `inviteSecrets`.

---

## 3. Password Resets: Spark Plan vs. Blaze Plan (Cloud Functions)

Client-side Firebase Auth SDKs cannot overwrite another user's password after they have changed it (`mustChangePassword === false`) without Firebase Admin SDK credentials:

- **On the Free Spark Plan**:
  - Admins (`SUPER_ADMIN` for Principals, `PRINCIPAL` for campus members) can retrieve unclaimed initial temporary passwords from `/schools/{schoolId}/inviteSecrets/{userId}` and resolve pending `resetRequests` tickets.
  - If an account has already changed its password (`mustChangePassword === false`), the UI clearly reports that server-side password resets require deploying a **Blaze-plan Cloud Function** (`adminResetUserPassword`).
- **Upgrading to Firebase Blaze Plan (Optional Cloud Function)**:
  Deploy the HTTPS callable function below in a `functions/` workspace using `firebase-admin` to enable instant server-side password resets for any active user:

```ts
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';

admin.initializeApp();

export const adminResetUserPassword = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in required.');
  const { targetUid, targetSchoolId, newPassword } = request.data as {
    targetUid: string;
    targetSchoolId: string;
    newPassword: string;
  };

  const db = admin.firestore('ai-studio-apnaschool-0e127bcd-a027-48b1-890c-b173e60fabea');
  const callerSnap = await db.doc(`users/${request.auth.uid}`).get();
  const caller = callerSnap.data();

  if (!caller || caller.status !== 'Active') {
    throw new HttpsError('permission-denied', 'Inactive caller.');
  }

  const targetSnap = await db.doc(`users/${targetUid}`).get();
  const target = targetSnap.data();
  if (!target) throw new HttpsError('not-found', 'Target user not found.');

  const allowed =
    (caller.role === 'SUPER_ADMIN' && target.role === 'PRINCIPAL') ||
    (caller.role === 'PRINCIPAL' &&
      caller.schoolId === targetSchoolId &&
      target.schoolId === targetSchoolId &&
      ['TEACHER', 'STUDENT', 'PARENT'].includes(target.role));

  if (!allowed) throw new HttpsError('permission-denied', 'Unauthorized role scope.');

  await admin.auth().updateUser(targetUid, { password: newPassword });
  await db.doc(`users/${targetUid}`).update({
    mustChangePassword: true,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  return { ok: true };
});
```

---

## 4. Seeding Sample Data

Ensure your Super Admin user (`fazianali793@gmail.com`) already exists in Firebase Authentication with a verified email and Email/Password enabled, then run:

```bash
SEED_SUPER_ADMIN_EMAIL="fazianali793@gmail.com" \
SEED_SUPER_ADMIN_PASSWORD="YourSuperAdminPassword" \
npx tsx scripts/seed.ts
```

This creates a sample school (`SCH-LHR-01`), Principal (`PRI-0001`), Teacher (`TCH-0001`), Student (`STD-0001`), Parent (`PRT-0001`), Class `Class 10-A`, Subject, Timetable slot, Exam, Fee Challan, and Notice.

---

## 5. Deploying Rules, Indexes & Hosting

```bash
# Install dependencies & build production bundle
npm install
npm run build

# Verify Firestore security rules & audit tests
npx eslint firestore.rules
npx tsx firestore.rules.test.ts

# Deploy Cloud Functions, Firestore, Storage, and Hosting
firebase login
firebase deploy --only functions,firestore,storage,hosting
```

---

## 6. Android APK Distribution

The Super Admin dashboard includes an App Distribution page. APK binaries are stored in the
existing Firebase Storage bucket at `apkReleases/{releaseId}.apk`; release metadata and
server-computed SHA-256 checksums are stored in the existing named Firestore database. Public
release metadata lives in `appReleases`; storage paths and uploader UIDs are kept separately in
the server-only `appReleaseFiles` collection.
Only the three bootstrapped, verified Super Admin emails in `storage.rules` can upload. Keep
that list aligned with the server allowlist in `functions/index.js` if authorized admins change.

Publishing and removal are performed by authenticated Firebase callable functions, which verify
the server-issued Super Admin claim (bootstrapped from the active profile or server-side allowlist)
and the uploaded object's ownership and metadata. Public
download pages use `/download?release={id}`. The `/api/apk-release` endpoint returns only published
release metadata; `/api/apk-download` streams the APK and records a download only after the response
finishes. Download event records contain the release/version and server timestamp, not IP addresses
or device identifiers.

Set `VITE_PUBLIC_APP_URL` to the canonical HTTPS origin used by Firebase Hosting before building
for a custom domain. The default is the project's stable `https://effective-quanta-r91ww.web.app`
Hosting domain; generated links never use a development server URL. Deploy the Functions together
with Storage rules and Hosting rewrites for these endpoints. Cloud Functions deployment requires
Firebase billing/Blaze; deployment and storage of a real APK require explicit production approval.
No APK signing key or private storage credential belongs in this project.

## 7. Mobile Packaging (Android & iOS via Capacitor)

The Teacher, Student, and Parent portals already render inside `MobileAppLayout` (native bottom tabs, mobile headers, and touch-safe controls), and Super Admin / Principal support instant Web <-> Mobile switching. To package as native apps:

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios
npx cap init ApnaSchool com.apnaschool.app --web-dir dist
npm run build
npx cap add android
npx cap add ios
npx cap sync
```

- **Auth Persistence**: `firebase/auth` uses IndexedDB persistence in modern WebViews out of the box.
- **Authorized Domains**: Ensure `localhost` and `capacitor://localhost` (iOS) are present in Firebase Console -> Authentication -> Settings -> Authorized domains.
