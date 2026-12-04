const { createHash } = require('node:crypto');
const { once } = require('node:events');
const { getApp, getApps, initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { FieldValue, Timestamp, getFirestore } = require('firebase-admin/firestore');
const { getStorage } = require('firebase-admin/storage');
const { HttpsError, onCall, onRequest } = require('firebase-functions/v2/https');

const REGION = 'us-central1';
const DATABASE_ID = 'ai-studio-apnaschool-0e127bcd-a027-48b1-890c-b173e60fabea';
const APK_CONTENT_TYPE = 'application/vnd.android.package-archive';
const MAX_APK_SIZE_BYTES = 500 * 1024 * 1024;
const DEFAULT_STORAGE_BUCKET = 'effective-quanta-r91ww.firebasestorage.app';
const BOOTSTRAPPED_SUPER_ADMINS = new Set([
  ...(process.env.SUPER_ADMIN_BOOTSTRAP_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
  'fazianali793@gmail.com',
  'adilzafar4166@gmail.com',
  'fa7289480@gmail.com',
]);
const runtimeFirebaseConfig = JSON.parse(process.env.FIREBASE_CONFIG || '{}');
const app = getApps().length
  ? getApp()
  : initializeApp({
      projectId: runtimeFirebaseConfig.projectId || process.env.GCLOUD_PROJECT || 'effective-quanta-r91ww',
      storageBucket: runtimeFirebaseConfig.storageBucket || DEFAULT_STORAGE_BUCKET,
    });
const db = getFirestore(app, DATABASE_ID);
const bucket = getStorage(app).bucket(
  process.env.FIREBASE_STORAGE_BUCKET || app.options.storageBucket || DEFAULT_STORAGE_BUCKET
);

function isValidReleaseId(value) {
  return typeof value === 'string' && /^[a-f0-9-]{36}$/i.test(value);
}

async function requireSuperAdmin(request) {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in with a Super Admin account.');
  }
  const email = String(request.auth.token.email || '').trim().toLowerCase();
  if (request.auth.token.email_verified !== true) {
    throw new HttpsError('permission-denied', 'Verify your Super Admin email before managing releases.');
  }
  if (request.auth.token.superAdmin === true) {
    return;
  }
  const userSnapshot = await db.doc(`users/${request.auth.uid}`).get();
  const profile = userSnapshot.data();
  const profileIsAdmin =
    profile &&
    profile.role === 'SUPER_ADMIN' &&
    profile.status === 'Active' &&
    profile.active !== false;
  if (!profileIsAdmin && !BOOTSTRAPPED_SUPER_ADMINS.has(email)) {
    throw new HttpsError('permission-denied', 'Only active Super Admin accounts can manage APK releases.');
  }
  const auth = getAuth(app);
  const user = await auth.getUser(request.auth.uid);
  await auth.setCustomUserClaims(request.auth.uid, {
    ...(user.customClaims || {}),
    superAdmin: true,
    role: 'SUPER_ADMIN',
  });
}

exports.syncSuperAdminClaim = onCall({ region: REGION }, async (request) => {
  await requireSuperAdmin(request);
  return { ok: true, superAdmin: true };
});

function validateReleaseDetails(data) {
  const versionName = typeof data.versionName === 'string' ? data.versionName.trim() : '';
  const versionCode = data.versionCode;
  const fileName = typeof data.fileName === 'string' ? data.fileName.trim() : '';
  const releaseNotes = typeof data.releaseNotes === 'string' ? data.releaseNotes.trim() : '';

  if (!/^[A-Za-z0-9][A-Za-z0-9._+-]{0,31}$/.test(versionName)) {
    throw new HttpsError('invalid-argument', 'Enter a version name up to 32 letters, numbers, dots, or hyphens.');
  }
  if (!Number.isSafeInteger(versionCode) || versionCode < 1 || versionCode > 2147483647) {
    throw new HttpsError('invalid-argument', 'Version code must be a positive Android version code.');
  }
  if (!/^[A-Za-z0-9._ -]{1,120}\.apk$/i.test(fileName)) {
    throw new HttpsError('invalid-argument', 'The uploaded file must have a valid APK filename.');
  }
  if (releaseNotes.length > 2000) {
    throw new HttpsError('invalid-argument', 'Release notes must be 2,000 characters or fewer.');
  }
  return { versionName, versionCode, fileName, releaseNotes };
}

async function calculateApkSha256(file) {
  const hash = createHash('sha256');
  let firstBytes = Buffer.alloc(0);
  const stream = file.createReadStream();
  try {
    for await (const chunk of stream) {
      if (firstBytes.length < 4) {
        firstBytes = Buffer.concat([firstBytes, chunk.subarray(0, 4 - firstBytes.length)]);
      }
      hash.update(chunk);
    }
  } catch (error) {
    console.error('Unable to read uploaded APK for validation.', error);
    throw new HttpsError('internal', 'The uploaded APK could not be verified.');
  }
  if (firstBytes.length !== 4 || firstBytes[0] !== 0x50 || firstBytes[1] !== 0x4b) {
    throw new HttpsError('invalid-argument', 'The uploaded file is not a valid APK archive.');
  }
  return hash.digest('hex');
}

exports.registerApkRelease = onCall({ region: REGION, timeoutSeconds: 540, memory: '1GiB' }, async (request) => {
  await requireSuperAdmin(request);
  const data = request.data || {};
  const { versionName, versionCode, fileName, releaseNotes } = validateReleaseDetails(data);
  const releaseId = data.releaseId;
  if (!isValidReleaseId(releaseId)) {
    throw new HttpsError('invalid-argument', 'Release identifier is invalid.');
  }

  const storagePath = `apkReleases/${releaseId}.apk`;
  const file = bucket.file(storagePath);
  const [metadata] = await file.getMetadata().catch((error) => {
    console.error('APK upload metadata lookup failed.', error);
    throw new HttpsError('not-found', 'Upload the APK before registering this release.');
  });
  const sizeBytes = Number(metadata.size);
  if (
    !Number.isSafeInteger(sizeBytes) ||
    sizeBytes <= 0 ||
    sizeBytes > MAX_APK_SIZE_BYTES ||
    metadata.contentType !== APK_CONTENT_TYPE ||
    metadata.metadata?.uploadedByUid !== request.auth.uid
  ) {
    throw new HttpsError('failed-precondition', 'The uploaded APK failed file size, MIME type, or ownership validation.');
  }

  const sha256 = await calculateApkSha256(file);
  const uploadedDate = metadata.timeCreated ? new Date(metadata.timeCreated) : new Date();
  const uploadedAt = Number.isNaN(uploadedDate.getTime()) ? Timestamp.now() : Timestamp.fromDate(uploadedDate);
  const releaseRef = db.collection('appReleases').doc(releaseId);
  const releaseFileRef = db.collection('appReleaseFiles').doc(releaseId);
  const duplicateVersionQuery = db
    .collection('appReleases')
    .where('versionCode', '==', versionCode)
    .limit(1);
  await db.runTransaction(async (transaction) => {
    const [duplicateVersion, existingRelease, existingFile] = await Promise.all([
      transaction.get(duplicateVersionQuery),
      transaction.get(releaseRef),
      transaction.get(releaseFileRef),
    ]);
    if (!duplicateVersion.empty) {
      throw new HttpsError('already-exists', 'That Android version code already belongs to a release.');
    }
    if (existingRelease.exists || existingFile.exists) {
      throw new HttpsError('already-exists', 'This release was already registered.');
    }
    transaction.create(releaseRef, {
      versionName,
      versionCode,
      sizeBytes,
      sha256,
      releaseNotes,
      status: 'draft',
      downloadCount: 0,
      uploadedAt,
      publishedAt: null,
    });
    transaction.create(releaseFileRef, {
      fileName,
      uploadedByUid: request.auth.uid,
      storagePath,
    });
  }).catch((error) => {
    if (error instanceof HttpsError) throw error;
    if (error.code === 6 || error.code === 'already-exists') {
      throw new HttpsError('already-exists', 'This release was already registered.');
    }
    console.error('APK release metadata could not be saved.', error);
    throw new HttpsError('internal', 'The release metadata could not be saved.');
  });

  return { releaseId, sha256, sizeBytes };
});

exports.setApkReleasePublished = onCall({ region: REGION }, async (request) => {
  await requireSuperAdmin(request);
  const { releaseId, published } = request.data || {};
  if (!isValidReleaseId(releaseId) || typeof published !== 'boolean') {
    throw new HttpsError('invalid-argument', 'Release identifier or publication state is invalid.');
  }

  const releaseRef = db.collection('appReleases').doc(releaseId);
  const releaseFileRef = db.collection('appReleaseFiles').doc(releaseId);
  const currentRef = db.doc('appDistribution/current');
  let verifiedStoragePath;
  if (published) {
    const [releaseSnapshot, releaseFileSnapshot] = await Promise.all([
      releaseRef.get(),
      releaseFileRef.get(),
    ]);
    if (!releaseSnapshot.exists) throw new HttpsError('not-found', 'APK release was not found.');
    const release = releaseSnapshot.data();
    const releaseFile = releaseFileSnapshot.data();
    if (
      !releaseFileSnapshot.exists ||
      typeof releaseFile.storagePath !== 'string' ||
      typeof release.sizeBytes !== 'number' ||
      typeof release.sha256 !== 'string'
    ) {
      throw new HttpsError('failed-precondition', 'This release is missing verified APK metadata.');
    }
    verifiedStoragePath = releaseFile.storagePath;
    const [metadata] = await bucket.file(verifiedStoragePath).getMetadata().catch((error) => {
      console.error(`Unable to verify APK storage for release ${releaseId}.`, error);
      throw new HttpsError('failed-precondition', 'The APK file is unavailable and cannot be published.');
    });
    if (
      Number(metadata.size) !== release.sizeBytes ||
      metadata.contentType !== APK_CONTENT_TYPE
    ) {
      throw new HttpsError('failed-precondition', 'The APK file no longer matches its verified release metadata.');
    }
  }
  const publishedQuery = db.collection('appReleases').where('status', '==', 'published');
  await db.runTransaction(async (transaction) => {
    const [releaseSnapshot, currentSnapshot, publishedSnapshot, releaseFileSnapshot] = await Promise.all([
      transaction.get(releaseRef),
      transaction.get(currentRef),
      transaction.get(publishedQuery),
      transaction.get(releaseFileRef),
    ]);
    if (!releaseSnapshot.exists) throw new HttpsError('not-found', 'APK release was not found.');
    const currentReleaseId = currentSnapshot.exists ? currentSnapshot.data().releaseId : null;

    if (published) {
      if (
        !releaseFileSnapshot.exists ||
        releaseFileSnapshot.data().storagePath !== verifiedStoragePath ||
        !releaseSnapshot.data().sha256 ||
        !releaseSnapshot.data().sizeBytes
      ) {
        throw new HttpsError('failed-precondition', 'This release is missing verified APK metadata.');
      }
      transaction.update(releaseRef, {
        status: 'published',
        publishedAt: FieldValue.serverTimestamp(),
      });
      transaction.set(currentRef, {
        releaseId,
        updatedAt: FieldValue.serverTimestamp(),
      });
      return;
    }

    if (releaseSnapshot.data().status !== 'published') {
      throw new HttpsError('failed-precondition', 'Only a published release can be unpublished.');
    }
    transaction.update(releaseRef, { status: 'unpublished' });
    if (currentReleaseId === releaseId) {
      const candidates = publishedSnapshot.docs
        .filter((snapshot) => snapshot.id !== releaseId)
        .sort((left, right) => {
          const leftDate = left.data().publishedAt?.toMillis?.() || 0;
          const rightDate = right.data().publishedAt?.toMillis?.() || 0;
          return rightDate - leftDate;
        });
      const latest = candidates[0];
      if (latest) {
        transaction.set(currentRef, {
          releaseId: latest.id,
          updatedAt: FieldValue.serverTimestamp(),
        });
      } else {
        transaction.delete(currentRef);
      }
    }
  });
  return { ok: true };
});

exports.deleteApkRelease = onCall({ region: REGION }, async (request) => {
  await requireSuperAdmin(request);
  const { releaseId } = request.data || {};
  if (!isValidReleaseId(releaseId)) {
    throw new HttpsError('invalid-argument', 'Release identifier is invalid.');
  }
  const releaseRef = db.collection('appReleases').doc(releaseId);
  const releaseFileRef = db.collection('appReleaseFiles').doc(releaseId);
  const currentRef = db.doc('appDistribution/current');
  let storagePath;
  await db.runTransaction(async (transaction) => {
    const [releaseSnapshot, currentSnapshot, releaseFileSnapshot] = await Promise.all([
      transaction.get(releaseRef),
      transaction.get(currentRef),
      transaction.get(releaseFileRef),
    ]);
    if (!releaseSnapshot.exists) throw new HttpsError('not-found', 'APK release was not found.');
    if (currentSnapshot.exists && currentSnapshot.data().releaseId === releaseId) {
      throw new HttpsError('failed-precondition', 'Unpublish the current APK before removing it.');
    }
    if (!releaseFileSnapshot.exists) {
      throw new HttpsError('failed-precondition', 'Private APK file metadata is missing.');
    }
    storagePath = releaseFileSnapshot.data().storagePath;
    transaction.delete(releaseRef);
    transaction.delete(releaseFileRef);
  });
  if (storagePath) {
    await bucket.file(storagePath).delete({ ignoreNotFound: true }).catch((error) => {
      console.error(`Unable to remove APK storage object for release ${releaseId}.`, error);
      throw new HttpsError('internal', 'Release metadata was removed, but the APK file could not be removed.');
    });
  }
  return { ok: true };
});

function toPublicRelease(releaseId, data, options = {}) {
  return {
    releaseId,
    versionName: data.versionName,
    versionCode: data.versionCode,
    sizeBytes: data.sizeBytes,
    sha256: data.sha256,
    releaseNotes: data.releaseNotes || '',
    downloadCount: Number(data.downloadCount || 0),
    publishedAt: data.publishedAt?.toDate?.().toISOString() || null,
    downloadUrl: `/api/apk-download?release=${encodeURIComponent(releaseId)}`,
    supportEmail: options.supportEmail || null,
    isLatest: options.isLatest === true,
    wasUnavailable: options.wasUnavailable === true,
  };
}

exports.getApkRelease = onRequest({ region: REGION, maxInstances: 10 }, async (request, response) => {
  response.set('Cache-Control', 'no-store');
  if (request.method !== 'GET') {
    response.status(405).send('Method not allowed.');
    return;
  }
  const pointer = await db.doc('appDistribution/current').get();
  const currentReleaseId = pointer.exists ? pointer.data().releaseId : null;
  if (!isValidReleaseId(currentReleaseId)) {
    response.status(404).json({ error: 'No APK release is currently published.' });
    return;
  }
  const requestedReleaseId = request.query.release;
  const releaseSnapshot = await db.collection('appReleases').doc(currentReleaseId).get();
  if (!releaseSnapshot.exists || releaseSnapshot.data().status !== 'published') {
    response.status(404).json({ error: 'No APK release is currently published.' });
    return;
  }
  const settings = await db.doc('settings/global').get();
  const candidateEmail = settings.exists ? settings.data().supportEmail : null;
  const supportEmail =
    typeof candidateEmail === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidateEmail)
      ? candidateEmail
      : null;
  response.json(
    toPublicRelease(releaseSnapshot.id, releaseSnapshot.data(), {
      supportEmail,
      isLatest: true,
      wasUnavailable:
        typeof requestedReleaseId === 'string' &&
        isValidReleaseId(requestedReleaseId) &&
        requestedReleaseId !== currentReleaseId,
    })
  );
});

