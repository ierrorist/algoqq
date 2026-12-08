import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { APP_IMAGES, computePlayerLevel, LEVELS } from '../data/campaignData';
import { useLanguage } from '../i18n/LanguageContext';
import { soundFx } from '../services/soundFx';
import type { LevelUnlockStatus, StudentProfile } from '../types';
import { AvatarBadge } from './AvatarBadge';

interface AdventureMapPageProps {
  student: StudentProfile;
  unlocks: LevelUnlockStatus[];
  onPlayLevel: (level: number) => void;
  onOpenVictory: () => void;
}

export function AdventureMapPage({
  student,
  unlocks,
  onPlayLevel,
  onOpenVictory,
}: AdventureMapPageProps) {
  const { t, getLevelText } = useLanguage();
  const [shakingLevel, setShakingLevel] = useState<number | null>(null);
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);

  const lvlInfo = computePlayerLevel(student.xp);
  const completedCount = student.completedLevels.length;
  const allComplete = completedCount >= 7;

  const getUnlock = (level: number): LevelUnlockStatus => {
    return (
      unlocks.find((u) => u.level === level) ?? {
        level,
        unlocked: level === 1,
        unlockAtMs: Date.now(),
        remainingMs: 0,
        reason: level === 1 ? 'calendar' : 'prereq_missing',
        missingPrereqLevel: level === 1 ? null : level - 1,
      }
    );
  };

  const handleNodeClick = (level: number) => {
    const status = getUnlock(level);
    if (!status.unlocked) {
      soundFx.error();
      setShakingLevel(level);
      window.setTimeout(() => setShakingLevel(null), 500);
      const prev = status.missingPrereqLevel ?? level - 1;
      const prevTitle = getLevelText(prev).title;
      setLockedNotice(
        t.lockedPrereqBanner
          .replace('{level}', String(level))
          .replace('{prev}', String(prev))
          .replace('{prevTitle}', prevTitle)
      );
      return;
    }
    soundFx.click();
    setLockedNotice(null);
    onPlayLevel(level);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Player Progress Header */}
      <div className="bg-[#0d1426] border border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <AvatarBadge avatarId={student.avatarId} size="lg" />
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="text-cyan-300 font-semibold">
                Lv. {lvlInfo.level} · {lvlInfo.title}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {t.progressLabel}: {completedCount} {t.of7}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold font-display text-white">
              {t.welcomeBack} {student.fullName}
            </h1>
            <div className="mt-2 flex items-center gap-3">
              <div className="w-40 h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-violet-400 transition-all"
                  style={{ width: `${(completedCount / 7) * 100}%` }}
                />
              </div>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {student.xp} XP
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <div className="text-end font-mono tabular-nums">
            <p className="text-xs text-slate-400 font-sans">{t.campaignScore}</p>
            <p className="text-2xl font-bold text-white">
              {student.totalScore} <span className="text-sm text-slate-500">/ 7000</span>
            </p>
          </div>
          <div className="text-end font-mono tabular-nums">
            <p className="text-xs text-slate-400 font-sans">{t.missionsCleared}</p>
            <p className="text-2xl font-bold text-cyan-300">{completedCount} / 7</p>
          </div>
          <button
            onClick={onOpenVictory}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-colors whitespace-nowrap ${
              allComplete
                ? 'bg-gradient-to-r from-amber-400 to-cyan-400 text-slate-950 hover:opacity-95'
                : 'bg-slate-900 border border-slate-700 text-slate-300 hover:border-amber-400/50'
            }`}
          >
            {allComplete ? (
              <Award className="w-4 h-4" />
            ) : (
              <Lock className="w-4 h-4 text-amber-400" />
            )}
            {allComplete ? t.openCertBtn : `${t.certLockedBtn} (${completedCount}/7)`}
          </button>
        </div>
      </div>

      {/* Course Certificate Progress / Unlock Banner */}
      <div
        className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${
          allComplete
            ? 'bg-amber-950/25 border-amber-400/50'
            : 'bg-[#0d1426] border-slate-800'
        }`}
      >
        <div className="flex items-center gap-4 min-w-0">
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
              allComplete
                ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                : 'bg-slate-900 text-slate-400 border border-slate-800'
            }`}
          >
            <Award className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold font-display text-white">
              {t.certBannerTitle}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
              {allComplete
                ? t.certBannerUnlocked
                : t.certBannerLocked.replace('{done}', String(completedCount))}
            </p>
          </div>
        </div>

        <button
          onClick={onOpenVictory}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
            allComplete
              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
          }`}
        >
          {allComplete ? t.viewCertificateBtn : `${completedCount} / 7`}
        </button>
      </div>

      {/* Interactive Seven-Stage Visual Path */}
      <div
        dir="ltr"
        className="relative rounded-2xl overflow-hidden border border-slate-800 bg-[#0b1224] min-h-[360px] hidden md:block"
      >
        <img
          src={APP_IMAGES.sectorMap}
          alt="Seven-Stage Algorithmic Puzzle Map"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#080d1a]/55 via-transparent to-[#080d1a]/85" />

        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <polyline
            fill="none"
            stroke="#38bdf8"
            strokeOpacity="0.4"
            strokeWidth="0.6"
            strokeDasharray="1.5 1.2"
            points={LEVELS.map((l) => `${l.mapCoords.x},${l.mapCoords.y}`).join(' ')}
          />
        </svg>

        <div className="relative h-[360px] w-full">
          {LEVELS.map((lvl) => {
            const lt = getLevelText(lvl.level);
            const status = getUnlock(lvl.level);
            const isCompleted = student.completedLevels.includes(lvl.level);
            const best = student.bestScores[String(lvl.level)] || 0;
            const isShaking = shakingLevel === lvl.level;

            return (
              <button
                key={lvl.level}
                onClick={() => handleNodeClick(lvl.level)}
                style={{ left: `${lvl.mapCoords.x}%`, top: `${lvl.mapCoords.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 group flex flex-col items-center focus:outline-none ${
                  isShaking ? 'animate-lock-shake' : ''
                }`}
              >
                <div
                  className={`w-14 h-14 rounded-2xl border-2 flex items-center justify-center transition-transform group-hover:scale-105 shadow-xl ${
                    isCompleted
                      ? 'bg-emerald-950/90 border-emerald-400 text-emerald-300'
                      : status.unlocked
                        ? 'bg-[#0f1c38] border-cyan-400 text-cyan-200 shadow-cyan-500/20'
                        : 'bg-slate-900/90 border-slate-700 text-slate-500'
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="w-6 h-6" />
                  ) : status.unlocked ? (
                    <span className="font-display font-extrabold text-xl">{lvl.level}</span>
                  ) : (
                    <Lock className="w-5 h-5" />
                  )}
                </div>

                <div className="mt-2 px-3 py-1.5 rounded-xl bg-[#080d1a]/92 border border-slate-800 text-center max-w-[155px]">
                  <p className="text-[11px] font-mono text-cyan-300">{lt.dayLabel}</p>
                  <p className="text-xs font-bold text-white truncate">{lt.title}</p>
                  {isCompleted ? (
                    <p className="text-[10px] font-mono text-emerald-300">{best}/1000</p>
                  ) : status.unlocked ? (
                    <p className="text-[10px] text-cyan-200">{t.readyLaunch}</p>
                  ) : (
                    <p className="text-[10px] text-amber-300/90 truncate">
                      {t.completePrevFirst.replace('{prev}', String(lvl.level - 1))}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {lockedNotice && (
        <div className="p-4 rounded-xl bg-amber-950/35 border border-amber-500/40 text-amber-200 text-sm flex items-center gap-2.5">
          <Lock className="w-4 h-4 shrink-0 text-amber-400" />
          <span>{lockedNotice}</span>
        </div>
      )}

      {/* Seven Stage Cards */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold font-display text-white">{t.dossierTitle}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {LEVELS.map((lvl) => {
            const lt = getLevelText(lvl.level);
            const status = getUnlock(lvl.level);
            const isCompleted = student.completedLevels.includes(lvl.level);
            const best = student.bestScores[String(lvl.level)] || 0;
            const isShaking = shakingLevel === lvl.level;

            return (
              <div
                key={lvl.level}
                className={`p-5 rounded-2xl border flex flex-col justify-between transition-colors ${
                  isCompleted
                    ? 'bg-[#0d1829] border-emerald-500/35'
                    : status.unlocked
                      ? 'bg-[#0d1426] border-cyan-500/40'
                      : 'bg-[#0a0f1d] border-slate-800/80 opacity-85'
                } ${isShaking ? 'animate-lock-shake' : ''}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs mb-2">
                    <div className="flex items-center gap-2 text-slate-400">
                      <span style={{ color: lvl.accentHex }} className="font-mono font-bold">
                        {lt.dayLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{lt.topic}</span>
                    </div>
                    {isCompleted ? (
                      <span className="font-mono text-emerald-300 font-semibold">{best}/1000</span>
                    ) : !status.unlocked ? (
                      <Lock className="w-4 h-4 text-slate-500" />
                    ) : (
                      <Sparkles className="w-4 h-4 text-cyan-400" />
                    )}
                  </div>

                  <h3 className="text-lg font-bold font-display text-white mb-1">{lt.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed mb-4">{lt.shortDesc}</p>
                </div>

                {status.unlocked ? (
                  <button
                    onClick={() => handleNodeClick(lvl.level)}
                    className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold transition-colors ${
                      isCompleted
                        ? 'bg-slate-800 hover:bg-slate-700 text-emerald-200'
                        : 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                    }`}
                  >
                    {isCompleted ? (
                      <>
                        <RotateCcw className="w-4 h-4" />
                        {t.replayHigher}
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-current" />
                        {t.startMission} ({lt.dayLabel})
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    onClick={() => handleNodeClick(lvl.level)}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900 border border-slate-800 text-amber-200/80 text-xs font-medium"
                  >
                    <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>
                      {t.completePrevFirst.replace('{prev}', String(lvl.level - 1))}
                    </span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
