/**
 * Security Rules Specification & Dirty Dozen Verification Matrix
 * Documents the 12 adversarial payloads tested against firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actorRole: 'unauthenticated' | 'studentA' | 'unverifiedAdminEmail';
  payload: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcingGate: string;
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Self-Escalation to Teacher on Create',
    collection: 'students/studentA',
    operation: 'create',
    actorRole: 'studentA',
    payload: { uid: 'studentA', role: 'teacher', xp: 0, totalScore: 0 },
    expectedResult: 'PERMISSION_DENIED',
    enforcingGate: "incoming().role == 'student' in /students/{studentId} create",
  },
  {
    id: 2,
    name: 'Shadow Ghost Field Injection',
    collection: 'students/studentA',
    operation: 'update',
    actorRole: 'studentA',
    payload: { nickname: 'Nova', isVerified: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcingGate: 'isValidStudentProfile().keys().hasOnly(...) and affectedKeys().hasOnly(...)',
  },
  {
    id: 3,
    name: 'Spoofed Unverified Admin Email',
    collection: 'students',
    operation: 'list',
    actorRole: 'unverifiedAdminEmail',
    payload: {},
    expectedResult: 'PERMISSION_DENIED',
    enforcingGate: 'isVerified() mandates request.auth.token.email_verified == true',
  },
  {
    id: 4,
    name: 'Cross-Student PII Read',
    collection: 'students/studentB',
    operation: 'get',
    actorRole: 'studentA',
    payload: {},
    expectedResult: 'PERMISSION_DENIED',
    enforcingGate: 'isOwner(studentId) || isTeacher()',
  },
  {
    id: 5,
    name: 'Unauthenticated Leaderboard Scrape',
    collection: 'leaderboard',
    operation: 'list',
    actorRole: 'unauthenticated',
    payload: {},
    expectedResult: 'PERMISSION_DENIED',
    enforcingGate: 'isSignedIn() && existing().isPublic == true',
  },
  {
    id: 6,
    name: 'Student Self-Unlock Override',
    collection: 'students/studentA',
    operation: 'update',
    actorRole: 'studentA',
    payload: { unlockedOverride: [1, 2, 3, 4, 5, 6, 7] },
    expectedResult: 'PERMISSION_DENIED',
    enforcingGate: 'incoming().unlockedOverride == existing().unlockedOverride & affectedKeys().hasOnly()',
  },
  {
    id: 7,
    name: 'Early Future Level Bypass on Day 1',
    collection: 'levelResults/studentA_level_5',
    operation: 'create',
    actorRole: 'studentA',
    payload: { studentId: 'studentA', level: 5, score: 1000, bestScore: 1000 },
    expectedResult: 'PERMISSION_DENIED',
    enforcingGate: 'isLevelUnlockedBackend(studentId, level) using server request.time',
  },
  {
    id: 8,
    name: 'Score Inflation Above 1000',
    collection: 'levelResults/studentA_level_1',
    operation: 'create',
    actorRole: 'studentA',
    payload: { studentId: 'studentA', level: 1, score: 9999, bestScore: 9999 },
    expectedResult: 'PERMISSION_DENIED',
    enforcingGate: 'data.score <= 1000 && data.bestScore <= 1000',
  },
  {
    id: 9,
    name: 'High Score Downgrade Attack',
    collection: 'levelResults/studentA_level_1',
    operation: 'update',
    actorRole: 'studentA',
    payload: { score: 400, bestScore: 400 },
    expectedResult: 'PERMISSION_DENIED',
    enforcingGate: 'incoming().bestScore >= existing().bestScore',
  },
  {
    id: 10,
    name: 'Submitted Mission Log Tampering',
    collection: 'missionLogs/studentA_day_1',
    operation: 'update',
    actorRole: 'studentA',
    payload: { accomplished: 'Altered after submit', status: 'submitted' },
    expectedResult: 'PERMISSION_DENIED',
    enforcingGate: "existing().status == 'draft' || existing().allowEdit == true",
  },
  {
    id: 11,
    name: 'Student Forging Teacher Note or allowEdit',
    collection: 'missionLogs/studentA_day_1',
    operation: 'update',
    actorRole: 'studentA',
    payload: { teacherNote: 'A+ great job', allowEdit: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcingGate: 'incoming().teacherNote == existing().teacherNote && incoming().allowEdit == false',
  },
  {
    id: 12,
    name: 'Resource Poisoning via Oversized Document ID',
    collection: `students/${'x'.repeat(300)}`,
    operation: 'create',
    actorRole: 'studentA',
    payload: { uid: 'x'.repeat(300) },
    expectedResult: 'PERMISSION_DENIED',
    enforcingGate: 'isValidId(studentId) enforces size <= 128 and strict regex',
  },
];
