import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  indexedDBLocalPersistence,
  setPersistence,
  type Auth,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
  type DocumentData,
  type DocumentSnapshot,
} from 'firebase/firestore';
import {
  getDownloadURL,
  getStorage,
  ref,
  uploadBytes,
} from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

function isValidEnvValue(val: string | undefined): val is string {
  return typeof val === 'string' && val.trim().length > 0 && !val.trim().startsWith('YOUR_');
}

const hasCompleteCustomFirebaseEnv =
  isValidEnvValue(import.meta.env.VITE_FIREBASE_API_KEY) &&
  isValidEnvValue(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN) &&
  isValidEnvValue(import.meta.env.VITE_FIREBASE_PROJECT_ID) &&
  isValidEnvValue(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET) &&
  isValidEnvValue(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID) &&
  isValidEnvValue(import.meta.env.VITE_FIREBASE_APP_ID) &&
  isValidEnvValue(import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID);

const resolvedConfig = hasCompleteCustomFirebaseEnv
  ? {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY.trim(),
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN.trim(),
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID.trim(),
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET.trim(),
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID.trim(),
      appId: import.meta.env.VITE_FIREBASE_APP_ID.trim(),
    }
  : {
      apiKey: firebaseConfig.apiKey,
      authDomain: firebaseConfig.authDomain,
      projectId: firebaseConfig.projectId,
      storageBucket: firebaseConfig.storageBucket,
      messagingSenderId: firebaseConfig.messagingSenderId,
      appId: firebaseConfig.appId,
    };

export const FIRESTORE_DATABASE_ID = hasCompleteCustomFirebaseEnv
  ? import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID.trim()
  : firebaseConfig.firestoreDatabaseId || '(default)';

export const FIREBASE_PROJECT_ID = resolvedConfig.projectId;
export const SUPER_ADMIN_EMAILS: readonly string[] = Array.from(
  new Set([
    'fazianali793@gmail.com',
    'adilzafar4166@gmail.com',
    'fa7289480@gmail.com',
  ])
);

export const SUPER_ADMIN_EMAIL = SUPER_ADMIN_EMAILS[0];

export function isSuperAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return SUPER_ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

export function getSuperAdminCodeForEmail(email?: string | null): string {
  const clean = (email || '').trim().toLowerCase();
  if (clean === 'adilzafar4166@gmail.com') return 'SUP-002';
  if (clean === 'fa7289480@gmail.com') return 'SUP-003';
  return 'SUP-001';
}

const app = getApps().find((a) => a.name === '[DEFAULT]') || initializeApp(resolvedConfig);

function createDb(): Firestore {
  if (typeof window !== 'undefined' && typeof indexedDB !== 'undefined') {
    try {
      return initializeFirestore(
        app,
        {
          experimentalAutoDetectLongPolling: true,
          localCache: persistentLocalCache({
            tabManager: persistentMultipleTabManager(),
          }),
        },
        FIRESTORE_DATABASE_ID
      );
    } catch {
      // Fallback if Firestore was already initialized (e.g. HMR)
      return getFirestore(app, FIRESTORE_DATABASE_ID);
    }
  }
  return getFirestore(app, FIRESTORE_DATABASE_ID);
}

export const db = createDb();

/** Read a signed-in user's public profile. A missing profile is a normal null result. */
export async function getUserProfile(uid: string): Promise<DocumentSnapshot<DocumentData> | null> {
  if (!uid || uid.trim().length === 0) {
    throw new Error('getUserProfile requires a non-empty Firebase UID.');
  }
  try {
    const snapshot = await getDoc(doc(db, 'users', uid));
    return snapshot.exists() ? snapshot : null;
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code: unknown }).code)
        : 'unknown';
    const message = error instanceof Error ? error.message : String(error);
    console.error('[ApnaSchool] getUserProfile failed', { uid, code, message, error });
    throw error;
  }
}

