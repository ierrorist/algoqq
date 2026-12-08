export type AvatarId = 'byte' | 'nova' | 'orbit' | 'quasar' | 'pulse' | 'vega';
export type UserRole = 'student' | 'teacher';
export type MoodType = 'excited' | 'proud' | 'curious' | 'challenged' | 'focused' | '';
export type AppView =
  | 'landing'
  | 'auth'
  | 'map'
  | 'game'
  | 'profile'
  | 'scoreboard'
  | 'mission-log'
  | 'achievements'
  | 'teacher'
  | 'victory';

export interface CampaignConfig {
  startDate: string; // YYYY-MM-DD
  startTimestampMs: number;
  campaignTitle: string;
  updatedBy: string;
}

export interface StudentProfile {
  uid: string;
  nickname: string;
  fullName: string;
  email: string;
  avatarId: AvatarId;
  role: UserRole;
  xp: number;
  playerLevel: number;
  totalScore: number;
  completedLevels: number[];
  bestScores: Record<string, number>;
  unlockedOverride: number[];
  lockedOverride: number[];
  achievements: string[];
  createdAtMs: number;
  updatedAtMs: number;
}

export interface LeaderboardEntry {
  uid: string;
  nickname: string;
  avatarId: AvatarId;
  totalScore: number;
  completedCount: number;
  playerLevel: number;
  isPublic: boolean;
  updatedAtMs: number;
}

export interface ScoreBreakdown {
  completionScore: number;
  efficiencyBonus: number;
  noHintBonus: number;
  perfectBonus: number;
  totalScore: number;
  xpEarned: number;
  rank: string;
}

export interface LevelResult {
  id: string;
  studentId: string;
  level: number;
  score: number;
  bestScore: number;
  completionScore: number;
  efficiencyBonus: number;
  noHintBonus: number;
  perfectBonus: number;
  attempts: number;
  hintsUsed: number;
  timeSeconds: number;
  completed: boolean;
  updatedAtMs: number;
}

export interface MissionLog {
  id: string;
  studentId: string;
  studentNickname: string;
  dayNumber: number;
  dateStr: string;
  accomplished: string;
  challenging: string;
  strategy: string;
  learned: string;
  bugsAndFixes: string;
  selfRating: number;
  mood: MoodType;
  status: 'draft' | 'submitted';
  allowEdit: boolean;
  teacherNote: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface LevelUnlockStatus {
  level: number;
  unlocked: boolean;
  unlockAtMs: number;
  remainingMs: number;
  reason: 'calendar' | 'teacher_unlocked' | 'teacher_locked' | 'prereq_missing' | 'future_day';
  missingPrereqLevel?: number | null;
}

export interface LevelMeta {
  level: number;
  dayLabel: string;
  title: string;
  sectorName: string;
  topic: string;
  shortDesc: string;
  storyBrief: string;
  accentHex: string;
  targetTimeSec: number;
  mapCoords: { x: number; y: number };
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  xpBonus: number;
  category: 'mission' | 'mastery' | 'speed' | 'reflection';
  iconName: string;
}

export interface GameCompletionPayload {
  level: number;
  attempts: number;
  hintsUsed: number;
  timeSeconds: number;
  efficiencyRatio: number; // 0..1
  perfectBonusEarned: boolean;
  bonusCompleted: boolean;
  solutionProof: Record<string, unknown> & { verified: true };
}
