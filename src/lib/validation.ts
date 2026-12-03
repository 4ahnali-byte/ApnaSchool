/**
 * Validation limits and sanitizers synchronized directly with firebase-blueprint.json
 * and firestore.rules to guarantee every outgoing payload fits blueprint boundaries.
 */

export const BLUEPRINT_LIMITS = {
  ID_MAX: 128,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  MEMBER_CODE_PATTERN: /^(PRI|TCH|STD|PRT)-[0-9]{3,6}$/,
  DATE_PATTERN: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  SCHOOL_NAME_MIN: 2,
  SCHOOL_NAME_MAX: 140,
  CITY_MIN: 2,
  CITY_MAX: 80,
  CODE_MAX: 32,
  USER_NAME_MIN: 2,
  USER_NAME_MAX: 100,
  EMAIL_MAX: 160,
  PHONE_MAX: 32,
  SUBJECT_MAX: 80,
  CLASS_NAME_MAX: 64,
  ROLL_MAX: 32,
  ROOM_MAX: 48,
  TITLE_MIN: 2,
  TITLE_MAX: 160,
  DESCRIPTION_MAX: 2000,
  NOTICE_BODY_MAX: 2000,
  REMARKS_MAX: 400,
  MESSAGE_MAX: 1000,
  REASON_MAX: 400,
  ATT_ASSIGNED_CLASSES_MAX: 15,
  TEACHER_UIDS_MAX: 15,
  PARENT_UIDS_MAX: 4,
  FEED_ITEMS_MAX: 60,
  MAX_FEE_AMOUNT: 1000000,
  MAX_EXAM_MARKS: 1000,
} as const;

export function sanitizeString(raw: string | undefined | null, maxLen: number): string {
  if (!raw) return '';
  return raw.trim().slice(0, maxLen);
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '-');
  return cleaned.slice(0, BLUEPRINT_LIMITS.ID_MAX);
}

export function isValidEmailFormat(email: string): boolean {
  const trimmed = email.trim();
  return trimmed.length >= 3 && trimmed.length <= BLUEPRINT_LIMITS.EMAIL_MAX && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}