export const auth = getAuth(app);
export const storage = getStorage(app);

// Ensure persistent sign-in across browser and mobile app restarts for all roles
if (typeof window !== 'undefined') {
  void setPersistence(auth, indexedDBLocalPersistence).catch(() =>
    setPersistence(auth, browserLocalPersistence).catch(() => {})
  );
}

let provisioningApp: FirebaseApp | null = null;

/**
 * Secondary Firebase App instance used solely when a Super Admin or Principal
 * provisions a new member ID + Password account on the Spark free tier without
 * logging out the currently signed-in administrator session.
 */
export function getProvisioningAuth(): Auth {
  if (!provisioningApp) {
    const existing = getApps().find((a) => a.name === 'apnaschool-provisioner');
    provisioningApp = existing || initializeApp(resolvedConfig, 'apnaschool-provisioner');
  }
  return getAuth(provisioningApp);
}

/**
 * Maps a human-friendly Member ID (e.g. TCH-0001) + School Code (e.g. SCH-001)
 * to a deterministic internal Firebase Auth email alias so users only ever
 * type their User ID and Password at login.
 */
export function buildSyntheticEmail(userId: string, schoolCode?: string): string {
  const cleanId = userId
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');
  const cleanSchool = (schoolCode || 'campus')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '');
  return `${cleanId}@${cleanSchool || 'campus'}.apnaschool.app`;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  errorCode?: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    errorCode:
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code: unknown }).code)
        : undefined,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('[ApnaSchool] Firestore operation failed', { ...errInfo, originalError: error });
  throw new Error(JSON.stringify(errInfo));
}

export function formatFirestoreErrorMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('Quota exceeded')) {
    return 'Daily Firestore free-tier quota exceeded. Quota resets tomorrow or can be upgraded in Firebase Console.';
  }
  if (raw.includes('Missing or insufficient permissions') || raw.includes('permission-denied')) {
    return 'You do not have permission for this action or your account is suspended.';
  }
  try {
    const parsed = JSON.parse(raw) as FirestoreErrorInfo;
    if (parsed.error) return parsed.error;
  } catch {
    // not JSON
  }
  return raw || 'Database request failed.';
}

export function formatAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is disabled in Firebase Console. Enable Email/Password under Authentication -> Sign-in method.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid User ID or Password. Please verify your credentials with your administrator.';
    case 'auth/email-already-in-use':
      return 'An account for this ID already exists. Try generating a fresh User ID.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long with uppercase, lowercase, and numbers.';
    case 'auth/invalid-email':
      return 'Account login identifier is invalid. Contact your school administrator.';
    case 'auth/requires-recent-login':
      return 'For security, please sign out and sign back in before changing your password.';
    case 'auth/too-many-requests':
      return 'Too many login attempts. Please wait a moment and try again.';
    case 'auth/user-disabled':
      return 'This account has been disabled by your administrator.';
    default:
      return error instanceof Error ? error.message : 'Authentication failed.';
  }
}

export async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function uploadFileToStorage(
  storagePath: string,
  file: File,
  maxBytes = 2 * 1024 * 1024
): Promise<string> {
  if (file.size > maxBytes) {
    throw new Error(`File exceeds ${(maxBytes / (1024 * 1024)).toFixed(1)} MB limit.`);
  }
  const storageRef = ref(storage, storagePath);
  const snapshot = await uploadBytes(storageRef, file, {
    contentType: file.type || 'application/octet-stream',
  });
  return getDownloadURL(snapshot.ref);
}

let connectionStatus: 'checking' | 'connected' | 'offline' | 'error' = 'checking';

export function getFirestoreConnectionStatus() {
  return connectionStatus;
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    connectionStatus = 'connected';
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      connectionStatus = 'offline';
      console.error('Please check your Firebase configuration. Firestore client is offline.');
      return false;
    }
    connectionStatus = 'error';
    return false;
  }
}

void testConnection();
