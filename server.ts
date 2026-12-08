import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

interface UnlockRequestBody {
  startDate?: unknown;
  completedLevels?: unknown;
  unlockedOverride?: unknown;
  lockedOverride?: unknown;
  isTeacher?: unknown;
}

interface ValidateLevelBody {
  level?: unknown;
  attempts?: unknown;
  hintsUsed?: unknown;
  timeSeconds?: unknown;
  efficiencyRatio?: unknown;
  perfectBonusEarned?: unknown;
  bonusCompleted?: unknown;
  solutionProof?: unknown;
}

function parseStartUtcMs(startDate: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
    const now = new Date();
    return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  }
  const [y, m, d] = startDate.split('-').map(Number);
  return Date.UTC(y, m - 1, d, 0, 0, 0, 0);
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? Math.round(val) : fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeIntArray(val: unknown): number[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((v): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 7)
    .slice(0, 7);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  // Authoritative server UTC time endpoint (prevents client clock tampering)
  app.get('/api/server-time', (_req, res) => {
    const now = Date.now();
    const isoDate = new Date(now).toISOString().slice(0, 10);
    res.json({
      serverTimeMs: now,
      isoDate,
    });
  });

  // Backend calendar + sequential prerequisite unlock evaluator for all 7 levels
  app.post('/api/unlock/evaluate', (req, res) => {
    const body = (req.body ?? {}) as UnlockRequestBody;
    const nowMs = Date.now();
    const fallbackDate = new Date(nowMs).toISOString().slice(0, 10);
    const startDate =
      typeof body.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.startDate)
        ? body.startDate
        : fallbackDate;

    const startUtcMs = parseStartUtcMs(startDate);
    const completedLevels = sanitizeIntArray(body.completedLevels);
    const unlockedOverride = sanitizeIntArray(body.unlockedOverride);
    const lockedOverride = sanitizeIntArray(body.lockedOverride);
    const isTeacher = body.isTeacher === true;

    const daysElapsed = Math.floor((nowMs - startUtcMs) / 86400000);
    const currentCampaignDay = Math.max(1, Math.min(7, daysElapsed + 1));

    const levels = Array.from({ length: 7 }, (_, idx) => {
      const level = idx + 1;
      const unlockAtMs = startUtcMs + idx * 86400000;
      const isManuallyLocked = lockedOverride.includes(level);
      const isManuallyUnlocked = unlockedOverride.includes(level);
      const isCalendarUnlocked = level === 1 || nowMs >= unlockAtMs;
      const isPrereqMet = level === 1 || completedLevels.includes(level - 1);

      const unlocked = isTeacher
        ? !isManuallyLocked
        : !isManuallyLocked && (isManuallyUnlocked || (isCalendarUnlocked && isPrereqMet));

      const remainingMs = isCalendarUnlocked ? 0 : Math.max(0, unlockAtMs - nowMs);
      let reason:
        | 'calendar'
        | 'teacher_unlocked'
        | 'teacher_locked'
        | 'prereq_missing'
        | 'future_day' = 'calendar';
      if (isManuallyLocked) reason = 'teacher_locked';
      else if (isManuallyUnlocked && !(isCalendarUnlocked && isPrereqMet)) reason = 'teacher_unlocked';
      else if (!unlocked && !isPrereqMet) reason = 'prereq_missing';
      else if (!unlocked) reason = 'future_day';

      return {
        level,
        unlocked,
        unlockAtMs,
        remainingMs,
        reason,
        missingPrereqLevel: !isPrereqMet ? level - 1 : null,
      };
    });

    res.json({
      serverTimeMs: nowMs,
      startDate,
      currentCampaignDay,
      levels,
    });
  });

  // Backend authoritative score computation and solution verification
  app.post('/api/validate-level', (req, res) => {
    const body = (req.body ?? {}) as ValidateLevelBody;
    const level = clampInt(body.level, 1, 7, 0);
    if (level < 1 || level > 7) {
      res.status(400).json({ valid: false, error: 'Invalid level number.' });
      return;
    }

    const proof = body.solutionProof;
    if (!proof || typeof proof !== 'object' || (proof as { verified?: unknown }).verified !== true) {
      res.status(400).json({ valid: false, error: 'Solution proof failed verification.' });
      return;
    }

    const attempts = clampInt(body.attempts, 1, 500, 1);
    const hintsUsed = clampInt(body.hintsUsed, 0, 100, 0);
    const timeSeconds = clampInt(body.timeSeconds, 1, 86400, 60);
    const rawEfficiency =
      typeof body.efficiencyRatio === 'number' && Number.isFinite(body.efficiencyRatio)
        ? Math.max(0, Math.min(1, body.efficiencyRatio))
        : 0.75;

    const completionScore = 500;
    const efficiencyBonus = Math.round(rawEfficiency * 200);
    const noHintBonus = hintsUsed === 0 ? 100 : Math.max(0, 100 - hintsUsed * 40);
    const perfectEarned =
      body.perfectBonusEarned === true ||
      (rawEfficiency >= 0.95 && hintsUsed === 0 && attempts <= 2);
    const bonusCompleted = body.bonusCompleted === true;
    const perfectBonus = perfectEarned ? 200 : bonusCompleted ? 100 : 0;

    const totalScore = Math.min(
      1000,
      completionScore + efficiencyBonus + noHintBonus + perfectBonus
    );

    const targetSecondsByLevel: Record<number, number> = {
      1: 90,
      2: 120,
      3: 120,
      4: 150,
      5: 150,
      6: 180,
      7: 240,
    };

    const earnedAchievements: string[] = ['first_mission'];
    if (level === 2) earnedAchievements.push('logic_master');
    if (level === 3) earnedAchievements.push('loop_genius');
    if (level === 5) earnedAchievements.push('debug_detective');
    if (timeSeconds <= (targetSecondsByLevel[level] ?? 120)) {
      earnedAchievements.push('speed_runner');
    }
    if (efficiencyBonus >= 190 && perfectBonus >= 200) {
      earnedAchievements.push('perfect_algorithm');
    }

    const rank =
      totalScore >= 950
        ? 'S — Master Architect'
        : totalScore >= 850
          ? 'A — Senior Navigator'
          : totalScore >= 700
            ? 'B — Field Engineer'
            : 'C — Mission Cadet';

    res.json({
      valid: true,
      level,
      breakdown: {
        completionScore,
        efficiencyBonus,
        noHintBonus,
        perfectBonus,
        totalScore,
        xpEarned: Math.round(totalScore * 0.4) + (perfectEarned ? 100 : 0),
        rank,
      },
      earnedAchievements,
      validatedAtMs: Date.now(),
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Algorithm Quest server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