exports.downloadApk = onRequest(
  { region: REGION, maxInstances: 10, timeoutSeconds: 540, memory: '1GiB' },
  async (request, response) => {
    response.set('Cache-Control', 'no-store');
    response.set('X-Content-Type-Options', 'nosniff');
    if (request.method !== 'GET') {
      response.status(405).send('Method not allowed.');
      return;
    }

    const releaseId = request.query.release;
    if (!isValidReleaseId(releaseId)) {
      response.status(400).send('A valid release identifier is required.');
      return;
    }
    const releaseRef = db.collection('appReleases').doc(releaseId);
    const releaseFileRef = db.collection('appReleaseFiles').doc(releaseId);
    const [releaseSnapshot, releaseFileSnapshot] = await Promise.all([
      releaseRef.get(),
      releaseFileRef.get(),
    ]);
    if (!releaseSnapshot.exists || releaseSnapshot.data().status !== 'published') {
      response.redirect(302, `/download?release=${encodeURIComponent(releaseId)}`);
      return;
    }
    if (!releaseFileSnapshot.exists || typeof releaseFileSnapshot.data().storagePath !== 'string') {
      response.status(503).send('The published APK is temporarily unavailable. Please try again later.');
      return;
    }

    const release = releaseSnapshot.data();
    const file = bucket.file(releaseFileSnapshot.data().storagePath);
    const [metadata] = await file.getMetadata().catch((error) => {
      console.error(`Published APK is unavailable for release ${releaseId}.`, error);
      return [null];
    });
    if (!metadata || Number(metadata.size) !== release.sizeBytes || metadata.contentType !== APK_CONTENT_TYPE) {
      response.status(503).send('The published APK is temporarily unavailable. Please try again later.');
      return;
    }

    const safeVersion = String(release.versionName).replace(/[^A-Za-z0-9._+-]/g, '_');
    response.set('Content-Type', APK_CONTENT_TYPE);
    response.set('Content-Length', String(release.sizeBytes));
    response.set('Content-Disposition', `attachment; filename="ApnaSchool-${safeVersion}.apk"`);
    const stream = file.createReadStream();
    response.on('close', () => {
      if (!response.writableEnded) stream.destroy();
    });

    try {
      for await (const chunk of stream) {
        if (!response.write(chunk)) {
          await Promise.race([
            once(response, 'drain'),
            once(response, 'close').then(() => {
              throw new Error('Client disconnected before the APK response finished.');
            }),
          ]);
        }
      }
      const finished = new Promise((resolve, reject) => {
        const onFinish = () => {
          cleanup();
          resolve();
        };
        const onClose = () => {
          cleanup();
          reject(new Error('Client disconnected before the APK response finished.'));
        };
        const cleanup = () => {
          response.off('finish', onFinish);
          response.off('close', onClose);
        };
        response.once('finish', onFinish);
        response.once('close', onClose);
      });
      response.end();
      await finished;
      const eventRef = db.collection('appDownloadRequests').doc();
      await db.runTransaction(async (transaction) => {
        const latestRelease = await transaction.get(releaseRef);
        if (latestRelease.exists) {
          transaction.update(releaseRef, {
            downloadCount: FieldValue.increment(1),
            lastDownloadedAt: FieldValue.serverTimestamp(),
          });
        }
        transaction.create(eventRef, {
          releaseId,
          versionName: release.versionName,
          status: 'complete',
          requestedAt: FieldValue.serverTimestamp(),
        });
      });
      console.info(`Completed APK download for release ${releaseId}.`);
    } catch (error) {
      console.error(`APK download failed for release ${releaseId}.`, error);
      if (!response.headersSent) response.status(502).send('The APK download failed. Please try again.');
      else if (!response.writableEnded) response.destroy();
    }
  }
);
