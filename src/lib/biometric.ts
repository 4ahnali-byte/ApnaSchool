/**
 * Hardware Biometric (WebAuthn Platform Authenticator) & Encrypted Device Lock Utility
 * Uses native OS Fingerprint / Face ID / Biometrics via navigator.credentials
 * paired with a non-extractable AES-GCM CryptoKey stored in IndexedDB.
 */

export interface StoredBiometricProfile {
  uid: string;
  userId: string;
  name: string;
  roleLabel: string;
  loginIdentifier: string;
  credentialIdB64: string;
  lockEnabled: boolean;
  hasLoginCredential: boolean;
  encryptedPayloadB64?: string;
  ivB64?: string;
  enrolledAt: string;
}

const PROFILE_STORAGE_KEY = 'apnaschool_biometric_profile_v1';
const UNLOCK_SESSION_KEY = 'apnaschool_biometric_unlocked_uid';
const IDB_NAME = 'apnaschool_biometric_keys';
const IDB_STORE = 'keys';
const IDB_KEY_ID = 'device_aes_key';

function bufferToBase64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function randomBytes(length: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(new ArrayBuffer(length));
  crypto.getRandomValues(bytes);
  return bytes;
}

function openKeyDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser.'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Unable to open biometric keystore.'));
  });
}

async function getOrCreateAesKey(): Promise<CryptoKey> {
  const db = await openKeyDb();
  const existing = await new Promise<CryptoKey | undefined>((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const store = tx.objectStore(IDB_STORE);
    const req = store.get(IDB_KEY_ID);
    req.onsuccess = () => resolve(req.result as CryptoKey | undefined);
    req.onerror = () => reject(req.error);
  });

  if (existing) {
    db.close();
    return existing;
  }

  const key = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    false, // non-extractable hardware-bound browser key
    ['encrypt', 'decrypt']
  );

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    const store = tx.objectStore(IDB_STORE);
    const req = store.put(key, IDB_KEY_ID);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });

  db.close();
  return key;
}

