/**
 * ApnaSchool Firestore & Auth Seed Script
 *
 * Usage (Node 20+ via tsx):
 *   SEED_SUPER_ADMIN_EMAIL="fazianali793@gmail.com" \
 *   SEED_SUPER_ADMIN_PASSWORD="YourSuperAdminPassword" \
 *   npx tsx scripts/seed.ts
 *
 * Optional:
 *   SEED_PRINCIPAL_PASSWORD / SEED_MEMBER_PASSWORD (defaults to generated strong passwords)
 */

import { initializeApp, deleteApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  doc,
  getFirestore,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

function readEnv(name: string, fallback = ''): string {
  const proc = (
    globalThis as { process?: { env?: Record<string, string | undefined> } }
  ).process;
  return proc?.env?.[name]?.trim() || fallback;
}

function exitWith(code: number): never {
  const proc = (globalThis as { process?: { exit?: (c: number) => never } }).process;
  if (proc?.exit) {
    return proc.exit(code);
  }
  throw new Error(`Process exited with code ${code}`);
}

function buildInternalEmail(userId: string, schoolCode: string): string {
  const local = userId.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
  const sub = schoolCode.trim().toLowerCase().replace(/[^a-z0-9-]/g, '') || 'campus';
  return `${local}@${sub}.apnaschool.app`;
}

async function provisionAccount(
  secondaryAppName: string,
  email: string,
  password: string,
  displayName: string
): Promise<string> {
  const secApp = initializeApp(firebaseConfig, secondaryAppName);
  const secAuth = getAuth(secApp);
  try {
    try {
      const cred = await createUserWithEmailAndPassword(secAuth, email, password);
      await updateProfile(cred.user, { displayName });
      return cred.user.uid;
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/email-already-in-use') {
        const existingCred = await signInWithEmailAndPassword(secAuth, email, password);
        return existingCred.user.uid;
      }
      throw err;
    }
  } finally {
    await signOut(secAuth).catch(() => {});
    await deleteApp(secApp).catch(() => {});
  }
}

