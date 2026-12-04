# ApnaSchool Security Specification

## 1. Data Invariants

1. **Verified Identity & Zero Self-Assigned Privilege**: Every standard read/write operation requires `request.auth != null` and `request.auth.token.email_verified == true`. A user cannot self-assign `role: "SUPER_ADMIN"`, `role: "PRINCIPAL"`, or an arbitrary `schoolId` on `/users/{uid}` without either matching an active atomic batch update on `/enrollments/{memberCode}` (`getAfter` verification + SHA-256 activation hash match) or registering an owned school (`principalUid == request.auth.uid`) or matching the bootstrapped verified Super Admin email (`fazianali793@gmail.com`).
2. **Strict Multi-School Isolation**: Every school-scoped entity (`students`, `teachers`, `parents`, `classes`, `sections`, `subjects`, `timetable`, `attendance`, `teacherAttendance`, `salaries`, `homework`, `exams`, `results`, `fees`, `payments`, `announcements`, `messages`, `resetRequests`, `logs`) carries an immutable `schoolId` and `principalUid`. Cross-school reads and writes are denied by Firestore rules.
3. **PII Isolation**: Email, phone, and address are isolated in `/users/{userId}/private/{docId}` (`allow read, write: if isOwner(userId) || isSuperAdmin()`). Public `/users/{userId}` contains zero PII.
4. **Activation Code Confidentiality**: Pre-issued onboarding codes are stored ONLY as irreversible SHA-256 `activationHash` inside `/enrollments/{memberCode}`. Plaintext codes are kept exclusively inside `/schools/{schoolId}/inviteSecrets/{memberCode}`, readable only by that school's Principal or the Super Admin.
5. **Immutable Ownership & Temporal Integrity**: `createdAt`, `uid`, `schoolId`, `principalUid`, `ownerUid`, and author UIDs are immutable after creation; `createdAt` and `updatedAt` must strictly equal `request.time`.
6. **Terminal State Locking**: Once a `FeeChallan` reaches `status == "Paid"` or a `PasswordResetRequest` reaches `status == "Completed"`, non-admin updates are blocked to prevent ledger tampering or replay.
7. **Zero Unbounded Lists & Zero O(n) List Lookups**: Unbounded arrays (e.g., all completed student IDs inside a homework doc) are replaced with `/homework/{homeworkId}/submissions/{studentUid}`. Bounded arrays (`assignedClasses`, `teacherUids`, `parentUids`, `linkedStudentIds` (max 6), `participantUids`) enforce explicit `.size() <= MAX` limits. Every `allow list` rule evaluates `resource.data` directly without `get()` or `exists()`.
1. **Top-Down Provisioned Identity & Zero Public Registration**: There is no public signup or social sign-in. Accounts are created top-down ONLY:
   - `SUPER_ADMIN` creates schools and `PRINCIPAL` accounts.
   - `PRINCIPAL` creates `TEACHER`, `STUDENT`, and `PARENT` accounts strictly within their own `schoolId`.
   - Campus members sign in with `User ID + Password` mapped to an internal synthetic Firebase Auth email (`{userId}@{schoolCode}.apnaschool.app`) resolved via exact `get` on `/authLookup/{lookupId}` (`allow list: if false` prevents enumeration).
   - Every campus read/write enforces `isActiveUser()`, verifying an active `/users/{uid}` profile (`status == 'Active'` and `active == true`). Bootstrapped Super Admin access (`fazianali793@gmail.com`) strictly requires `request.auth.token.email_verified == true`.
2. **Strict Multi-School Isolation**: Every school-scoped entity (`students`, `teachers`, `parents`, `classes`, `sections`, `subjects`, `timetable`, `attendance`, `homework`, `exams`, `results`, `fees`, `payments`, `announcements`, `messages`, `resetRequests`, `logs`) carries an immutable `schoolId` and `principalUid`. Cross-school reads and writes are denied by Firestore rules.
3. **PII Isolation**: Email, phone, and address are isolated in `/users/{userId}/private/{docId}` (`allow get: if isOwner(userId) || isSuperAdmin()`). Public `/users/{userId}` contains zero personal PII.
4. **Initial Password Confidentiality**: Temporary passwords issued at account provisioning are recorded in `/schools/{schoolId}/inviteSecrets/{memberCode}`, readable only by that school's Principal or the Super Admin.
5. **Immutable Ownership & Temporal Integrity**: `createdAt`, `uid`, `schoolId`, `principalUid`, `ownerUid`, and author UIDs are immutable after creation; `createdAt` and `updatedAt` must strictly equal `request.time`.
6. **Terminal State Locking**: Once a `FeeChallan` reaches `status == "Paid"` or a `PasswordResetRequest` reaches `status == "Completed"`, non-admin updates are blocked to prevent ledger tampering or replay.
7. **Zero Unbounded Lists & Zero O(n) List Lookups**: Unbounded arrays are replaced with `/homework/{homeworkId}/submissions/{studentUid}` and `/schools/{schoolId}/feeds/{feedId}` bundles. Every `allow list` rule evaluates `resource.data` directly without `get()` or `exists()`.

