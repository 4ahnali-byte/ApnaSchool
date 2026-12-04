import { UserRole } from '../types';

/**
 * Scope that strictly isolates cached data and offline mutations
 * by user ID, school ID, and role.
 */
export interface CacheScope {
  userId: string;
  schoolId: string;
  role: UserRole;
}

export type SyncStatus = 'Synced' | 'Pending' | 'Failed';

export interface OfflineMutation<TPayload = Record<string, unknown>> {
  id: string;
  idempotencyKey: string;
  action: string;
  payload: TPayload;
  createdAt: number;
  updatedAt: number;
  status: SyncStatus;
  retryCount: number;
  lastError?: string;
}

interface EncryptedEnvelope {
  v: 1;
  iv: string; // base64
  ciphertext: string; // base64
  updatedAt: number;
}

const KEYSTORE_DB = 'apna-school-keystore';
const KEYSTORE_STORE = 'keys';
const CACHE_DB = 'apna-school-encrypted-cache';
const CACHE_STORE = 'records';
const MASTER_KEY_ID = 'local-first-aes-gcm-v1';

// In-memory fallback for non-browser test environments (still uses real AES-GCM encryption)
const memoryKeyStore = new Map<string, CryptoKey>();
const memoryCacheStore = new Map<string, EncryptedEnvelope>();

function hasIndexedDB(): boolean {
  return typeof indexedDB !== 'undefined';
}

function getSubtleCrypto(): SubtleCrypto {
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    return globalThis.crypto.subtle;
  }
  throw new Error('Web Crypto API is not available in this environment.');
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function openDb(name: string, storeName: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(name, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(storeName)) {
        db.createObjectStore(storeName);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error(`Failed to open IndexedDB: ${name}`));
  });
}

async function idbGet<T>(dbName: string, storeName: string, key: string): Promise<T | undefined> {
  const db = await openDb(dbName, storeName);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function idbPut<T>(dbName: string, storeName: string, key: string, value: T): Promise<void> {
  const db = await openDb(dbName, storeName);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.put(value, key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function idbDeletePrefix(
  dbName: string,
  storeName: string,
  prefix: string,
  preserveSuffix?: string
): Promise<void> {
  const db = await openDb(dbName, storeName);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) {
        resolve();
        return;
      }
      if (
        typeof cursor.key === 'string' &&
        cursor.key.startsWith(prefix) &&
        (!preserveSuffix || !cursor.key.endsWith(preserveSuffix))
      ) {
        cursor.delete();
      }
      cursor.continue();
    };
    req.onerror = () => reject(req.error);
  });
}

/**
 * Retrieves or generates a non-extractable AES-GCM 256-bit CryptoKey
 * stored in IndexedDB keystore (browser equivalent of Android Keystore).
 */
async function getOrCreateMasterKey(): Promise<CryptoKey> {
  if (!hasIndexedDB()) {
    const existing = memoryKeyStore.get(MASTER_KEY_ID);
    if (existing) return existing;
    const key = await getSubtleCrypto().generateKey(
      { name: 'AES-GCM', length: 256 },
      false, // non-extractable
      ['encrypt', 'decrypt']
    );
    memoryKeyStore.set(MASTER_KEY_ID, key);
    return key;
  }

  const existing = await idbGet<CryptoKey>(KEYSTORE_DB, KEYSTORE_STORE, MASTER_KEY_ID);
  if (existing) return existing;

  const key = await getSubtleCrypto().generateKey(
    { name: 'AES-GCM', length: 256 },
    false, // non-extractable
    ['encrypt', 'decrypt']
  );
  await idbPut(KEYSTORE_DB, KEYSTORE_STORE, MASTER_KEY_ID, key);
  return key;
}

export function buildScopePrefix(scope: CacheScope): string {
  return `${scope.userId}::${scope.schoolId}::${scope.role}::`;
}

function buildScopedKey(scope: CacheScope, key: string): string {
  return `${buildScopePrefix(scope)}${key}`;
}

async function encryptPayload<T>(data: T): Promise<EncryptedEnvelope> {
  const key = await getOrCreateMasterKey();
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(JSON.stringify(data));
  const cipherBuffer = await getSubtleCrypto().encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  );
  return {
    v: 1,
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(cipherBuffer)),
    updatedAt: Date.now(),
  };
}

async function decryptPayload<T>(envelope: EncryptedEnvelope): Promise<T> {
  const key = await getOrCreateMasterKey();
  const iv = fromBase64(envelope.iv);
  const ciphertext = fromBase64(envelope.ciphertext);
  const plainBuffer = await getSubtleCrypto().decrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    ciphertext as BufferSource
  );
  const decoded = new TextDecoder().decode(plainBuffer);
  return JSON.parse(decoded) as T;
}

/**
 * Encrypts and stores data in the user/school/role-isolated local cache.
 */
export async function writeEncryptedCache<T>(
  scope: CacheScope,
  key: string,
  data: T
): Promise<void> {
  if (!scope.userId || !scope.schoolId || !scope.role) return;
  const scopedKey = buildScopedKey(scope, key);
  const envelope = await encryptPayload(data);
  if (!hasIndexedDB()) {
    memoryCacheStore.set(scopedKey, envelope);
    return;
  }
  await idbPut(CACHE_DB, CACHE_STORE, scopedKey, envelope);
}

