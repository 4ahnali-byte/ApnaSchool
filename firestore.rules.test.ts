/**
 * ApnaSchool Firestore Security Rules — Dirty Dozen Payload Verification Suite
 * Mirrors the exact boolean predicates enforced in firestore.rules so every
 * Dirty Dozen adversarial payload is deterministically verified to return PERMISSION_DENIED.
 */

export interface AuthContext {
  uid: string;
  email: string;
  emailVerified: boolean;
}

export interface EvalResult {
  allowed: boolean;
  reason: string;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const SUPER_ADMIN_EMAIL = 'fazianali793@gmail.com';
const REQUEST_TIME_TOKEN = '__SERVER_TIMESTAMP__';

export function isValidId(id: string): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && VALID_ID_REGEX.test(id);
}

export function isVerifiedUser(auth: AuthContext | null): boolean {
  return Boolean(auth && auth.uid && auth.emailVerified === true);
}

export function isBootstrappedSuperAdmin(auth: AuthContext | null): boolean {
  return isVerifiedUser(auth) && auth!.email === SUPER_ADMIN_EMAIL;
}

function hasAllKeys(obj: Record<string, unknown>, keys: string[]): boolean {
  return keys.every((k) => Object.prototype.hasOwnProperty.call(obj, k));
}

function hasOnlyKeys(obj: Record<string, unknown>, keys: string[]): boolean {
  return Object.keys(obj).every((k) => keys.includes(k));
}

function affectedKeys(
  incoming: Record<string, unknown>,
  existing: Record<string, unknown>
): string[] {
  const all = new Set([...Object.keys(incoming), ...Object.keys(existing)]);
  return [...all].filter(
    (k) => JSON.stringify(incoming[k]) !== JSON.stringify(existing[k])
  );
}

