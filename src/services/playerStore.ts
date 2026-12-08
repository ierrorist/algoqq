import { ACHIEVEMENTS, computePlayerLevel } from '../data/campaignData';
import type {
  AvatarId,
  GameCompletionPayload,
  LeaderboardEntry,
  LevelResult,
  LevelUnlockStatus,
  ScoreBreakdown,
  StudentProfile,
} from '../types';

const STORAGE_KEY = 'algorithm_quest_real_store_v1';

interface LocalStoreState {
  activePlayerId: string | null;
  players: Record<string, StudentProfile>;
  results: Record<string, LevelResult>;
}

function loadStore(): LocalStoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalStoreState;
      if (parsed && typeof parsed.players === 'object') {
        return {
          activePlayerId: parsed.activePlayerId ?? null,
          players: parsed.players ?? {},
          results: parsed.results ?? {},
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { activePlayerId: null, players: {}, results: {} };
}

function saveStore(state: LocalStoreState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function computeSequentialUnlocks(completedLevels: number[]): LevelUnlockStatus[] {
  const now = Date.now();
  return [1, 2, 3, 4, 5, 6, 7].map((level) => {
    const isPrereqMet = level === 1 || completedLevels.includes(level - 1);
    return {
      level,
      unlocked: isPrereqMet,
      unlockAtMs: now,
      remainingMs: 0,
      reason: isPrereqMet ? 'calendar' : 'prereq_missing',
      missingPrereqLevel: isPrereqMet ? null : level - 1,
    };
  });
}

export function computeScoreLocal(payload: GameCompletionPayload): {
  breakdown: ScoreBreakdown;
  earnedAchievements: string[];
} {
  const completionScore = 500;
  const eff = Math.max(0, Math.min(1, payload.efficiencyRatio));
  const efficiencyBonus = Math.round(eff * 200);
  const noHintBonus =
    payload.hintsUsed === 0 ? 100 : payload.hintsUsed === 1 ? 50 : 0;
  const perfectBonus = payload.perfectBonusEarned
    ? 200
    : payload.bonusCompleted
      ? 100
      : 0;
  const totalScore = Math.min(
    1000,
    completionScore + efficiencyBonus + noHintBonus + perfectBonus
  );
  const xpEarned = Math.round(totalScore * 0.45) + 50;

  let rank = 'Explorer';
  if (totalScore >= 950) rank = 'Grand Architect';
  else if (totalScore >= 850) rank = 'Master Coder';
  else if (totalScore >= 720) rank = 'Logic Specialist';
  else if (totalScore >= 600) rank = 'Pathfinder';

  const earnedAchievements: string[] = ['first_mission'];
  if (payload.level === 2) earnedAchievements.push('logic_master');
  if (payload.level === 3) earnedAchievements.push('parabox_explorer');
  if (payload.level === 4) earnedAchievements.push('loop_genius');
  if (payload.level === 5) earnedAchievements.push('circuit_engineer');
  if (payload.level === 6) earnedAchievements.push('debug_detective');
  if (payload.level === 7) earnedAchievements.push('seven_day_champion');
  if (payload.timeSeconds <= 150) earnedAchievements.push('speed_runner');
  if (totalScore >= 920) earnedAchievements.push('perfect_algorithm');

  return {
    breakdown: {
      completionScore,
      efficiencyBonus,
      noHintBonus,
      perfectBonus,
      totalScore,
      xpEarned,
      rank,
    },
    earnedAchievements,
  };
}

export const playerStore = {
  getActivePlayer(): StudentProfile | null {
    const state = loadStore();
    if (!state.activePlayerId) return null;
    return state.players[state.activePlayerId] ?? null;
  },

  listSavedPlayers(): StudentProfile[] {
    const state = loadStore();
    return Object.values(state.players).sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  },

  createPlayer(name: string, avatarId: AvatarId): StudentProfile {
    const trimmed = name.trim();
    const state = loadStore();
    const now = Date.now();
    const uid = `player_${now}_${Math.random().toString(36).slice(2, 7)}`;

    const profile: StudentProfile = {
      uid,
      nickname: trimmed,
      fullName: trimmed,
      email: '',
      avatarId,
      role: 'student',
      xp: 0,
      playerLevel: 1,
      totalScore: 0,
      completedLevels: [],
      bestScores: {},
      unlockedOverride: [],
      lockedOverride: [],
      achievements: [],
      createdAtMs: now,
      updatedAtMs: now,
    };

    state.players[uid] = profile;
    state.activePlayerId = uid;
    saveStore(state);
    return profile;
  },

  selectPlayer(uid: string): StudentProfile | null {
    const state = loadStore();
    const profile = state.players[uid];
    if (!profile) return null;
    state.activePlayerId = uid;
    saveStore(state);
    return profile;
  },

  clearActivePlayer(): void {
    const state = loadStore();
    state.activePlayerId = null;
    saveStore(state);
  },

  updatePlayerIdentity(uid: string, name: string, avatarId: AvatarId): StudentProfile {
    const state = loadStore();
    const existing = state.players[uid];
    if (!existing) throw new Error('Player not found.');
    const trimmed = name.trim() || existing.fullName;
    const updated: StudentProfile = {
      ...existing,
      nickname: trimmed,
      fullName: trimmed,
      avatarId,
      updatedAtMs: Date.now(),
    };
    state.players[uid] = updated;
    saveStore(state);
    return updated;
  },

  getPlayerResults(uid: string): LevelResult[] {
    const state = loadStore();
    return Object.values(state.results)
      .filter((r) => r.studentId === uid)
      .sort((a, b) => a.level - b.level);
  },

  getLeaderboard(): LeaderboardEntry[] {
    const state = loadStore();
    return Object.values(state.players)
      .map((p) => ({
        uid: p.uid,
        nickname: p.fullName,
        avatarId: p.avatarId,
        totalScore: p.totalScore,
        completedCount: p.completedLevels.length,
        playerLevel: p.playerLevel,
        isPublic: true,
        updatedAtMs: p.updatedAtMs,
      }))
      .sort((a, b) => b.totalScore - a.totalScore);
  },

  saveLevelCompletion(
    student: StudentProfile,
    payload: GameCompletionPayload
  ): {
    updatedStudent: StudentProfile;
    breakdown: ScoreBreakdown;
    leveledUp: boolean;
    newlyUnlockedBadges: string[];
  } {
    const state = loadStore();
    const { breakdown, earnedAchievements } = computeScoreLocal(payload);
    const now = Date.now();
    const levelKey = String(payload.level);
    const prevBest = student.bestScores[levelKey] ?? 0;
    const bestScore = Math.max(prevBest, breakdown.totalScore);

    const nextBestScores = { ...student.bestScores, [levelKey]: bestScore };
    const nextCompleted = Array.from(
      new Set([...student.completedLevels, payload.level])
    ).sort((a, b) => a - b);

    const existingBadges = new Set(student.achievements);
    const newlyUnlockedBadges: string[] = [];
    for (const badgeId of earnedAchievements) {
      if (!existingBadges.has(badgeId) && ACHIEVEMENTS.some((a) => a.id === badgeId)) {
        existingBadges.add(badgeId);
        newlyUnlockedBadges.push(badgeId);
      }
    }
    if (nextCompleted.length >= 7 && !existingBadges.has('seven_day_champion')) {
      existingBadges.add('seven_day_champion');
      newlyUnlockedBadges.push('seven_day_champion');
    }

    const badgeXp = newlyUnlockedBadges.reduce((acc, id) => {
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      return acc + (def?.xpBonus ?? 0);
    }, 0);

    const totalScore = Object.values(nextBestScores).reduce((sum, v) => sum + v, 0);
    const nextXp = student.xp + breakdown.xpEarned + badgeXp;
    const prevLevel = computePlayerLevel(student.xp).level;
    const nextLevel = computePlayerLevel(nextXp).level;

    const updatedStudent: StudentProfile = {
      ...student,
      xp: nextXp,
      playerLevel: nextLevel,
      totalScore,
      completedLevels: nextCompleted,
      bestScores: nextBestScores,
      achievements: Array.from(existingBadges),
      updatedAtMs: now,
    };

    const resultId = `${student.uid}_lvl_${payload.level}`;
    const prevResult = state.results[resultId];
    state.results[resultId] = {
      id: resultId,
      studentId: student.uid,
      level: payload.level,
      score: breakdown.totalScore,
      bestScore,
      completionScore: breakdown.completionScore,
      efficiencyBonus: breakdown.efficiencyBonus,
      noHintBonus: breakdown.noHintBonus,
      perfectBonus: breakdown.perfectBonus,
      attempts: (prevResult?.attempts ?? 0) + payload.attempts,
      hintsUsed: payload.hintsUsed,
      timeSeconds: payload.timeSeconds,
      completed: true,
      updatedAtMs: now,
    };

    state.players[student.uid] = updatedStudent;
    state.activePlayerId = student.uid;
    saveStore(state);

    return {
      updatedStudent,
      breakdown,
      leveledUp: nextLevel > prevLevel,
      newlyUnlockedBadges,
    };
  },
};