async function runSeed() {
  const superAdminEmail = readEnv('SEED_SUPER_ADMIN_EMAIL', 'fazianali793@gmail.com');
  const superAdminPassword = readEnv('SEED_SUPER_ADMIN_PASSWORD');

  if (!superAdminPassword) {
    console.error(
      'Missing SEED_SUPER_ADMIN_PASSWORD env var.\n' +
        'Run: SEED_SUPER_ADMIN_EMAIL="fazianali793@gmail.com" SEED_SUPER_ADMIN_PASSWORD="..." npx tsx scripts/seed.ts'
    );
    exitWith(1);
  }

  const app = initializeApp(firebaseConfig, 'apnaschool-seed-primary');
  const auth = getAuth(app);
  const db = getFirestore(
    app,
    firebaseConfig.firestoreDatabaseId || '(default)'
  );

  console.log(`Signing in as Super Admin (${superAdminEmail})...`);
  const saCred = await signInWithEmailAndPassword(auth, superAdminEmail, superAdminPassword);
  const saUid = saCred.user.uid;
  const cleanSaEmail = superAdminEmail.trim().toLowerCase();
  const supCode =
    cleanSaEmail === 'adilzafar4166@gmail.com'
      ? 'SUP-002'
      : cleanSaEmail === 'fa7289480@gmail.com'
        ? 'SUP-003'
        : 'SUP-001';

  // Ensure Super Admin profile & authLookup exist
  await setDoc(
    doc(db, 'users', saUid),
    {
      uid: saUid,
      id: supCode,
      name: saCred.user.displayName || 'ApnaSchool Super Admin',
      role: 'SUPER_ADMIN',
      schoolId: 'PLATFORM',
      status: 'Active',
      active: true,
      mustChangePassword: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  await setDoc(doc(db, 'authLookup', supCode.toLowerCase()), {
    userId: supCode,
    authEmail: superAdminEmail,
    schoolId: 'PLATFORM',
    role: 'SUPER_ADMIN',
    active: true,
    updatedAt: serverTimestamp(),
  });

  await setDoc(doc(db, 'settings', 'global'), {
    academicYear: '2026 - 2027',
    supportEmail: 'support@apnaschool.edu',
    autoPrefixEnabled: true,
    updatedByUid: saUid,
    updatedAt: serverTimestamp(),
  });

  // 1. Seed Sample School
  const schoolId = 'SCH-LHR-01';
  const schoolCode = 'HRZN-LHR-01';
  const priId = 'PRI-0001';
  const priPassword = readEnv('SEED_PRINCIPAL_PASSWORD', 'ApnaPri@2026');
  const priEmail = buildInternalEmail(priId, schoolCode);

  console.log(`Creating Principal account (${priId})...`);
  const priUid = await provisionAccount(
    'apnaschool-seed-pri',
    priEmail,
    priPassword,
    'Dr. Nadeem Akram'
  );

  const saBatch = writeBatch(db);
  saBatch.set(doc(db, 'schools', schoolId), {
    id: schoolId,
    name: 'Horizon Model Academy',
    city: 'Lahore',
    code: schoolCode,
    ownerUid: saUid,
    principalUid: priUid,
    principalCode: priId,
    principalName: 'Dr. Nadeem Akram',
    plan: 'Campus Pro',
    studentCount: 1,
    teacherCount: 1,
    attendanceAvg: 100,
    status: 'Active',
    monthlyFee: 18000,
    billingStatus: 'Paid',
    joinedDate: new Date().toISOString().slice(0, 10),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  saBatch.set(doc(db, 'users', priUid), {
    uid: priUid,
    id: priId,
    name: 'Dr. Nadeem Akram',
    role: 'PRINCIPAL',
    schoolId,
    principalUid: priUid,
    status: 'Active',
    active: true,
    mustChangePassword: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  saBatch.set(doc(db, 'users', priUid, 'private', 'info'), {
    uid: priUid,
    email: priEmail,
    phone: '+92 300 4112233',
    schoolId,
    updatedAt: serverTimestamp(),
  });

  saBatch.set(doc(db, 'authLookup', priId.toLowerCase()), {
    userId: priId,
    authEmail: priEmail,
    schoolId,
    role: 'PRINCIPAL',
    active: true,
    updatedAt: serverTimestamp(),
  });

  saBatch.set(doc(db, 'schools', schoolId, 'inviteSecrets', priId), {
    memberCode: priId,
    schoolId,
    principalUid: priUid,
    activationCode: priPassword,
    role: 'PRINCIPAL',
    name: 'Dr. Nadeem Akram',
    updatedAt: serverTimestamp(),
  });

  await saBatch.commit();

  // 2. Sign in as Principal to provision Teacher, Student, Parent, Classes, Subjects, Timetable & Fees
  await signOut(auth);
  await signInWithEmailAndPassword(auth, priEmail, priPassword);

  const memberPass = readEnv('SEED_MEMBER_PASSWORD', 'ApnaUser@2026');
  const tchId = 'TCH-0001';
  const stdId = 'STD-0001';
  const prtId = 'PRT-0001';

  const tchEmail = buildInternalEmail(tchId, schoolCode);
  const stdEmail = buildInternalEmail(stdId, schoolCode);
  const prtEmail = buildInternalEmail(prtId, schoolCode);

  console.log('Creating Teacher, Student, and Parent accounts...');
  const tchUid = await provisionAccount('apnaschool-seed-tch', tchEmail, memberPass, 'Ms. Ayesha Tariq');
  const stdUid = await provisionAccount('apnaschool-seed-std', stdEmail, memberPass, 'Hamza Farooq');
  const prtUid = await provisionAccount('apnaschool-seed-prt', prtEmail, memberPass, 'Tariq Mahmood');

  const prBatch = writeBatch(db);

  // Teacher
  prBatch.set(doc(db, 'users', tchUid), {
    uid: tchUid,
    id: tchId,
    name: 'Ms. Ayesha Tariq',
    role: 'TEACHER',
    schoolId,
    principalUid: priUid,
    subject: 'Mathematics',
    assignedClasses: ['Class 10-A'],
    status: 'Active',
    active: true,
    mustChangePassword: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  prBatch.set(doc(db, 'users', tchUid, 'private', 'info'), {
    uid: tchUid,
    email: tchEmail,
    phone: '+92 321 5550101',
    schoolId,
    updatedAt: serverTimestamp(),
  });
  prBatch.set(doc(db, 'authLookup', tchId.toLowerCase()), {
    userId: tchId,
    authEmail: tchEmail,
    schoolId,
    role: 'TEACHER',
    active: true,
    updatedAt: serverTimestamp(),
  });
  prBatch.set(doc(db, 'schools', schoolId, 'inviteSecrets', tchId), {
    memberCode: tchId,
    schoolId,
    principalUid: priUid,
    activationCode: memberPass,
    role: 'TEACHER',
    name: 'Ms. Ayesha Tariq',
    updatedAt: serverTimestamp(),
  });
  prBatch.set(doc(db, 'teachers', tchId), {
    id: tchId,
    schoolId,
    principalUid: priUid,
    teacherUid: tchUid,
    memberCode: tchId,
    name: 'Ms. Ayesha Tariq',
    subject: 'Mathematics',
    assignedClasses: ['Class 10-A'],
    status: 'Active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Student
  prBatch.set(doc(db, 'users', stdUid), {
    uid: stdUid,
    id: stdId,
    name: 'Hamza Farooq',
    role: 'STUDENT',
    schoolId,
    principalUid: priUid,
    className: 'Class 10-A',
    rollNumber: '10A-01',
    attendancePercent: 100,
    status: 'Active',
    active: true,
    mustChangePassword: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  prBatch.set(doc(db, 'users', stdUid, 'private', 'info'), {
    uid: stdUid,
    email: stdEmail,
    schoolId,
    updatedAt: serverTimestamp(),
  });
  prBatch.set(doc(db, 'authLookup', stdId.toLowerCase()), {
    userId: stdId,
    authEmail: stdEmail,
    schoolId,
    role: 'STUDENT',
    active: true,
    updatedAt: serverTimestamp(),
  });
  prBatch.set(doc(db, 'schools', schoolId, 'inviteSecrets', stdId), {
    memberCode: stdId,
    schoolId,
    principalUid: priUid,
    activationCode: memberPass,
    role: 'STUDENT',
    name: 'Hamza Farooq',
    updatedAt: serverTimestamp(),
  });
  prBatch.set(doc(db, 'students', stdId), {
    id: stdId,
    schoolId,
    principalUid: priUid,
    studentUid: stdUid,
    teacherUids: [tchUid],
    parentUids: [prtUid],
    memberCode: stdId,
    name: 'Hamza Farooq',
    className: 'Class 10-A',
    rollNumber: '10A-01',
    attendancePercent: 100,
    status: 'Active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Parent
  prBatch.set(doc(db, 'users', prtUid), {
    uid: prtUid,
    id: prtId,
    name: 'Tariq Mahmood',
    role: 'PARENT',
    schoolId,
    principalUid: priUid,
    linkedStudentId: stdId,
    linkedStudentIds: [stdId],
    status: 'Active',
    active: true,
    mustChangePassword: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  prBatch.set(doc(db, 'users', prtUid, 'private', 'info'), {
    uid: prtUid,
    email: prtEmail,
    phone: '+92 333 9876543',
    schoolId,
    updatedAt: serverTimestamp(),
  });
  prBatch.set(doc(db, 'authLookup', prtId.toLowerCase()), {
    userId: prtId,
    authEmail: prtEmail,
    schoolId,
    role: 'PARENT',
    active: true,
    updatedAt: serverTimestamp(),
  });
  prBatch.set(doc(db, 'schools', schoolId, 'inviteSecrets', prtId), {
    memberCode: prtId,
    schoolId,
    principalUid: priUid,
    activationCode: memberPass,
    role: 'PARENT',
    name: 'Tariq Mahmood',
    updatedAt: serverTimestamp(),
  });
  prBatch.set(doc(db, 'parents', prtId), {
    id: prtId,
    schoolId,
    principalUid: priUid,
    parentUid: prtUid,
    memberCode: prtId,
    name: 'Tariq Mahmood',
    linkedStudentId: stdId,
    linkedStudentIds: [stdId],
    status: 'Active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Class, Subject, Timetable, Exam, Fee, Notice & Shared Feeds
  const clsDoc = {
    id: 'CLS-10A',
    schoolId,
    principalUid: priUid,
    name: 'Class 10-A',
    grade: '10',
    section: 'A',
    classTeacherId: tchId,
    classTeacherUid: tchUid,
    classTeacherName: 'Ms. Ayesha Tariq',
    room: 'Room 201',
    studentCount: 1,
    attendanceToday: 100,
  };
  const subDoc = {
    id: 'SUB-MATH-10A',
    schoolId,
    principalUid: priUid,
    name: 'Mathematics',
    code: 'MTH-10',
    className: 'Class 10-A',
    teacherId: tchId,
    teacherUid: tchUid,
    teacherName: 'Ms. Ayesha Tariq',
  };
  const slotDoc = {
    id: 'TT-MON-1',
    schoolId,
    principalUid: priUid,
    day: 'Mon' as const,
    period: 1,
    time: '08:30 - 09:15',
    className: 'Class 10-A',
    subject: 'Mathematics',
    teacherId: tchId,
    teacherUid: tchUid,
    teacherName: 'Ms. Ayesha Tariq',
    room: 'Room 201',
  };
  const examDoc = {
    id: 'EXM-MID-2026',
    schoolId,
    principalUid: priUid,
    name: 'Mid-Term 2026',
    className: 'Class 10-A',
    subject: 'Mathematics',
    examDate: new Date().toISOString().slice(0, 10),
    totalMarks: 100,
    status: 'Scheduled' as const,
    createdByUid: priUid,
  };
  const noticeDoc = {
    id: 'NOT-WELCOME-01',
    schoolId,
    principalUid: priUid,
    title: 'Welcome to Academic Session 2026-2027',
    body: 'Classes resume at 08:00 AM sharp. Parents and students can track daily attendance, homework, and fee challans directly on ApnaSchool.',
    audience: 'All' as const,
    authorUid: priUid,
    authorName: 'Dr. Nadeem Akram',
    authorRole: 'PRINCIPAL' as const,
    date: new Date().toISOString().slice(0, 10),
    priority: 'Important' as const,
  };

  prBatch.set(doc(db, 'classes', clsDoc.id), {
    ...clsDoc,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  prBatch.set(doc(db, 'subjects', subDoc.id), {
    ...subDoc,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  prBatch.set(doc(db, 'timetable', slotDoc.id), {
    ...slotDoc,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  prBatch.set(doc(db, 'exams', examDoc.id), {
    ...examDoc,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  prBatch.set(doc(db, 'announcements', noticeDoc.id), {
    ...noticeDoc,
    createdAt: serverTimestamp(),
  });

  const dueDate = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
  prBatch.set(doc(db, 'fees', 'FEE-SEED-01'), {
    id: 'FEE-SEED-01',
    schoolId,
    principalUid: priUid,
    invoiceNo: 'INV-2026-1001',
    studentId: stdId,
    studentUid: stdUid,
    parentUids: [prtUid],
    studentName: 'Hamza Farooq',
    className: 'Class 10-A',
    month: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    amount: 8500,
    dueDate,
    status: 'Pending',
    createdByUid: priUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Sync compact campus feeds read by Teacher, Student & Parent portals
  prBatch.set(doc(db, 'schools', schoolId, 'feeds', 'classes'), { items: [clsDoc], updatedAt: serverTimestamp() });
  prBatch.set(doc(db, 'schools', schoolId, 'feeds', 'subjects'), { items: [subDoc], updatedAt: serverTimestamp() });
  prBatch.set(doc(db, 'schools', schoolId, 'feeds', 'timetable'), { items: [slotDoc], updatedAt: serverTimestamp() });
  prBatch.set(doc(db, 'schools', schoolId, 'feeds', 'exams'), { items: [examDoc], updatedAt: serverTimestamp() });
  prBatch.set(doc(db, 'schools', schoolId, 'feeds', 'notices'), { items: [noticeDoc], updatedAt: serverTimestamp() });

  await prBatch.commit();
  await signOut(auth);
  await deleteApp(app).catch(() => {});

  console.log('\nSeed complete! Sample credentials:');
  console.log(`  School:    Horizon Model Academy (${schoolId}, code ${schoolCode})`);
  console.log(`  Principal: ${priId} / ${priPassword}`);
  console.log(`  Teacher:   ${tchId} / ${memberPass}`);
  console.log(`  Student:   ${stdId} / ${memberPass}`);
  console.log(`  Parent:    ${prtId} / ${memberPass}`);
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  exitWith(1);
});