---


8. **Staff Attendance & Payroll**: `/teacherAttendance/{entryId}` and `/salaries/{salaryId}` carry immutable school and teacher identity. Only the Principal of that school can create or update them. Teachers may read only documents where `teacherUid == request.auth.uid`; list queries must include that UID. Salary amounts are bounded non-negative numbers, status is `Paid | Unpaid`, and salary changes are audit logged.
9. **Parent Multi-Child Isolation**: Parent profiles may contain at most six `linkedStudentIds`; `linkedStudentId` remains the first-child compatibility field. Parent child records are loaded via `parentUids array-contains request.auth.uid`, and parent attendance/results/fees are restricted to denormalized `parentUids` membership. Only the school Principal may change parent links; a parent cannot self-edit these fields.

## 2. The "Dirty Dozen" Attack Payloads (Expected: `PERMISSION_DENIED`)

1. **Privilege Escalation on User Creation (`users/{uid}`)**: Non-admin user attempts self-creating `/users/{uid}` with `role: "SUPER_ADMIN"` or `"PRINCIPAL"` or arbitrary `TEACHER`/`STUDENT`. Rejected: only `isSuperAdmin()` or `isPrincipalOf(incoming().schoolId)` can create `/users/{uid}` records.
2. **Shadow / Ghost Field Injection on User Update (`users/{uid}`)**: Rejected: `affectedKeys().hasOnly(...)` blocks `role`, `isVerified`, or unknown ghost keys.
3. **Email Spoofing Without a Server-Issued Claim (`schools/{schoolId}`)**: An email address, even a verified bootstrap email, does not grant Super Admin access in Firestore rules. Access requires the server-issued `request.auth.token.superAdmin == true` custom claim, which the callable function assigns only after validating the account against the active Super Admin profile or server-side bootstrap allowlist.
4. **Cross-Tenant School Tampering (`classes/{classId}`)**: Principal of `SCH-001` attempts to write to `"schoolId": "SCH-002"`. Rejected: `isPrincipalOf('SCH-002')` fails.
5. **PII Snooping Across Users (`users/{victimUid}/private/info`)**: Authenticated Teacher or Student calls `get` on another user's `/users/{victimUid}/private/info`. Rejected: `allow get` requires `isOwner(userId) || isSuperAdmin()`.
6. **Blanket Unfiltered List Query Scraping (`students` or `authLookup`)**: Client queries `collection(db, "students")` unscoped or lists `/authLookup`. Rejected: `authLookup` forbids `allow list: if false` and `students` enforces `resource.data` UID scoping.
7. **Path Variable ID Poisoning (`classes/{1500_char_junk_id}`)**: Rejected: `isValidId()` enforces `size() <= 128` and `^[a-zA-Z0-9_\-]+$`.
8. **Suspended User Write Attempt (`homework/{hwId}`)**: A user marked `status: "Suspended"` or `active: false` tries to create/update campus data. Rejected: `isActiveUser()` returns `false`.
9. **Terminal State Mutation on Paid Fee (`fees/{feeId}`)**: Parent or Student attempts to revert `"status": "Paid"` back to `"Pending"` or alter `"amount": 1`. Rejected: terminal state lock & `amount` immutability.
10. **Client-Forged Timestamp (`attendance/{entryId}`)**: Rejected: `incoming().createdAt == request.time && incoming().updatedAt == request.time`.
11. **Denial-of-Wallet String / Array Exhaustion (`homework/{homeworkId}`)**: Rejected: `title.size() <= 160` and `description.size() <= 2000`.
12. **Orphan / Forged Marks Injection by Student (`results/{resultId}`)**: Student attempts to write `/results/{resultId}`. Rejected: requires active Principal or Teacher (`isEducatorOf(schoolId)`).
