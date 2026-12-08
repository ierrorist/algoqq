import {
  Award,
  BookOpen,
  Bug,
  CheckCircle2,
  Cpu,
  Lock,
  Repeat,
  Rocket,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { ACHIEVEMENTS, computePlayerLevel } from '../data/campaignData';
import { useLanguage } from '../i18n/LanguageContext';
import type { StudentProfile } from '../types';

interface AchievementsPageProps {
  student: StudentProfile;
}

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Rocket,
  Cpu,
  Repeat,
  Bug,
  Zap,
  Sparkles,
  BookOpen,
  Trophy,
};

export function AchievementsPage({ student }: AchievementsPageProps) {
  const { t, getBadgeText } = useLanguage();
  const lvlInfo = computePlayerLevel(student.xp);
  const earnedCount = student.achievements.length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="bg-[#0d1426] border border-slate-800 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-6">
        <div>
          <p className="text-xs font-semibold text-amber-300 mb-1">{t.achievementsKicker}</p>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-white">
            {t.achievementsTitle}
          </h1>
        </div>

        <div className="bg-[#080d1a] border border-slate-800 rounded-xl px-5 py-4 min-w-[240px]">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-cyan-300 font-semibold">
              Level {lvlInfo.level} · {lvlInfo.title}
            </span>
            <span className="font-mono text-slate-400 tabular-nums">{student.xp} XP</span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-900 overflow-hidden mb-1.5">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 to-violet-400"
              style={{ width: `${(lvlInfo.currentXp / lvlInfo.nextLevelXp) * 100}%` }}
            />
          </div>
          <p className="text-[11px] font-mono text-slate-500">
            {lvlInfo.nextLevelXp - lvlInfo.currentXp} XP until Level {lvlInfo.level + 1} · {earnedCount}/{ACHIEVEMENTS.length} Badges
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {ACHIEVEMENTS.map((badge) => {
          const unlocked = student.achievements.includes(badge.id);
          const IconComp = ICONS[badge.iconName] || Award;
          const bt = getBadgeText(badge.id);
          return (
            <div
              key={badge.id}
              className={`p-5 rounded-2xl border flex flex-col justify-between transition-colors ${
                unlocked
                  ? 'bg-[#0f1930] border-cyan-500/45'
                  : 'bg-[#0a1020] border-slate-800/80 opacity-65'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                      unlocked
                        ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/35'
                        : 'bg-slate-900 text-slate-500 border border-slate-800'
                    }`}
                  >
                    <IconComp className="w-5 h-5" />
                  </div>
                  {unlocked ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <Lock className="w-4 h-4 text-slate-600" />
                  )}
                </div>

                <h2 className="text-base font-bold font-display text-white mb-1">{bt.title}</h2>
                <p className="text-xs text-slate-400 leading-relaxed mb-4">{bt.description}</p>
              </div>

              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs font-mono">
                <span className={unlocked ? 'text-emerald-300' : 'text-slate-500'}>
                  {unlocked ? 'Unlocked' : 'Locked'}
                </span>
                <span className="text-amber-300">+{badge.xpBonus} XP</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