/**
 * Reads and decrypts data from the user/school/role-isolated local cache.
 * Returns null if not found or if decryption fails.
 */
export async function readEncryptedCache<T>(
  scope: CacheScope,
  key: string
): Promise<{ data: T; updatedAt: number } | null> {
  if (!scope.userId || !scope.schoolId || !scope.role) return null;
  const scopedKey = buildScopedKey(scope, key);
  const envelope = hasIndexedDB()
    ? await idbGet<EncryptedEnvelope>(CACHE_DB, CACHE_STORE, scopedKey)
    : memoryCacheStore.get(scopedKey);

  if (!envelope) return null;
  try {
    const data = await decryptPayload<T>(envelope);
    return { data, updatedAt: envelope.updatedAt };
  } catch {
    return null;
  }
}

/**
 * Clears all encrypted cached records for a specific user (across all schools/roles).
 * Preserves unsynchronized offline_mutation_queue entries so pending/failed user changes
 * are never silently discarded on logout.
 */
export async function clearAllUserCaches(userId: string): Promise<void> {
  if (!userId) return;
  const prefix = `${userId}::`;
  const queueSuffix = `::${QUEUE_KEY}`;
  if (!hasIndexedDB()) {
    for (const key of Array.from(memoryCacheStore.keys())) {
      if (key.startsWith(prefix) && !key.endsWith(queueSuffix)) {
        memoryCacheStore.delete(key);
      }
    }
    return;
  }
  await idbDeletePrefix(CACHE_DB, CACHE_STORE, prefix, queueSuffix);
}

const QUEUE_KEY = 'offline_mutation_queue';

export async function getOfflineQueue(scope: CacheScope): Promise<OfflineMutation[]> {
  const res = await readEncryptedCache<OfflineMutation[]>(scope, QUEUE_KEY);
  return res?.data ?? [];
}

export async function saveOfflineQueue(
  scope: CacheScope,
  queue: OfflineMutation[]
): Promise<void> {
  await writeEncryptedCache(scope, QUEUE_KEY, queue);
}

/**
 * Enqueues a permitted offline action with an idempotency key to prevent duplicates.
 */
export async function enqueueOfflineMutation<TPayload = Record<string, unknown>>(
  scope: CacheScope,
  action: string,
  payload: TPayload,
  idempotencyKey?: string
): Promise<OfflineMutation<TPayload>> {
  const queue = await getOfflineQueue(scope);
  const key = idempotencyKey || `${action}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  // Deduplicate by idempotencyKey
  const existing = queue.find((item) => item.idempotencyKey === key);
  if (existing) {
    return existing as OfflineMutation<TPayload>;
  }

  const now = Date.now();
  const item: OfflineMutation<TPayload> = {
    id: `mut_${now}_${Math.random().toString(36).slice(2, 7)}`,
    idempotencyKey: key,
    action,
    payload,
    createdAt: now,
    updatedAt: now,
    status: 'Pending',
    retryCount: 0,
  };

  await saveOfflineQueue(scope, [...queue, item as OfflineMutation]);
  return item;
}

/**
 * Processes pending/failed offline mutations when online.
 * Never silently discards unsynchronized changes: failed items remain in the queue
 * with status 'Failed' and lastError recorded.
 */
export async function processOfflineQueue(
  scope: CacheScope,
  executor: (item: OfflineMutation) => Promise<void>
): Promise<{
  syncedCount: number;
  failedCount: number;
  pendingCount: number;
  queue: OfflineMutation[];
}> {
  const queue = await getOfflineQueue(scope);
  if (queue.length === 0) {
    return { syncedCount: 0, failedCount: 0, pendingCount: 0, queue: [] };
  }

  let syncedCount = 0;
  const remaining: OfflineMutation[] = [];

  for (const item of queue) {
    if (item.status === 'Synced') {
      continue;
    }
    try {
      await executor(item);
      syncedCount++;
    } catch (err) {
      remaining.push({
        ...item,
        status: 'Failed',
        retryCount: item.retryCount + 1,
        updatedAt: Date.now(),
        lastError: err instanceof Error ? err.message : 'Sync failed',
      });
    }
  }

  await saveOfflineQueue(scope, remaining);

  const failedCount = remaining.filter((i) => i.status === 'Failed').length;
  const pendingCount = remaining.filter((i) => i.status === 'Pending').length;

  return {
    syncedCount,
    failedCount,
    pendingCount,
    queue: remaining,
  };
}

/**
 * Exposes raw encrypted envelope for verification/testing that data at rest is ciphertext.
 */
export async function inspectRawEncryptedEnvelope(
  scope: CacheScope,
  key: string
): Promise<EncryptedEnvelope | undefined> {
  const scopedKey = buildScopedKey(scope, key);
  return hasIndexedDB()
    ? idbGet<EncryptedEnvelope>(CACHE_DB, CACHE_STORE, scopedKey)
    : memoryCacheStore.get(scopedKey);
}
