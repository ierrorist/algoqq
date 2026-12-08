# Algorithm Quest Security Specification

## 1. Data Invariants
1. **PII Isolation**: Private student profiles (`/students/{studentId}`) contain email and fullName and are strictly readable only by the owning student or a verified teacher (`isTeacher()`). Public leaderboard entries (`/leaderboard/{studentId}`) strictly exclude all PII fields.
2. **Role Integrity**: Students cannot self-assign `role: "teacher"`, cannot create `/admins/{uid}`, and cannot modify teacher-only override fields (`unlockedOverride`, `lockedOverride`, `role`).
3. **Backend Calendar Unlock Enforcement**: A student cannot create or update `/levelResults/{resultId}` for a level `L` if `L` is in `lockedOverride` or if `request.time` is earlier than `campaign.startTimestamp + (L - 1) days` (unless `L` is explicitly in `unlockedOverride`).
4. **High Score Preservation**: Updating a `/levelResults/{resultId}` as a student must never reduce `bestScore` (`incoming().bestScore >= existing().bestScore`).
5. **Terminal State Locking on Mission Logs**: Once a `/missionLogs/{logId}` has `status == "submitted"` and `allowEdit == false`, students are strictly denied updates until a teacher explicitly sets `allowEdit = true`.
6. **Temporal & Schema Integrity**: Every document enforces exact key allowlists (`hasAll` / `hasOnly`), string `.size()` bounds, integer range checks, regex ID validation (`isValidId`), and server timestamps (`request.time`).

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Self-Escalation to Teacher**: Student creates `/students/{uid}` with `role: "teacher"`.
2. **Ghost Field Shadow Write**: Student updates `/students/{uid}` injecting `{ "isVerified": true }`.
3. **Spoofed Admin Email (Unverified)**: Attacker with `email: "sainaadiban78@gmail.com"` and `email_verified: false` tries to read `/students`.
4. **Cross-Student PII Read**: Student A calls `get` on `/students/studentB`.
5. **Unauthenticated Leaderboard Scrape**: Signed-out client calls `list` on `/leaderboard`.
6. **Student Self-Unlock Override**: Student updates `/students/{uid}` adding `[2,3,4,5,6,7]` to `unlockedOverride`.
7. **Early Level Completion Bypass**: Student creates `/levelResults/{uid}_level_5` on Day 1 without teacher override.
8. **Score Inflation Attack**: Student writes `score: 99999` or `bestScore: 5000` into `/levelResults/{uid}_level_1`.
9. **High Score Downgrade Attack**: Student updates `/levelResults/{uid}_level_1` lowering `bestScore` from `900` to `400`.
10. **Submitted Mission Log Tampering**: Student updates `/missionLogs/{uid}_day_1` where `status == "submitted"` and `allowEdit == false`.
11. **Student Forging Teacher Note**: Student updates `/missionLogs/{uid}_day_1` modifying `teacherNote` or `allowEdit: true`.
12. **Resource Poisoning / Oversized ID**: Client writes document with 500-character ID or 50KB `accomplished` string.
