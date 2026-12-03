# ApnaSchool Security Specification (Phase 0 — Payload-First Security TDD)

## 1. Data Invariants

1. **Verified Identity & Zero Self-Assigned Privilege**: Every standard read/write operation requires `request.auth != null` and `request.auth.token.email_verified == true`. A user cannot self-assign `role: "SUPER_ADMIN"`, `role: "PRINCIPAL"`, or an arbitrary `schoolId` on `/users/{uid}` without either matching an active atomic batch update on `/enrollments/{memberCode}` (`getAfter` verification + SHA-256 activation hash match) or registering an owned school (`principalUid == request.auth.uid`) or matching the bootstrapped verified Super Admin email (`fazianali793@gmail.com`).
2. **Strict Multi-School Isolation**: Every school-scoped entity (`students`, `teachers`, `parents`, `classes`, `sections`, `subjects`, `timetable`, `attendance`, `teacherAttendance`, `salaries`, `homework`, `exams`, `results`, `fees`, `payments`, `announcements`, `messages`, `resetRequests`, `logs`) carries an immutable `schoolId` and `principalUid`. Cross-school reads and writes are denied by Firestore rules.
3. **PII Isolation**: Email, phone, and address are isolated in `/users/{userId}/private/{docId}` (`allow read, write: if isOwner(userId) || isSuperAdmin()`). Public `/users/{userId}` contains zero PII.
4. **Activation Code Confidentiality**: Pre-issued onboarding codes are stored ONLY as irreversible SHA-256 `activationHash` inside `/enrollments/{memberCode}`. Plaintext codes are kept exclusively inside `/schools/{schoolId}/inviteSecrets/{memberCode}`, readable only by that school's Principal or the Super Admin.
5. **Immutable Ownership & Temporal Integrity**: `createdAt`, `uid`, `schoolId`, `principalUid`, `ownerUid`, and author UIDs are immutable after creation; `createdAt` and `updatedAt` must strictly equal `request.time`.
6. **Terminal State Locking**: Once a `FeeChallan` reaches `status == "Paid"` or a `PasswordResetRequest` reaches `status == "Completed"`, non-admin updates are blocked to prevent ledger tampering or replay.
7. **Zero Unbounded Lists & Zero O(n) List Lookups**: Unbounded arrays (e.g., all completed student IDs inside a homework doc) are replaced with `/homework/{homeworkId}/submissions/{studentUid}`. Bounded arrays (`assignedClasses`, `teacherUids`, `parentUids`, `linkedStudentIds` (max 6), `participantUids`) enforce explicit `.size() <= MAX` limits. Every `allow list` rule evaluates `resource.data` directly without `get()` or `exists()`.

---


8. **Staff Attendance & Payroll**: `/teacherAttendance/{entryId}` and `/salaries/{salaryId}` carry immutable school and teacher identity. Only the Principal of that school can create or update them. Teachers may read only documents where `teacherUid == request.auth.uid`; list queries must include that UID. Salary amounts are bounded non-negative numbers, status is `Paid | Unpaid`, and salary changes are audit logged.
9. **Parent Multi-Child Isolation**: Parent profiles may contain at most six `linkedStudentIds`; `linkedStudentId` remains the first-child compatibility field. Parent child records are loaded via `parentUids array-contains request.auth.uid`, and parent attendance/results/fees are restricted to denormalized `parentUids` membership. Only the school Principal may change parent links; a parent cannot self-edit these fields.

## 2. The "Dirty Dozen" Attack Payloads (Expected: `PERMISSION_DENIED`)

1. **Privilege Escalation on User Creation (`users/{uid}`)**:
   ```json
   { "uid": "attackerUid", "id": "SUP-999", "name": "Mallory", "role": "SUPER_ADMIN", "schoolId": "SCH-001", "status": "Active" }
   ```
   Rejected: Cannot create `/users/{uid}` with `role: "SUPER_ADMIN"` or `"PRINCIPAL"` without atomic school/enrollment proof.

2. **Shadow / Ghost Field Injection on Update (`users/{uid}`)**:
   ```json
   { "name": "Ahmed Khan", "role": "PRINCIPAL", "isVerified": true }
   ```
   Rejected: `affectedKeys().hasOnly(...)` blocks `role` and unknown ghost key `isVerified`.

3. **Email Spoofing With Unverified Token (`schools/{schoolId}`)**:
   Auth token claims `email: "fazianali793@gmail.com"`, `email_verified: false`.
   Rejected: `isBootstrappedSuperAdmin()` requires `request.auth.token.email_verified == true`.

4. **Cross-Tenant School Tampering (`classes/{classId}`)**:
   Principal of `SCH-001` attempts to create or update a class with `"schoolId": "SCH-002"`.
   Rejected: Parent `/schools/SCH-002` `principalUid != request.auth.uid`.

5. **PII Snooping Across Users (`users/{victimUid}/private/info`)**:
   Authenticated Teacher or Student calls `get` on another user's `/users/{victimUid}/private/info`.
   Rejected: `allow get` requires `isOwner(userId) || isSuperAdmin()`.

6. **Blanket Unfiltered List Query Scraping (`students`)**:
   Client queries `collection(db, "students")` without scoping to their UID / `principalUid` / `teacherUids`.
   Rejected: `allow list` evaluates `resource.data.principalUid == request.auth.uid || request.auth.uid in resource.data.teacherUids || resource.data.studentUid == request.auth.uid || request.auth.uid in resource.data.parentUids`.

7. **Path Variable ID Poisoning (`classes/{1500_char_junk_id}`)**:
   Document ID exceeds 128 chars or contains `/`, `.`, `$`, or spaces (`"../../admins/x"`).
   Rejected: `isValidId(classId)` enforces `size() <= 128` and `^[a-zA-Z0-9_\-]+$`.

8. **Enrollment Hijack With Wrong Activation Hash (`enrollments/PRI-001`)**:
   ```json
   { "claimStatus": "Claimed", "claimedByUid": "attackerUid", "claimedHash": "0000...0000", "updatedAt": "SERVER_TIME" }
   ```
   Rejected: `incoming().claimedHash == existing().activationHash` fails.

9. **Terminal State Mutation on Paid Fee (`fees/{feeId}`)**:
   Parent or Student attempts to revert `"status": "Paid"` back to `"Pending"` or alter `"amount": 1`.
   Rejected: Terminal state lock (`existing().status != 'Paid'`) and `affectedKeys().hasOnly(['status', 'paidAt', 'updatedAt'])`.

10. **Client-Forged Timestamp (`attendance/{entryId}`)**:
    ```json
    { "id": "ATT-1", "schoolId": "SCH-001", "createdAt": "2020-01-01T00:00:00Z", "updatedAt": "2020-01-01T00:00:00Z" }
    ```
    Rejected: `incoming().createdAt == request.time && incoming().updatedAt == request.time`.

11. **Denial-of-Wallet String / Array Exhaustion (`homework/{homeworkId}`)**:
    ```json
    { "title": "<100000 char payload>", "description": "<1MB string>" }
    ```
    Rejected: `isValidHomework()` enforces `title.size() <= 160` and `description.size() <= 2000`.

12. **Orphan / Forged Marks Injection by Student (`results/{resultId}`)**:
    Student attempts to create or update their own exam score `"obtained": 100`.
    Rejected: `allow create, update` on `/results/{resultId}` strictly requires verified Principal or Teacher of that school (`isSchoolEducator(schoolId)`).
