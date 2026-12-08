import { Medal, Trophy } from 'lucide-react';
import { LEVELS } from '../data/campaignData';
import { useLanguage } from '../i18n/LanguageContext';
import type { LeaderboardEntry, LevelResult, StudentProfile } from '../types';
import { AvatarBadge } from './AvatarBadge';

interface ScoreboardPageProps {
  student: StudentProfile;
  levelResults: LevelResult[];
  leaderboard: LeaderboardEntry[];
  onPlayLevel: (level: number) => void;
}

function getRankLabel(score: number): string {
  if (score === 0) return 'Not Cleared';
  if (score >= 950) return 'S · Master';
  if (score >= 850) return 'A · Senior';
  if (score >= 700) return 'B · Engineer';
  return 'C · Cadet';
}

export function ScoreboardPage({
  student,
  levelResults,
  leaderboard,
}: ScoreboardPageProps) {
  const { t, getLevelText } = useLanguage();
  const myGlobalIndex = leaderboard.findIndex((e) => e.uid === student.uid);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-cyan-300 mb-1">{t.scoreboardKicker}</p>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-white">
            {t.scoreboardTitle}
          </h1>
        </div>
        <div className="flex items-center gap-6 font-mono tabular-nums text-sm">
          <div>
            <span className="text-slate-400 font-sans text-xs block">{t.campaignScore}</span>
            <strong className="text-xl text-white">{student.totalScore} / 7000</strong>
          </div>
          {myGlobalIndex >= 0 && (
            <div>
              <span className="text-slate-400 font-sans text-xs block">Rank</span>
              <strong className="text-xl text-cyan-300">#{myGlobalIndex + 1}</strong>
            </div>
          )}
        </div>
      </div>

      {/* Personal 7-Level High Scores */}
      <section className="bg-[#0d1426] border border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-bold font-display text-white flex items-center gap-2">
            <Medal className="w-4 h-4 text-amber-400" />
            {t.personalScores}
          </h2>
          <span className="text-xs text-slate-400">{t.maxPts}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="py-3 px-6 font-medium">Day &amp; Mission</th>
                <th className="py-3 px-4 font-medium">Topic</th>
                <th className="py-3 px-4 font-medium text-right">Best Score</th>
                <th className="py-3 px-4 font-medium">Rank</th>
                <th className="py-3 px-4 font-medium text-right">Best Time</th>
                <th className="py-3 px-6 font-medium text-right">Hints</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {LEVELS.map((lvl) => {
                const lt = getLevelText(lvl.level);
                const best = student.bestScores[String(lvl.level)] || 0;
                const res = levelResults.find((r) => r.level === lvl.level);
                return (
                  <tr key={lvl.level} className="hover:bg-slate-900/40 transition-colors">
                    <td className="py-3.5 px-6">
                      <span className="font-mono text-xs text-cyan-300 me-2">{lt.dayLabel}</span>
                      <span className="font-semibold text-white">{lt.title}</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">{lt.topic}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-white">
                      {best > 0 ? `${best} / 1000` : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-slate-300">
                      {getRankLabel(best)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-300">
                      {res ? `${res.timeSeconds}s` : '—'}
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono tabular-nums text-slate-400">
                      {res ? res.hintsUsed : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Global Leaderboard (Zero PII) */}
      <section className="bg-[#0d1426] border border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-bold font-display text-white flex items-center gap-2">
            <Trophy className="w-4 h-4 text-cyan-400" />
            {t.globalLeaderboard}
          </h2>
          <span className="text-xs text-slate-400">
            Privacy protected · Only public nicknames and scores are shown
          </span>
        </div>

        {leaderboard.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            Complete your first mission to appear on the leaderboard!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="py-3 px-6 font-medium">Rank</th>
                  <th className="py-3 px-4 font-medium">Explorer</th>
                  <th className="py-3 px-4 font-medium text-right">Missions Cleared</th>
                  <th className="py-3 px-4 font-medium text-right">Explorer Level</th>
                  <th className="py-3 px-6 font-medium text-right">Total Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {leaderboard.map((entry, idx) => {
                  const isMe = entry.uid === student.uid;
                  return (
                    <tr
                      key={entry.uid}
                      className={isMe ? 'bg-cyan-500/10' : 'hover:bg-slate-900/40'}
                    >
                      <td className="py-3.5 px-6 font-mono font-bold tabular-nums text-slate-200">
                        #{idx + 1}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <AvatarBadge avatarId={entry.avatarId} size="sm" />
                          <span className="font-semibold text-white">
                            {entry.nickname}
                            {isMe && <span className="text-xs text-cyan-300 ml-2">(You)</span>}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-300">
                        {entry.completedCount} / 7
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-violet-300">
                        Lv. {entry.playerLevel}
                      </td>
                      <td className="py-3.5 px-6 text-right font-mono tabular-nums font-bold text-cyan-300">
                        {entry.totalScore}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