async function getAesKeyIfExists(): Promise<CryptoKey | null> {
  const db = await openKeyDb();
  const key = await new Promise<CryptoKey | undefined>((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const store = tx.objectStore(IDB_STORE);
    const req = store.get(IDB_KEY_ID);
    req.onsuccess = () => resolve(req.result as CryptoKey | undefined);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return key || null;
}

async function deleteAesKey(): Promise<void> {
  try {
    const db = await openKeyDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(IDB_KEY_ID);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {
    // ignore storage errors on cleanup
  }
}

function formatBiometricError(err: unknown): string {
  const name =
    typeof err === 'object' && err !== null && 'name' in err
      ? String((err as { name: unknown }).name)
      : '';
  const msg = err instanceof Error ? err.message : String(err || '');

  if (name === 'NotAllowedError') {
    if (msg.toLowerCase().includes('publickey-credentials') || msg.toLowerCase().includes('permissions policy')) {
      return 'Fingerprint prompt is restricted inside this embedded preview frame. Open the app URL directly on your phone browser to use device biometrics.';
    }
    return 'Fingerprint verification was cancelled or timed out.';
  }
  if (name === 'SecurityError') {
    return 'Biometric authentication requires a secure HTTPS domain opened directly in your browser.';
  }
  if (name === 'NotSupportedError' || name === 'InvalidStateError') {
    return 'This device does not support platform fingerprint authentication.';
  }
  return msg || 'Biometric verification failed.';
}

export async function isBiometricHardwareAvailable(): Promise<{
  supported: boolean;
  reason?: string;
}> {
  if (
    typeof window === 'undefined' ||
    typeof navigator === 'undefined' ||
    !window.PublicKeyCredential ||
    !navigator.credentials ||
    typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable !== 'function'
  ) {
    return {
      supported: false,
      reason: 'WebAuthn biometric authentication is not supported in this browser.',
    };
  }

  try {
    const available = await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    if (!available) {
      return {
        supported: false,
        reason: 'No fingerprint or screen-lock biometric sensor is set up on this device.',
      };
    }
    return { supported: true };
  } catch (err) {
    return { supported: false, reason: formatBiometricError(err) };
  }
}

export function getStoredBiometricProfile(): StoredBiometricProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredBiometricProfile;
    if (!parsed?.uid || !parsed?.credentialIdB64) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveStoredBiometricProfile(profile: StoredBiometricProfile) {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore quota issues
  }
}

export function markSessionBiometricUnlocked(uid: string) {
  try {
    sessionStorage.setItem(UNLOCK_SESSION_KEY, uid);
  } catch {
    // ignore
  }
}

export function clearSessionBiometricUnlocked() {
  try {
    sessionStorage.removeItem(UNLOCK_SESSION_KEY);
  } catch {
    // ignore
  }
}

export function isSessionBiometricUnlocked(uid: string): boolean {
  try {
    return sessionStorage.getItem(UNLOCK_SESSION_KEY) === uid;
  } catch {
    return false;
  }
}

export async function enrollBiometricForUser(params: {
  uid: string;
  userId: string;
  name: string;
  roleLabel: string;
  loginIdentifier: string;
  password?: string;
  enableLock: boolean;
  enableQuickLogin: boolean;
}): Promise<{ ok: boolean; error?: string; profile?: StoredBiometricProfile }> {
  const hw = await isBiometricHardwareAvailable();
  if (!hw.supported) {
    return { ok: false, error: hw.reason || 'Biometric sensor unavailable.' };
  }

  try {
    const existing = getStoredBiometricProfile();
    let credentialIdB64 =
      existing && existing.uid === params.uid ? existing.credentialIdB64 : '';

    if (!credentialIdB64) {
      const challenge = randomBytes(32);
      const userHandle = new TextEncoder().encode(params.uid).buffer as ArrayBuffer;
      const created = (await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: {
            name: 'ApnaSchool',
            id: window.location.hostname,
          },
          user: {
            id: userHandle,
            name: params.userId,
            displayName: params.name,
          },
          pubKeyCredParams: [
            { type: 'public-key', alg: -7 },
            { type: 'public-key', alg: -257 },
          ],
          authenticatorSelection: {
            authenticatorAttachment: 'platform',
            userVerification: 'required',
            residentKey: 'preferred',
          },
          timeout: 60000,
        },
      })) as PublicKeyCredential | null;

      if (!created) {
        return { ok: false, error: 'Fingerprint setup was cancelled.' };
      }
      credentialIdB64 = bufferToBase64(created.rawId);
    } else {
      // Verify existing fingerprint before changing security preferences
      const check = await verifyBiometricUnlock(params.uid);
      if (!check.ok) {
        return { ok: false, error: check.error };
      }
    }

    let encryptedPayloadB64 = existing?.uid === params.uid ? existing.encryptedPayloadB64 : undefined;
    let ivB64 = existing?.uid === params.uid ? existing.ivB64 : undefined;
    let hasLoginCredential = Boolean(
      existing?.uid === params.uid && existing.hasLoginCredential && encryptedPayloadB64 && ivB64
    );

    if (params.enableQuickLogin && params.password) {
      const aesKey = await getOrCreateAesKey();
      const iv = randomBytes(12);
      const plaintext = new TextEncoder().encode(
        JSON.stringify({
          identifier: params.loginIdentifier,
          password: params.password,
        })
      );
      const cipherBuf = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        aesKey,
        plaintext
      );
      encryptedPayloadB64 = bufferToBase64(cipherBuf);
      ivB64 = bufferToBase64(iv);
      hasLoginCredential = true;
    } else if (!params.enableQuickLogin) {
      encryptedPayloadB64 = undefined;
      ivB64 = undefined;
      hasLoginCredential = false;
    }

    const profile: StoredBiometricProfile = {
      uid: params.uid,
      userId: params.userId,
      name: params.name,
      roleLabel: params.roleLabel,
      loginIdentifier: params.loginIdentifier,
      credentialIdB64,
      lockEnabled: params.enableLock,
      hasLoginCredential,
      encryptedPayloadB64,
      ivB64,
      enrolledAt: new Date().toISOString(),
    };

    saveStoredBiometricProfile(profile);
    markSessionBiometricUnlocked(params.uid);
    return { ok: true, profile };
  } catch (err) {
    return { ok: false, error: formatBiometricError(err) };
  }
}

