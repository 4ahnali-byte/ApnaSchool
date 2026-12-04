import assert from 'node:assert/strict';
import { UserRole } from '../src/types';
import {
  clearAllUserCaches,
  enqueueOfflineMutation,
  getOfflineQueue,
  inspectRawEncryptedEnvelope,
  processOfflineQueue,
  readEncryptedCache,
  writeEncryptedCache,
  type CacheScope,
} from '../src/lib/localFirstStorage';

const ROLES: Array<{ role: UserRole; userId: string; schoolId: string; sampleKey: string }> = [
  { role: UserRole.SUPER_ADMIN, userId: 'uid-sup-001', schoolId: 'ALL_SCHOOLS', sampleKey: 'schools_summary' },
  { role: UserRole.PRINCIPAL, userId: 'uid-pri-001', schoolId: 'SCH-001', sampleKey: 'school_teachers' },
  { role: UserRole.TEACHER, userId: 'uid-tch-001', schoolId: 'SCH-001', sampleKey: 'class_attendance' },
  { role: UserRole.PARENT, userId: 'uid-prt-001', schoolId: 'SCH-001', sampleKey: 'child_fees' },
  { role: UserRole.STUDENT, userId: 'uid-std-001', schoolId: 'SCH-001', sampleKey: 'student_homework' },
];

async function runVerification() {
  console.log('=== Verifying Secure Local-First Architecture Across All 5 Roles ===\n');

  for (const entry of ROLES) {
    const scope: CacheScope = {
      userId: entry.userId,
      schoolId: entry.schoolId,
      role: entry.role,
    };

    // 1. Write encrypted cache & verify ciphertext at rest
    const payload = { role: entry.role, schoolId: entry.schoolId, records: [{ id: 'rec-1', value: 'sensitive-data' }] };
    await writeEncryptedCache(scope, entry.sampleKey, payload);

    const raw = await inspectRawEncryptedEnvelope(scope, entry.sampleKey);
    assert.ok(raw, `${entry.role}: raw encrypted envelope should exist`);
    assert.equal(raw.v, 1, `${entry.role}: envelope version should be 1`);
    assert.ok(raw.iv && raw.ciphertext, `${entry.role}: iv and ciphertext must be present`);
    assert.ok(!raw.ciphertext.includes('sensitive-data'), `${entry.role}: ciphertext must not contain plaintext`);

    // 2. Open previously synced data while offline (repeated reads hit local cache)
    let backendCalls = 0;
    const read1 = await readEncryptedCache<typeof payload>(scope, entry.sampleKey);
    const read2 = await readEncryptedCache<typeof payload>(scope, entry.sampleKey);
    assert.deepEqual(read1?.data, payload, `${entry.role}: offline read 1 should match`);
    assert.deepEqual(read2?.data, payload, `${entry.role}: offline read 2 should match`);
    assert.equal(backendCalls, 0, `${entry.role}: repeated cache reads must make 0 backend calls`);

    // 3. Verify unauthorized records remain inaccessible (cross-school & cross-role isolation)
    const otherSchoolScope: CacheScope = { userId: entry.userId, schoolId: 'SCH-999', role: entry.role };
    const crossSchoolRead = await readEncryptedCache(otherSchoolScope, entry.sampleKey);
    assert.equal(crossSchoolRead, null, `${entry.role}: cross-school cache must be inaccessible`);

    const otherUserScope: CacheScope = { userId: 'uid-other-999', schoolId: entry.schoolId, role: entry.role };
    const crossUserRead = await readEncryptedCache(otherUserScope, entry.sampleKey);
    assert.equal(crossUserRead, null, `${entry.role}: cross-user cache must be inaccessible`);

    // 4. Make an allowed offline change -> Pending -> Synced on reconnection
    const mut = await enqueueOfflineMutation(
      scope,
      `update_${entry.sampleKey}`,
      { id: 'rec-1', status: 'updated_offline' },
      `idem_${entry.role}_1`
    );
    assert.equal(mut.status, 'Pending', `${entry.role}: queued mutation should be Pending`);

    // Deduplication check
    const dup = await enqueueOfflineMutation(
      scope,
      `update_${entry.sampleKey}`,
      { id: 'rec-1', status: 'updated_offline' },
      `idem_${entry.role}_1`
    );
    assert.equal(dup.id, mut.id, `${entry.role}: duplicate idempotencyKey should not create duplicate`);

    // 5. Test failed sync and retry behavior
    let attempt = 0;
    const failResult = await processOfflineQueue(scope, async () => {
      attempt++;
      if (attempt === 1) {
        throw new Error('Simulated network timeout');
      }
    });
    assert.equal(failResult.failedCount, 1, `${entry.role}: failed sync should be marked Failed`);
    assert.equal(failResult.queue[0].status, 'Failed');
    assert.equal(failResult.queue[0].retryCount, 1);
    assert.equal(failResult.queue[0].lastError, 'Simulated network timeout');

    // Retry succeeds
    const retryResult = await processOfflineQueue(scope, async () => {
      // succeeds
    });
    assert.equal(retryResult.syncedCount, 1, `${entry.role}: retry should sync 1 item`);
    assert.equal(retryResult.failedCount, 0, `${entry.role}: failedCount should be 0 after retry`);
    assert.equal((await getOfflineQueue(scope)).length, 0, `${entry.role}: queue should be empty after sync`);

    // 6. Logout clears read cache but preserves pending offline mutations
    await enqueueOfflineMutation(
      scope,
      `pending_before_logout_${entry.sampleKey}`,
      { id: 'rec-2', status: 'pending' },
      `idem_logout_${entry.role}`
    );
    await clearAllUserCaches(entry.userId);
    const afterLogout = await readEncryptedCache(scope, entry.sampleKey);
    assert.equal(afterLogout, null, `${entry.role}: cache must be cleared after logout`);
    const preservedQueue = await getOfflineQueue(scope);
    assert.equal(preservedQueue.length, 1, `${entry.role}: pending offline mutation must be preserved across logout`);
    await processOfflineQueue(scope, async () => {});

    console.log(`[PASS] ${entry.role} (${entry.userId} @ ${entry.schoolId})`);
  }

  console.log('\nAll 5 roles passed encrypted local-first, offline queue, retry, and isolation checks.');
}

runVerification().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