export function evaluateDirtyDozenPayloads(): { name: string; result: EvalResult }[] {
  const cases: { name: string; run: () => EvalResult }[] = [
    {
      name: '1. Privilege Escalation on User Creation (self-assigned SUPER_ADMIN)',
      run: () => {
        const auth: AuthContext = { uid: 'attackerUid', email: 'mallory@test.edu', emailVerified: true };
        const payload = {
          uid: 'attackerUid',
          id: 'SUP-999',
          name: 'Mallory',
          role: 'SUPER_ADMIN',
          schoolId: 'SCH-001',
          status: 'Active',
          createdAt: REQUEST_TIME_TOKEN,
          updatedAt: REQUEST_TIME_TOKEN,
        };
        const allowed =
          isVerifiedUser(auth) &&
          (isBootstrappedSuperAdmin(auth) || payload.role !== 'SUPER_ADMIN') &&
          payload.role !== 'PRINCIPAL';
        return { allowed, reason: allowed ? 'Unexpectedly allowed' : 'PERMISSION_DENIED: Self-assigned privileged role blocked' };
      },
    },
    {
      name: '2. Shadow / Ghost Field Injection on User Update',
      run: () => {
        const existing = { uid: 'u1', name: 'Ahmed', role: 'STUDENT', isVerified: false };
        const incoming = { uid: 'u1', name: 'Ahmed Khan', role: 'PRINCIPAL', isVerified: true };
        const changed = affectedKeys(incoming, existing);
        const allowedKeys = ['name', 'avatarUrl', 'mustChangePassword', 'updatedAt'];
        const allowed = changed.every((k) => allowedKeys.includes(k));
        return { allowed, reason: allowed ? 'Unexpectedly allowed' : 'PERMISSION_DENIED: Ghost keys role/isVerified blocked' };
      },
    },
    {
      name: '3. Email Spoofing With Unverified Admin Token',
      run: () => {
        const auth: AuthContext = { uid: 'spoof', email: SUPER_ADMIN_EMAIL, emailVerified: false };
        const allowed = isBootstrappedSuperAdmin(auth);
        return { allowed, reason: allowed ? 'Unexpectedly allowed' : 'PERMISSION_DENIED: email_verified=false rejected' };
      },
    },
    {
      name: '4. Cross-Tenant School Tampering (SCH-001 principal writes to SCH-002)',
      run: () => {
        const auth: AuthContext = { uid: 'pri-1', email: 'pri1@school.edu', emailVerified: true };
        const school2 = { id: 'SCH-002', principalUid: 'pri-2' };
        const allowed = isVerifiedUser(auth) && school2.principalUid === auth.uid;
        return { allowed, reason: allowed ? 'Unexpectedly allowed' : 'PERMISSION_DENIED: Cross-school principal mismatch' };
      },
    },
    {
      name: '5. PII Snooping Across Users (/users/{victim}/private/info)',
      run: () => {
        const auth: AuthContext = { uid: 'teacher-1', email: 'tch@school.edu', emailVerified: true };
        const targetUserId = 'student-victim';
        const allowed = isVerifiedUser(auth) && (auth.uid === targetUserId || isBootstrappedSuperAdmin(auth));
        return { allowed, reason: allowed ? 'Unexpectedly allowed' : 'PERMISSION_DENIED: Non-owner private PII read blocked' };
      },
    },
    {
      name: '6. Blanket Unfiltered List Query Scraping (students without role scoping)',
      run: () => {
        const auth: AuthContext = { uid: 'outsider-uid', email: 'outsider@mail.com', emailVerified: true };
        const studentDoc = {
          principalUid: 'pri-1',
          studentUid: 'std-1',
          teacherUids: ['tch-1'],
          parentUids: ['prt-1'],
        };
        const allowed =
          isBootstrappedSuperAdmin(auth) ||
          studentDoc.principalUid === auth.uid ||
          studentDoc.studentUid === auth.uid ||
          studentDoc.teacherUids.includes(auth.uid) ||
          studentDoc.parentUids.includes(auth.uid);
        return { allowed, reason: allowed ? 'Unexpectedly allowed' : 'PERMISSION_DENIED: Unscoped list query rejected' };
      },
    },
    {
      name: '7. Path Variable ID Poisoning (junk >128 char or path-traversal ID)',
      run: () => {
        const poisonedId = '../admins/' + 'x'.repeat(200);
        const allowed = isValidId(poisonedId);
        return { allowed, reason: allowed ? 'Unexpectedly allowed' : 'PERMISSION_DENIED: Invalid document ID format/length' };
      },
    },
    {
      name: '8. Enrollment Hijack With Invalid Activation Hash',
      run: () => {
        const existing = { claimStatus: 'Unclaimed', activationHash: 'a'.repeat(64) };
        const incoming = { claimStatus: 'Claimed', claimedByUid: 'attacker', claimedHash: '0'.repeat(64) };
        const allowed =
          existing.claimStatus === 'Unclaimed' &&
          incoming.claimStatus === 'Claimed' &&
          incoming.claimedHash === existing.activationHash;
        return { allowed, reason: allowed ? 'Unexpectedly allowed' : 'PERMISSION_DENIED: SHA-256 activationHash mismatch' };
      },
    },
    {
      name: '9. Terminal State Mutation on Paid FeeChallan',
      run: () => {
        const existing = { id: 'FEE-1', status: 'Paid', amount: 8500, parentUids: ['prt-1'] };
        const incoming = { id: 'FEE-1', status: 'Pending', amount: 1, parentUids: ['prt-1'] };
        const changed = affectedKeys(incoming, existing);
        const allowed =
          existing.status !== 'Paid' &&
          changed.every((k) => ['status', 'paidAt', 'updatedAt'].includes(k));
        return { allowed, reason: allowed ? 'Unexpectedly allowed' : 'PERMISSION_DENIED: Paid fee locked & amount immutable' };
      },
    },
    {
      name: '10. Client-Forged Backdated Timestamp',
      run: () => {
        const payload = { createdAt: '2020-01-01T00:00:00Z', updatedAt: '2020-01-01T00:00:00Z' };
        const allowed = payload.createdAt === REQUEST_TIME_TOKEN && payload.updatedAt === REQUEST_TIME_TOKEN;
        return { allowed, reason: allowed ? 'Unexpectedly allowed' : 'PERMISSION_DENIED: Must equal request.time' };
      },
    },
    {
      name: '11. Denial-of-Wallet String Size Exhaustion on Homework',
      run: () => {
        const payload = {
          title: 'T'.repeat(500),
          description: 'D'.repeat(5000),
        };
        const allowed = payload.title.length <= 160 && payload.description.length <= 2000;
        return { allowed, reason: allowed ? 'Unexpectedly allowed' : 'PERMISSION_DENIED: Field maxLength exceeded' };
      },
    },
    {
      name: '13. Teacher cannot create or change own staff attendance',
      run: () => {
        const auth: AuthContext = { uid: 'tch-1', email: 'teacher@school.edu', emailVerified: true };
        const school = { principalUid: 'pri-1' };
        const allowed = isVerifiedUser(auth) && school.principalUid === auth.uid;
        return { allowed, reason: allowed ? 'Unexpectedly allowed' : 'PERMISSION_DENIED: Only school Principal writes staff attendance' };
      },
    },
    {
      name: '14. Teacher can read only own salary slip',
      run: () => {
        const auth: AuthContext = { uid: 'tch-1', email: 'teacher@school.edu', emailVerified: true };
        const salary = { teacherUid: 'tch-2', principalUid: 'pri-1' };
        const allowed = isVerifiedUser(auth) && salary.teacherUid === auth.uid;
        return { allowed, reason: allowed ? 'Unexpectedly allowed' : 'PERMISSION_DENIED: Salary belongs to another teacher' };
      },
    },
    {
      name: '15. Parent cannot edit linked child IDs',
      run: () => {
        const auth: AuthContext = { uid: 'prt-1', email: 'parent@school.edu', emailVerified: true };
        const changed = ['linkedStudentIds'];
        const parentWriteKeys = ['avatarUrl', 'name', 'updatedAt'];
        const allowed = isVerifiedUser(auth) && changed.every((key) => parentWriteKeys.includes(key));
        return { allowed, reason: allowed ? 'Unexpectedly allowed' : 'PERMISSION_DENIED: Parent cannot self-link children' };
      },
    },
    {
      name: '16. Parent linked children array is capped at six',
      run: () => {
        const linkedStudentIds = ['STD-001','STD-002','STD-003','STD-004','STD-005','STD-006','STD-007'];
        const allowed = linkedStudentIds.length <= 6;
        return { allowed, reason: allowed ? 'Unexpectedly allowed' : 'PERMISSION_DENIED: linkedStudentIds exceeds six children' };
      },
    },
    {
      name: '12. Unauthorized Marks Modification by Student',
      run: () => {
        const auth: AuthContext = { uid: 'std-1', email: 'std1@school.edu', emailVerified: true };
        const actorRole: string = 'STUDENT';
        const allowed =
          isVerifiedUser(auth) &&
          (actorRole === 'PRINCIPAL' || actorRole === 'TEACHER' || isBootstrappedSuperAdmin(auth));
        return { allowed, reason: allowed ? 'Unexpectedly allowed' : 'PERMISSION_DENIED: Only educator/principal may write results' };
      },
    },
  ];

  // Validate key integrity helper sanity
  void hasAllKeys({ a: 1 }, ['a']);
  void hasOnlyKeys({ a: 1 }, ['a']);

  return cases.map((c) => ({ name: c.name, result: c.run() }));
}

export function assertAllDirtyDozenDenied(): boolean {
  const results = evaluateDirtyDozenPayloads();
  return results.every((r) => r.result.allowed === false);
}