export async function verifyBiometricUnlock(
  expectedUid?: string
): Promise<{ ok: boolean; error?: string }> {
  const profile = getStoredBiometricProfile();
  if (!profile) {
    return { ok: false, error: 'No fingerprint is enrolled on this device.' };
  }
  if (expectedUid && profile.uid !== expectedUid) {
    return { ok: false, error: 'Enrolled fingerprint belongs to another account.' };
  }

  try {
    const challenge = randomBytes(32);
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge,
        allowCredentials: [
          {
            id: base64ToBytes(profile.credentialIdB64),
            type: 'public-key',
          },
        ],
        userVerification: 'required',
        timeout: 60000,
      },
    });

    if (!assertion) {
      return { ok: false, error: 'Fingerprint verification was cancelled.' };
    }

    markSessionBiometricUnlocked(profile.uid);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: formatBiometricError(err) };
  }
}

export async function verifyAndDecryptBiometricLogin(): Promise<{
  ok: boolean;
  identifier?: string;
  password?: string;
  userId?: string;
  error?: string;
}> {
  const profile = getStoredBiometricProfile();
  if (!profile || !profile.hasLoginCredential || !profile.encryptedPayloadB64 || !profile.ivB64) {
    return { ok: false, error: 'Fingerprint quick sign-in is not configured on this device.' };
  }

  const verify = await verifyBiometricUnlock();
  if (!verify.ok) {
    return { ok: false, error: verify.error };
  }

  try {
    const aesKey = await getAesKeyIfExists();
    if (!aesKey) {
      return {
        ok: false,
        error: 'Device security key expired. Sign in with password once and re-enable fingerprint login.',
      };
    }

    const plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: base64ToBytes(profile.ivB64) },
      aesKey,
      base64ToBytes(profile.encryptedPayloadB64)
    );
    const decoded = JSON.parse(new TextDecoder().decode(plainBuf)) as {
      identifier: string;
      password: string;
    };

    if (!decoded.identifier || !decoded.password) {
      return { ok: false, error: 'Stored biometric credentials are incomplete.' };
    }

    return {
      ok: true,
      identifier: decoded.identifier,
      password: decoded.password,
      userId: profile.userId,
    };
  } catch {
    return {
      ok: false,
      error: 'Unable to unlock saved fingerprint credentials. Please sign in with your password.',
    };
  }
}

export async function updateBiometricEncryptedPassword(
  uid: string,
  newPassword: string
): Promise<void> {
  const profile = getStoredBiometricProfile();
  if (!profile || profile.uid !== uid || !profile.hasLoginCredential) return;

  try {
    const aesKey = await getOrCreateAesKey();
    const iv = randomBytes(12);
    const plaintext = new TextEncoder().encode(
      JSON.stringify({
        identifier: profile.loginIdentifier,
        password: newPassword,
      })
    );
    const cipherBuf = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      aesKey,
      plaintext
    );
    saveStoredBiometricProfile({
      ...profile,
      encryptedPayloadB64: bufferToBase64(cipherBuf),
      ivB64: bufferToBase64(iv),
    });
  } catch {
    // ignore if browser blocks crypto
  }
}

export function setBiometricAppLock(enabled: boolean): StoredBiometricProfile | null {
  const profile = getStoredBiometricProfile();
  if (!profile) return null;
  const updated: StoredBiometricProfile = { ...profile, lockEnabled: enabled };
  saveStoredBiometricProfile(updated);
  return updated;
}

export async function clearBiometricEnrollment(): Promise<void> {
  try {
    localStorage.removeItem(PROFILE_STORAGE_KEY);
  } catch {
    // ignore
  }
  clearSessionBiometricUnlocked();
  await deleteAesKey();
}
